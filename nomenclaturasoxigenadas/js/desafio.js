/* OxiNomes · os desafios do Feiticeiro Químico, as justificativas e as perguntas de nome e estrutura. Sem DOM.
   A função, o nome e a fórmula vêm de moleculas.js; aqui só estão escritos os casos do dia a dia e os nomes com a contagem errada. */
import { FUNCOES7 } from "./cartas.js"; import { MOL } from "./moleculas.js"; import { embaralhar } from "./motor.js"; import { SINAL } from "./partes.js";
export const PERTO = { alcool: ["fenol", "aldeido", "eter"], fenol: ["alcool", "acido", "eter"], aldeido: ["alcool", "cetona", "acido"], cetona: ["aldeido", "ester", "alcool"], acido: ["ester", "aldeido", "alcool"], eter: ["ester", "alcool", "fenol"], ester: ["acido", "eter", "cetona"] };
export const motivos = (f, r = Math.random) => embaralhar([f, ...embaralhar(PERTO[f], r).slice(0, 2)], r);
export const VIDA = {
  alcool: ["Um dos combustíveis dos postos, feito da cana-de-açúcar, é o etanol.", "A glicerina dos sabonetes e hidratantes é o propano-1,2,3-triol."],
  fenol: ["O timol, do óleo de tomilho, é o 5-metil-2-(propan-2-il)-fenol.", "O propofol, usado em anestesias, é o 2,6-di(propan-2-il)-fenol."],
  aldeido: ["O cheiro da canela vem do 3-fenilprop-2-enal.", "O formol, usado para conservar peças de anatomia, é uma solução de metanal em água."],
  cetona: ["A propanona dissolve o esmalte de unhas.", "A butan-2-ona é usada como solvente de tintas e colas."],
  acido: ["O vinagre é azedo por causa do ácido etanoico.", "O cheiro da manteiga rançosa vem do ácido butanoico."],
  eter: ["O etoxietano foi um dos primeiros anestésicos usados em cirurgias.", "O metoximetano é um gás usado como propelente de aerossóis."],
  ester: ["O aroma de abacaxi pode ser imitado com butanoato de etila.", "O octadecanoato de metila é uma das substâncias do biodiesel."] };
/* a mesma molécula, contada pela ponta errada. Os dois primeiros são os nomes que estavam no papel */
export const CONTAGEM = { "CCC(CC)C(=O)CC": ["3-etil-hexan-4-ona", 3, 4], "CCCC(C)(O)CC": ["4-metil-hexan-4-ol", 3, 4], "CC(O)C(C)C(C)C": ["2,3-dimetilpentan-4-ol", 2, 4], "CCCC(CCC)C(=O)CC": ["4-propil-heptan-5-ona", 3, 5], "CCC(C)C(C)C(C)=O": ["3,4-dimetil-hexan-5-ona", 2, 5], "CCC(C)=O": ["butan-3-ona", 2, 3], "CC(C)(C)CCO": ["2,2-dimetilbutan-4-ol", 1, 4] };
export const NIVEL = { 1: ["Aprendiz", "Ler a função no nome e no dia a dia"], 2: ["Alquimista", "Ligar nomes e estruturas e conferir a contagem"], 3: ["Mestre", "Nomes parecidos, com desenhos em bastão"] };
export const TIPOS = { 1: ["funcao", "estrutura", "vida"], 2: ["nome", "contagem", "estrutura", "vida"], 3: ["nome", "irmas", "compara", "contagem"] };
const F = Object.keys(FUNCOES7), K = Object.keys(MOL), um = f => `${FUNCOES7[f].art} ${FUNCOES7[f].um}`;
/* nome → três estruturas. perto = true: todas da mesma função */
export function qualEstrutura(k, perto = false, r = Math.random){
  const f = MOL[k].f, L = embaralhar(K.filter(x => x !== k && MOL[x].f === f && MOL[x].cond !== MOL[k].cond), r), g = PERTO[f][Math.floor(r() * 3)], x = embaralhar(K.filter(y => MOL[y].f === g), r)[0];
  return { q: perto ? "irmas" : "estrutura", f, mol: k, nome: MOL[k].nome, t: "Qual é a estrutura deste nome?", op: embaralhar([{ mol: k, ok: true }, { mol: L[0], ok: false }, { mol: perto ? L[1] : x, ok: false }], r), ex: `${MOL[k].nome}: ${um(f)}. ${MOL[k].nota}` };
}
/* devolve { q, f, mol, t, nome, mostra, op, ex, bastao } */
export function desafio(funcoes = F, r = Math.random, nivel = 1, tipo = null){
  const sai = L => L[Math.floor(r() * L.length)]; let q = tipo || sai(TIPOS[nivel] || TIPOS[1]), f = sai(funcoes);
  const daF = embaralhar(K.filter(k => MOL[k].f === f), r), a = daF[0], base = { q, f, mol: a, bastao: nivel === 3 }, opF = () => motivos(f, r).map(x => ({ t: FUNCOES7[x].nome, ok: x === f })), S = `O que mostra: ${SINAL[f][0].toLowerCase()}${SINAL[f].slice(1)}`;
  if (q === "contagem") { const c = daF.find(k => CONTAGEM[k]); if (c) { const [e, certo, errado] = CONTAGEM[c]; return { ...base, mol: c, t: "Dois estudantes deram nome a esta estrutura. Quem contou do jeito certo?", mostra: [c], op: embaralhar([{ t: MOL[c].nome, ok: true }, { t: e, ok: false }], r).concat({ t: "Os dois nomes servem", ok: false }), ex: `O grupo funcional fica com o menor número: ${certo}, e não ${errado}.` }; } q = "nome"; }
  if (q === "vida") return { ...base, mol: null, t: `${sai(VIDA[f])} Que função é essa?`, op: opF(), ex: S };
  if (q === "nome") return { ...base, q, t: "Qual é o nome desta estrutura?", mostra: [a], op: embaralhar([a, ...daF.slice(1, 3)], r).map(k => ({ t: MOL[k].nome, ok: k === a })), ex: MOL[a].nota };
  if (q === "estrutura" || q === "irmas") return { ...base, ...qualEstrutura(a, q === "irmas", r) };
  if (q === "compara") {
    const pede = [[true, false], [false, true], [true, true], [false, false]], TX = ["A função", "A fórmula molecular", "A função e a fórmula molecular", "Nenhuma das duas"], dupla = i => { for (const x of daF) { const L = K.filter(k => k !== x && (MOL[k].f === f) === pede[i][0] && (MOL[k].formula === MOL[x].formula) === pede[i][1]); if (L.length) return [x, sai(L)]; } return null; };
    for (const i of embaralhar([0, 1, 2, 3], r)) { const d = dupla(i); if (d) { const [x, y] = d; return { ...base, mol: x, t: "O que as moléculas destes dois nomes têm em comum?", nome: `${MOL[x].nome} e ${MOL[y].nome}`, op: TX.map((t, k) => ({ t, ok: k === i })), ex: `O primeiro é ${um(f)}, ${MOL[x].formula}. O segundo é ${um(MOL[y].f)}, ${MOL[y].formula}.${pede[i][1] ? " Mesma fórmula e estruturas diferentes: são isômeros." : ""}` }; } } }
  return { ...base, q: "funcao", t: "Que função este nome mostra?", nome: MOL[a].nome, op: opF(), ex: `${S} ${FUNCOES7[f].porque}` };
}
