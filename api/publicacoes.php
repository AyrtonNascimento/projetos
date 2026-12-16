<?php
/*
 * GEPTEC Publicações — API do portal e do painel de gestão. Ação em ?a=
 *   Público (GET):  catalogo · item&s=<slug> · dash&id= · acessos · eu
 *   Público (POST): evento · aviso
 *   Com login:      favorito · colecao · colecao_excluir
 *   Equipe (g_*):   cadastro, fluxo editorial, arquivos, versões · Coordenação: aprovar, categorias, relatórios · Admin: perfis
 * Todo POST precisa do cabeçalho X-Pub: 1 (um formulário de outro site não consegue mandar esse cabeçalho).
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_publicacoes.php';
// falha inesperada também responde em JSON, com um código para localizar a causa no registro de erros da hospedagem
set_exception_handler(function (Throwable $e): void {
    $cod = $e instanceof PDOException ? (int)($e->errorInfo[1] ?? 0) : 0;
    error_log('GEPTEC Publicações: ' . $e->getMessage() . ' em ' . basename($e->getFile()) . ':' . $e->getLine());
    erro(500, 'O servidor não conseguiu concluir. Tente de novo em um minuto.' . ($cod ? " (código $cod)" : ' (código ' . basename($e->getFile(), '.php') . ':' . $e->getLine() . ')'));
});

$a = (string)($_GET['a'] ?? '');
$post = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$so_leitura = ['catalogo', 'item', 'dash', 'acessos', 'eu', 'g_lista', 'g_item', 'g_dash', 'g_versoes', 'g_autores', 'g_perfis', 'g_avisos', 'g_recomenda', 'g_auditoria', 'g_relatorio', 'g_paginas'];
if ($post === in_array($a, $so_leitura, true)) erro(405, 'Método errado para esta ação.');
if ($post && ($_SERVER['HTTP_X_PUB'] ?? '') !== '1') erro(403, 'Pedido recusado.');
$in = $post && $a !== 'g_upload' ? entradaJson(3000000) : [];
$n = fn(string $k): int => (int)($in[$k] ?? $_GET[$k] ?? 0);

/* ---------- público ---------- */
if ($a === 'catalogo') {
    $c = cacheLer('pub_catalogo', 300);
    if ($c === null) $c = comReserva(cacheLer('pub_catalogo', 86400 * 7), function (): array {
        $its = pubTodos("SELECT * FROM pub_itens WHERE status = 'publicado' ORDER BY data_pub DESC, id DESC");
        $ids = array_column($its, 'id'); $aut = pubAutoresDe($ids); $num = pubNumeros($ids); $cats = pubCategorias(true);
        $com = array_column(pubTodos("SELECT DISTINCT item_id, 1 c FROM pub_materiais WHERE status = 'publicado' AND tipo LIKE 'carrossel%'"), 'c', 'item_id');
        $proj = [];
        foreach (pubTodos('SELECT ip.projeto_id, i.slug FROM pub_item_projeto ip JOIN pub_itens i ON i.id = ip.item_id AND i.status = \'publicado\'') as $x) $proj[(int)$x['projeto_id']][] = $x['slug'];
        $r = [
            'itens' => array_map(fn($i) => pubCartao($i, $aut, $num, $cats) + ['carrossel' => isset($com[$i['id']])], $its),
            'categorias' => array_values(pubCategorias()),
            'projetos' => array_map(fn($p) => ['id' => (int)$p['id'], 'itens' => $proj[(int)$p['id']] ?? []] + $p, pubTodos('SELECT id, nome, descricao, linhas, inicio, fim, instituicoes FROM pub_projetos WHERE ativo = 1 ORDER BY nome')),
            'trilhas' => array_map(fn($t) => ['id' => (int)$t['id'], 'itens' => array_map('intval', lista($t['itens']))] + $t, pubTodos('SELECT id, nome, descricao, itens FROM pub_colecoes WHERE trilha = 1 ORDER BY nome')),
            // quiz, glossário e curiosidades só de materiais aprovados por uma pessoa
            'ludicos' => array_map(fn($m) => ['id' => (int)$m['id'], 'item_id' => (int)$m['item_id'], 'dados' => pjs($m['dados'])] + $m,
                pubTodos("SELECT m.id, m.item_id, m.tipo, m.titulo, m.dados FROM pub_materiais m JOIN pub_itens i ON i.id = m.item_id AND i.status = 'publicado' WHERE m.status = 'publicado' AND m.tipo IN ('quiz','glossario','curiosidades','flashcards') ORDER BY m.id DESC LIMIT 60")),
            'recomenda' => pubRecomenda(),
            'gerado_em' => date('c'),
        ];
        cacheGravar('pub_catalogo', $r);
        return $r;
    });
    ok($c);
}
if ($a === 'item') {
    $i = pubUm('SELECT * FROM pub_itens WHERE slug = ?', [texto($_GET['s'] ?? '', 90)]);
    if (!$i || $i['status'] !== 'publicado') erro(404, 'Publicação não encontrada.');
    ok(['item' => pubCompleto($i, true)]);
}
if ($a === 'dash') {                                      // o que o dashboard de uma publicação busca no banco
    $c = cacheLer('pub_dash_' . $n('id'), 300);
    if ($c === null) {
        $i = pubUm("SELECT * FROM pub_itens WHERE id = ? AND status = 'publicado'", [$n('id')]);
        if (!$i) erro(404, 'Publicação não encontrada.');
        $c = pubDash($i, false); cacheGravar('pub_dash_' . $n('id'), $c);
    }
    ok($c);
}
if ($a === 'acessos') {                                   // por mês, para os gráficos públicos
    $c = cacheLer('pub_acessos', 600);
    if ($c === null) { $c = ['meses' => pubTodos("SELECT DATE_FORMAT(dia, '%Y-%m') mes, evento, COUNT(*) n FROM pub_metricas GROUP BY mes, evento ORDER BY mes")]; cacheGravar('pub_acessos', $c); }
    ok($c);
}
if ($a === 'eu') {
    $u = usuarioAtual(600);
    if (!$u) ok(['eu' => null]);
    $p = pubPerfil($u);
    ok(['eu' => ['id' => $u['id'], 'nome' => $u['nome'], 'perfil' => $p, 'cria' => pubCria($p), 'aprova' => pubAprova($p), 'admin' => $p === 'admin'],
        'favoritos' => array_map('intval', array_column(pubTodos('SELECT item_id FROM pub_favoritos WHERE usuario_id = ?', [$u['id']]), 'item_id')),
        'colecoes' => array_map(fn($c) => ['id' => (int)$c['id'], 'trilha' => (int)$c['trilha'], 'itens' => array_map('intval', lista($c['itens']))] + $c, pubTodos('SELECT id, nome, descricao, trilha, itens FROM pub_colecoes WHERE usuario_id = ? ORDER BY nome', [$u['id']]))]);
}
if ($a === 'evento') {
    $ev = (string)($in['evento'] ?? '');
    if (!in_array($ev, ['ver', 'baixar', 'compartilhar'], true) || !pubUm("SELECT id FROM pub_itens WHERE id = ? AND status = 'publicado'", [$n('id')])) erro(422, 'Evento inválido.');
    if (limiteEstourado('pm' . ipCliente(), 600, 60)) ok();
    // número aleatório do navegador, guardado só como hash que muda a cada dia: não identifica nem acompanha a pessoa
    $v = preg_replace('/[^a-z0-9]/i', '', (string)($in['v'] ?? '')) ?: ipCliente() . ($_SERVER['HTTP_USER_AGENT'] ?? '');
    pubFaz('INSERT IGNORE INTO pub_metricas (item_id, dia, evento, visitante) VALUES (?, CURDATE(), ?, ?)', [$n('id'), $ev, md5(substr($v, 0, 300) . date('Y-m-d') . segredos()['DB_PASS'])]);
    ok();
}
if ($a === 'aviso') {                                      // correção, retirada, direito autoral, acessibilidade
    $msg = pubLongo($in['mensagem'] ?? '', 3000); $tipo = (string)($in['tipo'] ?? '');
    if (!empty($in['site'])) ok();                         // campo-isca contra robôs
    if (mb_strlen($msg) < 10) erro(422, 'Conte em poucas palavras o que precisa ser corrigido.');
    if (!in_array($tipo, ['correcao', 'direitos', 'retirada', 'acessibilidade', 'sugestao', 'outro'], true)) erro(422, 'Escolha o assunto.');
    if (limiteEstourado('pa' . ipCliente(), 5, 60)) erro(429, 'Muitas mensagens seguidas. Tente de novo em uma hora.');
    pubInsere('pub_avisos', ['item_id' => pubUm('SELECT id FROM pub_itens WHERE id = ?', [$n('id')]) ? $n('id') : null, 'tipo' => $tipo, 'mensagem' => $msg, 'contato' => texto($in['contato'] ?? '', 160)]);
    ok();
}

