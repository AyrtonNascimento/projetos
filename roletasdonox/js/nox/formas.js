/* Roletas do NOX · a forma das substâncias e o caminho dos átomos em cada reação do dia a dia, para as cenas em 3D. Sem DOM e sem 3D.
   Moléculas: geometria usual (linear, angular, tetraédrica...), com distâncias aproximadas em ångström. Metais e compostos iônicos formam redes:
   aqui aparece só uma fórmula mínima, e a tela avisa. */
import { resolver } from "./quimica.js";
import { escrito } from "./extras.js";

const T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(x => x / Math.sqrt(3))), soma = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), uni = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
const angular = (c, h, d, graus) => { const a = graus * Math.PI / 360; return { a: [[c, 0, 0.2, 0], [h, Math.sin(a) * d, 0.2 - Math.cos(a) * d, 0], [h, -Math.sin(a) * d, 0.2 - Math.cos(a) * d, 0]], l: [[0, 1, 1], [0, 2, 1]] }; };
const par = (x, y, d, o) => ({ a: [[x, -d / 2, 0, 0], [y, d / 2, 0, 0]], l: o ? [[0, 1, o]] : [], rede: !o }), atomo = (e, rede = true) => ({ a: [[e, 0, 0, 0]], l: [], rede });
/* íon carbonato: C no centro e três O a 120° */
const carbonato = (...mais) => ({ a: [["C", 0, 0, 0], ["O", 0, 1.28, 0], ["O", 1.11, -0.64, 0], ["O", -1.11, -0.64, 0], ...mais], l: [[0, 1, 2], [0, 2, 1], [0, 3, 1]], rede: true });
const sulfato = (...mais) => ({ a: [["S", 0, 0, 0], ...T.map(t => ["O", ...t.map(x => x * 1.48)]), ...mais], l: [[0, 1, 2], [0, 2, 2], [0, 3, 1], [0, 4, 1]] });
const m2o3 = M => ({ a: [[M, 0, 1.15, 0], [M, 0, -1.15, 0], ...[0, 1, 2].map(k => ["O", Math.cos(k * 2.0944 + 0.5) * 1.25, 0, Math.sin(k * 2.0944 + 0.5) * 1.25])], l: [], rede: true }), mo2 = M => ({ a: [[M, 0, 0, 0], ["O", -1.35, 0, 0], ["O", 1.35, 0, 0]], l: [], rede: true });
/* glicose na forma de anel (beta): cadeira, com os grupos maiores na posição equatorial */
function glicose(){
  const a = [], l = []; for (let k = 0; k < 6; k++) { const w = k * Math.PI / 3, s = k % 2 ? -1 : 1; a.push([k === 5 ? "O" : "C", Math.cos(w) * 1.45, Math.sin(w) * 1.45, 0.25 * s]); l.push([k, (k + 1) % 6, 1]); }
  const poe = (e, de, dir, d, o = 1) => { a.push([e, ...soma(a[de].slice(1), uni(dir), d)]); l.push([de, a.length - 1, o]); return a.length - 1; };
  for (let k = 0; k < 5; k++) { const w = k * Math.PI / 3, s = k % 2 ? -1 : 1, eq = [Math.cos(w), Math.sin(w), -0.33 * s], lado = [-Math.sin(w), Math.cos(w), 0]; poe("H", k, [0, 0, s], 1.09);
    if (k < 4) poe("H", poe("O", k, eq, 1.42), soma(eq, lado, 0.9), 0.96); else { const c = poe("C", k, eq, 1.52); poe("H", c, soma([0, 0, 1], eq, 0.4), 1.09); poe("H", c, soma([0, 0, -1], eq, 0.4), 1.09); poe("H", poe("O", c, soma(eq, lado, 0.9), 1.42), soma(eq, lado, -0.6), 0.96); } }
  return { a, l };
}
const FORMAS = {
  H2: par("H", "H", 0.78, 1), O2: par("O", "O", 1.21, 2), N2: par("N", "N", 1.1, 3), Cl2: par("Cl", "Cl", 1.99, 1), CO: par("C", "O", 1.13, 3), NO: par("N", "O", 1.15, 2), HCl: par("H", "Cl", 1.27, 1),
  H2O: angular("O", "H", 0.96, 104.5), H2S: angular("S", "H", 1.34, 92), CO2: { a: [["C", 0, 0, 0], ["O", -1.2, 0, 0], ["O", 1.2, 0, 0]], l: [[0, 1, 2], [0, 2, 2]] },
  CH4: { a: [["C", 0, 0, 0], ...T.map(t => ["H", ...t.map(x => x * 1.09)])], l: [1, 2, 3, 4].map(i => [0, i, 1]) },
  NH3: { a: [["N", 0, 0.2, 0], ...[0, 1, 2].map(k => ["H", Math.cos(k * 2.0944) * 0.94, -0.18, Math.sin(k * 2.0944) * 0.94])], l: [1, 2, 3].map(i => [0, i, 1]) },
  H2O2: { a: [["O", -0.73, 0, 0], ["O", 0.73, 0, 0], ["H", -0.9, 0.6, 0.72], ["H", 0.9, 0.6, -0.72]], l: [[0, 1, 1], [0, 2, 1], [1, 3, 1]] },
  HClO: { a: [["O", 0, 0.3, 0], ["H", -0.85, 0.72, 0], ["Cl", 1.1, -0.98, 0]], l: [[0, 1, 1], [0, 2, 1]] }, C6H12O6: glicose(),
  H2SO4: (() => { const F = sulfato(); [3, 4].forEach(i => { const d = uni(F.a[i].slice(1)), p = soma(F.a[i].slice(1), uni(soma(d, [0, 0.9, 0], 1)), 0.97); F.a.push(["H", ...p]); F.l.push([i, F.a.length - 1, 1]); }); return F; })(),
  PbSO4: { ...sulfato(["Pb", 2.3, 0, 0]), rede: true }, CaCO3: carbonato(["Ca", 2.35, 0.75, 0]), Na2CO3: carbonato(["Na", 2.1, 0.75, 0], ["Na", -2.1, 0.75, 0]),
  NaHCO3: (() => { const F = carbonato(["Na", 2.1, 0.75, 0], ["H", -1.95, -0.2, 0]); F.l.push([3, 5, 1]); return F; })(), NaClO: { a: [["O", 0, 0, 0], ["Cl", 1.69, 0, 0], ["Na", -1.75, 0, 0]], l: [[0, 1, 1]], rede: true },
  NaCl: par("Na", "Cl", 1.85, 0), ZnO: par("Zn", "O", 1.6, 0), CaO: par("Ca", "O", 1.75, 0), MnO2: mo2("Mn"), PbO2: mo2("Pb"), Ag2S: { a: [["S", 0, 0.35, 0], ["Ag", -1.4, -0.35, 0], ["Ag", 1.4, -0.35, 0]], l: [], rede: true }, Fe2O3: m2o3("Fe"), Mn2O3: m2o3("Mn"), Al2O3: m2o3("Al"),
  Fe: atomo("Fe"), Ag: atomo("Ag"), Zn: atomo("Zn"), Pb: atomo("Pb"), Al: atomo("Al"), C: atomo("C"), "H|1": atomo("H", false), "Ca|2": atomo("Ca", false)
};
export const formaDe = (f, q = 0) => { const F = FORMAS[q ? `${f}|${q}` : f]; if (!F) throw new Error("sem forma: " + f); return F; };
/* raio de cada bola no modelo, em ångström (menor que o real, para ver as ligações) */
export const RAIO = { H: 0.34, C: 0.5, N: 0.5, O: 0.5, Na: 0.7, Al: 0.66, S: 0.62, Cl: 0.62, Ca: 0.76, Mn: 0.66, Fe: 0.68, Zn: 0.68, Ag: 0.74, Pb: 0.78 };

