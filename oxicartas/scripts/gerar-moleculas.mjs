/* OxiCartas · gera js/moleculas.js: reconhece a função, dá o nome (módulos do OrganiLab) e calcula o desenho que melhor cabe na carta.
   Uso: node scripts/gerar-moleculas.mjs   Aqui só se digitam o SMILES, a fórmula condensada e a nota de cada estrutura. */
import fs from "node:fs"; import * as OCL from "../../organica/lib/openchemlib.js"; import { preparar, funcoes, aromaticos, formula } from "../../organica/js/estrutura.js"; import { nomear } from "../../organica/js/nomenclatura.js";
OCL.Resources.register(JSON.parse(fs.readFileSync(new URL("../../organica/lib/openchemlib-dados.json", import.meta.url))));
const L = [["COC", "CH₃–O–CH₃", "Também chamado de éter dimetílico. É um gás usado como propelente de aerossóis."],
  ["Cc1ccc(O)cc1", "CH₃–C₆H₄–OH", "Também chamado de p-cresol. Serve para fabricar antioxidantes."],
  ["CC(C)C(O)C(C)C", "CH₃–CH(CH₃)–CH(OH)–CH(CH₃)–CH₃", "O carbono da hidroxila está ligado a outros dois carbonos: é um álcool secundário."],
  ["CCCCOC=O", "H–COO–C₄H₉", "Também chamado de formiato de butila. Tem cheiro de fruta."],
  ["CC=O", "CH₃–CHO", "Também chamado de acetaldeído. O corpo produz etanal quando processa o álcool das bebidas."],
  ["CCCC(=O)O", "CH₃–CH₂–CH₂–COOH", "Também chamado de ácido butírico. É o cheiro da manteiga rançosa."],
  ["CCC(C)C(C)C(C)=O", "CH₃–CO–CH(CH₃)–CH(CH₃)–CH₂–CH₃", "A carbonila está no segundo carbono da cadeia de seis."],
  ["CCC(C)=O", "CH₃–CO–CH₂–CH₃", "Solvente de tintas e colas."],
  ["CCOc1ccccc1", "CH₃–CH₂–O–C₆H₅", "Tem anel aromático e oxigênio, mas não é fenol: falta a hidroxila. O oxigênio liga o anel ao etil."],
  ["CC(C)(C)CCO", "CH₃–C(CH₃)₂–CH₂–CH₂–OH", "A hidroxila está na ponta da cadeia: é um álcool primário."],
  ["Cc1ccc(O)cc1CC", "HO–C₆H₃(CH₃)–CH₂–CH₃", "O anel tem dois ramos, etil e metil. A função vem da hidroxila presa ao anel."],
  ["CCOC(C)=O", "CH₃–COO–CH₂–CH₃", "Também chamado de acetato de etila. É solvente de esmaltes de unha."],
  ["CCCC(C)=CC(=O)O", "CH₃–CH₂–CH₂–C(CH₃)=CH–COOH", "Participa do cheiro do suor das axilas. A carta não informa se é o isômero E ou o Z."],
  ["CCC(=O)O", "CH₃–CH₂–COOH", "Seus sais são conservantes de pães."],
  ["Cc1cc(O)cc(CC)c1", "HO–C₆H₃(CH₃)–CH₂–CH₃", "Tem a mesma fórmula do 3-etil-4-metilfenol. Muda só a posição dos ramos: são isômeros."],
  ["CC(C)CC=O", "CH₃–CH(CH₃)–CH₂–CHO", "Faz parte do aroma do malte e do cacau."],
  ["CC=CC(O)CC(C)C", "CH₃–CH=CH–CH(OH)–CH₂–CH(CH₃)₂", "Há uma ligação dupla, mas a hidroxila está em um carbono saturado. Por isso é álcool, e não enol."],
  ["Oc1ccc(C)c(O)c1C", "HO–C₆H₂(CH₃)₂–OH", "Tem duas hidroxilas no anel. Continua sendo um fenol."],
  ["CC(C)O", "CH₃–CH(OH)–CH₃", "Também chamado de álcool isopropílico. Limpa peças eletrônicas."],
  ["CC(=O)O", "CH₃–COOH", "Também chamado de ácido acético. É o ácido do vinagre."],
  ["CCOC(=O)CC(C)C", "CH₃–CH(CH₃)–CH₂–COO–CH₂–CH₃", "Faz parte do aroma de várias frutas."],
  ["COC(C)(C)C", "CH₃–O–C(CH₃)₃", "Conhecido como MTBE. Já foi aditivo da gasolina em vários países."],
  ["CCCC(C(C)C)C(C)=O", "CH₃–CO–CH[CH(CH₃)₂]–CH₂–CH₂–CH₃", "O ramo tem três carbonos: é o propan-2-il, também chamado de isopropil."],
  ["CCC(C)OC", "CH₃–O–CH(CH₃)–CH₂–CH₃", "O oxigênio liga o metil ao butano."],
  ["CCC=O", "CH₃–CH₂–CHO", "Tem a mesma fórmula molecular da propanona, mas a carbonila fica na ponta."],
  /* as nove que entraram em 30/12/2026, para cada função ter cinco estruturas diferentes nas cartas */
  ["CCCC=O", "CH₃–CH₂–CH₂–CHO", "Tem a mesma fórmula molecular da butan-2-ona. A carbonila na ponta faz dele um aldeído."],
  ["O=Cc1ccccc1", "C₆H₅–CHO", "É o principal responsável pelo cheiro de amêndoa amarga."],
  ["CC(C)=O", "CH₃–CO–CH₃", "Conhecida como acetona. É a cetona com menos carbonos."],
  ["CCC(=O)CC", "CH₃–CH₂–CO–CH₂–CH₃", "A carbonila está no carbono do meio da cadeia."],
  ["CCOCC", "CH₃–CH₂–O–CH₂–CH₃", "Também chamado de éter dietílico. Foi um dos primeiros anestésicos usados em cirurgias."],
  ["CCO", "CH₃–CH₂–OH", "É o álcool dos combustíveis, das bebidas e do álcool em gel."],
  ["Oc1ccccc1", "C₆H₅–OH", "É o fenol mais simples e dá nome à função."],
  ["O=C(O)c1ccccc1", "C₆H₅–COOH", "Conservante de alimentos. O anel não faz dele um fenol: a hidroxila está na carboxila."],
  ["CCCC(=O)OCC", "CH₃–CH₂–CH₂–COO–CH₂–CH₃", "Faz parte do aroma do abacaxi."],
  /* no lugar da segunda carta do etanoato de etila */
  ["CC(C)CCOC(C)=O", "CH₃–COO–CH₂–CH₂–CH(CH₃)–CH₃", "Também chamado de acetato de isoamila. É o principal responsável pelo cheiro de banana."]];
