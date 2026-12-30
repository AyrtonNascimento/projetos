/* Confere as 84 cartas, a calculadora, as roletas e as regras da partida. Uso: node scripts/testar.mjs */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ENEM, GRUPOS } from "../js/nox/enem.js";
import * as D from "../js/nox/diario.js";
import { CARTAS, DISTINTAS, dicas, correcao } from "../js/nox/cartas.js";
import { ler, resolver, sinal } from "../js/nox/quimica.js";
import { ROLETAS, ROLETA3_LISTA, sortear } from "../js/nox/roletas.js";
import * as P from "../js/nox/partida.js";
import { EXTRAS, TODAS, REACOES, analisar, reacaoTxt, PARES, E0, monte, dicasDe, perguntaDe, textoDe } from "../js/nox/extras.js";
import { NIVEIS, TEMATICAS, TODAS_ROLETAS } from "../js/nox/roletas.js";
import { METAIS, montarPilha, DESAFIOS, gases, LAB } from "../js/nox/bancada.js";
import * as O from "../js/nox/oficina.js";
import * as B from "../js/nox/banco.js";
import * as SL from "../js/nox/sala.js";
import { COISAS, comparar } from "../js/nox/mundo.js";
import { montarReacao, formaDe, RAIO } from "../js/nox/formas.js";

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
// formas em 3D: os átomos de cada fórmula, o caminho de todos os átomos, os elétrons da contagem, nada encavalado
for (const c of COISAS) {
  for (const [, f, q = 0] of c.R.flat()) { const n = new Map(); formaDe(f, q).a.forEach(([e]) => n.set(e, (n.get(e) || 0) + 1)); assert.deepEqual([...n].sort(), ler(f).partes.map(([e, k]) => [e, k]).sort(), f); }
  const X = montarReacao(c.R); assert.equal(X.eletrons.length, c.X.eletrons || 0, c.id); X.eletrons.forEach(([i, j]) => assert.ok(X.atomos[i].para > X.atomos[i].de && X.atomos[j].para < X.atomos[j].de, c.id));
  for (const k of ["a", "b"]) X.atomos.forEach((x, i) => { assert.ok(RAIO[x.el]); X.atomos.slice(0, i).forEach(y => assert.ok(Math.hypot(...x[k].map((v, m) => v - y[k][m])) > 0.75, `${c.id} ${k} ${x.el}${y.el}`)); });
  for (const [L, k] of [[X.ligA, "a"], [X.ligB, "b"]]) L.forEach(([i, j]) => assert.ok(Math.hypot(...X.atomos[i][k].map((v, m) => v - X.atomos[j][k][m])) < 2.1, c.id));
}
// roletas do professor: o código vai e volta igual, o NOX é recalculado e link estragado é recusado com uma frase
const MR = { nome: "Turma d'água <b>&", setores: ["verde", "boom", "azul", "roxo", "gire", "passa", "vermelho"], assuntos: ["jogo", "redox"], proprias: [{ f: "K2Cr2O7", el: "Cr", q: 0, v: 3 }, { f: "Fe(OH)3", el: "Fe", q: 0, v: 2 }, { f: "ClO3", el: "Cl", q: -1, v: 1 }] }, cod = O.codigoDe(MR), RP = O.rodaDoCodigo("t." + cod);
assert.match(cod, /^[\w-]+$/); assert.deepEqual(O.lerCodigo(cod), { ...MR, nome: "Turma d’água be" }); assert.equal(RP.id, "t." + cod); assert.equal(RP.setores.length, 7); assert.equal(RP.montes.verde.length, 24 + monte("redox:1").length + 1); assert.deepEqual(MR.proprias.map(p => O.cartaPropria(p).certa), [6, 3, 5]); assert.equal(O.cartaPropria(MR.proprias[1]).corpo, "<mark>Fe</mark>(OH)<sub>3</sub>"); assert.equal(O.cartaPropria(MR.proprias[2]).corpo, "<mark>Cl</mark>O<sub>3</sub><sup>−</sup>");
for (const p of [{ f: "Fe3O4", el: "Fe" }, { f: "H2SO4", el: "K" }, { f: "KSCN", el: "S" }, { f: "<b>", el: "B" }, { f: "H2O", el: "O", q: 9 }, { f: "H2O", el: "O", v: 5 }]) assert.throws(() => O.cartaPropria(p), undefined, p.f);
for (const t of ["", "x", cod.slice(0, 40), cod.slice(3), O.cifrar([1, "a", "vvvv", ["jogo"], []]), O.cifrar([1, "a", "ppppp", ["jogo"], []]), O.cifrar([1, "a", "vvvvv", ["nada"], []]), O.cifrar([1, "a", "vvvvz", ["jogo"], []]), O.cifrar([1, "a", "vvvvr", [], [["H2O", "O", 0, 1]]]), O.cifrar([1, "a", "vvvvv", [], [["Xx", "O", 0, 1]]]), O.cifrar([1, "a", "vvvvv", [], [null]]), O.cifrar(null), "a".repeat(4000)]) assert.throws(() => O.lerCodigo(t), Error, t.slice(0, 60));
J = P.nova({ ...cfg, nivel: RP.id, R: RP, quem: 1, total: 99 }); for (let i = 0; i < 200; i++) { P.girar(J); if (J.fase === "pergunta") { assert.ok(J.R.montes[J.setor.baralho].includes(J.carta)); P.responder(J, J.carta.certa); } P.proxima(J); }
// banco: ids únicos, uma alternativa certa entre 2 ou mais diferentes, resolução em todas; a prova vai e volta pelo código
assert.equal(B.porId.size, B.BANCO.length); assert.equal(B.BANCO.length, 15 + 51 + EXTRAS.length + COISAS.length + ENEM.length);
{ const vistos = new Set(); for (const x of ENEM) { assert.equal(x.A.length, 5, x.id); assert.ok(x.certa >= 0 && x.texto && x.titulo && GRUPOS.some(g => g[0] === x.grupo), x.id); assert.match(x.prova, /^https:\/\/download\.inep\.gov\.br\/.+\.pdf$/); assert.match(x.gabarito, /^https:\/\/download\.inep\.gov\.br\/.+\.pdf$/); assert.ok(!/[_^*;]\d|\*\*|_\d|\^/.test((x.texto + x.q + x.A.join() + x.passos.join()).replace(/<[^>]+>/g, "")), "marca sobrando em " + x.id); assert.ok(!vistos.has(x.q), x.id); vistos.add(x.q); for (const b of x.blocos) if (b.fig) assert.ok(existsSync(new URL(`../enem/${b.fig[0]}.webp`, import.meta.url)) && b.fig[3].length > 60, x.id); } }
{ const bom = { d: 5, a: "nox", q: "azul-1", x: " a ", e: "", c: "" }; assert.deepEqual(D.lerDiario([bom, bom, { d: 6 }, null, 3, { ...bom, d: -1 }, { ...bom, d: 9, a: "zz", q: "nada", x: "y".repeat(900) }], k => B.porId.has(k)), [{ d: 9, a: "outro", q: "", x: "y".repeat(600), e: "", c: "" }, { ...bom, x: "a" }]); assert.deepEqual(D.lerDiario("x"), []); assert.equal(D.lerDiario(Array.from({ length: 200 }, (_, i) => ({ ...bom, d: i + 1 }))).length, D.MAX); }
for (const x of B.BANCO) { assert.ok(x.A.length >= 2 && new Set(x.A).size === x.A.length, x.id); assert.ok(x.A[x.certa] !== undefined && x.q && x.passos.length && B.TEMAS.some(t => t[0] === x.tema), x.id); const c = TODAS.get(x.id); if (c && !c.A) { assert.equal(x.A[x.certa], sinal(c.certa), x.id); assert.equal(x.A.length, 4, x.id); assert.ok(!c.certa || x.A.includes(sinal(-c.certa)), x.id); } }
{ const q = [0, 0, 0, 0], L = B.BANCO.filter(x => TODAS.get(x.id) && !TODAS.get(x.id).A); L.forEach(x => q[x.certa]++); assert.ok(Math.max(...q) < L.length * 0.4, "letra certa concentrada: " + q); console.log("letra certa nas perguntas de NOX, a a d:", ...q); }
for (const n of [1, 10, 30]) { const S = B.sortearProva(["jogo", "redox", "conceito"], [1, 2, 3], n); assert.equal(new Set(S).size, n); const L = B.lerProva(B.codigoProva("Prova 1", S)); assert.deepEqual(L.questoes.map(x => x.id), S); assert.equal(L.nome, "Prova 1"); }
assert.equal(B.sortearProva(["conceito"], [1], 99).length, 15); assert.equal(B.sortearProva([], [1], 5).length, 0); assert.equal(B.lerProva(B.codigoProva("a", ["un1-1", "nada-9"])).sumiram, 1); for (const t of ["", "zz", O.cifrar([1, "a", ["nada"]]), O.cifrar([1, "a", 3])]) assert.throws(() => B.lerProva(t), Error);
{ const Q = ["un1-1", "azul-1", "azul-2"].map(i => B.porId.get(i)).filter(Boolean), X = B.corrigir(Q, new Map([[Q[0].id, Q[0].certa]])); assert.equal(X.certas, 1); assert.equal(X.total, Q.length); assert.equal(X.temas[0].c, 1); }
// sala ao vivo: toda origem gera perguntas sem repetir, na divisão da cor certa, até acabar; a pergunta se reencontra pelo número; planilha sem fórmula escondida
for (const o of [...Object.keys(TODAS_ROLETAS), "t." + cod]) { const F = SL.fonte(o), us = []; assert.ok(F.R.setores.length >= 5 && F.R.setores.every(s => s.baralho), o); const tot = F.restam([]);
  for (let q; (q = F.proxima(us));) { const x = F.item(q.ref); assert.ok(x && !us.includes(q.ref) && q.certa === x.certa && q.alternativas === x.A.length && x.A[q.certa] !== undefined && /^[A-Za-z0-9:_.()[\]-]{1,80}$/.test(q.ref), o + " " + q.ref); assert.equal({ verde: 1, vermelho: 1, azul: 2, roxo: 3 }[F.R.setores[q.setor].tipo], q.mult); us.push(q.ref); } assert.equal(us.length, tot, o); assert.equal(F.restam(us), 0); }
{ const S = B.sortearProva(["redox"], [1, 2, 3], 4), F = SL.fonte("p." + B.codigoProva("P", S)); assert.deepEqual([0, 1, 2, 3].map(i => F.proxima(S.slice(0, i)).ref), S); assert.equal(F.proxima(S), null); for (const t of ["", "9", "t.x", "p.x", "constructor"]) assert.throws(() => SL.fonte(t), Error, t);
  const csv = SL.planilha({ modo: "grupos", perguntas: [{ n: 1, ref: S[0], certa: 1 }], respostas: [{ n: 1, usuario_id: 1, nome: '=1+1"', grupo: 2, primeira: 0, resposta: 1 }, { n: 1, usuario_id: 2, nome: "Ana", grupo: 1, primeira: null, resposta: 0 }, { n: 1, usuario_id: 3, nome: "Ana", grupo: 1, primeira: 1, resposta: 1 }] }, F, g => "G" + g).split("\r\n"); assert.equal(csv.length, 4); assert.equal(csv[1], '"\'=1+1""";"G2";"1";"1";"a, depois b (certa)"'); assert.equal(csv[2], '"Ana";"G1";"0";"1";"a"'); assert.ok(!/<\w/.test(csv[0])); }
