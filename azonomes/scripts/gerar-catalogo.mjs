/* OxiNomes · gera dados/moleculas.json (o catálogo de Moléculas, Comparar, RA, RV e Cartões, em lab.html) e js/em3d.js (carta → molécula).
   Uso: node scripts/gerar-catalogo.mjs
   As fichas vêm do catálogo do OxiCartas; as treze de NOVAS só existem aqui. O número do cartão de RA vem da posição em ORDEM, e o desenho dele, de js/lab/codigos.js.
   NUNCA mude a ordem nem tire uma linha de ORDEM: há cartões impressos. Molécula nova entra no fim.
   Para se algo estiver errado: valências, função, nome, fórmula, tamanho das ligações ou carta sem molécula. */
import fs from "node:fs"; import * as OCL from "../../organica/lib/openchemlib.js";
import { normalizar2D, idcode } from "../../organica/js/quim3d.js"; import { verificar, funcoes, categoria, formula, cadeia, massaMolar } from "../../organica/js/estrutura.js"; import { nomear } from "../../organica/js/nomenclatura.js";
import { MOL } from "../js/moleculas.js"; import { BARALHO } from "../js/cartas.js"; import { CODIGOS } from "../js/lab/codigos.js";
const aqui = p => new URL(p, import.meta.url), json = p => JSON.parse(fs.readFileSync(aqui(p), "utf8")), erros = [];
OCL.Resources.register(json("../../organica/lib/openchemlib-dados.json")); const OX = json("../../oxicartas/dados/moleculas.json"), F3 = json("../dados/moleculas3d.json");
const SEM = "Estrutura das cartas, para treinar o nome. Não achamos um uso comum confiável para citar aqui.", CUIDA = f => `Dados físicos não informados aqui. ${f}`;
/* pf e pe em °C, a 1 atm, valores de referência arredondados; null = não informado aqui (melhor não informar do que chutar) */
const N = (smiles, id, dif, apl, pf, pe, agua, usos, obs, seg, outros = []) => ({ smiles, id, nivel: "medio", dif, apl, pf, pe, agua, usos, obs, seg, outros });
const NOVAS = [
  N("CCCCC(CCC)C(=O)O", "acido-2-propil-hexanoico", 3, ["lab"], null, null, "não informado", SEM, "A cadeia principal passa pela carboxila e tem seis carbonos. O ramo, no carbono 2, tem três: é o propil.", CUIDA("Trate como ácido que irrita pele e olhos.")),
  N("CCC(CC)C(=O)CC", "4-etil-hexan-3-ona", 3, ["lab"], null, null, "não informado", SEM, "Contando pela outra ponta, a carbonila ficaria no carbono 4. O nome usa o menor número: 3.", CUIDA("Trate como cetona inflamável.")),
  N("CCCCC(C)CC(C)C=O", "2-4-dimetiloctanal", 3, ["lab"], null, null, "não informado", SEM, "O carbono do CHO é sempre o 1 e nem aparece no nome. Os dois ramos são metis, nos carbonos 2 e 4.", CUIDA("Trate como aldeído: irrita olhos e vias respiratórias.")),
  N("CCC(C)C(C)C=O", "2-3-dimetilpentanal", 2, ["lab"], null, null, "não informado", SEM, "A contagem começa no carbono do CHO. Os dois metis ficam em carbonos vizinhos, o 2 e o 3.", CUIDA("Trate como aldeído: irrita olhos e vias respiratórias.")),
  N("CCCC(C)(O)CC", "3-metil-hexan-3-ol", 2, ["lab"], null, null, "não informado", SEM, "A hidroxila e o metil estão no mesmo carbono, que se liga a outros três: é um álcool terciário.", CUIDA("Trate como álcool inflamável.")),
  N("CC(O)C(C)C(C)C", "3-4-dimetilpentan-2-ol", 3, ["lab"], null, null, "não informado", SEM, "Tem a mesma fórmula do 2,4-dimetilpentan-3-ol. Mudam a posição da hidroxila e a dos ramos: são isômeros.", CUIDA("Trate como álcool inflamável.")),
  N("CCCC(CCC)C(=O)CC", "4-propil-heptan-3-ona", 3, ["lab"], null, null, "não informado", SEM, "A cadeia principal tem sete carbonos e passa pela carbonila, no carbono 3. O ramo do carbono 4 é o propil.", CUIDA("Trate como cetona inflamável.")),
  N("CCCCOCC", "1-etoxibutano", 2, ["lab"], null, 92, "pouco solúvel", SEM, "O lado menor do oxigênio vira “etoxi”, e o maior dá o nome “butano”.", "Muito inflamável.", ["éter butílico e etílico"]),
  N("Cc1c(O)cccc1CC", "3-etil-2-metilfenol", 3, ["lab"], null, null, "não informado", SEM, "Tem a mesma fórmula do 3-etil-4-metilfenol. Muda só a posição do metil: são isômeros.", CUIDA("Trate como fenol: tóxico e corrosivo.")),
  N("CCC(=O)OC", "propanoato-de-metila", 2, ["industria", "aroma"], -88, 80, "pouco solúvel", "Solvente de tintas e vernizes, com cheiro de fruta.", "Tem a mesma fórmula do etanoato de etila. O nome muda porque o C=O está do lado de três carbonos.", "Muito inflamável; o vapor irrita olhos e vias respiratórias.", ["propionato de metila"]),
  N("CCCC(CC)CCC(=O)O", "acido-4-etil-heptanoico", 3, ["lab"], null, null, "não informado", SEM, "O carbono 1 é o da carboxila. O ramo, no carbono 4, é o etil.", CUIDA("Trate como ácido que irrita pele e olhos.")),
  N("CCCC(=O)OCCC", "butanoato-de-propila", 2, ["aroma"], -95, 143, "pouco solúvel", "Tem cheiro de fruta e aparece em aromas.", "O “butanoato” conta os carbonos do lado do C=O; a “propila”, os do outro oxigênio.", "Inflamável.", ["butirato de propila"]),
  N("CCCCCCOC", "1-metoxi-hexano", 2, ["lab"], null, null, "não informado", SEM, "O lado menor do oxigênio vira “metoxi”, e o maior dá o nome “hexano”.", CUIDA("Trate como éter inflamável."))
];
/* o número do cartão é a posição aqui: as 28 do baralho primeiro, depois as outras do catálogo */
const ORDEM = [
  "etoxibenzeno", "4-metilfenol", "2-4-dimetilpentan-3-ol", "3-etil-4-metilfenol", "3-metilbutanal", "etanal",
  "3-3-dimetilbutan-1-ol", "butanona", "metoximetano", "3-4-dimetil-hexan-2-ona", "metanoato-de-butila", "etanoato-de-etila",
  "acido-3-metil-hex-2-enoico", "acido-butanoico", "acido-2-propil-hexanoico", "4-etil-hexan-3-ona", "2-4-dimetiloctanal", "2-3-dimetilpentanal",
  "3-metil-hexan-3-ol", "3-4-dimetilpentan-2-ol", "4-propil-heptan-3-ona", "1-etoxibutano", "3-etil-2-metilfenol", "propanoato-de-metila",
  "acido-4-etil-heptanoico", "butanoato-de-propila", "1-metoxi-hexano", "2-metilfenol", "3-etil-5-metilfenol", "metanol",
  "etanol", "propan-1-ol", "propan-2-ol", "butan-1-ol", "2-metilpropan-2-ol", "5-metil-heptan-2-ol",
  "but-3-en-2-ol", "prop-2-en-1-ol", "etano-1,2-diol", "glicerol", "cicloexanol", "fenilmetanol",
  "fenol", "timol", "etoxietano", "metoxibenzeno", "mtbe", "metanal",
  "propanal", "butanal", "hexanal", "benzaldeido", "propanona", "pentan-2-ona",
  "pentan-3-ona", "heptan-2-ona", "cicloexanona", "acido-metanoico", "acido-etanoico", "acido-propanoico",
  "acido-decanoico", "acido-benzoico", "acido-latico", "metanoato-de-metila", "etanoato-de-pentila", "etanoato-de-isopentila",
  "butanoato-de-etila", "etanoato-de-octila", "benzoato-de-metila", "salicilato-de-metila", "etanoato-de-sodio", "metanoato-de-sodio",
  "benzoato-de-sodio", "octadecanoato-de-sodio", "propeno", "hexano", "4-etil-2-metil-heptano", "tolueno",
  "6-metil-hept-2-en-4-ol", "2-4-dimetilbenzeno-1-3-diol", "3-metilbutanoato-de-etila", "3-propan-2-il-hexan-2-ona", "2-metoxibutano", "etenol"
];
const estrutura = M => { const e = { atomos: [], ligacoes: [] }; for (let i = 0; i < M.getAllAtoms(); i++) e.atomos.push({ el: M.getAtomLabel(i), x: M.getAtomX(i), y: M.getAtomY(i) }); for (let b = 0; b < M.getAllBonds(); b++) e.ligacoes.push({ a: M.getBondAtom(0, b), b: M.getBondAtom(1, b), ordem: M.getBondOrder(b) }); normalizar2D(e); return e; }, maius = s => s[0].toUpperCase() + s.slice(1);
const nova = ({ smiles, ...m }) => { const e = estrutura(OCL.Molecule.fromSmiles(smiles)), C = MOL[smiles], { cadeia: _, ...d3 } = F3[smiles], f = funcoes(e), n = nomear(e, { iupac: 2013 });
  verificar(e).forEach(v => erros.push(`${m.id}: ${v.texto}`)); if (!n.ok || n.nome !== C.nome) erros.push(`${m.id}: carta "${C.nome}", motor "${n.nome}"`); if (formula(d3) !== C.formula || formula(e) !== C.formula) erros.push(`${m.id}: fórmula`); if (f.some(x => x.f && x.f !== C.f)) erros.push(`${m.id}: função`);
  return { ...m, nome: maius(C.nome), iupac: C.nome, formula: formula(e), massa: +massaMolar(e).toFixed(2), cat: categoria(f), grupo: C.f, funcoes: [C.f], cadeia: cadeia(e), nC: n.principal ? n.principal.filter(i => e.atomos[i].el === "C").length : null, nomeAuto: true, idcode: idcode(OCL, e), d2: e, d3 }; };
