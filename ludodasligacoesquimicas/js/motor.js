/* Ludo das Ligações Químicas · motor de regras (sem tela). Todas as jogadas passam por aqui:
   a tela só mostra o que o motor permite, e os testes (scripts/testes.mjs) conferem cada regra do jogo de papel.
   Posição de uma peça: -1 = na Base Química (BQ); 0 a ULTIMA = percurso, contado da própria saída (51 no tabuleiro de 4 bases);
   depois, 5 casas da Área de Segurança (AS) e a Zona Final (ZF), onde a peça conclui o percurso (ZIQ).
   O tabuleiro (4, 5 ou 6 bases) é escolhido em usarTabuleiro(); novaPartida() o fixa no estado (E.tab). */
import { BASES, SAIDA, SAIDAS, ULTIMA, ZF, CQ, N, NB, absoluta, usarTabuleiro } from "./tabuleiro.js";

export const REGRAS_PADRAO = { torres: true, duplas: false, bonus: true, equipes: false };
/* Bônus de 10 casas (regra do GEPTEC, que dá para desligar): quem leva uma peça à ZF ou captura (desde 1.6.1, decidido em jogar.js) escolhe uma peça sua do percurso
   ou da AS para avançar BONUS casas, com as regras de sempre (torres bloqueiam, pode capturar, bate e volta na ZF). */
export const BONUS = 10;
export const jogadasBonus = E => E.regras.bonus === false ? [] : jogadasAvanco(E, BONUS).map(m => ({ ...m, bonus: true }));
/* avanço de n casas fora do dado (bônus e carta especial Energia de Ligação): só peças que já estão no percurso ou na AS */
export const jogadasAvanco = (E, n) => E.fim ? [] : jogadas(E, n).filter(m => m.tipo !== "sair");
const NA_BASE = -1;

/* Equipes de duas bases (pedido do autor, 1.6.2): bases opostas são parceiras. Quem leva as quatro peças à ZF
   continua lançando o dado, mas move as peças da parceira; a equipe só sai da roda quando as duas bases terminam
   e a vitória é da equipe. Precisa de todas as bases de um tabuleiro de 4 ou 6. */
export function equipesDe(bases){
  if (NB % 2 || bases.length !== NB) return null;
  return Object.fromEntries(BASES.map((b, i) => [b, BASES[(i + NB / 2) % NB]]));
}
const terminou = (E, b) => E.pecas[b].every(r => r === ZF);
export const parceiro = (E, b) => (E.par && E.par[b]) || null;
/* a base está fora da roda? (nas equipes, só quando a dupla inteira terminou) */
export const fora = (E, b) => { const p = parceiro(E, b); return p ? terminou(E, b) && terminou(E, p) : E.colocacao.includes(b); };
/* de quem são as peças que a base da vez move */
export const quemMove = (E, b = E.bases[E.vez]) => { const p = parceiro(E, b); return p && terminou(E, b) && !terminou(E, p) ? p : b; };
/* as equipes da partida, na ordem das bases: [[a, b], ...] */
export const equipes = E => E.par ? E.bases.filter((b, i) => E.bases.indexOf(E.par[b]) > i).map(b => [b, E.par[b]]) : [];

export function novaPartida(bases, opcoes = {}){
  if (opcoes.tab) usarTabuleiro(opcoes.tab);
  const ativas = BASES.filter(b => bases.includes(b));
  if (ativas.length < 2) throw new Error(`A partida precisa de duas a ${NB} bases.`);
  const { tab, ...regras } = opcoes;
  let par = null;
  if (regras.equipes) { par = equipesDe(ativas); if (!par) throw new Error("As equipes precisam de todas as bases de um tabuleiro de 4 ou 6 bases."); }
  return { tab: NB, regras: { ...REGRAS_PADRAO, ...regras }, par, lugarEquipes: [], bases: ativas, pecas: Object.fromEntries(ativas.map(b => [b, [NA_BASE, NA_BASE, NA_BASE, NA_BASE]])),
    vez: 0, dado: null, lances: 0, pular: Object.fromEntries(ativas.map(b => [b, 0])), colocacao: [], fim: false, rodada: 1 };
}

