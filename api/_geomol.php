<?php
/*
 * Missão Geometria Molecular — base da API (tabelas, papéis e regras comuns).
 * Incluído por api/geomol.php e api/geomol-sala.php, depois do _base.php. Não é acessado diretamente.
 *
 * Papéis:   admin (usuarios.admin = 1) · professor (pedido aprovado pelo admin em geomol_professores) · estudante (os demais)
 * Privacidade: o professor só vê estudantes das SUAS turmas e de quem participou das SUAS salas.
 */
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_geomol.php') { http_response_code(404); exit; }

const GM_SCHEMA = 2;
const GM_NIVEIS = ['medio', 'superior'];
const GM_XP_DIA = 1500;          // teto de XP por dia (evita farm)
const GM_XP_EVENTOS_DIA = 300;   // parte do teto que pode vir de exploração (sem avaliação)

function gmEstrutura(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_geomol_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . GM_SCHEMA;
    if (is_file($marca)) return;
    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_perfil (
        usuario_id INT UNSIGNED PRIMARY KEY,
        nivel VARCHAR(10) NOT NULL DEFAULT 'medio',
        xp INT UNSIGNED NOT NULL DEFAULT 0,
        ranking_publico TINYINT(1) NOT NULL DEFAULT 0,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_gmp_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_xp_dia (
        usuario_id INT UNSIGNED NOT NULL,
        dia DATE NOT NULL,
        xp INT UNSIGNED NOT NULL DEFAULT 0,
        xp_eventos INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (usuario_id, dia),
        CONSTRAINT fk_gmx_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_professores (
        usuario_id INT UNSIGNED PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente',
        instituicao VARCHAR(160) NOT NULL DEFAULT '',
        disciplina VARCHAR(80) NOT NULL DEFAULT '',
        mensagem VARCHAR(400) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decidido_em DATETIME NULL,
        decidido_por INT UNSIGNED NULL,
        CONSTRAINT fk_gmprof_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_turmas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        professor_id INT UNSIGNED NOT NULL,
        nome VARCHAR(80) NOT NULL,
        nivel VARCHAR(10) NOT NULL DEFAULT 'medio',
        troca_nivel TINYINT(1) NOT NULL DEFAULT 0,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id),
        CONSTRAINT fk_gmt_prof FOREIGN KEY (professor_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_turma_alunos (
        turma_id INT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (turma_id, usuario_id),
        INDEX idx_usuario (usuario_id),
        CONSTRAINT fk_gmta_turma FOREIGN KEY (turma_id) REFERENCES geomol_turmas(id) ON DELETE CASCADE,
        CONSTRAINT fk_gmta_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    // quizzes e desafios criados pelo professor (o conteúdo vai em JSON)
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_atividades (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        professor_id INT UNSIGNED NOT NULL,
        tipo VARCHAR(10) NOT NULL,
        titulo VARCHAR(120) NOT NULL,
        nivel VARCHAR(10) NOT NULL DEFAULT 'medio',
        turma_id INT UNSIGNED NULL,
        dados MEDIUMTEXT NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_prof (professor_id), INDEX idx_turma (turma_id),
        CONSTRAINT fk_gma_prof FOREIGN KEY (professor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
        CONSTRAINT fk_gma_turma FOREIGN KEY (turma_id) REFERENCES geomol_turmas(id) ON DELETE SET NULL
    ) $T");
    // cada quiz, desafio do construtor ou participação em sala
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_tentativas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        tipo VARCHAR(10) NOT NULL,
        nivel VARCHAR(10) NOT NULL DEFAULT 'medio',
        atividade_id INT UNSIGNED NULL,
        sala_id INT UNSIGNED NULL,
        total SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        acertos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        pontos INT UNSIGNED NOT NULL DEFAULT 0,
        tempo_s INT UNSIGNED NOT NULL DEFAULT 0,
        xp INT UNSIGNED NOT NULL DEFAULT 0,
        detalhes MEDIUMTEXT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_usuario (usuario_id, criado_em), INDEX idx_sala (sala_id), INDEX idx_ativ (atividade_id),
        CONSTRAINT fk_gmte_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    // salas ao vivo (o professor é o host)
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        turma_id INT UNSIGNED NULL,
        nome VARCHAR(120) NOT NULL,
        nivel VARCHAR(10) NOT NULL DEFAULT 'medio',
        modulo VARCHAR(12) NOT NULL DEFAULT 'quiz',
        modo VARCHAR(12) NOT NULL DEFAULT 'individual',
        equipes TEXT NOT NULL,
        max_part SMALLINT UNSIGNED NOT NULL DEFAULT 60,
        tempo_q SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        duracao_min SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        fim_ms BIGINT NOT NULL DEFAULT 0,
        ranking_publico TINYINT(1) NOT NULL DEFAULT 1,
        estado VARCHAR(10) NOT NULL DEFAULT 'lobby',
        pausada TINYINT(1) NOT NULL DEFAULT 0,
        pausa_ms BIGINT NOT NULL DEFAULT 0,
        itens MEDIUMTEXT NOT NULL,
        pos SMALLINT NOT NULL DEFAULT -1,
        q_inicio_ms BIGINT NOT NULL DEFAULT 0,
        placar TEXT NOT NULL,
        gravada TINYINT(1) NOT NULL DEFAULT 0,
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_host (host_id),
        CONSTRAINT fk_gms_host FOREIGN KEY (host_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_sala_part (
        sala_id INT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        equipe TINYINT UNSIGNED NOT NULL DEFAULT 0,
        mostrar_nome TINYINT(1) NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id),
        INDEX idx_usuario (usuario_id),
        CONSTRAINT fk_gmsp_sala FOREIGN KEY (sala_id) REFERENCES geomol_salas(id) ON DELETE CASCADE,
        CONSTRAINT fk_gmsp_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) $T");
    $pdo->exec("CREATE TABLE IF NOT EXISTS geomol_sala_resp (
        sala_id INT UNSIGNED NOT NULL,
        pos SMALLINT NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        equipe TINYINT UNSIGNED NOT NULL DEFAULT 0,
        resposta VARCHAR(600) NOT NULL,
        acertou TINYINT(1) NOT NULL,
        pontos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        tempo_ms INT UNSIGNED NOT NULL,
        PRIMARY KEY (sala_id, pos, usuario_id),
        CONSTRAINT fk_gmsr_sala FOREIGN KEY (sala_id) REFERENCES geomol_salas(id) ON DELETE CASCADE
    ) $T");
    // v2: quem sai no meio da atividade. NULL = está na sala; número = quantos itens contam no histórico dele(a)
    $st = $pdo->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'geomol_sala_part' AND COLUMN_NAME = 'saiu_pos'");
    $st->execute();
    if (!(int)$st->fetchColumn()) $pdo->exec('ALTER TABLE geomol_sala_part ADD COLUMN saiu_pos SMALLINT NULL');
    @touch($marca);
}

function gmDb(): PDO { $pdo = db(); gmEstrutura($pdo); return $pdo; }
function gmQ(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
function gmV(PDO $pdo, string $sql, array $par = []) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchColumn(); }
function gmAgoraMs(): int { return (int)round(microtime(true) * 1000); }

function gmNomeCurto(?string $nome): string {
    $p = preg_split('/\s+/u', trim((string)$nome)) ?: [''];
    if (count($p) < 2) return $p[0];
    return $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.';
}

/* Papel do usuário na plataforma. */
function gmPapel(PDO $pdo, array $u): array {
    $st = $pdo->prepare('SELECT status FROM geomol_professores WHERE usuario_id = ?');
    $st->execute([$u['id']]);
    $status = $st->fetchColumn() ?: null;
    $papel = $u['admin'] ? 'admin' : ($status === 'aprovado' ? 'professor' : 'estudante');
    return ['papel' => $papel, 'pedido_professor' => $status];
}
function gmEhProfessor(PDO $pdo, array $u): bool { return in_array(gmPapel($pdo, $u)['papel'], ['admin', 'professor'], true); }
function gmExigirProfessor(PDO $pdo, array $u): void {
    if (!gmEhProfessor($pdo, $u)) erro(403, 'Área do professor. Peça o perfil de professor no Espaço do Estudante; o administrador aprova o pedido.');
}

/* Nível padrão: Ensino Superior/Pós-graduação → superior; os demais → médio. */
function gmNivelPadrao(array $u): string {
    return preg_match('/Superior|Pós/u', (string)$u['escolaridade']) ? 'superior' : 'medio';
}
function gmPerfil(PDO $pdo, array $u): array {
    $st = $pdo->prepare('SELECT nivel, xp, ranking_publico FROM geomol_perfil WHERE usuario_id = ?');
    $st->execute([$u['id']]);
    $p = $st->fetch();
    if (!$p) {
        $nivel = gmNivelPadrao($u);
        $pdo->prepare('INSERT IGNORE INTO geomol_perfil (usuario_id, nivel) VALUES (?, ?)')->execute([$u['id'], $nivel]);
        $p = ['nivel' => $nivel, 'xp' => 0, 'ranking_publico' => 0];
    }
    return ['nivel' => $p['nivel'], 'xp' => (int)$p['xp'], 'ranking_publico' => (bool)(int)$p['ranking_publico']];
}

/* O estudante pode alternar entre os níveis?
   Sim se: é professor/admin, cursa Ensino Superior/Pós, ou está numa turma em que o professor liberou a troca. */
function gmPodeTrocarNivel(PDO $pdo, array $u): array {
    if (gmEhProfessor($pdo, $u)) return ['pode' => true, 'motivo' => 'perfil de professor'];
    if (gmNivelPadrao($u) === 'superior') return ['pode' => true, 'motivo' => 'estudante de Ensino Superior'];
    $t = gmQ($pdo, 'SELECT t.nome FROM geomol_turma_alunos a JOIN geomol_turmas t ON t.id = a.turma_id WHERE a.usuario_id = ? AND t.troca_nivel = 1 LIMIT 1', [$u['id']]);
    if ($t) return ['pode' => true, 'motivo' => 'liberado pelo professor da turma ' . $t[0]['nome']];
    return ['pode' => false, 'motivo' => 'A troca de nível precisa ser liberada pelo professor da sua turma.'];
}

/* Soma XP respeitando os tetos diários. Devolve quanto foi somado. */
function gmSomarXp(PDO $pdo, int $uid, int $xp, bool $evento = false): int {
    if ($xp <= 0) return 0;
    $pdo->prepare('INSERT IGNORE INTO geomol_xp_dia (usuario_id, dia) VALUES (?, CURDATE())')->execute([$uid]);
    $st = $pdo->prepare('SELECT xp, xp_eventos FROM geomol_xp_dia WHERE usuario_id = ? AND dia = CURDATE() FOR UPDATE');
    $st->execute([$uid]);
    $d = $st->fetch();
    $livre = max(0, GM_XP_DIA - (int)$d['xp']);
    if ($evento) $livre = min($livre, max(0, GM_XP_EVENTOS_DIA - (int)$d['xp_eventos']));
    $soma = min($xp, $livre);
    if ($soma <= 0) return 0;
    $pdo->prepare('UPDATE geomol_xp_dia SET xp = xp + ?, xp_eventos = xp_eventos + ? WHERE usuario_id = ? AND dia = CURDATE()')
        ->execute([$soma, $evento ? $soma : 0, $uid]);
    $pdo->prepare('UPDATE geomol_perfil SET xp = xp + ? WHERE usuario_id = ?')->execute([$soma, $uid]);
    return $soma;
}

function gmNovoCodigo(PDO $pdo, string $tabela): string {
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L
    for ($t = 0; $t < 30; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        if (!(int)gmV($pdo, "SELECT COUNT(*) FROM $tabela WHERE codigo = ?", [$cod])) return $cod;
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}
function gmCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$c) ?? '');
    if (strlen($c) !== 6) erro(422, 'Código inválido: são 6 letras/números.');
    return $c;
}
function gmTexto($v, int $max): string { return texto(strip_tags((string)$v), $max); }
function gmNivel($v): string { return in_array($v, GM_NIVEIS, true) ? $v : 'medio'; }

/* Estudantes que o professor pode acompanhar (turmas dele + salas dele). Admin: todos (null). */
function gmAlunosDoProfessor(PDO $pdo, array $u, ?int $turmaId = null): ?array {
    if ($turmaId) {
        $dono = (int)gmV($pdo, 'SELECT professor_id FROM geomol_turmas WHERE id = ?', [$turmaId]);
        if (!$dono || ($dono !== $u['id'] && !$u['admin'])) erro(403, 'Turma de outro professor.');
        return array_map('intval', array_column(gmQ($pdo, 'SELECT usuario_id FROM geomol_turma_alunos WHERE turma_id = ?', [$turmaId]), 'usuario_id'));
    }
    if ($u['admin']) return null;
    $ids = gmQ($pdo, 'SELECT a.usuario_id FROM geomol_turma_alunos a JOIN geomol_turmas t ON t.id = a.turma_id WHERE t.professor_id = ?
                      UNION SELECT p.usuario_id FROM geomol_sala_part p JOIN geomol_salas s ON s.id = p.sala_id WHERE s.host_id = ?', [$u['id'], $u['id']]);
    return array_map('intval', array_column($ids, 'usuario_id'));
}

/* ---------- VSEPR no servidor (para corrigir os desafios de construção nas salas) ----------
   Mesmas regras de js/vsepr.js e js/quimica.js (versão reduzida). */
const GM_FORMAS = [
    '2,0' => 'linear', '3,0' => 'trigonal_plana', '2,1' => 'angular', '4,0' => 'tetraedrica', '3,1' => 'piramidal_trigonal',
    '2,2' => 'angular', '5,0' => 'bipiramidal_trigonal', '4,1' => 'gangorra', '3,2' => 'em_t', '2,3' => 'linear',
    '6,0' => 'octaedrica', '5,1' => 'piramidal_quadrada', '4,2' => 'quadrado_planar', '3,3' => 'em_t', '2,4' => 'linear',
    '7,0' => 'bipiramidal_pentagonal', '6,1' => 'piramidal_pentagonal', '5,2' => 'pentagonal_plana'
];
const GM_EL = [ // símbolo => [período, papel]
    'H' => [1, 't'], 'Be' => [2, 'c'], 'B' => [2, 'c'], 'C' => [2, 'a'], 'N' => [2, 'a'], 'O' => [2, 'a'], 'F' => [2, 't'],
    'Al' => [3, 'c'], 'Si' => [3, 'c'], 'P' => [3, 'c'], 'S' => [3, 'a'], 'Cl' => [3, 'a'], 'As' => [4, 'c'], 'Se' => [4, 'c'],
    'Br' => [4, 'a'], 'Kr' => [4, 'c'], 'Sb' => [5, 'c'], 'Te' => [5, 'c'], 'I' => [5, 'a'], 'Xe' => [5, 'c']
];
/* Confere uma estrutura enviada pelo aluno. Devolve ['ok'=>bool, 'forma'=>id|null, 'n'=>, 'E'=>, 'motivo'=>texto] */
function gmAvaliarEstrutura($est): array {
    if (!is_array($est)) return ['ok' => false, 'motivo' => 'Estrutura inválida.'];
    $c = (string)($est['central'] ?? '');
    $E = (int)($est['E'] ?? 0);
    $L = is_array($est['ligantes'] ?? null) ? array_values($est['ligantes']) : [];
    if (!isset(GM_EL[$c])) return ['ok' => false, 'motivo' => 'Átomo central fora do construtor.'];
    if (GM_EL[$c][1] === 't') return ['ok' => false, 'motivo' => 'H e F não podem ser átomo central.'];
    if ($E < 0 || $E > 4 || count($L) < 1 || count($L) > 7) return ['ok' => false, 'motivo' => 'Quantidade de ligantes ou pares isolados fora do modelo.'];
    $soma = 0;
    foreach ($L as $l) {
        $el = (string)($l['el'] ?? ''); $o = (int)($l['ordem'] ?? 1);
        if (!isset(GM_EL[$el]) || in_array($el, ['Kr', 'Xe'], true)) return ['ok' => false, 'motivo' => 'Ligante inválido.'];
        if ($o < 1 || $o > 3) return ['ok' => false, 'motivo' => 'Ordem de ligação inválida.'];
        if (in_array($el, ['H', 'F'], true) && $o > 1) return ['ok' => false, 'motivo' => "$el faz só ligação simples."];
        $soma += $o;
    }
    $eletrons = 2 * $soma + 2 * $E;
    if (GM_EL[$c][0] === 2 && $eletrons > 8) return ['ok' => false, 'motivo' => 'Átomo do 2º período com mais de 8 elétrons.'];
    if ($eletrons > 14) return ['ok' => false, 'motivo' => 'Elétrons demais em volta do átomo central.'];
    $n = count($L);
    $forma = GM_FORMAS["$n,$E"] ?? null;
    if (!$forma) return ['ok' => false, 'motivo' => 'Combinação fora do modelo VSEPR.'];
    return ['ok' => true, 'forma' => $forma, 'n' => $n, 'E' => $E, 'central' => $c];
}
