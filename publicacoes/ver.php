<?php
/*
 * GEPTEC Publicações — página permanente de uma publicação: …/publicacoes/p/<slug>
 * O servidor entrega o conteúdo principal e os metadados (Open Graph, citation_*, Dublin Core, Schema.org); js/ver.js monta as abas.
 */
require __DIR__ . '/../api/_base.php';
require __DIR__ . '/../api/_publicacoes.php';
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');

$l = pubUm('SELECT * FROM pub_itens WHERE slug = ?', [texto($_GET['s'] ?? '', 90)]);
$estado = $l['status'] ?? '';
$i = $estado === 'publicado' ? pubCompleto($l, true) : null;
if (!$i) http_response_code($estado === 'retirado' ? 410 : 404);
$e = fn($v): string => htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$raiz = rtrim(str_replace('\\', '/', dirname(dirname((string)$_SERVER['SCRIPT_NAME']))), '/') . '/';
$abs = urlSite() . '/';

$meta = []; $ld = null;
$titulo = $i ? $i['titulo'] . ($i['subtitulo'] ? ': ' . $i['subtitulo'] : '') : 'Publicação não encontrada';
if ($i) {
    $b = ((array)$i['dados'])['biblio'] ?? []; $url = $abs . 'publicacoes/p/' . $i['slug'];
    $desc = $i['descricao'] ?: mb_substr((string)$i['resumo'], 0, 280);
    $img = $i['capa'] ? $abs . 'api/publicacoes-arquivo.php?id=' . $i['capa'] : $abs . 'geptec/geptec-horizontal.png';
    $p = function (string $n, $v, string $a = 'name') use (&$meta, $e): void { if ($v !== '' && $v !== null) $meta[] = "<meta $a=\"" . $e($n) . '" content="' . $e($v) . '">'; };
    $p('description', $desc);
    foreach (['og:type' => 'article', 'og:title' => $titulo, 'og:description' => $desc, 'og:url' => $url, 'og:image' => $img, 'og:locale' => 'pt_BR', 'og:site_name' => 'GEPTEC Publicações'] as $k => $v) $p($k, $v, 'property');
    $p('twitter:card', 'summary_large_image');
    $pdf = array_values(array_filter($i['arquivos'], fn($f) => $f['mime'] === 'application/pdf'))[0] ?? null;
    // citation_* é o que o Google Scholar lê
    $p('citation_title', $titulo);
    foreach ($i['autores'] as $x) { $p('citation_author', $x['nome']); if ($x['instituicao']) $p('citation_author_institution', $x['instituicao']); if ($x['orcid']) $p('citation_author_orcid', 'https://orcid.org/' . $x['orcid']); }
    $p('citation_publication_date', str_ends_with($i['data'], '-01-01') ? substr($i['data'], 0, 4) : str_replace('-', '/', $i['data']));
    [$ini, $fim] = array_pad(array_map('trim', preg_split('/[-–]/u', $b['paginas'] ?? '', 2)), 2, '');
    $cx = ['artigo' => 'citation_journal_title', 'anais' => 'citation_conference_title', 'academico' => 'citation_dissertation_institution', 'relatorio' => 'citation_technical_report_institution'][$i['natureza']] ?? 'citation_publisher';
    foreach ([$cx => $i['natureza'] === 'academico' ? ($b['instituicao'] ?? '') : ($b['veiculo'] ?? ''), 'citation_inbook_title' => $b['livro'] ?? '', 'citation_volume' => $b['volume'] ?? '', 'citation_issue' => $b['numero'] ?? '', 'citation_firstpage' => $ini, 'citation_lastpage' => $fim, 'citation_doi' => $i['doi'], 'citation_isbn' => $i['isbn'], 'citation_issn' => $i['issn'], 'citation_language' => $b['idioma'] ?? '',
        'citation_keywords' => implode('; ', $i['palavras']), 'citation_public_url' => $url, 'citation_pdf_url' => $pdf ? $abs . 'api/publicacoes-arquivo.php?id=' . $pdf['id'] : ''] as $k => $v) $p($k, $v);
    foreach (['DC.title' => $titulo, 'DC.date' => $i['data'], 'DC.type' => $i['categoria_nome'], 'DC.identifier' => $i['doi'] ? 'https://doi.org/' . $i['doi'] : $url, 'DC.publisher' => $b['veiculo'] ?? '', 'DC.rights' => $i['licenca'], 'DC.language' => $b['idioma'] ?? '', 'DC.description' => $desc] as $k => $v) $p($k, $v);
    foreach ($i['autores'] as $x) $p('DC.creator', $x['nome']);
    foreach ($i['palavras'] as $x) $p('DC.subject', $x);
    $pes = array_map(fn($x) => array_filter(['@type' => $x['vinculo'] === 'coletivo' ? 'Organization' : 'Person', 'name' => $x['nome'], 'sameAs' => array_values(array_filter([$x['orcid'] ? 'https://orcid.org/' . $x['orcid'] : '', $x['lattes']])), 'affiliation' => $x['instituicao'] && $x['vinculo'] !== 'coletivo' ? ['@type' => 'Organization', 'name' => $x['instituicao']] : null]), $i['autores']);
    $tipo = ['artigo' => 'ScholarlyArticle', 'anais' => 'ScholarlyArticle', 'livro' => 'Book', 'capitulo' => 'Chapter', 'academico' => 'Thesis', 'relatorio' => 'Report', 'jogo' => ['Game', 'LearningResource'], 'material' => 'LearningResource', 'experimento' => 'LearningResource', 'plataforma' => ['WebApplication', 'LearningResource'], 'rarv' => ['WebApplication', 'LearningResource']][$i['natureza']] ?? 'CreativeWork';
    $lic = preg_match('/^CC (BY[A-Z-]*) ([\d.]+)$/', $i['licenca'], $m) ? 'https://creativecommons.org/licenses/' . strtolower($m[1]) . '/' . $m[2] . '/' : ($i['licenca'] === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : '');
    $ld = array_filter(['@context' => 'https://schema.org', '@type' => $tipo, 'name' => $titulo, 'headline' => mb_substr($titulo, 0, 110), 'author' => $pes, 'datePublished' => $i['data'], 'description' => $desc, 'url' => $url, 'image' => $img, 'keywords' => implode(', ', $i['palavras']), 'license' => $lic, 'isbn' => $i['isbn'],
        'isAccessibleForFree' => $i['acesso'] === 'aberto', 'inLanguage' => 'pt-BR', 'identifier' => $i['doi'] ? ['@type' => 'PropertyValue', 'propertyID' => 'DOI', 'value' => $i['doi']] : null, 'sameAs' => $i['doi'] ? 'https://doi.org/' . $i['doi'] : null,
        'isPartOf' => !empty($b['veiculo']) && $i['natureza'] === 'artigo' ? array_filter(['@type' => 'Periodical', 'name' => $b['veiculo'], 'issn' => $i['issn']]) : ($i['livro'] ? ['@type' => 'Book', 'name' => $i['livro']['titulo']] : null), 'educationalLevel' => $i['niveis'] ?: null], fn($v) => $v !== '' && $v !== null && $v !== []);
    $campos = [];
    foreach (PUB_CAMPOS as $g => $d) $campos[$g] = ['nome' => $d['nome'], 'campos' => array_map(fn($c) => [$c[0], $c[2]], $d['campos'])];
}
$js = fn($v): string => (string)json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_INVALID_UTF8_SUBSTITUTE);
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= $e($titulo) ?> · GEPTEC Publicações</title>
<?= implode("\n", $meta) ?>

