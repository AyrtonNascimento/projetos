/* OxiCartas · os desafios do Feiticeiro Químico e as justificativas. Sem DOM. A função e a fórmula de cada estrutura vêm de moleculas.js; aqui só estão escritos os casos do dia a dia. */
import { FUNCOES7 } from "./cartas.js"; import { MOL } from "./moleculas.js"; import { embaralhar } from "./motor.js";
/* as funções que mais se confundem com cada uma */
export const PERTO = { alcool: ["fenol", "acido", "eter"], fenol: ["alcool", "acido", "eter"], aldeido: ["cetona", "acido", "ester"], cetona: ["aldeido", "ester", "acido"], acido: ["ester", "aldeido", "alcool"], eter: ["ester", "alcool", "cetona"], ester: ["acido", "eter", "cetona"] };
/* a justificativa: três motivos, só um verdadeiro para aquela função */
export const motivos = (f, r = Math.random) => embaralhar([f, ...embaralhar(PERTO[f], r).slice(0, 2)], r);
export const VIDA = {
  alcool: ["Um dos combustíveis dos postos, feito da cana-de-açúcar, é o CH₃–CH₂–OH.", "A glicerina dos sabonetes e hidratantes é HO–CH₂–CH(OH)–CH₂–OH."],
  fenol: ["O timol, do óleo de tomilho, tem um OH ligado direto ao anel aromático.", "O propofol, usado em anestesias, tem um OH ligado direto ao anel aromático."],
  aldeido: ["O cheiro da canela vem de uma molécula que termina em –CH=CH–CHO.", "O formol, usado para conservar peças de anatomia, é uma solução de H–CHO em água."],
  cetona: ["O CH₃–CO–CH₃ dissolve o esmalte de unhas.", "O CH₃–CO–CH₂–CH₃ é usado como solvente de tintas e colas."],
  acido: ["O vinagre é azedo por causa do CH₃–COOH.", "O cheiro da manteiga rançosa vem do CH₃–CH₂–CH₂–COOH."],
  eter: ["O CH₃–CH₂–O–CH₂–CH₃ foi um dos primeiros anestésicos usados em cirurgias.", "O CH₃–O–CH₃ é um gás usado como propelente de aerossóis."],
  ester: ["O aroma de abacaxi pode ser imitado com CH₃–CH₂–CH₂–COO–CH₂–CH₃.", "O biodiesel é formado por moléculas do tipo R–COO–CH₃, em que R é uma cadeia longa."] };
export const NIVEL = { 1: ["Aprendiz", "Reconhecer a função em estruturas e no dia a dia"], 2: ["Alquimista", "Achar a intrusa, corrigir o erro e ler fórmulas"], 3: ["Mestre", "Comparar moléculas, com desenhos em bastão"] };
const TIPOS = { 1: ["qual", "par", "vida"], 2: ["fora", "erro", "formula", "vida"], 3: ["compara", "compara", "erro", "formula", "fora"] };
const F = Object.keys(FUNCOES7), K = Object.keys(MOL), um = f => `${FUNCOES7[f].art} ${FUNCOES7[f].um}`;
/* devolve { q, f, mol, t, mostra, op, ex, bastao }. f é a função em jogo e mol a estrutura principal, para o histórico do estudante */
export function desafio(funcoes = F, r = Math.random, nivel = 1, tipo = null){
  const sai = L => L[Math.floor(r() * L.length)], q = tipo || sai(TIPOS[nivel] || TIPOS[1]), f = sai(funcoes), daF = embaralhar(K.filter(k => MOL[k].f === f), r), [a, b] = daF, g = sai(PERTO[f]), h = sai(F.filter(y => y !== f && y !== g)), de = x => sai(K.filter(k => MOL[k].f === x)), P = FUNCOES7[f].porque, base = { q, f, mol: a, bastao: nivel === 3 }, opF = () => motivos(f, r).map(x => ({ t: FUNCOES7[x].nome, ok: x === f }));
  if (q === "vida") return { ...base, mol: null, t: `${sai(VIDA[f])} Que função é essa?`, op: opF(), ex: P };
  if (q === "fora") { const x = de(g); return { ...base, f: g, mol: x, t: `Duas destas estruturas são ${FUNCOES7[f].nome.toLowerCase()}. Qual é a intrusa?`, op: embaralhar([{ mol: a, ok: false }, { mol: b, ok: false }, { mol: x, ok: true }], r), ex: `A intrusa é ${um(g)}. ${FUNCOES7[g].porque}` }; }
  if (q === "par") return { ...base, t: `Qual destas estruturas é ${um(f)}?`, op: embaralhar([{ mol: a, ok: true }, { mol: de(g), ok: false }, { mol: de(h), ok: false }], r), ex: P };
  if (q === "erro") return { ...base, t: `O aprendiz disse que esta estrutura é ${um(g)}, e errou. O que ela mostra de verdade?`, mostra: [a], op: embaralhar([f, g, h], r).map(x => ({ t: FUNCOES7[x].porque, ok: x === f })), ex: `É ${um(f)}.` };
  if (q === "formula") return { ...base, t: "Qual é a fórmula desta estrutura?", mostra: [a], op: embaralhar([a, daF.find(k => MOL[k].cond !== MOL[a].cond), de(g)], r).map(k => ({ t: MOL[k].cond, ok: k === a })), ex: `É ${um(f)}, ${MOL[a].nome}. ${P}` };
  if (q === "compara") {
    const pede = [[true, false], [false, true], [true, true], [false, false]], TX = ["A função", "A fórmula molecular", "A função e a fórmula molecular", "Nenhuma das duas"], dupla = i => { for (const x of daF) { const L = K.filter(k => k !== x && (MOL[k].f === f) === pede[i][0] && (MOL[k].formula === MOL[x].formula) === pede[i][1]); if (L.length) return [x, sai(L)]; } return null; };
    for (const i of embaralhar([0, 1, 2, 3], r)) { const d = dupla(i); if (d) { const [x, y] = d; return { ...base, mol: x, t: "O que estas duas moléculas têm em comum?", mostra: d, op: TX.map((t, k) => ({ t, ok: k === i })), ex: `A primeira é ${um(f)}, ${MOL[x].formula}. A segunda é ${um(MOL[y].f)}, ${MOL[y].formula}.${pede[i][1] ? " Mesma fórmula e estruturas diferentes: são isômeros." : ""}` }; } } }
  return { ...base, q: "qual", t: "Que função é esta?", mostra: [a], op: opF(), ex: P };
}
