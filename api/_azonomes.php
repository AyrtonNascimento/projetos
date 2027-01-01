<?php
/*
 * AzoNomes — base da API da sala entre amigos (tabelas e contas).
 * Incluído por api/azonomes-sala.php, depois do _base.php. Não é acessado diretamente.
 * As regras da mesa são as do OxiCartas (api/_oxicartas_motor.php) com o baralho do AzoNomes, de cartas de nome (api/_azonomes_cartas.php),
 * carregado antes para o motor usar este baralho. As tabelas são próprias (azn_): um código de sala do OxiCartas não abre aqui.
 * Privacidade: numa sala entre amigos, cada pessoa vê só os próprios acertos; não há relatório com nomes.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_azonomes.php') { http_response_code(404); exit; }
require_once __DIR__ . '/_azonomes_cartas.php';
require_once __DIR__ . '/_oxicartas.php';      // o motor e as contas por função (ocSoma, ocSomaMesa, ocTurma)

const AN_SCHEMA = 1;

function anEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_azn_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . AN_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";
    $S = fn(string $n) => "CONSTRAINT $n FOREIGN KEY (sala_id) REFERENCES azn_salas(id) ON DELETE CASCADE";
    $pdo->exec("CREATE TABLE IF NOT EXISTS azn_salas (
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
        INDEX idx_host (host_id), {$U('fk_ans_h', 'host_id')}) $T");
    // saiu: 0 = na sala · 1 = saiu (pode voltar) · 2 = retirado por quem abriu a sala
    $pdo->exec("CREATE TABLE IF NOT EXISTS azn_sala_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id), {$S('fk_ansp_s')}, {$U('fk_ansp_u', 'usuario_id')}) $T");
    // jogo: a partida inteira (mãos, monte, mesa). reg: as respostas sobre funções, [assento, tipo, função, certo, o que disse]; sem nomes
    $pdo->exec("CREATE TABLE IF NOT EXISTS azn_mesas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sala_id INT UNSIGNED NOT NULL,
        lote SMALLINT UNSIGNED NOT NULL, num TINYINT UNSIGNED NOT NULL,
        jogo MEDIUMTEXT NOT NULL,
        reg TEXT NOT NULL,
        venceu TINYINT NOT NULL DEFAULT -1,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        vez_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
        UNIQUE KEY uk_mesa (sala_id, lote, num), {$S('fk_anm_s')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS azn_mesa_jog (
        mesa_id INT UNSIGNED NOT NULL, assento TINYINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (mesa_id, assento), INDEX idx_u (usuario_id),
        CONSTRAINT fk_anmj_m FOREIGN KEY (mesa_id) REFERENCES azn_mesas(id) ON DELETE CASCADE, {$U('fk_anmj_u', 'usuario_id')}) $T");
    @touch($marca);
}
function anDb(): PDO { $pdo = nxDb(); anEstrutura($pdo); return $pdo; }

/* soma as partidas de uma sala, por pessoa e função. $ate: só as partidas anteriores a este lote */
function anContas(PDO $pdo, int $sala, ?int $ate = null): array {
    $pes = [];
    $L = nxQ($pdo, 'SELECT id, reg, venceu FROM azn_mesas WHERE sala_id = ?' . ($ate === null ? '' : ' AND lote < ?'), $ate === null ? [$sala] : [$sala, $ate]);
    $as = []; foreach (nxQ($pdo, 'SELECT j.mesa_id, j.assento, j.usuario_id FROM azn_mesa_jog j JOIN azn_mesas m ON m.id = j.mesa_id WHERE m.sala_id = ?', [$sala]) as $r) $as[(int)$r['mesa_id']][(int)$r['assento']] = (int)$r['usuario_id'];
    foreach ($L as $m) ocSomaMesa($pes, $as[(int)$m['id']] ?? [], json_decode($m['reg'], true) ?: [], (int)$m['venceu']);
    return ['pes' => $pes];
}
