/* AzoNomes e AzoCartas · gera o catálogo de Moléculas, Comparar, RA, RV e Cartões (lab.html) dos dois jogos e o js/em3d.js de cada um (carta → molécula).
   Uso: node scripts/gerar-catalogo.mjs   (grava azonomes/dados/moleculas.json e azocartas/dados/moleculas.json)
   As fichas vêm do catálogo do NitrogenoDados 3D; as de NOVAS são moléculas das cartas que só existem aqui.
   As moléculas e os números dos cartões de RA são os mesmos nos dois jogos: um cartão impresso em um funciona no outro. Muda só a lista de cartas de cada molécula.
   O número do cartão vem da posição em ORDEM, e o desenho dele, de js/lab/codigos.js. NUNCA mude a ordem nem tire uma linha de ORDEM: há cartões impressos. Molécula nova entra no fim.
   Para se algo estiver errado: valências, função, nome, fórmula, tamanho das ligações ou carta sem molécula. */
import fs from "node:fs"; import * as OCL from "../../organica/lib/openchemlib.js";
import { normalizar2D, idcode } from "../../organica/js/quim3d.js"; import { verificar, funcoes, categoria, formula, cadeia, massaMolar } from "../../organica/js/estrutura.js"; import { nomear } from "../../organica/js/nomenclatura.js";
import { MOL } from "../js/moleculas.js"; import { BARALHO as BN } from "../js/cartas.js"; import { BARALHO as BC } from "../../azocartas/js/cartas.js"; import { CODIGOS } from "../js/lab/codigos.js";
const aqui = p => new URL(p, import.meta.url), json = p => JSON.parse(fs.readFileSync(aqui(p), "utf8")), erros = [];
OCL.Resources.register(json("../../organica/lib/openchemlib-dados.json")); const ND = json("../../dadosnitrogenados/dados/moleculas.json"), F3 = json("../dados/moleculas3d.json");
const SEM = "Estrutura das cartas, para treinar o nome. Não achamos um uso comum confiável para citar aqui.", CUIDA = f => `Dados físicos não informados aqui. ${f}`;
/* pf e pe em °C, a 1 atm, valores de referência arredondados (PubChem); null = não informado aqui (melhor não informar do que chutar) */
const N = (smiles, id, dif, pf, pe, agua, obs, seg, usos, apl) => ({ smiles, id, nivel: "medio", dif, apl: apl || ["lab"], pf, pe, agua, usos: usos || SEM, obs, seg, outros: [] });
const NOVAS = [
  N("CC(C)CCN", "3-metilbutan-1-amina", 2, null, 96, "miscível", "A cadeia principal tem quatro carbonos e começa no carbono do –NH₂. O ramo metil fica no carbono 3.", "Inflamável e corrosiva, como as outras aminas pequenas."),
  N("CC(N)CC(C)C", "4-metilpentan-2-amina", 3, null, null, "não informado", "O –NH₂ fica no carbono 2: é o menor número possível. O metil, no 4.", CUIDA("Trate como amina: inflamável e irritante.")),
  N("CNCC", "n-metiletanamina", 2, null, 37, "miscível", "É uma amina secundária: o nitrogênio está ligado a dois carbonos. A cadeia maior (etil) dá o nome; o metil preso ao nitrogênio recebe a letra N.", "Muito inflamável e corrosiva."),
  N("CCN(C)C", "n-n-dimetiletanamina", 2, null, 37, "miscível", "É uma amina terciária: o nitrogênio está ligado a três carbonos e não tem H. Os dois metis presos a ele recebem N,N.", "Muito inflamável e corrosiva."),
  N("CC(C)C(N)=O", "2-metilpropanamida", 2, 128, null, "solúvel", "O carbono do –CONH₂ é o 1 e entra na contagem. O metil fica no carbono 2.", CUIDA("Trate como amida: evite poeira e contato com os olhos.")),
  N("CCC(C)CC(N)=O", "3-metilpentanamida", 3, null, null, "não informado", "A cadeia tem cinco carbonos, contando o do grupo amida, que é o carbono 1. O metil fica no 3.", CUIDA("Trate como amida: evite contato com pele e olhos.")),
  N("CCN(CC)C(=O)CC", "n-n-dietilpropanamida", 3, null, null, "não informado", "A cadeia principal é a do grupo C=O, com três carbonos. Os dois etis estão presos ao nitrogênio: N,N-dietil.", CUIDA("Trate como amida: evite contato com pele e olhos.")),
  N("CC(C)CC#N", "3-metilbutanonitrila", 2, null, 129, "pouco solúvel", "O carbono do –C≡N é o 1 e entra na contagem: são quatro carbonos. O metil fica no 3.", "Inflamável e tóxica, como as outras nitrilas."),
  N("CCC(C)(C)C#N", "2-2-dimetilbutanonitrila", 3, null, null, "não informado", "Dois metis no mesmo carbono, o 2: por isso o nome repete o número, 2,2.", CUIDA("Trate como nitrila: inflamável e tóxica.")),
  N("CC(C)CC[N+](=O)[O-]", "3-metil-1-nitrobutano", 3, null, null, "não informado", "O nitro entra como prefixo, como um ramo. Os ramos vão em ordem alfabética: metil antes de nitro.", CUIDA("Trate como nitrocomposto: inflamável e tóxico.")),
  N("CCC(C)(C)[N+](=O)[O-]", "2-metil-2-nitrobutano", 3, null, null, "não informado", "O metil e o nitro ficam no mesmo carbono, o 2. Na ordem alfabética, metil vem antes de nitro.", CUIDA("Trate como nitrocomposto: inflamável e tóxico.")),
  N("CCC(C)C(C)[N+](=O)[O-]", "3-metil-2-nitropentano", 3, null, null, "não informado", "Numerando pela outra ponta, os ramos ficariam nos carbonos 3 e 4. Por esta ponta, ficam em 2 e 3, que é menor.", CUIDA("Trate como nitrocomposto: inflamável e tóxico.")),
  /* segunda leva das cartas (31/12/2026): as que não estão no NitrogenoDados 3D */
  N("CNC=O", "n-metilmetanamida", 2, -4, 183, "miscível", "É uma amida secundária: o metil está preso ao nitrogênio, e o único carbono da cadeia é o da carbonila.", "Pode prejudicar a gravidez: use só com luvas e capela.", "Solvente e matéria-prima de outros compostos na indústria química; conhecida como N-metilformamida.", ["industria", "lab"]),
  N("CC(=O)N(C)C", "n-n-dimetiletanamida", 2, -20, 165, "miscível", "Os dois metis estão presos ao nitrogênio: N,N-dimetil. A cadeia da carbonila tem dois carbonos, “etanamida”.", "Atravessa a pele e pode prejudicar a gravidez: luvas e capela.", "Solvente industrial (DMAc), usado na fabricação de fibras sintéticas, como o elastano, e de plásticos.", ["industria"]),
  N("CC(=O)Nc1ccccc1", "n-feniletanamida", 2, 114, 304, "pouco solúvel em água fria", "O anel benzênico está preso ao nitrogênio: N-fenil. A cadeia da carbonila tem dois carbonos.", "Irritante; não é mais usada como remédio porque faz mal ao sangue.", "Com o nome de acetanilida (Antifebrina), foi um dos primeiros analgésicos, em 1886. Hoje serve para fabricar corantes e outros compostos.", ["saude", "industria"]),
  N("CCCCC#N", "pentanonitrila", 2, -96, 141, "pouco solúvel", "O carbono do –C≡N é o 1 e entra na contagem: são cinco carbonos.", "Inflamável e tóxica, como as outras nitrilas."),
  N("CCCCCC#N", "hexanonitrila", 2, -80, 164, "pouco solúvel", "Seis carbonos em cadeia reta, contando o do –C≡N.", "Inflamável e tóxica, como as outras nitrilas."),
  N("N#CCc1ccccc1", "2-feniletanonitrila", 2, -24, 234, "pouco solúvel", "O anel fica no carbono 2, vizinho ao do –C≡N. Nome comum: cianeto de benzila.", "Tóxica: no corpo, pode liberar cianeto.", "Matéria-prima na síntese de medicamentos e de perfumes.", ["industria", "saude"]),
  N("N#CCC#N", "propanodinitrila", 3, 32, 220, "solúvel", "Dois grupos –C≡N: o sufixo vira “dinitrila”. Os carbonos dos dois contam na cadeia, que tem três.", "Muito tóxica.", "Conhecida como malononitrila: matéria-prima de medicamentos, corantes e do gás lacrimogêneo CS.", ["industria"]),
  N("N#CCCC#N", "butanodinitrila", 3, 57, 266, "solúvel", "Um –C≡N em cada ponta de uma cadeia de quatro carbonos.", "Tóxica.", "Conhecida como succinonitrila: aditivo do eletrólito de baterias de lítio e matéria-prima na indústria química.", ["industria"]),
  N("CCC(C)[N+](=O)[O-]", "2-nitrobutano", 2, null, 140, "pouco solúvel", "O nitro entra como prefixo e fica no carbono 2: a contagem começa pela ponta mais perto dele.", "Inflamável e tóxico."),
  N("[O-][N+](=O)c1cccc([N+](=O)[O-])c1", "1-3-dinitrobenzeno", 3, 90, 297, "pouco solúvel", "Dois grupos nitro no anel, nas posições 1 e 3: dinitro.", "Muito tóxico e explosivo quando aquecido.", "Matéria-prima da m-fenilenodiamina, usada em corantes e em fibras resistentes ao fogo.", ["industria"]),
  N("Cc1ccc([N+](=O)[O-])cc1", "1-metil-4-nitrobenzeno", 3, 52, 238, "insolúvel", "Metil e nitro estão em lados opostos do anel, nas posições 1 e 4. Na ordem alfabética, metil vem antes de nitro.", "Tóxico.", "Conhecido como p-nitrotolueno: matéria-prima de corantes e de outros compostos aromáticos.", ["industria"])
];
const estrutura = M => { const e = { atomos: [], ligacoes: [] }; for (let i = 0; i < M.getAllAtoms(); i++) { const q = M.getAtomCharge(i); e.atomos.push({ el: M.getAtomLabel(i), x: M.getAtomX(i), y: M.getAtomY(i), ...(q ? { q } : {}) }); } for (let b = 0; b < M.getAllBonds(); b++) e.ligacoes.push({ a: M.getBondAtom(0, b), b: M.getBondAtom(1, b), ordem: M.getBondOrder(b) }); normalizar2D(e); return e; }, maius = s => s[0].toUpperCase() + s.slice(1);
const nova = ({ smiles, ...m }) => { const e = estrutura(OCL.Molecule.fromSmiles(smiles)), C = MOL[smiles], { cadeia: _, ...d3 } = F3[smiles], f = funcoes(e), n = nomear(e, { iupac: 2013 });
  verificar(e).forEach(v => erros.push(`${m.id}: ${v.texto}`)); if (!n.ok || n.nome !== C.nome) erros.push(`${m.id}: carta "${C.nome}", motor "${n.nome}"`); if (formula(d3) !== C.formula || formula(e) !== C.formula) erros.push(`${m.id}: fórmula`); if (f.some(x => x.f && x.f !== C.f)) erros.push(`${m.id}: função`);
  return { ...m, nome: maius(C.nome), iupac: C.nome, formula: formula(e), massa: +massaMolar(e).toFixed(2), cat: categoria(f), grupo: C.f, funcoes: [C.f], cadeia: cadeia(e), nC: n.principal ? n.principal.filter(i => e.atomos[i].el === "C").length : null, nomeAuto: true, idcode: idcode(OCL, e), d2: e, d3 }; };
