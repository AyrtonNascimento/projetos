/* RadioLab 3D · questões calculadas da base do IAEA (V8.0, seção 30). Sem DOM.
   Cada alternativa errada nasce de um erro típico conhecido (somar em vez de subtrair, trocar o sinal da carga, trocar α por β…):
   por isso a justificativa de cada distrator e a categoria de erro (seção 29) saem exatas. Os números vêm da base; nada é inventado.
   O identificador de cada questão depende só do nuclídeo e do tipo de questão: é estável entre versões. */
import { PROCESSOS, emitir } from "../motor.js";
import { simbolo, nomeElemento } from "../elementos.js";
import * as MV from "../lab/mv.js";
import { USADOS, tLegivel } from "../desafiomv.js";
import { REVISAO } from "./temas.js";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUB = "₀₁₂₃₄₅₆₇₈₉";
const sup = n => String(n).split("").map(d => SUP[d] || d).join(""), sub = n => String(n).split("").map(d => SUB[d] || d).join("");
/* notação de um núcleo (da base ou só A e Z) */
export const nt = n => `${sup(n.A)}${sub(n.Z)}${n.simbolo || simbolo(n.Z) || "?"}${n.estado && n.estado !== "fundamental" ? "ᵐ" : ""}`;
const nomeDe = (D, A, Z) => { const b = D.nuclideos.find(x => x.A === A && x.Z === Z && (!x.estado || x.estado === "fundamental")); return b ? b.nome : `${nomeElemento(Z) || "?"}-${A}`; };
const rotulo = n => `${nt(n)} (${n.nome})`;
const base = (o) => ({ rev: REVISAO.automatica, origem: "base", ref: ["iaea"], ...o });
/* múltipla escolha: a primeira alternativa é a certa; as outras trazem { t, cat, dis }. Sem texto repetido: se repetir, a questão não entra. */
function mc(o, certa, erradas){
  const todas = [certa, ...erradas], txt = todas.map(a => a.t);
  if (new Set(txt).size !== txt.length || todas.length < 3) return null;
  return base({ ...o, formato: o.formato || "multipla", op: txt, c: 0, dis: [null, ...erradas.map(e => e.dis)], cats: [null, ...erradas.map(e => e.cat)] });
}
const pl = (v, um, muitos) => `${v} ${v === 1 ? um : muitos}`;
const emis = t => t === "alfa" ? "α" : t === "betaMenos" ? "β⁻" : PROCESSOS[t] ? PROCESSOS[t].rotulo : t;

/* 1. nêutrons de cada nuclídeo (estrutura) */
function neutrons(D){
  return D.nuclideos.map(n => mc({ id: `g-neu-${n.id}`, tema: "estrutura", nivel: 1, objetivo: "Calcular o número de nêutrons a partir da notação nuclear.", habilidade: "Relacionar A, Z e N na notação de um nuclídeo.",
    enun: `Quantos nêutrons há no núcleo do ${rotulo(n)}?`, res: `N = A − Z = ${n.A} − ${n.Z} = ${n.N}.`,
    ajudas: ["O número de cima (A) conta prótons e nêutrons; o de baixo (Z) conta só os prótons.", `Subtraia: ${n.A} − ${n.Z}.`, "Exemplo: no ¹⁴₆C, N = 14 − 6 = 8 nêutrons."] },
  { t: String(n.N) },
  [{ t: String(n.A), cat: "massa", dis: `${n.A} é o número de massa (A): prótons e nêutrons juntos.` },
   { t: String(n.Z), cat: "atomico", dis: `${n.Z} é o número atômico (Z): a quantidade de prótons.` },
   { t: String(n.A + n.Z), cat: "calculo", dis: "Somou A e Z; o número de nêutrons é a diferença A − Z." }])).filter(Boolean);
}

/* as transições documentadas da base (pai → filho) */
const transicoes = D => D.nuclideos.flatMap(n => (n.modos || []).filter(m => m.produto && D.porId.get(m.produto) && (m.tipo === "alfa" || m.tipo === "betaMenos")).map(m => ({ pai: n, m, filho: D.porId.get(m.produto) })));

