/* RadioLab 3D · motor do Construtor Nuclear (V3.0, seção 15 do prompt). Sem DOM e determinístico.
   Cada passo passa por duas validações independentes, que nunca se misturam:
   1. Matemática: A e carga se conservam dos dois lados da equação.
   2. Física: a base registra esse nuclídeo e essa transição (modo de decaimento e produto).
   Uma equação balanceada não é, só por isso, um decaimento possível. Nada aqui inventa nuclídeo, meia-vida ou modo. */
import { PROCESSOS, emitir, caminhos, balanco } from "./motor.js";
import { simbolo, nomeElemento } from "./elementos.js";
import { nota } from "./partida.js";

export const NAO_CONFIRMADA = "Transição não confirmada na base científica disponível.";
export const FORA_DA_BASE = "Nuclídeo não cadastrado na base científica disponível: sem meia-vida nem modos de decaimento.";
/* as emissões que o estudante pode escolher; γ e TI não mudam A nem Z */
export const EMISSOES = ["alfa", "betaMenos", "betaMais", "captura", "gama"];
/* a partícula de cada processo, com A e carga, para a conferência matemática */
const PARTICULA = {
  alfa: { txt: "⁴₂α", A: 4, q: 2, lado: "dir" },
  betaMenos: { txt: "⁰₋₁β + ν̄ₑ", A: 0, q: -1, lado: "dir" },
  betaMais: { txt: "⁰₊₁β + νₑ", A: 0, q: 1, lado: "dir" },
  captura: { txt: "⁰₋₁e", A: 0, q: -1, lado: "esq", extra: "νₑ" },
  gama: { txt: "⁰₀γ", A: 0, q: 0, lado: "dir" },
  ti: { txt: "⁰₀γ", A: 0, q: 0, lado: "dir" }
};

/* um núcleo: o da base, ou só A e Z (fora da base, sem dados inventados) */
export function nucleo(D, A, Z, estado){
  const naBase = D.nuclideos.filter(n => n.A === A && n.Z === Z);
  const n = (estado && naBase.find(x => x.estado === estado)) || naBase.find(x => x.estado === "fundamental") || naBase[0];
  if (n) return n;
  const s = simbolo(Z);
  return { id: `${(s || "x").toLowerCase()}-${A}`, nome: `${nomeElemento(Z) || "?"}-${A}`, simbolo: s, A, Z, N: A - Z, estado: "fundamental", estavel: null, modos: [], foraDaBase: true };
}
export const daBase = (D, n) => !!n && !n.foraDaBase && D.porId.has(n.id);
const notacaoSimples = n => `${n.A}${n.simbolo || simbolo(n.Z) || "?"}`;

/* o modo documentado que corresponde a este passo (mesmo tipo e mesmo produto), ou null */
function modoDocumentado(D, pai, tipo, filho){
  if (!daBase(D, pai)) return null;
  const tipos = tipo === "gama" ? ["ti"] : tipo === "betaMais" ? ["captura", "betaMais"] : [tipo];
  return (pai.modos || []).find(m => {
    if (!tipos.includes(m.tipo)) return false;
    /* a base às vezes soma CE e β⁺ num modo só: β⁺ só vale se o rótulo do modo disser β⁺ */
    if (tipo === "betaMais" && m.tipo === "captura" && !/β⁺/.test(m.rotulo || "")) return false;
    if (tipo === "captura" && m.tipo === "captura" && /β⁺/.test(m.rotulo || "") && !/CE/.test(m.rotulo || "")) return false;
    if (m.produto) return m.produto === filho.id;
    return m.produtoNotacao === notacaoSimples(filho);
  }) || null;
}

