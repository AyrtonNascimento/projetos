<?php
/*
 * RadioLab 3D — revisão científica da base de nuclídeos (seção 40 do prompt).
 *   GET  ?acao=revisoes                 → o status mais recente de cada nuclídeo revisado (público, sem o nome de quem revisou)
 *   GET  ?acao=historico&id=u-238       → todas as revisões de um nuclídeo, com quem e quando (só administrador)
 *   POST ?acao=revisar { id, status, nota } → registra uma revisão (só administrador; nunca apaga as anteriores)
 * A base em si (dados/nuclideos.json) não muda por aqui: a revisão registra o parecer; a correção de um valor
 * entra por uma nova versão do arquivo de fonte, com a referência.
 */
require __DIR__ . '/_base.php';

const RL_SCHEMA = 1;
const RL_STATUS = ['a revisar', 'revisado', 'necessita correção'];

function rlDb(): PDO {
    $pdo = db();
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_radiolab_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . RL_SCHEMA;
    if (!is_file($marca)) {
        $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_revisoes (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            nuclideo VARCHAR(16) NOT NULL,
            status VARCHAR(20) NOT NULL,
            nota VARCHAR(600) NOT NULL DEFAULT '',
            usuario_id INT UNSIGNED NOT NULL,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY k_rl_nuc (nuclideo, id),
            CONSTRAINT fk_rl_rev_u FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        @file_put_contents($marca, '1');
    }
    return $pdo;
}
/* ids da base: letras minúsculas, hífen, número e o "m" dos isômeros (ex.: pa-234m) */
function rlId($v): string {
    $id = strtolower(trim((string)$v));
    if (!preg_match('/^[a-z]{1,2}-\d{1,3}m?$/', $id)) erro(422, 'Nuclídeo inválido.');
    return $id;
}

$acao = (string)($_GET['acao'] ?? '');
switch ($acao) {

case 'revisoes': {
    $pdo = rlDb();
    $l = $pdo->query("SELECT r.nuclideo, r.status, r.nota, DATE_FORMAT(r.criado_em, '%Y-%m-%d') em
                      FROM radiolab_revisoes r JOIN (SELECT nuclideo, MAX(id) mid FROM radiolab_revisoes GROUP BY nuclideo) u ON u.mid = r.id
                      ORDER BY r.nuclideo")->fetchAll();
    ok(['revisoes' => $l]);
}

case 'historico': {
    exigirAdmin();
    $id = rlId($_GET['id'] ?? '');
    $q = rlDb()->prepare("SELECT r.status, r.nota, DATE_FORMAT(r.criado_em, '%Y-%m-%d %H:%i') em, u.nome por
                          FROM radiolab_revisoes r JOIN usuarios u ON u.id = r.usuario_id WHERE r.nuclideo = ? ORDER BY r.id DESC LIMIT 100");
    $q->execute([$id]);
    ok(['historico' => $q->fetchAll()]);
}

case 'revisar': {
    exigirMetodo('POST');
    $u = exigirAdmin();
    $in = entradaJson(4000);
    $id = rlId($in['id'] ?? '');
    $st = (string)($in['status'] ?? '');
    if (!in_array($st, RL_STATUS, true)) erro(422, 'Status inválido.');
    $nota = texto($in['nota'] ?? '', 600);
    if ($st === 'necessita correção' && mb_strlen($nota) < 10) erro(422, 'Diga o que precisa ser corrigido e a referência (pelo menos 10 letras).');
    if (limiteEstourado('rl_rev_' . $u['id'], 120, 60)) erro(429, 'Muitas revisões seguidas. Aguarde um pouco.');
    rlDb()->prepare('INSERT INTO radiolab_revisoes (nuclideo, status, nota, usuario_id) VALUES (?, ?, ?, ?)')->execute([$id, $st, $nota, $u['id']]);
    ok(['id' => $id, 'status' => $st]);
}

default:
    erro(400, 'Ação desconhecida.');
}
