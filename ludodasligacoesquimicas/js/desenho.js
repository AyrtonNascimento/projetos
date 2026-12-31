/* Ludo das Ligações Químicas · desenho do tabuleiro (SVG) e das peças.
   Cada base tem cor, símbolo (círculo, hexágono, quadrado, triângulo) e textura própria: a cor nunca é a única pista. */
import { BASES, INFO, PERCURSO, SAIDA, AS_CASAS, CQ, absoluta, ULTIMA, GEO, N, NB, TODAS } from "./tabuleiro.js";
const Q = 10;                                                         // tamanho de uma casa no viewBox

export function simbolo(tipo, cx, cy, r, cor, extra = ""){
  if (tipo === "circulo") return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${cor}" ${extra}/>`;
  if (tipo === "quadrado") return `<rect x="${cx - r * 0.86}" y="${cy - r * 0.86}" width="${r * 1.72}" height="${r * 1.72}" rx="${r * 0.18}" fill="${cor}" ${extra}/>`;
  if (tipo === "losango") return `<path d="M${cx} ${cy - r}L${cx + r * 0.82} ${cy}L${cx} ${cy + r}L${cx - r * 0.82} ${cy}Z" fill="${cor}" ${extra}/>`;
  if (tipo === "estrela") { const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r * 1.05; return `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`; }); return `<path d="M${p.join("L")}Z" fill="${cor}" ${extra}/>`; }
  if (tipo === "triangulo") return `<path d="M${cx} ${cy - r}L${cx + r * 0.98} ${cy + r * 0.72}H${cx - r * 0.98}Z" fill="${cor}" ${extra}/>`;
  const p = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`; });
  return `<path d="M${p.join("L")}Z" fill="${cor}" ${extra}/>`;
}
const TEXTURA = {
  azul: `<path d="M-1 1l2-2M0 4l4-4M3 5l2-2" stroke="#fff" stroke-width=".7"/>`,
  roxo: `<circle cx="2" cy="2" r=".75" fill="#fff"/>`,
  vermelho: `<rect width="2" height="2" fill="#fff"/><rect x="2" y="2" width="2" height="2" fill="#fff"/>`,
  verde: `<path d="M0 1h4M0 3h4" stroke="#fff" stroke-width=".6"/>`,
  laranja: `<path d="M-1 3l2 2M0 0l4 4M3 -1l2 2" stroke="#fff" stroke-width=".7"/>`,
  amarelo: `<path d="M0 3l1-2 1 2 1-2 1 2" fill="none" stroke="#fff" stroke-width=".6"/>`
};
const coroa = (x, y) => `<g transform="translate(${x} ${y})" aria-hidden="true"><path d="M-3.4 1.6 -3.8 -2.2 -1.6 -0.4 0 -3 1.6 -0.4 3.8 -2.2 3.4 1.6Z" fill="#111"/><rect x="-3.5" y="2.1" width="7" height="1.2" rx=".5" fill="#111"/></g>`;
const questao = (x, y) => `<g transform="translate(${x} ${y})" aria-hidden="true"><circle r="3.4" fill="#fde2ef" stroke="#e5157a" stroke-width=".6"/><text y="1.9" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="5.4" fill="#e5157a">?</text></g>`;
const NOMES_N = { 4: "quatro", 5: "cinco", 6: "seis" };

/* o Tabuleiro Atômico: núcleo (ZF) no centro, um orbital por base e as Bases Químicas entre os orbitais */
export function tabuleiroSVG(){
  const G = GEO, W = G.tam * Q, C = G.C * Q, P = ([x, y]) => [C + x * Q, C + y * Q], r = Q * 0.44;
  const f = n => n.toFixed(2);
  const defs = TODAS.map(b => `<pattern id="tx-${b}" width="4" height="4" patternUnits="userSpaceOnUse"><g opacity=".4">${TEXTURA[b]}</g></pattern>`).join("")
    + `<radialGradient id="tabFundo" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4eaf8"/></radialGradient>`
    + `<radialGradient id="tabNuc" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fff7e0"/><stop offset="1" stop-color="#ffd98a"/></radialGradient>`;
  const desc = `Tabuleiro Atômico com ${NOMES_N[NB]} Bases Químicas: ${BASES.map(b => `${INFO[b].nome.toLowerCase()} (${INFO[b].forma})`).join(", ")}. `
    + `O percurso tem ${N} casas no sentido horário e passa pelos orbitais do átomo, com coroas nas saídas e ${Object.keys(CQ).length} Casas de Questão. `
    + `No eixo de cada orbital fica a Área de Segurança de 5 casas da base; o núcleo, no centro, é a Zona Final.`;
  let s = `<svg class="tab-svg" viewBox="0 0 ${W} ${W}" role="img" aria-labelledby="tabTit tabDesc"><title id="tabTit">Tabuleiro do Ludo das Ligações Químicas</title>
  <desc id="tabDesc">${desc}</desc><defs>${defs}</defs>
  <rect width="${W}" height="${W}" rx="8" fill="url(#tabFundo)"/>`;
  /* órbitas decorativas (camadas eletrônicas) */
  [G.rin + 1.6, G.rin + 3.6, G.rin + 5.8].forEach((rr, i) => { s += `<circle cx="${C}" cy="${C}" r="${f(rr * Q)}" fill="none" stroke="#9fb0d8" stroke-width=".5" stroke-dasharray="${i === 1 ? "2 2" : "1 3"}" opacity=".8"/>`; });
  /* os orbitais: lóbulos com a cor clara da base dona */
  BASES.forEach((b, j) => {
    const a = G.ang[j], [x, y] = P(G.ponto(a, G.rin + 2.5)), L = (5 + 1.4) / 2 * Q;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(L)}" ry="${f(1.75 * Q)}" transform="rotate(${a} ${f(x)} ${f(y)})" fill="${INFO[b].clara}" stroke="${INFO[b].escura}" stroke-width=".9"/>`;
  });
  /* o trilho do percurso, por baixo das casas */
  s += `<path d="M${G.percurso.map(([l, c]) => `${f((c + 0.5) * Q)} ${f((l + 0.5) * Q)}`).join("L")}Z" fill="none" stroke="#5b6a96" stroke-width="1.1" stroke-linejoin="round" opacity=".55"/>`;
  /* núcleo: Zona Final, com um setor de cada base */
  const rn = (G.rin - 0.55) * Q;
  BASES.forEach((b, j) => {
    const a1 = G.ang[j] - 180 / NB, a2 = G.ang[j] + 180 / NB, p1 = [C + rn * Math.cos(a1 * Math.PI / 180), C + rn * Math.sin(a1 * Math.PI / 180)], p2 = [C + rn * Math.cos(a2 * Math.PI / 180), C + rn * Math.sin(a2 * Math.PI / 180)];
    const d = `M${C} ${C}L${f(p1[0])} ${f(p1[1])}A${f(rn)} ${f(rn)} 0 0 1 ${f(p2[0])} ${f(p2[1])}Z`;
    s += `<path d="${d}" fill="${INFO[b].cor}" stroke="#111" stroke-width=".6"/><path d="${d}" fill="url(#tx-${b})"/>`;
  });
  s += `<circle cx="${C}" cy="${C}" r="${f(rn * 0.46)}" fill="url(#tabNuc)" stroke="#111" stroke-width=".7"/><text x="${C}" y="${f(C + 1.9)}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="5.2" fill="#111">ZF</text>`;
  /* as casas */
  const bola = (l, c, fill, extra = "") => `<circle cx="${f((c + 0.5) * Q)}" cy="${f((l + 0.5) * Q)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
  G.percurso.forEach(([l, c], i) => {
    const ent = BASES.find(b => absoluta(b, ULTIMA) === i);
    s += ent ? bola(l, c, INFO[ent].cor, `stroke="#111" stroke-width=".8"`) + bola(l, c, `url(#tx-${ent})`) : bola(l, c, "#fff", `stroke="#1d2440" stroke-width=".8"`);
    const cx = (c + 0.5) * Q, cy = (l + 0.5) * Q;
    if (BASES.some(b => SAIDA[b] === i)) s += coroa(cx, cy);
    if (CQ[i]) s += questao(cx, cy);
  });
  for (const b of BASES) AS_CASAS[b].forEach(([l, c]) => { s += bola(l, c, INFO[b].cor, `stroke="#111" stroke-width=".8"`) + bola(l, c, `url(#tx-${b})`); });
  /* as Bases Químicas */
  for (const b of BASES) {
    const I = INFO[b], [x, y] = P(G.bq[b]), R = G.RB * Q;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R)}" fill="${I.cor}" stroke="#111" stroke-width="1"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(R)}" fill="url(#tx-${b})"/>
    <circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.74)}" fill="#fff" stroke="#111" stroke-width=".8"/>`;
    [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => { s += `<circle cx="${f(x + dx * R * 0.42)}" cy="${f(y + dy * R * 0.42)}" r="${f(R * 0.2)}" fill="${I.clara}" stroke="${I.escura}" stroke-width=".6"/>`; });
    s += simbolo(I.simbolo, x, y, R * 0.17, I.cor, `stroke="#111" stroke-width=".5"`);
  }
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
