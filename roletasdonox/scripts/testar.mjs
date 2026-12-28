/* Confere as 84 cartas, a calculadora, as roletas e as regras da partida. Uso: node scripts/testar.mjs */
import assert from "node:assert/strict";
import { CARTAS, DISTINTAS, dicas, correcao } from "../js/nox/cartas.js";
import { resolver, sinal } from "../js/nox/quimica.js";
import { ROLETAS, ROLETA3_LISTA, sortear } from "../js/nox/roletas.js";
import * as P from "../js/nox/partida.js";

assert.equal(CARTAS.length, 84); assert.equal(DISTINTAS.length, 51);
assert.deepEqual(CARTAS.filter(c => c.corrigida === "resposta").map(c => c.id).sort(), ["azul-9", "roxo-10", "roxo-14", "roxo-15", "roxo-16", "roxo-2", "roxo-9"]);
assert.equal(CARTAS.filter(c => c.corrigida === "formula").length, 8);
// a soma dos NOX fecha com a carga em todas, e as dicas não entregam a resposta como frase pronta
for (const c of CARTAS) { assert.equal(c.partes.reduce((s, [e, n]) => s + n * c.conta.nox.get(e), 0), c.carga, c.id); assert.equal(dicas(c).length, 3); assert.ok(c.certa >= -7 && c.certa <= 7); }

// valores de referência, conferidos à mão
const V = { "H2SO4|S": 6, "KMnO4|Mn": 7, "K2Cr2O7|Cr": 6, "Fe2O3|Fe": 3, "Fe3O4|Fe": 8 / 3, "CuSO4|Cu": 2, "CuSO4|S": 6, "Fe2(SO4)3|Fe": 3, "Fe2(SO4)3|S": 6, "Fe(NO3)3|N": 5, "Pb(NO3)2|Pb": 2, "Ca(OH)2|H": 1, "Al2(SO4)3|S": 6, "NH3|N": -3, "CH4|C": -4, "CO|C": 2, "OF2|O": 2, "H2O2|O": -1, "Na2O2|O": -1, "KO2|O": -0.5, "NaH|H": -1, "CaH2|H": -1, "NaBH4|B": 3, "LiAlH4|H": -1, "PCl5|P": 5, "CS2|C": 4, "SF6|S": 6, "N2O|N": 1, "NO2|N": 4, "HClO4|Cl": 7, "HCl|Cl": -1, "ICl|I": 1, "CaC2|C": -1, "NaHCO3|C": 4, "AgNO3|N": 5, "CHCl3|C": 2, "Na2S2O3|S": 2, "FeCl3|Fe": 3, "CaCO3|C": 4, "MnO2|Mn": 4, "H2S|S": -2, "BaSO4|S": 6, "O3|O": 0, "FeCO3|Fe": 2, "Ni(OH)2|Ni": 2, "C6H12O6|C": 0, "ZnCl2|Cl": -1, "HF|F": -1, "Cu2O|Cu": 1, "SiO2|Si": 4, "NaCl|Cl": -1, "FeS|Fe": 2, "HgCl2|Hg": 2 };
for (const [k, v] of Object.entries(V)) { const [f, e] = k.split("|"); let r; try { r = resolver(f).nox.get(e); } catch (x) { r = x.message; } assert.ok(Math.abs(r - v) < 1e-9, `${k}: ${r}, esperado ${v}`); }
const I = [["SO4", -2, "S", 6], ["NO3", -1, "N", 5], ["NH4", 1, "N", -3], ["PO4", -3, "P", 5], ["MnO4", -1, "Mn", 7], ["Cr2O7", -2, "Cr", 6], ["ClO3", -1, "Cl", 5], ["OH", -1, "O", -2], ["H3O", 1, "H", 1], ["O2", -2, "O", -1], ["Hg2", 2, "Hg", 1], ["CO3", -2, "C", 4]];
for (const [f, q, e, v] of I) assert.equal(resolver(f, q).nox.get(e), v, f + q);
for (const f of ["CrO5", "H2S2O8", "NH4NO3", "(NH4)2SO4", "FeS2", "KSCN", "Xx2", "H2SO4)", "(SO4", "h2o", "", "Na+", "()2", "H0"]) assert.throws(() => resolver(f), undefined, f + " devia ser recusada");

for (const R of [...Object.values(ROLETAS), ROLETA3_LISTA]) { const n = {}; for (let i = 0; i < 40000; i++) { const k = sortear(R.setores.length); n[k] = (n[k] || 0) + 1; } const m = 40000 / R.setores.length; R.setores.forEach((_, i) => assert.ok(Math.abs(n[i] - m) < m * 0.08, "sorteio viciado")); }
assert.deepEqual([1, 2, 3, 4].map(i => ROLETAS[i].setores.length), [5, 6, 8, 8]);
assert.equal(ROLETAS[4].setores.map(x => x.tipo).join(), "boom,verde,passa,azul,boom,roxo,vermelho,gire");

const cfg = { modo: "dupla", quem: 2, nivel: 4, fim: "rodadas", total: 3, pontos: "tabela", tentativas: 1 };
let J = P.nova(cfg); P.girar(J, 1); assert.equal(J.fase, "pergunta"); assert.equal(P.responder(J, J.carta.certa).delta, 10); P.proxima(J); assert.equal(J.vez, 1);
P.girar(J, 7); assert.equal(J.fase, "girar"); P.girar(J, 7); assert.equal(J.fase, "acabou", "o segundo Gire novamente perde a vez"); P.proxima(J); assert.equal(J.rodada, 2);
P.girar(J, 5); assert.equal(P.responder(J, 7).delta, -5); P.proxima(J); P.girar(J, 0); assert.equal(J.fase, "acabou"); assert.equal(J.times[1].e, 0); P.proxima(J);
P.girar(J, 3); assert.equal(P.responder(J, J.carta.certa).delta, 20); P.proxima(J); P.girar(J, 1); assert.equal(P.responder(J, 9).delta, 0, "o baú não fica negativo"); P.proxima(J); assert.ok(J.fim); assert.equal(P.classificar(J)[0].i, 0); assert.equal(J.times[0].e, 25);
J = P.nova({ ...cfg, tentativas: 3, pontos: "narrativa", quem: 1, fim: "meta", total: 90 }); P.girar(J, 5); assert.equal(P.responder(J, 9).acabou, false); assert.equal(P.responder(J, 9).restam, 1); assert.equal(P.responder(J, J.carta.certa).delta, 90); P.proxima(J); assert.ok(J.fim);
// monte sem repetição
J = P.nova({ ...cfg, quem: 1, total: 99 }); const vistas = new Set(); for (let i = 0; i < 12; i++) { P.girar(J, 3); vistas.add(J.carta.id); P.responder(J, 0); P.proxima(J); } assert.equal(vistas.size, 12);
console.log("Tudo certo: 84 cartas (51 perguntas diferentes), 7 respostas e 8 fórmulas corrigidas,", Object.keys(V).length + I.length, "fórmulas de referência, 5 roletas e as regras.");
for (const c of CARTAS.filter(c => c.corrigida && c.cor !== "vermelho")) console.log(c.id, correcao(c).replace(/<[^>]+>/g, ""), "→", sinal(c.certa));
