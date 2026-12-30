/* OxiCartas · gera dados/moleculas.json (o catálogo de Moléculas, Comparar, RA, RV e Cartões) e js/em3d.js (carta → molécula).
   Uso: node scripts/gerar-catalogo.mjs
   As fichas vêm do OxigenoDados 3D (55) e do PlacasLab 3D (6), com o mesmo número de marcador de RA de lá. As dez de NOVAS só existem aqui.
   MARCADOR: número fixo do cartão de RA, de 0 a 249. NUNCA mude nem reaproveite um número: há cartões impressos. Livres quando estas dez entraram: 39, 155 a 159 e 215 a 219. Sobrou só o 39.
   Para se algo estiver errado: valências, função, nome, fórmula, marcador repetido ou carta sem molécula. */
import fs from "node:fs"; import * as OCL from "../../organica/lib/openchemlib.js";
import { gerar3D, normalizar2D, idcode } from "../../organica/js/quim3d.js"; import { verificar, funcoes, categoria, formula, cadeia, massaMolar } from "../../organica/js/estrutura.js"; import { nomear } from "../../organica/js/nomenclatura.js";
import { MOL } from "../js/moleculas.js"; import { BARALHO } from "../js/cartas.js";
const aqui = p => new URL(p, import.meta.url), json = p => JSON.parse(fs.readFileSync(aqui(p), "utf8")), erros = [];
OCL.Resources.register(json("../../organica/lib/openchemlib-dados.json"));
const OX = json("../../dadosoxigenados/dados/moleculas.json"), PL = json("../../placasoxigenadas/dados/moleculas.json");

