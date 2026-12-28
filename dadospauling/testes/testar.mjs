/* =========================================================
   Dados Pauling · testes automáticos. Rode antes de publicar:
     node dadospauling/testes/testar.mjs
   Lê o código do jogo (index.html) sem abrir o navegador e confere: a tabela dos 118 elementos,
   a ordem das setas do Diagrama de Pauling, as faces dos seis dados, as exceções do cartão,
   a correção das 5 questões do capítulo, a leitura das respostas digitadas,
   os carimbos de versão (?v=) e as etapas do caderno do professor.
   Termina com código 1 se algum teste falhar.
   ========================================================= */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = f => readFileSync(join(RAIZ, f), "utf8");
const existe = f => existsSync(join(RAIZ, f));

let ok = 0, falhas = 0;
function teste(nome, cond, detalhe = "") {
  if (cond) ok++; else { falhas++; console.log(`✗ ${nome}${detalhe ? ` — ${detalhe}` : ""}`); }
}

/* ---------- trechos do jogo, recortados entre marcas do próprio código ---------- */
const JOGO = ler("index.html");
function trecho(inicio, fim) {
  const a = JOGO.indexOf(inicio), b = JOGO.indexOf(fim, a + 1);
  if (a < 0 || b < 0) throw new Error(`marca não encontrada no index.html: "${a < 0 ? inicio : fim}"`);
  return JOGO.slice(a, b);
}
const FACES = new Function(`${trecho("const DADOS_FACES = {", "function rotuloFace")} return DADOS_FACES;`)();
const codigo = [
  trecho("const SHELL_INFO", "// 2. APPLICATION STATE"),
  trecho("const EXCECOES_REAIS", "function filterPeriodicElements"),
  trecho("const CHAPTER_EXERCISES", "function renderChapterExercises")
].join("\n");
const J = new Function(`${codigo}
  return { SHELL_INFO, SUBLEVEL_META, PAULING_ORDER, ELEMENTS_DATA, EXCECOES_REAIS, CHAPTER_EXERCISES,
           getPaulingConfigForZ, getAccumulatedConfigUpToTerm, termosDaResposta, temDistribuicao, semDistribuicao };`)();

/* ---------- os 118 elementos ---------- */
const E = J.ELEMENTS_DATA;
teste("elementos: são 118", E.length === 118, `${E.length}`);
teste("elementos: Z de 1 a 118, em ordem", E.every((e, i) => e.z === i + 1));
teste("elementos: símbolos sem repetição", new Set(E.map(e => e.sym)).size === E.length);
teste("elementos: todos com nome", E.every(e => String(e.name || "").trim()));

/* ---------- a ordem das setas ---------- */
const P = J.PAULING_ORDER, L = { s: 0, p: 1, d: 2, f: 3 };
teste("setas: 19 subníveis no diagrama", P.length === 19, `${P.length}`);
teste("setas: ordem n + l e, no empate, o menor n primeiro", P.every((x, i) => !i ||
  (x.n + L[x.sub] > P[i - 1].n + L[P[i - 1].sub]) ||
  (x.n + L[x.sub] === P[i - 1].n + L[P[i - 1].sub] && x.n > P[i - 1].n)));
teste("setas: cada subnível existe no seu nível", P.every(x => J.SHELL_INFO[x.n].sublevels.includes(x.sub)));
teste("setas: a capacidade é a do subnível (2, 6, 10, 14)", P.every(x => x.cap === J.SUBLEVEL_META[x.sub].maxE));
teste("setas: o diagrama todo comporta os 118 elétrons", P.reduce((s, x) => s + x.cap, 0) === 118);
for (let z = 1; z <= 118; z++) {
  const c = J.getPaulingConfigForZ(z);
  teste(`Z=${z}: a distribuição soma ${z} elétrons`, c.terms.reduce((s, t) => s + t.e, 0) === z);
}
const fe = J.getAccumulatedConfigUpToTerm(3, "d", 6);
teste("até 3d⁶ dá 26 elétrons, o ferro", fe && fe.totalE === 26 && fe.element && fe.element.sym === "Fe");

/* ---------- os seis dados ---------- */
const d1 = FACES[1], d2 = FACES[2], dP = FACES[4];
teste("Dado 01: 6 faces, com a face dupla 2/7", d1.length === 6 && d1.includes("2/7"));
teste("Dado 02: 6 faces (s, p, d, f e duas de escolha)", d2.length === 6 && ["s", "p", "d", "f"].every(s => d2.filter(x => x === s).length === 1) && d2.filter(x => x === "escolha").length === 2);
const dS = FACES[3], dD = FACES[5], dF = FACES[6];
teste("Dado 03 (s): 6 faces, de 1 a 2 elétrons", dS.length === 6 && dS.every(v => v >= 1 && v <= 2));
teste("Dado 05 (d): 6 faces, cobrem de 1 a 10", dD.length === 6 &&
  [...new Set(dD.flatMap(f => f.opts))].sort((a, b) => a - b).join() === "1,2,3,4,5,6,7,8,9,10");
teste("Dado 06 (f): 6 faces, cobrem de 1 a 14", dF.length === 6 &&
  dF.every(f => f.opts.every(v => v >= 1 && v <= 14)) && new Set(dF.flatMap(f => f.opts)).size === 14);
