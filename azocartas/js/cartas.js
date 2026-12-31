/* AzoCartas · as cartas. O baralho tem 228 cartas em 19 pranchas de 12, as mesmas do AzoNomes: 80 de número, 36 especiais, 48 de função (CF, 12 por função) e 64 de estrutura (CE, 16 por função).
   Onde o AzoNomes mostra o nome, aqui a carta mostra a estrutura. CARTAS guarda as 228, com o código prancha-posição. A função, o nome e o desenho vêm de moleculas.js, que sai dos módulos do OrganiLab. Sem DOM. */
import { MOL } from "./moleculas.js";
export const CORES = { vm: { nome: "vermelho", simb: "triângulo", hex: "#d3202a", txt: "#fff" }, vd: { nome: "verde", simb: "círculo", hex: "#0a7a3c", txt: "#fff" }, am: { nome: "amarelo", simb: "losango", hex: "#ffd21a", txt: "#1f1e22" }, az: { nome: "azul", simb: "quadrado", hex: "#1257b0", txt: "#fff" } };
export const FUNCOES = {
  amina: { nome: "Aminas", um: "amina", art: "uma", porque: "O nitrogênio está ligado a um, dois ou três carbonos, e nenhum deles é de carbonila." },
  amida: { nome: "Amidas", um: "amida", art: "uma", porque: "O nitrogênio está ligado direto ao carbono de uma carbonila (C=O)." },
  nitrila: { nome: "Nitrilas", um: "nitrila", art: "uma", porque: "Um carbono e o nitrogênio estão unidos por uma ligação tripla: C≡N." },
  nitro: { nome: "Nitrocompostos", um: "nitrocomposto", art: "um", porque: "O grupo nitro (NO₂) está ligado a um carbono pelo nitrogênio." } };
export const ESPECIAIS = {
  mais2: { nome: "Compre duas", efeito: "O próximo jogador compra duas cartas e perde a vez." },
  mais4: { nome: "Químico Maluco, compre quatro", efeito: "Quem joga escolhe a cor. O próximo compra quatro cartas e perde a vez. Só pode ser usada por quem não tem outra carta para jogar." },
  inverte: { nome: "Inversão", efeito: "A partida muda de sentido. Com dois jogadores, o outro perde a vez." },
  bloqueio: { nome: "Bloqueio", efeito: "O próximo jogador perde a vez." },
  coringa: { nome: "Coringa", efeito: "Quem joga escolhe a cor. Pode ser usado a qualquer momento." },
  feiticeiro: { nome: "Feiticeiro Químico", efeito: "O próximo jogador perde a vez. A cor da mesa continua a mesma." } };
