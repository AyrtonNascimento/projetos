<?php
/*
 * OxiCartas e AzoCartas · as regras do jogo no servidor (partidas da sala ao vivo). É a tradução de oxicartas/js/motor.js: mesmas regras, mesmos nomes.
 * O teste oxicartas/scripts/testes-servidor.mjs joga as mesmas partidas nos dois e compara carta por carta.
 * A partida ($j) é um array: c (regras), maos, monte, descarte, cor, vez, sentido, pend, pendTipo, comprou, gritou, fim, jogadas, historico.
 * p conta as mudanças de vez e de mão: serve para recusar um toque repetido ou atrasado.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_oxicartas_motor.php') { http_response_code(404); exit; }
// o baralho vem de quem inclui: o AzoCartas carrega o seu (_azocartas_cartas.php) antes; sem nenhum, vale o do OxiCartas
if (!defined('OC_CARTAS')) require_once __DIR__ . '/_oxicartas_cartas.php';
if (!defined('OC_ESTR')) define('OC_ESTR', 'CE');      // o tipo da carta de molécula: CE (estrutura) ou CN (nome, no OxiNomes)

const OC_CORES = ['vm', 'vd', 'am', 'az'];

/* sorteio de 0 a 1 (sem chegar a 1). O teste troca por uma sequência conhecida. */
function ocSorte(): float { return isset($GLOBALS['oc_sorte']) ? ($GLOBALS['oc_sorte'])() : random_int(0, 1073741823) / 1073741824; }
function ocEmbaralhar(array $L): array {
    for ($i = count($L) - 1; $i > 0; $i--) { $k = (int)floor(ocSorte() * ($i + 1)); [$L[$i], $L[$k]] = [$L[$k], $L[$i]]; }
    return $L;
}
function ocNova(array $c): array {
    $L = [];
    foreach (OC_CARTAS as $id => $x) if ($x[3] === null || in_array($x[3], $c['funcoes'], true)) $L[] = $id;
    $L = ocEmbaralhar($L); $maos = [];
    for ($i = 0; $i < $c['n']; $i++) $maos[] = array_splice($L, 0, $c['mao']);
    foreach ($L as $i => $id) if (in_array(OC_CARTAS[$id][0], ['num', 'CF', OC_ESTR], true)) break;    // a mesa começa com número, função ou estrutura
    array_splice($L, $i, 1);
    $vez = (int)floor(ocSorte() * $c['n']);
    return ['c' => $c, 'maos' => $maos, 'monte' => ocEmbaralhar($L), 'descarte' => [$id], 'cor' => OC_CARTAS[$id][2], 'vez' => $vez, 'sentido' => 1, 'pend' => 0, 'pendTipo' => null,
        'comprou' => false, 'gritou' => array_fill(0, $c['n'], false), 'fim' => null, 'jogadas' => 0, 'historico' => [], 'p' => 0, 'tapa' => null];
}
function ocTopo(array $j): int { return $j['descarte'][count($j['descarte']) - 1]; }
function ocLigacao(array $j, int $id): array {
    [$ta, $va, $ca, $fa] = OC_CARTAS[$id]; [$tt, $vt, , $ft] = OC_CARTAS[ocTopo($j)];
    if ($j['pend']) return $j['c']['acumula'] && ($ta === 'mais4' || ($ta === 'mais2' && $j['pendTipo'] === 'mais2')) ? ['ok' => true, 'por' => 'acumulo'] : ['ok' => false, 'por' => 'pendente'];
    if ($fa !== null && $fa === $ft) return ['ok' => true, 'por' => 'funcao', 'quim' => true, 'tipo' => $ta === $tt ? "$ta-$ta" : 'CF-' . OC_ESTR];
    if ($ca === null) {
        if ($ta === 'mais4') foreach ($j['maos'][$j['vez']] as $x) if ($x !== $id && OC_CARTAS[$x][0] !== 'mais4' && ocLigacao($j, $x)['ok']) return ['ok' => false, 'por' => 'mais4'];
        return ['ok' => true, 'por' => 'livre'];
    }
    if ($fa !== null && $ft !== null && $j['c']['criterio'] === 'so-funcao') return ['ok' => false, 'por' => 'funcao-diferente'];
    if ($ca === $j['cor']) return ['ok' => true, 'por' => 'cor'];
    if ($ta === 'num' && $tt === 'num' && $va === $vt) return ['ok' => true, 'por' => 'numero'];
    if ($ta === $tt && !in_array($ta, ['num', 'CF', OC_ESTR], true)) return ['ok' => true, 'por' => 'simbolo'];
    return ['ok' => false, 'por' => $fa !== null && $ft !== null ? 'funcao-diferente' : 'nada'];
}
function ocPossiveis(array $j): array { return array_values(array_filter($j['maos'][$j['vez']], fn($id) => ocLigacao($j, $id)['ok'])); }
function ocSeguinte(array $j, int $q = 1): int { $n = $j['c']['n']; return (($j['vez'] + $j['sentido'] * $q) % $n + $n) % $n; }
function ocPegar(array &$j, int $i, int $q): array {
    $L = [];
    while (count($L) < $q) {
        if (!$j['monte']) {
            if (count($j['descarte']) < 2) break;
            $t = array_pop($j['descarte']); $j['monte'] = ocEmbaralhar($j['descarte']); $j['descarte'] = [$t];
        }
        $L[] = array_pop($j['monte']);
    }
    array_push($j['maos'][$i], ...$L);
    if (count($j['maos'][$i]) > 1) $j['gritou'][$i] = false;
    return $L;
}
function ocAndar(array &$j, int $q = 1): void { $j['vez'] = ocSeguinte($j, $q); $j['comprou'] = false; $j['p']++; }
function ocAnota(array &$j, array $ev): void { array_unshift($j['historico'], $ev); $j['historico'] = array_slice($j['historico'], 0, 40); }
/* $cor: para o coringa e o +4; $troca: com quem trocar a mão no 0. Devolve o que aconteceu, ou null se a carta não entra. */
function ocJogar(array &$j, int $id, ?string $cor = null, ?int $troca = null): ?array {
    $q = $j['vez']; $k = array_search($id, $j['maos'][$q], true);
    if ($j['fim'] || $k === false) return null;
    $l = ocLigacao($j, $id); if (!$l['ok']) return null;
    [$tipo, $valor, $c] = OC_CARTAS[$id]; $prox = ocSeguinte($j); $ev = ['quem' => $q, 'id' => $id, 'por' => $l['por'], 'quim' => !empty($l['quim']), 'fez' => null];
    if (isset($l['tipo'])) $ev['tipo'] = $l['tipo'];
    if ($c === null && $tipo !== 'feiticeiro' && !in_array($cor, OC_CORES, true)) return null;
    array_splice($j['maos'][$q], $k, 1); $j['descarte'][] = $id; $j['jogadas']++;
    if ($c !== null) $j['cor'] = $c; elseif ($tipo !== 'feiticeiro') $j['cor'] = $ev['cor'] = $cor;
    if (!$j['maos'][$q]) { $j['fim'] = ['venceu' => $q]; $j['p']++; ocAnota($j, $ev); return $ev; }
    $passo = 1;
    if ($tipo === 'inverte') { $j['sentido'] *= -1; $ev['fez'] = 'inverte'; if ($j['c']['n'] === 2) $passo = 2; }
    elseif ($tipo === 'bloqueio' || $tipo === 'feiticeiro') { $ev['fez'] = 'pula'; $ev['alvo'] = $prox; $passo = 2; }
    elseif ($tipo === 'mais2' || $tipo === 'mais4') {
        $v = $tipo === 'mais2' ? 2 : 4; $ev['alvo'] = $prox;
        if ($j['c']['acumula']) { $j['pend'] += $v; $j['pendTipo'] = $tipo; $ev['fez'] = 'acumula'; $ev['total'] = $j['pend']; }
        else { $ev['fez'] = 'compra'; $ev['total'] = $v; ocPegar($j, $prox, $v); $passo = 2; }
    }
    elseif ($tipo === 'num' && $valor === 0 && $j['c']['zero'] && $troca !== null && $troca !== $q && isset($j['maos'][$troca])) {
        [$j['maos'][$q], $j['maos'][$troca]] = [$j['maos'][$troca], $j['maos'][$q]];
        foreach ([$q, $troca] as $i) $j['gritou'][$i] = count($j['maos'][$i]) === 1;
        $ev['fez'] = 'troca'; $ev['alvo'] = $troca;
    }
    elseif ($tipo === 'num' && in_array($valor, [6, 9], true) && strpos((string)$j['c']['tapa'], (string)$valor) !== false) $ev['fez'] = 'tapa';
    ocAnota($j, $ev); ocAndar($j, $passo);
    return $ev;
}
/* uma carta por vez; com compra acumulada, leva tudo e perde a vez */
function ocComprar(array &$j): ?array {
    if ($j['fim']) return null;
    $q = $j['vez'];
    if ($j['pend']) { $L = ocPegar($j, $q, $j['pend']); $j['pend'] = 0; $j['pendTipo'] = null; ocAnota($j, ['quem' => $q, 'comprou' => count($L), 'fez' => 'levou']); ocAndar($j); return ['L' => $L, 'passou' => true]; }
    if ($j['comprou']) return null;
    $L = ocPegar($j, $q, 1); $j['comprou'] = true; $j['p']++; ocAnota($j, ['quem' => $q, 'comprou' => count($L)]);
    $serve = $L && ocLigacao($j, $L[0])['ok']; if (!$serve) ocAndar($j);
    return ['L' => $L, 'passou' => !$serve];
}
function ocPassar(array &$j): bool { if (!$j['comprou'] || $j['fim']) return false; ocAnota($j, ['quem' => $j['vez'], 'passou' => true]); ocAndar($j); return true; }
function ocGritar(array &$j, int $i): bool {
    if ($j['fim'] || $j['gritou'][$i]) return false;
    $q = count($j['maos'][$i]); if (!($q === 1 || ($q === 2 && $j['vez'] === $i))) return false;
    return $j['gritou'][$i] = true;
}
function ocEsqueceu(array $j, int $i): bool { return !$j['fim'] && count($j['maos'][$i]) === 1 && !$j['gritou'][$i]; }
function ocFlagrar(array &$j, int $i): int {
    if (!ocEsqueceu($j, $i)) return 0;
    if (!$j['c']['multa']) { $j['gritou'][$i] = true; return 0; }
    $n = count(ocPegar($j, $i, $j['c']['multa'])); ocAnota($j, ['quem' => $i, 'multa' => $n]); return $n;
}
/* quem ficou com uma carta sem gritar só pode ser flagrado até a próxima ação de outro jogador */
function ocEscapar(array &$j): void { foreach ($j['maos'] as $i => $_) if ($i !== $j['vez'] && ocEsqueceu($j, $i)) $j['gritou'][$i] = true; }
function ocTapa(array &$j, int $i): array { if ($j['fim']) return []; $L = ocPegar($j, $i, $j['c']['tapaMulta']); ocAnota($j, ['quem' => $i, 'comprou' => count($L), 'fez' => 'tapa']); return $L; }
/* o computador joga por quem caiu ou saiu: a primeira carta que serve, deixando as pretas para o fim; se nada serve, compra e passa */
function ocAuto(array &$j): ?array {
    ocEscapar($j); $q = $j['vez'];
    for ($vez = 0; $vez < 2; $vez++) {
        $L = ocPossiveis($j); usort($L, fn($a, $b) => (OC_CARTAS[$a][2] === null) <=> (OC_CARTAS[$b][2] === null));
        if ($L) {
            $cores = array_count_values(array_filter(array_map(fn($x) => OC_CARTAS[$x][2], $j['maos'][$q]))); arsort($cores);
            if (count($j['maos'][$q]) === 2) ocGritar($j, $q);
            return ocJogar($j, $L[0], (string)(array_key_first($cores) ?? $j['cor']));
        }
        if ($vez || $j['comprou']) { ocPassar($j); return null; }
        $r = ocComprar($j); if (!$r || $r['passou']) return null;
    }
    return null;
}
