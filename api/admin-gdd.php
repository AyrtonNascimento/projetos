<?php
/*
 * GDD (Game Design Document) do GEPTEC — só para o administrador.
 *   GET → { html }   O conteúdo fica em _gdd.html, que o .htaccess desta pasta bloqueia ao público.
 */
require __DIR__ . '/_base.php';
exigirAdmin();
$html = @file_get_contents(__DIR__ . '/_gdd.html');
if ($html === false) erro(500, 'O arquivo do GDD não foi encontrado no servidor.');
header('Cache-Control: no-store');
ok(['html' => $html]);
