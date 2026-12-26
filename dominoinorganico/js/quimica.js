/* =========================================================
   Dominó Inorgânico · química de apoio (versão 2.0)
   Íons, montagem de fórmulas pela neutralidade das cargas, neutralização balanceada,
   número de oxidação (NOX), escala de pH e indicadores. Puro: roda no navegador e no Node.
   ========================================================= */
import { atomos } from "./motor.js?v=20261226d";

const mdc = (a, b) => (b ? mdc(b, a % b) : a);
const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const bonitaIon = t => t.replace(/\d/g, d => SUB[d]);
/* equação: subscreve só os índices (depois de letra ou parêntese), nunca os coeficientes */
export const bonitaEq = t => t.replace(/([A-Za-z)])(\d+)/g, (m, a, d) => a + d.replace(/\d/g, x => SUB[x]));

/* ---------- íons ----------
   f: fórmula sem carga; q: carga; nome: como entra no nome do sal ou da base; poli: precisa de parênteses quando repete */
export const CATIONS = {
  "Na":  { q: 1, nome: "sódio" },   "K":   { q: 1, nome: "potássio" }, "NH4": { q: 1, nome: "amônio", poli: true },
  "Mg":  { q: 2, nome: "magnésio" }, "Ca": { q: 2, nome: "cálcio" },   "Ba":  { q: 2, nome: "bário" },
  "Zn":  { q: 2, nome: "zinco" },   "Fe2": { q: 2, nome: "ferro(II)", f: "Fe" }, "Al": { q: 3, nome: "alumínio" },
  "Fe3": { q: 3, nome: "ferro(III)", f: "Fe" }
};
export const ANIONS = {
  "Cl":  { q: 1, nome: "cloreto",  acido: "HCl",   nomeAcido: "ácido clorídrico" },
  "I":   { q: 1, nome: "iodeto",   acido: "HI",    nomeAcido: "ácido iodídrico" },
  "F":   { q: 1, nome: "fluoreto", acido: "HF",    nomeAcido: "ácido fluorídrico" },
  "NO3": { q: 1, nome: "nitrato",  acido: "HNO3",  nomeAcido: "ácido nítrico", poli: true },
  "CN":  { q: 1, nome: "cianeto",  acido: "HCN",   nomeAcido: "ácido cianídrico", poli: true },
  "SO4": { q: 2, nome: "sulfato",  acido: "H2SO4", nomeAcido: "ácido sulfúrico", poli: true },
  "CO3": { q: 2, nome: "carbonato", acido: "H2CO3", nomeAcido: "ácido carbônico", poli: true },
  "PO4": { q: 3, nome: "fosfato",  acido: "H3PO4", nomeAcido: "ácido fosfórico", poli: true },
  "OH":  { q: 1, nome: "hidróxido", poli: true },
  "O":   { q: 2, nome: "óxido" }
};
const sinal = q => (q > 0 ? "+" : "−");
export const cargaTxt = q => (Math.abs(q) === 1 ? "" : Math.abs(q)) + sinal(q);
const parte = (f, n, poli) => (n === 1 ? f : poli ? `(${f})${n}` : `${f}${n}`);

/* fórmula neutra de um cátion com um ânion: Al³⁺ + O²⁻ → Al2O3 */
export function formulaIonica(cat, an) {
  const C = CATIONS[cat], A = ANIONS[an], g = mdc(C.q, A.q);
  const nC = A.q / g, nA = C.q / g;
  const formula = parte(C.f || cat, nC, C.poli) + parte(an, nA, A.poli);
  const nome = an === "OH" ? `hidróxido de ${C.nome}` : an === "O" ? `óxido de ${C.nome}` : `${A.nome} de ${C.nome}`;
  const funcao = an === "OH" ? "base" : an === "O" ? "oxido" : "sal";
  return { formula, nome, funcao, nC, nA };
}
/* confere uma montagem do estudante: índices nC e nA deixam a soma das cargas zero (e na menor proporção)? */
export function conferirMontagem(cat, an, nC, nA) {
  const C = CATIONS[cat], A = ANIONS[an], soma = C.q * nC - A.q * nA, certa = formulaIonica(cat, an);
  if (soma !== 0) return { ok: false, motivo: `As cargas não se anulam: ${nC} × (${cargaTxt(C.q)}) + ${nA} × (${cargaTxt(-A.q)}) = ${soma > 0 ? "+" : ""}${soma}.`, certa };
  if (mdc(nC, nA) !== 1) return { ok: false, motivo: `As cargas se anulam, mas a fórmula usa a menor proporção possível: divida os índices por ${mdc(nC, nA)}.`, certa };
  return { ok: true, certa };
}

