<?php
/*
 * Recebe a autoavaliação do aluno logado: grava no banco (para o painel do
 * administrador) e envia o e-mail ao professor.
 *
 * JSON: { dados: {campo: valor, ...}  (tabela do e-mail),
 *         estrutura: { atividade, turma, linhas, itens:[{item,nota}], humor, dificil, aprendi,
 *                      stats:[[rótulo,valor]], respostas:[texto] } }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_email.php';
exigirMetodo('POST');
$u = exigirLogin();
$in = entradaJson(400000);
$dados = is_array($in['dados'] ?? null) ? $in['dados'] : [];
$e     = is_array($in['estrutura'] ?? null) ? $in['estrutura'] : [];

$atividade = texto($e['atividade'] ?? ($dados['Atividade'] ?? ''), 120);
if ($atividade === '') erro(422, 'Atividade não informada.');
$turma = texto($e['turma'] ?? ($dados['Turma'] ?? ''), 60);
if ($turma === '') erro(422, 'Informe a turma.');

// itens (notas de 1 a 5)
$itens = [];
foreach ((array)($e['itens'] ?? []) as $it) {
    if (!is_array($it)) continue;
    $nota = (int)($it['nota'] ?? 0);
    if ($nota < 1 || $nota > 5) erro(422, 'Marque uma nota de 1 a 5 em todos os itens.');
    $itens[] = ['item' => texto($it['item'] ?? '', 300), 'nota' => $nota];
    if (count($itens) >= 40) break;
}
if (!$itens) erro(422, 'Autoavaliação sem itens.');
$media = round(array_sum(array_column($itens, 'nota')) / count($itens), 1);

$stats = [];
foreach ((array)($e['stats'] ?? []) as $par) {
    if (is_array($par) && count($par) >= 2) $stats[] = [texto($par[0], 80), texto($par[1], 200)];
    if (count($stats) >= 40) break;
}
$respostas = [];
foreach ((array)($e['respostas'] ?? []) as $r) {
    if (is_scalar($r) && ($t = texto($r, 600)) !== '') $respostas[] = $t;
    if (count($respostas) >= 300) break;
}
// a tabela do e-mail: só valores simples
$dadosLimpos = [];
foreach ($dados as $k => $v) {
    if (is_scalar($v) && count($dadosLimpos) < 90) $dadosLimpos[texto($k, 300)] = mb_substr((string)$v, 0, 20000);
}
$dadosLimpos['Nome'] = $u['nome']; // o nome vem da conta, não do formulário

$pdo = db();
$st = $pdo->prepare("SELECT COUNT(*) FROM autoavaliacoes WHERE usuario_id = ? AND criado_em > NOW() - INTERVAL 20 SECOND");
$st->execute([$u['id']]);
if ((int)$st->fetchColumn() > 0) erro(429, 'Você acabou de enviar. Aguarde alguns segundos.');

$pdo->prepare('INSERT INTO autoavaliacoes (usuario_id, atividade, turma, media, humor, dificil, aprendi, itens, stats, respostas, linhas, dados, ajustes)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    ->execute([
        $u['id'], $atividade, $turma, $media,
        texto($e['humor'] ?? '', 40),
        mb_substr(trim((string)($e['dificil'] ?? '')), 0, 2000),
        mb_substr(trim((string)($e['aprendi'] ?? '')), 0, 2000),
        json_encode($itens, JSON_UNESCAPED_UNICODE),
        json_encode($stats, JSON_UNESCAPED_UNICODE),
        json_encode($respostas, JSON_UNESCAPED_UNICODE),
        texto($e['linhas'] ?? ($dados['Linhas de Pesquisa'] ?? ''), 400),
        json_encode($dadosLimpos, JSON_UNESCAPED_UNICODE),
        implode(',', $u['acessibilidade']['ajustes'] ?? []), // adaptações com que o aluno jogou (para a pesquisa)
    ]);
$id = (int)$pdo->lastInsertId();

$emailOk = enviarEmailAutoavaliacao($dadosLimpos, $u);
ok(['id' => $id, 'email' => $emailOk ? 'enviado' : 'falhou']);
