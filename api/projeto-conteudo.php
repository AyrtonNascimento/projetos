<?php
/*
 * Conteúdo editável de cada projeto (painel "✏️ Editar" do administrador em <projeto>/editar.html).
 *   GET  ?p=<projeto>  → público: { dados: { textos: {chave: texto}, botoes: {chave: on|off|oculto}, listas: {nome: [...]}}, atualizado_em }
 *   POST ?p=<projeto>  → só admin: { dados: {...} } (tudo de uma vez)  ou  { restaurar: true }
 * textos: trechos da página marcados com data-tx (aceitam **negrito** e _itálico_; o navegador escapa o resto).
 * botoes: botões marcados com data-bt. listas: listas do jogo (ex.: bancadas e dicas do LABQUIM), cada uma
 * substitui a original inteira. Fica em site_conteudo, chave "proj-<projeto>". As páginas escapam tudo ao exibir.
 */
require __DIR__ . '/_base.php';
const PROJETOS = ['labquim', 'geomol', 'roleta', 'dadospauling', 'auraorganica', 'farm', 'nucleo', 'probabilidade', 'organica', 'separalab', 'domino', 'hidrocarbonetos', 'nitrogenadas_roletas', 'dados_oxigenadas', 'dados_nitrogenadas', 'placas_oxigenadas', 'roletas_nox', 'roletas_pauling', 'dominox', 'baralho_nox', 'oxicartas', 'oxinomes', 'azonomes', 'azocartas', 'ludo_ligacoes', 'radiolab'];

$p = (string)($_GET['p'] ?? '');
if (!in_array($p, PROJETOS, true)) erro(404, 'Projeto desconhecido.');
$chave = 'proj-' . $p;

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $l = conteudoSite($chave);
    header('Cache-Control: no-cache');
    $d = $l ? json_decode($l['dados'], true) : [];
    ok(['dados' => (object)($d ?: []), 'atualizado_em' => $l['atualizado_em'] ?? null]);
}

exigirMetodo('POST');
$adm = exigirAdmin();
$in = entradaJson(1500000);

if (($in['restaurar'] ?? false) === true) {
    db()->prepare('DELETE FROM site_conteudo WHERE chave = ?')->execute([$chave]);
    conteudoMudou($chave);
    ok(['dados' => (object)[]]);
}

function eh_lista(array $a): bool { return $a === [] || array_keys($a) === range(0, count($a) - 1); }
// valores livres, mas limitados: só textos, números e sim/não, em até 5 níveis
function limpo($v, int $nivel) {
    if (is_string($v)) return mb_substr(trim(str_replace("\r", '', $v)), 0, 3000);
    if (is_int($v) || is_float($v) || is_bool($v)) return $v;
    if (!is_array($v) || $nivel > 5) return null;
    $saida = [];
    $lista = eh_lista($v);
    foreach (array_slice($v, 0, 400, true) as $k => $x) {
        if (!$lista && !preg_match('/^[\w-]{1,60}$/u', (string)$k)) continue;
        $x = limpo($x, $nivel + 1);
        if ($x === null) continue;
        if ($lista) $saida[] = $x; else $saida[$k] = $x;
    }
    return $lista ? $saida : (object)$saida;
}

$d = is_array($in['dados'] ?? null) ? $in['dados'] : erro(422, 'Dados ausentes.');
$saida = [];
$textos = [];
foreach ((array)($d['textos'] ?? []) as $k => $v)
    if (preg_match('/^[\w-]{1,60}$/', (string)$k) && is_string($v) && trim($v) !== '') $textos[$k] = mb_substr(trim($v), 0, 3000);
if ($textos) $saida['textos'] = $textos;
$botoes = [];
foreach ((array)($d['botoes'] ?? []) as $k => $v)
    if (preg_match('/^[\w-]{1,60}$/', (string)$k) && in_array($v, ['off', 'oculto'], true)) $botoes[$k] = $v;
if ($botoes) $saida['botoes'] = $botoes;
$listas = [];
foreach ((array)($d['listas'] ?? []) as $k => $v)
    if (preg_match('/^[\w-]{1,60}$/', (string)$k) && is_array($v) && eh_lista($v)) $listas[$k] = limpo($v, 1);
if ($listas) $saida['listas'] = $listas;
$contato = [];   // página de contato própria do projeto (<projeto>/contato.html)
foreach (['apresentacao' => 1500, 'responsavel' => 200, 'email' => 200, 'whatsapp' => 40, 'telefone' => 40, 'instagram' => 100,
          'youtube' => 300, 'site' => 300, 'endereco' => 300, 'mapa' => 500, 'horario' => 200] as $k => $max) {
    $v = $d['contato'][$k] ?? null;
    if (is_string($v) && trim($v) !== '') $contato[$k] = mb_substr(trim($v), 0, $max);
}
if (isset($contato['email']) && !filter_var($contato['email'], FILTER_VALIDATE_EMAIL)) erro(422, 'E-mail de contato inválido.');
foreach (['youtube', 'site', 'mapa'] as $k) if (isset($contato[$k]) && !preg_match('#^https?://#i', $contato[$k])) erro(422, 'O link de ' . $k . ' precisa começar com http:// ou https://');
if ($contato) $saida['contato'] = $contato;

$json = json_encode((object)$saida, JSON_UNESCAPED_UNICODE);
if (strlen($json) > 1000000) erro(413, 'Conteúdo grande demais.');
db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')
    ->execute([$chave, $json, (int)$adm['id']]);
conteudoMudou($chave);
ok(['dados' => (object)$saida]);
