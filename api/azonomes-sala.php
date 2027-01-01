<?php
/*
 * AzoNomes — sala entre amigos (login obrigatório). Qualquer pessoa abre a sala, passa o código e joga junto, numa mesa só de até 8 pessoas.
 *   GET  ?acao=minhas                → salas que abri ou de que participei
 *   GET  ?acao=estado&codigo=&v=     → a sala para quem pergunta, com a própria mesa (consultado a cada 2 s, sem banco)
 *   POST ?acao=criar { nome?, cfg } · entrar { codigo } · sair { codigo }
 *   Na mesa: jogar { codigo, p, id, cor?, troca?, motivo?, disse?, desafio? } · comprar { p } · passar { p } · gritar · flagrar { alvo } · bater { ms }
 *   Quem abriu: config { cfg } · mesas (começa a partida) · parar · remover { usuario_id } · encerrar · excluir
 * Feita a partir de api/oxicartas-sala.php: as mesmas regras da mesa (api/_oxicartas_motor.php) com o baralho do AzoNomes (cartas de nome, tipo CN).
 * O servidor embaralha, guarda as mãos e confere cada jogada: ninguém recebe as cartas dos outros. Cada pessoa vê só os próprios acertos.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_azonomes.php';
require __DIR__ . '/_sala_rapida.php';

$estado = srEhEstado();
$u = $estado ? srUsuario() : exigirLogin();
$acao = (string)($_GET['acao'] ?? '');
$ler = in_array($acao, ['estado', 'minhas', 'relatorio'], true);
if (!$ler) exigirMetodo('POST');
$in = $ler ? [] : entradaJson(8000);
$pdo = $estado ? null : anDb();

const OS_MAX_LOTE = 30;
const OS_AUSENTE = 45000;   // sem sinal por este tempo (ms): o computador joga por essa pessoa até ela voltar
const OS_AMIGOS = 8;        // sala entre amigos: todos na mesma mesa
const OS_TAPA = 12000;      // prazo para todos baterem na mesa

function osAgora(): int { return (int)round(microtime(true) * 1000); }
function osSala(PDO $pdo, $codigo, bool $travar = false): array {
    $r = nxQ($pdo, 'SELECT * FROM azn_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''), [nxCodigo($codigo)]);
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
    $f = array_values(array_intersect(OC_FUNCOES, is_array($c['funcoes'] ?? null) ? array_filter($c['funcoes'], 'is_string') : []));
    return ['modo' => $um('modo', ['aprender', 'classico', 'avaliar']), 'mao' => $um('mao', [7, 5, 6, 8]), 'criterio' => $um('criterio', ['cor-ou-funcao', 'so-funcao']),
        'just' => $um('just', ['cada', 'uma', 'nao']), 'multa' => $um('multa', [2, 1, 0]), 'tapa' => $um('tapa', ['69', '9', 'nao']), 'tapaMulta' => $um('tapaMulta', [1, 2, 3]),
        'desafio' => $um('desafio', [1, 2, 3, 0]), 'acumula' => !empty($c['acumula']), 'zero' => !isset($c['zero']) || !empty($c['zero']),
        'funcoes' => count($f) >= 2 ? $f : OC_FUNCOES, 'porMesa' => max(2, min(9, nxInt($c['porMesa'] ?? 4))), 'formar' => $um('formar', ['sortear', 'equipes']), 'amigos' => !empty($c['amigos'])];
}
function osMudou(PDO $pdo, array $s, string $mais = '', array $par = []): void {
    nxX($pdo, "UPDATE azn_salas SET versao = versao + 1$mais WHERE id = ?", [...$par, $s['id']]);
    srInvalidar('azn', $s['codigo']);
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
/* sala entre amigos: todos numa mesa só, sem equipes */
function osAmigos(array $c): array { return ['amigos' => true, 'porMesa' => 9, 'formar' => 'sortear'] + $c; }

/* ---------- as mesas ---------- */

