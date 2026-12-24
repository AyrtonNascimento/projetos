<?php
/*
 * SeparaLab 360° — aula ao vivo (login obrigatório).
 *   GET  ?acao=minhas                       → aulas que conduzo / de que participei; turmas do professor
 *   GET  ?acao=estado&codigo=&v=            → estado da aula para quem pergunta (consultado a cada ~1,5 s)
 *   GET  ?acao=relatorio&codigo=            → (quem conduz) respostas de todos, para baixar em CSV
 *   POST ?acao=criar { nome, turma_id?, so_turma?, video? }          (professor)
 *   POST ?acao=entrar { codigo, mostrar_nome } · sair { codigo }      (sair vale SEMPRE; dá para voltar com o código)
 *   POST ?acao=responder { codigo, n, resposta } · mao { codigo, mao }
 *   Quem conduz: lancar { codigo, tipo, titulo, dados, tempo_s } · passo { codigo, passo } · fechar · revelar
 *                remover { codigo, usuario_id } · encerrar · excluir
 * Tipos de atividade:
 *   perg    pergunta de múltipla escolha (do banco do Quiz ou escrita na hora); o gabarito fica só no servidor
 *   sistema "quantas fases e quantos componentes?" para um sistema do banco (resposta "fases,componentes")
 *   enq     enquete, sem certo nem errado
 *   cena    cena 3D de um processo, com a etapa sincronizada por quem conduz
 * Sem ranking público: cada estudante vê só os próprios pontos; quem conduz vê a tabela da turma.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_separalab.php';
require __DIR__ . '/_sala_rapida.php';

$u = srEhEstado() ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : slDb();
$acao = (string)($_GET['acao'] ?? '');
$LER = ['estado', 'minhas', 'relatorio'];
if (!in_array($acao, $LER, true)) exigirMetodo('POST');
$in = in_array($acao, $LER, true) ? [] : entradaJson(40000);

const SS_PONTOS = ['perg' => 10, 'sistema' => 10];
const SS_MAX_ATV = 100;
const SS_MAX_PART = 120;

function ssSala(PDO $pdo, $codigo, bool $travar = false): array {
    $r = slQ($pdo, 'SELECT * FROM separalab_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''), [slCodigo($codigo)]);
    if (!$r) erro(404, 'Aula não encontrada. Confira o código.');
    $s = $r[0];
    foreach (['id', 'host_id', 'turma_id', 'pos', 'versao'] as $k) $s[$k] = (int)$s[$k];
    $c = json_decode((string)$s['config'], true) ?: [];
    $s['config'] = ['video' => (string)($c['video'] ?? ''), 'so_turma' => !empty($c['so_turma'])];
    return $s;
}
function ssMudou(PDO $pdo, array $s, array $campos = []): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) { $sets[] = "$k = ?"; $par[] = $v; }
    $par[] = $s['id'];
    slX($pdo, 'UPDATE separalab_salas SET ' . implode(', ', $sets) . ' WHERE id = ?', $par);
    srInvalidar('separalab', $s['codigo']);
}
function ssTransacao(PDO $pdo, callable $fn): void {
    $pdo->beginTransaction();
    try { $fn(); $pdo->commit(); }
    catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
}
function ssHost(PDO $pdo, array $u, $codigo, callable $fn, bool $aberta = true): void {
    ssTransacao($pdo, function () use ($pdo, $u, $codigo, $fn, $aberta) {
        $s = ssSala($pdo, $codigo, true);
        if ($s['host_id'] !== $u['id']) erro(403, 'Só quem criou a aula pode fazer isso.');
        if ($aberta && $s['estado'] !== 'aberta') erro(409, 'Esta aula já foi encerrada.');
        $fn($s);
    });
    ok();
}
function ssAtv(PDO $pdo, array $s): ?array {
    if (!$s['pos']) return null;
    $r = slQ($pdo, 'SELECT * FROM separalab_sala_atv WHERE sala_id = ? AND n = ?', [$s['id'], $s['pos']]);
    if (!$r) return null;
    $a = $r[0];
    return ['n' => (int)$a['n'], 'tipo' => $a['tipo'], 'titulo' => $a['titulo'], 'dados' => json_decode((string)$a['dados'], true) ?: [],
            'gab' => json_decode((string)$a['gabarito'], true) ?: [], 'fase' => $a['fase'], 'passo' => (int)$a['passo'],
            'inicio_ms' => (int)$a['inicio_ms'], 'tempo_s' => (int)$a['tempo_s']];
}
/* vale o maior: o "Mais tempo" que a pessoa ligou no ♿ ou o que o professor definiu na turma */
function ssFator(array $p): float { return max(fatorTempo((string)($p['acess_ajustes'] ?? '')), (float)($p['fator'] ?? 1)); }
function ssId($v): string { return is_string($v) && preg_match('/^[a-z0-9:_-]{1,60}$/', $v) ? $v : ''; }
/* resposta válida para o tipo: índice da alternativa, ou "fases,componentes" */
function ssResposta(array $a, $r): string {
    $r = is_scalar($r) ? trim((string)$r) : '';
    if ($a['tipo'] === 'sistema') {
        if (!preg_match('/^(\d{1,2}),(\d{1,2})$/', $r, $m) || (int)$m[1] < 1 || (int)$m[2] < 1 || (int)$m[1] > 9 || (int)$m[2] > 9) erro(422, 'Informe as fases e os componentes (de 1 a 9).');
        return (int)$m[1] . ',' . (int)$m[2];
    }
    $n = count($a['dados']['op'] ?? []);
    if (!preg_match('/^\d{1,2}$/', $r) || (int)$r >= $n) erro(422, 'Escolha uma das alternativas.');
    return (string)(int)$r;
}
function ssCerta(array $a, string $r): ?bool {
    if ($a['tipo'] === 'perg') return (int)$r === (int)($a['gab']['certa'] ?? -1);
    if ($a['tipo'] === 'sistema') return $r === ((int)($a['gab']['f'] ?? 0) . ',' . (int)($a['gab']['c'] ?? 0));
    return null;
}
/* confere uma atividade nova: [titulo, dados (vão para todos), gabarito (só servidor)] */
function ssNova(array $in): array {
    $tipo = (string)($in['tipo'] ?? ''); $d = is_array($in['dados'] ?? null) ? $in['dados'] : [];
    $tit = slTexto($in['titulo'] ?? '', 160);
    switch ($tipo) {
    case 'perg':
    case 'enq': {
        $p = slTexto($d['p'] ?? '', 900);
        if (mb_strlen($p) < 3) erro(422, 'Escreva a pergunta.');
        $op = array_map(fn($x) => slTexto($x, 300), array_values(is_array($d['op'] ?? null) ? $d['op'] : []));
        if (count($op) < 2 || count($op) > 6 || in_array('', $op, true)) erro(422, 'Preencha de duas a seis alternativas.');
        $o = ['p' => $p, 'op' => $op, 'ref' => ssId($d['ref'] ?? ''), 'fonte' => slTexto($d['fonte'] ?? '', 200)];
        if ($tipo === 'enq') return [$tit ?: 'Enquete', $o, []];
        $c = (int)($d['certa'] ?? -1);
        if ($c < 0 || $c >= count($op)) erro(422, 'Marque a alternativa certa.');
        return [$tit ?: 'Pergunta', $o, ['certa' => $c, 'ex' => slTexto($d['ex'] ?? '', 900)]];
    }
    case 'sistema': {
        $nome = slTexto($d['nome'] ?? '', 160); $f = (int)($d['f'] ?? 0); $c = (int)($d['c'] ?? 0);
        if ($nome === '' || $f < 1 || $c < 1 || $f > 9 || $c > 9) erro(422, 'Escolha o sistema.');
        return [$tit ?: 'Fases e componentes', ['nome' => $nome, 'id' => ssId($d['id'] ?? ''), 'cond' => slTexto($d['cond'] ?? '', 300)],
                ['f' => $f, 'c' => $c, 'ex' => slTexto($d['ex'] ?? '', 900)]];
    }
    case 'cena': {
        $id = ssId($d['id'] ?? '');
        if ($id === '') erro(422, 'Escolha o processo.');
        return [$tit ?: 'Processo em 3D', ['id' => $id, 'nome' => slTexto($d['nome'] ?? '', 120)], []];
    }
    }
    erro(422, 'Tipo de atividade desconhecido.');
    return [];
}

