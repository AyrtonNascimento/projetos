/* Baralho do NOX Digital · o desenho das cartas em vetor: laranja, letras brancas, moldura escura e quadro escuro no elemento, como no jogo de papel.
   As letras ganharam contorno escuro, para o branco se ler bem sobre o laranja. O verso é novo: as pranchas não trazem verso. Carta de 120 × 188. */
import { ESPECIES, cargaTexto, ehNum, sinal } from "./cartas.js";
const FAM = "Nunito, 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif";
let ctx = null; const mede = (t, s) => { ctx = ctx || document.createElement("canvas").getContext("2d"); ctx.font = `900 100px ${FAM}`; return ctx.measureText(t).width * s / 100; };
export const fonte = Promise.race([document.fonts ? document.fonts.load("900 40px Nunito", "Cr₂O₇+3") : 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {});
/* { L: [[texto, x, y, corpo]], q: [x, y, l, a] do quadro, r: riscos, ex e ey: escala } na faixa de 0 a 100 de altura */
function compor(m, conj){
  if (ehNum(m)) { const t = sinal(m), s = 66; return { L: [[t, 60 - mede(t, s) / 2, 72, s]], ex: 1, ey: 1, dx: 0, dy: 0 }; }
  if (m === "COCl2") return { L: [["O", 5, 60, 30], ["C", 46, 60, 30], ["Cl", 77, 31, 28], ["Cl", 77, 89, 28]], q: [41, 33, 31, 34], ex: 1, ey: 1, dx: 1, dy: 0, r: [[30, 46, 40, 46], [30, 54, 40, 54], [72, 38, 80, 32], [72, 62, 80, 68]] };
  const s = ESPECIES[m], ch = cargaTexto(m, conj), S = 56, sub = 30; let x = 0, q = null; const L = [];
  s.partes.forEach(([e, n], i) => { const de = x; L.push([e, x, 68, S]); x += mede(e, S) + 0.5; if (n > 1) { L.push([String(n), x, 81, sub]); x += mede(String(n), sub) + 1.5; } if (i === s.alvo && !s.unico) q = [de - 3, 21, x - de + 4.5, 66]; });
  if (ch) { const w = mede(ch, sub), ult = s.partes.at(-1)[1], cx = ult > 1 ? x - mede(String(ult), sub) - 1 : x; L.push([ch, cx + 1, 36, sub]); x = Math.max(x, cx + 1 + w); }
  const ini = q ? Math.min(0, q[0]) : 0, larg = Math.max(x, q ? q[0] + q[2] : 0) - ini; let ex = Math.min(1, 104 / larg), ey = 1; if (ex < 0.74) ey = Math.max(0.78, ex / 0.74); return { L, q, ex, ey, dx: 60 - (larg / 2 + ini) * ex, dy: 52 * (1 - ey) };
}
const n2 = v => +v.toFixed(2), caixa = c => [c.q[0] * c.ex + c.dx, c.q[1] * c.ey + c.dy, c.q[2] * c.ex, c.q[3] * c.ey];
export function cartaSVG(m, conj = "revisado", cl = ""){
  const c = compor(m, conj), k = c.q && caixa(c).map(n2);
  return `<svg class="ct ${cl}" viewBox="0 0 120 188" aria-hidden="true"><rect class="mo" width="120" height="188" rx="8"/><rect class="fd" x="4" y="4" width="112" height="180" rx="4"/><g transform="translate(0 42)">${k ? `<rect class="qd" x="${k[0]}" y="${k[1]}" width="${k[2]}" height="${k[3]}"/>` : ""}${(c.r || []).map(r => `<path class="ri0" d="M${r[0]} ${r[1]}L${r[2]} ${r[3]}"/><path class="ri" d="M${r[0]} ${r[1]}L${r[2]} ${r[3]}"/>`).join("")}<g transform="translate(${n2(c.dx)} ${n2(c.dy)}) scale(${n2(c.ex * 1000) / 1000} ${n2(c.ey * 1000) / 1000})">${c.L.map(([t, x, y, s]) => `<text x="${n2(x)}" y="${y}" font-size="${s}">${t}</text>`).join("")}</g></g></svg>`;
}
const HEX = "M60 48 100 71V117L60 140 20 117V71Z";
export const versoSVG = (cl = "") => `<svg class="ct vs ${cl}" viewBox="0 0 120 188" aria-hidden="true"><rect class="mo" width="120" height="188" rx="8"/><rect class="fd" x="4" y="4" width="112" height="180" rx="4"/><path class="tr" d="${HEX}M60 48V22M60 140V166M100 71 116 62M20 71 4 62M100 117 116 126M20 117 4 126"/><path class="hx" d="M60 58 91 76V112L60 130 29 112V76Z"/><text x="${n2(60 - mede("NOX", 25) / 2)}" y="103" font-size="25">NOX</text></svg>`;
/* a mesma carta em canvas, para o 3D. m = null desenha o verso */
export function pintar(cv, m, conj, w = 256){
  const k = w / 120, x = cv.getContext("2d"); cv.width = w; cv.height = Math.round(188 * k); x.scale(k, k); x.fillStyle = "#363435"; x.fillRect(0, 0, 120, 188); x.fillStyle = "#f87600"; x.fillRect(4, 4, 112, 180); x.lineJoin = "round";
  const letra = (t, a, b, s) => { x.font = `900 ${s}px ${FAM}`; x.lineWidth = 3.4; x.strokeStyle = "#363435"; x.strokeText(t, a, b); x.fillStyle = "#fff"; x.fillText(t, a, b); };
  if (m === null) { x.strokeStyle = "#ffd9b0"; x.lineWidth = 3; x.stroke(new Path2D(`${HEX}M60 48V22M60 140V166M100 71 116 62M20 71 4 62M100 117 116 126M20 117 4 126`)); x.fillStyle = "#363435"; x.fill(new Path2D("M60 58 91 76V112L60 130 29 112V76Z")); letra("NOX", 60 - mede("NOX", 25) / 2, 103, 25); return cv; }
  const c = compor(m, conj); x.translate(0, 42); if (c.q) { x.strokeStyle = "#363435"; x.lineWidth = 3.4; x.strokeRect(...caixa(c)); }
  (c.r || []).forEach(r => [["#363435", 6.5], ["#fff", 3.6]].forEach(([co, l]) => { x.strokeStyle = co; x.lineWidth = l; x.beginPath(); x.moveTo(r[0], r[1]); x.lineTo(r[2], r[3]); x.stroke(); })); x.translate(c.dx, c.dy); x.scale(c.ex, c.ey); c.L.forEach(l => letra(...l)); return cv;
}
