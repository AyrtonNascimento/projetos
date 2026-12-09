<?php
/* Grava a nova senha a partir do link enviado por e-mail. */
require __DIR__ . '/_base.php';
exigirMetodo('POST');
$d = entradaJson(5000);
$token = (string)($d['token'] ?? '');
$senha = (string)($d['senha'] ?? '');
if (!preg_match('/^[a-f0-9]{64}$/', $token)) erro(422, 'Link inválido. Peça um novo em "Esqueci minha senha".');
if (mb_strlen($senha) < 6) erro(422, 'A nova senha precisa ter pelo menos 6 caracteres.');

$pdo = db();
if (limiteEstourado('rt' . ipCliente(), 20, 60)) erro(429, 'Muitas tentativas. Aguarde e tente de novo.');
$st = $pdo->prepare('SELECT t.id, t.usuario_id, u.email FROM senha_tokens t JOIN usuarios u ON u.id = t.usuario_id
                     WHERE t.token_hash = ? AND t.usado_em IS NULL AND t.expira_em > NOW()');
$st->execute([hash('sha256', $token)]);
$t = $st->fetch();
if (!$t) erro(410, 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".');

$pdo->beginTransaction();
$pdo->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?')->execute([password_hash($senha, PASSWORD_DEFAULT), $t['usuario_id']]);
$pdo->prepare('UPDATE senha_tokens SET usado_em = NOW() WHERE id = ?')->execute([$t['id']]);
$pdo->prepare('DELETE FROM senha_tokens WHERE usuario_id = ? AND id <> ?')->execute([$t['usuario_id'], $t['id']]);
$pdo->commit();
ok(['email' => $t['email']]);