/* ---------- com login ---------- */
if ($a === 'favorito') {
    [$u] = pubExige('login');
    if (!empty($in['tirar'])) pubFaz('DELETE FROM pub_favoritos WHERE usuario_id = ? AND item_id = ?', [$u['id'], $n('id')]);
    elseif (pubUm("SELECT id FROM pub_itens WHERE id = ? AND status = 'publicado'", [$n('id')])) pubFaz('INSERT IGNORE INTO pub_favoritos (usuario_id, item_id) VALUES (?, ?)', [$u['id'], $n('id')]);
    ok();
}
if ($a === 'colecao') {
    [$u, $p] = pubExige('login');
    $nome = texto($in['nome'] ?? '', 160);
    if ($nome === '') erro(422, 'Dê um nome à coleção.');
    $d = [$nome, texto($in['descricao'] ?? '', 600), !empty($in['trilha']) && pubAprova($p) ? 1 : 0, implode(',', array_slice(array_unique(array_filter(array_map('intval', (array)($in['itens'] ?? [])))), 0, 100))];
    if ($n('id')) { if (!pubUm('SELECT id FROM pub_colecoes WHERE id = ? AND usuario_id = ?', [$n('id'), $u['id']])) erro(404, 'Coleção não encontrada.'); pubFaz('UPDATE pub_colecoes SET nome = ?, descricao = ?, trilha = ?, itens = ? WHERE id = ?', [...$d, $n('id')]); $id = $n('id'); }
    else {
        if ((int)pubUm('SELECT COUNT(*) n FROM pub_colecoes WHERE usuario_id = ?', [$u['id']])['n'] >= 50) erro(422, 'Limite de 50 coleções por pessoa.');
        $id = pubInsere('pub_colecoes', ['usuario_id' => $u['id'], 'nome' => $d[0], 'descricao' => $d[1], 'trilha' => $d[2], 'itens' => $d[3]]);
    }
    pubMudou(); ok(['id' => $id]);
}
if ($a === 'colecao_excluir') { [$u] = pubExige('login'); pubFaz('DELETE FROM pub_colecoes WHERE id = ? AND usuario_id = ?', [$n('id'), $u['id']]); pubMudou(); ok(); }

