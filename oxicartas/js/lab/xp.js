/* OxiCartas · Jornada do Oxigênio: pontos, níveis, estrelas e medalhas, calculados do progresso. Sem DOM.
   O total é um só: o que se ganha com as cartas (../xp.js) e o que se ganha na Jornada fazem crescer a mesma cadeia. */
import { UNIDADES, MODULOS, TRILHAS, resumoUnidade } from "./conteudo/indice.js"; import { xpCartas } from "../xp.js";
export const NIVEIS = [["Metanol", 0], ["Etanol", 100], ["Propanal", 250], ["Propanona", 500], ["Butan-1-ol", 900], ["Pentanoato", 1400], ["Hexanal", 2000], ["Heptanona", 2800], ["Octanol", 3800], ["Decanoato", 5000]];
export const PONTOS = { passo: 5, hip: 5, certa: 10, ativ: 10, refl: 15, vista: 2, quem: 5, sab: 5 };
export const ROTULO = { passo: "passo da unidade", hip: "hipótese registrada", certa: "resposta certa", ativ: "atividade concluída", refl: "reflexão escrita", vista: "molécula explorada", quem: "jogo Quem fez isso?", sab: "cientista ouvido" };
const escrito = r => !!(r && (r.t || "").trim().length >= 20), vals = o => Object.values(o || {}).filter(x => x && typeof x === "object"), soma = o => Object.values(o).reduce((a, b) => a + b, 0);
/* mel = maior número de acertos já obtido: refazer as questões não tira pontos */
export const certasDe = r => Math.max(+(r && r.mel) || 0, Object.values((r && r.q) || {}).filter(Boolean).length);
export function xpUnidade(r){ if (!r) return {}; const p = Math.min(8, (r.p || []).length); return { passo: p * PONTOS.passo, hip: r.h !== undefined ? PONTOS.hip : 0, certa: Math.min(8, certasDe(r)) * PONTOS.certa, ativ: Math.min(6, (r.a || []).length) * PONTOS.ativ, refl: escrito(r) ? PONTOS.refl : 0 }; }
export const totalUnidade = r => soma(xpUnidade(r));
function partesJornada(P){ const s = {}; vals(P.unidades).forEach(r => Object.entries(xpUnidade(r)).forEach(([k, v]) => { s[k] = (s[k] || 0) + v; })); s.vista = (P.vistas || []).length * PONTOS.vista; s.quem = Math.min(8, +P.quem || 0) * PONTOS.quem; s.sab = (P.sab || []).length * PONTOS.sab; return s; }
export const xpJornada = P => soma(partesJornada(P));
export function xp(P){ const partes = { ...partesJornada(P), cartas: xpCartas(P) }; return { total: soma(partes), partes }; }
export function nivel(total){ let n = 0; while (n + 1 < NIVEIS.length && total >= NIVEIS[n + 1][1]) n++; const prox = NIVEIS[n + 1]; return { n: n + 1, nome: NIVEIS[n][0], prox: prox ? prox[0] : null, falta: prox ? prox[1] - total : 0, frac: prox ? (total - NIVEIS[n][1]) / (prox[1] - NIVEIS[n][1]) : 1 }; }
/* três estrelas: percorrer os oito passos; acertar 70% das questões; acertar todas e escrever a reflexão */
export function estrelas(r){ if (!r) return [false, false, false]; const t = resumoUnidade(r).total, c = certasDe(r); return [(r.p || []).length >= 8, t > 0 && c / t >= 0.7, t > 0 && c >= t && escrito(r)]; }
export function medalhas(P){ const us = vals(P.unidades), M = (id, t, d, v, n) => ({ id, t, d, v: Math.min(v, n), n, ok: v >= n });
  return [M("primeira", "Primeira ligação", "Concluir uma unidade", us.filter(r => resumoUnidade(r).feita).length, 1), M("hipoteses", "Mente curiosa", "Registrar 10 hipóteses", us.filter(r => r.h !== undefined).length, 10), M("estrelas", "Constelação", "Ganhar 3 estrelas em 5 unidades", us.filter(r => estrelas(r).every(Boolean)).length, 5),
    M("cartas", "Mão boa nas cartas", "Terminar 5 rodadas do jogo", P.jogos.fim, 5), M("olho", "Olho no oxigênio", "Achar o grupo de 14 estruturas", P.grupos.length, 14), M("mundo", "Jornada completa", "Carimbar os seis mundos", mundos(P).filter(m => m.feitas === m.us.length).length, 6), M("escuta", "Boa companhia", "Ouvir ou ler todos os cientistas", (P.sab || []).length, 10), M("colecao", "Coleção", "Explorar 20 moléculas", (P.vistas || []).length, 20)]; }
/* carimbo do mundo: todas as unidades da trilha concluídas */
export const mundos = P => MODULOS.map(m => { const us = UNIDADES.filter(u => u.mod === m.id && (P.trilha === "vestibular" || u.n !== "vestibular")); return { ...m, us, feitas: us.filter(u => resumoUnidade(P.unidades[u.id]).feita).length }; }).filter(m => m.us.length);
export { TRILHAS };
