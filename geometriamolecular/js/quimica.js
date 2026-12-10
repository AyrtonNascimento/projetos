/* =========================================================
   Missão Geometria Molecular · regras químicas (sem DOM)
   Contagem de elétrons, cargas formais, validação didática das estruturas
   montadas no Construtor, polaridade e identificação de moléculas conhecidas.
   ========================================================= */
import { classificar, direcoesIdeais, v } from "./vsepr.js";

/* Elementos aceitos no Construtor (grupos principais).
   V = elétrons de valência; en = eletronegatividade de Pauling; r = raio covalente (Å);
   papel: "terminal" | "central" | "ambos" */
export const EL = {
  H:  { z: 1,  nome: "Hidrogênio", V: 1, en: 2.20, per: 1, r: 0.31, cor: "#f4f6fb", papel: "terminal" },
  Be: { z: 4,  nome: "Berílio",    V: 2, en: 1.57, per: 2, r: 0.96, cor: "#9bd16b", papel: "central" },
  B:  { z: 5,  nome: "Boro",       V: 3, en: 2.04, per: 2, r: 0.84, cor: "#ffb59e", papel: "central" },
  C:  { z: 6,  nome: "Carbono",    V: 4, en: 2.55, per: 2, r: 0.76, cor: "#7d8796", papel: "ambos" },
  N:  { z: 7,  nome: "Nitrogênio", V: 5, en: 3.04, per: 2, r: 0.71, cor: "#4f7cff", papel: "ambos" },
  O:  { z: 8,  nome: "Oxigênio",   V: 6, en: 3.44, per: 2, r: 0.66, cor: "#ff4d4d", papel: "ambos" },
  F:  { z: 9,  nome: "Flúor",      V: 7, en: 3.98, per: 2, r: 0.57, cor: "#8ff0a4", papel: "terminal" },
  Al: { z: 13, nome: "Alumínio",   V: 3, en: 1.61, per: 3, r: 1.21, cor: "#c9b6b6", papel: "central" },
  Si: { z: 14, nome: "Silício",    V: 4, en: 1.90, per: 3, r: 1.11, cor: "#e8c48f", papel: "central" },
  P:  { z: 15, nome: "Fósforo",    V: 5, en: 2.19, per: 3, r: 1.07, cor: "#ff9a1f", papel: "central" },
  S:  { z: 16, nome: "Enxofre",    V: 6, en: 2.58, per: 3, r: 1.05, cor: "#ffe14d", papel: "ambos" },
  Cl: { z: 17, nome: "Cloro",      V: 7, en: 3.16, per: 3, r: 1.02, cor: "#2fd35b", papel: "ambos" },
  As: { z: 33, nome: "Arsênio",    V: 5, en: 2.18, per: 4, r: 1.19, cor: "#c58cf0", papel: "central" },
  Se: { z: 34, nome: "Selênio",    V: 6, en: 2.55, per: 4, r: 1.20, cor: "#ffae3b", papel: "central" },
  Br: { z: 35, nome: "Bromo",      V: 7, en: 2.96, per: 4, r: 1.20, cor: "#b0413e", papel: "ambos" },
  Kr: { z: 36, nome: "Criptônio",  V: 8, en: 3.00, per: 4, r: 1.16, cor: "#5ccfe6", papel: "central" },
  Sb: { z: 51, nome: "Antimônio",  V: 5, en: 2.05, per: 5, r: 1.39, cor: "#a37ad6", papel: "central" },
  Te: { z: 52, nome: "Telúrio",    V: 6, en: 2.10, per: 5, r: 1.38, cor: "#d4a26a", papel: "central" },
  I:  { z: 53, nome: "Iodo",       V: 7, en: 2.66, per: 5, r: 1.39, cor: "#a64dff", papel: "ambos" },
  Xe: { z: 54, nome: "Xenônio",    V: 8, en: 2.60, per: 5, r: 1.40, cor: "#3fc1d6", papel: "central" }
};
export const corElemento = s => (EL[s] && EL[s].cor) || "#d0d6e0";
export const raioCov = s => (EL[s] && EL[s].r) || 1.0;

/* Comprimento aproximado de ligação (soma de raios covalentes; ligações múltiplas são mais curtas). */
export function comprimento(a, b, ordem = 1){
  const f = ordem >= 3 ? 0.78 : ordem >= 2 ? 0.87 : ordem > 1 ? 0.93 : 1;
  return Math.round((raioCov(a) + raioCov(b)) * f * 1000) / 1000;
}

/* Pares isolados que completam o octeto de um átomo terminal (H: dueto). */
export function paresTerminal(simbolo, ordem){
  if (simbolo === "H") return 0;
  return Math.max(0, (8 - 2 * ordem) / 2);
}
export function cargaFormal(simbolo, pares, somaOrdens, radical = 0){
  return (EL[simbolo] ? EL[simbolo].V : 0) - (2 * pares + somaOrdens + radical);
}

