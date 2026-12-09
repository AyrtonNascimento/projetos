<?php
/*
 * Fotos da equipe do GEPTEC, guardadas no banco.
 *   GET  ?id=N → a imagem (público, cache longo: uma foto nova ganha outro id)
 *   POST → só admin: { imagem: "data:image/jpeg;base64,..." } (já reduzida no navegador) → { id, foto }
 */
require __DIR__ . '/_base.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $id = (int)($_GET['id'] ?? 0);
    $st = db()->prepare('SELECT mime, dados FROM site_fotos WHERE id = ?');
    $st->execute([$id]);
    $f = $st->fetch();
    if (!$f) { http_response_code(404); header('Content-Type: text/plain'); exit; }
    header('Content-Type: ' . $f['mime']);
    header('Cache-Control: public, max-age=31536000, immutable');
    header('Content-Length: ' . strlen($f['dados']));
    echo $f['dados'];
    exit;
}

exigirMetodo('POST');
exigirAdmin();
$in = entradaJson(1500000);
if (!preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', (string)($in['imagem'] ?? ''), $m)) erro(422, 'Imagem inválida.');
$bin = base64_decode($m[2], true);
if ($bin === false || strlen($bin) > 1000000) erro(422, 'Imagem grande demais (máx. 1 MB depois de reduzida).');
$info = @getimagesizefromstring($bin);
$mimes = ['image/jpeg', 'image/png', 'image/webp'];
if (!$info || !in_array($info['mime'], $mimes, true)) erro(422, 'O arquivo não é uma imagem JPG, PNG ou WebP.');

db()->prepare('INSERT INTO site_fotos (mime, dados) VALUES (?, ?)')->execute([$info['mime'], $bin]);
$id = (int)db()->lastInsertId();
ok(['id' => $id, 'foto' => '../api/geptec-foto.php?id=' . $id]);
