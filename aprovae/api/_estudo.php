<?php
/*
 * APROVAÊ — ambiente do estudante: banco filtrado, prática, respostas, indicadores, histórico e listas.
 *
 * Princípio: o estudante nunca recebe gabarito nem resolução antes de responder, e o acerto
 * é calculado aqui no servidor.
 */
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_estudo.php') { http_response_code(404); exit; }

const CHAVES_FILTRO = ['disciplina', 'serie', 'conteudo', 'competencia', 'habilidade', 'dificuldade', 'origem', 'busca', 'situacao'];

function limparFiltros($p): array {
    $f = [];
    if (!is_array($p)) return $f;
    foreach (CHAVES_FILTRO as $k) {
        if (!isset($p[$k]) || $p[$k] === '' || is_array($p[$k])) continue;
        $f[$k] = mb_substr((string)$p[$k], 0, 200);
    }
    return $f;
}

/* WHERE das questões liberadas para estudo que atendem aos filtros (alias q) */
function filtroEstudo(array $p, string $uid): array {
    $w = [SQL_PUBLICADA]; $v = [];
    foreach (['disciplina' => 'q.disciplina_id', 'serie' => 'q.serie'] as $k => $col) {
        if (isset($p[$k])) { $w[] = "$col = ?"; $v[] = intOuNulo($p[$k]); }
    }
    if (isset($p['dificuldade'])) { $w[] = 'q.dificuldade = ?'; $v[] = umDe($p['dificuldade'], DIFICULDADES, 'Dificuldade'); }
    if (isset($p['origem'])) { $w[] = 'q.origem = ?'; $v[] = umDe($p['origem'], ORIGENS, 'Origem'); }
    if (isset($p['conteudo'])) {
        $w[] = 'EXISTS (SELECT 1 FROM aprovae_questao_conteudos c WHERE c.questao_id = q.id AND c.conteudo_id = ?)'; $v[] = intOuNulo($p['conteudo']);
    }
    if (isset($p['habilidade'])) {
        $w[] = 'EXISTS (SELECT 1 FROM aprovae_questao_habilidades h WHERE h.questao_id = q.id AND h.validada = 1 AND h.habilidade_id = ?)'; $v[] = intOuNulo($p['habilidade']);
    }
    if (isset($p['competencia'])) {
        $w[] = 'EXISTS (SELECT 1 FROM aprovae_questao_habilidades h JOIN aprovae_habilidades hb ON hb.id = h.habilidade_id
                        WHERE h.questao_id = q.id AND h.validada = 1 AND hb.competencia_id = ?)'; $v[] = intOuNulo($p['competencia']);
    }
    if (isset($p['busca']) && trim($p['busca']) !== '') {
        $w[] = "CONCAT(q.contexto, ' ', q.enunciado) LIKE ?"; $v[] = '%' . addcslashes(trim($p['busca']), '%_\\') . '%';
    }
    // "erradas"/"acertadas" olham a ÚLTIMA resposta do estudante à questão
    $ultima = '(SELECT r.correta FROM aprovae_respostas r WHERE r.questao_id = q.id AND r.estudante_id = ? ORDER BY r.criado_em DESC, r.id DESC LIMIT 1)';
    switch ($p['situacao'] ?? 'todas') {
        case 'nao_resolvidas': $w[] = 'NOT EXISTS (SELECT 1 FROM aprovae_respostas r WHERE r.questao_id = q.id AND r.estudante_id = ?)'; $v[] = $uid; break;
        case 'resolvidas': $w[] = 'EXISTS (SELECT 1 FROM aprovae_respostas r WHERE r.questao_id = q.id AND r.estudante_id = ?)'; $v[] = $uid; break;
        case 'erradas': $w[] = "$ultima = 0"; $v[] = $uid; break;
        case 'acertadas': $w[] = "$ultima = 1"; $v[] = $uid; break;
    }
    return [implode(' AND ', $w), $v];
}

/* ---------- Montagem das questões (em lote) ---------- */
function porQuestao(array $linhas, callable $fn): array { $m = []; foreach ($linhas as $l) $m[$l['questao_id']][] = $fn($l); return $m; }