/* chave de uma casa: o percurso é comum a todos; a AS é só da própria base */
export const chave = (base, rel) => rel === NA_BASE ? null : rel === ZF ? "zf" : rel <= ULTIMA ? "p" + absoluta(base, rel) : base + rel;
export const naSaida = (base, rel) => rel >= 0 && rel <= ULTIMA && SAIDAS.has(absoluta(base, rel));

/* quem está em cada casa: { chave: [{ base, k }] } (a ZF não conta) */
export function ocupacao(E){
  const o = {};
  for (const b of E.bases) E.pecas[b].forEach((r, k) => { const c = chave(b, r); if (c && c !== "zf") (o[c] = o[c] || []).push({ base: b, k }); });
  return o;
}
const eTorre = l => l && l.length === 2 && l[0].base === l[1].base;
/* carta especial Escudo Químico (modo expandido): E.escudo = { base: k } protege a peça k até a próxima vez da própria base */
export const protegida = (E, p) => !!E.escudo && E.escudo[p.base] === p.k;

/* as casas por onde a peça passa, na ordem, terminando onde para (com o "bate e volta" na ZF) */
export function caminho(rel, d){
  const L = [];
  for (let i = 1; i <= d; i++) { const ida = rel + i; L.push(ida <= ZF ? ida : ZF - (ida - ZF)); }
  return L;
}

/* todas as jogadas permitidas para a base da vez, com o dado d */
export function jogadas(E, d = E.dado){
  const b = quemMove(E), P = E.pecas[b], occ = ocupacao(E), L = [], vistas = new Set();
  if (!d || E.fim) return L;
  /* sair da base: 1 ou 6, com a casa de saída livre */
  if ((d === 1 || d === 6) && P.includes(NA_BASE)) {
    const c = chave(b, 0);
    if (!occ[c]) L.push({ tipo: "sair", base: b, k: P.indexOf(NA_BASE), de: NA_BASE, para: 0, captura: [], forma: false });
  }
  P.forEach((r, k) => {
    if (r === NA_BASE || r === ZF) return;
    const cr = chave(b, r), aqui = occ[cr] || [], torre = eTorre(aqui);
    if (torre && aqui.findIndex(p => p.k === k) > 0) return;             // uma jogada por torre: a segunda peça faria o mesmo
    const rota = caminho(r, d), para = rota[rota.length - 1];
    if (vistas.has(cr + ">" + para + (torre ? "t" : ""))) return; vistas.add(cr + ">" + para + (torre ? "t" : ""));
    /* nenhuma Torre Química pode ser ultrapassada, nem a da própria cor */
    const bloqueio = rota.slice(0, -1).some(x => { const c = chave(b, x); return c !== "zf" && eTorre(occ[c]); });
    if (bloqueio) return;
    const cp = chave(b, para), ali = cp === "zf" ? [] : (occ[cp] || []);
    /* a torre anda inteira só para capturar outra torre, na distância exata do dado */
    if (torre && E.regras.torres && para <= ULTIMA && eTorre(ali) && ali[0].base !== b && !ali.some(p => protegida(E, p)))
      L.push({ tipo: "torre", base: b, k, ks: aqui.map(p => p.k), de: r, para, captura: ali.map(p => ({ ...p })), forma: false });
    /* uma peça sozinha (inclusive a que sai de uma torre, desfazendo-a) */
    if (cp === "zf") { L.push({ tipo: "andar", base: b, k, de: r, para, captura: [], forma: false, desfaz: torre }); return; }
    if (!ali.length) { L.push({ tipo: "andar", base: b, k, de: r, para, captura: [], forma: false, desfaz: torre }); return; }
    if (ali.length === 2) return;                                         // torre: peça sozinha não captura nem divide a casa
    const [o] = ali;
    if (o.base === b) {                                                   // forma uma torre (até duas peças, fora das saídas)
      if (E.regras.torres && !naSaida(b, para)) L.push({ tipo: "andar", base: b, k, de: r, para, captura: [], forma: true, desfaz: torre });
      return;
    }
    if (naSaida(b, para)) return;                                         // quem está na casa de saída não é capturado
    if (protegida(E, o)) return;                                          // nem a peça com o Escudo Químico
    L.push({ tipo: "andar", base: b, k, de: r, para, captura: [{ ...o }], forma: false, desfaz: torre });
  });
  return L;
}