/* ---------- equipe: cadastro ---------- */
function pubFoto(int $id): array {                         // retrato do item para o histórico
    $i = pubUm('SELECT * FROM pub_itens WHERE id = ?', [$id]);
    $i['autores'] = pubAutoresDe([$id])[$id] ?? [];
    $i['projetos'] = array_map('intval', array_column(pubTodos('SELECT projeto_id FROM pub_item_projeto WHERE item_id = ?', [$id]), 'projeto_id'));
    return $i;
}
function pubGravarAutores(int $id, array $v, bool $aprova): void {
    pubFaz('DELETE FROM pub_item_autor WHERE item_id = ?', [$id]);
    $o = 0;
    foreach (array_slice($v, 0, 60) as $x) {
        $nome = texto(is_array($x) ? ($x['nome'] ?? '') : $x, 160);
        if ($nome === '') continue;
        $x = is_array($x) ? $x : [];
        $vin = (string)($x['vinculo'] ?? 'externo');
        $novo = ['orcid' => pubOrcid($x['orcid'] ?? ''), 'lattes' => pubUrl($x['lattes'] ?? ''), 'vinculo' => in_array($vin, ['membro', 'estudante', 'externo', 'coletivo'], true) ? $vin : 'externo', 'instituicao' => texto($x['instituicao'] ?? '', 200)];
        if (!empty($x['orcid']) && $novo['orcid'] === '') erro(422, "ORCID inválido para $nome.");
        $ja = pubUm('SELECT * FROM pub_autores WHERE nome = ?', [$nome]);
        if ($ja) {
            $aid = (int)$ja['id'];
            // sem papel de aprovação, só completa o que está vazio: não troca dados de outra pessoa
            foreach ($novo as $k => $val) if ($val !== '' && $val !== $ja[$k] && ($aprova || $ja[$k] === '')) pubFaz("UPDATE pub_autores SET $k = ? WHERE id = ?", [$val, $aid]);
        } else $aid = pubInsere('pub_autores', ['nome' => $nome] + $novo);
        if (pubFaz('INSERT IGNORE INTO pub_item_autor (item_id, autor_id, ordem) VALUES (?, ?, ?)', [$id, $aid, $o + 1])) $o++;
    }
}
if ($a === 'g_lista') {
    [$u, $p] = pubExige('criar');
    $meus = pubAprova($p) ? '' : ' WHERE i.criado_por = ? OR EXISTS (SELECT 1 FROM pub_item_autor ia JOIN pub_autores x ON x.id = ia.autor_id WHERE ia.item_id = i.id AND x.usuario_id = ?)';
    $its = pubTodos("SELECT i.*, (SELECT COUNT(*) FROM pub_materiais m WHERE m.item_id = i.id AND m.status = 'revisao') pend, (SELECT COUNT(*) FROM pub_paginas g WHERE g.item_id = i.id) pags FROM pub_itens i$meus ORDER BY i.atualizado_em DESC", $meus ? [$u['id'], $u['id']] : []);
    $ids = array_column($its, 'id'); $aut = pubAutoresDe($ids); $num = pubNumeros($ids); $cats = pubCategorias(true);
    ok(['itens' => array_map(fn($i) => pubCartao($i, $aut, $num, $cats) + ['pendentes' => (int)$i['pend'], 'paginas' => (int)$i['pags'], 'checks' => array_keys(array_filter(pjs($i['checks']), fn($c) => !empty($c['ok'])))], $its),
        'categorias' => array_values($cats), 'projetos' => pubTodos('SELECT * FROM pub_projetos ORDER BY nome'),
        'campos' => PUB_CAMPOS, 'status' => PUB_STATUS, 'situacoes' => PUB_SITUACOES, 'checks' => PUB_CHECKS, 'licencas' => PUB_LICENCAS, 'niveis' => PUB_NIVEIS, 'acessib' => PUB_ACESSIB, 'redes' => PUB_REDES, 'naturezas' => PUB_NATUREZAS, 'perfis' => PUB_PERFIS,
        'avisos' => pubAprova($p) ? (int)pubUm('SELECT COUNT(*) n FROM pub_avisos WHERE resolvido = 0')['n'] : 0]);
}
if ($a === 'g_item') {
    [$u, $p] = pubExige('criar');
    $i = pubItemEditavel($n('id'), $u, $p, false);
    ok(['item' => pubCompleto($i, false) + ['checks' => (object)pjs($i['checks']), 'ia_autorizada' => (int)$i['ia_autorizada'], 'projetos_ids' => array_map('intval', array_column(pubTodos('SELECT projeto_id FROM pub_item_projeto WHERE item_id = ?', [$i['id']]), 'projeto_id')),
        'paginas' => (int)pubUm('SELECT COUNT(*) n FROM pub_paginas WHERE item_id = ?', [$i['id']])['n']],
        'historico' => pubTodos('SELECT x.acao, x.detalhe, x.criado_em, us.nome FROM pub_auditoria x LEFT JOIN usuarios us ON us.id = x.usuario_id WHERE x.item_id = ? ORDER BY x.id DESC LIMIT 60', [$i['id']])]);
}
if ($a === 'g_dash') { [$u, $p] = pubExige('criar'); ok(pubDash(pubItemEditavel($n('id'), $u, $p, false), true)); }
if ($a === 'g_dash_salvar') {                             // partes do dashboard que a equipe preferiu não mostrar
    [$u, $p] = pubExige('criar'); $i = pubItemEditavel($n('id'), $u, $p);
    $o = array_values(array_unique(array_filter(array_map(fn($v) => texto($v, 80), array_slice((array)($in['ocultos'] ?? []), 0, 80)), 'strlen')));
    pubConfigGravar('dash_' . $i['id'], ['ocultos' => $o]);
    pubAudita((int)$i['id'], 'dashboard ajustado', count($o) . ' parte(s) oculta(s)', $u['id']);
    cacheApagar('pub_dash_' . $i['id']); ok();
}
if ($a === 'g_salvar') {
    [$u, $p] = pubExige('criar');
    $id = $n('id'); $aprova = pubAprova($p);
    $velho = $id ? pubItemEditavel($id, $u, $p) : null;
    $tit = texto($in['titulo'] ?? '', 600); $data = pubData($in['data'] ?? '');
    if ($tit === '') erro(422, 'Informe o título.');
    if ($data === '') erro(422, 'Informe a data da publicação ou produção.');
    $cat = pubUm('SELECT id, pai_id FROM pub_categorias WHERE id = ?', [$n('categoria')]);
    if (!$cat || !$cat['pai_id']) erro(422, 'Escolha a categoria.');
    foreach ([['doi', 'DOI', pubDoi($in['doi'] ?? '')], ['isbn', 'ISBN', pubIsbn($in['isbn'] ?? '')]] as [$k, $rot, $v]) { if (trim((string)($in[$k] ?? '')) !== '' && $v === '') erro(422, "$rot inválido: confira o número."); $val[$k] = $v; }
    $issn = strtoupper((string)preg_replace('/[^0-9Xx]/', '', (string)($in['issn'] ?? '')));
    if ($issn !== '') {
        $s = 0; for ($k = 0; $k < 7 && strlen($issn) === 8; $k++) $s += (int)$issn[$k] * (8 - $k);
        $dv = (11 - $s % 11) % 11;
        if (strlen($issn) !== 8 || ($dv === 10 ? 'X' : (string)$dv) !== $issn[7]) erro(422, 'ISSN inválido: confira o número.');
        $issn = substr($issn, 0, 4) . '-' . substr($issn, 4);
    }
    if ($val['doi'] !== '' && ($d = pubUm('SELECT titulo FROM pub_itens WHERE doi = ? AND id <> ?', [$val['doi'], $id]))) erro(409, 'Este DOI já está cadastrado em “' . $d['titulo'] . '”.');
    $sit = (string)($in['situacao'] ?? 'outro');
    $pai = $n('pai');
    $reg = ['titulo' => $tit, 'subtitulo' => texto($in['subtitulo'] ?? '', 300), 'categoria_id' => (int)$cat['id'], 'situacao' => isset(PUB_SITUACOES[$sit]) ? $sit : 'outro', 'data_pub' => $data,
        'resumo' => pubLongo($in['resumo'] ?? '', 12000), 'descricao' => texto($in['descricao'] ?? '', 600), 'palavras' => implode('; ', array_slice(array_filter(array_map(fn($x) => texto($x, 80), (array)($in['palavras'] ?? [])), 'strlen'), 0, 12)),
        'doi' => $val['doi'], 'isbn' => $val['isbn'], 'issn' => $issn, 'licenca' => isset(PUB_LICENCAS[(string)($in['licenca'] ?? '')]) ? (string)($in['licenca'] ?? '') : '', 'acesso' => in_array($in['acesso'] ?? '', ['aberto', 'restrito', 'pago'], true) ? $in['acesso'] : 'aberto',
        'niveis' => implode('|', array_values(array_intersect(PUB_NIVEIS, (array)($in['niveis'] ?? [])))), 'acessib' => implode(',', array_values(array_intersect(array_keys(PUB_ACESSIB), (array)($in['acessib'] ?? [])))), 'linhas' => pubLinhas($in['linhas'] ?? []),
        'pai_id' => $pai && $pai !== $id && pubUm('SELECT id FROM pub_itens WHERE id = ?', [$pai]) ? $pai : null, 'valida_id' => (string)preg_replace('/[^a-z0-9_-]/i', '', texto($in['valida'] ?? '', 40)),
        'dados' => pjt(pubDados($in['dados'] ?? [])), 'redes' => pjt(pubRedes($in['redes'] ?? [])), 'ia_autorizada' => empty($in['ia_autorizada']) ? 0 : 1];
    $pdo = pub(); $pdo->beginTransaction();
    if ($id) {
        if (isset($in['versao']) && (int)$in['versao'] !== (int)$velho['versao']) { $pdo->rollBack(); erro(409, 'Outra pessoa salvou esta produção enquanto você editava. Recarregue para ver a versão atual.'); }
        pubInsere('pub_versoes', ['item_id' => $id, 'versao' => $velho['versao'], 'dados' => pjt(pubFoto($id)), 'usuario_id' => $u['id']]);
        pubFaz('UPDATE pub_itens SET ' . implode(', ', array_map(fn($k) => "$k = ?", array_keys($reg))) . ', versao = versao + 1 WHERE id = ?', [...array_values($reg), $id]);
        $mudou = array_keys(array_filter($reg, fn($v, $k) => (string)$v !== (string)($velho[$k] ?? ''), ARRAY_FILTER_USE_BOTH));
        pubAudita($id, 'editou', $mudou ? 'Campos: ' . implode(', ', $mudou) : 'Autores ou projetos', $u['id']);
    } else {
        $id = pubInsere('pub_itens', $reg + ['slug' => pubSlugLivre($tit), 'criado_por' => $u['id']]);
        pubAudita($id, 'cadastrou', texto($in['origem'] ?? 'Cadastro manual', 200), $u['id']);
    }
    pubGravarAutores($id, (array)($in['autores'] ?? []), $aprova);
    pubFaz('DELETE FROM pub_item_projeto WHERE item_id = ?', [$id]);
    foreach (array_unique(array_map('intval', (array)($in['projetos'] ?? []))) as $pj) if (pubUm('SELECT id FROM pub_projetos WHERE id = ?', [$pj])) pubFaz('INSERT INTO pub_item_projeto VALUES (?, ?)', [$id, $pj]);
    $pdo->commit(); pubMudou();
    ok(['id' => $id, 'versao' => (int)pubUm('SELECT versao FROM pub_itens WHERE id = ?', [$id])['versao']]);
}
if ($a === 'g_status') {
    [$u, $p] = pubExige('criar');
    $i = pubItemEditavel($n('id'), $u, $p, false); $id = (int)$i['id'];
    $para = (string)($in['status'] ?? ''); $obs = texto($in['obs'] ?? '', 500); $aprova = pubAprova($p);
    if ($para === $i['status']) ok(['status' => $para]);   // pedido repetido: a resposta do primeiro se perdeu no caminho
    $pode = ['rascunho' => ['em_revisao'], 'ajustes' => ['em_revisao'], 'em_revisao' => $aprova ? ['ajustes', 'publicado'] : ['rascunho'], 'publicado' => $aprova ? ['retirado', 'rascunho'] : [], 'retirado' => $aprova ? ['rascunho', 'publicado'] : []][$i['status']];
    if (!in_array($para, $pode, true)) erro(409, 'Essa mudança de situação não é possível agora.');
    if (in_array($para, ['ajustes', 'retirado'], true) && $obs === '') erro(422, 'Escreva o motivo: ele fica no histórico.');
    if ($para === 'em_revisao' && !pubUm('SELECT 1 FROM pub_item_autor WHERE item_id = ?', [$id])) erro(422, 'Informe pelo menos um autor antes de enviar para revisão.');
    if ($para === 'publicado') {
        $ck = pjs($i['checks']);
        $falta = array_filter(PUB_CHECKS, fn($k) => empty($ck[$k]['ok']), ARRAY_FILTER_USE_KEY);
        if ($falta) erro(422, 'Faltam conferências: ' . implode(', ', $falta) . '.');
        if ($i['linhas'] === '') erro(422, 'Indique pelo menos uma Linha de Pesquisa.');
    }
    // enviar de novo para revisão recomeça as conferências: o conteúdo pode ter mudado
    // a condição fica no PHP: comparar parâmetro com texto dentro do SQL dá erro 1267 no banco da hospedagem
    pubFaz('UPDATE pub_itens SET status = ?' . (['em_revisao' => ', checks = NULL', 'publicado' => ', publicado_em = COALESCE(publicado_em, NOW())'][$para] ?? '') . ' WHERE id = ?', [$para, $id]);
    pubAudita($id, PUB_STATUS[$para], $obs, $u['id']); cacheApagar('pub_dash_' . $id); pubMudou(); ok(['status' => $para]);
}
if ($a === 'g_check') {
    [$u, $p] = pubExige('aprovar');
    $i = pubItemEditavel($n('id'), $u, $p); $k = (string)($in['check'] ?? '');
    if (!isset(PUB_CHECKS[$k])) erro(422, 'Conferência inválida.');
    $ck = pjs($i['checks']);
    $ck[$k] = ['ok' => !empty($in['ok']), 'por' => $u['nome'], 'em' => date('Y-m-d H:i'), 'obs' => texto($in['obs'] ?? '', 400)];
    pubFaz('UPDATE pub_itens SET checks = ? WHERE id = ?', [pjt($ck), $i['id']]);
    pubAudita((int)$i['id'], (empty($in['ok']) ? 'desfez conferência: ' : 'conferiu: ') . PUB_CHECKS[$k], $ck[$k]['obs'], $u['id']);
    ok(['checks' => $ck]);
}
if ($a === 'g_excluir') {
    [$u, $p] = pubExige('criar');
    $i = pubItemEditavel($n('id'), $u, $p);
    if (in_array($i['status'], ['publicado', 'em_revisao'], true)) erro(409, 'Só dá para excluir rascunho ou item retirado.');
    pubFaz('DELETE FROM pub_itens WHERE id = ?', [$i['id']]);
    pubAudita(null, 'excluiu', $i['titulo'], $u['id']); pubMudou(); ok();
}
if ($a === 'g_versoes') {
    [$u, $p] = pubExige('criar');
    $i = pubItemEditavel($n('id'), $u, $p, false);
    ok(['atual' => (int)$i['versao'], 'versoes' => array_map(fn($v) => ['dados' => pjs($v['dados'])] + $v, pubTodos('SELECT v.id, v.versao, v.dados, v.criado_em, us.nome FROM pub_versoes v LEFT JOIN usuarios us ON us.id = v.usuario_id WHERE v.item_id = ? ORDER BY v.versao DESC LIMIT 40', [$i['id']]))]);
}
if ($a === 'g_restaurar') {
    [$u, $p] = pubExige('criar');
    $i = pubItemEditavel($n('id'), $u, $p); $id = (int)$i['id'];
    $v = pubUm('SELECT * FROM pub_versoes WHERE id = ? AND item_id = ?', [$n('versao_id'), $id]) ?? erro(404, 'Versão não encontrada.');
    $d = pjs($v['dados']); $cols = ['titulo', 'subtitulo', 'categoria_id', 'situacao', 'data_pub', 'resumo', 'descricao', 'palavras', 'doi', 'isbn', 'issn', 'licenca', 'acesso', 'niveis', 'acessib', 'linhas', 'valida_id', 'dados', 'redes'];
    $pdo = pub(); $pdo->beginTransaction();
    pubInsere('pub_versoes', ['item_id' => $id, 'versao' => $i['versao'], 'dados' => pjt(pubFoto($id)), 'usuario_id' => $u['id']]);
    pubFaz('UPDATE pub_itens SET ' . implode(', ', array_map(fn($k) => "$k = ?", $cols)) . ', versao = versao + 1 WHERE id = ?', [...array_map(fn($k) => $d[$k] ?? '', $cols), $id]);
    pubGravarAutores($id, $d['autores'] ?? [], false);
    pubAudita($id, 'restaurou versão', 'Versão ' . $v['versao'], $u['id']);
    $pdo->commit(); pubMudou(); ok();
}

