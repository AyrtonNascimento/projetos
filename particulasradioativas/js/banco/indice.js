/* RadioLab 3D · banco de questões (V8.0, seções 29 e 30): junta as fontes, corrige e diagnostica o tipo de erro, e monta listas, simulados e a avaliação diagnóstica. Sem DOM.
   Fontes: questões calculadas da base do IAEA (gerar.js), questões autorais (autorais.js) e os exercícios do Laboratório e do Mundo Real,
   com os mesmos códigos que eles já usam para o XP (exp-<id>-<n> e mr-<id>-<n>): o acerto conta uma vez só, venha de onde vier.
   As questões das unidades da Jornada ficam fora de propósito: já contam XP lá. */
import { gerar } from "./gerar.js";
import { AUTORAIS } from "./autorais.js";
import { TEMAS, FORMATOS, NIVEIS, ERROS, REVISAO } from "./temas.js";
import { EXPERIMENTOS } from "../lab/experimentos.js";
import { MUNDO } from "../lab/mundoreal.js";
import { sorteio } from "../lab/mv.js";

const TEMA_EXP = { populacao: "meiavida", dados: "meiavida", radiacoes: "emissoes", detector: "investigacao", graficos: "graficos", comparar: "meiavida", datacao: "aplicacoes", irradiacao: "protecao", fundo: "conceitos", protecao: "protecao" };
const TEMA_MR = { cosmica: "conceitos", fundo: "conceitos", historia: "conceitos", radonio: "protecao", residuos: "protecao" };
const CAT_TEMA = { meiavida: "meiavida", graficos: "meiavida", emissoes: "emissao", series: "ordem", equacoes: "emissao", estrutura: "neutrons" };
const HAB_TEMA = { meiavida: "Usar a meia-vida para prever a quantidade restante e o tempo de decaimento.", emissoes: "Comparar as radiações α, β e γ.", investigacao: "Planejar e analisar uma investigação científica.",
  graficos: "Ler e interpretar gráficos de decaimento.", aplicacoes: "Avaliar potencialidades e riscos das aplicações das radiações.", protecao: "Aplicar os princípios de tempo, distância e blindagem.", conceitos: "Diferenciar os conceitos básicos de radioatividade." };

/* um exercício {p, op, c, ex} do Laboratório ou do Mundo Real vira questão do banco */
function importada(id, tema, origem, titulo, q, ref){
  const cat = CAT_TEMA[tema] || "identificacao";
  return { id, tema, formato: "multipla", nivel: 2, objetivo: `Aplicar o que foi visto em “${titulo}”.`, habilidade: HAB_TEMA[tema], enun: q.p, op: q.op.slice(), c: q.c,
    cats: q.op.map((_, i) => i === q.c ? null : cat), dis: q.op.map((_, i) => i === q.c ? null : `Esta não é a resposta. ${q.ex}`), res: q.ex,
    ajudas: [`Releia a fundamentação de “${titulo}”.`, "Elimine as alternativas que contradizem o que você viu na simulação.", "A explicação aparece depois da resposta."],
    ref, rev: REVISAO.aguardando, origem, fonte: titulo };
}
export function importadas(){
  const a = EXPERIMENTOS.flatMap(e => (e.q || []).map((q, k) => importada(`exp-${e.id}-${k + 1}`, TEMA_EXP[e.id] || "investigacao", "experimento", e.t, q, e.refs)));
  const b = MUNDO.flatMap(m => m.ex.map((q, i) => importada(`mr-${m.id}-${i + 1}`, TEMA_MR[m.id] || "aplicacoes", "mundo", m.t, q, m.refs)));
  return [...a, ...b];
}

let CACHE = null;
/* todas as questões; o resultado fica guardado (a base não muda durante o uso) */
export function banco(D){
  if (CACHE && CACHE.D === D) return CACHE.Q;
  const Q = [...AUTORAIS, ...gerar(D), ...importadas()];
  CACHE = { D, Q, porId: new Map(Q.map(q => [q.id, q])) };
  return Q;
}
export const porId = (D, id) => (banco(D), CACHE.porId.get(id));

