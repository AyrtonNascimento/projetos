<?php
/*
 * Ludo das Ligações Químicas — as regras da partida no servidor (cópia fiel de ludodasligacoesquimicas/js/tabuleiro.js e js/motor.js).
 * A sala entre amigos (api/ludo-sala.php) confere aqui cada lance: o dado sai do servidor e só vale a jogada que o motor permite.
 * Os testes de ludodasligacoesquimicas/scripts/testes-servidor.mjs comparam este motor com o do jogo, lance a lance.
 * Posição de uma peça: -1 = Base Química; 0..ULTIMA = percurso contado da própria saída; depois 5 casas da Área de Segurança e a Zona Final.
 * Não é acessado diretamente.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_ludo_motor.php') { http_response_code(404); exit; }

const LD_ORDEM = [4 => ['azul', 'roxo', 'vermelho', 'verde'], 5 => ['azul', 'roxo', 'vermelho', 'laranja', 'verde'], 6 => ['azul', 'roxo', 'vermelho', 'laranja', 'verde', 'amarelo']];
const LD_POR_BASE = 13, LD_TAM_AS = 5, LD_BONUS = 10, LD_BASE = -1;
const LD_REGRAS = ['torres' => true, 'duplas' => false, 'bonus' => true, 'equipes' => false];

/* o sorteio: os testes trocam por uma sequência combinada com o jogo */
$GLOBALS['ld_sorte'] = null;
function ldSorte(): float { $f = $GLOBALS['ld_sorte']; return $f ? (float)$f() : random_int(0, PHP_INT_MAX - 1) / PHP_INT_MAX; }

/* a geometria das regras de um tabuleiro de n bases */
function ldT(int $n): array {
    static $cache = [];
    if (!isset(LD_ORDEM[$n])) $n = 4;
    if (isset($cache[$n])) return $cache[$n];
    $bases = LD_ORDEM[$n]; $N = LD_POR_BASE * $n; $saida = []; $cq = [];
    foreach ($bases as $j => $c) {
        $saida[$c] = LD_POR_BASE * $j;
        $s = LD_POR_BASE * $j; $p = ($s - LD_POR_BASE + $N) % $N;
        foreach ([$s + 1, $s + 4, $p + 7, $p + 10] as $i) $cq[$i] = $c;
    }
    return $cache[$n] = ['NB' => $n, 'BASES' => $bases, 'N' => $N, 'ULTIMA' => $N - 1, 'ZF' => $N - 1 + LD_TAM_AS + 1, 'SAIDA' => $saida, 'SAIDAS' => array_flip(array_values($saida)), 'CQ' => $cq];
}
function ldDonoBraco(array $T, int $i): string { $s = intdiv($i, LD_POR_BASE); $o = $i % LD_POR_BASE; return $T['BASES'][($o <= 5 ? $s : $s + 1) % $T['NB']]; }
function ldAbs(array $T, string $b, int $rel): ?int { return $rel >= 0 && $rel <= $T['ULTIMA'] ? ($T['SAIDA'][$b] + $rel) % $T['N'] : null; }

function ldEquipesDe(array $T, array $bases): ?array {
    if ($T['NB'] % 2 || count($bases) !== $T['NB']) return null;
    $par = []; foreach ($T['BASES'] as $i => $b) $par[$b] = $T['BASES'][($i + $T['NB'] / 2) % $T['NB']];
    return $par;
}
function ldTerminou(array $E, string $b): bool { $ZF = ldT($E['tab'])['ZF']; foreach ($E['pecas'][$b] as $r) if ($r !== $ZF) return false; return true; }
function ldParceiro(array $E, string $b): ?string { return $E['par'][$b] ?? null; }
function ldFora(array $E, string $b): bool { $p = ldParceiro($E, $b); return $p ? ldTerminou($E, $b) && ldTerminou($E, $p) : in_array($b, $E['colocacao'], true); }
function ldQuemMove(array $E, ?string $b = null): string { $b ??= $E['bases'][$E['vez']]; $p = ldParceiro($E, $b); return $p && ldTerminou($E, $b) && !ldTerminou($E, $p) ? $p : $b; }
function ldEquipes(array $E): array {
    if (!$E['par']) return [];
    $L = []; foreach ($E['bases'] as $i => $b) if (array_search($E['par'][$b], $E['bases'], true) > $i) $L[] = [$b, $E['par'][$b]];
    return $L;
}

