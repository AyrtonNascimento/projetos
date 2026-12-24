/* SeparaLab 360° · banco de substâncias e materiais
   Valores a 1 atm, de tabelas usuais (CRC Handbook, Perry). Onde o material real tem muitos componentes,
   "simplificado" explica a simplificação didática adotada. Densidades em g/mL; temperaturas em °C;
   solubilidade em g de soluto por 100 g de solvente. */

/* curvas de solubilidade em água (T °C → g/100 g de água) */
const SOL = {
  nacl:     [[0, 35.7], [20, 35.9], [40, 36.4], [60, 37.1], [80, 38.0], [100, 39.2]],
  sacarose: [[0, 179], [20, 204], [40, 238], [60, 287], [80, 362], [100, 487]],
  kno3:     [[0, 13.3], [20, 31.6], [40, 63.9], [60, 110], [80, 169], [100, 246]],
  cuso4:    [[0, 23.1], [20, 32.0], [40, 44.6], [60, 61.8], [80, 83.8], [100, 114]],
  iodo:     [[0, 0.014], [25, 0.03], [50, 0.078], [100, 0.45]]
};
export function interp(tab, x){
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return tab[tab.length - 1][1];
}

/* Antoine (mmHg, °C): log10 P = A − B/(C + T) — usado para a temperatura de ebulição em outras pressões */
const ANTOINE = { agua: [8.07131, 1730.63, 233.426], etanol: [8.20417, 1642.89, 230.3], acetona: [7.02447, 1161.0, 224.0], hexano: [6.87601, 1171.17, 224.41] };

