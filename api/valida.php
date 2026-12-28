<?php
/*
 * GEPTEC Valida — API da validação de produtos educacionais.
 * Uso: valida.php?a=<ação>&p=<produto>. GET lê; POST (JSON) grava. Regras e tabelas em _valida.php.
 *   Público:       catalogo · produto · form · arquivo (só evidência publicada) · responder · meucodigo
 *   Com login:     eu · minhas · acompanhar (instituição parceira)
 *   Pesquisador:   painel · respostas · salvar_produto · etapa · coleta_salvar · coleta_situacao · importar
 *                  resposta_excluir · descartar · codigos · versao · evidencia · evidencia_apagar · relatorio
 *   Administrador: central · criar_produto · etica · equipe · publicar · evidencia_publicar · relatorio_aprovar
 *                  perfil_salvar · perfil_apagar
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_valida.php';

$a = (string)($_GET['a'] ?? '');
$post = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$pid = (string)($_GET['p'] ?? '');
if ($pid !== '' && !preg_match('/^[a-z0-9_-]{1,40}$/', $pid)) erro(404, 'Produto desconhecido.');
const SO_LEITURA = ['catalogo', 'produto', 'form', 'arquivo', 'eu', 'minhas', 'acompanhar', 'painel', 'respostas', 'central'];
if (in_array($a, SO_LEITURA, true) === $post) erro(405, 'Método não permitido.');

function produtoPublico(array $l): array {
    return ['id' => $l['id'], 'codigo' => $l['codigo'], 'nome' => $l['nome'], 'pasta' => $l['pasta'], 'categoria' => $l['categoria'],
        'subcategoria' => $l['subcategoria'], 'linhas' => array_map('intval', lista($l['linhas'])), 'icone' => $l['icone'],
        'versao' => $l['versao'], 'ficha' => (object)js($l['ficha']), 'etapas' => (object)js($l['etapas']),
        'publico' => $l['publico'] ? js($l['publico']) : null, 'atualizado_em' => $l['atualizado_em']];
}
function mudou(string $pid = ''): void { cacheApagar('valida_catalogo'); if ($pid !== '') cacheApagar('valida_p_' . $pid); }
function coletaDe(int $id, string $pid): array {
    $st = db()->prepare('SELECT * FROM valida_coletas WHERE id = ? AND produto_id = ?');
    $st->execute([$id, $pid]);
    $c = $st->fetch();
    if (!$c) erro(404, 'Coleta não encontrada neste produto.');
    return $c;
}

/* ======================= leitura pública ======================= */
if ($a === 'catalogo') {
    $c = cacheLer('valida_catalogo', 300) ?? comReserva(cacheLer('valida_catalogo', 86400 * 30), function (): array {
        $pdo = db();
        garantirValida($pdo);
        descobrirProjetos($pdo);
        $c = ['piloto' => !liberado('*'), 'produtos' => array_map('produtoPublico', $pdo->query('SELECT * FROM valida_produtos WHERE ativo = 1 ORDER BY codigo')->fetchAll())];
        cacheGravar('valida_catalogo', $c);
        return $c;
    });
    ok($c);
}
if ($a === 'produto') {
    $c = cacheLer('valida_p_' . $pid, 300) ?? comReserva(cacheLer('valida_p_' . $pid, 86400 * 30), function () use ($pid): array {
        garantirValida(db());
        $p = produtoOu404($pid);
        $c = ['produto' => produtoPublico($p)];
        cacheGravar('valida_p_' . $pid, $c);
        return $c;
    });
    ok(['produto' => $c['produto']]);
}

garantirValida(db());

if ($a === 'arquivo') {
    $st = db()->prepare('SELECT produto_id, mime, dados, publicada FROM valida_evidencias WHERE id = ? AND dados IS NOT NULL');
    $st->execute([(int)($_GET['id'] ?? 0)]);
    $f = $st->fetch();
    if (!$f) erro(404, 'Arquivo não encontrado.');
    if (!(int)$f['publicada']) exigirGestao($f['produto_id']);
    header('Content-Type: ' . $f['mime']);
    header('Content-Length: ' . strlen($f['dados']));
    header('Cache-Control: private, max-age=3600');
    echo $f['dados'];
    exit;
}

