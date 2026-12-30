/* OxiNomes · as cartas. O jogo de papel (Parte II) tem 17 pranchas de 12 cartas. As 176 cartas de número, especiais e de função são as mesmas da Parte I, o OxiCartas; mudam as 28 de nome (CN).
   CARTAS guarda as 204, com o código prancha-posição. "papel" é o texto impresso, "tipoAj" o tipo de ajuste e "usual" o segundo nome da carta. O nome corrigido vem de moleculas.js. Sem DOM.
   APROVADO PELO AUTOR EM 30/12/2026: as correções dos nomes, a heptan-3-ona da carta "4-propil-heptanona", a carta repetida que virou 2-metilfenol e a saída das quatro CF de ácidos repetidas ("fora"), como no OxiCartas. */
import { MOL } from "./moleculas.js";
export const CORES = { vm: { nome: "vermelho", simb: "triângulo", hex: "#d3202a", txt: "#fff" }, vd: { nome: "verde", simb: "círculo", hex: "#0a7a3c", txt: "#fff" }, am: { nome: "amarelo", simb: "losango", hex: "#ffd21a", txt: "#1f1e22" }, az: { nome: "azul", simb: "quadrado", hex: "#1257b0", txt: "#fff" } };
export const FUNCOES7 = {
  alcool: { nome: "Álcoois", um: "álcool", art: "um", porque: "A hidroxila (OH) está ligada a um carbono saturado, que só tem ligações simples." },
  fenol: { nome: "Fenóis", um: "fenol", art: "um", porque: "A hidroxila (OH) está ligada diretamente ao anel aromático." },
  aldeido: { nome: "Aldeídos", um: "aldeído", art: "um", porque: "A carbonila (C=O) fica na ponta da cadeia, e o carbono dela tem um hidrogênio." },
  cetona: { nome: "Cetonas", um: "cetona", art: "uma", porque: "A carbonila (C=O) fica entre dois carbonos." },
  acido: { nome: "Ácidos carboxílicos", um: "ácido carboxílico", art: "um", porque: "O mesmo carbono tem a carbonila (C=O) e a hidroxila (OH): é a carboxila." },
  eter: { nome: "Éteres", um: "éter", art: "um", porque: "O oxigênio fica entre dois carbonos, e nenhum deles é de carbonila." },
  ester: { nome: "Ésteres", um: "éster", art: "um", porque: "É como a carboxila, mas o oxigênio se liga a outro carbono no lugar do hidrogênio." } };
export const ESPECIAIS = {
  mais2: { nome: "Compre duas", efeito: "O próximo jogador compra duas cartas e perde a vez." },
  mais4: { nome: "Químico Maluco, compre quatro", efeito: "Quem joga escolhe a cor. O próximo compra quatro cartas e perde a vez. Só pode ser usada por quem não tem outra carta para jogar." },
  inverte: { nome: "Inversão", efeito: "A partida muda de sentido. Com dois jogadores, o outro perde a vez." },
  bloqueio: { nome: "Bloqueio", efeito: "O próximo jogador perde a vez." },
  coringa: { nome: "Coringa", efeito: "Quem joga escolhe a cor. Pode ser usado a qualquer momento." },
  feiticeiro: { nome: "Feiticeiro Químico", efeito: "O próximo jogador perde a vez. A cor da mesa continua a mesma." } };
