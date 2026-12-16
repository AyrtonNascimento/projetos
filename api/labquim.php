<?php
/*
 * LABQUIM · Quiz da Turma em sala ao vivo (login obrigatório).
 * Mesma lógica das salas da Aura Orgânica (api/aura.php): o host (docente) cria a sala e conduz;
 * os alunos entram com o código no próprio aparelho, escolhem o grupo e jogam individual ou em dupla.
 *
 *   POST ?acao=criar      { perguntas:[...], grupos:["Nome",...], tempo:0|30|45|60|90 } → { codigo }
 *        (as perguntas são geradas pelo navegador do host a partir do acervo; o gabarito fica só no servidor)
 *   POST ?acao=parceiro   { email }                                   → { nome }
 *   POST ?acao=entrar     { codigo, grupo, modo:individual|dupla, parceiro_email }
 *   POST ?acao=sair       { codigo }                                  (a qualquer momento; com a partida em andamento pode voltar ao mesmo grupo)
 *   GET  ?acao=estado&codigo=XXXXXX&v=<versão que o navegador já tem>
 *   POST ?acao=responder  { codigo, escolha }
 *   POST ?acao=ajuda      { codigo }                                  (1 por grupo: elimina 2 alternativas erradas)
 *   POST ?acao=infracao   { codigo, tipo:saiu|print|atalho }          (1º alerta é aviso; depois o grupo perde pontos)
 *   POST ?acao=iniciar|revelar|proxima|pular|encerrar { codigo }      (só o host)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_sala_rapida.php';

// "estado" sai do arquivo compartilhado da sala (ver _sala_rapida.php); as outras ações usam o banco
$u = srEhEstado() ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : db();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(200000) : [];

const LQ_TEMPOS = [0, 30, 45, 60, 90];
const LQ_QTDS = [10, 20, 30];
const LQ_TIPOS = ['img', 'funcao', 'serve', 'fogo'];
const LQ_MAX_GRUPOS = 6;
const LQ_PONTOS = 10;                 // cada pergunta vale 10 pontos para o grupo
const LQ_MAX_PARTICIPANTES = 200;
const LQ_ALERTAS = ['saiu' => 'saiu da tela do jogo', 'print' => 'tentou capturar a tela', 'atalho' => 'usou um atalho bloqueado'];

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

/* Texto vindo do navegador do host: sem HTML, espaços normalizados, com limite. */
function textoLimpo($v, int $max): string { return texto(strip_tags((string)$v), $max); }

/* Confere as perguntas que o host gerou e guarda no formato do servidor (com o gabarito "c"). */
function validarPerguntas($lista): array {
    if (!is_array($lista) || !in_array(count($lista), LQ_QTDS, true)) erro(422, 'Quantidade de perguntas inválida.');
    $out = [];
    foreach (array_values($lista) as $p) {
        if (!is_array($p)) erro(422, 'Pergunta inválida.');
        $tipo = (string)($p['tipo'] ?? '');
        if (!in_array($tipo, LQ_TIPOS, true)) erro(422, 'Tipo de pergunta inválido.');
        $ops = $p['opcoes'] ?? null;
        if (!is_array($ops) || count($ops) < 2 || count($ops) > 5) erro(422, 'Cada pergunta precisa de 2 a 5 alternativas.');
        $ops = array_map(fn($o) => textoLimpo($o, 400), array_values($ops));
        if (in_array('', $ops, true)) erro(422, 'Alternativa vazia.');
        $c = (int)($p['certa'] ?? -1);
        if ($c < 0 || $c >= count($ops)) erro(422, 'Gabarito inválido.');
        $item = (string)($p['item'] ?? '');
        if (!preg_match('/^[a-z0-9-]{1,40}$/', $item)) erro(422, 'Material inválido.');
        $img = (string)($p['img'] ?? '');
        if ($img !== '' && !preg_match('/^[A-Za-z0-9 ._-]{1,80}\.(jpe?g|png|webp)$/i', $img)) $img = '';
        $out[] = ['tipo' => $tipo, 'rotulo' => textoLimpo($p['rotulo'] ?? '', 40), 'enun' => textoLimpo($p['enun'] ?? '', 500),
                  'opcoes' => $ops, 'c' => $c, 'item' => $item, 'img' => $img, 'mostrar_img' => !empty($p['mostrarImg'])];
    }
    return $out;
}