/* substâncias (componentes possíveis). tipo: solvente | soluto | insoluvel | gas | dispersao */
export const SUBST = {
  agua:     { nome: "Água", formula: "H₂O", tipo: "solvente", grupo: "aquoso", tf: 0, te: 100, rho: { s: 0.917, l: 1.00 }, M: 18.02, kf: 1.86, kb: 0.512, cor: "#5aa9e6", padrao: "ondas" },
  etanol:   { nome: "Etanol", formula: "C₂H₅OH", tipo: "solvente", grupo: "anfifilico", tf: -114, te: 78.4, rho: { l: 0.789 }, M: 46.07, cor: "#c9e8f5", padrao: "pontos", inflamavel: true },
  acetona:  { nome: "Acetona (propanona)", formula: "C₃H₆O", tipo: "solvente", grupo: "anfifilico", tf: -95, te: 56, rho: { l: 0.784 }, M: 58.08, cor: "#e4f1f7", padrao: "pontos", inflamavel: true, virtual: true },
  hexano:   { nome: "Hexano", formula: "C₆H₁₄", tipo: "solvente", grupo: "apolar", tf: -95, te: 69, rho: { l: 0.655 }, M: 86.18, cor: "#f3f0d6", padrao: "listras", inflamavel: true, virtual: true },
  oleo:     { nome: "Óleo de soja", formula: "triglicerídeos", tipo: "solvente", grupo: "apolar", tf: -16, te: null, rho: { l: 0.92 }, cor: "#e9b82d", padrao: "listras",
              simplificado: "O óleo de soja é uma mistura de vários triglicerídeos. Aqui ele conta como um único componente (simplificação didática). Ele não ferve: decompõe-se acima de cerca de 300 °C." },
  nacl:     { nome: "Cloreto de sódio (sal)", formula: "NaCl", tipo: "soluto", tf: 801, te: 1465, rho: { s: 2.16 }, M: 58.44, i: 2, sol: SOL.nacl, vap: 0.28, em: ["aquoso"], cor: "#f4f6f8", padrao: "cubos" },
  sacarose: { nome: "Sacarose (açúcar)", formula: "C₁₂H₂₂O₁₁", tipo: "soluto", tf: 186, decompoe: true, rho: { s: 1.59 }, M: 342.3, i: 1, sol: SOL.sacarose, vap: 0.62, em: ["aquoso"], cor: "#fbf6ea", padrao: "cubos" },
  kno3:     { nome: "Nitrato de potássio", formula: "KNO₃", tipo: "soluto", tf: 334, rho: { s: 2.11 }, M: 101.1, i: 2, sol: SOL.kno3, vap: 0.38, em: ["aquoso"], cor: "#ffffff", padrao: "agulhas", virtual: true },
  cuso4:    { nome: "Sulfato de cobre(II)", formula: "CuSO₄", tipo: "soluto", tf: 110, decompoe: true, rho: { s: 2.28 }, M: 159.6, i: 2, sol: SOL.cuso4, vap: 0.2, em: ["aquoso"], cor: "#2f7fd6", corSolucao: "#4aa3ff", padrao: "losangos", virtual: true },
  iodo:     { nome: "Iodo", formula: "I₂", tipo: "soluto", tf: 113.7, te: 184, sublima: true, rho: { s: 4.93 }, M: 253.8, i: 1, sol: SOL.iodo, em: ["aquoso", "anfifilico", "apolar"], solOrg: 20, cor: "#4b2a63", corSolucao: "#9a5a2a", padrao: "losangos", virtual: true },
  clorofila:{ nome: "Pigmentos de folhas", formula: "clorofilas a e b, carotenos, xantofilas", tipo: "soluto", rho: { s: 1.1 }, em: ["anfifilico", "apolar"], solOrg: 5, cor: "#2f8f3a", corSolucao: "#3aa24a", padrao: "pontos",
              simplificado: "O extrato de folhas tem vários pigmentos (clorofila a, clorofila b, β-caroteno, xantofilas). Para classificar a mistura, eles contam juntos como um componente; na cromatografia, aparecem separados." },
  areia:    { nome: "Areia", formula: "SiO₂ e outros minerais", tipo: "insoluvel", tf: 1700, rho: { s: 2.65 }, d: 0.5, cor: "#d8b36a", padrao: "graos",
              simplificado: "Areia é um material com vários minerais (principalmente quartzo, SiO₂). Aqui ela conta como um único componente (simplificação didática)." },
  argila:   { nome: "Argila", formula: "silicatos de alumínio hidratados", tipo: "insoluvel", rho: { s: 2.6 }, d: 0.002, cor: "#a5643a", padrao: "fino",
              simplificado: "Argila é uma mistura de minerais com grãos menores que 0,002 mm. Conta aqui como um único componente (simplificação didática)." },
  serragem: { nome: "Serragem", formula: "celulose, lignina", tipo: "insoluvel", rho: { s: 0.45 }, d: 1.5, cor: "#c98f4a", padrao: "lascas",
              simplificado: "Serragem é madeira moída (celulose, hemicelulose e lignina). Conta como um componente. A densidade 0,45 g/mL é a aparente, com ar nos poros: encharcada, ela acaba afundando." },
  ferro:    { nome: "Ferro (limalha)", formula: "Fe", tipo: "insoluvel", tf: 1538, rho: { s: 7.87 }, d: 0.2, magnetico: true, condutor: true, cor: "#5b5f66", padrao: "agulhas" },
  enxofre:  { nome: "Enxofre", formula: "S₈", tipo: "insoluvel", tf: 115, te: 445, rho: { s: 2.07 }, d: 0.1, hidrofobico: true, solCS2: true, cor: "#f2d33a", padrao: "graos" },
  pedras:   { nome: "Pedras", formula: "minerais diversos", tipo: "insoluvel", rho: { s: 2.6 }, d: 12, cor: "#8a8f95", padrao: "pedras", simplificado: "Pedras são rochas (misturas de minerais). Contam como um componente." },
  feijao:   { nome: "Grãos de feijão", formula: "amido, proteínas, fibras", tipo: "insoluvel", rho: { s: 1.3 }, d: 9, cor: "#6b2f2a", padrao: "pedras", simplificado: "Grão é material biológico com muitas substâncias. Conta como um componente." },
  casca:    { nome: "Cascas e palha", formula: "celulose, lignina", tipo: "insoluvel", rho: { s: 0.25 }, d: 4, leve: true, cor: "#d6c08b", padrao: "lascas", simplificado: "Conta como um componente." },
  ouro:     { nome: "Ouro (pó)", formula: "Au", tipo: "insoluvel", tf: 1064, rho: { s: 19.3 }, d: 0.1, cor: "#e0b43c", padrao: "graos" },
  naftaleno:{ nome: "Naftaleno", formula: "C₁₀H₈", tipo: "insoluvel", tf: 80, te: 218, sublima: true, rho: { s: 1.14 }, d: 2, cor: "#f7f7f2", padrao: "losangos", virtual: true, organicoSoluvel: true },
  carvao:   { nome: "Carvão em pó", formula: "C (com impurezas)", tipo: "insoluvel", rho: { s: 1.4 }, d: 0.05, hidrofobico: true, cor: "#222", padrao: "fino", simplificado: "Carvão é principalmente carbono, com impurezas. Conta como um componente." },
  plastico_pet: { nome: "Flocos de PET", formula: "(C₁₀H₈O₄)ₙ", tipo: "insoluvel", rho: { s: 1.38 }, d: 8, cor: "#9fd3c7", padrao: "lascas" },
  plastico_pp:  { nome: "Flocos de PP (tampinhas)", formula: "(C₃H₆)ₙ", tipo: "insoluvel", rho: { s: 0.91 }, d: 8, cor: "#ef6f6c", padrao: "lascas" },
  aluminio: { nome: "Latas de alumínio (picadas)", formula: "Al", tipo: "insoluvel", tf: 660, rho: { s: 2.70 }, d: 10, condutor: true, cor: "#c7ccd1", padrao: "lascas" },
  cobre:    { nome: "Cobre (fios picados)", formula: "Cu", tipo: "insoluvel", tf: 1085, rho: { s: 8.96 }, d: 4, condutor: true, cor: "#c8703a", padrao: "agulhas" },
  pvc:      { nome: "PVC (capa dos fios, picada)", formula: "(C₂H₃Cl)ₙ", tipo: "insoluvel", rho: { s: 1.38 }, d: 4, cor: "#3a4350", padrao: "lascas" },
  vidro:    { nome: "Cacos de vidro", formula: "silicatos", tipo: "insoluvel", rho: { s: 2.5 }, d: 10, cor: "#cfe9e6", padrao: "losangos", simplificado: "Vidro é um sólido amorfo de silicatos. Conta como um componente." },
  n2:       { nome: "Nitrogênio", formula: "N₂", tipo: "gas", tf: -210, te: -196, M: 28.0, cor: "#cfd8ff", padrao: "pontos" },
  o2:       { nome: "Oxigênio", formula: "O₂", tipo: "gas", tf: -218, te: -183, M: 32.0, cor: "#d8f0ff", padrao: "pontos" },
  ar_g:     { nome: "Argônio", formula: "Ar", tipo: "gas", tf: -189, te: -186, M: 39.95, cor: "#ead8ff", padrao: "pontos" },
  co2:      { nome: "Dióxido de carbono", formula: "CO₂", tipo: "gas", sublimaA: -78.5, M: 44.0, cor: "#e9e9e9", padrao: "pontos" },
  /* dispersões (fase dispersa vista só ao microscópio) */
  gordura:  { nome: "Gordura do leite (gotículas)", formula: "triglicerídeos", tipo: "dispersao", rho: { l: 0.93 }, r: 2e-6, cor: "#fffdf4", padrao: "pontos" },
  caseina:  { nome: "Proteínas do leite (micelas de caseína)", formula: "proteínas", tipo: "dispersao", rho: { s: 1.1 }, r: 1e-7, cor: "#fff", padrao: "pontos" },
  hemacias: { nome: "Hemácias", formula: "células", tipo: "dispersao", rho: { s: 1.10 }, r: 4e-6, cor: "#b3202a", padrao: "pontos" },
  leucocitos:{ nome: "Leucócitos e plaquetas", formula: "células", tipo: "dispersao", rho: { s: 1.07 }, r: 5e-6, cor: "#f2efe6", padrao: "pontos" },
  plasma:   { nome: "Plasma", formula: "água, proteínas, sais, glicose…", tipo: "solvente", grupo: "aquoso", rho: { l: 1.025 }, cor: "#f0c94a", padrao: "ondas", simplificado: "O plasma é uma solução aquosa com proteínas, sais e outras substâncias. Conta como um componente." }
};