export const ORIGENS = { autoral: "Autoral (equipe RadioLab)", base: "Calculada da base do IAEA", experimento: "Laboratório virtual", mundo: "Mundo Real" };

/* confere uma questão; devolve a lista de problemas (vazia = válida) */
export function validar(q){
  const e = [], temas = new Set(TEMAS.map(t => t.id));
  for (const k of ["id", "tema", "formato", "nivel", "objetivo", "habilidade", "enun", "res", "rev", "origem"]) if (q[k] == null || q[k] === "") e.push(`sem ${k}`);
  if (!temas.has(q.tema)) e.push("tema desconhecido");
  if (!FORMATOS[q.formato]) e.push("formato desconhecido");
  if (!NIVEIS.some(n => n.n === q.nivel)) e.push("nível fora de 1 a 5");
  if (!Array.isArray(q.ajudas) || q.ajudas.length !== 3 || q.ajudas.some(a => !a)) e.push("precisa de 3 ajudas");
  if (!Array.isArray(q.ref) || !q.ref.length) e.push("sem referência");
  if (Array.isArray(q.op)) {
    if (q.op.length < 2 || new Set(q.op).size !== q.op.length) e.push("alternativas repetidas ou poucas");
    if (!(q.c >= 0 && q.c < q.op.length)) e.push("gabarito fora das alternativas");
    if (!Array.isArray(q.dis) || q.dis.length !== q.op.length) e.push("justificativas desalinhadas");
    if (!Array.isArray(q.cats) || q.cats.length !== q.op.length) e.push("categorias desalinhadas");
    else q.cats.forEach((c, i) => { if (i === q.c ? c != null : !ERROS[c]) e.push(`categoria inválida na alternativa ${i + 1}`); });
    if (Array.isArray(q.dis)) q.dis.forEach((d, i) => { if (i !== q.c && !d) e.push(`sem justificativa na alternativa ${i + 1}`); });
  }
  const F = q.formato;
  if (["multipla", "vf", "imagem", "grafico", "tresd"].includes(F) && !Array.isArray(q.op)) e.push("sem alternativas");
  if (F === "imagem" && !/^<svg[\s>]/.test(q.svg || "")) e.push("sem imagem");
  if (F === "grafico" && !(q.grafico && q.grafico.pts && q.grafico.pts.length >= 3)) e.push("sem gráfico");
  if (F === "tresd" && !q.modelo) e.push("sem modelo 3D");
  if (F === "calculo" && !(q.resp && Number.isFinite(q.resp.v) && Array.isArray(q.erros))) e.push("cálculo sem resposta");
  if (F === "calculo" && q.erros) q.erros.forEach(x => { if (!ERROS[x.cat] || !x.dis) e.push("erro previsto sem categoria ou justificativa"); });
  if (F === "equacao" && !(q.eq && q.eq.A >= 0 && q.eq.Z >= -1 && q.eq.simbolo)) e.push("equação sem produto");
  if ((F === "serie" || F === "ordenacao") && !(Array.isArray(q.ordem) && q.ordem.length >= 3 && new Set(q.ordem).size === q.ordem.length)) e.push("ordem inválida");
  if (F === "associacao" && !(Array.isArray(q.pares) && q.pares.length >= 3 && new Set(q.pares.map(p => p[1])).size === q.pares.length)) e.push("pares inválidos");
  if (F === "preenchimento" && !(Array.isArray(q.aceitas) && q.aceitas.length && /_{3,}/.test(q.enun))) e.push("preenchimento sem lacuna ou respostas");
  if (F === "discursiva" && !(q.esperada && Array.isArray(q.criterios) && q.criterios.length >= 2)) e.push("discursiva sem resposta esperada ou critérios");
  if (["ordenacao", "associacao", "preenchimento"].includes(F) && (!ERROS[q.cat] || !q.dis)) e.push("sem categoria de erro ou justificativa");
  return e;
}

