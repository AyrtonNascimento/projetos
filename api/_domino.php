<?php
/*
 * Dominó Inorgânico · base do servidor (Versão 3.0: partidas online, salas ao vivo, turmas e campeonatos).
 *   • Tabelas domino_* (criadas sozinhas na primeira chamada).
 *   • Motor do jogo em PHP: as MESMAS regras de dominoinorganico/js/motor.js. Nas partidas online o servidor é quem
 *     embaralha, guarda as mãos e confere cada jogada; o navegador só vê a própria mão.
 *     O teste dominoinorganico/testes/testar.mjs joga milhares de lances nos dois motores e compara (precisa do PHP).
 *   • Papéis: admin · professor (pedido aprovado pelo admin aqui, ou já aprovado em outro projeto do GEPTEC) · estudante.
 */
require_once __DIR__ . '/_domino_dados.php';

const DM_SCHEMA = 1;

function dmEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_domino_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . DM_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn($nome, $col) => "CONSTRAINT $nome FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";

    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        mensagem VARCHAR(400) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL,
        decidido_por INT UNSIGNED NULL,
        {$U('fk_dmprof_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id),
        {$U('fk_dmt_p', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_turma_alunos (
        turma_id INT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id),
        INDEX idx_u (usuario_id),
        CONSTRAINT fk_dmta_t FOREIGN KEY (turma_id) REFERENCES domino_turmas(id) ON DELETE CASCADE,
        {$U('fk_dmta_u', 'usuario_id')}) $T");
    // sala ao vivo do professor: reúne os estudantes, distribui as mesas a cada rodada (aula ou campeonato), quiz relâmpago
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        nome VARCHAR(120) NOT NULL,
        tipo VARCHAR(12) NOT NULL DEFAULT 'aula',
        cfg TEXT NOT NULL,
        rodadas_total TINYINT UNSIGNED NOT NULL DEFAULT 1,
        rodada TINYINT UNSIGNED NOT NULL DEFAULT 0,
        estado VARCHAR(10) NOT NULL DEFAULT 'lobby',
        pausada TINYINT(1) NOT NULL DEFAULT 0,
        mensagem VARCHAR(300) NOT NULL DEFAULT '',
        quiz MEDIUMTEXT NULL,
        quiz_n SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        quiz_estado VARCHAR(10) NOT NULL DEFAULT '',
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_host (host_id),
        {$U('fk_dms_h', 'host_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_sala_part (
        sala_id INT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        mostrar_nome TINYINT(1) NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id),
        CONSTRAINT fk_dmsp_s FOREIGN KEY (sala_id) REFERENCES domino_salas(id) ON DELETE CASCADE,
        {$U('fk_dmsp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_sala_quiz (
        sala_id INT UNSIGNED NOT NULL,
        n SMALLINT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        escolha TINYINT UNSIGNED NOT NULL,
        acertou TINYINT(1) NOT NULL,
        tema VARCHAR(20) NOT NULL DEFAULT '',
        PRIMARY KEY (sala_id, n, usuario_id),
        CONSTRAINT fk_dmsq_s FOREIGN KEY (sala_id) REFERENCES domino_salas(id) ON DELETE CASCADE,
        {$U('fk_dmsq_u', 'usuario_id')}) $T");
    // mesa online: 2 a 4 jogadores; o estado da rodada (mãos, dorme, corrente) fica só aqui, no servidor
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_mesas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        sala_id INT UNSIGNED NULL,
        sala_rodada TINYINT UNSIGNED NOT NULL DEFAULT 0,
        nome VARCHAR(80) NOT NULL DEFAULT '',
        cfg TEXT NOT NULL,
        estado VARCHAR(10) NOT NULL DEFAULT 'espera',
        partida MEDIUMTEXT NULL,
        rodada MEDIUMTEXT NULL,
        rodada_n SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        vez_desde_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        gravada TINYINT(1) NOT NULL DEFAULT 0,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_sala (sala_id, sala_rodada),
        {$U('fk_dmm_h', 'host_id')},
        CONSTRAINT fk_dmm_s FOREIGN KEY (sala_id) REFERENCES domino_salas(id) ON DELETE CASCADE) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_mesa_jog (
        mesa_id INT UNSIGNED NOT NULL,
        assento TINYINT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (mesa_id, assento),
        UNIQUE KEY uq_mesa_u (mesa_id, usuario_id),
        CONSTRAINT fk_dmj_m FOREIGN KEY (mesa_id) REFERENCES domino_mesas(id) ON DELETE CASCADE,
        {$U('fk_dmj_u', 'usuario_id')}) $T");
    // cada lance (e cada tentativa de encaixe errada): base das dificuldades por função e dos relatórios
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_lances (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        mesa_id INT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NULL,
        assento TINYINT UNSIGNED NOT NULL,
        rodada_n SMALLINT UNSIGNED NOT NULL,
        tipo VARCHAR(8) NOT NULL,
        peca TINYINT UNSIGNED NULL,
        funcao VARCHAR(8) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mesa (mesa_id),
        INDEX idx_u (usuario_id),
        CONSTRAINT fk_dml_m FOREIGN KEY (mesa_id) REFERENCES domino_mesas(id) ON DELETE CASCADE) $T");
    // uma linha por jogador quando a partida termina (classificação dos campeonatos e histórico)
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_resultados (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        mesa_id INT UNSIGNED NOT NULL,
        sala_id INT UNSIGNED NULL,
        sala_rodada TINYINT UNSIGNED NOT NULL DEFAULT 0,
        jogadores TINYINT UNSIGNED NOT NULL,
        venceu TINYINT(1) NOT NULL,
        completa TINYINT(1) NOT NULL DEFAULT 1,
        rodadas_vencidas TINYINT UNSIGNED NOT NULL,
        pontos_quimicos INT UNSIGNED NOT NULL,
        jogadas SMALLINT UNSIGNED NOT NULL,
        erros SMALLINT UNSIGNED NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_mesa_u (mesa_id, usuario_id),
        INDEX idx_u (usuario_id),
        INDEX idx_sala (sala_id),
        {$U('fk_dmr_u', 'usuario_id')},
        CONSTRAINT fk_dmr_m FOREIGN KEY (mesa_id) REFERENCES domino_mesas(id) ON DELETE CASCADE) $T");
    @file_put_contents($marca, date('c'));
}

function dmDb(): PDO { $pdo = db(); dmEstrutura($pdo); return $pdo; }
function dmQ(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
function dmV(PDO $pdo, string $sql, array $par = []) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchColumn(); }
function dmAgoraMs(): int { return (int)round(microtime(true) * 1000); }
function dmTexto($v, int $max): string { return texto(strip_tags((string)$v), $max); }
function dmNomeCurto(?string $nome): string {
    $p = preg_split('/\s+/u', trim((string)$nome)) ?: [''];
    return count($p) < 2 ? $p[0] : $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.';
}
function dmNovoCodigo(PDO $pdo, string $tabela): string {
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for ($t = 0; $t < 30; $t++) {
        $c = '';
        for ($i = 0; $i < 6; $i++) $c .= $alfa[random_int(0, strlen($alfa) - 1)];
        if (!(int)dmV($pdo, "SELECT COUNT(*) FROM $tabela WHERE codigo = ?", [$c])) return $c;
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}
function dmCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$c) ?? '');
    if (strlen($c) !== 6) erro(422, 'Código inválido: são 6 letras ou números.');
    return $c;
}

/* ---------- papéis ---------- */
function dmPapel(PDO $pdo, array $u): array {
    $status = dmV($pdo, 'SELECT status FROM domino_professores WHERE usuario_id = ?', [$u['id']]) ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    if ($papel === 'estudante') // professor já aprovado em outro projeto do GEPTEC vale aqui também
        foreach (['separalab_professores', 'organica_professores', 'geomol_professores', 'farm_professores', 'nucleo_professores'] as $tab)
            try { if (dmV($pdo, "SELECT status FROM $tab WHERE usuario_id = ?", [$u['id']]) === 'aprovado') { $papel = 'professor'; break; } }
            catch (PDOException $e) { /* projeto ainda sem a tabela */ }
    return ['papel' => $papel, 'pedido' => $status];
}
function dmEhProfessor(PDO $pdo, array $u): bool { return in_array(dmPapel($pdo, $u)['papel'], ['admin', 'professor'], true); }
function dmExigirProfessor(PDO $pdo, array $u): void {
    if (!dmEhProfessor($pdo, $u)) erro(403, 'Área do professor. Peça o perfil de professor na página Turmas; o administrador aprova o pedido.');
}

/* =========================================================
   MOTOR (igual ao motor.js; mantenha os dois juntos)
   ========================================================= */
const DM_CFG_PADRAO = ['jogadores' => 4, 'porMao' => 6, 'criterio' => 'distintos', 'empate' => 'ninguem', 'meta' => 3];

function dmFuncaoDe(string $formula): string { return DM_COMPOSTOS[$formula][0]; }
function dmAtomos(string $f): array {
    $pilha = [[]];
    preg_match_all('/([A-Z][a-z]?)(\d*)|(\()|(\))(\d*)/', $f, $mm, PREG_SET_ORDER);
    foreach ($mm as $m) {
        if (($m[1] ?? '') !== '') { $t = &$pilha[count($pilha) - 1]; $t[$m[1]] = ($t[$m[1]] ?? 0) + (($m[2] ?? '') !== '' ? (int)$m[2] : 1); unset($t); }
        elseif (($m[3] ?? '') !== '') $pilha[] = [];
        elseif (($m[4] ?? '') !== '') {
            $dentro = array_pop($pilha); $k = ($m[5] ?? '') !== '' ? (int)$m[5] : 1;
            $t = &$pilha[count($pilha) - 1];
            foreach ($dentro as $el => $n) $t[$el] = ($t[$el] ?? 0) + $n * $k;
            unset($t);
        }
    }
    return $pilha[0];
}
function dmPontosFormula(string $f, string $crit = 'distintos'): int {
    $s = 0;
    foreach (dmAtomos($f) as $el => $n) $s += DM_Z[$el] * ($crit === 'atomos' ? $n : 1);
    return $s;
}
function dmPontosMao(array $mao, string $crit): int { $s = 0; foreach ($mao as $id) $s += dmPontosFormula(DM_PECAS[$id][1], $crit); return $s; }
function dmBonita(string $f): string { return strtr($f, ['0' => '₀', '1' => '₁', '2' => '₂', '3' => '₃', '4' => '₄', '5' => '₅', '6' => '₆', '7' => '₇', '8' => '₈', '9' => '₉']); }

/* $ordem: as 28 peças já embaralhadas (o servidor usa random_int; os testes passam uma ordem fixa) */
function dmNovaRodada(array $cfg, array $ordem, int $quemComeca = 0): array {
    $c = array_merge(DM_CFG_PADRAO, $cfg);
    if ($c['jogadores'] < 2 || $c['jogadores'] > 4) throw new InvalidArgumentException('De 2 a 4 jogadores.');
    $maos = [];
    for ($j = 0; $j < $c['jogadores']; $j++) $maos[] = array_slice($ordem, $j * $c['porMao'], $c['porMao']);
    return ['cfg' => $c, 'maos' => $maos, 'dorme' => array_slice($ordem, $c['jogadores'] * $c['porMao']),
            'mesa' => [], 'vez' => $quemComeca, 'inicio' => $quemComeca, 'passes' => 0, 'jogadas' => [], 'fim' => null];
}
function dmEmbaralhadas(): array {
    $a = array_keys(DM_PECAS);
    for ($i = count($a) - 1; $i > 0; $i--) { $j = random_int(0, $i); [$a[$i], $a[$j]] = [$a[$j], $a[$i]]; }
    return $a;
}
function dmPontaEsq(array $r): ?array { return $r['mesa'] ? $r['mesa'][0]['lados'][0] : null; }
function dmPontaDir(array $r): ?array { return $r['mesa'] ? $r['mesa'][count($r['mesa']) - 1]['lados'][1] : null; }
function dmLadoQueEncaixa(int $id, ?array $ponta): ?string {
    if (!$ponta) return 'qualquer';
    [$rot, $form] = DM_PECAS[$id];
    if ($ponta['tipo'] === 'funcao') return dmFuncaoDe($form) === $ponta['valor'] ? 'formula' : null;
    return $rot === dmFuncaoDe($ponta['valor']) ? 'funcao' : null;
}
function dmJogadasValidas(array $r, ?int $j = null): array {
    $j ??= $r['vez'];
    if ($r['fim']) return [];
    $out = [];
    foreach ($r['maos'][$j] as $id) {
        if (!$r['mesa']) { $out[] = ['id' => $id, 'lado' => 'dir']; continue; }
        if (dmLadoQueEncaixa($id, dmPontaEsq($r))) $out[] = ['id' => $id, 'lado' => 'esq'];
        if (dmLadoQueEncaixa($id, dmPontaDir($r))) $out[] = ['id' => $id, 'lado' => 'dir'];
    }
    return $out;
}
function dmAlguemJoga(array $r): bool {
    $r['fim'] = null;
    foreach ($r['maos'] as $j => $_) if (dmJogadasValidas($r, $j)) return true;
    return false;
}
function dmExplicarErro(int $id, array $ponta): string {
    [$rot, $form] = DM_PECAS[$id];
    $nome = fn($v) => mb_strtolower(DM_FUNCOES[$v]);
    $art = fn($f) => $f === 'base' ? 'uma' : 'um';
    if ($ponta['tipo'] === 'funcao') {
        $real = dmFuncaoDe($form); $c = DM_COMPOSTOS[$form];
        return 'A ponta "' . DM_FUNCOES[$ponta['valor']] . '" pede a fórmula de ' . $art($ponta['valor']) . ' ' . $nome($ponta['valor']) . '. '
             . dmBonita($form) . ' (' . mb_strtolower($c[1]) . ') é ' . $art($real) . ' ' . $nome($real) . ': ' . $c[2];
    }
    $real = dmFuncaoDe($ponta['valor']); $c = DM_COMPOSTOS[$ponta['valor']];
    return 'Na ponta está ' . dmBonita($ponta['valor']) . ' (' . mb_strtolower($c[1]) . '), que é ' . $art($real) . ' ' . $nome($real) . ': ' . $c[2]
         . ' Aqui encaixa o lado "' . DM_FUNCOES[$real] . '" de uma peça; o lado desta peça diz "' . DM_FUNCOES[$rot] . '".';
}
function dmColocar(array &$r, int $j, int $id, string $lado, string $toca): void {
    [$rot, $form] = DM_PECAS[$id];
    $F = ['tipo' => 'formula', 'valor' => $form]; $N = ['tipo' => 'funcao', 'valor' => $rot];
    if (!$r['mesa']) $lados = [$F, $N];
    elseif ($lado === 'dir') $lados = $toca === 'formula' ? [$F, $N] : [$N, $F];
    else $lados = $toca === 'formula' ? [$N, $F] : [$F, $N];
    $item = ['id' => $id, 'j' => $j, 'lados' => $lados];
    if ($lado === 'esq') array_unshift($r['mesa'], $item); else $r['mesa'][] = $item;
    array_splice($r['maos'][$j], array_search($id, $r['maos'][$j], true), 1);
    $r['passes'] = 0;
    $r['jogadas'][] = ['j' => $j, 'id' => $id, 'lado' => $lado, 'tipo' => 'jogou'];
}
/* Coloca uma peça. Nada muda quando o encaixe não vale. */
function dmJogar(array &$r, int $j, int $id, string $lado): array {
    if ($r['fim']) return ['ok' => false, 'erro' => 'A rodada já terminou.'];
    if ($j !== $r['vez']) return ['ok' => false, 'erro' => 'Não é a sua vez.'];
    if (!in_array($id, $r['maos'][$j], true)) return ['ok' => false, 'erro' => 'Essa peça não está na sua mão.'];
    if ($lado !== 'esq' && $lado !== 'dir') return ['ok' => false, 'erro' => 'Escolha a ponta da mesa.'];
    $ponta = !$r['mesa'] ? null : ($lado === 'esq' ? dmPontaEsq($r) : dmPontaDir($r));
    $toca = dmLadoQueEncaixa($id, $ponta);
    if (!$toca) return ['ok' => false, 'erro' => 'Encaixe inválido.', 'explicacao' => dmExplicarErro($id, $ponta), 'ponta' => $ponta];
    $antes = $r;
    $outras = array_values(array_filter(dmJogadasValidas($r, $j), fn($m) => !($m['id'] === $id && $m['lado'] === $lado)));
    dmColocar($r, $j, $id, $lado, $toca);
    if (!$r['maos'][$j]) { $r['fim'] = ['como' => 'bateu', 'quem' => $j]; return ['ok' => true, 'fim' => $r['fim']]; }
    if (!dmAlguemJoga($r)) {
        $forcado = false;
        foreach ($outras as $m) {
            $t = $antes; $pt = $m['lado'] === 'esq' ? dmPontaEsq($t) : dmPontaDir($t);
            dmColocar($t, $j, $m['id'], $m['lado'], dmLadoQueEncaixa($m['id'], $pt));
            if (!$t['maos'][$j] || dmAlguemJoga($t)) { $forcado = true; break; }
        }
        $r['fim'] = ['como' => 'fechou', 'quem' => $j, 'forcado' => $forcado];
        return ['ok' => true, 'fim' => $r['fim']];
    }
    $r['vez'] = ($j + 1) % count($r['maos']);
    return ['ok' => true];
}
function dmPassar(array &$r, int $j): array {
    if ($r['fim']) return ['ok' => false, 'erro' => 'A rodada já terminou.'];
    if ($j !== $r['vez']) return ['ok' => false, 'erro' => 'Não é a sua vez.'];
    if (dmJogadasValidas($r, $j)) return ['ok' => false, 'erro' => 'Ainda há jogada possível com as suas peças.'];
    $r['passes']++;
    $r['jogadas'][] = ['j' => $j, 'tipo' => 'passou'];
    $r['vez'] = ($j + 1) % count($r['maos']);
    return ['ok' => true];
}
function dmResultado(array $r): ?array {
    if (!$r['fim']) return null;
    $crit = $r['cfg']['criterio']; $n = count($r['maos']);
    $pontos = array_map(fn($m) => dmPontosMao($m, $crit), $r['maos']);
    $menor = function (array $lista) use ($pontos) { $min = min(array_map(fn($j) => $pontos[$j], $lista)); return array_values(array_filter($lista, fn($j) => $pontos[$j] === $min)); };
    $desempata = function (array $emp) use ($r) {
        if (count($emp) === 1) return $emp[0];
        if ($r['cfg']['empate'] === 'menos_pecas') {
            $min = min(array_map(fn($j) => count($r['maos'][$j]), $emp));
            $f = array_values(array_filter($emp, fn($j) => count($r['maos'][$j]) === $min));
            if (count($f) === 1) return $f[0];
        }
        return null;
    };
    $todos = range(0, $n - 1);
    if ($r['fim']['como'] === 'bateu') { $venc = $r['fim']['quem']; $motivo = 'bateu: ficou sem peças'; }
    elseif (empty($r['fim']['forcado'])) {
        $venc = $desempata($menor($todos));
        $motivo = $venc === null ? 'fechamento natural com empate nos pontos' : 'fechamento natural: menos pontos nas peças da mão';
    } else {
        $q = $r['fim']['quem']; $outros = array_values(array_filter($todos, fn($j) => $j !== $q));
        if (array_reduce($outros, fn($a, $j) => $a && $pontos[$q] < $pontos[$j], true)) { $venc = $q; $motivo = 'fechamento forçado: quem fechou tinha menos pontos'; }
        else { $venc = $desempata($menor($outros)); $motivo = 'fechamento forçado: quem fechou não tinha menos pontos (empatar também perde)'; }
    }
    $levou = 0;
    if ($venc !== null) foreach ($pontos as $j => $p) if ($j !== $venc) $levou += $p;
    return ['vencedor' => $venc, 'motivo' => $motivo, 'pontos' => $pontos, 'levou' => $levou, 'dorme' => $r['dorme']];
}
/* jogada automática (quando o jogador sai ou some da mesa): a peça de mais pontos, como o computador "médio" */
function dmEscolherJogada(array $r, int $j): ?array {
    $ops = dmJogadasValidas($r, $j);
    if (!$ops) return null;
    $crit = $r['cfg']['criterio']; $melhor = $ops[0];
    foreach ($ops as $m) if (dmPontosFormula(DM_PECAS[$m['id']][1], $crit) > dmPontosFormula(DM_PECAS[$melhor['id']][1], $crit)) $melhor = $m;
    return $melhor;
}
function dmNovaPartida(array $cfg, int $quemComeca = 0): array {
    $c = array_merge(DM_CFG_PADRAO, $cfg);
    return ['cfg' => $c, 'placar' => array_fill(0, $c['jogadores'], 0), 'quimicos' => array_fill(0, $c['jogadores'], 0), 'rodadas' => [], 'proximo' => $quemComeca, 'vencedor' => null];
}
function dmRegistrarRodada(array &$p, array $r): array {
    $res = dmResultado($r);
    $p['rodadas'][] = $res + ['fim' => $r['fim']];
    if ($res['vencedor'] !== null) { $p['placar'][$res['vencedor']]++; $p['quimicos'][$res['vencedor']] += $res['levou']; $p['proximo'] = $res['vencedor']; }
    else $p['proximo'] = ($r['inicio'] + 1) % count($p['placar']);
    foreach ($p['placar'] as $j => $v) if ($v >= $p['cfg']['meta']) { $p['vencedor'] = $j; break; }
    return $res;
}

/* configuração de uma mesa/sala vinda do navegador, sempre dentro dos limites */
function dmCfg(array $in, int $jogadores): array {
    return [
        'jogadores' => max(2, min(4, $jogadores)), 'porMao' => 6,
        'criterio' => ($in['criterio'] ?? '') === 'atomos' ? 'atomos' : 'distintos',
        'empate' => ($in['empate'] ?? '') === 'menos_pecas' ? 'menos_pecas' : 'ninguem',
        'meta' => max(1, min(6, (int)($in['meta'] ?? 3))),
        'explicacoes' => ($in['explicacoes'] ?? '') === 'fim' ? 'fim' : 'agora',
        'consulta' => ($in['consulta'] ?? '') === 'bloqueada' ? 'bloqueada' : 'livre',
    ];
}
