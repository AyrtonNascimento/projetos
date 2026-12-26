<?php
/*
 * Dominó Inorgânico · sala de aula ao vivo (o professor é o host). Os estudantes entram com o código (ou o QR Code);
 * a cada rodada o servidor distribui todos em mesas simultâneas de 2 a 4 e embaralha as peças de cada mesa.
 * Tipos: "aula" (uma ou mais rodadas livres) ou "campeonato" (N rodadas; a partir da 2ª, as mesas juntam quem tem pontuação
 * parecida, como no sistema suíço; a classificação soma os pontos de vitória definidos no regulamento).
 * O professor acompanha as mesas em tempo real, pausa e retoma, manda orientações para todos, aplica perguntas relâmpago
 * (montadas no navegador a partir do banco do quiz; o gabarito fica no servidor) e exporta os resultados em CSV.
 *
 *   POST ?acao=criar { nome, turma_id?, tipo:aula|campeonato, rodadas:1..8, por_mesa:2..4, meta, criterio, empate,
 *                      explicacoes, consulta, pts_vitoria:1..5, ranking_publico } → { codigo }
 *   POST ?acao=entrar { codigo, mostrar_nome }    POST ?acao=sair { codigo }
 *   GET  ?acao=estado&codigo=XXXXXX&v=<versão>    GET ?acao=minhas    GET ?acao=csv&codigo=XXXXXX
 *   POST ?acao=rodada|pausar|retomar|encerrar_rodada|encerrar|excluir { codigo }         (só o host)
 *   POST ?acao=mensagem { codigo, texto }   POST ?acao=remover { codigo, usuario_id }       (só o host)
 *   POST ?acao=quiz_abrir { codigo, item:{ enunciado, alternativas:[{t, porque}], correta, tema } } · quiz_revelar · quiz_fechar (host)
 *   POST ?acao=quiz_responder { codigo, n, escolha }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_domino.php';
require __DIR__ . '/_sala_rapida.php';
require __DIR__ . '/_domino_mesa.php';

$u = srEhEstado() || ($_GET['acao'] ?? '') === 'csv' ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : dmDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(60000) : [];
$exigePost = function () use ($POST) { if (!$POST) erro(405, 'Use POST.'); };

function dsSala(PDO $pdo, $codigo, bool $travar = false): array {
    $st = $pdo->prepare('SELECT * FROM domino_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''));
    $st->execute([dmCodigo($codigo)]);
    $s = $st->fetch();
    if (!$s) erro(404, 'Sala não encontrada. Confira o código.');
    foreach (['id', 'host_id', 'rodadas_total', 'rodada', 'pausada', 'quiz_n', 'versao'] as $k) $s[$k] = (int)$s[$k];
    $s['turma_id'] = $s['turma_id'] === null ? null : (int)$s['turma_id'];
    $s['cfg'] = json_decode($s['cfg'], true) ?: [];
    $s['quiz'] = $s['quiz'] ? json_decode($s['quiz'], true) : null;
    return $s;
}
function dsSalvar(PDO $pdo, array $s, array $campos): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) { $sets[] = "$k = ?"; $par[] = in_array($k, ['cfg', 'quiz'], true) ? ($v === null ? null : json_encode($v, JSON_UNESCAPED_UNICODE)) : $v; }
    $par[] = $s['id'];
    $pdo->prepare('UPDATE domino_salas SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($par);
    srInvalidar('domino_sala', $s['codigo']);
}
function dsHost(PDO $pdo, array $u, $codigo, callable $fn): void {
    $pdo->beginTransaction();
    try {
        $s = dsSala($pdo, $codigo, true);
        if ($s['host_id'] !== $u['id'] && !$u['admin']) erro(403, 'Só o professor que criou a sala (host) pode fazer isso.');
        $fn($s);
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    ok();
}
function dsMesas(PDO $pdo, array $s, ?int $rodada = null): array {
    return array_map(fn($r) => dmmMesa($pdo, $r['codigo']), dmQ($pdo, 'SELECT codigo FROM domino_mesas WHERE sala_id = ? AND sala_rodada = ? ORDER BY id', [$s['id'], $rodada ?? $s['rodada']]));
}
/* classificação: pontos de vitória; desempate por rodadas vencidas, pontos químicos e menos encaixes errados */
function dsClassificacao(PDO $pdo, array $s): array {
    $pv = (int)($s['cfg']['pts_vitoria'] ?? 3);
    $l = dmQ($pdo, 'SELECT r.usuario_id, COUNT(*) partidas, SUM(r.venceu) vitorias, SUM(r.rodadas_vencidas) rodadas, SUM(r.pontos_quimicos) quimicos,
                           SUM(r.jogadas) jogadas, SUM(r.erros) erros
                    FROM domino_resultados r WHERE r.sala_id = ? GROUP BY r.usuario_id', [$s['id']]);
    foreach ($l as &$x) { foreach (['usuario_id', 'partidas', 'vitorias', 'rodadas', 'quimicos', 'jogadas', 'erros'] as $k) $x[$k] = (int)$x[$k]; $x['pontos'] = $x['vitorias'] * $pv; }
    unset($x);
    usort($l, fn($a, $b) => [$b['pontos'], $b['rodadas'], $b['quimicos'], $a['erros']] <=> [$a['pontos'], $a['rodadas'], $a['quimicos'], $b['erros']]);
    return $l;
}
/* distribui os presentes em mesas de 2 a 4, o mais equilibradas possível */
function dsGrupos(array $ids, int $porMesa): array {
    $n = count($ids);
    if ($n < 2) erro(409, 'São precisos pelo menos 2 estudantes na sala para formar uma mesa.');
    $k = (int)ceil($n / $porMesa);
    while ($k > 1 && intdiv($n, $k) < 2) $k--;
    $g = array_fill(0, $k, []);
    $base = intdiv($n, $k); $sobra = $n % $k; $i = 0;
    for ($m = 0; $m < $k; $m++) { $t = $base + ($m < $sobra ? 1 : 0); $g[$m] = array_slice($ids, $i, $t); $i += $t; }
    return $g;
}
function dsNovaRodada(PDO $pdo, array $s): void {
    $ids = array_map('intval', array_column(dmQ($pdo, 'SELECT usuario_id FROM domino_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]), 'usuario_id'));
    shuffle($ids);
    if ($s['tipo'] === 'campeonato' && $s['rodada'] >= 1) {   // da 2ª rodada em diante: mesas com pontuações parecidas
        $pos = array_flip(array_column(dsClassificacao($pdo, $s), 'usuario_id'));
        usort($ids, fn($a, $b) => ($pos[$a] ?? PHP_INT_MAX) <=> ($pos[$b] ?? PHP_INT_MAX));
    }
    $porMesa = max(2, min(4, (int)($s['cfg']['por_mesa'] ?? 4)));
    $grupos = dsGrupos($ids, $porMesa);
    // mesas que sobraram da rodada anterior sem terminar: fecham antes de começar a nova
    foreach (dsMesas($pdo, $s) as $m) dmmEncerrar($pdo, $m);
    $n = $s['rodada'] + 1;
    foreach ($grupos as $i => $g) {
        $cfg = dmCfg($s['cfg'], count($g));
        $cod = dmNovoCodigo($pdo, 'domino_mesas');
        $pdo->prepare('INSERT INTO domino_mesas (codigo, host_id, sala_id, sala_rodada, nome, cfg) VALUES (?,?,?,?,?,?)')
            ->execute([$cod, $s['host_id'], $s['id'], $n, 'Mesa ' . ($i + 1), json_encode($cfg)]);
        $mid = (int)$pdo->lastInsertId();
        $st = $pdo->prepare('INSERT INTO domino_mesa_jog (mesa_id, assento, usuario_id) VALUES (?,?,?)');
        foreach ($g as $a => $uid) $st->execute([$mid, $a, $uid]);
        $m = dmmMesa($pdo, $cod, true);
        dmmIniciar($pdo, $m);
    }
    dsSalvar($pdo, $s, ['estado' => 'jogando', 'rodada' => $n, 'pausada' => 0]);
}
function dsPublicoQuiz(?array $q, string $estado): ?array {
    if (!$q) return null;
    $p = ['enunciado' => $q['enunciado'], 'alternativas' => array_map(fn($a) => $a['t'], $q['alternativas']), 'tema' => $q['tema'], 'estado' => $estado];
    if ($estado === 'revelado') { $p['correta'] = $q['correta']; $p['porque'] = array_map(fn($a) => $a['porque'], $q['alternativas']); }
    return $p;
}
function dsNomeVisivel(array $p, bool $souHost, bool $eu, bool $pub, int $k): string {
    return $souHost || $eu || ($pub && (int)$p['mostrar_nome']) ? dmNomeCurto($p['nome']) : 'Participante ' . $k;
}

switch ($acao) {

case 'criar': {
    $exigePost();
    dmExigirProfessor($pdo, $u);
    $nome = dmTexto($in['nome'] ?? '', 120);
    if (mb_strlen($nome) < 3) erro(422, 'Dê um nome à atividade.');
    $tipo = ($in['tipo'] ?? '') === 'campeonato' ? 'campeonato' : 'aula';
    $cfg = dmCfg($in, 4) + ['por_mesa' => max(2, min(4, (int)($in['por_mesa'] ?? 4))), 'pts_vitoria' => max(1, min(5, (int)($in['pts_vitoria'] ?? 3))),
                            'ranking_publico' => !empty($in['ranking_publico'])];
    unset($cfg['jogadores'], $cfg['porMao']);
    $turma = !empty($in['turma_id']) ? (int)$in['turma_id'] : null;
    if ($turma && (int)dmV($pdo, 'SELECT professor_id FROM domino_turmas WHERE id = ?', [$turma]) !== $u['id']) $turma = null;
    if (limiteEstourado('dm_sala_' . $u['id'], 30, 60)) erro(429, 'Muitas salas criadas na última hora.');
    $cod = dmNovoCodigo($pdo, 'domino_salas');
    $pdo->prepare('INSERT INTO domino_salas (codigo, host_id, turma_id, nome, tipo, cfg, rodadas_total) VALUES (?,?,?,?,?,?,?)')
        ->execute([$cod, $u['id'], $turma, $nome, $tipo, json_encode($cfg), $tipo === 'campeonato' ? max(1, min(8, (int)($in['rodadas'] ?? 3))) : 1]);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    dmExigirProfessor($pdo, $u);
    ok(['salas' => dmQ($pdo, "SELECT s.codigo, s.nome, s.tipo, s.estado, s.rodada, s.rodadas_total, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em,
                                     (SELECT COUNT(*) FROM domino_sala_part p WHERE p.sala_id = s.id) participantes
                              FROM domino_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 60", [$u['id']])]);
}

case 'entrar': {
    $exigePost();
    $s = dsSala($pdo, $in['codigo'] ?? '');
    if ($s['host_id'] === $u['id']) ok(['host' => true]);
    if ($s['estado'] === 'fim') erro(409, 'Esta atividade já terminou.');
    if ($s['turma_id'] && !(int)dmV($pdo, 'SELECT COUNT(*) FROM domino_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$s['turma_id'], $u['id']]))
        erro(403, 'Esta sala é de uma turma. Entre na turma primeiro (página Turmas), com o código que o professor passou.');
    if ((int)dmV($pdo, 'SELECT COUNT(*) FROM domino_sala_part WHERE sala_id = ?', [$s['id']]) >= 200) erro(409, 'A sala está cheia.');
    $pdo->prepare('INSERT INTO domino_sala_part (sala_id, usuario_id, mostrar_nome) VALUES (?,?,?) ON DUPLICATE KEY UPDATE saiu = 0, mostrar_nome = VALUES(mostrar_nome)')
        ->execute([$s['id'], $u['id'], !empty($in['mostrar_nome']) ? 1 : 0]);
    // voltou no meio da rodada? retoma o assento na mesa dele
    foreach (dsMesas($pdo, $s) as $m) if (dmmAssento($pdo, $m['id'], $u['id']) !== null) {
        $pdo->prepare('UPDATE domino_mesa_jog SET saiu = 0 WHERE mesa_id = ? AND usuario_id = ?')->execute([$m['id'], $u['id']]);
        dmmSalvar($pdo, $m, []);
    }
    dsSalvar($pdo, $s, []);
    ok(['aviso' => $s['estado'] === 'jogando' ? 'A rodada já começou: você entra nas mesas da próxima rodada.' : '']);
}

case 'sair': {
    $exigePost();
    $s = dsSala($pdo, $in['codigo'] ?? '');
    $pdo->prepare('UPDATE domino_sala_part SET saiu = 1 WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
    foreach (dsMesas($pdo, $s) as $m) if ($m['estado'] === 'jogando' && dmmAssento($pdo, $m['id'], $u['id']) !== null) {
        $pdo->prepare('UPDATE domino_mesa_jog SET saiu = 1 WHERE mesa_id = ? AND usuario_id = ?')->execute([$m['id'], $u['id']]);
        dmmSalvar($pdo, $m, []);
    }
    dsSalvar($pdo, $s, []);
    ok();
}

case 'estado': {
    $cod = dmCodigo($_GET['codigo'] ?? '');
    $doBanco = function () use ($cod) {
        $pdo = dmDb();
        $s = dsSala($pdo, $cod);
        $mesas = [];
        foreach (dsMesas($pdo, $s) as $m) {
            $jog = dmmJogadores($pdo, $m['id']);
            $erros = (int)dmV($pdo, "SELECT COUNT(*) FROM domino_lances WHERE mesa_id = ? AND tipo = 'erro'", [$m['id']]);
            $mesas[] = ['codigo' => $m['codigo'], 'nome' => $m['nome'], 'estado' => $m['estado'], 'rodada_n' => $m['rodada_n'],
                        'placar' => $m['partida']['placar'] ?? [], 'meta' => $m['cfg']['meta'], 'vez' => $m['rodada']['vez'] ?? null,
                        'fim_rodada' => (bool)($m['rodada']['fim'] ?? false), 'vencedor' => $m['partida']['vencedor'] ?? null, 'pecas_mesa' => count($m['rodada']['mesa'] ?? []),
                        'erros' => $erros, 'jog' => array_map(fn($j) => ['usuario_id' => (int)$j['usuario_id'], 'assento' => (int)$j['assento'], 'saiu' => (int)$j['saiu'], 'nome' => $j['nome']], $jog)];
        }
        return [
            's' => $s, 'mesas' => $mesas,
            'parts' => dmQ($pdo, 'SELECT p.usuario_id, p.mostrar_nome, p.saiu, u.nome, u.acess_ajustes FROM domino_sala_part p JOIN usuarios u ON u.id = p.usuario_id
                                  WHERE p.sala_id = ? ORDER BY p.entrou_em', [$s['id']]),
            'class' => dsClassificacao($pdo, $s),
            'quiz' => $s['quiz'] ? dmQ($pdo, 'SELECT usuario_id, escolha, acertou FROM domino_sala_quiz WHERE sala_id = ? AND n = ?', [$s['id'], $s['quiz_n']]) : [],
            'quiz_total' => dmQ($pdo, 'SELECT tema, COUNT(*) n, SUM(acertou) ac FROM domino_sala_quiz WHERE sala_id = ? GROUP BY tema', [$s['id']]),
            // dificuldades: encaixes recusados por função em todas as mesas da sala
            'dif' => dmQ($pdo, "SELECT l.funcao, SUM(l.tipo = 'erro') erros, SUM(l.tipo = 'jogou') certos FROM domino_lances l JOIN domino_mesas m ON m.id = l.mesa_id
                                WHERE m.sala_id = ? AND l.funcao <> '' GROUP BY l.funcao", [$s['id']]),
        ];
    };
    $D = srDados('domino_sala', $cod, $doBanco, fn($d) => $d['s']['estado'] === 'fim');
    $s = $D['s'];
    srPresenca('domino_sala', $cod, $u['id']);
    if ((int)($_GET['v'] ?? 0) === $s['versao']) ok(['mudou' => false]);
    $souHost = $s['host_id'] === $u['id'] || $u['admin'];
    $eu = null;
    foreach ($D['parts'] as $p) if ((int)$p['usuario_id'] === $u['id']) $eu = $p;
    if (!$souHost && !$eu) erro(403, 'Entre na sala com o código para acompanhar.');
    $pub = !empty($s['cfg']['ranking_publico']);
    $nomes = []; $k = 0;
    foreach ($D['parts'] as $p) { $k++; $nomes[(int)$p['usuario_id']] = dsNomeVisivel($p, $souHost, (int)$p['usuario_id'] === $u['id'], $pub, $k); }
    $out = ['mudou' => true, 'v' => $s['versao'], 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'tipo' => $s['tipo'], 'estado' => $s['estado'],
            'pausada' => (bool)$s['pausada'], 'mensagem' => $s['mensagem'], 'rodada' => $s['rodada'], 'rodadas_total' => $s['rodadas_total'],
            'cfg' => $s['cfg'], 'sou_host' => $souHost, 'eu' => $eu ? ['saiu' => (bool)(int)$eu['saiu']] : null,
            'n_participantes' => count(array_filter($D['parts'], fn($p) => !(int)$p['saiu']))];
    if ($souHost) $out['participantes'] = array_map(fn($p) => ['id' => (int)$p['usuario_id'], 'nome' => dmNomeCurto($p['nome']), 'saiu' => (bool)(int)$p['saiu'],
                                                              'ajustes' => lista((string)$p['acess_ajustes'])], $D['parts']); // só os ajustes, nunca o tipo de deficiência
    $out['mesas'] = [];
    foreach ($D['mesas'] as $m) {
        $minha = false;
        foreach ($m['jog'] as $j) if ($j['usuario_id'] === $u['id']) $minha = true;
        if (!$souHost && !$minha) continue;
        $out['mesas'][] = ['codigo' => $m['codigo'], 'nome' => $m['nome'], 'estado' => $m['estado'], 'placar' => $m['placar'], 'meta' => $m['meta'], 'vez' => $m['vez'],
                           'fim_rodada' => $m['fim_rodada'], 'vencedor' => $m['vencedor'], 'pecas_mesa' => $m['pecas_mesa'], 'rodada_n' => $m['rodada_n'], 'minha' => $minha,
                           'erros' => $souHost ? $m['erros'] : null,
                           'jogadores' => array_map(fn($j) => ['nome' => $souHost || $j['usuario_id'] === $u['id'] ? dmNomeCurto($j['nome']) : ($nomes[$j['usuario_id']] ?? 'Participante'),
                                                               'saiu' => (bool)$j['saiu'], 'eu' => $j['usuario_id'] === $u['id']], $m['jog'])];
    }
    $class = array_map(fn($c) => $c + ['nome' => $nomes[$c['usuario_id']] ?? 'Participante', 'eu' => $c['usuario_id'] === $u['id']], $D['class']);
    $out['classificacao'] = array_map(function ($c) { unset($c['usuario_id']); return $c; }, $souHost || $pub ? $class : array_values(array_filter($class, fn($c) => $c['eu'])));
    if ($s['quiz']) {
        $out['quiz'] = dsPublicoQuiz($s['quiz'], $souHost ? 'revelado' : $s['quiz_estado']) + ['n' => $s['quiz_n'], 'respostas' => count($D['quiz'])];
        $out['quiz']['estado'] = $s['quiz_estado'];   // o professor já vê o gabarito; os estudantes, só depois de revelar
        foreach ($D['quiz'] as $r) if ((int)$r['usuario_id'] === $u['id']) { $out['quiz']['minha'] = (int)$r['escolha']; if ($s['quiz_estado'] === 'revelado') $out['quiz']['acertei'] = (bool)(int)$r['acertou']; }
        if ($s['quiz_estado'] === 'revelado' || $souHost) {
            $dist = array_fill(0, count($s['quiz']['alternativas']), 0);
            foreach ($D['quiz'] as $r) if (isset($dist[(int)$r['escolha']])) $dist[(int)$r['escolha']]++;
            $out['quiz']['distribuicao'] = $dist;
        }
    }
    if ($souHost) {
        $out['dificuldades'] = array_map(fn($d) => ['funcao' => $d['funcao'], 'erros' => (int)$d['erros'], 'certos' => (int)$d['certos']], $D['dif']);
        $out['quiz_temas'] = array_map(fn($d) => ['tema' => $d['tema'], 'n' => (int)$d['n'], 'acertos' => (int)$d['ac']], $D['quiz_total']);
    }
    ok($out);
}

case 'rodada':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] === 'fim') erro(409, 'A atividade já terminou.');
        if ($s['tipo'] === 'campeonato' && $s['rodada'] >= $s['rodadas_total']) erro(409, 'Todas as rodadas do campeonato já foram jogadas: encerre para ver a classificação final.');
        dsNovaRodada($pdo, $s);
    });

case 'encerrar_rodada':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'jogando') erro(409, 'Não há rodada em andamento.');
        foreach (dsMesas($pdo, $s) as $m) dmmEncerrar($pdo, $m);
        dsSalvar($pdo, $s, ['estado' => 'intervalo', 'pausada' => 0]);
    });

case 'encerrar':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        foreach (dsMesas($pdo, $s) as $m) dmmEncerrar($pdo, $m);
        dsSalvar($pdo, $s, ['estado' => 'fim', 'pausada' => 0, 'quiz_estado' => $s['quiz'] ? 'revelado' : '']);
    });

case 'pausar':
case 'retomar':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $acao) {
        if ($s['estado'] !== 'jogando') erro(409, 'Não há rodada em andamento.');
        dsSalvar($pdo, $s, ['pausada' => $acao === 'pausar' ? 1 : 0]);
        foreach (dsMesas($pdo, $s) as $m) {
            // a vez não "vence" por ausência enquanto a sala estava parada
            dmmSalvar($pdo, $m, $acao === 'retomar' ? ['vez_desde_ms' => dmAgoraMs()] : []);
        }
    });

case 'mensagem':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        dsSalvar($pdo, $s, ['mensagem' => dmTexto($in['texto'] ?? '', 300)]);
        foreach (dsMesas($pdo, $s) as $m) if ($m['estado'] !== 'fim') dmmSalvar($pdo, $m, []);  // aparece também dentro das mesas
    });

