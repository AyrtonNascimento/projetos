/* =========================================================
   Dominó Inorgânico Digital · motor do jogo (sem tela: roda no navegador e no Node)
   Regras do Capítulo 04 (Nascimento & Viana). A validação é determinística: cada fórmula
   tem a sua função cadastrada em dados.js; nada aqui depende de inteligência artificial.

   A mesa é uma corrente de peças. Cada peça colocada guarda os dois lados, da esquerda
   para a direita: { tipo: "formula", valor: "HNO3" } ou { tipo: "funcao", valor: "base" }.
   Encaixe certo: uma ponta "função" (ex.: Ácido) recebe uma fórmula dessa função (HNO₃);
   uma ponta "fórmula" (ex.: CO₂, um óxido) recebe o nome dessa função (Óxido).
   ========================================================= */
import { COMPOSTOS, ELEMENTOS, PECAS, FUNCOES } from "./dados.js?v=20261226f";

export const PECA = Object.fromEntries(PECAS.map(p => [p.id, p]));
export const funcaoDe = formula => COMPOSTOS[formula].funcao;

/* ---------- fórmulas ---------- */
/* "Ba(OH)2" → { Ba: 1, O: 2, H: 2 } */
export function atomos(formula) {
  const pilha = [{}];
  const re = /([A-Z][a-z]?)(\d*)|(\()|(\))(\d*)/g;
  let m;
  while ((m = re.exec(formula))) {
    if (m[1]) { const t = pilha[pilha.length - 1]; t[m[1]] = (t[m[1]] || 0) + (Number(m[2]) || 1); }
    else if (m[3]) pilha.push({});
    else if (m[4]) {
      const dentro = pilha.pop(), k = Number(m[5]) || 1, t = pilha[pilha.length - 1];
      for (const [el, n] of Object.entries(dentro)) t[el] = (t[el] || 0) + n * k;
    }
  }
  return pilha[0];
}
const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const bonita = f => f.replace(/\d/g, d => SUB[d]);
export function massaMolar(formula) {
  return Object.entries(atomos(formula)).reduce((s, [el, n]) => s + ELEMENTOS[el].massa * n, 0);
}

/* ---------- pontuação química (o "conta ponto" do capítulo) ----------
   criterio "distintos": soma o Z de cada elemento diferente da fórmula;
   criterio "atomos": soma o Z multiplicado pela quantidade de átomos. */
export function pontosFormula(formula, criterio = "distintos") {
  return Object.entries(atomos(formula)).reduce((s, [el, n]) => s + ELEMENTOS[el].z * (criterio === "atomos" ? n : 1), 0);
}
export function detalhePontos(formula, criterio = "distintos") {
  return Object.entries(atomos(formula)).map(([el, n]) => ({ el, z: ELEMENTOS[el].z, n: criterio === "atomos" ? n : 1 }));
}
export const pontosMao = (mao, criterio) => mao.reduce((s, id) => s + pontosFormula(PECA[id].formula, criterio), 0);

