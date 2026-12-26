<?php
/*
 * Dominó Inorgânico · mesas online (2 a 4 jogadores, login obrigatório). O SERVIDOR embaralha, guarda as mãos e confere cada jogada
 * com o motor de _domino.php (as mesmas regras do jogo no navegador). Cada navegador recebe só a própria mão.
 * Tempo real por consulta curta (a cada ~1,5 s; só vêm dados quando a versão da mesa muda), como as outras salas do GEPTEC.
 * Reconexão: o estado fica no banco; quem cai volta pelo código e reencontra o mesmo assento e as mesmas peças.
 * Quem sai (ou some por mais de 45 s) tem a vez jogada pelo computador, para a mesa não travar; ao voltar, retoma.
 *
 *   POST ?acao=criar   { nome, jogadores:2..4, meta:1..6, criterio, empate, explicacoes:agora|fim } → { codigo }
 *   POST ?acao=entrar  { codigo }            POST ?acao=sair { codigo }        POST ?acao=iniciar { codigo } (quem criou)
 *   GET  ?acao=estado&codigo=XXXXXX&v=<versão>
 *   POST ?acao=jogar   { codigo, rodada, peca, lado:esq|dir }      POST ?acao=passar { codigo, rodada }
 *   POST ?acao=proxima { codigo, rodada }    (começa a próxima rodada da partida; qualquer jogador da mesa)
 *   GET  ?acao=minhas  (mesas abertas em que estou, para voltar)   POST ?acao=excluir { codigo } (quem criou, antes de começar)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_domino.php';
require __DIR__ . '/_sala_rapida.php';

$u = srEhEstado() ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : dmDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(20000) : [];
$exigePost = function () use ($POST) { if (!$POST) erro(405, 'Use POST.'); };

require __DIR__ . '/_domino_mesa.php';


switch ($acao) {

case 'criar': {
    $exigePost();
    if (limiteEstourado('dm_mesa_' . $u['id'], 40, 60)) erro(429, 'Muitas mesas criadas na última hora.');
    $in = dmComModelo($pdo, $u, $in);
    $cfg = dmCfg($in, (int)($in['jogadores'] ?? 2));
    $cod = dmNovoCodigo($pdo, 'domino_mesas');
    $pdo->prepare('INSERT INTO domino_mesas (codigo, host_id, nome, cfg) VALUES (?,?,?,?)')
        ->execute([$cod, $u['id'], dmTexto($in['nome'] ?? '', 80), json_encode($cfg)]);
    $id = (int)$pdo->lastInsertId();
    $pdo->prepare('INSERT INTO domino_mesa_jog (mesa_id, assento, usuario_id) VALUES (?, 0, ?)')->execute([$id, $u['id']]);
    ok(['codigo' => $cod]);
}

case 'entrar': {
    $exigePost();
    $r = dmmComTrava($pdo, $in['codigo'] ?? '', function ($m) use ($pdo, $u) {
        $a = dmmAssento($pdo, $m['id'], $u['id']);
        if ($a !== null) { // reconexão: mesmo assento, mesmas peças
            $pdo->prepare('UPDATE domino_mesa_jog SET saiu = 0 WHERE mesa_id = ? AND usuario_id = ?')->execute([$m['id'], $u['id']]);
            dmmSalvar($pdo, $m, []);
            return ['assento' => $a, 'voltou' => true];
        }
        if ($m['sala_id']) erro(403, 'Esta mesa é de uma sala ao vivo: o professor distribui os lugares.');
        if ($m['estado'] !== 'espera') erro(409, 'Esta partida já começou.');
        $ocup = array_map(fn($j) => (int)$j['assento'], dmmJogadores($pdo, $m['id']));
        if (count($ocup) >= $m['cfg']['jogadores']) erro(409, 'A mesa está completa.');
        $livre = 0; while (in_array($livre, $ocup, true)) $livre++;
        $pdo->prepare('INSERT INTO domino_mesa_jog (mesa_id, assento, usuario_id) VALUES (?,?,?)')->execute([$m['id'], $livre, $u['id']]);
        dmmSalvar($pdo, $m, []);
        return ['assento' => $livre];
    });
    ok($r);
}

case 'sair': {
    $exigePost();
    dmmComTrava($pdo, $in['codigo'] ?? '', function ($m) use ($pdo, $u) {
        $a = dmmAssento($pdo, $m['id'], $u['id']);
        if ($a === null) return;
        if ($m['estado'] === 'espera') {
            $pdo->prepare('DELETE FROM domino_mesa_jog WHERE mesa_id = ? AND usuario_id = ?')->execute([$m['id'], $u['id']]);
            $resto = dmmJogadores($pdo, $m['id']);
            if (!$resto) { $pdo->prepare('DELETE FROM domino_mesas WHERE id = ?')->execute([$m['id']]); srInvalidar('domino_mesa', $m['codigo']); return; }
            if ($m['host_id'] === $u['id']) $pdo->prepare('UPDATE domino_mesas SET host_id = ? WHERE id = ?')->execute([(int)$resto[0]['usuario_id'], $m['id']]);
            dmmSalvar($pdo, $m, []);
        } elseif ($m['estado'] === 'jogando') {
            // continua no assento: o computador joga a vez até a pessoa voltar com o código
            $pdo->prepare('UPDATE domino_mesa_jog SET saiu = 1 WHERE mesa_id = ? AND usuario_id = ?')->execute([$m['id'], $u['id']]);
            dmmSalvar($pdo, $m, []);
        }
    });
    ok();
}

case 'iniciar': {
    $exigePost();
    dmmComTrava($pdo, $in['codigo'] ?? '', function ($m) use ($pdo, $u) {
        if ($m['host_id'] !== $u['id']) erro(403, 'Só quem criou a mesa começa a partida.');
        if ($m['estado'] !== 'espera') erro(409, 'A partida já começou.');
        dmmIniciar($pdo, $m);
    });
    ok();
}

case 'excluir': {
    $exigePost();
    dmmComTrava($pdo, $in['codigo'] ?? '', function ($m) use ($pdo, $u) {
        if ($m['host_id'] !== $u['id'] || $m['sala_id']) erro(403, 'Só quem criou a mesa pode apagá-la.');
        if ($m['estado'] === 'jogando') erro(409, 'A partida está em andamento.');
        $pdo->prepare('DELETE FROM domino_mesas WHERE id = ?')->execute([$m['id']]);
        srInvalidar('domino_mesa', $m['codigo']);
    });
    ok();
}

case 'minhas': {
    $l = dmQ($pdo, "SELECT m.codigo, m.nome, m.estado, m.sala_id, j.assento, j.saiu, DATE_FORMAT(m.criada_em, '%Y-%m-%d %H:%i') criada_em,
                           (SELECT COUNT(*) FROM domino_mesa_jog x WHERE x.mesa_id = m.id) jogadores
                    FROM domino_mesa_jog j JOIN domino_mesas m ON m.id = j.mesa_id
                    WHERE j.usuario_id = ? AND m.estado <> 'fim' AND m.criada_em > NOW() - INTERVAL 2 DAY ORDER BY m.id DESC LIMIT 20", [$u['id']]);
    ok(['mesas' => $l]);
}

case 'jogar':
case 'passar': {
    $exigePost();
    $r = dmmComTrava($pdo, $in['codigo'] ?? '', function ($m) use ($pdo, $u, $in, $acao) {
        if ($m['estado'] !== 'jogando') erro(409, 'A partida não está em andamento.');
        if ((int)($in['rodada'] ?? 0) !== $m['rodada_n']) erro(409, 'A rodada mudou: a tela vai se atualizar.');
        if (dmmPausada($pdo, $m)) erro(409, 'O professor pausou a atividade. Espere a retomada.');
        $a = dmmAssento($pdo, $m['id'], $u['id']);
        if ($a === null) erro(403, 'Você não está nesta mesa.');
        $pdo->prepare('UPDATE domino_mesa_jog SET saiu = 0 WHERE mesa_id = ? AND usuario_id = ?')->execute([$m['id'], $u['id']]);
        $rod = &$m['rodada'];
        if ($acao === 'passar') {
            $x = dmPassar($rod, $a);
            if (!$x['ok']) return ['valido' => false, 'erro' => $x['erro']];
            dmmLance($pdo, $m, $u['id'], $a, 'passou');
        } else {
            $id = (int)($in['peca'] ?? 0); $lado = (string)($in['lado'] ?? '');
            if (!isset(DM_PECAS[$id])) erro(422, 'Peça inválida.');
            $ponta = !$rod['mesa'] ? null : ($lado === 'esq' ? dmPontaEsq($rod) : dmPontaDir($rod));
            $x = dmJogar($rod, $a, $id, $lado);
            if (!$x['ok']) {
                if (empty($x['explicacao'])) return ['valido' => false, 'erro' => $x['erro']];
                // encaixe errado: nada muda na mesa; conta como dificuldade daquela função
                dmmLance($pdo, $m, $u['id'], $a, 'erro', $id, dmmFuncaoEmJogo($id, $ponta), dmmCompostoEmJogo($id, $ponta));
                $agora = ($m['cfg']['explicacoes'] ?? 'agora') === 'agora';
                if (!$agora) { $rod['erros'][$a][] = $x['explicacao']; dmmSalvar($pdo, $m, ['rodada' => $rod]); }
                return ['valido' => false, 'encaixe' => false, 'explicacao' => $agora ? $x['explicacao'] : null];
            }
            dmmLance($pdo, $m, $u['id'], $a, 'jogou', $id, dmmFuncaoEmJogo($id, $ponta), dmmCompostoEmJogo($id, $ponta));
        }
        unset($rod);
        dmmDepoisDoLance($pdo, $m);
        return ['valido' => true];
    });
    ok($r);
}

case 'proxima': {
    $exigePost();
    dmmComTrava($pdo, $in['codigo'] ?? '', function ($m) use ($pdo, $u, $in) {
        if (dmmAssento($pdo, $m['id'], $u['id']) === null && $m['host_id'] !== $u['id']) erro(403, 'Você não está nesta mesa.');
        if ((int)($in['rodada'] ?? 0) !== $m['rodada_n']) return;          // outro jogador já começou: nada a fazer
        if ($m['estado'] !== 'jogando' || !$m['rodada']['fim']) return;
        dmmNovaRodada($m, $m['partida']['proximo']);
        dmmSalvar($pdo, $m, ['rodada' => $m['rodada'], 'rodada_n' => $m['rodada_n'], 'vez_desde_ms' => dmAgoraMs()]);
    });
    ok();
}

case 'estado': {
    $cod = dmCodigo($_GET['codigo'] ?? '');
    $doBanco = function () use ($cod) {
        $pdo = dmDb();
        $m = dmmMesa($pdo, $cod);
        $sala = $m['sala_id'] ? dmQ($pdo, 'SELECT codigo, host_id, pausada, mensagem, nome, quiz_estado FROM domino_salas WHERE id = ?', [$m['sala_id']])[0] ?? null : null;
        return ['m' => $m, 'jog' => dmmJogadores($pdo, $m['id']), 'sala' => $sala];
    };
    $D = srDados('domino_mesa', $cod, $doBanco, fn($d) => $d['m']['estado'] === 'fim');
    $m = $D['m']; $agora = dmAgoraMs();
    $pres = srPresenca('domino_mesa', $cod, $u['id']);
    $meu = null;
    foreach ($D['jog'] as $j) if ((int)$j['usuario_id'] === $u['id']) $meu = (int)$j['assento'];

    // a vez é de quem saiu ou sumiu? o computador joga por ela (nunca por falta de tempo de quem está na tela)
    if ($m['estado'] === 'jogando' && $m['rodada'] && !$m['rodada']['fim'] && !($D['sala'] && (int)$D['sala']['pausada'])) {
        $vez = $m['rodada']['vez']; $dono = null;
        foreach ($D['jog'] as $j) if ((int)$j['assento'] === $vez) $dono = $j;
        $sumiu = $dono && ((int)$dono['saiu'] === 1 || ($agora - (int)($pres[(int)$dono['usuario_id']] ?? 0) > DMM_AUSENTE_MS && $agora - $m['vez_desde_ms'] > DMM_AUSENTE_MS));
        if ($sumiu && (int)$dono['usuario_id'] !== $u['id']) {
            $pdo = dmDb();
            $pdo->beginTransaction();
            try {
                $mm = dmmMesa($pdo, $cod, true);
                if ($mm['estado'] === 'jogando' && !$mm['rodada']['fim'] && $mm['rodada']['vez'] === $vez && $mm['rodada_n'] === $m['rodada_n'])
                    dmmAutoJogar($pdo, $mm, $vez, (int)$dono['usuario_id']);
                $pdo->commit();
            } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
            srLimpar('domino_mesa', $cod);
            $D = srDados('domino_mesa', $cod, $doBanco, fn($d) => $d['m']['estado'] === 'fim');
            $m = $D['m'];
        }
    }
    if ((int)($_GET['v'] ?? 0) === $m['versao']) ok(['mudou' => false]);

    $souProf = $D['sala'] && (int)$D['sala']['host_id'] === $u['id'];
    if ($meu === null && !$souProf && !$u['admin'] && $m['estado'] !== 'espera') erro(403, 'Você não está nesta mesa.');
    $verTudo = ($souProf || $u['admin']) && $meu === null;   // o professor acompanha a mesa vendo todas as mãos
    $r = $m['rodada']; $p = $m['partida'];
    $out = ['mudou' => true, 'v' => $m['versao'], 'codigo' => $m['codigo'], 'nome' => $m['nome'], 'estado' => $m['estado'], 'cfg' => $m['cfg'],
            'eu' => $meu, 'sou_host' => $m['host_id'] === $u['id'], 'professor' => $verTudo, 'rodada_n' => $m['rodada_n'],
            'sala' => $D['sala'] ? ['codigo' => $D['sala']['codigo'], 'nome' => $D['sala']['nome'], 'pausada' => (bool)(int)$D['sala']['pausada'], 'mensagem' => $D['sala']['mensagem'], 'quiz_aberto' => $D['sala']['quiz_estado'] === 'aberto'] : null];
    $out['jogadores'] = array_map(fn($j) => [
        'assento' => (int)$j['assento'], 'nome' => dmNomeCurto($j['nome']), 'eu' => (int)$j['usuario_id'] === $u['id'],
        'saiu' => (bool)(int)$j['saiu'], 'online' => $agora - (int)($pres[(int)$j['usuario_id']] ?? 0) < 20000,
        'pecas' => $r ? count($r['maos'][(int)$j['assento']] ?? []) : 0,
        'ajustes' => $verTudo ? lista((string)$j['acess_ajustes']) : []   // o professor vê só os ajustes, nunca o tipo de deficiência
    ], $D['jog']);
    if ($p) $out['placar'] = $p['placar'];
    if ($p) { $out['quimicos'] = $p['quimicos']; $out['vencedor'] = $p['vencedor']; $out['rodadas'] = array_map(fn($x) => ['vencedor' => $x['vencedor'], 'motivo' => $x['motivo'], 'levou' => $x['levou']], $p['rodadas']); }
    if ($r) {
        $out['mesa'] = array_map(fn($x) => ['id' => $x['id'], 'j' => $x['j'], 'lados' => $x['lados']], $r['mesa']);
        $out['vez'] = $r['vez']; $out['dorme_n'] = count($r['dorme']);
        $out['ultimas'] = array_slice($r['jogadas'], -6);
        if ($meu !== null) {
            $out['mao'] = $r['maos'][$meu];
            $out['validas_n'] = !$r['fim'] && $r['vez'] === $meu ? count(dmJogadasValidas($r, $meu)) : 0;   // só quantas: quais é o estudante quem descobre
        }
        if ($verTudo && !$r['fim']) $out['maos'] = $r['maos'];
        if ($r['fim']) {
            $res = dmResultado($r);
            $out['fim'] = $r['fim']; $out['resultado'] = $res; $out['maos'] = $r['maos'];
            if ($meu !== null) $out['explicacoes'] = $r['erros'][$meu] ?? [];
        }
    }
    ok($out);
}

default:
    erro(404, 'Ação desconhecida.');
}