/* ---------- correção e diagnóstico do erro (seção 29) ---------- */
export const normal = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s.]+/g, " ").trim();
export const numero = s => { const t = String(s == null ? "" : s).trim().replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); return t === "" ? NaN : Number(t); };
const perto = (x, v, tol, rel) => Math.abs(x - v) <= (rel ? tol * Math.abs(v) : Math.max(tol, 1e-9)) + 1e-9;
const SIMB = s => String(s || "").trim().replace(/^./, c => c.toUpperCase()).replace(/^(.)(.*)$/, (m, a, b) => a + b.toLowerCase());

/* resposta: índice (escolha), número ou texto (cálculo), {A, Z, simbolo} (equação), lista de textos (ordem), lista de escolhas (associação), texto (preenchimento e discursiva) */
export function corrigir(q, r){
  const F = q.formato;
  if (Array.isArray(q.op)) {
    const i = +r; if (!(i >= 0 && i < q.op.length)) return { certo: false, cat: null, texto: "Escolha uma alternativa." };
    return i === q.c ? { certo: true, cat: null, texto: q.res } : { certo: false, cat: q.cats[i], texto: q.dis[i] };
  }
  if (F === "calculo") {
    const x = numero(r); if (!Number.isFinite(x)) return { certo: false, cat: null, texto: "Escreva um número (use vírgula ou ponto para os decimais)." };
    if (perto(x, q.resp.v, q.resp.tol, q.resp.rel)) return { certo: true, cat: null, texto: q.res };
    const folga = q.resp.rel ? q.resp.tol * Math.abs(q.resp.v) : q.resp.tol, e = q.erros.find(e => Math.abs(x - e.v) <= Math.max(folga, 0.005 * Math.abs(e.v)) + 1e-9);
    return e ? { certo: false, cat: e.cat, texto: e.dis } : { certo: false, cat: "calculo", texto: "O valor não confere. Refaça a conta passo a passo com as ajudas." };
  }
  if (F === "equacao") {
    const A = Math.round(numero(r && r.A)), Z = Math.round(numero(r && r.Z)), s = SIMB(r && r.simbolo), okA = A === q.eq.A, okZ = Z === q.eq.Z, okS = s === q.eq.simbolo;
    if (okA && okZ && okS) return { certo: true, cat: null, texto: q.res };
    if (okA && okZ) return { certo: false, cat: "identificacao", texto: `A e Z estão certos, mas o símbolo não: Z = ${q.eq.Z} é o ${q.eq.simbolo}.` };
    if (!okA && okZ) return { certo: false, cat: "massa", texto: "O número atômico está certo, mas o de massa não: confira a soma dos números de massa dos dois lados." };
    if (okA && !okZ) return { certo: false, cat: "carga", texto: "O número de massa está certo, mas o atômico não: confira a soma das cargas (lembre o sinal da partícula β)." };
    return { certo: false, cat: "emissao", texto: "A e Z estão errados: confira o que a emissão faz com cada um (α: −4 e −2; β⁻: 0 e +1)." };
  }
  if (F === "serie" || F === "ordenacao") {
    const v = Array.isArray(r) ? r : [], certos = q.ordem.filter((t, i) => v[i] === t).length;
    if (certos === q.ordem.length) return { certo: true, cat: null, texto: q.res, parcial: 1 };
    return { certo: false, cat: q.cat || "ordem", texto: `${certos} de ${q.ordem.length} na posição certa. ${q.dis || "Confira a sequência com as ajudas."}`, parcial: certos / q.ordem.length };
  }
  if (F === "associacao") {
    const v = Array.isArray(r) ? r : [], certos = q.pares.filter((p, i) => v[i] === p[1]).length;
    if (certos === q.pares.length) return { certo: true, cat: null, texto: q.res, parcial: 1 };
    return { certo: false, cat: q.cat, texto: `${certos} de ${q.pares.length} pares certos. ${q.dis}`, parcial: certos / q.pares.length };
  }
  if (F === "preenchimento") {
    const t = normal(r); if (!t) return { certo: false, cat: null, texto: "Escreva a palavra que falta." };
    return q.aceitas.some(a => normal(a) === t) ? { certo: true, cat: null, texto: q.res } : { certo: false, cat: q.cat, texto: q.dis };
  }
  if (F === "discursiva") return { certo: null, cat: null, texto: q.esperada, autoavaliacao: true };
  return { certo: false, cat: null, texto: "Formato sem correção." };
}
/* a discursiva é autoavaliada: conta como certa quando a pessoa marca pelo menos metade dos critérios */
export const autoavaliar = (q, marcados) => ({ certo: marcados >= Math.ceil(q.criterios.length / 2), cat: null, texto: q.esperada });
export const gabarito = q => Array.isArray(q.op) ? q.op[q.c] : q.formato === "calculo" ? `${String(q.resp.v).replace(".", ",")}${q.resp.unid ? " " + q.resp.unid : ""}`
  : q.formato === "equacao" ? `A = ${q.eq.A}, Z = ${q.eq.Z}, ${q.eq.simbolo}` : q.ordem ? q.ordem.join(" → ") : q.pares ? q.pares.map(p => `${p[0]} → ${p[1]}`).join("; ")
  : q.formato === "preenchimento" ? q.aceitas[0] : q.esperada;

