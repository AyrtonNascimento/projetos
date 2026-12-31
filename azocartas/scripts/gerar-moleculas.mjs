/* AzoCartas · gera js/moleculas.js: reconhece a função, dá o nome (módulos do OrganiLab) e calcula o desenho que melhor cabe na carta.
   Uso: node scripts/gerar-moleculas.mjs   Aqui só se digitam o SMILES, a fórmula condensada e a nota de cada estrutura. */
import fs from "node:fs"; import * as OCL from "../../organica/lib/openchemlib.js"; import { preparar, funcoes, aromaticos, formula } from "../../organica/js/estrutura.js"; import { nomear } from "../../organica/js/nomenclatura.js";
OCL.Resources.register(JSON.parse(fs.readFileSync(new URL("../../organica/lib/openchemlib-dados.json", import.meta.url))));
/* [SMILES, fórmula condensada, nota]. O nome não se digita: sai do motor de nomenclatura do OrganiLab. Dezesseis moléculas por função, em três levas: a primeira não muda de lugar, porque os códigos das cartas impressas dependem dela. */
const L = [
  /* aminas */
  ["CCCN", "CH₃–CH₂–CH₂–NH₂", "O NH₂ fica na ponta da cadeia, no carbono 1."],
  ["CC(C)N", "CH₃–CH(NH₂)–CH₃", "O NH₂ está no carbono do meio. Tem a mesma fórmula da propan-1-amina."],
  ["CC(C)CCN", "CH₃–CH(CH₃)–CH₂–CH₂–NH₂", "A contagem começa pelo carbono do NH₂."],
  ["CC(N)CC(C)C", "CH₃–CH(NH₂)–CH₂–CH(CH₃)–CH₃", "O NH₂ recebe o número mais baixo: 2, e não 4."],
  ["CNCC", "CH₃–NH–CH₂–CH₃", "Amina secundária: o nitrogênio está ligado a dois carbonos. O grupo menor entra com a letra N."],
  ["CCN(C)C", "CH₃–CH₂–N(CH₃)₂", "Amina terciária: o nitrogênio está ligado a três carbonos. N,N diz que os dois metis estão no nitrogênio."],
  ["Nc1ccccc1", "C₆H₅–NH₂", "A amina aromática mais simples, base de muitos corantes."],
  /* amidas */
  ["CC(N)=O", "CH₃–CO–NH₂", "O carbono 1 é o da carbonila, ligado ao NH₂."],
  ["CC(C)C(N)=O", "CH₃–CH(CH₃)–CO–NH₂", "O metil está no carbono 2, vizinho ao da carbonila."],
  ["CCC(C)CC(N)=O", "CH₃–CH₂–CH(CH₃)–CH₂–CO–NH₂", "A contagem começa no carbono da carbonila."],
  ["CNC(C)=O", "CH₃–CO–NH–CH₃", "Amida secundária: o metil está no nitrogênio, por isso N-metil."],
  ["CN(C)C=O", "H–CO–N(CH₃)₂", "Solvente muito usado em laboratório, conhecido pela sigla DMF."],
  ["CCN(CC)C(=O)CC", "CH₃–CH₂–CO–N(CH₂–CH₃)₂", "Os dois etis estão no nitrogênio: N,N-dietil."],
  ["NC(=O)c1ccccc1", "C₆H₅–CO–NH₂", "A carbonila da amida está ligada direto ao anel."],
  /* nitrilas */
  ["CC#N", "CH₃–C≡N", "Também chamada de acetonitrila, um solvente comum."],
  ["CCCC#N", "CH₃–CH₂–CH₂–C≡N", "O carbono do C≡N conta na cadeia e é o carbono 1."],
  ["CC(C)C#N", "CH₃–CH(CH₃)–C≡N", "O metil está no carbono 2, vizinho ao do C≡N."],
  ["CC(C)CC#N", "CH₃–CH(CH₃)–CH₂–C≡N", "A contagem começa no carbono do C≡N."],
  ["CCC(C)(C)C#N", "CH₃–CH₂–C(CH₃)₂–C≡N", "Os dois metis estão no mesmo carbono: por isso, 2,2."],
  ["C=CC#N", "CH₂=CH–C≡N", "Também chamada de acrilonitrila, matéria-prima de fibras acrílicas."],
  ["N#Cc1ccccc1", "C₆H₅–C≡N", "O C≡N está ligado direto ao anel."],
  /* nitrocompostos */
  ["C[N+](=O)[O-]", "CH₃–NO₂", "O nitrocomposto mais simples. Usado como combustível de aeromodelos."],
  ["CC(C)[N+](=O)[O-]", "CH₃–CH(NO₂)–CH₃", "O grupo nitro está no carbono do meio."],
  ["CCCC[N+](=O)[O-]", "CH₃–CH₂–CH₂–CH₂–NO₂", "O grupo nitro está na ponta da cadeia, no carbono 1."],
  ["CC(C)CC[N+](=O)[O-]", "CH₃–CH(CH₃)–CH₂–CH₂–NO₂", "Nitro e metil são prefixos e entram em ordem alfabética: metil antes de nitro."],
  ["CCC(C)(C)[N+](=O)[O-]", "CH₃–CH₂–C(CH₃)(NO₂)–CH₃", "O metil e o nitro estão no mesmo carbono, o 2."],
  ["CCC(C)C(C)[N+](=O)[O-]", "CH₃–CH₂–CH(CH₃)–CH(NO₂)–CH₃", "A contagem que dá os menores números a todos os prefixos começa pela ponta do nitro."],
  ["[O-][N+](=O)c1ccccc1", "C₆H₅–NO₂", "Matéria-prima da anilina na indústria."],
  /* segunda leva (31/12/2026): mais sete por função, para a Química aparecer mais na mesa */
  ["CN", "CH₃–NH₂", "A amina mais simples: um carbono só. Junto com outras aminas pequenas, dá o cheiro de peixe."],
  ["CCN", "CH₃–CH₂–NH₂", "Com dois carbonos, o NH₂ só pode estar no carbono 1: o nome não precisa de número."],
  ["CCCCN", "CH₃–CH₂–CH₂–CH₂–NH₂", "O NH₂ fica na ponta de uma cadeia de quatro carbonos, no carbono 1."],
  ["CC(C)(C)N", "(CH₃)₃C–NH₂", "O NH₂ e o metil estão no mesmo carbono, o 2. O nome comum é terc-butilamina."],
  ["CNC", "CH₃–NH–CH₃", "Amina secundária com dois metis: um dá o nome (metanamina), o outro fica no nitrogênio, N-metil."],
  ["CN(C)C", "(CH₃)₃N", "Amina terciária: três metis no nitrogênio. É a trimetilamina, a do cheiro de peixe."],
  ["NCCCCN", "H₂N–CH₂–CH₂–CH₂–CH₂–NH₂", "Um NH₂ em cada ponta: é uma diamina. Conhecida como putrescina."],
  ["NC=O", "H–CO–NH₂", "A amida mais simples: o único carbono é o da carbonila. Nome comum: formamida."],
  ["CCC(N)=O", "CH₃–CH₂–CO–NH₂", "Três carbonos, contando o da carbonila: propanamida."],
  ["CCCC(N)=O", "CH₃–CH₂–CH₂–CO–NH₂", "O carbono da carbonila é sempre o 1, por isso o nome não leva número."],
  ["C=CC(N)=O", "CH₂=CH–CO–NH₂", "O “en” mostra a ligação dupla, entre os carbonos 2 e 3. Nome comum: acrilamida."],
  ["CNC=O", "H–CO–NH–CH₃", "Amida secundária: o metil está preso ao nitrogênio, por isso N-metil."],
  ["CC(=O)N(C)C", "CH₃–CO–N(CH₃)₂", "Dois metis no nitrogênio: N,N-dimetil. Solvente industrial conhecido pela sigla DMAc."],
  ["CC(=O)Nc1ccccc1", "CH₃–CO–NH–C₆H₅", "O anel está preso ao nitrogênio: N-fenil. Com o nome de acetanilida, foi um dos primeiros analgésicos."],
  ["CCC#N", "CH₃–CH₂–C≡N", "Três carbonos, contando o do C≡N: propanonitrila."],
  ["CCCCC#N", "CH₃–CH₂–CH₂–CH₂–C≡N", "Cinco carbonos, e o do C≡N é o carbono 1."],
  ["CCCCCC#N", "CH₃–CH₂–CH₂–CH₂–CH₂–C≡N", "Seis carbonos em cadeia reta, o primeiro é o do C≡N."],
  ["N#CCc1ccccc1", "C₆H₅–CH₂–C≡N", "O anel fica no carbono 2, vizinho ao do C≡N. Nome comum: cianeto de benzila."],
  ["N#CCC#N", "N≡C–CH₂–C≡N", "Dois grupos C≡N: é uma dinitrila. Os carbonos dos dois entram na contagem: são três."],
  ["N#CCCC#N", "N≡C–CH₂–CH₂–C≡N", "Quatro carbonos, com um C≡N em cada ponta: butanodinitrila."],
  ["N#CCCCCC#N", "N≡C–CH₂–CH₂–CH₂–CH₂–C≡N", "Seis carbonos e um C≡N em cada ponta. É matéria-prima do náilon 6,6."],
  ["CC[N+](=O)[O-]", "CH₃–CH₂–NO₂", "Com dois carbonos, o nitro só pode estar no carbono 1: o nome não precisa de número."],
  ["CCC[N+](=O)[O-]", "CH₃–CH₂–CH₂–NO₂", "O nitro está na ponta, no carbono 1. Compare com o 2-nitropropano."],
  ["CCC(C)[N+](=O)[O-]", "CH₃–CH₂–CH(NO₂)–CH₃", "O nitro fica no carbono 2: a contagem começa pela ponta mais perto dele."],
  ["CC(C)CCC[N+](=O)[O-]", "CH₃–CH(CH₃)–CH₂–CH₂–CH₂–NO₂", "Contando pela ponta do nitro, o metil fica no 4. Na ordem alfabética, metil vem antes de nitro."],
  ["Cc1c([N+](=O)[O-])cc([N+](=O)[O-])cc1[N+](=O)[O-]", "CH₃–C₆H₂(NO₂)₃", "Três grupos nitro no anel: trinitro. É o TNT, um explosivo."],
  ["[O-][N+](=O)c1cccc([N+](=O)[O-])c1", "C₆H₄(NO₂)₂", "Dois grupos nitro no anel, nas posições 1 e 3: dinitro."],
  ["Cc1ccc([N+](=O)[O-])cc1", "CH₃–C₆H₄–NO₂", "Metil e nitro em lados opostos do anel, nas posições 1 e 4. Metil vem antes na ordem alfabética."],
  /* terceira leva (31/12/2026): duas por função, para fechar 16 por função e 19 pranchas cheias */
  ["CCNCC", "CH₃–CH₂–NH–CH₂–CH₃", "Amina secundária com dois etis: um dá o nome (etanamina), o outro fica no nitrogênio, N-etil."],
  ["C=CCN", "CH₂=CH–CH₂–NH₂", "O NH₂ fica no carbono 1 e a dupla começa no 2: o nome mostra os dois números. Nome comum: alilamina."],
  ["CCCCC(N)=O", "CH₃–CH₂–CH₂–CH₂–CO–NH₂", "Cinco carbonos, contando o da carbonila: pentanamida."],
  ["CCN(CC)C(=O)c1cccc(C)c1", "CH₃–C₆H₄–CO–N(CH₂–CH₃)₂", "É o DEET, o princípio ativo de muitos repelentes de insetos. Os dois etis estão no nitrogênio; o metil, no carbono 3 do anel."],
  ["C=C(C)C#N", "CH₂=C(CH₃)–C≡N", "O metil e a dupla estão no carbono 2. Nome comum: metacrilonitrila, usada em plásticos."],
  ["Cc1ccc(C#N)cc1", "CH₃–C₆H₄–C≡N", "O C≡N preso ao anel faz uma benzonitrila; o metil fica do lado oposto, no carbono 4."],
  ["CC(C)(C)[N+](=O)[O-]", "(CH₃)₃C–NO₂", "O nitro e o metil estão no mesmo carbono, o 2, de uma cadeia de três."],
  ["Cc1ccccc1[N+](=O)[O-]", "CH₃–C₆H₄–NO₂", "Metil e nitro são vizinhos no anel, nas posições 1 e 2. Compare com o 1-metil-4-nitrobenzeno."]];