case 'remover':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $uid = (int)($in['usuario_id'] ?? 0);
        $pdo->prepare('UPDATE domino_sala_part SET saiu = 1 WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $uid]);
        foreach (dsMesas($pdo, $s) as $m) if (dmmAssento($pdo, $m['id'], $uid) !== null) {
            $pdo->prepare('UPDATE domino_mesa_jog SET saiu = 1 WHERE mesa_id = ? AND usuario_id = ?')->execute([$m['id'], $uid]);
            dmmSalvar($pdo, $m, []);
        }
        dsSalvar($pdo, $s, []);
    });

case 'quiz_abrir':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $it = $in['item'] ?? null;
        if (!is_array($it)) erro(422, 'Escolha uma pergunta.');
        $alts = array_values(array_map(fn($a) => ['t' => dmTexto($a['t'] ?? '', 300), 'porque' => dmTexto($a['porque'] ?? '', 600)], (array)($it['alternativas'] ?? [])));
        $c = (int)($it['correta'] ?? -1);
        $enun = dmTexto($it['enunciado'] ?? '', 600);
        if ($enun === '' || count($alts) < 2 || count($alts) > 5 || $c < 0 || $c >= count($alts) || in_array('', array_column($alts, 't'), true)) erro(422, 'Pergunta incompleta.');
        $q = ['enunciado' => $enun, 'alternativas' => $alts, 'correta' => $c, 'tema' => preg_replace('/[^a-z]/', '', (string)($it['tema'] ?? '')) ?: 'funcoes'];
        dsSalvar($pdo, $s, ['quiz' => $q, 'quiz_n' => $s['quiz_n'] + 1, 'quiz_estado' => 'aberto']);
        foreach (dsMesas($pdo, $s) as $m) if ($m['estado'] !== 'fim') dmmSalvar($pdo, $m, []);  // o aviso da pergunta aparece dentro das mesas
    });