/* pf e pe em °C, a 1 atm, valores de referência arredondados; null = não informado aqui (melhor não informar do que chutar) */
const SEM = "Estrutura do baralho, para treinar o reconhecimento da função. Não achamos um uso comum confiável para citar aqui.", N = (marcador, smiles, id, dif, apl, pf, pe, agua, usos, obs, seg, outros = []) => ({ marcador, smiles, id, dif, apl, pf, pe, agua, usos, obs, seg, outros });
const NOVAS = [
  N(155, "CC(C)C(O)C(C)C", "2-4-dimetilpentan-3-ol", 2, ["industria", "lab"], null, 139, "pouco solúvel", "Solvente e reagente de laboratório.", "O carbono da hidroxila está ligado a outros dois carbonos: é um álcool secundário.", "Inflamável; irrita os olhos.", ["di-isopropilcarbinol"]),
  N(156, "CCCCOC=O", "metanoato-de-butila", 2, ["industria", "aroma"], -91, 107, "pouco solúvel", "Solvente de vernizes e componente de aromas de fruta.", "O lado do C=O tem só um carbono (metanoato); o lado do oxigênio tem quatro (butila). Há um H na carbonila, mas a função é éster.", "Inflamável; irrita olhos e vias respiratórias.", ["formiato de butila"]),
  N(157, "CCCC(C)=CC(=O)O", "acido-3-metil-hex-2-enoico", 3, ["saude"], null, null, "não informado", "Participa do cheiro do suor das axilas, formado pela ação de bactérias da pele.", "Tem uma ligação dupla e uma carboxila. A carta não informa se é o isômero E ou o Z: o modelo 3D mostra a forma E.", "Dados físicos não informados aqui. Trate como ácido que irrita pele e olhos."),
  N(158, "Cc1cc(O)cc(CC)c1", "3-etil-5-metilfenol", 3, ["lab"], null, null, "não informado", SEM, "Tem a mesma fórmula do 3-etil-4-metilfenol. Muda só a posição dos ramos: são isômeros.", "Dados físicos não informados aqui. Trate como fenol: tóxico e corrosivo."),
  N(159, "CC(C)CC=O", "3-metilbutanal", 2, ["aroma"], -51, 92, "pouco solúvel", "Faz parte do aroma do malte, do cacau e de queijos.", "O C=O está na ponta, no carbono 1, e o metil fica no carbono 3.", "Muito inflamável; irrita os olhos.", ["isovaleraldeído"]),
  N(215, "CC=CC(O)CC(C)C", "6-metil-hept-2-en-4-ol", 3, ["lab"], null, null, "não informado", SEM, "Há uma ligação dupla, mas a hidroxila está em um carbono saturado. Por isso é álcool, e não enol. A carta não informa se é o isômero E ou o Z: o modelo 3D mostra a forma E.", "Dados físicos não informados aqui. Trate como álcool inflamável."),
  N(216, "Oc1ccc(C)c(O)c1C", "2-4-dimetilbenzeno-1-3-diol", 3, ["lab"], null, null, "não informado", SEM, "Tem duas hidroxilas no anel. Continua sendo um fenol.", "Dados físicos não informados aqui. Trate como fenol: tóxico e irritante."),
  N(217, "CCOC(=O)CC(C)C", "3-metilbutanoato-de-etila", 2, ["aroma"], -99, 135, "pouco solúvel", "Faz parte do aroma de várias frutas.", "O lado do C=O tem a cadeia ramificada (3-metilbutanoato); o lado do oxigênio dá a “etila”.", "Inflamável.", ["isovalerato de etila"]),
  N(218, "CCCC(C(C)C)C(C)=O", "3-propan-2-il-hexan-2-ona", 3, ["lab"], null, null, "não informado", SEM, "O ramo tem três carbonos: é o propan-2-il, também chamado de isopropil. A carbonila está no carbono 2.", "Dados físicos não informados aqui. Trate como cetona inflamável."),
  N(219, "CCC(C)OC", "2-metoxibutano", 2, ["lab"], null, 60, "pouco solúvel", SEM, "O oxigênio liga o metil ao segundo carbono do butano.", "Muito inflamável."),
].map(m => ({ nivel: "medio", ...m }));
/* só para o modelo 3D, na mesma ordem de átomos: o gerador precisa de um isômero definido */
const EM_3D = { "CCCC(C)=CC(=O)O": "CCC/C(C)=C/C(=O)O", "CC=CC(O)CC(C)C": "C/C=C/C(O)CC(C)C", "CCCC(C(C)C)C(C)=O": "CCC[C@H](C(C)C)C(C)=O", "CCC(C)OC": "CC[C@H](C)OC" };
/* fichas do OxigenoDados que citam o capítulo dos dados: aqui o texto fala só da molécula */
const TROCA = {
  etanol: { obs: "O álcool etílico (C₂H₆O) também se chama etanol. Faz ligações de hidrogênio, por isso ferve bem acima do etano." },
  "5-metil-heptan-2-ol": { usos: "Serve para treinar cadeia principal, numeração e posição da hidroxila." },
  metanal: { obs: "É o aldeído mais simples: CH₂O. Também é chamado de formaldeído." },
  etanal: { obs: "Não faz ligação de hidrogênio entre suas moléculas (não tem H ligado a O), mas faz com a água: por isso se dissolve nela." },
  propanona: { obs: "A acetona (C₃H₆O) é a propanona. O número 2 pode ser omitido, porque na propanona a carbonila só pode estar no meio." },
  "etanoato-de-pentila": { obs: "CH₃COO(CH₂)₄CH₃. O grupo –COO– entre duas cadeias faz dele um éster, e não um anidrido." },
  propeno: { obs: "Não tem oxigênio: serve de comparação. A dupla recebe o menor número: prop-1-eno, ou só propeno." },
  hexano: { obs: "Não tem oxigênio: serve de comparação. É uma cadeia aberta de seis carbonos, sem ramos." },
  "4-etil-2-metil-heptano": { usos: "Hidrocarboneto de comparação, para treinar a escolha da cadeia principal." },
  tolueno: { usos: "Solvente de tintas e colas.", obs: "Tem anel aromático, mas não tem oxigênio. Por isso não é uma função oxigenada. Fórmula C₇H₈." },
  "4-metilfenol": { obs: "Fenol com um metil no carbono oposto (4) ao da hidroxila." }
};
const DE_LA = ["4-metilfenol", "3-4-dimetil-hexan-2-ona", "etoxibenzeno", "3-3-dimetilbutan-1-ol", "3-etil-4-metilfenol", "etenol"];
const limpa = ({ cap, est, ...m }) => ({ ...m, ...TROCA[m.id] }), estrutura = M => { const e = { atomos: [], ligacoes: [] }; for (let i = 0; i < M.getAllAtoms(); i++) e.atomos.push({ el: M.getAtomLabel(i), x: M.getAtomX(i), y: M.getAtomY(i) }); for (let b = 0; b < M.getAllBonds(); b++) e.ligacoes.push({ a: M.getBondAtom(0, b), b: M.getBondAtom(1, b), ordem: M.getBondOrder(b) }); normalizar2D(e); return e; };
const nova = ({ smiles, ...m }) => { const M = OCL.Molecule.fromSmiles(smiles), e = estrutura(M), C = MOL[smiles], d3 = gerar3D(OCL, EM_3D[smiles] ? OCL.Molecule.fromSmiles(EM_3D[smiles]) : M, { tentativas: 6 }), f = funcoes(e), n = nomear(e, { iupac: 2013 }), nome = C.nome;
  if (process.env.DEPURAR) console.log("ok", m.id); verificar(e).forEach(v => erros.push(`${m.id}: ${v.texto}`)); if (!n.ok || n.nome !== nome) erros.push(`${m.id}: carta "${nome}", motor "${n.nome}"`); if (formula(d3) !== C.formula || formula(e) !== C.formula) erros.push(`${m.id}: fórmula`); if (f.some(x => x.f && x.f !== C.f)) erros.push(`${m.id}: função`);
  d3.ligacoes.forEach(l => { const L = Math.hypot(...d3.atomos[l.a].pos.map((x, k) => x - d3.atomos[l.b].pos[k])); if (L < 0.9 || L > 2.15) erros.push(`${m.id}: ligação de ${L.toFixed(2)} Å`); });
  return { ...m, nome: nome[0].toUpperCase() + nome.slice(1), iupac: nome, formula: formula(e), massa: +massaMolar(e).toFixed(2), cat: categoria(f), grupo: C.f, funcoes: [C.f], cadeia: cadeia(e), nC: n.principal ? n.principal.filter(i => e.atomos[i].el === "C").length : null, nomeAuto: true, idcode: idcode(OCL, e), d2: e, d3 }; };
