/* OxigenoDados 3D · gera dados/moleculas.json a partir de scripts/moleculas-spec.mjs. Uso: node scripts/gerar-dados.mjs
   Usa o motor químico do OrganiLab 3D (organica/js e organica/lib). Confere cada molécula (valências, funções,
   nome IUPAC pela regra de 2013, nível, aplicações, alerta de segurança) e para se algo estiver errado.
   Sais de ácido carboxílico (sal: true): o motor trata só moléculas, então o sal é conferido assim: o ânion
   carboxilato (o sal com H no lugar do metal) tem de ser um ácido carboxílico com o nome do ácido correspondente. */
import fs from "node:fs";
import * as OCL from "../../organica/lib/openchemlib.js";
import { MOLECULAS, APLICACOES } from "./moleculas-spec.mjs";
import { gerar3D, normalizar2D, idcode } from "../../organica/js/quim3d.js";
import { verificar, funcoes, categoria, formula, cadeia, massaMolar } from "../../organica/js/estrutura.js";
import { nomear } from "../../organica/js/nomenclatura.js";

const aqui = p => new URL(p, import.meta.url);
// massa molar: o motor do OrganiLab não tem o Na nem o K; somados à parte (IUPAC 2021: Na 22,990; K 39,098)
const METAL = { Na: 22.99, K: 39.098 };
const massa = e => { const sem = { atomos: e.atomos.filter(a => !METAL[a.el]), ligacoes: e.ligacoes.filter(l => !METAL[e.atomos[l.a].el] && !METAL[e.atomos[l.b].el]) }; return +(massaMolar(sem) + e.atomos.reduce((s, a) => s + (METAL[a.el] || 0), 0)).toFixed(2); };
OCL.Resources.register(JSON.parse(fs.readFileSync(aqui("../../organica/lib/openchemlib-dados.json"), "utf8")));
const erros = [], ids = new Set(), marcs = new Set(), out = [];
for (const s of MOLECULAS) {
  if (process.env.DEPURAR) console.log("…", s.id);
  if (ids.has(s.id) || marcs.has(s.marcador) || s.marcador < 160 || s.marcador > 219) erros.push(`${s.id}: id ou marcador repetido ou fora da faixa`);
  ids.add(s.id); marcs.add(s.marcador);
  if (!["medio", "vestibular"].includes(s.nivel) || ![1, 2, 3].includes(s.dif)) erros.push(`${s.id}: nível ou dificuldade inválidos`);
  if (!s.apl.length || s.apl.some(a => !APLICACOES[a])) erros.push(`${s.id}: aplicação desconhecida`);
  if (!s.seg || !s.usos || !s.obs) erros.push(`${s.id}: falta uso, observação ou alerta de segurança`);
  const M = OCL.Molecule.fromSmiles(s.smiles);
  const e = { atomos: [], ligacoes: [] };
  for (let i = 0; i < M.getAllAtoms(); i++) e.atomos.push({ el: M.getAtomLabel(i), x: M.getAtomX(i), y: M.getAtomY(i), ...(M.getAtomCharge(i) ? { q: M.getAtomCharge(i) } : {}) });
  for (let b = 0; b < M.getAllBonds(); b++) e.ligacoes.push({ a: M.getBondAtom(0, b), b: M.getBondAtom(1, b), ordem: M.getBondOrder(b) });
  normalizar2D(e);
  const fs_ = s.sal ? [] : funcoes(e), d3 = gerar3D(OCL, s.smiles3d ? OCL.Molecule.fromSmiles(s.smiles3d) : M, { tentativas: 24 });
  // smiles3d: forma com O–Na ligado, mesma ordem de átomos, só para o gerador 3D (o openchemlib falha com anel aromático + íon); a ligação O–Na sai depois
  if (s.smiles3d) { d3.ligacoes = d3.ligacoes.filter(l => ![l.a, l.b].some(i => e.atomos[i]?.el === "Na")); e.atomos.forEach((x, i) => { if (x.q) d3.atomos[i].q = x.q; }); } // o 3D perde o símbolo do Na: vale o do desenho 2D
  let n = { ok: false };
  if (s.sal) {
    // o ânion com H no lugar do metal: tem de dar o ácido correspondente
    const acido = OCL.Molecule.fromSmiles(s.smiles.split(".").find(p => p.includes("C")).replace("[O-]", "O")), ea = { atomos: [], ligacoes: [] };
    for (let i = 0; i < acido.getAllAtoms(); i++) ea.atomos.push({ el: acido.getAtomLabel(i), x: acido.getAtomX(i), y: acido.getAtomY(i) });
    for (let b = 0; b < acido.getAllBonds(); b++) ea.ligacoes.push({ a: acido.getBondAtom(0, b), b: acido.getBondAtom(1, b), ordem: acido.getBondOrder(b) });
    normalizar2D(ea); verificar(ea).forEach(v => erros.push(`${s.id} (ácido): ${v.texto}`));
    const na = nomear(ea, { iupac: 2013 }), esperado = "ácido " + s.iupac.replace(/ato de .*$/, "ico");
    if (!funcoes(ea).some(f => f.f === "acido")) erros.push(`${s.id}: o ânion não vem de um ácido carboxílico`);
    if (na.ok && na.nome !== esperado) erros.push(`${s.id}: ácido "${na.nome}", esperado "${esperado}"`);
    n = na; // a cadeia principal do sal é a do ácido (mesma ordem de átomos: o ânion vem primeiro no SMILES)
    // o gerador 3D perde o símbolo dos íons metálicos: devolve pelo desenho 2D
    d3.atomos.forEach((a, i) => { if (!a.el && e.atomos[i]) a.el = e.atomos[i].el; });
  } else {
    verificar(e).forEach(v => erros.push(`${s.id}: ${v.texto}`));
    n = nomear(e, { iupac: 2013 }); if (n.ok && n.nome !== s.iupac) erros.push(`${s.id}: ficha "${s.iupac}", motor "${n.nome}"`);
  }
  // idcode: com anel aromático + íon, o do desenho falha e vale o do SMILES
  // átomos pesados na mesma ordem nos dois desenhos
  e.atomos.forEach((a, i) => { if (d3.atomos[i].el !== a.el) erros.push(`${s.id}: ordem de átomos diferente no 3D`); });
  if (formula(d3) !== formula(e)) erros.push(`${s.id}: fórmula do 3D ${formula(d3)} ≠ ${formula(e)}`);
  d3.ligacoes.forEach(l => { const L = Math.hypot(...d3.atomos[l.a].pos.map((x, k) => x - d3.atomos[l.b].pos[k])); if (L < 0.9 || L > 2.15) erros.push(`${s.id}: ligação de ${L.toFixed(2)} Å`); });
  const { smiles, smiles3d, grupo: g0, funcoes: f0, sal, ...resto } = s;
  const fun = f0 || (sal ? ["sal"] : [...new Set(fs_.map(f => f.f).filter(Boolean))]), OX = ["alcool", "fenol", "eter", "aldeido", "cetona", "acido", "ester", "sal"];
  // grupo da biblioteca: uma das oito funções do capítulo, sozinha; duas ou mais vão para "mistas"; sem oxigênio, "ref"
  const grupo = g0 || (fun.length === 1 && OX.includes(fun[0]) ? fun[0] : fun.length > 1 ? "mista" : "ref");
  if (!fun.length && grupo !== "ref") erros.push(`${s.id}: nenhuma função reconhecida (indique funcoes na ficha)`);
  out.push({ ...resto, formula: formula(e), massa: massa(e), cat: sal ? "ox" : categoria(fs_) || "h", grupo, funcoes: fun, cadeia: cadeia(e),
    nC: n.ok && n.principal ? n.principal.filter(i => e.atomos[i].el === "C").length : null, nomeAuto: n.ok, idcode: (() => { try { return idcode(OCL, e); } catch { return M.getIDCode(); } })(), d2: e, d3 });
}
if (erros.length) { console.error(erros.join("\n")); process.exit(1); }
fs.writeFileSync(aqui("../dados/moleculas.json"), JSON.stringify({ aplicacoes: APLICACOES, moleculas: out }));
const t = {}; out.forEach(m => { t[m.grupo] = (t[m.grupo] || 0) + 1; });
console.log(`${out.length} moléculas`, t, `${(fs.statSync(aqui("../dados/moleculas.json")).size / 1024).toFixed(0)} KB`);