/* Casa de Questão onde a jogada termina (só no percurso) */
export const casaQuestao = (m) => m.tipo !== "sair" && m.para <= ULTIMA && CQ[absoluta(m.base, m.para)] ? absoluta(m.base, m.para) : null;

/* aplica uma jogada e devolve o que aconteceu (para a tela narrar) */
export function aplicar(E, m){
  const ev = { ...m, cq: casaQuestao(m), concluiu: false, venceu: false };
  const P = E.pecas[m.base];
  (m.ks || [m.k]).forEach(k => { P[k] = m.para; });
  m.captura.forEach(c => { E.pecas[c.base][c.k] = NA_BASE; });
  if (m.para === ZF) ev.concluiu = true;
  const acabou = P.every(r => r === ZF) && !E.colocacao.includes(m.base);
  if (acabou) E.colocacao.push(m.base);
  if (E.par) {
    const eqs = equipes(E), dupla = eqs.find(q => q.includes(m.base));
    if (acabou && dupla && !fora(E, m.base)) ev.passou = parceiro(E, m.base);       // terminou; agora joga pela parceira
    if (dupla && fora(E, m.base) && !E.lugarEquipes.includes(dupla[0])) { E.lugarEquipes.push(dupla[0]); ev.equipe = dupla; ev.venceu = E.lugarEquipes.length === 1; ev.lugar = E.lugarEquipes.length; }
    const restam = eqs.filter(q => !E.lugarEquipes.includes(q[0]));
    if (restam.length <= 1) { restam.forEach(q => E.lugarEquipes.push(q[0])); E.fim = true; }
    return ev;
  }
  if (acabou) { ev.venceu = E.colocacao.length === 1; ev.lugar = E.colocacao.length; }
  const resta = E.bases.filter(b => !E.colocacao.includes(b));
  if (resta.length <= 1) { if (resta.length) E.colocacao.push(resta[0]); E.fim = true; }
  return ev;
}

/* consequência de uma carta: andar n casas (positivo) com a peça que está na CQ.
   Para frente vale a regra comum (captura, torre, bloqueio), sem nova pergunta. Para trás, só se a casa estiver livre. */
export function efeitoCarta(E, base, k, n){
  const r = E.pecas[base][k]; if (r < 0 || r === ZF || !n) return { ok: false, motivo: "nada a fazer" };
  if (n > 0) {
    const vez = E.vez, dado = E.dado; E.vez = E.bases.indexOf(base);
    const m = jogadas(E, n).find(j => j.tipo === "andar" && E.pecas[base][j.k] === r && (j.k === k || E.pecas[base][j.k] === r));
    E.vez = vez; E.dado = dado;
    if (!m) return { ok: false, motivo: "o caminho está bloqueado ou a casa está ocupada" };
    const mm = { ...m, k }; const ev = aplicar(E, mm); return { ok: true, ev };
  }
  const alvo = r + n;
  if (alvo < 0) return { ok: false, motivo: "a peça já está na saída" };
  const occ = ocupacao(E), c = chave(base, alvo);
  if (occ[c]) return { ok: false, motivo: "a casa de trás está ocupada" };
  E.pecas[base][k] = alvo; return { ok: true, ev: { tipo: "voltar", base, k, de: r, para: alvo, captura: [] } };
}

/* cartas especiais: anda n casas com a peça mais adiantada que puder (as regras de sempre; sem Casa de Questão).
   recuar: a peça mais adiantada do percurso volta até n casas, parando na primeira casa livre (nunca para a Base Química). */
