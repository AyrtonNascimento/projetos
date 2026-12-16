<?php
/*
 * Contador de acessos dos sites e jogos do GEPTEC (usado por ../contador.js).
 *   POST { pagina, v, nova }  → registra a visita (nova = abriu a página agora; senão é só "ainda estou aqui")
 *   GET  ?pagina=...          → números públicos
 * Privacidade: não guarda IP, nome nem e-mail. "v" é um número aleatório criado no navegador
 * e só o hash dele é gravado. "Online" = quem deu sinal nos últimos 4 minutos.
 */
require __DIR__ . '/_base.php';

const ONLINE_SEG = 240;

function paginaOk(string $p): string {
    $p = strtolower(trim($p, " /"));
    $p = preg_replace('#index\.html?$#', '', $p);
    $p = trim(preg_replace('#[^a-z0-9/_.-]#', '', $p), '/');
    return substr($p !== '' ? $p : 'inicio', 0, 80);
}

/* Números do site inteiro e de cada página (mapa), calculados de uma vez e guardados por 1 minuto. */
function calcular(PDO $pdo): array {
    $um = fn(string $sql): int => (int)$pdo->query($sql)->fetchColumn();
    $on = 'visto_em >= NOW() - INTERVAL ' . ONLINE_SEG . ' SECOND';
    $r = [
        'online' => $um("SELECT COUNT(*) FROM site_online WHERE $on"),
        'visualizacoes' => $um('SELECT COALESCE(SUM(views),0) FROM site_visitas'),
        'visitantes' => $um('SELECT COUNT(DISTINCT visitante) FROM site_visitas'),
        'hoje_visualizacoes' => $um('SELECT COALESCE(SUM(views),0) FROM site_visitas WHERE dia = CURDATE()'),
        'hoje_visitantes' => $um('SELECT COUNT(DISTINCT visitante) FROM site_visitas WHERE dia = CURDATE()'),
        'por_pagina' => [], 'online_por' => [],
    ];
    $st = $pdo->query("SELECT dia, SUM(views) v, COUNT(DISTINCT visitante) p FROM site_visitas WHERE dia >= CURDATE() - INTERVAL 29 DAY GROUP BY dia ORDER BY dia");
    $r['dias'] = array_map(fn($l) => [$l['dia'], (int)$l['v'], (int)$l['p']], $st->fetchAll());
    $st = $pdo->query("SELECT pagina, SUM(views) v, COUNT(DISTINCT visitante) p FROM site_visitas GROUP BY pagina ORDER BY v DESC");
    foreach ($st->fetchAll() as $l) $r['por_pagina'][] = [$l['pagina'], (int)$l['v'], (int)$l['p']];
    foreach ($pdo->query("SELECT pagina, COUNT(*) n FROM site_online WHERE $on GROUP BY pagina")->fetchAll() as $l) $r['online_por'][] = [$l['pagina'], (int)$l['n']];
    return $r;
}
function resposta(array $c, string $pagina): array {
    $r = array_diff_key($c, ['por_pagina' => 1, 'online_por' => 1]);
    $r['online_pagina'] = 0; $r['pagina_visualizacoes'] = 0; $r['pagina_visitantes'] = 0;
    foreach ($c['online_por'] as [$p, $n]) if ($p === $pagina) $r['online_pagina'] = $n;
    foreach ($c['por_pagina'] as [$p, $v, $n]) if ($p === $pagina) { $r['pagina_visualizacoes'] = $v; $r['pagina_visitantes'] = $n; }
    $r['paginas'] = array_slice($c['por_pagina'], 0, 20);
    return $r;
}

/* As visitas entram numa fila em arquivo e vão para o banco juntas, no máximo 1 vez por minuto
   (antes cada página aberta abria o banco e fazia 11 consultas; a hospedagem limita isso: erro 1226). */
