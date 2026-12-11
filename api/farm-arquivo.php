<?php
/*
 * Farm Atômico — imagens das questões criadas pelo professor (login obrigatório).
 *   GET  ?id=N                       → a imagem
 *   POST { dados: "data:image/...;base64,..." }  → { id }   (só professor; a imagem já chega reduzida pelo navegador)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_farm.php';

$u = exigirLogin();
$pdo = faDb();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    faExigirProfessor($pdo, $u);
    $in = entradaJson(1400000);
    if (!preg_match('~^data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$~', (string)($in['dados'] ?? ''), $m)) erro(422, 'Envie uma imagem PNG, JPEG ou WebP.');
    $bin = base64_decode($m[2], true);
    if ($bin === false || strlen($bin) > 900000) erro(422, 'Imagem grande demais (máximo de 900 KB).');
    $info = @getimagesizefromstring($bin);
    if (!$info || !in_array($info['mime'], ['image/png', 'image/jpeg', 'image/webp'], true)) erro(422, 'O arquivo não é uma imagem válida.');
    if (limiteEstourado('fa_img_' . $u['id'], 60, 60)) erro(429, 'Muitas imagens enviadas em pouco tempo.');
    $pdo->prepare('INSERT INTO farm_arquivos (autor_id, mime, dados) VALUES (?, ?, ?)')->execute([$u['id'], $info['mime'], $bin]);
    ok(['id' => (int)$pdo->lastInsertId()]);
}

$r = faQ($pdo, 'SELECT mime, dados FROM farm_arquivos WHERE id = ?', [(int)($_GET['id'] ?? 0)]);
if (!$r) erro(404, 'Imagem não encontrada.');
header_remove('Cache-Control');
header('Content-Type: ' . $r[0]['mime']);
header('Cache-Control: private, max-age=86400');
echo $r[0]['dados'];