/* Sem gabarito, sem resolução, sem texto original da fonte. Mantém a ordem de $ids. */
function questoesEstudo(array $ids): array {
    if (!$ids) return [];
    $in = marcas($ids);
    $qs = [];
    foreach (todas("SELECT id, disciplina_id, serie, dificuldade, origem, fonte, ano_aplicacao, contexto, enunciado FROM aprovae_questoes WHERE id IN ($in)", $ids) as $q) {
        foreach (['disciplina_id', 'serie', 'ano_aplicacao'] as $k) $q[$k] = $q[$k] === null ? null : (int)$q[$k];
        $qs[$q['id']] = $q;
    }
    $alts = porQuestao(todas("SELECT questao_id, letra, texto FROM aprovae_questao_alternativas WHERE questao_id IN ($in) ORDER BY letra", $ids),
        fn($l) => ['letra' => $l['letra'], 'texto' => $l['texto']]);
    $imgs = porQuestao(todas("SELECT questao_id, ordem, caminho, alt, legenda FROM aprovae_questao_imagens WHERE questao_id IN ($in) ORDER BY ordem", $ids),
        fn($l) => ['ordem' => (int)$l['ordem'], 'caminho' => $l['caminho'], 'alt' => $l['alt'], 'legenda' => $l['legenda']]);
    $cont = porQuestao(todas("SELECT qc.questao_id, c.id, c.nome, qc.principal FROM aprovae_questao_conteudos qc JOIN aprovae_conteudos c ON c.id = qc.conteudo_id
                              WHERE qc.questao_id IN ($in) ORDER BY qc.principal DESC, c.nome", $ids),
        fn($l) => ['id' => (int)$l['id'], 'nome' => $l['nome'], 'principal' => (bool)$l['principal']]);
    $habs = porQuestao(todas("SELECT qh.questao_id, h.id, h.numero, k.numero AS competencia, h.descricao FROM aprovae_questao_habilidades qh
                              JOIN aprovae_habilidades h ON h.id = qh.habilidade_id JOIN aprovae_competencias k ON k.id = h.competencia_id
                              WHERE qh.questao_id IN ($in) AND qh.validada = 1 ORDER BY h.numero", $ids),
        fn($l) => ['id' => (int)$l['id'], 'numero' => (int)$l['numero'], 'competencia' => (int)$l['competencia'], 'descricao' => $l['descricao']]);
    $r = [];
    foreach ($ids as $id) {
        if (!isset($qs[$id])) continue;
        $r[$id] = $qs[$id] + ['alternativas' => $alts[$id] ?? [], 'imagens' => $imgs[$id] ?? [], 'conteudos' => $cont[$id] ?? [], 'habilidades' => $habs[$id] ?? []];
    }
    return $r;
}

function resolucoes(array $ids): array {
    if (!$ids) return [];
    $in = marcas($ids);
    $com = porQuestao(todas("SELECT questao_id, letra, comentario FROM aprovae_questao_alternativas WHERE questao_id IN ($in) ORDER BY letra", $ids),
        fn($l) => ['letra' => $l['letra'], 'comentario' => $l['comentario']]);
    $r = [];
    foreach (todas("SELECT id, gabarito, res_interpretacao, res_fundamentacao, res_passo_a_passo, res_sintese FROM aprovae_questoes WHERE id IN ($in)", $ids) as $q) {
        $r[$q['id']] = ['gabarito' => $q['gabarito'], 'interpretacao' => $q['res_interpretacao'], 'fundamentacao' => $q['res_fundamentacao'],
                        'passo_a_passo' => $q['res_passo_a_passo'], 'sintese' => $q['res_sintese'], 'comentarios' => $com[$q['id']] ?? []];
    }
    return $r;
}

/* Nome do conteúdo principal de cada questão */
function conteudosPrincipais(array $ids): array {
    if (!$ids) return [];
    $m = [];
    foreach (todas('SELECT qc.questao_id, c.nome FROM aprovae_questao_conteudos qc JOIN aprovae_conteudos c ON c.id = qc.conteudo_id
                    WHERE qc.questao_id IN (' . marcas($ids) . ') ORDER BY qc.principal DESC, c.nome', $ids) as $l) {
        if (!isset($m[$l['questao_id']])) $m[$l['questao_id']] = $l['nome'];
    }
    return $m;
}

/* ---------- Banco e prática ---------- */
function acao_estudo_buscar(array $d): array {
    $u = exigirUsuario();
    $p = $d['p'] ?? [];
    $lim = max(1, min(50, intOuNulo($p['limite'] ?? 20) ?? 20));
    $off = max(0, intOuNulo($p['deslocamento'] ?? 0) ?? 0);
    [$w, $v] = filtroEstudo(limparFiltros($p), $u['id']);
    $total = (int)valor("SELECT COUNT(*) FROM aprovae_questoes q WHERE $w", $v);
    $itens = todas("SELECT q.id, q.serie, q.dificuldade, q.origem, q.fonte, q.ano_aplicacao, q.enunciado FROM aprovae_questoes q
                    WHERE $w ORDER BY q.criado_em DESC, q.id LIMIT $lim OFFSET $off", $v);
    $ids = array_column($itens, 'id');
    $cont = conteudosPrincipais($ids);
    $habs = []; $ult = [];
    if ($ids) {
        $in = marcas($ids);
        foreach (todas("SELECT qh.questao_id, h.numero FROM aprovae_questao_habilidades qh JOIN aprovae_habilidades h ON h.id = qh.habilidade_id
                        WHERE qh.questao_id IN ($in) AND qh.validada = 1 ORDER BY h.numero", $ids) as $l) $habs[$l['questao_id']][] = (int)$l['numero'];
        foreach (todas("SELECT questao_id, correta, criado_em FROM aprovae_respostas WHERE estudante_id = ? AND questao_id IN ($in)
                        ORDER BY criado_em DESC, id DESC", [$u['id'], ...$ids]) as $l) {
            if (!isset($ult[$l['questao_id']])) $ult[$l['questao_id']] = ['correta' => (bool)$l['correta'], 'criado_em' => iso($l['criado_em'])];
        }
    }
    foreach ($itens as &$i) {
        foreach (['serie', 'ano_aplicacao'] as $k) $i[$k] = $i[$k] === null ? null : (int)$i[$k];
        $i['conteudo'] = $cont[$i['id']] ?? null;
        $i['habilidades'] = $habs[$i['id']] ?? [];
        $i['ultima'] = $ult[$i['id']] ?? null;
    }
    unset($i);
    return ['total' => $total, 'itens' => $itens];
}

function acao_estudo_sessao(array $d): array {
    $u = exigirUsuario();
    $n = max(1, min(100, intOuNulo($d['quantidade'] ?? 20) ?? 20));
    [$w, $v] = filtroEstudo(limparFiltros($d['p'] ?? []), $u['id']);
    return coluna("SELECT q.id FROM aprovae_questoes q WHERE $w ORDER BY RAND() LIMIT $n", $v);
}

function acao_estudo_questao(array $d): array {
    $u = exigirUsuario();
    $id = exigirUuid($d['id'] ?? null, 'Questão');
    $q = questaoBasica($id);
    if (!$q || !(publicada($q) || podeVer($u, $q))) falha(404, 'Questão indisponível.');
    $j = questoesEstudo([$id])[$id];
    $j['tentativas'] = array_map(fn($r) => ['alternativa' => $r['alternativa'], 'correta' => (bool)$r['correta'], 'criado_em' => iso($r['criado_em'])],
        todas('SELECT alternativa, correta, criado_em FROM aprovae_respostas WHERE questao_id = ? AND estudante_id = ? ORDER BY criado_em DESC, id DESC', [$id, $u['id']]));
    return $j;
}

function acao_estudo_resolucao(array $d): array {
    $u = exigirUsuario();
    $id = exigirUuid($d['id'] ?? null, 'Questão');
    $q = questaoBasica($id);
    if (!$q) falha(404, 'Questão indisponível.');
    $respondeu = (bool)valor('SELECT 1 FROM aprovae_respostas WHERE questao_id = ? AND estudante_id = ? LIMIT 1', [$id, $u['id']]);
    if (!(podeVer($u, $q) || (publicada($q) && $respondeu))) falha(403, 'Responda a questão para ver a resolução.');
    return resolucoes([$id])[$id];
}

/* Registra a resposta; o acerto é calculado aqui, nunca no navegador */
function acao_responder(array $d): array {
    $u = exigirUsuario();
    $id = exigirUuid($d['questao'] ?? null, 'Questão');
    $q = questaoBasica($id);
    if (!$q || !publicada($q)) falha(404, 'Questão indisponível.');
    $alt = strtoupper(trim((string)($d['alternativa'] ?? '')));
    if (!in_array($alt, LETRAS, true)) falha(422, 'Alternativa inválida.');
    $gab = valor('SELECT gabarito FROM aprovae_questoes WHERE id = ?', [$id]);
    if ($gab === null) falha(404, 'Questão sem gabarito.');
    $tempo = max(0, min(1800, intOuNulo($d['tempo'] ?? 0) ?? 0));
    $correta = $alt === $gab;
    q('INSERT INTO aprovae_respostas (estudante_id, questao_id, alternativa, correta, tempo_segundos) VALUES (?, ?, ?, ?, ?)',
      [$u['id'], $id, $alt, $correta ? 1 : 0, $tempo]);
    return ['correta' => $correta, 'alternativa' => $alt] + resolucoes([$id])[$id];
}

/* ---------- Indicadores ---------- */
function acumular(?array &$agg, bool $ok, int $t): void {
    $agg ??= ['total' => 0, 'acertos' => 0, 'tempo_segundos' => 0];
    $agg['total']++; $agg['acertos'] += $ok ? 1 : 0; $agg['tempo_segundos'] += $t;
}

function acao_meu_desempenho(array $d): array {
    $u = exigirUsuario();
    $uid = $u['id'];
    $fuso = (string)($d['fuso'] ?? '');
    $tz = new DateTimeZone(in_array($fuso, DateTimeZone::listIdentifiers(), true) ? $fuso : 'America/Sao_Paulo');
    $utc = new DateTimeZone('UTC');
    $hoje = new DateTimeImmutable('today', $tz);
    $semana = $hoje->modify('monday this week');
    $mes = $hoje->modify('first day of this month');

    $resp = todas('SELECT id, questao_id, correta, tempo_segundos, criado_em FROM aprovae_respostas WHERE estudante_id = ? ORDER BY criado_em DESC, id DESC', [$uid]);
    $total = count($resp); $acertos = 0; $tempo = 0; $distintas = []; $dias = [];
    $semAtual = ['total' => 0, 'acertos' => 0, 'tempo_segundos' => 0];
    $porSemana = []; $porMes = [];
    foreach ($resp as $r) {
        $ok = (int)$r['correta'] === 1; $t = (int)$r['tempo_segundos'];
        $acertos += $ok ? 1 : 0; $tempo += $t; $distintas[$r['questao_id']] = 1;
        $local = (new DateTimeImmutable($r['criado_em'], $utc))->setTimezone($tz);
        $dia = $local->format('Y-m-d');
        $dias[$dia] = 1;
        $sem = $local->modify('monday this week')->format('Y-m-d');
        $m = $local->format('Y-m-01');
        acumular($porSemana[$sem], $ok, $t);
        acumular($porMes[$m], $ok, $t);
        if ($dia >= $semana->format('Y-m-d')) acumular($semAtual, $ok, $t);
    }

    // sequência de dias seguidos com respostas, terminando hoje ou ontem
    $seq = 0;
    if ($dias) {
        $ultimo = new DateTimeImmutable(max(array_keys($dias)), $tz);
        if ($ultimo >= $hoje->modify('-1 day')) {
            for ($x = $ultimo; isset($dias[$x->format('Y-m-d')]); $x = $x->modify('-1 day')) $seq++;
        }
    }

    $semanas = [];
    for ($i = 11; $i >= 0; $i--) {
        $k = $semana->modify("-$i week")->format('Y-m-d');
        $semanas[] = ['inicio' => $k] + ($porSemana[$k] ?? ['total' => 0, 'acertos' => 0, 'tempo_segundos' => 0]);
    }
    $meses = [];
    for ($i = 11; $i >= 0; $i--) {
        $k = $mes->modify("-$i month")->format('Y-m-d');
        $meses[] = ['inicio' => $k] + ($porMes[$k] ?? ['total' => 0, 'acertos' => 0, 'tempo_segundos' => 0]);
    }

    $meta = linha('SELECT questoes_semana, minutos_semana FROM aprovae_metas WHERE estudante_id = ?', [$uid]);
    if ($meta) $meta = ['questoes_semana' => (int)$meta['questoes_semana'], 'minutos_semana' => $meta['minutos_semana'] === null ? null : (int)$meta['minutos_semana']];

    $porSerie = array_map(fn($z) => ['serie' => (int)$z['serie'], 'total' => (int)$z['t'], 'acertos' => (int)$z['a']],
        todas('SELECT q.serie, COUNT(*) t, SUM(r.correta) a FROM aprovae_respostas r JOIN aprovae_questoes q ON q.id = r.questao_id
               WHERE r.estudante_id = ? AND q.serie IS NOT NULL GROUP BY q.serie ORDER BY q.serie', [$uid]));
    $porConteudo = array_map(fn($z) => ['id' => (int)$z['id'], 'nome' => $z['nome'], 'serie' => (int)$z['serie'], 'total' => (int)$z['t'],
                                        'acertos' => (int)$z['a'], 'questoes' => (int)$z['qd']],
        todas('SELECT c.id, c.nome, c.serie, c.ordem, COUNT(*) t, SUM(r.correta) a, COUNT(DISTINCT r.questao_id) qd
               FROM aprovae_respostas r JOIN aprovae_questao_conteudos qc ON qc.questao_id = r.questao_id JOIN aprovae_conteudos c ON c.id = qc.conteudo_id
               WHERE r.estudante_id = ? GROUP BY c.id, c.nome, c.serie, c.ordem ORDER BY c.serie, c.ordem', [$uid]));
    $porCompetencia = array_map(fn($z) => ['id' => (int)$z['id'], 'numero' => (int)$z['numero'], 'total' => (int)$z['t'], 'acertos' => (int)$z['a']],
        todas('SELECT k.id, k.numero, COUNT(DISTINCT r.id) t, COUNT(DISTINCT CASE WHEN r.correta = 1 THEN r.id END) a
               FROM aprovae_respostas r JOIN aprovae_questao_habilidades qh ON qh.questao_id = r.questao_id AND qh.validada = 1
               JOIN aprovae_habilidades h ON h.id = qh.habilidade_id JOIN aprovae_competencias k ON k.id = h.competencia_id
               WHERE r.estudante_id = ? GROUP BY k.id, k.numero ORDER BY k.numero', [$uid]));
    $porHabilidade = array_map(fn($z) => ['id' => (int)$z['id'], 'numero' => (int)$z['numero'], 'total' => (int)$z['t'], 'acertos' => (int)$z['a']],
        todas('SELECT h.id, h.numero, COUNT(*) t, SUM(r.correta) a
               FROM aprovae_respostas r JOIN aprovae_questao_habilidades qh ON qh.questao_id = r.questao_id AND qh.validada = 1
               JOIN aprovae_habilidades h ON h.id = qh.habilidade_id
               WHERE r.estudante_id = ? GROUP BY h.id, h.numero ORDER BY h.numero', [$uid]));

    $rec = array_slice($resp, 0, 8);
    $nomes = conteudosPrincipais(array_values(array_unique(array_column($rec, 'questao_id'))));
    $recentes = array_map(fn($r) => ['id' => (int)$r['id'], 'questao_id' => $r['questao_id'], 'correta' => (bool)$r['correta'],
                                     'criado_em' => iso($r['criado_em']), 'conteudo' => $nomes[$r['questao_id']] ?? null], $rec);

    return [
        'hoje' => $hoje->format('Y-m-d'), 'total' => $total, 'acertos' => $acertos, 'tempo_segundos' => $tempo,
        'questoes_distintas' => count($distintas), 'sequencia_dias' => $seq, 'semana_atual' => $semAtual, 'meta' => $meta,
        'semanas' => $semanas, 'meses' => $meses, 'por_serie' => $porSerie, 'por_conteudo' => $porConteudo,
        'por_competencia' => $porCompetencia, 'por_habilidade' => $porHabilidade, 'recentes' => $recentes,
    ];
}

/* Quantas questões liberadas existem por série/conteúdo/competência/habilidade e quantas o estudante já resolveu */
function acao_mapa_estudo(array $d): array {
    $u = exigirUsuario();
    $feita = [];
    $serie = [];
    foreach (todas('SELECT q.id, q.serie, EXISTS (SELECT 1 FROM aprovae_respostas r WHERE r.questao_id = q.id AND r.estudante_id = ?) AS feita
                    FROM aprovae_questoes q WHERE ' . SQL_PUBLICADA, [$u['id']]) as $q) {
        $feita[$q['id']] = (int)$q['feita'] === 1;
        if ($q['serie'] !== null) $serie[$q['id']] = (int)$q['serie'];
    }
    $somar = function (array &$agg, $chave, string $qid, array &$vistos = null) use ($feita) {
        if ($vistos !== null) { if (isset($vistos[$chave][$qid])) return; $vistos[$chave][$qid] = 1; }
        $agg[$chave] ??= ['id' => $chave, 'disponiveis' => 0, 'resolvidas' => 0];
        $agg[$chave]['disponiveis']++;
        if ($feita[$qid]) $agg[$chave]['resolvidas']++;
    };
    $series = [];
    foreach ($serie as $qid => $s) $somar($series, $s, $qid);
    ksort($series);
    $conteudos = [];
    foreach (todas('SELECT qc.questao_id, qc.conteudo_id FROM aprovae_questao_conteudos qc JOIN aprovae_questoes q ON q.id = qc.questao_id WHERE ' . SQL_PUBLICADA) as $l) {
        $somar($conteudos, (int)$l['conteudo_id'], $l['questao_id']);
    }
    $competencias = []; $habilidades = []; $vistos = [];
    foreach (todas('SELECT qh.questao_id, qh.habilidade_id, h.competencia_id FROM aprovae_questao_habilidades qh
                    JOIN aprovae_habilidades h ON h.id = qh.habilidade_id JOIN aprovae_questoes q ON q.id = qh.questao_id
                    WHERE qh.validada = 1 AND ' . SQL_PUBLICADA) as $l) {
        $somar($habilidades, (int)$l['habilidade_id'], $l['questao_id']);
        $somar($competencias, (int)$l['competencia_id'], $l['questao_id'], $vistos);
    }
    return [
        'total' => count($feita), 'resolvidas' => count(array_filter($feita)),
        'series' => array_values($series), 'conteudos' => array_values($conteudos),
        'competencias' => array_values($competencias), 'habilidades' => array_values($habilidades),
    ];
}

/* Histórico paginado: p = {resultado: todas|acertos|erros, limite, deslocamento} */
function acao_meu_historico(array $d): array {
    $u = exigirUsuario();
    $p = $d['p'] ?? [];
    $lim = max(1, min(100, intOuNulo($p['limite'] ?? 20) ?? 20));
    $off = max(0, intOuNulo($p['deslocamento'] ?? 0) ?? 0);
    $res = $p['resultado'] ?? 'todas';
    $w = 'r.estudante_id = ?'; $v = [$u['id']];
    if ($res === 'acertos') $w .= ' AND r.correta = 1';
    elseif ($res === 'erros') $w .= ' AND r.correta = 0';
    $total = (int)valor("SELECT COUNT(*) FROM aprovae_respostas r WHERE $w", $v);
    $itens = todas("SELECT r.id, r.questao_id, r.alternativa, r.correta, r.tempo_segundos, r.criado_em,
                    (" . SQL_PUBLICADA . ") AS disponivel, q.enunciado
                    FROM aprovae_respostas r JOIN aprovae_questoes q ON q.id = r.questao_id
                    WHERE $w ORDER BY r.criado_em DESC, r.id DESC LIMIT $lim OFFSET $off", $v);
    $nomes = conteudosPrincipais(array_values(array_unique(array_column($itens, 'questao_id'))));
    foreach ($itens as &$i) {
        $i['id'] = (int)$i['id']; $i['correta'] = (bool)$i['correta']; $i['tempo_segundos'] = (int)$i['tempo_segundos'];
        $i['criado_em'] = iso($i['criado_em']); $i['disponivel'] = (int)$i['disponivel'] === 1;
        if (!$i['disponivel']) $i['enunciado'] = null;
        $i['conteudo'] = $nomes[$i['questao_id']] ?? null;
    }
    unset($i);
    return ['total' => $total, 'itens' => $itens];
}

function acao_apagar_historico(array $d): array {
    $u = exigirUsuario();
    q('DELETE FROM aprovae_respostas WHERE estudante_id = ?', [$u['id']]);
    return ['ok' => true];
}

function acao_salvar_meta(array $d): array {
    $u = exigirUsuario();
    $qs = intOuNulo($d['questoes'] ?? null);
    $min = intOuNulo($d['minutos'] ?? null);
    if ($qs === null || $qs < 1 || $qs > 500) falha(422, 'A meta de questões vai de 1 a 500 por semana.');
    if ($min !== null && ($min < 10 || $min > 3000)) falha(422, 'A meta de tempo vai de 10 a 3000 minutos por semana.');
    q('INSERT INTO aprovae_metas (estudante_id, questoes_semana, minutos_semana, atualizado_em) VALUES (?, ?, ?, UTC_TIMESTAMP())
       ON DUPLICATE KEY UPDATE questoes_semana = VALUES(questoes_semana), minutos_semana = VALUES(minutos_semana), atualizado_em = UTC_TIMESTAMP()',
      [$u['id'], $qs, $min]);
    return ['ok' => true];
}

/* ---------- Listas de exercícios (PDF) ---------- */
function acao_minhas_listas(array $d): array {
    $u = exigirUsuario();
    $l = todas('SELECT id, titulo, filtros, questoes, criado_em FROM aprovae_listas WHERE autor_id = ? ORDER BY criado_em DESC', [$u['id']]);
    foreach ($l as &$x) { $x['filtros'] = (object)desjson($x['filtros']); $x['questoes'] = desjson($x['questoes']); $x['criado_em'] = iso($x['criado_em']); }
    unset($x);
    return $l;
}

function acao_montar_lista(array $d): array {
    $u = exigirUsuario();
    $titulo = trim((string)($d['titulo'] ?? ''));
    $n = intOuNulo($d['quantidade'] ?? 0) ?? 0;
    if (mb_strlen($titulo) < 3 || mb_strlen($titulo) > 120) falha(422, 'Dê um título de 3 a 120 caracteres à lista.');
    if ($n < 1 || $n > 60) falha(422, 'A lista pode ter de 1 a 60 questões.');
    if ((int)valor('SELECT COUNT(*) FROM aprovae_listas WHERE autor_id = ?', [$u['id']]) >= 300) falha(422, 'Limite de 300 listas atingido: apague listas antigas.');
    $f = limparFiltros($d['filtros'] ?? []);
    [$w, $v] = filtroEstudo($f, $u['id']);
    $ids = coluna("SELECT q.id FROM aprovae_questoes q WHERE $w ORDER BY RAND() LIMIT $n", $v);
    if (!$ids) falha(404, 'Nenhuma questão encontrada com esses filtros.');
    $id = uuid();
    q('INSERT INTO aprovae_listas (id, autor_id, titulo, filtros, questoes) VALUES (?, ?, ?, ?, ?)', [$id, $u['id'], $titulo, json((object)$f), json($ids)]);
    return ['id' => $id];
}

function acao_apagar_lista(array $d): array {
    $u = exigirUsuario();
    q('DELETE FROM aprovae_listas WHERE id = ? AND autor_id = ?', [exigirUuid($d['id'] ?? null, 'Lista'), $u['id']]);
    return ['ok' => true];
}

/* Versão 'estudante': questões + gabarito (folha final). Versão 'professor': + resolução completa.
   Questões que deixaram de estar liberadas são omitidas (e contadas). */
function acao_lista_impressao(array $d): array {
    $u = exigirUsuario();
    $l = linha('SELECT id, autor_id, titulo, filtros, questoes, criado_em FROM aprovae_listas WHERE id = ?', [exigirUuid($d['id'] ?? null, 'Lista')]);
    if (!$l || !($l['autor_id'] === $u['id'] || ehAdmin($u))) falha(404, 'Lista não encontrada.');
    $prof = ($d['versao'] ?? 'estudante') === 'professor';
    if ($prof && !ehProfessorOuAdmin($u)) falha(403, 'A versão do professor é exclusiva de professores.');
    $todas = array_values(array_filter(desjson($l['questoes']), 'ehUuid'));
    $liberadas = $todas ? coluna('SELECT q.id FROM aprovae_questoes q WHERE q.id IN (' . marcas($todas) . ') AND ' . SQL_PUBLICADA, $todas) : [];
    $ids = array_values(array_intersect($todas, $liberadas));
    $qs = questoesEstudo($ids);
    $res = resolucoes($ids);
    $saida = [];
    foreach ($ids as $id) {
        if (!isset($qs[$id])) continue;
        $saida[] = $prof ? $qs[$id] + ['resolucao' => $res[$id]] : $qs[$id] + ['gabarito' => $res[$id]['gabarito']];
    }
    return ['id' => $l['id'], 'titulo' => $l['titulo'], 'criado_em' => iso($l['criado_em']), 'filtros' => (object)desjson($l['filtros']),
            'total_original' => count($todas), 'questoes' => $saida];
}
