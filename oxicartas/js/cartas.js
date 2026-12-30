/* OxiCartas · Estruturas I · as cartas. O jogo de papel tem 17 pranchas de 12 cartas (204 posições); CARTAS guarda todas, com o código prancha-posição, e mais as sete da prancha 18, só digital.
   BARALHO é o que se joga: 207 cartas. Decisões do autor em 30/12/2026: oito CF por função (saem as quatro de ácidos repetidas na prancha 11) e cinco CE por função
   (entram sete, e duas repetidas viram outras; "papel" guarda o que está impresso).
   A função e o nome de cada estrutura não são digitados: vêm de moleculas.js, gerado e conferido pelos módulos do OrganiLab. Sem DOM. */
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
const n = (v, ...c) => D("num", v, ...c), f = (v, ...c) => D("CF", v, ...c), e = L => L.map((x, i) => { const [valor, papel] = x.split("<"); return { tipo: "CE", valor, cor: ["vd", "vm", "am", "az"][i % 4], ...(papel ? { papel } : {}) }; }), s = (v, ...c) => D(v, v, ...c), fora = L => L.map(c => ({ ...c, fora: true }));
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
  [...f("aldeido", "vm", "az", "vd", "am"), ...e(["COC", "Cc1ccc(O)cc1", "CC(C)C(O)C(C)C", "CCCCOC=O"])],
  [...f("cetona", "am", "vd"), ...f("acido", "am", "vd", "vm", "az")],
  e(["CC=O", "CCCC(=O)O", "CCC(C)C(C)C(C)=O", "CCC(C)=O", "CCOc1ccccc1", "CC(C)(C)CCO", "Cc1ccc(O)cc1CC", "CCOC(C)=O", "CCCC=O<CC=O", "CCCC(C)=CC(=O)O", "CCC(=O)O", "Cc1cc(O)cc(CC)c1"]),
  e(["CC(C)CC=O", "CC=CC(O)CC(C)C", "Oc1ccc(C)c(O)c1C", "CC(C)O", "CCOC(C)=O", "CC(=O)O", "CCOC(=O)CC(C)C", "COC(C)(C)C", "CCCC(C(C)C)C(C)=O", "CCC(C)OC", "CCC=O", "CC(C)=O<COC(C)(C)C"]),
  [...f("fenol", "vm", "az", "am", "vd"), ...f("cetona", "vm", "az")],
  [...f("ester", "vm", "az"), ...f("alcool", "vm", "az", "am", "vd")],
  [["CCO", "vd"], ["Oc1ccccc1", "vd"], ["O=Cc1ccccc1", "az"], ["CCC(=O)CC", "vm"], ["O=C(O)c1ccccc1", "az"], ["CCOCC", "am"], ["CCCC(=O)OCC", "vm"]].map(([valor, cor]) => ({ tipo: "CE", valor, cor, nova: true })),
];
export const CARTAS = PRANCHAS.flatMap((L, p) => L.map((c, i) => ({ id: p * 12 + i + 1, cod: `OX-${String(p + 1).padStart(2, "0")}${String(i + 1).padStart(2, "0")}`, prancha: p + 1, ...c })));
export const BARALHO = CARTAS.filter(c => !c.fora), carta = id => CARTAS[id - 1];
export const func = c => c.tipo === "CF" ? c.valor : c.tipo === "CE" ? MOL[c.valor].f : null;
export const preta = c => c.cor === null, eNumero = c => c.tipo === "num";
/* o etanoato de etila aparece em duas cartas com desenhos diferentes, como no papel: a verde vai em bastão */
export const emBastao = c => c.cod === "OX-1505";
/* "CH₃–CO–CH₃" lido em voz alta, sem dizer a função */
export const ditar = t => t.replace(/[\[\]]/g, m => m === "[" ? "(" : ")").replace(/\)([₀-₉])/g, (_, d) => `), ${"₀₁₂₃₄₅₆₇₈₉".indexOf(d)} vezes, `)
  .replace(/[₀-₉]/g, x => " " + "₀₁₂₃₄₅₆₇₈₉".indexOf(x)).replace(/=/g, ", dupla, ").replace(/–/g, ", ").replace(/\(/g, ", ramo ").replace(/\)/g, ", ").replace(/(\d)(?=[A-Z])/g, "$1 ").replace(/([A-Z])(?=[A-Z])/g, "$1 ").replace(/(, )+/g, ", ").replace(/ ,/g, ",").replace(/,\s*,/g, ",").trim().replace(/,$/, "");
const cor = c => c.cor ? `, ${CORES[c.cor].nome}` : "";
export const falaCarta = c => c.tipo === "num" ? `Número ${c.valor}${cor(c)}` : c.tipo === "CF" ? `Função ${FUNCOES7[c.valor].nome}${cor(c)}` : c.tipo === "CE" ? `Estrutura: ${ditar(MOL[c.valor].cond)}${cor(c)}` : `${ESPECIAIS[c.tipo].nome}${cor(c)}`;
export const curto = c => c.tipo === "num" ? `<b>${c.valor}</b>${cor(c).slice(1)}` : c.tipo === "CF" ? `<b>${FUNCOES7[c.valor].nome}</b>${cor(c).slice(1)}` : c.tipo === "CE" ? `<b>${MOL[c.valor].cond}</b>${cor(c).slice(1)}` : `<b>${ESPECIAIS[c.tipo].nome.split(",")[0]}</b>${cor(c).slice(1)}`;
