<?php
/*
 * Aura Orgânica · Duelo de Funções — API do jogo (login obrigatório).
 *
 * Salas ao vivo (4 grupos de cores: 0 Amarelo, 1 Vermelho, 2 Verde, 3 Azul):
 *   POST ?acao=criar      { qtd:10|20|40, tempo:0|30|45|60|90 }        → { codigo }   (quem cria é o host)
 *   POST ?acao=parceiro   { email }                                     → { nome }     (confere a conta do colega de dupla)
 *   POST ?acao=entrar     { codigo, grupo:0-3, modo:individual|dupla, parceiro_email }
 *   POST ?acao=sair       { codigo }                                    (a qualquer momento; com a partida em andamento pode voltar ao mesmo grupo)
 *   GET  ?acao=estado&codigo=XXXXXX&v=<versão que o navegador já tem>  → estado da sala
 *   POST ?acao=responder  { codigo, escolha }
 *   POST ?acao=ajuda      { codigo }                                    (1 por grupo: elimina 2 alternativas erradas)
 *   POST ?acao=infracao   { codigo, tipo:saiu|print|atalho }        (1ª vez aviso; depois o grupo perde Aura)
 *   POST ?acao=iniciar|revelar|proxima|pular|encerrar { codigo }        (só o host)
 * Treino (individual ou dupla, sem sala; o gabarito fica na sessão do servidor):
 *   POST ?acao=solo_iniciar { qtd, modo, parceiro_email }              → { questoes }
 *   POST ?acao=solo_responder { pos, escolha } | solo_pular { pos } | solo_ajuda { pos } | solo_infracao { tipo }
 * Envio para análise (só quando o aluno confirma no fim):
 *   POST ?acao=enviar { codigo }  ou  { solo:true }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_aura_questoes.php';
require __DIR__ . '/_sala_rapida.php';

// "estado" sai do arquivo compartilhado da sala (ver _sala_rapida.php); as outras ações usam o banco
$u = srEhEstado() ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : db();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(20000) : [];

const AURA_TEMPOS = [0, 30, 45, 60, 90];
const AURA_QTDS = [10, 20, 40];
const AURA_MAX_PARTICIPANTES = 200;

function agoraMs(): int { return (int)round(microtime(true) * 1000); }

function nomeCurto(?string $nome): string {
    $p = preg_split('/\s+/u', trim((string)$nome)) ?: [''];
    if (count($p) < 2) return $p[0];
    return $p[0] . ' ' . mb_substr(end($p), 0, 1) . '.';
}

function limparCodigo($c): string {
    $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$c) ?? '');
    if (strlen($c) !== 6) erro(422, 'Código de sala inválido: são 6 letras/números.');
    return $c;
}

function lerPlacar(string $json): array {
    $p = json_decode($json, true);
    if (isset($p['t'])) return ['t' => array_map('intval', $p['t']), 'u' => array_map('intval', $p['u'] ?? [0, 0, 0, 0])];
    return ['t' => [0, 0, 0, 0], 'u' => [0, 0, 0, 0]];
}

function sala(PDO $pdo, $codigo, bool $travar = false): array {
    $st = $pdo->prepare('SELECT * FROM aura_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''));
    $st->execute([limparCodigo($codigo)]);
    $s = $st->fetch();
    if (!$s) erro(404, 'Sala não encontrada. Confira o código (salas somem 2 dias depois do último uso).');
    foreach (['id', 'host_id', 'pos', 'tempo_limite', 'q_inicio_ms', 'pulos', 'versao'] as $k) $s[$k] = (int)$s[$k];
    $s['ordem'] = array_map('intval', json_decode($s['ordem'], true) ?: []);
    $s['placar'] = lerPlacar($s['placar']);
    return $s;
}

function salvarSala(PDO $pdo, array $s, array $campos): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) {
        $sets[] = "$k = ?";
        $par[] = ($k === 'ordem' || $k === 'placar') ? json_encode($v) : $v;
    }
    $par[] = $s['id'];
    $pdo->prepare('UPDATE aura_salas SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($par);
    srInvalidar('aura', $s['codigo']);
}

/* Quem saiu no meio da partida só aparece com $comQuemSaiu. */
function participante(PDO $pdo, int $salaId, int $uid, bool $comQuemSaiu = false): ?array {
    $st = $pdo->prepare('SELECT grupo, modo, parceiro_id, infracoes, penalidade, saiu FROM aura_participantes WHERE sala_id = ? AND usuario_id = ?');
    $st->execute([$salaId, $uid]);
    $p = $st->fetch();
    if (!$p || ((int)$p['saiu'] && !$comQuemSaiu)) return null;
    $p['grupo'] = (int)$p['grupo']; $p['parceiro_id'] = $p['parceiro_id'] === null ? null : (int)$p['parceiro_id'];
    return $p;
}