case 'quiz_revelar':
case 'quiz_fechar':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $acao) {
        if (!$s['quiz']) erro(409, 'Não há pergunta aberta.');
        dsSalvar($pdo, $s, $acao === 'quiz_revelar' ? ['quiz_estado' => 'revelado'] : ['quiz' => null, 'quiz_estado' => '']);
        foreach (dsMesas($pdo, $s) as $m) if ($m['estado'] !== 'fim') dmmSalvar($pdo, $m, []);
    });

case 'quiz_responder': {
    $exigePost();
    $s = dsSala($pdo, $in['codigo'] ?? '');
    if (!$s['quiz'] || $s['quiz_estado'] !== 'aberto' || (int)($in['n'] ?? 0) !== $s['quiz_n']) erro(409, 'A pergunta já fechou.');
    if (!(int)dmV($pdo, 'SELECT COUNT(*) FROM domino_sala_part WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [$s['id'], $u['id']])) erro(403, 'Entre na sala para responder.');
    $esc = (int)($in['escolha'] ?? -1);
    if ($esc < 0 || $esc >= count($s['quiz']['alternativas'])) erro(422, 'Alternativa inválida.');
    $st = $pdo->prepare('INSERT IGNORE INTO domino_sala_quiz (sala_id, n, usuario_id, escolha, acertou, tema) VALUES (?,?,?,?,?,?)');
    $st->execute([$s['id'], $s['quiz_n'], $u['id'], $esc, $esc === $s['quiz']['correta'] ? 1 : 0, $s['quiz']['tema']]);
    if ($st->rowCount() === 0) erro(409, 'Você já respondeu esta pergunta.');
    dsSalvar($pdo, $s, []);
    ok(['registrada' => true]);
}

case 'csv': {
    $pdo = dmDb();
    $s = dsSala($pdo, $_GET['codigo'] ?? '');
    if ($s['host_id'] !== $u['id'] && !$u['admin']) erro(403, 'Só o professor da sala exporta os resultados.');
    $nomes = [];
    foreach (dmQ($pdo, 'SELECT p.usuario_id, u.nome FROM domino_sala_part p JOIN usuarios u ON u.id = p.usuario_id WHERE p.sala_id = ?', [$s['id']]) as $p) $nomes[(int)$p['usuario_id']] = $p['nome'];
    $quiz = [];
    foreach (dmQ($pdo, 'SELECT usuario_id, COUNT(*) n, SUM(acertou) ac FROM domino_sala_quiz WHERE sala_id = ? GROUP BY usuario_id', [$s['id']]) as $q) $quiz[(int)$q['usuario_id']] = $q;
    $dif = [];
    foreach (dmQ($pdo, "SELECT l.usuario_id, l.funcao, COUNT(*) n FROM domino_lances l JOIN domino_mesas m ON m.id = l.mesa_id
                        WHERE m.sala_id = ? AND l.tipo = 'erro' GROUP BY l.usuario_id, l.funcao", [$s['id']]) as $d) $dif[(int)$d['usuario_id']][$d['funcao']] = (int)$d['n'];
    $class = dsClassificacao($pdo, $s);
    $vistos = array_column($class, 'usuario_id');
    foreach (array_keys($nomes) as $id) if (!in_array($id, $vistos, true)) $class[] = ['usuario_id' => $id, 'partidas' => 0, 'vitorias' => 0, 'rodadas' => 0, 'quimicos' => 0, 'jogadas' => 0, 'erros' => 0, 'pontos' => 0];
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="domino-sala-' . $s['codigo'] . '.csv"');
    $f = fopen('php://output', 'w');
    fwrite($f, "\xEF\xBB\xBF");
    fputcsv($f, ['Posição', 'Estudante', 'Pontos', 'Partidas', 'Vitórias', 'Rodadas vencidas', 'Pontos químicos', 'Encaixes certos', 'Encaixes recusados',
                 'Recusados: ácido', 'Recusados: base', 'Recusados: sal', 'Recusados: óxido', 'Perguntas respondidas', 'Perguntas certas'], ';', '"', '');
    foreach ($class as $i => $c) {
        $id = $c['usuario_id'];
        fputcsv($f, [$i + 1, $nomes[$id] ?? '?', $c['pontos'], $c['partidas'], $c['vitorias'], $c['rodadas'], $c['quimicos'], $c['jogadas'], $c['erros'],
                     $dif[$id]['acido'] ?? 0, $dif[$id]['base'] ?? 0, $dif[$id]['sal'] ?? 0, $dif[$id]['oxido'] ?? 0, (int)($quiz[$id]['n'] ?? 0), (int)($quiz[$id]['ac'] ?? 0)], ';', '"', '');
    }
    fclose($f);
    exit;
}

case 'excluir':
    $exigePost();
    dsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] === 'jogando') erro(409, 'Encerre a rodada antes de apagar a sala.');
        $pdo->prepare('DELETE FROM domino_salas WHERE id = ?')->execute([$s['id']]);
        srInvalidar('domino_sala', $s['codigo']);
    });

default:
    erro(404, 'Ação desconhecida.');
}
