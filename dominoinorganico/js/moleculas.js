/* =========================================================
   Dominó Inorgânico · estruturas das 28 substâncias do dominó (modelos de bolas e varetas)
   Coordenadas em ångström (Å), com distâncias e ângulos de referência (valores arredondados).
   Moleculares: a molécula. Iônicas: um pedaço do cristal ou a unidade de fórmula com os íons
   e as cargas (no sólido não existe "molécula" de NaCl; o modelo diz isso na tela).
   Este módulo não usa 3D: dá os dados, a descrição em texto e o desenho 2D (SVG).
   ========================================================= */
import { COMPOSTOS } from "./dados.js?v=20261226g";

/* cores do padrão CPK/Jmol, usado em livros e softwares de Química; o símbolo sempre aparece junto */
export const ELEM = {
  H:  { cor: "#ffffff", r: 0.25, nome: "hidrogênio" }, C:  { cor: "#909090", r: 0.36, nome: "carbono" }, N: { cor: "#3050f8", r: 0.35, nome: "nitrogênio" },
  O:  { cor: "#ff0d0d", r: 0.34, nome: "oxigênio" },   F:  { cor: "#90e050", r: 0.32, nome: "flúor" },   Cl: { cor: "#1ff01f", r: 0.46, nome: "cloro" },
  S:  { cor: "#ffff30", r: 0.46, nome: "enxofre" },    P:  { cor: "#ff8000", r: 0.46, nome: "fósforo" }, I: { cor: "#940094", r: 0.58, nome: "iodo" },
  Na: { cor: "#ab5cf2", r: 0.50, nome: "sódio" },      K:  { cor: "#8f40d4", r: 0.58, nome: "potássio" }, Mg: { cor: "#8aff00", r: 0.44, nome: "magnésio" },
  Ca: { cor: "#3dff00", r: 0.52, nome: "cálcio" },     Ba: { cor: "#00c900", r: 0.62, nome: "bário" },    Be: { cor: "#c2ff00", r: 0.34, nome: "berílio" },
  Al: { cor: "#bfa6a6", r: 0.44, nome: "alumínio" },   Pb: { cor: "#575961", r: 0.58, nome: "chumbo" },   Fe: { cor: "#e06633", r: 0.46, nome: "ferro" },
  Zn: { cor: "#7d80b0", r: 0.42, nome: "zinco" }
};

/* ---------- geometria ---------- */
const v = (x, y, z) => [x, y, z], som = (a, b) => a.map((x, i) => x + b[i]), esc = (a, k) => a.map(x => x * k);
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const TETRA = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(norm);
const PLANO = [90, 210, 330].map(g => [Math.cos(g * Math.PI / 180), Math.sin(g * Math.PI / 180), 0]);
/* H de um grupo OH: sai do O com ângulo M–O–H de cerca de 109° */
function hDoOH(o, dir) {
  const d = norm(dir), aux = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const perp = norm([d[1] * aux[2] - d[2] * aux[1], d[2] * aux[0] - d[0] * aux[2], d[0] * aux[1] - d[1] * aux[0]]);
  return som(o, esc(norm(som(esc(d, 0.34), esc(perp, 0.94))), 0.97));
}
function novo() { const m = { at: [], lig: [] }; m.a = (el, p, q) => (m.at.push({ el, p, ...(q ? { q } : {}) }), m.at.length - 1); m.l = (i, j, o = 1) => m.lig.push([i, j, o]); return m; }

