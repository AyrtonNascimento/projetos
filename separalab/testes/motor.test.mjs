/* node separalab/testes/motor.test.mjs — confere o motor com a tabela de sistemas e outros casos */
import { classificar } from "../js/motor.js";
import { SISTEMAS, cfgDe } from "../js/sistemas.js";
let falhas = 0;
const ok = (cond, msg) => { if (!cond) { falhas++; console.log("✗", msg); } else console.log("✓", msg); };
for (const s of SISTEMAS) {
  const r = classificar(cfgDe(s));
  ok(r.nFases === s.esperado[0] && r.nComp === s.esperado[1], `${s.nome}: ${r.nFases} fases, ${r.nComp} componentes (esperado ${s.esperado.join("/")}) · ${r.tipo} · ${r.fases.map(f => f.nome + " [" + f.posicao + "]").join("; ")}`);
}
const c = (itens, o = {}) => classificar({ itens: itens.map(([mat, massa]) => ({ mat, massa })), T: 25, ...o });
let r = c([["agua", 100], ["gelo", 30]], { T: 20 }); ok(r.nFases === 1, "gelo derrete a 20 °C → 1 fase");
r = c([["agua", 100], ["gelo", 30]], { T: -10 }); ok(r.nFases === 1 && r.fases[0].estado === "s", "água congela a −10 °C → só gelo");
r = c([["agua", 100]], { T: 110 }); ok(r.nComp === 0 && r.saiu.length === 1, "água a 110 °C em recipiente aberto sai do sistema");
r = c([["agua", 100]], { T: 25, gas: true, fechado: true }); ok(r.nFases === 2, "com o espaço gasoso incluído, água líquida + vapor = 2 fases");
r = c([["agua", 100]], { T: 90, P: 0.5 }); ok(r.saiu.length === 1, "a 0,5 atm a água ferve abaixo de 90 °C (" + r.saiu.length + ")");
r = c([["agua", 100], ["sal", 10], ["gelo", 30]], { T: 0 }); ok(r.nFases === 1, "com sal, o gelo derrete a 0 °C (temperatura de fusão menor)");
r = c([["agua", 100], ["kno3", 100]], { T: 80 }); ok(r.nFases === 1, "100 g de KNO₃ dissolvem em 100 g de água a 80 °C");
r = c([["agua", 100], ["kno3", 100]], { T: 20 }); ok(r.nFases === 2, "a 20 °C o KNO₃ cristaliza (excesso)");
r = c([["etanol", 40], ["oleo", 46]]); ok(r.nFases === 2, "etanol e óleo (sem água) → 2 fases");
r = c([["hexano", 33], ["oleo", 46]]); ok(r.nFases === 1, "hexano dissolve óleo → 1 fase");
r = c([["agua", 100], ["serragem", 5]]); ok(r.fases.find(f => f.subs.serragem).posicao === "boiando em cima", "serragem boia na água");
r = c([["agua", 100], ["argila", 5]], { agitado: true, repouso: 60 }); ok(r.fases.some(f => f.suspenso), "argila agitada fica em suspensão por muito tempo");
r = c([["leite", 103]]); ok(r.nFases >= 2 && /coloide/.test(r.tipo), "leite: heterogêneo (coloide) · " + r.tipo);
r = c([["ar", 1.2]], { fechado: true }); ok(r.nFases === 1 && r.nComp === 4, "ar seco: 1 fase, 4 componentes cadastrados");
r = c([["agua", 100], ["oleo", 46]], { agitado: true, repouso: 5 }); ok(r.nFases === 2 && r.fases.some(f => f.emulsao), "água e óleo agitados: ainda 2 fases (emulsão)");
r = c([["ferro", 10], ["areia", 10]]); ok(r.metodos.some(m => m.id === "separacao-magnetica"), "ferro + areia sugere separação magnética");
r = c([["agua", 100], ["etanol", 40]]); ok(r.metodos.some(m => m.id === "destilacao-fracionada"), "água + etanol sugere destilação fracionada");
r = c([["agua", 100], ["sal", 10]], { T: -5 }); ok(r.nFases === 1, "salmoura (10 g/100 g) ainda líquida a −5 °C (crioscopia ≈ −6,4 °C)");
r = c([["agua", 100], ["sal", 10]], { T: -10 }); ok(r.nFases === 2 && r.fases.some(f => f.estado === "l") && r.fases.some(f => f.nome.includes("gelo")), "salmoura a −10 °C: gelo puro + solução mais concentrada");
r = c([["agua", 100], ["sal", 10]], { T: -25 }); ok(!r.fases.some(f => f.estado === "l"), "salmoura abaixo do eutético: tudo sólido");
r = c([["agua", 100], ["areia", 30], ["argila", 10]], { agitado: true, repouso: 600 }); const r2 = c([["agua", 100], ["areia", 30], ["argila", 10]], { agitado: true, repouso: 259200 });
ok(r.fases.find(f => f.subs.argila).suspenso && !r.fases.find(f => f.subs.areia).suspenso && !r2.fases.find(f => f.subs.argila).suspenso, "areia assenta em minutos; argila só em dias");
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo."); process.exit(falhas ? 1 : 0);
