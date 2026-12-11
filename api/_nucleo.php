<?php
/*
 * NUCLEO LAB · núcleo da API (tabelas, papéis, banco de questões, correção, XP e desafios).
 * Usa o mesmo login e o mesmo MySQL dos jogos do GEPTEC (_base.php). Tabelas com prefixo nucleo_, criadas sozinhas.
 *
 * Papéis:  admin (usuarios.admin = 1) · professor (pedido aprovado pelo admin em nucleo_professores,
 *          ou professor já aprovado no Farm Atômico ou na GeoMol Quest) · estudante (os demais).
 * Questões: banco institucional em api/dados/nucleo_questoes.json (ids "n01"…, bloqueado ao navegador)
 *           + questões dos professores em nucleo_questoes (ids "p12"…). O gabarito nunca sai do servidor
 *           antes da resposta: a correção é feita aqui.
 */
const NL_SCHEMA = 1;
const NL_TIPOS = ['multipla', 'vf', 'associacao', 'ordenacao', 'discursiva', 'grafico', 'enem'];
const NL_DIFICULDADES = ['basico', 'intermediario', 'avancado'];
const NL_SIMULADORES = [
    'fusao-dt' => 'Fusão nuclear (deutério–trítio)',
    'fissao-u235' => 'Fissão nuclear e reação em cadeia (²³⁵U)',
    'radioatividade-meia-vida' => 'Radioatividade, meia-vida e blindagem',
    'usina-nuclear-pwr' => 'Usina nuclear virtual (PWR) e balanço em kWh',
    'visor-nuclear-xr' => 'Explorador 3D, RA e RV',
];
/* XP de cada trilha (1 a 8), concedido uma única vez. */
const NL_TRILHAS_XP = [1 => 50, 2 => 50, 3 => 60, 4 => 60, 5 => 65, 6 => 65, 7 => 55, 8 => 70];
const NL_NIVEIS = [[0, 'Partícula'], [150, 'Próton'], [400, 'Núcleo'], [800, 'Isótopo'], [1300, 'Reator'], [2000, 'Plasma'], [3000, 'Estrela'], [4500, 'Mestre Nuclear']];
/* Desafios (medalhas) com bônus de XP. Critérios verificados em nlVerificarDesafios(). */
const NL_DESAFIOS = [
    'desvende-o-atomo' => ['ic' => '⚛️', 'nome' => 'Desvende o átomo', 'medalha' => 'Medalha Núcleo Atômico', 'xp' => 150,
        'desc' => 'Conclua as trilhas 1 (estrutura atômica) e 2 (isótopos e estabilidade).', 'trilhas' => [1, 2], 'sims' => []],
    'investigador-radioatividade' => ['ic' => '☢️', 'nome' => 'Investigador da radioatividade', 'medalha' => 'Medalha Guardião Radiológico', 'xp' => 150,
        'desc' => 'Conclua a trilha 3 e explore o laboratório de radioatividade e meia-vida.', 'trilhas' => [3], 'sims' => ['radioatividade-meia-vida']],
    'cientista-da-fissao' => ['ic' => '💥', 'nome' => 'Cientista da fissão', 'medalha' => 'Medalha Reação Controlada', 'xp' => 200,
        'desc' => 'Conclua a trilha 4 e controle a reação em cadeia no simulador de fissão.', 'trilhas' => [4], 'sims' => ['fissao-u235']],
    'especialista-em-fusao' => ['ic' => '☀️', 'nome' => 'Especialista em fusão', 'medalha' => 'Medalha Plasma Estelar', 'xp' => 200,
        'desc' => 'Conclua a trilha 5 e explore o simulador de fusão D–T.', 'trilhas' => [5], 'sims' => ['fusao-dt']],
    'engenheiro-da-usina' => ['ic' => '🏭', 'nome' => 'Engenheiro da usina', 'medalha' => 'Medalha Ciclo Termoelétrico', 'xp' => 200,
        'desc' => 'Conclua a trilha 6 e calcule o balanço em kWh na usina virtual.', 'trilhas' => [6], 'sims' => ['usina-nuclear-pwr']],
    'mestre-da-energia-nuclear' => ['ic' => '🎓', 'nome' => 'Mestre da energia nuclear', 'medalha' => 'Certificado Mestre NUCLEO LAB', 'xp' => 500,
        'desc' => 'Conclua as 8 trilhas e todos os outros desafios.', 'trilhas' => [1, 2, 3, 4, 5, 6, 7, 8], 'sims' => [], 'todos' => true],
];

function nlEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_nucleo_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . NL_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $FK = fn(string $n, string $col) => "CONSTRAINT $n FOREIGN KEY ($col) REFERENCES usuarios(id) ON DELETE CASCADE";

    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_perfil (
        usuario_id INT UNSIGNED PRIMARY KEY,
        xp INT UNSIGNED NOT NULL DEFAULT 0,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        {$FK('fk_nlp_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        mensagem VARCHAR(400) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL, decidido_por INT UNSIGNED NULL,
        {$FK('fk_nlpr_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_trilhas (
        usuario_id INT UNSIGNED NOT NULL, trilha TINYINT UNSIGNED NOT NULL,
        xp INT UNSIGNED NOT NULL DEFAULT 0,
        concluida_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, trilha), {$FK('fk_nlt_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_sim_uso (
        usuario_id INT UNSIGNED NOT NULL, simulador VARCHAR(40) NOT NULL,
        vezes INT UNSIGNED NOT NULL DEFAULT 1,
        primeiro_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ultimo_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, simulador), {$FK('fk_nls_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_simuladores (
        slug VARCHAR(40) PRIMARY KEY, ativo TINYINT(1) NOT NULL DEFAULT 1,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        descricao VARCHAR(300) NOT NULL DEFAULT '',
        ativa TINYINT(1) NOT NULL DEFAULT 1,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (professor_id), {$FK('fk_nltu_u', 'professor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_turma_alunos (
        turma_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NOT NULL,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id), INDEX (usuario_id),
        CONSTRAINT fk_nlta_t FOREIGN KEY (turma_id) REFERENCES nucleo_turmas(id) ON DELETE CASCADE,
        {$FK('fk_nlta_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_questoes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        autor_id INT UNSIGNED NOT NULL,
        trilha TINYINT UNSIGNED NULL,
        tipo VARCHAR(12) NOT NULL,
        dificuldade VARCHAR(14) NOT NULL DEFAULT 'intermediario',
        assunto VARCHAR(120) NOT NULL,
        competencia VARCHAR(60) NOT NULL DEFAULT '',
        habilidade VARCHAR(30) NOT NULL DEFAULT '',
        dados MEDIUMTEXT NOT NULL,
        xp SMALLINT UNSIGNED NOT NULL DEFAULT 25,
        publicada TINYINT(1) NOT NULL DEFAULT 1,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX (autor_id), {$FK('fk_nlq_u', 'autor_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_avaliacoes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        autor_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        titulo VARCHAR(140) NOT NULL,
        descricao VARCHAR(600) NOT NULL DEFAULT '',
        tempo_min SMALLINT UNSIGNED NULL,
        tentativas TINYINT UNSIGNED NOT NULL DEFAULT 1,
        mostrar_gabarito TINYINT(1) NOT NULL DEFAULT 1,
        questoes TEXT NOT NULL,
        publicada TINYINT(1) NOT NULL DEFAULT 1,
        prazo DATETIME NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (turma_id), INDEX (autor_id), {$FK('fk_nla_u', 'autor_id')},
        CONSTRAINT fk_nla_t FOREIGN KEY (turma_id) REFERENCES nucleo_turmas(id) ON DELETE CASCADE) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_tentativas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        avaliacao VARCHAR(12) NOT NULL,
        iniciada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        limite_s INT UNSIGNED NULL,
        enviada_em DATETIME NULL,
        tempo_s INT UNSIGNED NULL,
        fora_do_tempo TINYINT(1) NOT NULL DEFAULT 0,
        nota DECIMAL(7,2) NULL, maximo DECIMAL(7,2) NULL,
        pendentes TINYINT UNSIGNED NOT NULL DEFAULT 0,
        xp INT UNSIGNED NOT NULL DEFAULT 0,
        INDEX (usuario_id, avaliacao), INDEX (avaliacao), {$FK('fk_nlte_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_respostas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        tentativa_id INT UNSIGNED NULL,
        questao VARCHAR(12) NOT NULL,
        trilha TINYINT UNSIGNED NULL,
        assunto VARCHAR(120) NOT NULL DEFAULT '',
        resposta TEXT NULL,
        correta TINYINT(1) NULL,
        fracao DECIMAL(5,4) NULL,
        pontos DECIMAL(7,2) NULL, maximo DECIMAL(7,2) NULL,
        comentario VARCHAR(1000) NULL,
        corrigida_por INT UNSIGNED NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (usuario_id, criado_em), INDEX (tentativa_id), INDEX (questao), {$FK('fk_nlr_u', 'usuario_id')},
        CONSTRAINT fk_nlr_t FOREIGN KEY (tentativa_id) REFERENCES nucleo_tentativas(id) ON DELETE CASCADE) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_xp_questoes (
        usuario_id INT UNSIGNED NOT NULL, questao VARCHAR(12) NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, questao), {$FK('fk_nlx_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_medalhas (
        usuario_id INT UNSIGNED NOT NULL, desafio VARCHAR(40) NOT NULL,
        ganha_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, desafio), {$FK('fk_nlm_u', 'usuario_id')}) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS nucleo_auditoria (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NULL,
        acao VARCHAR(40) NOT NULL,
        entidade VARCHAR(40) NOT NULL DEFAULT '',
        detalhes VARCHAR(1000) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (criado_em)) $T");
    @file_put_contents($marca, date('c'));
}
function nlDb(): PDO { $pdo = db(); nlEstrutura($pdo); return $pdo; }
function nlQ(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
function nlV(PDO $pdo, string $sql, array $par = []) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchColumn(); }
function nlNomeCurto(?string $nome): string {
    $p = preg_split('/\s+/', trim((string)$nome)) ?: [''];
    return count($p) > 1 ? $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.' : $p[0];
}
function nlAuditar(PDO $pdo, ?int $uid, string $acao, string $entidade = '', $detalhes = ''): void {
    $d = is_string($detalhes) ? $detalhes : json_encode($detalhes, JSON_UNESCAPED_UNICODE);
    try { $pdo->prepare('INSERT INTO nucleo_auditoria (usuario_id, acao, entidade, detalhes) VALUES (?, ?, ?, ?)')
              ->execute([$uid, mb_substr($acao, 0, 40), mb_substr($entidade, 0, 40), mb_substr((string)$d, 0, 1000)]); }
    catch (Throwable $e) { /* a auditoria nunca derruba a ação */ }
}

/* ---------- papéis ---------- */
function nlPapel(PDO $pdo, array $u): array {
    $status = nlV($pdo, 'SELECT status FROM nucleo_professores WHERE usuario_id = ?', [$u['id']]) ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    if ($papel === 'estudante') {
        // professor já aprovado em outro jogo do GEPTEC não precisa pedir de novo
        foreach (['farm_professores', 'geomol_professores'] as $tab) {
            try { if (nlV($pdo, "SELECT status FROM $tab WHERE usuario_id = ?", [$u['id']]) === 'aprovado') { $papel = 'professor'; break; } }
            catch (Throwable $e) { /* tabela ainda não existe */ }
        }
    }
    return ['papel' => $papel, 'pedido_professor' => $status];
}
function nlEhProfessor(PDO $pdo, array $u): bool { return in_array(nlPapel($pdo, $u)['papel'], ['admin', 'professor'], true); }
function nlExigirProfessor(PDO $pdo, array $u): void {
    if (!nlEhProfessor($pdo, $u)) erro(403, 'Área do professor. Peça o perfil de professor em "Meu painel"; o administrador aprova o pedido.');
}
function nlNovoCodigo(PDO $pdo): string {
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for ($t = 0; $t < 30; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        if (!(int)nlV($pdo, 'SELECT COUNT(*) FROM nucleo_turmas WHERE codigo = ?', [$cod])) return $cod;
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}
function nlCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$c) ?? '');
    if (strlen($c) !== 6) erro(422, 'Código inválido: são 6 letras ou números.');
    return $c;
}
function nlTurmaDoProfessor(PDO $pdo, array $u, int $turmaId): array {
    $t = nlQ($pdo, 'SELECT * FROM nucleo_turmas WHERE id = ?', [$turmaId])[0] ?? null;
    if (!$t) erro(404, 'Turma não encontrada.');
    if ((int)$t['professor_id'] !== $u['id'] && !$u['admin']) erro(403, 'Esta turma é de outro professor.');
    return $t;
}
/* Turmas do estudante (ids). */
function nlTurmasDoAluno(PDO $pdo, int $uid): array {
    return array_map('intval', array_column(nlQ($pdo, 'SELECT a.turma_id FROM nucleo_turma_alunos a JOIN nucleo_turmas t ON t.id = a.turma_id
        WHERE a.usuario_id = ? AND t.ativa = 1', [$uid]), 'turma_id'));
}

/* ---------- XP, nível e desafios ---------- */
function nlNivel(int $xp): array {
    $n = 1;
    foreach (NL_NIVEIS as $i => [$min, $nome]) if ($xp >= $min) $n = $i + 1;
    $prox = NL_NIVEIS[$n] ?? null;
    return ['n' => $n, 'nome' => NL_NIVEIS[$n - 1][1], 'min' => NL_NIVEIS[$n - 1][0],
            'prox' => $prox ? $prox[0] : null, 'prox_nome' => $prox ? $prox[1] : null];
}
function nlPerfil(PDO $pdo, int $uid): array {
    $pdo->prepare('INSERT IGNORE INTO nucleo_perfil (usuario_id) VALUES (?)')->execute([$uid]);
    return ['xp' => (int)nlV($pdo, 'SELECT xp FROM nucleo_perfil WHERE usuario_id = ?', [$uid])];
}
function nlSomarXp(PDO $pdo, int $uid, int $xp): int {
    nlPerfil($pdo, $uid);
    if ($xp > 0) $pdo->prepare('UPDATE nucleo_perfil SET xp = xp + ? WHERE usuario_id = ?')->execute([$xp, $uid]);
    return (int)nlV($pdo, 'SELECT xp FROM nucleo_perfil WHERE usuario_id = ?', [$uid]);
}
/* XP de uma questão só na 1ª vez que a pessoa acerta (evita repetir a mesma questão para subir de nível). */
function nlXpQuestao(PDO $pdo, int $uid, string $qid, int $xp): int {
    $st = $pdo->prepare('INSERT IGNORE INTO nucleo_xp_questoes (usuario_id, questao) VALUES (?, ?)');
    $st->execute([$uid, $qid]);
    return $st->rowCount() ? $xp : 0;
}
function nlDesafios(PDO $pdo, int $uid): array {
    $trilhas = array_map('intval', array_column(nlQ($pdo, 'SELECT trilha FROM nucleo_trilhas WHERE usuario_id = ?', [$uid]), 'trilha'));
    $sims = array_column(nlQ($pdo, 'SELECT simulador FROM nucleo_sim_uso WHERE usuario_id = ?', [$uid]), 'simulador');
    $ganhas = [];
    foreach (nlQ($pdo, 'SELECT desafio, ganha_em FROM nucleo_medalhas WHERE usuario_id = ?', [$uid]) as $m) $ganhas[$m['desafio']] = $m['ganha_em'];
    $out = [];
    foreach (NL_DESAFIOS as $slug => $d) {
        $req = count($d['trilhas']) + count($d['sims']) + (!empty($d['todos']) ? count(NL_DESAFIOS) - 1 : 0);
        $feito = count(array_intersect($d['trilhas'], $trilhas)) + count(array_intersect($d['sims'], $sims));
        if (!empty($d['todos'])) $feito += count(array_diff(array_keys(array_intersect_key($ganhas, NL_DESAFIOS)), [$slug]));
        $out[] = ['slug' => $slug, 'ic' => $d['ic'], 'nome' => $d['nome'], 'medalha' => $d['medalha'], 'desc' => $d['desc'], 'xp' => $d['xp'],
                  'progresso' => $req ? (int)round(100 * min($feito, $req) / $req) : 0, 'ganha_em' => $ganhas[$slug] ?? null];
    }
    return $out;
}
/* Concede os desafios completados e devolve os novos (com o bônus de XP já somado). */
function nlVerificarDesafios(PDO $pdo, int $uid): array {
    $novos = [];
    for ($volta = 0; $volta < 2; $volta++) {           // 2 voltas: o desafio "mestre" depende dos outros
        foreach (nlDesafios($pdo, $uid) as $d) {
            if ($d['ganha_em'] || $d['progresso'] < 100) continue;
            $st = $pdo->prepare('INSERT IGNORE INTO nucleo_medalhas (usuario_id, desafio) VALUES (?, ?)');
            $st->execute([$uid, $d['slug']]);
            if ($st->rowCount()) { nlSomarXp($pdo, $uid, $d['xp']); $novos[] = ['ic' => $d['ic'], 'nome' => $d['nome'], 'medalha' => $d['medalha'], 'xp' => $d['xp']]; }
        }
    }
    return $novos;
}
function nlSimuladoresAtivos(PDO $pdo): array {
    $r = array_fill_keys(array_keys(NL_SIMULADORES), true);
    foreach (nlQ($pdo, 'SELECT slug, ativo FROM nucleo_simuladores') as $s) if (isset($r[$s['slug']])) $r[$s['slug']] = (bool)(int)$s['ativo'];
    return $r;
}

/* ---------- banco de questões ---------- */
function nlBancoJson(): array {
    static $b = null;
    if ($b !== null) return $b;
    $j = json_decode((string)@file_get_contents(__DIR__ . '/dados/nucleo_questoes.json'), true);
    if (!is_array($j) || empty($j['questoes'])) erro(500, 'Banco de questões do NUCLEO LAB não encontrado no servidor.');
    $j['porId'] = [];
    foreach ($j['questoes'] as $q) { $q['autor'] = 'NUCLEO LAB'; $q['autor_id'] = null; $q['publicada'] = true; $j['porId'][$q['id']] = $q; }
    return $b = $j;
}
function nlQuestaoDb(array $r, ?string $autorNome = null): array {
    $d = json_decode($r['dados'], true) ?: [];
    return $d + ['id' => 'p' . $r['id'], 'trilha' => $r['trilha'] !== null ? (int)$r['trilha'] : null, 'tipo' => $r['tipo'], 'dificuldade' => $r['dificuldade'],
        'assunto' => $r['assunto'], 'competencia' => $r['competencia'], 'habilidade' => $r['habilidade'], 'xp' => (int)$r['xp'],
        'publicada' => (bool)(int)$r['publicada'], 'autor_id' => (int)$r['autor_id'], 'autor' => $autorNome !== null ? nlNomeCurto($autorNome) : null,
        'criado_em' => $r['criado_em']];
}
/* Uma questão pelo id ("n01" do banco institucional ou "p12" de professor). */
function nlQuestao(PDO $pdo, string $qid): ?array {
    if (preg_match('/^n\d{2,3}$/', $qid)) return nlBancoJson()['porId'][$qid] ?? null;
    if (!preg_match('/^p(\d{1,9})$/', $qid, $m)) return null;
    $r = nlQ($pdo, 'SELECT q.*, u.nome autor_nome FROM nucleo_questoes q JOIN usuarios u ON u.id = q.autor_id WHERE q.id = ?', [(int)$m[1]])[0] ?? null;
    return $r ? nlQuestaoDb($r, $r['autor_nome']) : null;
}
/* Questões de professores que o estudante pode praticar: as publicadas dos professores das turmas dele. */
function nlQuestoesVisiveis(PDO $pdo, array $u): array {
    $out = nlBancoJson()['questoes'];
    $turmas = nlTurmasDoAluno($pdo, $u['id']);
    $par = [$u['id']]; $onde = 'q.autor_id = ?';
    if ($turmas) { $onde .= ' OR (q.publicada = 1 AND q.autor_id IN (SELECT professor_id FROM nucleo_turmas WHERE id IN (' . implode(',', array_fill(0, count($turmas), '?')) . ')))'; $par = array_merge($par, $turmas); }
    foreach (nlQ($pdo, "SELECT q.*, u.nome autor_nome FROM nucleo_questoes q JOIN usuarios u ON u.id = q.autor_id WHERE $onde ORDER BY q.id", $par) as $r)
        $out[] = nlQuestaoDb($r, $r['autor_nome']);
    return $out;
}
/* O que o navegador recebe antes de responder: sem gabarito, justificativa, distratores nem resposta esperada. */
function nlParaAluno(array $q): array {
    unset($q['gabarito'], $q['justificativa'], $q['distratores'], $q['esperado'], $q['autor_id']);
    return $q;
}
/* Retorno pedagógico depois de responder. */
function nlFeedback(array $q): array {
    return ['gabarito' => $q['gabarito'] ?? null, 'justificativa' => $q['justificativa'] ?? '', 'distratores' => $q['distratores'] ?? (object)[],
            'esperado' => $q['esperado'] ?? null];
}

/* ---------- correção ----------
   Devolve ['correta' => bool|null, 'fracao' => 0..1|null, 'resposta' => valor limpo].
   correta = null: discursiva, espera a correção do professor. */
function nlCorrigir(array $q, $resp): array {
    $t = $q['tipo'];
    if ($resp === null || $resp === '' || $resp === []) return ['correta' => $t === 'discursiva' ? null : false, 'fracao' => $t === 'discursiva' ? null : 0.0, 'resposta' => null, 'branco' => true];
    switch ($t) {
        case 'multipla': case 'grafico': case 'enem':
            $chaves = array_column($q['alternativas'] ?? [], 'k');
            $r = (string)$resp;
            if (!in_array($r, $chaves, true)) erro(422, 'Alternativa inválida.');
            $ok = $r === (string)$q['gabarito'];
            return ['correta' => $ok, 'fracao' => $ok ? 1.0 : 0.0, 'resposta' => $r];
        case 'vf':
            if (!is_array($resp)) erro(422, 'Resposta inválida.');
            $gab = $q['gabarito']; $limpa = []; $acertos = 0;
            foreach ($q['afirmativas'] as $a) {
                $k = $a['k'];
                if (!array_key_exists($k, $resp) || $resp[$k] === null) continue;
                $v = (bool)$resp[$k]; $limpa[$k] = $v;
                if ($v === (bool)$gab[$k]) $acertos++;
            }
            $n = count($q['afirmativas']);
            return ['correta' => $acertos === $n, 'fracao' => $n ? $acertos / $n : 0.0, 'resposta' => $limpa];
        case 'associacao':
            if (!is_array($resp)) erro(422, 'Resposta inválida.');
            $bOk = array_column($q['colunaB'], 'k'); $limpa = []; $acertos = 0;
            foreach ($q['colunaA'] as $a) {
                $k = $a['k'];
                if (!isset($resp[$k]) || $resp[$k] === '') continue;
                $v = (string)$resp[$k];
                if (!in_array($v, $bOk, true)) erro(422, 'Associação inválida.');
                $limpa[$k] = $v;
                if ($v === (string)$q['gabarito'][$k]) $acertos++;
            }
            $n = count($q['colunaA']);
            return ['correta' => $acertos === $n, 'fracao' => $n ? $acertos / $n : 0.0, 'resposta' => $limpa];
        case 'ordenacao':
            if (!is_array($resp)) erro(422, 'Resposta inválida.');
            $resp = array_values(array_map('strval', $resp));
            $gab = array_values($q['gabarito']);
            $tmp = $resp; sort($tmp); $g2 = $gab; sort($g2);
            if ($tmp !== $g2) erro(422, 'A ordenação precisa usar todos os itens uma vez.');
            $acertos = 0;
            foreach ($gab as $i => $k) if ($resp[$i] === $k) $acertos++;
            $n = count($gab);
            return ['correta' => $acertos === $n, 'fracao' => $n ? $acertos / $n : 0.0, 'resposta' => $resp];
        case 'discursiva':
            $txt = trim(mb_substr(strip_tags((string)$resp), 0, 5000));
            return ['correta' => null, 'fracao' => null, 'resposta' => $txt, 'branco' => $txt === ''];
    }
    erro(422, 'Tipo de questão desconhecido.');
}

/* ---------- validação das questões escritas pelos professores ---------- */
function nlTextoQ($v, int $max): string {
    $t = strip_tags((string)$v, '<sub><sup><b><i><br>');
    $t = preg_replace('/<(\/?)(sub|sup|b|i|br)\b[^>]*>/i', '<$1$2>', $t) ?? '';
    return mb_substr(trim($t), 0, $max);
}
function nlUrl($v): string {
    $v = trim((string)$v);
    if ($v === '') return '';
    if (!preg_match('~^https://[^\s<>"\']+$~i', $v) || mb_strlen($v) > 500) erro(422, 'Link da imagem inválido: use um endereço que começa com https://');
    return $v;
}
/* Recebe o formulário do construtor de questões e devolve [colunas, dados(json)]. */
function nlValidarQuestao(array $in): array {
    $tipo = (string)($in['tipo'] ?? '');
    if (!in_array($tipo, NL_TIPOS, true)) erro(422, 'Escolha o formato da questão.');
    $dif = in_array($in['dificuldade'] ?? '', NL_DIFICULDADES, true) ? $in['dificuldade'] : 'intermediario';
    $trilha = isset($in['trilha']) && $in['trilha'] !== '' && $in['trilha'] !== null ? (int)$in['trilha'] : null;
    if ($trilha !== null && ($trilha < 1 || $trilha > 8)) $trilha = null;
    $assunto = texto(strip_tags((string)($in['assunto'] ?? '')), 120);
    if (mb_strlen($assunto) < 3) erro(422, 'Informe o assunto científico da questão.');
    $enun = nlTextoQ($in['enunciado'] ?? '', 4000);
    if (mb_strlen(strip_tags($enun)) < 10) erro(422, 'Escreva o enunciado da questão (pelo menos 10 caracteres).');
    $just = nlTextoQ($in['justificativa'] ?? '', 3000);
    if ($tipo !== 'discursiva' && mb_strlen(strip_tags($just)) < 10) erro(422, 'Escreva a justificativa pedagógica (por que a resposta está certa).');
    $d = ['enunciado' => $enun, 'justificativa' => $just, 'imagem' => nlUrl($in['imagem'] ?? '')];
    $item = fn($t, $max = 600) => nlTextoQ($t, $max);
    $distr = [];
    switch ($tipo) {
        case 'multipla': case 'grafico': case 'enem':
            $alts = array_values(array_filter((array)($in['alternativas'] ?? []), fn($a) => is_array($a) && trim(strip_tags((string)($a['t'] ?? ''))) !== ''));
            if (count($alts) < 2 || count($alts) > 5) erro(422, 'A questão precisa de 2 a 5 alternativas preenchidas.');
            $d['alternativas'] = []; $letras = 'ABCDE'; $gab = null;
            foreach ($alts as $i => $a) {
                $k = $letras[$i];
                $d['alternativas'][] = ['k' => $k, 't' => $item($a['t'])];
                if (!empty($a['correta'])) { if ($gab !== null) erro(422, 'Marque só uma alternativa correta.'); $gab = $k; }
                $ex = $item($a['explicacao'] ?? '', 600);
                if ($ex !== '' && empty($a['correta'])) $distr[$k] = $ex;
            }
            if ($gab === null) erro(422, 'Marque qual alternativa é a correta.');
            $d['gabarito'] = $gab;
            if ($tipo === 'grafico') {
                $g = (array)($in['grafico'] ?? []);
                $pts = [];
                foreach ((array)($g['pontos'] ?? []) as $p) {
                    if (!is_array($p) || !is_numeric($p['x'] ?? null) || !is_numeric($p['y'] ?? null)) continue;
                    $pts[] = ['x' => (float)$p['x'], 'y' => (float)$p['y']];
                }
                if (count($pts) < 2 || count($pts) > 20) erro(422, 'O gráfico precisa de 2 a 20 pontos (x e y numéricos).');
                $d['grafico'] = ['titulo' => texto(strip_tags((string)($g['titulo'] ?? '')), 100), 'eixoX' => texto(strip_tags((string)($g['eixoX'] ?? 'x')), 40),
                                 'eixoY' => texto(strip_tags((string)($g['eixoY'] ?? 'y')), 40), 'pontos' => $pts];
            }
            break;
        case 'vf':
            $afs = array_values(array_filter((array)($in['afirmativas'] ?? []), fn($a) => is_array($a) && trim(strip_tags((string)($a['t'] ?? ''))) !== ''));
            if (count($afs) < 2 || count($afs) > 8) erro(422, 'Escreva de 2 a 8 afirmativas.');
            $rom = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
            $d['afirmativas'] = []; $d['gabarito'] = [];
            foreach ($afs as $i => $a) {
                $k = $rom[$i];
                $d['afirmativas'][] = ['k' => $k, 't' => $item($a['t'])];
                $d['gabarito'][$k] = !empty($a['v']);
                $ex = $item($a['explicacao'] ?? '', 600); if ($ex !== '') $distr[$k] = $ex;
            }
            break;
        case 'associacao':
            $pares = array_values(array_filter((array)($in['pares'] ?? []), fn($p) => is_array($p) && trim(strip_tags((string)($p['a'] ?? ''))) !== '' && trim(strip_tags((string)($p['b'] ?? ''))) !== ''));
            if (count($pares) < 2 || count($pares) > 8) erro(422, 'Preencha de 2 a 8 pares (item e definição).');
            // a coluna II é embaralhada aqui, uma vez, para a ordem não entregar a resposta
            $letras = 'abcdefgh'; $ordem = range(0, count($pares) - 1); shuffle($ordem);
            $d['colunaA'] = []; $d['colunaB'] = array_fill(0, count($pares), null); $d['gabarito'] = [];
            foreach ($pares as $i => $p) {
                $kA = (string)($i + 1); $pos = array_search($i, $ordem, true); $kB = $letras[$pos];
                $d['colunaA'][] = ['k' => $kA, 't' => $item($p['a'], 200)];
                $d['colunaB'][$pos] = ['k' => $kB, 't' => $item($p['b'])];
                $d['gabarito'][$kA] = $kB;
            }
            break;
        case 'ordenacao':
            $its = array_values(array_filter((array)($in['itens'] ?? []), fn($t) => trim(strip_tags((string)$t)) !== ''));
            if (count($its) < 3 || count($its) > 8) erro(422, 'Escreva de 3 a 8 etapas, na ordem correta.');
            $letras = 'abcdefgh';
            $d['itens'] = []; $d['gabarito'] = [];
            foreach ($its as $i => $t) { $d['itens'][] = ['k' => $letras[$i], 't' => $item($t)]; $d['gabarito'][] = $letras[$i]; }
            break;
        case 'discursiva':
            $esp = nlTextoQ($in['esperado'] ?? '', 3000);
            if (mb_strlen(strip_tags($esp)) < 10) erro(422, 'Descreva a resposta esperada (os conceitos que o estudante deve articular).');
            $d['esperado'] = $esp;
            break;
    }
    if ($distr) $d['distratores'] = $distr;
    $xp = max(5, min(100, (int)($in['xp'] ?? 25)));
    return [[
        'trilha' => $trilha, 'tipo' => $tipo, 'dificuldade' => $dif, 'assunto' => $assunto,
        'competencia' => texto(strip_tags((string)($in['competencia'] ?? '')), 60), 'habilidade' => texto(strip_tags((string)($in['habilidade'] ?? '')), 30),
        'xp' => $xp, 'publicada' => array_key_exists('publicada', $in) ? (int)!empty($in['publicada']) : 1,
    ], json_encode($d, JSON_UNESCAPED_UNICODE)];
}

/* ---------- avaliações ---------- */
/* "diag" (banco institucional) ou "a12" (de professor). */
function nlAvaliacao(PDO $pdo, string $id): ?array {
    foreach (nlBancoJson()['avaliacoes'] ?? [] as $a) if ($a['id'] === $id)
        return $a + ['autor_id' => null, 'turma_id' => null, 'tentativas' => 0, 'mostrar_gabarito' => true, 'publicada' => true, 'prazo' => null, 'autor' => 'NUCLEO LAB'];
    if (!preg_match('/^a(\d{1,9})$/', $id, $m)) return null;
    $r = nlQ($pdo, 'SELECT a.*, u.nome autor_nome, t.nome turma_nome FROM nucleo_avaliacoes a JOIN usuarios u ON u.id = a.autor_id
                    LEFT JOIN nucleo_turmas t ON t.id = a.turma_id WHERE a.id = ?', [(int)$m[1]])[0] ?? null;
    if (!$r) return null;
    return ['id' => 'a' . $r['id'], 'titulo' => $r['titulo'], 'descricao' => $r['descricao'], 'tempo_min' => $r['tempo_min'] !== null ? (int)$r['tempo_min'] : null,
            'questoes' => json_decode($r['questoes'], true) ?: [], 'autor_id' => (int)$r['autor_id'], 'autor' => nlNomeCurto($r['autor_nome']),
            'turma_id' => $r['turma_id'] !== null ? (int)$r['turma_id'] : null, 'turma' => $r['turma_nome'], 'tentativas' => (int)$r['tentativas'],
            'mostrar_gabarito' => (bool)(int)$r['mostrar_gabarito'], 'publicada' => (bool)(int)$r['publicada'], 'prazo' => $r['prazo'], 'criado_em' => $r['criado_em']];
}
function nlPodeFazer(PDO $pdo, array $u, array $a): bool {
    if ($a['autor_id'] === null) return true;                                   // institucional: aberta a todos
    if ($a['autor_id'] === $u['id'] || $u['admin']) return true;                // quem criou pode testar
    if (!$a['publicada']) return false;
    if ($a['turma_id'] === null) return true;
    return in_array($a['turma_id'], nlTurmasDoAluno($pdo, $u['id']), true);
}
/* Recalcula nota e pendências de uma tentativa a partir das respostas (usado depois da correção das discursivas). */
function nlRecalcularTentativa(PDO $pdo, int $tid): void {
    $r = nlQ($pdo, 'SELECT COALESCE(SUM(pontos),0) nota, COALESCE(SUM(maximo),0) maximo, SUM(pontos IS NULL AND maximo > 0) pend FROM nucleo_respostas WHERE tentativa_id = ?', [$tid])[0];
    $pdo->prepare('UPDATE nucleo_tentativas SET nota = ?, maximo = ?, pendentes = ? WHERE id = ?')->execute([$r['nota'], $r['maximo'], (int)$r['pend'], $tid]);
}
