/* Ludo das Ligações Químicas · gera api/_ludo_cartas.php, o baralho que a sala entre amigos usa para corrigir as cartas no servidor.
   Cada carta: id => [parte, cor da Parte 3 (ou null), categoria, quantas alternativas]. A alternativa 0 de cartas.js (c.alt) é a certa.
   Rodar de novo sempre que as cartas mudarem: node scripts/gerar-servidor.mjs */
import fs from "node:fs"; import { fileURLToPath } from "node:url";
import { CARTAS, CATEGORIAS } from "../js/cartas.js";
const q = v => v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : `'${String(v).replace(/[\\']/g, "\\$&")}'`;
CARTAS.forEach(c => { if (c.alt[0] !== c.certa) throw new Error("A primeira alternativa da carta " + c.id + " não é a certa."); });
const linhas = CARTAS.map(c => `  ${q(c.id)} => [${c.parte}, ${q(c.cor)}, ${c.cat}, ${c.alt.length}],`);
const cats = Object.entries(CATEGORIAS).map(([k, v]) => `${k} => [${v.acerto}, ${typeof v.erro === "number" ? v.erro : q(v.erro)}]`).join(", ");
const php = `<?php
/* Gerado por ludodasligacoesquimicas/scripts/gerar-servidor.mjs a partir de js/cartas.js. Não editar à mão. */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_ludo_cartas.php') { http_response_code(404); exit; }
/* id => [parte, cor (Parte 3), categoria, alternativas]; a alternativa 0 é a certa */
const LD_CARTAS = [
${linhas.join("\n")}
];
/* categoria => [casas ao acertar, ao errar: 0 fica, -1 volta uma, 'rodada' fica uma rodada sem jogar] */
const LD_CATEGORIAS = [${cats}];
`;
fs.writeFileSync(fileURLToPath(new URL("../../api/_ludo_cartas.php", import.meta.url)), php);
console.log(`${CARTAS.length} cartas gravadas em api/_ludo_cartas.php.`);
