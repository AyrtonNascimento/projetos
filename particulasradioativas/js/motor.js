/* RadioLab 3D · motor matemático das séries radioativas (seções 12, 13 e 14 do prompt). Sem DOM e determinístico.
   Duas perguntas diferentes, que o motor nunca mistura:
   1. Balanço nuclear: A e Z fecham? Só α e β⁻ dão  α = (A inicial − A final) / 4  e  β⁻ = Z final − Z inicial + 2α.
      A resposta só vale com números inteiros e não negativos. Gama não muda A nem Z, então não se conta por aqui.
   2. Transição documentada: existe, na base científica, uma cadeia real de decaimentos que liga os dois nuclídeos?
      Uma conta que fecha não prova que a natureza faça esse caminho. */
import { simbolo } from "./elementos.js";

export const GAMA_INDETERMINADA = "Não é possível determinar com os dados fornecidos.";

/* cada processo muda A e Z assim; γ e a transição isomérica (TI) não mudam nenhum dos dois */
export const PROCESSOS = {
  alfa:      { rotulo: "α",   nome: "emissão alfa",            dA: -4, dZ: -2 },
  betaMenos: { rotulo: "β⁻",  nome: "emissão beta menos",      dA: 0,  dZ: +1 },
  betaMais:  { rotulo: "β⁺",  nome: "emissão beta mais",       dA: 0,  dZ: -1 },
  captura:   { rotulo: "CE",  nome: "captura eletrônica",      dA: 0,  dZ: -1 },
  gama:      { rotulo: "γ",   nome: "emissão gama",            dA: 0,  dZ: 0 },
  ti:        { rotulo: "TI",  nome: "transição isomérica",     dA: 0,  dZ: 0 }
};

const inteiro = v => typeof v === "number" && Number.isInteger(v);
function nuclideoValido(n){
  if (!n || !inteiro(n.A) || !inteiro(n.Z)) return "A e Z precisam ser números inteiros.";
  if (n.Z < 1 || n.Z > 118) return "Z precisa estar entre 1 e 118.";
  if (n.A < n.Z) return "A não pode ser menor que Z: o núcleo teria nêutrons negativos.";
  return "";
}
export const notacao = n => `${n.A}${simbolo(n.Z) || "?"}`;

/* um passo de decaimento: devolve o novo { A, Z, N, simbolo } ou { erro } */
export function emitir(n, processo){
  const p = PROCESSOS[processo], e = nuclideoValido(n);
  if (!p) return { erro: `Processo desconhecido: ${processo}.` };
  if (e) return { erro: e };
  const A = n.A + p.dA, Z = n.Z + p.dZ, r = { A, Z };
  const e2 = nuclideoValido(r); if (e2) return { erro: `Depois da ${p.nome}: ${e2}` };
  return { A, Z, N: A - Z, simbolo: simbolo(Z), muda: p.dA !== 0 || p.dZ !== 0 };
}

/* 1. balanço com α e β⁻ (o modo de balanço nuclear). Sempre devolve os passos da conta, para a lousa. */
export function balanco(ini, fim){
  const e = nuclideoValido(ini) || nuclideoValido(fim);
  if (e) return { ok: false, motivo: "dados", texto: e, passos: [] };
  const dA = ini.A - fim.A, passos = [`ΔA = ${ini.A} − ${fim.A} = ${dA}`];
  if (dA < 0) return { ok: false, motivo: "massa", texto: "O nuclídeo final tem A maior que o inicial. α diminui A e β⁻ não muda A: nenhuma combinação dos dois aumenta a massa.", passos };
  const alfa = dA / 4; passos.push(`α = ΔA ÷ 4 = ${dA} ÷ 4 = ${inteiro(alfa) ? alfa : alfa.toFixed(2).replace(".", ",")}`);
  if (!inteiro(alfa)) return { ok: false, motivo: "fracionario", alfa, texto: `α daria ${alfa.toFixed(2).replace(".", ",")}: não existe fração de emissão. Só α muda A, de 4 em 4, então ΔA precisa ser múltiplo de 4.`, passos };
  const beta = fim.Z - ini.Z + 2 * alfa; passos.push(`β⁻ = Z final − Z inicial + 2α = ${fim.Z} − ${ini.Z} + 2 × ${alfa} = ${beta}`);
  if (beta < 0) return { ok: false, motivo: "negativo", alfa, betaMenos: beta, texto: `β⁻ daria ${beta}: não existe quantidade negativa de emissões. Com α e β⁻ não se chega a esse Z; seria preciso ${-beta} processo(s) que diminuem Z (β⁺ ou captura eletrônica).`, passos };
  passos.push(`γ: ${GAMA_INDETERMINADA}`);
  return { ok: true, alfa, betaMenos: beta, gama: GAMA_INDETERMINADA, gamaDeterminavel: false, passos };
}

