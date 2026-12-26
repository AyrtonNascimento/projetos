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

const DM_SCHEMA = 2;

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
    // versão 4.0: modelos de partida do professor, personalização da turma e o composto de cada lance
    $pdo->exec("CREATE TABLE IF NOT EXISTS domino_modelos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        professor_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        nome VARCHAR(80) NOT NULL,
        objetivo VARCHAR(400) NOT NULL DEFAULT '',
        cfg TEXT NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), INDEX idx_turma (turma_id),
        {$U('fk_dmmod_p', 'professor_id')}) $T");
    dmColuna($pdo, 'domino_lances', 'formula', "VARCHAR(16) NOT NULL DEFAULT ''");
    dmColuna($pdo, 'domino_turmas', 'cfg', 'TEXT NULL');
    dmColuna($pdo, 'domino_turma_alunos', 'mostrar_nome', 'TINYINT UNSIGNED NOT NULL DEFAULT 0');
    @file_put_contents($marca, date('c'));
}
/* acrescenta uma coluna só se ela ainda não existe (vale no MySQL e no MariaDB) */
function dmColuna(PDO $pdo, string $tab, string $col, string $def): void {
    $tem = (int)dmV($pdo, 'SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?', [$tab, $col]);
    if (!$tem) $pdo->exec("ALTER TABLE $tab ADD COLUMN $col $def");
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
function dmEmbaralhadas(?array $pecas = null): array {
    $a = $pecas ?: array_keys(DM_PECAS);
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
        'jogadores' => max(2, min(4, $jogadores)),
        'criterio' => ($in['criterio'] ?? '') === 'atomos' ? 'atomos' : 'distintos',
        'empate' => ($in['empate'] ?? '') === 'menos_pecas' ? 'menos_pecas' : 'ninguem',
        'meta' => max(1, min(6, (int)($in['meta'] ?? 3))),
        'explicacoes' => ($in['explicacoes'] ?? '') === 'fim' ? 'fim' : 'agora',
        'consulta' => ($in['consulta'] ?? '') === 'bloqueada' ? 'bloqueada' : 'livre',
    ] + dmBaralho($in, max(2, min(4, $jogadores)));
}
/* classificação de uma sala: pontos por vitória; desempate por rodadas vencidas, pontos químicos e menos recusas */
function dmClassificacao(PDO $pdo, array $s): array {
    $pv = (int)($s['cfg']['pts_vitoria'] ?? 3);
    $l = dmQ($pdo, 'SELECT r.usuario_id, COUNT(*) partidas, SUM(r.venceu) vitorias, SUM(r.rodadas_vencidas) rodadas, SUM(r.pontos_quimicos) quimicos,
                           SUM(r.jogadas) jogadas, SUM(r.erros) erros
                    FROM domino_resultados r WHERE r.sala_id = ? GROUP BY r.usuario_id', [$s['id']]);
    foreach ($l as &$x) { foreach (['usuario_id', 'partidas', 'vitorias', 'rodadas', 'quimicos', 'jogadas', 'erros'] as $k) $x[$k] = (int)$x[$k]; $x['pontos'] = $x['vitorias'] * $pv; }
    unset($x);
    usort($l, fn($a, $b) => [$b['pontos'], $b['rodadas'], $b['quimicos'], $a['erros']] <=> [$a['pontos'], $a['rodadas'], $a['quimicos'], $b['erros']]);
    return $l;
}
/* ---------- versão 4.0: painéis, metas, ranking e certificados ---------- */
const DM_XP_CHAVES = ['encaixe', 'sequencia3', 'rodada', 'partida', 'questao', 'questoesTodas', 'identificacao', 'nomenclatura', 'justificativa', 'desafio', 'quiz', 'missao'];
const DM_ORDEM = ['acido', 'base', 'sal', 'oxido'];
function dmVazio(): array { return ['partidas' => 0, 'vitorias' => 0, 'certos' => 0, 'erros' => 0, 'por_funcao' => (object)[]]; }
/* soma os lances (encaixes certos e recusados do próprio estudante) e as partidas, com filtros de período e de modalidade */
function dmAgregar(PDO $pdo, array $ids, array $f): array {
    $out = ['resumo' => ['partidas' => 0, 'vitorias' => 0, 'certos' => 0, 'erros' => 0, 'estudantes' => 0], 'por_funcao' => [], 'compostos' => [], 'evolucao' => [], 'alunos' => []];
    if (!$ids) { foreach (DM_ORDEM as $fn) $out['por_funcao'][] = ['funcao' => $fn, 'certos' => 0, 'erros' => 0]; return $out; }
    $ph = implode(',', array_fill(0, count($ids), '?'));
    $wl = ["l.usuario_id IN ($ph)", "l.tipo IN ('jogou', 'erro')"]; $pl = $ids;
    $wr = ["r.usuario_id IN ($ph)"]; $pr = $ids;
    if ($f['de'] ?? '') { $wl[] = 'l.criado_em >= ?'; $pl[] = $f['de'] . ' 00:00:00'; $wr[] = 'r.criado_em >= ?'; $pr[] = $f['de'] . ' 00:00:00'; }
    if ($f['ate'] ?? '') { $d = date('Y-m-d', strtotime($f['ate'] . ' +1 day')) . ' 00:00:00'; $wl[] = 'l.criado_em < ?'; $pl[] = $d; $wr[] = 'r.criado_em < ?'; $pr[] = $d; }
    if (($f['modo'] ?? '') === 'online') { $wl[] = 'm.sala_id IS NULL'; $wr[] = 'r.sala_id IS NULL'; }
    if (($f['modo'] ?? '') === 'sala') { $wl[] = 'm.sala_id IS NOT NULL'; $wr[] = 'r.sala_id IS NOT NULL'; }
    $WL = implode(' AND ', $wl);
    $al = []; $pf = array_fill_keys(DM_ORDEM, ['certos' => 0, 'erros' => 0]); $cp = [];
    foreach (dmQ($pdo, "SELECT l.usuario_id, l.funcao, l.formula, l.tipo, COUNT(*) n FROM domino_lances l JOIN domino_mesas m ON m.id = l.mesa_id
                        WHERE $WL GROUP BY l.usuario_id, l.funcao, l.formula, l.tipo", $pl) as $x) {
        $id = (int)$x['usuario_id']; $k = $x['tipo'] === 'jogou' ? 'certos' : 'erros'; $n = (int)$x['n']; $fn = $x['funcao'];
        $al[$id] = $al[$id] ?? ['partidas' => 0, 'vitorias' => 0, 'certos' => 0, 'erros' => 0, 'por_funcao' => []];
        $al[$id][$k] += $n; $out['resumo'][$k] += $n;
        if (isset($pf[$fn])) { $pf[$fn][$k] += $n; $al[$id]['por_funcao'][$fn][$k] = ($al[$id]['por_funcao'][$fn][$k] ?? 0) + $n; }
        if ($x['formula'] !== '' && isset(DM_COMPOSTOS[$x['formula']])) { $cp[$x['formula']] = $cp[$x['formula']] ?? ['certos' => 0, 'erros' => 0]; $cp[$x['formula']][$k] += $n; }
    }
    foreach (dmQ($pdo, 'SELECT r.usuario_id, COUNT(*) partidas, SUM(r.venceu) vitorias FROM domino_resultados r WHERE ' . implode(' AND ', $wr) . ' GROUP BY r.usuario_id', $pr) as $x) {
        $id = (int)$x['usuario_id'];
        $al[$id] = $al[$id] ?? ['partidas' => 0, 'vitorias' => 0, 'certos' => 0, 'erros' => 0, 'por_funcao' => []];
        $al[$id]['partidas'] = (int)$x['partidas']; $al[$id]['vitorias'] = (int)$x['vitorias'];
        $out['resumo']['partidas'] += (int)$x['partidas']; $out['resumo']['vitorias'] += (int)$x['vitorias'];
    }
    foreach ($al as &$a) { $a['por_funcao'] = (object)$a['por_funcao']; } unset($a);
    $out['resumo']['estudantes'] = count($al);
    foreach (DM_ORDEM as $fn) $out['por_funcao'][] = ['funcao' => $fn] + $pf[$fn];
    foreach ($cp as $fo => $v) $out['compostos'][] = ['formula' => $fo, 'funcao' => DM_COMPOSTOS[$fo][0]] + $v;
    usort($out['compostos'], fn($a, $b) => [$b['erros'], $a['certos']] <=> [$a['erros'], $b['certos']]);
    foreach (dmQ($pdo, "SELECT DATE_FORMAT(DATE_SUB(DATE(l.criado_em), INTERVAL WEEKDAY(l.criado_em) DAY), '%Y-%m-%d') semana, l.tipo, COUNT(*) n
                        FROM domino_lances l JOIN domino_mesas m ON m.id = l.mesa_id WHERE $WL GROUP BY semana, l.tipo ORDER BY semana", $pl) as $x) {
        $s = $x['semana'];
        if (!$out['evolucao'] || end($out['evolucao'])['semana'] !== $s) $out['evolucao'][] = ['semana' => $s, 'certos' => 0, 'erros' => 0];
        $out['evolucao'][count($out['evolucao']) - 1][$x['tipo'] === 'jogou' ? 'certos' : 'erros'] += (int)$x['n'];
    }
    $out['alunos'] = $al;
    return $out;
}
/* o que o estudante fez sozinho (salvo na conta pelo progresso do jogo) */
function dmResumoEstudo(array $d): array {
    $q = $d['quiz'] ?? [];
    return ['xp' => (int)($d['xp'] ?? 0), 'certos' => (int)($d['certos'] ?? 0), 'erros' => (int)($d['erros'] ?? 0),
            'quiz' => ['sessoes' => (int)($q['sessoes'] ?? 0), 'certos' => (int)($q['certos'] ?? 0), 'total' => (int)($q['total'] ?? 0), 'melhor_nivel' => (object)array_map('intval', is_array($q['melhorNivel'] ?? null) ? $q['melhorNivel'] : [])],
            'desafios' => (int)($d['desafios']['feitos'] ?? 0), 'dicas' => (int)($d['dicas'] ?? 0), 'modulos' => count(array_filter(is_array($d['modulos'] ?? null) ? $d['modulos'] : [])),
            'missoes' => (int)($d['missoes']['total'] ?? 0), 'partidas' => (int)($d['partidas'] ?? 0)];
}
/* metas coletivas da turma (todos juntos, sem ranking) */
function dmColetiva(PDO $pdo, array $ids): array {
    $certos = 0; $partidas = 0; $pf = array_fill_keys(DM_ORDEM, ['c' => 0, 'e' => 0]);
    if ($ids) {
        $ph = implode(',', array_fill(0, count($ids), '?'));
        foreach (dmQ($pdo, "SELECT funcao, tipo, COUNT(*) n FROM domino_lances WHERE usuario_id IN ($ph) AND tipo IN ('jogou', 'erro') GROUP BY funcao, tipo", $ids) as $x) {
            if ($x['tipo'] === 'jogou') $certos += (int)$x['n'];
            if (isset($pf[$x['funcao']])) $pf[$x['funcao']][$x['tipo'] === 'jogou' ? 'c' : 'e'] += (int)$x['n'];
        }
        $partidas = (int)dmV($pdo, "SELECT COUNT(DISTINCT mesa_id) FROM domino_resultados WHERE usuario_id IN ($ph)", $ids);
    }
    $boas = count(array_filter($pf, fn($v) => $v['c'] + $v['e'] >= 20 && $v['c'] / ($v['c'] + $v['e']) >= 0.8));
    $m = [['🔗', '100 encaixes certos juntos', $certos, 100], ['⛓️', '500 encaixes certos juntos', $certos, 500], ['🎲', '30 partidas jogadas pela turma', $partidas, 30],
          ['🧪', 'As 4 funções com 80% de acerto (pelo menos 20 lances em cada)', $boas, 4]];
    return array_map(fn($x) => ['emoji' => $x[0], 'nome' => $x[1], 'valor' => min($x[2], $x[3]), 'meta' => $x[3], 'feito' => $x[2] >= $x[3]], $m);
}
/* ranking opcional da turma: 3 pontos por partida vencida + 1 por rodada vencida (só quem já jogou) */
function dmRanking(PDO $pdo, array $ids): array {
    if (!$ids) return [];
    $ph = implode(',', array_fill(0, count($ids), '?'));
    $l = dmQ($pdo, "SELECT usuario_id, SUM(venceu) vitorias, SUM(rodadas_vencidas) rodadas, SUM(jogadas) certos FROM domino_resultados WHERE usuario_id IN ($ph) GROUP BY usuario_id", $ids);
    foreach ($l as &$x) { $x = ['usuario_id' => (int)$x['usuario_id'], 'vitorias' => (int)$x['vitorias'], 'certos' => (int)$x['certos'], 'pontos' => 3 * (int)$x['vitorias'] + (int)$x['rodadas']]; } unset($x);
    usort($l, fn($a, $b) => [$b['pontos'], $b['certos']] <=> [$a['pontos'], $a['certos']]);
    return $l;
}
/* código de verificação do certificado: não dá para inventar sem a chave do servidor */
function dmCodigoCert(int $salaId, string $cod, int $uid): string {
    $s = segredos();
    return $cod . '-' . strtoupper(substr(hash_hmac('sha256', "$salaId:$uid", ($s['DB_PASS'] ?? '') . '|domino-certificado'), 0, 10));
}
/* modelo de partida do professor (modo personalizado): vale para quem o criou e para os estudantes da turma dele */
function dmModelo(PDO $pdo, array $u, int $id): array {
    $m = dmQ($pdo, 'SELECT id, professor_id, turma_id, nome, objetivo, cfg FROM domino_modelos WHERE id = ?', [$id])[0] ?? null;
    if (!$m) erro(404, 'Modelo de partida não encontrado.');
    $ok = (int)$m['professor_id'] === $u['id'] || $u['admin']
       || ($m['turma_id'] && (int)dmV($pdo, 'SELECT COUNT(*) FROM domino_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [(int)$m['turma_id'], $u['id']]));
    if (!$ok) erro(403, 'Este modelo é de outra turma.');
    $m['cfg'] = json_decode($m['cfg'], true) ?: [];
    return $m;
}
function dmComModelo(PDO $pdo, array $u, array $in): array {
    if (empty($in['modelo_id'])) return $in;
    $m = dmModelo($pdo, $u, (int)$in['modelo_id']);
    return array_merge($in, $m['cfg'], ['modelo' => $m['nome'], 'objetivo' => $m['objetivo']]);
}
/* configuração de um modelo, sempre dentro dos limites */
function dmModeloCfg(array $c): array {
    $j = max(2, min(4, (int)($c['jogadores'] ?? 2)));
    $b = dmCfg($c, $j);
    $out = ['jogadores' => $j, 'porMao' => max(3, min(7, (int)($c['porMao'] ?? 6))), 'criterio' => $b['criterio'], 'empate' => $b['empate'], 'meta' => $b['meta'],
            'explicacoes' => $b['explicacoes'], 'consulta' => $b['consulta'], 'duracao' => max(0, min(180, (int)($c['duracao'] ?? 0)))];
    if (!empty($b['pecas'])) $out['pecas'] = $b['pecas'];
    return $out;
}
/* modo personalizado: o professor escolhe as peças (de 10 a 28) e quantas vão para cada mão (3 a 7).
   Se não couber, a mão diminui até caber: jogadores × mão nunca passa do baralho. */
function dmBaralho(array $in, int $jogadores): array {
    $ids = array_values(array_unique(array_filter(array_map('intval', is_array($in['pecas'] ?? null) ? $in['pecas'] : []), fn($i) => isset(DM_PECAS[$i]))));
    sort($ids);
    $pecas = count($ids) >= max(10, 3 * $jogadores) && count($ids) < count(DM_PECAS) ? $ids : null;   // cada mão precisa de pelo menos 3 peças
    $n = $pecas ? count($pecas) : count(DM_PECAS);
    $porMao = max(3, min(7, (int)($in['porMao'] ?? 6)));
    $porMao = max(3, min($porMao, intdiv($n, $jogadores)));
    $out = ['porMao' => $porMao];
    if ($pecas) $out['pecas'] = $pecas;
    $obj = dmTexto($in['objetivo'] ?? '', 300); if ($obj !== '') $out['objetivo'] = $obj;
    $mod = dmTexto($in['modelo'] ?? '', 80); if ($mod !== '') $out['modelo'] = $mod;
    return $out;
}