const L = [...OX.moleculas.map(limpa), ...DE_LA.map(id => { const m = PL.moleculas.find(x => x.id === id); return { ...limpa(m), ...(id === "etenol" ? { grupo: "enol" } : {}) }; }), ...NOVAS.map(nova)].sort((a, b) => a.marcador - b.marcador);
const EM3D = {}; for (const k in MOL) { const c = idcode(OCL, estrutura(OCL.Molecule.fromSmiles(k))), m = L.find(x => x.idcode === c); if (!m) { erros.push(`carta sem molécula: ${k} (${MOL[k].nome})`); continue; } if (m.formula !== MOL[k].formula || m.grupo !== MOL[k].f) erros.push(`${m.id}: carta e ficha não batem`); EM3D[k] = m.id; m.carta = BARALHO.filter(x => x.tipo === "CE" && x.valor === k).map(x => x.cod); }
if (new Set(L.map(m => m.marcador)).size !== L.length || new Set(L.map(m => m.id)).size !== L.length) erros.push("id ou marcador repetido"); L.forEach(m => { if (/cap[ií]tulo|quest[ãa]o|nas placas|placa do jogo/i.test(m.usos + m.obs + m.seg)) erros.push(`${m.id}: texto de outro jogo`); if (m.marcador > 249) erros.push(m.id + ": marcador"); });
if (erros.length) { console.error(erros.join("\n")); process.exit(1); }
fs.writeFileSync(aqui("../dados/moleculas.json"), JSON.stringify({ aplicacoes: OX.aplicacoes, moleculas: L }));
/* a faixa "Funções com oxigênio" do início: um exemplo por função */
const EX = { alcool: "etanol", fenol: "fenol", eter: "etoxietano", aldeido: "etanal", cetona: "propanona", acido: "acido-etanoico", ester: "etanoato-de-etila", enol: "etenol" };
fs.writeFileSync(aqui("../js/em3d.js"), `/* OxiCartas · ARQUIVO GERADO por scripts/gerar-catalogo.mjs: não edite à mão.\n   EM3D liga a estrutura da carta à molécula do catálogo (lab.html). FAIXA traz o desenho de um exemplo por função. */\nexport const EM3D = ${JSON.stringify(EM3D, null, 1)};\nexport const FAIXA = ${JSON.stringify(Object.fromEntries(Object.entries(EX).map(([f, id]) => [f, L.find(m => m.id === id).d2])))};\n`);
console.log(`${L.length} moléculas, ${Object.keys(EM3D).length} estruturas das cartas, ${(fs.statSync(aqui("../dados/moleculas.json")).size / 1024).toFixed(0)} KB`);
