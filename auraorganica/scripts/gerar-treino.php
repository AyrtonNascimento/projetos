<?php
/*
 * Aura Orgânica · gera dados/treino.json para o "Treino sem internet".
 * Uso (da pasta projetos):  php auraorganica/scripts/gerar-treino.php
 * Lê o banco do servidor (api/_aura_questoes.php) e grava as questões COM gabarito e resolução,
 * porque sem internet a correção acontece no aparelho. Decisão do coordenador (26/12/2026):
 * o treino offline não soma Aura, não entra no ranking e não vai para a análise da pesquisa;
 * o jogo que vale pontos e as salas continuam corrigidos só no servidor.
 * Rode de novo sempre que o banco mudar (o teste testes/treino.test.mjs avisa quando ficou diferente).
 */
require __DIR__ . '/../../api/_aura_questoes.php';
$todas = auraQuestoes();
$out = [];
foreach ($todas as $i => $q) {
    $out[] = [
        'id' => $i, 'q' => $q['q'], 'a' => $q['a'], 'img' => $q['img'] ?? '', 'alt' => $q['alt'] ?? '',
        'tema' => $q['t'], 'nivel' => auraNivel($i), 'pontos' => auraPontos($i), 'c' => $q['c'],
        'res' => auraResolucao($i), 'mol' => auraMolPublicas($i, false), 'mol_todas' => auraMolPublicas($i, true),
    ];
}
$json = json_encode(['gerado' => 'scripts/gerar-treino.php', 'questoes' => $out], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
file_put_contents(__DIR__ . '/../dados/treino.json', $json . "\n");
echo count($out) . " questões gravadas em dados/treino.json\n";
