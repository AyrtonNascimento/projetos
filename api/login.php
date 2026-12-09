<?php
/* Entrar com e-mail e senha. Limite: 10 tentativas erradas por IP a cada 15 minutos. */
require __DIR__ . '/_base.php';
exigirMetodo('POST');
$d = entradaJson(5000);
$email = mb_strtolower(texto($d['email'] ?? '', 160));
$senha = (string)($d['senha'] ?? '');
if ($email === '' || $senha === '') erro(422, 'Informe e-mail e senha.');

$pdo = db();
$ip = ipCliente();
$pdo->exec("DELETE FROM tentativas_login WHERE quando < NOW() - INTERVAL 1 DAY");
$st = $pdo->prepare("SELECT COUNT(*) FROM tentativas_login WHERE ip = ? AND quando > NOW() - INTERVAL 15 MINUTE");
$st->execute([$ip]);
if ((int)$st->fetchColumn() >= 10) erro(429, 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');

$st = $pdo->prepare('SELECT id, senha_hash FROM usuarios WHERE email = ?');
$st->execute([$email]);
$u = $st->fetch();
if (!$u || !password_verify($senha, $u['senha_hash'])) {
    $pdo->prepare('INSERT INTO tentativas_login (ip) VALUES (?)')->execute([$ip]);
    erro(401, 'E-mail ou senha incorretos.');
}
if (password_needs_rehash($u['senha_hash'], PASSWORD_DEFAULT)) {
    $pdo->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?')->execute([password_hash($senha, PASSWORD_DEFAULT), $u['id']]);
}
$pdo->prepare('UPDATE usuarios SET ultimo_acesso = NOW() WHERE id = ?')->execute([$u['id']]);
$pdo->prepare('DELETE FROM tentativas_login WHERE ip = ?')->execute([$ip]);

iniciarSessao();
session_regenerate_id(true);
$_SESSION['uid'] = (int)$u['id'];
ok(['usuario' => usuarioAtual()]);
