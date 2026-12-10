<?php
/*
 * APROVAÊ — entrega imagens guardadas no banco, conferindo a permissão:
 *   GET api/imagem.php?b=questoes&c=<questao_id>/<arquivo>   → quem pode ver a questão, ou qualquer usuário logado se ela está publicada
 *   GET api/imagem.php?b=importacoes&c=<importacao_id>/pN.png → só administração
 */
declare(strict_types=1);

require __DIR__ . '/_base.php';
require __DIR__ . '/_questoes.php';

function semImagem(int $status): void { http_response_code($status); header('Content-Type: text/plain; charset=utf-8'); echo $status === 404 ? 'Imagem não encontrada.' : 'Acesso negado.'; exit; }

try {
    $balde = (string)($_GET['b'] ?? '');
    $caminho = (string)($_GET['c'] ?? '');
    if (!preg_match('#^([0-9a-f-]{36})/[A-Za-z0-9._-]{1,120}$#', $caminho, $m) || !ehUuid($m[1])) semImagem(404);
    $u = usuarioAtual();
    if (!$u || !$u['ativo']) semImagem(403);
    if ($balde === 'questoes') {
        $q = questaoBasica($m[1]);
        if (!$q || !(publicada($q) || podeVer($u, $q))) semImagem(404);
    } elseif ($balde === 'importacoes') {
        if (!ehAdmin($u)) semImagem(403);
    } else {
        semImagem(404);
    }
    $a = linha('SELECT mime, tamanho, dados, criado_em FROM aprovae_arquivos WHERE balde = ? AND caminho = ?', [$balde, $caminho]);
    if (!$a) semImagem(404);
    $etag = '"' . md5($balde . $caminho . $a['criado_em'] . $a['tamanho']) . '"';
    header_remove('Cache-Control');
    header('Cache-Control: private, max-age=3600');
    header('ETag: ' . $etag);
    // SVG aberto direto no navegador não pode rodar script nenhum
    header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
    if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }
    header('Content-Type: ' . $a['mime']);
    header('Content-Length: ' . strlen($a['dados']));
    echo $a['dados'];
} catch (Throwable $e) {
    error_log('APROVAÊ – erro ao entregar imagem: ' . $e->getMessage());
    semImagem(404);
}