/* 2. o produto de uma emissão: alternadamente múltipla escolha e construção da equação */
function produtos(D){
  return transicoes(D).map(({ pai, m, filho }, i) => {
    const P = PROCESSOS[m.tipo], id = `g-eq-${pai.id}-${m.tipo === "alfa" ? "a" : "b"}`;
    const o = { tema: "equacoes", nivel: m.tipo === "alfa" ? 2 : 3, objetivo: `Prever o produto de uma ${P.nome} pela conservação do número de massa e da carga.`, habilidade: "Escrever e balancear equações nucleares.",
      res: `Na ${P.nome}, A ${P.dA ? `diminui ${-P.dA}` : "não muda"} e Z ${P.dZ > 0 ? `aumenta ${P.dZ}` : `diminui ${-P.dZ}`}: ${nt(pai)} → ${nt(filho)} + ${m.tipo === "alfa" ? "⁴₂α" : "⁰₋₁β"}. O produto é o ${filho.nome}. Transição documentada na base do IAEA (${MV.num(m.pct, 2)} % dos decaimentos).`,
      ajudas: [m.tipo === "alfa" ? "A partícula α é um núcleo de hélio: 2 prótons e 2 nêutrons." : "Na β⁻, um nêutron vira próton e sai um elétron.", `Conta: A = ${pai.A} ${P.dA ? `− ${-P.dA}` : "(igual)"}; Z = ${pai.Z} ${P.dZ > 0 ? `+ ${P.dZ}` : `− ${-P.dZ}`}. Depois veja qual elemento tem esse Z.`, "Exemplo: ²²⁶₈₈Ra → ²²²₈₆Rn + ⁴₂α (α); ¹⁴₆C → ¹⁴₇N + ⁰₋₁β (β⁻)."] };
    if (i % 2) return base({ ...o, id: id + "-c", formato: "equacao", enun: `Complete a equação: ${nt(pai)} → ? + ${m.tipo === "alfa" ? "⁴₂α" : "⁰₋₁β"}. Escreva o número de massa, o número atômico e o símbolo do produto.`, eq: { A: filho.A, Z: filho.Z, simbolo: filho.simbolo || simbolo(filho.Z) } });
    const x = (A, Z) => ({ A, Z }), rot = n => `${nt(n)} (${nomeDe(D, n.A, n.Z)})`;
    const trocaSinal = m.tipo === "alfa" ? x(pai.A - 4, pai.Z + 2) : x(pai.A, pai.Z - 1), outra = m.tipo === "alfa" ? x(pai.A, pai.Z + 1) : x(pai.A - 4, pai.Z - 2), troca = m.tipo === "alfa" ? x(pai.A - 2, pai.Z - 4) : x(pai.A - 1, pai.Z + 1);
    return mc({ ...o, id, enun: `O ${rotulo(pai)} decai por emissão ${emis(m.tipo)}. Qual é o produto?` }, { t: rot(filho) },
      [{ t: rot(trocaSinal), cat: "carga", dis: m.tipo === "alfa" ? "Z aumentou 2: o sinal da carga foi trocado. A α leva 2 cargas positivas, então Z diminui." : "Z diminuiu 1: isso seria β⁺ ou captura eletrônica. Na β⁻, Z aumenta 1." },
       { t: rot(outra), cat: "emissao", dis: m.tipo === "alfa" ? "Esse seria o produto de uma β⁻ (A igual, Z + 1), não de uma α." : "Esse seria o produto de uma α (A − 4, Z − 2), não de uma β⁻." },
       { t: rot(troca), cat: m.tipo === "alfa" ? "massa" : "massa", dis: m.tipo === "alfa" ? "Trocou as contas: A diminui 4 (massa da α) e Z diminui 2 (carga da α)." : "Na β⁻ o número de massa não muda: o elétron tem massa desprezível." }]);
  }).filter(Boolean);
}

