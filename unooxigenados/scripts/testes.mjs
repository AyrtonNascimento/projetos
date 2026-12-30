/* Estruturas I · conferência do inventário, sem navegador. Uso: node scripts/testes.mjs
   Lê o SMILES de cada carta CE, reconhece a função e o nome com os módulos do OrganiLab e compara com a leitura das pranchas. */
import assert from "node:assert/strict"; import fs from "node:fs";
import { CARTAS, CORES, FUNCOES7 } from "../js/cartas.js"; import { funcoes, preparar } from "../../organica/js/estrutura.js"; import { nomear } from "../../organica/js/nomenclatura.js"; import * as OCL from "../../organica/lib/openchemlib.js";
OCL.Resources.register(JSON.parse(fs.readFileSync(new URL("../../organica/lib/openchemlib-dados.json", import.meta.url))));
const EL = { 6: "C", 8: "O" }, ler = s => { const M = OCL.Molecule.fromSmiles(s); M.ensureHelperArrays(1); return { atomos: Array.from({ length: M.getAllAtoms() }, (_, i) => ({ el: EL[M.getAtomicNo(i)] })), ligacoes: Array.from({ length: M.getAllBonds() }, (_, i) => ({ a: M.getBondAtom(0, i), b: M.getBondAtom(1, i), ordem: M.getBondOrder(i) })) }; };
let n = 0; const t = (nome, f) => { f(); n++; console.log("ok", nome); }, q = f => CARTAS.filter(f).length, CE = CARTAS.filter(c => c.tipo === "CE");
/* leitura das pranchas, feita à mão, na ordem em que aparecem */
const LIDO = [["eter", "metoximetano"], ["fenol", "4-metilfenol"], ["alcool", "2,4-dimetilpentan-3-ol"], ["ester", "metanoato de butila"],
  ["aldeido", "etanal"], ["acido", "ácido butanoico"], ["cetona", "3,4-dimetil-hexan-2-ona"], ["cetona", "butan-2-ona"], ["eter", "etoxibenzeno"], ["alcool", "3,3-dimetilbutan-1-ol"], ["fenol", "3-etil-4-metilfenol"], ["ester", "etanoato de etila"], ["aldeido", "etanal"], ["acido", "ácido 3-metil-hex-2-enoico"], ["acido", "ácido propanoico"], ["fenol", "3-etil-5-metilfenol"],
  ["aldeido", "3-metilbutanal"], ["alcool", "6-metil-hept-2-en-4-ol"], ["fenol", "2,4-dimetilbenzeno-1,3-diol"], ["alcool", "propan-2-ol"], ["ester", "etanoato de etila"], ["acido", "ácido etanoico"], ["ester", "3-metilbutanoato de etila"], ["eter", "2-metil-2-metoxipropano"], ["cetona", "3-(propan-2-il)-hexan-2-ona"], ["eter", "2-metoxibutano"], ["aldeido", "propanal"], ["eter", "2-metil-2-metoxipropano"]];
t("204 cartas em 17 pranchas de 12, com códigos únicos", () => { assert.equal(CARTAS.length, 204); assert.equal(new Set(CARTAS.map(c => c.cod)).size, 204); for (let p = 1; p <= 17; p++) assert.equal(q(c => c.prancha === p), 12, `prancha ${p}`); });
t("80 números: 0 a 9, duas de cada cor", () => { for (let v = 0; v < 10; v++) for (const k in CORES) assert.equal(q(c => c.tipo === "num" && c.valor === v && c.cor === k), 2, `${v} ${k}`); });
t("36 especiais", () => { for (const [k, a] of [["mais4", 4], ["coringa", 4], ["feiticeiro", 4], ["mais2", 8], ["inverte", 8], ["bloqueio", 8]]) assert.equal(q(c => c.tipo === k), a, k); });
t("60 cartas CF: 8 por função e 12 de ácidos (verde e amarelo em dobro)", () => { for (const f in FUNCOES7) for (const k in CORES) assert.equal(q(c => c.tipo === "CF" && c.valor === f && c.cor === k), f === "acido" && (k === "vd" || k === "am") ? 4 : 2, `${f} ${k}`); });
t("28 cartas CE: 7 por cor, 25 substâncias diferentes", () => { assert.equal(CE.length, 28); for (const k in CORES) assert.equal(CE.filter(c => c.cor === k).length, 7); assert.equal(new Set(CE.map(c => c.valor)).size, 25); });
t("função e nome calculados batem com a leitura das pranchas", () => CE.forEach((c, i) => { const m = ler(c.valor), f = [...new Set(funcoes(m, preparar(m)).map(x => x.f))]; assert.deepEqual(f, [LIDO[i][0]], c.cod); assert.equal(nomear(m).nome, LIDO[i][1], c.cod); }));
t("estruturas por função", () => { const o = {}; LIDO.forEach(([f]) => { o[f] = (o[f] || 0) + 1; }); assert.deepEqual(o, { eter: 5, fenol: 4, alcool: 4, ester: 4, aldeido: 4, acido: 4, cetona: 3 }); });
console.log(`${n} testes certos`);
