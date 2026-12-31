<?php
/*
 * Conteúdo editável da página do GEPTEC (geptec/).
 *   GET  → público: { dados: {...} | null, atualizado_em }  (null = a página usa o dados.js)
 *   POST → só admin: { dados: { objetivo, membros, indicadores, publicacoes, jogos, contato, eventos, noticias, botoes } }  ou  { restaurar: true }
 *   Eventos e notícias com publicado=false ficam salvos, mas a página pública não os mostra.
 */
require __DIR__ . '/_base.php';
const CHAVE = 'geptec';
const CRIACAO_GEPTEC = '2026-12-07'; // as publicações do grupo contam a partir desta data

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $l = conteudoSite(CHAVE);
    header('Cache-Control: no-cache');
    $dados = $l ? json_decode($l['dados'], true) : null;
    // rascunhos de eventos e notícias só vão para o administrador
    $u = $dados ? usuarioAtual(600) : null;
    if ($dados && !($u && $u['admin'])) {
        foreach (['eventos', 'noticias'] as $k) {
            if (isset($dados[$k]) && is_array($dados[$k])) $dados[$k] = array_values(array_filter($dados[$k], fn($x) => ($x['publicado'] ?? true) !== false));
        }
    }
    ok(['dados' => $dados, 'atualizado_em' => $l['atualizado_em'] ?? null]);
}

exigirMetodo('POST');
$adm = exigirAdmin();
$in = entradaJson(3000000);

if (($in['restaurar'] ?? false) === true) {
    db()->prepare('DELETE FROM site_conteudo WHERE chave = ?')->execute([CHAVE]);
    conteudoMudou(CHAVE);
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

const JOGOS_IDS = ['roleta', 'labquim', 'auraorganica', 'geomol', 'dadospauling', 'farm', 'nucleo', 'organica', 'separalab', 'domino', 'hidrocarbonetos', 'nitrogenadas_roletas', 'dados_oxigenadas', 'dados_nitrogenadas', 'placas_oxigenadas', 'roletas_nox', 'roletas_pauling', 'dominox', 'baralho_nox', 'oxicartas', 'oxinomes', 'azonomes', 'azocartas', 'ludo_ligacoes', 'radiolab'];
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

function data_ok($v): string {
    $v = (string)$v;
    return preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) && checkdate((int)$m[2], (int)$m[3], (int)$m[1]) ? $v : '';
}
function hora_ok($v): string { $v = (string)$v; return preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $v) ? $v : ''; }
function foto_ok($v): string { $v = texto($v, 200); return preg_match('#^(fotos/[\w.-]+|\.\./api/geptec-foto\.php\?id=\d+)$#', $v) ? $v : ''; }
function longo($v, int $max): string { return mb_substr(trim(str_replace("\r", '', (string)$v)), 0, $max); }

// eventos científicos
$eventos = [];
foreach (array_slice((array)($d['eventos'] ?? []), 0, 500) as $e) {
    if (!is_array($e) || ($tit = texto($e['titulo'] ?? '', 300)) === '') continue;
    $ini = data_ok($e['inicio'] ?? '');
    if ($ini === '') erro(422, 'Evento sem data de início: ' . texto($tit, 80));
    $fim = data_ok($e['fim'] ?? '');
    if ($fim === '' || $fim < $ini) $fim = $ini;
    $mod = (string)($e['modalidade'] ?? 'Presencial');
    $eventos[] = [
        'id' => preg_replace('/[^a-z0-9]/', '', strtolower(texto($e['id'] ?? '', 20))) ?: substr(md5($tit . $ini), 0, 10),
        'titulo' => $tit, 'sigla' => texto($e['sigla'] ?? '', 40), 'tipo' => texto($e['tipo'] ?? 'Outro', 40) ?: 'Outro',
        'modalidade' => in_array($mod, ['Presencial', 'On-line', 'Híbrido'], true) ? $mod : 'Presencial',
        'inicio' => $ini, 'fim' => $fim, 'hora' => hora_ok($e['hora'] ?? ''),
        'local' => texto($e['local'] ?? '', 200), 'cidade' => texto($e['cidade'] ?? '', 120),
        'organizacao' => texto($e['organizacao'] ?? '', 200), 'papel' => texto($e['papel'] ?? '', 60),
        'descricao' => longo($e['descricao'] ?? '', 3000),
        'site' => url_ok(texto($e['site'] ?? '', 400)), 'inscricao' => url_ok(texto($e['inscricao'] ?? '', 400)),
        'submissao' => data_ok($e['submissao'] ?? ''), 'prazoInscricao' => data_ok($e['prazoInscricao'] ?? ''),
        'linhas' => linhas_ok($e['linhas'] ?? []), 'imagem' => foto_ok($e['imagem'] ?? ''),
        'destaque' => !empty($e['destaque']), 'publicado' => !array_key_exists('publicado', $e) || !empty($e['publicado']),
    ];
}

// notícias (reuniões do grupo, participação em eventos, bancas…)
$noticias = [];
foreach (array_slice((array)($d['noticias'] ?? []), 0, 1000) as $n) {
    if (!is_array($n) || ($tit = texto($n['titulo'] ?? '', 300)) === '') continue;
    $dt = data_ok($n['data'] ?? '');
    if ($dt === '') erro(422, 'Notícia sem data: ' . texto($tit, 80));
    $noticias[] = [
        'id' => preg_replace('/[^a-z0-9]/', '', strtolower(texto($n['id'] ?? '', 20))) ?: substr(md5($tit . $dt), 0, 10),
        'titulo' => $tit, 'data' => $dt, 'categoria' => texto($n['categoria'] ?? 'Outro', 60) ?: 'Outro',
        'resumo' => texto($n['resumo'] ?? '', 400), 'texto' => longo($n['texto'] ?? '', 12000),
        'autor' => texto($n['autor'] ?? '', 160), 'envolvidos' => texto($n['envolvidos'] ?? '', 600),
        'local' => texto($n['local'] ?? '', 200), 'link' => url_ok(texto($n['link'] ?? '', 400)),
        'imagem' => foto_ok($n['imagem'] ?? ''), 'legenda' => texto($n['legenda'] ?? '', 300),
        'linhas' => linhas_ok($n['linhas'] ?? []),
        'destaque' => !empty($n['destaque']), 'publicado' => !array_key_exists('publicado', $n) || !empty($n['publicado']),
    ];
}

// estado de cada botão da página: on | off | oculto (só guarda o que não for "on")
$botoes = [];
foreach (array_slice(is_array($d['botoes'] ?? null) ? $d['botoes'] : [], 0, 200, true) as $k => $v) {
    if (preg_match('/^[a-z0-9-]{1,40}$/', (string)$k) && in_array($v, ['off', 'oculto'], true)) $botoes[$k] = $v;
}

$limpo = [
    'objetivo' => mb_substr(trim((string)($d['objetivo'] ?? '')), 0, 4000),
    'membros' => $membros,
    'indicadores' => ['periodo' => texto($ind['periodo'] ?? '', 160), 'itens' => $itens],
    'publicacoes' => $pubs,
    'jogos' => $jogos,
    'contato' => $contato,
    'eventos' => $eventos,
    'noticias' => $noticias,
    'botoes' => (object)$botoes,
];
if ($limpo['objetivo'] === '') unset($limpo['objetivo']);

db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')
    ->execute([CHAVE, json_encode($limpo, JSON_UNESCAPED_UNICODE), $adm['id']]);
conteudoMudou(CHAVE);
ok(['membros' => count($membros), 'publicacoes' => count($pubs), 'eventos' => count($eventos), 'noticias' => count($noticias)]);
