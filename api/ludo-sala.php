<?php
/*
 * Ludo das Ligações Químicas — sala entre amigos (login obrigatório). Qualquer pessoa abre a sala, passa o código e joga junto, num tabuleiro só de até 6 pessoas.
 *   GET  ?acao=minhas                → salas que abri ou de que participei
 *   GET  ?acao=estado&codigo=&v=     → a sala para quem pergunta, com o tabuleiro (consultado a cada 2 s, sem banco)
 *   POST ?acao=criar { nome?, cfg } · entrar { codigo } · sair { codigo }
 *   No tabuleiro: rolar { codigo, p } · mover { codigo, p, i } · responder { codigo, p, alt }
 *   Quem abriu: config { cfg } · mesas (começa a partida) · parar · remover { usuario_id } · encerrar · excluir
 * Feita a partir de api/azocartas-sala.php. O dado sai do servidor, as jogadas são as do motor (api/_ludo_motor.php, igual ao do jogo)
 * e a resposta da carta é corrigida aqui. Quem sai ou fica sem sinal tem a vez jogada pelo computador. Cada pessoa vê só os próprios acertos.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_ludo.php';
require __DIR__ . '/_sala_rapida.php';

$estado = srEhEstado();
$u = $estado ? srUsuario() : exigirLogin();
$acao = (string)($_GET['acao'] ?? '');
$ler = in_array($acao, ['estado', 'minhas', 'relatorio'], true);
if (!$ler) exigirMetodo('POST');
$in = $ler ? [] : entradaJson(8000);
$pdo = $estado ? null : llDb();

const OS_MAX_LOTE = 30;
const OS_AUSENTE = 45000;   // sem sinal por este tempo (ms): o computador joga por essa pessoa até ela voltar
const OS_AMIGOS = 6;        // um tabuleiro tem até seis bases
const OS_PASSO = 1500;      // o computador joga um passo por vez, com uma pausa para todos verem

function osAgora(): int { return (int)round(microtime(true) * 1000); }
function osSala(PDO $pdo, $codigo, bool $travar = false): array {
    $r = nxQ($pdo, 'SELECT * FROM ldl_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''), [nxCodigo($codigo)]);
    if (!$r) erro(404, 'Sala não encontrada. Confira o código.');
    $s = $r[0];
    foreach (['id', 'host_id', 'ngrupos', 'pausada', 'lote', 'versao'] as $k) $s[$k] = (int)$s[$k];
    $s['cfg'] = osCfg(osAmigos(json_decode($s['cfg'], true) ?: []));
    return $s;
}
/* as regras da partida, sempre dentro do que existe no jogo */
function osCfg($c): array {
    $c = is_array($c) ? $c : [];
    $um = fn(string $k, array $L) => in_array($c[$k] ?? null, $L, true) ? $c[$k] : $L[0];
    $sim = fn(string $k, bool $p) => isset($c[$k]) ? !empty($c[$k]) : $p;
    return ['nb' => $um('nb', [4, 5, 6]), 'torres' => $sim('torres', true), 'bonus' => $sim('bonus', true), 'equipes' => $sim('equipes', false), 'completar' => $sim('completar', false),
        'inclusivo' => $sim('inclusivo', true), 'conjunto' => $um('conjunto', ['todas', 'originais']), 'amigos' => true];
}
function osMudou(PDO $pdo, array $s, string $mais = '', array $par = []): void {
    nxX($pdo, "UPDATE ldl_salas SET versao = versao + 1$mais WHERE id = ?", [...$par, $s['id']]);
    srInvalidar('ldl', $s['codigo']);
}
/* tudo que muda a sala trava a linha dela: uma resposta nunca entra depois de o gabarito sair */
function osTransacao(PDO $pdo, $codigo, callable $fn): void {
    $pdo->beginTransaction();
    try { $fn(osSala($pdo, $codigo, true)); $pdo->commit(); }
    catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    ok();
}
function osHost(PDO $pdo, array $u, array $in, callable $fn, bool $aberta = true): void {
    osTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($u, $fn, $aberta) {
        if ($s['host_id'] !== $u['id']) erro(403, 'Só quem criou a sala pode fazer isso.');
        if ($aberta && $s['estado'] !== 'aberta') erro(409, 'Esta sala já foi encerrada.');
        $fn($s);
    });
}
/* sala entre amigos: todos num tabuleiro só */
function osAmigos(array $c): array { return ['amigos' => true] + $c; }