/* ---------- arquivos e texto extraído ---------- */
if ($a === 'g_upload') {
    [$u, $p] = pubExige('criar');
    $id = (int)($_POST['id'] ?? 0); pubItemEditavel($id, $u, $p);
    $f = $_FILES['arquivo'] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK) erro(422, in_array($f['error'] ?? 0, [1, 2], true) ? 'Arquivo maior que o limite do servidor (' . ini_get('upload_max_filesize') . ').' : 'O arquivo não chegou inteiro. Tente de novo.');
    if ($f['size'] > PUB_ARQ_MAX || $f['size'] < 1) erro(422, 'O limite é de ' . round(PUB_ARQ_MAX / 1e6) . ' MB por arquivo. Para vídeos maiores, use o link do YouTube.');
    if ((int)pubUm('SELECT COALESCE(SUM(tamanho), 0) n FROM pub_arquivos WHERE item_id = ?', [$id])['n'] + $f['size'] > 150000000) erro(422, 'Esta produção já chegou a 150 MB de arquivos. Apague algum antes.');
    // o tipo vem do conteúdo; a extensão só desempata formatos que são ZIP por dentro ou não têm assinatura
    $ext = strtolower(pathinfo((string)$f['name'], PATHINFO_EXTENSION));
    $mime = (string)(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $ini = (string)file_get_contents($f['tmp_name'], false, null, 0, 4);
    if ($ini === 'glTF') $mime = 'model/gltf-binary';
    elseif ($ext === 'stl' && in_array($mime, ['application/octet-stream', 'text/plain', 'application/sla', 'model/stl'], true)) $mime = 'model/stl';
    elseif (str_starts_with($ini, "PK") && ($m = array_search($ext, PUB_MIMES, true)) && in_array($ext, ['docx', 'pptx', 'xlsx', 'zip'], true)) $mime = $m;
    elseif ($ext === 'csv' && str_starts_with($mime, 'text/')) $mime = 'text/csv';
    if (!isset(PUB_MIMES[$mime])) erro(422, 'Tipo de arquivo não aceito. Use PDF, Word, PowerPoint, Excel, CSV, TXT, JPG, PNG, WebP, GIF, MP3, MP4, GLB, STL ou ZIP.');
    $nome = pubSlug(pathinfo((string)$f['name'], PATHINFO_FILENAME)) . '.' . PUB_MIMES[$mime];
    $aid = pubGuardarArquivo($id, $f['tmp_name'], $nome, $mime, ['titulo' => texto($_POST['titulo'] ?? pathinfo((string)$f['name'], PATHINFO_FILENAME), 200), 'alt' => texto($_POST['alt'] ?? '', 600), 'origem' => texto($_POST['origem'] ?? '', 200), 'criado_por' => $u['id']]);
    if (!empty($_POST['capa']) && str_starts_with($mime, 'image/')) pubFaz('UPDATE pub_itens SET capa_id = ? WHERE id = ?', [$aid, $id]);
    pubAudita($id, 'enviou arquivo', $nome, $u['id']); pubMudou();
    ok(['arquivo' => ['id' => $aid, 'nome' => $nome, 'mime' => $mime, 'tamanho' => $f['size'], 'publico' => 0]]);
}
if ($a === 'g_arquivo') {                                  // título, texto alternativo, público, capa, excluir
    [$u, $p] = pubExige('criar');
    $f = pubUm('SELECT * FROM pub_arquivos WHERE id = ?', [$n('arquivo')]) ?? erro(404, 'Arquivo não encontrado.');
    $i = pubItemEditavel((int)$f['item_id'], $u, $p);
    if (!empty($in['excluir'])) {
        pubFaz('DELETE FROM pub_arquivos WHERE id = ?', [$f['id']]);
        pubFaz('UPDATE pub_itens SET capa_id = NULL WHERE id = ? AND capa_id = ?', [$i['id'], $f['id']]);
        pubAudita((int)$i['id'], 'excluiu arquivo', $f['nome'], $u['id']);
    } else {
        $pb = !empty($in['publico']) ? 1 : 0; $alt = texto($in['alt'] ?? $f['alt'], 600);
        if ($pb && !$f['publico'] && empty($in['direitos'])) erro(422, 'Confirme que o grupo tem autorização para distribuir este arquivo.');
        if ($pb && str_starts_with($f['mime'], 'image/') && $alt === '') erro(422, 'Escreva o texto alternativo da imagem antes de torná-la pública.');
        pubFaz('UPDATE pub_arquivos SET titulo = ?, alt = ?, origem = ?, publico = ? WHERE id = ?', [texto($in['titulo'] ?? $f['titulo'], 200), $alt, texto($in['origem'] ?? $f['origem'], 200), $pb, $f['id']]);
        if (isset($in['capa']) && str_starts_with($f['mime'], 'image/')) pubFaz('UPDATE pub_itens SET capa_id = ? WHERE id = ?', [$in['capa'] ? $f['id'] : null, $i['id']]);
        if ($pb !== (int)$f['publico']) pubAudita((int)$i['id'], $pb ? 'liberou arquivo ao público' : 'fechou arquivo', $f['nome'] . ($pb ? ' (autorização de distribuição confirmada)' : ''), $u['id']);
    }
    pubMudou(); ok();
}
if ($a === 'g_paginas') {
    [$u, $p] = pubExige('criar'); pubItemEditavel($n('id'), $u, $p, false);
    ok(['paginas' => pubTodos('SELECT pagina, rotulo, texto, ocr FROM pub_paginas WHERE item_id = ? ORDER BY pagina', [$n('id')])]);
}
if ($a === 'g_paginas_salvar') {
    [$u, $p] = pubExige('criar'); $i = pubItemEditavel($n('id'), $u, $p, false);
    $pdo = pub(); $pdo->beginTransaction();
    if (!empty($in['inicio'])) pubFaz('DELETE FROM pub_paginas WHERE item_id = ?', [$i['id']]);
    $q = 0;
    foreach (array_slice((array)($in['paginas'] ?? []), 0, 400) as $g) {
        if (!is_array($g) || ($pg = (int)($g['pagina'] ?? 0)) < 1 || $pg > 3000) continue;
        pubFaz('REPLACE INTO pub_paginas (item_id, pagina, rotulo, texto, ocr) VALUES (?, ?, ?, ?, ?)', [$i['id'], $pg, texto($g['rotulo'] ?? $pg, 20), pubLongo($g['texto'] ?? '', 60000), empty($g['ocr']) ? 0 : 1]); $q++;
    }
    $pdo->commit();
    if (!empty($in['fim'])) pubAudita((int)$i['id'], 'extraiu texto', (int)pubUm('SELECT COUNT(*) n FROM pub_paginas WHERE item_id = ?', [$i['id']])['n'] . ' páginas' . (empty($in['ocr']) ? '' : ' (com reconhecimento óptico: conferir)'), $u['id']);
    ok(['gravadas' => $q]);
}