/* ---------- sorteio ---------- */
export function rngSemente(semente) { // números "aleatórios" repetíveis (para testes e replays)
  let s = (semente >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export function embaralhar(lista, rng = Math.random) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/* Pedra, papel e tesoura entre vários: quem vence continua até sobrar um. escolhas: { jogador: "pedra"|"papel"|"tesoura" } */
const GANHA = { pedra: "tesoura", papel: "pedra", tesoura: "papel" };
export function pptRodada(escolhas) {
  const tipos = new Set(Object.values(escolhas));
  if (tipos.size !== 2) return Object.keys(escolhas).map(Number); // todos iguais ou os três: empate, todos seguem
  const [a, b] = [...tipos], vence = GANHA[a] === b ? a : b;
  return Object.entries(escolhas).filter(([, e]) => e === vence).map(([j]) => Number(j));
}

/* ---------- rodada ---------- */
export const CONFIG_PADRAO = { jogadores: 4, porMao: 6, criterio: "distintos", empate: "ninguem", meta: 3 };

/* modo personalizado (igual ao dmBaralho do servidor): de 10 a 28 peças e mão de 3 a 7, reduzida até caber */
export function baralho(pecas, porMao = 6, jogadores = 2) {
  const ids = [...new Set((pecas || []).map(Number).filter(i => PECA[i]))].sort((a, b) => a - b);
  const lista = ids.length >= Math.max(10, 3 * jogadores) && ids.length < PECAS.length ? ids : null, n = lista ? lista.length : PECAS.length;
  const pm = Math.max(3, Math.min(Math.max(3, Math.min(7, porMao == null ? 6 : Math.trunc(+porMao) || 0)), Math.floor(n / jogadores)));   // igual ao dmBaralho do PHP
  return lista ? { porMao: pm, pecas: lista } : { porMao: pm };
}
export function novaRodada(cfg = {}, rng = Math.random, quemComeca = 0) {
  const c = { ...CONFIG_PADRAO, ...cfg };
  if (c.jogadores < 2 || c.jogadores > 4) throw new Error("De 2 a 4 jogadores.");
  const ids = embaralhar(c.pecas && c.pecas.length ? [...c.pecas] : PECAS.map(p => p.id), rng);   // modo personalizado: só as peças escolhidas
  const maos = Array.from({ length: c.jogadores }, (_, j) => ids.slice(j * c.porMao, (j + 1) * c.porMao));
  return {
    cfg: c, maos, dorme: ids.slice(c.jogadores * c.porMao),
    mesa: [], vez: quemComeca, inicio: quemComeca, passes: 0,
    jogadas: [], fim: null
  };
}

export const pontaEsq = r => r.mesa.length ? r.mesa[0].lados[0] : null;
export const pontaDir = r => r.mesa.length ? r.mesa[r.mesa.length - 1].lados[1] : null;

/* A peça encaixa nesta ponta? Devolve o lado da peça que toca a ponta, ou null. */
export function ladoQueEncaixa(peca, ponta) {
  if (!ponta) return "qualquer";
  if (ponta.tipo === "funcao") return funcaoDe(peca.formula) === ponta.valor ? "formula" : null;
  return peca.rotulo === funcaoDe(ponta.valor) ? "funcao" : null;
}

export function jogadasValidas(r, j = r.vez) {
  if (r.fim) return [];
  const out = [];
  for (const id of r.maos[j]) {
    const p = PECA[id];
    if (!r.mesa.length) { out.push({ id, lado: "dir" }); continue; }
    if (ladoQueEncaixa(p, pontaEsq(r))) out.push({ id, lado: "esq" });
    if (ladoQueEncaixa(p, pontaDir(r))) out.push({ id, lado: "dir" });
  }
  return out;
}
const alguemJoga = r => r.maos.some((_, j) => jogadasValidas({ ...r, fim: null }, j).length > 0);

/* Explica por que um encaixe não vale (feedback formativo, sem constranger) */
export function explicarErro(peca, ponta) {
  const nome = v => FUNCOES[v].nome.toLowerCase(), artigo = f => (f === "base" ? "uma" : "um");
  if (ponta.tipo === "funcao") {
    const real = funcaoDe(peca.formula), c = COMPOSTOS[peca.formula];
    return `A ponta "${FUNCOES[ponta.valor].nome}" pede a fórmula de ${artigo(ponta.valor)} ${nome(ponta.valor)}. ` +
      `${bonita(peca.formula)} (${c.nome.toLowerCase()}) é ${artigo(real)} ${nome(real)}: ${c.porque}`;
  }
  const real = funcaoDe(ponta.valor), c = COMPOSTOS[ponta.valor];
  return `Na ponta está ${bonita(ponta.valor)} (${c.nome.toLowerCase()}), que é ${artigo(real)} ${nome(real)}: ${c.porque} ` +
    `Aqui encaixa o lado "${FUNCOES[real].nome}" de uma peça; o lado desta peça diz "${FUNCOES[peca.rotulo].nome}".`;
}

/* Coloca uma peça. Devolve { ok, erro } sem mudar nada quando o encaixe não vale. */
export function jogar(r, j, id, lado) {
  if (r.fim) return { ok: false, erro: "A rodada já terminou." };
  if (j !== r.vez) return { ok: false, erro: "Não é a sua vez." };
  const i = r.maos[j].indexOf(id);
  if (i < 0) return { ok: false, erro: "Essa peça não está na sua mão." };
  const p = PECA[id], ponta = !r.mesa.length ? null : lado === "esq" ? pontaEsq(r) : pontaDir(r);
  const toca = ladoQueEncaixa(p, ponta);
  if (!toca) return { ok: false, erro: "Encaixe inválido.", explicacao: explicarErro(p, ponta), ponta };

  const antes = clonar(r), outras = jogadasValidas(r, j).filter(m => !(m.id === id && m.lado === lado));
  colocar(r, j, id, lado, toca);
  if (!r.maos[j].length) { r.fim = { como: "bateu", quem: j }; return { ok: true, fim: r.fim }; }
  if (!alguemJoga(r)) {
    // fechou: forçado se quem fechou tinha outra jogada que deixaria o jogo aberto (ou que o faria bater)
    const forcado = outras.some(m => {
      const t = clonar(antes), pt = m.lado === "esq" ? pontaEsq(t) : pontaDir(t);
      colocar(t, j, m.id, m.lado, ladoQueEncaixa(PECA[m.id], pt));
      return !t.maos[j].length || alguemJoga(t);
    });
    r.fim = { como: "fechou", quem: j, forcado };
    return { ok: true, fim: r.fim };
  }
  r.vez = (j + 1) % r.maos.length;
  return { ok: true };
}

function colocar(r, j, id, lado, toca) {
  const p = PECA[id], vazia = !r.mesa.length;
  const F = { tipo: "formula", valor: p.formula }, N = { tipo: "funcao", valor: p.rotulo };
  let lados;
  if (vazia) lados = [F, N];                                    // a primeira peça: fórmula à esquerda, como na Figura 02
  else if (lado === "dir") lados = toca === "formula" ? [F, N] : [N, F];
  else lados = toca === "formula" ? [N, F] : [F, N];
  const item = { id, j, lados };
  if (lado === "esq") r.mesa.unshift(item); else r.mesa.push(item);
  r.maos[j].splice(r.maos[j].indexOf(id), 1);
  r.passes = 0;
  r.jogadas.push({ j, id, lado, tipo: "jogou" });
}

export function passar(r, j) {
  if (r.fim) return { ok: false, erro: "A rodada já terminou." };
  if (j !== r.vez) return { ok: false, erro: "Não é a sua vez." };
  if (jogadasValidas(r, j).length) return { ok: false, erro: "Ainda há jogada possível com as suas peças." };
  r.passes++;
  r.jogadas.push({ j, tipo: "passou" });
  r.vez = (j + 1) % r.maos.length;
  return { ok: true };
}

export function clonar(r) { return JSON.parse(JSON.stringify(r)); }
export function desfazerUltima(r) { // volta a última peça colocada (usado no treinamento e no teste do fechamento forçado)
  for (let k = r.jogadas.length - 1; k >= 0; k--) {
    const a = r.jogadas[k];
    if (a.tipo !== "jogou") continue;
    const pos = r.mesa.findIndex(m => m.id === a.id);
    r.mesa.splice(pos, 1); r.maos[a.j].push(a.id);
    r.jogadas = r.jogadas.slice(0, k); r.vez = a.j; r.fim = null; r.passes = 0;
    return true;
  }
  return false;
}

/* ---------- fim da rodada ---------- */
export function resultado(r) {
  if (!r.fim) return null;
  const crit = r.cfg.criterio, n = r.maos.length;
  const pontos = r.maos.map(m => pontosMao(m, crit));
  const menor = lista => { const min = Math.min(...lista.map(j => pontos[j])); return lista.filter(j => pontos[j] === min); };
  let vencedor = null, motivo;
  const desempata = empatados => {
    if (empatados.length === 1) return empatados[0];
    if (r.cfg.empate === "menos_pecas") {
      const min = Math.min(...empatados.map(j => r.maos[j].length)), f = empatados.filter(j => r.maos[j].length === min);
      if (f.length === 1) return f[0];
    }
    return null;
  };
  if (r.fim.como === "bateu") { vencedor = r.fim.quem; motivo = "bateu: ficou sem peças"; }
  else if (!r.fim.forcado) {
    vencedor = desempata(menor([...Array(n).keys()]));
    motivo = vencedor === null ? "fechamento natural com empate nos pontos" : "fechamento natural: menos pontos nas peças da mão";
  } else {
    const q = r.fim.quem, outros = [...Array(n).keys()].filter(j => j !== q);
    if (outros.every(j => pontos[q] < pontos[j])) { vencedor = q; motivo = "fechamento forçado: quem fechou tinha menos pontos"; }
    else { vencedor = desempata(menor(outros)); motivo = "fechamento forçado: quem fechou não tinha menos pontos (empatar também perde)"; }
  }
  const levou = vencedor === null ? 0 : pontos.reduce((s, p, j) => j === vencedor ? s : s + p, 0);
  return { vencedor, motivo, pontos, levou, dorme: r.dorme.slice() };
}

/* ---------- adversários do computador ---------- */
export function escolherJogada(r, j, nivel = "medio", rng = Math.random) {
  const ops = jogadasValidas(r, j);
  if (!ops.length) return null;
  if (nivel === "facil") return ops[Math.floor(rng() * ops.length)];
  const crit = r.cfg.criterio, valor = m => pontosFormula(PECA[m.id].formula, crit);
  if (nivel === "medio") return ops.reduce((a, b) => (valor(b) > valor(a) ? b : a));
  // difícil: livra-se das peças pesadas, tenta travar o próximo e só fecha quando ganha o fechamento
  let melhor = null, nota = -Infinity;
  for (const m of ops) {
    const t = clonar(r); jogar(t, j, m.id, m.lado);
    let s = valor(m);
    if (t.fim && t.fim.como === "bateu") s += 1000;
    else if (t.fim) { const res = resultado(t); s += res.vencedor === j ? 500 : -500; }
    else if (!jogadasValidas(t, (j + 1) % t.maos.length).length) s += 15;
    s += jogadasValidas({ ...t, vez: j, fim: null }, j).length * 2; // guardar opções para depois
    if (s > nota) { nota = s; melhor = m; }
  }
  return melhor;
}

/* ---------- partida (várias rodadas até a meta de 3 a 6 pontos) ---------- */
export function novaPartida(cfg = {}, quemComeca = 0) {
  const c = { ...CONFIG_PADRAO, ...cfg };
  return { cfg: c, placar: Array(c.jogadores).fill(0), quimicos: Array(c.jogadores).fill(0), rodadas: [], proximo: quemComeca, vencedor: null };
}
export function registrarRodada(p, r) {
  const res = resultado(r);
  p.rodadas.push({ ...res, fim: r.fim });
  if (res.vencedor !== null) { p.placar[res.vencedor]++; p.quimicos[res.vencedor] += res.levou; p.proximo = res.vencedor; }
  else p.proximo = (r.inicio + 1) % p.placar.length; // rodada sem vencedor: começa o próximo
  const campeao = p.placar.findIndex(v => v >= p.cfg.meta);
  if (campeao >= 0) p.vencedor = campeao;
  return res;
}