/* centro com ligantes em direções dadas; ligante = [el, d, ordem, OH?] */
function centro(m, el, c, dirs, ligs, q) {
  const i = m.a(el, c, q);
  ligs.forEach(([e, d, o, oh], k) => { const p = som(c, esc(dirs[k], d)), j = m.a(e, p); m.l(i, j, o || 1); if (oh) m.l(j, m.a("H", hDoOH(p, dirs[k]))); });
  return i;
}
/* pedaço 3×3×3 do cristal tipo NaCl (cada íon cercado por 6 do sinal oposto) */
function salGema(cat, an, d, qc, qa) {
  const m = novo();
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const c = (x + y + z) % 2 === 0; m.a(c ? cat : an, [x * d, y * d, z * d], c ? qc : qa);
  }
  m.at.forEach((a, i) => m.at.forEach((b, j) => { if (j > i && Math.abs(Math.hypot(...a.p.map((x, k) => x - b.p[k])) - d) < 0.01) m.lig.push([i, j, 0]); }));
  return m;
}
/* íon (cátion) ao lado de um ânion já montado, sem vareta: atração iônica */
const ion = (m, el, p, q) => m.a(el, p, q);

const S = {};
S.HF = () => { const m = novo(); m.l(m.a("H", v(-0.46, 0, 0)), m.a("F", v(0.46, 0, 0))); return { ...m, tipo: "molecular", geo: "linear (2 átomos)", lig: m.lig }; };
S.HCl = () => { const m = novo(); m.l(m.a("H", v(-0.64, 0, 0)), m.a("Cl", v(0.64, 0, 0))); return { ...m, tipo: "molecular", geo: "linear (2 átomos)" }; };
S.HI = () => { const m = novo(); m.l(m.a("H", v(-0.8, 0, 0)), m.a("I", v(0.8, 0, 0))); return { ...m, tipo: "molecular", geo: "linear (2 átomos)" }; };
S.HCN = () => { const m = novo(); const c = m.a("C", v(0, 0, 0)); m.l(m.a("H", v(-1.06, 0, 0)), c); m.l(c, m.a("N", v(1.16, 0, 0)), 3); return { ...m, tipo: "molecular", geo: "linear (H–C≡N)" }; };
S.CO2 = () => { const m = novo(); const c = m.a("C", v(0, 0, 0)); m.l(c, m.a("O", v(-1.16, 0, 0)), 2); m.l(c, m.a("O", v(1.16, 0, 0)), 2); return { ...m, tipo: "molecular", geo: "linear (O=C=O, 180°)" }; };
S.SO3 = () => { const m = novo(); centro(m, "S", v(0, 0, 0), PLANO, [["O", 1.42, 2], ["O", 1.42, 2], ["O", 1.42, 2]]); return { ...m, tipo: "molecular", geo: "trigonal plana (120°)" }; };
S.H2SO4 = () => { const m = novo(); centro(m, "S", v(0, 0, 0), TETRA, [["O", 1.43, 2], ["O", 1.43, 2], ["O", 1.57, 1, 1], ["O", 1.57, 1, 1]]); return { ...m, tipo: "molecular", geo: "tetraédrica em torno do S (2 O e 2 OH)" }; };
S.H3PO4 = () => { const m = novo(); centro(m, "P", v(0, 0, 0), TETRA, [["O", 1.52, 2], ["O", 1.57, 1, 1], ["O", 1.57, 1, 1], ["O", 1.57, 1, 1]]); return { ...m, tipo: "molecular", geo: "tetraédrica em torno do P (1 O e 3 OH)" }; };
S.HNO3 = () => { const m = novo(); centro(m, "N", v(0, 0, 0), PLANO, [["O", 1.21, 2], ["O", 1.21, 1], ["O", 1.41, 1, 1]]); return { ...m, tipo: "molecular", geo: "trigonal plana em torno do N", nota: "A carga do grupo NO₂ fica distribuída entre os dois O (ressonância): o desenho mostra uma das formas." }; };
S.NH4OH = () => { const m = novo(); centro(m, "N", v(-1.4, 0, 0), TETRA, [["H", 1.02], ["H", 1.02], ["H", 1.02], ["H", 1.02]], "+");
  const o = m.a("O", v(1.7, 0, 0), "−"); m.l(o, m.a("H", v(2.67, 0, 0)));
  return { ...m, tipo: "ionico", geo: "íon amônio (tetraédrico) e íon hidróxido", nota: "Em água, a amônia (NH₃) forma pouco NH₄⁺ e OH⁻: o “hidróxido de amônio” é uma forma de escrever a amônia aquosa." }; };