<?php if ($i): ?><link rel="canonical" href="<?= $e($url) ?>">
<script type="application/ld+json"><?= $js($ld) ?></script>
<?php else: ?><meta name="robots" content="noindex">
<?php endif ?>
<link rel="icon" href="<?= $e($raiz) ?>geptec/geptec-circulo.png">
<script>try{document.documentElement.dataset.tema=localStorage.getItem("geptec_pub_tema")||(matchMedia("(prefers-color-scheme: dark)").matches?"escuro":"claro")}catch(e){document.documentElement.dataset.tema="claro"}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= $e($raiz) ?>geptec/geptec-site.css?v=20261211f">
<link rel="stylesheet" href="<?= $e($raiz) ?>publicacoes/pub.css?v=3">
<link rel="stylesheet" href="<?= $e($raiz) ?>publicacoes/dash.css?v=2">
</head>
<body>
<a class="pb-pular" href="#conteudo">Pular para o conteúdo</a>
<header class="inst"><div class="wrap">
  <a href="<?= $e($raiz) ?>geptec/"><img src="<?= $e($raiz) ?>geptec/ifal-horizontal.png" alt="Instituto Federal de Alagoas"></a>
  <a href="<?= $e($raiz) ?>geptec/"><img src="<?= $e($raiz) ?>geptec/geptec-horizontal.png" alt="GEPTEC – página inicial"></a>
  <nav aria-label="Site do GEPTEC"><?php foreach (['#sobre' => 'Sobre', '#linhas' => 'Linhas', '#equipe' => 'Equipe'] as $h => $t) echo '<a href="' . $e($raiz) . "geptec/$h\">$t</a>"; ?><a href="<?= $e($raiz) ?>publicacoes/">Publicações</a><a href="<?= $e($raiz) ?>publicacoes/recomenda.html">Recomenda</a><a href="<?= $e($raiz) ?>geptec/jogos.html">Jogos Digitais</a><a href="<?= $e($raiz) ?>geptec/contato.html">Contato</a><a href="<?= $e($raiz) ?>geptec/formulario.html" class="cta">Participar →</a></nav>