/* assentos: [assento => usuário]; quem saiu, foi retirado ou apagou a conta fica fora, e o computador joga no lugar */
function osMesaDoBanco(PDO $pdo, int $sala, int $lote, int $num, bool $travar = false): ?array {
    $r = nxQ($pdo, 'SELECT id, num, jogo, reg, versao, vez_ms FROM azn_mesas WHERE sala_id = ? AND lote = ? AND num = ?' . ($travar ? ' FOR UPDATE' : ''), [$sala, $lote, $num]);
    if (!$r) return null;
    return ['id' => (int)$r[0]['id'], 'num' => (int)$r[0]['num'], 'versao' => (int)$r[0]['versao'], 'vez_ms' => (int)$r[0]['vez_ms'], 'j' => json_decode($r[0]['jogo'], true), 'reg' => json_decode($r[0]['reg'], true) ?: []];
}
function osChave(string $cod, int $lote, int $num): string { return $cod . sprintf('%02d%02d', $lote, $num); }
function osMesa(string $cod, array $s, int $num): ?array {
    $d = srDados('aznm', osChave($cod, $s['lote'], $num), fn() => ['m' => osMesaDoBanco(anDb(), $s['id'], $s['lote'], $num)], fn($d) => !empty($d['m']['j']['fim']));
    return $d['m'];
}
/* a mesa que acabou de mudar já vai pronta para o arquivo que todos leem: nenhuma jogada custa uma segunda ida ao banco */
function osGuardar(string $cod, int $lote, array $m): void {
    $f = @fopen(srArq('aznm', osChave($cod, $lote, $m['num'])), 'c+');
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
        $as = []; foreach (nxQ($pdo, 'SELECT j.assento, j.usuario_id FROM azn_mesa_jog j JOIN azn_sala_part p ON p.sala_id = ? AND p.usuario_id = j.usuario_id AND p.saiu = 0 WHERE j.mesa_id = ?', [$s['id'], $m['id']]) as $r) $as[(int)$r['assento']] = (int)$r['usuario_id'];
        $vez = $m['j']['vez'] . '.' . $m['j']['p'];
        $r = $fn($m, $as);
        if ($r === null) { $pdo->rollBack(); return null; }
        $m['versao']++;
        if ($vez !== $m['j']['vez'] . '.' . $m['j']['p'] || $r === ['tapa']) $m['vez_ms'] = osAgora();
        nxX($pdo, 'UPDATE azn_mesas SET jogo = ?, reg = ?, venceu = ?, versao = ?, vez_ms = ? WHERE id = ?', [json_encode($m['j'], JSON_UNESCAPED_UNICODE), json_encode($m['reg']), $m['j']['fim']['venceu'] ?? -1, $m['versao'], $m['vez_ms'], $m['id']]);
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    osGuardar($s['codigo'], $s['lote'], $m);
    return $r;
}
/* quem está na mesa e deu sinal há pouco */
function osPresentes(array $as, array $vistos): array { $a = osAgora(); return array_keys(array_filter($as, fn($id) => $a - (int)($vistos[$id] ?? 0) < OS_AUSENTE)); }
function osAbreTapa(array &$m, ?array $ev): void { if ($ev && $ev['fez'] === 'tapa' && !$m['j']['fim']) $m['j']['tapa'] = ['id' => $ev['id'], 'ate' => osAgora() + OS_TAPA, 'ms' => (object)[]]; }
/* fecha o tapa quando todos os presentes bateram ou o prazo acabou. ms = -1: joga sem corrida e nunca é o último */
function osFechaTapa(array &$m, array $presentes): bool {
    $t = $m['j']['tapa']; $ms = (array)$t['ms'];
    $falta = array_values(array_filter($presentes, fn($q) => !isset($ms[$q])));
    if ($falta && osAgora() < $t['ate']) return false;
    $corre = array_filter($ms, fn($v) => $v >= 0); $ult = null;
    if (count($corre) + count($falta) > 1) {
        if (count($falta) === 1) $ult = $falta[0];
        elseif (!$falta) { $L = array_keys($corre, max($corre)); if (count($L) === 1) $ult = (int)$L[0]; }
    }
    $m['j']['tapa'] = null; $m['j']['p']++;
    if ($ult !== null) ocTapa($m['j'], $ult); else ocAnota($m['j'], ['quem' => -1, 'fez' => 'empate']);
    return true;
}
/* o que está parado anda sozinho: o tapa que venceu o prazo e a vez de quem caiu ou saiu. Só quando alguém da mesa está presente */
function osParada(array $m, array $as, array $vistos): bool {
    $j = $m['j']; if ($j['fim']) return false;
    $on = osPresentes($as, $vistos); if (!$on) return false;
    if ($j['tapa']) return osAgora() >= $j['tapa']['ate'] || !array_diff($on, array_keys((array)$j['tapa']['ms']));
    return !in_array($j['vez'], $on, true) && osAgora() - $m['vez_ms'] > 2500;
}
function osAnda(array &$m, array $as, array $vistos): ?array {
    if (!osParada($m, $as, $vistos)) return null;
    if ($m['j']['tapa']) { osFechaTapa($m, osPresentes($as, $vistos)); return ['tapa']; }
    osAbreTapa($m, ocAuto($m['j'])); return [];
}
/* a mesa vista por quem está sentado nela ($eu) */
function osVista(array $m, array $nomes, array $on, ?int $eu): array {
    $j = $m['j']; $t = $j['tapa'];
    $o = ['num' => $m['num'], 'nomes' => $nomes, 'on' => $on, 'qtd' => array_map('count', $j['maos']), 'topo' => ocTopo($j), 'cor' => $j['cor'], 'vez' => $j['vez'], 'sentido' => $j['sentido'], 'monte' => count($j['monte']),
        'pend' => $j['pend'], 'gritou' => $j['gritou'], 'fim' => $j['fim'], 'jogadas' => $j['jogadas'], 'historico' => array_slice($j['historico'], 0, $eu === null ? 6 : 20), 'p' => $j['p'],
        'tapa' => $t ? ['id' => $t['id'], 'bateram' => array_map('intval', array_keys((array)$t['ms']))] : null];
    if ($eu === null) return $o;
    // as próprias respostas só voltam no fim: no modo Avaliação, nada adianta o gabarito
    return $o + ['eu' => $eu, 'mao' => $j['maos'][$eu], 'pendTipo' => $j['pendTipo'], 'comprou' => $j['comprou'] && $j['vez'] === $eu,
        'c' => $j['c'], 'reg' => $j['fim'] ? array_values(array_filter($m['reg'], fn($r) => $r[0] === $eu)) : [], 'justas' => array_values(array_unique(array_column(array_filter($m['reg'], fn($r) => $r[0] === $eu && $r[1] === 'j'), 2)))];
}
/* a jogada de quem pergunta: acha a mesa da pessoa e confere se é a vez dela */
function osJogada(PDO $pdo, array $u, array $in, bool $minhaVez, callable $fn): void {
    $s = osSala($pdo, $in['codigo'] ?? '');
    $num = (int)nxV($pdo, 'SELECT m.num FROM azn_mesa_jog j JOIN azn_mesas m ON m.id = j.mesa_id WHERE m.sala_id = ? AND m.lote = ? AND j.usuario_id = ?', [$s['id'], $s['lote'], $u['id']]);
    if (!$num) erro(403, 'Você não está em nenhuma mesa desta partida.');
    $r = osNaMesa($pdo, $s, $num, function (&$m, $as) use ($u, $in, $minhaVez, $fn) {
        $eu = array_search($u['id'], $as, true);
        if ($eu === false) erro(403, 'Entre na sala de novo para voltar à mesa.');
        if ($m['j']['fim']) erro(409, 'Esta partida já terminou.');
        if ($minhaVez) {
            if ($m['j']['tapa']) erro(409, 'Antes, todos batem na mesa.');
            if ($m['j']['vez'] !== $eu || nxInt($in['p'] ?? -1) !== $m['j']['p']) erro(409, 'A mesa mudou. Confira de quem é a vez.');
        }
        return $fn($m, $eu, $as);
    });
    ok($r ?? []);
}
function osFuncao($f): string { if (!is_string($f) || !in_array($f, OC_FUNCOES, true)) erro(422, 'Escolha uma das quatro funções.'); return $f; }