/* Coleta aberta, pelo link ou QR Code. */
function coletaAberta(string $token): array {
    $st = db()->prepare('SELECT c.*, p.nome, p.icone, p.pasta FROM valida_coletas c JOIN valida_produtos p ON p.id = c.produto_id WHERE c.token = ?');
    $st->execute([$token]);
    $c = $st->fetch();
    if (!$c) erro(404, 'Formulário não encontrado. Confira o link.');
    if ($c['situacao'] !== 'aberta') erro(410, 'Este formulário não está recebendo respostas agora.');
    $c['etica'] = null;
    $externa = in_array($c['etapa'], V_ETAPAS_EXTERNAS, true);
    if ($externa) {
        $c['etica'] = eticaVigente($c['produto_id']);
        if (!$c['etica']) erro(410, 'Este formulário está suspenso: não há parecer ético em vigor.');
    }
    // etapa interna e registros do pesquisador: só a equipe responde
    if (!$externa || $c['publico'] === 'pesquisador' || $c['publico'] === 'membro') {
        $eq = equipeDe(exigirLogin());
        if (!gere($eq, $c['produto_id']) && !($c['publico'] === 'membro' && array_filter($eq['perfis'] ?? [], fn($p) => recebe($p, $c)))) erro(403, 'Este formulário é só para a equipe do GEPTEC.');
    }
    return $c;
}
if ($a === 'form') {
    $c = coletaAberta((string)($_GET['t'] ?? ''));
    $cfg = js($c['config']);
    $itens = [];
    foreach ($cfg['itens'] as $i) { unset($i['correta'], $i['original'], $i['justificativa']); $itens[] = $i; }   // o gabarito não vai para o navegador
    ok(['form' => ['titulo' => $c['titulo'], 'produto' => $c['nome'], 'produto_id' => $c['produto_id'], 'icone' => $c['icone'], 'pasta' => $c['pasta'], 'versao' => $c['versao'],
        'etapa' => $c['etapa'], 'publico' => $c['publico'], 'rodada' => (int)$c['rodada'], 'instrumento' => $c['instrumento'],
        'intro' => $cfg['intro'] ?? '', 'minutos' => $cfg['minutos'] ?? 15, 'material' => $cfg['material'] ?? '', 'itens' => $itens,
        'caae' => $c['etica']['caae'] ?? '', 'parecer' => $c['etica']['parecer'] ?? '']]);
}
if ($a === 'responder') {
    $in = entradaJson(12000000);
    if (!empty($in['site'])) ok(['codigo' => 'E00']);                       // campo-isca preenchido: robô
    if (limiteEstourado('vr' . ipCliente(), 400, 60)) erro(429, 'Muitos envios deste endereço. Aguarde alguns minutos.');   // a turma toda sai pelo mesmo IP
    $c = coletaAberta((string)($in['t'] ?? ''));
    $cons = (string)($in['consentimento'] ?? '');
    $interno = in_array($c['publico'], ['pesquisador', 'membro'], true);
    if (!$interno && !in_array($cons, $c['publico'] === 'estudante' ? ['tale+tcle', 'tcle'] : ['tcle'], true)) erro(422, 'Para participar da pesquisa é preciso aceitar o termo.');
    $cod = trim((string)($in['codigo'] ?? ''));
    $part = null;
    if ($cod !== '') {
        $part = participantePorCodigo($c['produto_id'], $c['publico'], $cod);
        if (!$part) erro(422, 'Código pessoal não encontrado. Confira as letras e os números, ou deixe em branco para receber um novo.');
        $st = db()->prepare('SELECT 1 FROM valida_respostas WHERE coleta_id = ? AND participante_id = ?');
        $st->execute([$c['id'], $part['id']]);
        if ($st->fetchColumn()) erro(409, 'Este código já respondeu a este formulário.');
    }
    $guardar = function (string $mime, string $bin, string $titulo) use ($c): int {
        db()->prepare("INSERT INTO valida_evidencias (produto_id, coleta_id, versao, etapa, tipo, titulo, data, mime, dados, autorizacao) VALUES (?,?,?,?,'anexo',?,CURDATE(),?,?,'Anexo de resposta (interno)')")
            ->execute([$c['produto_id'], $c['id'], $c['versao'], $c['etapa'], mb_substr($titulo, 0, 200), $mime, $bin]);
        return (int)db()->lastInsertId();
    };
    $resp = respostasLimpas(js($c['config'])['itens'], $in['respostas'] ?? null, $guardar);
    if (!$resp) erro(422, 'Responda pelo menos uma pergunta antes de enviar.');
    $part = $part ?? novoParticipante($c['produto_id'], $c['publico']);
    $seg = (int)($in['segundos'] ?? 0);
    $st = db()->prepare('INSERT IGNORE INTO valida_respostas (coleta_id, participante_id, respostas, consentimento, segundos) VALUES (?,?,?,?,?)');
    $st->execute([$c['id'], $part['id'], json_encode((object)$resp, JSON_UNESCAPED_UNICODE), $interno ? '' : $cons, $seg > 0 && $seg < 86400 ? $seg : null]);
    if (!$st->rowCount()) erro(409, 'Este código já respondeu a este formulário.');
    ok(['codigo' => $part['completo']]);
}

/* Quem já respondeu em outro aparelho digita o código e recebe a lista do que fez. Não usa nem registra a conta. */
if ($a === 'meucodigo') {
    if (limiteEstourado('vk' . ipCliente(), 60, 10)) erro(429, 'Muitas tentativas. Aguarde alguns minutos.');
    $cod = strtoupper((string)preg_replace('/\s/', '', (string)(entradaJson()['codigo'] ?? '')));
    $pub = array_search(substr($cod, 0, 1), V_PUBLICOS, true);
    $part = $pub ? participantePorCodigo($pid, $pub, $cod) : null;
    if (!$part) erro(404, 'Código não encontrado neste produto. Confira as letras e os números.');
    $st = db()->prepare('SELECT c.token, c.titulo, c.instrumento, c.etapa, c.publico, c.rodada, c.config FROM valida_respostas r JOIN valida_coletas c ON c.id = r.coleta_id WHERE r.participante_id = ? ORDER BY r.id');
    $st->execute([$part['id']]);
    ok(['codigo' => $part['completo'], 'feitas' => array_map(function ($c) { $c['minutos'] = (int)(js($c['config'])['minutos'] ?? 10); unset($c['config']); return $c; }, $st->fetchAll())]);
}

/* ======================= com login ======================= */
if ($a === 'eu') {
    $u = usuarioAtual();
    $eq = equipeDe($u);
    ok(['usuario' => $u ? ['id' => $u['id'], 'nome' => $u['nome'], 'tipo' => $u['tipo']] : null, 'papel' => $eq['papel'] ?? 'visitante', 'produtos' => $eq['produtos'] ?? '', 'perfis' => $eq['perfis'] ?? []]);
}
if ($a === 'minhas') {   // avaliações abertas para os perfis de quem entrou, cada uma com os perfis que a recebem
    $eq = equipeDe(exigirLogin());
    $ps = $eq['perfis'] ?? [];
    if (($eq['papel'] ?? '') === 'admin') $ps[] = ['papel' => 'admin', 'produtos' => '*', 'publicos' => ['membro', 'pesquisador'], 'etapas' => [], 'instrumentos' => []];
    $l = $ps ? db()->query("SELECT c.produto_id, c.titulo, c.token, c.etapa, c.publico, c.instrumento, c.rodada, JSON_UNQUOTE(JSON_EXTRACT(c.config, '$.minutos')) AS minutos, p.nome FROM valida_coletas c JOIN valida_produtos p ON p.id = c.produto_id WHERE c.situacao = 'aberta' ORDER BY c.aberta_em DESC LIMIT 300")->fetchAll() : [];
    $l = array_map(fn($x) => $x + ['perfis' => array_column(array_filter($ps, fn($p) => recebe($p, $x)), 'papel')], $l);
    ok(['coletas' => array_values(array_filter($l, fn($x) => (bool)$x['perfis']))]);
}

