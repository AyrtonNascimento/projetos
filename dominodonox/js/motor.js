/* DOMINOX Digital · as regras da partida. Sem DOM. Uma jogada só entra na linha se os NOX das duas metades forem iguais.
   linha: [{ p, l }], em que l é a metade que fica do lado esquerdo. Pontas: "e" (esquerda) e "d" (direita). */
import { PECAS, valor } from "./pecas.js";
export const PADRAO = { n: 1, mao: 7, compra: "servir", quem: "solo" };
export const embaralhar = (L, r = Math.random) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } return L; };
/* quem: "solo" | "pc" | "grupos" | "completa" (as 28 peças à vista, um objetivo comum) */
export function nova({ n = 1, mao = 7, compra = "servir", quem = "solo", sorte = Math.random } = {}){
  const L = embaralhar(PECAS.map(p => p.n), sorte), j = { n, quem, compra, linha: [], vez: 0, passes: 0, fim: null, jogadas: 0, historico: [] };
  if (quem === "completa") { j.maos = [[...L].sort((a, b) => a - b)]; j.monte = []; return j; }
  mao = Math.max(3, Math.min(mao, Math.floor(28 / n))); j.maos = Array.from({ length: n }, () => L.splice(0, mao)); j.monte = L; j.vez = n > 1 ? Math.floor(sorte() * n) : 0; return j;
}
export const maoDe = j => j.maos[j.quem === "completa" ? 0 : j.vez];
export const ponta = (j, q) => { if (!j.linha.length) return null; if (q === "e") return { p: j.linha[0].p, l: j.linha[0].l }; const u = j.linha.at(-1); return { p: u.p, l: 1 - u.l }; };
export const serve = (j, p, l, q) => !j.linha.length || valor({ p, l }) === valor(ponta(j, q));
export function possiveis(j, mao = maoDe(j)){ const L = []; for (const p of mao) for (const l of [0, 1]) for (const q of j.linha.length ? ["e", "d"] : ["d"]) if (serve(j, p, l, q)) L.push({ p, l, q }); return L; }
const proximo = j => { j.vez = (j.vez + 1) % j.n; };
/* l é a metade da peça que encosta na ponta q */
export function jogar(j, p, l, q){
  const mao = maoDe(j); if (j.fim || !mao.includes(p) || !serve(j, p, l, q)) return false;
  const pt = ponta(j, q); mao.splice(mao.indexOf(p), 1); if (!pt) j.linha.push({ p, l: 0 }); else if (q === "e") j.linha.unshift({ p, l: 1 - l }); else j.linha.push({ p, l });
  j.historico.push({ quem: j.vez, p, l: pt ? l : 0, q, em: pt }); j.jogadas++; j.passes = 0;
  if (!mao.length) j.fim = { tipo: "bateu", venceu: [j.vez] }; else { proximo(j); conferirFim(j); } return true;
}
export const desfazer = j => { const h = j.historico.pop(); if (!h) return null; h.q === "e" && h.em ? j.linha.shift() : j.linha.pop(); j.maos[0].push(h.p); j.maos[0].sort((a, b) => a - b); j.vez = h.quem; j.fim = null; j.jogadas--; return h; };
/* devolve a peça comprada; null se não puder comprar */
export function comprar(j){ if (j.fim || !j.monte.length || j.compra === "nao") return null; const p = j.monte.pop(); maoDe(j).push(p); j.comprou = (j.comprou || 0) + 1; return p; }
export const podeComprar = j => j.quem !== "completa" && j.compra !== "nao" && j.monte.length > 0 && (j.compra === "servir" || !j.comprou);
export function passar(j){ if (j.fim) return; j.historico.push({ quem: j.vez, passou: true }); j.passes++; j.comprou = 0; proximo(j); conferirFim(j); }
/* travou: ninguém tem peça que sirva e não há o que comprar. Vence quem tem menos peças; empate é empate. */
export function conferirFim(j){
  j.comprou = 0; if (j.quem === "completa") { if (!possiveis(j).length) j.fim = { tipo: "travou", venceu: [] }; return; }
  if ((j.compra === "nao" || !j.monte.length) && !j.maos.some(m => possiveis(j, m).length)) { const m = Math.min(...j.maos.map(x => x.length)); j.fim = { tipo: "travou", venceu: j.maos.flatMap((x, i) => x.length === m ? [i] : []) }; }
}
/* ainda dá para usar todas as peças da mão? Cada peça é um caminho entre dois valores; as pontas da linha são mais um.
   Dá para percorrer todos sem repetir se estiverem ligados entre si e no máximo dois valores aparecerem um número ímpar de vezes (Euler). */
export function viavel(linha, mao, val = valor){
  const A = mao.map(p => [val({ p, l: 0 }), val({ p, l: 1 })]); if (linha.length) { const u = linha.at(-1); A.push([val({ p: linha[0].p, l: linha[0].l }), val({ p: u.p, l: 1 - u.l })]); }
  if (!A.length) return true; const g = new Map(), pai = new Map(), raiz = x => pai.get(x) === x ? x : raiz(pai.get(x));
  A.flat().forEach(x => { g.set(x, (g.get(x) || 0) + 1); pai.set(x, x); }); A.forEach(([a, b]) => pai.set(raiz(a), raiz(b)));
  return new Set([...pai.keys()].map(raiz)).size === 1 && [...g.values()].filter(x => x % 2).length <= 2;
}
const depois = (j, m) => { const c = { ...j, linha: [...j.linha], maos: j.maos.map(x => [...x]), monte: [...j.monte], historico: [...j.historico] }; jogar(c, m.p, m.l, m.q); return c; };
export const seguras = j => possiveis(j).filter(m => { const c = depois(j, m); return viavel(c.linha, c.maos[0]); });
/* o computador só olha a própria mão e a mesa */
export function escolher(j, nivel = "medio", r = Math.random){
  const L = possiveis(j), so = L[Math.floor(r() * L.length)]; if (!L.length) return null; if (nivel !== "dificil") return so;
  const nota = m => { const mao = maoDe(j).filter(p => p !== m.p), c = depois(j, m); return possiveis({ ...c, maos: [mao], vez: 0, quem: "completa" }, mao).length * 2 + (valor({ p: m.p, l: 0 }) === valor({ p: m.p, l: 1 }) ? 3 : 0) + r(); };
  return L.map(m => [nota(m), m]).sort((a, b) => b[0] - a[0])[0][1];
}
/* o nível fácil às vezes não enxerga a jogada e compra */
export const distraido = (nivel, r = Math.random) => nivel === "facil" && r() < 0.3;
/* partidas só entre computadores, para a auditoria do conjunto */
export function simular(qtd, op = {}, r = Math.random){
  const R = { qtd, bateu: 0, travou: 0, jogadas: 0, peças: 0 };
  for (let i = 0; i < qtd; i++) { const j = nova({ n: 4, mao: 7, quem: "grupos", ...op, sorte: r }); let g = 0; while (!j.fim && g++ < 400) { const m = escolher(j, "medio", r); if (m) jogar(j, m.p, m.l, m.q); else if (podeComprar(j)) comprar(j); else passar(j); } R[j.fim.tipo]++; R.jogadas += j.linha.length; }
  return R;
}
