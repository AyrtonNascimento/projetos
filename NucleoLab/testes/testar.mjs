/* =========================================================
   NÚCLEO LAB · testes automáticos. Rode antes de publicar:
     node NucleoLab/testes/testar.mjs
   Confere a física dos simuladores, o conteúdo das trilhas e do glossário, o banco de questões
   e os carimbos de versão (?v=). Termina com código 1 se algum teste falhar.
   ========================================================= */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, ".."), JS = join(RAIZ, "js");
const F = await import("../js/fisica.js");
const { TRILHAS, GLOSSARIO, CATEGORIAS } = await import("../js/conteudo.js");
const BANCO = JSON.parse(readFileSync(join(RAIZ, "..", "api", "dados", "nucleo_questoes.json"), "utf8"));
const ler = f => readFileSync(join(JS, f), "utf8");

let ok = 0, falhas = 0;
function teste(nome, cond, detalhe = "") {
  if (cond) ok++; else { falhas++; console.log(`✗ ${nome}${detalhe ? ` — ${detalhe}` : ""}`); }
}
const perto = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

/* ---------- física ---------- */
const d = F.decaimento(1000, 10, 10);
teste("meia-vida: depois de 1 meia-vida resta a metade", perto(d.N, 500), `N = ${d.N}`);
teste("meia-vida: depois de 3 meias-vidas resta 1/8", perto(F.decaimento(800, 6, 18).N, 100));
teste("regime: k = 1 é crítico", F.regime(1) === "crit");
teste("regime: k = 0,9 é subcrítico e 1,1 supercrítico", F.regime(0.9) === "sub" && F.regime(1.1) === "super");
teste("fissão: sem moderador não há cadeia (k < 1)", F.fatorK({ moderador: false }) < 1);
teste("fissão: barras inseridas baixam o k", F.fatorK({ insercao: 80 }) < F.fatorK({ insercao: 0 }));
teste("fusão: a reatividade cresce de 10 para 60 keV", F.reatividade(60) > F.reatividade(10));
const fu = F.fusao({ TkeV: 15, n: 1e20, tau: 3 });
teste("fusão: n·T·τ = 1e20 × 15 × 3 passa da meta de Lawson", fu.ignicao && perto(fu.triplo, 4.5e21));
teste("fusão: 15 keV ≈ 174 milhões de K", Math.round(fu.TK / 1e6) === 174, `${fu.TK}`);
teste("energia: 17,6 MeV = 2,82 × 10⁻¹² J", perto(F.energiaReacoes(1, 17.6).J, 17.6 * F.MEV_J));
const u = F.usina({ potenciaMW: 1000, eficiencia: 33, horas: 24, perdas: 5, consumoCasa: 150, consumoPessoa: 50 });
teste("usina: devolve números finitos", Object.values(u).every(v => typeof v !== "number" || Number.isFinite(v)));

/* ---------- conteúdo ---------- */
const BNCC_EM = new Set(["101", "102", "103", "104", "105", "106", "201", "202", "203", "204", "205", "206", "207", "208", "209",
  "301", "302", "303", "304", "305", "306", "307", "308", "309", "310"].map(n => "EM13CNT" + n));
teste("são 8 trilhas, numeradas de 1 a 8", TRILHAS.length === 8 && TRILHAS.every((t, i) => t.n === i + 1));
for (const t of TRILHAS) {
  teste(`trilha ${t.n}: tem texto simples e conceito`, !!t.simples && !!t.conceito);
  teste(`trilha ${t.n}: tem 2 ou mais objetivos`, Array.isArray(t.objetivos) && t.objetivos.length >= 2);
  teste(`trilha ${t.n}: os códigos da BNCC existem`, (t.bncc || []).length > 0 && t.bncc.every(c => BNCC_EM.has(c)), (t.bncc || []).join(", "));
  teste(`trilha ${t.n}: tem referências`, Array.isArray(t.referencias) && t.referencias.length > 0);
}
const idsGlos = GLOSSARIO.map(g => g.id);
teste("glossário: ids sem repetição", new Set(idsGlos).size === idsGlos.length);
for (const g of GLOSSARIO) teste(`glossário "${g.id}": tem simples, técnico, exemplo e glosa, numa categoria válida`,
  !!g.simples && !!g.tecnico && !!g.exemplo && !!g.glosa && CATEGORIAS[g.cat] !== undefined);
