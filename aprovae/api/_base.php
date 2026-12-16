<?php
/*
 * APROVAÊ — base da API: banco, sessão, permissões, respostas e e-mail.
 * Incluído por index.php e imagem.php. Não é acessado diretamente.
 *
 * O banco é o mesmo MySQL da pasta projetos (dados em ../../segredos.php, fora do GitHub).
 * Todas as tabelas do APROVAÊ começam com "aprovae_".
 */
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_base.php') { http_response_code(404); exit; }

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

/* ---------- Respostas ---------- */
final class ErroApi extends Exception {
    public int $status;
    public function __construct(int $status, string $msg) { parent::__construct($msg); $this->status = $status; }
}
function falha(int $status, string $msg): void { throw new ErroApi($status, $msg); }

function responderJson(int $status, $corpo): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    exit;
}

/* ---------- Configuração ---------- */
function segredos(): array {
    static $s = null;
    if ($s === null) {
        $arq = dirname(__DIR__, 2) . '/segredos.php';
        if (!is_file($arq)) falha(500, 'Configuração do servidor ausente (segredos.php).');
        $s = require $arq;
    }
    return $s;
}

/* ---------- Banco ---------- */
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $s = segredos();
    try {
        $pdo = new PDO(
            "mysql:host={$s['DB_HOST']};dbname={$s['DB_NAME']};charset=utf8mb4",
            $s['DB_USER'], $s['DB_PASS'],
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
             PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_STRINGIFY_FETCHES => false, PDO::ATTR_TIMEOUT => 10,
             PDO::ATTR_PERSISTENT => true]   // reaproveita a conexão: a hospedagem limita conexões novas por hora
        );
        register_shutdown_function(function () use ($pdo) { if ($pdo->inTransaction()) $pdo->rollBack(); });
        // Datas gravadas em UTC; o navegador converte para o fuso de quem usa.
        $pdo->exec("SET time_zone = '+00:00'");
    } catch (PDOException $e) {
        error_log('APROVAÊ – erro ao conectar no banco: ' . $e->getMessage());
        falha(503, 'Banco de dados indisponível. Tente de novo em instantes.');
    }
    require_once __DIR__ . '/_esquema.php';
    garantirEsquema($pdo);
    return $pdo;
}

