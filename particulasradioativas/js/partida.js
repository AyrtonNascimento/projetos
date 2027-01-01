/* RadioLab 3D · motor das partidas (V2.0, seções 10, 16, 17 e 29 do prompt). Sem DOM e determinístico:
   o sorteio usa semente, e toda correção é feita por regra (A, Z e a base de decaimentos), nunca por IA.
   Modos jogáveis: aprender, emissao, final, inicial, serie, perdida, cadeia, detetive (V3.0), meiavida (V7.0, em desafiomv.js) e, desde a V10.0, memoria, coop e professor (telas em modos-extra.js). */
import { emitir, conferir, caminhos, PROCESSOS } from "./motor.js";
import { simbolo, zDe, nomeElemento } from "./elementos.js";
import { cadeia } from "./baralho.js";
import { gerarMV, gabaritoMV } from "./desafiomv.js";
export { corrigirMV } from "./desafiomv.js";

export const NIVEIS = [
  { id: "iniciante", nome: "Iniciante", sobre: "Os símbolos e o que cada emissão faz com A e Z (a tabela de ΔA e ΔZ fica à vista)." },
  { id: "basico", nome: "Básico", sobre: "Equações com uma emissão." },
  { id: "intermediario", nome: "Intermediário", sobre: "Várias emissões em sequência (trechos de 3 a 5 passos)." },
  { id: "avancado", nome: "Avançado", sobre: "As séries completas, do início ao núcleo estável." },
  { id: "especialista", nome: "Especialista", sobre: "Ramificações, o estado metaestável Pa-234m e a gama da transição isomérica." },
  { id: "pesquisador", nome: "Pesquisador", sobre: "Tudo do Especialista e, no Desafio da meia-vida, dados simulados, identificação pelo gráfico e hipóteses." }
];
export const MODOS = [
  { id: "aprender", nome: "Aprender a jogar", sobre: "Tutorial guiado: o RadioLab mostra a carta certa e explica cada passo.", icone: "🎓" },
  { id: "serie", nome: "Série misteriosa", sobre: "Quantas α e quantas β⁻ levam do núcleo inicial ao final?", icone: "🔎" },
  { id: "cadeia", nome: "Cadeia radioativa", sobre: "Monte a sequência de decaimentos, carta por carta.", icone: "⛓️" },
  { id: "perdida", nome: "Carta perdida", sobre: "Uma carta da cadeia sumiu. Qual é?", icone: "🃏" },
  { id: "emissao", nome: "Emissão misteriosa", sobre: "O núcleo virou outro. Que emissão saiu?", icone: "❓" },
  { id: "inicial", nome: "Núcleo inicial", sobre: "Sabendo o produto e a emissão, descubra de onde ele veio.", icone: "⏪" },
  { id: "final", nome: "Núcleo final", sobre: "Sabendo o núcleo e a emissão, descubra o produto.", icone: "⏩" },
  { id: "detetive", nome: "Detetive nuclear", sobre: "Uma equação da cadeia tem um erro científico. Qual é, e por quê?", icone: "🕵️" },
  { id: "memoria", nome: "Memória radioativa", sobre: "Associar cartas, símbolos e conceitos.", icone: "🧠" },
  { id: "meiavida", nome: "Desafio da meia-vida", sobre: "Interpretar dados, tabelas e gráficos de decaimento com meias-vidas reais.", icone: "⏳" },
  { id: "coop", nome: "Missão cooperativa", sobre: "Construir uma série em grupo, cada um no seu aparelho.", icone: "🤝" },
  { id: "professor", nome: "Desafio do professor", sobre: "Regras personalizadas enviadas para a turma.", icone: "🎯" }
];
export const JOGAVEIS = MODOS.filter(m => !m.v).map(m => m.id);
/* os modos que sorteiam rodadas aqui (a memória, a missão cooperativa e o desafio do professor têm tela própria em modos-extra.js) */
export const COM_RODADAS = JOGAVEIS.filter(m => !["memoria", "coop", "professor"].includes(m));

/* categorias de erro da seção 29 */
export const ERROS = {
  massa: "Número de massa (A)", atomico: "Número atômico (Z)", neutrons: "Quantidade de nêutrons", emissao: "Tipo de emissão",
  carga: "Conservação da carga", calculo: "Cálculo matemático", ordem: "Ordem dos decaimentos", gama: "Confusão entre γ e transmutação",
  identificacao: "Identificação do radionuclídeo"
};

