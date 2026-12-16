<?php
/*
 * LABQUIM · edições do acervo feitas pelo administrador (textos e imagens de cada material).
 *   GET  → público: { materiais: { <id>: { campo: valor, ... } }, novos: [ {id, marcador, nome, ...} ], atualizado_em }
 *   POST → só admin: { materiais: {...}, novos: [...] }  (tudo de uma vez)  ou  { restaurar: true }
 *   materiais = campos editados dos materiais do acervo.js · novos = materiais criados pelo administrador
 *   (cada um com um número de marcador fixo para o cartão de RA; excluído fica { id, marcador, removido: true }).
 * As fotos novas são enviadas antes para api/geptec-foto.php (mesma tabela site_fotos).
 */
require __DIR__ . '/_base.php';
const CHAVE = 'labquim';
const CAMPOS_TXT = ['nome' => 120, 'categoria' => 40, 'resumo' => 300, 'descricao' => 1500, 'funcao' => 600,
                    'aquece' => 40, 'graduacao' => 40, 'precisao' => 40, 'curiosidade' => 800, 'modelo3d' => 20];
const MODELOS_3D = ['auto', 'original', 'revolucao', 'recorte', 'placa'];   // ou 'estudio:N' = cena do Estúdio 3D (api/estudio3d.php)
const CAMPOS_LISTA = ['caracteristicas', 'cuidados'];
const CAMPOS_IMG = ['imagem', 'img2d'];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $l = conteudoSite(CHAVE);
    header('Cache-Control: no-cache');
    $d = $l ? json_decode($l['dados'], true) : null;
    ok(['materiais' => (object)($d['materiais'] ?? []), 'novos' => array_values($d['novos'] ?? []), 'atualizado_em' => $l['atualizado_em'] ?? null]);
}

exigirMetodo('POST');
$adm = exigirAdmin();
$in = entradaJson(2000000);

if (($in['restaurar'] ?? false) === true) {
    db()->prepare('DELETE FROM site_conteudo WHERE chave = ?')->execute([CHAVE]);
    conteudoMudou(CHAVE);
    ok(['materiais' => (object)[], 'novos' => []]);
}

$mapa = is_array($in['materiais'] ?? null) ? $in['materiais'] : erro(422, 'Dados ausentes.');
if (count($mapa) > 300) erro(422, 'Materiais demais.');
// imagens: arquivo da pasta do LABQUIM ou foto enviada para o banco
function img_ok(string $v): string {
    return preg_match('#^(modelos/)?[\w .()-]{1,80}\.(jpe?g|png|webp|gif)$#iu', $v) && !str_contains($v, '..')
        || preg_match('#^\.\./api/geptec-foto\.php\?id=\d{1,9}$#', $v) ? $v : '';
}
function campos(array $m): array {
    $e = [];
    foreach (CAMPOS_TXT as $c => $max) if (isset($m[$c]) && is_string($m[$c]) && ($t = texto($m[$c], $max)) !== '') $e[$c] = $t;
    foreach (CAMPOS_LISTA as $c) if (isset($m[$c]) && is_array($m[$c])) {
        $l = array_values(array_filter(array_map(fn($x) => texto((string)$x, 300), array_slice($m[$c], 0, 12)), fn($x) => $x !== ''));
        if ($l) $e[$c] = $l;
    }
    if (isset($e['modelo3d']) && !in_array($e['modelo3d'], MODELOS_3D, true) && !preg_match('/^estudio:\d{1,9}$/', $e['modelo3d'])) unset($e['modelo3d']);
    foreach (CAMPOS_IMG as $c) if (isset($m[$c]) && is_string($m[$c]) && ($v = img_ok(trim($m[$c]))) !== '') $e[$c] = $v;
    return $e;
}
$saida = [];
foreach ($mapa as $id => $m) {
    if (!preg_match('/^[a-z0-9-]{1,40}$/', (string)$id) || !is_array($m)) continue;
    if ($e = campos($m)) $saida[$id] = $e;
}
$novos = []; $usados = [];
foreach (array_slice(is_array($in['novos'] ?? null) ? $in['novos'] : [], 0, 190) as $n) {
    if (!is_array($n)) continue;
    $id = (string)($n['id'] ?? ''); $mk = (int)($n['marcador'] ?? -1);
    if (!preg_match('/^[a-z0-9-]{1,40}$/', $id) || isset($usados[$id]) || $mk < 56 || $mk > 249) continue;
    $usados[$id] = true;
    if (($n['removido'] ?? false) === true) { $novos[] = ['id' => $id, 'marcador' => $mk, 'removido' => true]; continue; }
    $e = campos($n);
    if (($e['nome'] ?? '') === '') continue;
    $alt = (int)($n['altura_cm'] ?? 0);
    $novos[] = ['id' => $id, 'marcador' => $mk] + $e + ($alt >= 1 && $alt <= 300 ? ['altura_cm' => $alt] : []);
}
$json = json_encode(['materiais' => (object)$saida, 'novos' => $novos], JSON_UNESCAPED_UNICODE);
db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')
    ->execute([CHAVE, $json, (int)$adm['id']]);
conteudoMudou(CHAVE);
ok(['materiais' => (object)$saida, 'novos' => $novos]);
