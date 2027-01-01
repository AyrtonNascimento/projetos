<?php
/*
 * OxigenoDados 3D — base da API (cópia da do OrganiLab 3D, com tabelas próprias radiolab_*) de turmas e aulas ao vivo (tabelas, papéis e regras comuns).
 * Incluído por api/radiolab-turmas.php e api/radiolab-sala.php, depois do _base.php. Não é acessado diretamente.
 *
 * Papéis:      admin (usuarios.admin = 1) · professor (pedido aprovado pelo admin; vale também a aprovação do GeoMol,
 *              do Farm, do NÚCLEO LAB ou do OrganiLab 3D) · estudante (os demais)
 * Privacidade: o professor só vê estudantes das SUAS turmas e de quem participou das SUAS salas. Do progresso, recebe
 *              passos, acertos e datas; o texto das reflexões nunca sai da conta do estudante.
 */
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_radiolab_turmas.php') { http_response_code(404); exit; }

const OL_SCHEMA = 1;
const OL_FATORES = [1.0, 1.5, 2.0, 3.0];       // tempo por estudante, definido pelo professor
const OL_TAREFAS = ['unidade', 'experimento', 'investigacao', 'mundo', 'nuclideo', 'questoes', 'link'];
const OL_TRILHAS = ['fund', 'medio', 'tecnico', 'enem', 'superior', 'prof'];
/* só serviços conhecidos: o link abre em outra aba, para todos os estudantes da sala */
const OL_VIDEO = ['meet.google.com', 'meet.jit.si', 'teams.microsoft.com', 'teams.live.com', 'conferenciaweb.rnp.br', 'zoom.us'];

function olEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_radiolab_turmas_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . OL_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";
    $S = fn(string $n) => "CONSTRAINT $n FOREIGN KEY (sala_id) REFERENCES radiolab_salas(id) ON DELETE CASCADE";

    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        mensagem VARCHAR(400) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL, decidido_por INT UNSIGNED NULL,
        {$U('fk_rlp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        trilha VARCHAR(10) NOT NULL DEFAULT 'medio',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), {$U('fk_rlt_p', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_turma_alunos (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        fator DECIMAL(3,2) NOT NULL DEFAULT 1.00,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id), INDEX idx_u (usuario_id),
        CONSTRAINT fk_rlta_t FOREIGN KEY (turma_id) REFERENCES radiolab_turmas(id) ON DELETE CASCADE, {$U('fk_rlta_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_tarefas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        turma_id INT UNSIGNED NOT NULL,
        tipo VARCHAR(14) NOT NULL,
        ref VARCHAR(300) NOT NULL,
        titulo VARCHAR(120) NOT NULL,
        recado VARCHAR(400) NOT NULL DEFAULT '',
        prazo DATE NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_t (turma_id),
        CONSTRAINT fk_rlta2_t FOREIGN KEY (turma_id) REFERENCES radiolab_turmas(id) ON DELETE CASCADE) $T");
    // aula ao vivo: pos = número da atividade atual (0 = nenhuma ainda)
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_salas (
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
        {$U('fk_rls_h', 'host_id')},
        CONSTRAINT fk_rls_t FOREIGN KEY (turma_id) REFERENCES radiolab_turmas(id) ON DELETE SET NULL) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_sala_atv (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL,
        tipo VARCHAR(10) NOT NULL,
        modo VARCHAR(6) NOT NULL DEFAULT 'cada',
        titulo VARCHAR(160) NOT NULL,
        dados MEDIUMTEXT NOT NULL,
        fase VARCHAR(10) NOT NULL DEFAULT 'aberta',
        inicio_ms BIGINT NOT NULL DEFAULT 0,
        tempo_s SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n), {$S('fk_rlsa_s')}) $T");
    // saiu: 0 = na sala · 1 = saiu (pode voltar) · 2 = retirado pelo professor
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_sala_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        num SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        mostrar_nome TINYINT(1) NOT NULL DEFAULT 0,
        mao TINYINT(1) NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id), {$S('fk_rlsp_s')}, {$U('fk_rlsp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_sala_resp (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        resposta MEDIUMTEXT NOT NULL,
        acertou TINYINT(1) NULL,
        pontos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        tempo_ms INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n, usuario_id), {$S('fk_rlsr_s')}, {$U('fk_rlsr_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_sala_msg (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL DEFAULT 0,
        texto VARCHAR(300) NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_s (sala_id), {$S('fk_rlsm_s')}, {$U('fk_rlsm_u', 'usuario_id')}) $T");
    // lousa de moléculas de cada grupo: só quem está com a caneta escreve
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_sala_lousa (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, grupo TINYINT UNSIGNED NOT NULL,
        dados MEDIUMTEXT NOT NULL,
        rev INT UNSIGNED NOT NULL DEFAULT 0,
        caneta_id INT UNSIGNED NOT NULL DEFAULT 0,
        caneta_ms BIGINT NOT NULL DEFAULT 0,
        entregue TINYINT(1) NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n, grupo), {$S('fk_rlsl_s')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS radiolab_sala_traco (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, grupo TINYINT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        dados VARCHAR(3000) NOT NULL,
        INDEX idx_q (sala_id, n, grupo), {$S('fk_rlsq_s')}, {$U('fk_rlsq_u', 'usuario_id')}) $T");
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
    $status = olV($pdo, 'SELECT status FROM radiolab_professores WHERE usuario_id = ?', [$u['id']]) ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    // quem já foi aprovado em outro projeto do GEPTEC não precisa pedir de novo (a tabela pode ainda não existir)
    if ($papel === 'estudante') foreach (['geomol_professores', 'farm_professores', 'nucleo_professores', 'organica_professores', 'oxidados_professores'] as $tab)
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
    $t = olQ($pdo, 'SELECT id, codigo, professor_id, nome, trilha FROM radiolab_turmas WHERE id = ?', [$id]);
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

/* O que o professor recebe do progresso do RadioLab: passos, acertos, conquistas, tempo e uso de 3D/RA/RV.
   Texto escrito (hipóteses e reflexões) nunca sai daqui: vira só "escreveu" ou "não escreveu". */
function olResumo(?string $json): array {
    $d = json_decode((string)$json, true);
    if (!is_array($d)) $d = [];
    $ids = fn($v, int $max) => array_slice(array_values(array_filter(is_array($v) ? $v : [], fn($x) => is_string($x) && strlen($x) <= 60)), 0, $max);
    $int = fn($v, int $max) => is_numeric($v) ? max(0, min($max, (int)$v)) : 0;
    $un = [];
    foreach (array_slice(is_array($d['unidades'] ?? null) ? $d['unidades'] : [], 0, 120, true) as $k => $r) {
        if (!is_array($r) || !preg_match('/^[a-z0-9-]{1,30}$/', (string)$k)) continue;
        $q = [];
        foreach (array_slice(is_array($r['q'] ?? null) ? $r['q'] : [], 0, 30, true) as $i => $v) if (preg_match('/^\d{1,2}$/', (string)$i)) $q[(string)$i] = $v ? 1 : 0;
        $x = ['p' => array_values(array_unique(array_filter(array_map('intval', is_array($r['p'] ?? null) ? $r['p'] : []), fn($n) => $n >= 1 && $n <= 8))),
              'q' => (object)$q, 'n' => $int($r['n'] ?? 0, 30), 'at' => count($ids($r['at'] ?? null, 40)),
              't' => mb_strlen(trim(is_string($r['t'] ?? null) ? $r['t'] : '')) >= 20 ? 1 : 0];
        if (isset($r['h'])) $x['h'] = 1;
        $un[(string)$k] = $x;
    }
    $jogos = [];
    foreach (array_slice(is_array($d['jogos'] ?? null) ? $d['jogos'] : [], -50) as $j)
        if (is_array($j) && is_string($j['m'] ?? null) && strlen($j['m']) <= 20) $jogos[] = ['m' => $j['m'], 'n' => is_scalar($j['n'] ?? null) ? mb_substr((string)$j['n'], 0, 20) : '', 'a' => $int($j['a'] ?? 0, 999), 't' => $int($j['t'] ?? 0, 999)];
    $cq = [];
    foreach (is_array($d['cq'] ?? null) ? $d['cq'] : [] as $k => $v) if (preg_match('/^[a-z]{2,5}$/', (string)$k)) $cq[(string)$k] = count($ids($v, 900));
    $ser = array_values(array_intersect($ids($d['cq']['ser'] ?? null, 4), ['u238', 'u235', 'th232', 'np237']));
    $aval = [];
    foreach (array_slice(is_array($d['aval'] ?? null) ? $d['aval'] : [], -20) as $a) {
        if (!is_array($a) || !in_array($a['t'] ?? '', ['diag', 'sim'], true)) continue;
        $tm = [];
        foreach (array_slice(is_array($a['tm'] ?? null) ? $a['tm'] : [], 0, 12, true) as $k => $v) if (preg_match('/^[a-z0-9-]{1,20}$/', (string)$k)) $tm[(string)$k] = $int($v, 100);
        $aval[] = ['t' => $a['t'], 'pc' => $int($a['pc'] ?? 0, 100), 'd' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($a['d'] ?? '')) ? $a['d'] : '', 'tm' => (object)$tm];
    }
    $uso = is_array($d['uso'] ?? null) ? $d['uso'] : [];
    // os identificadores do que foi concluído (sem texto): servem para marcar as tarefas da turma
    $feitos = [];
    foreach (['exp' => 40, 'inv' => 20, 'tema' => 30] as $k => $max) $feitos[$k] = $ids($d['cq'][$k] ?? null, $max);
    return ['trilha' => in_array($d['trilha'] ?? '', OL_TRILHAS, true) ? $d['trilha'] : 'medio', 'vistas' => $ids($d['vistas'] ?? null, 500), 'feitos' => $feitos,
            'unidades' => (object)$un, 'jogos' => $jogos, 'cq' => (object)$cq, 'ser' => $ser, 'min' => $int($d['min'] ?? 0, 100000),
            'aval' => $aval, 'uso' => ['d3' => $int($uso['d3'] ?? 0, 100000), 'ra' => $int($uso['ra'] ?? 0, 100000), 'rv' => $int($uso['rv'] ?? 0, 100000)],
            'bqe' => $ids($d['bqe'] ?? null, 300), 'salas' => count(array_slice(is_array($d['salas'] ?? null) ? $d['salas'] : [], 0, 80))];
}