function ldNova(array $bases, array $op = []): array {
    $n = (int)($op['tab'] ?? 4); $T = ldT($n);
    $ativas = array_values(array_filter($T['BASES'], fn($b) => in_array($b, $bases, true)));
    if (count($ativas) < 2) throw new InvalidArgumentException('A partida precisa de duas bases.');
    unset($op['tab']);
    $par = null;
    if (!empty($op['equipes'])) { $par = ldEquipesDe($T, $ativas); if (!$par) throw new InvalidArgumentException('As equipes precisam de todas as bases de um tabuleiro de 4 ou 6 bases.'); }
    return ['tab' => $T['NB'], 'regras' => $op + LD_REGRAS, 'par' => $par, 'lugarEquipes' => [], 'bases' => $ativas, 'pecas' => array_fill_keys($ativas, [-1, -1, -1, -1]),
        'vez' => 0, 'dado' => null, 'lances' => 0, 'pular' => array_fill_keys($ativas, 0), 'colocacao' => [], 'fim' => false, 'rodada' => 1];
}

function ldChave(array $T, string $b, int $rel): ?string { return $rel === LD_BASE ? null : ($rel === $T['ZF'] ? 'zf' : ($rel <= $T['ULTIMA'] ? 'p' . ldAbs($T, $b, $rel) : $b . $rel)); }
function ldNaSaida(array $T, string $b, int $rel): bool { return $rel >= 0 && $rel <= $T['ULTIMA'] && isset($T['SAIDAS'][ldAbs($T, $b, $rel)]); }
function ldOcupacao(array $E): array {
    $T = ldT($E['tab']); $o = [];
    foreach ($E['bases'] as $b) foreach ($E['pecas'][$b] as $k => $r) { $c = ldChave($T, $b, $r); if ($c !== null && $c !== 'zf') $o[$c][] = ['base' => $b, 'k' => $k]; }
    return $o;
}
function ldTorre(?array $l): bool { return $l && count($l) === 2 && $l[0]['base'] === $l[1]['base']; }
function ldCaminho(array $T, int $rel, int $d): array { $L = []; for ($i = 1; $i <= $d; $i++) { $ida = $rel + $i; $L[] = $ida <= $T['ZF'] ? $ida : $T['ZF'] - ($ida - $T['ZF']); } return $L; }

/* todas as jogadas permitidas para a base da vez, com o dado d (na mesma ordem do jogo) */
function ldJogadas(array $E, ?int $d = null): array {
    $d ??= $E['dado']; $T = ldT($E['tab']);
    $b = ldQuemMove($E); $P = $E['pecas'][$b]; $occ = ldOcupacao($E); $L = []; $vistas = [];
    if (!$d || $E['fim']) return $L;
    if (($d === 1 || $d === 6) && in_array(LD_BASE, $P, true)) {
        $c = ldChave($T, $b, 0);
        if (empty($occ[$c])) $L[] = ['tipo' => 'sair', 'base' => $b, 'k' => array_search(LD_BASE, $P, true), 'de' => LD_BASE, 'para' => 0, 'captura' => [], 'forma' => false];
    }
    foreach ($P as $k => $r) {
        if ($r === LD_BASE || $r === $T['ZF']) continue;
        $cr = ldChave($T, $b, $r); $aqui = $occ[$cr] ?? []; $torre = ldTorre($aqui);
        if ($torre) { $pos = -1; foreach ($aqui as $i => $p) if ($p['k'] === $k) { $pos = $i; break; } if ($pos > 0) continue; }
        $rota = ldCaminho($T, $r, $d); $para = $rota[count($rota) - 1];
        $v = $cr . '>' . $para . ($torre ? 't' : ''); if (isset($vistas[$v])) continue; $vistas[$v] = true;
        $bloq = false;
        foreach (array_slice($rota, 0, -1) as $x) { $c = ldChave($T, $b, $x); if ($c !== 'zf' && ldTorre($occ[$c] ?? null)) { $bloq = true; break; } }
        if ($bloq) continue;
        $cp = ldChave($T, $b, $para); $ali = $cp === 'zf' ? [] : ($occ[$cp] ?? []);
        if ($torre && $E['regras']['torres'] && $para <= $T['ULTIMA'] && ldTorre($ali) && $ali[0]['base'] !== $b)
            $L[] = ['tipo' => 'torre', 'base' => $b, 'k' => $k, 'ks' => array_column($aqui, 'k'), 'de' => $r, 'para' => $para, 'captura' => $ali, 'forma' => false];
        if ($cp === 'zf' || !$ali) { $L[] = ['tipo' => 'andar', 'base' => $b, 'k' => $k, 'de' => $r, 'para' => $para, 'captura' => [], 'forma' => false, 'desfaz' => $torre]; continue; }
        if (count($ali) === 2) continue;
        $o = $ali[0];
        if ($o['base'] === $b) {
            if ($E['regras']['torres'] && !ldNaSaida($T, $b, $para)) $L[] = ['tipo' => 'andar', 'base' => $b, 'k' => $k, 'de' => $r, 'para' => $para, 'captura' => [], 'forma' => true, 'desfaz' => $torre];
            continue;
        }
        if (ldNaSaida($T, $b, $para)) continue;
        $L[] = ['tipo' => 'andar', 'base' => $b, 'k' => $k, 'de' => $r, 'para' => $para, 'captura' => [$o], 'forma' => false, 'desfaz' => $torre];
    }
    return $L;
}
function ldJogadasBonus(array $E): array {
    if (($E['regras']['bonus'] ?? true) === false || $E['fim']) return [];
    $L = []; foreach (ldJogadas($E, LD_BONUS) as $m) if ($m['tipo'] !== 'sair') $L[] = $m + ['bonus' => true];
    return $L;
}

