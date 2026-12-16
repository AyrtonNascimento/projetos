<?php
/*
 * GEPTEC Studio — API. Ação em ?a=
 *   GET  config · central · tarefas · materiais&id=<item> · material&id=
 *   POST gerar · rodar · tarefa (pausar, retomar, cancelar, repetir) · salvar · novo · status · excluir · versoes · restaurar · editar_ia · template · configurar
 *   GET  cron&chave=…  execução agendada pela hospedagem (o endereço completo aparece para o administrador na Central)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_publicacoes.php';
require __DIR__ . '/_pub_studio.php';

$a = (string)($_GET['a'] ?? '');
$post = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
if ($a === 'cron') {
    if (!hash_equals(stChave(), (string)($_GET['chave'] ?? ''))) erro(403, 'Chave inválida.');
    stResponderOuTrabalhar();
}
/* pelo cron: responde logo se der; senão trabalha dentro do próprio pedido */
function stResponderOuTrabalhar(): void {
    if (function_exists('fastcgi_finish_request') || function_exists('litespeed_finish_request')) stResponderEContinuar([]);
    ok(['passos' => stTrabalhar(50)]);
}
if ($post === in_array($a, ['config', 'central', 'tarefas', 'materiais', 'material', 'versoes'], true)) erro(405, 'Método errado para esta ação.');
if ($post && ($_SERVER['HTTP_X_PUB'] ?? '') !== '1') erro(403, 'Pedido recusado.');
[$u, $perfil] = pubExige('criar');
$in = $post ? entradaJson(6000000) : [];
$n = fn(string $k): int => (int)($in[$k] ?? $_GET[$k] ?? 0);
$aprova = pubAprova($perfil);

function stMaterial(int $id, array $u, string $perfil, bool $gravar = true): array {
    $m = pubUm('SELECT * FROM pub_materiais WHERE id = ?', [$id]) ?? erro(404, 'Material não encontrado.');
    $i = pubItemEditavel((int)$m['item_id'], $u, $perfil, false);
    if ($gravar && $m['status'] === 'publicado' && !pubAprova($perfil)) erro(409, 'Este material já está publicado. Duplique-o para fazer outra versão.');
    return [$m, $i];
}
function stFicha(array $m, bool $dados = false): array {
    $d = pjs($m['dados']);
    $r = ['id' => (int)$m['id'], 'item_id' => (int)$m['item_id'], 'tarefa_id' => $m['tarefa_id'] ? (int)$m['tarefa_id'] : null, 'tipo' => $m['tipo'], 'forma' => stTipo($m['tipo'])[2] ?? 'blocos', 'tipo_nome' => stTipo($m['tipo'])[0] ?? $m['tipo'], 'titulo' => $m['titulo'], 'publico' => $m['publico'], 'origem' => $m['origem'],
        'status' => $m['status'], 'versao' => (int)$m['versao'], 'criado_em' => $m['criado_em'], 'atualizado_em' => $m['atualizado_em'], 'aprovado_em' => $m['aprovado_em'], 'avisos' => $d['avisos'] ?? []];
    return $dados ? $r + ['dados' => $d] : $r;
}
/* tarefas que a pessoa pode ver */
$meus = $aprova ? '1 = 1' : 'i.criado_por = ' . (int)$u['id'] . ' OR EXISTS (SELECT 1 FROM pub_item_autor ia JOIN pub_autores x ON x.id = ia.autor_id WHERE ia.item_id = i.id AND x.usuario_id = ' . (int)$u['id'] . ')';
$tarefas = function (string $onde = '1 = 1') use ($meus): array {
    return array_map(fn($t) => ['id' => (int)$t['id'], 'item_id' => (int)$t['item_id'], 'passos' => pjs($t['passos']), 'estado_nome' => ST_ESTADOS[$t['estado']] ?? $t['estado'], 'opcoes' => pjs($t['opcoes']), 'rodando' => $t['trava_ate'] !== null && $t['trava_ate'] > date('Y-m-d H:i:s', time() - 5)] + $t,
        pubTodos("SELECT t.*, i.titulo, us.nome usuario FROM pub_tarefas t JOIN pub_itens i ON i.id = t.item_id LEFT JOIN usuarios us ON us.id = t.usuario_id WHERE ($meus) AND ($onde) ORDER BY t.id DESC LIMIT 60"));
};

