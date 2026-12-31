/* Ludo das Ligações Químicas · desenho do tabuleiro (SVG) e das peças.
   Cada base tem cor, símbolo (círculo, hexágono, quadrado, triângulo) e textura própria: a cor nunca é a única pista. */
import { BASES, INFO, PERCURSO, SAIDA, AS_CASAS, CQ, absoluta, ULTIMA } from "./tabuleiro.js";
const Q = 10;                                                         // tamanho de uma casa no viewBox (150 × 150)

export function simbolo(tipo, cx, cy, r, cor, extra = ""){
  if (tipo === "circulo") return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${cor}" ${extra}/>`;
  if (tipo === "quadrado") return `<rect x="${cx - r * 0.86}" y="${cy - r * 0.86}" width="${r * 1.72}" height="${r * 1.72}" rx="${r * 0.18}" fill="${cor}" ${extra}/>`;
  if (tipo === "triangulo") return `<path d="M${cx} ${cy - r}L${cx + r * 0.98} ${cy + r * 0.72}H${cx - r * 0.98}Z" fill="${cor}" ${extra}/>`;
  const p = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`; });
  return `<path d="M${p.join("L")}Z" fill="${cor}" ${extra}/>`;
}
const TEXTURA = {
  azul: `<path d="M-1 1l2-2M0 4l4-4M3 5l2-2" stroke="#fff" stroke-width=".7"/>`,
  roxo: `<circle cx="2" cy="2" r=".75" fill="#fff"/>`,
  vermelho: `<rect width="2" height="2" fill="#fff"/><rect x="2" y="2" width="2" height="2" fill="#fff"/>`,
  verde: `<path d="M0 1h4M0 3h4" stroke="#fff" stroke-width=".6"/>`
};
const coroa = (x, y) => `<g transform="translate(${x} ${y})" aria-hidden="true"><path d="M-3.4 1.6 -3.8 -2.2 -1.6 -0.4 0 -3 1.6 -0.4 3.8 -2.2 3.4 1.6Z" fill="#111"/><rect x="-3.5" y="2.1" width="7" height="1.2" rx=".5" fill="#111"/></g>`;
const questao = (x, y) => `<g transform="translate(${x} ${y})" aria-hidden="true"><circle r="3.4" fill="#fde2ef" stroke="#e5157a" stroke-width=".6"/><text y="1.9" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="5.4" fill="#e5157a">?</text></g>`;
const casa = (l, c, fill, extra = "") => `<rect x="${c * Q + 0.7}" y="${l * Q + 0.7}" width="${Q - 1.4}" height="${Q - 1.4}" rx="1.6" fill="${fill}" ${extra}/>`;

export function tabuleiroSVG(){
  const defs = BASES.map(b => `<pattern id="tx-${b}" width="4" height="4" patternUnits="userSpaceOnUse"><g opacity=".38">${TEXTURA[b]}</g></pattern>`).join("");
  let s = `<svg class="tab-svg" viewBox="0 0 150 150" role="img" aria-labelledby="tabTit tabDesc"><title id="tabTit">Tabuleiro do Ludo das Ligações Químicas</title>
  <desc id="tabDesc">Quatro Bases Químicas nos cantos: azul (círculo), roxa (hexágono), vermelha (quadrado) e verde (triângulo). O percurso tem 52 casas no sentido horário, com coroas nas saídas e 16 Casas de Questão. Cada base tem uma Área de Segurança de 5 casas que leva à Zona Final, no centro.</desc><defs>${defs}</defs>
  <rect width="150" height="150" rx="6" fill="#fff"/>`;
  const QUAD = { azul: [0, 0], roxo: [0, 9], vermelho: [9, 9], verde: [9, 0] };
  for (const b of BASES) {
    const [l, c] = QUAD[b], x = c * Q, y = l * Q, cx = x + 30, cy = y + 30, I = INFO[b];
    s += `<rect x="${x + 0.6}" y="${y + 0.6}" width="58.8" height="58.8" rx="3" fill="${I.cor}" stroke="#111" stroke-width="1"/>
    <rect x="${x + 0.6}" y="${y + 0.6}" width="58.8" height="58.8" rx="3" fill="url(#tx-${b})"/>
    <path d="M${cx} ${y + 3}L${x + 57} ${cy}L${cx} ${y + 57}L${x + 3} ${cy}Z" fill="#fff" stroke="#111" stroke-width="1"/>
    <path d="M${cx} ${y + 9}L${x + 51} ${cy}L${cx} ${y + 51}L${x + 9} ${cy}Z" fill="none" stroke="#111" stroke-width=".8"/>`;
    [[-1, 0], [0, -1], [0, 1], [1, 0]].forEach(([dl, dc]) => { s += `<rect x="${cx - 5.5 + dc * 11}" y="${cy - 5.5 + dl * 11}" width="11" height="11" fill="${I.cor}" stroke="#111" stroke-width=".8"/>`; });
    s += `<rect x="${cx - 5.5}" y="${cy - 5.5}" width="11" height="11" fill="#fff" stroke="#111" stroke-width=".8"/>`;
    const sx = b === "azul" || b === "verde" ? x + 7 : x + 53, sy = b === "azul" || b === "roxo" ? y + 7 : y + 53;
    s += simbolo(I.simbolo, sx, sy, 4.2, "#fff", `stroke="#111" stroke-width=".8"`) + `<text x="${cx}" y="${cy + 2}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="4.4" fill="#111">BQ</text>`;
  }
  s += `<rect x="59" y="0" width="32" height="150" rx="5" fill="#111"/><rect x="0" y="59" width="150" height="32" rx="5" fill="#111"/>`;
  PERCURSO.forEach(([l, c], i) => {
    const ent = BASES.find(b => absoluta(b, ULTIMA) === i);
    s += ent ? casa(l, c, INFO[ent].cor) + casa(l, c, `url(#tx-${ent})`) : casa(l, c, "#fff");
    const sai = BASES.find(b => SAIDA[b] === i); if (sai) s += coroa(c * Q + 5, l * Q + 5);
    if (CQ[i]) s += questao(c * Q + 5, l * Q + 5);
  });
  for (const b of BASES) AS_CASAS[b].forEach(([l, c]) => { s += casa(l, c, INFO[b].cor) + casa(l, c, `url(#tx-${b})`); });
  const T = { azul: "60 60 60 90", roxo: "60 60 90 60", vermelho: "90 60 90 90", verde: "60 90 90 90" };
  for (const b of BASES) { const [a, bb, cc, d] = T[b].split(" ").map(Number); s += `<path d="M${a} ${bb}L${cc} ${d}L75 75Z" fill="${INFO[b].cor}" stroke="#111" stroke-width=".8"/><path d="M${a} ${bb}L${cc} ${d}L75 75Z" fill="url(#tx-${b})"/>`; }
  s += `<circle cx="75" cy="75" r="6.2" fill="#fff" stroke="#111" stroke-width=".8"/><text x="75" y="76.9" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="5" fill="#111">ZF</text>`;
  return s + `</svg>`;
}

