<?php
/*
 * GDDs (Game Design Documents) do GEPTEC — só para o administrador.
 *   GET ?p=geral (padrão) → GDD geral do ecossistema (_gdd.html)
 *   GET ?p=<jogo>         → GDD do jogo (_gdd-<jogo>.html, gerado por _gdd_gerar.mjs)
 * Os arquivos começam com "_": o .htaccess desta pasta bloqueia o acesso direto.
 */
require __DIR__ . '/_base.php';
exigirAdmin();
const GDDS = ['geral' => '_gdd.html', 'roleta' => '_gdd-roleta.html', 'labquim' => '_gdd-labquim.html',
  'auraorganica' => '_gdd-auraorganica.html', 'geomol' => '_gdd-geomol.html', 'dadospauling' => '_gdd-dadospauling.html',
  'farm' => '_gdd-farm.html', 'nucleo' => '_gdd-nucleo.html', 'probabilidade' => '_gdd-probabilidade.html'];
$p = (string)($_GET['p'] ?? 'geral');
if (!isset(GDDS[$p])) erro(404, 'GDD não encontrado.');
$html = @file_get_contents(__DIR__ . '/' . GDDS[$p]);
if ($html === false) erro(500, 'O arquivo do GDD não foi encontrado no servidor.');
header('Cache-Control: no-store');
ok(['html' => $html, 'p' => $p]);
