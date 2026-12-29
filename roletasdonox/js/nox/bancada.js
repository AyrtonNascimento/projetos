/* Roletas do NOX · a química do laboratório: pilhas com os potenciais padrão, eletrólise da água e os seis pregos. Sem DOM. */
import { nomeDe } from "./quimica.js";
import { E0, escrito, volts } from "./extras.js";

export { volts };
export const METAIS = Object.keys(E0), PRATA = "Ag";
const mdc = (a, b) => b ? mdc(b, a % b) : a, k = n => n > 1 ? n + " " : "";
export const ion = m => escrito(m, E0[m][1]), o_ = m => `${m === PRATA ? "a" : "o"} ${nomeDe(m)}`;

/* a pilha com as placas a (esquerda) e b (direita); null se as placas são iguais: sem diferença, não há corrente */
export function montarPilha(a, b){
  if (a === b) return null;
  const [an, ca] = E0[a][0] < E0[b][0] ? [a, b] : [b, a], na = E0[an][1], nc = E0[ca][1], n = na * nc / mdc(na, nc), x = n / na, y = n / nc;
  return { anodo: an, catodo: ca, ddp: +(E0[ca][0] - E0[an][0]).toFixed(2), n, x, y,
    oxidacao: `${an} → ${ion(an)} + ${na > 1 ? na + " " : ""}e⁻`, reducao: `${ion(ca)} + ${nc > 1 ? nc + " " : ""}e⁻ → ${ca}`,
    global: `${k(x)}${an} + ${k(y)}${ion(ca)} → ${k(x)}${ion(an)} + ${k(y)}${ca}` };
}
/* a eletrólise da água: 2 H2O → 2 H2 + O2; o volume de H2 é o dobro do de O2 */
export const gases = h2 => ({ h2, o2: h2 / 2 });

/* os seis pregos: o que acontece depois de uma semana (nível de ferrugem de 0 a 4) */
export const PREGOS = [
  ["seco", "Ar seco", 0, "Sem água, o ferro não enferruja."],
  ["oleo", "Água fervida, com óleo por cima", 1, "Ferver tira o oxigênio da água, e o óleo não deixa mais entrar. Sem oxigênio, quase não há ferrugem."],
  ["agua", "Água e ar", 2, "Com água e oxigênio, o ferro vai de 0 para +2 e depois para +3: é a ferrugem."],
  ["sal", "Água com sal e ar", 3, "Os íons do sal facilitam a passagem de carga e a ferrugem anda mais depressa."],
  ["zinco", "Água com sal, com zinco preso", 0, "O zinco tem o E° menor: ele se oxida no lugar do ferro. É o metal de sacrifício."],
  ["cobre", "Água com sal, com cobre preso", 4, "O cobre tem o E° maior que o do ferro. O ferro vira o ânodo e se gasta mais depressa."]
];

/* desafios da pilha: recebem a pilha montada, com o circuito fechado e a ponte no lugar */
export const DESAFIOS = [
  ["daniell", "Acenda a lâmpada com a pilha de zinco e cobre.", p => p.anodo === "Zn" && p.catodo === "Cu"],
  ["cobre", "Faça o cobre ser o ânodo.", p => p.anodo === "Cu"],
  ["zinco", "Faça o zinco ser o cátodo.", p => p.catodo === "Zn"],
  ["maior", "Consiga a maior ddp desta bancada.", p => p.ddp >= Math.max(...METAIS.map(m => E0[m][0])) - Math.min(...METAIS.map(m => E0[m][0])) - 1e-9],
  ["menor", "Monte uma pilha com ddp menor que 0,35 V.", p => p.ddp < 0.35]
];
export const OUTROS = [["agua", "Junte 20 mL de hidrogênio na eletrólise da água."], ["pregos", "Veja o que acontece com os seis pregos em uma semana."]];
export const LAB = [...DESAFIOS, ...OUTROS].map(d => d[0]);
