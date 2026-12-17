/* Gera dados/estruturas.json (estruturas das unidades de estudo). Uso: node scripts/gerar-estruturas.mjs
   Confere valências, nome (pelo motor), soma de átomos da fórmula condensada e geometria; para se algo estiver errado. */
import fs from "node:fs";
import * as OCL from "../lib/openchemlib.js";
import { ESTRUTURAS, CONDENSADAS, ESPECIES, AJUSTES } from "./estruturas-spec.mjs";
import { gerar3D, normalizar2D } from "../js/quim3d.js";
import { preparar, verificar, funcoes, formula, cadeia, massaMolar, contagem } from "../js/estrutura.js";
import { nomear } from "../js/nomenclatura.js";

const aqui = p => new URL(p, import.meta.url), erros = [], avisos = [];
OCL.Resources.register(JSON.parse(fs.readFileSync(aqui("../lib/openchemlib-dados.json"), "utf8")));
const CAT = JSON.parse(fs.readFileSync(aqui("../dados/moleculas.json"), "utf8")).moleculas;
const ler = M => { const e = { atomos: [], ligacoes: [] };
  for (let i = 0; i < M.getAllAtoms(); i++) e.atomos.push({ el: M.getAtomLabel(i), x: M.getAtomX(i), y: M.getAtomY(i), ...(M.getAtomCharge(i) ? { q: M.getAtomCharge(i) } : {}), ...(M.getAtomMapNo(i) ? { n: M.getAtomMapNo(i) } : {}) });
  for (let b = 0; b < M.getAllBonds(); b++) e.ligacoes.push({ a: M.getBondAtom(0, b), b: M.getBondAtom(1, b), ordem: M.getBondOrder(b) });
  return e; };

/* átomos de uma fórmula condensada: "(CH₃)₂CHOH" */
function contar(t){
  const s = t.replace(/[₀-₉]/g, d => "₀₁₂₃₄₅₆₇₈₉".indexOf(d)).replace(/[=≡–\-]/g, ""); let i = 0;
  const bloco = () => { const c = {}; while (i < s.length && s[i] !== ")") { let sub; if (s[i] === "(") { i++; sub = bloco(); i++; } else { sub = { [s[i]]: 1 }; i++; } let n = ""; while (/\d/.test(s[i] || "")) n += s[i++]; Object.entries(sub).forEach(([e, k]) => { c[e] = (c[e] || 0) + k * (+n || 1); }); } return c; };
  return bloco();
}
const igual = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/* fórmula estrutural plana: todos os H desenhados */
function plana(m){
  const G = preparar(m), e = { atomos: m.atomos.map(a => ({ ...a })), ligacoes: m.ligacoes.map(l => ({ ...l })) }, V = 2 * Math.PI;
  for (let i = 0; i < G.n; i++) {
    const a = m.atomos[i], dir = G.viz[i].map(v => Math.atan2(m.atomos[v.j].y - a.y, m.atomos[v.j].x - a.x)); let h = G.hImp[i];
    const por = t => { dir.push(t); e.atomos.push({ el: "H", x: a.x + Math.cos(t) * 0.8, y: a.y + Math.sin(t) * 0.8 }); e.ligacoes.push({ a: i, b: e.atomos.length - 1, ordem: 1 }); };
    if (!dir.length && h) { por(0); h--; }
    if (dir.length === 1 && h === 1) { const L = [dir[0] + V / 3, dir[0] - V / 3, dir[0] + V / 2].map(t => [t, Math.min(...e.atomos.filter((_, j) => j !== i).map(b => Math.hypot(b.x - a.x - Math.cos(t) * 0.8, b.y - a.y - Math.sin(t) * 0.8)))]); por((G.soma[i] > 1 ? L[2] : L[0][1] >= L[1][1] ? L[0] : L[1])[0]); continue; }
    // reparte os H no maior espaço livre em volta do átomo
    if (h) { dir.sort((x, y) => x - y); let k = 0, vao = -1; dir.forEach((x, j) => { const v = (j + 1 < dir.length ? dir[j + 1] : dir[0] + V) - x; if (v > vao + 1e-6) { vao = v; k = j; } }); const t0 = dir[k]; for (let n = 1; n <= h; n++) por(t0 + vao * n / (h + 1)); }
  }
  let min = 9; e.atomos.forEach((p, i) => e.atomos.forEach((q, j) => { if (j > i) min = Math.min(min, Math.hypot(p.x - q.x, p.y - q.y)); }));
  return { e, min };
}
/* átomos de H desenhados: a fórmula plana só vale se mostrar todos */
const todosH = (e, m) => e.atomos.filter(a => a.el === "H").length === (contagem(m).H || 0);

