/* OxiCartas · o motor de regras. Sem DOM. As regras do jogo de papel vêm do regulamento do autor; o que é proposta digital está em PADRAO e na página Sobre. */
import { BARALHO, carta, func, preta, eNumero, FUNCOES7, CORES } from "./cartas.js"; import { MOL } from "./moleculas.js";
export const PADRAO = { n: 2, mao: 7, funcoes: Object.keys(FUNCOES7), criterio: "cor-ou-funcao", acumula: false, zero: true, sete: true, mais4: true, multa: 2, rodadas: 1 };
export function embaralhar(L, r = Math.random){ const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
export const baralhoDe = F => BARALHO.filter(c => { const f = func(c); return !f || F.includes(f); }).map(c => c.id);
export const topo = j => carta(j.descarte.at(-1));
export function nova(op = {}, r = Math.random){
  const c = { ...PADRAO, ...op }, L = embaralhar(baralhoDe(c.funcoes), r), maos = Array.from({ length: c.n }, () => L.splice(0, c.mao));
  /* a primeira carta da mesa é um número, uma função ou uma estrutura; as especiais voltam ao monte */
  const i = L.findIndex(id => ["num", "CF", "CE"].includes(carta(id).tipo)), [ini] = L.splice(i, 1), primeiro = Math.floor(r() * c.n);
  return { c, maos, monte: embaralhar(L, r), descarte: [ini], cor: carta(ini).cor, vez: primeiro, sentido: 1, pend: 0, pendTipo: null, comprou: false, gritou: Array(c.n).fill(false), silencio: null, fim: null, jogadas: 0, historico: [], r };
}
/* por que uma carta entra na mesa. quim = true quando a ligação é científica (função com estrutura, ou duas do mesmo tipo com a mesma função) */
export function ligacao(j, id){
  const a = carta(id), t = topo(j), fa = func(a), ft = func(t), mesma = !!fa && fa === ft;
  if (j.pend) return j.c.acumula && (a.tipo === "mais4" || a.tipo === "mais2" && j.pendTipo === "mais2") ? { ok: true, por: "acumulo" } : { ok: false, por: "pendente" };
  if (mesma) return { ok: true, por: "funcao", quim: true, cor: a.cor === j.cor, tipo: a.tipo === "CF" && t.tipo === "CF" ? "CF-CF" : a.tipo === "CE" && t.tipo === "CE" ? "CE-CE" : "CF-CE" };
  if (preta(a)) return a.tipo === "mais4" && j.c.mais4 && j.maos[j.vez].some(x => x !== id && carta(x).tipo !== "mais4" && ligacao(j, x).ok) ? { ok: false, por: "mais4" } : { ok: true, por: "livre" };
  if (fa && ft && j.c.criterio === "so-funcao") return { ok: false, por: "funcao-diferente", fa, ft };
  if (a.cor === j.cor) return { ok: true, por: "cor", fa, ft };
  if (eNumero(a) && eNumero(t) && a.valor === t.valor) return { ok: true, por: "numero" };
  if (a.tipo === t.tipo && !["num", "CF", "CE"].includes(a.tipo)) return { ok: true, por: "simbolo" };
  return { ok: false, por: fa && ft ? "funcao-diferente" : "nada", fa, ft };
}
export const possiveis = (j, i = j.vez) => i === j.vez ? j.maos[i].filter(id => ligacao(j, id).ok) : [];
export const seguinte = (j, q = 1) => ((j.vez + j.sentido * q) % j.c.n + j.c.n) % j.c.n;
function pegar(j, i, q){ const L = []; while (L.length < q) { if (!j.monte.length) { if (j.descarte.length < 2) break; const t = j.descarte.pop(); j.monte = embaralhar(j.descarte, j.r); j.descarte = [t]; } L.push(j.monte.pop()); } j.maos[i].push(...L); if (j.maos[i].length > 1) j.gritou[i] = false; return L; }
const andar = (j, q = 1) => { j.vez = seguinte(j, q); j.comprou = false; if (j.silencio === j.vez) j.silencio = null; };
/* x: { cor } para o coringa e o +4; { troca } = com quem trocar a mão no 0 (null = não trocar) */
export function jogar(j, id, x = {}){
  if (j.fim || !j.maos[j.vez].includes(id)) return null; const l = ligacao(j, id); if (!l.ok) return null;
  const c = carta(id), q = j.vez, prox = seguinte(j), ev = { quem: q, id, por: l.por, quim: !!l.quim, tipo: l.tipo, fez: null }; if (["coringa", "mais4"].includes(c.tipo) && !CORES[x.cor]) return null;
  j.maos[q].splice(j.maos[q].indexOf(id), 1); j.descarte.push(id); j.jogadas++; if (c.cor) j.cor = c.cor; else if (x.cor) j.cor = x.cor; if (x.cor && !c.cor) ev.cor = x.cor;
  if (!j.maos[q].length) { j.fim = { venceu: q }; j.historico.unshift(ev); return ev; }
  let passo = 1;
  if (c.tipo === "inverte") { j.sentido *= -1; ev.fez = "inverte"; if (j.c.n === 2) passo = 2; else passo = 1; }
  else if (c.tipo === "bloqueio" || c.tipo === "feiticeiro") { ev.fez = "pula"; ev.alvo = prox; passo = 2; }
  else if (c.tipo === "mais2" || c.tipo === "mais4") { const v = c.tipo === "mais2" ? 2 : 4; ev.alvo = prox; if (j.c.acumula) { j.pend += v; j.pendTipo = c.tipo; ev.fez = "acumula"; ev.total = j.pend; } else { ev.fez = "compra"; ev.total = v; pegar(j, prox, v); passo = 2; } }
  else if (c.tipo === "num" && c.valor === 0 && j.c.zero && Number.isInteger(x.troca) && x.troca !== q && j.maos[x.troca]) { [j.maos[q], j.maos[x.troca]] = [j.maos[x.troca], j.maos[q]]; for (const i of [q, x.troca]) j.gritou[i] = j.maos[i].length === 1; ev.fez = "troca"; ev.alvo = x.troca; }
  else if (c.tipo === "num" && c.valor === 7 && j.c.sete) { j.silencio = q; ev.fez = "silencio"; }
  j.historico.unshift(ev); andar(j, passo); return ev;
}
/* comprar: uma carta por vez; com compra acumulada, leva tudo e perde a vez */
export function comprar(j){
  if (j.fim) return null; const q = j.vez; if (j.pend) { const L = pegar(j, q, j.pend); j.pend = 0; j.pendTipo = null; j.historico.unshift({ quem: q, comprou: L.length, fez: "levou" }); andar(j); return { L, passou: true }; }
  if (j.comprou) return null; const L = pegar(j, q, 1); j.comprou = true; j.historico.unshift({ quem: q, comprou: L.length }); const serve = L.length > 0 && ligacao(j, L[0]).ok; if (!serve) andar(j); return { L, passou: !serve };
}
export const passar = j => { if (!j.comprou || j.fim) return false; j.historico.unshift({ quem: j.vez, passou: true }); andar(j); return true; };
/* "Oxigena!": vale com duas cartas na mão, antes de jogar, ou logo depois de ficar com uma */
export const podeGritar = (j, i) => !j.fim && !j.gritou[i] && (j.maos[i].length === 1 || j.maos[i].length === 2 && j.vez === i);
export const gritar = (j, i) => podeGritar(j, i) ? (j.gritou[i] = true) : false;
export const esqueceu = (j, i) => !j.fim && j.maos[i].length === 1 && !j.gritou[i];
export function flagrar(j, i){ if (!esqueceu(j, i)) return 0; if (!j.c.multa) { j.gritou[i] = true; return 0; } return pegar(j, i, j.c.multa).length; }
export const falou = (j, i) => j.silencio === null || j.fim ? 0 : (j.historico.unshift({ quem: i, comprou: 1, fez: "falou" }), pegar(j, i, 1).length);
/* o computador só usa a própria mão, a mesa e quantas cartas os outros têm */
const maisCor = (M, r) => { const q = Object.keys(CORES).map(k => [k, M.filter(id => carta(id).cor === k).length + r() * 0.5]); return q.sort((a, b) => b[1] - a[1])[0][0]; };
export function escolher(j, nivel = "medio", r = j.r){
  /* quanto cada nível enxerga das ligações que só valem pela função, com cores diferentes */
  const ve = { facil: 0.35, medio: 0.6, dificil: 1 }[nivel] ?? 1, L = possiveis(j).filter(id => { const l = ligacao(j, id); return !l.quim || l.cor || r() < ve; }); const M = j.maos[j.vez], prox = j.maos[seguinte(j)].length; if (!L.length || nivel === "facil" && !j.comprou && L.length < 3 && r() < 0.18) return null; let id;
  if (nivel === "facil") id = L[Math.floor(r() * L.length)];
  else { const nota = x => { const c = carta(x); let n = r() * 0.4; if (nivel === "medio") return n; /* o avançado guarda as pretas, usa as de ação na hora certa e deixa mais cartas da mão servindo depois */
    const R = M.filter(y => y !== x), k = c.cor || j.cor, fx = func(c), segue = R.filter(y => { const d = carta(y); return d.cor === k || fx && func(d) === fx || c.tipo === "num" && d.tipo === "num" && d.valor === c.valor; }).length, livres = R.filter(y => preta(carta(y))).length; n += segue * 0.1 + livres * 0.1;
    if (preta(c)) n += prox <= 2 || M.length <= 3 ? 0 : -6; else if (["mais2", "bloqueio", "inverte"].includes(c.tipo)) n += j.c.n === 2 || prox <= 3 ? 2 : 0; return n; }; id = [...L].map(x => [x, nota(x)]).sort((a, b) => b[1] - a[1])[0][0]; }
  const c = carta(id), R = M.filter(x => x !== id), x = {}; if (["coringa", "mais4"].includes(c.tipo)) x.cor = nivel === "facil" ? Object.keys(CORES)[Math.floor(r() * 4)] : maisCor(R, r);
  if (c.tipo === "num" && c.valor === 0 && nivel !== "facil") { const o = j.maos.map((m, i) => [i, m.length]).filter(([i]) => i !== j.vez).sort((a, b) => a[1] - b[1])[0]; if (o[1] < R.length) x.troca = o[0]; } return { id, x };
}
export function simular(vezes, op = {}, niveis = [], r = Math.random){
  const s = { venceu: Array(op.n || 2).fill(0), jogadas: 0, voltas: 0, travou: 0, maxMao: 0 };
  for (let k = 0; k < vezes; k++) { const j = nova(op, r), T = j.maos.flat().length + j.monte.length + 1; let g = 0;
    while (!j.fim && g++ < 3000) { const i = j.vez, n = niveis[i] || "medio"; if (j.maos[i].length === 2) gritar(j, i); const e = escolher(j, n, r); if (e) { if (!jogar(j, e.id, e.x)) throw new Error("jogada recusada"); } else { const q = comprar(j); if (q && !q.passou) { const f = escolher(j, n, r); if (f) jogar(j, f.id, f.x); else passar(j); } } if (j.maos.flat().length + j.monte.length + j.descarte.length !== T) throw new Error("sumiu carta"); s.maxMao = Math.max(s.maxMao, j.maos[i].length); }
    if (j.fim) s.venceu[j.fim.venceu]++; else s.travou++; s.jogadas += g; } s.jogadas = Math.round(s.jogadas / vezes); return s;
}
/* a justificativa: três motivos, só um verdadeiro para aquela função. Os outros dois vêm das funções que mais se confundem com ela. */
const PERTO = { alcool: ["fenol", "acido", "eter"], fenol: ["alcool", "acido", "eter"], aldeido: ["cetona", "acido", "ester"], cetona: ["aldeido", "ester", "acido"], acido: ["ester", "aldeido", "alcool"], eter: ["ester", "alcool", "cetona"], ester: ["acido", "eter", "cetona"] };
export const motivos = (f, r = Math.random) => embaralhar([f, ...embaralhar(PERTO[f], r).slice(0, 2)], r);
/* o desafio do Feiticeiro Químico: três alternativas, conferidas pelas funções calculadas */
export function desafio(funcoes = Object.keys(FUNCOES7), r = Math.random){
  const K = Object.keys(MOL), um = L => L[Math.floor(r() * L.length)], q = um(["qual", "fora", "par"]), f = um(funcoes), daF = embaralhar(K.filter(k => MOL[k].f === f), r), F = Object.keys(FUNCOES7), g = um(PERTO[f]);
  if (q === "qual") return { q, t: "Que função é esta?", mostra: [daF[0]], op: motivos(f, r).map(x => ({ t: FUNCOES7[x].nome, ok: x === f })), ex: FUNCOES7[f].porque };
  if (q === "fora") { const x = um(K.filter(k => MOL[k].f === g)); return { q, t: `Duas destas estruturas são ${FUNCOES7[f].nome.toLowerCase()}. Qual é a intrusa?`, op: embaralhar([{ mol: daF[0], ok: false }, { mol: daF[1], ok: false }, { mol: x, ok: true }], r), ex: `A intrusa é ${FUNCOES7[g].art} ${FUNCOES7[g].um}. ${FUNCOES7[g].porque}` }; }
  const h = um(F.filter(y => y !== f && y !== g)); return { q, t: `Qual destas estruturas é ${FUNCOES7[f].art} ${FUNCOES7[f].um}?`, op: embaralhar([{ mol: daF[0], ok: true }, { mol: um(K.filter(k => MOL[k].f === g)), ok: false }, { mol: um(K.filter(k => MOL[k].f === h)), ok: false }], r), ex: FUNCOES7[f].porque };
}
