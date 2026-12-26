<?php
/*
 * Farm Atômico — O Caminho da Aura · API (login obrigatório). Tabelas criadas sozinhas por _farm.php.
 *
 * Estudante
 *   GET  ?acao=eu                         → perfil, Aura, nível, papel, turmas, atividades, missões, sequência, adaptações, conquistas
 *   POST ?acao=perfil                     { apelido, avatar, cor, ranking_publico }
 *   GET  ?acao=banco                      → questões novas (de professores) que a pessoa pode usar
 *   GET  ?acao=diario                     → questões do Desafio Diário de hoje
 *   POST ?acao=tentativa                  { modo, atividade_id?, eixo?, tempo_s, respostas:[{q, escolha|null, pulo?, ajuda?, tempo_ms}] }
 *                                           → acertos e Aura calculados AQUI, com o gabarito do servidor
 *   POST ?acao=visita                     { eixo }   (Laboratório da Aura)
 *   POST ?acao=autoavaliacao              { tentativa_id?, modo, n:[6 notas 1..5], dificeis:[eixos], reflexao }
 *   GET  ?acao=historico                  → tentativas, domínio por eixo, autoavaliações, participação, comparação com a turma
 *   GET  ?acao=ranking&turma=ID
 *   POST ?acao=turma_entrar { codigo }  ·  POST ?acao=turma_sair { turma_id }
 *   GET  ?acao=atividade&id=ID
 *   GET  ?acao=materiais&eixo=ID
 *   GET  ?acao=forum&contexto=...&turma=ID  ·  POST forum_postar | forum_editar | forum_excluir
 *   POST ?acao=professor_solicitar { instituicao, mensagem }
 *   GET  ?acao=meus_dados
 * Professor (aprovado) / admin
 *   GET  ?acao=painel&turma=ID&dias=N  ·  GET ?acao=aluno&id=ID  ·  GET ?acao=relatorio_csv&tipo=...&turma=ID&dias=N
 *   GET  ?acao=turmas · POST turma_criar|turma_editar|turma_excluir · GET turma_alunos&id=ID · POST turma_cadastrar|turma_remover_aluno|adaptacao_salvar
 *   GET  ?acao=atividades · POST atividade_salvar|atividade_excluir · GET atividade_resultados&id=ID
 *   GET  ?acao=questoes_prof · POST questao_salvar|questao_excluir
 *   GET  ?acao=materiais_prof · POST material_salvar|material_excluir
 *   POST ?acao=forum_moderar { id, fixado?, oculto?, resolvido? }
 * Admin
 *   GET  ?acao=admin_professores · POST ?acao=admin_professor_decidir { usuario_id, status }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_farm.php';

$u = exigirLogin();
$pdo = faDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(400000) : [];
$exigePost = function () use ($POST) { if (!$POST) erro(405, 'Use POST.'); };

const FA_MODOS_ALUNO = ['farm', 'diario', 'revisao', 'simulado', 'atividade', 'lab'];
const FA_MAX_RESP = 60;

/* ---------- auxiliares ---------- */
function faTurmasDoAluno(PDO $pdo, int $uid): array {
    return array_map(fn($t) => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'descricao' => $t['descricao'], 'comparar_media' => (bool)(int)$t['comparar_media'],
                                'professor' => faNomeCurto($t['prof'])],
        faQ($pdo, 'SELECT t.id, t.nome, t.descricao, t.comparar_media, u.nome prof FROM farm_turma_alunos a JOIN farm_turmas t ON t.id = a.turma_id
                   JOIN usuarios u ON u.id = t.professor_id WHERE a.usuario_id = ? ORDER BY a.entrou_em DESC', [$uid]));
}
function faResumoAtividade(array $a): array {
    $q = json_decode($a['questoes'], true) ?: [];
    return ['id' => (int)$a['id'], 'titulo' => $a['titulo'], 'instrucoes' => $a['instrucoes'], 'turma_id' => $a['turma_id'] !== null ? (int)$a['turma_id'] : null,
            'n' => count($q), 'tempo_min' => (int)$a['tempo_min'], 'pontos' => (int)$a['pontos'], 'feedback' => $a['feedback'],
            'tentativas' => (int)$a['tentativas'], 'embaralhar' => (bool)(int)$a['embaralhar'], 'prazo' => $a['prazo'], 'ativa' => (bool)(int)$a['ativa'],
            'criado_em' => $a['criado_em']];
}
function faFiltro(?array $ids, string $col = 't.usuario_id'): array {
    if ($ids === null) return ['1=1', []];
    if (!$ids) return ['1=0', []];
    return ["$col IN (" . implode(',', array_fill(0, count($ids), '?')) . ')', $ids];
}
/* Texto de questão escrito pelo professor: só sub, sup, b, i e br, sem atributos. */
function faTextoQuestao($v, int $max): string {
    $t = strip_tags((string)$v, '<sub><sup><b><i><br>');
    $t = preg_replace('/<(\/?)(sub|sup|b|i|br)\b[^>]*>/i', '<$1$2>', $t) ?? '';
    return mb_substr(trim($t), 0, $max);
}
function faUrl($v): string {
    $v = trim((string)$v);
    if ($v === '') return '';
    if (!preg_match('~^https?://[^\s<>"\']+$~i', $v) || mb_strlen($v) > 500) erro(422, 'Link inválido: use um endereço que começa com http:// ou https://');
    return $v;
}
function faPodeModerar(PDO $pdo, array $u, ?int $turmaId): bool {
    if ($u['admin']) return true;
    if (!faEhProfessor($pdo, $u)) return false;
    if ($turmaId === null) return true;
    return (int)faV($pdo, 'SELECT professor_id FROM farm_turmas WHERE id = ?', [$turmaId]) === $u['id'];
}
function faPodeVerTurma(PDO $pdo, array $u, int $turmaId): bool {
    if ($u['admin']) return true;
    if ((int)faV($pdo, 'SELECT professor_id FROM farm_turmas WHERE id = ?', [$turmaId]) === $u['id']) return true;
    return (bool)faV($pdo, 'SELECT COUNT(*) FROM farm_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$turmaId, $u['id']]);
}
function faContexto(string $c): string {
    if ($c === 'geral' || in_array($c, faEixos(), true)) return $c;
    if (preg_match('/^q:[a-z0-9]{1,8}$/', $c)) return $c;
    erro(422, 'Assunto do fórum inválido.');
}
/* Média das 6 notas da autoavaliação + a lista de eixos difíceis. */
function faAutoLinha(array $r): array {
    $n = [(int)$r['n1'], (int)$r['n2'], (int)$r['n3'], (int)$r['n4'], (int)$r['n5'], (int)$r['n6']];
    return ['id' => (int)$r['id'], 'modo' => $r['modo'], 'n' => $n, 'dificeis' => lista($r['dificeis']), 'reflexao' => (string)($r['reflexao'] ?? ''),
            'criado_em' => $r['criado_em'], 'tentativa_id' => $r['tentativa_id'] !== null ? (int)$r['tentativa_id'] : null];
}

/* Aura de uma tentativa (regras explicadas na tela de cada modo). */
function faCalcular(PDO $pdo, array $u, string $modo, array $resp, ?array $ativ): array {
    $banco = faBancoVisivel($pdo, $u);
    $deg = faDegraus();
    $vistos = []; $linhas = []; $aura = 0; $ac = 0; $er = 0; $nr = 0; $pulos = 0; $ajudas = 0; $errosVida = 0; $parou = false;
    foreach (array_values($resp) as $i => $r) {
        if (!is_array($r)) erro(422, 'Resposta inválida.');
        $qid = (string)($r['q'] ?? '');
        if (!isset($banco[$qid])) erro(422, "Questão desconhecida: $qid.");
        if (isset($vistos[$qid])) erro(422, 'Questão repetida na mesma atividade.');
        $vistos[$qid] = true;
        $q = $banco[$qid];
        $esc = (isset($r['escolha']) && $r['escolha'] !== null && $r['escolha'] !== '') ? (int)$r['escolha'] : null;
        if ($esc !== null && ($esc < 0 || $esc >= count($q['alternativas']))) erro(422, 'Alternativa inválida.');
        $pulo = !empty($r['pulo']);
        $ajuda = !empty($r['ajuda']);
        if ($modo === 'farm') {
            if ($parou) break;                       // depois da 3ª vida perdida, nada mais conta
            if ($pulo) { if (++$pulos > 3) erro(422, 'No Farm são 3 pulos.'); $esc = null; }
            if ($ajuda && ++$ajudas > 1) erro(422, 'No Farm há 1 ajuda dos universitários.');
        }
        $certo = $esc !== null && $esc === (int)$q['correta'];
        if ($esc === null) $nr++; elseif ($certo) $ac++; else $er++;
        $dif = max(1, min(4, (int)$q['dificuldade']));
        switch ($modo) {
            case 'farm':     if ($certo) $aura += $deg[min($i, count($deg) - 1)]; elseif ($esc !== null && ++$errosVida >= 3) $parou = true; break;
            case 'diario':   if ($certo) $aura += 100 * $dif; break;
            case 'revisao':  $aura += ($certo ? 40 * $dif : 0) + ($esc !== null ? 10 : 0); break;
            case 'simulado': if ($certo) $aura += 60 * $dif; break;
            case 'lab':      $aura += ($certo ? 30 * $dif : 0) + ($esc !== null ? 10 : 0); break;
            case 'atividade': if ($certo) $aura += 10 * (int)$ativ['pontos']; break;
        }
        $linhas[] = ['ordem' => $i, 'q' => $qid, 'eixo' => $q['eixo'], 'escolha' => $esc, 'correta' => (int)$q['correta'], 'acertou' => $certo ? 1 : 0,
                     'tempo_ms' => isset($r['tempo_ms']) ? max(0, min(3600000, (int)$r['tempo_ms'])) : null];
    }
    $total = count($linhas);
    if ($modo === 'simulado' && $total >= 10) $aura += 100;          // concluir um simulado também conta
    $det = [];
    if ($modo === 'farm') {
        $completou = !$parou && $total === count($deg);
        $det = ['completou' => $completou, 'erros_vida' => $errosVida, 'pulos' => $pulos, 'ajuda' => $ajudas, 'degrau' => $total];
    }
    $pontos = $modo === 'atividade' ? $ac * (int)$ativ['pontos'] : $ac;
    return compact('linhas', 'aura', 'ac', 'er', 'nr', 'total', 'det', 'pontos');
}

switch ($acao) {

/* ======================= estudante ======================= */

case 'eu': {
    $p = faPerfil($pdo, $u);
    $papel = faPapel($pdo, $u);
    $turmas = faTurmasDoAluno($pdo, $u['id']);
    $ativ = [];
    if ($turmas) {
        $ids = array_column($turmas, 'id');
        $ativ = array_map('faResumoAtividade', faQ($pdo, 'SELECT * FROM farm_atividades WHERE ativa = 1 AND turma_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY id DESC LIMIT 60', $ids));
        $feitas = [];
        foreach (faQ($pdo, "SELECT atividade_id, COUNT(*) n, MAX(ROUND(100*acertos/NULLIF(total,0))) melhor FROM farm_tentativas WHERE usuario_id = ? AND modo = 'atividade' GROUP BY atividade_id", [$u['id']]) as $r)
            $feitas[(int)$r['atividade_id']] = ['n' => (int)$r['n'], 'melhor' => $r['melhor'] === null ? null : (int)$r['melhor']];
        foreach ($ativ as &$a) { $a['feitas'] = $feitas[$a['id']]['n'] ?? 0; $a['melhor'] = $feitas[$a['id']]['melhor'] ?? null; }
        unset($a);
    }
    $req = faRequisitosSupremo($pdo, $u['id']);
    $miss = faMissoes($pdo, $u['id']);
    if ($miss['novas']) $p = faPerfil($pdo, $u);
    $medalhas = array_column(faQ($pdo, "SELECT medalha, DATE_FORMAT(quando, '%Y-%m-%d') quando FROM farm_medalhas WHERE usuario_id = ?", [$u['id']]), 'quando', 'medalha');
    $cat = [];
    foreach (FA_MEDALHAS as $k => [$ic, $nome, $desc]) $cat[] = ['id' => $k, 'ic' => $ic, 'nome' => $nome, 'desc' => $desc, 'quando' => $medalhas[$k] ?? null];
    $visitas = array_column(faQ($pdo, 'SELECT eixo FROM farm_visitas WHERE usuario_id = ?', [$u['id']]), 'eixo');
    ok(['perfil' => $p + ['nome' => $u['nome'], 'escolaridade' => $u['escolaridade']], 'nivel' => faNivel($p['aura'], $req), 'supremo' => $req,
        'papel' => $papel['papel'], 'pedido_professor' => $papel['pedido_professor'], 'turmas' => $turmas, 'atividades' => $ativ,
        'missoes' => $miss, 'sequencia' => faSequencia($pdo, $u['id']), 'adaptacoes' => faAdaptacoes($pdo, $u['id']),
        'fator_tempo' => faFatorTempo($pdo, $u), 'medalhas' => $cat, 'visitas' => $visitas, 'dominio' => faDominio($pdo, $u['id']),
        'avatares' => FA_AVATARES, 'cores' => FA_CORES, 'aura_dia_max' => FA_AURA_DIA]);
}

case 'perfil': {
    $exigePost();
    faPerfil($pdo, $u);
    $apelido = faTexto($in['apelido'] ?? '', 40);
    if ($apelido !== '' && mb_strlen($apelido) < 2) erro(422, 'O apelido precisa ter pelo menos 2 letras.');
    $av = in_array($in['avatar'] ?? '', FA_AVATARES, true) ? $in['avatar'] : 'proton';
    $cor = in_array($in['cor'] ?? '', FA_CORES, true) ? $in['cor'] : FA_CORES[0];
    $pdo->prepare('UPDATE farm_perfil SET apelido = ?, avatar = ?, cor = ?, ranking_publico = ? WHERE usuario_id = ?')
        ->execute([$apelido, $av, $cor, !empty($in['ranking_publico']) ? 1 : 0, $u['id']]);
    ok(['perfil' => faPerfil($pdo, $u)]);
}

case 'banco': {
    $q = array_values(array_filter(faBancoVisivel($pdo, $u), fn($x) => !empty($x['professor'])));
    foreach ($q as &$x) unset($x['autor_id']);
    ok(['questoes' => $q]);
}

case 'diario': {
    $dia = date('Y-m-d');
    ok(['dia' => $dia, 'questoes' => faQuestoesDoDia($pdo, $dia), 'feito' => (bool)faV($pdo, 'SELECT COUNT(*) FROM farm_diario WHERE usuario_id = ? AND dia = CURDATE()', [$u['id']]),
        'sequencia' => faSequencia($pdo, $u['id'])]);
}

case 'tentativa': {
    $exigePost();
    $modo = (string)($in['modo'] ?? '');
    if (!in_array($modo, FA_MODOS_ALUNO, true)) erro(422, 'Modo inválido.');
    $resp = is_array($in['respostas'] ?? null) ? $in['respostas'] : [];
    if (!$resp || count($resp) > FA_MAX_RESP) erro(422, 'Atividade sem respostas.');
    if ((int)faV($pdo, 'SELECT COUNT(*) FROM farm_tentativas WHERE usuario_id = ? AND criado_em > NOW() - INTERVAL 4 SECOND', [$u['id']]))
        erro(429, 'Você acabou de registrar uma atividade. Aguarde alguns segundos.');
    $ativ = null; $eixo = '';
    if ($modo === 'atividade') {
        $a = faQ($pdo, 'SELECT a.* FROM farm_atividades a JOIN farm_turma_alunos t ON t.turma_id = a.turma_id WHERE a.id = ? AND t.usuario_id = ?', [(int)($in['atividade_id'] ?? 0), $u['id']]);
        if (!$a) erro(403, 'Atividade não encontrada nas suas turmas.');
        $ativ = $a[0];
        if (!(int)$ativ['ativa']) erro(409, 'O(a) professor(a) fechou esta atividade.');
        if ($ativ['prazo'] && strtotime($ativ['prazo']) < time()) erro(409, 'O prazo desta atividade terminou.');
        $feitas = (int)faV($pdo, "SELECT COUNT(*) FROM farm_tentativas WHERE usuario_id = ? AND modo = 'atividade' AND atividade_id = ?", [$u['id'], $ativ['id']]);
        if ((int)$ativ['tentativas'] > 0 && $feitas >= (int)$ativ['tentativas']) erro(409, 'Você já usou todas as tentativas desta atividade.');
        $permitidas = array_flip(json_decode($ativ['questoes'], true) ?: []);
        foreach ($resp as $r) if (!isset($permitidas[(string)($r['q'] ?? '')])) erro(422, 'Questão fora da atividade.');
    }
    if ($modo === 'diario') {
        $dia = faQuestoesDoDia($pdo, date('Y-m-d'));
        $env = array_map(fn($r) => (string)($r['q'] ?? ''), $resp);
        $a = $dia; $b = $env; sort($a); sort($b);
        if ($a !== $b) erro(409, 'O Desafio Diário mudou (virou o dia). Abra o desafio de novo.');
    }
    if (in_array($modo, ['revisao', 'lab'], true)) {
        $eixo = (string)($in['eixo'] ?? '');
        if ($eixo !== '' && !in_array($eixo, faEixos(), true)) $eixo = '';
    }
    $c = faCalcular($pdo, $u, $modo, $resp, $ativ);
    $tempo = max(0, min(86400, (int)($in['tempo_s'] ?? 0)));
    $jaDiario = $modo === 'diario' && (int)faV($pdo, 'SELECT COUNT(*) FROM farm_diario WHERE usuario_id = ? AND dia = CURDATE()', [$u['id']]);
    $auraBruta = $c['aura'] + ($modo === 'diario' && !$jaDiario ? 200 : 0);
    if ($jaDiario) $auraBruta = 0;                                   // o diário vale Aura uma vez por dia
    faPerfil($pdo, $u);
    $pdo->beginTransaction();
    try {
        $somada = faSomarAura($pdo, $u['id'], $auraBruta);
        $pdo->prepare('INSERT INTO farm_tentativas (usuario_id, modo, atividade_id, eixo, total, acertos, erros, nao_resp, pontos, aura, tempo_s, detalhes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$u['id'], $modo, $ativ ? (int)$ativ['id'] : null, $eixo, $c['total'], $c['ac'], $c['er'], $c['nr'], $c['pontos'], $somada, $tempo,
                       json_encode($c['det'], JSON_UNESCAPED_UNICODE)]);
        $tid = (int)$pdo->lastInsertId();
        $st = $pdo->prepare('INSERT INTO farm_respostas (tentativa_id, ordem, questao, eixo, escolha, correta, acertou, tempo_ms) VALUES (?,?,?,?,?,?,?,?)');
        foreach ($c['linhas'] as $l) $st->execute([$tid, $l['ordem'], $l['q'], $l['eixo'], $l['escolha'], $l['correta'], $l['acertou'], $l['tempo_ms']]);
        if ($modo === 'diario' && !$jaDiario) $pdo->prepare('INSERT IGNORE INTO farm_diario (usuario_id, dia, tentativa_id) VALUES (?, CURDATE(), ?)')->execute([$u['id'], $tid]);
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    $miss = faMissoes($pdo, $u['id']);
    $novas = faConquistas($pdo, $u['id']);
    $p = faPerfil($pdo, $u);
    $nomes = [];
    foreach ($novas as $m) $nomes[] = ['id' => $m, 'ic' => FA_MEDALHAS[$m][0], 'nome' => FA_MEDALHAS[$m][1], 'desc' => FA_MEDALHAS[$m][2]];
    ok(['tentativa_id' => $tid, 'total' => $c['total'], 'acertos' => $c['ac'], 'erros' => $c['er'], 'nao_resp' => $c['nr'],
        'pct' => $c['total'] ? (int)round(100 * $c['ac'] / $c['total']) : 0, 'tempo_s' => $tempo, 'pontos' => $c['pontos'],
        'aura_calculada' => $auraBruta, 'aura' => $somada, 'limite_dia' => $somada < $auraBruta, 'ja_fez_diario' => (bool)$jaDiario,
        'aura_total' => $p['aura'], 'nivel' => faNivel($p['aura'], faRequisitosSupremo($pdo, $u['id'])), 'detalhes' => $c['det'],
        'medalhas_novas' => $nomes, 'missoes_novas' => $miss['novas']]);
}

case 'visita': {
    $exigePost();
    $eixo = (string)($in['eixo'] ?? '');
    if (!in_array($eixo, faEixos(), true)) erro(422, 'Eixo inválido.');
    $nova = !(int)faV($pdo, 'SELECT COUNT(*) FROM farm_visitas WHERE usuario_id = ? AND eixo = ?', [$u['id'], $eixo]);
    $pdo->prepare('INSERT INTO farm_visitas (usuario_id, eixo) VALUES (?, ?) ON DUPLICATE KEY UPDATE ultima = NOW(), vezes = vezes + 1')->execute([$u['id'], $eixo]);
    faPerfil($pdo, $u);
    $ganho = 0;
    if ($nova) { $pdo->beginTransaction(); $ganho = faSomarAura($pdo, $u['id'], 100); $pdo->commit(); }
    $miss = faMissoes($pdo, $u['id']);
    $novas = faConquistas($pdo, $u['id']);
    ok(['primeira' => $nova, 'aura' => $ganho, 'aura_total' => faPerfil($pdo, $u)['aura'], 'missoes_novas' => $miss['novas'],
        'medalhas_novas' => array_map(fn($m) => ['id' => $m, 'ic' => FA_MEDALHAS[$m][0], 'nome' => FA_MEDALHAS[$m][1], 'desc' => FA_MEDALHAS[$m][2]], $novas)]);
}

case 'autoavaliacao': {
    $exigePost();
    $n = array_values(is_array($in['n'] ?? null) ? $in['n'] : []);
    if (count($n) !== 6) erro(422, 'Responda as 6 perguntas (de 1 a 5).');
    $n = array_map(fn($x) => (int)$x, $n);
    foreach ($n as $x) if ($x < 1 || $x > 5) erro(422, 'As notas vão de 1 a 5.');
    $dif = listaValida($in['dificeis'] ?? [], faEixos());
    $tid = !empty($in['tentativa_id']) ? (int)$in['tentativa_id'] : null;
    if ($tid && !(int)faV($pdo, 'SELECT COUNT(*) FROM farm_tentativas WHERE id = ? AND usuario_id = ?', [$tid, $u['id']])) $tid = null;
    $modo = in_array($in['modo'] ?? '', FA_MODOS, true) ? $in['modo'] : '';
    if (limiteEstourado('fa_auto_' . $u['id'], 30, 60)) erro(429, 'Muitas autoavaliações em pouco tempo.');
    $pdo->prepare('INSERT INTO farm_autoavaliacoes (usuario_id, tentativa_id, modo, n1, n2, n3, n4, n5, n6, dificeis, reflexao) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$u['id'], $tid, $modo, $n[0], $n[1], $n[2], $n[3], $n[4], $n[5], $dif, faTextoLongo($in['reflexao'] ?? '', 2000)]);
    $miss = faMissoes($pdo, $u['id']);
    $novas = faConquistas($pdo, $u['id']);
    ok(['missoes_novas' => $miss['novas'], 'medalhas_novas' => array_map(fn($m) => ['id' => $m, 'ic' => FA_MEDALHAS[$m][0], 'nome' => FA_MEDALHAS[$m][1], 'desc' => FA_MEDALHAS[$m][2]], $novas)]);
}

case 'historico': {
    $t = faQ($pdo, "SELECT t.id, t.modo, t.eixo, t.total, t.acertos, t.erros, t.nao_resp, t.pontos, t.aura, t.tempo_s, t.detalhes, t.atividade_id, t.sala_id,
                           DATE_FORMAT(t.criado_em, '%Y-%m-%d %H:%i') criado_em, a.titulo atividade, s.nome sala
                    FROM farm_tentativas t LEFT JOIN farm_atividades a ON a.id = t.atividade_id LEFT JOIN farm_salas s ON s.id = t.sala_id
                    WHERE t.usuario_id = ? ORDER BY t.id DESC LIMIT 300", [$u['id']]);
    foreach ($t as &$l) { foreach (['id', 'total', 'acertos', 'erros', 'nao_resp', 'pontos', 'aura', 'tempo_s'] as $k) $l[$k] = (int)$l[$k]; $l['detalhes'] = json_decode((string)$l['detalhes'], true) ?: null; }
    unset($l);
    $auto = array_map('faAutoLinha', faQ($pdo, "SELECT *, DATE_FORMAT(criado_em, '%Y-%m-%d %H:%i') criado_em FROM farm_autoavaliacoes WHERE usuario_id = ? ORDER BY id DESC LIMIT 100", [$u['id']]));
    // questões que mais erro (para a revisão)
    $erradas = faQ($pdo, 'SELECT r.questao, r.eixo, COUNT(*) n, SUM(r.acertou) a FROM farm_respostas r JOIN farm_tentativas t ON t.id = r.tentativa_id
                          WHERE t.usuario_id = ? AND r.escolha IS NOT NULL GROUP BY r.questao, r.eixo HAVING n > a ORDER BY COUNT(*) - SUM(r.acertou) DESC, COUNT(*) DESC LIMIT 15', [$u['id']]);
    // comparação com a média da turma (só nas turmas em que o professor autorizou)
    $comp = [];
    foreach (faTurmasDoAluno($pdo, $u['id']) as $tu) {
        if (!$tu['comparar_media']) continue;
        $m = faQ($pdo, 'SELECT SUM(t.total) tot, SUM(t.acertos) ac, COUNT(DISTINCT t.usuario_id) n FROM farm_tentativas t JOIN farm_turma_alunos a ON a.usuario_id = t.usuario_id
                        WHERE a.turma_id = ?', [$tu['id']])[0];
        if ((int)$m['n'] < 3) continue;                              // média só com 3+ estudantes (não identifica ninguém)
        $comp[] = ['turma' => $tu['nome'], 'media_pct' => (int)$m['tot'] ? (int)round(100 * (int)$m['ac'] / (int)$m['tot']) : null, 'estudantes' => (int)$m['n']];
    }
    ok(['tentativas' => $t, 'dominio' => faDominio($pdo, $u['id']), 'autoavaliacoes' => $auto, 'erradas' => $erradas, 'comparacao' => $comp,
        'sequencia' => faSequencia($pdo, $u['id'])]);
}

case 'ranking': {
    $p = faPerfil($pdo, $u);
    $turma = (int)($_GET['turma'] ?? 0);
    $onde = 'p.ranking_publico = 1 AND u.admin = 0'; $par = [];
    if ($turma) {
        if (!faPodeVerTurma($pdo, $u, $turma)) erro(403, 'Você não está nesta turma.');
        $onde .= ' AND p.usuario_id IN (SELECT usuario_id FROM farm_turma_alunos WHERE turma_id = ?)'; $par[] = $turma;
    }
    $top = faQ($pdo, "SELECT p.usuario_id, p.aura, p.apelido, p.avatar, p.cor, u.nome FROM farm_perfil p JOIN usuarios u ON u.id = p.usuario_id WHERE $onde ORDER BY p.aura DESC, p.usuario_id LIMIT 50", $par);
    $lista = [];
    foreach ($top as $i => $r) $lista[] = ['pos' => $i + 1, 'nome' => faNomePublico($r), 'avatar' => $r['avatar'], 'cor' => $r['cor'], 'aura' => (int)$r['aura'],
                                          'nivel' => faNivel((int)$r['aura'])['nome'], 'eu' => (int)$r['usuario_id'] === $u['id']];
    ok(['ranking' => $lista, 'eu' => ['aura' => $p['aura'], 'publico' => $p['ranking_publico']]]);
}

case 'turma_entrar': {
    $exigePost();
    $t = faQ($pdo, 'SELECT id, nome, professor_id FROM farm_turmas WHERE codigo = ?', [faCodigo($in['codigo'] ?? '')]);
    if (!$t) erro(404, 'Turma não encontrada. Confira o código com o(a) professor(a).');
    if ((int)$t[0]['professor_id'] === $u['id']) erro(422, 'Você é o(a) professor(a) desta turma.');
    if (limiteEstourado('fa_turma_' . $u['id'], 20, 60)) erro(429, 'Muitas tentativas. Aguarde um pouco.');
    $pdo->prepare('INSERT IGNORE INTO farm_turma_alunos (turma_id, usuario_id) VALUES (?, ?)')->execute([$t[0]['id'], $u['id']]);
    ok(['turma' => $t[0]['nome']]);
}

case 'turma_sair': {
    $exigePost();
    $pdo->prepare('DELETE FROM farm_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([(int)($in['turma_id'] ?? 0), $u['id']]);
    ok();
}

case 'atividade': {
    $a = faQ($pdo, 'SELECT * FROM farm_atividades WHERE id = ?', [(int)($_GET['id'] ?? 0)]);
    if (!$a) erro(404, 'Atividade não encontrada.');
    $a = $a[0];
    $dono = (int)$a['professor_id'] === $u['id'] || $u['admin'];
    if (!$dono && !($a['turma_id'] && faPodeVerTurma($pdo, $u, (int)$a['turma_id']))) erro(403, 'Esta atividade é de outra turma.');
    $feitas = (int)faV($pdo, "SELECT COUNT(*) FROM farm_tentativas WHERE usuario_id = ? AND modo = 'atividade' AND atividade_id = ?", [$u['id'], $a['id']]);
    ok(['atividade' => faResumoAtividade($a) + ['questoes' => json_decode($a['questoes'], true) ?: [], 'feitas' => $feitas]]);
}

case 'materiais': {
    $eixo = (string)($_GET['eixo'] ?? '');
    $onde = 'm.ativo = 1'; $par = [];
    if ($eixo !== '') { if (!in_array($eixo, faEixos(), true)) erro(422, 'Eixo inválido.'); $onde .= ' AND m.eixo = ?'; $par[] = $eixo; }
    $l = faQ($pdo, "SELECT m.id, m.eixo, m.titulo, m.tipo, m.url, m.texto, m.libras_url, m.legendado, u.nome autor, DATE_FORMAT(m.criado_em, '%Y-%m-%d') criado_em
                    FROM farm_materiais m JOIN usuarios u ON u.id = m.autor_id WHERE $onde ORDER BY m.id DESC LIMIT 200", $par);
    foreach ($l as &$m) { $m['id'] = (int)$m['id']; $m['legendado'] = (bool)(int)$m['legendado']; $m['autor'] = faNomeCurto($m['autor']); }
    ok(['materiais' => $l]);
}

/* ---------- fórum: dúvidas e comentários ---------- */
case 'forum': {
    $ctx = faContexto((string)($_GET['contexto'] ?? 'geral'));
    $turma = (int)($_GET['turma'] ?? 0) ?: null;
    if ($turma && !faPodeVerTurma($pdo, $u, $turma)) erro(403, 'Você não está nesta turma.');
    $mod = faPodeModerar($pdo, $u, $turma);
    $l = faQ($pdo, "SELECT f.id, f.autor_id, f.pai_id, f.titulo, f.texto, f.fixado, f.oculto, f.resolvido, DATE_FORMAT(f.criado_em, '%Y-%m-%d %H:%i') criado_em,
                           DATE_FORMAT(f.editado_em, '%Y-%m-%d %H:%i') editado_em, u.nome, u.admin, p.apelido, p.avatar, p.cor,
                           (SELECT status FROM farm_professores fp WHERE fp.usuario_id = f.autor_id) prof
                    FROM farm_forum f JOIN usuarios u ON u.id = f.autor_id LEFT JOIN farm_perfil p ON p.usuario_id = f.autor_id
                    WHERE f.contexto = ? AND " . ($turma ? 'f.turma_id = ?' : 'f.turma_id IS NULL') . "
                    ORDER BY f.fixado DESC, f.id DESC LIMIT 400", $turma ? [$ctx, $turma] : [$ctx]);
    $pais = []; $filhos = [];
    foreach ($l as $r) {
        $oculto = (bool)(int)$r['oculto'];
        if ($oculto && !$mod && (int)$r['autor_id'] !== $u['id']) continue;
        $x = ['id' => (int)$r['id'], 'titulo' => $r['titulo'], 'texto' => $r['texto'], 'fixado' => (bool)(int)$r['fixado'], 'oculto' => $oculto,
              'resolvido' => (bool)(int)$r['resolvido'], 'criado_em' => $r['criado_em'], 'editado_em' => $r['editado_em'],
              'autor' => faNomePublico($r), 'avatar' => $r['avatar'] ?: 'proton', 'cor' => $r['cor'] ?: FA_CORES[0],
              'professor' => (bool)(int)$r['admin'] || $r['prof'] === 'aprovado', 'meu' => (int)$r['autor_id'] === $u['id']];
        if ($r['pai_id']) $filhos[(int)$r['pai_id']][] = $x; else $pais[] = $x;
    }
    foreach ($pais as &$p) $p['respostas'] = array_reverse($filhos[$p['id']] ?? []);
    ok(['posts' => $pais, 'moderador' => $mod, 'contexto' => $ctx]);
}

case 'forum_postar': {
    $exigePost();
    $ctx = faContexto((string)($in['contexto'] ?? 'geral'));
    $turma = !empty($in['turma_id']) ? (int)$in['turma_id'] : null;
    if ($turma && !faPodeVerTurma($pdo, $u, $turma)) erro(403, 'Você não está nesta turma.');
    $pai = !empty($in['pai_id']) ? (int)$in['pai_id'] : null;
    if ($pai) {
        $pp = faQ($pdo, 'SELECT contexto, turma_id, pai_id FROM farm_forum WHERE id = ?', [$pai]);
        if (!$pp || $pp[0]['pai_id']) erro(404, 'Conversa não encontrada.');
        $ctx = $pp[0]['contexto']; $turma = $pp[0]['turma_id'] !== null ? (int)$pp[0]['turma_id'] : null;
    }
    $titulo = $pai ? '' : faTexto($in['titulo'] ?? '', 140);
    $texto = faTextoLongo($in['texto'] ?? '', 4000);
    if (mb_strlen($texto) < 3) erro(422, 'Escreva sua mensagem.');
    if (!$pai && mb_strlen($titulo) < 3) erro(422, 'Dê um título curto à sua dúvida ou comentário.');
    if (limiteEstourado('fa_forum_' . $u['id'], 20, 10)) erro(429, 'Muitas mensagens em pouco tempo. Aguarde alguns minutos.');
    $pdo->prepare('INSERT INTO farm_forum (autor_id, pai_id, contexto, turma_id, titulo, texto) VALUES (?,?,?,?,?,?)')->execute([$u['id'], $pai, $ctx, $turma, $titulo, $texto]);
    $id = (int)$pdo->lastInsertId();
    faMissoes($pdo, $u['id']);
    $novas = faConquistas($pdo, $u['id']);
    ok(['id' => $id, 'medalhas_novas' => array_map(fn($m) => ['id' => $m, 'ic' => FA_MEDALHAS[$m][0], 'nome' => FA_MEDALHAS[$m][1], 'desc' => FA_MEDALHAS[$m][2]], $novas)]);
}

case 'forum_editar': {
    $exigePost();
    $texto = faTextoLongo($in['texto'] ?? '', 4000);
    if (mb_strlen($texto) < 3) erro(422, 'Escreva sua mensagem.');
    $st = $pdo->prepare('UPDATE farm_forum SET texto = ?, editado_em = NOW() WHERE id = ? AND autor_id = ?');
    $st->execute([$texto, (int)($in['id'] ?? 0), $u['id']]);
    if (!$st->rowCount()) erro(403, 'Você só pode editar as suas mensagens.');
    ok();
}

case 'forum_excluir': {
    $exigePost();
    $id = (int)($in['id'] ?? 0);
    $f = faQ($pdo, 'SELECT autor_id, turma_id FROM farm_forum WHERE id = ?', [$id]);
    if (!$f) erro(404, 'Mensagem não encontrada.');
    if ((int)$f[0]['autor_id'] !== $u['id'] && !faPodeModerar($pdo, $u, $f[0]['turma_id'] !== null ? (int)$f[0]['turma_id'] : null)) erro(403, 'Sem permissão.');
    $pdo->prepare('DELETE FROM farm_forum WHERE id = ?')->execute([$id]);
    ok();
}

case 'forum_moderar': {
    $exigePost();
    $id = (int)($in['id'] ?? 0);
    $f = faQ($pdo, 'SELECT turma_id FROM farm_forum WHERE id = ?', [$id]);
    if (!$f) erro(404, 'Mensagem não encontrada.');
    if (!faPodeModerar($pdo, $u, $f[0]['turma_id'] !== null ? (int)$f[0]['turma_id'] : null)) erro(403, 'Só o(a) professor(a) modera.');
    $sets = []; $par = [];
    foreach (['fixado', 'oculto', 'resolvido'] as $k) if (array_key_exists($k, $in)) { $sets[] = "$k = ?"; $par[] = !empty($in[$k]) ? 1 : 0; }
    if (!$sets) erro(422, 'Nada a mudar.');
    $par[] = $id;
    $pdo->prepare('UPDATE farm_forum SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($par);
    ok();
}

case 'professor_solicitar': {
    $exigePost();
    $inst = faTexto($in['instituicao'] ?? '', 160);
    if (mb_strlen($inst) < 3) erro(422, 'Informe a instituição em que você leciona.');
    if (faPapel($pdo, $u)['papel'] !== 'estudante') ok(['status' => 'aprovado']);
    $pdo->prepare("INSERT INTO farm_professores (usuario_id, status, instituicao, mensagem) VALUES (?, 'pendente', ?, ?)
                   ON DUPLICATE KEY UPDATE status = IF(status = 'aprovado', status, 'pendente'), instituicao = VALUES(instituicao), mensagem = VALUES(mensagem), criado_em = NOW()")
        ->execute([$u['id'], $inst, faTexto($in['mensagem'] ?? '', 400)]);
    ok(['status' => 'pendente']);
}

case 'meus_dados': {
    ok(['conta' => ['nome' => $u['nome'], 'email' => $u['email'], 'idade' => $u['idade'], 'escolaridade' => $u['escolaridade'], 'instituicao' => $u['instituicao']],
        'perfil' => faPerfil($pdo, $u), 'turmas' => faTurmasDoAluno($pdo, $u['id']),
        'tentativas' => faQ($pdo, 'SELECT id, modo, eixo, total, acertos, erros, nao_resp, pontos, aura, tempo_s, detalhes, criado_em FROM farm_tentativas WHERE usuario_id = ? ORDER BY id', [$u['id']]),
        'respostas' => faQ($pdo, 'SELECT r.* FROM farm_respostas r JOIN farm_tentativas t ON t.id = r.tentativa_id WHERE t.usuario_id = ? ORDER BY r.tentativa_id, r.ordem', [$u['id']]),
        'autoavaliacoes' => faQ($pdo, 'SELECT * FROM farm_autoavaliacoes WHERE usuario_id = ? ORDER BY id', [$u['id']]),
        'medalhas' => faQ($pdo, 'SELECT medalha, quando FROM farm_medalhas WHERE usuario_id = ?', [$u['id']]),
        'forum' => faQ($pdo, 'SELECT id, pai_id, contexto, titulo, texto, criado_em FROM farm_forum WHERE autor_id = ? ORDER BY id', [$u['id']]),
        'salas' => faQ($pdo, 'SELECT s.nome, s.codigo, p.equipe, p.entrou_em FROM farm_sala_part p JOIN farm_salas s ON s.id = p.sala_id WHERE p.usuario_id = ?', [$u['id']])]);
}

/* ======================= professor ======================= */

case 'turmas': {
    faExigirProfessor($pdo, $u);
    $l = faQ($pdo, 'SELECT t.id, t.codigo, t.nome, t.descricao, t.comparar_media, COUNT(a.usuario_id) alunos FROM farm_turmas t
                    LEFT JOIN farm_turma_alunos a ON a.turma_id = t.id WHERE t.professor_id = ? GROUP BY t.id ORDER BY t.id DESC', [$u['id']]);
    foreach ($l as &$t) { $t['id'] = (int)$t['id']; $t['alunos'] = (int)$t['alunos']; $t['comparar_media'] = (bool)(int)$t['comparar_media']; }
    ok(['turmas' => $l]);
}

case 'turma_criar':
case 'turma_editar': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $nome = faTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 2) erro(422, 'Dê um nome à turma (ex.: 1º ano A – 2026).');
    $desc = faTexto($in['descricao'] ?? '', 200); $comp = !empty($in['comparar_media']) ? 1 : 0;
    if ($acao === 'turma_criar') {
        if (limiteEstourado('fa_tc_' . $u['id'], 30, 60)) erro(429, 'Muitas turmas criadas em pouco tempo.');
        $cod = faNovoCodigo($pdo, 'farm_turmas');
        $pdo->prepare('INSERT INTO farm_turmas (codigo, professor_id, nome, descricao, comparar_media) VALUES (?,?,?,?,?)')->execute([$cod, $u['id'], $nome, $desc, $comp]);
        ok(['codigo' => $cod, 'id' => (int)$pdo->lastInsertId()]);
    }
    $pdo->prepare('UPDATE farm_turmas SET nome = ?, descricao = ?, comparar_media = ? WHERE id = ? AND professor_id = ?')->execute([$nome, $desc, $comp, (int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'turma_excluir': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $pdo->prepare('DELETE FROM farm_turmas WHERE id = ? AND professor_id = ?')->execute([(int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'turma_alunos': {
    faExigirProfessor($pdo, $u);
    $id = (int)($_GET['id'] ?? 0);
    faAlunosDoProfessor($pdo, $u, $id);                          // confere o dono
    $l = faQ($pdo, "SELECT u.id, u.nome, u.email, u.acess_ajustes, COALESCE(p.aura,0) aura, p.apelido,
                           (SELECT COUNT(*) FROM farm_tentativas t WHERE t.usuario_id = u.id) tentativas,
                           (SELECT ROUND(100*SUM(t.acertos)/NULLIF(SUM(t.total),0)) FROM farm_tentativas t WHERE t.usuario_id = u.id) pct,
                           (SELECT DATE_FORMAT(MAX(t.criado_em), '%Y-%m-%d') FROM farm_tentativas t WHERE t.usuario_id = u.id) ultima,
                           (SELECT COUNT(*) FROM farm_autoavaliacoes x WHERE x.usuario_id = u.id) autoavaliacoes,
                           ad.tempo_fator, ad.sem_cronometro, ad.feedback_reservado, ad.observacao
                    FROM farm_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id LEFT JOIN farm_perfil p ON p.usuario_id = u.id
                    LEFT JOIN farm_adaptacoes ad ON ad.turma_id = a.turma_id AND ad.usuario_id = u.id
                    WHERE a.turma_id = ? ORDER BY u.nome", [$id]);
    foreach ($l as &$a) {
        $a['id'] = (int)$a['id']; $a['aura'] = (int)$a['aura']; $a['tentativas'] = (int)$a['tentativas']; $a['autoavaliacoes'] = (int)$a['autoavaliacoes'];
        $a['pct'] = $a['pct'] === null ? null : (int)$a['pct']; $a['ajustes'] = lista((string)$a['acess_ajustes']); unset($a['acess_ajustes']);
        $a['nivel'] = faNivel($a['aura'])['nome'];
        $a['adaptacao'] = ['tempo_fator' => $a['tempo_fator'] !== null ? (float)$a['tempo_fator'] : 1.0, 'sem_cronometro' => (bool)(int)$a['sem_cronometro'],
                           'feedback_reservado' => (bool)(int)$a['feedback_reservado'], 'observacao' => (string)($a['observacao'] ?? '')];
        unset($a['tempo_fator'], $a['sem_cronometro'], $a['feedback_reservado'], $a['observacao']);
    }
    ok(['alunos' => $l]);
}

/* "Cadastrar estudantes": o estudante cria a própria conta (com consentimento) e o professor o inclui na turma pelo e-mail. */
case 'turma_cadastrar': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $id = (int)($in['id'] ?? 0);
    faAlunosDoProfessor($pdo, $u, $id);
    $emails = array_slice(array_filter(array_map(fn($e) => mb_strtolower(trim($e)), preg_split('/[\s,;]+/', (string)($in['emails'] ?? '')) ?: []), 'strlen'), 0, 100);
    if (!$emails) erro(422, 'Informe pelo menos um e-mail.');
    $incluidos = []; $sem_conta = [];
    $st = $pdo->prepare('INSERT IGNORE INTO farm_turma_alunos (turma_id, usuario_id) VALUES (?, ?)');
    foreach ($emails as $e) {
        $uid = (int)faV($pdo, 'SELECT id FROM usuarios WHERE email = ?', [$e]);
        if (!$uid || $uid === $u['id']) { $sem_conta[] = $e; continue; }
        $st->execute([$id, $uid]); $incluidos[] = $e;
    }
    ok(['incluidos' => $incluidos, 'sem_conta' => $sem_conta]);
}

case 'turma_remover_aluno': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $id = (int)($in['id'] ?? 0);
    faAlunosDoProfessor($pdo, $u, $id);
    $pdo->prepare('DELETE FROM farm_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([$id, (int)($in['usuario_id'] ?? 0)]);
    $pdo->prepare('DELETE FROM farm_adaptacoes WHERE turma_id = ? AND usuario_id = ?')->execute([$id, (int)($in['usuario_id'] ?? 0)]);
    ok();
}

case 'adaptacao_salvar': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $id = (int)($in['turma_id'] ?? 0); $aluno = (int)($in['usuario_id'] ?? 0);
    $ids = faAlunosDoProfessor($pdo, $u, $id);
    if (!in_array($aluno, $ids, true)) erro(403, 'Estudante fora desta turma.');
    $f = (float)($in['tempo_fator'] ?? 1);
    if (!in_array($f, [1.0, 1.5, 2.0, 3.0], true)) $f = 1.0;
    $pdo->prepare('INSERT INTO farm_adaptacoes (turma_id, usuario_id, tempo_fator, sem_cronometro, feedback_reservado, observacao) VALUES (?,?,?,?,?,?)
                   ON DUPLICATE KEY UPDATE tempo_fator = VALUES(tempo_fator), sem_cronometro = VALUES(sem_cronometro), feedback_reservado = VALUES(feedback_reservado), observacao = VALUES(observacao)')
        ->execute([$id, $aluno, $f, !empty($in['sem_cronometro']) ? 1 : 0, !empty($in['feedback_reservado']) ? 1 : 0, faTexto($in['observacao'] ?? '', 200)]);
    ok();
}

case 'atividades': {
    faExigirProfessor($pdo, $u);
    $l = faQ($pdo, "SELECT a.*, t.nome turma, (SELECT COUNT(*) FROM farm_tentativas x WHERE x.atividade_id = a.id) entregas,
                           (SELECT COUNT(DISTINCT x.usuario_id) FROM farm_tentativas x WHERE x.atividade_id = a.id) estudantes
                    FROM farm_atividades a LEFT JOIN farm_turmas t ON t.id = a.turma_id WHERE a.professor_id = ? ORDER BY a.id DESC", [$u['id']]);
    ok(['atividades' => array_map(fn($a) => faResumoAtividade($a) + ['questoes' => json_decode($a['questoes'], true) ?: [], 'turma' => $a['turma'],
                                                                     'entregas' => (int)$a['entregas'], 'estudantes' => (int)$a['estudantes']], $l)]);
}

case 'atividade_salvar': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $titulo = faTexto($in['titulo'] ?? '', 120);
    if (mb_strlen($titulo) < 3) erro(422, 'Dê um título à atividade.');
    $turma = !empty($in['turma_id']) ? (int)$in['turma_id'] : null;
    if (!$turma) erro(422, 'Escolha a turma que vai receber a atividade.');
    if ((int)faV($pdo, 'SELECT professor_id FROM farm_turmas WHERE id = ?', [$turma]) !== $u['id']) erro(403, 'Turma de outro professor.');
    $banco = faBancoVisivel($pdo, $u);
    $qs = array_values(array_unique(array_map('strval', (array)($in['questoes'] ?? []))));
    if (count($qs) < 1 || count($qs) > 40) erro(422, 'Escolha de 1 a 40 questões do banco.');
    foreach ($qs as $q) if (!isset($banco[$q])) erro(422, "Questão $q não está no banco.");
    $fb = in_array($in['feedback'] ?? '', ['imediato', 'final', 'nenhum'], true) ? $in['feedback'] : 'imediato';
    $prazo = trim((string)($in['prazo'] ?? ''));
    $prazo = $prazo !== '' && strtotime($prazo) ? date('Y-m-d H:i:s', strtotime($prazo)) : null;
    $vals = [$titulo, faTexto($in['instrucoes'] ?? '', 600), $turma, json_encode($qs), max(0, min(240, (int)($in['tempo_min'] ?? 0))),
             max(1, min(100, (int)($in['pontos'] ?? 10))), $fb, max(0, min(20, (int)($in['tentativas'] ?? 0))), !empty($in['embaralhar']) ? 1 : 0, $prazo,
             array_key_exists('ativa', $in) ? (!empty($in['ativa']) ? 1 : 0) : 1];
    $id = (int)($in['id'] ?? 0);
    if ($id) {
        $st = $pdo->prepare('UPDATE farm_atividades SET titulo=?, instrucoes=?, turma_id=?, questoes=?, tempo_min=?, pontos=?, feedback=?, tentativas=?, embaralhar=?, prazo=?, ativa=? WHERE id = ? AND professor_id = ?');
        $st->execute(array_merge($vals, [$id, $u['id']]));
        ok(['id' => $id]);
    }
    $pdo->prepare('INSERT INTO farm_atividades (titulo, instrucoes, turma_id, questoes, tempo_min, pontos, feedback, tentativas, embaralhar, prazo, ativa, professor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute(array_merge($vals, [$u['id']]));
    ok(['id' => (int)$pdo->lastInsertId()]);
}

case 'atividade_excluir': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $pdo->prepare('DELETE FROM farm_atividades WHERE id = ? AND professor_id = ?')->execute([(int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'atividade_resultados': {
    faExigirProfessor($pdo, $u);
    $id = (int)($_GET['id'] ?? 0);
    $a = faQ($pdo, 'SELECT * FROM farm_atividades WHERE id = ?', [$id]);
    if (!$a || ((int)$a[0]['professor_id'] !== $u['id'] && !$u['admin'])) erro(404, 'Atividade não encontrada.');
    $ent = faQ($pdo, "SELECT t.id, t.usuario_id, u.nome, t.total, t.acertos, t.erros, t.nao_resp, t.pontos, t.tempo_s, DATE_FORMAT(t.criado_em, '%Y-%m-%d %H:%i') quando
                      FROM farm_tentativas t JOIN usuarios u ON u.id = t.usuario_id WHERE t.atividade_id = ? ORDER BY u.nome, t.id", [$id]);
    $porQ = faQ($pdo, 'SELECT r.questao, COUNT(*) n, SUM(r.acertou) a, SUM(r.escolha IS NULL) nr FROM farm_respostas r JOIN farm_tentativas t ON t.id = r.tentativa_id
                       WHERE t.atividade_id = ? GROUP BY r.questao', [$id]);
    $turma = $a[0]['turma_id'] ? array_map(fn($r) => ['id' => (int)$r['id'], 'nome' => $r['nome']],
        faQ($pdo, 'SELECT u.id, u.nome FROM farm_turma_alunos x JOIN usuarios u ON u.id = x.usuario_id WHERE x.turma_id = ? ORDER BY u.nome', [$a[0]['turma_id']])) : [];
    ok(['atividade' => faResumoAtividade($a[0]) + ['questoes' => json_decode($a[0]['questoes'], true) ?: []], 'entregas' => $ent, 'por_questao' => $porQ, 'turma' => $turma]);
}

case 'questoes_prof': {
    faExigirProfessor($pdo, $u);
    $l = faQ($pdo, "SELECT q.*, u.nome autor FROM farm_questoes q JOIN usuarios u ON u.id = q.autor_id " . ($u['admin'] ? '' : 'WHERE q.autor_id = ?') . " ORDER BY q.id DESC", $u['admin'] ? [] : [$u['id']]);
    $out = [];
    foreach ($l as $r) $out[] = faQuestaoDb($r) + ['autor' => faNomeCurto($r['autor']), 'imagem_id' => $r['imagem_id'] !== null ? (int)$r['imagem_id'] : null];
    // desempenho de cada questão (para o professor revisar o banco)
    [$fa, $pa] = faFiltro(faAlunosDoProfessor($pdo, $u));
    $est = [];
    foreach (faQ($pdo, "SELECT r.questao, COUNT(*) n, SUM(r.acertou) a FROM farm_respostas r JOIN farm_tentativas t ON t.id = r.tentativa_id WHERE $fa AND r.escolha IS NOT NULL GROUP BY r.questao", $pa) as $r)
        $est[$r['questao']] = ['n' => (int)$r['n'], 'pct' => (int)round(100 * (int)$r['a'] / max(1, (int)$r['n']))];
    ok(['minhas' => $out, 'estatisticas' => $est, 'admin' => $u['admin']]);
}

case 'questao_salvar': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $eixo = (string)($in['eixo'] ?? '');
    if (!in_array($eixo, faEixos(), true)) erro(422, 'Escolha o eixo de Modelos Atômicos da questão.');
    $enun = faTextoQuestao($in['enunciado'] ?? '', 2000);
    if (mb_strlen(strip_tags($enun)) < 10) erro(422, 'Escreva o enunciado (pelo menos 10 caracteres).');
    $alts = array_values(array_map(fn($a) => faTextoQuestao($a, 400), (array)($in['alternativas'] ?? [])));
    if (count($alts) < 2 || count($alts) > 5 || in_array('', $alts, true)) erro(422, 'Escreva de 2 a 5 alternativas, todas preenchidas.');
    if (count(array_unique($alts)) !== count($alts)) erro(422, 'Há alternativas repetidas.');
    $c = (int)($in['correta'] ?? -1);
    if ($c < 0 || $c >= count($alts)) erro(422, 'Marque a alternativa correta.');
    $porque = array_slice(array_map(fn($p) => $p === null ? null : faTexto($p, 600), array_pad((array)($in['porque'] ?? []), count($alts), '')), 0, count($alts));
    $porque[$c] = null;
    $sub = trim((string)($in['substitui'] ?? '')) ?: null;
    if ($sub !== null) {
        if (!$u['admin']) erro(403, 'Só o administrador revisa as questões originais do banco.');
        if (!in_array($sub, array_column(faBancoJson()['questoes'], 'id'), true)) erro(422, 'Questão original inválida.');
    }
    $img = !empty($in['imagem_id']) ? (int)$in['imagem_id'] : null;
    if ($img && !$u['admin'] && (int)faV($pdo, 'SELECT autor_id FROM farm_arquivos WHERE id = ?', [$img]) !== $u['id']) erro(403, 'Imagem de outra pessoa.');
    $vals = [$eixo, max(1, min(4, (int)($in['dificuldade'] ?? 2))), $enun, faTextoQuestao($in['contexto'] ?? '', 3000) ?: null, json_encode($alts, JSON_UNESCAPED_UNICODE), $c,
             faTexto($in['explicacao'] ?? '', 1500) ?: null, json_encode($porque, JSON_UNESCAPED_UNICODE), faTexto($in['curiosidade'] ?? '', 400),
             $img, faTexto($in['imagem_alt'] ?? '', 400), array_key_exists('ativa', $in) ? (!empty($in['ativa']) ? 1 : 0) : 1];
    if ($img && mb_strlen($vals[10]) < 5) erro(422, 'Descreva a imagem (texto alternativo) para quem usa leitor de tela.');
    $id = (int)($in['id'] ?? 0);
    if ($id) {
        $dono = faQ($pdo, 'SELECT autor_id FROM farm_questoes WHERE id = ?', [$id]);
        if (!$dono || ((int)$dono[0]['autor_id'] !== $u['id'] && !$u['admin'])) erro(403, 'Questão de outro professor.');
        $pdo->prepare('UPDATE farm_questoes SET eixo=?, dificuldade=?, enunciado=?, contexto=?, alternativas=?, correta=?, explicacao=?, porque=?, curiosidade=?, imagem_id=?, imagem_alt=?, ativa=? WHERE id = ?')
            ->execute(array_merge($vals, [$id]));
        ok(['id' => $id]);
    }
    if ($sub !== null && (int)faV($pdo, 'SELECT COUNT(*) FROM farm_questoes WHERE substitui = ?', [$sub])) erro(409, 'Já existe uma revisão desta questão: edite a revisão.');
    $pdo->prepare('INSERT INTO farm_questoes (eixo, dificuldade, enunciado, contexto, alternativas, correta, explicacao, porque, curiosidade, imagem_id, imagem_alt, ativa, autor_id, substitui) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute(array_merge($vals, [$u['id'], $sub]));
    ok(['id' => (int)$pdo->lastInsertId()]);
}

case 'questao_excluir': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $id = (int)($in['id'] ?? 0);
    $par = $u['admin'] ? [$id] : [$id, $u['id']];
    $pdo->prepare('DELETE FROM farm_questoes WHERE id = ?' . ($u['admin'] ? '' : ' AND autor_id = ?'))->execute($par);
    ok();
}

case 'materiais_prof': {
    faExigirProfessor($pdo, $u);
    $l = faQ($pdo, 'SELECT * FROM farm_materiais ' . ($u['admin'] ? '' : 'WHERE autor_id = ?') . ' ORDER BY id DESC', $u['admin'] ? [] : [$u['id']]);
    foreach ($l as &$m) { $m['id'] = (int)$m['id']; $m['ativo'] = (bool)(int)$m['ativo']; $m['legendado'] = (bool)(int)$m['legendado']; }
    ok(['materiais' => $l]);
}

case 'material_salvar': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $eixo = (string)($in['eixo'] ?? '');
    if (!in_array($eixo, faEixos(), true)) erro(422, 'Escolha o eixo.');
    $tipo = in_array($in['tipo'] ?? '', ['video', 'link', 'texto'], true) ? $in['tipo'] : 'link';
    $titulo = faTexto($in['titulo'] ?? '', 140);
    if (mb_strlen($titulo) < 3) erro(422, 'Dê um título ao material.');
    $url = faUrl($in['url'] ?? ''); $texto = faTextoLongo($in['texto'] ?? '', 8000);
    if ($tipo !== 'texto' && $url === '') erro(422, 'Informe o link do material.');
    if ($tipo === 'texto' && mb_strlen($texto) < 10) erro(422, 'Escreva o texto do material.');
    $vals = [$eixo, $titulo, $tipo, $url, $texto ?: null, faUrl($in['libras_url'] ?? ''), !empty($in['legendado']) ? 1 : 0, array_key_exists('ativo', $in) ? (!empty($in['ativo']) ? 1 : 0) : 1];
    $id = (int)($in['id'] ?? 0);
    if ($id) {
        $st = $pdo->prepare('UPDATE farm_materiais SET eixo=?, titulo=?, tipo=?, url=?, texto=?, libras_url=?, legendado=?, ativo=? WHERE id = ?' . ($u['admin'] ? '' : ' AND autor_id = ?'));
        $st->execute(array_merge($vals, $u['admin'] ? [$id] : [$id, $u['id']]));
        ok(['id' => $id]);
    }
    $pdo->prepare('INSERT INTO farm_materiais (eixo, titulo, tipo, url, texto, libras_url, legendado, ativo, autor_id) VALUES (?,?,?,?,?,?,?,?,?)')->execute(array_merge($vals, [$u['id']]));
    ok(['id' => (int)$pdo->lastInsertId()]);
}

case 'material_excluir': {
    $exigePost(); faExigirProfessor($pdo, $u);
    $id = (int)($in['id'] ?? 0);
    $pdo->prepare('DELETE FROM farm_materiais WHERE id = ?' . ($u['admin'] ? '' : ' AND autor_id = ?'))->execute($u['admin'] ? [$id] : [$id, $u['id']]);
    ok();
}

/* Painel do professor: só dados reais das turmas e salas dele (admin: todos). */
case 'painel': {
    faExigirProfessor($pdo, $u);
    $turma = (int)($_GET['turma'] ?? 0) ?: null;
    $dias = max(0, min(3650, (int)($_GET['dias'] ?? 0)));
    $alunos = faAlunosDoProfessor($pdo, $u, $turma);
    [$fa, $pa] = faFiltro($alunos);
    $fd = $dias ? ' AND t.criado_em >= NOW() - INTERVAL ' . $dias . ' DAY' : '';
    $salas = faQ($pdo, "SELECT s.id, s.codigo, s.nome, s.modo, s.estado, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em,
                               (SELECT COUNT(*) FROM farm_sala_part p WHERE p.sala_id = s.id) participantes
                        FROM farm_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 60", [$u['id']]);
    $tent = faQ($pdo, "SELECT t.id, t.usuario_id, t.modo, t.total, t.acertos, t.erros, t.nao_resp, t.tempo_s, t.aura, YEARWEEK(t.criado_em, 3) semana,
                              DATE_FORMAT(t.criado_em, '%Y-%m-%d %H:%i') quando, u.nome
                       FROM farm_tentativas t JOIN usuarios u ON u.id = t.usuario_id WHERE $fa$fd ORDER BY t.id DESC LIMIT 6000", $pa);
    $ids = array_map(fn($t) => (int)$t['id'], $tent);
    $resp = [];
    if ($ids) foreach (array_chunk($ids, 1000) as $bloco)
        $resp = array_merge($resp, faQ($pdo, 'SELECT tentativa_id, questao, eixo, escolha, acertou FROM farm_respostas WHERE tentativa_id IN (' . implode(',', $bloco) . ')'));
    $banco = faBanco($pdo, true);
    $porEixo = []; $porQ = [];
    foreach (faEixos() as $e) $porEixo[$e] = ['eixo' => $e, 'n' => 0, 'acertos' => 0, 'nao_resp' => 0];
    foreach ($resp as $r) {
        $e = $r['eixo'];
        if (isset($porEixo[$e])) { $porEixo[$e]['n']++; $porEixo[$e]['acertos'] += (int)$r['acertou']; if ($r['escolha'] === null) $porEixo[$e]['nao_resp']++; }
        $q = $r['questao'];
        $porQ[$q] = $porQ[$q] ?? ['q' => $q, 'eixo' => $e, 'enun' => mb_substr(strip_tags((string)($banco[$q]['enunciado'] ?? $q)), 0, 160), 'n' => 0, 'acertos' => 0];
        $porQ[$q]['n']++; $porQ[$q]['acertos'] += (int)$r['acertou'];
    }
    foreach ($porEixo as &$x) $x['pct'] = $x['n'] ? (int)round(100 * $x['acertos'] / $x['n']) : null;
    unset($x);
    foreach ($porQ as &$x) $x['pct'] = (int)round(100 * $x['acertos'] / max(1, $x['n']));
    unset($x);
    $porQ = array_values($porQ);
    usort($porQ, fn($a, $b) => [$a['pct'], -$a['n']] <=> [$b['pct'], -$b['n']]);
    $evol = []; $porModo = []; $porAluno = [];
    foreach ($tent as $t) {
        $k = (string)$t['semana'];
        $evol[$k] = $evol[$k] ?? ['semana' => $k, 'total' => 0, 'acertos' => 0, 'n' => 0, 'alunos' => []];
        $evol[$k]['total'] += (int)$t['total']; $evol[$k]['acertos'] += (int)$t['acertos']; $evol[$k]['n']++; $evol[$k]['alunos'][$t['usuario_id']] = 1;
        $porModo[$t['modo']] = ($porModo[$t['modo']] ?? 0) + 1;
        $a = (int)$t['usuario_id'];
        $porAluno[$a] = $porAluno[$a] ?? ['id' => $a, 'nome' => $t['nome'], 'atividades' => 0, 'total' => 0, 'acertos' => 0, 'aura' => 0, 'ultima' => $t['quando']];
        $porAluno[$a]['atividades']++; $porAluno[$a]['total'] += (int)$t['total']; $porAluno[$a]['acertos'] += (int)$t['acertos']; $porAluno[$a]['aura'] += (int)$t['aura'];
    }
    ksort($evol);
    $evol = array_values(array_map(fn($e) => ['semana' => $e['semana'], 'n' => $e['n'], 'alunos' => count($e['alunos']), 'pct' => $e['total'] ? (int)round(100 * $e['acertos'] / $e['total']) : 0], $evol));
    foreach ($porAluno as &$x) $x['pct'] = $x['total'] ? (int)round(100 * $x['acertos'] / $x['total']) : null;
    unset($x);
    usort($porAluno, fn($a, $b) => strcmp($a['nome'], $b['nome']));
    // estudantes acompanhados sem nenhuma atividade no período (participação)
    $semAtividade = 0;
    if ($alunos !== null) $semAtividade = count(array_diff($alunos, array_keys(array_column($porAluno, null, 'id'))));
    // autoavaliações (percepção) separadas do desempenho
    [$fa2, $pa2] = faFiltro($alunos, 'x.usuario_id');
    $fd2 = $dias ? ' AND x.criado_em >= NOW() - INTERVAL ' . $dias . ' DAY' : '';
    $auto = faQ($pdo, "SELECT x.*, u.nome, DATE_FORMAT(x.criado_em, '%Y-%m-%d %H:%i') criado_em FROM farm_autoavaliacoes x JOIN usuarios u ON u.id = x.usuario_id WHERE $fa2$fd2 ORDER BY x.id DESC LIMIT 1000", $pa2);
    $medias = array_fill(0, 6, 0); $difs = [];
    foreach ($auto as $a) { for ($i = 0; $i < 6; $i++) $medias[$i] += (int)$a['n' . ($i + 1)]; foreach (lista($a['dificeis']) as $d) $difs[$d] = ($difs[$d] ?? 0) + 1; }
    $medias = $auto ? array_map(fn($s) => round($s / count($auto), 1), $medias) : array_fill(0, 6, null);
    arsort($difs);
    $totR = array_sum(array_column($tent, 'total')); $totA = array_sum(array_column($tent, 'acertos'));
    $out = [
        'resumo' => ['estudantes' => $alunos === null ? (int)faV($pdo, 'SELECT COUNT(*) FROM usuarios WHERE admin = 0 AND tipo = \'pessoa\'') : count($alunos),
                     'ativos' => count($porAluno), 'sem_atividade' => $semAtividade, 'atividades' => count($tent), 'respostas' => count($resp),
                     'acertos' => $totA, 'erros' => array_sum(array_column($tent, 'erros')), 'nao_resp' => array_sum(array_column($tent, 'nao_resp')),
                     'aproveitamento' => $totR ? (int)round(100 * $totA / $totR) : null, 'autoavaliacoes' => count($auto), 'salas' => count($salas)],
        'por_eixo' => array_values($porEixo), 'questoes' => array_slice($porQ, 0, 80),
        'maiores_erros' => array_slice(array_values(array_filter($porQ, fn($q) => $q['n'] >= 3 && $q['pct'] < 60)), 0, 10),
        'evolucao' => array_slice($evol, -20), 'por_modo' => $porModo, 'alunos' => $porAluno,
        'auto' => ['medias' => $medias, 'n' => count($auto), 'dificeis' => $difs,
                   'recentes' => array_map(fn($a) => faAutoLinha($a) + ['nome' => $a['nome']], array_slice($auto, 0, 40))],
        'historico' => array_map(fn($t) => ['quando' => $t['quando'], 'aluno' => $t['nome'], 'modo' => $t['modo'], 'total' => (int)$t['total'], 'acertos' => (int)$t['acertos'],
                                             'tempo_s' => (int)$t['tempo_s']], array_slice($tent, 0, 80)),
        'salas' => $salas, 'turma' => $turma
    ];
    ok($out);
}

case 'aluno': {
    faExigirProfessor($pdo, $u);
    $id = (int)($_GET['id'] ?? 0);
    if (!faPodeVerAluno($pdo, $u, $id)) erro(403, 'Este estudante não está nas suas turmas nem nas suas salas.');
    $a = faQ($pdo, 'SELECT id, nome, email, escolaridade, instituicao, acess_ajustes FROM usuarios WHERE id = ?', [$id]);
    if (!$a) erro(404, 'Estudante não encontrado.');
    $p = faPerfil($pdo, ['id' => $id]);
    $t = faQ($pdo, "SELECT t.id, t.modo, t.eixo, t.total, t.acertos, t.erros, t.nao_resp, t.aura, t.tempo_s, DATE_FORMAT(t.criado_em, '%Y-%m-%d %H:%i') criado_em, x.titulo atividade, s.nome sala
                    FROM farm_tentativas t LEFT JOIN farm_atividades x ON x.id = t.atividade_id LEFT JOIN farm_salas s ON s.id = t.sala_id WHERE t.usuario_id = ? ORDER BY t.id DESC LIMIT 200", [$id]);
    ok(['aluno' => ['id' => $id, 'nome' => $a[0]['nome'], 'email' => $a[0]['email'], 'escolaridade' => $a[0]['escolaridade'], 'instituicao' => $a[0]['instituicao'],
                    'ajustes' => lista((string)$a[0]['acess_ajustes'])],
        'perfil' => $p, 'nivel' => faNivel($p['aura'], faRequisitosSupremo($pdo, $id)), 'tentativas' => $t, 'dominio' => faDominio($pdo, $id),
        'autoavaliacoes' => array_map('faAutoLinha', faQ($pdo, "SELECT *, DATE_FORMAT(criado_em, '%Y-%m-%d %H:%i') criado_em FROM farm_autoavaliacoes WHERE usuario_id = ? ORDER BY id DESC LIMIT 50", [$id])),
        'medalhas' => array_column(faQ($pdo, 'SELECT medalha FROM farm_medalhas WHERE usuario_id = ?', [$id]), 'medalha'),
        'visitas' => array_column(faQ($pdo, 'SELECT eixo FROM farm_visitas WHERE usuario_id = ?', [$id]), 'eixo')]);
}

case 'relatorio_csv': {
    faExigirProfessor($pdo, $u);
    $turma = (int)($_GET['turma'] ?? 0) ?: null;
    $dias = max(0, min(3650, (int)($_GET['dias'] ?? 0)));
    $tipo = (string)($_GET['tipo'] ?? 'tentativas');
    $alunos = faAlunosDoProfessor($pdo, $u, $turma);
    $fd = $dias ? ' AND t.criado_em >= NOW() - INTERVAL ' . $dias . ' DAY' : '';
    // texto escrito pelo estudante (nome, reflexão) não pode virar fórmula no Excel/Calc: = + - @ ganham um apóstrofo na frente
    $cel = function ($v) { $v = (string)$v; if (!is_numeric($v) && preg_match('/^[=+\-@\t\r]/', $v)) $v = "'" . $v; return '"' . str_replace('"', '""', $v) . '"'; };
    $csv = [];
    $banco = faBanco($pdo, true);
    $nomesEixo = array_column(faBancoJson()['eixos'], 'nome', 'id');
    if ($tipo === 'autoavaliacoes') {
        [$f, $p] = faFiltro($alunos, 'x.usuario_id');
        $fdx = $dias ? ' AND x.criado_em >= NOW() - INTERVAL ' . $dias . ' DAY' : '';
        $csv[] = ['Data', 'Estudante', 'Atividade', '1. Compreendi o conteúdo', '2. Dificuldade dos conceitos', '3. Consigo explicar os modelos', '4. Preciso revisar',
                  '5. Minha participação', '6. Quanto aprendi', 'Conceitos difíceis', 'Reflexão'];
        foreach (faQ($pdo, "SELECT x.*, u.nome FROM farm_autoavaliacoes x JOIN usuarios u ON u.id = x.usuario_id WHERE $f$fdx ORDER BY x.id", $p) as $a)
            $csv[] = [$a['criado_em'], $a['nome'], $a['modo'], $a['n1'], $a['n2'], $a['n3'], $a['n4'], $a['n5'], $a['n6'],
                      implode(', ', array_map(fn($e) => $nomesEixo[$e] ?? $e, lista($a['dificeis']))), $a['reflexao']];
    } else {
        [$f, $p] = faFiltro($alunos);
        $t = faQ($pdo, "SELECT t.*, u.nome, u.email, x.titulo atividade, s.nome sala FROM farm_tentativas t JOIN usuarios u ON u.id = t.usuario_id
                        LEFT JOIN farm_atividades x ON x.id = t.atividade_id LEFT JOIN farm_salas s ON s.id = t.sala_id WHERE $f$fd ORDER BY t.id", $p);
        if ($tipo === 'alunos') {
            $csv[] = ['Estudante', 'E-mail', 'Atividades', 'Questões', 'Acertos', 'Erros', 'Não respondidas', 'Aproveitamento (%)', 'Aura no período', 'Tempo total (min)'];
            $ag = [];
            foreach ($t as $l) {
                $k = $l['usuario_id'];
                $ag[$k] = $ag[$k] ?? [$l['nome'], $l['email'], 0, 0, 0, 0, 0, '', 0, 0];
                $ag[$k][2]++; $ag[$k][3] += $l['total']; $ag[$k][4] += $l['acertos']; $ag[$k][5] += $l['erros']; $ag[$k][6] += $l['nao_resp']; $ag[$k][8] += $l['aura']; $ag[$k][9] += $l['tempo_s'];
            }
            foreach ($ag as $a) { $a[7] = $a[3] ? round(100 * $a[4] / $a[3]) : ''; $a[9] = round($a[9] / 60, 1); $csv[] = $a; }
        } elseif ($tipo === 'questoes' || $tipo === 'eixos') {
            $ids = array_map(fn($l) => (int)$l['id'], $t);
            $ag = [];
            foreach (array_chunk($ids ?: [0], 1000) as $b)
                foreach (faQ($pdo, 'SELECT questao, eixo, escolha, acertou FROM farm_respostas WHERE tentativa_id IN (' . implode(',', $b) . ')') as $r) {
                    $k = $tipo === 'eixos' ? $r['eixo'] : $r['questao'];
                    $ag[$k] = $ag[$k] ?? ['k' => $k, 'eixo' => $r['eixo'], 'n' => 0, 'a' => 0, 'nr' => 0];
                    $ag[$k]['n']++; $ag[$k]['a'] += (int)$r['acertou']; if ($r['escolha'] === null) $ag[$k]['nr']++;
                }
            if ($tipo === 'eixos') {
                $csv[] = ['Eixo', 'Respostas', 'Acertos', 'Não respondidas', 'Aproveitamento (%)'];
                foreach ($ag as $x) $csv[] = [$nomesEixo[$x['k']] ?? $x['k'], $x['n'], $x['a'], $x['nr'], round(100 * $x['a'] / max(1, $x['n']))];
            } else {
                $csv[] = ['Questão', 'Eixo', 'Enunciado', 'Respostas', 'Acertos', 'Não respondidas', 'Aproveitamento (%)'];
                foreach ($ag as $x) $csv[] = [$x['k'], $nomesEixo[$x['eixo']] ?? $x['eixo'], strip_tags((string)($banco[$x['k']]['enunciado'] ?? '')), $x['n'], $x['a'], $x['nr'], round(100 * $x['a'] / max(1, $x['n']))];
            }
        } else {
            $csv[] = ['Data', 'Estudante', 'E-mail', 'Modo', 'Atividade / sala', 'Eixo', 'Questões', 'Acertos', 'Erros', 'Não respondidas', 'Aproveitamento (%)', 'Tempo (s)', 'Aura'];
            foreach ($t as $l) $csv[] = [$l['criado_em'], $l['nome'], $l['email'], $l['modo'], $l['atividade'] ?? $l['sala'] ?? '', $nomesEixo[$l['eixo']] ?? '', $l['total'], $l['acertos'],
                                         $l['erros'], $l['nao_resp'], $l['total'] ? round(100 * $l['acertos'] / $l['total']) : '', $l['tempo_s'], $l['aura']];
        }
    }
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="farm-atomico-' . preg_replace('/[^a-z]/', '', $tipo) . '-' . date('Y-m-d') . '.csv"');
    echo "\xEF\xBB\xBF";                                              // BOM: o Excel abre com acentos
    foreach ($csv as $linha) echo implode(';', array_map($cel, $linha)) . "\r\n";
    exit;
}

/* ======================= admin ======================= */

case 'admin_professores': {
    exigirAdmin();
    ok(['pedidos' => faQ($pdo, "SELECT p.usuario_id, p.status, p.instituicao, p.mensagem, DATE_FORMAT(p.criado_em, '%Y-%m-%d %H:%i') criado_em, u.nome, u.email
                                FROM farm_professores p JOIN usuarios u ON u.id = p.usuario_id ORDER BY p.status = 'pendente' DESC, p.criado_em DESC LIMIT 300")]);
}

case 'admin_professor_decidir': {
    $exigePost();
    $adm = exigirAdmin();
    $status = (string)($in['status'] ?? '');
    if (!in_array($status, ['aprovado', 'recusado'], true)) erro(422, 'Decisão inválida.');
    $pdo->prepare('UPDATE farm_professores SET status = ?, decidido_em = NOW(), decidido_por = ? WHERE usuario_id = ?')->execute([$status, $adm['id'], (int)($in['usuario_id'] ?? 0)]);
    ok();
}

default:
    erro(404, 'Ação desconhecida.');
}
