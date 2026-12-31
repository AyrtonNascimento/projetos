/* AzoCartas · os desafios do Feiticeiro Químico e as justificativas. Sem DOM. A função e a fórmula de cada estrutura vêm de moleculas.js; aqui só estão escritos os casos do dia a dia. */
import { FUNCOES } from "./cartas.js"; import { MOL } from "./moleculas.js"; import { embaralhar } from "./motor.js";
/* as funções que mais se confundem com cada uma */
export const PERTO = { amina: ["amida", "nitrila", "nitro"], amida: ["amina", "nitrila", "nitro"], nitrila: ["amina", "amida", "nitro"], nitro: ["amina", "amida", "nitrila"] };
/* a justificativa: três motivos, só um verdadeiro para aquela função */
export const motivos = (f, r = Math.random) => embaralhar([f, ...embaralhar(PERTO[f], r).slice(0, 2)], r);
export const VIDA = {
  amina: ["O cheiro de peixe vem de uma molécula com três grupos CH₃ presos ao mesmo nitrogênio: (CH₃)₃N.", "Quando a carne se decompõe, forma-se H₂N–CH₂–CH₂–CH₂–CH₂–NH₂, de cheiro forte."],
  amida: ["O CH₃–CO–NH₂ é usado como solvente e na indústria de plásticos.", "O CH₂=CH–CO–NH₂ pode se formar quando batatas são fritas em temperatura muito alta."],
  nitrila: ["O CH₂=CH–C≡N é a matéria-prima das fibras acrílicas de roupas e cobertores.", "O CH₃–C≡N é um solvente muito usado em laboratórios de análise química."],
  nitro: ["O CH₃–NO₂ é usado como combustível em aeromodelos e em carros de corrida.", "O TNT, um explosivo, tem três grupos –NO₂ presos a um anel aromático com um CH₃."] };
export const NIVEL = { 1: ["Aprendiz", "Reconhecer a função em estruturas e no dia a dia"], 2: ["Alquimista", "Achar a intrusa, corrigir o erro e ler fórmulas"], 3: ["Mestre", "Comparar moléculas, com desenhos em bastão"] };
const TIPOS = { 1: ["qual", "par", "vida"], 2: ["fora", "erro", "formula", "vida"], 3: ["compara", "compara", "erro", "formula", "fora"] };
const F = Object.keys(FUNCOES), K = Object.keys(MOL), um = f => `${FUNCOES[f].art} ${FUNCOES[f].um}`;
/* devolve { q, f, mol, t, mostra, op, ex, bastao }. f é a função em jogo e mol a estrutura principal, para o histórico do estudante */
export function desafio(funcoes = F, r = Math.random, nivel = 1, tipo = null){
  const sai = L => L[Math.floor(r() * L.length)], q = tipo || sai(TIPOS[nivel] || TIPOS[1]), f = sai(funcoes), daF = embaralhar(K.filter(k => MOL[k].f === f), r), [a, b] = daF, g = sai(PERTO[f]), h = sai(F.filter(y => y !== f && y !== g)), de = x => sai(K.filter(k => MOL[k].f === x)), P = FUNCOES[f].porque, base = { q, f, mol: a, bastao: nivel === 3 }, opF = () => motivos(f, r).map(x => ({ t: FUNCOES[x].nome, ok: x === f }));
  if (q === "vida") return { ...base, mol: null, t: `${sai(VIDA[f])} Que função é essa?`, op: opF(), ex: P };
  if (q === "fora") { const x = de(g); return { ...base, f: g, mol: x, t: `Duas destas estruturas são ${FUNCOES[f].nome.toLowerCase()}. Qual é a intrusa?`, op: embaralhar([{ mol: a, ok: false }, { mol: b, ok: false }, { mol: x, ok: true }], r), ex: `A intrusa é ${um(g)}. ${FUNCOES[g].porque}` }; }
  if (q === "par") return { ...base, t: `Qual destas estruturas é ${um(f)}?`, op: embaralhar([{ mol: a, ok: true }, { mol: de(g), ok: false }, { mol: de(h), ok: false }], r), ex: P };
  if (q === "erro") return { ...base, t: `O aprendiz disse que esta estrutura é ${um(g)}, e errou. O que ela mostra de verdade?`, mostra: [a], op: embaralhar([f, g, h], r).map(x => ({ t: FUNCOES[x].porque, ok: x === f })), ex: `É ${um(f)}.` };
  if (q === "formula") return { ...base, t: "Qual é a fórmula desta estrutura?", mostra: [a], op: embaralhar([a, daF.find(k => MOL[k].cond !== MOL[a].cond), de(g)], r).map(k => ({ t: MOL[k].cond, ok: k === a })), ex: `É ${um(f)}, ${MOL[a].nome}. ${P}` };
  if (q === "compara") {
    const pede = [[true, false], [false, true], [true, true], [false, false]], TX = ["A função", "A fórmula molecular", "A função e a fórmula molecular", "Nenhuma das duas"], dupla = i => { for (const x of daF) { const L = K.filter(k => k !== x && (MOL[k].f === f) === pede[i][0] && (MOL[k].formula === MOL[x].formula) === pede[i][1]); if (L.length) return [x, sai(L)]; } return null; };
    for (const i of embaralhar([0, 1, 2, 3], r)) { const d = dupla(i); if (d) { const [x, y] = d; return { ...base, mol: x, t: "O que estas duas moléculas têm em comum?", mostra: d, op: TX.map((t, k) => ({ t, ok: k === i })), ex: `A primeira é ${um(f)}, ${MOL[x].formula}. A segunda é ${um(MOL[y].f)}, ${MOL[y].formula}.${pede[i][1] ? " Mesma fórmula e estruturas diferentes: são isômeros." : ""}` }; } } }
  return { ...base, q: "qual", t: "Que função é esta?", mostra: [a], op: opF(), ex: P };
}