const D = (tipo, valor, ...cores) => cores.flatMap(cor => [{ tipo, valor, cor }, { tipo, valor, cor }]), Q = tipo => Array.from({ length: 4 }, () => ({ tipo, valor: tipo, cor: null })), T4 = ["vm", "vd", "am", "az"];
const n = (v, ...c) => D("num", v, ...c), f = v => D("CF", v, ...T4), u = v => T4.map(cor => ({ tipo: "CF", valor: v, cor })), s = (v, ...c) => D(v, v, ...c);
/* as cores das cartas de estrutura se alternam pela lista inteira, para cada função ter cartas de todas as cores */
let iN = 0; const N = L => L.map(([valor, usual]) => ({ tipo: "CE", valor, cor: ["vd", "vm", "am", "az"][iN++ % 4], ...(usual ? { usual } : {}) }));
const PRANCHAS = [
  [...Q("mais4"), ...s("mais2", "vd", "vm", "am", "az")],
  [...n(2, "vm", "vd", "az", "am"), ...n(8, "az", "am")],
  [...n(3, "am", "az", "vd", "vm"), ...n(4, "vd", "vm")],
  [...s("inverte", "vd", "vm", "am", "az"), ...Q("feiticeiro")],
  [...n(4, "am", "az"), ...n(5, "am", "vd", "vm", "az")],
  [...n(6, "am", "az"), ...n(0, "am", "az", "vd", "vm")],
  [...n(7, "am", "az", "vd", "vm"), ...u("amina")],
  [...n(8, "vm", "vd"), ...n(1, "vm", "vd", "am", "az")],
  [...Q("coringa"), ...s("bloqueio", "vm", "am", "vd", "az")],
  [...n(9, "az", "am", "vm", "vd"), ...n(6, "vm", "vd")],
  [...f("amina"), ...u("amida")],
  [...f("amida"), ...u("nitrila")],
  [...f("nitrila"), ...u("nitro")],
  [...f("nitro"), ...N([["CCCN"], ["CC(C)N"], ["CC(C)CCN"], ["CC(N)CC(C)C"]])],
  N([["CNCC"], ["CCN(C)C"], ["Nc1ccccc1"], ["CC(N)=O", "acetamida"], ["CC(C)C(N)=O"], ["CCC(C)CC(N)=O"], ["CNC(C)=O"], ["CN(C)C=O", "dimetilformamida"], ["CCN(CC)C(=O)CC"], ["NC(=O)c1ccccc1"], ["CC#N", "acetonitrila"], ["CCCC#N"]]),
  N([["CC(C)C#N"], ["CC(C)CC#N"], ["CCC(C)(C)C#N"], ["C=CC#N", "acrilonitrila"], ["N#Cc1ccccc1"], ["C[N+](=O)[O-]"], ["CC(C)[N+](=O)[O-]"], ["CCCC[N+](=O)[O-]"], ["CC(C)CC[N+](=O)[O-]"], ["CCC(C)(C)[N+](=O)[O-]"], ["CCC(C)C(C)[N+](=O)[O-]"], ["[O-][N+](=O)c1ccccc1"]]),
  /* segunda e terceira levas (31/12/2026): mais nove estruturas por função. Vêm depois das outras para não mudar o código das cartas já impressas. */
  N([["CN"], ["CCN"], ["CCCCN"], ["CC(C)(C)N", "terc-butilamina"], ["CNC", "dimetilamina"], ["CN(C)C", "trimetilamina"], ["NCCCCN", "putrescina"], ["NC=O", "formamida"], ["CCC(N)=O"], ["CCCC(N)=O"], ["C=CC(N)=O", "acrilamida"], ["CNC=O", "N-metilformamida"]]),
  N([["CC(=O)N(C)C", "dimetilacetamida"], ["CC(=O)Nc1ccccc1", "acetanilida"], ["CCC#N"], ["CCCCC#N"], ["CCCCCC#N"], ["N#CCc1ccccc1", "cianeto de benzila"], ["N#CCC#N", "malononitrila"], ["N#CCCC#N", "succinonitrila"], ["N#CCCCCC#N", "adiponitrila"], ["CC[N+](=O)[O-]"], ["CCC[N+](=O)[O-]"], ["CCC(C)[N+](=O)[O-]"]]),
  [...N([["CC(C)CCC[N+](=O)[O-]"], ["Cc1c([N+](=O)[O-])cc([N+](=O)[O-])cc1[N+](=O)[O-]", "TNT"], ["[O-][N+](=O)c1cccc([N+](=O)[O-])c1"], ["Cc1ccc([N+](=O)[O-])cc1"]]),
    /* terceira leva: a cor de cada uma é a que faltava na função, para cada função ter quatro cartas de cada cor */
    ...[["CCNCC", "az", "dietilamina"], ["C=CCN", "az", "alilamina"], ["CCCCC(N)=O", "am"], ["CCN(CC)C(=O)c1cccc(C)c1", "am", "DEET"], ["C=C(C)C#N", "vm", "metacrilonitrila"], ["Cc1ccc(C#N)cc1", "vm"], ["CC(C)(C)[N+](=O)[O-]", "vd"], ["Cc1ccccc1[N+](=O)[O-]", "vd", "o-nitrotolueno"]].map(([valor, cor, usual]) => ({ tipo: "CE", valor, cor, ...(usual ? { usual } : {}) }))],
];
if (PRANCHAS.some(L => L.length !== 12)) throw new Error("prancha sem 12 cartas");
export const CARTAS = PRANCHAS.flatMap((L, p) => L.map((c, i) => ({ id: p * 12 + i + 1, cod: `AC-${String(p + 1).padStart(2, "0")}${String(i + 1).padStart(2, "0")}`, prancha: p + 1, ...c })));
export const BARALHO = CARTAS, carta = id => CARTAS[id - 1];
export const func = c => c.tipo === "CF" ? c.valor : c.tipo === "CE" ? MOL[c.valor].f : null;
export const preta = c => c.cor === null, eNumero = c => c.tipo === "num";
/* "CH₃–CO–CH₃" lido em voz alta, sem dizer a função */
export const ditar = t => t.replace(/[\[\]]/g, m => m === "[" ? "(" : ")").replace(/\)([₀-₉])/g, (_, d) => `), ${"₀₁₂₃₄₅₆₇₈₉".indexOf(d)} vezes, `)
  .replace(/[₀-₉]/g, x => " " + "₀₁₂₃₄₅₆₇₈₉".indexOf(x)).replace(/≡/g, ", tripla, ").replace(/=/g, ", dupla, ").replace(/–/g, ", ").replace(/\(/g, ", ramo ").replace(/\)/g, ", ").replace(/(\d)(?=[A-Z])/g, "$1 ").replace(/([A-Z])(?=[A-Z])/g, "$1 ").replace(/(, )+/g, ", ").replace(/ ,/g, ",").replace(/,\s*,/g, ",").trim().replace(/,$/, "");
