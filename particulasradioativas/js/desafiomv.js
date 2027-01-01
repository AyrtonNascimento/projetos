/* RadioLab 3D · Desafio da meia-vida (modo de jogo da V7.0). Sem DOM e determinístico (semente):
   cada rodada usa a meia-vida real de um radionuclídeo da base; a correção é feita por regra, nunca por IA.
   Os níveis vão da fração restante (Iniciante) à análise de dados simulados e hipóteses (Pesquisador). */
import * as MV from "./lab/mv.js";

/* radionuclídeos com meias-vidas fáceis de ler numa unidade comum */
export const USADOS = ["i-131", "f-18", "co-60", "cs-137", "rn-222", "c-14", "sr-90", "h-3", "po-210", "bi-212", "ra-226", "am-241"];
const pega = (r, l) => l[Math.floor(r() * l.length)];
const embaralha = (r, l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const FR = ["1/2", "1/4", "1/8", "1/16", "1/32"];

/* T na unidade mais legível: { v, u } */
export function tLegivel(n){ const u = MV.melhorUnidade(n.meiaVida.segundos); return { v: +(n.meiaVida.segundos / u.s).toPrecision(4), u }; }
const tx = (v, u) => `${MV.num(v, v < 10 ? 3 : 2)} ${Math.abs(v - 1) < 1e-9 ? u.um : u.nome}`;

/* monta a rodada com as alternativas embaralhadas; certa = índice da resposta certa em op */
function fechar(r, q, certa, erradas){
  const vistas = new Set([certa]), op = [certa];
  for (const e of erradas) if (!vistas.has(e) && op.length < 4) { vistas.add(e); op.push(e); }
  const ord = embaralha(r, op.map((_, i) => i));
  q.op = ord.map(i => op[i]); q.c = ord.indexOf(0); return q;
}

const TIPOS = { iniciante: ["fracao"], basico: ["restantes"], intermediario: ["grafico", "restantes"], avancado: ["tempo", "lambda"], especialista: ["atividade", "datacao", "tempo"], pesquisador: ["dados", "identificar", "hipotese"] };

export function gerarMV(D, nivel = "intermediario", seed = 1){
  const r = MV.sorteio(seed), tipo = pega(r, TIPOS[nivel] || TIPOS.intermediario);
  const ns = USADOS.map(id => D.porId.get(id)).filter(n => n && n.meiaVida), n = pega(r, ns), T = tLegivel(n);
  const q = { modo: "meiavida", nivel, tipo, de: n.id, para: n.id };
  const base = `${n.nome} (T½ = ${tx(T.v, T.u)})`;
  if (tipo === "fracao") {
    const k = 1 + Math.floor(r() * 4);
    q.enun = `Uma amostra de ${base} decai durante ${k} meia${k > 1 ? "s" : ""}-vida${k > 1 ? "s" : ""}. Que fração dos núcleos iniciais ainda resta?`;
    q.ex = `A cada meia-vida, resta metade: ${Array.from({ length: k }, () => "½").join(" × ")} = ${FR[k - 1]}.`;
    q.ajudas = ["Em uma meia-vida, metade dos núcleos que restam decai.", `Multiplique 1/2 por ele mesmo ${k} vez${k > 1 ? "es" : ""}.`, "Exemplo: depois de 2 meias-vidas, resta 1/2 × 1/2 = 1/4."];
    return fechar(r, q, FR[k - 1], [FR[k], FR[k - 2], `1/${2 * k + 1}`, `1/${3 * k}`, "1/3", "1/6"].filter(Boolean));
  }
  if (tipo === "restantes") {
    const N0 = pega(r, [400, 800, 1600, 3200]), k = 1 + Math.floor(r() * 4), res = N0 / 2 ** k;
    q.enun = `Uma amostra tem ${MV.num(N0, 0)} núcleos de ${base}. Quantos restam depois de ${tx(k * T.v, T.u)}?`;
    q.ex = `${tx(k * T.v, T.u)} são ${k} meias-vidas: ${MV.num(N0, 0)} × (1/2)${"¹²³⁴"[k - 1]} = ${MV.num(res, 0)}.`;
    q.ajudas = ["Divida o tempo pela meia-vida para saber quantas meias-vidas passaram.", `${tx(k * T.v, T.u)} ÷ ${tx(T.v, T.u)} = ${k}.`, "Exemplo: 1 000 núcleos depois de 3 meias-vidas: 1 000 → 500 → 250 → 125."];
    return fechar(r, q, MV.num(res, 0), [MV.num(res / 2, 0), MV.num(res * 2, 0), MV.num(N0 - N0 / (2 * k), 0), MV.num(N0 / (k + 1), 0), MV.num(res / 4, 0), MV.num(N0 * 3 / 4, 0)]);
  }
  if (tipo === "grafico") {
    const N0 = 1000;
    q.grafico = { titulo: `Núcleos de ${n.nome} restantes`, u: T.u, pts: MV.curva(N0, T.v, 4 * T.v, 16).map(p => ({ x: p.t, y: p.N })), N0 };
    q.enun = `O gráfico mostra o decaimento de uma amostra de ${n.nome}. Pelo gráfico, qual é a meia-vida?`;
    q.ex = `A curva cai de 1 000 para 500 em ${tx(T.v, T.u)}: essa é a meia-vida (e de 500 para 250 leva o mesmo tempo).`;
    q.ajudas = ["A meia-vida é o tempo para a quantidade cair à metade.", "Procure no eixo do tempo onde a curva passa por 500 (a metade de 1 000).", "Confira em outro trecho: de 500 para 250 deve levar o mesmo tempo."];
    return fechar(r, q, tx(T.v, T.u), [tx(2 * T.v, T.u), tx(T.v / 2, T.u), tx(4 * T.v, T.u), tx(1.5 * T.v, T.u)]);
  }
  if (tipo === "tempo") {
    const k = pega(r, [2, 3, 4]), p = 100 / 2 ** k;
    q.enun = `Resta ${MV.num(p, 2)} % de uma amostra de ${base}. Quanto tempo passou?`;
    q.ex = `${MV.num(p, 2)} % = (1/2)${"¹²³⁴"[k - 1]}: ${k} meias-vidas, ou ${tx(k * T.v, T.u)}.`;
    q.ajudas = ["Conte quantas vezes 100 % precisa ser dividido por 2 para chegar ao valor.", `100 → 50 → 25 → 12,5 → 6,25 (%).`, "Exemplo: 25 % = duas meias-vidas."];
    return fechar(r, q, tx(k * T.v, T.u), [tx((k - 1) * T.v, T.u), tx((k + 1) * T.v, T.u), tx(T.v * (100 - p) / 50, T.u), tx(T.v / k, T.u)]);
  }
  if (tipo === "lambda") {
    const lam = Math.LN2 / T.v, f = v => `${MV.num(v, 4)} por ${T.u.um}`;
    q.enun = `Qual é a constante de decaimento λ do ${base}?`;
    q.ex = `λ = ln 2 / T½ = 0,693 / ${MV.num(T.v, 4)} ≈ ${f(lam)}.`;
    q.ajudas = ["λ é a fração que decai por unidade de tempo; ela é inversa à meia-vida.", "Use λ = ln 2 / T½, com ln 2 ≈ 0,693.", "Exemplo: T½ = 10 dias → λ = 0,0693 por dia."];
    return fechar(r, q, f(lam), [f(Math.LN2 * T.v), f(1 / T.v), f(T.v / Math.LN2), f(lam / 2)]);
  }
  if (tipo === "atividade") {
    const m = pega(r, ns.filter(x => Math.abs(Math.log10(x.meiaVida.segundos / n.meiaVida.segundos)) > 0.3 && Math.abs(Math.log10(x.meiaVida.segundos / n.meiaVida.segundos)) < 4));
    if (!m) return gerarMV(D, "avancado", seed + 1);
    const [a, b] = n.meiaVida.segundos < m.meiaVida.segundos ? [n, m] : [m, n], raz = b.meiaVida.segundos / a.meiaVida.segundos, fz = v => MV.num(v, v >= 10 ? 0 : 1), Ta = tLegivel(a), Tb = tLegivel(b);
    q.enun = `Duas amostras têm o mesmo número de núcleos: uma de ${a.nome} (T½ = ${tx(Ta.v, Ta.u)}) e outra de ${b.nome} (T½ = ${tx(Tb.v, Tb.u)}). Qual tem maior atividade, e quantas vezes maior?`;
    q.ex = `Atividade = λN e λ = ln 2 / T½: com o mesmo N, a atividade é inversa à meia-vida. A do ${a.nome} é ${fz(raz)} vezes maior.`;
    q.ajudas = ["Atividade é o número de decaimentos por segundo: A = λN.", "Com o mesmo N, quem tem a meia-vida menor decai mais depressa.", "A razão das atividades é a razão inversa das meias-vidas: T½(maior) ÷ T½(menor)."];
    const o = v => v;
    return fechar(r, q, o(`${a.nome}, cerca de ${fz(raz)} vezes maior`), [`${b.nome}, cerca de ${fz(raz)} vezes maior`, `${a.nome}, cerca de ${fz(Math.sqrt(raz))} vezes maior`, "As duas têm a mesma atividade", `${b.nome}, cerca de ${fz(Math.sqrt(raz))} vezes maior`]);
  }
  if (tipo === "datacao") {
    const c = D.porId.get("c-14"), Tc = tLegivel(c), k = pega(r, [1, 2, 3, 4]), p = 100 / 2 ** k;
    q.de = q.para = "c-14";
    q.enun = `Um pedaço de madeira de um sítio arqueológico tem ${MV.num(p, 2)} % do carbono-14 de uma árvore viva. Qual é a idade aproximada? (T½ do C-14 = ${tx(Tc.v, Tc.u)})`;
    q.ex = `${MV.num(p, 2)} % = ${k} meia${k > 1 ? "s" : ""}-vida${k > 1 ? "s" : ""}: ${k} × ${MV.num(Tc.v, 0)} ≈ ${MV.num(k * Tc.v, 0)} anos.`;
    q.ajudas = ["Depois da morte, o C-14 não é reposto e decai.", "Conte as meias-vidas até a porcentagem medida.", "Exemplo: 50 % = uma meia-vida = cerca de 5 700 anos."];
    return fechar(r, q, `cerca de ${MV.num(k * Tc.v, 0)} anos`, [`cerca de ${MV.num((k + 1) * Tc.v, 0)} anos`, `cerca de ${MV.num(Math.max(1, k - 1) * Tc.v / (k === 1 ? 2 : 1), 0)} anos`, `cerca de ${MV.num(Tc.v * (100 - p) / 50, 0)} anos`, `cerca de ${MV.num(p * 100, 0)} anos`]);
  }
  if (tipo === "dados" || tipo === "identificar") {
    const N0 = 1000, R = MV.repetir({ N0, T: T.v, tMax: 4 * T.v, passos: 8, rep: 3, seed: seed * 13 + 5 });
    q.tabela = { cab: [`tempo (${T.u.nome})`, "rep. 1", "rep. 2", "rep. 3", "média"], lin: R.media.map((p, i) => [MV.num(p.t, 3), R.runs[0][i].N, R.runs[1][i].N, R.runs[2][i].N, MV.num(p.N, 1)]) };
    q.simulado = true;
    if (tipo === "dados") {
      q.enun = "Três simulações de uma mesma amostra deram os dados da tabela (dados simulados). Qual meia-vida é mais coerente com eles?";
      q.ex = `A média cai de 1 000 para perto de 500 em ${tx(T.v, T.u)} e para perto de 250 em ${tx(2 * T.v, T.u)}. As repetições variam ao acaso, mas a tendência é a mesma. (Era o ${n.nome}.)`;
      q.ajudas = ["Olhe a coluna da média: ela flutua menos que cada repetição.", "Procure o tempo em que a média fica perto de 500.", "Confira: no dobro desse tempo, a média deve ficar perto de 250."];
      return fechar(r, q, tx(T.v, T.u), [tx(2 * T.v, T.u), tx(T.v / 2, T.u), tx(3 * T.v, T.u), tx(4 * T.v, T.u)]);
    }
    const outros = embaralha(r, ns.filter(x => x.id !== n.id && Math.abs(Math.log10(x.meiaVida.segundos / n.meiaVida.segundos)) > 0.25)).slice(0, 3);
    q.enun = "Um laboratório registrou o decaimento de uma amostra desconhecida (dados simulados na tabela). De qual radionuclídeo da base ela é?";
    q.ex = `A média cai à metade em cerca de ${tx(T.v, T.u)}: é o ${n.nome} (T½ = ${tx(T.v, T.u)} na base).`;
    q.ajudas = ["Estime a meia-vida pelos dados: o tempo para a média cair à metade.", "Compare a estimativa com as meias-vidas das alternativas.", "Atenção às unidades: minutos, dias e anos são muito diferentes."];
    const rot = x => { const t = tLegivel(x); return `${x.nome} (T½ = ${tx(t.v, t.u)})`; };
    return fechar(r, q, rot(n), outros.map(rot));
  }
  /* hipotese */
  q.enun = `Um grupo simulou o decaimento de ${base} com 500 núcleos e mediu a meia-vida. Depois repetiu com 5 000 núcleos. O que se espera?`;
  q.ex = "A meia-vida é uma propriedade do radionuclídeo, não do tamanho da amostra. Com mais núcleos, a flutuação relativa diminui e a medida fica mais próxima do valor da base.";
  q.ajudas = ["A chance de cada núcleo decair não depende de quantos núcleos existem.", "O que muda com N₀ maior é o tamanho da flutuação estatística.", "Teste no simulador de meia-vida: compare N₀ = 100 e N₀ = 5 000."];
  return fechar(r, q, "A meia-vida medida fica a mesma, mas os dados flutuam menos", ["A meia-vida fica 10 vezes maior, porque há 10 vezes mais núcleos", "A meia-vida cai pela metade", "A meia-vida passa a depender da temperatura", "A amostra não decai com tantos núcleos"]);
}

export function corrigirMV(q, i){
  const certo = i === q.c;
  return { certo, cat: certo ? null : "calculo", texto: certo ? `Certo. ${q.ex}` : `Ainda não. ${q.ajudas[0]}` };
}
export const gabaritoMV = q => `${q.op[q.c]}. ${q.ex}`;
