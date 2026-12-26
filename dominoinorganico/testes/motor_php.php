<?php
/* Dominó Inorgânico · repete no motor PHP do servidor os lances que testar.mjs gerou no motor JS e devolve o estado após cada um.
   Uso (o testar.mjs chama sozinho quando acha o PHP): php motor_php.php < casos.json */
require __DIR__ . '/../../api/_domino.php';
$casos = json_decode(stream_get_contents(STDIN), true);
$saida = [];
foreach ($casos as $c) {
    $p = dmNovaPartida($c['cfg'], $c['inicio']);
    $r = dmNovaRodada($c['cfg'], $c['ordem'], $c['inicio']);
    $passos = [];
    foreach ($c['lances'] as $l) {
        if ($l['tipo'] === 'jogar') $res = dmJogar($r, $l['j'], $l['id'], $l['lado']);
        elseif ($l['tipo'] === 'passar') $res = dmPassar($r, $l['j']);
        else { $res = ['auto' => dmEscolherJogada($r, $l['j'])]; }
        $passos[] = ['res' => $res, 'vez' => $r['vez'], 'mesa' => array_map(fn($m) => [$m['id'], $m['lados'][0]['valor'], $m['lados'][1]['valor']], $r['mesa']),
                     'validas' => $r['fim'] ? [] : dmJogadasValidas($r), 'fim' => $r['fim']];
    }
    $saida[] = ['passos' => $passos, 'resultado' => dmResultado($r), 'partida' => $r['fim'] ? (function () use ($p, $r) { dmRegistrarRodada($p, $r); return $p; })() : null];
}
echo json_encode($saida, JSON_UNESCAPED_UNICODE);
