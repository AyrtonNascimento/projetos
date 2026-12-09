<?php
/*
 * GEPTEC · IFAL Campus Batalha — base da API (banco, sessão, permissões).
 * Incluído por todos os endpoints da pasta api/. Não é acessado diretamente.
 *
 * Senhas e dados do banco ficam em ../segredos.php (fora do GitHub).
 */
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_base.php') { http_response_code(404); exit; }

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const SCHEMA_VERSAO = 4;

function responder(int $status, array $corpo): void {
    http_response_code($status);
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE);
    exit;
}
function erro(int $status, string $msg): void { responder($status, ['success' => 'false', 'message' => $msg]); }
function ok(array $extra = []): void { responder(200, ['success' => 'true'] + $extra); }

function exigirMetodo(string $metodo): void {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== $metodo) erro(405, "Use $metodo.");
}
function entradaJson(int $max = 200000): array {
    $bruto = file_get_contents('php://input', false, null, 0, $max);
    $dados = json_decode($bruto ?: '', true);
    if (!is_array($dados)) erro(400, 'Dados inválidos.');
    return $dados;
}

function segredos(): array {
    static $s = null;
    if ($s === null) {
        $arq = dirname(__DIR__) . '/segredos.php';
        if (!is_file($arq)) erro(500, 'segredos.php não encontrado no servidor.');
        $s = require $arq;
    }
    return $s;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $s = segredos();
    try {
        $pdo = new PDO(
            "mysql:host={$s['DB_HOST']};dbname={$s['DB_NAME']};charset=utf8mb4",
            $s['DB_USER'], $s['DB_PASS'],
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
             PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 10]
        );
        $pdo->exec("SET time_zone = '-03:00'");
    } catch (PDOException $e) {
        error_log('GEPTEC – erro ao conectar no banco: ' . $e->getMessage());
        erro(503, 'Banco de dados indisponível. Tente de novo em instantes.');
    }
    garantirEstrutura($pdo);
    return $pdo;
}

