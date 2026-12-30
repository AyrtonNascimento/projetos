<?php
/*
 * Roletas do NOX — base da API de turmas e sala ao vivo (tabelas, papéis e regras comuns).
 * Incluído por api/nox.php e api/nox-sala.php, depois do _base.php. Não é acessado diretamente.
 *
 * Papéis:      admin (usuarios.admin = 1) · professor (pedido aprovado pelo admin; vale também a aprovação de outro
 *              projeto do GEPTEC com turmas) · estudante (os demais)
 * Privacidade: o professor só vê estudantes das SUAS turmas e das SUAS salas. Do progresso recebe números
 *              (perguntas acertadas, partidas, unidades), nunca o que a pessoa informou sobre deficiência.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_nox.php') { http_response_code(404); exit; }

const NX_SCHEMA = 1;
const NX_CERTO = 10;   // elétrons por acerto, vezes 1, 2 ou 3 (o valor da pergunta)
const NX_ERRO = 5;     // elétrons que o erro tira; o baú não fica negativo

function nxEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_nox_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . NX_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";
    $S = fn(string $n) => "CONSTRAINT $n FOREIGN KEY (sala_id) REFERENCES nox_salas(id) ON DELETE CASCADE";
    $pdo->exec("CREATE TABLE IF NOT EXISTS nox_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL, decidido_por INT UNSIGNED NULL,
        {$U('fk_nxp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nox_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), {$U('fk_nxt_p', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nox_turma_alunos (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id), INDEX idx_u (usuario_id),
        CONSTRAINT fk_nxta_t FOREIGN KEY (turma_id) REFERENCES nox_turmas(id) ON DELETE CASCADE, {$U('fk_nxta_u', 'usuario_id')}) $T");
    // origem: a roleta (1 a 4, um tema, t.CODIGO do professor) ou a prova (p.CODIGO). pos = número da pergunta atual (0 = nenhuma ainda)
    $pdo->exec("CREATE TABLE IF NOT EXISTS nox_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        nome VARCHAR(80) NOT NULL,
        origem TEXT NOT NULL,
        modo VARCHAR(10) NOT NULL DEFAULT 'individual',
        ngrupos TINYINT UNSIGNED NOT NULL DEFAULT 0,
        so_turma TINYINT(1) NOT NULL DEFAULT 0,
        estado VARCHAR(10) NOT NULL DEFAULT 'aberta',
        pos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        encerrada_em DATETIME NULL,
        INDEX idx_host (host_id), INDEX idx_turma (turma_id), {$U('fk_nxs_h', 'host_id')},
        CONSTRAINT fk_nxs_t FOREIGN KEY (turma_id) REFERENCES nox_turmas(id) ON DELETE SET NULL) $T");
    // ref: o número da pergunta no banco do jogo (o texto fica no próprio jogo); setor: onde a roda parou (-1 na prova)
    // fase: aberta · conversa (a turma vê as respostas, sem o gabarito, e pode mudar) · revelada
    $pdo->exec("CREATE TABLE IF NOT EXISTS nox_sala_perg (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL,
        ref VARCHAR(80) NOT NULL,
        mult TINYINT UNSIGNED NOT NULL DEFAULT 1,
        certa TINYINT UNSIGNED NOT NULL,
        alternativas TINYINT UNSIGNED NOT NULL,
        setor SMALLINT NOT NULL DEFAULT -1,
        fase VARCHAR(10) NOT NULL DEFAULT 'aberta',
        PRIMARY KEY (sala_id, n), {$S('fk_nxq_s')}) $T");
    // saiu: 0 = na sala · 1 = saiu (pode voltar) · 2 = retirado por quem conduz
    $pdo->exec("CREATE TABLE IF NOT EXISTS nox_sala_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id), {$S('fk_nxsp_s')}, {$U('fk_nxsp_u', 'usuario_id')}) $T");
    // primeira: a resposta antes da conversa; resposta: a que vale
    $pdo->exec("CREATE TABLE IF NOT EXISTS nox_sala_resp (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        primeira TINYINT UNSIGNED NULL,
        resposta TINYINT UNSIGNED NOT NULL,
        PRIMARY KEY (sala_id, n, usuario_id), {$S('fk_nxsr_s')}, {$U('fk_nxsr_u', 'usuario_id')}) $T");
    @touch($marca);
}

function nxDb(): PDO { $pdo = db(); nxEstrutura($pdo); return $pdo; }
function nxQ(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
function nxV(PDO $pdo, string $sql, array $par = []) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchColumn(); }
function nxX(PDO $pdo, string $sql, array $par = []): int { $st = $pdo->prepare($sql); $st->execute($par); return $st->rowCount(); }
function nxTexto($v, int $max): string { return is_scalar($v) ? texto(strip_tags((string)$v), $max) : ''; }
/* um inteiro vindo do navegador; lista ou texto no lugar dele vira 0 */
function nxInt($v): int { return is_int($v) || (is_string($v) && preg_match('/^-?\d{1,9}$/', $v)) ? (int)$v : 0; }
function nxNomeCurto(?string $nome): string {
    $p = preg_split('/\s+/u', trim((string)$nome)) ?: [''];
    return count($p) < 2 ? $p[0] : $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.';
}
function nxPapel(PDO $pdo, array $u): array {
    $status = nxV($pdo, 'SELECT status FROM nox_professores WHERE usuario_id = ?', [$u['id']]) ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    if ($papel === 'estudante') foreach (['separalab_professores', 'organica_professores', 'geomol_professores', 'farm_professores', 'nucleo_professores'] as $tab)
        try { if (nxV($pdo, "SELECT status FROM $tab WHERE usuario_id = ?", [$u['id']]) === 'aprovado') { $papel = 'professor'; break; } } catch (PDOException $e) { /* projeto sem tabela */ }
    return ['papel' => $papel, 'pedido' => $status];
}
function nxExigirProfessor(PDO $pdo, array $u): void {
    if (nxPapel($pdo, $u)['papel'] === 'estudante') erro(403, 'Esta parte é do professor. Peça o perfil na página Turmas; o administrador aprova o pedido.');
}
function nxNovoCodigo(PDO $pdo, string $tabela): string {
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for ($t = 0; $t < 30; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        if (!(int)nxV($pdo, "SELECT COUNT(*) FROM $tabela WHERE codigo = ?", [$cod])) return $cod;
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}
function nxCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', is_scalar($c) ? (string)$c : '') ?? '');
    if (strlen($c) !== 6) erro(422, 'Código inválido: são 6 letras e números.');
    return $c;
}
function nxTurmaMinha(PDO $pdo, array $u, int $id): array {
    $t = nxQ($pdo, 'SELECT id, codigo, professor_id, nome FROM nox_turmas WHERE id = ?', [$id]);
    if (!$t) erro(404, 'Turma não encontrada. Ela pode ter sido apagada.');
    if ((int)$t[0]['professor_id'] !== $u['id']) erro(403, 'Esta turma é de outro professor.');
    return ['id' => (int)$t[0]['id'], 'codigo' => $t[0]['codigo'], 'nome' => $t[0]['nome']];
}
/* o que o professor recebe do progresso: só contagens */
function nxResumo(?string $json): array {
    $d = json_decode((string)$json, true);
    if (!is_array($d)) $d = [];
    $n = fn(string $k): int => is_array($d[$k] ?? null) ? count($d[$k]) : 0;
    $un = is_array($d['unidades'] ?? null) ? $d['unidades'] : [];
    $pa = is_array($d['partidas'] ?? null) ? $d['partidas'] : [];
    $num = fn($v): int => is_numeric($v) ? max(0, (int)$v) : 0;
    return ['perguntas' => $n('cartas') + $n('extras'), 'partidas' => $num($pa['j'] ?? 0), 'unidades' => count(array_filter($un, fn($v) => $num($v) >= 3)),
            'lab' => $n('lab'), 'dia' => $n('achados'), 'enem' => $n('enem'), 'simulados' => $num($d['simulados'] ?? 0)];
}
