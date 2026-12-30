/* OxiNomes · o progresso do estudante, guardado na conta do GEPTEC, com cópia neste aparelho para o uso sem internet. */
import { NOVO } from "./xp.js"; import { FUNCOES7 } from "./cartas.js"; import { MOL } from "./moleculas.js";
export const ID = "oxinomes", P = NOVO();
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, num = x => Math.max(0, Math.floor(+x) || 0), nums = x => Object.fromEntries(Object.entries(obj(x)).map(([k, v]) => [k, num(v)]).filter(([, v]) => v)), mols = x => [...new Set((Array.isArray(x) ? x : []).filter(k => MOL[k]))];
export function preencher(d){ d = obj(d); const g = obj(d.jogos);
  return Object.assign(P, { pts: nums(d.pts), unid: nums(d.unid), top: Object.fromEntries(Object.entries(obj(d.top)).filter(([k, v]) => FUNCOES7[k] && Array.isArray(v)).map(([k, v]) => [k, [num(v[0]), num(v[1])]])), lidos: mols(d.lidos), usadas: mols(d.usadas), rever: mols(d.rever), lab: mols(d.lab), mont: mols(d.mont), selos: nums(d.selos), treino: nums(d.treino), jogos: { fim: num(g.fim), pc: num(g.pc), grupos: num(g.grupos), venceu: num(g.venceu) } }); }
export const salvar = () => window.GEPTEC_AUTH?.salvarProgresso(ID);
export const ligar = aoChegar => window.GEPTEC_AUTH?.progresso(ID, { obter: () => P, aplicar: d => { preencher(d); aoChegar(); } });
