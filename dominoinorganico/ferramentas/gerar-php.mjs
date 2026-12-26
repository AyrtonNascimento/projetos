/* Dominó Inorgânico · gera api/_domino_dados.php a partir de js/dados.js (peças, funções, compostos e Z).
   O servidor confere as jogadas com estes dados; rode depois de mudar dados.js:
     node dominoinorganico/ferramentas/gerar-php.mjs
   O teste (testes/testar.mjs) avisa se o arquivo do servidor ficou diferente. */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readFileSync } from "node:fs";

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, "..");
const V = (readFileSync(join(RAIZ, "js/app.js"), "utf8").match(/motor\.js\?v=(\w+)/) || [])[1];
const D = await import(`../js/dados.js?v=${V}`);

export function gerarPhp() {
  const q = s => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
  const L = [];
  L.push("<?php", "/* GERADO por dominoinorganico/ferramentas/gerar-php.mjs a partir de dominoinorganico/js/dados.js: não edite à mão. */", "");
  L.push("const DM_FUNCOES = [" + Object.entries(D.FUNCOES).map(([k, f]) => `${q(k)} => ${q(f.nome)}`).join(", ") + "];");
  L.push("const DM_PECAS = [ // id => [rótulo da função, fórmula]");
  for (const p of D.PECAS) L.push(`    ${p.id} => [${q(p.rotulo)}, ${q(p.formula)}],`);
  L.push("];");
  L.push("const DM_COMPOSTOS = [ // fórmula => [função, nome, por quê]");
  for (const [f, c] of Object.entries(D.COMPOSTOS)) L.push(`    ${q(f)} => [${q(c.funcao)}, ${q(c.nome)}, ${q(c.porque)}],`);
  L.push("];");
  L.push("const DM_Z = [" + Object.entries(D.ELEMENTOS).map(([s, e]) => `${q(s)} => ${e.z}`).join(", ") + "];");
  return L.join("\n") + "\n";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(RAIZ, "..", "api", "_domino_dados.php"), gerarPhp());
  console.log("api/_domino_dados.php gerado.");
}