const ordemAdiante = (E, base) => E.pecas[base].map((r, k) => [r, k]).filter(([r]) => r >= 0 && r < ZF).sort((a, b) => b[0] - a[0]);
export function avancarMelhor(E, base, n){
  for (const [, k] of ordemAdiante(E, base)) { const x = efeitoCarta(E, base, k, n); if (x.ok) return { ...x, k }; }
  return { ok: false, motivo: "nenhuma peça pode avançar agora" };
}
export function recuarMelhor(E, base, n){
  for (const [r, k] of ordemAdiante(E, base).filter(([r]) => r <= ULTIMA && r > 0))
    for (let i = Math.min(n, r); i >= 1; i--) { const x = efeitoCarta(E, base, k, -i); if (x.ok) return { ...x, k, n: i }; }
  return { ok: false, motivo: "nenhuma peça do percurso pode voltar" };
}

/* passa a vez. O 6 dá novo lance (enquanto vier 6). Quem concluiu as quatro peças sai da roda.
   "Fica uma partida sem jogar" é pulado aqui. Devolve a lista de bases que perderam a vez agora. */
export function proxima(E, deNovo = false){
  E.dado = null; const pulos = [];
  if (E.fim) return pulos;
  const b = E.bases[E.vez];
  if (deNovo && !fora(E, b)) { E.lances++; return pulos; }
  E.lances = 0;
  for (let t = 0; t < E.bases.length * 3; t++) {
    E.vez = (E.vez + 1) % E.bases.length; if (E.vez === 0) E.rodada++;
    const nb = E.bases[E.vez];
    if (fora(E, nb)) continue;
    if (E.pular[nb] > 0) { E.pular[nb]--; pulos.push(nb); if (E.escudo) delete E.escudo[nb]; continue; }
    break;
  }
  if (E.escudo) delete E.escudo[E.bases[E.vez]];                        // o escudo dura até a próxima vez de quem o usou
  return pulos;
}

export const rolar = (rnd = Math.random) => 1 + Math.floor(rnd() * 6);

/* adversário do sistema. "facil" escolhe ao acaso; "estrategico" pesa captura, conclusão, segurança e avanço. */
export function escolher(E, L, nivel = "estrategico", rnd = Math.random){
  if (!L.length) return null;
  if (nivel === "facil") return L[Math.floor(rnd() * L.length)];
  const occ = ocupacao(E), b = E.bases[E.vez];
  const perigo = (rel) => {                                               // alguém pode capturar esta casa no próximo lance?
    if (rel > ULTIMA || naSaida(b, rel)) return 0; const a = absoluta(b, rel); let p = 0;
    for (const ob of E.bases) if (ob !== b) E.pecas[ob].forEach(r => { if (r >= 0 && r <= ULTIMA) { const dist = (a - absoluta(ob, r) + N) % N; if (dist >= 1 && dist <= 6) p++; } });
    return p;
  };
  const nota = m => {
    let s = 0;
    if (m.captura.length) s += 60 + 12 * m.captura.length;
    if (m.para === ZF) s += 50;
    if (m.tipo === "sair") s += 35;
    if (m.para > ULTIMA && m.de <= ULTIMA) s += 30;                       // entra na Área de Segurança
    if (m.forma) s += 14;
    if (CQ[absoluta(b, m.para)] && m.para <= ULTIMA) s += 6;              // perguntas também são boas
    s -= 18 * perigo(m.para); if (m.de >= 0 && m.de <= ULTIMA) s += 10 * perigo(m.de);
    s += m.para * 0.3; if (m.desfaz) s -= 8;
    return s + rnd() * 2;
  };
  return L.reduce((a, m) => nota(m) > nota(a) ? m : a);
}

/* um retrato em texto da partida, para leitores de tela e para a tabela "Situação" */
export function onde(rel){ return rel === NA_BASE ? "na Base Química" : rel === ZF ? "na Zona Final" : rel > ULTIMA ? `na Área de Segurança, casa ${rel - ULTIMA} de 5` : `no percurso, ${rel + 1}ª casa desde a saída`; }
export { NA_BASE };
