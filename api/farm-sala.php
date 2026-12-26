<?php
/*
 * Farm Atômico — ARENA DE QUÍMICA · Desafio ao vivo (login obrigatório). O professor é o host e controla o ritmo.
 * Tempo real por consulta curta: o navegador pergunta a cada ~1,5 s e só recebe dados quando a versão da sala muda
 * (a mesma técnica das salas da Aura Orgânica, do LABQUIM e da GeoMol Quest, que funciona na hospedagem compartilhada).
 *
 *   POST ?acao=criar     { nome, turma_id?, turma_nome?, modo:individual|equipes|cooperativo, equipes:[nomes], max,
 *                          tempo:0|10..120, pontos:10..1000, bonus_vel, gabarito:imediato|apos_todos|final, ranking:sim|nao, questoes:[ids] } → { codigo }
 *   POST ?acao=entrar    { codigo, equipe, mostrar_nome }     POST ?acao=sair { codigo }   (a qualquer momento; pode voltar à mesma equipe)
 *   GET  ?acao=estado&codigo=XXXXXX&v=<versão>
 *   POST ?acao=responder { codigo, escolha }
 *   POST ?acao=iniciar|pausar|retomar|revelar|proxima|encerrar|equipes_auto|excluir { codigo }   (só o host)
 *   POST ?acao=remover   { codigo, usuario_id }                                               (só o host)
 *   GET  ?acao=minhas                                                                         (salas do host)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_farm.php';
require __DIR__ . '/_sala_rapida.php';

// "estado" sai do arquivo compartilhado da sala (ver _sala_rapida.php); as outras ações usam o banco
$u = srEhEstado() ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : faDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(200000) : [];

const SA_MAX_ITENS = 40;
const SA_ONLINE_MS = 9000;

function saSala(PDO $pdo, $codigo, bool $travar = false): array {
    $st = $pdo->prepare('SELECT s.*, u.nome host_nome, t.nome turma_real FROM farm_salas s JOIN usuarios u ON u.id = s.host_id LEFT JOIN farm_turmas t ON t.id = s.turma_id WHERE s.codigo = ?' . ($travar ? ' FOR UPDATE' : ''));
    $st->execute([faCodigo($codigo)]);
    $s = $st->fetch();
    if (!$s) erro(404, 'Sala não encontrada. Confira o código.');
    foreach (['id', 'host_id', 'max_part', 'tempo_q', 'pontos_base', 'bonus_vel', 'pausa_ms', 'pos', 'q_inicio_ms', 'versao', 'pausada', 'gravada'] as $k) $s[$k] = (int)$s[$k];
    $s['itens'] = json_decode($s['itens'], true) ?: [];
    $s['equipes'] = json_decode($s['equipes'], true) ?: ['Individual'];
    $p = json_decode($s['placar'], true);
    $n = count($s['equipes']);
    $s['placar'] = is_array($p) && isset($p['t']) ? $p : ['t' => array_fill(0, $n, 0), 'u' => array_fill(0, $n, 0)];
    return $s;
}
function saSalvar(PDO $pdo, array $s, array $campos): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) { $sets[] = "$k = ?"; $par[] = in_array($k, ['itens', 'placar', 'equipes'], true) ? json_encode($v, JSON_UNESCAPED_UNICODE) : $v; }
    $par[] = $s['id'];
    $pdo->prepare('UPDATE farm_salas SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($par);
    srInvalidar('farm', $s['codigo']);
}
/* Quem saiu no meio da atividade só aparece com $comQuemSaiu. */
function saParticipante(PDO $pdo, int $salaId, int $uid, bool $comQuemSaiu = false): ?array {
    $r = faQ($pdo, 'SELECT equipe, mostrar_nome, saiu_pos FROM farm_sala_part WHERE sala_id = ? AND usuario_id = ?', [$salaId, $uid]);
    if (!$r || ($r[0]['saiu_pos'] !== null && !$comQuemSaiu)) return null;
    return ['equipe' => (int)$r[0]['equipe'], 'mostrar_nome' => (bool)(int)$r[0]['mostrar_nome'], 'saiu' => $r[0]['saiu_pos'] !== null];
}
function saHost(PDO $pdo, array $u, $codigo, callable $fn): void {
    $pdo->beginTransaction();
    try {
        $s = saSala($pdo, $codigo, true);
        if ($s['host_id'] !== $u['id']) erro(403, 'Só o professor que criou a sala (host) pode fazer isso.');
        $fn($s);
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    ok();
}
/* Mais tempo: o maior entre o ♿ do estudante (+50%) e o que o professor definiu. Sem cronômetro → null. */
function saFatores(PDO $pdo, array $parts): array {
    $ids = array_map(fn($p) => (int)$p['usuario_id'], $parts);
    $ad = [];
    if ($ids) foreach (faQ($pdo, 'SELECT usuario_id, MAX(tempo_fator) f, MAX(sem_cronometro) s, MAX(feedback_reservado) r FROM farm_adaptacoes WHERE usuario_id IN (' . implode(',', $ids) . ') GROUP BY usuario_id') as $r)
        $ad[(int)$r['usuario_id']] = $r;
    $out = [];
    foreach ($parts as $p) {
        $id = (int)$p['usuario_id']; $a = $ad[$id] ?? null;
        $f = max(fatorTempo((string)$p['acess_ajustes']), $a ? (float)$a['f'] : 1.0);
        $out[$id] = ['fator' => ($a && (int)$a['s']) ? null : $f, 'reservado' => $a ? (bool)(int)$a['r'] : false];
    }
    return $out;
}
/* Item como o estudante vê: sem gabarito e sem explicação. */
function saPublico(array $it, int $pos): array {
    return ['pos' => $pos, 'q' => $it['q'], 'eixo' => $it['eixo'], 'enunciado' => $it['enunciado'], 'contexto' => $it['contexto'], 'alternativas' => $it['alternativas'],
            'midia' => $it['midia']];
}
function saJogados(array $s): int {
    if ($s['estado'] === 'lobby' || $s['pos'] < 0) return 0;
    if ($s['estado'] === 'pergunta') return $s['pos'];               // a pergunta aberta não conta
    return min(count($s['itens']), $s['pos'] + 1);
}
/* Respostas da sala: por estudante e, no cooperativo, por equipe (a resposta da equipe vale para todos os membros). */
function saRespostas(PDO $pdo, array $s, int $ate): array {
    $porU = []; $porE = [];
    foreach (faQ($pdo, 'SELECT usuario_id, equipe, pos, escolha, acertou, pontos, tempo_ms FROM farm_sala_resp WHERE sala_id = ? AND pos < ?', [$s['id'], $ate]) as $r) {
        $porU[(int)$r['usuario_id']][(int)$r['pos']] = $r;
        $porE[(int)$r['equipe']][(int)$r['pos']] = $r;
    }
    return [$porU, $porE];
}
function saDe(array $s, array $porU, array $porE, int $uid, int $equipe, int $pos): ?array {
    return $s['modo'] === 'cooperativo' ? ($porE[$equipe][$pos] ?? null) : ($porU[$uid][$pos] ?? null);
}
/* Fim: grava a participação de cada estudante (tentativa "sala") uma única vez, com Aura e conquistas. */
function saGravar(PDO $pdo, array $s): void {
    if ($s['gravada']) return;
    $jogados = $s['_jogados'] ?? saJogados($s);
    $pdo->prepare('UPDATE farm_salas SET gravada = 1 WHERE id = ?')->execute([$s['id']]);
    if ($jogados < 1) return;
    [$porU, $porE] = saRespostas($pdo, $s, $jogados);
    $parts = faQ($pdo, 'SELECT usuario_id, equipe, saiu_pos FROM farm_sala_part WHERE sala_id = ?', [$s['id']]);
    $insT = $pdo->prepare("INSERT INTO farm_tentativas (usuario_id, modo, sala_id, total, acertos, erros, nao_resp, pontos, aura, tempo_s, detalhes) VALUES (?, 'sala', ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $insR = $pdo->prepare('INSERT INTO farm_respostas (tentativa_id, ordem, questao, eixo, escolha, correta, acertou, tempo_ms) VALUES (?,?,?,?,?,?,?,?)');
    foreach ($parts as $p) {
        $uid = (int)$p['usuario_id']; $eq = (int)$p['equipe'];
        $n = $p['saiu_pos'] === null ? $jogados : min($jogados, (int)$p['saiu_pos']); // quem saiu: só as questões até a saída
        if ($n < 1) continue;
        $ac = 0; $er = 0; $nr = 0; $pts = 0; $tempo = 0; $linhas = [];
        for ($i = 0; $i < $n; $i++) {
            $it = $s['itens'][$i]; $r = saDe($s, $porU, $porE, $uid, $eq, $i);
            if (!$r) $nr++; elseif ((int)$r['acertou']) $ac++; else $er++;
            $pts += $r ? (int)$r['pontos'] : 0; $tempo += $r ? (int)$r['tempo_ms'] : 0;
            $linhas[] = [$i, $it['q'], $it['eixo'], $r ? (int)$r['escolha'] : null, (int)$it['correta'], $r ? (int)$r['acertou'] : 0, $r ? (int)$r['tempo_ms'] : null];
        }
        $aura = faSomarAura($pdo, $uid, $pts);
        $insT->execute([$uid, $s['id'], $n, $ac, $er, $nr, $pts, $aura, (int)round($tempo / 1000), json_encode(['modo_sala' => $s['modo']], JSON_UNESCAPED_UNICODE)]);
        $tid = (int)$pdo->lastInsertId();
        foreach ($linhas as $l) $insR->execute(array_merge([$tid], $l));
    }
    foreach ($parts as $p) faConquistas($pdo, (int)$p['usuario_id']);
}
function saEncerrar(PDO $pdo, array $s): void {
    $jog = saJogados($s);
    if ($s['estado'] === 'pergunta' && $s['pos'] >= 0) $pdo->prepare('DELETE FROM farm_sala_resp WHERE sala_id = ? AND pos >= ?')->execute([$s['id'], $s['pos']]);
    $s['_jogados'] = $jog;
    $itens = array_slice($s['itens'], 0, $jog);
    saSalvar($pdo, $s, ['estado' => 'fim', 'pausada' => 0, 'itens' => $itens, 'pos' => max(-1, $jog - 1)]);
    $s['itens'] = $itens;
    saGravar($pdo, $s);
}
function saNome(array $p, bool $souHost, bool $eu, bool $rankingSim, bool $reservado, int $k): string {
    if ($souHost || $eu) return faNomePublico($p);
    if ($rankingSim && !$reservado && (int)$p['mostrar_nome']) return faNomePublico($p);
    return 'Participante ' . $k;
}

switch ($acao) {

case 'criar': {
    if (!$POST) erro(405, 'Use POST.');
    faExigirProfessor($pdo, $u);
    $nome = faTexto($in['nome'] ?? '', 120);
    if (mb_strlen($nome) < 3) erro(422, 'Dê um nome à atividade.');
    $modo = in_array($in['modo'] ?? '', ['individual', 'equipes', 'cooperativo'], true) ? $in['modo'] : 'individual';
    if ($modo !== 'individual') {
        $eq = array_values(array_filter(array_map(fn($x) => faTexto($x, 24), (array)($in['equipes'] ?? [])), 'strlen'));
        if (count($eq) < 2 || count($eq) > 12) erro(422, 'Crie de 2 a 12 equipes (ou duplas).');
    } else $eq = ['Individual'];
    $tempo = (int)($in['tempo'] ?? 30);
    $tempo = $tempo <= 0 ? 0 : max(10, min(180, $tempo));
    $pontos = max(10, min(1000, (int)($in['pontos'] ?? 100)));
    $gab = in_array($in['gabarito'] ?? '', ['imediato', 'apos_todos', 'final'], true) ? $in['gabarito'] : 'apos_todos';
    $rank = ($in['ranking'] ?? 'nao') === 'sim' ? 'sim' : 'nao';
    $max = max(2, min(300, (int)($in['max'] ?? 60)));
    $turma = !empty($in['turma_id']) ? (int)$in['turma_id'] : null;
    $turmaNome = faTexto($in['turma_nome'] ?? '', 80);
    if ($turma) {
        $t = faQ($pdo, 'SELECT professor_id, nome FROM farm_turmas WHERE id = ?', [$turma]);
        if (!$t || (int)$t[0]['professor_id'] !== $u['id']) $turma = null; else $turmaNome = $t[0]['nome'];
    }
    $ids = array_values(array_unique(array_map('strval', (array)($in['questoes'] ?? []))));
    if (count($ids) < 1 || count($ids) > SA_MAX_ITENS) erro(422, 'Escolha de 1 a ' . SA_MAX_ITENS . ' questões.');
    $banco = faBancoVisivel($pdo, $u);
    $itens = [];
    foreach ($ids as $q) {
        if (!isset($banco[$q])) erro(422, "Questão $q não está no banco.");
        $b = $banco[$q];
        $itens[] = ['q' => $q, 'eixo' => $b['eixo'], 'enunciado' => $b['enunciado'], 'contexto' => $b['contexto'] ?? '', 'alternativas' => $b['alternativas'],
                    'correta' => (int)$b['correta'], 'explicacao' => $b['explicacao'] ?? '', 'porque' => $b['porque'] ?? [], 'midia' => $b['midia'] ?? null];
    }
    if (limiteEstourado('fa_sala_' . $u['id'], 30, 60)) erro(429, 'Muitas salas criadas na última hora.');
    $cod = faNovoCodigo($pdo, 'farm_salas');
    $pdo->prepare('INSERT INTO farm_salas (codigo, host_id, turma_id, turma_nome, nome, modo, equipes, max_part, tempo_q, pontos_base, bonus_vel, gabarito, ranking, itens, placar)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$cod, $u['id'], $turma, $turmaNome, $nome, $modo, json_encode($eq, JSON_UNESCAPED_UNICODE), $max, $tempo, $pontos, !empty($in['bonus_vel']) ? 1 : 0,
                   $gab, $rank, json_encode($itens, JSON_UNESCAPED_UNICODE), json_encode(['t' => array_fill(0, count($eq), 0), 'u' => array_fill(0, count($eq), 0)])]);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    faExigirProfessor($pdo, $u);
    ok(['salas' => faQ($pdo, "SELECT s.codigo, s.nome, s.modo, s.estado, s.turma_nome, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em,
                                     (SELECT COUNT(*) FROM farm_sala_part p WHERE p.sala_id = s.id) participantes
                              FROM farm_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 100", [$u['id']])]);
}

case 'entrar': {
    if (!$POST) erro(405, 'Use POST.');
    $s = saSala($pdo, $in['codigo'] ?? '');
    if ($s['host_id'] === $u['id']) erro(422, 'Você é o host desta sala: conduza a atividade pela tela do professor.');
    if ($s['estado'] === 'fim') erro(409, 'Esta atividade já terminou.');
    $nE = count($s['equipes']);
    $equipe = $s['modo'] !== 'individual' ? (int)($in['equipe'] ?? -1) : 0;
    if ($equipe < 0 || $equipe >= $nE) erro(422, 'Escolha a sua equipe.');
    $ja = saParticipante($pdo, $s['id'], $u['id'], true);
    if ($ja && $s['estado'] !== 'lobby') {
        if ($ja['saiu']) {
            $pdo->prepare('UPDATE farm_sala_part SET saiu_pos = NULL WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
            saSalvar($pdo, $s, []);
        }
        ok(['equipe' => $ja['equipe'], 'aviso' => 'A atividade já começou: você continua na mesma equipe.']);
    }
    if (!$ja && (int)faV($pdo, 'SELECT COUNT(*) FROM farm_sala_part WHERE sala_id = ? AND saiu_pos IS NULL', [$s['id']]) >= $s['max_part']) erro(409, 'A sala atingiu o número máximo de participantes.');
    faPerfil($pdo, $u);
    $pdo->prepare('INSERT INTO farm_sala_part (sala_id, usuario_id, equipe, mostrar_nome, visto_ms) VALUES (?, ?, ?, ?, ?)
                   ON DUPLICATE KEY UPDATE equipe = VALUES(equipe), mostrar_nome = VALUES(mostrar_nome), visto_ms = VALUES(visto_ms)')
        ->execute([$s['id'], $u['id'], $equipe, !empty($in['mostrar_nome']) ? 1 : 0, faAgoraMs()]);
    saSalvar($pdo, $s, []);
    ok(['equipe' => $equipe]);
}

case 'sair': {
    if (!$POST) erro(405, 'Use POST.');
    $pdo->beginTransaction();
    $s = saSala($pdo, $in['codigo'] ?? '', true); // travada: não sai no meio do cálculo do placar
    $p = saParticipante($pdo, $s['id'], $u['id']);
    if ($p && $s['estado'] === 'lobby') {
        $pdo->prepare('DELETE FROM farm_sala_part WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
        saSalvar($pdo, $s, []);
    } elseif ($p && $s['estado'] !== 'fim') {
        // já começou: deixa de contar na sala, mas o que respondeu até aqui vai para o histórico no fim
        // no cooperativo vale a resposta da equipe
        $respondeu = $s['modo'] === 'cooperativo'
            ? (int)faV($pdo, 'SELECT COUNT(*) FROM farm_sala_resp WHERE sala_id = ? AND pos = ? AND equipe = ?', [$s['id'], $s['pos'], $p['equipe']])
            : (int)faV($pdo, 'SELECT COUNT(*) FROM farm_sala_resp WHERE sala_id = ? AND pos = ? AND usuario_id = ?', [$s['id'], $s['pos'], $u['id']]);
        $pdo->prepare('UPDATE farm_sala_part SET saiu_pos = ? WHERE sala_id = ? AND usuario_id = ?')
            ->execute([$s['pos'] + ($s['estado'] === 'pergunta' && !$respondeu ? 0 : 1), $s['id'], $u['id']]);
        saSalvar($pdo, $s, []);
    }
    $pdo->commit();
    ok();
}

case 'estado': {
    $cod = faCodigo($_GET['codigo'] ?? '');
    $D = srDados('farm', $cod, function () use ($cod) {
        $pdo = faDb();
        $s = saSala($pdo, $cod);
        $parts = faQ($pdo, 'SELECT p.usuario_id, p.equipe, p.mostrar_nome, p.visto_ms, u.nome, u.acess_ajustes, f.apelido, f.avatar, f.cor
                            FROM farm_sala_part p JOIN usuarios u ON u.id = p.usuario_id LEFT JOIN farm_perfil f ON f.usuario_id = p.usuario_id
                            WHERE p.sala_id = ? AND p.saiu_pos IS NULL ORDER BY p.entrou_em', [$s['id']]);
        $fim = $s['estado'] === 'fim';
        $tent = [];
        if ($fim) foreach (faQ($pdo, "SELECT usuario_id, MAX(id) id FROM farm_tentativas WHERE sala_id = ? AND modo = 'sala' GROUP BY usuario_id", [$s['id']]) as $t) $tent[(int)$t['usuario_id']] = (int)$t['id'];
        return [
            's' => $s, 'parts' => $parts, 'fat' => saFatores($pdo, $parts), 'tent' => $tent,
            'resp' => faQ($pdo, 'SELECT usuario_id, equipe, escolha, acertou, pontos FROM farm_sala_resp WHERE sala_id = ? AND pos = ?', [$s['id'], $s['pos']]),
            'todas' => $fim ? saRespostas($pdo, $s, count($s['itens'])) : [[], []],
        ];
    }, fn($d) => $d['s']['estado'] === 'fim');
    $s = $D['s']; $parts = $D['parts']; $fat = $D['fat'];
    $agora = faAgoraMs();
    $souHost = $s['host_id'] === $u['id'];
    // presença: fica num arquivo temporário (antes era um UPDATE no banco por aluno a cada 4 s)
    $vistos = srPresenca('farm', $cod, $souHost ? 0 : $u['id']);
    foreach ($parts as &$p) $p['visto_ms'] = max((int)$p['visto_ms'], (int)($vistos[$p['usuario_id']] ?? 0));
    unset($p);
    if ((int)($_GET['v'] ?? 0) === $s['versao']) {
        $extra = $souHost ? ['online' => count(array_filter($parts, fn($p) => $p['visto_ms'] > $agora - SA_ONLINE_MS))] : [];
        ok(['mudou' => false, 'agora_ms' => $agora] + $extra);
    }
    $nE = count($s['equipes']);
    $eu = null; $membros = array_fill(0, $nE, 0);
    foreach ($parts as $p) { if ((int)$p['equipe'] < $nE) $membros[(int)$p['equipe']]++; if ((int)$p['usuario_id'] === $u['id']) $eu = $p; }
    if (!$souHost && !$eu && $s['estado'] !== 'lobby') {
        // quem ainda não entrou vê só o necessário para entrar (pode entrar depois do início, sem ver o que já passou)
        ok(['mudou' => true, 'v' => $s['versao'], 'agora_ms' => $agora, 'precisa_entrar' => true, 'codigo' => $s['codigo'], 'nome' => $s['nome'],
            'professor' => faNomeCurto($s['host_nome']), 'turma' => $s['turma_real'] ?: $s['turma_nome'], 'modo' => $s['modo'], 'estado' => $s['estado'],
            'equipes' => $s['equipes'], 'membros' => $membros, 'ranking' => $s['ranking'], 'sou_host' => false, 'eu' => null]);
    }
    $coop = $s['modo'] === 'cooperativo';
    $total = count($s['itens']);
    $resp = [];
    if ($s['pos'] >= 0 && $s['pos'] < $total)
        foreach ($D['resp'] as $r) $resp[(int)$r['usuario_id']] = $r;
    $respEq = [];
    foreach ($resp as $r) if (!empty($membros[(int)$r['equipe']])) $respEq[(int)$r['equipe']] = $r; // a resposta da equipe vale mesmo se quem enviou saiu
    if (!$coop) $resp = array_intersect_key($resp, array_flip(array_map(fn($p) => (int)$p['usuario_id'], $parts))); // sem quem saiu
    $esperados = $coop ? count(array_filter($membros)) : count($parts);
    $respondidas = $coop ? count($respEq) : count($resp);
    $meuF = $eu ? ($fat[(int)$eu['usuario_id']] ?? ['fator' => 1.0, 'reservado' => false]) : null;
    $fatoresTodos = array_map(fn($f) => $f['fator'], $fat);
    $semLimite = in_array(null, $fatoresTodos, true);
    $out = [
        'mudou' => true, 'v' => $s['versao'], 'agora_ms' => $agora, 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'professor' => faNomeCurto($s['host_nome']),
        'turma' => $s['turma_real'] ?: $s['turma_nome'], 'modo' => $s['modo'], 'estado' => $s['estado'], 'pausada' => (bool)$s['pausada'], 'sou_host' => $souHost,
        'equipes' => $s['equipes'], 'membros' => $membros, 'placar' => $s['placar']['t'], 'ultimo_ganho' => $s['placar']['u'],
        'pos' => $s['pos'], 'total' => $total, 'tempo_q' => $s['tempo_q'], 'q_inicio_ms' => $s['q_inicio_ms'], 'pontos_base' => $s['pontos_base'],
        'bonus_vel' => (bool)$s['bonus_vel'], 'gabarito' => $s['gabarito'], 'ranking' => $s['ranking'], 'max' => $s['max_part'],
        'n_participantes' => count($parts), 'esperados' => $esperados, 'respondidas' => $respondidas,
        'online' => count(array_filter($parts, fn($p) => (int)$p['visto_ms'] > $agora - SA_ONLINE_MS)),
        'eu' => $eu ? ['equipe' => (int)$eu['equipe'], 'mostrar_nome' => (bool)(int)$eu['mostrar_nome'], 'fator_tempo' => $meuF['fator'], 'reservado' => $meuF['reservado']] : null,
        'tempo_maximo' => $semLimite ? null : (int)ceil($s['tempo_q'] * max(array_merge([1.0], $fatoresTodos)))
    ];
    $k = 0;
    $out['participantes'] = array_map(function ($p) use ($souHost, $u, $resp, $respEq, $s, $fat, $coop, $agora, &$k) {
        $k++;
        $id = (int)$p['usuario_id']; $eu = $id === $u['id'];
        return ['id' => $souHost ? $id : null, 'nome' => saNome($p, $souHost, $eu, $s['ranking'] === 'sim', $fat[$id]['reservado'] ?? false, $k),
                'avatar' => $p['avatar'] ?: 'proton', 'cor' => $p['cor'] ?: FA_CORES[0], 'equipe' => (int)$p['equipe'], 'eu' => $eu,
                'respondeu' => $coop ? isset($respEq[(int)$p['equipe']]) : isset($resp[$id]), 'online' => (int)$p['visto_ms'] > $agora - SA_ONLINE_MS,
                'ajustes' => $souHost ? lista((string)$p['acess_ajustes']) : [],      // o host vê só os ajustes, nunca o tipo de deficiência
                'mais_tempo' => $souHost ? ($fat[$id]['fator'] === null ? 'sem limite' : ($fat[$id]['fator'] > 1 ? '×' . $fat[$id]['fator'] : '')) : ''];
    }, $parts);

    if ($s['pos'] >= 0 && $s['pos'] < $total && !in_array($s['estado'], ['lobby', 'fim'], true)) {
        $it = $s['itens'][$s['pos']];
        $pub = saPublico($it, $s['pos']);
        $minha = $eu ? ($coop ? ($respEq[(int)$eu['equipe']] ?? null) : ($resp[$u['id']] ?? null)) : null;
        if ($minha) { $pub['minha'] = (int)$minha['escolha']; $pub['por_colega'] = $coop && (int)$minha['usuario_id'] !== $u['id']; }
        $dist = array_fill(0, count($it['alternativas']), 0);
        foreach (($coop ? $respEq : $resp) as $r) if (isset($dist[(int)$r['escolha']])) $dist[(int)$r['escolha']]++;
        $revela = $s['estado'] === 'revelada' && $s['gabarito'] !== 'final';
        $imediato = $s['gabarito'] === 'imediato' && $minha;
        if ($souHost) { $pub['correta'] = $it['correta']; $pub['distribuicao'] = $dist; $pub['explicacao'] = $it['explicacao']; }
        if ($revela || $imediato) {
            $pub['correta'] = $it['correta']; $pub['explicacao'] = $it['explicacao']; $pub['porque'] = $it['porque'];
            if ($minha) { $pub['acertei'] = (bool)(int)$minha['acertou']; $pub['pontos'] = (int)$minha['pontos']; }
        }
        if ($revela) { $pub['distribuicao'] = $dist; $pub['acertos'] = count(array_filter($coop ? $respEq : $resp, fn($r) => (int)$r['acertou'] === 1)); }
        $out['item'] = $pub;
    }

    if ($s['estado'] === 'fim') {
        $n = count($s['itens']);
        [$porU, $porE] = $D['todas'];
        $rk = []; $k = 0; $totR = 0; $totA = 0;
        foreach ($parts as $p) {
            $k++; $id = (int)$p['usuario_id']; $ac = 0; $pts = 0; $resps = 0;
            for ($i = 0; $i < $n; $i++) { $r = saDe($s, $porU, $porE, $id, (int)$p['equipe'], $i); if ($r) { $resps++; $ac += (int)$r['acertou']; $pts += (int)$r['pontos']; } }
            $totR += $resps; $totA += $ac;
            $rk[] = ['nome' => saNome($p, $souHost, $id === $u['id'], $s['ranking'] === 'sim', $fat[$id]['reservado'] ?? false, $k), 'avatar' => $p['avatar'] ?: 'proton',
                     'cor' => $p['cor'] ?: FA_CORES[0], 'equipe' => (int)$p['equipe'], 'acertos' => $ac, 'respondidas' => $resps, 'pontos' => $pts, 'eu' => $id === $u['id']];
        }
        usort($rk, fn($a, $b) => [$b['pontos'], $b['acertos']] <=> [$a['pontos'], $a['acertos']]);
        $out['ranking_lista'] = ($souHost || $s['ranking'] === 'sim') ? $rk : array_values(array_filter($rk, fn($r) => $r['eu']));
        $out['coletivo'] = ['respostas' => $totR, 'acertos' => $totA, 'pct' => $totR ? (int)round(100 * $totA / $totR) : 0, 'itens' => $n];
        if ($souHost) {
            $porItem = [];
            foreach ($s['itens'] as $i => $it) {
                $d = array_fill(0, count($it['alternativas']), 0); $a = 0; $r = 0;
                foreach (($coop ? $porE : $porU) as $lista) if (isset($lista[$i])) { $r++; $a += (int)$lista[$i]['acertou']; if (isset($d[(int)$lista[$i]['escolha']])) $d[(int)$lista[$i]['escolha']]++; }
                $porItem[] = ['q' => $it['q'], 'eixo' => $it['eixo'], 'enunciado' => mb_substr(strip_tags($it['enunciado']), 0, 160), 'respostas' => $r, 'acertos' => $a,
                              'pct' => $r ? (int)round(100 * $a / $r) : 0, 'distribuicao' => $d, 'correta' => $it['correta']];
            }
            $out['por_item'] = $porItem;
        }
        if ($eu) {
            $det = [];
            foreach ($s['itens'] as $i => $it) {
                $r = saDe($s, $porU, $porE, $u['id'], (int)$eu['equipe'], $i);
                $det[] = ['q' => $it['q'], 'eixo' => $it['eixo'], 'enunciado' => $it['enunciado'], 'alternativas' => $it['alternativas'], 'correta' => $it['correta'],
                          'escolha' => $r ? (int)$r['escolha'] : null, 'acertou' => $r ? (bool)(int)$r['acertou'] : false, 'explicacao' => $it['explicacao'], 'porque' => $it['porque']];
            }
            $meu = array_values(array_filter($rk, fn($r) => $r['eu']))[0] ?? ['acertos' => 0, 'pontos' => 0, 'respondidas' => 0];
            $out['meu'] = ['acertos' => $meu['acertos'], 'pontos' => $meu['pontos'], 'respondidas' => $meu['respondidas'], 'total' => $n, 'detalhes' => $det,
                           'tentativa_id' => $D['tent'][$u['id']] ?? null];
        }
    }
    ok($out);
}

case 'responder': {
    if (!$POST) erro(405, 'Use POST.');
    $pdo->beginTransaction();
    try {
        $s = saSala($pdo, $in['codigo'] ?? '', true);                 // trava a sala: no cooperativo vale a 1ª resposta da equipe
        if ($s['estado'] !== 'pergunta') erro(409, 'Não há questão aberta agora.');
        if ($s['pausada']) erro(409, 'A atividade está pausada pelo professor.');
        $p = saParticipante($pdo, $s['id'], $u['id']);
        if (!$p) erro(403, 'Entre na sala para responder.');
        $it = $s['itens'][$s['pos']];
        $esc = (int)($in['escolha'] ?? -1);
        if ($esc < 0 || $esc >= count($it['alternativas'])) erro(422, 'Alternativa inválida.');
        $tempo = max(0, faAgoraMs() - $s['q_inicio_ms']);
        $f = saFatores($pdo, [['usuario_id' => $u['id'], 'acess_ajustes' => implode(',', $u['acessibilidade']['ajustes'])]])[$u['id']]['fator'];
        if ($s['tempo_q'] > 0 && $f !== null && $tempo > ($s['tempo_q'] * $f + 3) * 1000) erro(409, 'O tempo desta questão acabou.');
        if ($s['modo'] === 'cooperativo' && (int)faV($pdo, 'SELECT COUNT(*) FROM farm_sala_resp WHERE sala_id = ? AND pos = ? AND equipe = ?', [$s['id'], $s['pos'], $p['equipe']]))
            erro(409, 'Sua equipe já enviou a resposta desta questão.');
        $acertou = $esc === (int)$it['correta'];
        $lim = $s['tempo_q'] > 0 ? $s['tempo_q'] * ($f ?? 1.0) * 1000 : 0;
        $bonus = ($acertou && $s['bonus_vel'] && $lim > 0) ? (int)round($s['pontos_base'] * 0.5 * max(0, 1 - $tempo / $lim)) : 0;
        $pontos = $acertou ? $s['pontos_base'] + $bonus : 0;
        $st = $pdo->prepare('INSERT IGNORE INTO farm_sala_resp (sala_id, pos, usuario_id, equipe, escolha, acertou, pontos, tempo_ms) VALUES (?,?,?,?,?,?,?,?)');
        $st->execute([$s['id'], $s['pos'], $u['id'], $p['equipe'], $esc, $acertou ? 1 : 0, $pontos, min($tempo, 4000000000)]);
        if ($st->rowCount() === 0) erro(409, 'Você já respondeu esta questão.');
        saSalvar($pdo, $s, []);
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    $ret = ['registrada' => true];
    if ($s['gabarito'] === 'imediato') $ret += ['acertou' => $acertou, 'correta' => (int)$it['correta'], 'pontos' => $pontos];
    ok($ret);
}

case 'iniciar':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'lobby') erro(409, 'A atividade já começou.');
        if (!(int)faV($pdo, 'SELECT COUNT(*) FROM farm_sala_part WHERE sala_id = ?', [$s['id']])) erro(409, 'Espere pelo menos um estudante entrar.');
        saSalvar($pdo, $s, ['estado' => 'pergunta', 'pos' => 0, 'q_inicio_ms' => faAgoraMs()]);
    });

case 'pausar':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if (!in_array($s['estado'], ['pergunta', 'revelada'], true) || $s['pausada']) erro(409, 'Não há atividade em andamento para pausar.');
        saSalvar($pdo, $s, ['pausada' => 1, 'pausa_ms' => faAgoraMs()]);
    });

case 'retomar':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if (!$s['pausada']) erro(409, 'A atividade não está pausada.');
        $parada = max(0, faAgoraMs() - $s['pausa_ms']);             // o tempo parado não conta
        saSalvar($pdo, $s, ['pausada' => 0, 'pausa_ms' => 0, 'q_inicio_ms' => $s['q_inicio_ms'] + $parada]);
    });

case 'revelar':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'pergunta') erro(409, 'Não há questão aberta.');
        $nE = count($s['equipes']);
        $pl = $s['placar'];
        $pl['u'] = array_fill(0, $nE, 0);
        if ($s['modo'] !== 'individual') {
            $membros = array_fill(0, $nE, 0);
            foreach (faQ($pdo, 'SELECT equipe, COUNT(*) n FROM farm_sala_part WHERE sala_id = ? AND saiu_pos IS NULL GROUP BY equipe', [$s['id']]) as $r) if ((int)$r['equipe'] < $nE) $membros[(int)$r['equipe']] = (int)$r['n'];
            $soma = array_fill(0, $nE, 0);
            // cooperativo: a resposta é da equipe e vale mesmo se quem enviou saiu ou foi removido
            $sqlSoma = $s['modo'] === 'cooperativo'
                ? 'SELECT r.equipe, SUM(r.pontos) p FROM farm_sala_resp r WHERE r.sala_id = ? AND r.pos = ? GROUP BY r.equipe'
                : 'SELECT r.equipe, SUM(r.pontos) p FROM farm_sala_resp r JOIN farm_sala_part p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id
                   WHERE r.sala_id = ? AND r.pos = ? AND p.saiu_pos IS NULL GROUP BY r.equipe';
            foreach (faQ($pdo, $sqlSoma, [$s['id'], $s['pos']]) as $r)
                if ((int)$r['equipe'] < $nE) $soma[(int)$r['equipe']] = (int)$r['p'];
            // equipes: média dos membros (quem não responde conta zero); cooperativo: a resposta única da equipe
            for ($e = 0; $e < $nE; $e++) { $pl['u'][$e] = $s['modo'] === 'cooperativo' ? $soma[$e] : ($membros[$e] ? (int)round($soma[$e] / $membros[$e]) : 0); $pl['t'][$e] += $pl['u'][$e]; }
        }
        saSalvar($pdo, $s, ['estado' => 'revelada', 'placar' => $pl, 'pausada' => 0]);
    });

