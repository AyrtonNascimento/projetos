<?php
/*
 * Ludo das Ligações Químicas — base da API da sala entre amigos (tabelas e contas).
 * Incluído por api/ludo-sala.php, depois do _base.php. Não é acessado diretamente.
 * As regras da partida são as do jogo (api/_ludo_motor.php, cópia de js/motor.js) e as cartas vêm de api/_ludo_cartas.php.
 * As tabelas são próprias (ldl_): um código de sala de outro jogo não abre aqui.
 * Privacidade: numa sala entre amigos, cada pessoa vê só os próprios acertos; não há relatório com nomes.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_ludo.php') { http_response_code(404); exit; }
require_once __DIR__ . '/_ludo_cartas.php';
require_once __DIR__ . '/_ludo_motor.php';
require_once __DIR__ . '/_nox.php';          // o banco e as ferramentas comuns das salas (nxDb, nxQ, nxCodigo…)

const LL_SCHEMA = 1;

function llEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_ldl_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . LL_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";
    $S = fn(string $n) => "CONSTRAINT $n FOREIGN KEY (sala_id) REFERENCES ldl_salas(id) ON DELETE CASCADE";
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        ngrupos TINYINT UNSIGNED NOT NULL DEFAULT 0,
        cfg TEXT NOT NULL,
        estado VARCHAR(10) NOT NULL DEFAULT 'aberta',
        atividade VARCHAR(10) NOT NULL DEFAULT 'espera',
        pausada TINYINT(1) NOT NULL DEFAULT 0,
        lote SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        encerrada_em DATETIME NULL,
        INDEX idx_host (host_id), {$U('fk_lls_h', 'host_id')}) $T");
    // saiu: 0 = na sala · 1 = saiu (pode voltar) · 2 = retirado por quem abriu a sala
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_sala_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id), {$S('fk_llsp_s')}, {$U('fk_llsp_u', 'usuario_id')}) $T");
    // jogo: a partida inteira (peças, vez, baralhos). reg: as cartas respondidas, [assento, carta, certo]; sem nomes
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_mesas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sala_id INT UNSIGNED NOT NULL,
        lote SMALLINT UNSIGNED NOT NULL, num TINYINT UNSIGNED NOT NULL,
        jogo MEDIUMTEXT NOT NULL,
        reg TEXT NOT NULL,
        venceu TINYINT NOT NULL DEFAULT -1,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        vez_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
        UNIQUE KEY uk_mesa (sala_id, lote, num), {$S('fk_llm_s')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_mesa_jog (
        mesa_id INT UNSIGNED NOT NULL, assento TINYINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (mesa_id, assento), INDEX idx_u (usuario_id),
        CONSTRAINT fk_llmj_m FOREIGN KEY (mesa_id) REFERENCES ldl_mesas(id) ON DELETE CASCADE, {$U('fk_llmj_u', 'usuario_id')}) $T");
    @touch($marca);
}
function llDb(): PDO { $pdo = nxDb(); llEstrutura($pdo); return $pdo; }

/* soma as partidas de uma sala por pessoa: partidas, vitórias, cartas e acertos. $ate: só as partidas anteriores a este lote */
function llContas(PDO $pdo, int $sala, ?int $ate = null): array {
    $pes = [];
    $L = nxQ($pdo, 'SELECT id, reg, venceu FROM ldl_mesas WHERE sala_id = ?' . ($ate === null ? '' : ' AND lote < ?'), $ate === null ? [$sala] : [$sala, $ate]);
    $as = []; foreach (nxQ($pdo, 'SELECT j.mesa_id, j.assento, j.usuario_id FROM ldl_mesa_jog j JOIN ldl_mesas m ON m.id = j.mesa_id WHERE m.sala_id = ?', [$sala]) as $r) $as[(int)$r['mesa_id']][(int)$r['assento']] = (int)$r['usuario_id'];
    foreach ($L as $m) llSomaMesa($pes, $as[(int)$m['id']] ?? [], json_decode($m['reg'], true) ?: [], (int)$m['venceu']);
    return ['pes' => $pes];
}
/* $as: [assento => usuário]; reg: [[assento, carta, certo]]; venceu: o assento que venceu (-1 = ainda jogando) */
function llSomaMesa(array &$pes, array $as, array $reg, int $venceu): void {
    foreach ($as as $a => $id) { $pes[$id] ??= ['jogos' => 0, 'venceu' => 0, 'cartas' => 0, 'certas' => 0]; if ($venceu >= 0) { $pes[$id]['jogos']++; if ($venceu === $a) $pes[$id]['venceu']++; } }
    foreach ($reg as $r) { $id = $as[$r[0]] ?? null; if ($id === null) continue; $pes[$id]['cartas']++; $pes[$id]['certas'] += $r[2] ? 1 : 0; }
}

