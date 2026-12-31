/* AzoNomes · os desafios do Feiticeiro Químico, as justificativas e as perguntas de nome e estrutura. Sem DOM.
   A função, o nome e a fórmula vêm de moleculas.js; aqui só estão escritos os casos do dia a dia e os nomes com a contagem errada. */
import { FUNCOES } from "./cartas.js"; import { MOL } from "./moleculas.js"; import { embaralhar } from "./motor.js"; import { SINAL } from "./partes.js";
export const PERTO = { amina: ["amida", "nitrila", "nitro"], amida: ["amina", "nitrila", "nitro"], nitrila: ["amina", "amida", "nitro"], nitro: ["amina", "amida", "nitrila"] };
export const motivos = (f, r = Math.random) => embaralhar([f, ...embaralhar(PERTO[f], r).slice(0, 2)], r);
export const VIDA = {
  amina: ["O cheiro de peixe vem da N,N-dimetilmetanamina, também chamada de trimetilamina.", "A butano-1,4-diamina, a putrescina, se forma quando a carne se decompõe."],
  amida: ["A etanamida, ou acetamida, é usada como solvente e na indústria de plásticos.", "A prop-2-enamida, ou acrilamida, pode se formar quando batatas são fritas em temperatura muito alta."],
  nitrila: ["A prop-2-enonitrila, ou acrilonitrila, é a matéria-prima das fibras acrílicas de roupas e cobertores.", "A etanonitrila, ou acetonitrila, é um solvente muito usado em laboratórios de análise química."],
  nitro: ["O 2-metil-1,3,5-trinitrobenzeno é o TNT, um explosivo.", "O nitrometano é usado como combustível em aeromodelos e em carros de corrida."] };