/* o número do cartão é a posição aqui: as 28 das cartas primeiro, na ordem de js/moleculas.js, depois as outras do NitrogenoDados, na ordem dele */
const ORDEM = [
  "propan-1-amina", "propan-2-amina", "3-metilbutan-1-amina", "4-metilpentan-2-amina", "n-metiletanamina", "n-n-dimetiletanamina", "anilina",
  "acetamida", "2-metilpropanamida", "3-metilpentanamida", "n-metiletanamida", "dmf", "n-n-dietilpropanamida", "benzamida",
  "acetonitrila", "butanonitrila", "2-metilpropanonitrila", "3-metilbutanonitrila", "2-2-dimetilbutanonitrila", "acrilonitrila", "benzonitrila",
  "nitrometano", "2-nitropropano", "1-nitrobutano", "3-metil-1-nitrobutano", "2-metil-2-nitrobutano", "3-metil-2-nitropentano", "nitrobenzeno",
  ...ND.moleculas.slice().sort((a, b) => a.marcador - b.marcador).map(m => m.id).filter(id => !["propan-1-amina", "propan-2-amina", "anilina", "acetamida", "n-metiletanamida", "dmf", "benzamida", "acetonitrila", "butanonitrila", "2-metilpropanonitrila", "acrilonitrila", "benzonitrila", "nitrometano", "2-nitropropano", "1-nitrobutano", "nitrobenzeno"].includes(id)),
  /* segunda leva das cartas: só as que não vêm do NitrogenoDados 3D; as outras já têm número */
  "n-metilmetanamida", "n-n-dimetiletanamida", "n-feniletanamida", "pentanonitrila", "hexanonitrila", "2-feniletanonitrila", "propanodinitrila", "butanodinitrila", "2-nitrobutano", "1-3-dinitrobenzeno", "1-metil-4-nitrobenzeno"
];
const L = [...ND.moleculas.map(({ marcador, ...m }) => ({ ...m })), ...NOVAS.map(nova)], EM3D = {};
for (const k in MOL) { const c = idcode(OCL, estrutura(OCL.Molecule.fromSmiles(k))), m = L.find(x => x.idcode === c), C = MOL[k]; if (!m) { erros.push(`carta sem molécula: ${k} (${C.nome})`); continue; } if (m.formula !== C.formula || m.grupo !== C.f) erros.push(`${m.id}: carta e ficha não batem`); EM3D[k] = m.id;
  if (m.nome.toLowerCase() !== C.nome) { m.outros = [m.nome.toLowerCase(), ...m.outros.filter(o => o !== m.nome.toLowerCase())]; m.nome = maius(C.nome); m.iupac = C.nome; } m.smiles = k; }