const D = (tipo, valor, ...cores) => cores.flatMap(cor => [{ tipo, valor, cor }, { tipo, valor, cor }]), Q = tipo => Array.from({ length: 4 }, () => ({ tipo, valor: tipo, cor: null }));
const n = (v, ...c) => D("num", v, ...c), f = (v, ...c) => D("CF", v, ...c), N = L => L.map(([valor, tipoAj, papel, usual, antes], i) => ({ tipo: "CN", valor, cor: ["vd", "vm", "am", "az"][i % 4], tipoAj, papel, ...(usual ? { usual } : {}), ...(antes ? { antes } : {}) })), s = (v, ...c) => D(v, v, ...c), fora = L => L.map(c => ({ ...c, fora: true }));
const PRANCHAS = [
  [...Q("mais4"), ...s("mais2", "vd", "vm", "am", "az")],
  [...n(2, "vm", "vd", "az", "am"), ...n(8, "az", "am")],
  [...n(3, "am", "az", "vd", "vm"), ...n(4, "vd", "vm")],
  [...s("inverte", "vd", "vm", "am", "az"), ...Q("feiticeiro")],
  [...n(4, "am", "az"), ...n(5, "am", "vd", "vm", "az")],
  [...n(6, "am", "az"), ...n(0, "am", "az", "vd", "vm")],
  [...n(7, "am", "az", "vd", "vm"), ...f("ester", "vd", "am")],
  [...n(8, "vm", "vd"), ...n(1, "vm", "vd", "am", "az")],
  [...Q("coringa"), ...s("bloqueio", "vm", "am", "vd", "az")],
  [...n(9, "az", "am", "vm", "vd"), ...n(6, "vm", "vd")],
  [...fora(f("acido", "vd", "am")), ...f("eter", "vm", "az", "vd", "am")],
  [...f("aldeido", "vm", "az", "vd", "am"), ...N([["CCOc1ccccc1", "grafia", "etóxi-benzeno ou éter etil-fenílico", "éter etil-fenílico"], ["Cc1ccc(O)cc1", "fenol", "1-hidróxi-4-metil-benzeno"], ["CC(C)C(O)C(C)C", "grafia", "2,4 dimetil-pentan-3-ol"], ["Cc1ccc(O)cc1CC", "fenol", "3-etil-1-hidróxi-4-metil-benzeno"]])],
  [...f("cetona", "am", "vd"), ...f("acido", "am", "vd", "vm", "az")],
  N([["CC(C)CC=O", "grafia", "3-metil-butanal"], ["CC=O", "igual", "Etanal ou Aldeído Acético", "aldeído acético"], ["CC(C)(C)CCO", "grafia", "3,3 dimetil-butan-1-ol"], ["CCC(C)=O", "igual", "butan-2-ona ou butanona", "butanona"],
    ["COC", "grafia", "metóxi-metano ou éter-dimetílico", "éter dimetílico"], ["CCC(C)C(C)C(C)=O", "igual", "3,4-dimetil-hexan-2-ona"], ["CCCCOC=O", "igual", "Metanoato de butila ou Formiato de butila", "formiato de butila"], ["CCOC(C)=O", "igual", "Etanoato de etila ou Acetato de etila", "acetato de etila"],
    ["CCCC(C)=CC(=O)O", "grafia", "Ácido 3-metil-2-hexenóico"], ["CCCC(=O)O", "grafia", "Ácido butanóico ou Ácido butírico", "ácido butírico"], ["CCCCC(CCC)C(=O)O", "acido", "2-propil-hexanóico"], ["CCC(CC)C(=O)CC", "contagem", "3-etil-hexan-4-ona"]]),
  N([["CCCCC(C)CC(C)C=O", "grafia", "2,4 dimetil-octanal"], ["CCC(C)C(C)C=O", "grafia", "2,3 dimetil-pentanal"], ["CCCC(C)(O)CC", "contagem", "4-metil-hexan-4-ol"], ["CC(O)C(C)C(C)C", "grafia", "3,4 dimetil-pentan-2-ol"],
    ["CCCC(CCC)C(=O)CC", "posicao", "4-propil-heptanona"], ["CCCCOCC", "posicao", "etóxi-butano"], ["Cc1c(O)cccc1CC", "fenol", "2-metil-1-hidróxi-3-etil-benzeno"], ["CCC(=O)OC", "igual", "propanoato de metila"],
    ["CCCC(CC)CCC(=O)O", "acido", "4-etil-heptanóico"], ["CCCC(=O)OCCC", "igual", "butanoato de propila"], ["CCCCCCOC", "posicao", "metóxi-hexano"], ["Cc1ccccc1O", "repetida", "1-hidróxi-4-metil-benzeno", "", "Cc1ccc(O)cc1"]]),
  [...f("fenol", "vm", "az", "am", "vd"), ...f("cetona", "vm", "az")],
  [...f("ester", "vm", "az"), ...f("alcool", "vm", "az", "am", "vd")],
];
export const CARTAS = PRANCHAS.flatMap((L, p) => L.map((c, i) => ({ id: p * 12 + i + 1, cod: `NO-${String(p + 1).padStart(2, "0")}${String(i + 1).padStart(2, "0")}`, prancha: p + 1, ...c })));
export const BARALHO = CARTAS.filter(c => !c.fora), carta = id => CARTAS[id - 1];
export const func = c => c.tipo === "CF" ? c.valor : c.tipo === "CN" ? MOL[c.valor].f : null;
export const preta = c => c.cor === null, eNumero = c => c.tipo === "num";
/* "CH₃–CO–CH₃" lido em voz alta, sem dizer a função */
export const ditar = t => t.replace(/[\[\]]/g, m => m === "[" ? "(" : ")").replace(/\)([₀-₉])/g, (_, d) => `), ${"₀₁₂₃₄₅₆₇₈₉".indexOf(d)} vezes, `)
  .replace(/[₀-₉]/g, x => " " + "₀₁₂₃₄₅₆₇₈₉".indexOf(x)).replace(/=/g, ", dupla, ").replace(/–/g, ", ").replace(/\(/g, ", ramo ").replace(/\)/g, ", ").replace(/(\d)(?=[A-Z])/g, "$1 ").replace(/([A-Z])(?=[A-Z])/g, "$1 ").replace(/(, )+/g, ", ").replace(/ ,/g, ",").replace(/,\s*,/g, ",").trim().replace(/,$/, "");
const cor = c => c.cor ? `, ${CORES[c.cor].nome}` : "";
export const falaCarta = c => c.tipo === "num" ? `Número ${c.valor}${cor(c)}` : c.tipo === "CF" ? `Função ${FUNCOES7[c.valor].nome}${cor(c)}` : c.tipo === "CN" ? `Nome: ${MOL[c.valor].nome}${cor(c)}` : `${ESPECIAIS[c.tipo].nome}${cor(c)}`;
export const curto = c => c.tipo === "num" ? `<b>${c.valor}</b>${cor(c).slice(1)}` : c.tipo === "CF" ? `<b>${FUNCOES7[c.valor].nome}</b>${cor(c).slice(1)}` : c.tipo === "CN" ? `<b>${MOL[c.valor].nome}</b>${cor(c).slice(1)}` : `<b>${ESPECIAIS[c.tipo].nome.split(",")[0]}</b>${cor(c).slice(1)}`;
/* por voz, a fórmula dos fenóis não diz onde estão os grupos do anel: a posição é dita à parte */
const NO_ANEL = { "Cc1ccccc1O": "metil no carbono vizinho ao do OH", "Cc1ccc(O)cc1": "metil no carbono oposto ao do OH", "Cc1c(O)cccc1CC": "metil no carbono vizinho ao do OH, e etil no carbono seguinte", "Cc1ccc(O)cc1CC": "metil no carbono oposto ao do OH, e etil ao lado do metil" };
export const porEscrito = k => `Estrutura: ${ditar(MOL[k].cond)}${NO_ANEL[k] ? `. No anel, ${NO_ANEL[k]}` : ""}`;
