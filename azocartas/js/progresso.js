/* AzoCartas · o progresso do estudante, um só para as duas páginas: a do jogo (index.html) e a do laboratório (lab.html).
   Ao passar de uma página para a outra, o estado vai pela sessão da aba: assim a conta não devolve um progresso de segundos atrás. */
import { NOVO } from "./xp.js"; import { FUNCOES } from "./cartas.js"; import { MOL } from "./moleculas.js";
export const ID = "azocartas", P = NOVO(); const CHAVE = "azocartas_passagem", quem = () => window.GEPTEC_AUTH?.usuario?.id || 0;
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, lista = x => Array.isArray(x) ? x : [], num = x => Math.max(0, Math.floor(+x) || 0), textos = x => [...new Set(lista(x).filter(t => typeof t === "string"))];
const nums = x => Object.fromEntries(Object.entries(obj(x)).map(([k, v]) => [k, num(v)]).filter(([, v]) => v)), mols = x => [...new Set(lista(x).filter(k => MOL[k]))];
export function preencher(d){ d = obj(d); const g = obj(d.jogos);
  return Object.assign(P, { pts: obj(d.pts), unid: obj(d.unid), top: Object.fromEntries(Object.entries(obj(d.top)).filter(([k, v]) => FUNCOES[k] && Array.isArray(v))), grupos: mols(d.grupos), usadas: mols(d.usadas), rever: mols(d.rever), selos: nums(d.selos), treino: nums(d.treino), jogos: { fim: num(g.fim), pc: num(g.pc), grupos: num(g.grupos), venceu: num(g.venceu) },
    trilha: d.trilha === "vestibular" ? "vestibular" : "medio", vistas: textos(d.vistas), unidades: obj(d.unidades), sab: textos(d.sab), quem: num(d.quem), desafios: textos(d.desafios), investigacoes: obj(d.investigacoes), mundo: obj(d.mundo) }); }
const passagem = () => { try { const x = JSON.parse(sessionStorage.getItem(CHAVE)); return x && x.u === quem() && (!x.u || Date.now() - x.t < 60000) ? x.d : null; } catch (e) { return null; } };
addEventListener("pagehide", () => { try { sessionStorage.setItem(CHAVE, JSON.stringify({ u: quem(), t: Date.now(), d: P })); } catch (e) { /* sem armazenamento */ } });
export const salvar = () => window.GEPTEC_AUTH?.salvarProgresso(ID);
/* aoChegar: desenhar de novo quando o progresso da conta chega depois da página */
export function ligar(aoChegar){ const s = passagem(); if (s) preencher(s); window.GEPTEC_AUTH?.progresso(ID, { obter: () => P, aplicar: d => { const s = passagem(); try { sessionStorage.removeItem(CHAVE); } catch (e) { /* idem */ } preencher(s || d); aoChegar(); if (s) salvar(); } }); }
