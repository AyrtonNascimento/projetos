/* Pontos (XP), níveis, estrelas e medalhas. Nada disso é guardado: tudo se calcula do progresso, então não se perde nem se conta duas vezes. Sem DOM. */
import { UNIDADES, MODULOS, TRILHAS, resumoUnidade } from "./conteudo/indice.js";

/* a escada carbônica e nitrogenada: cada nível acrescenta um carbono à cadeia do estudante */
export const NIVEIS = [["Metil-Base", 0], ["Et-Cadeia", 100], ["Prop-Rota", 250], ["But-Eixo", 500], ["Pent-Liga", 900], ["Hex-Anel", 1400], ["Hept-Nitrila", 2000], ["Oct-Amida", 2800], ["Azoto-Ativo", 3800], ["Mestre IUPAC", 5000]];
export const PONTOS = { passo: 5, hip: 5, certa: 10, ativ: 10, refl: 15, desafio: 20, rodada: 10, inv: 60, tema: 40, vista: 2, quem: 5, sab: 5, aula: 5, aulaCerta: 10 };
export const ROTULO = { passo: "passo da unidade", hip: "hipótese registrada", certa: "resposta certa", ativ: "atividade concluída", refl: "reflexão escrita", desafio: "desafio do construtor", rodada: "rodada certa nos dados", inv: "investigação concluída", tema: "tema do Mundo Real", vista: "molécula explorada", quem: "jogo Quem fez isso?", sab: "cientista ouvido", aula: "aula ao vivo" };

const escrito = r => !!(r && (r.t || "").trim().length >= 20), vals = o => Object.values(o || {}).filter(x => x && typeof x === "object");
export const invFeita = r => !!(r && r.h !== undefined && r.e && escrito(r)), temaFeito = r => !!(r && r.c !== undefined && escrito(r));
/* mel = maior número de acertos já obtido: refazer as questões não tira pontos */
export const certasDe = r => Math.max(+(r && r.mel) || 0, Object.values((r && r.q) || {}).filter(Boolean).length);

export function xpUnidade(r){
  if (!r) return {}; const p = Math.min(8, (r.p || []).length);
  return { passo: p * PONTOS.passo, hip: r.h !== undefined ? PONTOS.hip : 0, certa: Math.min(8, certasDe(r)) * PONTOS.certa, ativ: Math.min(6, (r.a || []).length) * PONTOS.ativ, refl: escrito(r) ? PONTOS.refl : 0 };
}
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);
export const totalUnidade = r => soma(xpUnidade(r));
export function xp(P){
  const s = {}; vals(P.unidades).forEach(r => Object.entries(xpUnidade(r)).forEach(([k, v]) => { s[k] = (s[k] || 0) + v; }));
  s.desafio = (P.desafios || []).length * PONTOS.desafio; s.rodada = Math.min(30, +(P.rodadas || {}).c || 0) * PONTOS.rodada; // até 30 rodadas certas
  s.inv = vals(P.investigacoes).filter(invFeita).length * PONTOS.inv; s.tema = vals(P.mundo).filter(temaFeito).length * PONTOS.tema;
  s.vista = (P.vistas || []).length * PONTOS.vista; s.quem = Math.min(8, +P.quem || 0) * PONTOS.quem; s.sab = (P.sab || []).length * PONTOS.sab;
  s.aula = vals(P.salas).reduce((t, r) => t + Math.min(20, +r.r || 0) * PONTOS.aula + Math.min(20, +r.c || 0) * PONTOS.aulaCerta, 0); // até 20 atividades por aula
  return { total: soma(s), partes: s };
}
export function nivel(total){
  let n = 0; while (n + 1 < NIVEIS.length && total >= NIVEIS[n + 1][1]) n++;
  const prox = NIVEIS[n + 1]; return { n: n + 1, nome: NIVEIS[n][0], prox: prox ? prox[0] : null, falta: prox ? prox[1] - total : 0, frac: prox ? (total - NIVEIS[n][1]) / (prox[1] - NIVEIS[n][1]) : 1 };
}
/* três estrelas: percorrer os oito passos; acertar 70% das questões; acertar todas e escrever a reflexão */
export function estrelas(r){
  if (!r) return [false, false, false]; const t = resumoUnidade(r).total, c = certasDe(r);
  return [(r.p || []).length >= 8, t > 0 && c / t >= 0.7, t > 0 && c >= t && escrito(r)];
}
const feita = (P, id) => resumoUnidade(P.unidades[id]).feita;
export function medalhas(P){
  const us = vals(P.unidades), est3 = us.filter(r => estrelas(r).every(Boolean)).length, hip = us.filter(r => r.h !== undefined).length + vals(P.investigacoes).filter(r => r.h !== undefined).length;
  const M = (id, t, d, v, n) => ({ id, t, d, v: Math.min(v, n), n, ok: v >= n });
  return [M("primeira", "Primeira ligação", "Concluir uma unidade", us.filter(r => resumoUnidade(r).feita).length, 1), M("hipoteses", "Mente curiosa", "Registrar 10 hipóteses", hip, 10), M("estrelas", "Constelação", "Ganhar 3 estrelas em 5 unidades", est3, 5),
    M("arquiteto", "Arquitetura molecular", "Concluir 5 desafios dos dados", (P.desafios || []).length, 5), M("dados", "Mão boa nos dados", "Acertar 10 rodadas dos dados", +(P.rodadas && P.rodadas.c) || 0, 10), M("investiga", "Investigação completa", "Concluir as 5 investigações", vals(P.investigacoes).filter(invFeita).length, 5), M("real", "Olhar no mundo", "Concluir 5 temas do Mundo Real", vals(P.mundo).filter(temaFeito).length, 5), M("mundo", "Jornada completa", "Carimbar os seis mundos", mundos(P).filter(m => m.feitas === m.us.length).length, 6),
    M("escuta", "Boa companhia", "Ouvir ou ler todos os cientistas", (P.sab || []).length, 10), M("colecao", "Coleção", "Explorar 20 moléculas", (P.vistas || []).length, 20)];
}
/* carimbo do mundo: todas as unidades da trilha concluídas */
export const mundos = P => MODULOS.map(m => { const us = UNIDADES.filter(u => u.mod === m.id && (P.trilha === "vestibular" || u.n !== "vestibular")); return { ...m, us, feitas: us.filter(u => feita(P, u.id)).length }; }).filter(m => m.us.length);
export { TRILHAS };
