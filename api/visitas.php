<?php
/*
 * Contador de acessos dos sites e jogos do GEPTEC (usado por ../contador.js).
 *   POST { pagina, v, nova }  → registra a visita (nova = abriu a página agora; senão é só "ainda estou aqui")
 *   GET  ?pagina=...          → números públicos
 * Privacidade: não guarda IP, nome nem e-mail. "v" é um número aleatório criado no navegador
 * e só o hash dele é gravado. "Online" = quem deu sinal nos últimos 150 segundos.
 */
require __DIR__ . '/_base.php';

const ONLINE_SEG = 150;

function paginaOk(string $p): string {
    $p = strtolower(trim($p, " /"));
    $p = preg_replace('#index\.html?$#', '', $p);
    $p = trim(preg_replace('#[^a-z0-9/_.-]#', '', $p), '/');
    return substr($p !== '' ? $p : 'inicio', 0, 80);
}

function numeros(PDO $pdo, string $pagina): array {
    $um = fn(string $sql, array $a = []) => (function () use ($pdo, $sql, $a) { $st = $pdo->prepare($sql); $st->execute($a); return (int)$st->fetchColumn(); })();
    $r = [
        'online' => $um('SELECT COUNT(*) FROM site_online WHERE visto_em >= NOW() - INTERVAL ' . ONLINE_SEG . ' SECOND'),
        'online_pagina' => $um('SELECT COUNT(*) FROM site_online WHERE visto_em >= NOW() - INTERVAL ' . ONLINE_SEG . ' SECOND AND pagina = ?', [$pagina]),
        'visualizacoes' => $um('SELECT COALESCE(SUM(views),0) FROM site_visitas'),
        'visitantes' => $um('SELECT COUNT(DISTINCT visitante) FROM site_visitas'),
        'hoje_visualizacoes' => $um('SELECT COALESCE(SUM(views),0) FROM site_visitas WHERE dia = CURDATE()'),
        'hoje_visitantes' => $um('SELECT COUNT(DISTINCT visitante) FROM site_visitas WHERE dia = CURDATE()'),
        'pagina_visualizacoes' => $um('SELECT COALESCE(SUM(views),0) FROM site_visitas WHERE pagina = ?', [$pagina]),
        'pagina_visitantes' => $um('SELECT COUNT(DISTINCT visitante) FROM site_visitas WHERE pagina = ?', [$pagina]),
    ];
    $st = $pdo->query("SELECT dia, SUM(views) v, COUNT(DISTINCT visitante) p FROM site_visitas WHERE dia >= CURDATE() - INTERVAL 29 DAY GROUP BY dia ORDER BY dia");
    $r['dias'] = array_map(fn($l) => [$l['dia'], (int)$l['v'], (int)$l['p']], $st->fetchAll());
    $st = $pdo->query("SELECT pagina, SUM(views) v, COUNT(DISTINCT visitante) p FROM site_visitas GROUP BY pagina ORDER BY v DESC LIMIT 20");
    $r['paginas'] = array_map(fn($l) => [$l['pagina'], (int)$l['v'], (int)$l['p']], $st->fetchAll());
    return $r;
}

/* números de um projeto (todas as páginas da pasta dele): usado por <projeto>/acessos.html */
function doProjeto(PDO $pdo, string $pasta): array {
    $pasta = strtolower($pasta);
    if (!preg_match('/^[a-z0-9-]{2,40}$/', $pasta)) erro(422, 'Projeto inválido.');
    $onde = '(pagina = ? OR pagina LIKE ?)'; $a = [$pasta, $pasta . '/%'];
    $um = function (string $sql) use ($pdo, $a) { $st = $pdo->prepare($sql); $st->execute($a); return (int)$st->fetchColumn(); };
    $r = [
        'online' => $um('SELECT COUNT(*) FROM site_online WHERE visto_em >= NOW() - INTERVAL ' . ONLINE_SEG . " SECOND AND $onde"),
        'visualizacoes' => $um("SELECT COALESCE(SUM(views),0) FROM site_visitas WHERE $onde"),
        'visitantes' => $um("SELECT COUNT(DISTINCT visitante) FROM site_visitas WHERE $onde"),
        'hoje_visualizacoes' => $um("SELECT COALESCE(SUM(views),0) FROM site_visitas WHERE dia = CURDATE() AND $onde"),
        'hoje_visitantes' => $um("SELECT COUNT(DISTINCT visitante) FROM site_visitas WHERE dia = CURDATE() AND $onde"),
        'semana_visitantes' => $um("SELECT COUNT(DISTINCT visitante) FROM site_visitas WHERE dia >= CURDATE() - INTERVAL 6 DAY AND $onde"),
    ];
    $st = $pdo->prepare("SELECT dia, SUM(views) v, COUNT(DISTINCT visitante) p FROM site_visitas WHERE dia >= CURDATE() - INTERVAL 29 DAY AND $onde GROUP BY dia ORDER BY dia");
    $st->execute($a); $r['dias'] = array_map(fn($l) => [$l['dia'], (int)$l['v'], (int)$l['p']], $st->fetchAll());
    $st = $pdo->prepare("SELECT pagina, SUM(views) v, COUNT(DISTINCT visitante) p FROM site_visitas WHERE $onde GROUP BY pagina ORDER BY v DESC LIMIT 12");
    $st->execute($a); $r['paginas'] = array_map(fn($l) => [$l['pagina'], (int)$l['v'], (int)$l['p']], $st->fetchAll());
    $st = $pdo->prepare("SELECT DAYOFWEEK(dia) d, SUM(views) v FROM site_visitas WHERE dia >= CURDATE() - INTERVAL 89 DAY AND $onde GROUP BY d");
    $st->execute($a); $r['semana'] = array_map(fn($l) => [(int)$l['d'], (int)$l['v']], $st->fetchAll());
    $st = $pdo->prepare("SELECT MIN(dia) FROM site_visitas WHERE $onde"); $st->execute($a); $r['desde'] = $st->fetchColumn() ?: null;
    return $r;
}

$pdo = db();
header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    if (isset($_GET['projeto'])) ok(doProjeto($pdo, (string)$_GET['projeto']));
    ok(numeros($pdo, paginaOk((string)($_GET['pagina'] ?? 'inicio'))));
}

exigirMetodo('POST');
$in = entradaJson(2000);
$v = (string)($in['v'] ?? '');
if (!preg_match('/^[a-f0-9]{16,64}$/', $v)) erro(422, 'Visitante inválido.');
$pagina = paginaOk((string)($in['pagina'] ?? ''));
$vis = substr(hash('sha256', 'geptec|' . $v), 0, 32);

if (!empty($in['nova'])) {
    $pdo->prepare('INSERT INTO site_visitas (dia, pagina, visitante, views) VALUES (CURDATE(), ?, ?, 1)
                   ON DUPLICATE KEY UPDATE views = LEAST(views + 1, 1000)')->execute([$pagina, $vis]);
}
$pdo->prepare('INSERT INTO site_online (visitante, pagina, visto_em) VALUES (?, ?, NOW())
               ON DUPLICATE KEY UPDATE pagina = VALUES(pagina), visto_em = VALUES(visto_em)')->execute([$vis, $pagina]);
if (random_int(1, 50) === 1) $pdo->exec('DELETE FROM site_online WHERE visto_em < NOW() - INTERVAL 1 DAY');

ok(numeros($pdo, $pagina));