function ldCasaQuestao(array $T, array $m): ?int {
    if ($m['tipo'] === 'sair' || $m['para'] > $T['ULTIMA']) return null;
    $a = ldAbs($T, $m['base'], $m['para']); return isset($T['CQ'][$a]) ? $a : null;
}

function ldAplicar(array &$E, array $m): array {
    $T = ldT($E['tab']);
    $ev = $m + ['cq' => ldCasaQuestao($T, $m), 'concluiu' => false, 'venceu' => false];
    foreach ($m['ks'] ?? [$m['k']] as $k) $E['pecas'][$m['base']][$k] = $m['para'];
    foreach ($m['captura'] as $c) $E['pecas'][$c['base']][$c['k']] = LD_BASE;
    if ($m['para'] === $T['ZF']) $ev['concluiu'] = true;
    $acabou = ldTerminou($E, $m['base']) && !in_array($m['base'], $E['colocacao'], true);
    if ($acabou) $E['colocacao'][] = $m['base'];
    if ($E['par']) {
        $eqs = ldEquipes($E); $dupla = null; foreach ($eqs as $q) if (in_array($m['base'], $q, true)) { $dupla = $q; break; }
        if ($acabou && $dupla && !ldFora($E, $m['base'])) $ev['passou'] = ldParceiro($E, $m['base']);
        if ($dupla && ldFora($E, $m['base']) && !in_array($dupla[0], $E['lugarEquipes'], true)) { $E['lugarEquipes'][] = $dupla[0]; $ev['equipe'] = $dupla; $ev['venceu'] = count($E['lugarEquipes']) === 1; $ev['lugar'] = count($E['lugarEquipes']); }
        $restam = array_values(array_filter($eqs, fn($q) => !in_array($q[0], $E['lugarEquipes'], true)));
        if (count($restam) <= 1) { foreach ($restam as $q) $E['lugarEquipes'][] = $q[0]; $E['fim'] = true; }
        return $ev;
    }
    if ($acabou) { $ev['venceu'] = count($E['colocacao']) === 1; $ev['lugar'] = count($E['colocacao']); }
    $resta = array_values(array_filter($E['bases'], fn($b) => !in_array($b, $E['colocacao'], true)));
    if (count($resta) <= 1) { if ($resta) $E['colocacao'][] = $resta[0]; $E['fim'] = true; }
    return $ev;
}

