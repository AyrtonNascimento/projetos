<?php
/*
 * Escolha das logos dos aplicativos (painel admin/logos.html).
 *   GET  → público: { escolhas: { pasta: { modelo, em } }, atualizado_em }
 *   POST → só admin: { escolhas: { pasta: modelo(1–5) } }
 * As pastas válidas vêm de admin/logos/modelos.json (o mesmo arquivo que o painel mostra).
 */
require __DIR__ . '/_base.php';
const CHAVE = 'logos_escolha';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $l = conteudoSite(CHAVE);
    header('Cache-Control: no-cache');
    ok(['escolhas' => $l ? (object)json_decode($l['dados'], true) : (object)[], 'atualizado_em' => $l['atualizado_em'] ?? null]);
}

exigirMetodo('POST');
$adm = exigirAdmin();
$in = entradaJson(20000);

$cat = json_decode((string)@file_get_contents(__DIR__ . '/../admin/logos/modelos.json'), true);
$validas = [];
foreach (($cat['apps'] ?? []) as $a) $validas[(string)$a['pasta']] = count($a['modelos'] ?? []);
if (!$validas) erro(500, 'Lista de aplicativos não encontrada.');

$atual = conteudoSite(CHAVE);
$dados = $atual ? (json_decode($atual['dados'], true) ?: []) : [];
$novas = is_array($in['escolhas'] ?? null) ? $in['escolhas'] : [];
if (!$novas) erro(400, 'Nenhuma escolha enviada.');
$agora = (new DateTime('now', new DateTimeZone('America/Sao_Paulo')))->format('Y-m-d H:i:s');
$mudou = 0;
foreach ($novas as $pasta => $m) {
    $pasta = (string)$pasta; $m = (int)$m;
    if (!isset($validas[$pasta])) erro(400, 'Aplicativo desconhecido: ' . mb_substr($pasta, 0, 40));
    if ($m < 1 || $m > $validas[$pasta]) erro(400, 'Modelo inválido para ' . $pasta . '.');
    if (($dados[$pasta]['modelo'] ?? 0) !== $m) { $dados[$pasta] = ['modelo' => $m, 'em' => $agora]; $mudou++; }
}

db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')
    ->execute([CHAVE, json_encode($dados, JSON_UNESCAPED_UNICODE), $adm['id']]);
conteudoMudou(CHAVE);
ok(['mudou' => $mudou, 'escolhas' => (object)$dados]);
