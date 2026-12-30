/* DOMINOX Digital · o desenho das peças em vetor, com as cores do jogo de papel: azul-violeta, branco, moldura escura e o quadro vermelho.
   O mesmo desenho serve à mesa, à galeria, à impressão (SVG) e ao 3D (canvas). Cada metade ocupa 100 × 100. */
import { ESPECIES, cargaTexto, ehNum, sinal, peca } from "./pecas.js";
const FAM = "Nunito, 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif";
let ctx = null; const mede = (t, s) => { ctx = ctx || document.createElement("canvas").getContext("2d"); ctx.font = `900 100px ${FAM}`; return ctx.measureText(t).width * s / 100; };
export const fonte = Promise.race([document.fonts ? document.fonts.load("900 40px Nunito", "Cr₂O₇+3") : 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {});
/* { L: [[texto, x, y, corpo]], q: [x, y, l, a] do quadro, ex: encolhimento na horizontal, riscos } */
function compor(m, conj){
  if (ehNum(m)) { const t = sinal(m), s = 58; return { L: [[t, 50 - mede(t, s) / 2, 70, s]], ex: 1 }; }
  if (m === "COCl2") return { L: [["O", 6, 59, 27], ["C", 43, 59, 27], ["Cl", 71, 33, 25], ["Cl", 71, 85, 25]], q: [39, 34, 26, 32], ex: 1, r: [[28, 46, 38, 46], [28, 54, 38, 54], [65, 40, 72, 30], [65, 60, 72, 70]] };
  const s = ESPECIES[m], ch = cargaTexto(m, conj), S = 52, sub = 27; let x = 0, q = null; const L = [];
  s.partes.forEach(([e, n], i) => { const de = x; L.push([e, x, 66, S]); x += mede(e, S) + 0.5; if (n > 1) { L.push([String(n), x, 78, sub]); x += mede(String(n), sub) + 1.5; } if (i === s.alvo && !s.unico) q = [de - 3, 22, x - de + 4.5, 61]; });
  if (ch) { const w = mede(ch, sub), ult = s.partes.at(-1)[1] > 1, cx = ult ? x - mede(String(s.partes.at(-1)[1]), sub) - 1 : x; L.push([ch, cx + 1, 36, sub]); x = Math.max(x, cx + 1 + w); }
  const ini = q ? Math.min(0, q[0]) : 0, larg = Math.max(x, q ? q[0] + q[2] : 0) - ini, ex = Math.min(1, 86 / larg), dx = 50 - (larg / 2 + ini) * ex; return { L, q, ex, dx };
}
const n2 = v => +v.toFixed(2);
function miolo(m, conj){
  const c = compor(m, conj), g = `<g transform="translate(${n2(c.dx || 0)} 0) scale(${n2(c.ex * 1000) / 1000} 1)">`;
  return `${g}${c.L.map(([t, x, y, s]) => `<text x="${n2(x)}" y="${y}" font-size="${s}">${t}</text>`).join("")}</g>${(c.r || []).map(r => `<line x1="${r[0]}" y1="${r[1]}" x2="${r[2]}" y2="${r[3]}"/>`).join("")}${c.q ? `<rect class="q0" x="${n2(c.q[0] * c.ex + (c.dx || 0))}" y="${c.q[1]}" width="${n2(c.q[2] * c.ex)}" height="${c.q[3]}"/><rect class="q" x="${n2(c.q[0] * c.ex + (c.dx || 0))}" y="${c.q[1]}" width="${n2(c.q[2] * c.ex)}" height="${c.q[3]}"/>` : ""}`;
}
/* metade sozinha */
export const metadeSVG = (m, conj = "revisado") => `<svg class="mt" viewBox="0 0 100 100" aria-hidden="true"><rect class="fd" width="100" height="100"/>${miolo(m, conj)}</svg>`;
/* peça inteira. esq: metade à esquerda (ou em cima). O texto fica sempre de pé, para ler sem virar a cabeça. */
export function pecaSVG(n, { conj = "revisado", esq = 0, pe = false } = {}){
  const p = peca(n).m, a = miolo(p[esq], conj), b = miolo(p[1 - esq], conj), W = pe ? 112 : 218, H = pe ? 218 : 112;
  return `<svg class="pc" viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect class="mo" width="${W}" height="${H}" rx="7"/><rect class="fd" x="6" y="6" width="100" height="100"/><rect class="fd" x="${pe ? 6 : 112}" y="${pe ? 112 : 6}" width="100" height="100"/><g transform="translate(6 6)">${a}</g><g transform="translate(${pe ? "6 112" : "112 6"})">${b}</g><ellipse class="pino" cx="${W / 2}" cy="${H / 2}" rx="7" ry="6"/></svg>`;
}
/* a frente em canvas (textura do 3D), em pé */
export function pintar(cv, n, conj, w = 256){
  const k = w / 112, x = cv.getContext("2d"); cv.width = w; cv.height = Math.round(218 * k); x.scale(k, k); x.fillStyle = "#363435"; x.fillRect(0, 0, 112, 218);
  peca(n).m.forEach((m, i) => { x.save(); x.translate(6, 6 + i * 106); x.fillStyle = "#3d4096"; x.fillRect(0, 0, 100, 100); const c = compor(m, conj); x.fillStyle = "#fff"; x.strokeStyle = "#fff"; x.lineWidth = 3.6; (c.r || []).forEach(r => { x.beginPath(); x.moveTo(r[0], r[1]); x.lineTo(r[2], r[3]); x.stroke(); }); x.save(); x.translate(c.dx || 0, 0); x.scale(c.ex, 1); c.L.forEach(([t, a, b, s]) => { x.font = `900 ${s}px ${FAM}`; x.fillText(t, a, b); }); x.restore(); if (c.q) { x.strokeStyle = "#ff3b41"; x.lineWidth = 3.4; x.strokeRect(c.q[0] * c.ex + (c.dx || 0), c.q[1], c.q[2] * c.ex, c.q[3]); } x.restore(); });
  x.fillStyle = "#fff"; x.beginPath(); x.ellipse(56, 109, 7, 6, 0, 0, 7); x.fill(); return cv;
}