const cor = c => c.cor ? `, ${CORES[c.cor].nome}` : "";
export const falaCarta = c => c.tipo === "num" ? `Número ${c.valor}${cor(c)}` : c.tipo === "CF" ? `Função ${FUNCOES[c.valor].nome}${cor(c)}` : c.tipo === "CE" ? `Estrutura: ${ditar(MOL[c.valor].cond)}${cor(c)}` : `${ESPECIAIS[c.tipo].nome}${cor(c)}`;
export const curto = c => c.tipo === "num" ? `<b>${c.valor}</b>${cor(c).slice(1)}` : c.tipo === "CF" ? `<b>${FUNCOES[c.valor].nome}</b>${cor(c).slice(1)}` : c.tipo === "CE" ? `<b>${MOL[c.valor].cond}</b>${cor(c).slice(1)}` : `<b>${ESPECIAIS[c.tipo].nome.split(",")[0]}</b>${cor(c).slice(1)}`;
/* por voz, a posição de um grupo no anel seria dita à parte. As moléculas deste baralho têm um grupo só no anel, então não é preciso. */
/* onde ficam os grupos no anel, quando há mais de um: sem isso, a leitura em voz alta de duas cartas seria igual */
const NO_ANEL = { "Cc1ccc([N+](=O)[O-])cc1": "o metil e o nitro em lados opostos, nas posições 1 e 4", "Cc1ccccc1[N+](=O)[O-]": "o metil e o nitro vizinhos, nas posições 1 e 2", "[O-][N+](=O)c1cccc([N+](=O)[O-])c1": "os dois grupos nitro com um carbono entre eles, nas posições 1 e 3", "Cc1c([N+](=O)[O-])cc([N+](=O)[O-])cc1[N+](=O)[O-]": "o metil cercado pelos três grupos nitro, em posições alternadas", "Cc1ccc(C#N)cc1": "o metil e o C≡N em lados opostos, nas posições 1 e 4", "CCN(CC)C(=O)c1cccc(C)c1": "o metil na posição 3, contando a partir do carbono da carbonila" };
export const porEscrito = k => `Estrutura: ${ditar(MOL[k].cond)}${NO_ANEL[k] ? `. No anel, ${NO_ANEL[k]}` : ""}`;