case 'proxima':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'revelada') erro(409, 'Feche a questão antes de avançar.');
        if ($s['pos'] + 1 >= count($s['itens'])) { saEncerrar($pdo, $s); return; }
        saSalvar($pdo, $s, ['estado' => 'pergunta', 'pos' => $s['pos'] + 1, 'q_inicio_ms' => faAgoraMs(), 'pausada' => 0]);
    });

case 'encerrar':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) { if ($s['estado'] !== 'fim') saEncerrar($pdo, $s); });

case 'equipes_auto':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['modo'] === 'individual' || $s['estado'] !== 'lobby') erro(409, 'Só dá para distribuir equipes antes de começar.');
        $ids = array_column(faQ($pdo, 'SELECT usuario_id FROM farm_sala_part WHERE sala_id = ? ORDER BY RAND()', [$s['id']]), 'usuario_id');
        $st = $pdo->prepare('UPDATE farm_sala_part SET equipe = ? WHERE sala_id = ? AND usuario_id = ?');
        foreach ($ids as $i => $id) $st->execute([$i % count($s['equipes']), $s['id'], $id]);
        saSalvar($pdo, $s, []);
    });

case 'remover':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $uid = (int)($in['usuario_id'] ?? 0);
        $pdo->prepare('DELETE FROM farm_sala_part WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $uid]);
        // no cooperativo a resposta enviada é da equipe: apagá-la tiraria as questões de todos os colegas
        if ($s['modo'] !== 'cooperativo')
            $pdo->prepare('DELETE FROM farm_sala_resp WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $uid]);
        saSalvar($pdo, $s, []);
    });

case 'excluir':
    if (!$POST) erro(405, 'Use POST.');
    saHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'fim' && $s['estado'] !== 'lobby') erro(409, 'Encerre a atividade antes de excluir a sala.');
        $pdo->prepare('UPDATE farm_tentativas SET sala_id = NULL WHERE sala_id = ?')->execute([$s['id']]);
        $pdo->prepare('DELETE FROM farm_salas WHERE id = ?')->execute([$s['id']]);
        srInvalidar('farm', $s['codigo']);
    });

default:
    erro(404, 'Ação desconhecida.');
}