function validarGrupos($g): array {
    if (!is_array($g) || count($g) < 1 || count($g) > LQ_MAX_GRUPOS) erro(422, 'Escolha de 1 a 6 grupos.');
    $out = [];
    foreach (array_values($g) as $i => $n) { $n = textoLimpo($n, 22); $out[] = $n !== '' ? $n : 'Grupo ' . ($i + 1); }
    return $out;
}

function placarVazio(int $n): array { return ['t' => array_fill(0, $n, 0), 'u' => array_fill(0, $n, 0)]; }

function sala(PDO $pdo, $codigo, bool $travar = false): array {
    $st = $pdo->prepare('SELECT * FROM labquim_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''));
    $st->execute([limparCodigo($codigo)]);
    $s = $st->fetch();
    if (!$s) erro(404, 'Sala não encontrada. Confira o código (salas somem 2 dias depois do último uso).');
    foreach (['id', 'host_id', 'pos', 'tempo_limite', 'q_inicio_ms', 'pulos', 'versao'] as $k) $s[$k] = (int)$s[$k];
    $s['perguntas'] = json_decode($s['perguntas'], true) ?: [];
    $s['grupos'] = json_decode($s['grupos'], true) ?: ['Grupo 1'];
    $n = count($s['grupos']);
    $p = json_decode($s['placar'], true);
    $s['placar'] = isset($p['t']) ? ['t' => array_map('intval', $p['t']), 'u' => array_map('intval', $p['u'])] : placarVazio($n);
    return $s;
}

function salvarSala(PDO $pdo, array $s, array $campos): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) {
        $sets[] = "$k = ?";
        $par[] = in_array($k, ['perguntas', 'placar'], true) ? json_encode($v, JSON_UNESCAPED_UNICODE) : $v;
    }
    $par[] = $s['id'];
    $pdo->prepare('UPDATE labquim_salas SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($par);
    srInvalidar('labquim', $s['codigo']);
}

/* Quem saiu no meio da partida só aparece com $comQuemSaiu. */
function participante(PDO $pdo, int $salaId, int $uid, bool $comQuemSaiu = false): ?array {
    $st = $pdo->prepare('SELECT grupo, modo, parceiro_id, infracoes, penalidade, saiu FROM labquim_participantes WHERE sala_id = ? AND usuario_id = ?');
    $st->execute([$salaId, $uid]);
    $p = $st->fetch();
    if (!$p || ((int)$p['saiu'] && !$comQuemSaiu)) return null;
    $p['grupo'] = (int)$p['grupo'];
    return $p;
}

function buscarParceiro(PDO $pdo, array $u, $email): array {
    $e = mb_strtolower(texto($email, 160));
    if (!filter_var($e, FILTER_VALIDATE_EMAIL)) erro(422, 'Informe o e-mail da conta do(a) colega de dupla.');
    if ($e === mb_strtolower($u['email'])) erro(422, 'Na dupla, informe o e-mail da OUTRA pessoa.');
    if (limiteEstourado('lq_parceiro_' . $u['id'], 40, 10)) erro(429, 'Muitas consultas seguidas. Aguarde alguns minutos.');
    $st = $pdo->prepare('SELECT id, nome FROM usuarios WHERE email = ?');
    $st->execute([$e]);
    $r = $st->fetch();
    if (!$r) erro(404, 'Não encontramos uma conta com esse e-mail. O(a) colega precisa criar a conta antes de jogar em dupla.');
    return ['id' => (int)$r['id'], 'nome' => nomeCurto($r['nome'])];
}

function membrosPorGrupo(PDO $pdo, int $salaId, int $n): array {
    $m = array_fill(0, $n, 0);
    $st = $pdo->prepare('SELECT grupo, COUNT(*) n FROM labquim_participantes WHERE sala_id = ? AND saiu = 0 GROUP BY grupo');
    $st->execute([$salaId]);
    foreach ($st->fetchAll() as $r) if ((int)$r['grupo'] < $n) $m[(int)$r['grupo']] = (int)$r['n'];
    return $m;
}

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

/* O grupo ganha os pontos da pergunta × fração dos membros que acertaram (quem não responde conta como erro). */
function ganhoGrupo(int $acertos, int $membros): int { return $membros > 0 ? (int)round(LQ_PONTOS * $acertos / $membros) : 0; }