/* ======================= a vez, do dado ao fim da jogada =======================
 * A mesa guarda: E (o estado do motor), fase (rolar · mover · carta · fim), L (as jogadas que valem agora), bonus (o bônus de 10 casas em aberto),
 * carta (a Casa de Questão à espera da resposta), pilhas (o baralho de cada Rei da Base, sem repetir até acabar), p (o número do lance) e hist.
 * O texto do histórico usa {cor} no lugar do nome: cada aparelho troca pelo nome de quem joga naquela base. */
function llNova(int $pessoas, array $c): array {
    $eq = !empty($c['equipes']);
    $nb = $eq ? ($pessoas <= 4 && $c['nb'] !== 6 ? 4 : 6) : max($c['nb'], min(6, $pessoas));
    $todas = LD_ORDEM[$nb];
    if ($eq || !empty($c['completar'])) { $bases = $todas; $lugares = $eq ? range(0, $pessoas - 1) : llEspalhar($pessoas, $nb); }
    else { $bases = array_map(fn($i) => $todas[$i], llEspalhar(max(2, $pessoas), $nb)); $lugares = range(0, $pessoas - 1); }
    $E = ldNova($bases, ['tab' => $nb, 'torres' => $c['torres'], 'bonus' => $c['bonus'], 'equipes' => $eq]);
    return ['E' => $E, 'fase' => 'rolar', 'L' => [], 'bonus' => null, 'carta' => null, 'ultCarta' => null, 'pilhas' => (object)[], 'p' => 0, 'hist' => [], 'fim' => null,
        'lugares' => $lugares, 'cfg' => ['inclusivo' => $c['inclusivo'], 'conjunto' => $c['conjunto']], 'dado' => null];
}
/* n lugares bem distribuídos num tabuleiro de nb bases (duas pessoas ficam em bases opostas) */
function llEspalhar(int $n, int $nb): array { $L = []; for ($i = 0; $i < $n; $i++) $L[] = (int)round($i * $nb / $n) % $nb; return array_values(array_unique($L)); }
function llDiz(array &$j, string $t): void { array_unshift($j['hist'], $t); $j['hist'] = array_slice($j['hist'], 0, 40); }
function llEmbaralhar(array $L): array { for ($i = count($L) - 1; $i > 0; $i--) { $k = (int)floor(ldSorte() * ($i + 1)); [$L[$i], $L[$k]] = [$L[$k], $L[$i]]; } return $L; }
function llCasas(int $n): string { return $n === 1 ? 'uma casa' : ($n === 2 ? 'duas casas' : "$n casas"); }