/* 3. identificar a emissão a partir do pai e do filho */
function qualEmissao(D){
  return transicoes(D).map(({ pai, m, filho }) => {
    const com = t => { const r = emitir(pai, t); return r.erro ? "?" : nt(r); };
    const dis = { alfa: `Com α, o produto seria ${com("alfa")} (A − 4, Z − 2).`, betaMenos: `Com β⁻, o produto seria ${com("betaMenos")} (A igual, Z + 1).`, bmais: `Com β⁺ ou captura eletrônica, o produto seria ${com("betaMais")} (A igual, Z − 1).`, gama: `A γ não muda A nem Z: o núcleo continuaria ${nt(pai)}.` };
    const op = [["alfa", "α (alfa)"], ["betaMenos", "β⁻ (beta menos)"], ["bmais", "β⁺ ou captura eletrônica"], ["gama", "γ (gama)"]];
    const certo = op.find(o => o[0] === m.tipo), erradas = op.filter(o => o !== certo).map(([k, t]) => ({ t, cat: k === "gama" ? "gama" : "emissao", dis: dis[k] }));
    return mc({ id: `g-em-${pai.id}-${m.tipo === "alfa" ? "a" : "b"}`, tema: "emissoes", nivel: 2, objetivo: "Identificar a emissão pela variação de A e de Z.", habilidade: "Reconhecer α, β e γ pelo efeito no núcleo.",
      enun: `O ${rotulo(pai)} se transforma em ${rotulo(filho)}. Que emissão aconteceu?`,
      res: `A variou ${filho.A - pai.A} e Z variou ${filho.Z - pai.Z > 0 ? "+" : ""}${filho.Z - pai.Z}: isso é ${m.tipo === "alfa" ? "uma emissão α (A − 4, Z − 2)" : "uma emissão β⁻ (A igual, Z + 1)"}.`,
      ajudas: ["Compare os números de massa e os números atômicos do antes e do depois.", `ΔA = ${filho.A} − ${pai.A}; ΔZ = ${filho.Z} − ${pai.Z}.`, "α: ΔA = −4 e ΔZ = −2. β⁻: ΔA = 0 e ΔZ = +1. β⁺ ou CE: ΔA = 0 e ΔZ = −1. γ: nada muda."] }, { t: certo[1] }, erradas);
  }).filter(Boolean);
}

/* 4. meia-vida: fração, quantidade e tempo */
function meiaVida(D){
  const r = [];
  for (const id of USADOS) {
    const n = D.porId.get(id); if (!n || !n.meiaVida) continue; const T = tLegivel(n), tx = k => { const v = T.v * k; return `${MV.num(v, 3)} ${Math.abs(v - 1) < 1e-9 ? T.u.um : T.u.nome}`; };
    const aj = ["A cada meia-vida, resta a metade do que havia.", "Depois de n meias-vidas, resta (1/2)ⁿ da amostra.", "Exemplo: 100 g → 50 g (1 T½) → 25 g (2 T½) → 12,5 g (3 T½)."];
    r.push(mc({ id: `g-mvf-${id}`, tema: "meiavida", nivel: 2, objetivo: "Calcular a fração que resta depois de um número inteiro de meias-vidas.", habilidade: "Interpretar o conceito de meia-vida.",
      enun: `A meia-vida do ${n.nome} é ${tx(1)}. Que porcentagem de uma amostra ainda não decaiu depois de ${tx(3)}?`, res: `${tx(3)} são 3 meias-vidas: (1/2)³ = 1/8 = 12,5 %.`, ajudas: aj },
      { t: "12,5 %" }, [{ t: "33,3 %", cat: "meiavida", dis: "Dividiu a amostra em três partes iguais; a cada meia-vida ela cai pela metade." }, { t: "25 %", cat: "calculo", dis: "Isso é o que resta depois de 2 meias-vidas, não de 3." }, { t: "0 %", cat: "meiavida", dis: "A amostra não acaba de repente: depois de cada meia-vida ainda resta a metade." }]));
    r.push(base({ id: `g-mvc-${id}`, tema: "meiavida", nivel: 3, formato: "calculo", objetivo: "Calcular a quantidade restante depois de várias meias-vidas.", habilidade: "Resolver problemas com meia-vida.",
      enun: `Uma amostra tem 640 mg de ${n.nome} (meia-vida de ${tx(1)}). Quantos miligramas de ${n.nome} restam depois de ${tx(4)}? Considere só o decaimento.`,
      resp: { v: 40, tol: 0.01, unid: "mg" }, res: `${tx(4)} são 4 meias-vidas: 640 → 320 → 160 → 80 → 40 mg.`, ajudas: aj,
      erros: [{ v: 160, cat: "meiavida", dis: "Dividiu 640 por 4; a cada meia-vida a amostra cai pela metade (divide por 2 quatro vezes)." }, { v: 80, cat: "calculo", dis: "Parou depois de 3 meias-vidas." }, { v: 0, cat: "meiavida", dis: "A amostra não acaba: depois de cada meia-vida resta a metade." }] }));
    r.push(mc({ id: `g-mvt-${id}`, tema: "meiavida", nivel: 3, objetivo: "Calcular o tempo para restar uma fração da amostra.", habilidade: "Resolver problemas com meia-vida.",
      enun: `Quanto tempo leva para restar 1/8 de uma amostra de ${n.nome} (meia-vida de ${tx(1)})?`, res: `1/8 = (1/2)³: são 3 meias-vidas, ou seja, ${tx(3)}.`, ajudas: aj },
      { t: tx(3) }, [{ t: tx(8), cat: "meiavida", dis: "Usou o 8 do denominador como número de meias-vidas; 1/8 = (1/2)³, são 3." }, { t: tx(2), cat: "calculo", dis: "Em 2 meias-vidas resta 1/4, não 1/8." }, { t: tx(1 / 8), cat: "meiavida", dis: "Dividiu a meia-vida por 8; o tempo cresce com o número de meias-vidas." }]));
    /* gráfico: a curva teórica, para ler a meia-vida */
    const pts = MV.curva(1000, T.v, T.v * 4, 16).map(p => ({ x: +p.t.toFixed(6), y: Math.round(p.N) }));
    r.push(mc({ id: `g-gra-${id}`, tema: "graficos", formato: "grafico", nivel: 3, objetivo: "Ler a meia-vida numa curva de decaimento.", habilidade: "Interpretar gráficos de decaimento radioativo.",
      enun: `O gráfico mostra quantos núcleos de ${n.nome} restam ao longo do tempo (curva teórica, começando com 1.000). Pelo gráfico, qual é a meia-vida?`,
      grafico: { titulo: `Núcleos de ${n.nome} restantes`, x: `tempo (${T.u.nome})`, y: "núcleos restantes", pts, metade: 500 },
      res: `A curva passa por 500 núcleos (metade de 1.000) em ${tx(1)}: essa é a meia-vida. Em ${tx(2)} restam 250.`, ajudas: ["Procure a metade do valor inicial no eixo vertical.", "Siga a linha de 500 até a curva e desça até o eixo do tempo.", "Se em t = 10 restam 500 de 1.000, a meia-vida é 10."] },
      { t: tx(1) }, [{ t: tx(2), cat: "meiavida", dis: "Nesse instante restam 250 (um quarto), não a metade." }, { t: tx(0.5), cat: "calculo", dis: "Nesse instante ainda restam cerca de 707 núcleos, mais que a metade." }, { t: tx(4), cat: "meiavida", dis: "Esse é o fim do gráfico, não o tempo em que resta a metade." }]));
  }
  return r.filter(Boolean);
}

