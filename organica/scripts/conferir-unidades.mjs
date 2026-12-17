/* Confere o conteúdo das unidades contra o motor químico. Uso: node scripts/conferir-unidades.mjs
   Erros: estrutura inexistente, função que a molécula não tem, questão mal formada, nome que o motor não confirma, desafio que nenhuma estrutura conhecida resolve. */
import fs from "node:fs";
import * as OCL from "../lib/openchemlib.js";
import { UNIDADES, carregarUnidade } from "../js/conteudo/indice.js";
import { FUNCOES, funcoes } from "../js/estrutura.js";
import { nomear } from "../js/nomenclatura.js";
import { TEMAS } from "../js/conteudo/mundo.js";
import { INVESTIGACOES } from "../js/conteudo/investigacoes.js";
import { SERIES, TEMP, tempDe } from "../js/propriedades.js";
import { MECANISMOS, quadro } from "../js/mecanismo.js";
globalThis.location = { href: "http://localhost/organica/" }; // util.js, usado pelos ensaios, lê o endereço da página
const { LIQUIDOS, rede } = await import("../js/ensaios.js");
const ler = f => JSON.parse(fs.readFileSync(new URL(`../dados/${f}.json`, import.meta.url), "utf8")), D = ler("moleculas"), E = ler("estruturas");
const por = new Map([...E.estruturas, ...D.moleculas].map(m => [m.id, m])), usadas = new Set(), erros = [], olhar = [];
const BLOCOS = ["conceito", "dif", "tab", "props", "cards", "tempo", "serie", "mec", "nomes", "reps", "prever", "constr", "comparar", "perg", "sup", "medio", "valencia", "ligacoes", "carbonos", "cadeias", "hidrogenios", "montarNome", "prioridade", "ph", "bandas", "par3d", "resson", "mistura", "solub", "testar", "series", "regua", "rotulo", "proveta"], MEC = ["sn2", "sn1", "trans", "sear"], PH = ["acetico", "benzoico", "fenol", "etanotiol", "metilamina", "anilina"];
let onde = "", nQ = 0; const erro = t => erros.push(`${onde}: ${t}`);
const est = id => { const m = por.get(id); if (!m) erro(`estrutura "${id}" não existe`); else usadas.add(id); return m; };
const fs_ = m => new Set(funcoes(m.d2).map(f => f.f).filter(Boolean)), tem = (id, f) => { const m = est(id); if (m && f && !fs_(m).has(f)) erro(`${id} não tem a função ${f}`); return m; };
const pergunta = q => {
  nQ++; if (!q.ex || (q.t !== "achar" && !q.p)) erro("questão sem texto ou explicação");
  if (q.t === "achar") return tem(q.m, q.f);
  if (!Array.isArray(q.op) || q.op.length < 2 || new Set(q.op).size !== q.op.length) erro(`alternativas: ${q.p}`);
  if (q.t === "est") { q.op.forEach(est); olhar.push(`${onde} | ${q.p} → ${q.op.map(o => `${o} [${por.get(o) ? [...fs_(por.get(o))] : "?"}]`).join(" · ")}`); }
  if (q.m) { const m = est(q.m); if (m && /nome desta/i.test(q.p)) { const n = nomear(m.d2); if (![m.iupac, m.nome].some(x => x.toLowerCase() === q.op[0].toLowerCase()) || (n.ok && n.nome !== m.iupac)) erro(`nome de ${q.m}: "${q.op[0]}" ≠ "${m.iupac}"`); } }
};
const bloco = b => {
  if (!b || typeof b === "string") return; if (!BLOCOS.includes(b.b)) return erro(`bloco ${b.b}`);
  if (b.b === "sup" || b.b === "medio") return b.c.forEach(bloco);
  if (b.b === "conceito") { if (!FUNCOES[b.f]) erro(`função ${b.f}`); tem(b.ex, b.f); }
  if (b.b === "dif") b.l.forEach(([id, , f]) => tem(id, f));
  if (b.b === "cards") b.l.forEach(([, , id]) => id && est(id));
  if (b.b === "nomes") b.l.forEach(id => { const m = est(id); if (m && !nomear(m.d2).ok && !(b.passos || {})[id]) erro(`${id}: o motor não nomeia e faltam os passos`); });
  if (b.b === "reps") reps(b.l);
  if (b.b === "prever" || b.b === "comparar") b.l.forEach(id => { const m = est(id); if (!m || b.b === "comparar") return; const v = m[b.prop || "pe"] !== undefined ? m[b.prop || "pe"] : (TEMP[id] || [])[b.prop === "pf" ? 0 : 1]; if (typeof v !== "number") erro(`${id} sem temperatura`); });
  if (b.b === "serie") b.l.forEach(k => SERIES[k] || erro(`série ${k}`));
  if (b.b === "mec" && !MEC.includes(b.k)) erro(`mecanismo ${b.k}`);
  if (b.b === "ph" && b.l) b.l.forEach(k => PH.includes(k) || erro(`pKa ${k}`));
  if (b.b === "par3d") b.l.forEach(id => { const m = est(id); if (m && !m.d3) erro(`${id} sem 3D`); });
  if (b.b === "perg") pergunta(b.q);
  if (b.b === "testar" || b.b === "regua") b.l.forEach(id => { const m = est(id); if (m && (tempDe(m, "pe") === null || ((b.pf || b.b === "regua") && tempDe(m, "pf") === null))) erro(`${id} sem temperatura`); });
  if (b.b === "series") b.l.forEach(k => SERIES[k] || erro(`série ${k}`));
  if (b.b === "rotulo") b.l.forEach(([, p, id]) => { const m = est(id); if (!p || !m || !fs_(m).size) erro(`ingrediente ${id} sem função`); });
};
const reps = l => { const t = l.map(id => !!(est(id) || {}).d3); if (new Set(t).size > 1) erro(`visualizar mistura moléculas com e sem 3D: ${l}`); l.forEach(id => { if (!E.planas[id]) olhar.push(`${onde} | ${id} sem estrutural plana (a tela mostra as outras representações)`); }); };
/* desafios cuja resposta não está no catálogo: SMILES conferido com a biblioteca OpenChemLib */
const RESP = { fenol: "Cc1ccc(O)cc1", cetona: "CCC(=O)CC", ester: "CCCC(=O)OC", amina: "CCN(C)C", nitrila: "CCCC#N", "nome-misto": "CC(O)CC(=O)O", acila: "CCCC(=O)OC", aromaticos: "Cc1ccc(cc1)[N+](=O)[O-]" };
const deSmiles = t => { const M = OCL.Molecule.fromSmiles(t), e = { atomos: [], ligacoes: [] }; for (let i = 0; i < M.getAllAtoms(); i++) e.atomos.push({ el: M.getAtomLabel(i), x: M.getAtomX(i), y: M.getAtomY(i), ...(M.getAtomCharge(i) ? { q: M.getAtomCharge(i) } : {}) }); for (let b = 0; b < M.getAllBonds(); b++) e.ligacoes.push({ a: M.getBondAtom(0, b), b: M.getBondAtom(1, b), ordem: M.getBondOrder(b) }); return e; };
for (const u of UNIDADES) {
  onde = u.id; const U = await carregarUnidade(u.id); if (!U) { erro("sem conteúdo"); continue; } est(u.m);
  for (const k of ["d", "e", "v", "i", "a", "q", "k"]) if (!U[k] || U[k].length === 0) erro(`falta ${k}`);
  if (!U.d.x || !U.d.q || !U.d.r || U.d.op.length < 2) erro("despertar incompleto"); if (!U.x && !U.desafio) erro("falta experimentar");
  [...U.e, ...U.i, ...(U.x || []), ...(U.a2 || []), ...(U.v2 || [])].forEach(bloco); reps(U.v); U.a.forEach(([t, x, id]) => { if (!t || !x) erro("aplicação vazia"); if (id) est(id); }); U.q.forEach(pergunta); if (U.q.filter(q => !q.n).length < 3) erro("menos de 3 questões");
  if (U.desafio) { const d = U.desafio; if (d.ini) est(d.ini); const s = [...por.values()].filter(m => { try { return d.c.every(([, f]) => f(m.d2)); } catch (e) { return erro(`desafio: ${e.message}`); } }); if (s.length) olhar.push(`${onde} | desafio "${d.t}" ← ${s.slice(0, 3).map(m => m.id)}`); else if (!RESP[u.id] || !d.c.every(([, f]) => f(deSmiles(RESP[u.id])))) erro(`desafio "${d.t}" sem solução conhecida`); }
}
/* investigações e Mundo Real */
const U_ = id => UNIDADES.some(u => u.id === id) || erro(`unidade ${id} não existe`);
for (const I of INVESTIGACOES) { onde = `investigar/${I.id}`; est(I.m); I.u.forEach(U_); I.teste.forEach(bloco); I.ex.forEach(bloco); if (!I.op[I.r] || I.ev.length < 4 || I.ev.some(e => e.length !== 3 || typeof e[1] !== "boolean") || !I.ev.some(e => !e[1])) erro("evidências mal formadas"); }
for (const T of TEMAS) { onde = `mundo/${T.id}`; est(T.m); T.u.forEach(U_); T.x.forEach(bloco); T.l.forEach(([, , id]) => est(id)); (T.b || []).forEach(bloco); pergunta(T.caso.q); if (T.inv.p.length < 3) erro("investigação curta"); }
onde = "mistura"; { let s = 7; const ac = () => (s = s * 16807 % 2147483647) / 2147483647, r = {}; for (const k in LIQUIDOS) { const R = rede(LIQUIDOS[k].J, ac); R.agitar(); R.andar(1400 * 190); r[k] = Math.round(R.contato() * 100); } olhar.push(`mistura | contato: ${JSON.stringify(r)}`); if (r.etanol < 86 || r.acetona < 86 || r["butan-1-ol"] > 85 || r["butan-1-ol"] < 15 || r.hexano > 14) erro(`simulação fora do esperado ${JSON.stringify(r)}`); }
/* mecanismos: toda seta parte e chega em átomos que existem no quadro; nada indefinido no desenho */
for (const [k, M] of Object.entries(MECANISMOS)) M.q.forEach((q, i) => { onde = `mecanismo ${k}, quadro ${i + 1}`; try { if (/undefined|NaN/.test(quadro(E, q))) erro("valor indefinido no desenho"); } catch (e) { erro(e.message); } });
if (process.argv.includes("--ver")) console.log(olhar.join("\n") + "\nnão usadas: " + E.estruturas.filter(m => !usadas.has(m.id)).map(m => m.id).join(" "));
console.log(`${UNIDADES.length} unidades, ${nQ} perguntas, ${usadas.size} estruturas usadas.`);
if (erros.length) { console.error("ERROS:\n" + erros.join("\n")); process.exitCode = 1; } else console.log("Tudo confere.");
