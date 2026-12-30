/* Roletas Pauling Digital · XP, missões e medalhas. Tudo se calcula do progresso guardado na conta. Sem DOM. */
import { PONTOS, CONTEXTO } from "./banco.js";
export const NOVO = () => ({ pts: {}, subs: {}, rod: 0, el: [], ctx: [], top: {}, dias: {}, mini: { quebra: 0, corrida: 0, misterio: 0 } });
const n = (P, k) => +P.pts[k] || 0;
export const MISSOES = [
  ["volta", "Primeira volta", "Conclua uma rodada", P => [P.rod, 1]], ["quatro", "Quatro cores", "Conclua uma rodada em cada subnível: s, p, d e f", P => [["s", "p", "d", "f"].filter(t => P.subs[t]).length, 4]],
  ["caixas", "Um em cada orbital", "Acerte 10 representações de orbitais", P => [n(P, "orbitais"), 10]], ["setas", "Siga as setas", "Acerte 10 distribuições eletrônicas", P => [n(P, "dist"), 10]],
  ["colecao", "Coleção de elementos", "Identifique 15 elementos diferentes", P => [P.el.length, 15]], ["endereco", "Endereço do elétron", "Acerte 10 conjuntos de números quânticos", P => [n(P, "quant"), 10]],
  ["mundo", "Química à vista", `Acerte os ${CONTEXTO.length} desafios contextualizados`, P => [P.ctx.length, CONTEXTO.length]],
  ["pecas", "Peça por peça", "Monte 8 quebra-cabeças dos orbitais", P => [P.mini.quebra, 8]], ["largada", "Volta na tabela", "Conclua 2 corridas dos elétrons", P => [P.mini.corrida, 2]], ["detetive", "Detetive dos elementos", "Descubra 8 elementos misteriosos", P => [P.mini.misterio, 8]]
].map(([id, t, d, f]) => ({ id, t, d, f }));
export const missoes = P => MISSOES.map(m => { const [v, a] = m.f(P); return { ...m, v: Math.min(v, a), a, ok: v >= a }; });
export function xp(P){ let t = 0; for (const k in PONTOS) if (k !== "missao") t += n(P, k) * PONTOS[k]; return t + (missoes(P).filter(m => m.ok).length + Object.keys(P.dias).length) * PONTOS.missao; }
const NIVEIS = [["K", 0], ["L", 150], ["M", 500], ["N", 1200], ["O", 2400], ["P", 4200], ["Q", 7000]];
export function nivel(t){ let i = 0; while (i < 6 && t >= NIVEIS[i + 1][1]) i++; const p = NIVEIS[i + 1]; return { n: i + 1, nome: `Camada ${NIVEIS[i][0]}`, falta: p ? p[1] - t : 0, frac: p ? (t - NIVEIS[i][1]) / (p[1] - NIVEIS[i][1]) : 1, prox: p ? `camada ${p[0]}` : null }; }
export const medalhas = P => [["Explorador Atômico", "Concluir a primeira rodada", P.rod, 1], ["Mestre do Subnível s", "Concluir 5 rodadas no subnível s", +P.subs.s || 0, 5], ["Especialista em Orbitais", "Acertar 15 representações de orbitais", n(P, "orbitais"), 15], ["Guardião da Regra de Hund", "Acertar 30 representações de orbitais", n(P, "orbitais"), 30], ["Mestre da Distribuição Eletrônica", "Acertar 20 distribuições", n(P, "dist"), 20], ["Explorador Quântico", "Acertar 15 conjuntos de números quânticos", n(P, "quant"), 15], ["Cientista Pauling", "Concluir todas as missões", missoes(P).filter(m => m.ok).length, MISSOES.length]].map(([t, d, v, a]) => ({ t, d, v: Math.min(v, a), a, ok: v >= a }));