function q(string $sql, array $p = []): PDOStatement {
    $st = db()->prepare($sql);
    $st->execute(array_values($p));
    return $st;
}
function linha(string $sql, array $p = []): ?array { $r = q($sql, $p)->fetch(); return $r === false ? null : $r; }
function valor(string $sql, array $p = []) { $r = q($sql, $p)->fetchColumn(); return $r === false ? null : $r; }
function todas(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function coluna(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(PDO::FETCH_COLUMN); }

/* "?, ?, ?" para listas em IN (...) */
function marcas(array $v): string { return implode(',', array_fill(0, max(1, count($v)), '?')); }

function transacao(callable $fn) {
    $pdo = db();
    $pdo->beginTransaction();
    try { $r = $fn(); $pdo->commit(); return $r; }
    catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
}

function uuid(): string {
    $b = random_bytes(16);
    $b[6] = chr((ord($b[6]) & 0x0f) | 0x40);
    $b[8] = chr((ord($b[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($b), 4));
}
function ehUuid($v): bool { return is_string($v) && (bool)preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/', $v); }
function exigirUuid($v, string $oque = 'Identificador'): string { if (!ehUuid($v)) falha(400, "$oque inválido."); return $v; }

/* Datas: DATETIME (UTC) → ISO 8601 para o navegador */
function iso(?string $dt): ?string { return $dt === null ? null : str_replace(' ', 'T', substr($dt, 0, 19)) . 'Z'; }
function agora(): string { return gmdate('Y-m-d H:i:s'); }

function json($v): string { return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }
function desjson(?string $s, $padrao = []) { if ($s === null || $s === '') return $padrao; $v = json_decode($s, true); return $v ?? $padrao; }

/* ---------- Entrada ---------- */
function str($v, int $max = 100000): string { return mb_substr(trim((string)($v ?? '')), 0, $max); }
function strOuNulo($v, int $max = 100000): ?string { $s = str($v, $max); return $s === '' ? null : $s; }
function intOuNulo($v): ?int {
    if ($v === null || $v === '') return null;
    if (is_int($v)) return $v;
    if (is_string($v) && preg_match('/^-?\d+$/', trim($v))) return (int)$v;
    if (is_float($v) && floor($v) === $v) return (int)$v;
    falha(400, 'Número inválido.');
}
function umDe($v, array $opcoes, string $oque) { if (!in_array($v, $opcoes, true)) falha(400, "$oque inválido(a)."); return $v; }

/* ---------- Sessão ---------- */
function iniciarSessao(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('APROVAESESS');
    ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 14));
    ini_set('session.use_strict_mode', '1');
    session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 14, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

function entrarComo(array $u): void {
    iniciarSessao();
    session_regenerate_id(true);
    $_SESSION['aprovae_uid'] = $u['id'];
    $_SESSION['aprovae_gen'] = (int)$u['sessao_gen'];
}
function encerrarSessao(): void {
    iniciarSessao();
    unset($_SESSION['aprovae_uid'], $_SESSION['aprovae_gen']);
    session_regenerate_id(true);
}

const COLUNAS_PERFIL = 'id, email, nome_completo, data_nascimento, perfil, instituicao, uf, municipio, municipio_ibge,
    responsavel_nome, responsavel_email, termos_versao, termos_aceitos_em, deve_trocar_senha, ativo,
    preferencias_acessibilidade, criado_em, atualizado_em, sessao_gen';

/* Usuário da sessão (ou null). A sessão cai quando a senha é trocada em outro aparelho. */
function usuarioAtual(): ?array {
    static $cache = false;
    if ($cache !== false) return $cache;
    iniciarSessao();
    $uid = $_SESSION['aprovae_uid'] ?? null;
    if (!ehUuid($uid)) return $cache = null;
    $u = linha('SELECT ' . COLUNAS_PERFIL . ' FROM aprovae_usuarios WHERE id = ?', [$uid]);
    if (!$u || (int)$u['sessao_gen'] !== (int)($_SESSION['aprovae_gen'] ?? -1)) { encerrarSessao(); return $cache = null; }
    return $cache = $u;
}

/* Perfil no formato que o aplicativo usa */
function perfilPublico(array $u): array {
    return [
        'id' => $u['id'], 'email' => $u['email'], 'nome_completo' => $u['nome_completo'],
        'data_nascimento' => $u['data_nascimento'], 'perfil' => $u['perfil'], 'instituicao' => $u['instituicao'],
        'uf' => $u['uf'], 'municipio' => $u['municipio'],
        'municipio_ibge' => $u['municipio_ibge'] === null ? null : (int)$u['municipio_ibge'],
        'responsavel_nome' => $u['responsavel_nome'], 'responsavel_email' => $u['responsavel_email'],
        'termos_versao' => $u['termos_versao'], 'termos_aceitos_em' => iso($u['termos_aceitos_em']),
        'deve_trocar_senha' => (bool)$u['deve_trocar_senha'], 'ativo' => (bool)$u['ativo'],
        'preferencias_acessibilidade' => (object)desjson($u['preferencias_acessibilidade'], []),
        'criado_em' => iso($u['criado_em']), 'atualizado_em' => iso($u['atualizado_em']),
    ];
}

/* ---------- Permissões ---------- */
function exigirUsuario(): array {
    $u = usuarioAtual();
    if (!$u) falha(401, 'Sua sessão terminou. Entre novamente.');
    if (!$u['ativo']) falha(403, 'Sessão inválida ou conta desativada.');
    return $u;
}
function ehAdmin(?array $u): bool { return $u !== null && $u['ativo'] && $u['perfil'] === 'admin'; }
function ehProfessorOuAdmin(?array $u): bool { return $u !== null && $u['ativo'] && in_array($u['perfil'], ['professor', 'instituicao', 'admin'], true); }
function exigirAdmin(): array { $u = exigirUsuario(); if (!ehAdmin($u)) falha(403, 'Acesso restrito à administração.'); return $u; }
function exigirProfessor(): array { $u = exigirUsuario(); if (!ehProfessorOuAdmin($u)) falha(403, 'Acesso restrito a professores.'); return $u; }

function registrar(?string $ator, string $acao, ?string $alvo, array $detalhes = []): void {
    q('INSERT INTO aprovae_registro (ator_id, acao, alvo_id, detalhes) VALUES (?, ?, ?, ?)', [$ator, $acao, $alvo, json((object)$detalhes)]);
}

/* ---------- Limite de tentativas ---------- */
function ipCliente(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? 'x'), 0, 45); }
function limiteEstourado(string $chave, int $max, int $minutos): bool {
    $k = hash('sha256', $chave);
    q('DELETE FROM aprovae_tentativas WHERE quando < UTC_TIMESTAMP() - INTERVAL 1 DAY AND RAND() < 0.05');
    $n = (int)valor('SELECT COUNT(*) FROM aprovae_tentativas WHERE chave = ? AND quando > UTC_TIMESTAMP() - INTERVAL ? MINUTE', [$k, $minutos]);
    if ($n >= $max) return true;
    q('INSERT INTO aprovae_tentativas (chave) VALUES (?)', [$k]);
    return false;
}

/* ---------- Endereço público (links nos e-mails) ---------- */
function urlSite(): string {
    $s = segredos();
    if (!empty($s['APROVAE_URL'])) return rtrim((string)$s['APROVAE_URL'], '/');
    if (!empty($s['SITE_URL'])) return rtrim((string)$s['SITE_URL'], '/') . '/aprovae';
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    return ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/x.php')), '/\\');
}

/* ---------- E-mail (mesmo SMTP da pasta projetos, remetente "APROVAÊ") ---------- */
function enviarEmail(string $para, string $nomePara, string $assunto, string $html): bool {
    if (getenv('APROVAE_SEM_EMAIL')) { error_log("APROVAÊ (teste) e-mail para $para: $assunto"); return true; }
    $raiz = dirname(__DIR__, 2);
    if (!is_file("$raiz/PHPMailer/src/PHPMailer.php") || !is_file("$raiz/config.php")) {
        error_log('APROVAÊ – PHPMailer ou config.php ausente.');
        return false;
    }
    require_once "$raiz/PHPMailer/src/Exception.php";
    require_once "$raiz/PHPMailer/src/PHPMailer.php";
    require_once "$raiz/PHPMailer/src/SMTP.php";
    $cfg = require "$raiz/config.php";
    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->Host       = $cfg['SMTP_HOST'];
        $mail->Port       = (int)$cfg['SMTP_PORT'];
        $mail->SMTPAuth   = true;
        $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Username   = $cfg['SMTP_USER'];
        $mail->Password   = $cfg['SMTP_PASS'];
        $mail->CharSet    = 'UTF-8';
        $mail->setFrom($cfg['SMTP_USER'], 'APROVAÊ');
        $mail->addAddress($para, $nomePara);
        $mail->Subject = $assunto;
        $mail->msgHTML($html);
        $mail->send();
        return true;
    } catch (Throwable $e) {
        error_log('APROVAÊ – erro PHPMailer: ' . $mail->ErrorInfo);
        return false;
    }
}
