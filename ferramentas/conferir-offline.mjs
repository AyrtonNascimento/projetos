// Confere se o sw.js de um jogo guarda tudo o que as páginas precisam para abrir sem internet.
// Uso (da pasta projetos):  node ferramentas/conferir-offline.mjs dominoinorganico
//                            node ferramentas/conferir-offline.mjs vidrariasequipamentos
// Segue, a partir das páginas .html da lista do sw.js, os <script src>, as folhas de estilo, o importmap,
// os import ... from "..." e os import("...") com texto fixo, e aponta o que ficou fora da lista ou não existe.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const pasta = process.argv[2];
if (!pasta) { console.error("Diga a pasta do jogo, por exemplo: node ferramentas/conferir-offline.mjs dominoinorganico"); process.exit(2); }
const BASE = `http://site/${pasta}/`;
const ler = u => { const p = join(RAIZ, decodeURIComponent(new URL(u).pathname.slice(1))); return existsSync(p) ? readFileSync(p, "utf8") : null; };

// 1. a lista do sw.js (roda o arquivo num cercado e lê ARQUIVOS)
const reg = readFileSync(join(RAIZ, pasta, "js", "offline.js"), "utf8").match(/sw\.js\?v=(\w+)|const V = "(\w+)"/);
const V = reg[1] || reg[2];
const ctx = { self: { location: { href: BASE + "sw.js?v=" + V }, addEventListener() {} }, URL, Response: class {}, console };
const lista = vm.runInNewContext(readFileSync(join(RAIZ, pasta, "sw.js"), "utf8") + "\n;ARQUIVOS", ctx);
const guardados = new Set(lista.map(a => new URL(a, BASE).href));

// 2. seguir as dependências a partir das páginas
const precisa = new Map();   // url → quem pediu
const fila = [];
const pedir = (u, de) => { u = u.split("#")[0]; if (!u.startsWith("http://site/") || precisa.has(u)) return; precisa.set(u, de); fila.push(u); };
for (const a of lista) if (/\.html$|\/$/.test(new URL(a, BASE).pathname)) pedir(new URL(a, BASE).href.replace(/\/$/, "/index.html"), "sw.js");
// os módulos da lista também (o roteador abre alguns com import(`./${nome}.js`), que não dá para seguir)
for (const a of lista) if (/\.js$/.test(new URL(a, BASE).pathname)) pedir(new URL(a, BASE).href, "sw.js");

let mapa = {}, mapaUrl = {};
while (fila.length) {
  const u = fila.shift(), t = ler(u);
  if (t == null) continue;
  const caminho = new URL(u).pathname;
  if (caminho.endsWith(".html")) {
    const im = t.match(/<script type="importmap">([\s\S]*?)<\/script>/);
    if (im) for (const [k, v] of Object.entries(JSON.parse(im[1]).imports || {})) { mapa[k] = new URL(v, u).href; if (/^[./]/.test(k)) mapaUrl[new URL(k, u).href] = new URL(v, u).href; } // chave em forma de endereço vale para o endereço já resolvido, como no navegador
    for (const m of t.matchAll(/<script[^>]*\ssrc="([^"$]+)"/g)) pedir(new URL(m[1], u).href, caminho);
    for (const m of t.matchAll(/<link[^>]*rel="(?:stylesheet|manifest)"[^>]*href="([^"$]+)"|<link[^>]*href="([^"$]+)"[^>]*rel="stylesheet"/g)) pedir(new URL(m[1] || m[2], u).href, caminho);
    for (const m of t.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) seguirJs(m[1], u, caminho);
  } else if (caminho.endsWith(".js")) seguirJs(t, u, caminho);
}
function seguirJs(t, u, de) {
  const alvos = [...t.matchAll(/(?:^|[\s;}])import\s+(?:[\w*{}\s,]+\s+from\s+)?["']([^"']+)["']/g), ...t.matchAll(/\bfrom\s+["']([^"']+)["']/g), ...t.matchAll(/\bimport\(\s*["']([^"'$]+)["']\s*\)/g),
    ...t.matchAll(/new URL\(\s*["']([^"'$]+\.js[^"']*)["']\s*,\s*import\.meta\.url\s*\)/g)].map(m => m[1]);
  for (const a of alvos) {
    if (/^https?:/.test(a)) continue;
    const r = /^[./]/.test(a) ? new URL(a, u).href : null, alvo = mapa[a] || (r && (mapaUrl[r] || r));
    if (alvo) pedir(alvo, de);
  }
}

// 3. todo arquivo .js da pasta js/ do jogo precisa estar na lista (o roteador abre alguns só pelo nome)
const naLista = new Set([...guardados].map(u => new URL(u).pathname));
const varrer = d => readdirSync(join(RAIZ, pasta, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? varrer(d + "/" + e.name) : e.name.endsWith(".js") ? [d + "/" + e.name] : []);
for (const f of varrer("js")) if (!naLista.has(`/${pasta}/${f}`)) precisa.set(new URL(f, BASE).href, "pasta js/");

// 3. resultado
// o sw.js que procura a cópia pelo caminho (sem o ?v=) avisa com "conferir-offline: pelo caminho"
const peloCaminho = /conferir-offline: pelo caminho/.test(readFileSync(join(RAIZ, pasta, "sw.js"), "utf8"));
const tem = u => guardados.has(u) || (peloCaminho && naLista.has(new URL(u).pathname));
const faltam = [...precisa].filter(([u]) => !tem(u) && !u.endsWith(".html"));
const somem = [...guardados].filter(u => u.startsWith("http://site/") && !new URL(u).pathname.endsWith("/") && ler(u.split("?")[0]) == null);
for (const [u, de] of faltam) console.log(`❌ fora da lista do sw.js: ${u.replace("http://site/", "")}   (pedido por ${de})`);
for (const u of somem) console.log(`❌ na lista, mas o arquivo não existe: ${u.replace("http://site/", "")}`);
console.log(faltam.length || somem.length ? `\n${faltam.length + somem.length} problema(s) em ${pasta}.` : `✅ ${pasta}: as ${precisa.size} dependências das páginas estão guardadas pelo sw.js (${guardados.size} arquivos na lista).`);
process.exit(faltam.length || somem.length ? 1 : 0);