teste("Dado 04 (p): 6 faces, de 1 a 6", dP.join() === "1,2,3,4,5,6");
{ // o sorteio: todas as faces saem, perto de 1/6 cada
  const sortear = new Function("crypto", `${trecho("function sortearFace", "// Mostra o dado rolando")} return sortearFace;`)(globalThis.crypto), c = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 60000; i++) c[sortear()]++;
  teste("sorteio: as 6 faces com a mesma chance", c.every(x => Math.abs(x - 10000) < 600), c.join());
}

/* ---------- as exceções do cartão do elemento ---------- */
const NUCLEO = { "[Ar]": 18, "[Kr]": 36, "[Xe]": 54 };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", num = s => Number([...s].map(c => SUP.indexOf(c)).join(""));
for (const [z, txt] of Object.entries(J.EXCECOES_REAIS)) {
  const [nucleo, ...termos] = txt.split(" ");
  const soma = NUCLEO[nucleo] + termos.reduce((s, t) => s + num(t.slice(2)), 0);
  teste(`exceção Z=${z}: a distribuição real soma ${z} elétrons`, soma === Number(z), txt);
}

/* ---------- a leitura das respostas digitadas ---------- */
const lidos = r => J.termosDaResposta(r).join(" ");
teste("leitura: com expoentes", lidos("1s² 2s² 2p⁶") === "1s2 2s2 2p6");
teste("leitura: sem espaços", lidos("1s22s22p6") === "1s2 2s2 2p6");
teste("leitura: com ^ e maiúsculas", lidos("1S^2 2S^2") === "1s2 2s2");
teste("leitura: 3d10 sem espaço", lidos("3d104p5") === "3d10 4p5");
teste("conferência: distribuição exata", J.temDistribuicao("1s2 2s2 2p6 3s1", "1s2 2s2 2p6 3s1"));
teste("conferência: subnível a mais é recusado", !J.temDistribuicao("1s2 2s2 2p6 3s1 3p1", "1s2 2s2 2p6 3s1"));
teste("conferência: sem o começo é recusada", !J.temDistribuicao("2s2 2p6 3s1", "1s2 2s2 2p6 3s1"));
teste("conferência: ordem das camadas é recusada", !J.temDistribuicao("1s2 2s2 2p6 3s2 3p6 3d6 4s2", "1s2 2s2 2p6 3s2 3p6 4s2 3d6"));
teste("resto: o 4 de 4s não conta como número", !/4/.test(J.semDistribuicao("1s2 2s2 2p6 3s2 3p6 4s1")));

/* ---------- as 5 questões do capítulo ---------- */
const X = J.CHAPTER_EXERCISES;
teste("questões: são 5, com ids sem repetição", X.length === 5 && new Set(X.map(q => q.id)).size === 5);
for (const q of X) {
  teste(`${q.id}: tem enunciado, gabarito e comentário`, [q.prompt, q.expectedDisplay, q.commentary].every(t => String(t || "").trim()));
  teste(`${q.id}: aceita o próprio gabarito`, q.checkFn(q.expectedDisplay), q.expectedDisplay);
  teste(`${q.id}: recusa o gabarito com um erro (2s¹)`, !q.checkFn(q.expectedDisplay.replace(/2s²/g, "2s¹")));
  teste(`${q.id}: recusa resposta vazia`, !q.checkFn(""));
}
const q3 = X.find(q => q.id === "q3");
teste("q3: sem o número de níveis é recusada", q3 && !q3.checkFn("1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p5"));

/* ---------- carimbos de versão e arquivos ---------- */
for (const [, src] of JOGO.matchAll(/<script[^>]+src="([^"]+)"/g)) {
  if (/^https?:/.test(src)) continue;
  teste(`script ${src}: tem carimbo ?v=`, /\?v=/.test(src));
  teste(`script ${src}: o arquivo existe`, existe(src.split("?")[0]));
}

/* ---------- o caderno do professor ---------- */
const PAINEL = ler("editar.html");
const etapas = [...PAINEL.matchAll(/\{ n: (\d), [^}]*?(?:arquivo: "([^"]+)")?\s*\}/g)];
teste("painel: o mapa tem 8 etapas", etapas.length === 8, `${etapas.length}`);
for (const [, n, arq] of etapas) {
  if (!arq) continue;
  const f = arq.split("?")[0];
  teste(`etapa ${n}: ${f} existe`, existe(f));
  if (!existe(f)) continue;
  const h = ler(f);
  teste(`etapa ${n}: 9 partes no sumário`, (h.match(new RegExp(`<h3 id="e${n}-`, "g")) || []).length === 9);
  teste(`etapa ${n}: 3 exemplos`, (h.match(/class="pf-play"/g) || []).length === 3);
  teste(`etapa ${n}: nenhum exemplo vazio`, !h.includes("{{P"));
  teste(`etapa ${n}: 4 questões, cada uma com a certa`, (h.match(/class="pf-quiz"/g) || []).length === 4 &&
    (h.match(/data-certa/g) || []).length === 4);
  teste(`etapa ${n}: lista "Eu consigo…" com id próprio`, h.includes(`data-id="dadospauling-e${n}"`));
}

console.log(`\n${falhas ? "✗" : "✓"} Dados Pauling: ${ok} testes certos, ${falhas} com falha.`);
process.exit(falhas ? 1 : 0);
