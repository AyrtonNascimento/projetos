/* =========================================================
   OrganiLab 3D · fórmula estrutural em SVG
   Modos: "linha" (esqueletal) e "condensada" (mostra CH₃, CH₂…). 1 unidade = 1 ligação.
   ========================================================= */
import { preparar, aneis, FUNCOES } from "./estrutura.js";

export const COR_CAT = { ox: "#c2312b", n: "#2553c4", s: "#8a6100", mix: "#6a3d9a" };
export const COR_EL = { C: "#1b2126", H: "#5d6870", O: "#c2312b", N: "#2553c4", S: "#8a6100", Br: "#7a3412" };
const SUB = "₀₁₂₃₄₅₆₇₈₉", U = 40, TAM = 17; // px por ligação, corpo da letra
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* Elementos SVG de uma estrutura. Também usado pelo construtor, que põe as áreas de toque por cima. */
export function pecas(m, { modo = "linha", destaque = [], numeros = null, comH = false, opaco = "#fff" } = {}){
  const G = preparar(m), an = aneis(G), X = i => m.atomos[i].x * U, Y = i => m.atomos[i].y * U;
  const rotulo = i => G.el[i] !== "C" || modo === "condensada" || comH || G.viz[i].length === 0;
  const lado = i => { // para que lado vão os H escritos junto do símbolo
    let sx = 0, sy = 0; const v = G.viz[i];
    v.forEach(x => { const dx = X(x.j) - X(i), dy = Y(x.j) - Y(i), L = Math.hypot(dx, dy) || 1; sx += dx / L; sy += dy / L; });
    if (!v.length) return "d";
    const livre = (ax, ay) => v.every(x => { const dx = X(x.j) - X(i), dy = Y(x.j) - Y(i), L = Math.hypot(dx, dy) || 1; return (dx * ax + dy * ay) / L < 0.6; });
    if (sx > 0.15 && livre(-1, 0)) return "e";
    if (livre(1, 0)) return "d"; if (livre(-1, 0)) return "e";
    return livre(0, -1) ? "c" : "b";
  };
  const fundo = [], lig = [], txt = [];
  // destaque das funções: faixa colorida por trás
  destaque.forEach(d => {
    const cor = COR_CAT[FUNCOES[d.f]?.cat] || "#59636b", s = new Set(d.atomos);
    const at = [...s].map(i => `<circle cx="${X(i).toFixed(1)}" cy="${Y(i).toFixed(1)}" r="15"/>`).join("");
    const li = m.ligacoes.filter(l => s.has(l.a) && s.has(l.b)).map(l => `<line x1="${X(l.a).toFixed(1)}" y1="${Y(l.a).toFixed(1)}" x2="${X(l.b).toFixed(1)}" y2="${Y(l.b).toFixed(1)}" stroke-width="30" stroke-linecap="round"/>`).join("");
    fundo.push(`<g class="d2-dest" data-f="${d.f}" fill="${cor}" stroke="${cor}" stroke-width="0" opacity=".2">${at}${li}</g>`);
  });
  m.ligacoes.forEach((l, k) => {
    let ax = X(l.a), ay = Y(l.a), bx = X(l.b), by = Y(l.b);
    const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, px = -uy, py = ux;
    const ra = rotulo(l.a) ? 11.5 : 0, rb = rotulo(l.b) ? 11.5 : 0;
    const A = [ax + ux * ra, ay + uy * ra], B = [bx - ux * rb, by - uy * rb];
    const t = (d, c1 = 0, c2 = 0) => `<line x1="${(A[0] + px * d + ux * c1).toFixed(1)}" y1="${(A[1] + py * d + uy * c1).toFixed(1)}" x2="${(B[0] + px * d - ux * c2).toFixed(1)}" y2="${(B[1] + py * d - uy * c2).toFixed(1)}"/>`;
    let s;
    if (l.ordem === 1) s = t(0);
    else if (l.ordem === 3) s = t(0) + t(4.6) + t(-4.6);
    else {
      const anel = an.filter(a => a.includes(l.a) && a.includes(l.b)).sort((a, b) => a.length - b.length)[0];
      const viz = i => G.viz[i].filter(x => x.j !== (i === l.a ? l.b : l.a));
      const soma = anel ? (anel.reduce((v, i) => v + (X(i) - ax) * px + (Y(i) - ay) * py, 0)) : [...viz(l.a), ...viz(l.b)].reduce((v, x) => v + (X(x.j) - ax) * px + (Y(x.j) - ay) * py, 0);
      if (!anel && (!viz(l.a).length || !viz(l.b).length || Math.abs(soma) < 1)) s = t(2.9) + t(-2.9);
      else { const d = 5.6 * Math.sign(soma || 1); s = t(0) + t(d, ra ? 1 : 5, rb ? 1 : 5); }
    }
    lig.push(`<g class="d2-lig" data-l="${k}">${s}</g>`);
  });
  for (let i = 0; i < G.n; i++) {
    const x = X(i), y = Y(i), e = G.el[i], cor = COR_EL[e];
    if (rotulo(i)) {
      const h = G.hImp[i], q = G.q[i] ? (G.q[i] > 0 ? "+" : "−") : "", hs = h ? "H" + (h > 1 ? SUB[h] : "") : "", onde = h ? lado(i) : "d";
      const T = (tx, ty, s, anc, extra = "") => `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anc}"${extra}>${s}</text>`;
      const w = e === "C" || e === "O" || e === "N" ? 6.6 : 5.8;
      let g = T(x, y + 6, e, "middle");
      if (hs) g += onde === "d" ? T(x + w, y + 6, hs, "start") : onde === "e" ? T(x - w, y + 6, hs, "end") : T(x, y + (onde === "c" ? -10 : 22), hs, "middle");
      const aDir = q && !hs && G.viz[i].length === 1 && X(G.viz[i][0].j) - x > 20; // a ligação sai para a direita: a carga vai à esquerda, para não ficar coberta
      if (aDir) g += T(x - w, y - 3, q, "end", ' font-size="13"'); else if (q) g += T(x + w + (hs && onde === "d" ? (h > 1 ? 19 : 12) : 0), y - 3, q, "start", ' font-size="13"');
      txt.push(`<g class="d2-at" fill="${cor}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="${opaco}" stroke="none" class="d2-furo"/>${g}</g>`);
    }
    else if (G.q[i]) { // carbono com carga: o sinal fica no maior espaço entre as ligações
      const an = G.viz[i].map(v => Math.atan2(Y(v.j) - y, X(v.j) - x)).sort((a, b) => a - b); let dir = 0, vao = -1;
      an.forEach((a, k) => { const b = k + 1 < an.length ? an[k + 1] : an[0] + 2 * Math.PI; if (b - a > vao - 0.01) { vao = b - a; dir = (a + b) / 2; } });
      txt.push(`<text x="${(x + Math.cos(dir) * 14).toFixed(1)}" y="${(y + Math.sin(dir) * 14 + 6).toFixed(1)}" text-anchor="middle" font-size="18" font-weight="700" fill="#c2312b">${G.q[i] > 0 ? "+" : "−"}</text>`);
    }
    if (numeros && numeros[i]) { // número do carbono, do lado livre
      const an = G.viz[i].map(v => Math.atan2(Y(v.j) - y, X(v.j) - x)).sort((a, b) => a - b); let dir = -Math.PI / 2, vao = -1;
      an.forEach((a, k) => { const b = k + 1 < an.length ? an[k + 1] : an[0] + 2 * Math.PI, v = b - a; if (v > vao + 0.01) { vao = v; dir = (a + b) / 2; } }); // meio do maior espaço entre as ligações
      const dx = Math.cos(dir), dy = Math.sin(dir), r = rotulo(i) ? 24 : an.length > 2 ? 18 : 15;
      txt.push(`<text class="d2-num" x="${(x + dx * r).toFixed(1)}" y="${(y + dy * r + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#0b6b4f">${numeros[i]}</text>`);
    }
  }
  return { fundo: fundo.join(""), ligacoes: lig.join(""), atomos: txt.join("") };
}
export const ESTILO_LIG = 'stroke="#1b2126" stroke-width="2" stroke-linecap="round" fill="none"';
export const ESTILO_TXT = `font-family="Archivo,'Segoe UI',Arial,sans-serif" font-size="${TAM}" font-weight="600"`;

