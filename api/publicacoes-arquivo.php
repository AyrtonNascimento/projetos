<?php
/*
 * Entrega um arquivo das publicações: ?id=N  (&baixar=1 força o download)
 * Público: arquivo liberado (ou capa) de item publicado. O resto só para quem pode editar o item.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_publicacoes.php';

$f = pubUm('SELECT f.*, i.status, i.capa_id, i.criado_por FROM pub_arquivos f JOIN pub_itens i ON i.id = f.item_id WHERE f.id = ?', [(int)($_GET['id'] ?? 0)]);
if (!$f) erro(404, 'Arquivo não encontrado.');
$publico = $f['status'] === 'publicado' && ($f['publico'] || (int)$f['capa_id'] === (int)$f['id']);
if (!$publico) {
    $u = usuarioAtual(); $p = pubPerfil($u);
    if (!$u || !(pubAprova($p) || (pubCria($p) && pubDono(['id' => $f['item_id'], 'criado_por' => $f['criado_por']], $u)))) erro(404, 'Arquivo não encontrado.');
}
session_write_close();

$tam = (int)$f['tamanho']; $ini = 0; $fim = $tam - 1;
$etag = '"pub' . $f['id'] . '-' . $tam . '"';
header_remove('Cache-Control'); header_remove('Pragma'); header_remove('Expires');
header('Content-Type: ' . $f['mime']);
header('Cache-Control: ' . ($publico ? 'public, max-age=3600' : 'private, no-store'));
header('ETag: ' . $etag);
header('Accept-Ranges: bytes');
// nada que venha de um arquivo enviado pode rodar código no endereço do site
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; frame-ancestors 'self'");
$ver = !empty($_GET['baixar']) ? 'attachment' : (preg_match('#^(image|audio|video)/|^application/pdf$#', $f['mime']) ? 'inline' : 'attachment');
header('Content-Disposition: ' . $ver . '; filename="' . preg_replace('/[^\w.-]/', '_', $f['nome']) . '"');
if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }
if (preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'] ?? '', $m) && ($m[1] !== '' || $m[2] !== '')) {
    if ($m[1] === '') $ini = max(0, $tam - (int)$m[2]);
    else { $ini = (int)$m[1]; if ($m[2] !== '') $fim = min($fim, (int)$m[2]); }
    if ($ini > $fim) { http_response_code(416); header("Content-Range: bytes */$tam"); exit; }
    http_response_code(206); header("Content-Range: bytes $ini-$fim/$tam");
}
header('Content-Length: ' . ($fim - $ini + 1));
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'HEAD') exit;
while (ob_get_level()) ob_end_clean();
$st = pub()->prepare('SELECT dados FROM pub_arquivo_partes WHERE arquivo_id = ? AND n = ?');
for ($k = intdiv($ini, PUB_PARTE); $k * PUB_PARTE <= $fim; $k++) {
    $st->execute([$f['id'], $k]); $b = (string)$st->fetchColumn(); $st->closeCursor();
    $de = max(0, $ini - $k * PUB_PARTE);
    echo substr($b, $de, min(PUB_PARTE, $fim - $k * PUB_PARTE + 1) - $de);
    flush();
    if (connection_aborted()) break;
}