switch ($acao) {

case 'criar': {
    $nome = nxTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 3) $nome = 'Partida de ' . nxNomeCurto($u['nome'] ?? '');
    if (limiteEstourado('an_sc_' . $u['id'], 30, 60)) erro(429, 'Muitas salas criadas na última hora.');
    $cod = nxNovoCodigo($pdo, 'azn_salas');
    nxX($pdo, 'INSERT INTO azn_salas (codigo, host_id, nome, ngrupos, cfg) VALUES (?, ?, ?, 0, ?)', [$cod, $u['id'], $nome, json_encode(osCfg(osAmigos(is_array($in['cfg'] ?? null) ? $in['cfg'] : [])))]);
    // quem abre a sala senta na mesa como os outros
    nxX($pdo, 'INSERT INTO azn_sala_part (sala_id, usuario_id, grupo) VALUES (?, ?, 0)', [(int)$pdo->lastInsertId(), $u['id']]);
    srPresenca('azn', $cod, $u['id']);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    $c = "SELECT s.codigo, s.nome, s.estado, s.lote partidas, DATE_FORMAT(s.criada_em, '%d/%m/%Y') criada_em, s.host_id = ? abri";
    $L = nxQ($pdo, "$c FROM azn_sala_part p JOIN azn_salas s ON s.id = p.sala_id WHERE p.usuario_id = ? AND p.saiu < 2 ORDER BY s.id DESC LIMIT 30", [$u['id'], $u['id']]);
    foreach ($L as &$s) { $s['abri'] = (bool)$s['abri']; $s['partidas'] = (int)$s['partidas']; }
    unset($s);
    ok(['salas' => $L]);
}