/* 1º alerta: só aviso; 2º: metade do valor da pergunta; do 3º em diante: o valor inteiro. */
function penalidadeAlerta(int $n): int { return $n <= 1 ? 0 : ($n === 2 ? (int)round(LQ_PONTOS / 2) : LQ_PONTOS); }

/* A pergunta como o aluno vê: sem o gabarito e sem a imagem que entregaria a resposta antes da hora. */
function perguntaPublica(array $p, int $pos): array {
    return ['id' => $pos, 'tipo' => $p['tipo'], 'rotulo' => $p['rotulo'], 'enun' => $p['enun'], 'opcoes' => $p['opcoes'],
            'img' => $p['mostrar_img'] ? $p['img'] : ''];
}

function eliminarDuas(array $p): array {
    $erradas = array_values(array_diff(array_keys($p['opcoes']), [$p['c']]));
    shuffle($erradas);
    $e = array_slice($erradas, 0, min(2, count($erradas) - 1));
    sort($e);
    return $e;
}

switch ($acao) {

case 'criar': {
    if (!$POST) erro(405, 'Use POST.');
    $perguntas = validarPerguntas($in['perguntas'] ?? null);
    $grupos = validarGrupos($in['grupos'] ?? null);
    $tempo = (int)($in['tempo'] ?? 0); if (!in_array($tempo, LQ_TEMPOS, true)) $tempo = 0;
    if (limiteEstourado('lq_criar_' . $u['id'], 15, 60)) erro(429, 'Você criou muitas salas na última hora. Aguarde um pouco.');
    $pdo->exec("DELETE FROM labquim_salas WHERE atualizada_em < NOW() - INTERVAL 2 DAY");
    $alfa = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L
    for ($t = 0; $t < 20; $t++) {
        $cod = '';
        for ($i = 0; $i < 6; $i++) $cod .= $alfa[random_int(0, strlen($alfa) - 1)];
        try {
            $pdo->prepare('INSERT INTO labquim_salas (codigo, host_id, perguntas, grupos, tempo_limite, placar) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$cod, $u['id'], json_encode($perguntas, JSON_UNESCAPED_UNICODE), json_encode($grupos, JSON_UNESCAPED_UNICODE),
                           $tempo, json_encode(placarVazio(count($grupos)))]);
            ok(['codigo' => $cod]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') throw $e;
        }
    }
    erro(500, 'Não foi possível gerar um código. Tente de novo.');
}

case 'parceiro': {
    if (!$POST) erro(405, 'Use POST.');
    ok(['nome' => buscarParceiro($pdo, $u, $in['email'] ?? '')['nome']]);
}

case 'entrar': {
    if (!$POST) erro(405, 'Use POST.');
    $s = sala($pdo, $in['codigo'] ?? '');
    if ($s['host_id'] === $u['id']) erro(422, 'Você é o host desta sala: o host conduz a partida na tela principal.');
    if ($s['estado'] === 'fim') erro(409, 'Esta partida já terminou.');
    $grupo = (int)($in['grupo'] ?? -1);
    if ($grupo < 0 || $grupo >= count($s['grupos'])) erro(422, 'Escolha o seu grupo.');
    $modo = ($in['modo'] ?? '') === 'dupla' ? 'dupla' : 'individual';
    $parceiro = $modo === 'dupla' ? buscarParceiro($pdo, $u, $in['parceiro_email'] ?? '')['id'] : null;

    $ja = participante($pdo, $s['id'], $u['id'], true);
    if ($ja && $s['estado'] !== 'lobby') {
        if ((int)$ja['saiu']) {
            $pdo->prepare('UPDATE labquim_participantes SET saiu = 0 WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
            salvarSala($pdo, $s, []);
        }
        ok(['grupo' => $ja['grupo'], 'aviso' => 'A partida já começou: você continua no mesmo grupo.']);
    }
    if (!$ja) {
        $st = $pdo->prepare('SELECT COUNT(*) FROM labquim_participantes WHERE sala_id = ? AND saiu = 0');
        $st->execute([$s['id']]);
        if ((int)$st->fetchColumn() >= LQ_MAX_PARTICIPANTES) erro(409, 'A sala está lotada.');
    }
    $pdo->prepare('INSERT INTO labquim_participantes (sala_id, usuario_id, grupo, modo, parceiro_id) VALUES (?, ?, ?, ?, ?)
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
        $pdo->prepare($s['estado'] === 'lobby' ? 'DELETE FROM labquim_participantes WHERE sala_id = ? AND usuario_id = ?'
                                               : 'UPDATE labquim_participantes SET saiu = 1 WHERE sala_id = ? AND usuario_id = ?')->execute([$s['id'], $u['id']]);
        salvarSala($pdo, $s, []);
    }
    $pdo->commit();
    ok();
}

case 'estado': {
    $cod = limparCodigo($_GET['codigo'] ?? '');
    $D = srDados('labquim', $cod, function () use ($cod) {
        $pdo = db();
        $s = sala($pdo, $cod);
        $q = function (string $sql, array $par) use ($pdo): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); };
        return [
            's' => $s,
            'parts' => $q('SELECT p.usuario_id, p.grupo, p.modo, p.infracoes, p.penalidade, u.nome, u.acess_ajustes, pu.nome parceiro
                           FROM labquim_participantes p JOIN usuarios u ON u.id = p.usuario_id
                           LEFT JOIN usuarios pu ON pu.id = p.parceiro_id
                           WHERE p.sala_id = ? AND p.saiu = 0 ORDER BY p.entrou_em', [$s['id']]),
            'host' => (string)($q('SELECT nome FROM usuarios WHERE id = ?', [$s['host_id']])[0]['nome'] ?? ''),
            'resp' => $q('SELECT r.usuario_id, r.grupo, r.escolha, r.acertou FROM labquim_respostas r
                          JOIN labquim_participantes p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id AND p.saiu = 0
                          WHERE r.sala_id = ? AND r.pos = ?', [$s['id'], $s['pos']]),
            'ajudas' => $q('SELECT grupo, pos, eliminadas FROM labquim_ajudas WHERE sala_id = ?', [$s['id']]),
            'todas' => $s['estado'] === 'fim' ? $q('SELECT usuario_id, pos, escolha, acertou FROM labquim_respostas WHERE sala_id = ?', [$s['id']]) : [],
        ];
    }, fn($d) => $d['s']['estado'] === 'fim');
    $s = $D['s'];
    if ((int)($_GET['v'] ?? 0) === $s['versao']) ok(['mudou' => false, 'agora_ms' => agoraMs()]);

    $nG = count($s['grupos']);
    $souHost = $s['host_id'] === $u['id'];
    $parts = $D['parts'];
    $eu = null; $membros = array_fill(0, $nG, 0);
    foreach ($parts as $p) { if ((int)$p['grupo'] < $nG) $membros[(int)$p['grupo']]++; if ((int)$p['usuario_id'] === $u['id']) $eu = $p; }

    $total = count($s['perguntas']);
    $out = [
        'mudou' => true, 'v' => $s['versao'], 'agora_ms' => agoraMs(),
        'codigo' => $s['codigo'], 'estado' => $s['estado'], 'sou_host' => $souHost,
        'host' => nomeCurto($D['host']), 'grupos' => $s['grupos'],
        'pos' => $s['pos'], 'total' => $total, 'pontos_pergunta' => LQ_PONTOS,
        'tempo_limite' => $s['tempo_limite'], 'q_inicio_ms' => $s['q_inicio_ms'],
        'pulos' => $s['pulos'], 'placar' => $s['placar']['t'], 'ultimo_ganho' => $s['placar']['u'], 'membros' => $membros,
        'eu' => $eu ? ['grupo' => (int)$eu['grupo'], 'modo' => $eu['modo'], 'parceiro' => $eu['parceiro'] ? nomeCurto($eu['parceiro']) : null,
                       'alertas' => (int)$eu['infracoes'], 'penalidade' => (int)$eu['penalidade'],
                       'fator_tempo' => fatorTempo((string)$eu['acess_ajustes'])] : null,
        // o host espera também quem joga com mais tempo antes de revelar sozinho
        'tempo_maximo' => (int)ceil($s['tempo_limite'] * max(array_merge([1.0], array_map(fn($p) => fatorTempo((string)$p['acess_ajustes']), $parts)))),
    ];

    $resp = [];
    $p = null;
    if ($s['pos'] >= 0 && $s['pos'] < $total) {
        $p = $s['perguntas'][$s['pos']];
        foreach ($D['resp'] as $r) $resp[(int)$r['usuario_id']] = $r;
    }

    $out['participantes'] = array_map(function ($p) use ($resp, $u, $souHost) {
        return ['nome' => nomeCurto($p['nome']) . ($p['parceiro'] ? ' + ' . nomeCurto($p['parceiro']) : ''),
                'grupo' => (int)$p['grupo'], 'dupla' => $p['modo'] === 'dupla',
                'respondeu' => isset($resp[(int)$p['usuario_id']]), 'eu' => (int)$p['usuario_id'] === $u['id'],
                'alertas' => (int)$p['infracoes'],
                // só o host vê as adaptações (nunca o tipo de deficiência)
                'ajustes' => $souHost ? lista((string)$p['acess_ajustes']) : []];
    }, $parts);
    $respondidas = array_fill(0, $nG, 0);
    foreach ($resp as $r) if ((int)$r['grupo'] < $nG) $respondidas[(int)$r['grupo']]++;
    $out['respondidas'] = $respondidas;

    $ajudas = array_fill(0, $nG, null);
    foreach ($D['ajudas'] as $a) if ((int)$a['grupo'] < $nG)
        $ajudas[(int)$a['grupo']] = ['pos' => (int)$a['pos'], 'eliminadas' => array_map('intval', array_filter(explode(',', $a['eliminadas']), 'strlen'))];
    $out['ajuda_usada'] = array_map(fn($a) => $a !== null, $ajudas);

    if ($p !== null) {
        $pub = perguntaPublica($p, $s['pos']);
        $meuG = $eu ? (int)$eu['grupo'] : -1;
        $pub['eliminadas'] = ($meuG >= 0 && $meuG < $nG && $ajudas[$meuG] && $ajudas[$meuG]['pos'] === $s['pos']) ? $ajudas[$meuG]['eliminadas'] : [];
        $pub['minha'] = isset($resp[$u['id']]) ? (int)$resp[$u['id']]['escolha'] : null;
        if ($s['estado'] === 'revelada') {
            $dist = array_fill(0, count($p['opcoes']), 0);
            $acG = array_fill(0, $nG, 0);
            foreach ($resp as $r) { $dist[(int)$r['escolha']]++; if ((int)$r['acertou'] && (int)$r['grupo'] < $nG) $acG[(int)$r['grupo']]++; }
            $pub['img'] = $p['img'];
            $pub['item'] = $p['item'];
            $out['correta'] = $p['c'];
            $out['distribuicao'] = $dist;
            $out['acertos_grupo'] = $acG;
        }
        $out['pergunta'] = $pub;
    }

    if ($s['estado'] === 'fim') {
        // ranking individual (acertos de cada aluno/dupla) e o resumo de quem está vendo
        $ac = [];
        foreach ($D['todas'] as $r) {
            $id = (int)$r['usuario_id'];
            $ac[$id] = ['ac' => ($ac[$id]['ac'] ?? 0) + (int)$r['acertou'], 'n' => ($ac[$id]['n'] ?? 0) + 1];
        }
        $rk = [];
        foreach ($parts as $pp) {
            $a = $ac[(int)$pp['usuario_id']] ?? ['ac' => 0, 'n' => 0];
            $rk[] = ['nome' => nomeCurto($pp['nome']) . ($pp['parceiro'] ? ' + ' . nomeCurto($pp['parceiro']) : ''), 'grupo' => (int)$pp['grupo'],
                     'acertos' => $a['ac'], 'eu' => (int)$pp['usuario_id'] === $u['id']];
        }
        usort($rk, fn($a, $b) => $b['acertos'] <=> $a['acertos']);
        $out['ranking_alunos'] = $rk;
        if ($eu) {
            $minhas = [];
            foreach ($D['todas'] as $r) if ((int)$r['usuario_id'] === $u['id']) $minhas[(int)$r['pos']] = $r;
            $det = [];
            foreach ($s['perguntas'] as $pos => $q) {
                $r = $minhas[$pos] ?? null;
                $det[] = ['item' => $q['item'], 'enun' => $q['enun'], 'escolha' => $r ? $q['opcoes'][(int)$r['escolha']] ?? null : null,
                          'certa' => $q['opcoes'][$q['c']], 'acertou' => $r ? (bool)(int)$r['acertou'] : false];
            }
            $a = $ac[$u['id']] ?? ['ac' => 0, 'n' => 0];
            $out['meu'] = ['acertos' => $a['ac'], 'respondidas' => $a['n'], 'alertas' => (int)$eu['infracoes'],
                           'penalidade' => (int)$eu['penalidade'], 'detalhes' => $det];
        }
    }
    ok($out);
}

case 'responder': {
    if (!$POST) erro(405, 'Use POST.');
    $s = sala($pdo, $in['codigo'] ?? '');
    if ($s['estado'] !== 'pergunta') erro(409, 'Não há pergunta aberta para responder agora.');
    $p = participante($pdo, $s['id'], $u['id']);
    if (!$p) erro(403, 'Entre em um grupo da sala para responder.');
    $q = $s['perguntas'][$s['pos']];
    $escolha = (int)($in['escolha'] ?? -1);
    if ($escolha < 0 || $escolha >= count($q['opcoes'])) erro(422, 'Alternativa inválida.');
    $tempo = max(0, agoraMs() - $s['q_inicio_ms']);
    $fator = in_array('tempo', $u['acessibilidade']['ajustes'], true) ? FATOR_TEMPO_EXTRA : 1.0;
    if ($s['tempo_limite'] > 0 && $tempo > ($s['tempo_limite'] * $fator + 3) * 1000) erro(409, 'O tempo desta pergunta acabou.');
    $st = $pdo->prepare('INSERT IGNORE INTO labquim_respostas (sala_id, pos, usuario_id, grupo, escolha, acertou, tempo_ms) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $st->execute([$s['id'], $s['pos'], $u['id'], $p['grupo'], $escolha, $escolha === $q['c'] ? 1 : 0, min($tempo, 4000000000)]);
    if ($st->rowCount() === 0) erro(409, 'Você já respondeu esta pergunta.');
    salvarSala($pdo, $s, []);
    ok();
}

case 'ajuda': {
    if (!$POST) erro(405, 'Use POST.');
    $s = sala($pdo, $in['codigo'] ?? '');
    if ($s['estado'] !== 'pergunta') erro(409, 'A ajuda só pode ser usada com a pergunta aberta.');
    $p = participante($pdo, $s['id'], $u['id']);
    if (!$p) erro(403, 'Entre em um grupo da sala.');
    $elim = eliminarDuas($s['perguntas'][$s['pos']]);
    try {
        $pdo->prepare('INSERT INTO labquim_ajudas (sala_id, grupo, pos, eliminadas) VALUES (?, ?, ?, ?)')
            ->execute([$s['id'], $p['grupo'], $s['pos'], implode(',', $elim)]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') erro(409, 'Seu grupo já usou a ajuda nesta partida.');
        throw $e;
    }
    salvarSala($pdo, $s, []);
    ok(['eliminadas' => $elim]);
}

case 'infracao': {
    if (!$POST) erro(405, 'Use POST.');
    $tipo = (string)($in['tipo'] ?? 'saiu');
    if (!isset(LQ_ALERTAS[$tipo])) $tipo = 'saiu';
    $pdo->beginTransaction();
    $s = sala($pdo, $in['codigo'] ?? '', true);
    $p = participante($pdo, $s['id'], $u['id']);
    if (!$p || !in_array($s['estado'], ['pergunta', 'revelada'], true) || $p['grupo'] >= count($s['grupos'])) { $pdo->rollBack(); ok(['ignorado' => true]); }
    $st = $pdo->prepare('SELECT infracoes FROM labquim_participantes WHERE sala_id = ? AND usuario_id = ? FOR UPDATE');
    $st->execute([$s['id'], $u['id']]);
    $n = min(255, (int)$st->fetchColumn() + 1);
    $pen = penalidadeAlerta($n);
    $pdo->prepare('UPDATE labquim_participantes SET infracoes = ?, penalidade = penalidade + ? WHERE sala_id = ? AND usuario_id = ?')
        ->execute([$n, $pen, $s['id'], $u['id']]);
    $pl = $s['placar'];
    $pl['t'][$p['grupo']] = max(0, $pl['t'][$p['grupo']] - $pen);
    salvarSala($pdo, $s, ['placar' => $pl]);
    $pdo->commit();
    ok(['alertas' => $n, 'perdeu' => $pen, 'proxima' => penalidadeAlerta($n + 1), 'motivo' => LQ_ALERTAS[$tipo]]);
}

case 'iniciar':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'lobby') erro(409, 'A partida já começou.');
        if (array_sum(membrosPorGrupo($pdo, $s['id'], count($s['grupos']))) < 1) erro(409, 'Espere pelo menos um aluno entrar em um grupo.');
        salvarSala($pdo, $s, ['estado' => 'pergunta', 'pos' => 0, 'q_inicio_ms' => agoraMs()]);
    });

case 'revelar':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'pergunta') erro(409, 'Não há pergunta aberta.');
        $nG = count($s['grupos']);
        $membros = membrosPorGrupo($pdo, $s['id'], $nG);
        $st = $pdo->prepare('SELECT r.grupo, SUM(r.acertou) ac FROM labquim_respostas r
                              JOIN labquim_participantes p ON p.sala_id = r.sala_id AND p.usuario_id = r.usuario_id AND p.saiu = 0
                              WHERE r.sala_id = ? AND r.pos = ? GROUP BY r.grupo');
        $st->execute([$s['id'], $s['pos']]);
        $ac = array_fill(0, $nG, 0);
        foreach ($st->fetchAll() as $r) if ((int)$r['grupo'] < $nG) $ac[(int)$r['grupo']] = (int)$r['ac'];
        $pl = $s['placar'];
        for ($g = 0; $g < $nG; $g++) { $pl['u'][$g] = ganhoGrupo($ac[$g], $membros[$g]); $pl['t'][$g] += $pl['u'][$g]; }
        salvarSala($pdo, $s, ['estado' => 'revelada', 'placar' => $pl]);
    });