/* o caminho principal de cada série: do início ao fim, pelo ramo mais provável */
export function caminhoPrincipal(D, s){
  const l = [D.porId.get(s.inicio)];
  while (l.length < 40) { const n = l[l.length - 1]; if (!n || n.estavel) break; const m = (n.modos || []).filter(x => x.produto && D.porId.get(x.produto)).sort((a, b) => b.pct - a.pct)[0]; if (!m) break; l.push(D.porId.get(m.produto)); }
  return l;
}

/* 5. ordenar trechos das séries, e 6. contar α e β⁻ entre dois membros */
function series(D){
  const r = [];
  for (const s of D.series) {
    const c = caminhoPrincipal(D, s);
    for (let i = 0; i + 4 <= c.length; i += 3) {
      const tr = c.slice(i, i + 4);
      r.push(base({ id: `g-ord-${s.id}-${i}`, tema: "series", formato: "serie", nivel: 3, objetivo: "Ordenar os decaimentos de uma série radioativa.", habilidade: "Reconhecer a sequência de transformações de uma série.",
        enun: `Na ${s.nome}, ponha estes nuclídeos na ordem em que aparecem (do primeiro ao último):`, ordem: tr.map(rotulo),
        res: `A ordem é ${tr.map(nt).join(" → ")}. Cada passo é uma α (A − 4) ou uma β⁻ (A igual): o número de massa nunca aumenta.`,
        ajudas: ["Numa série, A só diminui (α) ou fica igual (β⁻).", "Ponha primeiro o de maior A; entre os de mesmo A, o de menor Z vem antes (a β⁻ aumenta Z).", "Exemplo: ²³⁸U → ²³⁴Th → ²³⁴Pa → ²³⁴U."] }));
    }
    for (let i = 0; i + 4 < c.length; i += 4) {
      const a = c[i], b = c[Math.min(c.length - 1, i + 4 + (i % 3))], al = (a.A - b.A) / 4, be = b.Z - a.Z + 2 * al;
      if (!Number.isInteger(al) || be < 0) continue;
      const f = (x, y) => `${x} α e ${y} β⁻`;
      r.push(mc({ id: `g-bal-${s.id}-${i}`, tema: "series", nivel: 4, objetivo: "Calcular o número de emissões α e β⁻ entre dois nuclídeos de uma série.", habilidade: "Aplicar a conservação de A e de Z em várias etapas.",
        enun: `Na ${s.nome}, do ${rotulo(a)} ao ${rotulo(b)}, quantas emissões α e β⁻ acontecem?`,
        res: `α = (A inicial − A final) ÷ 4 = (${a.A} − ${b.A}) ÷ 4 = ${al}. β⁻ = Z final − Z inicial + 2α = ${b.Z} − ${a.Z} + ${2 * al} = ${be}.`,
        ajudas: ["Só a α muda o número de massa (−4 cada).", "Primeiro conte as α pela variação de A; depois acerte a carga com as β⁻.", "Exemplo: do ²³⁸U ao ²³⁴U: 1 α (238 → 234) e 2 β⁻ (Z: 92 → 90 → 92)."] },
        { t: f(al, be) }, [{ t: f(be, al), cat: "emissao", dis: "Trocou as contas: as α vêm da variação de A; as β⁻, da carga." }, { t: f(al, 0), cat: "carga", dis: `Esqueceu de conferir a carga: ${al} α baixariam Z em ${2 * al}, e o Z final é ${b.Z}.` }, { t: f(a.A - b.A, be), cat: "calculo", dis: "Usou a variação de A sem dividir por 4 (cada α leva 4 unidades de massa)." }]));
    }
  }
  return r.filter(Boolean);
}