/* ---------- neutralização total: ácido + base → sal + água ---------- */
export const ACIDOS_NEUTRALIZACAO = ["HCl", "HI", "HF", "HNO3", "HCN", "H2SO4", "H3PO4"];
export const BASES_NEUTRALIZACAO = { "NaOH": "Na", "KOH": "K", "NH4OH": "NH4", "Mg(OH)2": "Mg", "Ca(OH)2": "Ca", "Ba(OH)2": "Ba", "Al(OH)3": "Al" };
export function neutralizar(acido, base) {
  const an = Object.keys(ANIONS).find(k => ANIONS[k].acido === acido), cat = BASES_NEUTRALIZACAO[base];
  const x = ANIONS[an].q, y = CATIONS[cat].q, g = mdc(x, y);
  const cA = y / g, cB = x / g, cAgua = x * y / g, sal = formulaIonica(cat, an);
  const coef = (c, f) => (c === 1 ? "" : c + " ") + f;
  return { acido, base, sal: sal.formula, nomeSal: sal.nome, cA, cB, cAgua,
    equacao: `${coef(cA, acido)} + ${coef(cB, base)} → ${sal.formula} + ${coef(cAgua, "H2O")}`,
    ionica: `${cAgua} H⁺ + ${cAgua} OH⁻ → ${cAgua} H₂O` };
}

/* ---------- número de oxidação ----------
   Regras usadas no Ensino Médio: H = +1 (em compostos com ametais), O = −2, F = −1, metais alcalinos +1, alcalino-terrosos +2,
   Zn +2, Al +3; Cl, I = −1 quando a fórmula não tem oxigênio; a soma dos NOX de um composto neutro é zero. */
const FIXO = { H: 1, O: -2, F: -1, Na: 1, K: 1, Be: 2, Mg: 2, Ca: 2, Ba: 2, Zn: 2, Al: 3 };
const CASOS = { HCN: { H: 1, C: 2, N: -3 } }; // dois elementos sem regra fixa: valores conhecidos
export function nox(formula) {
  if (CASOS[formula]) return { ...CASOS[formula] };
  const at = atomos(formula), temO = "O" in at, out = {};
  let soma = 0, livres = [];
  for (const [el, n] of Object.entries(at)) {
    let v = FIXO[el];
    if (v === undefined && (el === "Cl" || el === "I") && !temO) v = -1;
    if (v === undefined) livres.push(el); else { out[el] = v; soma += v * n; }
  }
  if (livres.length > 1) return null;
  if (livres.length === 1) { const el = livres[0], v = -soma / at[el]; if (!Number.isInteger(v)) return null; out[el] = v; }
  return out;
}
export const noxTxt = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);

/* ---------- escala de pH (valores aproximados, 25 °C) ---------- */
export const PH = [
  { ph: 1.5, nome: "Suco gástrico", nota: "HCl no estômago" }, { ph: 2.2, nome: "Suco de limão", nota: "ácido cítrico" },
  { ph: 2.5, nome: "Refrigerante de cola", nota: "H₃PO₄ e H₂CO₃" }, { ph: 3, nome: "Vinagre", nota: "ácido acético" },
  { ph: 5, nome: "Café", nota: "" }, { ph: 5.6, nome: "Chuva sem poluição", nota: "CO₂ do ar forma H₂CO₃" },
  { ph: 6.5, nome: "Leite", nota: "" }, { ph: 7, nome: "Água pura", nota: "neutra a 25 °C" }, { ph: 7.4, nome: "Sangue", nota: "" },
  { ph: 8.1, nome: "Água do mar", nota: "carbonatos dissolvidos" }, { ph: 8.3, nome: "Solução de bicarbonato de sódio", nota: "" },
  { ph: 10.5, nome: "Leite de magnésia", nota: "Mg(OH)₂" }, { ph: 11.5, nome: "Amônia de limpeza", nota: "NH₄OH" },
  { ph: 12.5, nome: "Água sanitária", nota: "" }, { ph: 13.5, nome: "Solução de soda cáustica", nota: "NaOH" }
];
export const carater = ph => (ph < 7 ? "ácido" : ph > 7 ? "básico" : "neutro");

/* ---------- indicadores ácido-base: cor em cada pH (faixas de viragem aproximadas) ---------- */
export const INDICADORES = [
  { nome: "Fenolftaleína", faixas: [[0, 8.2, "incolor", "#ffffff"], [8.2, 10, "rosa", "#f9a8d4"], [10, 14.01, "carmim", "#c026d3"]] },
  { nome: "Papel de tornassol", faixas: [[0, 5, "vermelho", "#dc2626"], [5, 8, "violeta", "#8b5cf6"], [8, 14.01, "azul", "#2563eb"]] },
  { nome: "Alaranjado de metila", faixas: [[0, 3.1, "vermelho", "#dc2626"], [3.1, 4.4, "laranja", "#f97316"], [4.4, 14.01, "amarelo", "#facc15"]] },
  { nome: "Azul de bromotimol", faixas: [[0, 6, "amarelo", "#facc15"], [6, 7.6, "verde", "#22c55e"], [7.6, 14.01, "azul", "#2563eb"]] },
  { nome: "Extrato de repolho roxo", faixas: [[0, 3, "vermelho", "#dc2626"], [3, 6, "rosa", "#ec4899"], [6, 8, "roxo", "#7c3aed"], [8, 9, "azul", "#2563eb"], [9, 12, "verde", "#16a34a"], [12, 14.01, "amarelo", "#facc15"]] }
];
export const corIndicador = (ind, ph) => { const f = ind.faixas.find(([a, b]) => ph >= a && ph < b) || ind.faixas[ind.faixas.length - 1]; return { cor: f[2], hex: f[3] }; };