/* balanço generalizado: confere se as quantidades informadas de cada processo levam de ini a fim */
export function fecha(ini, fim, q){
  const e = nuclideoValido(ini) || nuclideoValido(fim); if (e) return { ok: false, texto: e };
  let A = ini.A, Z = ini.Z;
  for (const [k, n] of Object.entries(q || {})) {
    const p = PROCESSOS[k]; if (!p) return { ok: false, texto: `Processo desconhecido: ${k}.` };
    if (!inteiro(n) || n < 0) return { ok: false, texto: `A quantidade de ${p.nome} precisa ser um número inteiro e não negativo.` };
    A += n * p.dA; Z += n * p.dZ;
  }
  return { ok: A === fim.A && Z === fim.Z, A, Z };
}

/* confere a resposta do estudante e diz em que etapa da conta está o primeiro erro */
export function conferir(ini, fim, resp){
  const b = balanco(ini, fim), r = resp || {};
  const num = v => (v === "" || v === null || v === undefined) ? NaN : Number(String(v).replace(",", "."));
  if (!b.ok && (b.motivo === "dados" || b.motivo === "massa")) return { certo: false, etapa: "dados", dica: b.texto, balanco: b };
  const ra = num(r.alfa), rb = num(r.betaMenos);
  if (!Number.isFinite(ra) || !Number.isFinite(rb)) return { certo: false, etapa: "vazio", dica: "Preencha as quantidades de α e de β⁻.", balanco: b };
  if (!Number.isInteger(ra) || !Number.isInteger(rb) || ra < 0 || rb < 0) return { certo: false, etapa: "invalido", dica: "As quantidades de emissões são números inteiros e não negativos.", balanco: b };
  if (!b.ok) return { certo: false, etapa: "impossivel", dica: b.texto, balanco: b };
  if (ra !== b.alfa) return { certo: false, etapa: "alfa", dica: `Comece por A: só α muda o número de massa, de 4 em 4. ΔA = ${ini.A} − ${fim.A} = ${ini.A - fim.A}.`, balanco: b };
  if (rb !== b.betaMenos) return { certo: false, etapa: "beta", dica: `O α está certo. Agora Z: cada α tira 2 e cada β⁻ soma 1. Z final = ${ini.Z} − 2 × ${b.alfa} + β⁻.`, balanco: b };
  if (r.gama !== undefined && r.gama !== null && r.gama !== "" && r.gama !== "indeterminado") return { certo: false, etapa: "gama", dica: `γ não muda A nem Z. ${GAMA_INDETERMINADA}`, balanco: b };
  return { certo: true, etapa: "fim", dica: "Tudo certo: α e β⁻ fecham A e Z, e γ não se determina só com A e Z.", balanco: b };
}

/* 2. transições documentadas na base: todos os caminhos de "de" até "para", com a probabilidade de cada um.
   base = lista de nuclídeos (dados/nuclideos.json). Só segue modos com produto dentro da base. */
export function caminhos(base, de, para, limite = 200){
  const por = base.porId || new Map(base.map(n => [n.id, n])), achados = [];
  if (!por.has(de) || !por.has(para)) return achados;
  const ir = (id, trilha, prob, passos) => {
    if (achados.length >= limite) return;
    if (id === para) { achados.push({ ids: trilha, prob, passos }); return; }
    for (const m of por.get(id).modos || []) {
      if (!m.produto || !por.has(m.produto) || trilha.includes(m.produto)) continue;
      ir(m.produto, [...trilha, m.produto], prob * m.pct / 100, [...passos, m.tipo]);
    }
  };
  ir(de, [de], 1, []);
  return achados.sort((a, b) => b.prob - a.prob);
}
export function documentada(base, de, para){
  const c = caminhos(base, de, para);
  return { existe: c.length > 0, caminhos: c, prob: c.reduce((s, x) => s + x.prob, 0) };
}

/* quantas α e β⁻ tem um caminho documentado (para comparar com o balanço) */
export const contar = passos => ({ alfa: passos.filter(t => t === "alfa").length, betaMenos: passos.filter(t => t === "betaMenos").length, outros: passos.filter(t => t !== "alfa" && t !== "betaMenos").length });

/* a pergunta completa: a conta e a natureza, lado a lado */
export function analisar(base, de, para){
  const por = base.porId || new Map(base.map(n => [n.id, n])), a = por.get(de), b = por.get(para);
  if (!a || !b) return { erro: "Nuclídeo fora da base." };
  const bal = balanco(a, b), doc = documentada(base, de, para);
  return { balanco: bal, documentada: doc, so_conta: bal.ok && !doc.existe };
}

/* meia-vida legível: "4,468 × 10⁹ anos" */
const SOBRE = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "+": "" };
const UNID = { a: ["ano", "anos"], d: ["dia", "dias"], h: ["hora", "horas"], min: ["minuto", "minutos"], s: ["segundo", "segundos"], ms: ["milissegundo", "milissegundos"], "µs": ["microssegundo", "microssegundos"], ns: ["nanossegundo", "nanossegundos"] };
export function meiaVida(m){
  if (!m) return "estável";
  const v = String(m.valor).toUpperCase(), [mant, exp] = v.split("E");
  const num = mant.replace(".", ",") + (exp !== undefined ? ` × 10${String(+exp).split("").map(c => SOBRE[c] || c).join("")}` : "");
  const u = UNID[m.unidade] || [m.unidade, m.unidade], um = exp === undefined && +mant === 1;
  return `${m.operador ? m.operador + " " : ""}${num} ${um ? u[0] : u[1]}`;
}