case 'proxima':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'revelada') erro(409, 'Revele a resposta antes de avançar.');
        $pos = $s['pos'] + 1;
        if ($pos >= count($s['perguntas'])) salvarSala($pdo, $s, ['estado' => 'fim']);
        else salvarSala($pdo, $s, ['estado' => 'pergunta', 'pos' => $pos, 'q_inicio_ms' => agoraMs()]);
    });

case 'pular':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'pergunta') erro(409, 'Só dá para pular uma pergunta aberta.');
        if ($s['pulos'] < 1) erro(409, 'Os pulos desta partida acabaram.');
        // a pergunta sai da partida: apaga as respostas dela e devolve a ajuda de quem a usou nela
        $pdo->prepare('DELETE FROM labquim_respostas WHERE sala_id = ? AND pos = ?')->execute([$s['id'], $s['pos']]);
        $pdo->prepare('DELETE FROM labquim_ajudas WHERE sala_id = ? AND pos = ?')->execute([$s['id'], $s['pos']]);
        // as respostas das perguntas seguintes ainda não existem, então basta tirar esta da lista
        $lista = $s['perguntas'];
        array_splice($lista, $s['pos'], 1);
        $campos = ['perguntas' => $lista, 'pulos' => $s['pulos'] - 1, 'placar' => ['t' => $s['placar']['t'], 'u' => array_fill(0, count($s['grupos']), 0)]];
        if ($s['pos'] >= count($lista)) $campos['estado'] = 'fim';
        else $campos['q_inicio_ms'] = agoraMs();
        salvarSala($pdo, $s, $campos);
    });

case 'encerrar':
    if (!$POST) erro(405, 'Use POST.');
    acaoHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] === 'fim') return;
        $lista = $s['perguntas'];
        if ($s['estado'] === 'lobby') $lista = [];
        elseif ($s['estado'] === 'pergunta') {
            // a pergunta aberta não vale: fica fora do resultado
            $pdo->prepare('DELETE FROM labquim_respostas WHERE sala_id = ? AND pos = ?')->execute([$s['id'], $s['pos']]);
            $lista = array_slice($lista, 0, $s['pos']);
        } else $lista = array_slice($lista, 0, $s['pos'] + 1);
        salvarSala($pdo, $s, ['estado' => 'fim', 'perguntas' => $lista]);
    });

default:
    erro(404, 'Ação desconhecida.');
}
