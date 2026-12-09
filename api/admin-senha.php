<?php
/* O administrador define uma senha nova para um aluno (para quem não tem acesso ao próprio e-mail). */
require __DIR__ . '/_base.php';
exigirMetodo('POST');
exigirAdmin();
$d = entradaJson(5000);
$id = (int)($d['usuario_id'] ?? 0);
$senha = (string)($d['senha'] ?? '');
if (mb_strlen($senha) < 6) erro(422, 'A senha precisa ter pelo menos 6 caracteres.');
$st = db()->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ? AND admin = 0');
$st->execute([password_hash($senha, PASSWORD_DEFAULT), $id]);
if (!$st->rowCount()) erro(404, 'Aluno não encontrado.');
db()->prepare('DELETE FROM senha_tokens WHERE usuario_id = ?')->execute([$id]);
ok();
