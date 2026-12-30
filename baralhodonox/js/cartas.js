/* Baralho do NOX Digital · as 56 cartas, na ordem das quatro pranchas (14 em cada; as duas deitadas são a 13ª e a 14ª).
   A química (NOX, conta, regra e dicas) vem do DOMINOX, que tem as mesmas 28 espécies. Nada de gabarito digitado. Sem DOM. */
import { ESPECIES, noxDe, ehNum, sinal, html, fala, nomeDe } from "../../dominodonox/js/pecas.js";
export * from "../../dominodonox/js/pecas.js";
const T = [3, 2, "Cr2O7", -1, 6, 6, "Al2O3", -2, 4, 5, "Mn", 4, -1, "H4P2O5",
  4, "CO2", -2, "OF2", "Na4P2O7", "KCl", -1, "MnO4", "CrO3", "H2SO4", "H2", "B4O7", "COCl2", "KAlSi3O8",
  2, "O2", "N", "MgBr2", "NaCl", "Pb", 6, "H2O", "CaS", -1, "Fe2O3", "ZnO2", 4, "H2O2",
  2, -1, 7, 1, 3, -3, "NaH", 0, 0, 3, 0, "O2F2", "CO", 3];
/* A BN-47 foi impressa como +4. Em 30/12/2026 o autor confirmou que uma das cinco +4 deveria ser +3; assim as 56 fecham em 28 pares. */
export const IMPRESSA = { 47: 4 };
export const CARTAS = T.map((m, i) => ({ id: i + 1, cod: `BN-${String(i + 1).padStart(2, "0")}`, prancha: Math.floor(i / 14) + 1, m }));
export const carta = id => CARTAS[id - 1], doId = id => T[id - 1], val = id => noxDe(T[id - 1]), num = id => ehNum(T[id - 1]);
export const VALORES = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];
export const falaCarta = (id, conj) => { const m = doId(id); return ehNum(m) ? `Carta ${fala(m)}` : `Carta de fórmula: ${fala(m, conj)}`; };
/* as sete justificativas. Regra a mais que também seria verdadeira para a espécie não aparece como opção errada. */
export const JUST = { simples: "É substância simples: átomos iguais, NOX zero.", ion1: "É íon de um átomo só: o NOX é igual à carga.", soma: "É substância neutra: a soma dos NOX é zero.", ionpoli: "É íon com vários átomos: a soma dos NOX é igual à carga.",
  peroxido: "É peróxido: cada oxigênio vale −1.", hidreto: "É hidreto: ligado a metal, o hidrogênio vale −1.", fluor: "O flúor vale −1 em qualquer composto, até com oxigênio." };
export function opcoes(k, r = Math.random){ const c = ESPECIES[k].regra, fora = c === "soma" ? [] : ["soma"].filter(() => !ESPECIES[k].carga), L = Object.keys(JUST).filter(x => x !== c && !fora.includes(x)).sort(() => r() - 0.5).slice(0, 2); return [c, ...L].sort(() => r() - 0.5); }
export const resumo = m => ehNum(m) ? `<b>${sinal(m)}</b>` : `${html(m)} (${nomeDe(ESPECIES[m].el)} <b>${sinal(ESPECIES[m].nox)}</b>)`;
