<?php
/*
 * Resposta rápida das salas ao vivo, SEM abrir o banco de dados.
 * Motivo: a hospedagem limita quantas conexões ao MySQL o site abre por hora (erro 1226). Nas salas,
 * cada aluno pergunta "mudou algo?" a cada 2,5 s; quase sempre a resposta é "não".
 * Como funciona:
 *   • o estado completo (vindo do banco) anota num arquivo temporário a versão da sala (srAnotar);
 *   • toda gravação na sala invalida o arquivo (srInvalidar) → a próxima pergunta vai ao banco e todos veem a mudança;
 *   • enquanto a versão do arquivo for a mesma que o aluno já tem, srTentar responde "não mudou" sem banco,
 *     mas cada aluno ainda passa pelo banco pelo menos a cada $janela segundos (confere login, sala excluída, presença).
 */

function srCod(string $cod): string { return substr(strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $cod)), 0, 12); }
function srArq(string $jogo, string $cod): string { return sys_get_temp_dir() . '/geptec_sr_' . $jogo . '_' . srCod($cod) . '.json'; }
function srLer(string $jogo, string $cod): array {
    $t = @file_get_contents(srArq($jogo, $cod));
    $j = $t ? json_decode($t, true) : null;
    return is_array($j) ? $j : [];
}
/* chamar em toda gravação que muda a versão da sala */
function srInvalidar(string $jogo, string $cod): void {
    @file_put_contents(srArq($jogo, $cod), json_encode(['inval' => microtime(true)]), LOCK_EX);
}
/* chamar no "estado" que leu o banco: $inicio = microtime(true) do começo da requisição */
function srAnotar(string $jogo, string $cod, int $versao, float $inicio, int $hostId = 0, int $fimMs = 0): void {
    $_SESSION['sr'][$jogo . srCod($cod)] = time();
    $c = srLer($jogo, $cod);
    // alguém gravou enquanto este pedido lia (ou há menos de 3 s, talvez numa transação ainda aberta): não anota versão velha
    if (isset($c['inval']) && ($c['inval'] >= $inicio - 3 || microtime(true) - $c['inval'] < 3)) return;
    @file_put_contents(srArq($jogo, $cod), json_encode(['v' => $versao, 'h' => $hostId, 'fim' => $fimMs]), LOCK_EX);
}
/* no topo da API, antes de exigirLogin(): responde "não mudou" sem banco quando der */
function srTentar(string $jogo, int $janela = 15, bool $hostVaiAoBanco = false): void {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET' || ($_GET['acao'] ?? '') !== 'estado') return;
    $cod = (string)($_GET['codigo'] ?? ''); $v = (int)($_GET['v'] ?? 0);
    if ($v <= 0 || srCod($cod) === '') return;
    $c = srLer($jogo, $cod);
    if (!isset($c['v']) || (int)$c['v'] !== $v) return;
    $agora = (int)round(microtime(true) * 1000);
    if (!empty($c['fim']) && $agora >= (int)$c['fim']) return;   // tempo da atividade acabou: o banco encerra
    iniciarSessao();
    $uid = (int)($_SESSION['uid'] ?? 0);
    if (!$uid) return;
    if ($hostVaiAoBanco && $uid === (int)($c['h'] ?? 0)) return;
    if (time() - (int)($_SESSION['sr'][$jogo . srCod($cod)] ?? 0) > $janela) return;
    session_write_close();
    header('Cache-Control: no-store');
    ok(['mudou' => false, 'agora_ms' => $agora]);
}