/* sorteio com semente (mulberry32) */
export function sorteio(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pega = (r, l) => l[Math.floor(r() * l.length)];
const embaralha = (r, l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* notação ᴬ_Z X (com ᵐ para o estado metaestável) */
const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" }, SUB = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "-": "₋" };
const sup = x => String(x).split("").map(c => SUP[c] || c).join(""), sub = x => String(x).split("").map(c => SUB[c] || c).join("");
export const nota = n => `${sup(n.A)}${sub(n.Z)}${n.simbolo || simbolo(n.Z) || "?"}${n.estado && n.estado !== "fundamental" ? "ᵐ" : ""}`;
const PART = { alfa: "⁴₂α", betaMenos: "⁰₋₁β", gama: "⁰₀γ", ti: "⁰₀γ" };
export const tipoCarta = t => t === "ti" ? "gama" : t;
export function equacao(pai, tipo, filho){
  const p = PART[tipo] || tipo;
  return tipo === "betaMenos" ? `${nota(pai)} → ${nota(filho)} + ${p} + ν̄ₑ` : `${nota(pai)} → ${nota(filho)} + ${p}`;
}
export const nome = n => n.nome || `${nomeElemento(n.Z)}-${n.A}`;

/* os passos que um nível usa: o caminho principal de cada série ou, no Especialista, todo decaimento documentado */
export function passosDe(D, nivel, sid){
  const series = sid ? D.series.filter(s => s.id === sid) : D.series, out = [];
  for (const s of series) {
    if (nivel === "especialista") {
      for (const id of s.membros) for (const m of (D.porId.get(id).modos || [])) if (m.produto && D.porId.has(m.produto) && ["alfa", "betaMenos", "ti"].includes(m.tipo)) out.push({ de: id, para: m.produto, tipo: m.tipo, pct: m.pct, serie: s.id });
    } else {
      const c = cadeia(D, s.id); if (!c) continue;
      c.passos.forEach((t, i) => out.push({ de: c.ids[i], para: c.ids[i + 1], tipo: t, pct: (D.porId.get(c.ids[i]).modos.find(m => m.produto === c.ids[i + 1]) || {}).pct, serie: s.id }));
    }
  }
  return out;
}
/* um trecho de cadeia (lista de ids e de passos) com o tamanho do nível */
export function trecho(D, r, nivel, sid, modo){
  const s = sid ? D.series.find(x => x.id === sid) : pega(r, D.series);
  let ids, passos;
  if (nivel === "especialista") {
    /* um caminho documentado qualquer, de preferência um que passe por uma ramificação */
    const todos = caminhos(D.nuclideos, s.inicio, s.fim), alt = todos.filter((c, i) => i > 0);
    const c = alt.length && r() < 0.7 ? pega(r, alt.slice(0, 12)) : todos[0]; ids = c.ids; passos = c.passos;
  } else { const c = cadeia(D, s.id); ids = c.ids; passos = c.passos; }
  const L = { iniciante: [1, 2], basico: [1, 2], intermediario: [3, 5], avancado: [99, 99], especialista: [4, 99] }[nivel] || [3, 5];
  const n = Math.min(passos.length, L[0] + Math.floor(r() * (L[1] - L[0] + 1)));
  if (n >= passos.length) return { serie: s, ids, passos, inteira: true };
  const i0 = Math.floor(r() * (passos.length - n + 1));
  return { serie: s, ids: ids.slice(i0, i0 + n + 1), passos: passos.slice(i0, i0 + n), inteira: false };
}

/* ---------- as três ajudas (seção 29): conceitual, matemática e exemplo resolvido ---------- */
const CONCEITO = "α tira 2 prótons e 2 nêutrons do núcleo (A − 4, Z − 2). β⁻ transforma um nêutron em próton (A igual, Z + 1). γ só leva energia: não muda A nem Z.";
const EXEMPLO = "Exemplo resolvido: o Rn-222 (A 222, Z 86) emite α: 222 − 4 = 218 e 86 − 2 = 84. Z 84 é o polônio, então sai o Po-218. Depois o Po-218 emite α (Pb-214), o Pb-214 emite β⁻ (A 214, Z 83: Bi-214) e o Bi-214 emite β⁻ (Z 84: Po-214).";
function ajudas(q, D){
  const a = D.porId.get(q.de), b = D.porId.get(q.para);
  if (q.modo === "serie") return [CONCEITO + " Comece pelo A: só α muda o número de massa.",
    `ΔA = ${a.A} − ${b.A} = ${a.A - b.A}. Cada α tira 4, então α = ${a.A - b.A} ÷ 4. Depois Z: ${b.Z} = ${a.Z} − 2 × α + β⁻.`,
    "Exemplo resolvido: de U-238 até Pb-206, ΔA = 32, então α = 8. Z: 82 = 92 − 2 × 8 + β⁻, logo β⁻ = 82 − 92 + 16 = 6. γ não entra na conta: não dá para saber quantas γ saíram só com A e Z."];
  if (q.modo === "perdida") { const h = q.ids[q.falta], ant = D.porId.get(q.ids[q.falta - 1]), t = q.passos[q.falta - 1], p = PROCESSOS[t];
    return [CONCEITO + " Olhe a carta que vem antes da que sumiu e a emissão entre elas.",
      `Antes da carta perdida vem ${nome(ant)} (A ${ant.A}, Z ${ant.Z}) e a emissão é ${p.rotulo}. Faça A ${p.dA >= 0 ? "+" : "−"} ${Math.abs(p.dA)} e Z ${p.dZ >= 0 ? "+" : "−"} ${Math.abs(p.dZ)}.`,
      EXEMPLO]; }
  if (q.modo === "cadeia") return [CONCEITO + " A cada carta, o núcleo da vez decai: escolha a emissão que ele de fato faz.",
    `Do ${nome(a)} (A ${a.A}, Z ${a.Z}) ao ${nome(b)} (A ${b.A}, Z ${b.Z}): ΔA = ${a.A - b.A}, então são ${(a.A - b.A) / 4} α. Z: ${b.Z} = ${a.Z} − 2 × ${(a.A - b.A) / 4} + β⁻, logo ${b.Z - a.Z + (a.A - b.A) / 2} β⁻. A ordem vem da ficha de cada núcleo: veja por onde ele decai.`, EXEMPLO];
  const t = q.tipo, p = PROCESSOS[t];
  if (q.modo === "emissao") return [CONCEITO, `Compare: A foi de ${a.A} para ${b.A} (ΔA = ${b.A - a.A}) e Z foi de ${a.Z} para ${b.Z} (ΔZ = ${b.Z - a.Z}). Qual emissão faz exatamente isso?`, EXEMPLO];
  if (q.modo === "final") return [CONCEITO, `${nome(a)}: A = ${a.A} e Z = ${a.Z}. Com ${p.rotulo}: A ${p.dA >= 0 ? "+" : "−"} ${Math.abs(p.dA)} = ${a.A + p.dA}; Z ${p.dZ >= 0 ? "+" : "−"} ${Math.abs(p.dZ)} = ${a.Z + p.dZ}. Qual elemento tem esse Z?`, EXEMPLO];
  if (q.modo === "inicial") return [CONCEITO + " Aqui a conta anda para trás: desfaça a emissão.",
    `${nome(b)}: A = ${b.A} e Z = ${b.Z}. Para desfazer ${p.rotulo}: A ${p.dA <= 0 ? "+" : "−"} ${Math.abs(p.dA)} = ${b.A - p.dA}; Z ${p.dZ <= 0 ? "+" : "−"} ${Math.abs(p.dZ)} = ${b.Z - p.dZ}.`, EXEMPLO];
  return [CONCEITO, "", EXEMPLO];
}

/* ---------- gerar uma questão ---------- */
export function gerar(D, modo, { nivel: nivel0 = "intermediario", sid = null, seed = 1 } = {}){
  if (modo === "meiavida") return gerarMV(D, nivel0, seed);
  /* fora do Desafio da meia-vida, o Pesquisador joga as cadeias como o Especialista */
  const nivel = nivel0 === "pesquisador" ? "especialista" : nivel0, q = gerarCadeias(D, modo, nivel, sid, seed);
  q.nivel = nivel0; return q;
}
function gerarCadeias(D, modo, nivel, sid, seed){
  const r = sorteio(seed);
  if (modo === "aprender") {
    const ids = ["rn-222", "po-218", "pb-214", "bi-214", "po-214", "pb-210"];
    return { modo, nivel, ids, passos: ["alfa", "alfa", "betaMenos", "betaMenos", "alfa"], de: ids[0], para: ids[ids.length - 1], serie: D.series.find(s => s.id === "u238"), tutorial: true,
      ajudas: [CONCEITO, "Siga a carta destacada: a conta de A e Z aparece a cada passo.", EXEMPLO] };
  }
  if (["emissao", "final", "inicial"].includes(modo)) {
    let lista = passosDe(D, nivel, sid);
    if (nivel === "iniciante") lista = lista.filter(p => p.tipo !== "ti");
    if (nivel === "especialista" && modo === "emissao") { const ti = lista.filter(p => p.tipo === "ti"); if (ti.length && r() < 0.3) lista = ti; }
    const p = pega(r, lista);
    const q = { modo, nivel, de: p.de, para: p.para, tipo: p.tipo, pct: p.pct, serie: D.series.find(s => s.id === p.serie) };
    if (modo === "emissao") q.opcoes = ["alfa", "betaMenos", "gama"];
    q.ajudas = ajudas(q, D); return q;
  }
  if (modo === "detetive") return detetive(D, r, nivel, sid);
  const t = trecho(D, r, nivel, sid, modo);
  const q = { modo, nivel, ids: t.ids, passos: t.passos, de: t.ids[0], para: t.ids[t.ids.length - 1], serie: t.serie, inteira: t.inteira };
  if (modo === "perdida") {
    if (q.ids.length < 3) { /* trecho curto demais: estende pelo caminho principal */ const c = cadeia(D, t.serie.id); const i = Math.max(0, Math.min(c.ids.indexOf(q.de), c.ids.length - 4)); q.ids = c.ids.slice(i, i + 4); q.passos = c.passos.slice(i, i + 3); q.de = q.ids[0]; q.para = q.ids[3]; }
    q.falta = 1 + Math.floor(r() * (q.ids.length - 2));
    const certo = D.porId.get(q.ids[q.falta]), cands = new Map([[certo.id, certo]]);
    /* distratores: mesmo A com outro Z, Z vizinho com outro A, e outros membros da série */
    for (const n of embaralha(r, D.nuclideos)) {
      if (cands.size >= 4) break;
      if (q.ids.includes(n.id) || cands.has(n.id)) continue;
      if (n.A === certo.A || Math.abs(n.Z - certo.Z) <= 2 && Math.abs(n.A - certo.A) <= 8) cands.set(n.id, n);
    }
    for (const id of embaralha(r, t.serie.membros)) { if (cands.size >= 4) break; if (!q.ids.includes(id)) cands.set(id, D.porId.get(id)); }
    q.opcoes = embaralha(r, [...cands.keys()]);
  }
  q.ajudas = ajudas(q, D); return q;
}

/* ---------- detetive nuclear (V3.0): uma equação da cadeia tem um erro ---------- */
/* tipos de erro, do mais simples ao mais sutil. "fisica" é o caso da validação dupla: a conta fecha, mas a base não registra a transição. */
const ERROS_DET = { iniciante: ["massa", "atomico"], basico: ["massa", "atomico", "identificacao"], intermediario: ["massa", "atomico", "identificacao", "emissao"],
  avancado: ["massa", "atomico", "identificacao", "emissao", "fisica"], especialista: ["massa", "atomico", "identificacao", "emissao", "fisica"] };
const ROT_EM = { alfa: "α", betaMenos: "β⁻", betaMais: "β⁺", captura: "CE", ti: "γ" };
function detetive(D, r, nivel, sid){
  const t = trecho(D, r, ["iniciante", "basico"].includes(nivel) ? "intermediario" : nivel, sid, "detetive");
  let ids = t.ids, passos = t.passos;
  if (passos.length < 3) { const c = cadeia(D, t.serie.id); ids = c.ids.slice(0, 5); passos = c.passos.slice(0, 4); }
  const linhas = passos.map((tp, i) => { const a = D.porId.get(ids[i]), b = D.porId.get(ids[i + 1]); return { de: a.id, tipo: tp, em: ROT_EM[tp], pai: { A: a.A, Z: a.Z, simbolo: a.simbolo, estado: a.estado }, filho: { A: b.A, Z: b.Z, simbolo: b.simbolo, estado: b.estado } }; });
  /* "fisica" só no último passo (o seguinte não precisa continuar dele) e só onde outra emissão daria um núcleo válido */
  let cats = ERROS_DET[nivel] || ERROS_DET.intermediario;
  const k0 = Math.floor(r() * linhas.length);
  let cat = pega(r, cats), k = cat === "fisica" ? linhas.length - 1 : k0;
  const L = linhas[k], certo = { ...L, filho: { ...L.filho } };
  if (cat === "emissao" && L.tipo === "ti") cat = "massa";
  if (cat === "massa") { const d = pega(r, [-2, 2, 4, -4].filter(x => x !== 0)); L.filho = { ...L.filho, A: L.filho.A + d }; }
  else if (cat === "atomico") { const d = pega(r, [-1, 1, 2]); L.filho = { ...L.filho, Z: L.filho.Z + d, simbolo: simbolo(L.filho.Z + d) }; }
  else if (cat === "identificacao") { const d = pega(r, [-1, 1]); L.filho = { ...L.filho, simbolo: simbolo(L.filho.Z + d) }; }
  else if (cat === "emissao") { L.tipo = L.tipo === "alfa" ? "betaMenos" : "alfa"; L.em = ROT_EM[L.tipo]; }
  else if (cat === "fisica") {
    const pai = D.porId.get(L.de), alt = ["alfa", "betaMenos", "betaMais", "captura"].filter(x => x !== L.tipo && !(pai.modos || []).some(m => m.tipo === x || (x === "betaMais" && /β⁺/.test(m.rotulo || ""))));
    const tp = pega(r, alt), e = emitir(pai, tp);
    L.tipo = tp; L.em = ROT_EM[tp]; L.filho = { A: e.A, Z: e.Z, simbolo: simbolo(e.Z), estado: "fundamental" };
  }
  const q = { modo: "detetive", nivel, ids, passos, de: ids[0], para: ids[ids.length - 1], serie: t.serie, linhas, erro: { i: k, cat, certo } };
  q.ajudas = ["Confira cada equação sozinha: A do lado esquerdo = soma de A do lado direito; Z do lado esquerdo = soma das cargas do lado direito. Depois confira se o símbolo combina com o Z.",
    "α: A − 4 e Z − 2. β⁻: A igual e Z + 1. γ: A e Z iguais." + (cats.includes("fisica") ? " Uma equação que fecha a conta ainda pode estar errada: a natureza precisa fazer aquele decaimento." : ""),
    "Exemplo: ²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂α fecha (238 = 234 + 4 e 92 = 90 + 2), o Z 90 é o tório e o U-238 de fato decai por α."];
  return q;
}
const EMDET = { alfa: "⁴₂α", betaMenos: "⁰₋₁β + ν̄ₑ", betaMais: "⁰₊₁β + νₑ", captura: "", ti: "⁰₀γ" };
/* a equação de uma linha do detetive, como aparece na mesa */
export function linhaDet(l){
  if (l.tipo === "captura") return `${nota(l.pai)} + ⁰₋₁e → ${nota(l.filho)} + νₑ`;
  return `${nota(l.pai)} → ${nota(l.filho)} + ${EMDET[l.tipo]}`;
}
export function corrigirDetetive(D, q, i){
  const e = q.erro, L = q.linhas[e.i], c = e.certo, dA = { alfa: 4, betaMenos: 0, betaMais: 0, captura: 0, ti: 0 }, dq = { alfa: 2, betaMenos: -1, betaMais: 1, captura: 0, ti: 0 };
  if (!Number.isInteger(i) || i < 0 || i >= q.linhas.length) return R(false, null, "Toque numa das equações.");
  if (i !== e.i) {
    const l = q.linhas[i];
    return R(false, null, `A equação ${i + 1} está certa: ${l.pai.A} = ${l.filho.A}${dA[l.tipo] ? ` + ${dA[l.tipo]}` : ""} e ${l.pai.Z} = ${l.filho.Z}${dq[l.tipo] ? ` ${dq[l.tipo] < 0 ? "−" : "+"} ${Math.abs(dq[l.tipo])}` : ""}; o Z ${l.filho.Z} é o ${String(nomeElemento(l.filho.Z)).toLowerCase()} e a base registra esse decaimento. Procure em outra.`);
  }
  const porque = {
    massa: `O A não fecha: ${L.pai.A} ≠ ${L.filho.A}${dA[L.tipo] ? ` + ${dA[L.tipo]}` : ""}.`,
    atomico: `A carga não fecha: ${L.pai.Z} ≠ ${L.filho.Z}${dq[L.tipo] ? ` ${dq[L.tipo] < 0 ? "−" : "+"} ${Math.abs(dq[L.tipo])}` : ""}.`,
    identificacao: `A e Z estão certos, mas o símbolo não: Z = ${L.filho.Z} é o ${String(nomeElemento(L.filho.Z)).toLowerCase()} (${simbolo(L.filho.Z)}), e não ${L.filho.simbolo}.`,
    emissao: `A emissão está trocada: com ${L.em}, A e carga não fecham. O ${nomeElemento(L.pai.Z)}-${L.pai.A} decai por ${ROT_EM[c.tipo]}.`,
    fisica: `A conta fecha (A e carga se conservam), mas a base científica não registra o decaimento do ${nome(D.porId.get(L.de))} por ${L.em}: na base, ele decai por ${(D.porId.get(L.de).modos || []).map(m => m.rotulo).join(" ou ")}. Uma equação balanceada não é, só por isso, um decaimento possível.`
  }[e.cat];
  return R(true, null, `Achou! Equação ${i + 1}. ${porque} O certo é ${linhaDet(c)}.`);
}

/* a resposta esperada, para o gabarito */
export function gabarito(D, q){
  if (q.modo === "meiavida") return gabaritoMV(q);
  const a = D.porId.get(q.de), b = D.porId.get(q.para);
  if (q.modo === "emissao") return `${equacao(a, q.tipo, b)} (${q.tipo === "ti" ? "γ da transição isomérica" : PROCESSOS[q.tipo].nome})`;
  if (q.modo === "final" || q.modo === "inicial") return equacao(a, q.tipo, b);
  if (q.modo === "detetive") return `Equação ${q.erro.i + 1} (${ERROS[q.erro.cat === "fisica" ? "emissao" : q.erro.cat]}${q.erro.cat === "fisica" ? ", transição não documentada" : ""}): o certo é ${linhaDet(q.erro.certo)}`;
  if (q.modo === "perdida") return `${nome(D.porId.get(q.ids[q.falta]))}: ${q.ids.map(id => nota(D.porId.get(id))).join(" → ")}`;
  const k = q.passos.reduce((s, t) => (s[t] = (s[t] || 0) + 1, s), {});
  return `${k.alfa || 0} α e ${k.betaMenos || 0} β⁻${k.ti ? ` (e ${k.ti} γ da TI, que a conta não mostra)` : ""}: ${q.ids.map(id => nota(D.porId.get(id))).join(" → ")}`;
}

/* ---------- corrigir ---------- */
const R = (certo, cat, texto) => ({ certo, cat: cat || null, texto });

/* emissão misteriosa: escolha ∈ alfa | betaMenos | gama */
export function corrigirEmissao(D, q, escolha){
  const a = D.porId.get(q.de), b = D.porId.get(q.para), dA = b.A - a.A, dZ = b.Z - a.Z, certo = tipoCarta(q.tipo);
  if (escolha === certo) return R(true, null, q.tipo === "ti"
    ? `Certo: A e Z não mudaram. O ${nome(a)} está num estado de energia alto (metaestável) e libera a energia como γ, voltando ao estado fundamental. Equação: ${equacao(a, "ti", b)}.`
    : `Certo: ${equacao(a, q.tipo, b)}. ΔA = ${dA} e ΔZ = ${dZ >= 0 ? "+" : ""}${dZ}.`);
  if (escolha === "gama") return R(false, "gama", `A gama não transforma um elemento em outro: com γ, A e Z ficariam iguais. Aqui ${dZ !== 0 ? `Z mudou (ΔZ = ${dZ >= 0 ? "+" : ""}${dZ})` : `A mudou (ΔA = ${dA})`}, então o núcleo virou outro elemento.`);
  if (escolha === "alfa") return R(false, "massa", dA === 0 ? `Se fosse α, A cairia 4. Aqui A ficou igual (${a.A} → ${b.A}).` : `α muda A em −4, mas aqui ΔA = ${dA}.`);
  if (escolha === "betaMenos") return R(false, dA !== 0 ? "massa" : "atomico", dA !== 0 ? `β⁻ não muda A, e aqui A mudou de ${a.A} para ${b.A}.` : `β⁻ faria Z subir 1, mas aqui Z ficou igual (${a.Z} → ${b.Z}).`);
  return R(false, "emissao", "Escolha uma das cartas de emissão.");
}

/* núcleo inicial ou final: resp = { A, Z, s } */
export function corrigirNucleo(D, q, resp){
  const alvo = D.porId.get(q.modo === "final" ? q.para : q.de), outro = D.porId.get(q.modo === "final" ? q.de : q.para), p = PROCESSOS[q.tipo];
  const A = Number(resp.A), Z = Number(resp.Z), s = String(resp.s || "").trim();
  if (!Number.isInteger(A) || !Number.isInteger(Z) || !s) return R(false, "calculo", "Preencha A, Z e o símbolo do elemento.");
  const sinal = q.modo === "final" ? 1 : -1, esperadoA = outro.A + sinal * p.dA, esperadoZ = outro.Z + sinal * p.dZ;
  if (A !== alvo.A) {
    if (A === outro.A - sinal * p.dA) return R(false, "calculo", `A conta foi para o lado errado: ${q.modo === "final" ? "a emissão tira" : "para desfazer, some"} ${Math.abs(p.dA)} de massa${q.modo === "final" ? "" : " de volta"}. A = ${esperadoA}.`);
    return R(false, "massa", q.tipo === "alfa" ? `A muda de 4 em 4 com α: ${outro.A} ${sinal * p.dA < 0 ? "−" : "+"} 4 = ${esperadoA}.` : `${p.rotulo} não muda o número de massa: A continua ${outro.A}.`);
  }
  if (Z !== alvo.Z) {
    if (q.tipo === "betaMenos" && Z === outro.Z - sinal) return R(false, "carga", `β⁻ tem carga −1. Para a carga total se conservar, o núcleo ${q.modo === "final" ? "ganha" : "tinha"} um próton a ${q.modo === "final" ? "mais" : "menos"}: Z = ${esperadoZ}.`);
    if (q.tipo === "ti") return R(false, "gama", `A γ da transição isomérica não muda Z: continua ${outro.Z}.`);
    return R(false, "atomico", `Z ${q.tipo === "alfa" ? "muda de 2 em 2 com α" : "muda de 1 com β⁻"}: ${outro.Z} ${sinal * p.dZ < 0 ? "−" : "+"} ${Math.abs(p.dZ)} = ${esperadoZ}.`);
  }
  if (zDe(s) !== Z) return R(false, "identificacao", `A e Z estão certos. O símbolo é que não confere: Z = ${Z} é ${nomeElemento(Z)} (${simbolo(Z)}).`);
  return R(true, null, `Certo: ${equacao(D.porId.get(q.de), q.tipo, D.porId.get(q.para))}. O ${nome(alvo)} tem ${alvo.Z} prótons e ${alvo.A - alvo.Z} nêutrons.`);
}

/* série misteriosa: resp = { alfa, betaMenos, gama: "indeterminado" | número } — usa o conferir() do motor */
export function corrigirSerie(D, q, resp){
  const a = D.porId.get(q.de), b = D.porId.get(q.para), c = conferir(a, b, resp);
  const cat = { alfa: "massa", beta: "atomico", gama: "gama", invalido: "calculo", vazio: "calculo", impossivel: "calculo", dados: "calculo" }[c.etapa] || null;
  if (c.certo) return R(true, null, `Certo: ${c.balanco.alfa} α e ${c.balanco.betaMenos} β⁻. ${c.balanco.passos.slice(0, 3).join("; ")}. A gama não se descobre só com A e Z.`);
  return R(false, cat, c.dica);
}

/* carta perdida: escolha = id */
export function corrigirPerdida(D, q, escolha){
  const certo = D.porId.get(q.ids[q.falta]), n = D.porId.get(escolha);
  if (!n) return R(false, "identificacao", "Escolha uma das cartas.");
  if (n.id === certo.id) return R(true, null, `Certo: ${equacao(D.porId.get(q.ids[q.falta - 1]), q.passos[q.falta - 1], certo)} e depois ${equacao(certo, q.passos[q.falta], D.porId.get(q.ids[q.falta + 1]))}.`);
  if (n.A !== certo.A) return R(false, "massa", `O ${nome(n)} tem A = ${n.A}, mas a carta que falta precisa de A = ${certo.A}: confira a emissão de antes (${PROCESSOS[q.passos[q.falta - 1]].rotulo}).`);
  if (n.Z !== certo.Z) return R(false, "atomico", `A massa (${n.A}) confere, mas o Z não: a carta que falta tem Z = ${certo.Z}.`);
  return R(false, "identificacao", `Mesmo A e Z, mas outro estado do núcleo: a cadeia passa pelo ${nome(certo)}.`);
}

/* cadeia radioativa: um passo do estudante. estado = { cur, fim, feitos: [{de, tipo, para, pct}] } */
export function jogarCarta(D, estado, em){
  const cur = D.porId.get(estado.cur), fim = estado.fim;
  if (cur.estavel || cur.id === fim) return { ok: false, cat: null, texto: "A cadeia já chegou ao fim." };
  const modos = (cur.modos || []).filter(m => m.produto && D.porId.has(m.produto));
  const chega = id => id === fim || caminhos(D.nuclideos, id, fim, 1).length > 0;
  const lista = () => modos.map(m => `${m.rotulo} (${String(m.pct).replace(".", ",")} %)`).join(" ou ");
  if (em === "gama") {
    const ti = modos.find(m => m.tipo === "ti" && chega(m.produto));
    if (ti) return { ok: true, passo: { de: cur.id, tipo: "ti", para: ti.produto, pct: ti.pct }, texto: `γ da transição isomérica: ${equacao(cur, "ti", D.porId.get(ti.produto))}. A e Z não mudam.` };
    return { ok: false, cat: "gama", texto: `A carta γ não muda A nem Z: o ${nome(cur)} continuaria ${nome(cur)}. Para a cadeia andar, ele decai por ${lista()}.` };
  }
  const m = modos.find(x => x.tipo === em);
  if (!m) {
    const e = emitir(cur, em), alvo = e && !e.erro ? `${e.A}${e.simbolo || simbolo(e.Z)}` : "";
    return { ok: false, cat: "emissao", texto: `A conta daria ${alvo || "outro núcleo"}, mas o ${nome(cur)} não decai por ${PROCESSOS[em].rotulo}: ele decai por ${lista()}.` };
  }
  if (!chega(m.produto)) return { ok: false, cat: "ordem", texto: `O ${nome(cur)} decai por ${PROCESSOS[em].rotulo}, mas esse ramo não chega ao ${nome(D.porId.get(fim))}. Pense na ordem dos decaimentos.` };
  const filho = D.porId.get(m.produto), ramo = modos.length > 1;
  return { ok: true, passo: { de: cur.id, tipo: em, para: filho.id, pct: m.pct }, ramo, texto: `${equacao(cur, em, filho)}${ramo ? `. Ramificação: o ${nome(cur)} decai por ${lista()}; você seguiu o ramo de ${String(m.pct).replace(".", ",")} %.` : "."}` };
}

/* conservação ao fim de uma cadeia: soma de A e de Z dos dois lados */
export function conservacao(D, de, feitos){
  const a = D.porId.get(de), k = feitos.reduce((s, p) => (s[p.tipo] = (s[p.tipo] || 0) + 1, s), {}), f = D.porId.get(feitos.length ? feitos[feitos.length - 1].para : de);
  const nA = k.alfa || 0, nB = k.betaMenos || 0;
  return { alfa: nA, betaMenos: nB, gama: k.ti || 0, A: [a.A, f.A + 4 * nA], Z: [a.Z, f.Z + 2 * nA - nB], ok: a.A === f.A + 4 * nA && a.Z === f.Z + 2 * nA - nB,
    texto: `A: ${a.A} = ${f.A} + 4 × ${nA} = ${f.A + 4 * nA}. Z: ${a.Z} = ${f.Z} + 2 × ${nA} − ${nB} = ${f.Z + 2 * nA - nB}.` };
}

/* pontos de uma rodada: o modo de aprender não pontua, e errar nunca deixa a rodada negativa */
export const pontos = (modo, erros, ajudas) => modo === "aprender" ? 0 : Math.max(2, 10 - 2 * erros - 3 * ajudas);

/* dificuldade adaptativa: sugere subir depois de 3 acertos de primeira e descer depois de 3 rodadas difíceis */
export function sugerirNivel(rodadas, nivel){
  const ord = NIVEIS.filter(n => !n.v).map(n => n.id), i = ord.indexOf(nivel), u = rodadas.slice(-3);
  if (u.length < 3 || i < 0) return null;
  if (u.every(r => r.certo && r.erros === 0 && r.ajudas === 0) && i < ord.length - 1) return { para: ord[i + 1], por: "Você acertou as três últimas de primeira." };
  if (u.every(r => !r.certo || r.erros >= 2) && i > 0) return { para: ord[i - 1], por: "As três últimas rodadas foram difíceis." };
  return null;
}
