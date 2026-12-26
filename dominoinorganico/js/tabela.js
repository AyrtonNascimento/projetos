/* Dominó Inorgânico · tabela periódica (118 elementos)
   Nomes, períodos, grupos, categorias e eletronegatividade (Pauling): a mesma base do GeoMol (IUPAC, nomes em português do Brasil).
   Massas atômicas: valores-padrão abreviados da IUPAC; entre colchetes, o número de massa do isótopo mais estável (elementos sem valor-padrão).
   Estado a 25 °C e 1 atm: s sólido, l líquido, g gás, ? desconhecido (elementos sintéticos superpesados). */
const BRUTO = [
  [1,"H","Hidrogênio",1.008,1,1,"nao_metal",2.2,"g"],
  [2,"He","Hélio",4.0026,1,18,"gas_nobre",null,"g"],
  [3,"Li","Lítio",6.94,2,1,"alcalino",0.98,"s"],
  [4,"Be","Berílio",9.0122,2,2,"alcalino_terroso",1.57,"s"],
  [5,"B","Boro",10.81,2,13,"semimetal",2.04,"s"],
  [6,"C","Carbono",12.011,2,14,"nao_metal",2.55,"s"],
  [7,"N","Nitrogênio",14.007,2,15,"nao_metal",3.04,"g"],
  [8,"O","Oxigênio",15.999,2,16,"nao_metal",3.44,"g"],
  [9,"F","Flúor",18.998,2,17,"halogenio",3.98,"g"],
  [10,"Ne","Neônio",20.180,2,18,"gas_nobre",null,"g"],
  [11,"Na","Sódio",22.990,3,1,"alcalino",0.93,"s"],
  [12,"Mg","Magnésio",24.305,3,2,"alcalino_terroso",1.31,"s"],
  [13,"Al","Alumínio",26.982,3,13,"pos_transicao",1.61,"s"],
  [14,"Si","Silício",28.085,3,14,"semimetal",1.9,"s"],
  [15,"P","Fósforo",30.974,3,15,"nao_metal",2.19,"s"],
  [16,"S","Enxofre",32.06,3,16,"nao_metal",2.58,"s"],
  [17,"Cl","Cloro",35.45,3,17,"halogenio",3.16,"g"],
  [18,"Ar","Argônio",39.95,3,18,"gas_nobre",null,"g"],
  [19,"K","Potássio",39.098,4,1,"alcalino",0.82,"s"],
  [20,"Ca","Cálcio",40.078,4,2,"alcalino_terroso",1,"s"],
  [21,"Sc","Escândio",44.956,4,3,"transicao",1.36,"s"],
  [22,"Ti","Titânio",47.867,4,4,"transicao",1.54,"s"],
  [23,"V","Vanádio",50.942,4,5,"transicao",1.63,"s"],
  [24,"Cr","Cromo",51.996,4,6,"transicao",1.66,"s"],
  [25,"Mn","Manganês",54.938,4,7,"transicao",1.55,"s"],
  [26,"Fe","Ferro",55.845,4,8,"transicao",1.83,"s"],
  [27,"Co","Cobalto",58.933,4,9,"transicao",1.88,"s"],
  [28,"Ni","Níquel",58.693,4,10,"transicao",1.91,"s"],
  [29,"Cu","Cobre",63.546,4,11,"transicao",1.9,"s"],
  [30,"Zn","Zinco",65.38,4,12,"transicao",1.65,"s"],
  [31,"Ga","Gálio",69.723,4,13,"pos_transicao",1.81,"s"],
  [32,"Ge","Germânio",72.630,4,14,"semimetal",2.01,"s"],
  [33,"As","Arsênio",74.922,4,15,"semimetal",2.18,"s"],
  [34,"Se","Selênio",78.971,4,16,"nao_metal",2.55,"s"],
  [35,"Br","Bromo",79.904,4,17,"halogenio",2.96,"l"],
  [36,"Kr","Criptônio",83.798,4,18,"gas_nobre",3,"g"],
  [37,"Rb","Rubídio",85.468,5,1,"alcalino",0.82,"s"],
  [38,"Sr","Estrôncio",87.62,5,2,"alcalino_terroso",0.95,"s"],
  [39,"Y","Ítrio",88.906,5,3,"transicao",1.22,"s"],
  [40,"Zr","Zircônio",91.224,5,4,"transicao",1.33,"s"],
  [41,"Nb","Nióbio",92.906,5,5,"transicao",1.6,"s"],
  [42,"Mo","Molibdênio",95.95,5,6,"transicao",2.16,"s"],
  [43,"Tc","Tecnécio","[98]",5,7,"transicao",1.9,"s"],
  [44,"Ru","Rutênio",101.07,5,8,"transicao",2.2,"s"],
  [45,"Rh","Ródio",102.91,5,9,"transicao",2.28,"s"],
  [46,"Pd","Paládio",106.42,5,10,"transicao",2.2,"s"],
  [47,"Ag","Prata",107.87,5,11,"transicao",1.93,"s"],
  [48,"Cd","Cádmio",112.41,5,12,"transicao",1.69,"s"],
  [49,"In","Índio",114.82,5,13,"pos_transicao",1.78,"s"],
  [50,"Sn","Estanho",118.71,5,14,"pos_transicao",1.96,"s"],
  [51,"Sb","Antimônio",121.76,5,15,"semimetal",2.05,"s"],
  [52,"Te","Telúrio",127.60,5,16,"semimetal",2.1,"s"],
  [53,"I","Iodo",126.90,5,17,"halogenio",2.66,"s"],
  [54,"Xe","Xenônio",131.29,5,18,"gas_nobre",2.6,"g"],
  [55,"Cs","Césio",132.91,6,1,"alcalino",0.79,"s"],
  [56,"Ba","Bário",137.33,6,2,"alcalino_terroso",0.89,"s"],
  [57,"La","Lantânio",138.91,6,null,"lantanideo",1.1,"s"],
  [58,"Ce","Cério",140.12,6,null,"lantanideo",1.12,"s"],
  [59,"Pr","Praseodímio",140.91,6,null,"lantanideo",1.13,"s"],
  [60,"Nd","Neodímio",144.24,6,null,"lantanideo",1.14,"s"],
  [61,"Pm","Promécio","[145]",6,null,"lantanideo",null,"s"],
  [62,"Sm","Samário",150.36,6,null,"lantanideo",1.17,"s"],
  [63,"Eu","Európio",151.96,6,null,"lantanideo",null,"s"],
  [64,"Gd","Gadolínio",157.25,6,null,"lantanideo",1.2,"s"],
  [65,"Tb","Térbio",158.93,6,null,"lantanideo",null,"s"],
  [66,"Dy","Disprósio",162.50,6,null,"lantanideo",1.22,"s"],
  [67,"Ho","Hólmio",164.93,6,null,"lantanideo",1.23,"s"],
  [68,"Er","Érbio",167.26,6,null,"lantanideo",1.24,"s"],
  [69,"Tm","Túlio",168.93,6,null,"lantanideo",1.25,"s"],
  [70,"Yb","Itérbio",173.05,6,null,"lantanideo",null,"s"],
  [71,"Lu","Lutécio",174.97,6,null,"lantanideo",1.27,"s"],
  [72,"Hf","Háfnio",178.49,6,4,"transicao",1.3,"s"],
  [73,"Ta","Tântalo",180.95,6,5,"transicao",1.5,"s"],
  [74,"W","Tungstênio",183.84,6,6,"transicao",2.36,"s"],
  [75,"Re","Rênio",186.21,6,7,"transicao",1.9,"s"],
  [76,"Os","Ósmio",190.23,6,8,"transicao",2.2,"s"],
  [77,"Ir","Irídio",192.22,6,9,"transicao",2.2,"s"],
  [78,"Pt","Platina",195.08,6,10,"transicao",2.28,"s"],
  [79,"Au","Ouro",196.97,6,11,"transicao",2.54,"s"],
  [80,"Hg","Mercúrio",200.59,6,12,"transicao",2,"l"],
  [81,"Tl","Tálio",204.38,6,13,"pos_transicao",1.62,"s"],
  [82,"Pb","Chumbo",207.2,6,14,"pos_transicao",2.33,"s"],
  [83,"Bi","Bismuto",208.98,6,15,"pos_transicao",2.02,"s"],
  [84,"Po","Polônio","[209]",6,16,"pos_transicao",2,"s"],
  [85,"At","Astato","[210]",6,17,"halogenio",2.2,"s"],
  [86,"Rn","Radônio","[222]",6,18,"gas_nobre",null,"g"],
  [87,"Fr","Frâncio","[223]",7,1,"alcalino",0.7,"s"],
  [88,"Ra","Rádio","[226]",7,2,"alcalino_terroso",0.9,"s"],
  [89,"Ac","Actínio","[227]",7,null,"actinideo",1.1,"s"],
  [90,"Th","Tório",232.04,7,null,"actinideo",1.3,"s"],
  [91,"Pa","Protactínio",231.04,7,null,"actinideo",1.5,"s"],
  [92,"U","Urânio",238.03,7,null,"actinideo",1.38,"s"],
  [93,"Np","Netúnio","[237]",7,null,"actinideo",1.36,"s"],
  [94,"Pu","Plutônio","[244]",7,null,"actinideo",1.28,"s"],
  [95,"Am","Amerício","[243]",7,null,"actinideo",1.3,"s"],
  [96,"Cm","Cúrio","[247]",7,null,"actinideo",1.3,"s"],
  [97,"Bk","Berquélio","[247]",7,null,"actinideo",1.3,"s"],
  [98,"Cf","Califórnio","[251]",7,null,"actinideo",1.3,"s"],
  [99,"Es","Einstênio","[252]",7,null,"actinideo",1.3,"s"],
  [100,"Fm","Férmio","[257]",7,null,"actinideo",1.3,"s"],
  [101,"Md","Mendelévio","[258]",7,null,"actinideo",1.3,"s"],
  [102,"No","Nobélio","[259]",7,null,"actinideo",1.3,"s"],
  [103,"Lr","Laurêncio","[266]",7,null,"actinideo",null,"s"],
  [104,"Rf","Rutherfórdio","[267]",7,4,"transicao",null,"?"],
  [105,"Db","Dúbnio","[268]",7,5,"transicao",null,"?"],
  [106,"Sg","Seabórgio","[269]",7,6,"transicao",null,"?"],
  [107,"Bh","Bóhrio","[270]",7,7,"transicao",null,"?"],
  [108,"Hs","Hássio","[269]",7,8,"transicao",null,"?"],
  [109,"Mt","Meitnério","[278]",7,9,"transicao",null,"?"],
  [110,"Ds","Darmstádtio","[281]",7,10,"transicao",null,"?"],
  [111,"Rg","Roentgênio","[282]",7,11,"transicao",null,"?"],
  [112,"Cn","Copernício","[285]",7,12,"transicao",null,"?"],
  [113,"Nh","Nihônio","[286]",7,13,"pos_transicao",null,"?"],
  [114,"Fl","Fleróvio","[289]",7,14,"pos_transicao",null,"?"],
  [115,"Mc","Moscóvio","[290]",7,15,"pos_transicao",null,"?"],
  [116,"Lv","Livermório","[293]",7,16,"pos_transicao",null,"?"],
  [117,"Ts","Tenessino","[294]",7,17,"halogenio",null,"?"],
  [118,"Og","Oganessônio","[294]",7,18,"gas_nobre",null,"?"]
];
export const CATEGORIAS = {
  alcalino: "Metal alcalino", alcalino_terroso: "Metal alcalino-terroso", transicao: "Metal de transição", pos_transicao: "Outro metal",
  semimetal: "Semimetal", nao_metal: "Ametal", halogenio: "Halogênio", gas_nobre: "Gás nobre", lantanideo: "Lantanídeo", actinideo: "Actinídeo"
};
export const ESTADOS = { s: "sólido", l: "líquido", g: "gasoso", "?": "desconhecido" };
export const TABELA = BRUTO.map(([z, simbolo, nome, massa, periodo, grupo, categoria, eletroneg, estado]) => ({ z, simbolo, nome, massa, periodo, grupo, categoria, eletroneg, estado }));
export const POR_SIMBOLO = Object.fromEntries(TABELA.map(e => [e.simbolo, e]));
/* posição na grade de 18 colunas; lantanídeos e actinídeos em duas linhas separadas (8 e 9) */
export function posicao(e) {
  if (e.z >= 57 && e.z <= 71) return { linha: 9, coluna: e.z - 57 + 3 };
  if (e.z >= 89 && e.z <= 103) return { linha: 10, coluna: e.z - 89 + 3 };
  return { linha: e.periodo, coluna: e.grupo };
}
export const massaNum = e => typeof e.massa === "number" ? e.massa : Number(String(e.massa).replace(/[\[\]]/g, ""));

