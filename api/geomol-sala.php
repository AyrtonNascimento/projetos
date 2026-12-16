<?php
/*
 * Missão Geometria Molecular — salas ao vivo (login obrigatório). O professor é o host e controla o ritmo.
 * Comunicação em tempo real por consulta curta (o navegador pergunta a cada ~1,5 s e só recebe dados se a versão mudou),
 * a mesma técnica das salas da Aura Orgânica e do LABQUIM, que funciona na hospedagem compartilhada.
 *
 *   POST ?acao=criar     { nome, nivel, modulo:quiz|construtor, modo:individual|equipes|colaborativo, equipes:[nomes],
 *                          max, tempo:0|30|45|60|90|120, duracao:0..180 (min), ranking_publico, turma_id?, itens:[...] } → { codigo }
 *   POST ?acao=entrar    { codigo, equipe, mostrar_nome }      POST ?acao=sair { codigo }   (a qualquer momento; pode voltar à mesma equipe)
 *   GET  ?acao=estado&codigo=XXXXXX&v=<versão>
 *   POST ?acao=responder { codigo, escolha }  ou  { codigo, estrutura:{central, ligantes:[{el,ordem}], E} }
 *   POST ?acao=iniciar|pausar|retomar|revelar|proxima|encerrar|equipes_auto|excluir { codigo }   (só o host)
 *   POST ?acao=remover   { codigo, usuario_id }                                               (só o host)
 *   GET  ?acao=minhas                                                                         (salas do host)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_geomol.php';
require __DIR__ . '/_sala_rapida.php';

// "estado" sai do arquivo compartilhado da sala (ver _sala_rapida.php); as outras ações usam o banco
$u = srEhEstado() ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : gmDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(400000) : [];

const GS_TEMPOS = [0, 30, 45, 60, 90, 120];
const GS_PONTOS = 10;
const GS_MAX_ITENS = 40;

function gsSala(PDO $pdo, $codigo, bool $travar = false): array {
    $st = $pdo->prepare('SELECT * FROM geomol_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''));
    $st->execute([gmCodigo($codigo)]);
    $s = $st->fetch();
    if (!$s) erro(404, 'Sala não encontrada. Confira o código.');
    foreach (['id', 'host_id', 'max_part', 'tempo_q', 'duracao_min', 'fim_ms', 'pausa_ms', 'pos', 'q_inicio_ms', 'versao', 'pausada', 'gravada', 'ranking_publico'] as $k) $s[$k] = (int)$s[$k];
    $s['itens'] = json_decode($s['itens'], true) ?: [];
    $s['equipes'] = json_decode($s['equipes'], true) ?: ['Turma'];
    $p = json_decode($s['placar'], true);
    $n = count($s['equipes']);
    $s['placar'] = is_array($p) && isset($p['t']) ? $p : ['t' => array_fill(0, $n, 0), 'u' => array_fill(0, $n, 0)];
    return $s;
}
function gsSalvar(PDO $pdo, array $s, array $campos): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) { $sets[] = "$k = ?"; $par[] = in_array($k, ['itens', 'placar', 'equipes'], true) ? json_encode($v, JSON_UNESCAPED_UNICODE) : $v; }
    $par[] = $s['id'];
    $pdo->prepare('UPDATE geomol_salas SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($par);
    srInvalidar('geomol', $s['codigo']);
}
/* Quem saiu no meio da atividade só aparece com $comQuemSaiu. */
function gsParticipante(PDO $pdo, int $salaId, int $uid, bool $comQuemSaiu = false): ?array {
    $r = gmQ($pdo, 'SELECT equipe, mostrar_nome, saiu_pos FROM geomol_sala_part WHERE sala_id = ? AND usuario_id = ?', [$salaId, $uid]);
    if (!$r || ($r[0]['saiu_pos'] !== null && !$comQuemSaiu)) return null;
    return ['equipe' => (int)$r[0]['equipe'], 'mostrar_nome' => (bool)(int)$r[0]['mostrar_nome'], 'saiu' => $r[0]['saiu_pos'] !== null];
}
function gsMembros(PDO $pdo, int $salaId, int $n): array {
    $m = array_fill(0, $n, 0);
    foreach (gmQ($pdo, 'SELECT equipe, COUNT(*) n FROM geomol_sala_part WHERE sala_id = ? AND saiu_pos IS NULL GROUP BY equipe', [$salaId]) as $r)
        if ((int)$r['equipe'] < $n) $m[(int)$r['equipe']] = (int)$r['n'];
    return $m;
}
function gsHost(PDO $pdo, array $u, $codigo, callable $fn): void {
    $pdo->beginTransaction();
    try {
        $s = gsSala($pdo, $codigo, true);
        if ($s['host_id'] !== $u['id']) erro(403, 'Só o professor que criou a sala (host) pode fazer isso.');
        $fn($s);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    ok();
}
/* Item como o aluno vê: sem gabarito, sem explicação (até revelar). */
function gsPublico(array $it, int $pos): array {
    $p = ['pos' => $pos, 'tipo' => $it['tipo'], 'topico' => $it['topico'], 'enunciado' => $it['enunciado'], 'contexto' => $it['contexto'] ?? '',
          'molecula' => $it['molecula'] ?? ''];
    if ($it['tipo'] === 'multipla') $p['opcoes'] = $it['opcoes'];
    return $p;
}
/* Itens que valem: se a partida acabou antes, só os já jogados. */
function gsJogados(array $s): int {
    if ($s['estado'] === 'lobby' || $s['pos'] < 0) return 0;
    if ($s['estado'] === 'pergunta') return $s['pos'];          // a pergunta aberta não conta
    return min(count($s['itens']), $s['pos'] + 1);
}
/* Fim da partida: grava a participação de cada aluno (tentativa tipo "sala") uma única vez. */
function gsGravar(PDO $pdo, array $s): void {
    if ($s['gravada']) return;
    $jogados = $s['_jogados'] ?? gsJogados($s);
    $parts = gmQ($pdo, 'SELECT usuario_id, saiu_pos FROM geomol_sala_part WHERE sala_id = ?', [$s['id']]);
    $resp = [];
    foreach (gmQ($pdo, 'SELECT usuario_id, pos, acertou, pontos, tempo_ms FROM geomol_sala_resp WHERE sala_id = ? AND pos < ?', [$s['id'], $jogados]) as $r)
        $resp[(int)$r['usuario_id']][(int)$r['pos']] = $r;
    foreach ($parts as $p) {
        $uid = (int)$p['usuario_id'];
        $n = $p['saiu_pos'] === null ? $jogados : min($jogados, (int)$p['saiu_pos']); // quem saiu: só os itens até a saída
        if ($n < 1) continue;
        $det = []; $ac = 0; $pts = 0; $tempo = 0;
        for ($i = 0; $i < $n; $i++) {
            $it = $s['itens'][$i]; $r = $resp[$uid][$i] ?? null;
            $a = $r ? (int)$r['acertou'] : 0; $ac += $a; $pts += $r ? (int)$r['pontos'] : 0; $tempo += $r ? (int)$r['tempo_ms'] : 0;
            $det[] = ['q' => mb_substr((string)$it['ref'], 0, 60), 't' => $it['topico'], 'a' => $a, 'e' => mb_substr((string)$it['enunciado'], 0, 140)];
        }
        $xp = gmSomarXp($pdo, $uid, 5 * $ac);
        $pdo->prepare("INSERT INTO geomol_tentativas (usuario_id, tipo, nivel, sala_id, total, acertos, pontos, tempo_s, xp, detalhes) VALUES (?, 'sala', ?, ?, ?, ?, ?, ?, ?, ?)")
            ->execute([$uid, $s['nivel'], $s['id'], $n, $ac, $pts, (int)round($tempo / 1000), $xp, json_encode($det, JSON_UNESCAPED_UNICODE)]);
    }
    $pdo->prepare('UPDATE geomol_salas SET gravada = 1 WHERE id = ?')->execute([$s['id']]);
}
function gsEncerrar(PDO $pdo, array $s): void {
    $jog = gsJogados($s);
    if ($s['estado'] === 'pergunta' && $s['pos'] >= 0)
        $pdo->prepare('DELETE FROM geomol_sala_resp WHERE sala_id = ? AND pos >= ?')->execute([$s['id'], $s['pos']]);
    $s['_jogados'] = $jog;
    $itens = array_slice($s['itens'], 0, $jog);
    gsSalvar($pdo, $s, ['estado' => 'fim', 'pausada' => 0, 'itens' => $itens, 'pos' => max(-1, $jog - 1)]);
    $s['itens'] = $itens;
    gsGravar($pdo, $s);
}
/* Valida os itens que o navegador do professor montou a partir do banco de questões. */
function gsItens($lista, string $modulo): array {
    if (!is_array($lista) || count($lista) < 1 || count($lista) > GS_MAX_ITENS) erro(422, 'Escolha de 1 a ' . GS_MAX_ITENS . ' itens para a sala.');
    $out = [];
    foreach (array_values($lista) as $i => $it) {
        if (!is_array($it)) erro(422, 'Item inválido.');
        $base = ['ref' => gmTexto($it['ref'] ?? ('item' . $i), 60), 'topico' => gmTexto($it['topico'] ?? 'conceitos', 20),
                 'enunciado' => gmTexto($it['enunciado'] ?? '', 900), 'contexto' => gmTexto($it['contexto'] ?? '', 900),
                 'explicacao' => gmTexto($it['explicacao'] ?? '', 900), 'molecula' => preg_replace('/[^a-z0-9+\-]/', '', (string)($it['molecula'] ?? ''))];
        if ($base['enunciado'] === '') erro(422, 'Item ' . ($i + 1) . ' sem enunciado.');
        if ($modulo === 'construtor') {
            $geo = (string)($it['alvo']['geometria'] ?? '');
            if (!in_array($geo, array_values(GM_FORMAS), true)) erro(422, 'Desafio ' . ($i + 1) . ' sem geometria-alvo.');
            $E = isset($it['alvo']['E']) && $it['alvo']['E'] !== null && $it['alvo']['E'] !== '' ? max(0, min(4, (int)$it['alvo']['E'])) : null;
            $out[] = $base + ['tipo' => 'construir', 'alvo' => ['geometria' => $geo, 'E' => $E]];
        } else {
            $ops = array_values(array_map(fn($o) => gmTexto($o, 400), (array)($it['opcoes'] ?? [])));
            $c = (int)($it['correta'] ?? -1);
            if (count($ops) < 2 || count($ops) > 5 || in_array('', $ops, true) || $c < 0 || $c >= count($ops)) erro(422, 'Questão ' . ($i + 1) . ' com alternativas inválidas.');
            $out[] = $base + ['tipo' => 'multipla', 'opcoes' => $ops, 'correta' => $c];
        }
    }
    return $out;
}
function gsNomeVisivel(array $p, bool $souHost, bool $eu, bool $rankingPublico, int $k): string {
    if ($souHost || $eu || ($rankingPublico && $p['mostrar_nome'])) return gmNomeCurto($p['nome']);
    return 'Participante ' . $k;
}

switch ($acao) {

case 'criar': {
    if (!$POST) erro(405, 'Use POST.');
    gmExigirProfessor($pdo, $u);
    $nome = gmTexto($in['nome'] ?? '', 120);
    if (mb_strlen($nome) < 3) erro(422, 'Dê um nome à atividade.');
    $modulo = ($in['modulo'] ?? '') === 'construtor' ? 'construtor' : 'quiz';
    $modo = in_array($in['modo'] ?? '', ['individual', 'equipes', 'colaborativo'], true) ? $in['modo'] : 'individual';
    if ($modo === 'equipes') {
        $eq = array_values(array_filter(array_map(fn($x) => gmTexto($x, 24), (array)($in['equipes'] ?? [])), 'strlen'));
        if (count($eq) < 2 || count($eq) > 8) erro(422, 'No modo equipes, crie de 2 a 8 equipes.');
    } else $eq = [$modo === 'colaborativo' ? 'Turma toda' : 'Individual'];
    $tempo = (int)($in['tempo'] ?? 0); if (!in_array($tempo, GS_TEMPOS, true)) $tempo = 0;
    $dur = max(0, min(180, (int)($in['duracao'] ?? 0)));
    $max = max(2, min(300, (int)($in['max'] ?? 60)));
    $turma = !empty($in['turma_id']) ? (int)$in['turma_id'] : null;
    if ($turma && (int)gmV($pdo, 'SELECT professor_id FROM geomol_turmas WHERE id = ?', [$turma]) !== $u['id']) $turma = null;
    $itens = gsItens($in['itens'] ?? null, $modulo);
    if (limiteEstourado('gs_criar_' . $u['id'], 30, 60)) erro(429, 'Muitas salas criadas na última hora.');
    $cod = gmNovoCodigo($pdo, 'geomol_salas');
    $pdo->prepare('INSERT INTO geomol_salas (codigo, host_id, turma_id, nome, nivel, modulo, modo, equipes, max_part, tempo_q, duracao_min, ranking_publico, itens, placar)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$cod, $u['id'], $turma, $nome, gmNivel($in['nivel'] ?? ''), $modulo, $modo, json_encode($eq, JSON_UNESCAPED_UNICODE), $max, $tempo, $dur,
                   !empty($in['ranking_publico']) ? 1 : 0, json_encode($itens, JSON_UNESCAPED_UNICODE),
                   json_encode(['t' => array_fill(0, count($eq), 0), 'u' => array_fill(0, count($eq), 0)])]);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    gmExigirProfessor($pdo, $u);
    $l = gmQ($pdo, "SELECT s.codigo, s.nome, s.nivel, s.modulo, s.modo, s.estado, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em,
                           (SELECT COUNT(*) FROM geomol_sala_part p WHERE p.sala_id = s.id) participantes
                    FROM geomol_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 100", [$u['id']]);
    ok(['salas' => $l]);
}

case 'entrar': {
    if (!$POST) erro(405, 'Use POST.');
    $s = gsSala($pdo, $in['codigo'] ?? '');
    if ($s['host_id'] === $u['id']) erro(422, 'Você é o host desta sala: conduza a atividade pela tela do professor.');
    if ($s['estado'] === 'fim') erro(409, 'Esta atividade já terminou.');
    $nE = count($s['equipes']);
    $equipe = $s['modo'] === 'equipes' ? (int)($in['equipe'] ?? -1) : 0;
    if ($equipe < 0 || $equipe >= $nE) erro(422, 'Escolha a sua equipe.');
    $mostrar = !empty($in['mostrar_nome']) ? 1 : 0;
    $ja = gsParticipante($pdo, $s['id'], $u['id'], true);
    if ($ja && $s['estado'] !== 'lobby') {
        if ($ja['saiu']) {
            $pdo->prepare('UPDATE geomol_sala_part SET saiu_pos = NULL WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
            gsSalvar($pdo, $s, []);
        }
        ok(['equipe' => $ja['equipe'], 'aviso' => 'A atividade já começou: você continua na mesma equipe.']);
    }
    if (!$ja && (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_sala_part WHERE sala_id = ? AND saiu_pos IS NULL', [$s['id']]) >= $s['max_part']) erro(409, 'A sala atingiu o número máximo de participantes.');
    $pdo->prepare('INSERT INTO geomol_sala_part (sala_id, usuario_id, equipe, mostrar_nome) VALUES (?, ?, ?, ?)
                   ON DUPLICATE KEY UPDATE equipe = VALUES(equipe), mostrar_nome = VALUES(mostrar_nome)')->execute([$s['id'], $u['id'], $equipe, $mostrar]);
    gsSalvar($pdo, $s, []);
    ok(['equipe' => $equipe]);
}

case 'sair': {
    if (!$POST) erro(405, 'Use POST.');
    $pdo->beginTransaction();
    $s = gsSala($pdo, $in['codigo'] ?? '', true); // travada: não sai no meio do cálculo do placar
    $p = gsParticipante($pdo, $s['id'], $u['id']);
    if ($p && $s['estado'] === 'lobby') {
        $pdo->prepare('DELETE FROM geomol_sala_part WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
        gsSalvar($pdo, $s, []);
    } elseif ($p && $s['estado'] !== 'fim') {
        // já começou: deixa de contar na sala, mas o que respondeu até aqui vai para o histórico no fim
        $respondeu = (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_sala_resp WHERE sala_id = ? AND pos = ? AND usuario_id = ?', [$s['id'], $s['pos'], $u['id']]);
        $pdo->prepare('UPDATE geomol_sala_part SET saiu_pos = ? WHERE sala_id = ? AND usuario_id = ?')
            ->execute([$s['pos'] + ($s['estado'] === 'pergunta' && !$respondeu ? 0 : 1), $s['id'], $u['id']]);
        gsSalvar($pdo, $s, []);
    }
    $pdo->commit();
    ok();
}

case 'estado': {
    $cod = gmCodigo($_GET['codigo'] ?? '');
    $doBanco = function () use ($cod) {
        $pdo = gmDb();
        $s = gsSala($pdo, $cod);
        return [
            's' => $s,
            'parts' => gmQ($pdo, 'SELECT p.usuario_id, p.equipe, p.mostrar_nome, u.nome, u.acess_ajustes FROM geomol_sala_part p JOIN usuarios u ON u.id = p.usuario_id
                                  WHERE p.sala_id = ? AND p.saiu_pos IS NULL ORDER BY p.entrou_em', [$s['id']]),
            'resp' => gmQ($pdo, 'SELECT r.usuario_id, r.equipe, r.resposta, r.acertou FROM geomol_sala_resp r
                                 JOIN geomol_sala_part p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id AND p.saiu_pos IS NULL
                                 WHERE r.sala_id = ? AND r.pos = ?', [$s['id'], $s['pos']]),
            'todas' => $s['estado'] === 'fim' ? gmQ($pdo, 'SELECT usuario_id, pos, acertou, pontos FROM geomol_sala_resp WHERE sala_id = ?', [$s['id']]) : [],
        ];
    };
    $acabou = fn($d) => $d['s']['estado'] === 'fim';
    $D = srDados('geomol', $cod, $doBanco, $acabou);
    $s = $D['s'];
    $agora = gmAgoraMs();
    // tempo total da atividade esgotado → encerra sozinha
    if ($s['fim_ms'] > 0 && !$s['pausada'] && in_array($s['estado'], ['pergunta', 'revelada'], true) && $agora > $s['fim_ms']) {
        $pdo = gmDb();
        $pdo->beginTransaction();
        $s = gsSala($pdo, $cod, true);
        if (in_array($s['estado'], ['pergunta', 'revelada'], true)) gsEncerrar($pdo, $s);
        $pdo->commit();
        srLimpar('geomol', $cod);
        $D = srDados('geomol', $cod, $doBanco, $acabou);
        $s = $D['s'];
    }
    if ((int)($_GET['v'] ?? 0) === $s['versao']) ok(['mudou' => false, 'agora_ms' => $agora]);

    $souHost = $s['host_id'] === $u['id'];
    $nE = count($s['equipes']);
    $parts = $D['parts'];
    $eu = null; $membros = array_fill(0, $nE, 0);
    foreach ($parts as $p) { if ((int)$p['equipe'] < $nE) $membros[(int)$p['equipe']]++; if ((int)$p['usuario_id'] === $u['id']) $eu = $p; }
    if (!$souHost && !$eu && $s['estado'] !== 'lobby' && !$u['admin']) erro(403, 'Entre na sala com o código para acompanhar.');

    $total = count($s['itens']);
    $resp = [];
    if ($s['pos'] >= 0 && $s['pos'] < $total)
        foreach ($D['resp'] as $r)
            $resp[(int)$r['usuario_id']] = $r;
    $fator = $eu ? fatorTempo((string)$eu['acess_ajustes']) : 1.0;
    $out = [
        'mudou' => true, 'v' => $s['versao'], 'agora_ms' => $agora, 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'nivel' => $s['nivel'],
        'modulo' => $s['modulo'], 'modo' => $s['modo'], 'estado' => $s['estado'], 'pausada' => (bool)$s['pausada'], 'sou_host' => $souHost,
        'equipes' => $s['equipes'], 'membros' => $membros, 'placar' => $s['placar']['t'], 'ultimo_ganho' => $s['placar']['u'],
        'pos' => $s['pos'], 'total' => $total, 'tempo_q' => $s['tempo_q'], 'q_inicio_ms' => $s['q_inicio_ms'], 'fim_ms' => $s['fim_ms'],
        'duracao_min' => $s['duracao_min'], 'max' => $s['max_part'], 'ranking_publico' => (bool)$s['ranking_publico'],
        'n_participantes' => count($parts), 'respondidas' => count($resp),
        'eu' => $eu ? ['equipe' => (int)$eu['equipe'], 'mostrar_nome' => (bool)(int)$eu['mostrar_nome'], 'fator_tempo' => $fator] : null,
        'tempo_maximo' => (int)ceil($s['tempo_q'] * max(array_merge([1.0], array_map(fn($p) => fatorTempo((string)$p['acess_ajustes']), $parts))))
    ];
    $k = 0;
    $out['participantes'] = array_map(function ($p) use ($souHost, $u, $resp, $s, &$k) {
        $k++;
        $eu = (int)$p['usuario_id'] === $u['id'];
        return ['id' => $souHost ? (int)$p['usuario_id'] : null, 'nome' => gsNomeVisivel($p, $souHost, $eu, (bool)$s['ranking_publico'], $k),
                'equipe' => (int)$p['equipe'], 'respondeu' => isset($resp[(int)$p['usuario_id']]), 'eu' => $eu,
                'ajustes' => $souHost ? lista((string)$p['acess_ajustes']) : []]; // o host vê só os ajustes, nunca o tipo de deficiência
    }, $parts);

    if ($s['pos'] >= 0 && $s['pos'] < $total && $s['estado'] !== 'lobby' && $s['estado'] !== 'fim') {
        $it = $s['itens'][$s['pos']];
        $pub = gsPublico($it, $s['pos']);
        if ($eu && isset($resp[$u['id']])) $pub['minha'] = json_decode($resp[$u['id']]['resposta'], true);
        if ($s['estado'] === 'revelada') {
            $pub['explicacao'] = $it['explicacao'];
            if ($it['tipo'] === 'multipla') {
                $pub['correta'] = $it['correta'];
                $dist = array_fill(0, count($it['opcoes']), 0);
                foreach ($resp as $r) { $e = json_decode($r['resposta'], true); if (is_array($e) && isset($dist[(int)($e['escolha'] ?? -1)])) $dist[(int)$e['escolha']]++; }
                $pub['distribuicao'] = $dist;
            } else $pub['alvo'] = $it['alvo'];
            $pub['acertos'] = count(array_filter($resp, fn($r) => (int)$r['acertou'] === 1));
            if ($eu && isset($resp[$u['id']])) $pub['acertei'] = (bool)(int)$resp[$u['id']]['acertou'];
        }
        $out['item'] = $pub;
    }

    if ($s['estado'] === 'fim') {
        $ac = [];
        foreach ($D['todas'] as $r) {
            $a = $ac[(int)$r['usuario_id']] ?? ['ac' => 0, 'pts' => 0, 'n' => 0];
            $ac[(int)$r['usuario_id']] = ['ac' => $a['ac'] + (int)$r['acertou'], 'pts' => $a['pts'] + (int)$r['pontos'], 'n' => $a['n'] + 1];
        }
        $rk = []; $k = 0;
        foreach ($parts as $p) {
            $k++; $a = $ac[(int)$p['usuario_id']] ?? ['ac' => 0, 'pts' => 0, 'n' => 0];
            $rk[] = ['nome' => gsNomeVisivel($p, $souHost, (int)$p['usuario_id'] === $u['id'], (bool)$s['ranking_publico'], $k),
                     'equipe' => (int)$p['equipe'], 'acertos' => $a['ac'], 'pontos' => $a['pts'], 'eu' => (int)$p['usuario_id'] === $u['id']];
        }
        usort($rk, fn($a, $b) => [$b['pontos'], $b['acertos']] <=> [$a['pontos'], $a['acertos']]);
        // o ranking individual só aparece para os alunos se o professor permitiu
        $out['ranking'] = ($souHost || $s['ranking_publico']) ? $rk : array_values(array_filter($rk, fn($r) => $r['eu']));
        $totRes = array_sum(array_map(fn($a) => $a['n'], $ac)); $totAc = array_sum(array_map(fn($a) => $a['ac'], $ac));
        $out['coletivo'] = ['respostas' => $totRes, 'acertos' => $totAc, 'pct' => $totRes ? (int)round(100 * $totAc / $totRes) : 0];
        if ($eu) {
            $minhas = [];
            foreach ($D['todas'] as $r) if ((int)$r['usuario_id'] === $u['id']) $minhas[(int)$r['pos']] = $r;
            $det = [];
            foreach ($s['itens'] as $pos => $it) {
                $r = $minhas[$pos] ?? null;
                $det[] = ['enunciado' => $it['enunciado'], 'topico' => $it['topico'], 'acertou' => $r ? (bool)(int)$r['acertou'] : false, 'respondeu' => (bool)$r,
                          'certa' => $it['tipo'] === 'multipla' ? $it['opcoes'][$it['correta']] : null, 'explicacao' => $it['explicacao']];
            }
            $a = $ac[$u['id']] ?? ['ac' => 0, 'pts' => 0, 'n' => 0];
            $out['meu'] = ['acertos' => $a['ac'], 'pontos' => $a['pts'], 'respondidas' => $a['n'], 'total' => $total, 'detalhes' => $det];
        }
    }
    ok($out);
}

case 'responder': {
    if (!$POST) erro(405, 'Use POST.');
    $s = gsSala($pdo, $in['codigo'] ?? '');
    if ($s['estado'] !== 'pergunta') erro(409, 'Não há item aberto agora.');
    if ($s['pausada']) erro(409, 'A atividade está pausada pelo professor.');
    $p = gsParticipante($pdo, $s['id'], $u['id']);
    if (!$p) erro(403, 'Entre na sala para responder.');
    $it = $s['itens'][$s['pos']];
    $tempo = max(0, gmAgoraMs() - $s['q_inicio_ms']);
    $fator = in_array('tempo', $u['acessibilidade']['ajustes'], true) ? FATOR_TEMPO_EXTRA : 1.0;
    if ($s['tempo_q'] > 0 && $tempo > ($s['tempo_q'] * $fator + 3) * 1000) erro(409, 'O tempo deste item acabou.');
    $retorno = [];
    if ($it['tipo'] === 'multipla') {
        $esc = (int)($in['escolha'] ?? -1);
        if ($esc < 0 || $esc >= count($it['opcoes'])) erro(422, 'Alternativa inválida.');
        $acertou = $esc === $it['correta'];
        $resposta = ['escolha' => $esc];
    } else {
        $av = gmAvaliarEstrutura($in['estrutura'] ?? null);
        $acertou = $av['ok'] && $av['forma'] === $it['alvo']['geometria'] && ($it['alvo']['E'] === null || $av['E'] === $it['alvo']['E']);
        $resposta = ['central' => $av['central'] ?? '', 'n' => $av['n'] ?? 0, 'E' => $av['E'] ?? 0, 'forma' => $av['forma'] ?? null];
        if (!$av['ok']) $retorno['motivo'] = $av['motivo'];
    }
    $bonus = ($acertou && $s['tempo_q'] > 0) ? (int)round(5 * max(0, 1 - $tempo / ($s['tempo_q'] * $fator * 1000))) : 0;
    $pontos = $acertou ? GS_PONTOS + $bonus : 0;
    $st = $pdo->prepare('INSERT IGNORE INTO geomol_sala_resp (sala_id, pos, usuario_id, equipe, resposta, acertou, pontos, tempo_ms) VALUES (?,?,?,?,?,?,?,?)');
    $st->execute([$s['id'], $s['pos'], $u['id'], $p['equipe'], json_encode($resposta, JSON_UNESCAPED_UNICODE), $acertou ? 1 : 0, $pontos, min($tempo, 4000000000)]);
    if ($st->rowCount() === 0) erro(409, 'Você já respondeu este item.');
    gsSalvar($pdo, $s, []);
    ok($retorno + ['registrada' => true]);
}

case 'iniciar':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'lobby') erro(409, 'A atividade já começou.');
        if (!(int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_sala_part WHERE sala_id = ?', [$s['id']])) erro(409, 'Espere pelo menos um estudante entrar.');
        $agora = gmAgoraMs();
        gsSalvar($pdo, $s, ['estado' => 'pergunta', 'pos' => 0, 'q_inicio_ms' => $agora, 'fim_ms' => $s['duracao_min'] ? $agora + $s['duracao_min'] * 60000 : 0]);
    });

case 'pausar':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if (!in_array($s['estado'], ['pergunta', 'revelada'], true) || $s['pausada']) erro(409, 'Não há atividade em andamento para pausar.');
        gsSalvar($pdo, $s, ['pausada' => 1, 'pausa_ms' => gmAgoraMs()]);
    });

case 'retomar':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if (!$s['pausada']) erro(409, 'A atividade não está pausada.');
        $parada = max(0, gmAgoraMs() - $s['pausa_ms']); // o tempo parado não conta
        gsSalvar($pdo, $s, ['pausada' => 0, 'pausa_ms' => 0, 'q_inicio_ms' => $s['q_inicio_ms'] + $parada, 'fim_ms' => $s['fim_ms'] ? $s['fim_ms'] + $parada : 0]);
    });

case 'revelar':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'pergunta') erro(409, 'Não há item aberto.');
        $nE = count($s['equipes']);
        $membros = gsMembros($pdo, $s['id'], $nE);
        $ac = array_fill(0, $nE, 0);
        foreach (gmQ($pdo, 'SELECT r.equipe, SUM(r.acertou) ac FROM geomol_sala_resp r
                            JOIN geomol_sala_part p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id AND p.saiu_pos IS NULL
                            WHERE r.sala_id = ? AND r.pos = ? GROUP BY r.equipe', [$s['id'], $s['pos']]) as $r)
            if ((int)$r['equipe'] < $nE) $ac[(int)$r['equipe']] = (int)$r['ac'];
        $pl = $s['placar'];
        // a equipe ganha 10 × a fração dos seus membros que acertou (quem não responde conta como erro)
        for ($e = 0; $e < $nE; $e++) { $pl['u'][$e] = $membros[$e] ? (int)round(GS_PONTOS * $ac[$e] / $membros[$e]) : 0; $pl['t'][$e] += $pl['u'][$e]; }
        gsSalvar($pdo, $s, ['estado' => 'revelada', 'placar' => $pl, 'pausada' => 0]);
    });

case 'proxima':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'revelada') erro(409, 'Mostre a resposta antes de avançar.');
        if ($s['pos'] + 1 >= count($s['itens'])) { gsEncerrar($pdo, $s); return; }
        gsSalvar($pdo, $s, ['estado' => 'pergunta', 'pos' => $s['pos'] + 1, 'q_inicio_ms' => gmAgoraMs(), 'pausada' => 0]);
    });

case 'encerrar':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] === 'fim') return;
        gsEncerrar($pdo, $s);
    });