/* 7. isótopos, isóbaros e isótonos (pares da base) */
function iso(D){
  const B = D.nuclideos.filter(n => !n.estado || n.estado === "fundamental"), r = [], uso = { Z: 0, A: 0, N: 0 };
  const nome = { Z: "isótopos", A: "isóbaros", N: "isótonos" }, oque = { Z: "o mesmo número atômico (Z)", A: "o mesmo número de massa (A)", N: "o mesmo número de nêutrons (N)" };
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], b = B[j], k = a.Z === b.Z ? "Z" : a.A === b.A ? "A" : a.N === b.N ? "N" : null;
    if (!k || uso[k] >= 12 || (a.Z === b.Z) + (a.A === b.A) + (a.N === b.N) !== 1) continue; uso[k]++;
    const outras = ["Z", "A", "N"].filter(x => x !== k).map(x => ({ t: nome[x][0].toUpperCase() + nome[x].slice(1), cat: x === "Z" ? "atomico" : x === "A" ? "massa" : "neutrons", dis: `${nome[x][0].toUpperCase() + nome[x].slice(1)} têm ${oque[x]}; aqui ${x === "Z" ? `Z = ${a.Z} e ${b.Z}` : x === "A" ? `A = ${a.A} e ${b.A}` : `N = ${a.N} e ${b.N}`}.` }));
    r.push(mc({ id: `g-iso-${a.id}-${b.id}`, tema: "estrutura", nivel: 2, objetivo: "Classificar pares de nuclídeos em isótopos, isóbaros ou isótonos.", habilidade: "Comparar A, Z e N de nuclídeos diferentes.",
      enun: `Como se classificam o ${rotulo(a)} e o ${rotulo(b)}?`, res: `Eles têm ${oque[k]}: ${k === "Z" ? `Z = ${a.Z}` : k === "A" ? `A = ${a.A}` : `N = ${a.N}`}. São ${nome[k]}.`,
      ajudas: ["Compare Z, depois A, depois N = A − Z.", `Z: ${a.Z} e ${b.Z}; A: ${a.A} e ${b.A}; N: ${a.N} e ${b.N}.`, "Isótopos: mesmo Z. Isóbaros: mesmo A. Isótonos: mesmo N."] },
      { t: nome[k][0].toUpperCase() + nome[k].slice(1) }, [...outras, { t: "Nenhuma das três", cat: "identificacao", dis: `Eles têm ${oque[k]}.` }]));
  }
  return r.filter(Boolean);
}

