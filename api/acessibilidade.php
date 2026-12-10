<?php
/* Preferências de acessibilidade do aluno logado.
   POST {necessidades:[...], ajustes:[...], pcd:[...], pcd_consentimento:bool}
   O aluno pode mudar a qualquer momento (botão ♿ nos jogos). Apagar o tipo de deficiência = mandar pcd vazio. */
require __DIR__ . '/_base.php';
exigirMetodo('POST');
$u = exigirLogin();
$d = entradaJson(5000);
$a = acessibilidadeDe($d);
// se o aluno não mexeu na parte de deficiência, ela fica como estava
if (!array_key_exists('pcd', $d)) {
    unset($a['pcd'], $a['pcd_consentimento']);
}
$sets = implode(', ', array_map(fn($k) => "$k = ?", array_keys($a)));
db()->prepare("UPDATE usuarios SET $sets WHERE id = ?")->execute([...array_values($a), $u['id']]);
ok(['usuario' => usuarioAtual()]);