/* a equação de um passo e a conferência de A e carga */
export function equacao(pai, tipo, filho){
  const p = PARTICULA[tipo];
  if (p.lado === "esq") return `${nota(pai)} + ${p.txt} → ${nota(filho)} + ${p.extra}`;
  return `${nota(pai)} → ${nota(filho)} + ${p.txt}`;
}
export function conferirMatematica(pai, tipo, filho){
  const p = PARTICULA[tipo];
  const Aesq = pai.A + (p.lado === "esq" ? p.A : 0), Adir = filho.A + (p.lado === "dir" ? p.A : 0);
  const qesq = pai.Z + (p.lado === "esq" ? p.q : 0), qdir = filho.Z + (p.lado === "dir" ? p.q : 0);
  const fmt = (a, b) => b ? `${a} ${b < 0 ? "−" : "+"} ${Math.abs(b)}` : `${a}`;
  return {
    ok: Aesq === Adir && qesq === qdir, A: [Aesq, Adir], carga: [qesq, qdir],
    texto: `A: ${fmt(pai.A, p.lado === "esq" ? p.A : 0)} = ${fmt(filho.A, p.lado === "dir" ? p.A : 0)} → ${Aesq} ${Aesq === Adir ? "=" : "≠"} ${Adir}. ` +
      `Carga: ${fmt(pai.Z, p.lado === "esq" ? p.q : 0)} = ${fmt(filho.Z, p.lado === "dir" ? p.q : 0)} → ${qesq} ${qesq === qdir ? "=" : "≠"} ${qdir}.`
  };
}
export function conferirFisica(D, pai, tipo, filho){
  if (!daBase(D, pai)) return { ok: false, status: "fora", texto: `${pai.nome}: ${FORA_DA_BASE} ${NAO_CONFIRMADA}` };
  if (pai.estavel) return { ok: false, status: "estavel", texto: `O ${pai.nome} é estável na base: não tem decaimento registrado. ${NAO_CONFIRMADA}` };
  const m = modoDocumentado(D, pai, tipo, filho);
  if (!m) {
    const tem = (pai.modos || []).map(x => `${x.rotulo} (${String(x.pct).replace(".", ",")} %)`).join(" ou ");
    return { ok: false, status: "nao", texto: `${NAO_CONFIRMADA} O ${pai.nome} decai, na base, por ${tem || "nenhum modo registrado"}.` };
  }
  return { ok: true, status: "doc", pct: m.pct, modo: m, texto: `Documentada: o ${pai.nome} decai por ${m.rotulo} em ${String(m.pct).replace(".", ",")} % das vezes.${m.nota ? ` (${m.nota})` : ""}${daBase(D, filho) ? "" : ` O produto, ${notacaoSimples(filho)}, não está cadastrado na base.`}` };
}

/* 1. adicionar um passo escolhendo a emissão */
export function passoPorEmissao(D, pai, tipo){
  if (!PARTICULA[tipo] || tipo === "ti") return { erro: "Emissão desconhecida." };
  let filho;
  if (tipo === "gama") {
    /* γ e TI: A e Z ficam iguais; o metaestável desce para o estado fundamental, se a base o tiver */
    const ti = daBase(D, pai) && (pai.modos || []).find(m => m.tipo === "ti" && m.produto && D.porId.has(m.produto));
    filho = ti ? D.porId.get(ti.produto) : pai;
  } else {
    const e = emitir(pai, tipo); if (e.erro) return { erro: e.erro };
    /* se a base registra esse modo com um produto de mesmo A e Z (por exemplo, o Th-234 dá o Pa-234m), usa esse produto */
    const doc = daBase(D, pai) && (pai.modos || []).map(m => m.produto && D.porId.get(m.produto)).find(f => f && f.A === e.A && f.Z === e.Z);
    filho = doc || nucleo(D, e.A, e.Z);
  }
  return montarPasso(D, pai, tipo, filho);
}
function montarPasso(D, pai, tipo, filho){
  const mat = conferirMatematica(pai, tipo, filho), fis = conferirFisica(D, pai, tipo, filho);
  return { de: pai.id, para: filho.id, A: filho.A, Z: filho.Z, estado: filho.estado, tipo, eq: equacao(pai, tipo, filho), mat, fis, pct: fis.ok ? fis.pct : null };
}

/* 2. adicionar um radionuclídeo intermediário: o motor descobre a emissão pela variação de A e Z */
export function emissaoEntre(pai, filho){
  const dA = filho.A - pai.A, dZ = filho.Z - pai.Z;
  if (dA === 0 && dZ === 0) return (pai.estado !== "fundamental" && filho.estado === "fundamental") ? ["gama"] : [];
  return EMISSOES.filter(t => PROCESSOS[t].dA === dA && PROCESSOS[t].dZ === dZ);
}
export function passoPorNuclideo(D, pai, filho){
  const tipos = emissaoEntre(pai, filho);
  if (!tipos.length) {
    const dA = filho.A - pai.A, dZ = filho.Z - pai.Z;
    const b = balanco(pai, filho), doc = daBase(D, pai) && daBase(D, filho) ? caminhos(D.nuclideos, pai.id, filho.id, 20) : [];
    return { erro: `Nenhuma emissão sozinha leva do ${pai.nome} ao ${filho.nome} (ΔA = ${dA}, ΔZ = ${dZ}).`,
      balanco: b.ok ? `Pela conta, seriam ${b.alfa} α e ${b.betaMenos} β⁻ em vários passos.` : b.texto,
      documentado: doc.length ? doc[0] : null };
  }
  /* se duas emissões dão a mesma mudança (β⁺ e CE), prefere a documentada */
  const passos = tipos.map(t => montarPasso(D, pai, t, filho));
  return passos.find(p => p.fis.ok) || passos[0];
}

