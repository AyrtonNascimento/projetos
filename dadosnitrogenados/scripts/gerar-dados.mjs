/* NitrogenoDados 3D · gera dados/moleculas.json a partir de scripts/moleculas-spec.mjs. Uso: node scripts/gerar-dados.mjs
   Usa o motor químico do OrganiLab 3D (organica/js e organica/lib). Confere cada molécula (valências, funções,
   nome IUPAC, nível, aplicações, alerta de segurança) e para se algo estiver errado. */
import fs from "node:fs";
import * as OCL from "../../organica/lib/openchemlib.js";
import { MOLECULAS, APLICACOES } from "./moleculas-spec.mjs";
import { gerar3D, normalizar2D, idcode } from "../../organica/js/quim3d.js";
import { verificar, funcoes, categoria, formula, cadeia, massaMolar } from "../../organica/js/estrutura.js";
import { nomear } from "../../organica/js/nomenclatura.js";

const aqui = p => new URL(p, import.meta.url);
OCL.Resources.register(JSON.parse(fs.readFileSync(aqui("../../organica/lib/openchemlib-dados.json"), "utf8")));
const erros = [], ids = new Set(), marcs = new Set(), out = [];
for (const s of MOLECULAS) {
  if (ids.has(s.id) || marcs.has(s.marcador) || s.marcador < 40 || s.marcador > 99) erros.push(`${s.id}: id ou marcador repetido ou fora da faixa`);
  ids.add(s.id); marcs.add(s.marcador);
  if (!["medio", "vestibular"].includes(s.nivel) || ![1, 2, 3].includes(s.dif)) erros.push(`${s.id}: nível ou dificuldade inválidos`);
  if (!s.apl.length || s.apl.some(a => !APLICACOES[a])) erros.push(`${s.id}: aplicação desconhecida`);
  if (!s.seg || !s.usos || !s.obs) erros.push(`${s.id}: falta uso, observação ou alerta de segurança`);
  const M = OCL.Molecule.fromSmiles(s.smiles);
  const e = { atomos: [], ligacoes: [] };
  for (let i = 0; i < M.getAllAtoms(); i++) e.atomos.push({ el: M.getAtomLabel(i), x: M.getAtomX(i), y: M.getAtomY(i), ...(M.getAtomCharge(i) ? { q: M.getAtomCharge(i) } : {}) });
  for (let b = 0; b < M.getAllBonds(); b++) e.ligacoes.push({ a: M.getBondAtom(0, b), b: M.getBondAtom(1, b), ordem: M.getBondOrder(b) });
  normalizar2D(e);
  verificar(e).forEach(v => erros.push(`${s.id}: ${v.texto}`));
  const n = nomear(e); if (n.ok && n.nome !== s.iupac) erros.push(`${s.id}: ficha "${s.iupac}", motor "${n.nome}"`);
  const fs_ = funcoes(e), d3 = gerar3D(OCL, M, { tentativas: 24 });
  // átomos pesados na mesma ordem nos dois desenhos
  e.atomos.forEach((a, i) => { if (d3.atomos[i].el !== a.el) erros.push(`${s.id}: ordem de átomos diferente no 3D`); });
  if (formula(d3) !== formula(e)) erros.push(`${s.id}: fórmula do 3D ${formula(d3)} ≠ ${formula(e)}`);
  d3.ligacoes.forEach(l => { const L = Math.hypot(...d3.atomos[l.a].pos.map((x, k) => x - d3.atomos[l.b].pos[k])); if (L < 0.9 || L > 2.15) erros.push(`${s.id}: ligação de ${L.toFixed(2)} Å`); });
  const { smiles, grupo: g0, funcoes: f0, ...resto } = s;
  const fun = f0 || [...new Set(fs_.map(f => f.f).filter(Boolean))], N4 = ["amina", "amida", "nitrila", "nitro"];
  // grupo da biblioteca: uma das quatro funções do dado 06, sozinha; o resto vai para "mistas e heterociclos"
  const grupo = g0 || (fun.length === 1 && N4.includes(fun[0]) ? fun[0] : "mista");
  if (!fun.length) erros.push(`${s.id}: nenhuma função reconhecida (indique funcoes na ficha)`);
  out.push({ ...resto, formula: formula(e), massa: +massaMolar(e).toFixed(2), cat: categoria(fs_) || "n", grupo, funcoes: fun, cadeia: cadeia(e),
    nC: n.ok && n.principal ? n.principal.filter(i => e.atomos[i].el === "C").length : null, nomeAuto: n.ok, idcode: idcode(OCL, e), d2: e, d3 });
}
if (erros.length) { console.error(erros.join("\n")); process.exit(1); }
fs.writeFileSync(aqui("../dados/moleculas.json"), JSON.stringify({ aplicacoes: APLICACOES, moleculas: out }));
const t = {}; out.forEach(m => { t[m.grupo] = (t[m.grupo] || 0) + 1; });
console.log(`${out.length} moléculas`, t, `${(fs.statSync(aqui("../dados/moleculas.json")).size / 1024).toFixed(0)} KB`);