/* ---------- análise de uma estrutura com UM átomo central ----------
   est = { central:"S", ligantes:[{el:"F", ordem:1}, ...], E:1, radical:0 }  */
export function analisar(est){
  const msgs = [];
  const add = (nivel, texto) => msgs.push({ nivel, texto });
  const c = est.central, L = est.ligantes || [], E = est.E || 0, rad = est.radical ? 1 : 0;
  const info = EL[c];
  if (!c) return { ok: false, msgs: [{ nivel: "info", texto: "Escolha um átomo central na tabela periódica." }] };
  if (!info) {
    add("erro", `${c} está fora do Construtor: o modelo VSEPR funciona bem para elementos representativos. Metais de transição têm elétrons d que não seguem estas regras simples.`);
    return { ok: false, msgs };
  }
  if (info.papel === "terminal") {
    add("erro", c === "H" ? "O hidrogênio faz apenas 1 ligação (fica com 2 elétrons), por isso nunca é átomo central."
                          : "O flúor faz apenas 1 ligação simples: ele aparece sempre como átomo ligado (terminal), nunca no centro.");
  }
  const n = L.length;
  const somaOrdens = L.reduce((s, l) => s + l.ordem, 0);
  let erroLig = false;
  L.forEach((l, i) => {
    const t = EL[l.el];
    if (!t) { add("erro", `O elemento ${l.el} não está disponível como ligante.`); erroLig = true; return; }
    if (t.papel === "central" && !["Kr", "Xe"].includes(l.el) && !["S", "C", "N", "O"].includes(l.el))
      add("aviso", `${l.el} ligado como átomo terminal é incomum. Normalmente ele é o átomo central.`);
    if ((l.el === "H" || l.el === "F") && l.ordem > 1) { add("erro", `${t.nome} faz somente ligação simples: troque a ligação ${i + 1} para simples.`); erroLig = true; }
    if (["Cl", "Br", "I"].includes(l.el) && l.ordem > 1) add("aviso", `${t.nome} como átomo terminal costuma fazer só ligação simples.`);
    if (["Kr", "Xe"].includes(l.el)) { add("erro", "Gases nobres não aparecem como átomos ligados nas moléculas estudadas aqui."); erroLig = true; }
    if (l.ordem > 3) { add("erro", "Ligações vão de simples a tripla."); erroLig = true; }
  });

  const eletronsCentral = 2 * somaOrdens + 2 * E + rad;
  const fcCentral = cargaFormal(c, E, somaOrdens, rad);
  const terminais = L.map(l => {
    const p = paresTerminal(l.el, l.ordem);
    return { el: l.el, ordem: l.ordem, pares: p, fc: cargaFormal(l.el, p, l.ordem) };
  });
  const carga = fcCentral + terminais.reduce((s, t) => s + t.fc, 0);

  // regras da camada de valência
  if (info.per === 2 && eletronsCentral > 8)
    add("erro", `${info.nome} está no 2º período: não expande a camada de valência. Ao redor dele há ${eletronsCentral} elétrons, mas o máximo é 8 (octeto).`);
  if (info.per >= 3 && eletronsCentral > 14)
    add("erro", `${eletronsCentral} elétrons em volta do átomo central é demais, mesmo com camada expandida.`);
  if (info.per >= 3 && eletronsCentral > 8 && eletronsCentral <= 14)
    add("info", `Camada de valência expandida: ${eletronsCentral} elétrons ao redor de ${c} (possível a partir do 3º período).`);
  if (eletronsCentral < 8 && n > 0 && !["Be", "B", "Al"].includes(c) && !rad)
    add("aviso", `Octeto incompleto: ${c} fica com ${eletronsCentral} elétrons. Confira se faltam pares isolados ou ligações múltiplas.`);
  if (["Be", "B", "Al"].includes(c) && eletronsCentral < 8 && n > 0)
    add("info", `${info.nome} é uma exceção conhecida: estável com menos de 8 elétrons (octeto incompleto).`);
  if (Math.abs(fcCentral) >= 2) add("aviso", `Carga formal ${fmtCarga(fcCentral)} no átomo central: estrutura pouco provável. Tente outra combinação de ligações e pares isolados.`);
  if (Math.abs(carga) > 3) add("aviso", `A espécie ficou com carga ${fmtCarga(carga)}: isso é muito incomum.`);

  const cls = n > 0 ? classificar(n, E + rad) : null;
  if (cls && !cls.ok) add("erro", cls.motivo);
  if (cls && cls.ok && cls.molecular.conhecido === false)
    add("aviso", `O modelo prevê a forma ${cls.molecular.nome.toLowerCase()} para ${cls.axe}, mas não há molécula conhecida com esse arranjo (Fig. 3.7).`);
  if (cls && cls.ok && cls.molecular.limite)
    add("aviso", "Limite do modelo VSEPR: com 7 regiões e um par isolado (ex.: XeF₆) a forma real é distorcida e o modelo não prevê bem os ângulos.");
  if (n === 0) add("info", "Adicione átomos ligados ao átomo central.");

  const erro = msgs.some(m => m.nivel === "erro") || erroLig;
  return {
    ok: !erro && n > 0, msgs, n, E, radical: rad, D: n + E + rad, somaOrdens, eletronsCentral, fcCentral, terminais, carga,
    classificacao: cls && cls.ok ? cls : null,
    formula: formulaDe(c, L.map(l => l.el), carga),
    polaridade: (cls && cls.ok) ? polaridade(est) : null
  };
}
export const fmtCarga = q => q === 0 ? "0" : (q > 0 ? "+" + q : "−" + Math.abs(q));