function buscarParceiro(PDO $pdo, array $u, $email): array {
    $e = mb_strtolower(texto($email, 160));
    if (!filter_var($e, FILTER_VALIDATE_EMAIL)) erro(422, 'Informe o e-mail da conta do(a) colega de dupla.');
    if ($e === mb_strtolower($u['email'])) erro(422, 'Na dupla, informe o e-mail da OUTRA pessoa.');
    if (limiteEstourado('aura_parceiro_' . $u['id'], 40, 10)) erro(429, 'Muitas consultas seguidas. Aguarde alguns minutos.');
    $st = $pdo->prepare('SELECT id, nome FROM usuarios WHERE email = ?');
    $st->execute([$e]);
    $r = $st->fetch();
    if (!$r) erro(404, 'Não encontramos uma conta com esse e-mail. O(a) colega precisa criar a conta antes de jogar em dupla.');
    return ['id' => (int)$r['id'], 'nome' => nomeCurto($r['nome'])];
}

function modoValido($m): string { return $m === 'dupla' ? 'dupla' : 'individual'; }

/* Duas alternativas erradas, sorteadas. */
function eliminarDuas(int $qi): array {
    $q = auraQuestoes()[$qi];
    $erradas = array_values(array_diff(array_keys($q['a']), [$q['c']]));
    shuffle($erradas);
    $e = array_slice($erradas, 0, 2);
    sort($e);
    return $e;
}

/* Membros por grupo agora (sem quem saiu). */
function membrosPorGrupo(PDO $pdo, int $salaId): array {
    $m = [0, 0, 0, 0];
    $st = $pdo->prepare('SELECT grupo, COUNT(*) n FROM aura_participantes WHERE sala_id = ? AND saiu = 0 GROUP BY grupo');
    $st->execute([$salaId]);
    foreach ($st->fetchAll() as $r) $m[(int)$r['grupo']] = (int)$r['n'];
    return $m;
}