case 'equipes_auto':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['modo'] !== 'equipes' || $s['estado'] !== 'lobby') erro(409, 'Só dá para distribuir equipes antes de começar, no modo equipes.');
        $ids = array_column(gmQ($pdo, 'SELECT usuario_id FROM geomol_sala_part WHERE sala_id = ? ORDER BY RAND()', [$s['id']]), 'usuario_id');
        $st = $pdo->prepare('UPDATE geomol_sala_part SET equipe = ? WHERE sala_id = ? AND usuario_id = ?');
        foreach ($ids as $i => $id) $st->execute([$i % count($s['equipes']), $s['id'], $id]);
        gsSalvar($pdo, $s, []);
    });

case 'remover':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $uid = (int)($in['usuario_id'] ?? 0);
        $pdo->prepare('DELETE FROM geomol_sala_part WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $uid]);
        $pdo->prepare('DELETE FROM geomol_sala_resp WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $uid]);
        gsSalvar($pdo, $s, []);
    });

case 'excluir':
    if (!$POST) erro(405, 'Use POST.');
    gsHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        $pdo->prepare('DELETE FROM geomol_salas WHERE id = ?')->execute([$s['id']]);
        srInvalidar('geomol', $s['codigo']);
    });

default:
    erro(404, 'Ação desconhecida.');
}