/* materiais que o estudante pega na prateleira; cada um leva uma ou mais substâncias */
export const MATERIAIS = [
  { id: "agua", nome: "Água (líquida)", emoji: "💧", subs: [["agua", 1, "l"]], massa: 100, unidade: "mL", rho: 1.0 },
  { id: "gelo", nome: "Gelo", emoji: "🧊", subs: [["agua", 1, "s"]], massa: 30, rho: 0.917 },
  { id: "vapor", nome: "Vapor de água", emoji: "♨️", subs: [["agua", 1, "g"]], massa: 0.1, so: "sistemas" },
  { id: "sal", nome: "Sal de cozinha", emoji: "🧂", subs: [["nacl", 1, "s"]], massa: 10 },
  { id: "acucar", nome: "Açúcar", emoji: "🍬", subs: [["sacarose", 1, "s"]], massa: 10 },
  { id: "oleo", nome: "Óleo de soja", emoji: "🫒", subs: [["oleo", 1, "l"]], massa: 46, unidade: "mL", rho: 0.92 },
  { id: "etanol", nome: "Etanol (álcool)", emoji: "🍶", subs: [["etanol", 1, "l"]], massa: 39.5, unidade: "mL", rho: 0.789 },
  { id: "areia", nome: "Areia", emoji: "🏖️", subs: [["areia", 1, "s"]], massa: 20 },
  { id: "argila", nome: "Argila", emoji: "🟤", subs: [["argila", 1, "s"]], massa: 5 },
  { id: "serragem", nome: "Serragem", emoji: "🪵", subs: [["serragem", 1, "s"]], massa: 5 },
  { id: "ferro", nome: "Limalha de ferro", emoji: "🧲", subs: [["ferro", 1, "s"]], massa: 10 },
  { id: "enxofre", nome: "Enxofre em pó", emoji: "🟡", subs: [["enxofre", 1, "s"]], massa: 10 },
  { id: "pedras", nome: "Pedras", emoji: "🪨", subs: [["pedras", 1, "s"]], massa: 30 },
  { id: "feijao", nome: "Grãos de feijão", emoji: "🫘", subs: [["feijao", 1, "s"]], massa: 30 },
  { id: "casca", nome: "Cascas e palha", emoji: "🌾", subs: [["casca", 1, "s"]], massa: 3 },
  { id: "pigmento", nome: "Extrato de folhas (pigmentos)", emoji: "🌿", subs: [["clorofila", 1, "s"]], massa: 0.5 },
  { id: "carvao", nome: "Carvão em pó", emoji: "⬛", subs: [["carvao", 1, "s"]], massa: 5 },
  { id: "leite", nome: "Leite integral", emoji: "🥛", subs: [["agua", 0.87, "l"], ["gordura", 0.035, "l"], ["caseina", 0.033, "s"], ["sacarose", 0.06, "dissolvido"]], massa: 103, unidade: "mL", rho: 1.03,
    nota: "O leite parece homogêneo, mas ao microscópio tem gotículas de gordura e micelas de proteína dispersas: é um coloide. A lactose foi representada como açúcar dissolvido (simplificação)." },
  { id: "sangue", nome: "Sangue (amostra com anticoagulante)", emoji: "🩸", so: "temas", subs: [["plasma", 0.55, "l"], ["leucocitos", 0.01, "s"], ["hemacias", 0.44, "s"]], massa: 10.6, unidade: "mL", rho: 1.06 },
  { id: "hexano", nome: "Hexano (só virtual)", emoji: "🧪", subs: [["hexano", 1, "l"]], massa: 32.8, unidade: "mL", rho: 0.655, virtual: true },
  { id: "acetona", nome: "Acetona (só virtual)", emoji: "🧪", subs: [["acetona", 1, "l"]], massa: 39.2, unidade: "mL", rho: 0.784, virtual: true },
  { id: "iodo", nome: "Iodo (só virtual)", emoji: "🟣", subs: [["iodo", 1, "s"]], massa: 1, virtual: true },
  { id: "naftaleno", nome: "Naftaleno (só virtual)", emoji: "⚪", subs: [["naftaleno", 1, "s"]], massa: 5, virtual: true },
  { id: "kno3", nome: "Nitrato de potássio (só virtual)", emoji: "🧂", subs: [["kno3", 1, "s"]], massa: 20, virtual: true },
  { id: "cuso4", nome: "Sulfato de cobre (só virtual)", emoji: "🔷", subs: [["cuso4", 1, "s"]], massa: 5, virtual: true },
  { id: "ouro", nome: "Pó de ouro", emoji: "🥇", subs: [["ouro", 1, "s"]], massa: 1, so: "temas" },
  { id: "ar", nome: "Ar atmosférico seco", emoji: "🌬️", subs: [["n2", 0.755, "g"], ["o2", 0.231, "g"], ["ar_g", 0.0129, "g"], ["co2", 0.0006, "g"]], massa: 1.2, unidade: "L",
    nota: "Composição em massa do ar seco. O ar real também tem vapor de água (variável), neônio, hélio e outros em quantidades mínimas." },
  { id: "n2", nome: "Nitrogênio gasoso", emoji: "🫧", subs: [["n2", 1, "g"]], massa: 1.17, unidade: "L" },
  { id: "o2", nome: "Oxigênio gasoso", emoji: "🫧", subs: [["o2", 1, "g"]], massa: 1.33, unidade: "L" },
  { id: "co2", nome: "Gás carbônico", emoji: "🫧", subs: [["co2", 1, "g"]], massa: 1.83, unidade: "L" },
  { id: "pet", nome: "Flocos de PET", emoji: "♻️", subs: [["plastico_pet", 1, "s"]], massa: 10, so: "temas" },
  { id: "pp", nome: "Tampinhas de PP", emoji: "♻️", subs: [["plastico_pp", 1, "s"]], massa: 10, so: "temas" },
  { id: "aluminio", nome: "Alumínio picado", emoji: "🥫", subs: [["aluminio", 1, "s"]], massa: 10, so: "temas" },
  { id: "vidro", nome: "Cacos de vidro", emoji: "🍾", subs: [["vidro", 1, "s"]], massa: 10, so: "temas" },
  { id: "cabos", nome: "Fios elétricos picados (cobre + PVC)", emoji: "🔌", subs: [["cobre", .6, "s"], ["pvc", .4, "s"]], massa: 10, so: "temas" }
];
export const MAT = Object.fromEntries(MATERIAIS.map(m => [m.id, m]));

/* temperatura de ebulição na pressão P (atm) */
export function tEbulicao(id, P = 1){
  const s = SUBST[id]; if (!s || s.te === null || s.te === undefined) return null;
  if (Math.abs(P - 1) < 1e-6) return s.te;
  const a = ANTOINE[id];
  if (a) { const [A, B, C] = a; return B / (A - Math.log10(P * 760)) - C; }
  // Clausius–Clapeyron com a regra de Trouton (ΔHvap ≈ 88 J/mol·K × Tb)
  const Tb = s.te + 273.15, dH = 88 * Tb; return 1 / (1 / Tb - 8.314 * Math.log(P) / dH) - 273.15;
}
/* pressão de vapor (atm) a T, para quem tem Antoine */
export function pVapor(id, T){ const a = ANTOINE[id]; if (!a) return null; const [A, B, C] = a; return Math.pow(10, A - B / (C + T)) / 760; }
export const solubilidade = (id, T) => { const s = SUBST[id]; return s && s.sol ? interp(s.sol, T) : 0; };
