<?php
/*
 * Material de Apoio Educacional de cada jogo (a parte teórica, para o professor).
 *   GET  ?p=<projeto>  → público: { dados: { blocos: [...] } | {}, atualizado_em }  (sem blocos, vale o texto original do jogo)
 *   POST ?p=<projeto>  → só admin: { blocos: [...] }  ou  { restaurar: true } (volta ao texto original)
 * Blocos aceitos (os mesmos de js/conteudo/material.js): h2 { id, x } · h3 · p · formula { x, leg } · quadro { k, x }
 *   · lista { x: [..] } · tabela { cab: [..], lin: [[..]], leg } · figura { id, leg } · cena { id, leg } · jogo { temas: [..], x }.
 * Só texto: a página escapa tudo ao exibir (aceita **negrito** e _itálico_). Fica em site_conteudo, chave "mat-<projeto>".
 */
require __DIR__ . '/_base.php';
const MAT_PROJETOS = ['ludo_ligacoes'];
const MAT_TIPOS = ['h2', 'h3', 'p', 'formula', 'quadro', 'lista', 'tabela', 'figura', 'cena', 'jogo'];
const MAT_QUADROS = ['conceito', 'limite', 'atencao', 'dialogo', 'bncc'];

$p = (string)($_GET['p'] ?? '');
if (!in_array($p, MAT_PROJETOS, true)) erro(404, 'Projeto desconhecido.');
$chave = 'mat-' . $p;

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

function matTexto($v, int $max = 6000): string { return is_string($v) ? mb_substr(trim(str_replace("\r", '', $v)), 0, $max) : ''; }
function matLista($v, int $n, int $max = 2000): array { return is_array($v) ? array_values(array_filter(array_map(fn($x) => matTexto($x, $max), array_slice(array_values($v), 0, $n)), fn($x) => $x !== '')) : []; }
function matId($v): string { return is_string($v) && preg_match('/^[a-z0-9-]{1,40}$/', $v) ? $v : ''; }

$entrada = $in['blocos'] ?? null;
if (!is_array($entrada) || !$entrada) erro(422, 'Nenhum bloco recebido.');
if (count($entrada) > 500) erro(413, 'O material passou de 500 blocos.');
$blocos = [];
foreach ($entrada as $b) {
    if (!is_array($b) || !in_array($b['t'] ?? '', MAT_TIPOS, true)) continue;
    $t = $b['t']; $o = ['t' => $t];
    switch ($t) {
        case 'h2': $o['id'] = matId($b['id'] ?? '') ?: 's' . count($blocos); $o['x'] = matTexto($b['x'] ?? '', 200); break;
        case 'h3': case 'p': $o['x'] = matTexto($b['x'] ?? '', $t === 'h3' ? 200 : 6000); break;
        case 'formula': $o['x'] = matTexto($b['x'] ?? '', 600); $o['leg'] = matTexto($b['leg'] ?? '', 600); break;
        case 'quadro': $o['k'] = in_array($b['k'] ?? '', MAT_QUADROS, true) ? $b['k'] : 'conceito'; $o['x'] = matTexto($b['x'] ?? ''); break;
        case 'lista': $o['x'] = matLista($b['x'] ?? null, 60); if (!$o['x']) continue 2; break;
        case 'tabela':
            $o['cab'] = matLista($b['cab'] ?? null, 12, 200);
            $o['lin'] = [];
            foreach (array_slice(is_array($b['lin'] ?? null) ? $b['lin'] : [], 0, 80) as $l)
                if (is_array($l)) $o['lin'][] = array_map(fn($x) => matTexto($x, 600), array_slice(array_values($l), 0, 12));
            $o['leg'] = matTexto($b['leg'] ?? '', 600);
            if (!$o['cab'] || !$o['lin']) continue 2;
            break;
        case 'figura': case 'cena': $o['id'] = matId($b['id'] ?? ''); $o['leg'] = matTexto($b['leg'] ?? '', 600); if ($o['id'] === '') continue 2; break;
        case 'jogo': $o['temas'] = array_values(array_filter(array_map('matId', array_slice(is_array($b['temas'] ?? null) ? $b['temas'] : [], 0, 10)))); $o['x'] = matTexto($b['x'] ?? ''); break;
    }
    if (in_array($t, ['h2', 'h3', 'p', 'formula', 'quadro'], true) && $o['x'] === '') continue;
    $blocos[] = $o;
}
if (!$blocos) erro(422, 'Nenhum bloco válido.');

$saida = ['blocos' => $blocos];
$json = json_encode($saida, JSON_UNESCAPED_UNICODE);
if (strlen($json) > 1000000) erro(413, 'Conteúdo grande demais.');
db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')
    ->execute([$chave, $json, (int)$adm['id']]);
conteudoMudou($chave);
ok(['dados' => $saida]);