/* Executa uma ação do host dentro de uma transação, com a sala travada. */
function acaoHost(PDO $pdo, array $u, $codigo, callable $fn): void {
    $pdo->beginTransaction();
    try {
        $s = sala($pdo, $codigo, true);
        if ($s['host_id'] !== $u['id']) erro(403, 'Só o host da sala pode fazer isso.');
        $fn($s);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    ok();
}

/* Pontos (Aura) que um grupo ganha numa questão: valor da questão × fração dos membros que acertaram.
   Assim grupos com mais ou menos gente competem de igual para igual; quem não responde conta como erro. */
function ganhoGrupo(int $pontos, int $acertos, int $membros): int {
    return $membros > 0 ? (int)round($pontos * $acertos / $membros) : 0;
}

/* Saiu da tela / tentou print: 1ª vez só aviso; 2ª perde metade do valor da questão atual; da 3ª em diante, o valor inteiro. */
function penalidadeAlerta(int $n, int $valorQuestao): int {
    if ($n <= 1) return 0;
    return $n === 2 ? (int)round($valorQuestao / 2) : $valorQuestao;
}
const AURA_TIPOS_ALERTA = ['saiu' => 'saiu da tela do jogo', 'print' => 'tentou capturar a tela', 'atalho' => 'usou um atalho bloqueado'];

switch ($acao) {

/* ======================= SALAS ======================= */
case 'criar': {
    if (!$POST) erro(405, 'Use POST.');
    $qtd = (int)($in['qtd'] ?? 20);  if (!in_array($qtd, AURA_QTDS, true)) $qtd = 20;
    $tempo = (int)($in['tempo'] ?? 0); if (!in_array($tempo, AURA_TEMPOS, true)) $tempo = 0;
    if (limiteEstourado('aura_criar_' . $u['id'], 15, 60)) erro(429, 'Você criou muitas salas na última hora. Aguarde um pouco.');
    $pdo->exec("DELETE FROM aura_salas WHERE atualizada_em < NOW() - INTERVAL 2 DAY");
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L para não confundir
    for ($t = 0; $t < 20; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        try {
            $pdo->prepare("INSERT INTO aura_salas (codigo, host_id, ordem, tempo_limite, placar) VALUES (?, ?, ?, ?, ?)")
                ->execute([$cod, $u['id'], json_encode(auraSortear($qtd)), $tempo, json_encode(['t' => [0, 0, 0, 0], 'u' => [0, 0, 0, 0]])]);
            ok(['codigo' => $cod]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') throw $e; // código repetido: sorteia outro
        }
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}

case 'parceiro': {
    if (!$POST) erro(405, 'Use POST.');
    $p = buscarParceiro($pdo, $u, $in['email'] ?? '');
    ok(['nome' => $p['nome']]);
}

case 'entrar': {
    if (!$POST) erro(405, 'Use POST.');
    $s = sala($pdo, $in['codigo'] ?? '');
    if ($s['host_id'] === $u['id']) erro(422, 'Você é o host desta sala: o host conduz a partida na tela principal.');
    if ($s['estado'] === 'fim') erro(409, 'Esta partida já terminou.');
    $grupo = (int)($in['grupo'] ?? -1);
    if ($grupo < 0 || $grupo > 3) erro(422, 'Escolha a cor do seu grupo.');
    $modo = modoValido($in['modo'] ?? '');
    $parceiro = $modo === 'dupla' ? buscarParceiro($pdo, $u, $in['parceiro_email'] ?? '')['id'] : null;

    $ja = participante($pdo, $s['id'], $u['id'], true);
    if ($ja && $s['estado'] !== 'lobby') {
        if ((int)$ja['saiu']) {
            $pdo->prepare('UPDATE aura_participantes SET saiu = 0 WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
            salvarSala($pdo, $s, []);
        }
        ok(['grupo' => $ja['grupo'], 'aviso' => 'A partida já começou: você continua no mesmo grupo.']);
    }
    if (!$ja) {
        $st = $pdo->prepare('SELECT COUNT(*) FROM aura_participantes WHERE sala_id = ? AND saiu = 0');
        $st->execute([$s['id']]);
        if ((int)$st->fetchColumn() >= AURA_MAX_PARTICIPANTES) erro(409, 'A sala está lotada.');
    }
    $pdo->prepare('INSERT INTO aura_participantes (sala_id, usuario_id, grupo, modo, parceiro_id) VALUES (?, ?, ?, ?, ?)
                   ON DUPLICATE KEY UPDATE grupo = VALUES(grupo), modo = VALUES(modo), parceiro_id = VALUES(parceiro_id)')
        ->execute([$s['id'], $u['id'], $grupo, $modo, $parceiro]);
    salvarSala($pdo, $s, []);
    ok(['grupo' => $grupo]);
}

case 'sair': {
    if (!$POST) erro(405, 'Use POST.');
    $pdo->beginTransaction();
    $s = sala($pdo, $in['codigo'] ?? '', true); // travada: não sai no meio do cálculo do placar
    if ($s['estado'] !== 'fim') {
        // antes de começar, sai de vez; depois, a linha fica marcada e a pessoa deixa de contar no grupo
        $pdo->prepare($s['estado'] === 'lobby' ? 'DELETE FROM aura_participantes WHERE sala_id = ? AND usuario_id = ?'
                                               : 'UPDATE aura_participantes SET saiu = 1 WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
        salvarSala($pdo, $s, []);
    }
    $pdo->commit();
    ok();
}

case 'estado': {
    $cod = limparCodigo($_GET['codigo'] ?? '');
    $D = srDados('aura', $cod, function () use ($cod) {
        $pdo = db();
        $s = sala($pdo, $cod);
        $q = function (string $sql, array $par) use ($pdo): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); };
        return [
            's' => $s,
            'parts' => $q('SELECT p.usuario_id, p.grupo, p.modo, p.infracoes, p.penalidade, u.nome, u.acess_ajustes, pu.nome parceiro
                           FROM aura_participantes p JOIN usuarios u ON u.id = p.usuario_id
                           LEFT JOIN usuarios pu ON pu.id = p.parceiro_id
                           WHERE p.sala_id = ? AND p.saiu = 0 ORDER BY p.entrou_em', [$s['id']]),
            'host' => (string)($q('SELECT nome FROM usuarios WHERE id = ?', [$s['host_id']])[0]['nome'] ?? ''),
            'resp' => $q('SELECT r.usuario_id, r.grupo, r.escolha, r.acertou FROM aura_sala_respostas r
                          JOIN aura_participantes p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id AND p.saiu = 0
                          WHERE r.sala_id = ? AND r.pos = ?', [$s['id'], $s['pos']]),
            'ajudas' => $q('SELECT grupo, pos, eliminadas FROM aura_ajudas WHERE sala_id = ?', [$s['id']]),
            'todas' => $s['estado'] === 'fim' ? $q('SELECT usuario_id, pos, questao, acertou, tempo_ms FROM aura_sala_respostas WHERE sala_id = ?', [$s['id']]) : [],
            'enviados' => $s['estado'] === 'fim' ? array_map('intval', array_column($q('SELECT usuario_id FROM aura_resultados WHERE sala_id = ?', [$s['id']]), 'usuario_id')) : [],
        ];
    }, fn($d) => $d['s']['estado'] === 'fim');
    $s = $D['s'];
    if ((int)($_GET['v'] ?? 0) === $s['versao']) ok(['mudou' => false, 'agora_ms' => agoraMs()]);

    $souHost = $s['host_id'] === $u['id'];
    $parts = $D['parts'];
    $eu = null; $membros = [0, 0, 0, 0];
    foreach ($parts as $p) { $membros[(int)$p['grupo']]++; if ((int)$p['usuario_id'] === $u['id']) $eu = $p; }

    $total = count($s['ordem']);
    $out = [
        'mudou' => true, 'v' => $s['versao'], 'agora_ms' => agoraMs(),
        'codigo' => $s['codigo'], 'estado' => $s['estado'], 'sou_host' => $souHost,
        'host' => nomeCurto($D['host']),
        'pos' => $s['pos'], 'total' => $total, 'tempo_limite' => $s['tempo_limite'], 'q_inicio_ms' => $s['q_inicio_ms'],
        'pulos' => $s['pulos'], 'placar' => $s['placar']['t'], 'ultimo_ganho' => $s['placar']['u'], 'membros' => $membros,
        'eu' => $eu ? ['grupo' => (int)$eu['grupo'], 'modo' => $eu['modo'], 'parceiro' => $eu['parceiro'] ? nomeCurto($eu['parceiro']) : null,
                       'alertas' => (int)$eu['infracoes'], 'penalidade' => (int)$eu['penalidade'],
                       'fator_tempo' => fatorTempo((string)$eu['acess_ajustes'])] : null,
        // o host espera também quem joga com mais tempo antes de revelar sozinho
        'tempo_maximo' => (int)ceil($s['tempo_limite'] * max(array_merge([1.0], array_map(fn($p) => fatorTempo((string)$p['acess_ajustes']), $parts)))),
    ];

    // respostas da questão atual
    $resp = [];
    $qi = null;
    if ($s['pos'] >= 0 && $s['pos'] < $total) {
        $qi = $s['ordem'][$s['pos']];
        foreach ($D['resp'] as $r) $resp[(int)$r['usuario_id']] = $r;
    }

    $out['participantes'] = array_map(function ($p) use ($resp, $u, $souHost) {
        return ['nome' => nomeCurto($p['nome']) . ($p['parceiro'] ? ' + ' . nomeCurto($p['parceiro']) : ''),
                'grupo' => (int)$p['grupo'], 'dupla' => $p['modo'] === 'dupla',
                'respondeu' => isset($resp[(int)$p['usuario_id']]), 'eu' => (int)$p['usuario_id'] === $u['id'],
                'alertas' => (int)$p['infracoes'],
                // só o host vê as adaptações (nunca o tipo de deficiência), para acompanhar quem precisa de apoio
                'ajustes' => $souHost ? lista((string)$p['acess_ajustes']) : []];
    }, $parts);
    $respondidas = [0, 0, 0, 0];
    foreach ($resp as $r) $respondidas[(int)$r['grupo']]++;
    $out['respondidas'] = $respondidas;

    // ajudas usadas pelos grupos
    $ajudas = [null, null, null, null];
    foreach ($D['ajudas'] as $a) $ajudas[(int)$a['grupo']] = ['pos' => (int)$a['pos'], 'eliminadas' => array_map('intval', explode(',', $a['eliminadas']))];
    $out['ajuda_usada'] = array_map(fn($a) => $a !== null, $ajudas);

    if ($qi !== null) {
        $pub = auraQuestaoPublica($qi);
        $meuG = $eu ? (int)$eu['grupo'] : -1;
        $pub['eliminadas'] = ($meuG >= 0 && $ajudas[$meuG] && $ajudas[$meuG]['pos'] === $s['pos']) ? $ajudas[$meuG]['eliminadas'] : [];
        $pub['minha'] = isset($resp[$u['id']]) ? (int)$resp[$u['id']]['escolha'] : null;
        $out['questao'] = $pub;
        if ($s['estado'] === 'revelada') {
            $q = auraQuestoes()[$qi];
            $dist = array_fill(0, count($q['a']), 0);
            $acG = [0, 0, 0, 0];
            foreach ($resp as $r) { $dist[(int)$r['escolha']]++; if ((int)$r['acertou']) $acG[(int)$r['grupo']]++; }
            $out['correta'] = $q['c'];
            $out['distribuicao'] = $dist;
            $out['acertos_grupo'] = $acG;
            $out['resolucao'] = auraResolucao($qi);
            $out['mol_todas'] = auraMolPublicas($qi, true);
        }
    }

    if ($s['estado'] === 'fim' && $eu) {
        $ac = 0; $pts = 0; $n = 0; $minhas = [];
        foreach ($D['todas'] as $r) {
            if ((int)$r['usuario_id'] !== $u['id']) continue;
            $n++; $minhas[(int)$r['pos']] = $r;
            if ((int)$r['acertou']) { $ac++; $pts += auraPontos((int)$r['questao']); }
        }
        // uma linha por questão da partida, na ordem (para as conquistas do aluno)
        $todas = auraQuestoes(); $detalhes = [];
        foreach ($s['ordem'] as $pos => $qid) {
            $r = $minhas[$pos] ?? null;
            $detalhes[] = ['tema' => $todas[$qid]['t'], 'nivel' => auraNivel($qid), 'acertou' => $r ? (bool)(int)$r['acertou'] : false,
                           'tempo_ms' => $r ? (int)$r['tempo_ms'] : null];
        }
        $pen = (int)$eu['penalidade'];
        $out['meu'] = ['respondidas' => $n, 'acertos' => $ac, 'pontos' => max(0, $pts - $pen), 'penalidade' => $pen,
                       'alertas' => (int)$eu['infracoes'], 'detalhes' => $detalhes, 'enviado' => in_array($u['id'], $D['enviados'], true)];
    }
    ok($out);
}

case 'responder': {
    if (!$POST) erro(405, 'Use POST.');
    $s = sala($pdo, $in['codigo'] ?? '');
    if ($s['estado'] !== 'pergunta') erro(409, 'Não há questão aberta para responder agora.');
    $p = participante($pdo, $s['id'], $u['id']);
    if (!$p) erro(403, 'Entre em um grupo da sala para responder.');
    $qi = $s['ordem'][$s['pos']];
    $q = auraQuestoes()[$qi];
    $escolha = (int)($in['escolha'] ?? -1);
    if ($escolha < 0 || $escolha >= count($q['a'])) erro(422, 'Alternativa inválida.');
    $tempo = max(0, agoraMs() - $s['q_inicio_ms']);
    $fator = in_array('tempo', $u['acessibilidade']['ajustes'], true) ? FATOR_TEMPO_EXTRA : 1.0; // mais tempo para quem precisa
    if ($s['tempo_limite'] > 0 && $tempo > ($s['tempo_limite'] * $fator + 3) * 1000) erro(409, 'O tempo desta questão acabou.');
    $st = $pdo->prepare('INSERT IGNORE INTO aura_sala_respostas (sala_id, pos, usuario_id, grupo, questao, escolha, acertou, tempo_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    $st->execute([$s['id'], $s['pos'], $u['id'], $p['grupo'], $qi, $escolha, $escolha === $q['c'] ? 1 : 0, min($tempo, 4000000000)]);
    if ($st->rowCount() === 0) erro(409, 'Você já respondeu esta questão.');
    salvarSala($pdo, $s, []);
    ok();
}

case 'ajuda': {
    if (!$POST) erro(405, 'Use POST.');
    $s = sala($pdo, $in['codigo'] ?? '');
    if ($s['estado'] !== 'pergunta') erro(409, 'A ajuda só pode ser usada com a questão aberta.');
    $p = participante($pdo, $s['id'], $u['id']);
    if (!$p) erro(403, 'Entre em um grupo da sala.');
    $elim = eliminarDuas($s['ordem'][$s['pos']]);
    try {
        $pdo->prepare('INSERT INTO aura_ajudas (sala_id, grupo, pos, eliminadas) VALUES (?, ?, ?, ?)')
            ->execute([$s['id'], $p['grupo'], $s['pos'], implode(',', $elim)]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') erro(409, 'Seu grupo já usou a ajuda nesta partida.');
        throw $e;
    }
    salvarSala($pdo, $s, []);
    ok(['eliminadas' => $elim]);
}

case 'infracao': {
    // o aluno saiu da tela, tentou print ou usou atalho bloqueado durante a partida
    if (!$POST) erro(405, 'Use POST.');
    $tipo = (string)($in['tipo'] ?? 'saiu');
    if (!isset(AURA_TIPOS_ALERTA[$tipo])) $tipo = 'saiu';
    $pdo->beginTransaction();
    $s = sala($pdo, $in['codigo'] ?? '', true);
    $p = participante($pdo, $s['id'], $u['id']);
    if (!$p || !in_array($s['estado'], ['pergunta', 'revelada'], true)) { $pdo->rollBack(); ok(['ignorado' => true]); }
    $st = $pdo->prepare('SELECT infracoes FROM aura_participantes WHERE sala_id = ? AND usuario_id = ? FOR UPDATE');
    $st->execute([$s['id'], $u['id']]);
    $n = min(255, (int)$st->fetchColumn() + 1);
    $valor = auraPontos($s['ordem'][$s['pos']]);
    $pen = penalidadeAlerta($n, $valor);
    $pdo->prepare('UPDATE aura_participantes SET infracoes = ?, penalidade = penalidade + ? WHERE sala_id = ? AND usuario_id = ?')
        ->execute([$n, $pen, $s['id'], $u['id']]);
    $pl = $s['placar'];
    $pl['t'][$p['grupo']] = max(0, $pl['t'][$p['grupo']] - $pen);
    salvarSala($pdo, $s, ['placar' => $pl]);
    $pdo->commit();
    ok(['alertas' => $n, 'perdeu' => $pen, 'proxima' => penalidadeAlerta($n + 1, $valor), 'motivo' => AURA_TIPOS_ALERTA[$tipo]]);
}

case 'iniciar':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'lobby') erro(409, 'A partida já começou.');
        if (array_sum(membrosPorGrupo($pdo, $s['id'])) < 1) erro(409, 'Espere pelo menos um jogador entrar em um grupo.');
        salvarSala($pdo, $s, ['estado' => 'pergunta', 'pos' => 0, 'q_inicio_ms' => agoraMs()]);
    });

case 'revelar':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'pergunta') erro(409, 'Não há questão aberta.');
        $qi = $s['ordem'][$s['pos']];
        $membros = membrosPorGrupo($pdo, $s['id']);
        $st = $pdo->prepare('SELECT r.grupo, SUM(r.acertou) ac FROM aura_sala_respostas r
                              JOIN aura_participantes p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id AND p.saiu = 0
                              WHERE r.sala_id = ? AND r.pos = ? GROUP BY r.grupo');
        $st->execute([$s['id'], $s['pos']]);
        $ac = [0, 0, 0, 0];
        foreach ($st->fetchAll() as $r) $ac[(int)$r['grupo']] = (int)$r['ac'];
        $pl = $s['placar'];
        for ($g = 0; $g < 4; $g++) { $pl['u'][$g] = ganhoGrupo(auraPontos($qi), $ac[$g], $membros[$g]); $pl['t'][$g] += $pl['u'][$g]; }
        salvarSala($pdo, $s, ['estado' => 'revelada', 'placar' => $pl]);
    });

case 'proxima':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'revelada') erro(409, 'Revele a resposta antes de avançar.');
        $pos = $s['pos'] + 1;
        if ($pos >= count($s['ordem'])) salvarSala($pdo, $s, ['estado' => 'fim']);
        else salvarSala($pdo, $s, ['estado' => 'pergunta', 'pos' => $pos, 'q_inicio_ms' => agoraMs()]);
    });

case 'pular':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'pergunta') erro(409, 'Só dá para pular uma questão aberta.');
        if ($s['pulos'] < 1) erro(409, 'Os pulos desta partida acabaram.');
        // a questão sai da partida: apaga as respostas dela e devolve a ajuda de quem a usou nela
        $pdo->prepare('DELETE FROM aura_sala_respostas WHERE sala_id = ? AND pos = ?')->execute([$s['id'], $s['pos']]);
        $pdo->prepare('DELETE FROM aura_ajudas WHERE sala_id = ? AND pos = ?')->execute([$s['id'], $s['pos']]);
        $ordem = $s['ordem'];
        array_splice($ordem, $s['pos'], 1);
        $campos = ['ordem' => $ordem, 'pulos' => $s['pulos'] - 1, 'placar' => ['t' => $s['placar']['t'], 'u' => [0, 0, 0, 0]]];
        if ($s['pos'] >= count($ordem)) $campos['estado'] = 'fim';
        else $campos['q_inicio_ms'] = agoraMs();
        salvarSala($pdo, $s, $campos);
    });

