<?php
/*
 * Progresso do aluno logado em cada jogo.
 *   GET  ?jogo=roleta            → { dados: {...} | null, atualizado_em }
 *   POST { jogo, dados: {...} }  → salva (substitui)
 */
require __DIR__ . '/_base.php';
$u = exigirLogin();
$pdo = db();

function nomeJogo($v): string {
    $j = (string)$v;
    if (!preg_match('/^[a-z0-9_-]{1,40}$/', $j)) erro(422, 'Jogo inválido.');
    return $j;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $jogo = nomeJogo($_GET['jogo'] ?? '');
    $st = $pdo->prepare("SELECT dados, DATE_FORMAT(atualizado_em, '%Y-%m-%d %H:%i:%s') atualizado_em FROM progresso WHERE usuario_id = ? AND jogo = ?");
    $st->execute([$u['id'], $jogo]);
    $r = $st->fetch();
    ok(['dados' => $r ? json_decode($r['dados'], true) : null, 'atualizado_em' => $r['atualizado_em'] ?? null]);
}

exigirMetodo('POST');
$in = entradaJson(600000);
$jogo = nomeJogo($in['jogo'] ?? '');
if (!is_array($in['dados'] ?? null)) erro(422, 'Progresso inválido.');
$json = json_encode($in['dados'], JSON_UNESCAPED_UNICODE);
if ($json === false || strlen($json) > 500000) erro(413, 'Progresso grande demais.');

$pdo->prepare('INSERT INTO progresso (usuario_id, jogo, dados) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_em = NOW()')
    ->execute([$u['id'], $jogo, $json]);
ok();
