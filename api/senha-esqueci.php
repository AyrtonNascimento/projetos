<?php
/*
 * "Esqueci minha senha": envia ao e-mail do aluno um link válido por 1 hora.
 * Sempre responde a mesma mensagem, exista ou não a conta (não revela quem tem cadastro).
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_email.php';
exigirMetodo('POST');
$d = entradaJson(5000);
$email = mb_strtolower(texto($d['email'] ?? '', 160));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro(422, 'Informe um e-mail válido.');

$resposta = 'Se este e-mail tiver cadastro, enviamos um link para criar uma nova senha. Confira a caixa de entrada e o spam. O link vale por 1 hora.';
$pdo = db();
if (limiteEstourado('ri' . ipCliente(), 8, 60)) erro(429, 'Muitos pedidos. Aguarde 1 hora e tente de novo.');
if (limiteEstourado('re' . $email, 3, 60)) ok(['message' => $resposta]);

$st = $pdo->prepare('SELECT id, nome, email FROM usuarios WHERE email = ?');
$st->execute([$email]);
$u = $st->fetch();
if ($u) {
    $token = bin2hex(random_bytes(32));
    $pdo->prepare('DELETE FROM senha_tokens WHERE usuario_id = ? AND (usado_em IS NOT NULL OR expira_em < NOW())')->execute([$u['id']]);
    $pdo->prepare('INSERT INTO senha_tokens (usuario_id, token_hash, expira_em) VALUES (?, ?, NOW() + INTERVAL 1 HOUR)')
        ->execute([$u['id'], hash('sha256', $token)]);

    $volta = texto($d['volta'] ?? '', 500);
    $link = urlSite() . '/redefinir-senha.html?t=' . $token . ($volta !== '' ? '&volta=' . rawurlencode($volta) : '');
    $esc = function ($v) { return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8'); };
    $primeiro = explode(' ', $u['nome'])[0];
    $html = "<div style='font-family:Segoe UI,Arial,sans-serif;color:#10213a;max-width:520px'>
      <h2 style='color:#0d3b66'>🔑 Criar uma nova senha</h2>
      <p>Olá, " . $esc($primeiro) . "! Recebemos um pedido para criar uma nova senha na sua conta dos jogos do GEPTEC · IFAL Campus Batalha.</p>
      <p style='margin:22px 0'><a href='" . $esc($link) . "' style='background:#1f8a3b;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px'>Criar nova senha</a></p>
      <p style='font-size:13px;color:#5d6e85'>O link vale por <b>1 hora</b> e só pode ser usado uma vez. Se você não pediu, ignore este e-mail: sua senha continua a mesma.</p>
      <p style='font-size:12px;color:#8a97a8;word-break:break-all'>Se o botão não funcionar, copie este endereço no navegador:<br>" . $esc($link) . "</p>
    </div>";
    if (!enviarEmail($u['email'], $u['nome'], 'Criar nova senha – Jogos GEPTEC', $html)) {
        erro(502, 'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos ou peça ao professor uma senha nova.');
    }
    if (getenv('GEPTEC_SEM_EMAIL')) error_log('GEPTEC teste – link: ' . $link);
}
ok(['message' => $resposta]);
