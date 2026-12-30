/* OxiNomes · o progresso do estudante, um só para as duas páginas: a do jogo (index.html) e a das moléculas (lab.html). Fica na conta do GEPTEC.
   Ao passar de uma página para a outra, o estado vai pela sessão da aba: assim a conta não devolve um progresso de segundos atrás. */
import { NOVO } from "./xp.js"; import { FUNCOES7 } from "./cartas.js"; import { MOL } from "./moleculas.js";
export const ID = "oxinomes", P = NOVO(); const CHAVE = "oxinomes_passagem", quem = () => window.GEPTEC_AUTH?.usuario?.id || 0;
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, num = x => Math.max(0, Math.floor(+x) || 0), nums = x => Object.fromEntries(Object.entries(obj(x)).map(([k, v]) => [k, num(v)]).filter(([, v]) => v)), textos = x => [...new Set((Array.isArray(x) ? x : []).filter(t => typeof t === "string"))], mols = x => [...new Set((Array.isArray(x) ? x : []).filter(k => MOL[k]))];
export function preencher(d){ d = obj(d); const g = obj(d.jogos);
  return Object.assign(P, { pts: nums(d.pts), unid: nums(d.unid), top: Object.fromEntries(Object.entries(obj(d.top)).filter(([k, v]) => FUNCOES7[k] && Array.isArray(v)).map(([k, v]) => [k, [num(v[0]), num(v[1])]])), lidos: mols(d.lidos), usadas: mols(d.usadas), rever: mols(d.rever), lab: mols(d.lab), mont: mols(d.mont), selos: nums(d.selos), treino: nums(d.treino), vistas: [...new Set((Array.isArray(d.vistas) ? d.vistas : []).filter(t => typeof t === "string"))], jogos: { fim: num(g.fim), pc: num(g.pc), grupos: num(g.grupos), venceu: num(g.venceu) },
    trilha: d.trilha === "vestibular" ? "vestibular" : "medio", unidades: obj(d.unidades), sab: textos(d.sab), quem: num(d.quem), desafios: textos(d.desafios), investigacoes: obj(d.investigacoes), mundo: obj(d.mundo) }); }
export const salvar = () => window.GEPTEC_AUTH?.salvarProgresso(ID);
const passagem = () => { try { const x = JSON.parse(sessionStorage.getItem(CHAVE)); return x && x.u === quem() && (!x.u || Date.now() - x.t < 60000) ? x.d : null; } catch (e) { return null; } };
addEventListener("pagehide", () => { try { sessionStorage.setItem(CHAVE, JSON.stringify({ u: quem(), t: Date.now(), d: P })); } catch (e) { /* sem armazenamento */ } });
/* aoChegar: desenhar de novo quando o progresso da conta chega depois da página */
export function ligar(aoChegar){ const s = passagem(); if (s) preencher(s); window.GEPTEC_AUTH?.progresso(ID, { obter: () => P, aplicar: d => { const s = passagem(); try { sessionStorage.removeItem(CHAVE); } catch (e) { /* idem */ } preencher(s || d); aoChegar(); if (s) salvar(); } }); }