/* 3. prever o produto: confere o A e o Z que o estudante escreveu */
export function conferirPrevisao(pai, tipo, A, Z){
  const p = PROCESSOS[tipo], esperado = { A: pai.A + p.dA, Z: pai.Z + p.dZ };
  const a = Number(A), z = Number(Z);
  if (!Number.isInteger(a) || !Number.isInteger(z)) return { certo: false, texto: "Escreva A e Z como números inteiros." };
  if (a === esperado.A && z === esperado.Z) return { certo: true, texto: `Isso: ${esperado.A}${simbolo(esperado.Z)} (A = ${esperado.A}, Z = ${esperado.Z}).` };
  const dicaA = a !== esperado.A ? `A: a ${p.nome} ${p.dA ? `tira ${-p.dA} do número de massa` : "não muda o número de massa"}.` : "";
  const dicaZ = z !== esperado.Z ? `Z: a ${p.nome} ${p.dZ > 0 ? `soma ${p.dZ} ao número atômico` : p.dZ < 0 ? `tira ${-p.dZ} do número atômico` : "não muda o número atômico"}.` : "";
  return { certo: false, texto: [dicaA, dicaZ].filter(Boolean).join(" ") };
}

/* um caminho: o núcleo inicial e os passos. Resumo para a lista, a comparação e a exportação. */
export function resumo(D, cam){
  const ini = D.porId.get(cam.inicio), passos = cam.passos || [];
  const fim = passos.length ? nucleo(D, passos[passos.length - 1].A, passos[passos.length - 1].Z, passos[passos.length - 1].estado) : ini;
  const k = {}; for (const p of passos) k[p.tipo] = (k[p.tipo] || 0) + 1;
  const tudoDoc = passos.every(p => p.fis.ok), mat = passos.every(p => p.mat.ok);
  const prob = tudoDoc ? passos.reduce((s, p) => s * p.pct / 100, 1) : null;
  const somaA = (k.alfa || 0) * 4, somaZ = 2 * (k.alfa || 0) - (k.betaMenos || 0) + (k.betaMais || 0) + (k.captura || 0);
  return {
    ini, fim, n: passos.length, conta: k, tudoDoc, mat, prob, naoConf: passos.filter(p => !p.fis.ok).length,
    estavel: daBase(D, fim) && fim.estavel === true,
    conservacao: { ok: ini.A === fim.A + somaA && ini.Z === fim.Z + somaZ, texto: `A: ${ini.A} = ${fim.A} + ${somaA}. Z: ${ini.Z} = ${fim.Z} + ${somaZ}.` }
  };
}
/* a série documentada que contém o início (para comparar com a construção) */
export function serieDe(D, id){ return D.series.find(s => s.membros.includes(id)) || null; }

/* comparar caminhos: mesma origem e mesmo fim? mesmas α e β⁻? */
export function comparar(D, cams){
  const rs = cams.map(c => ({ nome: c.nome, ...resumo(D, c) }));
  const mesmoIni = new Set(rs.map(r => r.ini.id)).size === 1, mesmoFim = new Set(rs.map(r => r.fim.id)).size === 1;
  const mesmaConta = new Set(rs.map(r => `${r.conta.alfa || 0}/${r.conta.betaMenos || 0}`)).size === 1;
  let texto = "";
  if (rs.length < 2) texto = "Crie pelo menos dois caminhos para comparar.";
  else if (mesmoIni && mesmoFim) texto = mesmaConta ? "Os caminhos saem do mesmo núcleo, chegam ao mesmo núcleo e usam as mesmas quantidades de α e β⁻: só a ordem muda. É o que a conservação de A e de Z exige." : "Os caminhos saem e chegam aos mesmos núcleos, mas com quantidades diferentes de emissões: confira os passos que usam β⁺, captura ou γ.";
  else texto = "Os caminhos não ligam os mesmos núcleos: a comparação de quantidades de emissões só tem sentido entre o mesmo início e o mesmo fim.";
  return { linhas: rs, mesmoIni, mesmoFim, mesmaConta, texto };
}