/* arruma as espécies de um lado da reação em fileiras centralizadas */
function dispor(L){
  const I = L.flatMap(([n, f, q = 0]) => { const F = formaDe(f, q), r = Math.max(...F.a.map(([e, x, y, z]) => Math.hypot(x, y, z) + RAIO[e])), h = Math.max(...F.a.map(([e, , y]) => Math.abs(y) + RAIO[e])); return Array.from({ length: n }, () => ({ f, q, F, r, h })); });
  const larg = Math.max(2 * Math.max(...I.map(i => i.r)) + 0.1, Math.sqrt(I.reduce((s, i) => s + (2 * i.r + 0.7) * (2 * i.h + 1.3), 0)) * 1.35), filas = [[]]; let w = 0;
  for (const i of I) { const l = 2 * i.r + 0.7; if (w + l > larg && filas.at(-1).length) { filas.push([]); w = 0; } filas.at(-1).push(i); w += l; }
  const alt = filas.map(F => 2 * Math.max(...F.map(i => i.h)) + 1.3), total = alt.reduce((a, b) => a + b, 0); let y = total / 2;
  filas.forEach((F, k) => { const W = F.reduce((s, i) => s + 2 * i.r + 0.7, 0); let x = -W / 2; const h = (alt[k] - 1.3) / 2; F.forEach(i => { i.pos = [x + i.r + 0.35, y - 0.25 - h, 0]; i.pe = i.h; x += 2 * i.r + 0.7; }); y -= alt[k]; });
  const at = [], li = [], ro = []; I.forEach(i => { const b = at.length, R = resolver(i.f, i.q).nox; i.F.a.forEach(([el, ...p]) => at.push({ el, p: soma(p, i.pos), nox: R.get(el) })); i.F.l.forEach(([m, n, o]) => li.push([b + m, b + n, o])); ro.push({ t: escrito(i.f, i.q), p: [i.pos[0], i.pos[1] - i.pe - 0.42, 0] }); });
  return { at, li, ro };
}
/* { atomos: [{ el, a, b, de, para }], ligA, ligB, rotA, rotB, eletrons: [[quem cede, quem recebe]], raio, rede } */
export function montarReacao([ra, rb]){
  const A = dispor(ra), B = dispor(rb), livre = new Set(B.at.keys()), para = new Array(A.at.length), dist = (i, j) => Math.hypot(...A.at[i].p.map((x, k) => x - B.at[j].p[k]));
  // primeiro os átomos cujo NOX não muda; depois os outros. Entre os iguais, o lugar mais perto
  for (const igual of [true, false]) A.at.forEach((x, i) => { if (para[i] !== undefined) return; const C = [...livre].filter(j => B.at[j].el === x.el && (!igual || B.at[j].nox === x.nox)).sort((p, q) => dist(i, p) - dist(i, q)); if (C.length) { para[i] = C[0]; livre.delete(C[0]); } });
  if (livre.size || para.includes(undefined)) throw new Error("os átomos não fecham");
  const volta = new Map(para.map((j, i) => [j, i])), atomos = A.at.map((x, i) => ({ el: x.el, a: x.p, b: B.at[para[i]].p, de: x.nox, para: B.at[para[i]].nox })), cede = [], recebe = [];
  atomos.forEach((x, i) => { for (let k = 0; k < Math.abs(x.para - x.de); k++) (x.para > x.de ? cede : recebe).push(i); }); if (cede.length !== recebe.length) throw new Error("os elétrons não fecham");
  const raio = Math.max(...atomos.flatMap(x => [x.a, x.b]).map(p => Math.hypot(...p) + 1));
  return { atomos, ligA: A.li, ligB: B.li.map(([i, j, o]) => [volta.get(i), volta.get(j), o]), rotA: A.ro, rotB: B.ro, eletrons: cede.map((i, k) => [i, recebe[k]]), raio, rede: [...ra, ...rb].some(([, f, q]) => formaDe(f, q).rede) };
}