const parOH = (el, q, d) => { const m = novo(); ion(m, el, v(-d / 2 - 0.4, 0, 0), q); const o = m.a("O", v(d / 2, 0, 0), "−"); m.l(o, m.a("H", v(d / 2 + 0.97, 0, 0))); return m; };
S.KOH = () => ({ ...parOH("K", "+", 2.6), tipo: "ionico", geo: "íon K⁺ e íon OH⁻ (unidade de fórmula)" });
S.NaOH = () => ({ ...parOH("Na", "+", 2.3), tipo: "ionico", geo: "íon Na⁺ e íon OH⁻ (unidade de fórmula)" });
S["Ba(OH)2"] = () => { const m = novo(); ion(m, "Ba", v(0, 0, 0), "2+"); [-1, 1].forEach(s => { const o = m.a("O", v(s * 2.7, 0, 0), "−"); m.l(o, m.a("H", v(s * 3.67, 0.2, 0))); });
  return { ...m, tipo: "ionico", geo: "íon Ba²⁺ e dois íons OH⁻ (unidade de fórmula)" }; };
S["Be(OH)2"] = () => { const m = novo(); centro(m, "Be", v(0, 0, 0), [[-1, 0, 0], [1, 0, 0]], [["O", 1.6, 1, 1], ["O", 1.6, 1, 1]]); return { ...m, tipo: "molecular", geo: "linear em torno do Be (modelo simplificado)", nota: "No sólido, cada Be fica cercado por 4 O; o hidróxido de berílio é anfótero." }; };
S["Al(OH)3"] = () => { const m = novo(); centro(m, "Al", v(0, 0, 0), PLANO, [["O", 1.75, 1, 1], ["O", 1.75, 1, 1], ["O", 1.75, 1, 1]]); return { ...m, tipo: "molecular", geo: "trigonal em torno do Al (modelo simplificado)", nota: "No sólido (gibbsita), cada Al fica cercado por 6 OH, em camadas; é anfótero." }; };
S["Pb(OH)4"] = () => { const m = novo(); centro(m, "Pb", v(0, 0, 0), TETRA, [["O", 2.1, 1, 1], ["O", 2.1, 1, 1], ["O", 2.1, 1, 1], ["O", 2.1, 1, 1]]); return { ...m, tipo: "molecular", geo: "tetraédrica em torno do Pb (modelo teórico)", nota: "Composto instável, usado no jogo para treinar a nomenclatura com número de oxidação (Pb⁴⁺)." }; };
S.FeI3 = () => { const m = novo(); centro(m, "Fe", v(0, 0, 0), PLANO, [["I", 2.5], ["I", 2.5], ["I", 2.5]]); return { ...m, tipo: "molecular", geo: "trigonal em torno do Fe (modelo simplificado)", nota: COMPOSTOS.FeI3.nota }; };
const cristal = (cat, an, d, qc, qa, nome) => () => ({ ...salGema(cat, an, d, qc, qa), tipo: "cristal", geo: `cristal cúbico do tipo NaCl: cada ${nome} fica cercado por 6 íons de carga oposta` });
S.NaCl = cristal("Na", "Cl", 2.82, "+", "−", "íon");
S.KCl = cristal("K", "Cl", 3.15, "+", "−", "íon");
S.MgO = cristal("Mg", "O", 2.11, "2+", "2−", "íon");
S.CaO = cristal("Ca", "O", 2.40, "2+", "2−", "íon");
S.FeO = cristal("Fe", "O", 2.15, "2+", "2−", "íon");
S.ZnO = () => { const m = novo(); centro(m, "Zn", v(0, 0, 0), TETRA, [["O", 1.98], ["O", 1.98], ["O", 1.98], ["O", 1.98]], "2+");
  return { ...m, tipo: "cristal", geo: "trecho do cristal: cada Zn²⁺ fica cercado por 4 O²⁻ (tetraedro)", nota: "No cristal (wurtzita), cada O²⁻ também fica cercado por 4 Zn²⁺: a proporção continua 1 : 1." }; };