export function limites(m, folga = 26){
  if (!m.atomos.length) return [-100, -70, 200, 140];
  const xs = m.atomos.map(a => a.x * U), ys = m.atomos.map(a => a.y * U), x = Math.min(...xs) - folga, y = Math.min(...ys) - folga;
  return [x, y, Math.max(...xs) + folga - x, Math.max(...ys) + folga - y];
}
/* SVG completo. rotulo = texto para leitor de tela. */
export function svg2D(m, { rotulo = "", classe = "", maxEsc = 1.6, ...op } = {}){
  const p = pecas(m, op), v = limites(m, op.modo === "condensada" ? 34 : 28);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="d2 ${classe}" viewBox="${v.map(x => x.toFixed(1)).join(" ")}" style="max-width:${Math.round(v[2] * maxEsc)}px" ${rotulo ? `role="img" aria-label="${esc(rotulo)}"` : 'aria-hidden="true"'}>${p.fundo}<g ${ESTILO_LIG}>${p.ligacoes}</g><g ${ESTILO_TXT}>${p.atomos}</g></svg>`;
}
/* Imagem para canvas (cartões). */
export function imagem2D(m, op = {}){
  const v = limites(m, 28), k = 4;
  const s = svg2D(m, op).replace("<svg ", `<svg width="${Math.round(v[2] * k)}" height="${Math.round(v[3] * k)}" `).replace(/style="[^"]*"/, "");
  return new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok({ img: i, w: v[2], h: v[3] }); i.onerror = () => erro(new Error("não foi possível desenhar a estrutura.")); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); });
}
export { U };
/* quebra um texto em linhas que cabem na largura (canvas) */
export function quebrar(c, t, larg){ const o = []; let l = ""; String(t).split(/ +/).forEach(p => { const n = l ? l + " " + p : p; if (c.measureText(n).width > larg && l) { o.push(l); l = p; } else l = n; }); if (l) o.push(l); return o; }