case 'encerrar':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] === 'fim') return;
        $ordem = $s['ordem'];
        if ($s['estado'] === 'lobby') $ordem = [];
        elseif ($s['estado'] === 'pergunta') {
            // a questão aberta não vale: fica fora do resultado
            $pdo->prepare('DELETE FROM aura_sala_respostas WHERE sala_id = ? AND pos = ?')->execute([$s['id'], $s['pos']]);
            $ordem = array_slice($ordem, 0, $s['pos']);
        } else $ordem = array_slice($ordem, 0, $s['pos'] + 1);
        salvarSala($pdo, $s, ['estado' => 'fim', 'ordem' => $ordem]);
    });

/* ======================= TREINO (sem sala) ======================= */
case 'solo_iniciar': {
    if (!$POST) erro(405, 'Use POST.');
    $qtd = (int)($in['qtd'] ?? 20); if (!in_array($qtd, AURA_QTDS, true)) $qtd = 20;
    $modo = modoValido($in['modo'] ?? '');
    $parceiro = $modo === 'dupla' ? buscarParceiro($pdo, $u, $in['parceiro_email'] ?? '') : null;
    $ordem = auraSortear($qtd);
    $_SESSION['aura_solo'] = ['ordem' => $ordem, 'pos' => 0, 'resp' => [], 'pulos' => 0, 'ajuda' => null, 'elim' => [], 'alertas' => 0, 'pen' => 0,
                              'modo' => $modo, 'parceiro_id' => $parceiro ? $parceiro['id'] : null, 't0' => agoraMs()];
    $todas = auraQuestoes();
    ok(['questoes' => array_map(fn($i) => auraQuestaoPublica($i, $todas), $ordem), 'parceiro' => $parceiro ? $parceiro['nome'] : null]);
}

