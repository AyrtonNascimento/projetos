<?php
/*
 * OxiCartas — base da API de turmas e sala ao vivo (tabelas e regras comuns).
 * Incluído por api/oxicartas.php e api/oxicartas-sala.php, depois do _base.php. Não é acessado diretamente.
 * O perfil de professor é o mesmo das Roletas do NOX (um pedido só, aprovado pelo administrador); as turmas são separadas:
 * entrar em uma turma do NOX não mostra o progresso do OxiCartas a ninguém.
 * Privacidade: o professor só vê estudantes das SUAS turmas e das SUAS salas, e só números (acertos por função, rodadas, último uso).
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_oxicartas.php') { http_response_code(404); exit; }
require_once __DIR__ . '/_nox.php';
require_once __DIR__ . '/_oxicartas_motor.php';

const OC_SCHEMA = 1;

function ocEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_oxc_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . OC_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";
    $S = fn(string $n) => "CONSTRAINT $n FOREIGN KEY (sala_id) REFERENCES oxc_salas(id) ON DELETE CASCADE";
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), {$U('fk_oxt_p', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_turma_alunos (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id), INDEX idx_u (usuario_id),
        CONSTRAINT fk_oxta_t FOREIGN KEY (turma_id) REFERENCES oxc_turmas(id) ON DELETE CASCADE, {$U('fk_oxta_u', 'usuario_id')}) $T");
    // atividade: espera · perguntas (todos respondem a mesma) · mesas (partidas ao mesmo tempo). lote: a partida atual; explica: a função que quem conduz está explicando
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        nome VARCHAR(80) NOT NULL,
        so_turma TINYINT(1) NOT NULL DEFAULT 0,
        ngrupos TINYINT UNSIGNED NOT NULL DEFAULT 0,
        cfg TEXT NOT NULL,
        estado VARCHAR(10) NOT NULL DEFAULT 'aberta',
        atividade VARCHAR(10) NOT NULL DEFAULT 'espera',
        pausada TINYINT(1) NOT NULL DEFAULT 0,
        explica VARCHAR(10) NOT NULL DEFAULT '',
        pos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        lote SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        encerrada_em DATETIME NULL,
        INDEX idx_host (host_id), INDEX idx_turma (turma_id), {$U('fk_oxs_h', 'host_id')},
        CONSTRAINT fk_oxs_t FOREIGN KEY (turma_id) REFERENCES oxc_turmas(id) ON DELETE SET NULL) $T");
    // saiu: 0 = na sala · 1 = saiu (pode voltar) · 2 = retirado por quem conduz
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_sala_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id), {$S('fk_oxsp_s')}, {$U('fk_oxsp_u', 'usuario_id')}) $T");
    // ref: tipo.nível.funções.semente; o jogo monta o texto a partir dela. fase: aberta · conversa (a turma vê as respostas, sem o gabarito) · revelada
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_sala_perg (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL,
        ref VARCHAR(90) NOT NULL,
        f VARCHAR(10) NOT NULL,
        certa TINYINT UNSIGNED NOT NULL,
        alternativas TINYINT UNSIGNED NOT NULL,
        fase VARCHAR(10) NOT NULL DEFAULT 'aberta',
        PRIMARY KEY (sala_id, n), {$S('fk_oxq_s')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_sala_resp (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        primeira TINYINT UNSIGNED NULL,
        resposta TINYINT UNSIGNED NOT NULL,
        PRIMARY KEY (sala_id, n, usuario_id), {$S('fk_oxsr_s')}, {$U('fk_oxsr_u', 'usuario_id')}) $T");
    // jogo: a partida inteira (mãos, monte, mesa). reg: as respostas sobre funções, [assento, tipo, função, certo, o que disse]; sem nomes
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_mesas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sala_id INT UNSIGNED NOT NULL,
        lote SMALLINT UNSIGNED NOT NULL, num TINYINT UNSIGNED NOT NULL,
        jogo MEDIUMTEXT NOT NULL,
        reg TEXT NOT NULL,
        venceu TINYINT NOT NULL DEFAULT -1,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        vez_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
        UNIQUE KEY uk_mesa (sala_id, lote, num), {$S('fk_oxm_s')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS oxc_mesa_jog (
        mesa_id INT UNSIGNED NOT NULL, assento TINYINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (mesa_id, assento), INDEX idx_u (usuario_id),
        CONSTRAINT fk_oxmj_m FOREIGN KEY (mesa_id) REFERENCES oxc_mesas(id) ON DELETE CASCADE, {$U('fk_oxmj_u', 'usuario_id')}) $T");
    @touch($marca);
}
function ocDb(): PDO { $pdo = nxDb(); ocEstrutura($pdo); return $pdo; }
function ocTurmaMinha(PDO $pdo, array $u, int $id): array {
    $t = nxQ($pdo, 'SELECT id, codigo, professor_id, nome FROM oxc_turmas WHERE id = ?', [$id]);
    if (!$t) erro(404, 'Turma não encontrada. Ela pode ter sido apagada.');
    if ((int)$t[0]['professor_id'] !== $u['id']) erro(403, 'Esta turma é de outro professor.');
    return ['id' => (int)$t[0]['id'], 'codigo' => $t[0]['codigo'], 'nome' => $t[0]['nome']];
}
/* só as sete funções, em pares [acertos, respostas] */
function ocFuncoes($top): array {
    $s = [];
    if (is_array($top)) foreach (OC_FUNCOES as $f)
        if (is_array($top[$f] ?? null)) { $t = max(0, (int)($top[$f][1] ?? 0)); if ($t) $s[$f] = [min($t, max(0, (int)($top[$f][0] ?? 0))), $t]; }
    return $s;
}
/* o que o professor recebe do progresso individual */
function ocResumo(?string $json): array {
    $d = json_decode((string)$json, true);
    if (!is_array($d)) $d = [];
    $num = fn($v): int => is_numeric($v) ? max(0, (int)$v) : 0;
    $jo = is_array($d['jogos'] ?? null) ? $d['jogos'] : []; $pt = is_array($d['pts'] ?? null) ? $d['pts'] : [];
    return ['rodadas' => $num($jo['fim'] ?? 0), 'jogadas' => $num($pt['valida'] ?? 0), 'ligacoes' => $num($pt['associa'] ?? 0), 'f' => (object)ocFuncoes($d['top'] ?? null)];
}
/* soma as respostas de uma sala, por pessoa e função: as perguntas reveladas e as partidas em mesas. $ate: só as partidas anteriores a este lote */
function ocContas(PDO $pdo, int $sala, ?int $ate = null): array {
    $pes = []; $por = [];
    foreach (nxQ($pdo, "SELECT q.n, q.ref, q.f, q.certa, r.usuario_id, r.primeira, r.resposta FROM oxc_sala_perg q LEFT JOIN oxc_sala_resp r ON r.sala_id = q.sala_id AND r.n = q.n
                         WHERE q.sala_id = ? AND q.fase = 'revelada' ORDER BY q.n", [$sala]) as $r) {
        $n = (int)$r['n']; $certa = (int)$r['certa'];
        $por[$n] ??= ['n' => $n, 'ref' => $r['ref'], 'f' => $r['f'], 'certa' => $certa, 'respostas' => 0, 'certas' => 0, 'antes' => 0];
        if ($r['usuario_id'] === null) continue;
        $ok = (int)$r['resposta'] === $certa;
        ocSoma($pes, (int)$r['usuario_id'], 'p', $r['f'], $ok);
        $por[$n]['respostas']++;
        if ($ok) $por[$n]['certas']++;
        if ($r['primeira'] !== null && (int)$r['primeira'] === $certa) $por[$n]['antes']++;
    }
    $L = nxQ($pdo, 'SELECT id, reg, venceu FROM oxc_mesas WHERE sala_id = ?' . ($ate === null ? '' : ' AND lote < ?'), $ate === null ? [$sala] : [$sala, $ate]);
    $as = []; foreach (nxQ($pdo, 'SELECT j.mesa_id, j.assento, j.usuario_id FROM oxc_mesa_jog j JOIN oxc_mesas m ON m.id = j.mesa_id WHERE m.sala_id = ?', [$sala]) as $r) $as[(int)$r['mesa_id']][(int)$r['assento']] = (int)$r['usuario_id'];
    foreach ($L as $m) ocSomaMesa($pes, $as[(int)$m['id']] ?? [], json_decode($m['reg'], true) ?: [], (int)$m['venceu']);
    return ['pes' => $pes, 'por' => array_values($por)];
}
/* $pes[usuário] = [f => [função => [certas, total]], conf => ["função>o que disse" => vezes], jogos, venceu] */
function ocSoma(array &$pes, int $id, string $tipo, string $f, bool $ok, ?string $disse = null): void {
    $pes[$id] ??= ['f' => [], 'conf' => [], 'jogos' => 0, 'venceu' => 0];
    $x = $pes[$id]['f'][$f] ?? [0, 0];
    $pes[$id]['f'][$f] = [$x[0] + ($ok ? 1 : 0), $x[1] + 1];
    if (!$ok && $disse) $pes[$id]['conf']["$f>$disse"] = ($pes[$id]['conf']["$f>$disse"] ?? 0) + 1;
}
function ocSomaMesa(array &$pes, array $assentos, array $reg, int $venceu): void {
    foreach ($reg as [$q, $tipo, $f, $ok, $disse]) if (isset($assentos[$q])) ocSoma($pes, $assentos[$q], $tipo, $f, (bool)$ok, $disse);
    if ($venceu >= 0) foreach ($assentos as $q => $id) { $pes[$id] ??= ['f' => [], 'conf' => [], 'jogos' => 0, 'venceu' => 0]; $pes[$id]['jogos']++; if ($q === $venceu) $pes[$id]['venceu']++; }
}
/* o total da turma: por função e as trocas mais comuns */
function ocTurma(array $pes): array {
    $f = []; $c = [];
    foreach ($pes as $p) {
        foreach ($p['f'] as $k => [$a, $t]) { $x = $f[$k] ?? [0, 0]; $f[$k] = [$x[0] + $a, $x[1] + $t]; }
        foreach ($p['conf'] as $k => $n) $c[$k] = ($c[$k] ?? 0) + $n;
    }
    arsort($c);
    return ['f' => (object)$f, 'conf' => (object)array_slice($c, 0, 6, true)];
}