/* Cria as tabelas e a conta de administrador na primeira vez (e quando a versão muda). */
function garantirEstrutura(PDO $pdo): void {
    $s = segredos();
    // a marca muda quando a senha do admin muda no segredos.php: aí a conta é atualizada (sem expor a senha no nome)
    $impressao = hash('sha256', ($s['DB_PASS'] ?? '') . '|' . ($s['ADMIN_EMAIL'] ?? '') . '|' . ($s['ADMIN_SENHA'] ?? ''));
    $marca = sys_get_temp_dir() . '/geptec_schema_' . md5($s['DB_HOST'] . $s['DB_NAME'] . $impressao) . '_v' . SCHEMA_VERSAO;
    if (is_file($marca)) return;

    $pdo->exec("CREATE TABLE IF NOT EXISTS usuarios (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(120) NOT NULL,
        idade TINYINT UNSIGNED NOT NULL,
        estado VARCHAR(60) NOT NULL,
        escolaridade VARCHAR(80) NOT NULL,
        instituicao VARCHAR(160) NOT NULL,
        pais VARCHAR(80) NOT NULL,
        email VARCHAR(160) NOT NULL UNIQUE,
        senha_hash VARCHAR(255) NOT NULL,
        admin TINYINT(1) NOT NULL DEFAULT 0,
        consentimento DATETIME NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ultimo_acesso DATETIME NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS autoavaliacoes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        atividade VARCHAR(120) NOT NULL,
        turma VARCHAR(60) NOT NULL DEFAULT '',
        media DECIMAL(3,1) NULL,
        humor VARCHAR(40) NOT NULL DEFAULT '',
        dificil TEXT NULL,
        aprendi TEXT NULL,
        itens LONGTEXT NULL,
        stats LONGTEXT NULL,
        respostas LONGTEXT NULL,
        linhas VARCHAR(400) NOT NULL DEFAULT '',
        dados LONGTEXT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_atividade (atividade),
        INDEX idx_criado (criado_em),
        CONSTRAINT fk_aval_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS tentativas_login (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        ip VARCHAR(45) NOT NULL,
        quando DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ip (ip, quando)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // progresso de cada aluno em cada jogo (XP, recordes, histórico...)
    $pdo->exec("CREATE TABLE IF NOT EXISTS progresso (
        usuario_id INT UNSIGNED NOT NULL,
        jogo VARCHAR(40) NOT NULL,
        dados LONGTEXT NOT NULL,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, jogo),
        CONSTRAINT fk_prog_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // formulário público de escolha das linhas de pesquisa (formulariogeptec/formulario.html)
    $pdo->exec("CREATE TABLE IF NOT EXISTS inscricoes_linhas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(120) NOT NULL,
        email VARCHAR(160) NOT NULL,
        telefone VARCHAR(30) NOT NULL DEFAULT '',
        vinculo VARCHAR(80) NOT NULL,
        titulacao VARCHAR(60) NOT NULL DEFAULT '',
        curso VARCHAR(160) NOT NULL,
        lattes VARCHAR(200) NOT NULL DEFAULT '',
        orcid VARCHAR(19) NOT NULL DEFAULT '',
        linhas VARCHAR(20) NOT NULL,
        principal TINYINT UNSIGNED NOT NULL,
        disponibilidade VARCHAR(40) NOT NULL DEFAULT '',
        experiencia VARCHAR(80) NOT NULL DEFAULT '',
        interesse TEXT NOT NULL,
        consentimento DATETIME NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_criado (criado_em),
        INDEX idx_principal (principal)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // conteúdo editável da página do GEPTEC (formulariogeptec/editar.html)
    $pdo->exec("CREATE TABLE IF NOT EXISTS site_conteudo (
        chave VARCHAR(40) PRIMARY KEY,
        dados LONGTEXT NOT NULL,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        atualizado_por INT UNSIGNED NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // fotos da equipe (já reduzidas no navegador)
    $pdo->exec("CREATE TABLE IF NOT EXISTS site_fotos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        mime VARCHAR(20) NOT NULL,
        dados MEDIUMBLOB NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // códigos de "esqueci minha senha" (guarda só o hash do código)
    $pdo->exec("CREATE TABLE IF NOT EXISTS senha_tokens (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        token_hash CHAR(64) NOT NULL,
        expira_em DATETIME NOT NULL,
        usado_em DATETIME NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_token (token_hash),
        CONSTRAINT fk_tok_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // conta do administrador
    $email = mb_strtolower(trim((string)($s['ADMIN_EMAIL'] ?? '')));
    if ($email !== '' && !empty($s['ADMIN_SENHA'])) {
        $st = $pdo->prepare('SELECT id, admin, senha_hash FROM usuarios WHERE email = ?');
        $st->execute([$email]);
        $u = $st->fetch();
        if ($u && !password_verify((string)$s['ADMIN_SENHA'], $u['senha_hash'])) {
            // a senha do admin é a do segredos.php: se ela foi trocada lá, vale a nova
            $pdo->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?')
                ->execute([password_hash((string)$s['ADMIN_SENHA'], PASSWORD_DEFAULT), $u['id']]);
            $pdo->prepare('DELETE FROM senha_tokens WHERE usuario_id = ?')->execute([$u['id']]);
        }
        if (!$u) {
            $pdo->prepare("INSERT INTO usuarios (nome, idade, estado, escolaridade, instituicao, pais, email, senha_hash, admin, consentimento)
                           VALUES ('Administrador GEPTEC', 0, 'Alagoas', 'Pós-graduação', 'IFAL Campus Batalha', 'Brasil', ?, ?, 1, NOW())")
                ->execute([$email, password_hash((string)$s['ADMIN_SENHA'], PASSWORD_DEFAULT)]);
        } elseif (!(int)$u['admin']) {
            $pdo->prepare('UPDATE usuarios SET admin = 1 WHERE id = ?')->execute([$u['id']]);
        }
    }
    @touch($marca);
}

/* ---------- Sessão ---------- */
function iniciarSessao(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('GEPTECSESS');
    ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 7));
    session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 7, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

function usuarioAtual(): ?array {
    iniciarSessao();
    if (empty($_SESSION['uid'])) return null;
    $st = db()->prepare('SELECT id, nome, idade, estado, escolaridade, instituicao, pais, email, admin FROM usuarios WHERE id = ?');
    $st->execute([(int)$_SESSION['uid']]);
    $u = $st->fetch();
    if (!$u) { $_SESSION = []; return null; }
    $u['id'] = (int)$u['id']; $u['idade'] = (int)$u['idade']; $u['admin'] = (bool)(int)$u['admin'];
    return $u;
}
function exigirLogin(): array {
    $u = usuarioAtual();
    if (!$u) erro(401, 'Faça login para continuar.');
    return $u;
}
function exigirAdmin(): array {
    $u = exigirLogin();
    if (!$u['admin']) erro(403, 'Acesso restrito ao administrador.');
    return $u;
}

function ipCliente(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? 'x'), 0, 45); }

/* Limite de tentativas por chave (usa a tabela tentativas_login). Retorna true se estourou. */
function limiteEstourado(string $chave, int $max, int $minutos): bool {
    $k = substr($chave, 0, 2) . md5($chave);
    $st = db()->prepare('SELECT COUNT(*) FROM tentativas_login WHERE ip = ? AND quando > NOW() - INTERVAL ? MINUTE');
    $st->execute([$k, $minutos]);
    if ((int)$st->fetchColumn() >= $max) return true;
    db()->prepare('INSERT INTO tentativas_login (ip) VALUES (?)')->execute([$k]);
    return false;
}

/* Endereço público do site (para links em e-mails). Configurado em segredos.php → SITE_URL. */
function urlSite(): string {
    $s = segredos();
    if (!empty($s['SITE_URL'])) return rtrim((string)$s['SITE_URL'], '/');
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    return ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/x.php')), '/\\');
}

function texto($v, int $max): string {
    $v = trim(preg_replace('/\s+/u', ' ', (string)$v) ?? '');
    return mb_substr($v, 0, $max);
}
