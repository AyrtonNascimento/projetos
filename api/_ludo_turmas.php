<?php
/*
 * Ludo das Ligações Químicas — base da API de turmas e aulas ao vivo (tabelas ldl_*, separadas das da sala entre amigos).
 * Adaptada da do RadioLab 3D. Incluída por api/ludo-turmas.php e api/ludo-aula.php, depois do _base.php. Não é acessada diretamente.
 *
 * Papéis:      admin (usuarios.admin = 1) · professor (pedido aprovado pelo admin; vale também a aprovação do GeoMol,
 *              do Farm, do NÚCLEO LAB ou do OrganiLab 3D) · estudante (os demais)
 * Privacidade: o professor só vê estudantes das SUAS turmas e de quem participou das SUAS salas. Do progresso, recebe
 *              passos, acertos e datas; o texto das reflexões nunca sai da conta do estudante.
 */
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_ludo_turmas.php') { http_response_code(404); exit; }

const OL_SCHEMA = 1;
const OL_FATORES = [1.0, 1.5, 2.0, 3.0];       // tempo por estudante, definido pelo professor
const OL_TAREFAS = ['modulo', 'lab', 'aventura', 'desafio', 'avaliacao', 'partida', 'link'];
const OL_TRILHAS = ['fund', 'medio', 'tecnico', 'superior'];   // nível da turma
/* só serviços conhecidos: o link abre em outra aba, para todos os estudantes da sala */
const OL_VIDEO = ['meet.google.com', 'meet.jit.si', 'teams.microsoft.com', 'teams.live.com', 'conferenciaweb.rnp.br', 'zoom.us'];

function olEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_ldl_turmas_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . OL_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";
    $S = fn(string $n) => "CONSTRAINT $n FOREIGN KEY (sala_id) REFERENCES ldl_aulas(id) ON DELETE CASCADE";

    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        mensagem VARCHAR(400) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL, decidido_por INT UNSIGNED NULL,
        {$U('fk_ldp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        trilha VARCHAR(10) NOT NULL DEFAULT 'medio',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), {$U('fk_ldt_p', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_turma_alunos (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        fator DECIMAL(3,2) NOT NULL DEFAULT 1.00,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id), INDEX idx_u (usuario_id),
        CONSTRAINT fk_ldta_t FOREIGN KEY (turma_id) REFERENCES ldl_turmas(id) ON DELETE CASCADE, {$U('fk_ldta_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_tarefas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        turma_id INT UNSIGNED NOT NULL,
        tipo VARCHAR(14) NOT NULL,
        ref VARCHAR(300) NOT NULL,
        titulo VARCHAR(120) NOT NULL,
        recado VARCHAR(400) NOT NULL DEFAULT '',
        prazo DATE NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_t (turma_id),
        CONSTRAINT fk_ldta2_t FOREIGN KEY (turma_id) REFERENCES ldl_turmas(id) ON DELETE CASCADE) $T");
    // aula ao vivo: pos = número da atividade atual (0 = nenhuma ainda)
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_aulas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        nome VARCHAR(120) NOT NULL,
        estado VARCHAR(10) NOT NULL DEFAULT 'aberta',
        config TEXT NOT NULL,
        pos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        ativa TINYINT(1) NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        encerrada_em DATETIME NULL,
        INDEX idx_host (host_id), INDEX idx_turma (turma_id),
        {$U('fk_lds_h', 'host_id')},
        CONSTRAINT fk_lds_t FOREIGN KEY (turma_id) REFERENCES ldl_turmas(id) ON DELETE SET NULL) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_aula_atv (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL,
        tipo VARCHAR(10) NOT NULL,
        modo VARCHAR(6) NOT NULL DEFAULT 'cada',
        titulo VARCHAR(160) NOT NULL,
        dados MEDIUMTEXT NOT NULL,
        fase VARCHAR(10) NOT NULL DEFAULT 'aberta',
        inicio_ms BIGINT NOT NULL DEFAULT 0,
        tempo_s SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n), {$S('fk_ldsa_s')}) $T");
    // saiu: 0 = na sala · 1 = saiu (pode voltar) · 2 = retirado pelo professor
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_aula_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        num SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        mostrar_nome TINYINT(1) NOT NULL DEFAULT 0,
        mao TINYINT(1) NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id), {$S('fk_ldsp_s')}, {$U('fk_ldsp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_aula_resp (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        resposta MEDIUMTEXT NOT NULL,
        acertou TINYINT(1) NULL,
        pontos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        tempo_ms INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n, usuario_id), {$S('fk_ldsr_s')}, {$U('fk_ldsr_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_aula_msg (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        texto VARCHAR(300) NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_s (sala_id), {$S('fk_ldsm_s')}, {$U('fk_ldsm_u', 'usuario_id')}) $T");
    // lousa de moléculas de cada grupo: só quem está com a caneta escreve
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_aula_lousa (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, grupo TINYINT UNSIGNED NOT NULL,
        dados MEDIUMTEXT NOT NULL,
        rev INT UNSIGNED NOT NULL DEFAULT 0,
        caneta_id INT UNSIGNED NOT NULL DEFAULT 0,
        caneta_ms BIGINT NOT NULL DEFAULT 0,
        entregue TINYINT(1) NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n, grupo), {$S('fk_ldsl_s')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ldl_aula_traco (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, grupo TINYINT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        dados VARCHAR(3000) NOT NULL,
        INDEX idx_q (sala_id, n, grupo), {$S('fk_ldsq_s')}, {$U('fk_ldsq_u', 'usuario_id')}) $T");
    @touch($marca);
}

function olDb(): PDO { $pdo = db(); olEstrutura($pdo); return $pdo; }
function olQ(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
function olV(PDO $pdo, string $sql, array $par = []) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchColumn(); }
function olX(PDO $pdo, string $sql, array $par = []): int { $st = $pdo->prepare($sql); $st->execute($par); return $st->rowCount(); }
function olMs(): int { return (int)round(microtime(true) * 1000); }
function olTexto($v, int $max): string { return is_scalar($v) ? texto(strip_tags((string)$v), $max) : ''; }
function olJson($v): string { return (string)json_encode($v, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); }

function olNomeCurto(?string $nome): string {
    $p = preg_split('/\s+/u', trim((string)$nome)) ?: [''];
    return count($p) < 2 ? $p[0] : $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.';
}
function olPapel(PDO $pdo, array $u): array {
    $status = olV($pdo, 'SELECT status FROM ldl_professores WHERE usuario_id = ?', [$u['id']]) ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    // quem já foi aprovado em outro projeto do GEPTEC não precisa pedir de novo (a tabela pode ainda não existir)
    if ($papel === 'estudante') foreach (['geomol_professores', 'farm_professores', 'nucleo_professores', 'organica_professores', 'oxidados_professores', 'radiolab_professores', 'separalab_professores', 'domino_professores', 'nox_professores'] as $tab)
        try { if (olV($pdo, "SELECT status FROM $tab WHERE usuario_id = ?", [$u['id']]) === 'aprovado') { $papel = 'professor'; break; } } catch (PDOException $e) { /* projeto sem tabela */ }
    return ['papel' => $papel, 'pedido' => $status];
}
function olExigirProfessor(PDO $pdo, array $u): void {
    if (olPapel($pdo, $u)['papel'] === 'estudante') erro(403, 'Esta parte é do professor. Peça o perfil na página Turmas; o administrador aprova o pedido.');
}
function olNovoCodigo(PDO $pdo, string $tabela): string {
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L
    for ($t = 0; $t < 30; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        if (!(int)olV($pdo, "SELECT COUNT(*) FROM $tabela WHERE codigo = ?", [$cod])) return $cod;
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}
function olCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', is_scalar($c) ? (string)$c : '') ?? '');
    if (strlen($c) !== 6) erro(422, 'Código inválido: são 6 letras e números.');
    return $c;
}
/* A turma, se for da pessoa (ou se ela for admin). */
function olTurmaMinha(PDO $pdo, array $u, int $id): array {
    $t = olQ($pdo, 'SELECT id, codigo, professor_id, nome, trilha FROM ldl_turmas WHERE id = ?', [$id]);
    if (!$t || ((int)$t[0]['professor_id'] !== $u['id'] && !$u['admin'])) erro(403, 'Esta turma é de outro professor.');
    return ['id' => (int)$t[0]['id'], 'professor_id' => (int)$t[0]['professor_id']] + $t[0];
}
function olHttps($v): string {
    $v = trim(is_scalar($v) ? (string)$v : '');
    if ($v === '') return '';
    if (strlen($v) > 300 || !preg_match('~^https://[^\s<>"\']+$~i', $v) || !filter_var($v, FILTER_VALIDATE_URL)) erro(422, 'Use um endereço completo, começando com https://');
    return $v;
}
function olVideo($v): string {
    $v = olHttps($v);
    if ($v === '') return '';
    $h = strtolower((string)parse_url($v, PHP_URL_HOST));
    foreach (OL_VIDEO as $d) if ($h === $d || str_ends_with($h, '.' . $d)) return $v;
    erro(422, 'Use um link do Google Meet, Jitsi, Zoom, Teams ou Conferência Web da RNP.');
}

/* O que o professor recebe do progresso do Ludo: cartas e questões por tema, módulos, laboratório, Aventura, desafios,
   avaliações e partidas. O progresso não guarda texto escrito pelo estudante; mesmo assim, só passam números e identificadores. */
function olResumo(?string $json): array {
    $d = json_decode((string)$json, true);
    if (!is_array($d)) $d = [];
    $obj = fn($v) => is_array($v) ? $v : [];
    $int = fn($v, int $max) => is_numeric($v) ? max(0, min($max, (int)$v)) : 0;
    $chave = fn($k, string $re) => is_string($k) && preg_match($re, $k);
    $par = function ($v) use ($int) { return is_array($v) ? [$int($v[0] ?? 0, 100000), $int($v[1] ?? 0, 100000)] : [0, 0]; };
    $temas = []; foreach (array_slice($obj($d['temas'] ?? null), 0, 30, true) as $k => $v) if ($chave($k, '/^[a-z]{3,20}$/')) $temas[$k] = $par($v);
    $qt = []; foreach (array_slice($obj($d['qt'] ?? null), 0, 30, true) as $k => $v) if ($chave($k, '/^[a-z]{3,20}$/')) $qt[$k] = $int($v, 100000);
    $pts = []; foreach (array_slice($obj($d['pts'] ?? null), 0, 30, true) as $k => $v) if ($chave($k, '/^[a-z0-9]{2,20}$/')) $pts[$k] = $int($v, 1000000);
    $mods = []; foreach (array_slice($obj($d['mods'] ?? null), 0, 20, true) as $k => $v) if ($chave($k, '/^[a-z]{3,20}$/') && !empty($obj($v)['fim'])) $mods[] = $k;
    $lab = []; foreach (array_slice($obj($d['lab'] ?? null), 0, 20, true) as $k => $v) if ($chave($k, '/^[a-z]{3,20}$/') && $v) $lab[] = $k;
    $av = []; foreach (array_slice($obj($d['av'] ?? null), 0, 30, true) as $k => $v) if ($chave($k, '/^[1-8]-[1-3]$/')) $av[$k] = $int($v, 3);
    $des = []; foreach (array_slice($obj($d['des'] ?? null), 0, 80, true) as $k => $v) if ($chave($k, '/^[a-z]{3,20}\|[0-5]$/')) $des[] = $k;
    $aval = [];
    foreach (array_slice($obj($d['aval'] ?? null), 0, 60, true) as $k => $v) {
        if (!$chave($k, '/^[a-z]{3,20}-[0-5]-\d{1,2}-\d{1,2}$/') || !is_array($v)) continue;
        $aval[$k] = ['pc' => $int($v['pc'] ?? 0, 100), 'c' => $int($v['c'] ?? 0, 99), 'n' => $int($v['n'] ?? 0, 99), 'd' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($v['d'] ?? '')) ? $v['d'] : ''];
    }
    $cartas = $obj($d['cartas'] ?? null); $cc = 0; $cr = 0;
    foreach (array_slice($cartas, 0, 300, true) as $v) { [$a, $b] = $par($v); $cc += $a; $cr += $b; }
    $j = $obj($d['jogos'] ?? null);
    return ['temas' => (object)$temas, 'qt' => (object)$qt, 'pts' => (object)$pts, 'mods' => $mods, 'lab' => $lab, 'av' => (object)$av, 'des' => $des, 'aval' => (object)$aval,
            'cartas' => ['c' => $cc, 'r' => $cr], 'qs' => count($obj($d['qs'] ?? null)), 'jogos' => ['fim' => $int($j['fim'] ?? 0, 100000), 'capturas' => $int($j['capturas'] ?? 0, 1000000)],
            'aulas' => count(array_slice($obj($d['aulas'] ?? null), 0, 80))];
}
