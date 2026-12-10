/* =========================================================
   Missão Geometria Molecular · estrutura de Lewis em SVG
   Usa mol.lewis = { atomos2d:[[x,y]], pares:[{atomo, angulos:[graus], radical:[graus]}], obs }
   ========================================================= */
import { esc } from "./util.js";
import { supCarga } from "./quimica.js";

export function lewisSvg(mol, { tamanho = 260 } = {}){
  if (!mol || !mol.lewis) return "";
  const L = mol.lewis, P = L.atomos2d, esc2 = 70;
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const pad = 52;
  const W = (maxX - minX) * esc2 + 2 * pad, H = (maxY - minY) * esc2 + 2 * pad;
  const X = p => pad + (p[0] - minX) * esc2, Y = p => pad + (maxY - p[1]) * esc2;
  let s = "";
  // ligações
  mol.ligacoes.forEach(l => {
    const a = P[l.a], b = P[l.b];
    const x1 = X(a), y1 = Y(a), x2 = X(b), y2 = Y(b);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const enc = 15; // recuo para não cobrir o símbolo
    const ordem = l.ordem;
    const offs = ordem === 3 ? [-5, 0, 5] : ordem === 2 ? [-3.2, 3.2] : [0];
    offs.forEach(o => s += `<line x1="${(x1 + ux * enc + nx * o).toFixed(1)}" y1="${(y1 + uy * enc + ny * o).toFixed(1)}" x2="${(x2 - ux * enc + nx * o).toFixed(1)}" y2="${(y2 - uy * enc + ny * o).toFixed(1)}"/>`);
  });
  // pares de elétrons
  const ponto = (cx, cy, ang, dist, desl) => {
    const r = ang * Math.PI / 180, ux = Math.cos(r), uy = -Math.sin(r), nx = -uy, ny = ux;
    return `<circle cx="${(cx + ux * dist + nx * desl).toFixed(1)}" cy="${(cy + uy * dist + ny * desl).toFixed(1)}" r="2.6" class="el"/>`;
  };
  L.pares.forEach(p => {
    const cx = X(P[p.atomo]), cy = Y(P[p.atomo]);
    (p.angulos || []).forEach(a => { s += ponto(cx, cy, a, 17, -4) + ponto(cx, cy, a, 17, 4); });
    (p.radical || []).forEach(a => { s += ponto(cx, cy, a, 17, 0); });
  });
  // símbolos e cargas formais
  mol.atomos.forEach((a, i) => {
    const cx = X(P[i]), cy = Y(P[i]);
    s += `<text x="${cx}" y="${cy}" class="sim${a.central ? " c" : ""}">${esc(a.el)}</text>`;
    if (a.fc) s += `<text x="${cx + 13}" y="${cy - 13}" class="fc">${a.fc > 0 ? "+" : "−"}${Math.abs(a.fc) > 1 ? Math.abs(a.fc) : ""}</text>`;
  });
  let colchete = "";
  if (mol.carga) {
    colchete = `<path d="M10 8 H4 V${H - 8} H10 M${W - 10} 8 H${W - 4} V${H - 8} H${W - 10}" class="colch"/>
      <text x="${W + 4}" y="16" class="carga">${esc(supCarga(mol.carga).replace("⁻", "−").replace("⁺", "+"))}</text>`;
  }
  const larg = Math.min(tamanho, W + 30);
  return `<svg class="lewis" viewBox="0 0 ${W + 30} ${H}" width="${larg}" role="img" aria-label="Estrutura de Lewis de ${esc(mol.formula)}">${colchete}${s}</svg>`;
}