/* a peça: ficha (padrão), átomo ou vidraria. A torre tem duas camadas e o selo "2". */
export function pecaSVG(base, tema = "ficha", torre = false){
  const I = INFO[base], sim = simbolo(I.simbolo, 20, 19, 6.2, "#fff", `stroke="${I.escura}" stroke-width="1.4"`);
  let corpo;
  if (tema === "atomo") corpo = `<ellipse cx="20" cy="20" rx="16" ry="6.5" fill="none" stroke="${I.escura}" stroke-width="2"/><ellipse cx="20" cy="20" rx="16" ry="6.5" fill="none" stroke="${I.escura}" stroke-width="2" transform="rotate(60 20 20)"/><ellipse cx="20" cy="20" rx="16" ry="6.5" fill="none" stroke="${I.escura}" stroke-width="2" transform="rotate(-60 20 20)"/><circle cx="20" cy="20" r="9.5" fill="${I.cor}" stroke="#fff" stroke-width="2"/>${simbolo(I.simbolo, 20, 20, 4.6, "#fff")}`;
  else if (tema === "vidraria") corpo = `<path d="M15 5h10v9l9 16a4 4 0 0 1-3.5 6h-21A4 4 0 0 1 6 30l9-16Z" fill="#fff" stroke="${I.escura}" stroke-width="2"/><path d="M10.3 24h19.4l4 6.6a2.5 2.5 0 0 1-2.2 3.7H8.5a2.5 2.5 0 0 1-2.2-3.7Z" fill="${I.cor}"/>${simbolo(I.simbolo, 20, 28, 3.6, "#fff")}`;
  else corpo = `<circle cx="20" cy="22" r="15" fill="${I.escura}"/><circle cx="20" cy="19" r="15" fill="${I.cor}" stroke="#fff" stroke-width="2.2"/>${sim}`;
  const base2 = torre ? `<g transform="translate(0 6)" opacity=".95">${corpo}</g>` : "";
  const selo = torre ? `<g><circle cx="33" cy="7" r="7" fill="#111" stroke="#fff" stroke-width="1.6"/><text x="33" y="10.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="9" fill="#fff">2</text></g>` : "";
  return `<svg viewBox="0 0 40 46" aria-hidden="true">${base2}${corpo}${selo}</svg>`;
}

/* o dado: um cubo com pontos nas seis faces */
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
export const faceDado = n => `<span class="face f${n}">${Array.from({ length: 9 }, (_, i) => `<i${PIPS[n].includes(i + 1) ? ' class="p"' : ""}></i>`).join("")}</span>`;
export const dadoHTML = () => `<span class="cubo">${[1, 2, 3, 4, 5, 6].map(faceDado).join("")}</span>`;
export const GIRO = { 1: "rotateX(0deg) rotateY(0deg)", 2: "rotateX(0deg) rotateY(-90deg)", 3: "rotateX(-90deg) rotateY(0deg)", 4: "rotateX(90deg) rotateY(0deg)", 5: "rotateX(0deg) rotateY(90deg)", 6: "rotateX(180deg) rotateY(0deg)" };
