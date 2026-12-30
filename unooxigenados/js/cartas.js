/* Estruturas I · inventário do baralho: 17 pranchas de 12 cartas, 204 posições. Fonte única das cartas do jogo. Sem DOM.
   Cada carta tem código (prancha-posição), tipo, cor e, se for de estrutura, o SMILES. A função e o nome NÃO são digitados aqui:
   quem reconhece é o módulo do OrganiLab (scripts/testes.mjs compara com a conferência feita à mão). */
export const CORES = { vm: ["Vermelho", "triângulo"], vd: ["Verde", "círculo"], am: ["Amarelo", "losango"], az: ["Azul", "quadrado"] };
export const FUNCOES7 = { alcool: "Álcoois", fenol: "Fenóis", aldeido: "Aldeídos", cetona: "Cetonas", acido: "Ácidos carboxílicos", eter: "Éteres", ester: "Ésteres" };
/* prancha → grupos na ordem de leitura: [tipo, valor, cores]. Cada letra de cor vale uma dupla de cartas; nas pretas, quatro. */
const D = (tipo, valor, ...cores) => cores.flatMap(cor => [{ tipo, valor, cor }, { tipo, valor, cor }]), Q = tipo => Array.from({ length: 4 }, () => ({ tipo, valor: tipo, cor: null }));
const n = (v, ...c) => D("num", v, ...c), f = (v, ...c) => D("CF", v, ...c), e = L => L.map((smiles, i) => ({ tipo: "CE", valor: smiles, cor: ["vd", "vm", "am", "az"][i % 4] }));
const PRANCHAS = [
  [...Q("mais4"), ...D("mais2", "mais2", "vd", "vm", "am", "az")],
  [...n(2, "vm", "vd", "az", "am"), ...n(8, "az", "am")],
  [...n(3, "am", "az", "vd", "vm"), ...n(4, "vd", "vm")],
  [...D("inverte", "inverte", "vd", "vm", "am", "az"), ...Q("feiticeiro")],
  [...n(4, "am", "az"), ...n(5, "am", "vd", "vm", "az")],
  [...n(6, "am", "az"), ...n(0, "am", "az", "vd", "vm")],
  [...n(7, "am", "az", "vd", "vm"), ...f("ester", "vd", "am")],
  [...n(8, "vm", "vd"), ...n(1, "vm", "vd", "am", "az")],
  [...Q("coringa"), ...D("bloqueio", "bloqueio", "vm", "am", "vd", "az")],
  [...n(9, "az", "am", "vm", "vd"), ...n(6, "vm", "vd")],
  [...f("acido", "vd", "am"), ...f("eter", "vm", "az", "vd", "am")],
  [...f("aldeido", "vm", "az", "vd", "am"), ...e(["COC", "Cc1ccc(O)cc1", "CC(C)C(O)C(C)C", "CCCCOC=O"])],
  [...f("cetona", "am", "vd"), ...f("acido", "am", "vd", "vm", "az")],
  e(["CC=O", "CCCC(=O)O", "CCC(C)C(C)C(C)=O", "CCC(C)=O", "CCOc1ccccc1", "CC(C)(C)CCO", "Cc1ccc(O)cc1CC", "CCOC(C)=O", "CC=O", "CCCC(C)=CC(=O)O", "CCC(=O)O", "Cc1cc(O)cc(CC)c1"]),
  e(["CC(C)CC=O", "CC=CC(O)CC(C)C", "Oc1ccc(C)c(O)c1C", "CC(C)O", "CCOC(C)=O", "CC(=O)O", "CCOC(=O)CC(C)C", "COC(C)(C)C", "CCCC(C(C)C)C(C)=O", "CCC(C)OC", "CCC=O", "COC(C)(C)C"]),
  [...f("fenol", "vm", "az", "am", "vd"), ...f("cetona", "vm", "az")],
  [...f("ester", "vm", "az"), ...f("alcool", "vm", "az", "am", "vd")],
];
export const CARTAS = PRANCHAS.flatMap((L, p) => L.map((c, i) => ({ id: p * 12 + i + 1, cod: `E${String(p + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`, prancha: p + 1, ...c })));
