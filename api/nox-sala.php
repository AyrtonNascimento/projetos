<?php
/*
 * Roletas do NOX — sala ao vivo (login obrigatório).
 *   GET  ?acao=minhas                        → salas que conduzo / de que participei; turmas do professor
 *   GET  ?acao=estado&codigo=&v=             → estado da sala para quem pergunta (consultado a cada 2 s)
 *   GET  ?acao=relatorio&codigo=             → (quem conduz) respostas de todos, para baixar em CSV
 *   POST ?acao=criar { nome, origem, modo, ngrupos?, turma_id?, so_turma? }      (professor)
 *   POST ?acao=entrar { codigo, grupo? } · sair { codigo }                       (sair vale SEMPRE; dá para voltar com o código)
 *   POST ?acao=responder { codigo, n, resposta } · grupo { codigo, grupo }
 *   Quem conduz: lancar { codigo, n, ref, mult, certa, alternativas, setor } · conversar · revelar · remover { usuario_id } · encerrar · excluir
 * A pergunta vai pelo número dela no banco do jogo: nenhum texto passa por aqui. A resposta certa só sai do servidor depois de revelada.
 * Sem cronômetro e sem lista de colocação por pessoa: cada estudante vê só o próprio baú; quem conduz vê a tabela.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_nox.php';
require __DIR__ . '/_sala_rapida.php';

$estado = srEhEstado();
$u = $estado ? srUsuario() : exigirLogin();
$acao = (string)($_GET['acao'] ?? '');
$ler = in_array($acao, ['estado', 'minhas', 'relatorio'], true);
if (!$ler) exigirMetodo('POST');
$in = $ler ? [] : entradaJson(8000);
$pdo = $estado ? null : nxDb();

const NS_MAX_PERG = 60;
const NS_MAX_PART = 120;

function nsSala(PDO $pdo, $codigo, bool $travar = false): array {
    $r = nxQ($pdo, 'SELECT * FROM nox_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''), [nxCodigo($codigo)]);
    if (!$r) erro(404, 'Sala não encontrada. Confira o código.');
    $s = $r[0];
    foreach (['id', 'host_id', 'turma_id', 'ngrupos', 'so_turma', 'pos', 'versao'] as $k) $s[$k] = (int)$s[$k];
    return $s;
}
function nsMudou(PDO $pdo, array $s, string $mais = '', array $par = []): void {
    nxX($pdo, "UPDATE nox_salas SET versao = versao + 1$mais WHERE id = ?", [...$par, $s['id']]);
    srInvalidar('nox', $s['codigo']);
}
/* tudo que grava trava a linha da sala: uma resposta nunca entra depois de o gabarito sair */
function nsTransacao(PDO $pdo, $codigo, callable $fn): void {
    $pdo->beginTransaction();
    try { $fn(nsSala($pdo, $codigo, true)); $pdo->commit(); }
    catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    ok();
}
function nsHost(PDO $pdo, array $u, array $in, callable $fn, bool $aberta = true): void {
    nsTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($u, $fn, $aberta) {
        if ($s['host_id'] !== $u['id']) erro(403, 'Só quem criou a sala pode fazer isso.');
        if ($aberta && $s['estado'] !== 'aberta') erro(409, 'Esta sala já foi encerrada.');
        $fn($s);
    });
}
function nsPerg(PDO $pdo, array $s): ?array {
    $r = $s['pos'] ? nxQ($pdo, 'SELECT * FROM nox_sala_perg WHERE sala_id = ? AND n = ?', [$s['id'], $s['pos']]) : [];
    if (!$r) return null;
    foreach (['n', 'mult', 'certa', 'alternativas', 'setor'] as $k) $r[0][$k] = (int)$r[0][$k];
    return $r[0];
}
/* o baú de cada pessoa, pergunta por pergunta (não fica negativo), e os acertos da turma em cada pergunta já revelada */
function nsContas(PDO $pdo, int $sala): array {
    $bau = []; $por = [];
    foreach (nxQ($pdo, "SELECT q.n, q.ref, q.mult, q.certa, r.usuario_id, r.primeira, r.resposta FROM nox_sala_perg q LEFT JOIN nox_sala_resp r ON r.sala_id = q.sala_id AND r.n = q.n
                         WHERE q.sala_id = ? AND q.fase = 'revelada' ORDER BY q.n", [$sala]) as $r) {
        $n = (int)$r['n']; $certa = (int)$r['certa'];
        $por[$n] ??= ['n' => $n, 'ref' => $r['ref'], 'respostas' => 0, 'certas' => 0, 'antes' => 0];
        if ($r['usuario_id'] === null) continue;
        $id = (int)$r['usuario_id']; $ok = (int)$r['resposta'] === $certa;
        $b = $bau[$id] ?? ['e' => 0, 'ac' => 0, 'n' => 0];
        $bau[$id] = ['e' => max(0, $b['e'] + ($ok ? NX_CERTO * (int)$r['mult'] : -NX_ERRO)), 'ac' => $b['ac'] + ($ok ? 1 : 0), 'n' => $b['n'] + 1];
        $por[$n]['respostas']++;
        if ($ok) $por[$n]['certas']++;
        if ($r['primeira'] !== null && (int)$r['primeira'] === $certa) $por[$n]['antes']++;
    }
    return ['bau' => $bau, 'por' => array_values($por)];
}
function nsGrupo(array $s, $g): int { $g = nxInt($g); return $g >= 1 && $g <= $s['ngrupos'] ? $g : 0; }

switch ($acao) {

case 'criar': {
    nxExigirProfessor($pdo, $u);
    $nome = nxTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 3) erro(422, 'Dê um nome à sala.');
    $origem = is_string($in['origem'] ?? null) ? $in['origem'] : '';
    if (!preg_match('/^[A-Za-z0-9._-]{1,3010}$/D', $origem)) erro(422, 'Escolha uma roleta ou uma prova.');
    $modo = in_array($in['modo'] ?? '', ['individual', 'dupla', 'grupos'], true) ? $in['modo'] : 'individual';
    $ng = $modo === 'grupos' ? max(2, min(8, nxInt($in['ngrupos'] ?? 4))) : 0;
    $turma = nxInt($in['turma_id'] ?? 0);
    if ($turma) nxTurmaMinha($pdo, $u, $turma);
    if (limiteEstourado('nx_sc_' . $u['id'], 30, 60)) erro(429, 'Muitas salas criadas na última hora.');
    $cod = nxNovoCodigo($pdo, 'nox_salas');
    nxX($pdo, 'INSERT INTO nox_salas (codigo, host_id, turma_id, nome, origem, modo, ngrupos, so_turma) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$cod, $u['id'], $turma ?: null, $nome, $origem, $modo, $ng, $turma && !empty($in['so_turma']) ? 1 : 0]);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    $pr = nxPapel($pdo, $u)['papel'] !== 'estudante';
    $c = "SELECT s.codigo, s.nome, s.estado, s.pos perguntas, DATE_FORMAT(s.criada_em, '%d/%m/%Y') criada_em";
    $turmas = $pr ? nxQ($pdo, 'SELECT id, nome FROM nox_turmas WHERE professor_id = ? ORDER BY id DESC', [$u['id']]) : [];
    foreach ($turmas as &$t) $t['id'] = (int)$t['id'];
    unset($t);
    ok(['professor' => $pr, 'turmas' => $turmas,
        'conduzo' => $pr ? nxQ($pdo, "$c, (SELECT COUNT(*) FROM nox_sala_part p WHERE p.sala_id = s.id) participantes FROM nox_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 50", [$u['id']]) : [],
        'participei' => nxQ($pdo, "$c FROM nox_sala_part p JOIN nox_salas s ON s.id = p.sala_id WHERE p.usuario_id = ? AND p.saiu < 2 ORDER BY s.id DESC LIMIT 30", [$u['id']])]);
}

case 'entrar':
    if (limiteEstourado('nx_en_' . $u['id'], 60, 60)) erro(429, 'Muitas tentativas. Aguarde um pouco.');
    nsTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u, $in) {
        if ($s['host_id'] === $u['id']) return;
        $ja = nxQ($pdo, 'SELECT saiu FROM nox_sala_part WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]);
        if ($ja && (int)$ja[0]['saiu'] === 2) erro(403, 'Quem conduz retirou você desta sala. Converse com essa pessoa.');
        if ($s['estado'] !== 'aberta') { if ($ja) return; erro(409, 'Esta sala já terminou.'); }   // quem participou ainda pode ver o resultado
        if ($ja) { if ((int)$ja[0]['saiu'] === 0) return; nxX($pdo, 'UPDATE nox_sala_part SET saiu = 0 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]); }
        else {
            if ($s['so_turma'] && !(int)nxV($pdo, 'SELECT COUNT(*) FROM nox_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$s['turma_id'], $u['id']])) erro(403, 'Esta sala é só para a turma. Entre primeiro na turma, com o código dela, na página Turmas.');
            if ((int)nxV($pdo, 'SELECT COUNT(*) FROM nox_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]) >= NS_MAX_PART) erro(409, 'A sala está cheia.');
            $g = nsGrupo($s, $in['grupo'] ?? 0);
            if (!$g && $s['ngrupos']) {      // sem escolha: vai para o grupo com menos gente
                $tem = array_fill(1, $s['ngrupos'], 0);
                foreach (nxQ($pdo, 'SELECT grupo, COUNT(*) q FROM nox_sala_part WHERE sala_id = ? AND saiu = 0 GROUP BY grupo', [$s['id']]) as $r) if (isset($tem[(int)$r['grupo']])) $tem[(int)$r['grupo']] = (int)$r['q'];
                $g = (int)array_search(min($tem), $tem, true);
            }
            nxX($pdo, 'INSERT INTO nox_sala_part (sala_id, usuario_id, grupo) VALUES (?, ?, ?)', [$s['id'], $u['id'], $g]);
        }
        nsMudou($pdo, $s);
    });

case 'sair':
    // sempre permitido, mesmo no meio de uma pergunta: ninguém fica preso na sala
    nsTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u) {
        if (nxX($pdo, 'UPDATE nox_sala_part SET saiu = 1 WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [$s['id'], $u['id']])) nsMudou($pdo, $s);
    });

case 'grupo':
    nsTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u, $in) {
        $g = nsGrupo($s, $in['grupo'] ?? 0);
        if (!$g || $s['estado'] !== 'aberta') erro(422, 'Escolha um dos grupos da sala.');
        if ((int)nxV($pdo, 'SELECT COUNT(*) FROM nox_sala_resp WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']])) erro(409, 'Você já respondeu por um grupo. Agora não dá mais para trocar.');
        if (nxX($pdo, 'UPDATE nox_sala_part SET grupo = ? WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [$g, $s['id'], $u['id']])) nsMudou($pdo, $s);
    });

case 'responder':
    nsTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u, $in) {
        if ($s['estado'] !== 'aberta') erro(409, 'Esta sala já foi encerrada.');
        if ((string)nxV($pdo, 'SELECT saiu FROM nox_sala_part WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]) !== '0') erro(403, 'Entre na sala com o código para participar.');
        $q = nsPerg($pdo, $s);
        if (!$q || $q['n'] !== nxInt($in['n'] ?? 0)) erro(409, 'Esta pergunta já passou.');
        if ($q['fase'] === 'revelada') erro(409, 'A resposta já apareceu. Espere a próxima pergunta.');
        $r = $in['resposta'] ?? null;
        if (!is_int($r) || $r < 0 || $r >= $q['alternativas']) erro(422, 'Escolha uma das alternativas.');
        $aberta = $q['fase'] === 'aberta';
        nxX($pdo, 'INSERT INTO nox_sala_resp (sala_id, n, usuario_id, primeira, resposta) VALUES (?, ?, ?, ?, ?)
                   ON DUPLICATE KEY UPDATE resposta = VALUES(resposta)' . ($aberta ? ', primeira = VALUES(primeira)' : ''), [$s['id'], $q['n'], $u['id'], $aberta ? $r : null, $r]);
        nsMudou($pdo, $s);
    });

case 'estado': {
    $cod = nxCodigo($_GET['codigo'] ?? '');
    $D = srDados('nox', $cod, function () use ($cod) {
        $pdo = nxDb(); $s = nsSala($pdo, $cod);
        return ['s' => $s, 'q' => nsPerg($pdo, $s),
            'parts' => nxQ($pdo, 'SELECT p.usuario_id, p.grupo, p.saiu, u.nome FROM nox_sala_part p JOIN usuarios u ON u.id = p.usuario_id WHERE p.sala_id = ? ORDER BY p.grupo, u.nome', [$s['id']]),
            'resp' => nxQ($pdo, 'SELECT usuario_id, resposta FROM nox_sala_resp WHERE sala_id = ? AND n = ?', [$s['id'], $s['pos']]),
            'usadas' => array_column(nxQ($pdo, 'SELECT ref FROM nox_sala_perg WHERE sala_id = ? ORDER BY n', [$s['id']]), 'ref')] + nsContas($pdo, $s['id']);
    }, fn($d) => $d['s']['estado'] !== 'aberta');

    $s = $D['s']; $q = $D['q']; $host = $s['host_id'] === $u['id']; $agora = (int)round(microtime(true) * 1000);
    $vistos = srPresenca('nox', $cod, $u['id']);
    $on = $host ? array_values(array_map('intval', array_keys(array_filter($vistos, fn($ms) => $agora - (int)$ms < 20000)))) : [];
    if (nxInt($_GET['v'] ?? 0) === $s['versao']) ok(['mudou' => false, 'on' => $on]);

    $eu = null; $dentro = []; $retirado = false;
    foreach ($D['parts'] as $p) {
        $id = (int)$p['usuario_id'];
        if ((int)$p['saiu'] === 0) $dentro[$id] = $p;
        if ($id === $u['id']) { if ((int)$p['saiu'] === 0) $eu = $p; $retirado = (int)$p['saiu'] === 2; }
    }
    $base = ['mudou' => true, 'v' => $s['versao'], 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'estado' => $s['estado'], 'sou_host' => $host, 'modo' => $s['modo']];
    if (!$host && !$eu) ok($base + ['fora' => true, 'retirado' => $retirado]);

    $zero = ['e' => 0, 'ac' => 0, 'n' => 0]; $feitas = [];
    foreach ($D['resp'] as $r) if (isset($dentro[(int)$r['usuario_id']])) $feitas[(int)$r['usuario_id']] = (int)$r['resposta'];
    // o baú do grupo é a média de quem já respondeu: grupo maior não leva vantagem
    $grupos = [];
    for ($g = 1; $g <= $s['ngrupos']; $g++) {
        $do = array_filter($dentro, fn($p) => (int)$p['grupo'] === $g);
        $b = array_filter(array_map(fn($p) => $D['bau'][(int)$p['usuario_id']]['e'] ?? null, $do), fn($e) => $e !== null);
        $grupos[] = ['g' => $g, 'pessoas' => count($do), 'e' => $b ? (int)round(array_sum($b) / count($b)) : 0];
    }
    $out = $base + ['origem' => $s['origem'], 'ngrupos' => $s['ngrupos'], 'participantes' => count($dentro), 'grupos' => $grupos,
        'eu' => $eu ? ['grupo' => (int)$eu['grupo']] + ($D['bau'][$u['id']] ?? $zero) : null];
    if ($host) {
        $out += ['usadas' => $D['usadas'], 'on' => $on, 'lista' => []];
        foreach ($dentro as $id => $p) $out['lista'][] = ['id' => $id, 'nome' => nxNomeCurto($p['nome']), 'grupo' => (int)$p['grupo'], 'fez' => isset($feitas[$id])] + ($D['bau'][$id] ?? $zero);
    }
    if ($q) {
        $x = ['n' => $q['n'], 'ref' => $q['ref'], 'mult' => $q['mult'], 'setor' => $q['setor'], 'fase' => $q['fase'], 'respostas' => count($feitas), 'minha' => $feitas[$u['id']] ?? null];
        if ($q['fase'] !== 'aberta') {       // quantas pessoas marcaram cada alternativa, sem nomes
            $x['dist'] = array_fill(0, $q['alternativas'], 0);
            foreach ($feitas as $r) $x['dist'][$r]++;
        }
        if ($q['fase'] === 'revelada') $x['certa'] = $q['certa'];
        $out['perg'] = $x;
    }
    if ($s['estado'] !== 'aberta') $out['resultado'] = $D['por'];
    ok($out);
}

/* ======================= quem conduz ======================= */

case 'lancar':
    nsHost($pdo, $u, $in, function ($s) use ($pdo, $in) {
        $n = $s['pos'] + 1;
        if (nxInt($in['n'] ?? 0) !== $n) erro(409, 'Esta pergunta já foi lançada.');
        if ($n > NS_MAX_PERG) erro(409, 'Esta sala chegou a ' . NS_MAX_PERG . ' perguntas. Abra outra sala.');
        $ref = is_string($in['ref'] ?? null) ? $in['ref'] : ''; $alt = nxInt($in['alternativas'] ?? 0); $certa = $in['certa'] ?? null;
        if (!preg_match('/^[A-Za-z0-9:_.()\[\]-]{1,80}$/D', $ref) || $alt < 2 || $alt > 8 || !is_int($certa) || $certa < 0 || $certa >= $alt) erro(422, 'Pergunta inválida.');
        $antes = nsPerg($pdo, $s);
        if ($antes && $antes['fase'] !== 'revelada') erro(409, 'Revele a resposta desta pergunta antes de passar para a próxima.');
        nxX($pdo, 'INSERT INTO nox_sala_perg (sala_id, n, ref, mult, certa, alternativas, setor) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [$s['id'], $n, $ref, max(1, min(3, nxInt($in['mult'] ?? 1))), $certa, $alt, max(-1, min(15, nxInt($in['setor'] ?? -1)))]);
        nsMudou($pdo, $s, ', pos = ?', [$n]);
    });

case 'conversar':
case 'revelar':
    nsHost($pdo, $u, $in, function ($s) use ($pdo, $acao) {
        $so = $acao === 'conversar' ? "fase = 'aberta'" : "fase <> 'revelada'";
        if (nxX($pdo, "UPDATE nox_sala_perg SET fase = ? WHERE sala_id = ? AND n = ? AND $so", [$acao === 'conversar' ? 'conversa' : 'revelada', $s['id'], $s['pos']])) nsMudou($pdo, $s);
    });

case 'remover':
    nsHost($pdo, $u, $in, function ($s) use ($pdo, $in) {
        if (nxX($pdo, 'UPDATE nox_sala_part SET saiu = 2 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], nxInt($in['usuario_id'] ?? 0)])) nsMudou($pdo, $s);
    });

case 'encerrar':
    nsHost($pdo, $u, $in, function ($s) use ($pdo) {
        // pergunta que ninguém respondeu não entra no resultado; a que estava no meio é revelada
        nxX($pdo, "UPDATE nox_sala_perg SET fase = 'revelada' WHERE sala_id = ?", [$s['id']]);
        nxX($pdo, 'DELETE q FROM nox_sala_perg q LEFT JOIN nox_sala_resp r ON r.sala_id = q.sala_id AND r.n = q.n WHERE q.sala_id = ? AND r.n IS NULL', [$s['id']]);
        nsMudou($pdo, $s, ", estado = 'encerrada', encerrada_em = NOW()");
    });

case 'excluir':
    nsHost($pdo, $u, $in, function ($s) use ($pdo) {
        nxX($pdo, 'DELETE FROM nox_salas WHERE id = ?', [$s['id']]);
        srInvalidar('nox', $s['codigo']);
    }, false);

case 'relatorio': {
    $s = nsSala($pdo, $_GET['codigo'] ?? '');
    if ($s['host_id'] !== $u['id']) erro(403, 'Só quem criou a sala pode baixar o relatório.');
    $int = function (array $l, array $ks): array { foreach ($l as &$r) foreach ($ks as $k) if ($r[$k] !== null) $r[$k] = (int)$r[$k]; return $l; };
    ok(['nome' => $s['nome'], 'codigo' => $s['codigo'], 'origem' => $s['origem'], 'modo' => $s['modo'],
        'perguntas' => $int(nxQ($pdo, "SELECT n, ref, mult, certa FROM nox_sala_perg WHERE sala_id = ? AND fase = 'revelada' ORDER BY n", [$s['id']]), ['n', 'mult', 'certa']),
        'respostas' => $int(nxQ($pdo, "SELECT r.n, r.usuario_id, u.nome, p.grupo, r.primeira, r.resposta FROM nox_sala_resp r JOIN nox_sala_perg q ON q.sala_id = r.sala_id AND q.n = r.n AND q.fase = 'revelada'
                                       JOIN usuarios u ON u.id = r.usuario_id JOIN nox_sala_part p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id
                                       WHERE r.sala_id = ? ORDER BY u.nome, r.n", [$s['id']]), ['n', 'usuario_id', 'grupo', 'primeira', 'resposta'])]);
}

default:
    erro(404, 'Ação desconhecida.');
}
