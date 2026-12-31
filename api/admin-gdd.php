<?php
/*
 * GDDs (Game Design Documents) do GEPTEC — só para o administrador.
 *   GET  ?p=geral (padrão) → GDD geral do ecossistema (_gdd.html)
 *   GET  ?p=<jogo>         → GDD do jogo (_gdd-<jogo>.html, gerado por _gdd_gerar.mjs)
 *        Se o administrador editou o texto na página, a versão editada (tabela site_conteudo,
 *        chave "gdd-<p>") vem no lugar do arquivo.
 *   POST { p, html }            → grava a versão editada (a anterior fica em "gddant-<p>")
 *        Guarda também a impressão (md5) do arquivo original daquele momento: se o arquivo for
 *        atualizado depois (o GDD acompanha cada mudança nos jogos), o GET avisa com original_mudou.
 *   POST { p, desfazer: true }  → volta para a versão salva antes da última
 *   POST { p, restaurar: true } → apaga a edição e volta ao arquivo original
 * Os arquivos começam com "_": o .htaccess desta pasta bloqueia o acesso direto.
 */
require __DIR__ . '/_base.php';
$adm = exigirAdmin();
const GDDS = ['geral' => '_gdd.html', 'roleta' => '_gdd-roleta.html', 'labquim' => '_gdd-labquim.html',
  'auraorganica' => '_gdd-auraorganica.html', 'geomol' => '_gdd-geomol.html', 'dadospauling' => '_gdd-dadospauling.html', 'domino' => '_gdd-domino.html', 'hidrocarbonetos' => '_gdd-hidrocarbonetos.html',
  'farm' => '_gdd-farm.html', 'nucleo' => '_gdd-nucleo.html', 'probabilidade' => '_gdd-probabilidade.html', 'organica' => '_gdd-organica.html', 'separalab' => '_gdd-separalab.html',
  'nitrogenadas_roletas' => '_gdd-nitrogenadas_roletas.html', 'dados_oxigenadas' => '_gdd-dados_oxigenadas.html', 'dados_nitrogenadas' => '_gdd-dados_nitrogenadas.html', 'placas_oxigenadas' => '_gdd-placas_oxigenadas.html', 'roletas_nox' => '_gdd-roletas_nox.html', 'roletas_pauling' => '_gdd-roletas_pauling.html', 'dominox' => '_gdd-dominox.html', 'baralho_nox' => '_gdd-baralho_nox.html', 'oxicartas' => '_gdd-oxicartas.html', 'oxinomes' => '_gdd-oxinomes.html', 'azonomes' => '_gdd-azonomes.html', 'azocartas' => '_gdd-azocartas.html', 'ludo_ligacoes' => '_gdd-ludo_ligacoes.html', 'radiolab' => '_gdd-radiolab.html',
  'aprovae' => '_gdd-aprovae.html', 'valida' => '_gdd-valida.html', 'publicacoes' => '_gdd-publicacoes.html', 'estudio3d' => '_gdd-estudio3d.html'];

function gdd_ler(string $chave): ?array {
    $st = db()->prepare('SELECT dados, atualizado_em FROM site_conteudo WHERE chave = ?');
    $st->execute([$chave]);
    $l = $st->fetch();
    if (!$l) return null;
    $d = json_decode($l['dados'], true);
    return is_array($d) && isset($d['html']) ? ['html' => (string)$d['html'], 'em' => $l['atualizado_em'], 'base' => (string)($d['base'] ?? '')] : null;
}
function gdd_gravar(string $chave, string $html, int $por, string $base = ''): void {
    db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
                   ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por), atualizado_em = NOW()')
        ->execute([$chave, json_encode(['html' => $html, 'base' => $base], JSON_UNESCAPED_UNICODE), $por]);
}
function gdd_apagar(string $chave): void { db()->prepare('DELETE FROM site_conteudo WHERE chave = ?')->execute([$chave]); }
/* tira o que pode rodar código (a página só é vista pelo admin, mas o texto pode vir colado de fora) */
function gdd_limpo(string $h): string {
    $h = preg_replace('#<\s*(script|iframe|object|embed)\b[^>]*>.*?<\s*/\s*\1\s*>#is', '', $h);
    $h = preg_replace('#<\s*(script|iframe|object|embed)\b[^>]*>#i', '', $h);
    $h = preg_replace('#\s+on[a-z]+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)#i', '', $h);
    return preg_replace('#(href|src)\s*=\s*(["\'])\s*javascript:[^"\']*\2#i', '$1=$2#$2', $h);
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $p = (string)($_GET['p'] ?? 'geral');
    if (!isset(GDDS[$p])) erro(404, 'GDD não encontrado.');
    header('Cache-Control: no-store');
    $ed = gdd_ler('gdd-' . $p);
    $pode = (bool)gdd_ler('gddant-' . $p);
    $html = @file_get_contents(__DIR__ . '/' . GDDS[$p]);
    if ($ed) ok(['html' => $ed['html'], 'p' => $p, 'editado_em' => $ed['em'], 'pode_desfazer' => $pode,
                 'original_mudou' => $html !== false && $ed['base'] !== '' && $ed['base'] !== md5($html)]);
    if ($html === false) erro(500, 'O arquivo do GDD não foi encontrado no servidor.');
    ok(['html' => $html, 'p' => $p, 'editado_em' => null, 'pode_desfazer' => $pode]);
}

exigirMetodo('POST');
$in = entradaJson(6000000);
$p = (string)($in['p'] ?? '');
if (!isset(GDDS[$p])) erro(404, 'GDD não encontrado.');
$chave = 'gdd-' . $p;
$atual = gdd_ler($chave);
$original = fn() => (string)@file_get_contents(__DIR__ . '/' . GDDS[$p]);
$md5 = md5($original());

if (($in['restaurar'] ?? false) === true) {
    if ($atual) gdd_gravar('gddant-' . $p, $atual['html'], $adm['id']); // dá para desfazer a restauração
    gdd_apagar($chave);
    ok(['p' => $p]);
}
if (($in['desfazer'] ?? false) === true) {
    $ant = gdd_ler('gddant-' . $p);
    if (!$ant) erro(409, 'Não há versão anterior para voltar.');
    gdd_gravar('gddant-' . $p, $atual ? $atual['html'] : $original(), $adm['id']); // desfazer de novo = refazer
    gdd_gravar($chave, $ant['html'], $adm['id'], $md5);
    ok(['p' => $p]);
}

$html = is_string($in['html'] ?? null) ? trim($in['html']) : '';
if (strlen($html) < 200) erro(422, 'O documento veio vazio. Nada foi salvo.');
if (strlen($html) > 5000000) erro(413, 'O documento ficou grande demais para salvar.');
gdd_gravar('gddant-' . $p, $atual ? $atual['html'] : $original(), $adm['id']);
gdd_gravar($chave, gdd_limpo($html), $adm['id'], $md5);
ok(['p' => $p, 'editado_em' => date('Y-m-d H:i:s')]);