S.Na2O = () => { const m = novo(); const o = m.a("O", v(0, 0, 0), "2−");
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const j = m.a("Na", v(x * 1.39, y * 1.39, z * 1.39), "+"); m.lig.push([o, j, 0]); }
  return { ...m, tipo: "cristal", geo: "trecho do cristal: cada O²⁻ fica cercado por 8 Na⁺ (cubo)", nota: "Cada Na⁺ é dividido entre 4 O²⁻: no cristal inteiro, a proporção é 2 Na⁺ para 1 O²⁻." }; };
const anionPlano = (m, el, c, d, q) => centro(m, el, c, PLANO, [["O", d, 2], ["O", d, 1], ["O", d, 1]], q);
S.CaCO3 = () => { const m = novo(); anionPlano(m, "C", v(0.9, 0, 0), 1.29, "2−"); ion(m, "Ca", v(-2.2, 0, 0), "2+"); return { ...m, tipo: "ionico", geo: "íon Ca²⁺ e íon carbonato CO₃²⁻ (trigonal plano)", nota: "Ligações C–O iguais na realidade (ressonância); a carga 2− fica no grupo inteiro." }; };
S.Na2CO3 = () => { const m = novo(); anionPlano(m, "C", v(0, 0, 0), 1.29, "2−"); ion(m, "Na", v(-2.7, 1.2, 0), "+"); ion(m, "Na", v(2.7, 1.2, 0), "+"); return { ...m, tipo: "ionico", geo: "dois íons Na⁺ e o íon carbonato CO₃²⁻", nota: "Ligações C–O iguais na realidade (ressonância)." }; };
S.NaNO3 = () => { const m = novo(); anionPlano(m, "N", v(0.9, 0, 0), 1.25, "−"); ion(m, "Na", v(-2.1, 0, 0), "+"); return { ...m, tipo: "ionico", geo: "íon Na⁺ e íon nitrato NO₃⁻ (trigonal plano)", nota: "Ligações N–O iguais na realidade (ressonância)." }; };
S.MgSO4 = () => { const m = novo(); centro(m, "S", v(0.9, 0, 0), TETRA, [["O", 1.49, 2], ["O", 1.49, 2], ["O", 1.49], ["O", 1.49]], "2−"); ion(m, "Mg", v(-2.3, 0, 0), "2+"); return { ...m, tipo: "ionico", geo: "íon Mg²⁺ e íon sulfato SO₄²⁻ (tetraédrico)", nota: "As quatro ligações S–O são iguais na realidade (ressonância)." }; };

/* estrutura pronta, com o centro no meio e o raio da cena */
const cache = {};
export function estrutura(formula) {
  if (cache[formula]) return cache[formula];
  const f = S[formula]; if (!f) return null;
  const e = f(), at = e.at.map(a => ({ ...a, p: [...a.p] }));
  const c = [0, 1, 2].map(k => at.reduce((s, a) => s + a.p[k], 0) / at.length);
  at.forEach(a => { a.p = a.p.map((x, k) => +(x - c[k]).toFixed(3)); });
  const raio = Math.max(...at.map(a => Math.hypot(...a.p) + ELEM[a.el].r)) || 1;
  return (cache[formula] = { formula, atomos: at, ligacoes: e.lig, tipo: e.tipo, geo: e.geo, nota: e.nota || "", raio });
}
export const FORMULAS_3D = Object.keys(S);

const SOB = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "+": "⁺", "−": "⁻" };
export const cargaSob = q => [...q].map(c => SOB[c] || c).join("");
export const bonitaF = f => f.replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
const TIPO_TXT = { molecular: "Substância molecular: os átomos estão unidos por ligações covalentes (varetas).", ionico: "Substância iônica: íons de cargas opostas se atraem (sem vareta entre eles); dentro dos íons com vários átomos, as ligações são covalentes.", cristal: "Substância iônica: no sólido não há moléculas, e sim um cristal com milhões de íons. O modelo mostra um pequeno trecho; as linhas finas indicam os vizinhos mais próximos." };
export const tipoTexto = e => TIPO_TXT[e.tipo];

