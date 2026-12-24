<?php
/*
 * SeparaLab 360° — base da API de turmas e aulas ao vivo (tabelas, papéis e regras comuns).
 * Incluído por api/separalab.php e api/separalab-sala.php, depois do _base.php. Não é acessado diretamente.
 *
 * Papéis:      admin (usuarios.admin = 1) · professor (pedido aprovado pelo admin; vale também a aprovação do
 *              OrganiLab, do GeoMol, do Farm ou do NÚCLEO LAB) · estudante (os demais)
 * Privacidade: o professor só vê estudantes das SUAS turmas. Do progresso recebe pontos, tentativas, datas e acertos
 *              por categoria; as justificativas escritas pelo estudante (P.textos) nunca saem da conta dele.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_separalab.php') { http_response_code(404); exit; }

const SL_SCHEMA = 2;   // 2: separalab_turma_pesos
const SL_FATORES = [1.0, 1.5, 2.0, 3.0];
const SL_NIVEIS = ['fund', 'medio', 'tecnico', 'superior'];
/* tarefas: o "ref" é uma rota do próprio SeparaLab (sem o #/) ou um link https */
const SL_TAREFAS = ['rota', 'link'];
const SL_VIDEO = ['meet.google.com', 'meet.jit.si', 'teams.microsoft.com', 'teams.live.com', 'conferenciaweb.rnp.br', 'zoom.us'];
const SL_CATEGORIAS = ['substancias', 'misturas', 'fases', 'componentes', 'estados', 'curvas', 'propriedades', 'metodos', 'vidrarias', 'montagem', 'seguranca', 'execucao', 'resultados', 'reconstrucao'];

function slEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_separalab_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . SL_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $U = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";
    $S = fn(string $n) => "CONSTRAINT $n FOREIGN KEY (sala_id) REFERENCES separalab_salas(id) ON DELETE CASCADE";
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        mensagem VARCHAR(400) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL, decidido_por INT UNSIGNED NULL,
        {$U('fk_slp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        nivel VARCHAR(10) NOT NULL DEFAULT 'medio',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), {$U('fk_slt_p', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_turma_alunos (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        fator DECIMAL(3,2) NOT NULL DEFAULT 1.00,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id), INDEX idx_u (usuario_id),
        CONSTRAINT fk_slta_t FOREIGN KEY (turma_id) REFERENCES separalab_turmas(id) ON DELETE CASCADE, {$U('fk_slta_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_tarefas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        turma_id INT UNSIGNED NOT NULL,
        tipo VARCHAR(10) NOT NULL,
        ref VARCHAR(300) NOT NULL,
        titulo VARCHAR(120) NOT NULL,
        recado VARCHAR(400) NOT NULL DEFAULT '',
        prazo DATE NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_t (turma_id),
        CONSTRAINT fk_sltf_t FOREIGN KEY (turma_id) REFERENCES separalab_turmas(id) ON DELETE CASCADE) $T");
    // aula ao vivo: pos = número da atividade atual (0 = nenhuma ainda)
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        nome VARCHAR(120) NOT NULL,
        estado VARCHAR(10) NOT NULL DEFAULT 'aberta',
        config TEXT NOT NULL,
        pos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        encerrada_em DATETIME NULL,
        INDEX idx_host (host_id), INDEX idx_turma (turma_id), {$U('fk_sls_h', 'host_id')},
        CONSTRAINT fk_sls_t FOREIGN KEY (turma_id) REFERENCES separalab_turmas(id) ON DELETE SET NULL) $T");
    // dados: o que o estudante vê; gabarito: só o servidor (sai depois de revelado)
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_sala_atv (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL,
        tipo VARCHAR(10) NOT NULL,
        titulo VARCHAR(160) NOT NULL,
        dados MEDIUMTEXT NOT NULL,
        gabarito TEXT NOT NULL,
        fase VARCHAR(10) NOT NULL DEFAULT 'aberta',
        passo SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        inicio_ms BIGINT NOT NULL DEFAULT 0,
        tempo_s SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n), {$S('fk_slsa_s')}) $T");
    // saiu: 0 = na sala · 1 = saiu (pode voltar) · 2 = retirado por quem conduz
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_sala_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        num SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        mostrar_nome TINYINT(1) NOT NULL DEFAULT 0,
        mao TINYINT(1) NOT NULL DEFAULT 0,
        saiu TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id), {$S('fk_slsp_s')}, {$U('fk_slsp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_sala_resp (
        sala_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        resposta VARCHAR(200) NOT NULL,
        acertou TINYINT(1) NOT NULL DEFAULT 0,
        pontos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        tempo_ms INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (sala_id, n, usuario_id), {$S('fk_slsr_s')}, {$U('fk_slsr_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS separalab_turma_pesos (
        turma_id INT UNSIGNED PRIMARY KEY,
        pesos VARCHAR(600) NOT NULL,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_sltp_t FOREIGN KEY (turma_id) REFERENCES separalab_turmas(id) ON DELETE CASCADE) $T");
    @touch($marca);
}

/* pesos da avaliação definidos pelo professor para a turma (FaseCheck e as 12 etapas de um processo).
   Só entram as chaves conhecidas, com valores inteiros de 0 a 50; um grupo vazio volta ao padrão. */
const SL_PESOS_CHAVES = [
    'fase' => ['materiais', 'componentes', 'nComp', 'fases', 'nFases', 'classificacao', 'propriedades', 'processos', 'justificativa'],
    'exp'  => ['hipotese', 'propriedade', 'materiais', 'seguranca', 'montagem', 'execucao', 'resultados', 'erros', 'aplicacao'],
];
function slPesosLimpos($v): ?array {
    if (!is_array($v)) return null;
    $out = [];
    foreach (SL_PESOS_CHAVES as $g => $chaves) {
        if (!isset($v[$g]) || !is_array($v[$g])) continue;
        $w = [];
        foreach ($chaves as $k) $w[$k] = max(0, min(50, (int)($v[$g][$k] ?? 0)));
        if (array_sum($w) > 0) $out[$g] = $w;
    }
    return $out ?: null;
}
function slPesosTurma(PDO $pdo, int $turma): ?array {
    $r = slQ($pdo, 'SELECT pesos FROM separalab_turma_pesos WHERE turma_id = ?', [$turma]);
    return $r ? slPesosLimpos(json_decode($r[0]['pesos'], true)) : null;
}

function slDb(): PDO { $pdo = db(); slEstrutura($pdo); return $pdo; }
function slQ(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
function slV(PDO $pdo, string $sql, array $par = []) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchColumn(); }
function slX(PDO $pdo, string $sql, array $par = []): int { $st = $pdo->prepare($sql); $st->execute($par); return $st->rowCount(); }
function slMs(): int { return (int)round(microtime(true) * 1000); }
function slTexto($v, int $max): string { return is_scalar($v) ? texto(strip_tags((string)$v), $max) : ''; }
function slJson($v): string { return (string)json_encode($v, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); }
function slNomeCurto(?string $nome): string {
    $p = preg_split('/\s+/u', trim((string)$nome)) ?: [''];
    return count($p) < 2 ? $p[0] : $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.';
}
function slPapel(PDO $pdo, array $u): array {
    $status = slV($pdo, 'SELECT status FROM separalab_professores WHERE usuario_id = ?', [$u['id']]) ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    if ($papel === 'estudante') foreach (['organica_professores', 'geomol_professores', 'farm_professores', 'nucleo_professores'] as $tab)
        try { if (slV($pdo, "SELECT status FROM $tab WHERE usuario_id = ?", [$u['id']]) === 'aprovado') { $papel = 'professor'; break; } } catch (PDOException $e) { /* projeto sem tabela */ }
    return ['papel' => $papel, 'pedido' => $status];
}
function slExigirProfessor(PDO $pdo, array $u): void {
    if (slPapel($pdo, $u)['papel'] === 'estudante') erro(403, 'Esta parte é do professor. Peça o perfil na página Turmas; o administrador aprova o pedido.');
}
function slNovoCodigo(PDO $pdo, string $tabela): string {
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for ($t = 0; $t < 30; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        if (!(int)slV($pdo, "SELECT COUNT(*) FROM $tabela WHERE codigo = ?", [$cod])) return $cod;
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}
function slCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', is_scalar($c) ? (string)$c : '') ?? '');
    if (strlen($c) !== 6) erro(422, 'Código inválido: são 6 letras e números.');
    return $c;
}
function slTurmaMinha(PDO $pdo, array $u, int $id): array {
    $t = slQ($pdo, 'SELECT id, codigo, professor_id, nome, nivel FROM separalab_turmas WHERE id = ?', [$id]);
    if (!$t) erro(404, 'Turma não encontrada. Ela pode ter sido apagada.');
    if ((int)$t[0]['professor_id'] !== $u['id'] && !$u['admin']) erro(403, 'Esta turma é de outro professor.');
    return ['id' => (int)$t[0]['id'], 'professor_id' => (int)$t[0]['professor_id']] + $t[0];
}
function slHttps($v): string {
    $v = trim(is_scalar($v) ? (string)$v : '');
    if ($v === '') return '';
    if (strlen($v) > 300 || !preg_match('~^https://[^\s<>"\']+$~i', $v) || !filter_var($v, FILTER_VALIDATE_URL)) erro(422, 'Use um endereço completo, começando com https://');
    return $v;
}
function slVideo($v): string {
    $v = slHttps($v);
    if ($v === '') return '';
    $h = strtolower((string)parse_url($v, PHP_URL_HOST));
    foreach (SL_VIDEO as $d) if ($h === $d || str_ends_with($h, '.' . $d)) return $v;
    erro(422, 'Use um link do Google Meet, Jitsi, Zoom, Teams ou Conferência Web da RNP.');
}

/* O que o professor recebe do progresso do SeparaLab: nível de ensino, atividades (pontos, máximo, tentativas, data)
   e o registro de acertos agregado por categoria e fase (diagnóstica, prática, final). Nada de texto escrito. */
function slResumo(?string $json): array {
    $d = json_decode((string)$json, true);
    if (!is_array($d)) $d = [];
    $ativ = [];
    foreach (array_slice(is_array($d['ativ'] ?? null) ? $d['ativ'] : [], 0, 400, true) as $k => $a) {
        if (!is_array($a) || !preg_match('/^[a-z0-9:_-]{1,60}$/', (string)$k)) continue;
        $ativ[(string)$k] = ['p' => max(0, (int)($a['p'] ?? 0)), 'max' => max(0, (int)($a['max'] ?? 0)), 'n' => max(0, (int)($a['n'] ?? 0)),
                             'ult' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($a['ult'] ?? '')) ? $a['ult'] : ''];
    }
    $cat = [];
    foreach (array_slice(is_array($d['reg'] ?? null) ? $d['reg'] : [], -2000) as $r) {
        if (!is_array($r) || !in_array($r[0] ?? '', SL_CATEGORIAS, true)) continue;
        $f = ['diagnostico' => 'diag', 'diag' => 'diag', 'final' => 'final'][$r[2] ?? ''] ?? 'pratica';   // P.reg grava "diagnostico", "final" ou "pratica"
        $c = &$cat[$r[0]]; if (!$c) $c = ['diag' => [0, 0], 'pratica' => [0, 0], 'final' => [0, 0]];
        $c[$f][0]++; if (!empty($r[1])) $c[$f][1]++;
        unset($c);
    }
    return ['nivel' => in_array($d['nivel'] ?? '', SL_NIVEIS, true) ? $d['nivel'] : 'medio', 'ativ' => (object)$ativ, 'cat' => (object)$cat,
            'vistos' => count(is_array($d['vistos'] ?? null) ? $d['vistos'] : [])];
}