/* --planas: refaz só as fórmulas planas, sem recalcular o 3D (rápido) */
const SO_PLANAS = process.argv.includes("--planas"), ANTES = SO_PLANAS ? JSON.parse(fs.readFileSync(aqui("../dados/estruturas.json"), "utf8")) : null;
const out = [], ids = new Set(CAT.map(m => m.id)), planas = {};
if (SO_PLANAS) out.push(...ANTES.estruturas); else for (const s of ESTRUTURAS) {
  if (ids.has(s.id)) erros.push(`${s.id}: id repetido`); ids.add(s.id);
  const M = OCL.Molecule.fromSmiles(s.smiles), e = normalizar2D(ler(M));
  verificar(e).filter(v => v.nivel === "erro").forEach(v => erros.push(`${s.id}: ${v.texto}`));
  const n = nomear(e);
  if (n.ok && n.nome !== s.iupac) erros.push(`${s.id}: ficha "${s.iupac}", motor "${n.nome}"`);
  if (!n.ok && !s.manual) erros.push(`${s.id}: sem nome automático e sem a marca manual (${n.motivo})`);
  if (n.ok && s.manual) avisos.push(`${s.id}: a marca manual não é necessária`);
  if (s.cond && !igual(contar(s.cond), contagem(e))) erros.push(`${s.id}: ${s.cond} não bate com ${formula(e)}`);
  const r = { id: s.id, nome: s.nome, iupac: s.iupac, formula: formula(e), massa: +massaMolar(e).toFixed(2), funcoes: [...new Set(funcoes(e).map(f => f.f).filter(Boolean))], cadeia: cadeia(e), ...(s.cond ? { cond: s.cond } : {}), d2: e };
  if (s.d3 !== false) { r.d3 = gerar3D(OCL, M, { tentativas: 24 }); if (formula(r.d3) !== r.formula) erros.push(`${s.id}: fórmula do 3D diferente`); r.d3.ligacoes.forEach(l => { const L = Math.hypot(...r.d3.atomos[l.a].pos.map((x, k) => x - r.d3.atomos[l.b].pos[k])); if (L < 0.9 || L > 2.15) erros.push(`${s.id}: ligação de ${L.toFixed(2)} Å`); }); }
  out.push(r);
}
for (const m of CAT) {
  const c = CONDENSADAS[m.id]; if (c && !igual(contar(c), contagem(m.d2))) erros.push(`${m.id}: ${c} não bate com ${m.formula}`);
  const p = plana(m.d2); if (formula(p.e) !== m.formula || !todosH(p.e, m.d2)) erros.push(`${m.id}: plana com fórmula diferente`);
  if (p.min > 0.4) planas[m.id] = p.e; else avisos.push(`${m.id}: plana com átomos próximos (${p.min.toFixed(2)})`);
}
for (const m of out) { if (m.d2.atomos.length > 9 || !m.d2.atomos.length) continue; const p = plana(m.d2); if (!todosH(p.e, m.d2)) erros.push(`${m.id}: plana sem todos os H`); if (p.min > 0.4) planas[m.id] = p.e; else avisos.push(`${m.id}: plana com átomos próximos (${p.min.toFixed(2)})`); }
for (const id of Object.keys(CONDENSADAS)) if (!CAT.some(m => m.id === id)) erros.push(`${id}: condensada sem molécula`);
const especies = Object.fromEntries(Object.entries(ESPECIES).map(([k, sm]) => { const e = ler(OCL.Molecule.fromSmiles(sm)); return [k, e.ligacoes.length ? normalizar2D(e) : { atomos: e.atomos.map(a => ({ ...a, x: 0, y: 0 })), ligacoes: [] }]; }));
for (const [k, j] of Object.entries(AJUSTES)) {
  const e = especies[k], antes = formula(e);
  if (j.xy) j.xy.forEach(([x, y], i) => Object.assign(e.atomos[i], { x, y })); if (j.espelho) e.atomos.forEach(a => { a.x = -a.x; });
  if (j.h) { e.atomos.push({ el: "H", x: j.h.x, y: j.h.y, n: j.h.n }); e.ligacoes.push({ a: e.atomos.findIndex(a => a.n === j.h.de), b: e.atomos.length - 1, ordem: 1 }); }
  if (formula(e) !== antes) erros.push(`espécie ${k}: o ajuste mudou a fórmula`);
}
if (avisos.length) console.log(avisos.join("\n"));
if (erros.length) { console.error(erros.join("\n")); process.exit(1); }
fs.writeFileSync(aqui("../dados/estruturas.json"), JSON.stringify({ estruturas: out, condensadas: CONDENSADAS, planas, especies }, (k, v) => typeof v === "number" ? +v.toFixed(3) : v));
console.log(`${out.length} estruturas, ${out.filter(x => x.d3).length} com 3D, ${Object.keys(planas).length} planas, ${(fs.statSync(aqui("../dados/estruturas.json")).size / 1024).toFixed(0)} KB`);