switch ($a) {
    case 'config':
        $c = stConfig();
        $tipos = [];
        foreach (ST_CARROSSEIS as $k => $x) $tipos[] = ['id' => "carrossel-$k", 'nome' => $x[0], 'grupo' => 'carrossel', 'forma' => 'paginas', 'sem_ia' => (bool)$x[2]];
        foreach (ST_TIPOS as $k => $x) $tipos[] = ['id' => $k, 'nome' => $x[0], 'grupo' => $x[1], 'forma' => $x[2], 'sem_ia' => $x[3]];
        ok(['tipos' => $tipos, 'modos' => ST_MODOS, 'publicos' => ST_PUBLICOS, 'formatos' => ST_FORMATOS, 'naturezas' => ST_NATUREZAS, 'estados' => ST_ESTADOS,
            'ia' => ['ativa' => $c['ia'], 'tem_chave' => $c['tem_chave'], 'modelo' => $c['modelo'], 'esforco' => $c['esforco'], 'limite_mes' => (int)$c['limite_mes'], 'usado_mes' => $c['usado_mes'], 'ligada' => (int)$c['ligada']],
            'templates' => array_map(fn($t) => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'uso' => $t['uso'], 'bloqueado' => (int)$t['bloqueado'], 'dados' => pjs($t['dados']), 'meu' => (int)$t['criado_por'] === $u['id']], pubTodos('SELECT * FROM pub_templates ORDER BY bloqueado DESC, id')),
            'aprova' => $aprova, 'admin' => $perfil === 'admin', 'pesquisador' => $perfil === 'pesquisador', 'cron' => $perfil === 'admin' ? urlSite() . '/api/publicacoes-studio.php?a=cron&chave=' . stChave() : null]);

    case 'central':
        $mat = pubTodos("SELECT m.item_id, m.status, COUNT(*) n FROM pub_materiais m JOIN pub_itens i ON i.id = m.item_id WHERE ($meus) AND m.status <> 'interno' GROUP BY m.item_id, m.status");
        $it = pubTodos("SELECT i.id, i.slug, i.titulo, i.status, i.ia_autorizada, (SELECT COUNT(*) FROM pub_paginas g WHERE g.item_id = i.id) paginas, (SELECT COUNT(*) FROM pub_material_versoes v JOIN pub_materiais m ON m.id = v.material_id WHERE m.item_id = i.id) versoes FROM pub_itens i WHERE $meus ORDER BY i.atualizado_em DESC");
        ok(['itens' => $it, 'materiais' => $mat, 'tarefas' => $tarefas()]);

    case 'tarefas': ok(['tarefas' => $tarefas()]);

    case 'materiais':
        $i = pubItemEditavel($n('id'), $u, $perfil, false);
        ok(['item' => pubCompleto($i, false) + ['ia_autorizada' => (int)$i['ia_autorizada'], 'link' => stLink($i)], 'materiais' => array_map(fn($m) => stFicha($m, true), pubTodos("SELECT * FROM pub_materiais WHERE item_id = ? AND status <> 'interno' ORDER BY id DESC LIMIT 300", [$i['id']]))]);

    case 'material':
        [$m, $i] = stMaterial($n('id'), $u, $perfil, false);
        ok(['material' => stFicha($m, true), 'item' => pubCompleto($i, false) + ['link' => stLink($i), 'ia_autorizada' => (int)$i['ia_autorizada']], 'analise' => pjs(pubUm("SELECT dados FROM pub_materiais WHERE item_id = ? AND tipo = 'analise' ORDER BY id DESC LIMIT 1", [$i['id']])['dados'] ?? '')]);

    case 'gerar':                                          // um ou vários itens
        $ids = array_slice(array_unique(array_map('intval', (array)($in['itens'] ?? []))), 0, 30);
        $modo = (string)($in['modo'] ?? ''); $tipos = $modo === 'personalizado' ? array_map('strval', (array)($in['tipos'] ?? [])) : (ST_MODOS[$modo] ?? []);
        $tipos = array_values(array_unique(array_filter($tipos, fn($t) => stTipo($t) !== null)));
        if (!$ids) erro(422, 'Escolha pelo menos uma publicação.');
        if (!$tipos) erro(422, 'Escolha pelo menos um material.');
        if (count($tipos) > 40) erro(422, 'Escolha no máximo 40 materiais por tarefa.');
        $pb = (string)($in['publico'] ?? '');
        $op = ['publico' => in_array($pb, ST_PUBLICOS, true) ? $pb : 'Comunidade externa', 'cards' => max(3, min(20, $n('cards') ?: 6)), 'formato' => in_array($in['formato'] ?? '', ST_FORMATOS, true) ? $in['formato'] : '1:1', 'tpl' => $n('tpl'), 'linguagem' => texto($in['linguagem'] ?? '', 500), 'paginas' => preg_match('/^\d{1,4}-\d{1,4}$/', (string)($in['paginas'] ?? '')) ? $in['paginas'] : ''];
        $r = [];
        foreach ($ids as $id) {
            $i = pubItemEditavel($id, $u, $perfil, false);
            $r[] = stCriarTarefa($i, $u['id'], $modo, $tipos, $op, !empty($in['avisar']));
        }
        stResponderEContinuar(['tarefas' => $r]);

    case 'rodar':                                          // a Central chama quando há tarefa parada (hospedagem sem execução solta)
        session_write_close();
        $f = 0; $fim = time() + 20;
        while (time() < $fim && ($t = stPegar())) { stPasso($t); $f++; }
        ok(['passos' => $f]);

    case 'tarefa':
        $t = $tarefas('t.id = ' . $n('id'))[0] ?? erro(404, 'Tarefa não encontrada.');
        $ac = (string)($in['acao'] ?? ''); $aberta = !in_array($t['estado'], ['revisao', 'pausada', 'cancelada', 'erro'], true);
        if ($ac === 'pausar' && $aberta) pubFaz("UPDATE pub_tarefas SET estado = 'pausada' WHERE id = ?", [$t['id']]);
        elseif ($ac === 'cancelar' && $t['estado'] !== 'revisao') pubFaz("UPDATE pub_tarefas SET estado = 'cancelada', terminado_em = NOW() WHERE id = ?", [$t['id']]);
        elseif (($ac === 'retomar' && in_array($t['estado'], ['pausada', 'erro', 'cancelada'], true)) || ($ac === 'repetir' && !$aberta)) {
            $k = isset($in['passo']) ? (int)$in['passo'] : null;   // repetir só um material, ou tudo o que falhou
            $op = pjs(pubUm('SELECT opcoes FROM pub_tarefas WHERE id = ?', [$t['id']])['opcoes']);
            $op['ia'] = stConfig()['ia'] && (int)pubUm('SELECT ia_autorizada FROM pub_itens WHERE id = ?', [$t['item_id']])['ia_autorizada'] === 1;
            foreach ($t['passos'] as $x => $p) if ($k === $x || ($k === null && in_array($p['e'], ['erro', 'fazendo', 'indisponivel'], true)) || ($p['k'] === 'acess')) $t['passos'][$x] = ['e' => 'fila', 'info' => '', 'v' => 0] + $p;
            pubFaz("UPDATE pub_tarefas SET estado = 'fila', erro = '', trava_ate = NULL, terminado_em = NULL, passos = ?, opcoes = ? WHERE id = ?", [pjt($t['passos']), pjt($op), $t['id']]);
            pubAudita($t['item_id'], "Studio: $ac tarefa {$t['id']}", $k !== null ? ($t['passos'][$k]['nome'] ?? '') : '', $u['id']);
            stResponderEContinuar([]);
        } else erro(409, 'Esta ação não vale para o estado atual da tarefa.');
        pubAudita($t['item_id'], "Studio: $ac tarefa {$t['id']}", '', $u['id']); ok();

    case 'salvar':
        [$m] = stMaterial($n('id'), $u, $perfil);
        if ((int)($in['versao'] ?? 0) !== (int)$m['versao']) erro(409, 'Outra pessoa salvou este material enquanto você editava. Recarregue para não perder o trabalho dela.');
        $forma = stTipo($m['tipo'])[2] ?? 'blocos'; $d = (array)($in['dados'] ?? []);
        $novo = stArrumar($d, $forma, stPaginas((int)$m['item_id']));
        if ($forma === 'paginas') $novo += ['tpl' => (int)($d['tpl'] ?? 0), 'formato' => in_array($d['formato'] ?? '', ST_FORMATOS, true) ? $d['formato'] : '1:1'];
        $novo['avisos'] = stAcessivel($novo, $forma, stModelo((int)($novo['tpl'] ?? 0)));
        $j = pjt($novo);
        if (strlen($j) > 5000000) erro(422, 'O material ficou grande demais.');
        pubInsere('pub_material_versoes', ['material_id' => $m['id'], 'versao' => $m['versao'], 'titulo' => $m['titulo'], 'dados' => $m['dados'], 'usuario_id' => $u['id']]);
        pubFaz('DELETE FROM pub_material_versoes WHERE material_id = ? AND versao < ?', [$m['id'], (int)$m['versao'] - 40]);
        // mudou depois de aprovado: volta para a revisão
        pubFaz("UPDATE pub_materiais SET titulo = ?, publico = ?, dados = ?, versao = versao + 1, status = 'revisao', aprovado_por = NULL, aprovado_em = NULL WHERE id = ?", [texto($in['titulo'] ?? $m['titulo'], 300) ?: $m['titulo'], texto($in['publico'] ?? $m['publico'], 60), $j, $m['id']]);
        if ($m['status'] !== 'revisao') { pubAudita((int)$m['item_id'], 'editou material aprovado', $m['titulo'] . ' (voltou para revisão)', $u['id']); pubMudou(); }
        ok(['material' => stFicha(pubUm('SELECT * FROM pub_materiais WHERE id = ?', [$m['id']]), true)]);

    case 'novo':                                           // duplicar um material ou começar um em branco
        if ($n('de')) { [$m] = stMaterial($n('de'), $u, $perfil, false); $d = ['item_id' => $m['item_id'], 'tipo' => $m['tipo'], 'titulo' => mb_substr('Cópia de ' . $m['titulo'], 0, 300), 'publico' => $m['publico'], 'dados' => $m['dados'], 'origem' => $m['origem']]; }
        else {
            $i = pubItemEditavel($n('item'), $u, $perfil, false); $tp = (string)($in['tipo'] ?? ''); $t = stTipo($tp) ?? erro(422, 'Tipo inválido.');
            $v = ['natureza' => 'sugestao', 'pagina' => '', 'trecho' => '', 'conf' => ''];
            $d = ['item_id' => $i['id'], 'tipo' => $tp, 'titulo' => mb_substr($t[0] . ' – ' . $i['titulo'], 0, 300), 'origem' => 'manual', 'dados' => pjt(match ($t[2]) {
                'paginas' => ['paginas' => [$v + ['titulo' => 'Título', 'texto' => 'Escreva aqui.', 'itens' => [], 'desenho' => 'lista', 'alt' => '']], 'tpl' => 0, 'formato' => stFormato($tp, '1:1')],
                'quiz' => ['questoes' => [$v + ['enunciado' => 'Pergunta', 'alternativas' => ['A', 'B'], 'correta' => 0, 'explicacao' => '']]], 'cartas' => ['cartas' => [$v + ['frente' => 'Termo', 'verso' => 'Definição']]],
                'dashboard' => ['componentes' => [$v + ['tipo' => 'texto', 'titulo' => 'Título', 'texto' => '', 'itens' => [], 'valor' => '', 'alt' => '']]], default => ['blocos' => [$v + ['titulo' => 'Título', 'texto' => '']]]})];
        }
        ok(['id' => pubInsere('pub_materiais', $d + ['criado_por' => $u['id']])]);

    case 'status':                                         // aprovado · publicado · recusado · revisao (vários de uma vez)
        $para = (string)($in['status'] ?? '');
        if (!in_array($para, ['aprovado', 'publicado', 'recusado', 'revisao'], true)) erro(422, 'Situação inválida.');
        if ($para === 'publicado' && !$aprova) erro(403, 'Só a coordenação publica materiais no portal.');
        if (!$aprova && $perfil !== 'pesquisador') erro(403, 'A revisão é feita por pesquisador(a) responsável ou pela coordenação.');
        $q = 0;
        foreach (array_slice((array)($in['ids'] ?? []), 0, 100) as $id) {
            [$m, $i] = stMaterial((int)$id, $u, $perfil);
            if ($para === 'publicado' && $i['status'] !== 'publicado') erro(409, 'Publique primeiro a produção “' . $i['titulo'] . '” no portal.');
            if ($para !== 'revisao' && empty($in['conferi'])) erro(422, 'Confirme que você leu o material e conferiu as fontes.');
            $ok = in_array($para, ['aprovado', 'publicado'], true);
            // imagem usada no desenho só vai ao portal se já foi liberada (direitos e texto alternativo conferidos no painel)
            if ($para === 'publicado' && preg_match_all('/"arq:(\d+)"/', (string)$m['dados'], $g)) foreach (array_unique($g[1]) as $arq) {
                $f = pubUm('SELECT nome, publico FROM pub_arquivos WHERE id = ? AND item_id = ?', [(int)$arq, $i['id']]) ?? erro(422, 'O material “' . $m['titulo'] . '” usa uma imagem que foi apagada. Troque-a no editor.');
                if (!$f['publico'] && (int)$i['capa_id'] !== (int)$arq) erro(422, 'O material “' . $m['titulo'] . '” usa a imagem “' . $f['nome'] . '”, que ainda não é pública. Confirme os direitos dela no painel, em Arquivos.');
            }
            pubFaz('UPDATE pub_materiais SET status = ?, aprovado_por = ?, aprovado_em = ? WHERE id = ?', [$para, $ok ? $u['id'] : null, $ok ? date('Y-m-d H:i:s') : null, $m['id']]);
            // os textos em linguagem simples e os três níveis passam a fazer parte da própria página da publicação
            if ($para === 'publicado' && in_array($m['tipo'], ['entenda', 'niveis'], true)) {
                $d = pjs($i['dados']);
                foreach (pjs($m['dados'])['blocos'] ?? [] as $b) if (isset(PUB_CAMPOS[$m['tipo']]['campos'][$b['campo'] ?? ''])) $d[$m['tipo']][$b['campo']] = $b['texto'];
                pubInsere('pub_versoes', ['item_id' => $i['id'], 'versao' => $i['versao'], 'dados' => pjt($i + ['autores' => pubAutoresDe([(int)$i['id']])[(int)$i['id']] ?? []]), 'usuario_id' => $u['id']]);
                pubFaz('UPDATE pub_itens SET dados = ?, versao = versao + 1 WHERE id = ?', [pjt(pubDados($d)), $i['id']]);
            }
            cacheApagar('pub_dash_' . $m['item_id']); pubAudita((int)$m['item_id'], "material $para", $m['titulo'] . (texto($in['obs'] ?? '', 300) !== '' ? ': ' . texto($in['obs'], 300) : ''), $u['id']); $q++;
        }
        pubMudou(); ok(['mudados' => $q]);

    case 'excluir':
        [$m] = stMaterial($n('id'), $u, $perfil);
        if ($m['status'] === 'publicado') erro(409, 'Tire o material do portal antes de excluir.');
        pubFaz('DELETE FROM pub_materiais WHERE id = ?', [$m['id']]); pubAudita((int)$m['item_id'], 'excluiu material', $m['titulo'], $u['id']); ok();

    case 'versoes':
        [$m] = stMaterial($n('id'), $u, $perfil, false);
        ok(['versoes' => pubTodos('SELECT v.id, v.versao, v.titulo, v.criado_em, us.nome FROM pub_material_versoes v LEFT JOIN usuarios us ON us.id = v.usuario_id WHERE v.material_id = ? ORDER BY v.versao DESC', [$m['id']])]);

    case 'restaurar':
        [$m] = stMaterial($n('id'), $u, $perfil);
        $v = pubUm('SELECT * FROM pub_material_versoes WHERE id = ? AND material_id = ?', [$n('versao_id'), $m['id']]) ?? erro(404, 'Versão não encontrada.');
        pubInsere('pub_material_versoes', ['material_id' => $m['id'], 'versao' => $m['versao'], 'titulo' => $m['titulo'], 'dados' => $m['dados'], 'usuario_id' => $u['id']]);
        pubFaz("UPDATE pub_materiais SET titulo = ?, dados = ?, versao = versao + 1, status = 'revisao', aprovado_por = NULL, aprovado_em = NULL WHERE id = ?", [$v['titulo'], $v['dados'], $m['id']]);
        pubMudou(); ok(['material' => stFicha(pubUm('SELECT * FROM pub_materiais WHERE id = ?', [$m['id']]), true)]);

    case 'editar_ia':                                      // muda só a página, o bloco ou a pergunta escolhida
        [$m, $i] = stMaterial($n('id'), $u, $perfil, false); $ped = texto($in['pedido'] ?? '', 800);
        if ($ped === '') erro(422, 'Escreva o que você quer mudar.');
        if (!(int)$i['ia_autorizada']) erro(403, 'O envio desta publicação à IA não foi autorizado. Marque a autorização no cadastro, se puder.');
        if (limiteEstourado('ps' . $u['id'], 60, 60)) erro(429, 'Muitos pedidos seguidos. Aguarde um pouco.');
        session_write_close(); @set_time_limit(300);
        $forma = stTipo($m['tipo'])[2]; $pags = stPaginas((int)$i['id']);
        if (in_array($forma, ['quiz', 'cartas'], true)) erro(422, 'Este tipo é editado à mão.');
        try {
            [$doc] = stDocumento($i, '');
            [$d] = stIA($doc, 'Reescreva SOMENTE este elemento de um material já pronto (' . (stTipo($m['tipo'])[0]) . ', público: ' . $m['publico'] . "), atendendo ao pedido da equipe sem mudar o sentido científico.\nElemento atual: " . pjt($in['elemento'] ?? []) . "\nPedido da equipe: $ped", 'elemento');
        } catch (StIndisponivel $e) { erro(503, $e->getMessage()); } catch (StFalha $e) { erro(502, $e->getMessage()); }
        ok(['elemento' => stArrumar(['blocos' => [$d]], 'blocos', $pags)['blocos'][0]]);

    case 'template':
        $t = $n('id') ? (pubUm('SELECT * FROM pub_templates WHERE id = ?', [$n('id')]) ?? erro(404, 'Modelo não encontrado.')) : null;
        if ($t && $perfil !== 'admin' && ($t['bloqueado'] || (int)$t['criado_por'] !== $u['id'])) erro(403, 'Este modelo é institucional: só o administrador altera.');
        if (!empty($in['excluir']) && $t) { pubFaz('DELETE FROM pub_templates WHERE id = ?', [$t['id']]); ok(); }
        $d = []; foreach (['fundo', 'faixa', 'cor', 'texto', 'titulo'] as $k) $d[$k] = preg_match('/^#[0-9a-f]{6}$/i', (string)($in['dados'][$k] ?? '')) ? strtolower($in['dados'][$k]) : '#0d3b66';
        $d['fonte'] = in_array($in['dados']['fonte'] ?? '', ['Nunito', 'Georgia', 'Verdana', 'Arial'], true) ? $in['dados']['fonte'] : 'Nunito'; $d['estilo'] = in_array($in['dados']['estilo'] ?? '', ['faixa', 'lateral', 'blocos'], true) ? $in['dados']['estilo'] : 'faixa';
        $c = stContraste($d['texto'], $d['fundo']); if ($c < 4.5) erro(422, 'O texto ficaria ilegível para parte das pessoas: contraste de ' . number_format($c, 1, ',', '') . ':1, e o mínimo é 4,5:1.');
        $l = ['nome' => texto($in['nome'] ?? '', 120) ?: erro(422, 'Dê um nome ao modelo.'), 'uso' => texto($in['uso'] ?? '', 60), 'dados' => pjt($d), 'bloqueado' => $perfil === 'admin' && !empty($in['bloqueado']) ? 1 : 0];
        if ($t) { pubFaz('UPDATE pub_templates SET nome = ?, uso = ?, dados = ?, bloqueado = ? WHERE id = ?', [...array_values($l), $t['id']]); ok(['id' => (int)$t['id']]); }
        ok(['id' => pubInsere('pub_templates', $l + ['criado_por' => $u['id']])]);

    case 'configurar':
        if ($perfil !== 'admin') erro(403, 'Acesso restrito ao administrador.');
        $md = texto($in['modelo'] ?? '', 60); if (!preg_match('/^[a-z0-9.-]{3,60}$/', $md)) erro(422, 'Nome de modelo inválido.');
        pubConfigGravar('studio', ['modelo' => $md, 'esforco' => in_array($in['esforco'] ?? '', ['low', 'medium', 'high'], true) ? $in['esforco'] : 'medium', 'limite_mes' => max(0, min(1000000000, $n('limite_mes'))), 'ligada' => empty($in['ligada']) ? 0 : 1]);
        pubAudita(null, 'configurou a IA', "Modelo $md", $u['id']); ok();
}
erro(404, 'Ação desconhecida.');