/* ---------- distribuição eletrônica (estado fundamental) ----------
   Ordem de preenchimento do diagrama de Linus Pauling (regra de Madelung) e as exceções medidas (NIST):
   Cr, Cu, Nb, Mo, Ru, Rh, Pd, Ag, La, Ce, Gd, Pt, Au, Ac, Th, Pa, U, Np, Cm, Lr.
   De Z = 104 em diante, a configuração não foi medida: é a prevista pelo diagrama. */
export const SUBNIVEIS = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"];
const CAP = { s: 2, p: 6, d: 10, f: 14 };
const EXCECOES = { 24: "3d5 4s1", 29: "3d10 4s1", 41: "4d4 5s1", 42: "4d5 5s1", 44: "4d7 5s1", 45: "4d8 5s1", 46: "4d10 5s0", 47: "4d10 5s1",
  57: "4f0 5d1", 58: "4f1 5d1", 64: "4f7 5d1", 78: "5d9 6s1", 79: "5d10 6s1", 89: "5f0 6d1", 90: "5f0 6d2", 91: "5f2 6d1", 92: "5f3 6d1",
  93: "5f4 6d1", 96: "5f7 6d1", 103: "6d0 7p1" };
export const CAMADAS = ["K", "L", "M", "N", "O", "P", "Q"];
export function distribuicao(z) {
  const occ = {}; let resta = z;
  for (const s of SUBNIVEIS) { const n = Math.min(CAP[s[1]], resta); occ[s] = n; resta -= n; if (!resta) break; }
  if (EXCECOES[z]) EXCECOES[z].split(" ").forEach(t => { occ[t.slice(0, 2)] = +t.slice(2); });
  const ordem = SUBNIVEIS.filter(s => occ[s] > 0);
  const camadas = []; ordem.forEach(s => { const n = +s[0]; camadas[n - 1] = (camadas[n - 1] || 0) + occ[s]; });
  for (let i = 0; i < camadas.length; i++) camadas[i] = camadas[i] || 0;
  const SOB = "⁰¹²³⁴⁵⁶⁷⁸⁹", sob = n => String(n).split("").map(d => SOB[d]).join("");
  return { z, subniveis: ordem.map(s => [s, occ[s]]), texto: ordem.map(s => s + sob(occ[s])).join(" "), camadas,
    valencia: camadas[camadas.length - 1], excecao: !!EXCECOES[z], prevista: z >= 104 };
}