/* ---------- polaridade (simetria + diferença de eletronegatividade) ----------
   Uma ligação polar é um vetor; a molécula é apolar se a soma dos vetores se anula (seção 3.3).
   Os pares isolados também entram: se não ficam em posições simétricas, a molécula é polar. */
export function polaridade(est){
  const L = est.ligantes || [], E = (est.E || 0) + (est.radical ? 1 : 0);
  const { ligantes: dl, pares: dp } = direcoesIdeais(L.length, E);
  const elementos = [...new Set(L.map(l => l.el))];
  // simetria: cada tipo de "domínio" recebe um peso diferente; se a soma se anula, há cancelamento
  const peso = el => 1 + 0.137 * (elementos.indexOf(el) + 1);
  let soma = [0, 0, 0];
  L.forEach((l, i) => { soma = v.add(soma, v.mul(dl[i], peso(l.el))); });
  dp.forEach(d => { soma = v.add(soma, v.mul(d, 0.731)); });
  const simetrica = v.len(soma) < 1e-6;
  const ligacoes = L.map(l => {
    const d = Math.abs((EL[l.el]?.en || 0) - (EL[est.central]?.en || 0));
    return { el: l.el, delta: Math.round(d * 100) / 100, tipo: tipoLigacao(d) };
  });
  const todasApolares = ligacoes.every(l => l.delta < 0.05);
  let polar;
  if (simetrica) polar = false;
  else if (todasApolares && E === 0) polar = false;
  else polar = true;
  return { polar, simetrica, ligacoes, ligacoesPolares: ligacoes.some(l => l.delta >= 0.4) };
}
export function tipoLigacao(delta){
  if (delta < 0.05) return "apolar";
  if (delta < 0.4) return "pouco polar";
  if (delta < 1.7) return "polar";
  return "polar com forte caráter iônico";
}

/* Vetor momento de dipolo aproximado (qualitativo) a partir das ligações:
   aponta para o átomo mais eletronegativo, com tamanho Δχ. */
export function vetorDipoloLigacao(posCentral, elCentral, posLig, elLig){
  const d = (EL[elLig]?.en || 0) - (EL[elCentral]?.en || 0);
  return v.mul(v.norm(v.sub(posLig, posCentral)), d);
}

/* Fórmula como texto com índices em Unicode (ex.: "SF₄", "NO₃⁻"). */
export function formulaDe(central, ligantes, carga = 0){
  const cont = {};
  ligantes.forEach(e => cont[e] = (cont[e] || 0) + 1);
  const idx = k => k > 1 ? String(k).split("").map(d => "₀₁₂₃₄₅₆₇₈₉"[+d]).join("") : "";
  let partes;
  const info = EL[central];
  if (central === "C") { // sistema de Hill: C, depois H, depois o resto em ordem alfabética
    const nC = 1 + (cont.C || 0);
    partes = ["C" + idx(nC)];
    if (cont.H) partes.push("H" + idx(cont.H));
    Object.keys(cont).filter(e => e !== "H" && e !== "C").sort().forEach(e => partes.push(e + idx(cont[e])));
  } else if (cont.H && info && (info.V === 6 || info.V === 7) && Object.keys(cont).length === 1) {
    partes = ["H" + idx(cont.H), central];
  } else {
    partes = [central + (cont[central] ? idx(cont[central] + 1) : ""), ...Object.keys(cont).filter(e => e !== central).sort().map(e => e + idx(cont[e]))];
  }
  return partes.join("") + supCarga(carga);
}
export function supCarga(q){
  if (!q) return "";
  const sup = d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d];
  const n = Math.abs(q);
  return (n > 1 ? String(n).split("").map(sup).join("") : "") + (q > 0 ? "⁺" : "⁻");
}

/* Chave para reconhecer moléculas conhecidas: central + ligantes (ordenados) + pares isolados. */
export function chaveEstrutura(central, ligantes, E, radical = 0){
  return `${central}|${[...ligantes].sort().join(",")}|${E}|${radical ? 1 : 0}`;
}