function llRolar(array &$j): void {
    $E = &$j['E']; $d = ldRolar(); $E['dado'] = $d; $j['dado'] = $d; $j['dadoP'] = $j['p'] + 1;
    $b = $E['bases'][$E['vez']]; $L = ldJogadas($E);
    if (!$L) { llDiz($j, "{{$b}} tirou $d e não tem jogada" . ($d === 6 ? ', mas o 6 dá outro lance.' : '.')); llSeguir($j, $d === 6); return; }
    llDiz($j, "{{$b}} tirou $d."); $j['L'] = $L; $j['fase'] = 'mover';
}
function llMover(array &$j, int $i): void {
    $E = &$j['E']; $m = $j['L'][$i]; $b = $E['bases'][$E['vez']];
    $quem = "{{$b}}" . ($m['base'] !== $b ? " (pelas peças de {{$m['base']}})" : '');
    $seis = !empty($m['bonus']) ? !empty($j['bonus']['seis']) : $E['dado'] === 6;
    $j['bonus'] = null; $j['L'] = [];
    $ev = ldAplicar($E, $m);
    $j['anda'] = ['b' => $m['base'], 'ks' => $m['ks'] ?? [$m['k']], 'de' => $m['de'], 'para' => $m['para'], 'n' => !empty($m['bonus']) ? LD_BONUS : (int)$E['dado'], 'p' => $j['p'] + 1];
    if ($m['captura']) llDiz($j, "🌊 Onda Eletromagnética! $quem mandou " . (count($m['captura']) === 2 ? 'a torre' : 'uma peça') . " de {{$m['captura'][0]['base']}} de volta à Base Química.");
    elseif ($m['tipo'] === 'sair') llDiz($j, "$quem tirou uma peça da Base Química.");
    elseif ($m['forma']) llDiz($j, "$quem formou uma Torre Química: ninguém passa por ela.");
    else llDiz($j, !empty($m['bonus']) ? "⭐ $quem usou o bônus e avançou " . LD_BONUS . ' casas.' : "$quem andou " . llCasas((int)$E['dado']) . '.');
    if ($ev['concluiu']) llDiz($j, "$quem levou uma peça à Zona Final.");
    llNarraFim($j, $ev, $quem);
    if ($ev['cq'] !== null && !$E['fim'] && empty($m['bonus'])) {
        $dono = ldDonoBraco(ldT($E['tab']), $ev['cq']);
        $pilha = ((array)$j['pilhas'])[$dono] ?? [];
        if (!$pilha) $pilha = llEmbaralhar(array_keys(array_filter(LD_CARTAS, fn($c) => $c[0] <= 2 || ($c[0] === 3 && $c[1] === $dono) || ($c[0] >= 4 && $j['cfg']['conjunto'] === 'todas'))));
        $id = array_pop($pilha); $P = (array)$j['pilhas']; $P[$dono] = $pilha; $j['pilhas'] = (object)$P;
        $leitor = in_array($dono, $E['bases'], true) && $dono !== $b ? $dono : $E['bases'][($E['vez'] + 1) % count($E['bases'])];
        $j['carta'] = ['id' => $id, 'b' => $b, 'k' => $m['tipo'] === 'torre' ? $m['ks'][0] : $m['k'], 'peca' => $m['base'], 'seis' => $seis, 'conc' => $ev['concluiu'], 'capt' => (bool)$m['captura'], 'leitor' => $leitor];
        $j['fase'] = 'carta';
        return;
    }
    llDepois($j, $b, $seis, $ev['concluiu'] || $m['captura']);
}
function llNarraFim(array &$j, array $ev, string $quem): void {
    if (!empty($ev['passou'])) llDiz($j, "{{$ev['base']}} levou as quatro peças à Zona Final. Agora o dado dessa base move as peças de {{$ev['passou']}}, a parceira de equipe.");
    if (!empty($ev['equipe'])) llDiz($j, $ev['venceu'] ? "🏆 A equipe {{$ev['equipe'][0]}} e {{$ev['equipe'][1]}} levou as oito peças à Zona Final e venceu!" : "A equipe {{$ev['equipe'][0]}} e {{$ev['equipe'][1]}} concluiu o percurso em {$ev['lugar']}º lugar.");
    elseif ($ev['venceu']) llDiz($j, "🏆 $quem levou as quatro peças à Zona Final e venceu!");
    elseif (!empty($ev['lugar'])) llDiz($j, "$quem concluiu o percurso em {$ev['lugar']}º lugar.");
}
/* a resposta da carta: alt é a alternativa escolhida, na ordem de cartas.js (0 = a certa). Quem não está no aparelho não faz recuperação */
function llResponder(array &$j, int $alt, bool $pessoa): array {
    $E = &$j['E']; $c = $j['carta']; [, , $cat, $nalt] = LD_CARTAS[$c['id']]; [$acerto, $erro] = LD_CATEGORIAS[$cat];
    if ($alt < 0 || $alt >= $nalt) erro(422, 'Escolha uma das alternativas da carta.');
    $ok = $alt === 0; $quem = "{{$c['b']}}"; $cap = false; $rec = false;
    if ($ok) {
        $x = ldEfeitoCarta($E, $c['peca'], $c['k'], $acerto); $cap = !empty($x['ev']['captura']);
        llDiz($j, $x['ok'] ? "$quem acertou e avançou " . llCasas($acerto) . ($cap ? ', com captura' : '') . '.' : "$quem acertou, mas não pôde avançar: {$x['motivo']}.");
        if ($x['ok']) { if ($x['ev']['concluiu'] ?? false) llDiz($j, "$quem levou uma peça à Zona Final."); llNarraFim($j, $x['ev'], $quem); }
    } elseif ($erro === -1) { $x = ldEfeitoCarta($E, $c['peca'], $c['k'], -1); llDiz($j, $x['ok'] ? "$quem errou e voltou uma casa." : "$quem errou; ia voltar uma casa, mas {$x['motivo']}."); }
    elseif ($erro === 'rodada') {
        if ($pessoa && $j['cfg']['inclusivo']) { $rec = true; llDiz($j, "$quem errou e faz a atividade de recuperação: segue jogando."); }
        else { $E['pular'][$c['b']]++; llDiz($j, "$quem errou e fica uma rodada sem jogar."); }
    } else llDiz($j, "$quem errou e fica na mesma casa.");
    $j['carta'] = null; $j['ultCarta'] = ['id' => $c['id'], 'b' => $c['b'], 'alt' => $alt, 'ok' => $ok, 'rec' => $rec, 'p' => $j['p'] + 1];
    llDepois($j, $c['b'], $c['seis'], $c['conc'] || $c['capt'] || $cap);
    return ['ok' => $ok, 'rec' => $rec];
}
/* o bônus de 10 casas (por levar uma peça à Zona Final ou capturar) e depois a próxima vez */
function llDepois(array &$j, string $b, bool $seis, bool $porque): void {
    $E = &$j['E'];
    if ($porque && !$E['fim'] && !ldFora($E, $b)) {
        $LB = ldJogadasBonus($E);
        if ($LB) { $j['bonus'] = ['seis' => $seis]; $j['L'] = $LB; $j['fase'] = 'mover'; llDiz($j, "⭐ Bônus: {{$b}} escolhe uma peça para avançar " . LD_BONUS . ' casas.'); return; }
        if (($E['regras']['bonus'] ?? true) !== false) llDiz($j, "{{$b}} ganhou o bônus de " . LD_BONUS . ' casas, mas nenhuma peça pode usá-lo agora.');
    }
    llSeguir($j, $seis);
}
function llSeguir(array &$j, bool $deNovo): void {
    $E = &$j['E']; $j['L'] = [];
    if ($E['fim']) { $j['fase'] = 'fim'; $o = $E['par'] ? $E['lugarEquipes'] : $E['colocacao']; $j['fim'] = ['venceu' => (int)array_search($o[0], $E['bases'], true), 'ordem' => $o]; return; }
    foreach (ldProxima($E, $deNovo) as $pb) llDiz($j, "{{$pb}} fica esta rodada sem jogar.");
    $j['fase'] = 'rolar';
}
/* o computador joga um passo por quem não está na mesa */
function llAuto(array &$j): void {
    if ($j['fase'] === 'rolar') llRolar($j);
    elseif ($j['fase'] === 'mover') llMover($j, ldEscolher($j['E'], $j['L']));
    elseif ($j['fase'] === 'carta') llResponder($j, ldSorte() < 0.5 ? 0 : 1, false);
    $j['p']++;
}
