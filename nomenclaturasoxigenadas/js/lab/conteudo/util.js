/* Critérios dos desafios de construção das unidades: funções que conferem a estrutura de verdade. */
import { funcoes, cadeia, formula } from "../../../../organica/js/estrutura.js";
import { nomear } from "../../../../organica/js/nomenclatura.js";
export const temF = (...f) => m => f.every(x => funcoes(m).some(y => y.f === x));
export const soF = f => m => { const L = funcoes(m); return L.length > 0 && L.every(y => y.f === f); };
export const classe = (f, c) => m => funcoes(m).some(y => y.f === f && y.classe === c);
export const nC = (n, ate = n) => m => { const c = m.atomos.filter(a => a.el === "C").length; return c >= n && c <= ate; };
export const form = f => m => formula(m) === f;
export const seNome = (...n) => m => { const r = nomear(m); return r.ok && n.includes(r.nome); };
export const cad = (...t) => m => t.every(x => cadeia(m).some(y => y.startsWith(x)));
export const multipla = (ordem, n = 1) => m => m.ligacoes.filter(l => l.ordem === ordem && m.atomos[l.a].el === "C" && m.atomos[l.b].el === "C").length === n;
