/* Baralho do NOX Digital · as regras da partida. Sem DOM. Um par só existe se os dois NOX forem iguais.
   jogo "pares": cartas abertas na mesa e objetivo comum. jogo "mesa": cartas na mão e algumas abertas; ganha quem formar mais pares.
   regra: "nf" (número com fórmula), "nf-ff" (e fórmula com fórmula), "todas" (e número com número). */
import { CARTAS, VALORES, val, num } from "./cartas.js";
export const embaralhar = (L, r = Math.random) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } return L; };
export const tipo = (a, b) => num(a) && num(b) ? "nn" : num(a) || num(b) ? "nf" : "ff";
const VALE = { nf: ["nf"], "nf-ff": ["nf", "ff"], todas: ["nf", "ff", "nn"] };
export const combina = (a, b, regra = "todas") => a !== b && val(a) === val(b) && VALE[regra].includes(tipo(a, b));
export const paresEm = (A, B, regra) => { const L = []; A.forEach((a, i) => (B || A.slice(i + 1)).forEach(b => { if (combina(a, b, regra)) L.push([a, b]); })); return L; };
/* baralho menor: sorteia pares de número com fórmula, para nenhuma carta ficar sem parceira. O de 56 é o original, com tudo. */
export function baralho(tam, r = Math.random){
  if (tam >= 56) return embaralhar(CARTAS.map(c => c.id), r); const P = [];
  VALORES.forEach(v => { const N = embaralhar(CARTAS.filter(c => num(c.id) && val(c.id) === v).map(c => c.id), r), F = embaralhar(CARTAS.filter(c => !num(c.id) && val(c.id) === v).map(c => c.id), r); for (let i = 0; i < Math.min(N.length, F.length); i++) P.push([N[i], F[i]]); });
  return embaralhar(embaralhar(P, r).slice(0, tam / 2).flat(), r);
}
export function nova({ jogo = "pares", n = 1, tam = 28, mao = 5, regra = "nf-ff" } = {}, r = Math.random){
  const j = { jogo, n, tam, regra, mao: jogo === "mesa" ? mao : 0, aberta: jogo === "mesa" ? 4 : tam < 28 ? 8 : 12, monte: baralho(tam, r), mesa: [], maos: Array.from({ length: n }, () => []), pares: [], vez: jogo === "mesa" ? Math.floor(r() * n) : 0, /* quem joga por último leva vantagem, por isso a saída é sorteada */ jogadas: 0, historico: [], fim: null };
  if (jogo === "mesa") { for (let i = 0; i < mao; i++) j.maos.forEach(m => m.push(j.monte.pop())); j.mesa = j.monte.splice(-4); } else repor(j); return j;
}
/* número com número entra no fim, quando só sobraram números: assim ninguém trava com cartas iguais na mesa */
export const regraAgora = j => j.regra === "nf-ff" && !j.monte.length && (j.jogo === "pares" ? !paresEm(j.mesa, null, "nf-ff").length : true) ? "todas" : j.regra;
export const possiveis = j => j.jogo === "mesa" ? paresEm(j.maos[j.vez], j.mesa, regraAgora(j)) : paresEm(j.mesa, null, regraAgora(j));
function repor(j){ const novas = [], poe = () => { const c = j.monte.pop(); j.mesa.push(c); novas.push(c); }; while (j.mesa.length < j.aberta && j.monte.length) poe(); while (j.monte.length && !possiveis(j).length) poe(); if (!possiveis(j).length) acabar(j); return novas; }
function acabar(j){ const q = Array.from({ length: j.n }, (_, i) => j.pares.filter(p => p.quem === i).length), max = Math.max(...q); j.fim = { sobra: [...j.mesa, ...j.maos.flat()], q, venceu: q.map((x, i) => x === max ? i : -1).filter(i => i >= 0) }; }
/* fim da vez: compra uma carta e passa para o próximo que ainda tiver cartas */
function passarVez(j, veio){ if (j.jogo === "pares") { const novas = repor(j); j.vez = (j.vez + 1) % j.n; return novas; }
  const novas = []; if (veio && j.monte.length) { const c = j.monte.pop(); j.maos[j.vez].push(c); novas.push(c); } if (j.maos.every(m => !m.length)) { acabar(j); return novas; } do j.vez = (j.vez + 1) % j.n; while (!j.maos[j.vez].length); return novas; }
export function formar(j, a, b){
  if (j.fim || !combina(a, b, regraAgora(j)) || (j.jogo === "mesa" ? !j.maos[j.vez].includes(a) || !j.mesa.includes(b) : !j.mesa.includes(a) || !j.mesa.includes(b))) return null;
  if (j.jogo === "mesa") j.maos[j.vez] = j.maos[j.vez].filter(x => x !== a); j.mesa = j.mesa.filter(x => x !== a && x !== b);
  const quem = j.vez; j.pares.push({ a, b, quem }); j.jogadas++; j.historico.push({ quem, a, b }); return passarVez(j, true);
}
export function largar(j, a){ if (j.fim || j.jogo !== "mesa" || !j.maos[j.vez].includes(a)) return null; const quem = j.vez; j.maos[quem] = j.maos[quem].filter(x => x !== a); j.mesa.push(a); j.jogadas++; j.historico.push({ quem, larga: a }); return passarVez(j, true); }
/* o computador só usa a própria mão, a mesa e os pares já formados */
export function escolher(j, nivel = "medio", r = Math.random){
  const P = possiveis(j), M = j.maos[j.vez], sorte = L => L[Math.floor(r() * L.length)]; if (nivel !== "dificil") return P.length && !(nivel === "facil" && r() < 0.4) ? { par: sorte(P) } : { larga: sorte(M) };
  const visto = new Set([...M, ...j.mesa, ...j.pares.flatMap(p => [p.a, p.b])]), falta = v => CARTAS.filter(c => val(c.id) === v && !visto.has(c.id)).length, regra = regraAgora(j);
  if (P.length) { const nota = ([a, b]) => falta(val(b)) - 2 * M.filter(x => x !== a && combina(x, b, regra)).length; return { par: [...P].sort((x, y) => nota(y) - nota(x))[0] }; } /* primeiro o par que outro poderia levar */
  const nota = x => falta(val(x)) - 1.5 * (M.some(y => combina(x, y, regra)) ? 1 : 0); return { larga: [...M].sort((x, y) => nota(x) - nota(y))[0] }; /* larga o que menos serve aos outros, de preferência o que ele mesmo pode buscar depois */
}
export function simular(vezes, cfg = {}, niveis = [], r = Math.random){ const t = { sobra: 0, jogadas: 0, limpa: 0, venceu: Array(cfg.n || 1).fill(0), empate: 0, max: 0 };
  for (let i = 0; i < vezes; i++) { const j = nova(cfg, r); while (!j.fim) { if (j.jogo === "pares") { const P = possiveis(j), [a, b] = P[Math.floor(r() * P.length)]; formar(j, a, b); } else { const e = escolher(j, niveis[j.vez] || "medio", r); e.par ? formar(j, ...e.par) : largar(j, e.larga); } t.max = Math.max(t.max, j.mesa.length); if (j.jogadas > 500) throw new Error("partida sem fim"); }
    t.sobra += j.fim.sobra.length; t.jogadas += j.jogadas; if (!j.fim.sobra.length) t.limpa++; if (j.fim.venceu.length > 1) t.empate++; else t.venceu[j.fim.venceu[0]]++; } return t; }
