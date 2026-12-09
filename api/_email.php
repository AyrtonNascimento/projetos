<?php
/*
 * Envio do e-mail da autoavaliação com PHPMailer (SMTP Hostinger).
 * Usa ../PHPMailer/ e ../config.php (SMTP_*, FROM_NAME, PARA_EMAIL, PARA_NOME).
 */
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_email.php') { http_response_code(404); exit; }

use PHPMailer\PHPMailer\PHPMailer;

function configEmail(): ?array {
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $raiz = dirname(__DIR__);
    if (!is_file("$raiz/PHPMailer/src/PHPMailer.php") || !is_file("$raiz/config.php")) {
        error_log('GEPTEC – PHPMailer ou config.php ausente.');
        return null;
    }
    require_once "$raiz/PHPMailer/src/Exception.php";
    require_once "$raiz/PHPMailer/src/PHPMailer.php";
    require_once "$raiz/PHPMailer/src/SMTP.php";
    $cfg = require "$raiz/config.php";
    return $cfg;
}

/* Envia um e-mail HTML pelo SMTP configurado. */
function enviarEmail(string $para, string $nomePara, string $assunto, string $html, ?string $responderPara = null, string $nomeResponder = ''): bool {
    if (getenv('GEPTEC_SEM_EMAIL')) return true; // testes locais
    $cfg = configEmail();
    if (!$cfg) return false;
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
        $mail->addAddress($para, $nomePara);
        if ($responderPara && filter_var($responderPara, FILTER_VALIDATE_EMAIL)) $mail->addReplyTo($responderPara, $nomeResponder);
        $mail->Subject = $assunto;
        $mail->msgHTML($html);
        $mail->send();
        return true;
    } catch (\Throwable $e) {
        error_log('GEPTEC – erro PHPMailer: ' . $mail->ErrorInfo);
        return false;
    }
}

function enviarEmailAutoavaliacao(array $dados, array $usuario): bool {
    if (getenv('GEPTEC_SEM_EMAIL')) return true; // testes locais
    $cfg = configEmail();
    if (!$cfg) return false;

    $esc = function ($v) { return htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); };
    $atividade = texto($dados['Atividade'] ?? 'Projeto GEPTEC', 120);
    $linhasPq  = texto($dados['Linhas de Pesquisa'] ?? '', 400);
    $assunto   = texto($dados['_subject'] ?? '', 200)
        ?: "Autoavaliação – $atividade – " . texto($usuario['nome'], 120) . ' (' . texto($dados['Turma'] ?? '', 60) . ')';

    $perfil = [
        'E-mail do aluno' => $usuario['email'], 'Idade' => $usuario['idade'], 'Estado' => $usuario['estado'],
        'País' => $usuario['pais'], 'Escolaridade' => $usuario['escolaridade'], 'Instituição' => $usuario['instituicao'],
    ];
    $linhas = '';
    $n = 0;
    foreach (($dados + $perfil) as $campo => $valor) {
        $campo = (string)$campo;
        if ($campo === '' || $campo[0] === '_' || is_array($valor) || $campo === 'Linhas de Pesquisa') continue;
        if (++$n > 90) break;
        $valor = mb_substr((string)$valor, 0, 20000);
        if (strpos($valor, ' | ') !== false) $valor = str_replace(' | ', "\n", $valor);
        $bg = $n % 2 ? '#f3f6fb' : '#ffffff';
        $linhas .= "<tr style='background:$bg'><th align='left' valign='top' style='padding:8px 10px;color:#0d3b66;width:38%'>"
                 . $esc($campo) . "</th><td style='padding:8px 10px'>" . nl2br($esc($valor)) . '</td></tr>';
    }
    $cab = $linhasPq !== '' ? '<br>Linhas de Pesquisa: <b>' . $esc($linhasPq) . '</b>' : '';
    $corpo = "<div style='font-family:Segoe UI,Arial,sans-serif;color:#10213a'>
      <h2 style='color:#0d3b66;margin:0 0 4px'>📝 " . $esc($atividade) . "</h2>
      <p style='margin:0 0 12px;color:#5d6e85'>GEPTEC · IFAL Campus Batalha$cab</p>
      <table cellspacing='0' style='border-collapse:collapse;border:1px solid #e3e9f2;font-size:14px;width:100%'>$linhas</table>
      <p style='color:#5d6e85;font-size:12px'>Os resultados de todos os alunos ficam no painel do administrador (admin/).</p>
    </div>";

    return enviarEmail($cfg['PARA_EMAIL'], $cfg['PARA_NOME'], $assunto, $corpo, $usuario['email'], $usuario['nome']);
}
