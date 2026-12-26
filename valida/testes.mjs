/* Testes do motor estatístico e do banco de instrumentos.  Rodar:  node valida/testes.mjs
   Valores de referência: exemplos publicados (documentação do R e do SciPy; tabela de Ayre e Scally, 2014). */
import assert from "node:assert/strict";
import { test } from "node:test";
import "./estatistica.js";
import "./instrumentos.js";
const E = globalThis.GV_EST, I = globalThis.GV_INST;
const perto = (a, b, t = 1e-3) => assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b}`);

test("CVR crítico = tabela da Seção 4.1 do protocolo", () => {
  for (const [n, min, cvr] of [[5, 5, 1], [6, 6, 1], [7, 7, 1], [8, 7, .75], [9, 8, .78], [10, 9, .8], [11, 9, .64], [12, 10, .67], [15, 12, .6], [20, 15, .5]]) { const c = E.cvrCritico(n); assert.equal(c.min, min, "n=" + n); perto(c.cvr, cvr, .005); }
  assert.equal(E.cvrCritico(4), null);
});
test("IVC-I, kappa modificado (Polit, Beck e Owen, 2007) e decisão", () => {
  const i = E.itemJuizes([4, 4, 3, 4, 3, 2], Array(6).fill("E")); perto(i.ivc, .83, .005); perto(i.kappa, .816, .003); assert.equal(i.decisao, "Manter");
  assert.equal(E.itemJuizes([4, 4, 3, 4, 3, 2], ["E", "E", "E", "E", "E", "U"]).decisao, "Avaliar fusão ou retirada");
  assert.equal(E.itemJuizes([4, 4, 3, 4, 2, 2], []).decisao, "Revisar e reenviar"); assert.equal(E.itemJuizes([1, 1, 2, 4, 2, 2], []).decisao, "Excluir ou reformular");
  assert.equal(E.itemJuizes([null, undefined], []).decisao, "Sem dados");
});
test("ausente não vira zero", () => { const i = E.itemLikert([5, 4, null, undefined, 2]); assert.equal(i.n, 3); assert.equal(i.ausentes, 2); perto(i.conc, 2 / 3); });
test("itens invertidos", () => { const i = E.itemLikert([1, 2, 5], true); assert.deepEqual(i.f, [1, 0, 0, 1, 1]); });
test("SUS", () => { assert.equal(E.sus([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100); assert.equal(E.sus([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50); assert.equal(E.sus([5, 1, 5, 1, 5, 1, 5, 1, 5, null]), null); });
test("alfa de Cronbach", () => { perto(E.alfa([[1, 1], [2, 2], [3, 3], [4, 5]]).alfa, 0.971963, 1e-5); /* à mão: 2·(1 − 4,58333/8,91667) */ assert.ok(E.alfa([[1, 2]]).motivo); assert.equal(E.alfa([[1, 1], [2, 2], [3, 3], [4, 5], [4, null]]).incompletos, 1); });
test("Shapiro-Wilk (exemplo do SciPy: W = 0,7888; p = 0,0067)", () => { const s = E.shapiro([148, 154, 158, 160, 161, 162, 166, 170, 182, 195, 236]); perto(s.W, .7888, 2e-3); perto(s.p, .0067, 3e-4); });
test("t pareado (dados sleep do R: t = −4,0621; gl = 9; p = 0,002833)", () => { const r = E.tPareado([1.9, .8, 1.1, .1, -.1, 4.4, 5.5, 1.6, 4.6, 3.4], [.7, -1.6, -.2, -1.2, -.1, 3.4, 3.7, .8, 0, 2]); perto(r.t, -4.0621, 1e-3); perto(r.p, .002833, 1e-5); });
test("Wilcoxon exato (exemplo do R: V = 40; p bilateral = 0,0391)", () => { const r = E.wilcoxon([.878, .647, .598, 2.05, 1.06, 1.29, 1.06, 3.14, 1.29], [1.83, .50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30]); assert.equal(r.V, 40); assert.ok(r.exato); perto(r.p, .0390625, 1e-9); });
test("testes só com requisito atendido", () => { assert.ok(E.aprendizagem([{ pre: 10, pos: 50 }]).teste.motivo); assert.ok(E.aprendizagem([{ pre: 10 }]).motivo); assert.ok(E.wilcoxon([1, 1, 1, 1, 1], [1, 1, 1, 1, 1]).motivo); });
test("ganho de Hake", () => { const a = E.aprendizagem([{ pre: 40, pos: 70 }, { pre: 60, pos: 80 }]); perto(a.hake, .5); assert.equal(a.classe, "Médio"); assert.equal(E.classeHake(.3), "Médio"); assert.equal(E.classeHake(.71), "Alto"); });
test("ZIF: 80% dentro, 60% mediação, abaixo revisão", () => { assert.equal(E.situacaoZif(.8), "Na ZIF"); assert.equal(E.situacaoZif(.7999), "Mediação docente"); assert.equal(E.situacaoZif(.6), "Mediação docente"); assert.equal(E.situacaoZif(.599), "Revisão do design"); });
test("quantis da t e da normal", () => { perto(E.qT(.05, 9), 2.262157, 1e-5); perto(E.qN(.975), 1.959964, 1e-5); });

const dig = { nome: "Jogo X", categoria: "B", ficha: {} }, ana = { ...dig, categoria: "A" };
test("instrumentos: quantidade de itens igual à dos documentos", () => {
  const n = (id, p, t) => I.montar(id, p).filter(i => i.tipo === t).length;
  assert.equal(n("juizes", dig, "relevancia"), 25); assert.equal(n("juizes", { ...dig, categoria: "C" }, "relevancia"), 24); assert.equal(n("professores", dig, "likert"), 12); assert.equal(n("sus", dig, "likert"), 10); assert.equal(n("estudantes", dig, "likert"), 15);
  assert.equal(n("egameflow", dig, "likert"), 47); assert.equal(n("egameflow", ana, "likert"), 41); assert.equal(n("egameflow_tese", dig, "likert"), 46);
});
test("E-GameFlow: inversão de MN8 e MN10, dez elementos e expectativas do jogo", () => {
  const i = I.montar("egameflow", dig); assert.deepEqual(i.filter(x => x.inv).map(x => x.c), ["MN8", "MN10"]);
  assert.equal(new Set(i.filter(x => x.tipo === "likert").map(x => x.dim)).size, 10); assert.ok(I.ELEMENTOS.every(e => i.some(x => x.dim === e[0])));
  const c = I.montar("egameflow", { ...dig, ficha: { expectativas: ["calcular o NOx em substâncias simples", "identificar o agente oxidante"] } }).filter(x => /^AC/.test(x.c)); assert.deepEqual(c.map(x => x.t), ["Consegui calcular o NOx em substâncias simples.", "Consegui identificar o agente oxidante."]);
});
test("todo instrumento monta sem código repetido e sem marcador solto", () => { for (const id of Object.keys(I.INSTRUMENTOS)) for (const categoria of "ABCD") { const l = I.montar(id, { ...dig, categoria }); assert.equal(new Set(l.map(x => x.c)).size, l.length, id); assert.ok(l.every(x => /^[A-Za-z0-9_]{1,16}$/.test(x.c) && x.t && !x.t.includes("[jogo]")), id); } });
test("pontuação do juiz", () => { assert.equal(I.pontosJuiz({ JP1: 0, JP2: [0, 1, 2, 3, 4] }), 11); assert.equal(I.pontosJuiz({ JP1: 1, JP2: [2] }), 4); assert.equal(I.pontosJuiz({}), 0); });

test("banco do Dominó e checklist de acessibilidade", async () => {
  await import("./bancos.js");
  const p = { id: "domino", nome: "Dominó Inorgânico", categoria: "B", ficha: {} };
  const pre = I.montar("preteste", p), pos = I.montar("posteste", p);
  assert.equal(pre.length, 12); assert.deepEqual(pre.map(i => i.c), pos.map(i => i.c));
  pre.forEach(i => { assert.equal(i.tipo, "questao"); assert.equal(i.ops.length, 4); assert.ok(i.correta >= 0 && i.correta < 4); assert.equal(new Set(i.ops).size, 4); });
  const dif = I.montar("dificuldades", p); assert.ok(dif[0].original && dif[0].justificativa); assert.ok(dif[0].linhas.includes("Óxidos"));
  assert.equal(I.montar("preteste", { id: "labquim", nome: "LABQUIM", categoria: "B", ficha: {} })[0].t, "[Enunciado da questão 1]");   // sem banco, fica o modelo
  const ac = I.montar("acessibilidade", p); assert.ok(ac.filter(i => i.tipo === "matriz").length === 4); assert.ok(I.ETAPAS.find(e => e.id === "2").inst.includes("acessibilidade"));
});
