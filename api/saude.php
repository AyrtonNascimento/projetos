<?php
/*
 * Saúde da API: quantas conexões ao MySQL foram abertas por hora (a hospedagem limita as NOVAS: erro 1226).
 * Só números, sem dados de pessoas nem do banco. Lê um arquivo temporário: funciona mesmo com o banco fora do ar.
 *   GET → { horas: { "2026-12-16 07h": { novas, reusadas, recusadas } }, quem: { "labquim.php": n }, ultimo_limite }
 */
require __DIR__ . '/_base.php';
$j = json_decode((string)@file_get_contents(cacheArq('conexoes')), true) ?: [];
ok(['agora' => gmdate('Y-m-d H:i:s', time() - 10800), 'horas' => (object)($j['horas'] ?? []), 'quem' => (object)($j['quem'] ?? []), 'ultimo_limite' => $j['ultimo_limite'] ?? null]);
