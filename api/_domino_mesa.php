<?php
/* Dominó Inorgânico · funções das mesas online (usadas por domino-mesa.php e domino-sala.php). Requer _base, _domino e _sala_rapida. */

const DMM_AUSENTE_MS = 45000;   // sem dar sinal por 45 s na sua vez: o computador joga por você

function dmmMesa(PDO $pdo, $codigo, bool $travar = false): array {
    $st = $pdo->prepare('SELECT * FROM domino_mesas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''));
    $st->execute([dmCodigo($codigo)]);
    $m = $st->fetch();
    if (!$m) erro(404, 'Mesa não encontrada. Confira o código.');
    foreach (['id', 'host_id', 'sala_rodada', 'rodada_n', 'vez_desde_ms', 'versao', 'gravada'] as $k) $m[$k] = (int)$m[$k];
    $m['sala_id'] = $m['sala_id'] === null ? null : (int)$m['sala_id'];
    $m['cfg'] = json_decode($m['cfg'], true) ?: [];
    $m['partida'] = $m['partida'] ? json_decode($m['partida'], true) : null;
    $m['rodada'] = $m['rodada'] ? json_decode($m['rodada'], true) : null;
    return $m;
}
function dmmSalvar(PDO $pdo, array $m, array $campos): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) { $sets[] = "$k = ?"; $par[] = in_array($k, ['cfg', 'partida', 'rodada'], true) ? json_encode($v, JSON_UNESCAPED_UNICODE) : $v; }
    $par[] = $m['id'];
    $pdo->prepare('UPDATE domino_mesas SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($par);
    srInvalidar('domino_mesa', $m['codigo']);
    if ($m['sala_id']) srInvalidar('domino_sala', (string)dmV($pdo, 'SELECT codigo FROM domino_salas WHERE id = ?', [$m['sala_id']]));
}
function dmmJogadores(PDO $pdo, int $mesaId): array {
    return dmQ($pdo, 'SELECT j.assento, j.usuario_id, j.saiu, u.nome, u.acess_ajustes FROM domino_mesa_jog j JOIN usuarios u ON u.id = j.usuario_id
                      WHERE j.mesa_id = ? ORDER BY j.assento', [$mesaId]);
}
function dmmAssento(PDO $pdo, int $mesaId, int $uid): ?int {
    $a = dmV($pdo, 'SELECT assento FROM domino_mesa_jog WHERE mesa_id = ? AND usuario_id = ?', [$mesaId, $uid]);
    return $a === false ? null : (int)$a;
}
function dmmLance(PDO $pdo, array $m, ?int $uid, int $assento, string $tipo, ?int $peca = null, string $funcao = '', string $formula = ''): void {
    $pdo->prepare('INSERT INTO domino_lances (mesa_id, usuario_id, assento, rodada_n, tipo, peca, funcao, formula) VALUES (?,?,?,?,?,?,?,?)')
        ->execute([$m['id'], $uid, $assento, $m['rodada_n'], $tipo, $peca, $funcao, $formula]);
}
/* sala do professor pausada? então ninguém joga */
function dmmPausada(PDO $pdo, array $m): bool {
    return $m['sala_id'] && (int)dmV($pdo, 'SELECT pausada FROM domino_salas WHERE id = ?', [$m['sala_id']]) === 1;
}
/* começa a partida (ou a próxima rodada): o servidor embaralha */
function dmmNovaRodada(array &$m, int $quem): void {
    $m['rodada'] = dmNovaRodada($m['partida']['cfg'], dmEmbaralhadas($m['partida']['cfg']['pecas'] ?? null), $quem);
    $m['rodada']['erros'] = array_fill(0, $m['partida']['cfg']['jogadores'], []);  // explicações guardadas para o fim (modo "no fim da rodada")
    $m['rodada_n']++;
}
function dmmIniciar(PDO $pdo, array &$m): void {
    $jog = dmmJogadores($pdo, $m['id']);
    if (count($jog) < 2) erro(409, 'Espere pelo menos mais um jogador entrar.');
    // assentos 0..n-1 sem buracos
    foreach ($jog as $i => $j) if ((int)$j['assento'] !== $i)
        $pdo->prepare('UPDATE domino_mesa_jog SET assento = ? WHERE mesa_id = ? AND usuario_id = ?')->execute([$i, $m['id'], $j['usuario_id']]);
    $cfg = $m['cfg']; $cfg['jogadores'] = count($jog);
    $m['partida'] = dmNovaPartida($cfg, random_int(0, count($jog) - 1));   // quem sai primeiro: sorteio
    dmmNovaRodada($m, $m['partida']['proximo']);
    dmmSalvar($pdo, $m, ['estado' => 'jogando', 'cfg' => $cfg, 'partida' => $m['partida'], 'rodada' => $m['rodada'], 'rodada_n' => $m['rodada_n'], 'vez_desde_ms' => dmAgoraMs()]);
}
/* fim da partida: uma linha por jogador em domino_resultados (classificação do campeonato e histórico) */
function dmmGravar(PDO $pdo, array $m, bool $completa = true): void {
    if ($m['gravada'] || !$m['partida']) return;
    $p = $m['partida'];
    $venc = $p['vencedor'];
    if (!$completa && $venc === null) { // encerrada pelo professor: vence quem tem mais rodadas, se for um só
        $max = max($p['placar']); $lideres = array_keys($p['placar'], $max, true);
        $venc = $max > 0 && count($lideres) === 1 ? $lideres[0] : null;
    }
    $cont = [];
    foreach (dmQ($pdo, "SELECT usuario_id, SUM(tipo = 'jogou') jogou, SUM(tipo = 'erro') errou FROM domino_lances WHERE mesa_id = ? GROUP BY usuario_id", [$m['id']]) as $r)
        $cont[(int)$r['usuario_id']] = $r;
    $ins = $pdo->prepare('INSERT IGNORE INTO domino_resultados (usuario_id, mesa_id, sala_id, sala_rodada, jogadores, venceu, completa, rodadas_vencidas, pontos_quimicos, jogadas, erros)
                          VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    foreach (dmmJogadores($pdo, $m['id']) as $j) {
        $a = (int)$j['assento']; $uid = (int)$j['usuario_id'];
        $ins->execute([$uid, $m['id'], $m['sala_id'], $m['sala_rodada'], count($p['placar']), $venc === $a ? 1 : 0, $completa ? 1 : 0,
                       $p['placar'][$a] ?? 0, $p['quimicos'][$a] ?? 0, (int)($cont[$uid]['jogou'] ?? 0), (int)($cont[$uid]['errou'] ?? 0)]);
    }
    $pdo->prepare('UPDATE domino_mesas SET gravada = 1 WHERE id = ?')->execute([$m['id']]);
}
/* depois de uma jogada que fecha a rodada: registra e, se a partida acabou, grava */
function dmmDepoisDoLance(PDO $pdo, array &$m, array $campos = []): void {
    $campos += ['rodada' => $m['rodada'], 'vez_desde_ms' => dmAgoraMs()];
    if ($m['rodada']['fim']) {
        dmRegistrarRodada($m['partida'], $m['rodada']);
        $campos['partida'] = $m['partida'];
        if ($m['partida']['vencedor'] !== null) { $campos['estado'] = 'fim'; dmmSalvar($pdo, $m, $campos); $m['estado'] = 'fim'; dmmGravar($pdo, $m); return; }
    }
    dmmSalvar($pdo, $m, $campos);
}
/* o computador joga pela pessoa que saiu ou sumiu (melhor peça, ou passa) */
function dmmAutoJogar(PDO $pdo, array &$m, int $assento, ?int $uid): void {
    $r = &$m['rodada'];
    $esc = dmEscolherJogada($r, $assento);
    if ($esc) { dmJogar($r, $assento, $esc['id'], $esc['lado']); dmmLance($pdo, $m, $uid, $assento, 'auto', $esc['id']); }
    else { dmPassar($r, $assento); dmmLance($pdo, $m, $uid, $assento, 'auto'); }
    unset($r);
    dmmDepoisDoLance($pdo, $m);
}
/* função do composto que estava em jogo num encaixe (para as dificuldades por função) */
/* o composto que o estudante precisou classificar no lance: a fórmula da peça (ponta de função ou mesa vazia) ou a da ponta */
function dmmCompostoEmJogo(int $peca, ?array $ponta): string {
    return $ponta && $ponta['tipo'] === 'formula' ? $ponta['valor'] : DM_PECAS[$peca][1];
}
function dmmFuncaoEmJogo(int $peca, ?array $ponta): string {
    if (!$ponta) return dmFuncaoDe(DM_PECAS[$peca][1]);
    return $ponta['tipo'] === 'funcao' ? $ponta['valor'] : dmFuncaoDe($ponta['valor']);
}
/* fecha a mesa por fora (o professor encerrou a rodada da sala) */
function dmmEncerrar(PDO $pdo, array $m): void {
    if ($m['estado'] === 'fim') return;
    if ($m['estado'] === 'espera' || !$m['partida']) { dmmSalvar($pdo, $m, ['estado' => 'fim']); return; }
    dmmSalvar($pdo, $m, ['estado' => 'fim']);
    dmmGravar($pdo, $m, false);
}
function dmmComTrava(PDO $pdo, $codigo, callable $fn) {
    $pdo->beginTransaction();
    try { $m = dmmMesa($pdo, $codigo, true); $r = $fn($m); $pdo->commit(); return $r; }
    catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
}

