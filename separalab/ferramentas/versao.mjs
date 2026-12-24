// Carimba a MESMA versão em todos os imports locais do SeparaLab (js/*.js),
// no roteador e no index.html. Assim o celular nunca mistura arquivo novo com antigo.
// Uso (na pasta separalab):  node ferramentas/versao.mjs            -> carimbo de hoje + letra
//                            node ferramentas/versao.mjs 20261224c  -> carimbo escolhido
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const d = new Date(), hoje = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
const V = process.argv[2] || hoje + String.fromCharCode(97 + Math.floor((d.getHours() * 60 + d.getMinutes()) / 56));
let n = 0;
const troca = (s, re, f) => s.replace(re, (...a) => (n++, f(...a)));
for (const f of readdirSync(join(raiz, "js")).filter(x => x.endsWith(".js"))) {
  const p = join(raiz, "js", f); let s = readFileSync(p, "utf8"); const antes = s;
  // "./nome.js" ou "./nome.js?v=..." (import estático, export from e import())
  s = troca(s, /(["'`])\.\/([A-Za-z0-9_-]+\.js)(\?v=[0-9A-Za-z]+)?\1/g, (_, q, nome) => `${q}./${nome}?v=${V}${q}`);
  // roteador: import(`./${...}.js?v=...`)
  s = troca(s, /(\.\/\$\{[^}]+\}\.js)\?v=[0-9A-Za-z]+/g, (_, a) => `${a}?v=${V}`);
  if (s !== antes) writeFileSync(p, s);
}
const ip = join(raiz, "index.html"); let h = readFileSync(ip, "utf8");
h = troca(h, /(js\/app\.js|css\/separalab\.css)\?v=[0-9A-Za-z]+/g, (_, a) => `${a}?v=${V}`);
writeFileSync(ip, h);
console.log(`versão ${V}: ${n} referências carimbadas`);