/* Metadados de um link (OJS, EduCAPES, repositórios). Só endereços públicos: nunca a rede interna do servidor. */
function pubBaixar(string $url): array {
    if (!function_exists('curl_init')) erro(503, 'O servidor não tem a extensão cURL: a importação por link não está disponível.');
    for ($salto = 0; $salto < 4; $salto++) {
        $x = parse_url($url); $h = strtolower((string)($x['host'] ?? '')); $pt = (int)($x['port'] ?? (($x['scheme'] ?? '') === 'http' ? 80 : 443));
        if (!in_array($x['scheme'] ?? '', ['http', 'https'], true) || $h === '' || !in_array($pt, [80, 443], true)) erro(422, 'Link inválido.');
        $ip = filter_var($h, FILTER_VALIDATE_IP) ? $h : gethostbyname($h);
        if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) erro(422, 'Este endereço não pode ser consultado.');
        $corpo = ''; $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_RESOLVE => ["$h:$pt:$ip"], CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 20, CURLOPT_USERAGENT => 'GEPTEC-Publicacoes/1.0', CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_WRITEFUNCTION => function ($c, $b) use (&$corpo) { $corpo .= $b; return strlen($corpo) > 800000 ? 0 : strlen($b); }]);
        curl_exec($c); $st = (int)curl_getinfo($c, CURLINFO_RESPONSE_CODE); $ir = (string)curl_getinfo($c, CURLINFO_REDIRECT_URL); $tp = (string)curl_getinfo($c, CURLINFO_CONTENT_TYPE);
        if ($st >= 300 && $st < 400 && $ir !== '') { $url = $ir; continue; }
        if ($st !== 200 || $corpo === '') erro(502, 'O site não respondeu' . ($st ? " (código $st)" : '') . '. Preencha à mão ou tente o DOI.');
        if (!str_contains($tp, 'html')) erro(422, 'O link não abre uma página. Se for um PDF, baixe e envie o arquivo.');
        return [$corpo, $url, $tp];
    }
    erro(502, 'O link redireciona vezes demais.');
}
if ($a === 'g_link') {
    [$u] = pubExige('criar');
    if (limiteEstourado('pl' . $u['id'], 40, 60)) erro(429, 'Muitas consultas seguidas. Aguarde um pouco.');
    [$html, $final, $tp] = pubBaixar(pubUrl($in['url'] ?? '') ?: erro(422, 'Cole um link que comece com http:// ou https://'));
    if (!preg_match('/charset=["\']?utf-?8/i', $tp . substr($html, 0, 3000))) $html = mb_convert_encoding($html, 'UTF-8', 'UTF-8, ISO-8859-1');
    $meta = [];
    preg_match_all('/<meta\s[^>]*>/i', $html, $mm);
    foreach ($mm[0] as $t) if (preg_match('/(?:name|property)\s*=\s*["\']([^"\']+)["\']/i', $t, $k) && preg_match('/content\s*=\s*(?:"([^"]*)"|\'([^\']*)\')/i', $t, $v)) $meta[strtolower($k[1])][] = mb_substr(trim(html_entity_decode(($v[1] ?? '') . ($v[2] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8')), 0, 12000);
    $um = function (string ...$ks) use ($meta) { foreach ($ks as $k) if (!empty($meta[$k][0])) return $meta[$k][0]; return ''; };
    $data = str_replace('/', '-', $um('citation_publication_date', 'citation_date', 'dc.date.issued', 'dcterms.issued', 'dc.date', 'article:published_time'));
    preg_match('/<title[^>]*>(.*?)<\/title>/is', $html, $ti);
    ok(['meta' => ['titulo' => $um('citation_title', 'dc.title', 'dcterms.title', 'og:title') ?: texto(html_entity_decode($ti[1] ?? '', ENT_QUOTES | ENT_HTML5, 'UTF-8'), 600), 'autores' => array_slice($meta['citation_author'] ?? $meta['dc.creator.personalname'] ?? $meta['dc.creator'] ?? $meta['dcterms.creator'] ?? [], 0, 60),
        'veiculo' => $um('citation_journal_title', 'citation_conference_title', 'citation_publisher', 'dc.source', 'dc.publisher'), 'volume' => $um('citation_volume'), 'numero' => $um('citation_issue'),
        'paginas' => trim($um('citation_firstpage') . '-' . $um('citation_lastpage'), '-'), 'doi' => pubDoi($um('citation_doi', 'dc.identifier.doi', 'dc.identifier')), 'issn' => $um('citation_issn'), 'isbn' => $um('citation_isbn'),
        'resumo' => $um('dc.description', 'dcterms.abstract', 'dc.description.abstract', 'citation_abstract', 'og:description', 'description'), 'data' => preg_match('/^\d{4}(-\d{1,2}){0,2}/', $data, $dm) ? $dm[0] : '', 'licenca' => $um('dc.rights'), 'url' => $final]]);
}

/* ---------- coordenação ---------- */
if ($a === 'g_autores') { pubExige('criar'); ok(['autores' => pubTodos('SELECT a.*, (SELECT COUNT(*) FROM pub_item_autor ia WHERE ia.autor_id = a.id) itens FROM pub_autores a ORDER BY a.nome')]); }
if ($a === 'g_autor_salvar') {
    [$u] = pubExige('aprovar');
    $v = (string)($in['vinculo'] ?? 'externo'); $o = pubOrcid($in['orcid'] ?? '');
    if (!empty($in['orcid']) && $o === '') erro(422, 'ORCID inválido.');
    $us = $n('usuario_id'); $nome = texto($in['nome'] ?? '', 160);
    if ($nome === '' || pubUm('SELECT id FROM pub_autores WHERE nome = ? AND id <> ?', [$nome, $n('id')])) erro(422, 'Nome vazio ou já usado por outro cadastro.');
    pubFaz('UPDATE pub_autores SET nome = ?, orcid = ?, lattes = ?, vinculo = ?, instituicao = ?, usuario_id = ? WHERE id = ?', [$nome, $o, pubUrl($in['lattes'] ?? ''), in_array($v, ['membro', 'estudante', 'externo', 'coletivo'], true) ? $v : 'externo', texto($in['instituicao'] ?? '', 200), $us && pubUm('SELECT id FROM usuarios WHERE id = ?', [$us]) ? $us : null, $n('id')]);
    pubAudita(null, 'editou autor', $nome, $u['id']); pubMudou(); ok();
}
if ($a === 'g_categoria') {
    [$u] = pubExige('aprovar');
    $nome = texto($in['nome'] ?? '', 120); $nat = (string)($in['natureza'] ?? 'material'); $pai = $n('pai_id') ?: null;
    if ($nome === '') erro(422, 'Dê um nome à categoria.');
    if ($pai && !pubUm('SELECT id FROM pub_categorias WHERE id = ? AND pai_id IS NULL', [$pai])) erro(422, 'Escolha um grupo válido.');
    $d = ['nome' => $nome, 'icone' => mb_substr(trim((string)($in['icone'] ?? '')), 0, 8), 'natureza' => isset(PUB_NATUREZAS[$nat]) ? $nat : 'material', 'ordem' => $n('ordem'), 'ativo' => empty($in['ativo']) ? 0 : 1];
    if ($n('id')) pubFaz('UPDATE pub_categorias SET nome = ?, icone = ?, natureza = ?, ordem = ?, ativo = ? WHERE id = ?', [...array_values($d), $n('id')]);
    else pubInsere('pub_categorias', $d + ['pai_id' => $pai]);
    pubAudita(null, 'categoria', $nome, $u['id']); pubMudou(); ok();
}
if ($a === 'g_projeto') {
    [$u] = pubExige('criar'); $nome = texto($in['nome'] ?? '', 300);
    if ($nome === '') erro(422, 'Dê um nome ao projeto.');
    $d = ['nome' => $nome, 'descricao' => pubLongo($in['descricao'] ?? '', 4000), 'linhas' => pubLinhas($in['linhas'] ?? []), 'inicio' => pubData($in['inicio'] ?? '') ?: null, 'fim' => pubData($in['fim'] ?? '') ?: null, 'instituicoes' => texto($in['instituicoes'] ?? '', 400), 'ativo' => empty($in['inativo']) ? 1 : 0];
    if ($n('id')) { pubExige('aprovar'); pubFaz('UPDATE pub_projetos SET ' . implode(', ', array_map(fn($k) => "$k = ?", array_keys($d))) . ' WHERE id = ?', [...array_values($d), $n('id')]); $id = $n('id'); } else $id = pubInsere('pub_projetos', $d);
    pubAudita(null, 'projeto', $nome, $u['id']); pubMudou(); ok(['id' => $id]);
}
if ($a === 'g_avisos') { pubExige('aprovar'); ok(['avisos' => pubTodos('SELECT v.*, i.titulo FROM pub_avisos v LEFT JOIN pub_itens i ON i.id = v.item_id ORDER BY v.resolvido, v.id DESC LIMIT 300')]); }
if ($a === 'g_aviso_resolver') { [$u] = pubExige('aprovar'); pubFaz('UPDATE pub_avisos SET resolvido = ? WHERE id = ?', [empty($in['reabrir']) ? 1 : 0, $n('id')]); ok(); }
if ($a === 'g_recomenda') { pubExige('aprovar'); ok(['recomenda' => pubRecomenda()]); }
if ($a === 'g_recomenda_salvar') {                        // curadoria da página GEPTEC Recomenda
    [$u] = pubExige('aprovar');
    $ids = array_map('intval', array_column(pubTodos("SELECT id FROM pub_itens WHERE status = 'publicado'"), 'id'));
    $fora = array_values(array_intersect($ids, array_map('intval', (array)($in['fora'] ?? [])))); $mot = [];
    foreach ((array)($in['motivos'] ?? []) as $id => $t) if (in_array((int)$id, $ids, true) && ($t = pubLongo($t, 400)) !== '') $mot[(int)$id] = $t;
    $s = $n('semana');
    if ($s && (!in_array($s, $ids, true) || in_array($s, $fora, true))) erro(422, 'A obra da semana precisa estar na página.');
    pubConfigGravar('recomenda', ['fora' => $fora, 'motivos' => (object)$mot, 'semana' => $s ? ['id' => $s, 'ate' => pubData($in['ate'] ?? '')] : null]);
    pubAudita(null, 'curadoria do GEPTEC Recomenda', (count($ids) - count($fora)) . ' obra(s) na página' . ($s ? ", obra da semana: $s" : ', obra da semana em rodízio'), (int)$u['id']); pubMudou(); ok();
}
if ($a === 'g_auditoria') { pubExige('aprovar'); ok(['auditoria' => pubTodos('SELECT x.*, us.nome, i.titulo FROM pub_auditoria x LEFT JOIN usuarios us ON us.id = x.usuario_id LEFT JOIN pub_itens i ON i.id = x.item_id ORDER BY x.id DESC LIMIT 400')]); }
if ($a === 'g_relatorio') {
    pubExige('aprovar');
    $de = pubData($_GET['de'] ?? '') ?: '2000-01-01'; $ate = pubData($_GET['ate'] ?? '') ?: date('Y-m-d');
    ok(['de' => $de, 'ate' => $ate, 'metricas' => pubTodos('SELECT item_id, evento, COUNT(*) n FROM pub_metricas WHERE dia BETWEEN ? AND ? GROUP BY item_id, evento', [$de, $ate]),
        'dias' => pubTodos('SELECT dia, evento, COUNT(*) n FROM pub_metricas WHERE dia BETWEEN ? AND ? GROUP BY dia, evento ORDER BY dia', [$de, $ate]),
        'projetos' => pubTodos('SELECT ip.item_id, p.nome FROM pub_item_projeto ip JOIN pub_projetos p ON p.id = ip.projeto_id'), 'primeiro_dia' => pubUm('SELECT MIN(dia) d FROM pub_metricas')['d']]);
}

/* ---------- administrador: perfis ---------- */
if ($a === 'g_perfis') {
    pubExige('admin'); $q = texto($_GET['q'] ?? '', 80);
    ok(['pessoas' => pubTodos('SELECT u.id, u.nome, u.email, u.admin, p.perfil FROM usuarios u LEFT JOIN pub_perfis p ON p.usuario_id = u.id WHERE ' . ($q === '' ? 'p.perfil IS NOT NULL OR u.admin = 1' : '(u.nome LIKE ? OR u.email LIKE ?)') . ' ORDER BY u.nome LIMIT 60', $q === '' ? [] : ["%$q%", "%$q%"])]);
}
if ($a === 'g_perfil_salvar') {
    [$u] = pubExige('admin'); $pf = (string)($in['perfil'] ?? ''); $x = pubUm('SELECT id, nome FROM usuarios WHERE id = ?', [$n('id')]) ?? erro(404, 'Conta não encontrada.');
    if ($pf === '') pubFaz('DELETE FROM pub_perfis WHERE usuario_id = ?', [$x['id']]);
    elseif (isset(PUB_PERFIS[$pf])) pubFaz('INSERT INTO pub_perfis (usuario_id, perfil) VALUES (?, ?) ON DUPLICATE KEY UPDATE perfil = VALUES(perfil)', [$x['id'], $pf]);
    else erro(422, 'Perfil inválido.');
    pubAudita(null, 'mudou perfil', $x['nome'] . ': ' . (PUB_PERFIS[$pf] ?? 'sem perfil'), $u['id']); ok();
}
erro(404, 'Ação desconhecida.');