case 'entrar':
    if (limiteEstourado('an_en_' . $u['id'], 60, 60)) erro(429, 'Muitas tentativas. Aguarde um pouco.');
    osTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u) {
        $ja = nxQ($pdo, 'SELECT saiu FROM azn_sala_part WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]);
        if ($ja && (int)$ja[0]['saiu'] === 2) erro(403, 'Quem abriu a sala retirou você. Converse com essa pessoa.');
        if ($s['estado'] !== 'aberta') { if ($ja) return; erro(409, 'Esta sala já terminou.'); }   // quem participou ainda pode ver o resultado
        $cheia = fn() => (int)nxV($pdo, 'SELECT COUNT(*) FROM azn_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]) >= OS_AMIGOS;
        if ($ja) { if ((int)$ja[0]['saiu'] === 0) return; if ($cheia()) erro(409, 'A sala está cheia: a mesa tem lugar para ' . OS_AMIGOS . ' pessoas.'); nxX($pdo, 'UPDATE azn_sala_part SET saiu = 0 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]); }
        else {
            if ((int)nxV($pdo, 'SELECT COUNT(*) FROM azn_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]) >= OS_AMIGOS) erro(409, 'A sala está cheia: a mesa tem lugar para ' . OS_AMIGOS . ' pessoas.');
            nxX($pdo, 'INSERT INTO azn_sala_part (sala_id, usuario_id, grupo) VALUES (?, ?, 0)', [$s['id'], $u['id']]);
        }
        srPresenca('azn', $s['codigo'], $u['id']);
        osMudou($pdo, $s);
    });

case 'sair':
    // sempre permitido, mesmo no meio de uma partida: ninguém fica preso na sala
    osTransacao($pdo, $in['codigo'] ?? '', function ($s) use ($pdo, $u) {
        if (nxX($pdo, 'UPDATE azn_sala_part SET saiu = 1 WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [$s['id'], $u['id']])) osMudou($pdo, $s);
    });

/* ======================= na mesa ======================= */

case 'jogar':
    osJogada($pdo, $u, $in, true, function (&$m, $eu) use ($in) {
        $j = &$m['j']; $c = $j['c']; $id = nxInt($in['id'] ?? 0);
        if (!in_array($id, $j['maos'][$eu], true)) erro(422, 'Esta carta não está na sua mão.');
        $l = ocLigacao($j, $id); if (!$l['ok']) erro(422, 'Esta carta não combina com a da mesa.');
        [$tipo, , , $f] = OC_CARTAS[$id]; $reg = null;
        if ($c['modo'] === 'avaliar' && $tipo === OC_ESTR) { $d = osFuncao($in['disse'] ?? null); $reg = [$eu, 'a', $f, (int)($d === $f), $d]; }
        elseif ($c['modo'] === 'aprender' && !empty($l['quim']) && $c['just'] !== 'nao') {
            $ja = array_filter($m['reg'], fn($r) => $r[0] === $eu && $r[1] === 'j' && $r[2] === $f);
            if ($c['just'] === 'cada' || !$ja) { $d = osFuncao($in['motivo'] ?? null); $reg = [$eu, 'j', $f, (int)($d === $f), $d]; }
        }
        ocEscapar($j);
        $ev = ocJogar($j, $id, is_string($in['cor'] ?? null) ? $in['cor'] : null, isset($in['troca']) ? nxInt($in['troca']) : null);
        if (!$ev) erro(422, 'Escolha a cor da mesa para jogar esta carta.');
        if ($reg) $m['reg'][] = $reg;
        $d = $in['desafio'] ?? null;
        if ($tipo === 'feiticeiro' && $c['desafio'] && $c['modo'] !== 'avaliar' && is_array($d)) $m['reg'][] = [$eu, 'd', osFuncao($d['f'] ?? null), empty($d['ok']) ? 0 : 1, null];
        osAbreTapa($m, $ev);
        return [];
    });

case 'comprar':
    osJogada($pdo, $u, $in, true, function (&$m) { ocEscapar($m['j']); $r = ocComprar($m['j']); if (!$r) erro(409, 'Você já comprou nesta vez. Jogue ou passe.'); return $r; });

case 'passar':
    osJogada($pdo, $u, $in, true, function (&$m) { ocEscapar($m['j']); if (!ocPassar($m['j'])) erro(409, 'Compre uma carta antes de passar a vez.'); return []; });

case 'gritar':
    osJogada($pdo, $u, $in, false, fn(&$m, $eu) => ocGritar($m['j'], $eu) ? [] : null);

case 'flagrar':
    osJogada($pdo, $u, $in, false, function (&$m, $eu) use ($in) {
        $a = nxInt($in['alvo'] ?? -1);
        if ($a === $eu || !isset($m['j']['maos'][$a]) || !ocEsqueceu($m['j'], $a)) erro(409, 'Não dá mais para flagrar: a mesa já mudou.');
        return ['multa' => ocFlagrar($m['j'], $a)];
    });

case 'bater':
    osJogada($pdo, $u, $in, false, function (&$m, $eu, $as) use ($in, $u) {
        $t = $m['j']['tapa']; if (!$t) return null;
        $ms = (array)$t['ms']; if (isset($ms[$eu])) return null;
        $v = nxInt($in['ms'] ?? 0); $ms[$eu] = $v < 0 ? -1 : max(100, min(OS_TAPA, $v));
        $m['j']['tapa']['ms'] = (object)$ms;
        $on = osPresentes($as, srPresenca('azn', nxCodigo($in['codigo'] ?? ''), $u['id']));
        osFechaTapa($m, $on);
        return ['tapa'];
    });

/* ======================= o que todos consultam ======================= */

case 'estado': {
    $cod = nxCodigo($_GET['codigo'] ?? '');
    $D = srDados('azn', $cod, function () use ($cod) {
        $pdo = anDb(); $s = osSala($pdo, $cod);
        $mesas = [];      // as mesas da partida atual e quem senta em cada uma
        foreach (nxQ($pdo, 'SELECT m.num, j.assento, j.usuario_id FROM azn_mesas m LEFT JOIN azn_mesa_jog j ON j.mesa_id = m.id WHERE m.sala_id = ? AND m.lote = ? ORDER BY m.num, j.assento', [$s['id'], $s['lote']]) as $r) { $mesas[(int)$r['num']] ??= []; if ($r['usuario_id'] !== null) $mesas[(int)$r['num']][(int)$r['assento']] = (int)$r['usuario_id']; }
        return ['s' => $s, 'mesas' => $mesas,
            'parts' => nxQ($pdo, 'SELECT p.usuario_id, p.grupo, p.saiu, u.nome FROM azn_sala_part p JOIN usuarios u ON u.id = p.usuario_id WHERE p.sala_id = ? ORDER BY u.nome', [$s['id']])] + anContas($pdo, $s['id'], $s['lote']);
    }, fn($d) => $d['s']['estado'] !== 'aberta');

    $s = $D['s']; $host = $s['host_id'] === $u['id']; $agora = osAgora();
    $vistos = srPresenca('azn', $cod, $u['id']);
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
        if ($viva && osParada($m, $as, $vistos)) { osNaMesa(anDb(), $s, $n, fn(&$x, $as) => osAnda($x, $as, $vistos)); $m = osMesa($cod, $s, $n) ?? $m; }
        $M[$n] = $m;
    }
    $v = $s['versao'] . '.' . array_sum(array_column($M, 'versao')) . '.' . $s['lote'];
    if ($num) $v .= '.' . implode('', osPresentes($D['mesas'][$num], $vistos));
    if (($_GET['v'] ?? '') === $v) ok(['mudou' => false]);

    // os acertos: as partidas anteriores vêm prontas; a mesa de agora entra aqui
    $pes = $D['pes'];
    if ($s['estado'] !== 'aberta' && !$host) foreach ($D['mesas'] as $n => $_) $M[$n] ??= osMesa($cod, $s, $n);
    foreach ($M as $n => $m) if ($m) ocSomaMesa($pes, $D['mesas'][$n], $m['reg'], $m['j']['fim']['venceu'] ?? -1);

    $out = $base + ['v' => $v, 'atividade' => $s['atividade'], 'cfg' => $s['cfg'], 'participantes' => count($dentro), 'partidas' => $s['lote'], 'eu' => null, 'dono' => $todos[$s['host_id']] ?? ''];
    $vazio = ['f' => [], 'conf' => [], 'jogos' => 0, 'venceu' => 0];
    if ($eu) { $x = $pes[$u['id']] ?? $vazio; $out['eu'] = ['f' => (object)$x['f'], 'jogos' => $x['jogos'], 'venceu' => $x['venceu']]; }      // só os próprios acertos
    $vista = fn($n, $sentado) => osVista($M[$n], array_map(fn($q) => $todos[$D['mesas'][$n][$q] ?? 0] ?? 'Computador', array_keys($M[$n]['j']['maos'])), array_map('intval', osPresentes(array_filter($D['mesas'][$n], fn($id) => isset($dentro[$id])), $vistos)), $sentado);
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
        if ($s['atividade'] === 'mesas' && (int)nxV($pdo, 'SELECT COUNT(*) FROM azn_mesas WHERE sala_id = ? AND lote = ? AND venceu < 0', [$s['id'], $s['lote']])) erro(409, 'Ainda há mesas jogando. Termine a partida antes de começar outra.');
        if ($s['lote'] >= OS_MAX_LOTE) erro(409, 'Esta sala chegou a ' . OS_MAX_LOTE . ' partidas. Abra outra sala.');
        $c = $s['cfg']; $vistos = srPresenca('azn', $s['codigo']); $agora = osAgora(); $gr = []; $n = 0;
        foreach (nxQ($pdo, 'SELECT usuario_id, grupo FROM azn_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]) as $r)
            if ($agora - (int)($vistos[$r['usuario_id']] ?? 0) < OS_AUSENTE) { $gr[$c['formar'] === 'equipes' && $s['ngrupos'] ? (int)$r['grupo'] : 0][] = (int)$r['usuario_id']; $n++; }
        if ($n < 2) erro(422, 'Uma partida precisa de pelo menos duas pessoas com a sala aberta no aparelho.');
        ksort($gr); $por = $c['formar'] === 'equipes' && $s['ngrupos'] ? 9 : $c['porMesa']; $mesas = []; $sobra = [];
        foreach ($gr as $L) {
            $L = ocEmbaralhar($L); if (count($L) < 2) { $sobra[] = $L[0]; continue; }
            $q = (int)ceil(count($L) / $por); while ($q > 1 && intdiv(count($L), $q) < 2) $q--;      // ninguém fica sozinho em uma mesa
            $x = array_fill(0, $q, []); foreach ($L as $i => $id) $x[$i % $q][] = $id;
            array_push($mesas, ...$x);
        }
        if (count($sobra) > 1) foreach (array_chunk($sobra, 8) as $L) $mesas[] = $L; elseif ($sobra) $mesas[] = $sobra;
        $k = count($mesas) - 1;      // sobrou uma pessoa: ela vai para a mesa com menos gente
        if ($k > 0 && count($mesas[$k]) === 1) { $id = array_pop($mesas)[0]; $t = array_map('count', $mesas); $i = array_search(min($t), $t, true); $mesas[$i][] = $id; }
        $lote = $s['lote'] + 1;
        foreach ($mesas as $i => $L) {
            $N = count($L); $j = ocNova(['n' => $N, 'mao' => $N > 7 ? min(7, $c['mao']) : $c['mao'], 'sete' => false, 'mais4' => true] + $c);
            nxX($pdo, "INSERT INTO azn_mesas (sala_id, lote, num, jogo, reg, vez_ms) VALUES (?, ?, ?, ?, '[]', ?)", [$s['id'], $lote, $i + 1, json_encode($j), $agora]);
            $mid = (int)$pdo->lastInsertId();
            foreach ($L as $a => $id) nxX($pdo, 'INSERT INTO azn_mesa_jog (mesa_id, assento, usuario_id) VALUES (?, ?, ?)', [$mid, $a, $id]);
        }
        osMudou($pdo, $s, ", lote = ?, atividade = 'mesas', pausada = 0", [$lote]);
    });

case 'parar':
    osHost($pdo, $u, $in, function ($s) use ($pdo) {
        osMudou($pdo, $s, ", atividade = 'espera', pausada = 0");
    });

case 'remover':
    osHost($pdo, $u, $in, function ($s) use ($pdo, $in) {
        if (nxX($pdo, 'UPDATE azn_sala_part SET saiu = 2 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], nxInt($in['usuario_id'] ?? 0)])) osMudou($pdo, $s);
    });

case 'encerrar':
    osHost($pdo, $u, $in, function ($s) use ($pdo) {
        osMudou($pdo, $s, ", estado = 'encerrada', atividade = 'espera', pausada = 0, encerrada_em = NOW()");
    });

case 'excluir':
    osHost($pdo, $u, $in, function ($s) use ($pdo) {
        foreach (nxQ($pdo, 'SELECT lote, num FROM azn_mesas WHERE sala_id = ?', [$s['id']]) as $m) srLimpar('aznm', osChave($s['codigo'], (int)$m['lote'], (int)$m['num']));
        nxX($pdo, 'DELETE FROM azn_salas WHERE id = ?', [$s['id']]);
        srInvalidar('azn', $s['codigo']);
    }, false);

default:
    erro(404, 'Ação desconhecida.');
}