const L = [...OX.moleculas.map(({ carta, ...m }) => ({ ...m, usos: m.usos.replace("Estrutura do baralho, para treinar o reconhecimento da função.", "Estrutura do OxiCartas, para treinar o reconhecimento da função."), obs: m.obs.replace("A carta não informa", "O nome não informa") })), ...NOVAS.map(nova)], EM3D = {};
for (const k in MOL) { const c = idcode(OCL, estrutura(OCL.Molecule.fromSmiles(k))), m = L.find(x => x.idcode === c), C = MOL[k]; if (!m) { erros.push(`carta sem molécula: ${k} (${C.nome})`); continue; } if (m.formula !== C.formula || m.grupo !== C.f) erros.push(`${m.id}: carta e ficha não batem`); EM3D[k] = m.id; m.carta = BARALHO.filter(x => x.tipo === "CN" && x.valor === k).map(x => x.cod);
  if (m.nome.toLowerCase() !== C.nome) { m.outros = [m.nome.toLowerCase(), ...m.outros]; m.nome = maius(C.nome); m.iupac = C.nome; } }
L.forEach(m => { m.marcador = ORDEM.indexOf(m.id); if (m.marcador < 0) erros.push(`${m.id}: falta no fim de ORDEM`); m.d3.ligacoes.forEach(l => { const D = Math.hypot(...m.d3.atomos[l.a].pos.map((x, k) => x - m.d3.atomos[l.b].pos[k])); if (m.grupo !== "sal" && (D < 0.9 || D > 1.65)) erros.push(`${m.id}: ligação de ${D.toFixed(2)} Å`); }); });
if (new Set(L.map(m => m.id)).size !== L.length || new Set(ORDEM).size !== ORDEM.length || ORDEM.some(i => !L.find(m => m.id === i))) erros.push("id repetido ou molécula que sumiu de ORDEM"); if (ORDEM.length > CODIGOS.length) erros.push("faltam códigos em js/lab/codigos.js");
if (process.argv.includes("--ordem")) { console.log(JSON.stringify([...Object.values(EM3D), ...L.filter(m => !m.carta).map(m => m.id)])); process.exit(0); }
if (erros.length) { console.error(erros.join("\n")); process.exit(1); } L.sort((a, b) => a.marcador - b.marcador);
fs.writeFileSync(aqui("../dados/moleculas.json"), JSON.stringify({ aplicacoes: OX.aplicacoes, moleculas: L }));
fs.writeFileSync(aqui("../js/em3d.js"), `/* OxiNomes · ARQUIVO GERADO por scripts/gerar-catalogo.mjs: não edite à mão. Liga a molécula da carta à ficha do catálogo (lab.html). */\nexport const EM3D = ${JSON.stringify(EM3D, null, 1)};\n`);
console.log(`${L.length} moléculas, ${Object.keys(EM3D).length} do baralho, ${(fs.statSync(aqui("../dados/moleculas.json")).size / 1024).toFixed(0)} KB`);
