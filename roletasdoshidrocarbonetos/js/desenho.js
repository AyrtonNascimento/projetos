/* =========================================================
   Roletas dos Hidrocarbonetos · desenho da estrutura (SVG)
   Fórmula estrutural condensada no estilo do capítulo: a cadeia montada fica na horizontal e cada ramo
   desce (ou sobe) do carbono onde foi preso. Opcionalmente destaca a cadeia principal e numera os carbonos
   como a IUPAC numera (isso vem do motor do OrganiLab, não de uma regra própria).
   ========================================================= */
import { montar, hidrogenios, sub, INFIXOS } from "./quimica.js?v=20261227d";

const W = 62, V = 58;
const grupo = (h, esquerda) => h === 0 ? "C" : esquerda ? `H${h > 1 ? sub(h) : ""}C` : `CH${h > 1 ? sub(h) : ""}`;

/* opções: { principal: [índices na ordem da numeração], destacar: bool, numerar: bool, titulo } */
export function estruturaSVG(cad, { principal = null, numerar = false, titulo = "Estrutura" } = {}) {
  const m = montar(cad), h = hidrogenios(m), pos = [];
  const x0 = 46, yMeio = 40 + V * 1.2;
  for (let i = 0; i < cad.n; i++) pos[i] = { x: x0 + i * W, y: yMeio };
  // em que lado cada ramo fica
  const ramos = cad.ramos || [], lado = [];
  ramos.forEach((r, k) => {
    if (!k) { lado[k] = 1; return; }
    const r0 = ramos[0], a0 = r0.pos, a1 = r0.pos + r0.tam - 1, b0 = r.pos, b1 = r.pos + r.tam - 1;
    lado[k] = a1 < b0 || b1 < a0 ? 1 : -1;   // se os ramos se cruzariam embaixo, o segundo sobe
  });
  let idx = cad.n;
  ramos.forEach((r, k) => {
    const base = pos[r.pos - 1];
    for (let j = 0; j < r.tam; j++) pos[idx++] = { x: base.x + j * W, y: base.y + lado[k] * V };
  });
  const xs = pos.map(p => p.x), ys = pos.map(p => p.y);
  const minY = Math.min(...ys) - 34, maxY = Math.max(...ys) + 30, maxX = Math.max(...xs) + 46;
  const ordemNum = principal ? Object.fromEntries(principal.map((a, k) => [a, k + 1])) : {};
  let s = "";
  // ligações
  m.ligacoes.forEach(l => {
    const a = pos[l.a], b = pos[l.b], vertical = a.x === b.x;
    const dx = vertical ? 0 : 22, dy = vertical ? 15 : 0;
    const x1 = a.x + (b.x > a.x ? dx : 0), x2 = b.x - (b.x > a.x ? dx : 0), y1 = a.y + Math.sign(b.y - a.y) * dy, y2 = b.y - Math.sign(b.y - a.y) * dy;
    const linhas = l.ordem === 1 ? [0] : l.ordem === 2 ? [-3.5, 3.5] : [-5.5, 0, 5.5];
    linhas.forEach(o => { s += `<line x1="${x1 + (vertical ? o : 0)}" y1="${y1 + (vertical ? 0 : o)}" x2="${x2 + (vertical ? o : 0)}" y2="${y2 + (vertical ? 0 : o)}" class="lg${l.ordem > 1 ? " mult" : ""}"/>`; });
  });
  // grupos (CH₃, CH₂, CH, C)
  pos.forEach((p, i) => {
    const esquerda = i === 0 && cad.n > 1;
    const txt = grupo(h[i], esquerda), noP = principal && principal.includes(i);
    if (noP) s += `<rect x="${p.x - 24}" y="${p.y - 15}" width="48" height="30" rx="8" class="princ"/>`;
    s += `<text x="${p.x}" y="${p.y}" class="gr${noP ? " noP" : ""}">${txt}</text>`;
    if (numerar && ordemNum[i]) s += `<circle cx="${p.x + 22}" cy="${p.y - 18}" r="9" class="loc"/><text x="${p.x + 22}" y="${p.y - 18}" class="loc-t">${ordemNum[i]}</text>`;
  });
  const fala = principal ? `${titulo}. Cadeia principal destacada, com ${principal.length} carbonos numerados.` : titulo;
  return `<svg class="estrutura" viewBox="0 ${minY} ${maxX} ${maxY - minY}" role="img" aria-label="${fala}"><title>${fala}</title>${s}</svg>`;
}

/* descrição em texto da estrutura (alternativa textual para leitor de tela) */
export function descrever(cad) {
  const m = montar(cad), h = hidrogenios(m), lig = INFIXOS[cad.lig];
  const partes = [];
  for (let i = 0; i < cad.n; i++) partes.push(`carbono ${i + 1} com ${h[i]} hidrogênio${h[i] === 1 ? "" : "s"}`);
  let t = `Cadeia de ${cad.n} carbono${cad.n > 1 ? "s" : ""}: ${partes.join("; ")}.`;
  if (cad.lig !== "an") t += ` Ligação ${lig.ligacao} entre os carbonos ${cad.pos} e ${cad.pos + 1} (contando da esquerda).`;
  (cad.ramos || []).forEach((r, k) => { t += ` Ramo ${k + 1}: ${r.tam} carbono${r.tam > 1 ? "s" : ""} preso no carbono ${r.pos}.`; });
  return t;
}