/* o caminho documentado mais provável de um núcleo até o fim da série (para completar ou conferir) */
export function caminhoDocumentado(D, de, para){
  const c = caminhos(D.nuclideos, de, para, 50)[0];
  if (!c) return null;
  const passos = [];
  for (let i = 1; i < c.ids.length; i++) {
    const pai = D.porId.get(c.ids[i - 1]), filho = D.porId.get(c.ids[i]), t = c.passos[i - 1] === "ti" ? "gama" : c.passos[i - 1];
    passos.push(montarPasso(D, pai, t, filho));
  }
  return { passos, prob: c.prob };
}

/* histórico para desfazer e refazer: guarda cópias do estado */
export function historico(inicial, max = 100){
  let pilha = [JSON.stringify(inicial)], i = 0;
  return {
    get atual(){ return JSON.parse(pilha[i]); },
    fazer(estado){ pilha = pilha.slice(0, i + 1); pilha.push(JSON.stringify(estado)); if (pilha.length > max) pilha.shift(); i = pilha.length - 1; },
    desfazer(){ if (i > 0) i--; return this.atual; },
    refazer(){ if (i < pilha.length - 1) i++; return this.atual; },
    get podeDesfazer(){ return i > 0; }, get podeRefazer(){ return i < pilha.length - 1; },
    zerar(estado){ pilha = [JSON.stringify(estado)]; i = 0; }
  };
}

/* exportar: texto legível (para colar no caderno) e JSON (para abrir de novo) */
export function exportarTexto(D, cons){
  const lin = [`RadioLab 3D · Construtor Nuclear`, `Construção: ${cons.nome || "sem nome"}`, `Exportada em ${new Date().toLocaleString("pt-BR")}`, ""];
  for (const c of cons.caminhos) {
    const r = resumo(D, c);
    lin.push(`== ${c.nome}: ${r.ini.nome} → ${r.fim.nome} (${r.n} passo${r.n === 1 ? "" : "s"})`);
    c.passos.forEach((p, i) => lin.push(`${i + 1}. ${p.eq}`, `   Matemática: ${p.mat.ok ? "fecha" : "não fecha"}. ${p.mat.texto}`, `   Física: ${p.fis.texto}`));
    lin.push(`Emissões: ${Object.entries(r.conta).map(([t, n]) => `${n} ${PROCESSOS[t].rotulo}`).join(", ") || "nenhuma"}.`, `Conservação no caminho todo: ${r.conservacao.texto}`,
      r.tudoDoc && r.n ? `Todas as transições estão documentadas; probabilidade deste ramo: ${(r.prob * 100).toLocaleString("pt-BR", { maximumSignificantDigits: 4 })} %.` : r.n ? `${r.naoConf} transição(ões) não confirmada(s) na base científica disponível.` : "", "");
  }
  lin.push("Fonte dos dados: IAEA LiveChart of Nuclides (ENSDF). Os modelos do núcleo são didáticos.");
  return lin.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}
export const exportarJSON = cons => JSON.stringify({ app: "radiolab", tipo: "construcao", versao: 1, ...cons }, null, 2);
/* abre um JSON exportado, refazendo cada passo pela base (nunca confia no arquivo) */
export function importar(D, txt){
  let o; try { o = JSON.parse(txt); } catch (e) { return { erro: "O arquivo não é um JSON válido." }; }
  if (!o || o.app !== "radiolab" || o.tipo !== "construcao" || !Array.isArray(o.caminhos)) return { erro: "Este arquivo não é uma construção do RadioLab." };
  const caminhosOk = [];
  for (const c of o.caminhos.slice(0, 6)) {
    if (!c || !D.porId.has(c.inicio)) continue;
    let pai = D.porId.get(c.inicio); const passos = [];
    for (const p of (c.passos || []).slice(0, 40)) {
      if (!EMISSOES.includes(p.tipo)) break;
      const r = passoPorEmissao(D, pai, p.tipo); if (r.erro) break;
      passos.push(r); pai = nucleo(D, r.A, r.Z, r.estado);
    }
    caminhosOk.push({ nome: String(c.nome || `Caminho ${caminhosOk.length + 1}`).slice(0, 40), inicio: c.inicio, passos });
  }
  if (!caminhosOk.length) return { erro: "Nenhum caminho do arquivo começa num nuclídeo da base." };
  return { nome: String(o.nome || "Construção importada").slice(0, 60), caminhos: caminhosOk, ativo: 0 };
}
