<?php
/*
 * NÚCLEO LAB · API (login obrigatório, o mesmo dos jogos do GEPTEC). Tabelas criadas sozinhas por _nucleo.php.
 *
 * Estudante
 *   GET  ?acao=eu                       → XP, nível, papel, trilhas concluídas, desafios, turmas, avaliações, simuladores ativos
 *   POST ?acao=trilha_concluir          { trilha }                 → +XP (uma vez por trilha) e desafios novos
 *   POST ?acao=simulador                { slug }                   → registra o uso (conta para os desafios)
 *   GET  ?acao=questoes                 → banco para praticar (sem gabarito)
 *   POST ?acao=praticar                 { q, resposta }            → corrige AQUI e devolve a justificativa
 *   GET  ?acao=avaliacao&id=ID          → dados da avaliação e minhas tentativas
 *   POST ?acao=iniciar                  { id }                     → abre uma tentativa (com o prazo, se houver cronômetro)
 *   POST ?acao=enviar                   { tentativa_id, respostas:{q: resposta} } → nota calculada AQUI
 *   GET  ?acao=resultado&tentativa=ID   → correção detalhada (a própria, ou de aluno da turma do professor)
 *   GET  ?acao=historico                → respostas e tentativas recentes
 *   POST ?acao=turma_entrar { codigo }  ·  POST ?acao=turma_sair { turma_id }
 *   POST ?acao=professor_solicitar      { instituicao, mensagem }
 * Professor (aprovado) / admin
 *   GET  ?acao=prof                     → turmas, minhas questões, minhas avaliações
 *   POST ?acao=turma_salvar | turma_excluir | turma_remover_aluno ·  GET ?acao=turma&id=ID
 *   GET  ?acao=banco_prof               → banco institucional + minhas questões, com gabarito
 *   POST ?acao=questao_salvar | questao_excluir
 *   POST ?acao=avaliacao_salvar | avaliacao_excluir  ·  GET ?acao=avaliacao_resultados&id=ID
 *   POST ?acao=corrigir                 { resposta_id, pontos, comentario }   (questões discursivas)
 * Admin
 *   GET  ?acao=admin  ·  POST ?acao=admin_professor_decidir { usuario_id, status }  ·  POST ?acao=admin_simulador { slug, ativo }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_nucleo.php';

$u = exigirLogin();
$pdo = nlDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(300000) : [];
$exigePost = function () use ($POST) { if (!$POST) erro(405, 'Use POST.'); };
$uid = $u['id'];

/* ---------- auxiliares desta página ---------- */
function nlResumoAvaliacao(PDO $pdo, array $a, int $uid): array {
    $t = nlQ($pdo, 'SELECT COUNT(*) n, MAX(CASE WHEN maximo > 0 THEN nota / maximo END) melhor, SUM(pendentes) pend,
                    SUM(enviada_em IS NULL) abertas FROM nucleo_tentativas WHERE usuario_id = ? AND avaliacao = ? AND enviada_em IS NOT NULL', [$uid, $a['id']])[0];
    $pontos = array_sum(array_map(fn($x) => (float)($x['pontos'] ?? 1), $a['questoes']));
    return ['id' => $a['id'], 'titulo' => $a['titulo'], 'descricao' => $a['descricao'], 'tempo_min' => $a['tempo_min'], 'n' => count($a['questoes']),
            'pontos' => round($pontos, 2), 'autor' => $a['autor'], 'turma' => $a['turma'] ?? null, 'turma_id' => $a['turma_id'], 'tentativas' => $a['tentativas'],
            'prazo' => $a['prazo'], 'feitas' => (int)$t['n'], 'melhor' => $t['melhor'] !== null ? round(100 * (float)$t['melhor']) : null,
            'pendentes' => (int)$t['pend'], 'publicada' => $a['publicada']];
}
function nlAvaliacoesDoAluno(PDO $pdo, array $u): array {
    $lista = [];
    foreach (nlBancoJson()['avaliacoes'] ?? [] as $a) $lista[] = nlAvaliacao($pdo, $a['id']);
    $turmas = nlTurmasDoAluno($pdo, $u['id']);
    if ($turmas) {
        $ids = nlQ($pdo, 'SELECT id FROM nucleo_avaliacoes WHERE publicada = 1 AND turma_id IN (' . implode(',', array_fill(0, count($turmas), '?')) . ') ORDER BY criado_em DESC', $turmas);
        foreach ($ids as $r) $lista[] = nlAvaliacao($pdo, 'a' . $r['id']);
    }
    return array_map(fn($a) => nlResumoAvaliacao($pdo, $a, $u['id']), $lista);
}
function nlTurmasResumoAluno(PDO $pdo, int $uid): array {
    return array_map(fn($t) => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'descricao' => $t['descricao'], 'professor' => nlNomeCurto($t['prof']), 'entrou_em' => $t['entrou_em']],
        nlQ($pdo, 'SELECT t.id, t.nome, t.descricao, u.nome prof, a.entrou_em FROM nucleo_turma_alunos a JOIN nucleo_turmas t ON t.id = a.turma_id
                   JOIN usuarios u ON u.id = t.professor_id WHERE a.usuario_id = ? AND t.ativa = 1 ORDER BY a.entrou_em DESC', [$uid]));
}
/* Questões de uma avaliação, na ordem, já sem gabarito. */
function nlQuestoesDaAvaliacao(PDO $pdo, array $a): array {
    $out = [];
    foreach ($a['questoes'] as $item) {
        $q = nlQuestao($pdo, (string)$item['q']);
        if (!$q) continue;
        $out[] = nlParaAluno($q) + ['pontos' => (float)($item['pontos'] ?? 1)];
    }
    return $out;
}
/* Correção detalhada de uma tentativa. */
function nlDetalheTentativa(PDO $pdo, array $t, bool $comGabarito): array {
    $a = nlAvaliacao($pdo, $t['avaliacao']);
    $resp = [];
    foreach (nlQ($pdo, 'SELECT * FROM nucleo_respostas WHERE tentativa_id = ? ORDER BY id', [$t['id']]) as $r) $resp[$r['questao']] = $r;
    $itens = [];
    foreach ($a ? $a['questoes'] : [] as $item) {
        $q = nlQuestao($pdo, (string)$item['q']);
        if (!$q) continue;
        $r = $resp[$q['id']] ?? null;
        $linha = nlParaAluno($q) + [
            'resposta_id' => $r ? (int)$r['id'] : null,
            'resposta' => $r && $r['resposta'] !== null ? json_decode($r['resposta'], true) : null,
            'correta' => $r && $r['correta'] !== null ? (bool)(int)$r['correta'] : null,
            'pontos' => $r && $r['pontos'] !== null ? (float)$r['pontos'] : null,
            'maximo' => (float)($item['pontos'] ?? 1),
            'comentario' => $r['comentario'] ?? null,
        ];
        if ($comGabarito) $linha['feedback'] = nlFeedback($q);
        $itens[] = $linha;
    }
    return ['tentativa' => ['id' => (int)$t['id'], 'avaliacao' => $t['avaliacao'], 'titulo' => $a['titulo'] ?? 'Avaliação removida',
            'nota' => $t['nota'] !== null ? (float)$t['nota'] : null, 'maximo' => $t['maximo'] !== null ? (float)$t['maximo'] : null,
            'pendentes' => (int)$t['pendentes'], 'xp' => (int)$t['xp'], 'enviada_em' => $t['enviada_em'], 'tempo_s' => $t['tempo_s'] !== null ? (int)$t['tempo_s'] : null,
            'fora_do_tempo' => (bool)(int)$t['fora_do_tempo']], 'itens' => $itens, 'gabarito_liberado' => $comGabarito];
}
function nlPodeVerAlunoDaAvaliacao(PDO $pdo, array $u, array $a): bool {
    return $u['admin'] || ($a['autor_id'] !== null && $a['autor_id'] === $u['id']);
}

switch ($acao) {

/* ======================= ESTUDANTE ======================= */
case 'eu': {
    $p = nlPerfil($pdo, $uid);
    $papel = nlPapel($pdo, $u);
    $st = nlQ($pdo, 'SELECT COUNT(*) n, SUM(correta = 1) ok FROM nucleo_respostas WHERE usuario_id = ? AND correta IS NOT NULL', [$uid])[0];
    ok([
        'perfil' => ['nome' => $u['nome'], 'xp' => $p['xp']], 'nivel' => nlNivel($p['xp']),
        'papel' => $papel['papel'], 'pedido_professor' => $papel['pedido_professor'],
        'trilhas' => array_map(fn($r) => ['trilha' => (int)$r['trilha'], 'xp' => (int)$r['xp'], 'em' => $r['concluida_em']],
            nlQ($pdo, 'SELECT trilha, xp, concluida_em FROM nucleo_trilhas WHERE usuario_id = ? ORDER BY trilha', [$uid])),
        'simuladores_usados' => array_column(nlQ($pdo, 'SELECT simulador FROM nucleo_sim_uso WHERE usuario_id = ?', [$uid]), 'simulador'),
        'simuladores' => nlSimuladoresAtivos($pdo),
        'desafios' => nlDesafios($pdo, $uid),
        'turmas' => nlTurmasResumoAluno($pdo, $uid),
        'avaliacoes' => nlAvaliacoesDoAluno($pdo, $u),
        'respostas' => ['total' => (int)$st['n'], 'certas' => (int)$st['ok']],
        'niveis' => array_map(fn($n) => ['min' => $n[0], 'nome' => $n[1]], NL_NIVEIS),
    ]);
}

case 'trilha_concluir': {
    $exigePost();
    $t = (int)($in['trilha'] ?? 0);
    if (!isset(NL_TRILHAS_XP[$t])) erro(422, 'Trilha inválida.');
    $st = $pdo->prepare('INSERT IGNORE INTO nucleo_trilhas (usuario_id, trilha, xp) VALUES (?, ?, ?)');
    $st->execute([$uid, $t, NL_TRILHAS_XP[$t]]);
    $ganho = $st->rowCount() ? NL_TRILHAS_XP[$t] : 0;
    $xp = nlSomarXp($pdo, $uid, $ganho);
    $novos = nlVerificarDesafios($pdo, $uid);
    $xp = nlPerfil($pdo, $uid)['xp'];
    ok(['xp_ganho' => $ganho, 'xp' => $xp, 'nivel' => nlNivel($xp), 'desafios_novos' => $novos, 'ja_concluida' => !$ganho]);
}

case 'simulador': {
    $exigePost();
    $slug = (string)($in['slug'] ?? '');
    if (!isset(NL_SIMULADORES[$slug])) erro(422, 'Simulador desconhecido.');
    $pdo->prepare('INSERT INTO nucleo_sim_uso (usuario_id, simulador) VALUES (?, ?) ON DUPLICATE KEY UPDATE vezes = vezes + 1, ultimo_em = NOW()')->execute([$uid, $slug]);
    $novos = nlVerificarDesafios($pdo, $uid);
    $xp = nlPerfil($pdo, $uid)['xp'];
    ok(['desafios_novos' => $novos, 'xp' => $xp, 'nivel' => nlNivel($xp)]);
}

case 'questoes': {
    $lista = array_values(array_filter(nlQuestoesVisiveis($pdo, $u), fn($q) => $q['publicada'] || ($q['autor_id'] ?? null) === $uid));
    $feitas = [];
    foreach (nlQ($pdo, 'SELECT questao, MAX(correta) ok FROM nucleo_respostas WHERE usuario_id = ? GROUP BY questao', [$uid]) as $r) $feitas[$r['questao']] = $r['ok'] === null ? null : (bool)(int)$r['ok'];
    ok(['questoes' => array_map(fn($q) => nlParaAluno($q) + ['feita' => array_key_exists($q['id'], $feitas), 'acertou' => $feitas[$q['id']] ?? null], $lista)]);
}

case 'praticar': {
    $exigePost();
    $qid = (string)($in['q'] ?? '');
    $q = nlQuestao($pdo, $qid);
    if (!$q) erro(404, 'Questão não encontrada.');
    if (!$q['publicada'] && ($q['autor_id'] ?? null) !== $uid && !$u['admin']) erro(403, 'Questão indisponível.');
    if (substr($qid, 0, 1) === 'p' && ($q['autor_id'] ?? null) !== $uid && !$u['admin']) {
        $visiveis = array_column(nlQuestoesVisiveis($pdo, $u), 'id');
        if (!in_array($qid, $visiveis, true)) erro(403, 'Esta questão é de uma turma da qual você não participa.');
    }
    $c = nlCorrigir($q, $in['resposta'] ?? null);
    $pdo->prepare('INSERT INTO nucleo_respostas (usuario_id, questao, trilha, assunto, resposta, correta, fracao) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([$uid, $qid, $q['trilha'] ?? null, mb_substr((string)$q['assunto'], 0, 120), json_encode($c['resposta'], JSON_UNESCAPED_UNICODE),
                   $c['correta'] === null ? null : (int)$c['correta'], $c['fracao']]);
    $ganho = $c['correta'] ? nlXpQuestao($pdo, $uid, $qid, (int)($q['xp'] ?? 20)) : 0;
    nlSomarXp($pdo, $uid, $ganho);
    $novos = nlVerificarDesafios($pdo, $uid);
    $xp = nlPerfil($pdo, $uid)['xp'];
    ok(['correta' => $c['correta'], 'fracao' => $c['fracao'], 'feedback' => nlFeedback($q), 'xp_ganho' => $ganho, 'xp' => $xp, 'nivel' => nlNivel($xp), 'desafios_novos' => $novos]);
}

case 'avaliacao': {
    $a = nlAvaliacao($pdo, (string)($_GET['id'] ?? ''));
    if (!$a || !nlPodeFazer($pdo, $u, $a)) erro(404, 'Avaliação não encontrada ou não disponível para você.');
    $tent = array_map(fn($t) => ['id' => (int)$t['id'], 'nota' => $t['nota'] !== null ? (float)$t['nota'] : null, 'maximo' => $t['maximo'] !== null ? (float)$t['maximo'] : null,
                                 'pendentes' => (int)$t['pendentes'], 'enviada_em' => $t['enviada_em'], 'xp' => (int)$t['xp']],
        nlQ($pdo, 'SELECT * FROM nucleo_tentativas WHERE usuario_id = ? AND avaliacao = ? AND enviada_em IS NOT NULL ORDER BY id DESC', [$uid, $a['id']]));
    ok(['avaliacao' => nlResumoAvaliacao($pdo, $a, $uid), 'minhas' => $tent]);
}

case 'iniciar': {
    $exigePost();
    $a = nlAvaliacao($pdo, (string)($in['id'] ?? ''));
    if (!$a || !nlPodeFazer($pdo, $u, $a)) erro(404, 'Avaliação não encontrada ou não disponível para você.');
    if ($a['prazo'] && strtotime($a['prazo']) < time() && $a['autor_id'] !== $uid) erro(422, 'O prazo desta avaliação terminou.');
    $feitas = (int)nlV($pdo, 'SELECT COUNT(*) FROM nucleo_tentativas WHERE usuario_id = ? AND avaliacao = ? AND enviada_em IS NOT NULL', [$uid, $a['id']]);
    if ($a['tentativas'] > 0 && $feitas >= $a['tentativas'] && $a['autor_id'] !== $uid) erro(422, 'Você já usou todas as tentativas desta avaliação.');
    $questoes = nlQuestoesDaAvaliacao($pdo, $a);
    if (!$questoes) erro(422, 'Esta avaliação não tem questões.');
    // tentativa aberta? continua nela (recarregar a página não zera o cronômetro).
    // Se o tempo dela já acabou, volta com 0 s e a página envia as respostas guardadas na hora:
    // sair e voltar depois do limite não dá uma tentativa nova com o tempo cheio.
    $aberta = nlQ($pdo, 'SELECT * FROM nucleo_tentativas WHERE usuario_id = ? AND avaliacao = ? AND enviada_em IS NULL ORDER BY id DESC LIMIT 1', [$uid, $a['id']])[0] ?? null;
    $fator = in_array('tempo', $u['acessibilidade']['ajustes'] ?? [], true) ? FATOR_TEMPO_EXTRA : 1.0;
    $limite = $a['tempo_min'] ? (int)round($a['tempo_min'] * 60 * $fator) : null;
    if ($aberta) {
        $tid = (int)$aberta['id']; $decorrido = time() - strtotime($aberta['iniciada_em']); $limite = $aberta['limite_s'] !== null ? (int)$aberta['limite_s'] : null;
    } else {
        $pdo->prepare('INSERT INTO nucleo_tentativas (usuario_id, avaliacao, limite_s) VALUES (?, ?, ?)')->execute([$uid, $a['id'], $limite]);
        $tid = (int)$pdo->lastInsertId(); $decorrido = 0;
    }
    ok(['tentativa_id' => $tid, 'titulo' => $a['titulo'], 'descricao' => $a['descricao'], 'questoes' => $questoes,
        'restante_s' => $limite !== null ? max(0, $limite - $decorrido) : null, 'mais_tempo' => $fator > 1]);
}

case 'enviar': {
    $exigePost();
    $tid = (int)($in['tentativa_id'] ?? 0);
    $t = nlQ($pdo, 'SELECT * FROM nucleo_tentativas WHERE id = ? AND usuario_id = ?', [$tid, $uid])[0] ?? null;
    if (!$t) erro(404, 'Tentativa não encontrada.');
    if ($t['enviada_em'] !== null) erro(422, 'Esta tentativa já foi enviada.');
    $a = nlAvaliacao($pdo, $t['avaliacao']);
    if (!$a) erro(404, 'A avaliação foi removida.');
    $respostas = is_array($in['respostas'] ?? null) ? $in['respostas'] : [];
    $tempo = time() - strtotime($t['iniciada_em']);
    $fora = $t['limite_s'] !== null && $tempo > (int)$t['limite_s'] + 90;   // 90 s de tolerância para a conexão
    $pdo->beginTransaction();
    try {
        $nota = 0.0; $max = 0.0; $pend = 0; $xpTotal = 0;
        foreach ($a['questoes'] as $item) {
            $qid = (string)$item['q']; $q = nlQuestao($pdo, $qid);
            if (!$q) continue;
            $p = (float)($item['pontos'] ?? 1);
            $c = nlCorrigir($q, $respostas[$qid] ?? null);
            $pts = $c['correta'] === null ? (empty($c['branco']) ? null : 0.0) : round($p * (float)$c['fracao'], 2);
            if ($pts === null) $pend++; else $nota += $pts;
            $max += $p;
            $pdo->prepare('INSERT INTO nucleo_respostas (usuario_id, tentativa_id, questao, trilha, assunto, resposta, correta, fracao, pontos, maximo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$uid, $tid, $qid, $q['trilha'] ?? null, mb_substr((string)$q['assunto'], 0, 120), json_encode($c['resposta'], JSON_UNESCAPED_UNICODE),
                           $c['correta'] === null ? null : (int)$c['correta'], $c['fracao'], $pts, $p]);
            if ($c['correta']) $xpTotal += nlXpQuestao($pdo, $uid, $qid, (int)($q['xp'] ?? 20));
        }
        nlSomarXp($pdo, $uid, $xpTotal);
        $pdo->prepare('UPDATE nucleo_tentativas SET enviada_em = NOW(), tempo_s = ?, fora_do_tempo = ?, nota = ?, maximo = ?, pendentes = ?, xp = ? WHERE id = ?')
            ->execute([$tempo, (int)$fora, $nota, $max, $pend, $xpTotal, $tid]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    $novos = nlVerificarDesafios($pdo, $uid);
    $xp = nlPerfil($pdo, $uid)['xp'];
    $t = nlQ($pdo, 'SELECT * FROM nucleo_tentativas WHERE id = ?', [$tid])[0];
    ok(nlDetalheTentativa($pdo, $t, $a['mostrar_gabarito']) + ['xp' => $xp, 'nivel' => nlNivel($xp), 'desafios_novos' => $novos]);
}

case 'resultado': {
    $t = nlQ($pdo, 'SELECT * FROM nucleo_tentativas WHERE id = ?', [(int)($_GET['tentativa'] ?? 0)])[0] ?? null;
    if (!$t || $t['enviada_em'] === null) erro(404, 'Resultado não encontrado.');
    $a = nlAvaliacao($pdo, $t['avaliacao']);
    $dono = (int)$t['usuario_id'] === $uid;
    $prof = $a && nlPodeVerAlunoDaAvaliacao($pdo, $u, $a);
    if (!$dono && !$prof) erro(403, 'Você não pode ver este resultado.');
    $r = nlDetalheTentativa($pdo, $t, $prof || !$a || $a['mostrar_gabarito']);
    if ($prof && !$dono) $r['aluno'] = nlV($pdo, 'SELECT nome FROM usuarios WHERE id = ?', [(int)$t['usuario_id']]);
    ok($r);
}

case 'historico': {
    $resp = array_map(fn($r) => ['questao' => $r['questao'], 'trilha' => $r['trilha'] !== null ? (int)$r['trilha'] : null, 'assunto' => $r['assunto'],
                                 'correta' => $r['correta'] !== null ? (bool)(int)$r['correta'] : null, 'em' => $r['criado_em'], 'avaliacao' => $r['tentativa_id'] !== null],
        nlQ($pdo, 'SELECT questao, trilha, assunto, correta, tentativa_id, criado_em FROM nucleo_respostas WHERE usuario_id = ? ORDER BY id DESC LIMIT 300', [$uid]));
    $tent = [];
    foreach (nlQ($pdo, 'SELECT * FROM nucleo_tentativas WHERE usuario_id = ? AND enviada_em IS NOT NULL ORDER BY id DESC LIMIT 50', [$uid]) as $t) {
        $a = nlAvaliacao($pdo, $t['avaliacao']);
        $tent[] = ['id' => (int)$t['id'], 'titulo' => $a['titulo'] ?? 'Avaliação removida', 'nota' => $t['nota'] !== null ? (float)$t['nota'] : null,
                   'maximo' => $t['maximo'] !== null ? (float)$t['maximo'] : null, 'pendentes' => (int)$t['pendentes'], 'em' => $t['enviada_em']];
    }
    ok(['respostas' => $resp, 'tentativas' => $tent]);
}

case 'turma_entrar': {
    $exigePost();
    if (limiteEstourado('nlturma' . $uid, 15, 10)) erro(429, 'Muitas tentativas. Espere alguns minutos.');
    $cod = nlCodigo($in['codigo'] ?? '');
    $t = nlQ($pdo, 'SELECT t.*, u.nome prof FROM nucleo_turmas t JOIN usuarios u ON u.id = t.professor_id WHERE t.codigo = ?', [$cod])[0] ?? null;
    if (!$t) erro(404, 'Nenhuma turma com esse código. Confira com seu professor.');
    if (!(int)$t['ativa']) erro(422, 'Esta turma está encerrada.');
    if ((int)$t['professor_id'] === $uid) erro(422, 'Você é o professor desta turma.');
    $pdo->prepare('INSERT IGNORE INTO nucleo_turma_alunos (turma_id, usuario_id) VALUES (?, ?)')->execute([(int)$t['id'], $uid]);
    ok(['turma' => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'professor' => nlNomeCurto($t['prof'])]]);
}

case 'turma_sair': {
    $exigePost();
    $pdo->prepare('DELETE FROM nucleo_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([(int)($in['turma_id'] ?? 0), $uid]);
    ok();
}

case 'professor_solicitar': {
    $exigePost();
    $papel = nlPapel($pdo, $u);
    if ($papel['papel'] !== 'estudante') erro(422, 'Você já tem o perfil de professor.');
    $inst = texto(strip_tags((string)($in['instituicao'] ?? '')), 160);
    if (mb_strlen($inst) < 3) erro(422, 'Informe a escola ou instituição em que você leciona.');
    $pdo->prepare("INSERT INTO nucleo_professores (usuario_id, status, instituicao, mensagem) VALUES (?, 'pendente', ?, ?)
                   ON DUPLICATE KEY UPDATE status = 'pendente', instituicao = VALUES(instituicao), mensagem = VALUES(mensagem), criado_em = NOW(), decidido_em = NULL")
        ->execute([$uid, $inst, texto(strip_tags((string)($in['mensagem'] ?? '')), 400)]);
    nlAuditar($pdo, $uid, 'professor_solicitar', 'professor', ['instituicao' => $inst]);
    ok();
}

/* ======================= PROFESSOR ======================= */
case 'prof': {
    nlExigirProfessor($pdo, $u);
    $turmas = array_map(fn($t) => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'descricao' => $t['descricao'], 'codigo' => $t['codigo'], 'ativa' => (bool)(int)$t['ativa'],
                                   'alunos' => (int)$t['alunos'], 'criado_em' => $t['criado_em'], 'professor' => $u['admin'] && (int)$t['professor_id'] !== $uid ? nlNomeCurto($t['prof']) : null],
        nlQ($pdo, 'SELECT t.*, u.nome prof, (SELECT COUNT(*) FROM nucleo_turma_alunos a WHERE a.turma_id = t.id) alunos FROM nucleo_turmas t
                   JOIN usuarios u ON u.id = t.professor_id WHERE t.professor_id = ? ORDER BY t.ativa DESC, t.criado_em DESC', [$uid]));
    $avs = [];
    foreach (nlQ($pdo, 'SELECT id FROM nucleo_avaliacoes WHERE autor_id = ? ORDER BY criado_em DESC', [$uid]) as $r) {
        $a = nlAvaliacao($pdo, 'a' . $r['id']);
        $st = nlQ($pdo, 'SELECT COUNT(*) n, COUNT(DISTINCT usuario_id) alunos, SUM(pendentes) pend, AVG(CASE WHEN maximo > 0 THEN nota / maximo END) media
                         FROM nucleo_tentativas WHERE avaliacao = ? AND enviada_em IS NOT NULL', [$a['id']])[0];
        $avs[] = $a + ['envios' => (int)$st['n'], 'alunos' => (int)$st['alunos'], 'pendentes' => (int)$st['pend'], 'media' => $st['media'] !== null ? round(100 * (float)$st['media']) : null];
    }
    ok(['turmas' => $turmas, 'avaliacoes' => $avs, 'papel' => nlPapel($pdo, $u)['papel']]);
}

case 'turma_salvar': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    $nome = texto(strip_tags((string)($in['nome'] ?? '')), 80);
    if (mb_strlen($nome) < 2) erro(422, 'Dê um nome à turma (ex.: 2º ano A, Física 2026).');
    $desc = texto(strip_tags((string)($in['descricao'] ?? '')), 300);
    $ativa = array_key_exists('ativa', $in) ? (int)!empty($in['ativa']) : 1;
    if (!empty($in['id'])) {
        $t = nlTurmaDoProfessor($pdo, $u, (int)$in['id']);
        $pdo->prepare('UPDATE nucleo_turmas SET nome = ?, descricao = ?, ativa = ? WHERE id = ?')->execute([$nome, $desc, $ativa, (int)$t['id']]);
        nlAuditar($pdo, $uid, 'turma_editar', 'turma', ['id' => (int)$t['id'], 'nome' => $nome]);
        ok(['id' => (int)$t['id'], 'codigo' => $t['codigo']]);
    }
    if ((int)nlV($pdo, 'SELECT COUNT(*) FROM nucleo_turmas WHERE professor_id = ?', [$uid]) >= 60) erro(422, 'Limite de 60 turmas por professor.');
    $cod = nlNovoCodigo($pdo);
    $pdo->prepare('INSERT INTO nucleo_turmas (codigo, professor_id, nome, descricao, ativa) VALUES (?, ?, ?, ?, ?)')->execute([$cod, $uid, $nome, $desc, $ativa]);
    $id = (int)$pdo->lastInsertId();
    nlAuditar($pdo, $uid, 'turma_criar', 'turma', ['id' => $id, 'nome' => $nome]);
    ok(['id' => $id, 'codigo' => $cod]);
}

case 'turma_excluir': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    $t = nlTurmaDoProfessor($pdo, $u, (int)($in['id'] ?? 0));
    $pdo->prepare('DELETE FROM nucleo_turmas WHERE id = ?')->execute([(int)$t['id']]);
    nlAuditar($pdo, $uid, 'turma_excluir', 'turma', ['id' => (int)$t['id'], 'nome' => $t['nome']]);
    ok();
}

case 'turma_remover_aluno': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    $t = nlTurmaDoProfessor($pdo, $u, (int)($in['turma_id'] ?? 0));
    $pdo->prepare('DELETE FROM nucleo_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([(int)$t['id'], (int)($in['usuario_id'] ?? 0)]);
    nlAuditar($pdo, $uid, 'turma_remover_aluno', 'turma', ['turma' => (int)$t['id'], 'aluno' => (int)($in['usuario_id'] ?? 0)]);
    ok();
}

case 'turma': {
    nlExigirProfessor($pdo, $u);
    $t = nlTurmaDoProfessor($pdo, $u, (int)($_GET['id'] ?? 0));
    $tid = (int)$t['id'];
    $alunos = nlQ($pdo, 'SELECT u.id, u.nome, u.escolaridade, a.entrou_em, COALESCE(p.xp, 0) xp,
            (SELECT COUNT(*) FROM nucleo_trilhas tr WHERE tr.usuario_id = u.id) trilhas,
            (SELECT GROUP_CONCAT(tr.trilha ORDER BY tr.trilha) FROM nucleo_trilhas tr WHERE tr.usuario_id = u.id) lista_trilhas,
            (SELECT COUNT(*) FROM nucleo_respostas r WHERE r.usuario_id = u.id AND r.correta IS NOT NULL) respostas,
            (SELECT AVG(r.correta) FROM nucleo_respostas r WHERE r.usuario_id = u.id AND r.correta IS NOT NULL) acerto,
            u.acess_ajustes
        FROM nucleo_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id LEFT JOIN nucleo_perfil p ON p.usuario_id = u.id
        WHERE a.turma_id = ? ORDER BY u.nome', [$tid]);
    $ids = array_map(fn($r) => (int)$r['id'], $alunos);
    $dific = []; $porTrilha = array_fill(1, 8, 0);
    if ($ids) {
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $dific = array_map(fn($r) => ['assunto' => $r['assunto'], 'respostas' => (int)$r['n'], 'erro' => (int)round(100 * (1 - (float)$r['acerto'])), 'alunos_com_erro' => (int)$r['alunos_erro']],
            nlQ($pdo, "SELECT assunto, COUNT(*) n, AVG(correta) acerto, COUNT(DISTINCT CASE WHEN correta = 0 THEN usuario_id END) alunos_erro
                       FROM nucleo_respostas WHERE usuario_id IN ($ph) AND correta IS NOT NULL AND assunto <> '' GROUP BY assunto HAVING n >= 1 ORDER BY AVG(correta) ASC, n DESC LIMIT 15", $ids));
        foreach (nlQ($pdo, "SELECT trilha, COUNT(*) n FROM nucleo_trilhas WHERE usuario_id IN ($ph) GROUP BY trilha", $ids) as $r) $porTrilha[(int)$r['trilha']] = (int)$r['n'];
    }
    $avs = [];
    foreach (nlQ($pdo, 'SELECT id FROM nucleo_avaliacoes WHERE turma_id = ? ORDER BY criado_em DESC', [$tid]) as $r) {
        $a = nlAvaliacao($pdo, 'a' . $r['id']);
        $avs[] = ['id' => $a['id'], 'titulo' => $a['titulo'], 'publicada' => $a['publicada']];
    }
    ok(['turma' => ['id' => $tid, 'nome' => $t['nome'], 'descricao' => $t['descricao'], 'codigo' => $t['codigo'], 'ativa' => (bool)(int)$t['ativa']],
        'alunos' => array_map(fn($r) => ['id' => (int)$r['id'], 'nome' => $r['nome'], 'escolaridade' => $r['escolaridade'], 'entrou_em' => $r['entrou_em'], 'xp' => (int)$r['xp'],
                                         'nivel' => nlNivel((int)$r['xp'])['nome'], 'trilhas' => (int)$r['trilhas'], 'lista_trilhas' => array_map('intval', lista($r['lista_trilhas'])),
                                         'respostas' => (int)$r['respostas'], 'acerto' => $r['acerto'] !== null ? (int)round(100 * (float)$r['acerto']) : null,
                                         'ajustes' => lista($r['acess_ajustes'])], $alunos),
        'dificuldades' => $dific, 'por_trilha' => $porTrilha, 'avaliacoes' => $avs]);
}

case 'banco_prof': {
    nlExigirProfessor($pdo, $u);
    $inst = nlBancoJson()['questoes'];
    $minhas = array_map(fn($r) => nlQuestaoDb($r, $u['nome']), nlQ($pdo, 'SELECT * FROM nucleo_questoes WHERE autor_id = ? ORDER BY id DESC', [$uid]));
    ok(['institucionais' => $inst, 'minhas' => $minhas]);
}

case 'questao_salvar': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    [$c, $dados] = nlValidarQuestao($in);
    if (!empty($in['id'])) {
        if (!preg_match('/^p?(\d{1,9})$/', (string)$in['id'], $m)) erro(422, 'Questão inválida.');
        $dono = (int)nlV($pdo, 'SELECT autor_id FROM nucleo_questoes WHERE id = ?', [(int)$m[1]]);
        if (!$dono) erro(404, 'Questão não encontrada.');
        if ($dono !== $uid && !$u['admin']) erro(403, 'Você só pode editar as suas questões.');
        $pdo->prepare('UPDATE nucleo_questoes SET trilha = ?, tipo = ?, dificuldade = ?, assunto = ?, competencia = ?, habilidade = ?, dados = ?, xp = ?, publicada = ? WHERE id = ?')
            ->execute([$c['trilha'], $c['tipo'], $c['dificuldade'], $c['assunto'], $c['competencia'], $c['habilidade'], $dados, $c['xp'], $c['publicada'], (int)$m[1]]);
        nlAuditar($pdo, $uid, 'questao_editar', 'questao', ['id' => 'p' . $m[1], 'assunto' => $c['assunto']]);
        ok(['id' => 'p' . $m[1]]);
    }
    if ((int)nlV($pdo, 'SELECT COUNT(*) FROM nucleo_questoes WHERE autor_id = ?', [$uid]) >= 1000) erro(422, 'Limite de 1.000 questões por professor.');
    $pdo->prepare('INSERT INTO nucleo_questoes (autor_id, trilha, tipo, dificuldade, assunto, competencia, habilidade, dados, xp, publicada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([$uid, $c['trilha'], $c['tipo'], $c['dificuldade'], $c['assunto'], $c['competencia'], $c['habilidade'], $dados, $c['xp'], $c['publicada']]);
    $id = (int)$pdo->lastInsertId();
    nlAuditar($pdo, $uid, 'questao_criar', 'questao', ['id' => 'p' . $id, 'tipo' => $c['tipo'], 'assunto' => $c['assunto']]);
    ok(['id' => 'p' . $id]);
}

case 'questao_excluir': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    if (!preg_match('/^p?(\d{1,9})$/', (string)($in['id'] ?? ''), $m)) erro(422, 'Questão inválida.');
    $dono = (int)nlV($pdo, 'SELECT autor_id FROM nucleo_questoes WHERE id = ?', [(int)$m[1]]);
    if (!$dono) erro(404, 'Questão não encontrada.');
    if ($dono !== $uid && !$u['admin']) erro(403, 'Você só pode excluir as suas questões.');
    $pdo->prepare('DELETE FROM nucleo_questoes WHERE id = ?')->execute([(int)$m[1]]);
    nlAuditar($pdo, $uid, 'questao_excluir', 'questao', ['id' => 'p' . $m[1]]);
    ok();
}

case 'avaliacao_salvar': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    $titulo = texto(strip_tags((string)($in['titulo'] ?? '')), 140);
    if (mb_strlen($titulo) < 3) erro(422, 'Dê um título à avaliação.');
    $turma = !empty($in['turma_id']) ? (int)nlTurmaDoProfessor($pdo, $u, (int)$in['turma_id'])['id'] : null;
    if ($turma === null && !$u['admin']) erro(422, 'Escolha a turma que vai receber a avaliação.');
    $itens = []; $vistos = [];
    foreach ((array)($in['questoes'] ?? []) as $it) {
        $qid = (string)($it['q'] ?? '');
        if (isset($vistos[$qid])) continue;
        $q = nlQuestao($pdo, $qid);
        if (!$q) erro(422, "Questão $qid não encontrada.");
        if (substr($qid, 0, 1) === 'p' && ($q['autor_id'] ?? null) !== $uid && !$u['admin']) erro(403, 'Use questões do banco institucional ou as suas.');
        $vistos[$qid] = true;
        $itens[] = ['q' => $qid, 'pontos' => max(0.1, min(100, round((float)($it['pontos'] ?? 1), 2)))];
    }
    if (!$itens) erro(422, 'Escolha pelo menos uma questão.');
    if (count($itens) > 60) erro(422, 'No máximo 60 questões por avaliação.');
    $tempo = !empty($in['tempo_min']) ? max(1, min(600, (int)$in['tempo_min'])) : null;
    $tent = max(0, min(10, (int)($in['tentativas'] ?? 1)));
    $prazo = !empty($in['prazo']) && strtotime((string)$in['prazo']) ? date('Y-m-d H:i:s', strtotime((string)$in['prazo'])) : null;
    $vals = [$turma, $titulo, texto(strip_tags((string)($in['descricao'] ?? '')), 600), $tempo, $tent, (int)!empty($in['mostrar_gabarito']),
             json_encode($itens), array_key_exists('publicada', $in) ? (int)!empty($in['publicada']) : 1, $prazo];
    if (!empty($in['id'])) {
        if (!preg_match('/^a?(\d{1,9})$/', (string)$in['id'], $m)) erro(422, 'Avaliação inválida.');
        $dono = (int)nlV($pdo, 'SELECT autor_id FROM nucleo_avaliacoes WHERE id = ?', [(int)$m[1]]);
        if (!$dono) erro(404, 'Avaliação não encontrada.');
        if ($dono !== $uid && !$u['admin']) erro(403, 'Esta avaliação é de outro professor.');
        $pdo->prepare('UPDATE nucleo_avaliacoes SET turma_id = ?, titulo = ?, descricao = ?, tempo_min = ?, tentativas = ?, mostrar_gabarito = ?, questoes = ?, publicada = ?, prazo = ? WHERE id = ?')
            ->execute(array_merge($vals, [(int)$m[1]]));
        nlAuditar($pdo, $uid, 'avaliacao_editar', 'avaliacao', ['id' => 'a' . $m[1], 'titulo' => $titulo]);
        ok(['id' => 'a' . $m[1]]);
    }
    $pdo->prepare('INSERT INTO nucleo_avaliacoes (autor_id, turma_id, titulo, descricao, tempo_min, tentativas, mostrar_gabarito, questoes, publicada, prazo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute(array_merge([$uid], $vals));
    $id = (int)$pdo->lastInsertId();
    nlAuditar($pdo, $uid, 'avaliacao_criar', 'avaliacao', ['id' => 'a' . $id, 'titulo' => $titulo, 'questoes' => count($itens)]);
    ok(['id' => 'a' . $id]);
}

case 'avaliacao_excluir': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    if (!preg_match('/^a?(\d{1,9})$/', (string)($in['id'] ?? ''), $m)) erro(422, 'Avaliação inválida.');
    $dono = (int)nlV($pdo, 'SELECT autor_id FROM nucleo_avaliacoes WHERE id = ?', [(int)$m[1]]);
    if (!$dono) erro(404, 'Avaliação não encontrada.');
    if ($dono !== $uid && !$u['admin']) erro(403, 'Esta avaliação é de outro professor.');
    $pdo->prepare('DELETE FROM nucleo_tentativas WHERE avaliacao = ?')->execute(['a' . $m[1]]);
    $pdo->prepare('DELETE FROM nucleo_avaliacoes WHERE id = ?')->execute([(int)$m[1]]);
    nlAuditar($pdo, $uid, 'avaliacao_excluir', 'avaliacao', ['id' => 'a' . $m[1]]);
    ok();
}

case 'avaliacao_resultados': {
    nlExigirProfessor($pdo, $u);
    $a = nlAvaliacao($pdo, (string)($_GET['id'] ?? ''));
    if (!$a || !nlPodeVerAlunoDaAvaliacao($pdo, $u, $a)) erro(404, 'Avaliação não encontrada.');
    $tent = array_map(fn($t) => ['id' => (int)$t['id'], 'aluno' => $t['nome'], 'usuario_id' => (int)$t['usuario_id'], 'nota' => $t['nota'] !== null ? (float)$t['nota'] : null,
                                 'maximo' => $t['maximo'] !== null ? (float)$t['maximo'] : null, 'pendentes' => (int)$t['pendentes'], 'enviada_em' => $t['enviada_em'],
                                 'tempo_s' => $t['tempo_s'] !== null ? (int)$t['tempo_s'] : null, 'fora_do_tempo' => (bool)(int)$t['fora_do_tempo']],
        nlQ($pdo, 'SELECT t.*, u.nome FROM nucleo_tentativas t JOIN usuarios u ON u.id = t.usuario_id WHERE t.avaliacao = ? AND t.enviada_em IS NOT NULL ORDER BY u.nome, t.id', [$a['id']]));
    $porQ = [];
    foreach (nlQ($pdo, 'SELECT r.questao, COUNT(*) n, AVG(r.fracao) media, SUM(r.correta = 1) certas FROM nucleo_respostas r JOIN nucleo_tentativas t ON t.id = r.tentativa_id
                        WHERE t.avaliacao = ? GROUP BY r.questao', [$a['id']]) as $r)
        $porQ[$r['questao']] = ['n' => (int)$r['n'], 'media' => $r['media'] !== null ? (int)round(100 * (float)$r['media']) : null, 'certas' => (int)$r['certas']];
    $questoes = [];
    foreach ($a['questoes'] as $it) { $q = nlQuestao($pdo, (string)$it['q']); if ($q) $questoes[] = ['id' => $q['id'], 'tipo' => $q['tipo'], 'assunto' => $q['assunto'], 'pontos' => (float)$it['pontos']] + ['stats' => $porQ[$q['id']] ?? null]; }
    $pend = array_map(fn($r) => ['resposta_id' => (int)$r['id'], 'aluno' => $r['nome'], 'questao' => $r['questao'], 'texto' => json_decode((string)$r['resposta'], true),
                                 'maximo' => (float)$r['maximo'], 'tentativa_id' => (int)$r['tentativa_id']],
        nlQ($pdo, 'SELECT r.*, u.nome FROM nucleo_respostas r JOIN nucleo_tentativas t ON t.id = r.tentativa_id JOIN usuarios u ON u.id = r.usuario_id
                   WHERE t.avaliacao = ? AND r.pontos IS NULL AND r.maximo > 0 ORDER BY r.id', [$a['id']]));
    foreach ($pend as &$p) { $q = nlQuestao($pdo, $p['questao']); $p['enunciado'] = $q['enunciado'] ?? ''; $p['esperado'] = $q['esperado'] ?? ''; }
    unset($p);
    ok(['avaliacao' => $a, 'tentativas' => $tent, 'questoes' => $questoes, 'pendentes' => $pend]);
}

case 'corrigir': {
    $exigePost(); nlExigirProfessor($pdo, $u);
    $r = nlQ($pdo, 'SELECT r.*, t.avaliacao FROM nucleo_respostas r JOIN nucleo_tentativas t ON t.id = r.tentativa_id WHERE r.id = ?', [(int)($in['resposta_id'] ?? 0)])[0] ?? null;
    if (!$r) erro(404, 'Resposta não encontrada.');
    $a = nlAvaliacao($pdo, $r['avaliacao']);
    if (!$a || !nlPodeVerAlunoDaAvaliacao($pdo, $u, $a)) erro(403, 'Esta avaliação é de outro professor.');
    $max = (float)$r['maximo'];
    $pts = round(max(0, min($max, (float)($in['pontos'] ?? 0))), 2);
    $fr = $max > 0 ? $pts / $max : 0;
    $pdo->prepare('UPDATE nucleo_respostas SET pontos = ?, fracao = ?, correta = ?, comentario = ?, corrigida_por = ? WHERE id = ?')
        ->execute([$pts, $fr, $fr >= 0.7 ? 1 : 0, texto(strip_tags((string)($in['comentario'] ?? '')), 1000) ?: null, $uid, (int)$r['id']]);
    nlRecalcularTentativa($pdo, (int)$r['tentativa_id']);
    nlAuditar($pdo, $uid, 'corrigir_discursiva', 'resposta', ['id' => (int)$r['id'], 'pontos' => $pts]);
    ok(['pontos' => $pts]);
}

/* ======================= ADMIN ======================= */
case 'admin': {
    if (!$u['admin']) erro(403, 'Acesso restrito ao administrador.');
    $pedidos = array_map(fn($r) => ['usuario_id' => (int)$r['usuario_id'], 'nome' => $r['nome'], 'email' => $r['email'], 'status' => $r['status'], 'instituicao' => $r['instituicao'],
                                    'mensagem' => $r['mensagem'], 'criado_em' => $r['criado_em'], 'decidido_em' => $r['decidido_em']],
        nlQ($pdo, "SELECT p.*, u.nome, u.email FROM nucleo_professores p JOIN usuarios u ON u.id = p.usuario_id ORDER BY p.status = 'pendente' DESC, p.criado_em DESC LIMIT 300"));
    $ativos = nlSimuladoresAtivos($pdo);
    $usos = [];
    foreach (nlQ($pdo, 'SELECT simulador, COUNT(*) pessoas, SUM(vezes) vezes FROM nucleo_sim_uso GROUP BY simulador') as $r) $usos[$r['simulador']] = ['pessoas' => (int)$r['pessoas'], 'vezes' => (int)$r['vezes']];
    $sims = [];
    foreach (NL_SIMULADORES as $slug => $nome) $sims[] = ['slug' => $slug, 'nome' => $nome, 'ativo' => $ativos[$slug], 'pessoas' => $usos[$slug]['pessoas'] ?? 0, 'vezes' => $usos[$slug]['vezes'] ?? 0];
    $aud = array_map(fn($r) => ['id' => (int)$r['id'], 'quem' => $r['nome'] ? nlNomeCurto($r['nome']) : '—', 'acao' => $r['acao'], 'entidade' => $r['entidade'], 'detalhes' => $r['detalhes'], 'em' => $r['criado_em']],
        nlQ($pdo, 'SELECT a.*, u.nome FROM nucleo_auditoria a LEFT JOIN usuarios u ON u.id = a.usuario_id ORDER BY a.id DESC LIMIT 150'));
    $num = fn(string $sql) => (int)nlV($pdo, $sql);
    ok(['pedidos' => $pedidos, 'simuladores' => $sims, 'auditoria' => $aud, 'numeros' => [
        'estudantes' => $num('SELECT COUNT(*) FROM nucleo_perfil'), 'turmas' => $num('SELECT COUNT(*) FROM nucleo_turmas'),
        'questoes_prof' => $num('SELECT COUNT(*) FROM nucleo_questoes'), 'avaliacoes' => $num('SELECT COUNT(*) FROM nucleo_avaliacoes'),
        'respostas' => $num('SELECT COUNT(*) FROM nucleo_respostas'), 'trilhas' => $num('SELECT COUNT(*) FROM nucleo_trilhas'),
        'medalhas' => $num('SELECT COUNT(*) FROM nucleo_medalhas')]]);
}

case 'admin_professor_decidir': {
    $exigePost();
    if (!$u['admin']) erro(403, 'Acesso restrito ao administrador.');
    $st = (string)($in['status'] ?? '');
    if (!in_array($st, ['aprovado', 'recusado', 'pendente'], true)) erro(422, 'Decisão inválida.');
    $alvo = (int)($in['usuario_id'] ?? 0);
    $pdo->prepare('UPDATE nucleo_professores SET status = ?, decidido_em = NOW(), decidido_por = ? WHERE usuario_id = ?')->execute([$st, $uid, $alvo]);
    nlAuditar($pdo, $uid, 'professor_' . $st, 'professor', ['usuario_id' => $alvo]);
    ok();
}

case 'admin_simulador': {
    $exigePost();
    if (!$u['admin']) erro(403, 'Acesso restrito ao administrador.');
    $slug = (string)($in['slug'] ?? '');
    if (!isset(NL_SIMULADORES[$slug])) erro(422, 'Simulador desconhecido.');
    $ativo = (int)!empty($in['ativo']);
    $pdo->prepare('INSERT INTO nucleo_simuladores (slug, ativo) VALUES (?, ?) ON DUPLICATE KEY UPDATE ativo = VALUES(ativo)')->execute([$slug, $ativo]);
    nlAuditar($pdo, $uid, $ativo ? 'simulador_ligar' : 'simulador_desligar', 'simulador', ['slug' => $slug]);
    ok();
}

default:
    erro(400, 'Ação desconhecida.');
}
