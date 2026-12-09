<?php
/*
 * GEPTEC · IFAL Campus Batalha — envio de e-mail compartilhado por TODOS os projetos.
 *
 * Fica na raiz de "projetos/", junto com PHPMailer/ e config.php.
 * Cada projeto (uma subpasta) envia um JSON via fetch("../enviar-email.php").
 *
 * Campos esperados no JSON:
 *   _subject            assunto (opcional; se faltar, é montado com Atividade/Nome/Turma)
 *   Atividade           nome do jogo/projeto
 *   Linhas de Pesquisa  linhas do projeto (aparece no cabeçalho do e-mail)
 *   Nome, Turma         obrigatórios
 *   ...                 demais campos viram linhas da tabela
 * Campos que começam com "_" não aparecem na tabela.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

function responder(int $status, bool $ok, string $msg): void {
    http_response_code($status);
    echo json_encode(['success' => $ok ? 'true' : 'false', 'message' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, false, 'Use POST.');

// ---------- PHPMailer (pasta PHPMailer/ na raiz, ou Composer) ----------
if (is_file(__DIR__ . '/PHPMailer/src/PHPMailer.php')) {
    require __DIR__ . '/PHPMailer/src/Exception.php';
    require __DIR__ . '/PHPMailer/src/PHPMailer.php';
    require __DIR__ . '/PHPMailer/src/SMTP.php';
} elseif (is_file(__DIR__ . '/vendor/autoload.php')) {
    require __DIR__ . '/vendor/autoload.php';
} else {
    responder(500, false, 'PHPMailer não instalado no servidor.');
}

if (!is_file(__DIR__ . '/config.php')) responder(500, false, 'config.php não encontrado no servidor.');
$cfg = require __DIR__ . '/config.php';

// ---------- Limite simples: 1 envio a cada 30 s por IP ----------
$ip    = $_SERVER['REMOTE_ADDR'] ?? 'x';
$trava = sys_get_temp_dir() . '/geptec_mail_' . md5($ip);
if (is_file($trava) && time() - (int)@filemtime($trava) < 30) {
    responder(429, false, 'Aguarde alguns segundos antes de enviar de novo.');
}

// ---------- Leitura e validação ----------
$bruto = file_get_contents('php://input', false, null, 0, 200000);
$dados = json_decode($bruto ?: '', true);
if (!is_array($dados)) responder(400, false, 'Dados inválidos.');
if (!empty($dados['_honey'])) responder(200, true, 'OK'); // robô: finge sucesso

$nome  = trim((string)($dados['Nome']  ?? ''));
$turma = trim((string)($dados['Turma'] ?? ''));
if ($nome === '' || $turma === '') responder(422, false, 'Nome e turma são obrigatórios.');

$umaLinha  = fn($v, $max = 200) => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$v)), 0, $max);
$atividade = $umaLinha($dados['Atividade'] ?? 'Projeto GEPTEC', 120);
$linhasPq  = $umaLinha($dados['Linhas de Pesquisa'] ?? '', 400);
$assunto   = $umaLinha($dados['_subject'] ?? '') ?: "Autoavaliação – $atividade – " . $umaLinha($nome) . ' (' . $umaLinha($turma) . ')';

// ---------- Corpo do e-mail (tabela HTML) ----------
$esc = fn($v) => htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$linhas = '';
$n = 0;
foreach ($dados as $campo => $valor) {
    $campo = (string)$campo;
    if (str_starts_with($campo, '_') || is_array($valor) || $campo === 'Linhas de Pesquisa') continue;
    if (++$n > 80) break;
    $valor = mb_substr((string)$valor, 0, 20000);
    if (str_contains($valor, ' | ')) $valor = str_replace(' | ', "\n", $valor);
    $bg = $n % 2 ? '#f3f6fb' : '#ffffff';
    $linhas .= "<tr style='background:$bg'><th align='left' valign='top' style='padding:8px 10px;color:#0d3b66;width:42%'>"
             . $esc($campo) . "</th><td style='padding:8px 10px'>" . nl2br($esc($valor)) . '</td></tr>';
}
$cabLinhas = $linhasPq !== '' ? '<br>Linhas de Pesquisa: <b>' . $esc($linhasPq) . '</b>' : '';
$corpo = "<div style='font-family:Segoe UI,Arial,sans-serif;color:#10213a'>
  <h2 style='color:#0d3b66;margin:0 0 4px'>📝 " . $esc($atividade) . "</h2>
  <p style='margin:0 0 12px;color:#5d6e85'>GEPTEC · IFAL Campus Batalha$cabLinhas</p>
  <table cellspacing='0' style='border-collapse:collapse;border:1px solid #e3e9f2;font-size:14px;width:100%'>$linhas</table>
</div>";

// ---------- Envio ----------
$mail = new PHPMailer(true);
try {
    $mail->isSMTP();
    $mail->Host       = $cfg['SMTP_HOST'];
    $mail->Port       = (int)$cfg['SMTP_PORT'];
    $mail->SMTPAuth   = true;
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Username   = $cfg['SMTP_USER'];
    $mail->Password   = $cfg['SMTP_PASS'];
    $mail->CharSet    = 'UTF-8';

    $mail->setFrom($cfg['SMTP_USER'], $cfg['FROM_NAME']);
    $mail->addAddress($cfg['PARA_EMAIL'], $cfg['PARA_NOME']);
    $mail->Subject = $assunto;
    $mail->msgHTML($corpo);

    $mail->send();
    @touch($trava);
    responder(200, true, 'Enviado.');
} catch (Exception $e) {
    error_log('GEPTEC – erro PHPMailer: ' . $mail->ErrorInfo);
    responder(502, false, 'Falha ao enviar o e-mail.');
}