console.log(B.BANCO.length, "questões no banco:", ...B.TEMAS.map(t => t[0] + " " + B.filtrar([t[0]]).length));
console.log(COISAS.length, "situações do dia a dia e", LAB.length, "desafios do laboratório.");
console.log(EXTRAS.length, "perguntas novas:", ...[...NIVEIS, ...TEMATICAS].map(R => `${R.id} ${[1, 2, 3].map(v => monte(`${R.id}:${v}`).length).join("+")}`));
console.log("Tudo certo: 84 cartas (51 perguntas diferentes), 7 respostas e 8 fórmulas corrigidas,", Object.keys(V).length + I.length, "fórmulas de referência, 5 roletas e as regras.");
for (const c of CARTAS.filter(c => c.corrigida && c.cor !== "vermelho")) console.log(c.id, correcao(c).replace(/<[^>]+>/g, ""), "→", sinal(c.certa));
/* a conta encenada: cada elemento ganha o NOX uma vez, e a conferência dá a carga */
{ const Q = await import("../js/nox/quimica.js"); for (const [f, q] of [["H2SO4", 0], ["KMnO4", 0], ["Fe2O3", 0], ["CuSO4", 0], ["H2O2", 0], ["NaH", 0], ["NH4", 1], ["Cr2O7", -2], ["Fe3O4", 0], ["O2", 0], ["Na", 1], ["Fe2(SO4)3", 0], ["KO2", 0]]) { const r = Q.resolver(f, q), L = Q.roteiro(r); assert.deepEqual(L.filter(p => p.el).map(p => p.el).sort(), r.partes.map(p => p[0]).sort(), f); assert.equal(r.partes.reduce((s, [e, n]) => s + Math.round(n * r.nox.get(e)), 0), q, f); } }
