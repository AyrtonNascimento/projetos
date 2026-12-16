<?php
/*
 * Farm Atômico — O Caminho da Aura · base da API (tabelas, papéis, banco de questões, Aura e conquistas).
 * Incluído por api/farm.php, api/farm-sala.php e api/farm-arquivo.php, depois do _base.php. Não é acessado diretamente.
 *
 * Papéis:      admin (usuarios.admin = 1) · professor (pedido aprovado pelo admin; também vale a aprovação da GeoMol Quest) · estudante
 * Privacidade: o professor só vê estudantes das SUAS turmas e de quem participou das SUAS salas.
 * Pontuação:   o navegador manda só o que o aluno escolheu; acertos e Aura são calculados aqui, com o gabarito do servidor.
 */
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_farm.php') { http_response_code(404); exit; }

const FA_SCHEMA = 2;
const FA_AURA_DIA = 150000;            // teto de Aura por dia (o Farm completo vale 105.500)
const FA_MODOS = ['farm', 'diario', 'revisao', 'simulado', 'atividade', 'lab', 'sala'];
const FA_NIVEIS = [                    // nível pela Aura acumulada (o último também exige domínio, ver faNivel)
    ['n' => 1, 'nome' => 'Iniciante', 'min' => 0],
    ['n' => 2, 'nome' => 'Intermediário', 'min' => 20000],
    ['n' => 3, 'nome' => 'Avançado', 'min' => 80000],
    ['n' => 4, 'nome' => 'Mestre', 'min' => 200000],
    ['n' => 5, 'nome' => 'Mestre Supremo', 'min' => 400000],
];
const FA_AVATARES = ['proton', 'neutron', 'eletron', 'nucleo', 'orbita', 'chama', 'raio', 'cristal', 'quantum', 'alfa', 'foton', 'isotopo'];
const FA_CORES = ['#4ecca3', '#f6c945', '#ff7a59', '#6ea8ff', '#c38bff', '#ff6fa8', '#7ee0ff', '#b6f36b'];

function faEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_farm_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . FA_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $FK = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";

    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_perfil (
        usuario_id INT UNSIGNED PRIMARY KEY,
        apelido VARCHAR(40) NOT NULL DEFAULT '',
        avatar VARCHAR(20) NOT NULL DEFAULT 'proton',
        cor VARCHAR(9) NOT NULL DEFAULT '#4ecca3',
        aura BIGINT UNSIGNED NOT NULL DEFAULT 0,
        ranking_publico TINYINT(1) NOT NULL DEFAULT 0,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        {$FK('fk_fap_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_aura_dia (
        usuario_id INT UNSIGNED NOT NULL, dia DATE NOT NULL, aura INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (usuario_id, dia), {$FK('fk_fad_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        mensagem VARCHAR(400) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL, decidido_por INT UNSIGNED NULL,
        {$FK('fk_fapr_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        descricao VARCHAR(200) NOT NULL DEFAULT '',
        comparar_media TINYINT(1) NOT NULL DEFAULT 0,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), {$FK('fk_fat_p', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_turma_alunos (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id), INDEX idx_u (usuario_id),
        CONSTRAINT fk_fata_t FOREIGN KEY (turma_id) REFERENCES farm_turmas(id) ON DELETE CASCADE, {$FK('fk_fata_u', 'usuario_id')}) $T");
    // adaptações que o professor define para um estudante da turma (além das que o próprio estudante liga no ♿)
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_adaptacoes (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        tempo_fator DECIMAL(3,2) NOT NULL DEFAULT 1.00,
        sem_cronometro TINYINT(1) NOT NULL DEFAULT 0,
        feedback_reservado TINYINT(1) NOT NULL DEFAULT 0,
        observacao VARCHAR(200) NOT NULL DEFAULT '',
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id),
        CONSTRAINT fk_faad_t FOREIGN KEY (turma_id) REFERENCES farm_turmas(id) ON DELETE CASCADE, {$FK('fk_faad_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_arquivos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, autor_id INT UNSIGNED NOT NULL,
        mime VARCHAR(20) NOT NULL, dados MEDIUMBLOB NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, {$FK('fk_faar_u', 'autor_id')}) $T");
    // questões novas do professor (e, só para o admin, versões revisadas das originais: substitui = 'q04')
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_questoes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        autor_id INT UNSIGNED NOT NULL,
        substitui VARCHAR(8) NULL,
        eixo VARCHAR(12) NOT NULL,
        dificuldade TINYINT UNSIGNED NOT NULL DEFAULT 2,
        enunciado TEXT NOT NULL, contexto TEXT NULL,
        alternativas TEXT NOT NULL, correta TINYINT UNSIGNED NOT NULL,
        explicacao TEXT NULL, porque TEXT NULL, curiosidade VARCHAR(400) NOT NULL DEFAULT '',
        imagem_id INT UNSIGNED NULL, imagem_alt VARCHAR(400) NOT NULL DEFAULT '',
        ativa TINYINT(1) NOT NULL DEFAULT 1,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sub (substitui), {$FK('fk_faq_u', 'autor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_atividades (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        professor_id INT UNSIGNED NOT NULL, turma_id INT UNSIGNED NULL,
        titulo VARCHAR(120) NOT NULL, instrucoes VARCHAR(600) NOT NULL DEFAULT '',
        questoes TEXT NOT NULL,
        tempo_min SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        pontos SMALLINT UNSIGNED NOT NULL DEFAULT 10,
        feedback VARCHAR(10) NOT NULL DEFAULT 'imediato',
        tentativas TINYINT UNSIGNED NOT NULL DEFAULT 0,
        embaralhar TINYINT(1) NOT NULL DEFAULT 1,
        prazo DATETIME NULL, ativa TINYINT(1) NOT NULL DEFAULT 1,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), INDEX idx_turma (turma_id),
        {$FK('fk_faat_p', 'professor_id')},
        CONSTRAINT fk_faat_t FOREIGN KEY (turma_id) REFERENCES farm_turmas(id) ON DELETE SET NULL) $T");
    // cada atividade concluída (Farm, diário, revisão, simulado, atividade do professor, fixação do laboratório, sala)
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_tentativas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        modo VARCHAR(10) NOT NULL,
        atividade_id INT UNSIGNED NULL, sala_id INT UNSIGNED NULL,
        eixo VARCHAR(12) NOT NULL DEFAULT '',
        total SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        acertos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        erros SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        nao_resp SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        pontos INT UNSIGNED NOT NULL DEFAULT 0,
        aura INT UNSIGNED NOT NULL DEFAULT 0,
        tempo_s INT UNSIGNED NOT NULL DEFAULT 0,
        detalhes TEXT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_u (usuario_id, criado_em), INDEX idx_ativ (atividade_id), INDEX idx_sala (sala_id), INDEX idx_modo (modo),
        {$FK('fk_fate_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_respostas (
        tentativa_id INT UNSIGNED NOT NULL, ordem SMALLINT UNSIGNED NOT NULL,
        questao VARCHAR(8) NOT NULL, eixo VARCHAR(12) NOT NULL,
        escolha TINYINT UNSIGNED NULL, correta TINYINT UNSIGNED NOT NULL,
        acertou TINYINT(1) NOT NULL, tempo_ms INT UNSIGNED NULL,
        PRIMARY KEY (tentativa_id, ordem), INDEX idx_q (questao), INDEX idx_e (eixo),
        CONSTRAINT fk_fare_t FOREIGN KEY (tentativa_id) REFERENCES farm_tentativas(id) ON DELETE CASCADE) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_visitas (
        usuario_id INT UNSIGNED NOT NULL, eixo VARCHAR(12) NOT NULL,
        primeira DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, ultima DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        vezes INT UNSIGNED NOT NULL DEFAULT 1,
        PRIMARY KEY (usuario_id, eixo), {$FK('fk_fav_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_diario (
        usuario_id INT UNSIGNED NOT NULL, dia DATE NOT NULL, tentativa_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (usuario_id, dia), {$FK('fk_fadi_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_missoes (
        usuario_id INT UNSIGNED NOT NULL, dia DATE NOT NULL, missao VARCHAR(20) NOT NULL,
        PRIMARY KEY (usuario_id, dia, missao), {$FK('fk_fami_u', 'usuario_id')}) $T");
    // autoavaliação (percepção do estudante), separada do desempenho objetivo (farm_tentativas)
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_autoavaliacoes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL, tentativa_id INT UNSIGNED NULL, modo VARCHAR(10) NOT NULL DEFAULT '',
        n1 TINYINT UNSIGNED NOT NULL, n2 TINYINT UNSIGNED NOT NULL, n3 TINYINT UNSIGNED NOT NULL,
        n4 TINYINT UNSIGNED NOT NULL, n5 TINYINT UNSIGNED NOT NULL, n6 TINYINT UNSIGNED NOT NULL,
        dificeis VARCHAR(200) NOT NULL DEFAULT '', reflexao TEXT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_u (usuario_id, criado_em), {$FK('fk_faaa_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_medalhas (
        usuario_id INT UNSIGNED NOT NULL, medalha VARCHAR(24) NOT NULL,
        quando DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, medalha), {$FK('fk_fame_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_forum (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        autor_id INT UNSIGNED NOT NULL, pai_id INT UNSIGNED NULL,
        contexto VARCHAR(20) NOT NULL DEFAULT 'geral', turma_id INT UNSIGNED NULL,
        titulo VARCHAR(140) NOT NULL DEFAULT '', texto TEXT NOT NULL,
        fixado TINYINT(1) NOT NULL DEFAULT 0, oculto TINYINT(1) NOT NULL DEFAULT 0, resolvido TINYINT(1) NOT NULL DEFAULT 0,
        editado_em DATETIME NULL, criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ctx (contexto, criado_em), INDEX idx_pai (pai_id),
        {$FK('fk_faf_u', 'autor_id')},
        CONSTRAINT fk_faf_pai FOREIGN KEY (pai_id) REFERENCES farm_forum(id) ON DELETE CASCADE) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_materiais (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        autor_id INT UNSIGNED NOT NULL, eixo VARCHAR(12) NOT NULL,
        titulo VARCHAR(140) NOT NULL, tipo VARCHAR(10) NOT NULL,
        url VARCHAR(500) NOT NULL DEFAULT '', texto TEXT NULL,
        libras_url VARCHAR(500) NOT NULL DEFAULT '', legendado TINYINT(1) NOT NULL DEFAULT 0,
        ativo TINYINT(1) NOT NULL DEFAULT 1,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_eixo (eixo), {$FK('fk_fama_u', 'autor_id')}) $T");
    // Arena de Química: salas ao vivo
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL, host_joga TINYINT(1) NOT NULL DEFAULT 0,
        turma_id INT UNSIGNED NULL, turma_nome VARCHAR(80) NOT NULL DEFAULT '',
        nome VARCHAR(120) NOT NULL,
        modo VARCHAR(12) NOT NULL DEFAULT 'individual',
        equipes TEXT NOT NULL,
        max_part SMALLINT UNSIGNED NOT NULL DEFAULT 80,
        tempo_q SMALLINT UNSIGNED NOT NULL DEFAULT 30,
        pontos_base SMALLINT UNSIGNED NOT NULL DEFAULT 100,
        bonus_vel TINYINT(1) NOT NULL DEFAULT 1,
        gabarito VARCHAR(10) NOT NULL DEFAULT 'apos_todos',
        ranking VARCHAR(10) NOT NULL DEFAULT 'nao',
        estado VARCHAR(10) NOT NULL DEFAULT 'lobby',
        pausada TINYINT(1) NOT NULL DEFAULT 0, pausa_ms BIGINT NOT NULL DEFAULT 0,
        itens MEDIUMTEXT NOT NULL,
        pos SMALLINT NOT NULL DEFAULT -1, q_inicio_ms BIGINT NOT NULL DEFAULT 0,
        placar TEXT NOT NULL,
        gravada TINYINT(1) NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_host (host_id), {$FK('fk_fas_h', 'host_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_sala_part (
        sala_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        equipe TINYINT UNSIGNED NOT NULL DEFAULT 0, mostrar_nome TINYINT(1) NOT NULL DEFAULT 0,
        visto_ms BIGINT NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id), INDEX idx_u (usuario_id),
        CONSTRAINT fk_fasp_s FOREIGN KEY (sala_id) REFERENCES farm_salas(id) ON DELETE CASCADE, {$FK('fk_fasp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS farm_sala_resp (
        sala_id INT UNSIGNED NOT NULL, pos SMALLINT NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        equipe TINYINT UNSIGNED NOT NULL DEFAULT 0,
        escolha TINYINT UNSIGNED NOT NULL, acertou TINYINT(1) NOT NULL,
        pontos SMALLINT UNSIGNED NOT NULL DEFAULT 0, tempo_ms INT UNSIGNED NOT NULL,
        PRIMARY KEY (sala_id, pos, usuario_id),
        CONSTRAINT fk_fasr_s FOREIGN KEY (sala_id) REFERENCES farm_salas(id) ON DELETE CASCADE) $T");
    // v2: quem sai no meio da atividade. NULL = está na sala; número = quantos itens contam no histórico dele(a)
    $st = $pdo->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'farm_sala_part' AND COLUMN_NAME = 'saiu_pos'");
    $st->execute();
    if (!(int)$st->fetchColumn()) $pdo->exec('ALTER TABLE farm_sala_part ADD COLUMN saiu_pos SMALLINT NULL');
    @touch($marca);
}

function faDb(): PDO { $pdo = db(); faEstrutura($pdo); return $pdo; }
function faQ(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
function faV(PDO $pdo, string $sql, array $par = []) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchColumn(); }
function faAgoraMs(): int { return (int)round(microtime(true) * 1000); }
function faTexto($v, int $max): string { return texto(strip_tags((string)$v), $max); }
/* Texto longo, com quebras de linha preservadas (fórum, reflexões). */
function faTextoLongo($v, int $max): string {
    $t = str_replace(["\r\n", "\r"], "\n", strip_tags((string)$v));
    $t = preg_replace("/\n{3,}/", "\n\n", $t) ?? '';
    return mb_substr(trim($t), 0, $max);
}
function faNomeCurto(?string $nome): string {
    $p = preg_split('/\s+/u', trim((string)$nome)) ?: [''];
    if (count($p) < 2) return $p[0];
    return $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.';
}
/* Nome mostrado para colegas: apelido escolhido ou "Nome S." */
function faNomePublico(array $r): string {
    $ap = trim((string)($r['apelido'] ?? ''));
    return $ap !== '' ? $ap : faNomeCurto($r['nome'] ?? '');
}

/* ---------- papéis ---------- */
function faPapel(PDO $pdo, array $u): array {
    $status = faV($pdo, 'SELECT status FROM farm_professores WHERE usuario_id = ?', [$u['id']]) ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    if ($papel === 'estudante') {
        // professor já aprovado na GeoMol Quest (mesmo grupo) não precisa pedir de novo
        try { if (faV($pdo, "SELECT status FROM geomol_professores WHERE usuario_id = ?", [$u['id']]) === 'aprovado') $papel = 'professor'; }
        catch (Throwable $e) { /* tabela da GeoMol ainda não existe */ }
    }
    return ['papel' => $papel, 'pedido_professor' => $status];
}
function faEhProfessor(PDO $pdo, array $u): bool { return in_array(faPapel($pdo, $u)['papel'], ['admin', 'professor'], true); }
function faExigirProfessor(PDO $pdo, array $u): void {
    if (!faEhProfessor($pdo, $u)) erro(403, 'Área do professor. Peça o perfil de professor em Meu painel; o administrador aprova o pedido.');
}
function faNovoCodigo(PDO $pdo, string $tabela): string {
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for ($t = 0; $t < 30; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        if (!(int)faV($pdo, "SELECT COUNT(*) FROM $tabela WHERE codigo = ?", [$cod])) return $cod;
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}
function faCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$c) ?? '');
    if (strlen($c) !== 6) erro(422, 'Código inválido: são 6 letras ou números.');
    return $c;
}

/* Estudantes que o professor pode acompanhar (turmas dele + salas dele). Admin: todos (null). */
function faAlunosDoProfessor(PDO $pdo, array $u, ?int $turmaId = null): ?array {
    if ($turmaId) {
        $dono = (int)faV($pdo, 'SELECT professor_id FROM farm_turmas WHERE id = ?', [$turmaId]);
        if (!$dono || ($dono !== $u['id'] && !$u['admin'])) erro(403, 'Turma de outro professor.');
        return array_map('intval', array_column(faQ($pdo, 'SELECT usuario_id FROM farm_turma_alunos WHERE turma_id = ?', [$turmaId]), 'usuario_id'));
    }
    if ($u['admin']) return null;
    $ids = faQ($pdo, 'SELECT a.usuario_id FROM farm_turma_alunos a JOIN farm_turmas t ON t.id = a.turma_id WHERE t.professor_id = ?
                      UNION SELECT p.usuario_id FROM farm_sala_part p JOIN farm_salas s ON s.id = p.sala_id WHERE s.host_id = ? AND p.usuario_id <> s.host_id',
                 [$u['id'], $u['id']]);
    return array_map('intval', array_column($ids, 'usuario_id'));
}
function faPodeVerAluno(PDO $pdo, array $u, int $alunoId): bool {
    if ($u['admin'] || $alunoId === $u['id']) return true;
    $ids = faAlunosDoProfessor($pdo, $u);
    return $ids === null || in_array($alunoId, $ids, true);
}

/* ---------- banco de questões (o mesmo JSON que o navegador usa + questões do banco de dados) ---------- */
function faBancoJson(): array {
    static $b = null;
    if ($b !== null) return $b;
    $arq = dirname(__DIR__) . '/FarmAtomico/dados/questoes.json';
    $j = is_file($arq) ? json_decode((string)file_get_contents($arq), true) : null;
    if (!is_array($j) || empty($j['questoes'])) erro(500, 'Banco de questões do Farm Atômico não encontrado no servidor.');
    return $b = $j;
}
function faEixos(): array { return array_column(faBancoJson()['eixos'], 'id'); }
function faDegraus(): array { return faBancoJson()['aura_degraus']; }
/* Questão do banco de dados no mesmo formato do JSON. */
function faQuestaoDb(array $r): array {
    $q = [
        'id' => $r['substitui'] ?: 'p' . $r['id'], 'db_id' => (int)$r['id'], 'modulo' => 'm01', 'eixo' => $r['eixo'], 'eixos_relacionados' => [],
        'dificuldade' => (int)$r['dificuldade'], 'enunciado' => $r['enunciado'], 'contexto' => (string)($r['contexto'] ?? ''),
        'alternativas' => json_decode($r['alternativas'], true) ?: [], 'correta' => (int)$r['correta'],
        'midia' => $r['imagem_id'] ? ['id' => 'arq' . $r['imagem_id'], 'tipo' => 'imagem', 'src' => '../api/farm-arquivo.php?id=' . (int)$r['imagem_id'],
                                      'alt' => $r['imagem_alt'], 'legenda' => ''] : null,
        'explicacao' => (string)($r['explicacao'] ?? ''), 'porque' => json_decode((string)($r['porque'] ?? ''), true) ?: [],
        'curiosidade' => $r['curiosidade'], 'variante_de' => null, 'fonte' => '', 'revisar' => false,
        'auditoria' => [], 'autor_id' => (int)$r['autor_id'], 'professor' => true, 'editada' => (bool)$r['substitui'],
        'ativa' => (bool)(int)$r['ativa']
    ];
    return $q;
}
/* Banco completo (id → questão). $inativas = true inclui as desativadas (para o painel do professor). */
function faBanco(PDO $pdo, bool $inativas = false): array {
    static $cache = [];
    $k = $inativas ? 1 : 0;
    if (isset($cache[$k])) return $cache[$k];
    $out = [];
    foreach (faBancoJson()['questoes'] as $q) { $q['ativa'] = true; $out[$q['id']] = $q; }
    foreach (faQ($pdo, 'SELECT * FROM farm_questoes ORDER BY id') as $r) {
        $q = faQuestaoDb($r);
        if ($r['substitui']) {
            if (!isset($out[$r['substitui']])) continue;
            if (!$q['ativa']) { if ($inativas) $out[$r['substitui']]['ativa'] = false; else unset($out[$r['substitui']]); continue; }
            $q['original'] = $out[$r['substitui']]['original'] ?? null;
            $q['auditoria'] = $out[$r['substitui']]['auditoria'] ?? [];
            $out[$r['substitui']] = $q;
        } elseif ($q['ativa'] || $inativas) $out[$q['id']] = $q;
    }
    return $cache[$k] = $out;
}

/* ---------- Aura, níveis e conquistas ---------- */
function faPerfil(PDO $pdo, array $u): array {
    $p = faQ($pdo, 'SELECT apelido, avatar, cor, aura, ranking_publico FROM farm_perfil WHERE usuario_id = ?', [$u['id']]);
    if (!$p) {
        $pdo->prepare('INSERT IGNORE INTO farm_perfil (usuario_id) VALUES (?)')->execute([$u['id']]);
        $p = [['apelido' => '', 'avatar' => 'proton', 'cor' => '#4ecca3', 'aura' => 0, 'ranking_publico' => 0]];
    }
    $p = $p[0];
    return ['apelido' => $p['apelido'], 'avatar' => $p['avatar'], 'cor' => $p['cor'], 'aura' => (int)$p['aura'], 'ranking_publico' => (bool)(int)$p['ranking_publico']];
}
/* Soma Aura respeitando o teto diário. Devolve quanto foi somado. */
function faSomarAura(PDO $pdo, int $uid, int $aura): int {
    if ($aura <= 0) return 0;
    $pdo->prepare('INSERT IGNORE INTO farm_perfil (usuario_id) VALUES (?)')->execute([$uid]);
    $pdo->prepare('INSERT IGNORE INTO farm_aura_dia (usuario_id, dia) VALUES (?, CURDATE())')->execute([$uid]);
    $ja = (int)faV($pdo, 'SELECT aura FROM farm_aura_dia WHERE usuario_id = ? AND dia = CURDATE() FOR UPDATE', [$uid]);
    $soma = min($aura, max(0, FA_AURA_DIA - $ja));
    if ($soma <= 0) return 0;
    $pdo->prepare('UPDATE farm_aura_dia SET aura = aura + ? WHERE usuario_id = ? AND dia = CURDATE()')->execute([$soma, $uid]);
    $pdo->prepare('UPDATE farm_perfil SET aura = aura + ? WHERE usuario_id = ?')->execute([$soma, $uid]);
    return $soma;
}
/* Domínio por eixo: % de acertos nas últimas 10 respostas de cada eixo. */
function faDominio(PDO $pdo, int $uid): array {
    $out = [];
    foreach (faEixos() as $e) $out[$e] = ['respondidas' => 0, 'acertos' => 0, 'pct' => null, 'recentes' => null];
    $linhas = faQ($pdo, 'SELECT r.eixo, r.acertou FROM farm_respostas r JOIN farm_tentativas t ON t.id = r.tentativa_id
                         WHERE t.usuario_id = ? AND r.escolha IS NOT NULL ORDER BY t.criado_em DESC, r.ordem DESC', [$uid]);
    $rec = [];
    foreach ($linhas as $l) {
        $e = $l['eixo'];
        if (!isset($out[$e])) continue;
        $out[$e]['respondidas']++; $out[$e]['acertos'] += (int)$l['acertou'];
        if (count($rec[$e] ?? []) < 10) $rec[$e][] = (int)$l['acertou'];
    }
    foreach ($out as $e => &$d) {
        if ($d['respondidas']) $d['pct'] = (int)round(100 * $d['acertos'] / $d['respondidas']);
        if (!empty($rec[$e])) $d['recentes'] = (int)round(100 * array_sum($rec[$e]) / count($rec[$e]));
    }
    return $out;
}
function faNivel(int $aura, ?array $req = null): array {
    $atual = FA_NIVEIS[0];
    foreach (FA_NIVEIS as $n) if ($aura >= $n['min']) $atual = $n;
    $bloqueado = false;
    // Mestre Supremo: além da Aura, estudar os 12 eixos no laboratório e ter 70% de acertos no geral
    if ($atual['n'] === 5 && $req !== null && !($req['eixos_estudados'] >= 12 && $req['pct_geral'] >= 70)) { $atual = FA_NIVEIS[3]; $bloqueado = true; }
    $prox = FA_NIVEIS[$atual['n']] ?? null;
    $pct = $prox ? (int)min(100, floor(100 * ($aura - $atual['min']) / max(1, $prox['min'] - $atual['min']))) : 100;
    return ['n' => $atual['n'], 'nome' => $atual['nome'], 'min' => $atual['min'], 'prox' => $prox ? $prox['min'] : null,
            'prox_nome' => $prox['nome'] ?? null, 'pct' => $pct, 'supremo_bloqueado' => $bloqueado];
}
function faRequisitosSupremo(PDO $pdo, int $uid): array {
    $est = (int)faV($pdo, 'SELECT COUNT(*) FROM farm_visitas WHERE usuario_id = ?', [$uid]);
    $r = faQ($pdo, 'SELECT COUNT(*) n, COALESCE(SUM(r.acertou),0) a FROM farm_respostas r JOIN farm_tentativas t ON t.id = r.tentativa_id
                    WHERE t.usuario_id = ? AND r.escolha IS NOT NULL', [$uid])[0];
    return ['eixos_estudados' => $est, 'pct_geral' => (int)$r['n'] ? (int)round(100 * (int)$r['a'] / (int)$r['n']) : 0];
}

/* Catálogo de conquistas: valorizam acerto, persistência, participação, evolução e colaboração. */
const FA_MEDALHAS = [
    'primeiro_farm'   => ['🌱', 'Primeira colheita', 'Concluiu o primeiro Farm Individual.'],
    'mestre_aura'     => ['👑', 'Mestre da Aura', 'Chegou ao fim das 40 questões do Farm.'],
    'sem_perder_vida' => ['💚', 'Coração intacto', 'Terminou um Farm sem perder nenhuma vida.'],
    'persistente'     => ['🔁', 'Persistente', 'Concluiu 10 atividades, acertando ou errando.'],
    'incansavel'      => ['⏳', 'Incansável', 'Concluiu 30 atividades.'],
    'sequencia3'      => ['🔥', 'Três dias seguidos', 'Fez o Desafio Diário em 3 dias seguidos.'],
    'sequencia7'      => ['🌟', 'Semana de Aura', 'Fez o Desafio Diário em 7 dias seguidos.'],
    'explorador'      => ['🔬', 'Explorador do laboratório', 'Estudou os 12 eixos no Laboratório da Aura.'],
    'cientista'       => ['🧪', 'Primeiro experimento', 'Abriu o Laboratório da Aura pela primeira vez.'],
    'simulado70'      => ['📝', 'Simulado aprovado', 'Fez 70% ou mais em um simulado de pelo menos 10 questões.'],
    'evolucao'        => ['📈', 'Em evolução', 'Melhorou 20 pontos percentuais em relação à média das atividades anteriores.'],
    'reflexivo'       => ['🪞', 'Reflexivo', 'Fez 5 autoavaliações.'],
    'arena'           => ['🏟️', 'Arena', 'Participou de uma sala ao vivo.'],
    'cooperativo'     => ['🤝', 'Cooperação', 'Participou de um desafio em equipe.'],
    'colaborador'     => ['💬', 'Colaborador', 'Escreveu 5 dúvidas, comentários ou respostas no fórum.'],
    'ajudante'        => ['🫱', 'Ajudante', 'Respondeu a dúvida de um colega.'],
    'dominio'         => ['🏅', 'Domínio de eixo', 'Acertou 80% ou mais em um eixo (com pelo menos 5 respostas).'],
    'todos_eixos'     => ['💠', 'Visão completa', 'Respondeu questões dos 12 eixos.'],
];
/* Confere e grava as conquistas novas. Devolve a lista das recém-ganhas. */
function faConquistas(PDO $pdo, int $uid): array {
    $tem = array_flip(array_column(faQ($pdo, 'SELECT medalha FROM farm_medalhas WHERE usuario_id = ?', [$uid]), 'medalha'));
    $t = faQ($pdo, 'SELECT modo, total, acertos, erros, nao_resp, detalhes, sala_id FROM farm_tentativas WHERE usuario_id = ? ORDER BY id', [$uid]);
    $ok = [];
    $farms = array_values(array_filter($t, fn($x) => $x['modo'] === 'farm'));
    if ($farms) $ok[] = 'primeiro_farm';
    foreach ($farms as $f) {
        $d = json_decode((string)$f['detalhes'], true) ?: [];
        if (!empty($d['completou'])) $ok[] = 'mestre_aura';
        if (!empty($d['completou']) && (int)($d['erros_vida'] ?? 1) === 0) $ok[] = 'sem_perder_vida';
    }
    if (count($t) >= 10) $ok[] = 'persistente';
    if (count($t) >= 30) $ok[] = 'incansavel';
    foreach ($t as $x) if ($x['modo'] === 'simulado' && (int)$x['total'] >= 10 && 100 * (int)$x['acertos'] >= 70 * (int)$x['total']) $ok[] = 'simulado70';
    if (count($t) >= 4) {
        $pcts = array_map(fn($x) => (int)$x['total'] ? 100 * (int)$x['acertos'] / (int)$x['total'] : 0, $t);
        $ult = array_pop($pcts);
        if ($ult - array_sum($pcts) / count($pcts) >= 20) $ok[] = 'evolucao';
    }
    $salas = array_filter($t, fn($x) => $x['modo'] === 'sala');
    if ($salas) $ok[] = 'arena';
    if ($salas && faV($pdo, "SELECT COUNT(*) FROM farm_tentativas t JOIN farm_salas s ON s.id = t.sala_id WHERE t.usuario_id = ? AND s.modo IN ('equipes','cooperativo')", [$uid])) $ok[] = 'cooperativo';
    $seq = faSequencia($pdo, $uid);
    if ($seq['maior'] >= 3) $ok[] = 'sequencia3';
    if ($seq['maior'] >= 7) $ok[] = 'sequencia7';
    $vis = (int)faV($pdo, 'SELECT COUNT(*) FROM farm_visitas WHERE usuario_id = ?', [$uid]);
    if ($vis >= 1) $ok[] = 'cientista';
    if ($vis >= 12) $ok[] = 'explorador';
    if ((int)faV($pdo, 'SELECT COUNT(*) FROM farm_autoavaliacoes WHERE usuario_id = ?', [$uid]) >= 5) $ok[] = 'reflexivo';
    if ((int)faV($pdo, 'SELECT COUNT(*) FROM farm_forum WHERE autor_id = ? AND oculto = 0', [$uid]) >= 5) $ok[] = 'colaborador';
    if ((int)faV($pdo, 'SELECT COUNT(*) FROM farm_forum r JOIN farm_forum p ON p.id = r.pai_id WHERE r.autor_id = ? AND p.autor_id <> ? AND r.oculto = 0', [$uid, $uid])) $ok[] = 'ajudante';
    $dom = faDominio($pdo, $uid);
    foreach ($dom as $d) if ($d['respondidas'] >= 5 && $d['pct'] >= 80) { $ok[] = 'dominio'; break; }
    if (count(array_filter($dom, fn($d) => $d['respondidas'] > 0)) >= 12) $ok[] = 'todos_eixos';

    $novas = [];
    $ins = $pdo->prepare('INSERT IGNORE INTO farm_medalhas (usuario_id, medalha) VALUES (?, ?)');
    foreach (array_unique($ok) as $m) if (!isset($tem[$m])) { $ins->execute([$uid, $m]); $novas[] = $m; }
    return $novas;
}
/* Dias seguidos no Desafio Diário (atual e maior). */
function faSequencia(PDO $pdo, int $uid): array {
    $dias = array_column(faQ($pdo, 'SELECT dia FROM farm_diario WHERE usuario_id = ? ORDER BY dia', [$uid]), 'dia');
    $maior = 0; $run = 0; $ant = null;
    foreach ($dias as $d) {
        $run = ($ant && (strtotime($d) - strtotime($ant)) === 86400) ? $run + 1 : 1;
        $maior = max($maior, $run); $ant = $d;
    }
    $hoje = date('Y-m-d'); $ontem = date('Y-m-d', time() - 86400);
    $atual = ($ant === $hoje || $ant === $ontem) ? $run : 0;
    return ['atual' => $atual, 'maior' => $maior, 'fez_hoje' => $ant === $hoje];
}

/* Autores cujas questões novas a pessoa vê nos modos de estudo: o admin (banco geral), ela mesma
   e os professores das turmas em que ela está. As questões de um professor não aparecem para outras escolas. */
function faAutoresVisiveis(PDO $pdo, array $u): array {
    $ids = array_map('intval', array_column(faQ($pdo, 'SELECT id FROM usuarios WHERE admin = 1'), 'id'));
    $ids[] = $u['id'];
    foreach (faQ($pdo, 'SELECT t.professor_id FROM farm_turma_alunos a JOIN farm_turmas t ON t.id = a.turma_id WHERE a.usuario_id = ?', [$u['id']]) as $r)
        $ids[] = (int)$r['professor_id'];
    return array_values(array_unique($ids));
}
/* Banco que a pessoa pode usar: o original auditado (com as revisões do admin) + questões novas dos autores visíveis. */
function faBancoVisivel(PDO $pdo, array $u, bool $inativas = false): array {
    if ($u['admin']) return faBanco($pdo, $inativas);
    $autores = array_flip(faAutoresVisiveis($pdo, $u));
    return array_filter(faBanco($pdo, $inativas), fn($q) => empty($q['professor']) || !empty($q['editada']) || isset($autores[$q['autor_id']]));
}

/* Missões do dia: 3 de um conjunto de 6, as mesmas para todos no dia. Cada uma vale 300 de Aura uma vez. */
const FA_MISSOES = [
    'responder10' => ['📚', 'Responda 10 questões hoje', 10],
    'diario'      => ['📅', 'Faça o Desafio Diário', 1],
    'laboratorio' => ['🔬', 'Estude um eixo no Laboratório da Aura', 1],
    'acertos5'    => ['🎯', 'Acerte 5 questões hoje', 5],
    'reflexao'    => ['🪞', 'Faça uma autoavaliação', 1],
    'forum'       => ['💬', 'Escreva uma dúvida ou resposta no fórum', 1],
];
const FA_MISSAO_AURA = 300;
function faMissoes(PDO $pdo, int $uid, bool $conceder = true): array {
    $dia = date('Y-m-d');
    $chaves = array_keys(FA_MISSOES);
    mt_srand(crc32('farm-missoes-' . $dia));
    for ($i = count($chaves) - 1; $i > 0; $i--) { $j = mt_rand(0, $i); [$chaves[$i], $chaves[$j]] = [$chaves[$j], $chaves[$i]]; }
    mt_srand();
    $hoje = array_slice($chaves, 0, 3);
    $r = faQ($pdo, 'SELECT COUNT(*) n, COALESCE(SUM(r.acertou),0) a FROM farm_respostas r JOIN farm_tentativas t ON t.id = r.tentativa_id
                    WHERE t.usuario_id = ? AND t.criado_em >= CURDATE() AND r.escolha IS NOT NULL', [$uid])[0];
    $feito = [
        'responder10' => (int)$r['n'], 'acertos5' => (int)$r['a'],
        'diario'      => (int)faV($pdo, 'SELECT COUNT(*) FROM farm_diario WHERE usuario_id = ? AND dia = CURDATE()', [$uid]),
        'laboratorio' => (int)faV($pdo, 'SELECT COUNT(*) FROM farm_visitas WHERE usuario_id = ? AND ultima >= CURDATE()', [$uid]),
        'reflexao'    => (int)faV($pdo, 'SELECT COUNT(*) FROM farm_autoavaliacoes WHERE usuario_id = ? AND criado_em >= CURDATE()', [$uid]),
        'forum'       => (int)faV($pdo, 'SELECT COUNT(*) FROM farm_forum WHERE autor_id = ? AND criado_em >= CURDATE()', [$uid]),
    ];
    $ganhas = array_flip(array_column(faQ($pdo, 'SELECT missao FROM farm_missoes WHERE usuario_id = ? AND dia = CURDATE()', [$uid]), 'missao'));
    $out = []; $novas = [];
    foreach ($hoje as $k) {
        [$ic, $txt, $alvo] = FA_MISSOES[$k];
        $ok = $feito[$k] >= $alvo;
        if ($ok && !isset($ganhas[$k]) && $conceder) {
            $st = $pdo->prepare('INSERT IGNORE INTO farm_missoes (usuario_id, dia, missao) VALUES (?, CURDATE(), ?)');
            $st->execute([$uid, $k]);
            if ($st->rowCount()) { faSomarAura($pdo, $uid, FA_MISSAO_AURA); $novas[] = $k; }
        }
        $out[] = ['id' => $k, 'ic' => $ic, 'txt' => $txt, 'alvo' => $alvo, 'feito' => min($alvo, $feito[$k]), 'ok' => $ok];
    }
    return ['lista' => $out, 'novas' => $novas, 'aura' => FA_MISSAO_AURA];
}

/* Questões do Desafio Diário: as mesmas para todos no dia, uma de cada faixa de dificuldade, sem variantes repetidas.
   Só o banco auditado (e as revisões do admin) entra: questões novas de professores ficam nas turmas deles. */
function faQuestoesDoDia(PDO $pdo, string $dia): array {
    $banco = array_filter(faBanco($pdo), fn($q) => empty($q['professor']) || !empty($q['editada']));
    $semente = crc32('farm-diario-' . $dia);
    mt_srand($semente);
    $porDif = [];
    foreach ($banco as $q) $porDif[$q['dificuldade']][] = $q;
    $plano = [1, 2, 2, 3, 4];
    $escolhidas = []; $familias = [];
    foreach ($plano as $d) {
        $lista = $porDif[$d] ?? array_merge(...array_values($porDif));
        for ($t = 0; $t < 30; $t++) {
            $q = $lista[mt_rand(0, count($lista) - 1)];
            $fam = $q['variante_de'] ?: $q['id'];
            if (isset($escolhidas[$q['id']]) || isset($familias[$fam])) continue;
            $escolhidas[$q['id']] = true; $familias[$fam] = true; break;
        }
    }
    mt_srand();
    return array_keys($escolhidas);
}

/* Adaptações que o professor definiu para o estudante (a mais generosa entre as turmas). */
function faAdaptacoes(PDO $pdo, int $uid): array {
    $r = faQ($pdo, 'SELECT MAX(tempo_fator) f, MAX(sem_cronometro) s, MAX(feedback_reservado) fr FROM farm_adaptacoes WHERE usuario_id = ?', [$uid])[0];
    return ['tempo_fator' => $r['f'] !== null ? (float)$r['f'] : 1.0, 'sem_cronometro' => (bool)(int)$r['s'], 'feedback_reservado' => (bool)(int)$r['fr']];
}
/* Fator de tempo final: o maior entre o "mais tempo" do ♿ (+50%) e o que o professor definiu. */
function faFatorTempo(PDO $pdo, array $u): float {
    $a = faAdaptacoes($pdo, $u['id']);
    return max(in_array('tempo', $u['acessibilidade']['ajustes'] ?? [], true) ? FATOR_TEMPO_EXTRA : 1.0, $a['tempo_fator']);
}
