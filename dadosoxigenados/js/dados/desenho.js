/* =========================================================
   OxigenoDados 3D · desenho da estrutura que o jogador montou (SVG)
   As coordenadas 2D vêm da OpenChemLib (a mesma biblioteca do 3D do OrganiLab), e o desenho é o
   mesmo da biblioteca de moléculas (organica/js/desenho2d.js): grupo funcional destacado em cor e,
   no resultado, a cadeia principal numerada como a IUPAC numera.
   Sem a biblioteca (navegador antigo), fica a descrição em texto.
   ========================================================= */
import { montar, INFIXOS, FUNCOES_D, textoPos, RAMO_NOME } from "./quimica.js";
import { svg2D } from "../../../organica/js/desenho2d.js";
import { normalizar2D } from "../../../organica/js/quim3d.js";
import { funcoes } from "../funcoes.js";

let OCL = null;
/* carrega a biblioteca uma vez; depois o desenho é imediato */
export async function prontoDesenho() {
  if (OCL) return true;
  try { const q3 = await import("../../../organica/js/quim3d.js"); OCL = await q3.carregarOCL(); return true; } catch (e) { console.warn(e); return false; }
}
const Z = { C: 6, O: 8, Na: 11 };
/* coordenadas 2D com a mesma ordem de átomos da estrutura */
export function com2D(m) {
  const M = new OCL.Molecule(m.atomos.length + 1, m.ligacoes.length + 1);
  m.atomos.forEach(a => { const k = M.addAtom(Z[a.el]); if (a.q) M.setAtomCharge(k, a.q); });
  m.ligacoes.forEach(l => { const b = M.addBond(l.a, l.b); M.setBondOrder(b, l.ordem); });
  M.inventCoordinates();
  const d = { atomos: m.atomos.map((a, i) => ({ ...a, x: M.getAtomX(i), y: M.getAtomY(i) })), ligacoes: m.ligacoes.map(l => ({ ...l })) };
  normalizar2D(d);
  // o Na⁺ fica ao lado do O⁻ (a OpenChemLib o põe solto, às vezes longe)
  const na = d.atomos.findIndex(a => a.el === "Na"), om = d.atomos.findIndex(a => a.el === "O" && a.q === -1);
  if (na >= 0 && om >= 0) {
    const c = d.ligacoes.find(l => l.a === om || l.b === om), ci = c ? (c.a === om ? c.b : c.a) : -1;
    const dx = ci >= 0 ? d.atomos[om].x - d.atomos[ci].x : 1, dy = ci >= 0 ? d.atomos[om].y - d.atomos[ci].y : 0, L = Math.hypot(dx, dy) || 1;
    d.atomos[na].x = d.atomos[om].x + dx / L * 1.25; d.atomos[na].y = d.atomos[om].y + dy / L * 1.25;
  }
  return d;
}

/* opções: { principal: [índices na ordem da numeração], numerar: bool, titulo } */
export function estruturaSVG(cad, { principal = null, numerar = false, titulo = "Estrutura" } = {}) {
  const m = montar(cad);
  if (!OCL) return `<p class="sem-des">${descrever(cad)}</p>`;
  try {
    const d = com2D(m), numeros = numerar && principal ? Object.fromEntries(principal.map((i, k) => [i, k + 1])) : null;
    const destaque = funcoes(d).filter(f => f.f);
    return svg2D(d, { rotulo: `${titulo}. ${descrever(cad)}`, destaque, numeros, maxEsc: 1.5 });
  } catch (e) { console.warn(e); return `<p class="sem-des">${descrever(cad)}</p>`; }
}

/* descrição em texto, para leitores de tela */
export function descrever(cad) {
  const F = cad.fn ? FUNCOES_D[cad.fn] : null, partes = [];
  if (F && F.tipo === "anel") partes.push(`Anel benzênico (6 carbonos) com o –OH no carbono 1${cad.n > 6 ? ` e uma cadeia lateral de ${cad.n - 6} carbono${cad.n > 7 ? "s" : ""} em ${textoPos(cad.fn, cad.fpos)}` : ""}`);
  else partes.push(`Cadeia de ${cad.n} carbono${cad.n > 1 ? "s" : ""}`);
  if (cad.lig !== "an" && cad.pos) partes.push(`ligação ${INFIXOS[cad.lig].ligacao} entre os carbonos ${cad.pos} e ${cad.pos + 1}`);
  (cad.ramos || []).forEach(r => partes.push(`radical ${RAMO_NOME[r.tam]} no carbono ${r.pos}`));
  if (F && F.tipo !== "anel") partes.push(`${F.nome.toLowerCase()} (${F.grupo}) ${F.tipo === "ponte" ? "" : "no "}${textoPos(cad.fn, cad.fpos)}`);
  return partes.join(", ") + ".";
}