/* a consequência da carta: n casas com a peça que está na Casa de Questão (para trás, só com a casa livre) */
function ldEfeitoCarta(array &$E, string $base, int $k, int $n): array {
    $T = ldT($E['tab']); $r = $E['pecas'][$base][$k];
    if ($r < 0 || $r === $T['ZF'] || !$n) return ['ok' => false, 'motivo' => 'nada a fazer'];
    if ($n > 0) {
        $vez = $E['vez']; $dado = $E['dado']; $E['vez'] = array_search($base, $E['bases'], true);
        $m = null; foreach (ldJogadas($E, $n) as $j) if ($j['tipo'] === 'andar' && $E['pecas'][$base][$j['k']] === $r && ($j['k'] === $k || $E['pecas'][$base][$j['k']] === $r)) { $m = $j; break; }
        $E['vez'] = $vez; $E['dado'] = $dado;
        if (!$m) return ['ok' => false, 'motivo' => 'o caminho está bloqueado ou a casa está ocupada'];
        $m['k'] = $k; return ['ok' => true, 'ev' => ldAplicar($E, $m)];
    }
    $alvo = $r + $n;
    if ($alvo < 0) return ['ok' => false, 'motivo' => 'a peça já está na saída'];
    $occ = ldOcupacao($E); $c = ldChave($T, $base, $alvo);
    if (!empty($occ[$c])) return ['ok' => false, 'motivo' => 'a casa de trás está ocupada'];
    $E['pecas'][$base][$k] = $alvo; return ['ok' => true, 'ev' => ['tipo' => 'voltar', 'base' => $base, 'k' => $k, 'de' => $r, 'para' => $alvo, 'captura' => []]];
}

/* passa a vez (o 6 dá novo lance; "uma rodada sem jogar" é pulado aqui). Devolve quem perdeu a vez agora */
function ldProxima(array &$E, bool $deNovo = false): array {
    $E['dado'] = null; $pulos = [];
    if ($E['fim']) return $pulos;
    $b = $E['bases'][$E['vez']];
    if ($deNovo && !ldFora($E, $b)) { $E['lances']++; return $pulos; }
    $E['lances'] = 0; $nb = count($E['bases']);
    for ($t = 0; $t < $nb * 3; $t++) {
        $E['vez'] = ($E['vez'] + 1) % $nb; if ($E['vez'] === 0) $E['rodada']++;
        $x = $E['bases'][$E['vez']];
        if (ldFora($E, $x)) continue;
        if ($E['pular'][$x] > 0) { $E['pular'][$x]--; $pulos[] = $x; continue; }
        break;
    }
    return $pulos;
}
function ldRolar(): int { return 1 + (int)floor(ldSorte() * 6); }

/* o computador joga por quem não está (o adversário "estratégico" do jogo) */
function ldEscolher(array $E, array $L): ?int {
    if (!$L) return null;
    $T = ldT($E['tab']); $b = $E['bases'][$E['vez']];
    $perigo = function (int $rel) use ($E, $T, $b): int {
        if ($rel > $T['ULTIMA'] || ldNaSaida($T, $b, $rel)) return 0; $a = ldAbs($T, $b, $rel); $p = 0;
        foreach ($E['bases'] as $ob) if ($ob !== $b) foreach ($E['pecas'][$ob] as $r) if ($r >= 0 && $r <= $T['ULTIMA']) { $dist = ($a - ldAbs($T, $ob, $r) + $T['N']) % $T['N']; if ($dist >= 1 && $dist <= 6) $p++; }
        return $p;
    };
    $nota = function (array $m) use ($T, $b, $perigo): float {
        $s = 0.0;
        if ($m['captura']) $s += 60 + 12 * count($m['captura']);
        if ($m['para'] === $T['ZF']) $s += 50;
        if ($m['tipo'] === 'sair') $s += 35;
        if ($m['para'] > $T['ULTIMA'] && $m['de'] <= $T['ULTIMA']) $s += 30;
        if ($m['forma']) $s += 14;
        if ($m['para'] <= $T['ULTIMA'] && isset($T['CQ'][ldAbs($T, $b, $m['para'])])) $s += 6;
        $s -= 18 * $perigo($m['para']); if ($m['de'] >= 0 && $m['de'] <= $T['ULTIMA']) $s += 10 * $perigo($m['de']);
        $s += $m['para'] * 0.3; if (!empty($m['desfaz'])) $s -= 8;
        return $s + ldSorte() * 2;
    };
    $a = 0;
    for ($i = 1; $i < count($L); $i++) if ($nota($L[$i]) > $nota($L[$a])) $a = $i;      // a mesma ordem de sorteios do jogo (reduce)
    return $a;
}
