/* =========================================================
   NitrogenoDados 3D · desenho da estrutura que o jogador montou (SVG)
   As coordenadas 2D vêm da OpenChemLib (a mesma biblioteca do 3D do OrganiLab), e o desenho é o
   mesmo da biblioteca de moléculas (organica/js/desenho2d.js): grupo funcional destacado em cor e,
   no resultado, a cadeia principal numerada como a IUPAC numera.
   Sem a biblioteca (navegador antigo), fica a descrição em texto.
   ========================================================= */
import { montar, INFIXOS, FUNCOES, RAMO_NOME, CLASSES, grupoDe } from "./quimica.js";
import { svg2D } from "../../../organica/js/desenho2d.js";
import { normalizar2D } from "../../../organica/js/quim3d.js";
import { funcoes } from "../../../organica/js/estrutura.js";

let OCL = null;
/* carrega a biblioteca uma vez; depois o desenho é imediato */
export async function prontoDesenho() {
  if (OCL) return true;
  try { const q3 = await import("../../../organica/js/quim3d.js"); OCL = await q3.carregarOCL(); return true; } catch (e) { console.warn(e); return false; }
}
const Z = { C: 6, N: 7, O: 8 };
/* coordenadas 2D com a mesma ordem de átomos da estrutura */
export function com2D(m) {
  const M = new OCL.Molecule(m.atomos.length + 1, m.ligacoes.length + 1);
  m.atomos.forEach(a => { const k = M.addAtom(Z[a.el]); if (a.q) M.setAtomCharge(k, a.q); });
  m.ligacoes.forEach(l => { const b = M.addBond(l.a, l.b); M.setBondOrder(b, l.ordem); });
  M.inventCoordinates();
  const d = { atomos: m.atomos.map((a, i) => ({ ...a, x: M.getAtomX(i), y: M.getAtomY(i) })), ligacoes: m.ligacoes.map(l => ({ ...l })) };
  normalizar2D(d);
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
  const F = cad.fn ? FUNCOES[cad.fn] : null, partes = [];
  partes.push(`Cadeia de ${cad.n} carbono${cad.n > 1 ? "s" : ""}`);
  if (cad.lig !== "an" && cad.pos) partes.push(`ligação ${INFIXOS[cad.lig].ligacao} entre os carbonos ${cad.pos} e ${cad.pos + 1}`);
  (cad.ramos || []).forEach(r => partes.push(`radical ${RAMO_NOME[r.tam]} no carbono ${r.pos}`));
  const ns = cad.nsub || [];
  if (F) partes.push(`${F.nome.toLowerCase()}${cad.fn === "amina" ? ` ${CLASSES[1 + ns.length].nome}` : ""} (${grupoDe(cad)}) no C${F.ponta ? 1 : cad.fpos}${F.ponta ? ", que é o carbono do grupo" : ""}${ns.length ? `, com ${ns.map(t => RAMO_NOME[t]).join(" e ")} no nitrogênio` : ""}`);
  return partes.join(", ") + ".";
}