const EL = { 6: "C", 8: "O" }, r2 = v => +v.toFixed(2), PW = 92, PH = 104, U = 40, T = 17, SUB = "₀₁₂₃₄";
function ler(s){ const M = OCL.Molecule.fromSmiles(s); M.inventCoordinates(); M.ensureHelperArrays(1); const N = M.getAllAtoms(), at = Array.from({ length: N }, (_, i) => ({ el: EL[M.getAtomicNo(i)], x: M.getAtomX(i), y: M.getAtomY(i) })), li = Array.from({ length: M.getAllBonds() }, (_, i) => ({ a: M.getBondAtom(0, i), b: M.getBondAtom(1, i), ordem: M.getBondOrder(i) }));
  const m = li.reduce((x, l) => x + Math.hypot(at[l.a].x - at[l.b].x, at[l.a].y - at[l.b].y), 0) / li.length; at.forEach(a => { a.x *= U / m; a.y *= U / m; }); return { atomos: at, ligacoes: li }; }
const cruza = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;
function compor(m, G, anel, ang, bastao){
  const c = Math.cos(ang), s = Math.sin(ang), P = m.atomos.map(a => [a.x * c - a.y * s, a.x * s + a.y * c]), A = [], cx = [];
  P.forEach(([x, y], i) => { const el = G.el[i], h = G.hImp[i]; if (anel.has(i) || (bastao && el === "C")) { A.push(["", x, y]); cx.push([[x - 2, y - 2, x + 2, y + 2]]); return; }
    const hs = h ? "H" + (h > 1 ? SUB[h] : "") : "", w = hs ? 12 + (h > 1 ? 7 : 0) : 0, V = G.viz[i].map(v => { const dx = P[v.j][0] - x, dy = P[v.j][1] - y, d = Math.hypot(dx, dy); return [dx / d, dy / d]; }), pior = (ax, ay) => Math.max(-1, ...V.map(v => v[0] * ax + v[1] * ay));
    let lado = ""; if (hs) { const O = [["d", pior(1, 0)], ["e", pior(-1, 0) + 0.05], ["c", pior(0, -1) + 0.3], ["b", pior(0, 1) + 0.3]].sort((a, b) => a[1] - b[1]); lado = (O.find(o => o[0] === "d")[1] < 0.55 ? "d" : O[0][0]); }
    const B = [[x - 7, y - 8, x + 7, y + 8]]; if (hs) B.push(lado === "d" ? [x + 7, y - 8, x + 7 + w, y + 10] : lado === "e" ? [x - 7 - w, y - 8, x - 7, y + 10] : lado === "c" ? [x - w / 2, y - 24, x + w / 2, y - 8] : [x - w / 2, y + 8, x + w / 2, y + 24]);
    A.push([el, x, y, lado, hs]); cx.push(B); });
  const F = cx.flat(), x0 = Math.min(...F.map(b => b[0])), x1 = Math.max(...F.map(b => b[2])), y0 = Math.min(...F.map(b => b[1])), y1 = Math.max(...F.map(b => b[3])), e = Math.min(1.05, PW / (x1 - x0), PH / (y1 - y0)); let bate = 0;
  cx.forEach((B, i) => cx.forEach((K, j) => { if (j > i) B.forEach(a => K.forEach(b => { if (cruza(a, b)) bate++; })); }));
  m.ligacoes.forEach(l => { for (let t = 0.05; t < 1; t += 0.05) { const x = P[l.a][0] + (P[l.b][0] - P[l.a][0]) * t, y = P[l.a][1] + (P[l.b][1] - P[l.a][1]) * t; cx.forEach((B, i) => B.forEach((b, k) => { if ((i !== l.a && i !== l.b || k) && x > b[0] + 1 && x < b[2] - 1 && y > b[1] + 1 && y < b[3] - 1) bate += 0.15; })); } });
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; return { nota: e - bate * 0.12, bate, e, a: A.map(([t, x, y, l, h]) => t ? [t, r2((x - mx) * e), r2((y - my) * e), l, h] : [t, r2((x - mx) * e), r2((y - my) * e)]) };
}
const M = {};
for (const [k, cond, nota] of L) { const m = ler(k), G = preparar(m), ar = aromaticos(G), anel = new Set(ar.flat()), F = funcoes(m, G), nm = nomear(m); if (!nm.ok || new Set(F.map(x => x.f)).size !== 1) throw new Error(k);
  const melhor = b => Array.from({ length: 72 }, (_, i) => [m, { ...m, atomos: m.atomos.map(a => ({ ...a, x: -a.x })) }][i % 2 ? 1 : 0] && compor(i % 2 ? { ...m, atomos: m.atomos.map(a => ({ ...a, x: -a.x })) } : m, G, anel, Math.floor(i / 2) * Math.PI / 18, b)).sort((x, y) => y.nota - x.nota)[0], c = melhor(false), b = melhor(true);
  if (c.bate) console.log("atenção, letras encostando:", k, c.bate.toFixed(2)); M[k] = { f: F[0].f, nome: nm.nome, cond, formula: formula(m), nota, g: [...new Set(F.flatMap(x => x.atomos))], l: m.ligacoes.map(l => [l.a, l.b, anel.has(l.a) && anel.has(l.b) ? 1 : l.ordem]), an: ar, e: r2(c.e), a: c.a, eb: r2(b.e), b: b.a }; console.log(k.padEnd(20), F[0].f.padEnd(8), nm.nome.padEnd(32), M[k].formula, "escala", r2(c.e)); }
fs.writeFileSync(new URL("../js/moleculas.js", import.meta.url), `/* OxiCartas · as 35 estruturas. ARQUIVO GERADO por scripts/gerar-moleculas.mjs: não edite à mão.\n   f função, g átomos do grupo, l ligações [a, b, ordem], an anéis aromáticos, a desenho condensado [letra, x, y, lado do H, H], b desenho em bastão, e e eb escalas. */\nexport const MOL = {\n${Object.entries(M).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n};\n`);