L.forEach(m => { m.marcador = ORDEM.indexOf(m.id); if (m.marcador < 0) erros.push(`${m.id}: falta no fim de ORDEM`); m.d3.ligacoes.forEach(l => { const D = Math.hypot(...m.d3.atomos[l.a].pos.map((x, k) => x - m.d3.atomos[l.b].pos[k])); if (D < 0.9 || D > 1.65) erros.push(`${m.id}: ligação de ${D.toFixed(2)} Å`); }); });
if (new Set(L.map(m => m.id)).size !== L.length || new Set(ORDEM).size !== ORDEM.length || ORDEM.some(i => !L.find(m => m.id === i))) erros.push("id repetido ou molécula que sumiu de ORDEM"); if (ORDEM.length > CODIGOS.length) erros.push("faltam códigos em js/lab/codigos.js");
if (erros.length) { console.error(erros.join("\n")); process.exit(1); } L.sort((a, b) => a.marcador - b.marcador);
for (const [pasta, B, tipo, nome] of [["azonomes", BN, "CN", "AzoNomes"], ["azocartas", BC, "CE", "AzoCartas"]]) {
  const M = L.map(({ smiles, ...m }) => { const carta = smiles ? B.filter(x => x.tipo === tipo && x.valor === smiles).map(x => x.cod) : []; if (smiles && !carta.length) erros.push(`${pasta}: ${m.id} sem carta ${tipo}`); return carta.length ? { ...m, carta } : m; });
  fs.writeFileSync(aqui(`../../${pasta}/dados/moleculas.json`), JSON.stringify({ aplicacoes: ND.aplicacoes, moleculas: M }));
  fs.writeFileSync(aqui(`../../${pasta}/js/em3d.js`), `/* ${nome} · ARQUIVO GERADO por azonomes/scripts/gerar-catalogo.mjs: não edite à mão. Liga a molécula da carta à ficha do catálogo (lab.html). */\nexport const EM3D = ${JSON.stringify(EM3D, null, 1)};\n`);
  console.log(`${pasta}: ${M.length} moléculas, ${Object.keys(EM3D).length} das cartas, ${(fs.statSync(aqui(`../../${pasta}/dados/moleculas.json`)).size / 1024).toFixed(0)} KB`);
}
if (erros.length) { console.error(erros.join("\n")); process.exit(1); }
