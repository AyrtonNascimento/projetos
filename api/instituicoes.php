<?php
/* Lista fixa de instituições do MEC (e-MEC), usada no cadastro.
   GET ?q=ifal&uf=AL  → até 30 instituições que combinam com o texto (as do estado escolhido vêm primeiro)
   GET ?campi=3160    → sugestões de campus dessa instituição */
require __DIR__ . '/_base.php';
exigirMetodo('GET');
header('Cache-Control: public, max-age=3600');
$pdo = db();

if (isset($_GET['campi'])) {
    $cod = (int)$_GET['campi'];
    // municípios com curso presencial + campi que outros alunos já digitaram para a mesma instituição
    $st = $pdo->prepare("SELECT municipio AS campus FROM instituicoes_campi WHERE codigo = ?
                         UNION SELECT campus FROM usuarios WHERE instituicao_codigo = ? AND campus <> ''
                         ORDER BY campus LIMIT 300");
    $st->execute([$cod, $cod]);
    ok(['campi' => array_column($st->fetchAll(), 'campus')]);
}

$q = trim(mb_substr((string)($_GET['q'] ?? ''), 0, 80));
$uf = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', (string)($_GET['uf'] ?? '')), 0, 2));
$palavras = array_slice(array_filter(preg_split('/[\s,;()\-–]+/u', $q), fn($p) => mb_strlen($p) >= 2), 0, 6);
if (!$palavras) ok(['instituicoes' => []]);

$where = []; $args = [];
foreach ($palavras as $p) {
    $like = '%' . addcslashes($p, '%_\\') . '%';
    $where[] = '(nome LIKE ? OR sigla LIKE ? OR municipio LIKE ?)';
    array_push($args, $like, $like, $like);
}
$sql = 'SELECT codigo, sigla, nome, uf, municipio, categoria, organizacao FROM instituicoes WHERE ' . implode(' AND ', $where) .
       ' ORDER BY (sigla = ?) DESC, (uf = ?) DESC, (categoria LIKE \'Pública%\') DESC, nome LIMIT 30';
array_push($args, $q, $uf);
$st = $pdo->prepare($sql);
$st->execute($args);
$lista = $st->fetchAll();
foreach ($lista as &$i) $i['codigo'] = (int)$i['codigo'];
ok(['instituicoes' => $lista]);