/* 8. atividade A = λN */
function atividade(D){
  return ["i-131", "co-60", "cs-137", "f-18", "sr-90", "h-3", "po-210", "ra-226"].map(id => {
    const n = D.porId.get(id); if (!n || !n.meiaVida) return null; const Nn = 1e18, A = MV.atividade(n.meiaVida.segundos, Nn);
    const exp = Math.floor(Math.log10(A)), man = A / 10 ** exp;
    return base({ id: `g-atv-${id}`, tema: "meiavida", formato: "calculo", nivel: 5, objetivo: "Calcular a atividade de uma amostra pela constante de decaimento.", habilidade: "Relacionar meia-vida, constante de decaimento e atividade.",
      enun: `Uma amostra tem 1,0 × 10¹⁸ núcleos de ${n.nome}, cuja meia-vida é ${MV.num(n.meiaVida.segundos, 4)} s. Qual é a atividade, em becquerel? Escreva o resultado em notação científica (por exemplo, 3,2e12).`,
      resp: { v: A, tol: 0.02, unid: "Bq", rel: true }, res: `λ = ln 2 / T½ = 0,6931 / ${MV.num(n.meiaVida.segundos, 4)} s = ${MV.num(Math.LN2 / n.meiaVida.segundos, 4)} s⁻¹. A = λN = ${MV.num(man, 3)} × 10${sup(exp)} Bq.`,
      ajudas: ["Atividade é o número de decaimentos por segundo: A = λN.", "Primeiro λ = ln 2 / T½ (em segundos); depois multiplique por N.", "Exemplo: T½ = 100 s → λ ≈ 6,93 × 10⁻³ s⁻¹; com N = 10⁶, A ≈ 6,93 × 10³ Bq."],
      erros: [{ v: n.meiaVida.segundos * Nn / Math.LN2, rel: true, cat: "calculo", dis: "Inverteu a constante: λ = ln 2 / T½, não T½ / ln 2." }, { v: Nn / n.meiaVida.segundos, rel: true, cat: "calculo", dis: "Esqueceu o ln 2 (0,693) na constante de decaimento." }] });
  }).filter(Boolean);
}

/* 9. atividade em 3D: núcleos leves, em que dá para contar as esferas */
function tresD(D){
  return ["h-3", "c-14"].map(id => { const n = D.porId.get(id); if (!n) return null;
    return mc({ id: `g-3d-${id}`, tema: "estrutura", formato: "tresd", nivel: 1, modelo: id, objetivo: "Reconhecer prótons e nêutrons num modelo 3D do núcleo.", habilidade: "Relacionar o modelo do núcleo com a notação nuclear.",
      enun: `Abra o modelo 3D do ${n.nome} e conte as esferas: quantos prótons e quantos nêutrons ele tem?`, res: `O ${nt(n)} tem Z = ${pl(n.Z, "próton", "prótons")} e N = ${n.A} − ${n.Z} = ${n.N} nêutrons. No modelo, prótons e nêutrons têm cores diferentes (veja a legenda).`,
      ajudas: ["Use a legenda do modelo para saber a cor de cada partícula.", "Confira com a notação: Z prótons e A − Z nêutrons.", "Exemplo: ⁴₂He tem 2 prótons e 2 nêutrons."] },
      { t: `${pl(n.Z, "próton", "prótons")} e ${pl(n.N, "nêutron", "nêutrons")}` }, [{ t: `${pl(n.N, "próton", "prótons")} e ${pl(n.Z, "nêutron", "nêutrons")}`, cat: "atomico", dis: "Trocou as cores: Z é o número de prótons." }, { t: `${pl(n.Z, "próton", "prótons")} e ${pl(n.A, "nêutron", "nêutrons")}`, cat: "neutrons", dis: "A conta prótons e nêutrons juntos; os nêutrons são A − Z." }, { t: `${pl(n.A, "próton", "prótons")} e ${pl(n.Z, "nêutron", "nêutrons")}`, cat: "massa", dis: "A é o número de massa, não o de prótons." }]);
  }).filter(Boolean);
}

export function gerar(D){
  return [...neutrons(D), ...iso(D), ...tresD(D), ...qualEmissao(D), ...produtos(D), ...meiaVida(D), ...series(D), ...atividade(D)];
}