/* descrição em texto (leitor de tela, narração e quem não tem 3D) */
export function descrever(formula) {
  const e = estrutura(formula); if (!e) return "";
  const conta = {}; e.atomos.forEach(a => { const k = a.el + (a.q ? cargaSob(a.q) : ""); conta[k] = (conta[k] || 0) + 1; });
  const lig = e.ligacoes.filter(l => l[2] > 0), ordem = { 1: "simples", 2: "dupla", 3: "tripla" };
  const tiposLig = [...new Set(lig.map(l => `${e.atomos[l[0]].el}–${e.atomos[l[1]].el} ${ordem[l[2]]}`))];
  return `${bonitaF(formula)}, ${COMPOSTOS[formula].nome}. ${TIPO_TXT[e.tipo]} Geometria: ${e.geo}. No modelo: ${Object.entries(conta).map(([k, n]) => `${n} ${k}`).join(", ")}.` +
    (tiposLig.length ? ` Ligações: ${tiposLig.join("; ")}.` : "") + (e.nota ? ` ${e.nota}` : "");
}

/* desenho 2D do modelo (projeção levemente inclinada): sem WebGL, nos cartões e na impressão */
export function svg2D(formula, { largura = 220, rotulos = true } = {}) {
  const e = estrutura(formula); if (!e) return "";
  const rx = -0.42, ry = 0.5, cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
  const pr = p => { const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy, y2 = p[1] * cx - z1 * sx, z2 = p[1] * sx + z1 * cx; return [x1, -y2, z2]; };
  const P = e.atomos.map(a => pr(a.p)), R = e.raio * 1.08, k = (largura / 2) / R;
  const X = x => (largura / 2 + x * k).toFixed(1), Y = y => (largura / 2 + y * k).toFixed(1);
  const lig = e.ligacoes.map(([i, j, o]) => {
    const a = P[i], b = P[j];
    if (!o) return `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="#8aa0b8" stroke-width="1.2" stroke-dasharray="3 3"/>`;
    const dx = b[1] - a[1], dy = a[0] - b[0], l = Math.hypot(dx, dy) || 1, off = 0.09;
    return Array.from({ length: o }, (_, n) => { const s = (n - (o - 1) / 2) * off; return `<line x1="${X(a[0] + dx / l * s)}" y1="${Y(a[1] + dy / l * s)}" x2="${X(b[0] + dx / l * s)}" y2="${Y(b[1] + dy / l * s)}" stroke="#55606e" stroke-width="${o > 1 ? 2.2 : 4}" stroke-linecap="round"/>`; }).join("");
  }).join("");
  const ordem = e.atomos.map((a, i) => i).sort((i, j) => P[i][2] - P[j][2]);
  const bolas = ordem.map(i => { const a = e.atomos[i], el = ELEM[a.el], r = (el.r * k).toFixed(1), claro = ["H", "S", "F", "Cl", "Mg", "Ca", "Be", "Al", "C"].includes(a.el);
    return `<g><circle cx="${X(P[i][0])}" cy="${Y(P[i][1])}" r="${r}" fill="${el.cor}" stroke="#1b2636" stroke-width="1"/>${rotulos ? `<text x="${X(P[i][0])}" y="${Y(P[i][1])}" dy=".35em" text-anchor="middle" font-size="${Math.max(9, Math.min(15, el.r * k * 0.95)).toFixed(1)}" font-weight="800" fill="${claro ? "#10202f" : "#fff"}">${a.el}${a.q ? cargaSob(a.q) : ""}</text>` : ""}</g>`; }).join("");
  return `<svg viewBox="0 0 ${largura} ${largura}" width="100%" style="max-width:${largura}px" role="img" aria-label="${descrever(formula).replace(/"/g, "'")}">${lig}${bolas}</svg>`;
}
