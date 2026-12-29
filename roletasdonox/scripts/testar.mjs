/* Confere as 84 cartas, a calculadora, as roletas e as regras da partida. Uso: node scripts/testar.mjs */
import assert from "node:assert/strict";
import { CARTAS, DISTINTAS, dicas, correcao } from "../js/nox/cartas.js";
import { resolver, sinal } from "../js/nox/quimica.js";
import { ROLETAS, ROLETA3_LISTA, sortear } from "../js/nox/roletas.js";
import * as P from "../js/nox/partida.js";
import { EXTRAS, TODAS, REACOES, analisar, reacaoTxt, PARES, E0, monte, dicasDe, perguntaDe, textoDe } from "../js/nox/extras.js";
import { NIVEIS, TEMATICAS } from "../js/nox/roletas.js";
import { METAIS, montarPilha, DESAFIOS, gases, LAB } from "../js/nox/bancada.js";
import { COISAS, comparar } from "../js/nox/mundo.js";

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

// perguntas novas: ids únicos, resposta entre as alternativas, três dicas, montes cheios e reações balanceadas (analisar lança erro se não fechar)
assert.equal(TODAS.size, 84 + EXTRAS.length); for (const c of EXTRAS) { assert.equal(dicasDe(c).length, 3); assert.ok(perguntaDe(c) && textoDe(c) && c.conta.passos.length, c.id); if (c.A) { assert.ok(c.certa >= 0 && c.certa < c.A.length, c.id); assert.equal(new Set(c.A).size, c.A.length, c.id); } else { assert.ok(Number.isInteger(c.certa) && Math.abs(c.certa) <= 7, c.id); assert.equal(c.partes.reduce((s, [e, n]) => s + n * c.conta.nox.get(e), 0), c.carga, c.id); } }
for (const R of [...NIVEIS, ...TEMATICAS]) for (const v of [1, 2, 3]) assert.ok(monte(`${R.id}:${v}`).length >= 3, R.id + v);
const RX = REACOES.map(analisar), rx = ["Zn Cu 2", "Mg O 4", "Fe Cu 2", "Cu Ag 2", "Zn H 2", "C Fe 6", "C O 8", "Na Cl 2", "H O 4", "Al O 12", "I Cl 2", "Al Fe 6", "H N 6", "O H 4", "", "", ""]; RX.forEach((x, i) => assert.equal(x.oxida ? `${x.oxida.e} ${x.reduz.e} ${x.oxida.n}` : "", rx[i], reacaoTxt(REACOES[i])));
for (const [a, b] of PARES) assert.ok(E0[a][0] < E0[b][0], "ânodo primeiro: " + a + b); assert.equal(EXTRAS.find(c => c.monte === "pilha:3" && /cobre e zinco/.test(c.texto)).A.join(), "−1,10 V,+0,42 V,+1,10 V");
const vN = { "HClO": 1, "SO2": 4, "NO2": 4, "SO4": 6, "KIO3": 5, "PbO2": 4, "PbSO4": 2, "MnO2": 4, "CH4": -4, "N2O": 1, "TiO2": 4, "NaHCO3": 4, "PO4": 5, "NH3": -3 }; for (const [f, v] of Object.entries(vN)) assert.ok(EXTRAS.some(c => !c.A && c.certa === v && c.partes.map(([e, n]) => e + (n > 1 ? n : "")).join("") === f), f);
J = P.nova({ ...cfg, nivel: "redox", quem: 1, tentativas: 3 }); P.girar(J, 0); { const c = J.carta, erra = (c.certa + 1) % c.A.length; assert.equal(P.responder(J, erra).acabou, c.A.length === 2); }
// laboratório: a ddp é sempre positiva, a ordem das placas não muda nada e todo desafio tem solução
for (const a of METAIS) for (const b of METAIS) { const p = montarPilha(a, b); if (a === b) { assert.equal(p, null); continue; } assert.ok(p.ddp > 0); assert.deepEqual(p, montarPilha(b, a)); assert.equal(p.x * E0[p.anodo][1], p.y * E0[p.catodo][1]); }
assert.equal(montarPilha("Zn", "Cu").ddp, 1.1); assert.equal(montarPilha("Ag", "Al").global, "Al + 3 Ag⁺ → Al³⁺ + 3 Ag"); assert.equal(montarPilha("Mg", "Ag").ddp, 3.17); assert.deepEqual(gases(20), { h2: 20, o2: 10 }); assert.equal(new Set(LAB).size, 7);
for (const [id, , ok] of DESAFIOS) assert.ok(METAIS.some(a => METAIS.some(b => a !== b && ok(montarPilha(a, b)))), id);
// dia a dia: equações balanceadas (comparar lança erro se não fecharem) e quem se oxida, conferido à mão
const CT = { fogao: "C8", palha: "Fe12", prata: "Ag4", bolo: "", pilha: "Zn2", oxigenada: "O2", sanitaria: "Cl1", antiacido: "", respiracao: "C24", bateria: "Pb2", onibus: "H4", portao: "Zn4", tratada: "Cl1", folha: "O24", brasa: "C4", raio: "N4", calcario: "", aluminio: "C12", ferro: "C6", amonia: "H6", cal: "" };
assert.deepEqual(Object.fromEntries(COISAS.map(c => [c.id, c.certa ? c.certa + c.X.eletrons : ""])), CT); assert.throws(() => comparar([[[1, "H2"], [1, "O2"]], [[1, "H2O"]]]));
console.log(COISAS.length, "situações do dia a dia e", LAB.length, "desafios do laboratório.");
console.log(EXTRAS.length, "perguntas novas:", ...[...NIVEIS, ...TEMATICAS].map(R => `${R.id} ${[1, 2, 3].map(v => monte(`${R.id}:${v}`).length).join("+")}`));
console.log("Tudo certo: 84 cartas (51 perguntas diferentes), 7 respostas e 8 fórmulas corrigidas,", Object.keys(V).length + I.length, "fórmulas de referência, 5 roletas e as regras.");
for (const c of CARTAS.filter(c => c.corrigida && c.cor !== "vermelho")) console.log(c.id, correcao(c).replace(/<[^>]+>/g, ""), "→", sinal(c.certa));