</div></header>
<div class="pb-barra"><div class="wrap"><nav aria-label="Portal"><a href="<?= $e($raiz) ?>publicacoes/">← Todas as publicações</a></nav><button class="btn sm" type="button" id="pb-tema"></button><span id="pb-conta"></span></div></div>
<?php if (!$i): ?>
<main class="wrap" id="conteudo" style="padding-top:40px;min-height:50vh"><h1><?= $estado === 'retirado' ? 'Publicação retirada do portal' : 'Publicação não encontrada' ?></h1>
<p><?= $estado === 'retirado' ? 'Este conteúdo já esteve aqui e foi retirado pela equipe editorial.' : 'O endereço pode ter sido digitado errado ou a produção ainda não foi publicada.' ?></p>
<p><a class="btn pri" href="<?= $e($raiz) ?>publicacoes/">Ver todas as publicações</a></p></main>
<?php else: ?>
<div class="hero pb-hero"><div class="wrap"><div>
  <small><?= $e($i['categoria_nome']) ?> · <?= $e($i['ano']) ?></small>
  <h1 style="font-size:clamp(1.5rem,3.6vw,2.5rem)"><?= $e($i['titulo']) ?><?= $i['subtitulo'] ? '<span>' . $e($i['subtitulo']) . '</span>' : '' ?></h1>
  <p><?= $e($i['autores'] ? implode('; ', array_column($i['autores'], 'nome')) : 'Autoria não informada') ?></p>
  <div class="selos" aria-label="Linhas de Pesquisa"><?php foreach ($i['linhas'] as $n) echo '<a class="selo" style="--c:var(--l' . $n . ');text-decoration:none" href="' . $e($raiz) . 'publicacoes/#linha-' . $n . '"><i></i>Linha ' . $n . ' · ' . $e(PUB_LINHAS[$n]) . '</a>'; ?></div>
  <div class="bts" id="acoes"></div>
</div></div></div>
<main class="wrap" id="conteudo" style="padding-top:8px;padding-bottom:40px">
  <div id="corpo">
    <p class="pb-sec"><?= $e(PUB_SITUACOES[$i['situacao']] ?? '') ?><?= !empty($b['veiculo']) ? ' · ' . $e($b['veiculo']) : '' ?><?= $i['doi'] ? ' · DOI <a href="https://doi.org/' . $e($i['doi']) . '">' . $e($i['doi']) . '</a>' : '' ?></p>
    <?php if ($i['descricao']) echo '<p class="pb-texto">' . $e($i['descricao']) . '</p>'; if ($i['resumo']) echo '<div class="pb-sec"><h2>Resumo</h2><p class="pb-texto">' . $e($i['resumo']) . '</p></div>';
    foreach (PUB_CAMPOS as $g => $d) if ($g !== 'biblio') foreach ($d['campos'] as $c => [$rot, , $t]) if ($t !== 'url' && !empty(((array)$i['dados'])[$g][$c])) echo '<div class="pb-sec"><h2>' . $e($rot) . '</h2><p class="pb-texto">' . $e(((array)$i['dados'])[$g][$c]) . '</p></div>'; ?>
  </div>
</main>
<script type="application/json" id="item"><?= $js(['item' => $i, 'campos' => $campos]) ?></script>
<script type="module" src="<?= $e($raiz) ?>publicacoes/js/ver.js?v=2"></script>
<?php endif ?>
<footer class="rod"><div class="wrap"><span>GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência</span><span>Instituto Federal de Alagoas · Campus Batalha · <a href="<?= $e($raiz) ?>geptec/">Página do grupo</a></span><span data-contador="mini"></span></div></footer>
<script src="<?= $e($raiz) ?>acessibilidade.js?v=2"></script>
<script src="<?= $e($raiz) ?>contador.js?v=2" defer></script>
<script src="<?= $e($raiz) ?>compartilhar.js?v=1" defer></script>
</body>
</html>
