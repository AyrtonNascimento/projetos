<?php
/*
 * Conteúdo editável da página do GEPTEC (geptec/).
 *   GET  → público: { dados: {...} | null, atualizado_em }  (null = a página usa o dados.js)
 *   POST → só admin: { dados: { objetivo, membros, indicadores, publicacoes, jogos, contato } }  ou  { restaurar: true }
 */
require __DIR__ . '/_base.php';
const CHAVE = 'geptec';
const CRIACAO_GEPTEC = '2026-12-07'; // as publicações do grupo contam a partir desta data

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $st = db()->prepare('SELECT dados, atualizado_em FROM site_conteudo WHERE chave = ?');
    $st->execute([CHAVE]);
    $l = $st->fetch();
    header('Cache-Control: no-cache');
    ok(['dados' => $l ? json_decode($l['dados'], true) : null, 'atualizado_em' => $l['atualizado_em'] ?? null]);
}

exigirMetodo('POST');
$adm = exigirAdmin();
$in = entradaJson(3000000);

if (($in['restaurar'] ?? false) === true) {
    db()->prepare('DELETE FROM site_conteudo WHERE chave = ?')->execute([CHAVE]);
    ok(['dados' => null]);
}

$d = is_array($in['dados'] ?? null) ? $in['dados'] : erro(422, 'Dados ausentes.');

function url_ok(string $u): string { return preg_match('#^https?://\S+$#i', $u) ? $u : ''; }
function linhas_ok($v): array {
    $l = array_values(array_unique(array_filter(array_map('intval', (array)$v), fn($n) => $n >= 1 && $n <= 5)));
    sort($l);
    return $l;
}

$membros = [];
foreach (array_slice((array)($d['membros'] ?? []), 0, 60) as $m) {
    if (!is_array($m) || texto($m['nome'] ?? '', 120) === '') continue;
    $foto = texto($m['foto'] ?? '', 200);
    if ($foto !== '' && !preg_match('#^(fotos/[\w.-]+|\.\./api/geptec-foto\.php\?id=\d+)$#', $foto)) $foto = '';
    $orcid = strtoupper(preg_replace('#^https?://orcid\.org/#i', '', texto($m['orcid'] ?? '', 60)));
    if (!preg_match('/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/', $orcid)) $orcid = '';
    $membros[] = [
        'nome' => texto($m['nome'], 120), 'papel' => texto($m['papel'] ?? '', 60),
        'titulacao' => texto($m['titulacao'] ?? '', 60), 'instituicao' => texto($m['instituicao'] ?? '', 120),
        'foto' => $foto, 'lattes' => url_ok(texto($m['lattes'] ?? '', 200)), 'orcid' => $orcid,
        'linhas' => linhas_ok($m['linhas'] ?? []),
    ];
}
if (!$membros) erro(422, 'A equipe precisa ter pelo menos uma pessoa.');

$pubs = [];
foreach (array_slice((array)($d['publicacoes'] ?? []), 0, 3000) as $p) {
    if (!is_array($p) || texto($p['titulo'] ?? '', 600) === '') continue;
    // só produções a partir da criação do grupo
    $data = (string)($p['data'] ?? '');
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $data, $dm) || !checkdate((int)$dm[2], (int)$dm[3], (int)$dm[1])) erro(422, 'Publicação sem data válida: ' . texto($p['titulo'], 80));
    if ($data < CRIACAO_GEPTEC) erro(422, 'Publicação anterior à criação do GEPTEC (07/12/2026): ' . texto($p['titulo'], 80));
    $pubs[] = [
        'data' => $data, 'ano' => (int)$dm[1], 'tipo' => texto($p['tipo'] ?? 'Outro', 40) ?: 'Outro', 'linhas' => linhas_ok($p['linhas'] ?? []),
        'titulo' => texto($p['titulo'], 600), 'autores' => texto($p['autores'] ?? '', 600),
        'veiculo' => texto($p['veiculo'] ?? '', 300), 'link' => url_ok(texto($p['link'] ?? '', 300)),
    ];
}

$ind = is_array($d['indicadores'] ?? null) ? $d['indicadores'] : [];
$itens = [];
foreach (array_slice((array)($ind['itens'] ?? []), 0, 30) as $it) {
    if (is_array($it) && count($it) >= 2 && ($r = texto($it[0], 80)) !== '') $itens[] = [$r, max(0, min(100000, (int)$it[1]))];
}

const JOGOS_IDS = ['roleta', 'labquim', 'auraorganica', 'geomol', 'dadospauling', 'farm'];
$jg = is_array($d['jogos'] ?? null) ? $d['jogos'] : [];
$jogos = [];
foreach (JOGOS_IDS as $id) $jogos[$id] = !array_key_exists($id, $jg) || (bool)$jg[$id];

$c = is_array($d['contato'] ?? null) ? $d['contato'] : [];
$email = texto($c['email'] ?? '', 160);
$contato = [
    'apresentacao' => mb_substr(trim((string)($c['apresentacao'] ?? '')), 0, 2000),
    'email' => filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '',
    'telefone' => texto($c['telefone'] ?? '', 40),
    'whatsapp' => substr(preg_replace('/\D/', '', (string)($c['whatsapp'] ?? '')), 0, 15),
    'instagram' => ltrim(preg_replace('#^https?://(www\.)?instagram\.com/#i', '', texto($c['instagram'] ?? '', 80)), '@/'),
    'youtube' => url_ok(texto($c['youtube'] ?? '', 200)),
    'facebook' => url_ok(texto($c['facebook'] ?? '', 200)),
    'site' => url_ok(texto($c['site'] ?? '', 200)),
    'dgp' => url_ok(texto($c['dgp'] ?? '', 200)),
    'endereco' => texto($c['endereco'] ?? '', 300),
    'horario' => texto($c['horario'] ?? '', 200),
    'mapa' => url_ok(texto($c['mapa'] ?? '', 400)),
];
if (!preg_match('/^[A-Za-z0-9._]{1,30}$/', $contato['instagram'])) $contato['instagram'] = '';

$limpo = [
    'objetivo' => mb_substr(trim((string)($d['objetivo'] ?? '')), 0, 4000),
    'membros' => $membros,
    'indicadores' => ['periodo' => texto($ind['periodo'] ?? '', 160), 'itens' => $itens],
    'publicacoes' => $pubs,
    'jogos' => $jogos,
    'contato' => $contato,
];
if ($limpo['objetivo'] === '') unset($limpo['objetivo']);

db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')
    ->execute([CHAVE, json_encode($limpo, JSON_UNESCAPED_UNICODE), $adm['id']]);
ok(['membros' => count($membros), 'publicacoes' => count($pubs)]);