/* a mesma molécula, contada pela ponta errada */
export const CONTAGEM = { "CCCN": ["propan-3-amina", 1, 3], "CC(C)CCN": ["2-metilbutan-4-amina", 1, 4], "CC(N)CC(C)C": ["2-metilpentan-4-amina", 2, 4], "CC(C)CC[N+](=O)[O-]": ["2-metil-4-nitrobutano", 1, 4], "CCC(C)C(C)[N+](=O)[O-]": ["3-metil-4-nitropentano", 2, 4] };
export const NIVEL = { 1: ["Aprendiz", "Ler a função no nome e no dia a dia"], 2: ["Alquimista", "Ligar nomes e estruturas e conferir a contagem"], 3: ["Mestre", "Nomes parecidos, com desenhos em bastão"] };
export const TIPOS = { 1: ["funcao", "estrutura", "vida"], 2: ["nome", "contagem", "estrutura", "vida"], 3: ["nome", "irmas", "compara", "contagem"] };
const F = Object.keys(FUNCOES), K = Object.keys(MOL), um = f => `${FUNCOES[f].art} ${FUNCOES[f].um}`;
/* nome → três estruturas. perto = true: todas da mesma função */
export function qualEstrutura(k, perto = false, r = Math.random){
  const f = MOL[k].f, L = embaralhar(K.filter(x => x !== k && MOL[x].f === f && MOL[x].cond !== MOL[k].cond), r), g = PERTO[f][Math.floor(r() * 3)], x = embaralhar(K.filter(y => MOL[y].f === g), r)[0];
  return { q: perto ? "irmas" : "estrutura", f, mol: k, nome: MOL[k].nome, t: "Qual é a estrutura deste nome?", op: embaralhar([{ mol: k, ok: true }, { mol: L[0], ok: false }, { mol: perto ? L[1] : x, ok: false }], r), ex: `${MOL[k].nome}: ${um(f)}. ${MOL[k].nota}` };
}
/* devolve { q, f, mol, t, nome, mostra, op, ex, bastao } */
export function desafio(funcoes = F, r = Math.random, nivel = 1, tipo = null){
  const sai = L => L[Math.floor(r() * L.length)]; let q = tipo || sai(TIPOS[nivel] || TIPOS[1]), f = sai(funcoes);
  const daF = embaralhar(K.filter(k => MOL[k].f === f), r), a = daF[0], base = { q, f, mol: a, bastao: nivel === 3 }, opF = () => motivos(f, r).map(x => ({ t: FUNCOES[x].nome, ok: x === f })), S = `O que mostra: ${SINAL[f][0].toLowerCase()}${SINAL[f].slice(1)}`;
  if (q === "contagem") { const c = daF.find(k => CONTAGEM[k]); if (c) { const [e, certo, errado] = CONTAGEM[c]; return { ...base, mol: c, t: "Dois estudantes deram nome a esta estrutura. Quem contou do jeito certo?", mostra: [c], op: embaralhar([{ t: MOL[c].nome, ok: true }, { t: e, ok: false }], r).concat({ t: "Os dois nomes servem", ok: false }), ex: f === "nitro" ? `Os prefixos ficam com os menores números possíveis. O nitro fica no carbono ${certo}, e não no ${errado}.` : `O grupo funcional fica com o menor número: ${certo}, e não ${errado}.` }; } q = "nome"; }
  if (q === "vida") return { ...base, mol: null, t: `${sai(VIDA[f])} Que função é essa?`, op: opF(), ex: S };
  if (q === "nome") return { ...base, q, t: "Qual é o nome desta estrutura?", mostra: [a], op: embaralhar([a, ...daF.slice(1, 3)], r).map(k => ({ t: MOL[k].nome, ok: k === a })), ex: MOL[a].nota };
  if (q === "estrutura" || q === "irmas") return { ...base, ...qualEstrutura(a, q === "irmas", r) };
  if (q === "compara") {
    const pede = [[true, false], [false, true], [true, true], [false, false]], TX = ["A função", "A fórmula molecular", "A função e a fórmula molecular", "Nenhuma das duas"], dupla = i => { for (const x of daF) { const L = K.filter(k => k !== x && (MOL[k].f === f) === pede[i][0] && (MOL[k].formula === MOL[x].formula) === pede[i][1]); if (L.length) return [x, sai(L)]; } return null; };
    for (const i of embaralhar([0, 1, 2, 3], r)) { const d = dupla(i); if (d) { const [x, y] = d; return { ...base, mol: x, t: "O que as moléculas destes dois nomes têm em comum?", nome: `${MOL[x].nome} e ${MOL[y].nome}`, op: TX.map((t, k) => ({ t, ok: k === i })), ex: `O primeiro é ${um(f)}, ${MOL[x].formula}. O segundo é ${um(MOL[y].f)}, ${MOL[y].formula}.${pede[i][1] ? " Mesma fórmula e estruturas diferentes: são isômeros." : ""}` }; } } }
  return { ...base, q: "funcao", t: "Que função este nome mostra?", nome: MOL[a].nome, op: opF(), ex: `${S} ${FUNCOES[f].porque}` };
}
/* o nome que um aprendiz daria a cada estrutura, e por que está errado. Escrito à mão para as 64 moléculas do baralho. */
const ERRO = {
  "CCCN": ["propan-3-amina", "A contagem começa pela ponta do NH₂: ele fica no carbono 1, e não no 3."],
  "CC(C)N": ["1-metiletanamina", "A cadeia principal é a mais comprida que passa pelo carbono do NH₂: são três carbonos, “propan”."],
  "CC(C)CCN": ["2-metilbutan-4-amina", "A contagem começa pela ponta do NH₂, que fica no carbono 1. O metil fica no 3."],
  "CC(N)CC(C)C": ["2-metilpentan-4-amina", "O NH₂ recebe o menor número possível: 2, e não 4."],
  "CNCC": ["N-etilmetanamina", "A cadeia principal é o grupo com mais carbonos, o etil: “etanamina”. O grupo menor fica no nitrogênio: N-metil."],
  "CCN(C)C": ["N-metiletanamina", "São dois metis no nitrogênio: N,N-dimetil."],
  "Nc1ccccc1": ["fenilamida", "Não há carbonila (C=O): é uma amina, e não uma amida. O nome dessa amina é anilina."],
  "CC(N)=O": ["etanamina", "O carbono do NH₂ tem uma carbonila (C=O): é uma amida, e o nome termina em “amida”."],
  "CC(C)C(N)=O": ["3-metilpropanamida", "A contagem começa no carbono da carbonila, que é o 1. O metil fica no carbono 2."],
  "CCC(C)CC(N)=O": ["3-metilbutanamida", "O carbono da carbonila também conta: são cinco carbonos, “pentan”."],
  "CNC(C)=O": ["2-metiletanamida", "O metil está no nitrogênio, e não em um carbono: N-metil."],
  "CN(C)C=O": ["N-metilmetanamida", "São dois metis no nitrogênio: N,N-dimetil."],
  "CCN(CC)C(=O)CC": ["N-etilpropanamida", "São dois etis no nitrogênio: N,N-dietil."],
  "NC(=O)c1ccccc1": ["benzenamina", "O NH₂ está ligado a uma carbonila (C=O): é uma amida. O nome é benzamida."],
  "CC#N": ["metanonitrila", "O carbono do C≡N também conta: são dois carbonos, “etan”."],
  "CCCC#N": ["propanonitrila", "O carbono do C≡N também conta: são quatro carbonos, “butan”."],
  "CC(C)C#N": ["2-metiletanonitrila", "O carbono do C≡N também conta: a cadeia principal tem três carbonos, “propan”."],
  "CC(C)CC#N": ["2-metilbutanonitrila", "A contagem começa no carbono do C≡N, que é o 1. O metil fica no carbono 3."],
  "CCC(C)(C)C#N": ["2-dimetilbutanonitrila", "Cada metil recebe o seu número, mesmo no mesmo carbono: 2,2-dimetil."],
  "C=CC#N": ["prop-1-enonitrila", "A contagem começa no carbono do C≡N. A dupla começa no carbono 2."],
  "N#Cc1ccccc1": ["benzamida", "Não há carbonila: o carbono faz ligação tripla com o nitrogênio (C≡N). É uma nitrila, a benzonitrila."],
  "C[N+](=O)[O-]": ["nitrito de metila", "No nitrito, o carbono se liga a um oxigênio. Aqui o carbono se liga direto ao nitrogênio: é um nitrocomposto."],
  "CC(C)[N+](=O)[O-]": ["1-nitropropano", "O grupo nitro está no carbono do meio, o 2."],
  "CCCC[N+](=O)[O-]": ["4-nitrobutano", "Os prefixos ficam com o menor número possível: o nitro está no carbono 1."],
  "CC(C)CC[N+](=O)[O-]": ["2-metil-4-nitrobutano", "A contagem que dá os menores números começa pela ponta do nitro: 1 e 3, e não 2 e 4."],
  "CCC(C)(C)[N+](=O)[O-]": ["2-nitro-2-metilbutano", "Os prefixos entram em ordem alfabética: metil antes de nitro."],
  "CCC(C)C(C)[N+](=O)[O-]": ["3-metil-4-nitropentano", "Começando pela ponta do nitro, os números são 2 e 3, menores que 3 e 4."],
  "[O-][N+](=O)c1ccccc1": ["benzonitrila", "Não há ligação tripla C≡N: o anel está ligado ao grupo NO₂. É um nitrocomposto, o nitrobenzeno."],
  /* segunda leva das cartas */
  "CN": ["metilamida", "Não há carbonila (C=O): o NH₂ está num carbono comum. É uma amina, a metanamina."],
  "CCN": ["etan-2-amina", "Com dois carbonos, o NH₂ fica no carbono 1, que nem precisa aparecer no nome: etanamina."],
  "CCCCN": ["butan-4-amina", "A contagem começa pela ponta do NH₂: ele fica no carbono 1, e não no 4."],
  "CC(C)(C)N": ["1,1-dimetiletanamina", "A cadeia principal é a mais comprida que passa pelo carbono do NH₂: são três carbonos, “propan”, com um metil no carbono 2."],
  "CNC": ["dimetanamina", "Um dos metis dá o nome, metanamina; o outro está preso ao nitrogênio e entra como N-metil."],
  "CN(C)C": ["trimetanamina", "Um dos metis dá o nome, metanamina; os outros dois estão no nitrogênio: N,N-dimetil."],
  "NCCCCN": ["butanamina", "São dois grupos NH₂: o nome precisa do “di” e das duas posições, butano-1,4-diamina."],
  "NC=O": ["metanamina", "O carbono do NH₂ tem uma carbonila (C=O): é uma amida, a metanamida."],
  "CCC(N)=O": ["etanamida", "O carbono da carbonila também conta: são três carbonos, “propan”."],
  "CCCC(N)=O": ["butan-4-amida", "O carbono da carbonila é sempre o 1, e o nome não precisa de número: butanamida."],
  "C=CC(N)=O": ["prop-1-enamida", "A contagem começa no carbono da carbonila. A dupla fica entre os carbonos 2 e 3: prop-2-enamida."],
  "CNC=O": ["etanamida", "O metil está preso ao nitrogênio e não conta na cadeia: o nome é N-metilmetanamida."],
  "CC(=O)N(C)C": ["N-metiletanamida", "São dois metis no nitrogênio: N,N-dimetil."],
  "CC(=O)Nc1ccccc1": ["2-feniletanamida", "O anel está preso ao nitrogênio, e não a um carbono: N-fenil."],
  "CCC#N": ["etanonitrila", "O carbono do C≡N também conta: são três carbonos, “propan”."],
  "CCCCC#N": ["butanonitrila", "O carbono do C≡N também conta: são cinco carbonos, “pentan”."],
  "CCCCCC#N": ["pentanonitrila", "O carbono do C≡N também conta: são seis carbonos, “hexan”."],
  "N#CCc1ccccc1": ["1-feniletanonitrila", "A contagem começa no carbono do C≡N, que é o 1. O anel fica no carbono 2."],
  "N#CCC#N": ["propanonitrila", "São dois grupos C≡N: o nome precisa do “di”, propanodinitrila."],
  "N#CCCC#N": ["etanodinitrila", "Os carbonos dos dois C≡N também contam: são quatro, “butan”."],
  "N#CCCCCC#N": ["butanodinitrila", "Os carbonos dos dois C≡N também contam: são seis, “hexan”."],
  "CC[N+](=O)[O-]": ["nitrito de etila", "No nitrito, o carbono se liga a um oxigênio. Aqui o carbono se liga direto ao nitrogênio: é um nitrocomposto, o nitroetano."],
  "CCC[N+](=O)[O-]": ["3-nitropropano", "O nitro recebe o menor número possível: ele está no carbono 1."],
  "CCC(C)[N+](=O)[O-]": ["3-nitrobutano", "A contagem começa pela ponta mais perto do nitro: ele fica no carbono 2."],
  "CC(C)CCC[N+](=O)[O-]": ["2-metil-5-nitropentano", "A contagem começa pela ponta do nitro: os números ficam 1 e 4, menores que 2 e 5."],
  "Cc1c([N+](=O)[O-])cc([N+](=O)[O-])cc1[N+](=O)[O-]": ["1-metil-2,4,6-trinitrobenzeno", "Vale o conjunto de números menor: 1,2,3,5 é menor que 1,2,4,6. Por isso o metil fica no 2."],
  "[O-][N+](=O)c1cccc([N+](=O)[O-])c1": ["1,5-dinitrobenzeno", "No anel, a contagem segue o caminho mais curto: 1 e 3, e não 1 e 5."],
  "Cc1ccc([N+](=O)[O-])cc1": ["1-nitro-4-metilbenzeno", "Os prefixos entram em ordem alfabética: metil antes de nitro. Por isso o metil fica com o 1."],
  /* terceira leva */
  "CCNCC": ["dietanamina", "Um dos etis dá o nome, etanamina; o outro está preso ao nitrogênio e entra como N-etil."],
  "C=CCN": ["prop-1-en-3-amina", "O NH₂ tem prioridade e recebe o menor número: ele fica no 1, e a dupla começa no 2."],
  "CCCCC(N)=O": ["butanamida", "O carbono da carbonila também conta: são cinco carbonos, “pentan”."],
  "CCN(CC)C(=O)c1cccc(C)c1": ["N-etil-3-metilbenzamida", "São dois etis no nitrogênio: N,N-dietil."],
  "C=C(C)C#N": ["2-metilprop-1-enonitrila", "A contagem começa no carbono do C≡N, que é o 1. A dupla fica entre os carbonos 2 e 3: “prop-2-en”."],
  "Cc1ccc(C#N)cc1": ["4-metilbenzamida", "Não há carbonila: o carbono faz ligação tripla com o nitrogênio (C≡N). É uma nitrila, a 4-metilbenzonitrila."],
  "CC(C)(C)[N+](=O)[O-]": ["2-nitrobutano", "A cadeia principal tem três carbonos, e não quatro: o quarto carbono é um ramo metil no carbono 2."],
  "Cc1ccccc1[N+](=O)[O-]": ["2-metil-1-nitrobenzeno", "Os prefixos entram em ordem alfabética, e o primeiro recebe o 1: metil antes de nitro."] };
export const erroTipico = k => ({ nome: ERRO[k][0], ex: ERRO[k][1] });
