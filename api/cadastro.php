<?php
/* Cria a conta do aluno e já deixa logado. */
require __DIR__ . '/_base.php';
exigirMetodo('POST');
$d = entradaJson(20000);

$campos = [
    'nome'         => texto($d['nome'] ?? '', 120),
    'idade'        => (int)($d['idade'] ?? 0),
    'estado'       => texto($d['estado'] ?? '', 60),
    'escolaridade' => texto($d['escolaridade'] ?? '', 80),
    'instituicao'  => texto($d['instituicao'] ?? '', 160),
    'pais'         => texto($d['pais'] ?? '', 80),
    'email'        => mb_strtolower(texto($d['email'] ?? '', 160)),
];
$senha = (string)($d['senha'] ?? '');

$faltando = [];
if (mb_strlen($campos['nome']) < 5 || strpos($campos['nome'], ' ') === false) $faltando[] = 'nome completo (nome e sobrenome)';
if ($campos['idade'] < 5 || $campos['idade'] > 120) $faltando[] = 'idade válida';
foreach (['estado' => 'estado', 'escolaridade' => 'escolaridade', 'instituicao' => 'instituição', 'pais' => 'país'] as $k => $rot) {
    if ($campos[$k] === '') $faltando[] = $rot;
}
if (!filter_var($campos['email'], FILTER_VALIDATE_EMAIL)) $faltando[] = 'e-mail válido';
if (mb_strlen($senha) < 6) $faltando[] = 'senha com pelo menos 6 caracteres';
if (empty($d['consentimento'])) $faltando[] = 'aceite do uso dos dados';
if ($faltando) erro(422, 'Preencha: ' . implode(', ', $faltando) . '.');

$pdo = db();
$st = $pdo->prepare('SELECT 1 FROM usuarios WHERE email = ?');
$st->execute([$campos['email']]);
if ($st->fetchColumn()) erro(409, 'Este e-mail já tem cadastro. Use "Entrar".');

$pdo->prepare('INSERT INTO usuarios (nome, idade, estado, escolaridade, instituicao, pais, email, senha_hash, consentimento, ultimo_acesso)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())')
    ->execute([$campos['nome'], $campos['idade'], $campos['estado'], $campos['escolaridade'], $campos['instituicao'],
               $campos['pais'], $campos['email'], password_hash($senha, PASSWORD_DEFAULT)]);

iniciarSessao();
session_regenerate_id(true);
$_SESSION['uid'] = (int)$pdo->lastInsertId();
ok(['usuario' => usuarioAtual()]);