// as ligações das trilhas apontam para algo que existe
const labs = [...ler("laboratorios.js").matchAll(/\{ id: "([a-z]+)", slug:/g)].map(m => m[1]);
const cenas = [...ler("xr.js").matchAll(/id: "([a-z-]+)"/g)].map(m => m[1]);
for (const t of TRILHAS) for (const [href] of t.ligacoes || []) {
  const [, rota, id] = href.match(/^#\/([a-z]+)\/?([a-z0-9-]*)$/) || [];
  const existe = rota === "glossario" ? idsGlos.includes(id) : rota === "laboratorios" ? labs.includes(id) : rota === "xr" ? cenas.includes(id) : false;
  teste(`trilha ${t.n}: a ligação ${href} existe`, existe);
}

/* ---------- banco de questões ---------- */
const Q = BANCO.questoes, ids = Q.map(q => q.id);
teste("banco: ids sem repetição", new Set(ids).size === ids.length);
const TIPOS = ["multipla", "vf", "associacao", "ordenacao", "discursiva", "grafico", "enem"];
for (const q of Q) {
  const n = `questão ${q.id}`;
  teste(`${n}: tipo, trilha e enunciado válidos`, TIPOS.includes(q.tipo) && q.trilha >= 1 && q.trilha <= 8 && !!q.enunciado);
  const bncc = (String(q.competencia || "").match(/EM13CNT\d{3}/g) || []);
  teste(`${n}: o código da BNCC existe`, bncc.every(c => BNCC_EM.has(c)), q.competencia);
  if (["multipla", "grafico", "enem"].includes(q.tipo)) {
    const ks = q.alternativas.map(a => a.k);
    teste(`${n}: o gabarito é uma das alternativas`, ks.includes(q.gabarito));
    teste(`${n}: alternativas sem letra repetida`, new Set(ks).size === ks.length);
    teste(`${n}: cada distrator comenta uma alternativa errada`, Object.keys(q.distratores || {}).every(k => ks.includes(k) && k !== q.gabarito));
  }
  if (q.tipo === "grafico") teste(`${n}: o gráfico tem 2 ou mais pontos e os eixos`, q.grafico && q.grafico.pontos.length >= 2 && !!q.grafico.eixoX && !!q.grafico.eixoY);
  if (q.tipo === "vf") teste(`${n}: cada afirmativa tem V ou F no gabarito`, q.afirmativas.every(a => typeof q.gabarito[a.k] === "boolean"));
  if (q.tipo === "associacao") { const b = q.colunaB.map(x => x.k); teste(`${n}: cada item da coluna I tem uma letra válida`, q.colunaA.every(a => b.includes(q.gabarito[a.k]))); }
  if (q.tipo === "ordenacao") teste(`${n}: o gabarito usa cada item uma vez`, [...q.gabarito].sort().join() === q.itens.map(i => i.k).sort().join());
  if (q.tipo === "discursiva") teste(`${n}: tem a resposta esperada para o professor`, !!q.esperado);
  if (q.tipo !== "discursiva") teste(`${n}: tem justificativa`, !!q.justificativa);
}
for (const a of BANCO.avaliacoes || []) teste(`avaliação "${a.id}": as questões existem`, a.questoes.every(it => ids.includes(it.q)));

/* ---------- carimbos de versão (?v=) ---------- */
const V = (ler("app.js").match(/const V = "([^"]+)"/) || [])[1];
const index = readFileSync(join(RAIZ, "index.html"), "utf8");
teste("index.html carrega o app.js com o mesmo carimbo do app", index.includes(`js/app.js?v=${V}`), `V = ${V}`);
// um mesmo módulo, importado por vários arquivos, precisa ter o mesmo ?v em todos
const carimbos = {};
for (const f of readdirSync(JS).filter(f => f.endsWith(".js"))) for (const m of ler(f).matchAll(/from "\.\/([a-z0-9]+\.js)\?v=([^"]+)"/g)) (carimbos[m[1]] ||= new Set()).add(m[2]);
for (const [mod, vs] of Object.entries(carimbos)) teste(`${mod}: o mesmo carimbo em todos os imports`, vs.size === 1, [...vs].join(" ≠ "));

console.log(`\n${falhas ? "❌" : "✅"} ${ok} teste(s) passaram${falhas ? `, ${falhas} falharam. Não publique.` : "."}`);
process.exit(falhas ? 1 : 0);
