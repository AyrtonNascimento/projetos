/* OxiNomes · grava a tabela de cartas usada pelo servidor (sala ao vivo) a partir de js/cartas.js. Uso: node scripts/gerar-servidor.mjs
   Rodar de novo sempre que o baralho mudar; scripts/testes.mjs confere se está em dia. */
import fs from "node:fs"; import { fileURLToPath } from "node:url"; import { BARALHO, FUNCOES7, func } from "../js/cartas.js";
const p = v => v === null ? "null" : typeof v === "number" ? v : `'${v}'`;
export const php = () => `<?php
/* GERADO por nomenclaturasoxigenadas/scripts/gerar-servidor.mjs a partir de nomenclaturasoxigenadas/js/cartas.js. Não editar à mão.
   número da carta => [tipo, valor do número, cor, função] */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_oxinomes_cartas.php') { http_response_code(404); exit; }
const OC_ESTR = 'CN';
const OC_FUNCOES = [${Object.keys(FUNCOES7).map(p).join(", ")}];
const OC_CARTAS = [
${BARALHO.map(c => `    ${c.id} => ['${c.tipo}', ${p(c.tipo === "num" ? c.valor : null)}, ${p(c.cor)}, ${p(func(c))}],`).join("\n")}
];
`;
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(new URL("../../api/_oxinomes_cartas.php", import.meta.url), php()); console.log(BARALHO.length + " cartas gravadas em api/_oxinomes_cartas.php"); }
