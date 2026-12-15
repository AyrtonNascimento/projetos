<?php
/*
 * LABQUIM · edições do acervo feitas pelo administrador (textos e imagens de cada material).
 *   GET  → público: { materiais: { <id>: { campo: valor, ... } }, atualizado_em }  ({} = acervo original do acervo.js)
 *   POST → só admin: { materiais: {...} }  (o mapa inteiro, só com os campos que mudaram)  ou  { restaurar: true }
 * As fotos novas são enviadas antes para api/geptec-foto.php (mesma tabela site_fotos).
 */
require __DIR__ . '/_base.php';
const CHAVE = 'labquim';
const CAMPOS_TXT = ['nome' => 120, 'categoria' => 40, 'resumo' => 300, 'descricao' => 1500, 'funcao' => 600,
                    'aquece' => 40, 'graduacao' => 40, 'precisao' => 40, 'curiosidade' => 800];
const CAMPOS_LISTA = ['caracteristicas', 'cuidados'];
const CAMPOS_IMG = ['imagem', 'img2d'];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $st = db()->prepare('SELECT dados, atualizado_em FROM site_conteudo WHERE chave = ?');
    $st->execute([CHAVE]);
    $l = $st->fetch();
    header('Cache-Control: no-cache');
    $d = $l ? json_decode($l['dados'], true) : null;
    ok(['materiais' => (object)($d['materiais'] ?? []), 'atualizado_em' => $l['atualizado_em'] ?? null]);
}

exigirMetodo('POST');
$adm = exigirAdmin();
$in = entradaJson(2000000);

if (($in['restaurar'] ?? false) === true) {
    db()->prepare('DELETE FROM site_conteudo WHERE chave = ?')->execute([CHAVE]);
    ok(['materiais' => (object)[]]);
}

$mapa = is_array($in['materiais'] ?? null) ? $in['materiais'] : erro(422, 'Dados ausentes.');
if (count($mapa) > 300) erro(422, 'Materiais demais.');
// imagens: arquivo da pasta do LABQUIM ou foto enviada para o banco
function img_ok(string $v): string {
    return preg_match('#^(modelos/)?[\w .()-]{1,80}\.(jpe?g|png|webp|gif)$#iu', $v) && !str_contains($v, '..')
        || preg_match('#^\.\./api/geptec-foto\.php\?id=\d{1,9}$#', $v) ? $v : '';
}
$saida = [];
foreach ($mapa as $id => $m) {
    if (!preg_match('/^[a-z0-9-]{1,40}$/', (string)$id) || !is_array($m)) continue;
    $e = [];
    foreach (CAMPOS_TXT as $c => $max) if (isset($m[$c]) && is_string($m[$c]) && ($t = texto($m[$c], $max)) !== '') $e[$c] = $t;
    foreach (CAMPOS_LISTA as $c) if (isset($m[$c]) && is_array($m[$c])) {
        $l = array_values(array_filter(array_map(fn($x) => texto((string)$x, 300), array_slice($m[$c], 0, 12)), fn($x) => $x !== ''));
        if ($l) $e[$c] = $l;
    }
    foreach (CAMPOS_IMG as $c) if (isset($m[$c]) && is_string($m[$c]) && ($v = img_ok(trim($m[$c]))) !== '') $e[$c] = $v;
    if ($e) $saida[$id] = $e;
}
$json = json_encode(['materiais' => (object)$saida], JSON_UNESCAPED_UNICODE);
db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')
    ->execute([CHAVE, $json, (int)$adm['id']]);
ok(['materiais' => (object)$saida]);