if ($a === 'acompanhar') {   // a instituição parceira vê o que o administrador publicou
    $eq = equipeDe(exigirLogin());
    if (!gere($eq, $pid) && !array_filter($eq['perfis'] ?? [], fn($x) => $x['papel'] === 'instituicao' && cobre($x['produtos'], $pid))) erro(403, 'Sua conta não acompanha este produto.');
    $st = db()->prepare('SELECT id, versao, etapa, tipo, titulo, descricao, autoria, data, link, mime FROM valida_evidencias WHERE produto_id = ? AND publicada = 1 ORDER BY data DESC');
    $st->execute([$pid]);
    ok(['evidencias' => $st->fetchAll()]);
}

/* ======================= pesquisador ======================= */
if ($a === 'painel') {
    $u = exigirGestao($pid);
    $p = produtoOu404($pid);
    $q = function (string $sql) use ($pid): array { $st = db()->prepare($sql); $st->execute([$pid]); return $st->fetchAll(); };
    $cols = array_map(function ($c) {
        $c['config'] = js($c['config']);
        foreach (['id', 'rodada', 'respostas'] as $k) $c[$k] = (int)$c[$k];
        return $c;
    }, $q('SELECT c.*, (SELECT COUNT(*) FROM valida_respostas r WHERE r.coleta_id = c.id) AS respostas FROM valida_coletas c WHERE c.produto_id = ? ORDER BY c.id DESC'));
    // quantas pessoas cadastradas recebem cada coleta; a tela não mostra quem são, para proteger o anonimato
    $eqs = array_filter(array_map(fn($l) => ($r = perfilResolvido($l)) ? $r + ['u' => $l['usuario_id']] : null, db()->query('SELECT usuario_id, papel, produtos, direcao FROM valida_equipe')->fetchAll()));
    foreach ($cols as &$c) $c['alcance'] = count(array_unique(array_column(array_filter($eqs, fn($x) => recebe($x, $c)), 'u')));
    unset($c);
    ok(['papel' => $u['papel'], 'produto' => produtoPublico($p), 'perfis' => array_values(perfisDef()), 'coletas' => $cols, 'etica' => eticaVigente($pid),
        'versoes' => $q('SELECT * FROM valida_versoes WHERE produto_id = ? ORDER BY data DESC, id DESC'),
        'evidencias' => $q('SELECT id, coleta_id, versao, etapa, tipo, titulo, descricao, autoria, data, pessoas, autorizacao, link, mime, publicada FROM valida_evidencias WHERE produto_id = ? ORDER BY data DESC, id DESC'),
        'relatorios' => $q('SELECT id, versao, tipo, titulo, situacao, aprovado_em, criado_em, conteudo FROM valida_relatorios WHERE produto_id = ? ORDER BY id DESC LIMIT 40')]);
}
if ($a === 'respostas') {   // todas as respostas de uma versão do produto, já sem identificação
    exigirGestao($pid);
    $st = db()->prepare('SELECT r.id, r.coleta_id, r.respostas, r.origem, r.segundos, r.excluida, r.criada_em, t.publico, t.numero
        FROM valida_respostas r JOIN valida_coletas c ON c.id = r.coleta_id JOIN valida_participantes t ON t.id = r.participante_id
        WHERE c.produto_id = ? AND c.versao = ? ORDER BY r.id');
    $st->execute([$pid, texto($_GET['v'] ?? '', 20)]);
    ok(['respostas' => array_map(fn($r) => ['id' => (int)$r['id'], 'coleta' => (int)$r['coleta_id'], 'codigo' => codigoPart($r['publico'], (int)$r['numero']),
        'r' => (object)js($r['respostas']), 'origem' => $r['origem'], 'segundos' => $r['segundos'] === null ? null : (int)$r['segundos'], 'excluida' => $r['excluida'], 'em' => $r['criada_em']], $st->fetchAll())]);
}

$in = $post ? entradaJson(16000000) : [];

if ($a === 'salvar_produto') {
    exigirGestao($pid);
    produtoOu404($pid);
    $f = is_array($in['ficha'] ?? null) ? $in['ficha'] : [];
    $ficha = [];
    foreach (['descricao', 'autores', 'area', 'conteudos', 'bncc', 'objetivos', 'publico', 'nivel', 'referencial', 'tempo', 'jogadores', 'recursos', 'custo', 'acessibilidade', 'manual', 'link', 'arquivos', 'justificativa_hibrido'] as $k)
        if (($t = longo($f[$k] ?? '', 3000)) !== '') $ficha[$k] = $t;
    foreach (['manual', 'link'] as $k) if (isset($ficha[$k]) && !preg_match('#^https?://\S+$#i', $ficha[$k])) erro(422, 'Os campos de link precisam começar com http:// ou https://');
    if (is_array($f['expectativas'] ?? null)) $ficha['expectativas'] = array_values(array_filter(array_map(fn($x) => longo($x, 300), array_slice($f['expectativas'], 0, 8)), 'strlen'));
    if (is_array($f['hibrido'] ?? null)) $ficha['hibrido'] = array_values(array_intersect(['A', 'B', 'C', 'D'], $f['hibrido']));
    if (!empty($ficha['hibrido']) && empty($ficha['justificativa_hibrido'])) erro(422, 'Produto híbrido: justifique a escolha dos instrumentos.');
    $nome = texto($in['nome'] ?? '', 160);
    if ($nome === '') erro(422, 'Informe o nome do produto.');
    $cat = in_array($in['categoria'] ?? '', ['A', 'B', 'C', 'D'], true) ? $in['categoria'] : 'B';
    db()->prepare('UPDATE valida_produtos SET nome = ?, categoria = ?, subcategoria = ?, linhas = ?, ficha = ? WHERE id = ?')
        ->execute([$nome, $cat, texto($in['subcategoria'] ?? '', 80), linhasOk($in['linhas'] ?? []), json_encode((object)$ficha, JSON_UNESCAPED_UNICODE), $pid]);
    auditar('ficha', $pid);
    mudou($pid);
    ok();
}
if ($a === 'etapa') {   // a decisão é do pesquisador; o sistema registra quando e por quê
    exigirGestao($pid);
    $p = produtoOu404($pid);
    $e = (string)($in['etapa'] ?? '');
    $s = (string)($in['situacao'] ?? '');
    if (!in_array($e, V_ETAPAS, true) || !in_array($s, ['pendente', 'andamento', 'revisao', 'concluida'], true)) erro(422, 'Etapa inválida.');
    if ($s !== 'pendente') exigirEtica($pid, $e);
    $nota = longo($in['nota'] ?? '', 1000);
    $et = js($p['etapas']);
    if ($s === 'concluida') {
        foreach (V_ETAPAS as $x) { if ($x === $e) break; if (($et['e' . $x]['s'] ?? '') !== 'concluida') erro(409, 'A validação é sequencial: conclua antes a etapa ' . $x . '.'); }
        if ($nota === '') erro(422, 'Escreva a justificativa da decisão.');
    } else {   // reabrir uma etapa põe as seguintes em revisão
        $depois = false;
        foreach (V_ETAPAS as $x) { if ($depois && ($et['e' . $x]['s'] ?? '') === 'concluida') $et['e' . $x]['s'] = 'revisao'; if ($x === $e) $depois = true; }
    }
    $et['e' . $e] = ['s' => $s, 'em' => date('Y-m-d'), 'nota' => $nota, 'versao' => $p['versao']];
    db()->prepare('UPDATE valida_produtos SET etapas = ? WHERE id = ?')->execute([json_encode((object)$et, JSON_UNESCAPED_UNICODE), $pid]);
    auditar('etapa', $pid, "Etapa $e: $s. $nota");
    mudou($pid);
    ok(['etapas' => (object)$et]);
}
if ($a === 'coleta_salvar') {
    $u = exigirGestao($pid);
    $p = produtoOu404($pid);
    $e = (string)($in['etapa'] ?? '');
    $pub = (string)($in['publico'] ?? '');
    if (!in_array($e, V_ETAPAS, true) || !isset(V_PUBLICOS[$pub])) erro(422, 'Etapa ou público inválido.');
    // juízes, professores e estudantes são participantes externos: nunca numa etapa sem exigência ética
    if (in_array($pub, ['juiz', 'professor', 'estudante'], true) && !in_array($e, V_ETAPAS_EXTERNAS, true)) erro(422, 'Juízes, professores e estudantes só participam das etapas 2 a 4.');
    $rod = max(1, min(3, (int)($in['rodada'] ?? 1)));   // técnica Delphi: no máximo 3 rodadas
    $mat = (string)($in['material'] ?? '');
    $cfg = ['itens' => itensLimpos($in['itens'] ?? null), 'intro' => longo($in['intro'] ?? '', 2000), 'minutos' => max(1, min(240, (int)($in['minutos'] ?? 15))),
            'material' => preg_match('#^https?://\S+$#i', $mat) ? mb_substr($mat, 0, 400) : '',
            'instrumento_versao' => texto($in['instrumento_versao'] ?? '', 60), 'adaptacoes' => livre($in['adaptacoes'] ?? [])];
    foreach ($cfg['itens'] as $i) if (!empty($i['original']) && empty($i['justificativa'])) erro(422, 'Justifique a adaptação do item ' . $i['c'] . '.');
    $json = json_encode($cfg, JSON_UNESCAPED_UNICODE);
    $tit = texto($in['titulo'] ?? '', 200) ?: 'Coleta';
    $id = (int)($in['id'] ?? 0);
    if ($id) {
        if (coletaDe($id, $pid)['situacao'] !== 'rascunho') erro(409, 'Só rascunhos podem ser editados. O instrumento aplicado não muda depois de aberto.');
        db()->prepare('UPDATE valida_coletas SET etapa = ?, publico = ?, rodada = ?, titulo = ?, config = ? WHERE id = ?')->execute([$e, $pub, $rod, $tit, $json, $id]);
    } else {
        db()->prepare('INSERT INTO valida_coletas (produto_id, versao, etapa, instrumento, publico, rodada, titulo, token, config, criada_por) VALUES (?,?,?,?,?,?,?,?,?,?)')
            ->execute([$pid, $p['versao'], $e, texto($in['instrumento'] ?? 'livre', 24), $pub, $rod, $tit, bin2hex(random_bytes(10)), $json, $u['id']]);
        $id = (int)db()->lastInsertId();
    }
    auditar('coleta_salvar', $pid, "#$id $tit");
    ok(['id' => $id]);
}
if ($a === 'coleta_situacao') {
    exigirGestao($pid);
    $c = coletaDe((int)($in['id'] ?? 0), $pid);
    $s = (string)($in['situacao'] ?? '');
    if ($s === 'aberta') {
        if ($c['situacao'] === 'descartada') erro(409, 'Os dados desta coleta já foram descartados.');
        $et = exigirEtica($pid, $c['etapa']);
        db()->prepare("UPDATE valida_coletas SET situacao = 'aberta', etica_id = ?, aberta_em = COALESCE(aberta_em, NOW()), encerrada_em = NULL WHERE id = ?")->execute([$et, $c['id']]);
    } elseif ($s === 'encerrada') {
        db()->prepare("UPDATE valida_coletas SET situacao = 'encerrada', encerrada_em = NOW() WHERE id = ? AND situacao = 'aberta'")->execute([$c['id']]);
    } elseif ($s === 'apagar') {
        $st = db()->prepare('SELECT COUNT(*) FROM valida_respostas WHERE coleta_id = ?');
        $st->execute([$c['id']]);
        if ((int)$st->fetchColumn()) erro(409, 'Esta coleta já tem respostas. Encerre-a ou use o descarte dos dados.');
        db()->prepare('DELETE FROM valida_coletas WHERE id = ?')->execute([$c['id']]);
    } else erro(422, 'Situação inválida.');
    auditar('coleta_' . $s, $pid, '#' . $c['id'] . ' ' . $c['titulo']);
    ok();
}
if ($a === 'importar') {   // respostas de Google/Microsoft Forms ou papel: mesmas regras éticas e de conferência
    exigirGestao($pid);
    $c = coletaDe((int)($in['id'] ?? 0), $pid);
    if (!in_array($c['situacao'], ['aberta', 'encerrada'], true)) erro(409, 'Abra a coleta antes de importar respostas.');
    exigirEtica($pid, $c['etapa']);
    if (($in['declaracao'] ?? false) !== true) erro(422, 'Confirme que todos os participantes importados assinaram os termos exigidos.');
    $itens = array_values(array_filter(js($c['config'])['itens'], fn($i) => $i['tipo'] !== 'foto'));
    $prontas = [];
    foreach (array_slice((array)($in['linhas'] ?? []), 0, 500) as $k => $l) {   // confere tudo antes de gravar a primeira
        $r = respostasLimpas($itens, $l['r'] ?? null, fn() => 0);
        if (!$r) continue;
        $cod = trim((string)($l['codigo'] ?? ''));
        $part = $cod !== '' ? participantePorCodigo($pid, $c['publico'], $cod) : null;
        if ($cod !== '' && !$part) erro(422, 'Linha ' . ((int)$k + 1) . ': código pessoal não encontrado (' . mb_substr($cod, 0, 20) . ').');
        $prontas[] = [$part, $r];
    }
    $n = 0;
    $st = db()->prepare("INSERT IGNORE INTO valida_respostas (coleta_id, participante_id, respostas, consentimento, origem) VALUES (?,?,?,'declarado','importada')");
    foreach ($prontas as [$part, $r]) {
        $part = $part ?? novoParticipante($pid, $c['publico']);
        $st->execute([$c['id'], $part['id'], json_encode((object)$r, JSON_UNESCAPED_UNICODE)]);
        $n += $st->rowCount();
    }
    auditar('importar', $pid, "#{$c['id']}: $n respostas");
    ok(['importadas' => $n]);
}
if ($a === 'resposta_excluir') {   // tira da análise (com motivo); o dado original não é alterado
    exigirGestao($pid);
    $m = texto($in['motivo'] ?? '', 200);
    db()->prepare('UPDATE valida_respostas r JOIN valida_coletas c ON c.id = r.coleta_id SET r.excluida = ? WHERE r.id = ? AND c.produto_id = ?')->execute([$m, (int)($in['id'] ?? 0), $pid]);
    auditar($m === '' ? 'resposta_voltou' : 'resposta_excluida', $pid, '#' . (int)($in['id'] ?? 0) . ' ' . $m);
    ok();
}
if ($a === 'descartar') {   // retirada da nuvem depois do download (TCLE, Seção 8.2)
    exigirGestao($pid);
    $c = coletaDe((int)($in['id'] ?? 0), $pid);
    if ($c['situacao'] !== 'encerrada') erro(409, 'Encerre a coleta antes de descartar os dados.');
    if (($in['confirma'] ?? '') !== 'DESCARTAR') erro(422, 'Digite DESCARTAR para confirmar.');
    db()->beginTransaction();
    $st = db()->prepare('DELETE FROM valida_respostas WHERE coleta_id = ?');
    $st->execute([$c['id']]);
    $n = $st->rowCount();
    db()->prepare("DELETE FROM valida_evidencias WHERE coleta_id = ? AND tipo = 'anexo'")->execute([$c['id']]);
    db()->prepare("UPDATE valida_coletas SET situacao = 'descartada' WHERE id = ?")->execute([$c['id']]);
    db()->commit();
    auditar('descartar', $pid, "#{$c['id']}: $n respostas retiradas do servidor");
    ok(['apagadas' => $n]);
}
if ($a === 'codigos') {   // cartões com códigos pessoais, para ligar pré e pós-teste ou as rodadas Delphi
    exigirGestao($pid);
    $pub = (string)($in['publico'] ?? '');
    if (!isset(V_PUBLICOS[$pub])) erro(422, 'Público inválido.');
    $l = [];
    for ($i = max(1, min(60, (int)($in['n'] ?? 10))); $i > 0; $i--) $l[] = novoParticipante($pid, $pub)['completo'];
    auditar('codigos', $pid, count($l) . ' códigos de ' . $pub);
    ok(['codigos' => $l]);
}
if ($a === 'versao') {
    $u = exigirGestao($pid);
    $p = produtoOu404($pid);
    $alt = longo($in['alteracao'] ?? '', 3000);
    $mot = longo($in['motivo'] ?? '', 3000);
    $v = texto($in['versao'] ?? $p['versao'], 20);
    if ($alt === '' || !preg_match('/^\d+(\.\d+){0,3}$/', $v)) erro(422, 'Informe a alteração e o número da versão (ex.: 1.1).');
    $dec = ($in['decisao'] ?? '') === 'nao' ? 'nao' : 'acatada';
    if ($dec === 'nao' && $mot === '') erro(422, 'Sugestão não acatada: escreva a justificativa.');
    db()->prepare('INSERT INTO valida_versoes (produto_id, versao, data, sugestao, origem, decisao, alteracao, motivo, responsavel) VALUES (?,?,?,?,?,?,?,?,?)')
        ->execute([$pid, $v, dataOk($in['data'] ?? '') ?? date('Y-m-d'), longo($in['sugestao'] ?? '', 3000), texto($in['origem'] ?? '', 80), $dec, $alt, $mot, texto($in['responsavel'] ?? '', 160) ?: $u['nome']]);
    if (!empty($in['atual']) && $v !== $p['versao']) db()->prepare('UPDATE valida_produtos SET versao = ? WHERE id = ?')->execute([$v, $pid]);
    auditar('versao', $pid, "v$v");
    mudou($pid);
    ok();
}
if ($a === 'evidencia') {
    $u = exigirGestao($pid);
    $p = produtoOu404($pid);
    $tit = texto($in['titulo'] ?? '', 200);
    if ($tit === '') erro(422, 'Dê um título à evidência.');
    $pessoas = !empty($in['pessoas']);
    $aut = texto($in['autorizacao'] ?? '', 200);
    if ($pessoas && $aut === '') erro(422, 'Há pessoas identificáveis: informe qual autorização de imagem e voz cobre este registro.');
    $link = (string)($in['link'] ?? '');
    $link = preg_match('#^https?://\S+$#i', $link) ? mb_substr($link, 0, 400) : '';
    $mime = ''; $bin = null;
    if (!empty($in['arquivo'])) [$mime, $bin] = arquivoDe((string)$in['arquivo'], ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/x-m4a', 'video/mp4', 'video/webm'], 6000000);
    if ($bin === null && $link === '') erro(422, 'Envie um arquivo ou informe um link.');
    $et = (string)($in['etapa'] ?? '0');
    db()->prepare('INSERT INTO valida_evidencias (produto_id, versao, etapa, tipo, titulo, descricao, autoria, data, pessoas, autorizacao, link, mime, dados) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$pid, texto($in['versao'] ?? $p['versao'], 20), in_array($et, V_ETAPAS, true) ? $et : '0', in_array($in['tipo'] ?? '', ['foto', 'experimento', 'prototipo', 'impressao3d', 'tela', 'partida', 'documento', 'audio', 'video', 'diario'], true) ? $in['tipo'] : 'foto',
                   $tit, longo($in['descricao'] ?? '', 3000), texto($in['autoria'] ?? '', 160) ?: $u['nome'], dataOk($in['data'] ?? '') ?? date('Y-m-d'), $pessoas ? 1 : 0, $aut, $link, $mime, $bin]);
    $novo = (int)db()->lastInsertId();
    auditar('evidencia', $pid, $tit);
    ok(['id' => $novo]);
}
if ($a === 'evidencia_apagar') {
    exigirGestao($pid);
    db()->prepare("DELETE FROM valida_evidencias WHERE id = ? AND produto_id = ? AND tipo <> 'anexo'")->execute([(int)($in['id'] ?? 0), $pid]);
    auditar('evidencia_apagada', $pid, '#' . (int)($in['id'] ?? 0));
    mudou($pid);
    ok();
}
if ($a === 'relatorio') {
    exigirGestao($pid);
    $p = produtoOu404($pid);
    $html = (string)($in['conteudo'] ?? '');
    if ($html === '' || strlen($html) > 3000000) erro(422, 'Relatório vazio ou grande demais.');
    db()->prepare('INSERT INTO valida_relatorios (produto_id, versao, tipo, titulo, conteudo) VALUES (?,?,?,?,?)')
        ->execute([$pid, texto($in['versao'] ?? $p['versao'], 20), texto($in['tipo'] ?? '', 40), texto($in['titulo'] ?? '', 300) ?: 'Relatório', $html]);
    $novo = (int)db()->lastInsertId();
    auditar('relatorio', $pid, texto($in['titulo'] ?? '', 200));
    ok(['id' => $novo]);
}

/* ======================= administrador ======================= */
$adm = exigirAdmin();

if ($a === 'central') {
    $l = fn(string $sql): array => db()->query($sql)->fetchAll();
    ok(['etica' => array_map(function ($e) { $e['documentos'] = js($e['documentos']); return $e; }, $l('SELECT * FROM valida_etica ORDER BY id DESC')),
        'perfis' => array_values(perfisDef()),
        'equipe' => array_map(fn($e) => ['direcao' => direcaoOk(js($e['direcao']))] + $e, $l('SELECT e.usuario_id, e.papel, e.produtos, e.direcao, u.nome, u.email, u.tipo, u.responsavel FROM valida_equipe e JOIN usuarios u ON u.id = e.usuario_id ORDER BY u.nome, u.id')),
        // contas criadas como instituição que ainda não têm produto vinculado
        'instituicoes' => $l("SELECT u.id, u.nome, u.email, u.tipo, u.responsavel, u.criado_em FROM usuarios u WHERE u.tipo = 'instituicao' AND NOT EXISTS (SELECT 1 FROM valida_equipe e WHERE e.usuario_id = u.id) ORDER BY u.id DESC LIMIT 200"),
        'auditoria' => $l('SELECT a.quando, a.acao, a.produto_id, a.detalhe, u.nome FROM valida_auditoria a LEFT JOIN usuarios u ON u.id = a.usuario_id ORDER BY a.id DESC LIMIT 300'),
        'coletas' => $l('SELECT c.id, c.produto_id, c.versao, c.etapa, c.publico, c.instrumento, c.situacao, (SELECT COUNT(*) FROM valida_respostas r WHERE r.coleta_id = c.id) AS respostas FROM valida_coletas c ORDER BY c.id DESC'),
        'avaliadores' => $l('SELECT t.produto_id, t.publico, COUNT(DISTINCT t.id) AS n FROM valida_participantes t JOIN valida_respostas r ON r.participante_id = t.id GROUP BY t.produto_id, t.publico'),
        'evidencias' => $l("SELECT produto_id, id, titulo, tipo, versao, etapa, data, publicada, mime, link FROM valida_evidencias WHERE tipo <> 'anexo' ORDER BY id DESC LIMIT 400"),
        'relatorios' => $l('SELECT id, produto_id, versao, tipo, titulo, situacao, criado_em FROM valida_relatorios ORDER BY id DESC LIMIT 300')]);
}
if ($a === 'criar_produto') {
    $nome = texto($in['nome'] ?? '', 160);
    if ($nome === '') erro(422, 'Informe o nome do produto.');
    $s = strtr(mb_strtolower($nome), ['á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'é' => 'e', 'ê' => 'e', 'í' => 'i', 'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ú' => 'u', 'ü' => 'u', 'ç' => 'c']);
    $id = trim(substr((string)preg_replace('/[^a-z0-9]+/', '-', $s), 0, 40), '-');
    if ($id === '') $id = 'p' . bin2hex(random_bytes(4));
    $cat = in_array($in['categoria'] ?? '', ['A', 'B', 'C', 'D'], true) ? $in['categoria'] : 'B';
    if (!criarProduto(db(), $id, $nome, '', $cat, texto($in['subcategoria'] ?? '', 80), linhasOk($in['linhas'] ?? []), ['descricao' => longo($in['descricao'] ?? '', 3000)], ['A' => '🎲', 'B' => '🎮', 'C' => '📚', 'D' => '🛠️'][$cat])) erro(409, 'Já existe um produto com esse nome.');
    auditar('criar_produto', $id, $nome);
    mudou();
    ok(['id' => $id]);
}
if ($a === 'etica') {
    $s = in_array($in['situacao'] ?? '', ['preparacao', 'submetido', 'pendencia', 'aprovado', 'encerrado'], true) ? $in['situacao'] : 'preparacao';
    $d = [texto($in['titulo'] ?? '', 300), $s, texto($in['caae'] ?? '', 40), texto($in['parecer'] ?? '', 40), dataOk($in['aprovado_em'] ?? ''), dataOk($in['valido_ate'] ?? ''),
          idsProdutos($in['produtos'] ?? '*'), json_encode(livre($in['documentos'] ?? []), JSON_UNESCAPED_UNICODE), longo($in['obs'] ?? '', 3000)];
    if ($d[0] === '') erro(422, 'Informe o título do projeto.');
    if ($d[6] === '') erro(422, 'Escolha os produtos cobertos pelo parecer.');
    if ($s === 'aprovado' && ($d[2] === '' || $d[3] === '' || $d[4] === null)) erro(422, 'Para marcar como aprovado, informe o CAAE, o número do parecer e a data da aprovação.');
    $id = (int)($in['id'] ?? 0);
    if ($id) db()->prepare('UPDATE valida_etica SET titulo=?, situacao=?, caae=?, parecer=?, aprovado_em=?, valido_ate=?, produtos=?, documentos=?, obs=? WHERE id=?')->execute(array_merge($d, [$id]));
    else db()->prepare('INSERT INTO valida_etica (titulo, situacao, caae, parecer, aprovado_em, valido_ate, produtos, documentos, obs) VALUES (?,?,?,?,?,?,?,?,?)')->execute($d);
    auditar('etica', '', $s . ' ' . $d[2]);
    ok();
}
if ($a === 'equipe') {
    $emails = array_slice(array_values(array_unique(array_filter(array_map(fn($e) => mb_strtolower(texto($e, 160)), (array)($in['emails'] ?? []))))), 0, 60);
    if (!$emails) erro(422, 'Informe o e-mail da conta.');
    $novos = []; $def = perfisDef();
    foreach (array_slice((array)($in['perfis'] ?? []), 0, 40) as $p) {
        $k = is_array($p) ? (string)($p['papel'] ?? '') : '';
        if (!isset($def[$k])) erro(422, 'Perfil inválido.');
        $ps = idsProdutos($p['produtos'] ?? '*');
        if ($ps === '') erro(422, $def[$k]['nome'] . ': escolha pelo menos um produto.');
        $dir = direcaoOk($p['direcao'] ?? null);
        if ($dir) {
            $dir['etapas'] = array_values(array_intersect($dir['etapas'], etapasDoPublico($def[$k]['publicos'])));
            if (!$dir['etapas']) erro(422, $def[$k]['nome'] . ': escolha pelo menos uma etapa.');
        }
        $novos[$k] = [$ps, $dir ? json_encode($dir) : null];
    }
    $remover = !empty($in['remover']);
    if (!$remover && !$novos) erro(422, 'Marque pelo menos um perfil.');
    $acha = db()->prepare('SELECT id, nome, tipo FROM usuarios WHERE email = ?');
    $gente = []; $faltam = [];
    foreach ($emails as $e) { $acha->execute([$e]); if ($x = $acha->fetch()) $gente[] = $x; else $faltam[] = $e; }
    if (!$gente) erro(404, 'Não há conta com ' . (count($faltam) > 1 ? 'esses e-mails' : 'esse e-mail') . '. A pessoa precisa criar a conta em qualquer jogo do GEPTEC antes.');
    if (!$remover && array_diff(array_keys($novos), ['instituicao'])) foreach ($gente as $x) if ($x['tipo'] === 'instituicao') erro(422, $x['nome'] . ' é conta de instituição: só recebe o perfil ' . $def['instituicao']['nome'] . '. Quem avalia precisa de conta própria.');
    db()->beginTransaction();
    foreach ($gente as $x) {   // "trocar" refaz os perfis da pessoa; sem ele, os novos se somam aos que ela já tem
        if ($remover || !empty($in['trocar'])) db()->prepare('DELETE FROM valida_equipe WHERE usuario_id = ?')->execute([$x['id']]);
        if (!$remover) foreach ($novos as $k => [$ps, $dir]) db()->prepare('INSERT INTO valida_equipe (usuario_id, papel, produtos, direcao) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE produtos = VALUES(produtos), direcao = VALUES(direcao)')->execute([$x['id'], $k, $ps, $dir]);
        auditar('equipe', '', $remover ? 'removeu ' . $x['nome'] : 'definiu ' . $x['nome'] . ': ' . implode(', ', array_map(fn($k) => $def[$k]['nome'], array_keys($novos))));
    }
    db()->commit();
    ok(['salvos' => count($gente), 'faltam' => $faltam]);
}
if ($a === 'perfil_salvar') {   // nome, descrição, etapas e instrumentos; nos perfis de fábrica, quem responde não muda
    $id = (string)($in['id'] ?? ''); $def = perfisDef();
    if ($id !== '' && !isset($def[$id])) erro(404, 'Perfil não encontrado.');
    $nome = texto($in['nome'] ?? '', 80);
    if ($nome === '') erro(422, 'Dê um nome ao perfil.');
    foreach ($def as $d) if ($d['id'] !== $id && mb_strtolower($d['nome']) === mb_strtolower($nome)) erro(409, 'Já existe um perfil com esse nome.');
    $pub = (string)($in['publico'] ?? '');
    $pubs = $id !== '' ? $def[$id]['publicos'] : [$pub];
    if ($id === '' && !in_array($pub, ['membro', 'juiz', 'professor', 'estudante'], true)) erro(422, 'Escolha como a pessoa responde.');
    $dir = direcaoOk($in['direcao'] ?? null) ?? ['etapas' => [], 'instrumentos' => []];
    $dir['etapas'] = array_values(array_intersect($dir['etapas'], etapasDoPublico($pubs)));
    if (!$dir['etapas'] && $pubs && $id !== 'pesquisador') erro(422, 'Escolha pelo menos uma etapa.');
    $novo = $id === '';
    if ($novo) $id = 'x' . bin2hex(random_bytes(4));
    db()->prepare('INSERT INTO valida_perfis (id, nome, descricao, publico, direcao, ativo) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE nome = VALUES(nome), descricao = VALUES(descricao), direcao = VALUES(direcao), ativo = VALUES(ativo)')
        ->execute([$id, $nome, longo($in['descricao'] ?? '', 500), $pubs[0] ?? '', json_encode($dir), $id === 'pesquisador' || !empty($in['ativo']) ? 1 : 0]);
    auditar($novo ? 'perfil_criado' : 'perfil_editado', '', $nome);
    ok(['id' => $id]);
}
if ($a === 'perfil_apagar') {   // perfil criado pela coordenação é apagado; perfil de fábrica volta ao original
    $id = (string)($in['id'] ?? ''); $d = perfisDef()[$id] ?? null;
    if (!$d) erro(404, 'Perfil não encontrado.');
    $st = db()->prepare('SELECT COUNT(DISTINCT usuario_id) FROM valida_equipe WHERE papel = ?');
    $st->execute([$id]);
    if (!$d['fixo'] && ($n = (int)$st->fetchColumn())) erro(409, "Há $n pessoa(s) com este perfil. Mude o perfil delas antes de apagar.");
    db()->prepare('DELETE FROM valida_perfis WHERE id = ?')->execute([$id]);
    auditar($d['fixo'] ? 'perfil_restaurado' : 'perfil_apagado', '', $d['nome']);
    ok();
}
if ($a === 'publicar') {   // só números agregados e revisados ficam visíveis ao visitante
    produtoOu404($pid);
    $r = is_array($in['resumo'] ?? null) ? $in['resumo'] : null;
    $json = null;
    if ($r !== null) {
        $limpo = ['em' => date('Y-m-d')];
        foreach (['versao', 'texto', 'indicadores', 'zif', 'amostra', 'caae'] as $k) if (isset($r[$k])) $limpo[$k] = livre($r[$k]);
        $json = json_encode($limpo, JSON_UNESCAPED_UNICODE);
        if (strlen($json) > 300000) erro(413, 'Resumo grande demais.');
    }
    db()->prepare('UPDATE valida_produtos SET publico = ? WHERE id = ?')->execute([$json, $pid]);
    auditar($json === null ? 'despublicar' : 'publicar', $pid);
    mudou($pid);
    ok();
}
if ($a === 'evidencia_publicar') {
    $pub = !empty($in['publicada']) ? 1 : 0;
    db()->prepare("UPDATE valida_evidencias SET publicada = ? WHERE id = ? AND produto_id = ? AND tipo <> 'anexo'")->execute([$pub, (int)($in['id'] ?? 0), $pid]);
    auditar($pub ? 'evidencia_publicada' : 'evidencia_retirada', $pid, '#' . (int)($in['id'] ?? 0));
    mudou($pid);
    ok();
}
if ($a === 'relatorio_aprovar') {
    db()->prepare("UPDATE valida_relatorios SET situacao = 'aprovado', aprovado_por = ?, aprovado_em = NOW() WHERE id = ? AND produto_id = ?")->execute([$adm['id'], (int)($in['id'] ?? 0), $pid]);
    auditar('relatorio_aprovado', $pid, '#' . (int)($in['id'] ?? 0));
    ok();
}
erro(404, 'Ação desconhecida.');