case 'solo_infracao': {
    if (!$POST) erro(405, 'Use POST.');
    $S = $_SESSION['aura_solo'] ?? null;
    if (!$S || $S['pos'] >= count($S['ordem'])) ok(['ignorado' => true]);
    $tipo = (string)($in['tipo'] ?? 'saiu');
    if (!isset(AURA_TIPOS_ALERTA[$tipo])) $tipo = 'saiu';
    $S['alertas'] = ($S['alertas'] ?? 0) + 1;
    $valor = auraPontos($S['ordem'][$S['pos']]);
    $pen = penalidadeAlerta($S['alertas'], $valor);
    $S['pen'] = ($S['pen'] ?? 0) + $pen;
    $_SESSION['aura_solo'] = $S;
    ok(['alertas' => $S['alertas'], 'perdeu' => $pen, 'proxima' => penalidadeAlerta($S['alertas'] + 1, $valor), 'motivo' => AURA_TIPOS_ALERTA[$tipo]]);
}

case 'solo_responder':
case 'solo_pular':
case 'solo_ajuda': {
    if (!$POST) erro(405, 'Use POST.');
    $S = $_SESSION['aura_solo'] ?? null;
    if (!$S) erro(409, 'O treino expirou. Comece de novo.');
    $pos = (int)($in['pos'] ?? -1);
    if ($pos !== $S['pos'] || $pos >= count($S['ordem'])) erro(409, 'Questão fora de ordem. Recarregue a página.');
    $qi = $S['ordem'][$pos];
    $q = auraQuestoes()[$qi];
    if ($acao === 'solo_ajuda') {
        if ($S['ajuda'] !== null) erro(409, 'Você já usou a ajuda neste treino.');
        $S['ajuda'] = $pos; $S['elim'] = eliminarDuas($qi);
        $_SESSION['aura_solo'] = $S;
        ok(['eliminadas' => $S['elim']]);
    }
    $tempo = max(0, agoraMs() - $S['t0']);
    if ($acao === 'solo_pular') {
        if ($S['pulos'] >= 3) erro(409, 'Você já usou os 3 pulos.');
        $S['pulos']++;
        $S['resp'][$pos] = ['pulou' => true];
        if ($S['ajuda'] === $pos) $S['ajuda'] = null; // ajuda usada numa questão pulada é devolvida
    } else {
        $escolha = (int)($in['escolha'] ?? -1);
        if ($escolha < 0 || $escolha >= count($q['a'])) erro(422, 'Alternativa inválida.');
        $S['resp'][$pos] = ['e' => $escolha, 'ok' => $escolha === $q['c'], 't' => min($tempo, 4000000000)];
    }
    $S['pos']++; $S['t0'] = agoraMs();
    $_SESSION['aura_solo'] = $S;
    if ($acao === 'solo_pular') ok(['fim' => $S['pos'] >= count($S['ordem'])]);
    ok(['correta' => $q['c'], 'acertou' => $escolha === $q['c'], 'pontos' => $escolha === $q['c'] ? auraPontos($qi) : 0,
        'fim' => $S['pos'] >= count($S['ordem']), 'resolucao' => auraResolucao($qi), 'mol_todas' => auraMolPublicas($qi, true)]);
}