switch ($acao) {

case 'criar': {
    slExigirProfessor($pdo, $u);
    $nome = slTexto($in['nome'] ?? '', 120);
    if (mb_strlen($nome) < 3) erro(422, 'Dê um nome à aula.');
    $turma = (int)($in['turma_id'] ?? 0);
    if ($turma) slTurmaMinha($pdo, $u, $turma);
    if (limiteEstourado('sl_sc_' . $u['id'], 30, 60)) erro(429, 'Muitas aulas criadas na última hora.');
    $cod = slNovoCodigo($pdo, 'separalab_salas');
    slX($pdo, 'INSERT INTO separalab_salas (codigo, host_id, turma_id, nome, config) VALUES (?, ?, ?, ?, ?)',
        [$cod, $u['id'], $turma ?: null, $nome, slJson(['video' => slVideo($in['video'] ?? ''), 'so_turma' => $turma && !empty($in['so_turma'])])]);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    $pr = slPapel($pdo, $u)['papel'] !== 'estudante';
    $c = "SELECT s.codigo, s.nome, s.estado, s.pos atividades, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em";
    ok(['professor' => $pr,
        'conduzo' => $pr ? slQ($pdo, "$c, (SELECT COUNT(*) FROM separalab_sala_part p WHERE p.sala_id = s.id) participantes FROM separalab_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 50", [$u['id']]) : [],
        'participei' => slQ($pdo, "$c FROM separalab_sala_part p JOIN separalab_salas s ON s.id = p.sala_id WHERE p.usuario_id = ? AND p.saiu < 2 ORDER BY s.id DESC LIMIT 30", [$u['id']]),
        'turmas' => $pr ? slQ($pdo, 'SELECT id, nome FROM separalab_turmas WHERE professor_id = ? ORDER BY id DESC', [$u['id']]) : []]);
}

case 'entrar': {
    ssTransacao($pdo, function () use ($pdo, $u, $in) {
        $s = ssSala($pdo, $in['codigo'] ?? '', true);
        if ($s['host_id'] === $u['id']) return;
        if ($s['estado'] !== 'aberta') erro(409, 'Esta aula já terminou.');
        $mostrar = !empty($in['mostrar_nome']) ? 1 : 0;
        $ja = slQ($pdo, 'SELECT saiu FROM separalab_sala_part WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]);
        if ($ja && (int)$ja[0]['saiu'] === 2) erro(403, 'Quem conduz a aula retirou você desta sala. Converse com essa pessoa.');
        if ($ja) slX($pdo, 'UPDATE separalab_sala_part SET saiu = 0, mostrar_nome = ? WHERE sala_id = ? AND usuario_id = ?', [$mostrar, $s['id'], $u['id']]);
        else {
            if ($s['config']['so_turma'] && !(int)slV($pdo, 'SELECT COUNT(*) FROM separalab_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$s['turma_id'], $u['id']])) erro(403, 'Esta aula é só para a turma. Entre primeiro na turma, com o código dela.');
            $n = (int)slV($pdo, 'SELECT COUNT(*) FROM separalab_sala_part WHERE sala_id = ?', [$s['id']]);
            if ($n >= SS_MAX_PART) erro(409, 'A sala está cheia.');
            slX($pdo, 'INSERT INTO separalab_sala_part (sala_id, usuario_id, num, mostrar_nome) VALUES (?, ?, ?, ?)', [$s['id'], $u['id'], $n + 1, $mostrar]);
        }
        ssMudou($pdo, $s);
    });
    ok();
}

case 'sair': {
    // sempre permitido, mesmo no meio de uma atividade: ninguém fica preso na sala
    $s = ssSala($pdo, $in['codigo'] ?? '');
    if ($s['host_id'] !== $u['id'] && slX($pdo, 'UPDATE separalab_sala_part SET saiu = 1, mao = 0 WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [$s['id'], $u['id']])) ssMudou($pdo, $s);
    ok();
}

case 'estado': {
    $cod = slCodigo($_GET['codigo'] ?? '');
    $D = srDados('separalab', $cod, function () use ($cod) {
        $pdo = slDb();
        $s = ssSala($pdo, $cod); $a = ssAtv($pdo, $s);
        return ['s' => $s, 'a' => $a,
            'parts' => slQ($pdo, 'SELECT p.usuario_id, p.num, p.mostrar_nome, p.mao, p.saiu, u.nome, u.acess_ajustes, a.fator FROM separalab_sala_part p JOIN usuarios u ON u.id = p.usuario_id
                                  LEFT JOIN separalab_turma_alunos a ON a.usuario_id = p.usuario_id AND a.turma_id = ? WHERE p.sala_id = ? ORDER BY p.num', [$s['turma_id'], $s['id']]),
            'host' => (string)slV($pdo, 'SELECT nome FROM usuarios WHERE id = ?', [$s['host_id']]),
            'resp' => slQ($pdo, 'SELECT usuario_id, resposta, acertou FROM separalab_sala_resp WHERE sala_id = ? AND n = ?', [$s['id'], $s['pos']]),
            'pts' => slQ($pdo, "SELECT r.usuario_id, COUNT(*) n, SUM(r.acertou) ac, SUM(r.pontos) pts FROM separalab_sala_resp r JOIN separalab_sala_atv a ON a.sala_id = r.sala_id AND a.n = r.n
                                 WHERE r.sala_id = ? AND a.fase = 'revelada' GROUP BY r.usuario_id", [$s['id']])];
    }, fn($d) => $d['s']['estado'] !== 'aberta');

    $s = $D['s']; $a = $D['a']; $agora = slMs(); $host = $s['host_id'] === $u['id'];
    $vistos = srPresenca('separalab', $cod, $u['id']);
    $on = $host ? array_map('intval', array_keys(array_filter($vistos, fn($ms) => $agora - (int)$ms < 20000))) : [];
    if ((int)($_GET['v'] ?? 0) === $s['versao']) ok(['mudou' => false, 'agora_ms' => $agora, 'on' => $on]);

    $eu = null; $porId = [];
    foreach ($D['parts'] as $p) { $porId[(int)$p['usuario_id']] = $p; if ((int)$p['usuario_id'] === $u['id'] && (int)$p['saiu'] === 0) $eu = $p; }
    $base = ['mudou' => true, 'v' => $s['versao'], 'agora_ms' => $agora, 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'estado' => $s['estado'], 'sou_host' => $host];
    if (!$host && !$eu) ok($base + ['fora' => true, 'retirado' => (int)($porId[$u['id']]['saiu'] ?? 0) === 2]);

    $pts = []; foreach ($D['pts'] as $r) $pts[(int)$r['usuario_id']] = ['n' => (int)$r['n'], 'ac' => (int)$r['ac'], 'pts' => (int)$r['pts']];
    $zero = ['n' => 0, 'ac' => 0, 'pts' => 0];
    $resp = []; foreach ($D['resp'] as $r) if ((int)($porId[(int)$r['usuario_id']]['saiu'] ?? 1) === 0) $resp[(int)$r['usuario_id']] = $r;

    $lista = [];
    foreach ($D['parts'] as $p) {
        if ((int)$p['saiu'] !== 0) continue;
        $id = (int)$p['usuario_id'];
        $nome = $host || $id === $u['id'] || (int)$p['mostrar_nome'] ? slNomeCurto($p['nome']) : 'Participante ' . (int)$p['num'];
        $x = ['nome' => $nome, 'mao' => (bool)(int)$p['mao'], 'eu' => $id === $u['id'], 'fez' => isset($resp[$id])];
        // quem conduz vê só os ajustes ligados, nunca o tipo de deficiência
        if ($host) $x += ['id' => $id, 'ajustes' => lista((string)$p['acess_ajustes']), 'fator' => ssFator($p)] + ($pts[$id] ?? $zero);
        $lista[] = $x;
    }
    $out = $base + ['host' => slNomeCurto($D['host']), 'video' => $s['config']['video'], 'participantes' => $host ? $lista : count($lista), 'on' => $on,
        'eu' => $eu ? ['mao' => (bool)(int)$eu['mao'], 'fator' => ssFator($eu)] + ($pts[$u['id']] ?? $zero) : null];

    if ($a) {
        $x = ['n' => $a['n'], 'tipo' => $a['tipo'], 'titulo' => $a['titulo'], 'dados' => $a['dados'], 'fase' => $a['fase'], 'passo' => $a['passo'],
              'inicio_ms' => $a['inicio_ms'], 'tempo_s' => $a['tempo_s'], 'respostas' => count($resp)];
        $minha = $resp[$u['id']] ?? null;
        if ($minha) $x['minha'] = $minha['resposta'];
        $mostrar = $host || $a['fase'] !== 'aberta' || $a['tipo'] === 'enq';
        if ($host || $a['fase'] === 'revelada') $x['gabarito'] = $a['gab'];
        if ($a['fase'] === 'revelada' && $minha && $a['tipo'] !== 'enq') $x['acertei'] = (bool)(int)$minha['acertou'];
        if ($mostrar && $a['tipo'] !== 'cena') {      // distribuição sem nomes
            $dist = [];
            foreach ($resp as $r) $dist[$r['resposta']] = ($dist[$r['resposta']] ?? 0) + 1;
            if ($host || $a['fase'] === 'revelada' || $a['tipo'] === 'enq') $x['dist'] = (object)$dist;
        }
        $out['atv'] = $x;
    }
    ok($out);
}

case 'responder': {
    ssTransacao($pdo, function () use ($pdo, $u, $in) {
        $s = ssSala($pdo, $in['codigo'] ?? '');
        if ($s['estado'] !== 'aberta') erro(409, 'Esta aula já foi encerrada.');
        $p = slQ($pdo, 'SELECT p.saiu, u.acess_ajustes, a.fator FROM separalab_sala_part p JOIN usuarios u ON u.id = p.usuario_id
                        LEFT JOIN separalab_turma_alunos a ON a.usuario_id = p.usuario_id AND a.turma_id = ? WHERE p.sala_id = ? AND p.usuario_id = ?', [$s['turma_id'], $s['id'], $u['id']]);
        if (!$p || (int)$p[0]['saiu'] !== 0) erro(403, 'Entre na aula com o código para participar.');
        $a = ssAtv($pdo, $s);
        if (!$a || $a['n'] !== (int)($in['n'] ?? 0) || $a['tipo'] === 'cena') erro(409, 'Esta atividade já passou.');
        if ($a['fase'] !== 'aberta') erro(409, 'Esta atividade já foi encerrada.');
        $ms = slMs() - $a['inicio_ms'];
        if ($a['tempo_s'] > 0 && $ms > ($a['tempo_s'] * ssFator($p[0]) + 3) * 1000) erro(409, 'O tempo desta atividade acabou.');
        $r = ssResposta($a, $in['resposta'] ?? '');
        $ok = ssCerta($a, $r);
        $pt = $ok ? (SS_PONTOS[$a['tipo']] ?? 0) : 0;
        slX($pdo, 'INSERT INTO separalab_sala_resp (sala_id, n, usuario_id, resposta, acertou, pontos, tempo_ms) VALUES (?, ?, ?, ?, ?, ?, ?)
                   ON DUPLICATE KEY UPDATE resposta = VALUES(resposta), acertou = VALUES(acertou), pontos = VALUES(pontos), tempo_ms = VALUES(tempo_ms)',
            [$s['id'], $a['n'], $u['id'], $r, $ok ? 1 : 0, $pt, max(0, min(4000000000, $ms))]);
        ssMudou($pdo, $s);
    });
    ok();
}

case 'mao': {
    $s = ssSala($pdo, $in['codigo'] ?? '');
    if (slX($pdo, 'UPDATE separalab_sala_part SET mao = ? WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [!empty($in['mao']) ? 1 : 0, $s['id'], $u['id']])) ssMudou($pdo, $s);
    ok();
}

/* ======================= quem conduz ======================= */

case 'lancar':
    ssHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        if ($s['pos'] >= SS_MAX_ATV) erro(409, 'Esta aula chegou a ' . SS_MAX_ATV . ' atividades. Abra outra aula.');
        [$tit, $dados, $gab] = ssNova($in);
        $t = (int)($in['tempo_s'] ?? 0);
        if (!in_array($t, [0, 30, 60, 90, 120, 180, 300], true)) $t = 0;
        $n = $s['pos'] + 1;
        slX($pdo, 'INSERT INTO separalab_sala_atv (sala_id, n, tipo, titulo, dados, gabarito, inicio_ms, tempo_s) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [$s['id'], $n, (string)$in['tipo'], $tit, slJson($dados), slJson($gab), slMs(), $t]);
        slX($pdo, 'UPDATE separalab_sala_part SET mao = 0 WHERE sala_id = ?', [$s['id']]);
        ssMudou($pdo, $s, ['pos' => $n]);
    });

case 'passo':
    ssHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        slX($pdo, "UPDATE separalab_sala_atv SET passo = ? WHERE sala_id = ? AND n = ? AND tipo = 'cena'", [max(0, min(40, (int)($in['passo'] ?? 0))), $s['id'], $s['pos']]);
        ssMudou($pdo, $s);
    });

case 'fechar':
case 'revelar':
    ssHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $acao) {
        slX($pdo, 'UPDATE separalab_sala_atv SET fase = ? WHERE sala_id = ? AND n = ?', [$acao === 'fechar' ? 'fechada' : 'revelada', $s['id'], $s['pos']]);
        ssMudou($pdo, $s);
    });

case 'remover':
    ssHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        slX($pdo, 'UPDATE separalab_sala_part SET saiu = 2, mao = 0 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], (int)($in['usuario_id'] ?? 0)]);
        ssMudou($pdo, $s);
    });

case 'encerrar':
    ssHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        slX($pdo, "UPDATE separalab_sala_atv SET fase = 'revelada' WHERE sala_id = ? AND fase <> 'revelada'", [$s['id']]);
        ssMudou($pdo, $s, ['estado' => 'encerrada', 'encerrada_em' => date('Y-m-d H:i:s')]);
    });

case 'excluir':
    ssHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        slX($pdo, 'DELETE FROM separalab_salas WHERE id = ?', [$s['id']]);
        srInvalidar('separalab', $s['codigo']);
    }, false);

case 'relatorio': {
    $s = ssSala($pdo, $_GET['codigo'] ?? '');
    if ($s['host_id'] !== $u['id']) erro(403, 'Só quem criou a aula pode baixar o relatório.');
    $atv = slQ($pdo, 'SELECT n, tipo, titulo, dados, gabarito FROM separalab_sala_atv WHERE sala_id = ? ORDER BY n', [$s['id']]);
    foreach ($atv as &$a) { $a['n'] = (int)$a['n']; $a['dados'] = json_decode((string)$a['dados'], true); $a['gabarito'] = json_decode((string)$a['gabarito'], true); }
    unset($a);
    $resp = slQ($pdo, 'SELECT r.n, r.usuario_id, u.nome, r.resposta, r.acertou, r.pontos, r.tempo_ms FROM separalab_sala_resp r JOIN usuarios u ON u.id = r.usuario_id WHERE r.sala_id = ? ORDER BY r.n, u.nome', [$s['id']]);
    foreach ($resp as &$r) foreach (['n', 'usuario_id', 'acertou', 'pontos', 'tempo_ms'] as $k) $r[$k] = (int)$r[$k];
    unset($r);
    ok(['nome' => $s['nome'], 'codigo' => $s['codigo'], 'atividades' => $atv, 'respostas' => $resp]);
}

default:
    erro(404, 'Ação desconhecida.');
}