/* ---------- filtros, listas, simulados e avaliação diagnóstica ---------- */
export function filtrar(Q, { temas, formatos, niveis, origens, texto } = {}){
  const t = normal(texto || "");
  return Q.filter(q => (!temas || !temas.length || temas.includes(q.tema)) && (!formatos || !formatos.length || formatos.includes(q.formato)) && (!niveis || !niveis.length || niveis.includes(q.nivel))
    && (!origens || !origens.length || origens.includes(q.origem)) && (!t || normal(q.enun).includes(t)));
}
function embaralhar(v, r){ const a = v.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* sorteia n questões alternando os temas, para a prova não concentrar num só; a semente repete a mesma prova */
export function sortear(Q, n, seed = Date.now()){
  const r = sorteio(seed), grupos = new Map();
  for (const q of embaralhar(Q, r)) { if (!grupos.has(q.tema)) grupos.set(q.tema, []); grupos.get(q.tema).push(q); }
  const filas = embaralhar([...grupos.values()], r), out = [];
  while (out.length < n && filas.some(f => f.length)) for (const f of filas) if (f.length && out.length < n) out.push(f.shift());
  return out;
}
/* simulado: sem discursivas (a nota precisa ser objetiva) */
export const simulado = (Q, { n = 10, seed, ...f } = {}) => sortear(filtrar(Q, f).filter(q => q.formato !== "discursiva"), n, seed);
/* diagnóstica: duas questões por tema, dos níveis 1 a 3, objetivas */
export function diagnostica(Q, seed = Date.now()){
  const r = sorteio(seed);
  return TEMAS.flatMap(t => embaralhar(Q.filter(q => q.tema === t.id && q.nivel <= 3 && q.formato !== "discursiva"), r).slice(0, 2));
}
/* ordem das alternativas na tela: embaralha (menos VF); devolve a permutação, para mapear a escolha de volta */
export function ordemOpcoes(q, seed){
  if (!Array.isArray(q.op) || q.fixa) return q.op ? q.op.map((_, i) => i) : [];
  return embaralhar(q.op.map((_, i) => i), sorteio(seed));
}
/* relatório: acertos por tema e erros por categoria */
export function relatorio(itens){
  const porTema = {}, porCat = {};
  for (const { q, r } of itens) {
    const t = porTema[q.tema] || (porTema[q.tema] = { certas: 0, total: 0 });
    t.total++; if (r && r.certo) t.certas++;
    if (r && r.certo === false && r.cat) porCat[r.cat] = (porCat[r.cat] || 0) + 1;
  }
  const certas = itens.filter(i => i.r && i.r.certo).length;
  return { certas, total: itens.length, porTema, porCat };
}
