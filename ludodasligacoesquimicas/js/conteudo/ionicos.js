/* Ludo das Ligações Químicas · os 12 compostos iônicos do desafio de fórmula (sem tela). Usados na aula ao vivo (aula-pecas.js) e na carta
   especial Transferência Eletrônica (especiais.js). A lista é a mesma de api/ludo-aula.php: o teste no Node confere que batem.
   Os 12 foram aprovados pela equipe em 02/01/2027. */
const sub = n => String(n).replace(/\d/g, c => "₀₁₂₃₄₅₆₇₈₉"[c]), sup = n => String(n).replace(/\d/g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
export const ion = (s, q) => `${s}${Math.abs(q) === 1 ? "" : sup(Math.abs(q))}${q > 0 ? "⁺" : "⁻"}`;
export const DESAFIOS = [
  { id: "na-cl", c: ["Na", 1], a: ["Cl", -1], t: "Cloreto de sódio" }, { id: "mg-cl", c: ["Mg", 2], a: ["Cl", -1], t: "Cloreto de magnésio" },
  { id: "ca-o", c: ["Ca", 2], a: ["O", -2], t: "Óxido de cálcio" }, { id: "k-s", c: ["K", 1], a: ["S", -2], t: "Sulfeto de potássio" },
  { id: "al-cl", c: ["Al", 3], a: ["Cl", -1], t: "Cloreto de alumínio" }, { id: "al-o", c: ["Al", 3], a: ["O", -2], t: "Óxido de alumínio" },
  { id: "mg-n", c: ["Mg", 2], a: ["N", -3], t: "Nitreto de magnésio" }, { id: "ca-f", c: ["Ca", 2], a: ["F", -1], t: "Fluoreto de cálcio" },
  { id: "li-o", c: ["Li", 1], a: ["O", -2], t: "Óxido de lítio" }, { id: "al-s", c: ["Al", 3], a: ["S", -2], t: "Sulfeto de alumínio" },
  { id: "na-n", c: ["Na", 1], a: ["N", -3], t: "Nitreto de sódio" }, { id: "ca-p", c: ["Ca", 2], a: ["P", -3], t: "Fosfeto de cálcio" }
];
const mdc = (x, y) => y ? mdc(y, x % y) : x;
export const carga = (d, f) => f.c * d.c[1] + f.a * d.a[1];
/* a mesma conta do servidor: há cátion e ânion, a carga total é zero e os índices são os menores possíveis */
export const certa = (d, f) => f.c > 0 && f.a > 0 && carga(d, f) === 0 && mdc(f.c, f.a) === 1;
export const formula = (d, f) => f.c && f.a ? `${d.c[0]}${f.c > 1 ? sub(f.c) : ""}${d.a[0]}${f.a > 1 ? sub(f.a) : ""}` : "—";
/* a resposta: os menores índices que zeram a carga */
export const resposta = d => { const q = Math.abs(d.c[1]), r = Math.abs(d.a[1]), m = mdc(q, r); return { c: r / m, a: q / m }; };