const EL = { 6: "C", 7: "N", 8: "O" }, r2 = v => +v.toFixed(2), PW = 92, PH = 104, U = 40, T = 17, SUB = "₀₁₂₃₄";
function ler(s){ const M = OCL.Molecule.fromSmiles(s); M.inventCoordinates(); M.ensureHelperArrays(1); const N = M.getAllAtoms(), at = Array.from({ length: N }, (_, i) => ({ el: EL[M.getAtomicNo(i)], x: M.getAtomX(i), y: M.getAtomY(i), ...(M.getAtomCharge(i) ? { q: M.getAtomCharge(i) } : {}) })), li = Array.from({ length: M.getAllBonds() }, (_, i) => ({ a: M.getBondAtom(0, i), b: M.getBondAtom(1, i), ordem: M.getBondOrder(i) }));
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
  if (c.bate) console.log("atenção, letras encostando:", k, c.bate.toFixed(2)); M[k] = { f: F[0].f, nome: nm.nome, cond, formula: formula(m), nota, g: [...new Set(F.flatMap(x => x.atomos))], l: m.ligacoes.map(l => [l.a, l.b, anel.has(l.a) && anel.has(l.b) ? 1 : l.ordem]), an: ar, ...(m.atomos.some(a => a.q) ? { q: Object.fromEntries(m.atomos.flatMap((a, i) => a.q ? [[i, a.q]] : [])) } : {}), e: r2(c.e), a: c.a, eb: r2(b.e), b: b.a }; console.log(k.padEnd(20), F[0].f.padEnd(8), nm.nome.padEnd(32), M[k].formula, "escala", r2(c.e)); }
fs.writeFileSync(new URL("../js/moleculas.js", import.meta.url), `/* AzoCartas · as 64 moléculas nitrogenadas das cartas de estrutura. ARQUIVO GERADO por scripts/gerar-moleculas.mjs: não edite à mão.\n   f função, g átomos do grupo, l ligações [a, b, ordem], an anéis aromáticos, q cargas formais {átomo: carga}, a desenho condensado [letra, x, y, lado do H, H], b desenho em bastão, e e eb escalas. */\nexport const MOL = {\n${Object.entries(M).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n};\n`);