function filaArq(): string { return sys_get_temp_dir() . '/geptec_visitas_fila.txt'; }
function filaGravar(PDO $pdo): void {
    $arq = filaArq(); $lote = $arq . '.lote';
    if (!is_file($lote) && !(is_file($arq) && @rename($arq, $lote))) return;   // um lote que falhou antes é tentado de novo
    $visitas = []; $online = [];
    foreach (explode("\n", (string)@file_get_contents($lote)) as $l) {
        $c = explode("\t", $l);
        if (count($c) !== 4) continue;
        [$t, $pag, $vis, $nova] = $c;
        if ($nova === '1') { $k = gmdate('Y-m-d', (int)$t - 10800) . "\t$pag\t$vis"; $visitas[$k] = ($visitas[$k] ?? 0) + 1; }
        $online[$vis] = [$pag, gmdate('Y-m-d H:i:s', (int)$t - 10800)];
    }
    $pdo->beginTransaction();
    foreach (array_chunk(array_keys($visitas), 100) as $ks) {
        $par = [];
        foreach ($ks as $k) array_push($par, ...[...explode("\t", $k), $visitas[$k]]);
        $pdo->prepare('INSERT INTO site_visitas (dia, pagina, visitante, views) VALUES ' . implode(',', array_fill(0, count($ks), '(?,?,?,?)')) . '
                       ON DUPLICATE KEY UPDATE views = LEAST(views + VALUES(views), 1000)')->execute($par);
    }
    foreach (array_chunk(array_keys($online), 100) as $ks) {
        $par = [];
        foreach ($ks as $k) array_push($par, (string)$k, $online[$k][0], $online[$k][1]);
        $pdo->prepare('INSERT INTO site_online (visitante, pagina, visto_em) VALUES ' . implode(',', array_fill(0, count($ks), '(?,?,?)')) . '
                       ON DUPLICATE KEY UPDATE pagina = VALUES(pagina), visto_em = VALUES(visto_em)')->execute($par);
    }
    if (random_int(1, 50) === 1) $pdo->exec('DELETE FROM site_online WHERE visto_em < NOW() - INTERVAL 1 DAY');
    $pdo->commit();
    @unlink($lote);
}
/* números do site: cópia de até 1 min; um pedido por vez renova, os outros usam a cópia anterior */
function numerosAtuais(): array {
    $c = cacheLer('visitas', 60);
    if ($c !== null) return $c;
    $velha = cacheLer('visitas', 86400 * 30);
    $trava = @fopen(cacheArq('visitas') . '.trava', 'c');
    if ($trava && !flock($trava, LOCK_EX | LOCK_NB)) {
        if ($velha !== null) return $velha;
        flock($trava, LOCK_EX);
        if (($c = cacheLer('visitas', 60)) !== null) return $c;
    }
    $c = comReserva($velha, function (): array {
        $pdo = db();
        filaGravar($pdo);
        return calcular($pdo);
    });
    cacheGravar('visitas', $c);              // sem banco, regrava a cópia: tenta de novo só daqui a 1 min
    return $c;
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

header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    if (isset($_GET['projeto'])) {
        $pasta = strtolower((string)$_GET['projeto']);
        if (!preg_match('/^[a-z0-9-]{2,40}$/', $pasta)) erro(422, 'Projeto inválido.');
        $c = cacheLer('visitas_' . $pasta, 60);
        if ($c === null) {
            numerosAtuais();                 // antes, grava a fila no banco
            $c = comReserva(cacheLer('visitas_' . $pasta, 86400 * 30), fn(): array => doProjeto(db(), $pasta));
            cacheGravar('visitas_' . $pasta, $c);
        }
        ok($c);
    }
    ok(resposta(numerosAtuais(), paginaOk((string)($_GET['pagina'] ?? 'inicio'))));
}

exigirMetodo('POST');
$in = entradaJson(2000);
$v = (string)($in['v'] ?? '');
if (!preg_match('/^[a-f0-9]{16,64}$/', $v)) erro(422, 'Visitante inválido.');
$pagina = paginaOk((string)($in['pagina'] ?? ''));
$vis = substr(hash('sha256', 'geptec|' . $v), 0, 32);
@file_put_contents(filaArq(), time() . "\t$pagina\t$vis\t" . (empty($in['nova']) ? '0' : '1') . "\n", FILE_APPEND | LOCK_EX);
ok(resposta(numerosAtuais(), $pagina));
