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
    'instituicao'  => texto($d['instituicao'] ?? '', 160),   // usado só em "Outra instituição"
    'pais'         => texto($d['pais'] ?? '', 80),
    'email'        => mb_strtolower(texto($d['email'] ?? '', 160)),
];
$codigo = (int)($d['instituicao_codigo'] ?? 0);              // código e-MEC da lista fixa (0 = Outra)
$campus = texto($d['campus'] ?? '', 80);
$senha = (string)($d['senha'] ?? '');

$faltando = [];
if (mb_strlen($campos['nome']) < 5 || strpos($campos['nome'], ' ') === false) $faltando[] = 'nome completo (nome e sobrenome)';
if ($campos['idade'] < 5 || $campos['idade'] > 120) $faltando[] = 'idade válida';
foreach (['estado' => 'estado', 'escolaridade' => 'escolaridade', 'pais' => 'país'] as $k => $rot) {
    if ($campos[$k] === '') $faltando[] = $rot;
}
if ($codigo <= 0 && $campos['instituicao'] === '') $faltando[] = 'instituição';
if (!filter_var($campos['email'], FILTER_VALIDATE_EMAIL)) $faltando[] = 'e-mail válido';
if (mb_strlen($senha) < 6) $faltando[] = 'senha com pelo menos 6 caracteres';
if (empty($d['consentimento'])) $faltando[] = 'aceite do uso dos dados';
if ($faltando) erro(422, 'Preencha: ' . implode(', ', $faltando) . '.');

$pdo = db();

if ($codigo > 0) {
    $st = $pdo->prepare('SELECT codigo, sigla, nome, organizacao FROM instituicoes WHERE codigo = ?');
    $st->execute([$codigo]);
    $ies = $st->fetch();
    if (!$ies) erro(422, 'Instituição não encontrada na lista do MEC. Escolha de novo ou use "Outra instituição".');
    if ($campus === '' && in_array($ies['organizacao'], ['Instituto Federal', 'CEFET'], true)) erro(422, 'Preencha: campus.');
    $campos['instituicao'] = nomeInstituicao($ies, $campus);
} else {
    $codigo = null;
    if ($campus !== '') $campos['instituicao'] = mb_substr($campos['instituicao'] . ' – ' . $campus, 0, 160);
}

$st = $pdo->prepare('SELECT 1 FROM usuarios WHERE email = ?');
$st->execute([$campos['email']]);
if ($st->fetchColumn()) erro(409, 'Este e-mail já tem cadastro. Use "Entrar".');

$a = acessibilidadeDe($d); // opcional: necessidades, ajustes e (com consentimento) tipo de deficiência
$pdo->prepare('INSERT INTO usuarios (nome, idade, estado, escolaridade, instituicao, instituicao_codigo, campus, pais, email, senha_hash,
                                     acess_necessidades, acess_ajustes, pcd, pcd_consentimento, consentimento, ultimo_acesso)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())')
    ->execute([$campos['nome'], $campos['idade'], $campos['estado'], $campos['escolaridade'], $campos['instituicao'], $codigo, $campus,
               $campos['pais'], $campos['email'], password_hash($senha, PASSWORD_DEFAULT),
               $a['acess_necessidades'], $a['acess_ajustes'], $a['pcd'], $a['pcd_consentimento']]);

iniciarSessao();
session_regenerate_id(true);
$_SESSION['uid'] = (int)$pdo->lastInsertId();
ok(['usuario' => usuarioAtual()]);