/* ---------- as mesas ---------- */

/* assentos: [assento => usuário]; quem saiu, foi retirado ou apagou a conta fica fora, e o computador joga no lugar */
function osMesaDoBanco(PDO $pdo, int $sala, int $lote, int $num, bool $travar = false): ?array {
    $r = nxQ($pdo, 'SELECT id, num, jogo, reg, versao, vez_ms FROM ldl_mesas WHERE sala_id = ? AND lote = ? AND num = ?' . ($travar ? ' FOR UPDATE' : ''), [$sala, $lote, $num]);
    if (!$r) return null;
    return ['id' => (int)$r[0]['id'], 'num' => (int)$r[0]['num'], 'versao' => (int)$r[0]['versao'], 'vez_ms' => (int)$r[0]['vez_ms'], 'j' => json_decode($r[0]['jogo'], true), 'reg' => json_decode($r[0]['reg'], true) ?: []];
}
function osChave(string $cod, int $lote, int $num): string { return $cod . sprintf('%02d%02d', $lote, $num); }
function osMesa(string $cod, array $s, int $num): ?array {
    $d = srDados('ldlm', osChave($cod, $s['lote'], $num), fn() => ['m' => osMesaDoBanco(llDb(), $s['id'], $s['lote'], $num)], fn($d) => !empty($d['m']['j']['fim']));
    return $d['m'];
}
/* a mesa que acabou de mudar já vai pronta para o arquivo que todos leem: nenhuma jogada custa uma segunda ida ao banco */
function osGuardar(string $cod, int $lote, array $m): void {
    $f = @fopen(srArq('ldlm', osChave($cod, $lote, $m['num'])), 'c+');
    if (!$f) return;
    flock($f, LOCK_EX);
    $tem = json_decode((string)stream_get_contents($f), true);
    if (($tem['d']['m']['versao'] ?? 0) < $m['versao']) { rewind($f); ftruncate($f, 0); fwrite($f, (string)json_encode(['ate' => time() + ($m['j']['fim'] ? 600 : 60), 'd' => ['m' => $m]], JSON_UNESCAPED_UNICODE)); fflush($f); }
    flock($f, LOCK_UN); fclose($f);
}
/* trava a mesa, deixa $fn mexer nela e grava. $fn devolve o que vai na resposta; null = nada mudou */
function osNaMesa(PDO $pdo, array $s, int $num, callable $fn): ?array {
    if ($s['estado'] !== 'aberta' || $s['atividade'] !== 'mesas') erro(409, 'Esta partida já terminou.');
    if ($s['pausada']) erro(409, 'A sala está em pausa.');
    $pdo->beginTransaction();
    try {
        $m = osMesaDoBanco($pdo, $s['id'], $s['lote'], $num, true);
        if (!$m) erro(404, 'Mesa não encontrada.');
        $as = []; foreach (nxQ($pdo, 'SELECT j.assento, j.usuario_id FROM ldl_mesa_jog j JOIN ldl_sala_part p ON p.sala_id = ? AND p.usuario_id = j.usuario_id AND p.saiu = 0 WHERE j.mesa_id = ?', [$s['id'], $m['id']]) as $r) $as[(int)$r['assento']] = (int)$r['usuario_id'];
        $vez = $m['j']['E']['vez'] . '.' . $m['j']['p'];
        $r = $fn($m, $as);
        if ($r === null) { $pdo->rollBack(); return null; }
        $m['versao']++;
        if ($vez !== $m['j']['E']['vez'] . '.' . $m['j']['p']) $m['vez_ms'] = osAgora();
        nxX($pdo, 'UPDATE ldl_mesas SET jogo = ?, reg = ?, venceu = ?, versao = ?, vez_ms = ? WHERE id = ?', [json_encode($m['j'], JSON_UNESCAPED_UNICODE), json_encode($m['reg']), $m['j']['fim']['venceu'] ?? -1, $m['versao'], $m['vez_ms'], $m['id']]);
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    osGuardar($s['codigo'], $s['lote'], $m);
    return $r;
}
/* quem está na mesa e deu sinal há pouco */
function osPresentes(array $as, array $vistos): array { $a = osAgora(); return array_keys(array_filter($as, fn($id) => $a - (int)($vistos[$id] ?? 0) < OS_AUSENTE)); }
/* a vez parada anda sozinha: a de quem caiu, saiu ou é do computador. Só quando alguém do tabuleiro está presente */
function osParada(array $m, array $as, array $vistos): bool {
    $j = $m['j']; if ($j['fim'] || $j['fase'] === 'fim') return false;
    $on = osPresentes($as, $vistos); if (!$on) return false;
    return !in_array($j['E']['vez'], $on, true) && osAgora() - $m['vez_ms'] > OS_PASSO;
}
function osAnda(array &$m, array $as, array $vistos): ?array { if (!osParada($m, $as, $vistos)) return null; llAuto($m['j']); return []; }
/* o tabuleiro visto por quem está nele ($eu). Nada aqui é segredo: as peças e as cartas estão à vista de todos, como no jogo de papel */
function osVista(array $m, array $nomes, array $on, ?int $eu): array {
    $j = $m['j'];
    $o = ['num' => $m['num'], 'nomes' => $nomes, 'on' => $on, 'E' => $j['E'], 'fase' => $j['fase'], 'L' => $j['L'], 'bonus' => $j['bonus'], 'carta' => $j['carta'], 'ultCarta' => $j['ultCarta'],
        'anda' => $j['anda'] ?? null, 'dado' => $j['dado'], 'dadoP' => $j['dadoP'] ?? 0, 'p' => $j['p'], 'fim' => $j['fim'], 'lugares' => $j['lugares'], 'inclusivo' => $j['cfg']['inclusivo'], 'historico' => array_slice($j['hist'], 0, $eu === null ? 8 : 30)];
    if ($eu === null) return $o;
    // os próprios acertos só voltam no fim da partida
    return $o + ['eu' => $eu, 'reg' => $j['fim'] ? array_values(array_filter($m['reg'], fn($r) => $r[0] === $eu)) : []];
}
/* a jogada de quem pergunta: acha a mesa da pessoa e confere se é a vez dela */
function osJogada(PDO $pdo, array $u, array $in, bool $minhaVez, callable $fn): void {
    $s = osSala($pdo, $in['codigo'] ?? '');
    $num = (int)nxV($pdo, 'SELECT m.num FROM ldl_mesa_jog j JOIN ldl_mesas m ON m.id = j.mesa_id WHERE m.sala_id = ? AND m.lote = ? AND j.usuario_id = ?', [$s['id'], $s['lote'], $u['id']]);
    if (!$num) erro(403, 'Você não está no tabuleiro desta partida.');
    $r = osNaMesa($pdo, $s, $num, function (&$m, $as) use ($u, $in, $minhaVez, $fn) {
        $eu = array_search($u['id'], $as, true);
        if ($eu === false) erro(403, 'Entre na sala de novo para voltar ao tabuleiro.');
        if ($m['j']['fim']) erro(409, 'Esta partida já terminou.');
        if ($minhaVez) {
            if ($m['j']['E']['vez'] !== $eu || nxInt($in['p'] ?? -1) !== $m['j']['p']) erro(409, 'O tabuleiro mudou. Confira de quem é a vez.');
        }
        return $fn($m, $eu, $as);
    });
    ok($r ?? []);
}

switch ($acao) {

case 'criar': {
    $nome = nxTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 3) $nome = 'Partida de ' . nxNomeCurto($u['nome'] ?? '');
    if (limiteEstourado('ld_sc_' . $u['id'], 30, 60)) erro(429, 'Muitas salas criadas na última hora.');
    $cod = nxNovoCodigo($pdo, 'ldl_salas');
    nxX($pdo, 'INSERT INTO ldl_salas (codigo, host_id, nome, ngrupos, cfg) VALUES (?, ?, ?, 0, ?)', [$cod, $u['id'], $nome, json_encode(osCfg(osAmigos(is_array($in['cfg'] ?? null) ? $in['cfg'] : [])))]);
    // quem abre a sala senta na mesa como os outros
    nxX($pdo, 'INSERT INTO ldl_sala_part (sala_id, usuario_id, grupo) VALUES (?, ?, 0)', [(int)$pdo->lastInsertId(), $u['id']]);
    srPresenca('ldl', $cod, $u['id']);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    $c = "SELECT s.codigo, s.nome, s.estado, s.lote partidas, DATE_FORMAT(s.criada_em, '%d/%m/%Y') criada_em, s.host_id = ? abri";
    $L = nxQ($pdo, "$c FROM ldl_sala_part p JOIN ldl_salas s ON s.id = p.sala_id WHERE p.usuario_id = ? AND p.saiu < 2 ORDER BY s.id DESC LIMIT 30", [$u['id'], $u['id']]);
    foreach ($L as &$s) { $s['abri'] = (bool)$s['abri']; $s['partidas'] = (int)$s['partidas']; }
    unset($s);
    ok(['salas' => $L]);
}

case 'entrar':
    if (limiteEstourado('ld_en_' . $u['id'], 60, 60)) erro(429, 'Muitas tentativas. Aguarde um pouco.');
    osTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u) {
        $ja = nxQ($pdo, 'SELECT saiu FROM ldl_sala_part WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]);
        if ($ja && (int)$ja[0]['saiu'] === 2) erro(403, 'Quem abriu a sala retirou você. Converse com essa pessoa.');
        if ($s['estado'] !== 'aberta') { if ($ja) return; erro(409, 'Esta sala já terminou.'); }   // quem participou ainda pode ver o resultado
        $cheia = fn() => (int)nxV($pdo, 'SELECT COUNT(*) FROM ldl_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]) >= OS_AMIGOS;
        if ($ja) { if ((int)$ja[0]['saiu'] === 0) return; if ($cheia()) erro(409, 'A sala está cheia: o tabuleiro tem lugar para ' . OS_AMIGOS . ' pessoas.'); nxX($pdo, 'UPDATE ldl_sala_part SET saiu = 0 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]); }
        else {
            if ((int)nxV($pdo, 'SELECT COUNT(*) FROM ldl_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]) >= OS_AMIGOS) erro(409, 'A sala está cheia: o tabuleiro tem lugar para ' . OS_AMIGOS . ' pessoas.');
            nxX($pdo, 'INSERT INTO ldl_sala_part (sala_id, usuario_id, grupo) VALUES (?, ?, 0)', [$s['id'], $u['id']]);
        }
        srPresenca('ldl', $s['codigo'], $u['id']);
        osMudou($pdo, $s);
    });

case 'sair':
    // sempre permitido, mesmo no meio de uma partida: ninguém fica preso na sala
    osTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u) {
        if (nxX($pdo, 'UPDATE ldl_sala_part SET saiu = 1 WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [$s['id'], $u['id']])) osMudou($pdo, $s);
    });

/* ======================= na mesa ======================= */

case 'rolar':
    osJogada($pdo, $u, $in, true, function (&$m) { if ($m['j']['fase'] !== 'rolar') erro(409, 'Agora não é hora de lançar o dado.'); llRolar($m['j']); $m['j']['p']++; return ['dado' => $m['j']['dado']]; });

case 'mover':
    osJogada($pdo, $u, $in, true, function (&$m) use ($in) {
        $i = nxInt($in['i'] ?? -1);
        if ($m['j']['fase'] !== 'mover' || !isset($m['j']['L'][$i])) erro(422, 'Esta jogada não vale agora.');
        llMover($m['j'], $i); $m['j']['p']++; return [];
    });

case 'responder':
    osJogada($pdo, $u, $in, true, function (&$m, $eu) use ($in) {
        if ($m['j']['fase'] !== 'carta') erro(409, 'Não há carta esperando resposta.');
        $id = $m['j']['carta']['id']; $r = llResponder($m['j'], nxInt($in['alt'] ?? -1), true);
        $m['reg'][] = [$eu, $id, $r['ok'] ? 1 : 0]; $m['j']['p']++;
        return $r;
    });

/* ======================= o que todos consultam ======================= */

case 'estado': {
    $cod = nxCodigo($_GET['codigo'] ?? '');
    $D = srDados('ldl', $cod, function () use ($cod) {
        $pdo = llDb(); $s = osSala($pdo, $cod);
        $mesas = [];      // as mesas da partida atual e quem senta em cada uma
        foreach (nxQ($pdo, 'SELECT m.num, j.assento, j.usuario_id FROM ldl_mesas m LEFT JOIN ldl_mesa_jog j ON j.mesa_id = m.id WHERE m.sala_id = ? AND m.lote = ? ORDER BY m.num, j.assento', [$s['id'], $s['lote']]) as $r) { $mesas[(int)$r['num']] ??= []; if ($r['usuario_id'] !== null) $mesas[(int)$r['num']][(int)$r['assento']] = (int)$r['usuario_id']; }
        return ['s' => $s, 'mesas' => $mesas,
            'parts' => nxQ($pdo, 'SELECT p.usuario_id, p.grupo, p.saiu, u.nome FROM ldl_sala_part p JOIN usuarios u ON u.id = p.usuario_id WHERE p.sala_id = ? ORDER BY u.nome', [$s['id']])] + llContas($pdo, $s['id'], $s['lote']);
    }, fn($d) => $d['s']['estado'] !== 'aberta');

    $s = $D['s']; $host = $s['host_id'] === $u['id']; $agora = osAgora();
    $vistos = srPresenca('ldl', $cod, $u['id']);
    $eu = null; $dentro = []; $todos = []; $retirado = false;
    foreach ($D['parts'] as $p) {
        $id = (int)$p['usuario_id']; $todos[$id] = nxNomeCurto($p['nome']);
        if ((int)$p['saiu'] === 0) $dentro[$id] = $p;
        if ($id === $u['id']) { if ((int)$p['saiu'] === 0) $eu = $p; $retirado = (int)$p['saiu'] === 2; }
    }
    $base = ['mudou' => true, 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'estado' => $s['estado'], 'sou_host' => $host, 'amigos' => $s['cfg']['amigos']];
    if (!$host && !$eu) ok($base + ['v' => 'f' . $s['versao'], 'fora' => true, 'retirado' => $retirado]);

    // a sala tem uma mesa só: quem abriu e quem joga veem a mesa da partida
    $M = []; $num = 0;
    foreach ($D['mesas'] as $n => $as) if ($host || in_array($u['id'], $as, true)) { $M[$n] = null; if (in_array($u['id'], $as, true)) $num = $n; }
    $viva = $s['estado'] === 'aberta' && $s['atividade'] === 'mesas' && !$s['pausada'];
    foreach ($M as $n => $_) {
        $m = osMesa($cod, $s, $n); if (!$m) { unset($M[$n]); continue; }
        $as = array_filter($D['mesas'][$n], fn($id) => isset($dentro[$id]));
        if ($viva && osParada($m, $as, $vistos)) { osNaMesa(llDb(), $s, $n, fn(&$x, $as) => osAnda($x, $as, $vistos)); $m = osMesa($cod, $s, $n) ?? $m; }
        $M[$n] = $m;
    }
    $v = $s['versao'] . '.' . array_sum(array_column($M, 'versao')) . '.' . $s['lote'];
    if ($num) $v .= '.' . implode('', osPresentes($D['mesas'][$num], $vistos));
    if (($_GET['v'] ?? '') === $v) ok(['mudou' => false]);

    // os acertos: as partidas anteriores vêm prontas; a mesa de agora entra aqui
    $pes = $D['pes'];
    if ($s['estado'] !== 'aberta' && !$host) foreach ($D['mesas'] as $n => $_) $M[$n] ??= osMesa($cod, $s, $n);
    foreach ($M as $n => $m) if ($m) llSomaMesa($pes, $D['mesas'][$n], $m['reg'], $m['j']['fim']['venceu'] ?? -1);

    $out = $base + ['v' => $v, 'atividade' => $s['atividade'], 'cfg' => $s['cfg'], 'participantes' => count($dentro), 'partidas' => $s['lote'], 'eu' => null, 'dono' => $todos[$s['host_id']] ?? ''];
    if ($eu) $out['eu'] = $pes[$u['id']] ?? ['jogos' => 0, 'venceu' => 0, 'cartas' => 0, 'certas' => 0];      // só os próprios acertos
    $vista = fn($n, $sentado) => osVista($M[$n], array_map(fn($q) => isset($D['mesas'][$n][$q]) ? ($todos[$D['mesas'][$n][$q]] ?? 'Computador') : 'Computador', array_keys($M[$n]['j']['E']['bases'])), array_map('intval', osPresentes(array_filter($D['mesas'][$n], fn($id) => isset($dentro[$id])), $vistos)), $sentado);
    // todos veem quem está na sala; quem abriu também recebe o número de cada pessoa, para poder retirar alguém
    $out['gente'] = array_values(array_map(fn($id) => ['nome' => $todos[$id], 'dono' => $id === $s['host_id'], 'eu' => $id === $u['id'], 'on' => $agora - (int)($vistos[$id] ?? 0) < 20000] + ($host ? ['id' => $id] : []), array_keys($dentro)));
    if ($s['atividade'] === 'mesas') {
        $out['mesa'] = $num && $M[$num] ? $vista($num, (int)array_search($u['id'], $D['mesas'][$num], true)) : null;
        $out['acabou'] = !array_filter($M, fn($m) => $m && !$m['j']['fim']);
    }
    ok($out);
}

/* ======================= quem abriu a sala ======================= */

case 'config':
    osHost($pdo, $u, $in, function ($s) use ($pdo, $in) {
        if ($s['atividade'] === 'mesas') erro(409, 'As regras mudam entre uma partida e outra.');
        osMudou($pdo, $s, ', cfg = ?', [json_encode(osCfg(osAmigos(is_array($in['cfg'] ?? null) ? $in['cfg'] : [])))]);
    });

case 'mesas':
    osHost($pdo, $u, $in, function ($s) use ($pdo) {
        if ($s['atividade'] === 'mesas' && (int)nxV($pdo, 'SELECT COUNT(*) FROM ldl_mesas WHERE sala_id = ? AND lote = ? AND venceu < 0', [$s['id'], $s['lote']])) erro(409, 'A partida ainda está em jogo. Termine antes de começar outra.');
        if ($s['lote'] >= OS_MAX_LOTE) erro(409, 'Esta sala chegou a ' . OS_MAX_LOTE . ' partidas. Abra outra sala.');
        $c = $s['cfg']; $vistos = srPresenca('ldl', $s['codigo']); $agora = osAgora(); $L = [];
        foreach (nxQ($pdo, 'SELECT usuario_id FROM ldl_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]) as $r)
            if ($agora - (int)($vistos[$r['usuario_id']] ?? 0) < OS_AUSENTE) $L[] = (int)$r['usuario_id'];
        $sozinho = $c['completar'] || $c['equipes'];
        if (count($L) < ($sozinho ? 1 : 2)) erro(422, 'Uma partida precisa de pelo menos duas pessoas com a sala aberta no aparelho (ou marque "completar com o computador").');
        $L = array_slice(llEmbaralhar($L), 0, OS_AMIGOS);
        $j = llNova(count($L), $c); $lote = $s['lote'] + 1;
        nxX($pdo, "INSERT INTO ldl_mesas (sala_id, lote, num, jogo, reg, vez_ms) VALUES (?, ?, 1, ?, '[]', ?)", [$s['id'], $lote, json_encode($j), $agora]);
        $mid = (int)$pdo->lastInsertId();
        foreach ($L as $i => $id) nxX($pdo, 'INSERT INTO ldl_mesa_jog (mesa_id, assento, usuario_id) VALUES (?, ?, ?)', [$mid, $j['lugares'][$i], $id]);
        osMudou($pdo, $s, ", lote = ?, atividade = 'mesas', pausada = 0", [$lote]);
    });

case 'parar':
    osHost($pdo, $u, $in, function ($s) use ($pdo) {
        osMudou($pdo, $s, ", atividade = 'espera', pausada = 0");
    });

case 'remover':
    osHost($pdo, $u, $in, function ($s) use ($pdo, $in) {
        if (nxX($pdo, 'UPDATE ldl_sala_part SET saiu = 2 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], nxInt($in['usuario_id'] ?? 0)])) osMudou($pdo, $s);
    });

case 'encerrar':
    osHost($pdo, $u, $in, function ($s) use ($pdo) {
        osMudou($pdo, $s, ", estado = 'encerrada', atividade = 'espera', pausada = 0, encerrada_em = NOW()");
    });

case 'excluir':
    osHost($pdo, $u, $in, function ($s) use ($pdo) {
        foreach (nxQ($pdo, 'SELECT lote, num FROM ldl_mesas WHERE sala_id = ?', [$s['id']]) as $m) srLimpar('ldlm', osChave($s['codigo'], (int)$m['lote'], (int)$m['num']));
        nxX($pdo, 'DELETE FROM ldl_salas WHERE id = ?', [$s['id']]);
        srInvalidar('ldl', $s['codigo']);
    }, false);

default:
    erro(404, 'Ação desconhecida.');
}