/* ======================= ENVIO PARA ANÁLISE (com consentimento) ======================= */
case 'enviar': {
    if (!$POST) erro(405, 'Use POST.');
    $todas = auraQuestoes();
    $itens = [];
    if (!empty($in['solo'])) {
        $S = $_SESSION['aura_solo'] ?? null;
        if (!$S) erro(409, 'Não há treino para enviar (talvez já tenha sido enviado).');
        if ($S['pos'] < count($S['ordem'])) erro(409, 'Termine o treino antes de enviar.');
        foreach ($S['ordem'] as $pos => $qi) {
            $r = $S['resp'][$pos] ?? null;
            if (!$r || !empty($r['pulou'])) continue;
            $itens[] = ['q' => $qi, 'e' => $r['e'], 'ok' => $r['ok'] ? 1 : 0, 'aj' => $S['ajuda'] === $pos ? 1 : 0, 't' => $r['t']];
        }
        $reg = ['contexto' => 'treino', 'modo' => $S['modo'], 'parceiro_id' => $S['parceiro_id'], 'sala_id' => null, 'sala_codigo' => '',
                'host_id' => null, 'grupo' => null, 'aura_grupo' => null, 'colocacao' => null,
                'ajudas' => $S['ajuda'] !== null ? 1 : 0, 'pulos' => $S['pulos'],
                'alertas' => (int)($S['alertas'] ?? 0), 'penalidade' => (int)($S['pen'] ?? 0)];
    } else {
        $s = sala($pdo, $in['codigo'] ?? '');
        if ($s['estado'] !== 'fim') erro(409, 'A partida ainda não terminou.');
        $p = participante($pdo, $s['id'], $u['id']);
        if (!$p) erro(403, 'Você não jogou nesta sala.');
        $st = $pdo->prepare('SELECT pos, escolha, acertou, tempo_ms FROM aura_sala_respostas WHERE sala_id = ? AND usuario_id = ?');
        $st->execute([$s['id'], $u['id']]);
        $minhas = [];
        foreach ($st->fetchAll() as $r) $minhas[(int)$r['pos']] = $r;
        $st = $pdo->prepare('SELECT pos FROM aura_ajudas WHERE sala_id = ? AND grupo = ?');
        $st->execute([$s['id'], $p['grupo']]);
        $posAjuda = $st->fetchColumn();
        foreach ($s['ordem'] as $pos => $qi) {
            $r = $minhas[$pos] ?? null;
            $itens[] = ['q' => $qi, 'e' => $r ? (int)$r['escolha'] : null, 'ok' => $r ? (int)$r['acertou'] : 0,
                        'aj' => ($posAjuda !== false && (int)$posAjuda === $pos) ? 1 : 0, 't' => $r ? (int)$r['tempo_ms'] : null];
        }
        // colocação do grupo (empates dividem a posição; um grupo de onde todos saíram mantém a Aura que fez)
        $meu = $s['placar']['t'][$p['grupo']];
        $col = 1;
        for ($g = 0; $g < 4; $g++) if ($s['placar']['t'][$g] > $meu) $col++;
        $reg = ['contexto' => 'sala', 'modo' => $p['modo'], 'parceiro_id' => $p['parceiro_id'], 'sala_id' => $s['id'],
                'sala_codigo' => $s['codigo'], 'host_id' => $s['host_id'], 'grupo' => $p['grupo'], 'aura_grupo' => $meu,
                'colocacao' => $col, 'ajudas' => $posAjuda !== false ? 1 : 0, 'pulos' => 0,
                'alertas' => (int)$p['infracoes'], 'penalidade' => (int)$p['penalidade']];
    }
    if (!$itens) erro(409, 'Não há respostas para enviar.');

    $acertos = 0; $pontos = 0; $respondidas = 0;
    foreach ($itens as $it) {
        if ($it['e'] !== null) $respondidas++;
        if ($it['ok']) { $acertos++; $pontos += auraPontos($it['q']); }
    }
    $pontos = max(0, $pontos - $reg['penalidade']); // Aura perdida por sair da tela / tentar print
    $pdo->beginTransaction();
    try {
        $pdo->prepare('INSERT INTO aura_resultados (usuario_id, parceiro_id, contexto, modo, sala_id, sala_codigo, host_id, grupo,
                         total, respondidas, acertos, pontos, aura_grupo, colocacao_grupo, ajudas, pulos, infracoes, penalidade, ajustes)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$u['id'], $reg['parceiro_id'], $reg['contexto'], $reg['modo'], $reg['sala_id'], $reg['sala_codigo'], $reg['host_id'],
                       $reg['grupo'], count($itens), $respondidas, $acertos, $pontos, $reg['aura_grupo'], $reg['colocacao'], $reg['ajudas'], $reg['pulos'],
                       min(255, $reg['alertas']), $reg['penalidade'], implode(',', $u['acessibilidade']['ajustes'])]);
        $rid = (int)$pdo->lastInsertId();
        $ins = $pdo->prepare('INSERT INTO aura_resultado_itens (resultado_id, ordem, questao, escolha, correta, acertou, ajuda, tempo_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($itens as $k => $it) $ins->execute([$rid, $k, $it['q'], $it['e'], $todas[$it['q']]['c'], $it['ok'], $it['aj'], $it['t']]);
        $pdo->commit();
    } catch (PDOException $e) {
        $pdo->rollBack();
        if ($e->getCode() === '23000') erro(409, 'Você já enviou as respostas desta partida. Obrigado!');
        throw $e;
    }
    if (!empty($in['solo'])) unset($_SESSION['aura_solo']); else srInvalidar('aura', $reg['sala_codigo']);
    ok(['id' => $rid, 'acertos' => $acertos, 'total' => count($itens), 'pontos' => $pontos]);
}

default:
    erro(404, 'Ação desconhecida.');
}
