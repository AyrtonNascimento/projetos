/* =========================================================
   OxigenoDados 3D · química das rodadas (vem do RoletasLab 3D, com os grupos oxigenados dos dados 06 e 07)
   Monta a molécula que os dados e o jogador definem (cadeia de n carbonos, uma ligação simples, dupla
   ou tripla numa posição, até três radicais e o grupo oxigenado) e confere tudo com o motor do
   OrganiLab 3D (organica/js/estrutura.js e nomenclatura.js), que nunca chuta um nome: quando a IUPAC
   não dá uma resposta única, ele recusa e o jogo explica o motivo. O sal é conferido pelo ácido de origem.
   ========================================================= */
import { verificar, formula, contagem, preparar } from "../../../organica/js/estrutura.js";
import { funcoes } from "../funcoes.js";
import { nomear } from "../../../organica/js/nomenclatura.js";

export const PREFIXOS = ["", "met", "et", "prop", "but", "pent", "hex", "hept", "oct", "non", "dec", "undec", "dodec", "tridec", "tetradec", "pentadec", "hexadec", "heptadec", "octadec", "nonadec", "icos", "henicos", "docos"];
export const INFIXOS = {
  an: { nome: "an", ligacao: "simples", ordem: 1, simbolo: "—", classe: "alcano", sufixo: "ano" },
  en: { nome: "en", ligacao: "dupla", ordem: 2, simbolo: "=", classe: "alceno", sufixo: "eno" },
  in: { nome: "in", ligacao: "tripla", ordem: 3, simbolo: "≡", classe: "alcino", sufixo: "ino" }
};
/* Dados 06 e 07 (planificações F e G). tipo: "c" = o grupo entra num carbono escolhido; "meio" = num carbono do meio;
   "ponta" = o carbono do grupo é o C1 da cadeia (conta no prefixo); "ponte" = o oxigênio entra entre dois carbonos;
   "anel" = o –OH entra num anel benzênico (os 6 primeiros carbonos fecham o anel). */
export const FUNCOES_D = {
  alcool:  { nome: "Álcool", plural: "Álcoois", grupo: "–OH", tipo: "c", sufixo: "ol", texto: "o –OH (hidroxila) fica preso a um carbono da cadeia" },
  fenol:   { nome: "Fenol", plural: "Fenóis", grupo: "–OH no anel", tipo: "anel", sufixo: "fenol", texto: "o –OH fica preso direto a um anel benzênico: os 6 primeiros carbonos fecham o anel" },
  eter:    { nome: "Éter", plural: "Éteres", grupo: "–O–", tipo: "ponte", sufixo: "óxi + nome do maior grupo", texto: "o oxigênio fica entre dois carbonos e divide a cadeia em dois grupos" },
  aldeido: { nome: "Aldeído", plural: "Aldeídos", grupo: "–CHO", tipo: "ponta", ponta: true, sufixo: "al", texto: "o carbono do grupo faz C=O e tem um H: é o carbono 1 da cadeia" },
  cetona:  { nome: "Cetona", plural: "Cetonas", grupo: "C=O no meio", tipo: "meio", sufixo: "ona", texto: "o C=O (carbonila) fica num carbono do meio, entre dois carbonos" },
  acido:   { nome: "Ácido carboxílico", plural: "Ácidos carboxílicos", grupo: "–COOH", tipo: "ponta", ponta: true, sufixo: "oico", texto: "o carbono do grupo faz C=O e C–OH: é o carbono 1 da cadeia" },
  ester:   { nome: "Éster", plural: "Ésteres", grupo: "–COO–", tipo: "ponte", sufixo: "oato de …ila", texto: "o carbono da carbonila (C=O) se liga a um oxigênio, que liga o outro grupo" },
  sal:     { nome: "Sal de ácido carboxílico", plural: "Sais de ácido carboxílico", grupo: "–COO⁻ Na⁺", tipo: "ponta", ponta: true, sufixo: "oato de sódio", texto: "o carbono do grupo faz C=O e C–O⁻, e o Na⁺ fica ao lado (é um composto iônico): é o carbono 1" }
};
export const FUNCOES_R4 = FUNCOES_D;   // nome antigo, usado pelo desenho e pela rodada
const PONTA = f => f && FUNCOES_D[f].tipo === "ponta";
export const RAMO_NOME = ["", "metil", "etil", "propil", "butil", "pentil", "hexil", "heptil", "octil"];
const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const sub = n => String(n).split("").map(d => SUB[d]).join("");
export const formulaTexto = (c, h, o = 0, na = 0) => `C${c > 1 ? sub(c) : ""}H${h > 1 ? sub(h) : ""}${na ? "Na" : ""}${o ? "O" + (o > 1 ? sub(o) : "") : ""}`;

/* ---------- a molécula de uma rodada ----------
   cad = { n, lig: "an"|"en"|"in", pos (ligação entre os carbonos pos e pos+1, contando da esquerda),
           ramos: [{ pos, tam }], fn: null|chave de FUNCOES_D, fpos }
   fpos: carbono do grupo ("c", "meio"; 1 na "ponta"); na "ponte", a ligação p entre C(p) e C(p+1) onde entra o O
   (no éster, +p = C=O no carbono p, −p = C=O no carbono p+1); no "anel", o carbono do anel onde entra o
   resto da cadeia (2 = orto, 3 = meta, 4 = para; o –OH fica no C1).
   Átomos 0..n-1 são a cadeia que o jogador montou, da esquerda para a direita; os ramos vêm depois e,
   por último, os átomos do grupo (grupo guarda os índices, para o desenho). */
export function montar(cad) {
  const atomos = [], ligacoes = [], ramoDe = [], F = cad.fn ? FUNCOES_D[cad.fn] : null;
  const anel = F && F.tipo === "anel" && cad.n >= 6;
  for (let i = 0; i < cad.n; i++) { atomos.push({ el: "C" }); ramoDe.push(-1); }
  if (anel) {
    // benzeno: C1..C6 em anel com ligações alternadas; o resto da cadeia sai do carbono fpos do anel
    for (let i = 0; i < 6; i++) ligacoes.push({ a: i, b: (i + 1) % 6, ordem: i % 2 ? 1 : 2 });
    for (let i = 6; i < cad.n; i++) ligacoes.push({ a: i === 6 ? (cad.fpos || 2) - 1 : i - 1, b: i, ordem: 1 });
  } else for (let i = 1; i < cad.n; i++) ligacoes.push({ a: i - 1, b: i, ordem: 1 });
  if (cad.lig !== "an" && cad.n > 1) { const l = ligacoes.find(x => x.a === cad.pos - 1 && x.b === cad.pos); if (l) l.ordem = INFIXOS[cad.lig].ordem; }
  (cad.ramos || []).forEach((r, k) => {
    let ant = r.pos - 1;
    for (let j = 0; j < r.tam; j++) { atomos.push({ el: "C" }); ramoDe.push(k); ligacoes.push({ a: ant, b: atomos.length - 1, ordem: 1 }); ant = atomos.length - 1; }
  });
  const grupo = []; let quebrou = false;
  if (F) {
    const novo = (el, q) => { atomos.push(q ? { el, q } : { el }); ramoDe.push(-2); grupo.push(atomos.length - 1); return atomos.length - 1; };
    const liga = (a, b, ordem = 1) => ligacoes.push({ a, b, ordem });
    if (cad.fn === "alcool") liga(cad.fpos - 1, novo("O"));
    if (cad.fn === "fenol") liga(0, novo("O"));
    if (cad.fn === "cetona") liga(cad.fpos - 1, novo("O"), 2);
    if (cad.fn === "aldeido") liga(0, novo("O"), 2);
    if (cad.fn === "acido") { liga(0, novo("O"), 2); liga(0, novo("O")); }
    if (cad.fn === "sal") { liga(0, novo("O"), 2); liga(0, novo("O", -1)); novo("Na", 1); }
    if (F.tipo === "ponte") {
      const p = Math.abs(cad.fpos), k = ligacoes.findIndex(l => l.a === p - 1 && l.b === p);
      const [lg] = ligacoes.splice(k, 1), o = novo("O");
      liga(p - 1, o, 1); liga(o, p, 1);
      if (cad.fn === "ester") liga(cad.fpos > 0 ? p - 1 : p, novo("O"), 2);
      if (lg.ordem > 1) quebrou = true;   // a ligação dupla ou tripla caiu bem onde entra o oxigênio: não vale
    }
  }
  return { atomos, ligacoes, ramoDe, grupo, quebrou };
}
/* o sal sem o metal e com o O⁻ protonado: é o ácido de origem, que o motor sabe nomear */
export function acidoDoSal(m) {
  const fica = m.atomos.map((a, i) => a.el === "Na" ? -1 : i).filter(i => i >= 0), novoI = new Map(fica.map((i, k) => [i, k]));
  return { atomos: fica.map(i => { const a = { ...m.atomos[i] }; delete a.q; return a; }), ligacoes: m.ligacoes.filter(l => novoI.has(l.a) && novoI.has(l.b)).map(l => ({ ...l, a: novoI.get(l.a), b: novoI.get(l.b) })), ramoDe: m.ramoDe, grupo: m.grupo };
}
const paraMotor = m => m.atomos.some(a => a.el === "Na") ? acidoDoSal(m) : m;

/* hidrogênios de cada carbono (o que o jogador precisa completar) */
export const hidrogenios = m => { const h = preparar(paraMotor(m)).h; return m.atomos.map((a, i) => a.el === "Na" ? 0 : h[i] || 0); };
export function formulaDe(m) { const sal = m.atomos.some(a => a.el === "Na"), c = contagem(paraMotor(m)), h = (c.H || 0) - (sal ? 1 : 0); return { c: c.C || 0, h, o: c.O || 0, na: sal ? 1 : 0, texto: formulaTexto(c.C || 0, h, c.O || 0, sal ? 1 : 0) }; }
/* valência: true quando todos os átomos fecham (C com 4, O com 2 ou 1 no O⁻) */
export const valido = cad => { const m = montar(cad); return !m.quebrou && !verificar(paraMotor(m)).some(e => e.nivel === "erro"); };

/* onde o grupo pode entrar (fpos), conforme o tipo da função */
export function posGrupo(n, fn) {
  const F = FUNCOES_D[fn], seq = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);
  if (!F) return [0];
  if (F.tipo === "ponta") return [1];
  if (F.tipo === "c") return seq(1, n);
  if (F.tipo === "meio") return seq(2, n - 1);
  if (F.tipo === "anel") return n > 6 ? [2, 3, 4] : [1];
  if (fn === "eter") return seq(1, n - 1);
  return seq(1, n - 1).flatMap(p => [p, -p]);   // éster: C=O à esquerda (+p) ou à direita (−p) do oxigênio
}
export const textoPos = (fn, p) => {
  const F = FUNCOES_D[fn];
  if (!F || F.tipo === "ponta") return "C1";
  if (F.tipo === "anel") return { 2: "orto (C2)", 3: "meta (C3)", 4: "para (C4)", 1: "C1 do anel" }[p];
  if (fn === "eter") return `entre C${p} e C${p + 1}`;
  if (fn === "ester") { const q = Math.abs(p); return p > 0 ? `C${q}(=O)–O–C${q + 1}` : `C${q}–O–C${q + 1}(=O)`; }
  return `C${p}`;
};

/* ---------- o que pode ser construído ----------
   Devolve null quando dá, ou { motivo, dica } explicando por que a combinação sorteada não existe. */
export function impossivel(cad) {
  if (cad.lig !== "an" && cad.n < 2) return {
    motivo: `Uma ligação ${INFIXOS[cad.lig].ligacao} carbono–carbono precisa de pelo menos dois carbonos, e o dado sorteou só um (met).`,
    dica: "Com um carbono só existe o metano (CH₄), que tem apenas ligações simples C–H. Jogue de novo o dado 04 ou o da cadeia."
  };
  const F = cad.fn ? FUNCOES_D[cad.fn] : null;
  if (F && F.tipo === "anel" && cad.n < 6) return {
    motivo: `O fenol tem o –OH preso a um anel benzênico, e o anel já usa 6 carbonos. Com ${cad.n} carbono${cad.n > 1 ? "s" : ""} não há anel.`,
    dica: "Para um fenol, a cadeia precisa de 6 a 8 carbonos (dado 03). Jogue de novo o dado da função ou o da cadeia." };
  if (F && F.tipo === "anel" && cad.lig !== "an" && cad.n < 8) return {
    motivo: `O anel benzênico já tem as três ligações duplas alternadas dele. A ligação ${INFIXOS[cad.lig].ligacao} sorteada teria de ficar numa cadeia lateral de 2 carbonos, e com ${cad.n} carbonos ${cad.n === 6 ? "não sobra carbono fora do anel" : "sobra só um (o metil)"}.`,
    dica: "Com 8 carbonos dá: o anel e um grupo etenil (–CH=CH₂) ou etinil (–C≡CH). Jogue de novo o dado 04, o da cadeia ou o da função." };
  if (F && F.ponta && cad.lig !== "an" && cad.n < 3) return {
    motivo: `No ${F.nome.toLowerCase()}, o carbono 1 é o do grupo (${F.grupo}) e já faz ligações com o oxigênio: não sobra ligação para uma ${INFIXOS[cad.lig].ligacao} com o carbono 2. Com ${cad.n} carbono${cad.n > 1 ? "s" : ""}, a ligação ${INFIXOS[cad.lig].ligacao} não tem onde ficar.`,
    dica: "A ligação dupla ou tripla precisa ficar a partir do carbono 2 (entre C2 e C3): são necessários pelo menos 3 carbonos. Jogue de novo o dado 04 ou o da cadeia." };
  if (cad.fn === "alcool" && cad.lig === "in" && cad.n === 2) return {
    motivo: "Com 2 carbonos e uma ligação tripla, o –OH ficaria preso num carbono da tripla (HC≡C–OH, um “inol”). Essa molécula não fica de pé: ela se rearranja na hora.",
    dica: "Com 3 ou mais carbonos, o –OH pode ficar longe da tripla (prop-2-in-1-ol). Jogue de novo o dado da cadeia ou o dado 04." };
  if (F && F.tipo === "meio" && cad.n < 3) return {
    motivo: `Na cetona, o C=O fica num carbono do <b>meio</b>, entre dois carbonos. Com ${cad.n} carbono${cad.n > 1 ? "s" : ""} não há carbono no meio: o C=O na ponta é um aldeído.`,
    dica: "A cetona mais simples é a propanona (acetona), com 3 carbonos. Jogue de novo o dado da cadeia ou o da função." };
  if (cad.fn === "cetona" && cad.n === 3 && cad.lig !== "an") return {
    motivo: `Na cetona de 3 carbonos, o C=O fica no C2, e o C2 também seria um carbono da ligação ${INFIXOS[cad.lig].ligacao}. Ele passaria de 4 ligações.`,
    dica: "Com 4 carbonos já dá (but-3-en-2-ona). Jogue de novo o dado 04 ou o da cadeia." };
  if (F && F.tipo === "ponte" && cad.n < 2) return {
    motivo: `No ${F.nome.toLowerCase()}, o oxigênio fica <b>entre dois carbonos</b>. Com um carbono só não há como pôr o oxigênio no meio.`,
    dica: cad.fn === "ester" ? "O éster mais simples, o metanoato de metila (HCOOCH₃), já tem 2 carbonos. Jogue de novo o dado da cadeia." : "O éter mais simples, o metoximetano (CH₃–O–CH₃), já tem 2 carbonos. Jogue de novo o dado da cadeia." };
  if (F && F.tipo === "ponte" && cad.lig !== "an" && cad.n < 3) return {
    motivo: `Com 2 carbonos e o oxigênio entre eles, não sobra uma ligação carbono–carbono para ser ${INFIXOS[cad.lig].ligacao}.`,
    dica: "A ligação dupla ou tripla precisa de dois carbonos vizinhos fora do oxigênio. Jogue de novo o dado 04 ou o da cadeia." };
  if ((cad.ramos || []).length && cad.n < 3) return {
    motivo: `Uma cadeia de ${cad.n} carbono${cad.n > 1 ? "s" : ""} não tem carbono no meio para receber um ramo.`,
    dica: "Um ramo preso na ponta da cadeia não é ramificação: ele só deixa a cadeia mais comprida. Para ter um ramo, a cadeia precisa de pelo menos 3 carbonos."
  };
  if ((cad.ramos || []).length && !posicoesRamo(cad).length) return {
    motivo: "Nenhum carbono do meio da cadeia tem valência livre para receber um ramo.",
    dica: "Na ligação tripla, cada carbono já usa três das quatro ligações com o vizinho e a quarta com o outro lado da cadeia: não sobra lugar para um ramo."
  };
  return null;
}
/* posições possíveis da ligação dupla ou tripla (1 = entre C1 e C2) */
export function posicoesLigacao(n, lig) {
  if (lig === "an" || n < 2) return [];
  const out = [];
  for (let p = 1; p < n; p++) out.push(p);
  return out;
}
/* carbonos do meio que ainda têm valência livre para receber mais um ramo */
export function posicoesRamo(cad, ramosJa = []) {
  const out = [];
  for (let p = 2; p < cad.n; p++) {
    const m = montar({ ...cad, ramos: [...ramosJa, { pos: p, tam: 1 }] });
    if (!verificar(m).some(e => e.nivel === "erro")) out.push(p);
  }
  return out;
}

/* ---------- o nome certo ---------- */
export function nomeCerto(cad) {
  // regra da cadeia principal: IUPAC 2013 (decisão da coordenação, 27/12/2026): sempre a mais longa
  const m = montar(cad), sal = cad.fn === "sal", r0 = nomear(sal ? acidoDoSal(m) : m, { iupac: 2013 });
  let r = r0;
  if (sal && r0.ok) {   // o sal se nomeia pelo ácido de origem: ácido etanoico → etanoato de sódio
    const nome = String(r0.nome).replace(/^ácido\s+/, "").replace(/oico$/, "oato") + " de sódio";
    r = { ...r0, nome, passos: [...(r0.passos || []), `O sal vem do ácido ${r0.nome}: troca-se “ácido …ico” por “…ato” e junta-se “de sódio” (o cátion Na⁺).`] };
  }
  if (!r.ok) return { ok: false, motivo: r.motivo, divergencia: /edições da IUPAC/.test(r.motivo) };
  const principal = r.principal || [];
  const nPrincipal = principal.length;
  return { ok: true, nome: r.nome, passos: r.passos || [], principal, locantes: r.locantes || {}, nPrincipal, m, aceitos: variantes(r.nome, nPrincipal), foraDaCadeia: !!r.foraDaCadeia, funcoes: funcoes(m).filter(f => f.f) };
}

/* Formas aceitas para o mesmo composto:
   - a atual (IUPAC 1993/2013, locante logo antes da parte que indica): pent-2-eno, 2-metilpent-2-eno;
   - a tradicional, ainda muito usada em livros (locante antes do nome): 2-penteno, 2-metil-2-penteno;
   - sem o locante quando ele é desnecessário: propeno, propino, metilpropano, dimetilpropano. */
export function variantes(nome, nPrincipal) {
  const v = new Set([nome]);
  const t = nome.match(/^(.*?)(met|et|prop|but|pent|hex|hept|oct|non|dec|undec|dodec|tridec|tetradec|pentadec|hexadec|heptadec|octadec|nonadec|icos|henicos|docos)-(\d+(?:,\d+)*)-(di|tri)?(eno|ino)$/);
  if (t) {
    const [, pre, raiz, loc, mult = "", suf] = t, base = raiz + (mult ? "a" + mult : "") + suf;
    v.add(`${pre}${pre ? "-" : ""}${loc}-${base}`.replace(/--/g, "-"));
    if (loc === "1" && nPrincipal <= 3) v.add(pre + raiz + suf);
  }
  if (/^(2-metil)(propano|butano|prop-1-eno|propeno)$/.test(nome)) v.add(nome.replace(/^2-/, ""));
  if (nome === "2,2-dimetilpropano") v.add("dimetilpropano");
  if (nome === "prop-1-eno") v.add("propeno");
  if (nome === "prop-1-ino") v.add("propino");
  // funções oxigenadas: o locante antes do nome (2-propanol, 2-butanona), como em muitos livros
  const o = nome.match(/^(.*?)((?:met|et|prop|but|pent|hex|hept|oct|non|dec)an)-(\d+)-(ol|ona)$/);
  if (o && !/-(en|in)-|eno|ino/.test(o[1])) {
    const [, pre, raiz, loc, suf] = o;
    v.add(`${pre}${pre && !pre.endsWith("-") ? "-" : ""}${loc}-${raiz}${suf}`);
    if (suf === "ona" && nPrincipal <= 4 && !pre) v.add(raiz + suf);   // propanona, butanona: só há um lugar para o C=O
  }
  return [...v];
}

/* normaliza para comparar: minúsculas, sem espaços, sem hifens e sem travessões */
const limpar = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s\u2010-\u2015\-–—_]/g, "").replace(/[‘’'"]/g, "");
const digitos = s => (String(s).match(/\d+/g) || []).join(",");
const letras = s => limpar(s).replace(/[\d,]/g, "");
/* Confere a resposta do jogador com as formas aceitas.
   Devolve { certo, exato, numeracao, dica }: "exato" quando até os hifens estão certos. */
export function conferirNome(resposta, certo) {
  const r = String(resposta || "").trim();
  if (!r) return { certo: false, exato: false, numeracao: false, dica: "Escreva o nome." };
  const aceitos = certo.aceitos;
  const exato = aceitos.some(a => a === r.toLowerCase());
  const igual = aceitos.some(a => limpar(a) === limpar(r));
  if (igual) return { certo: true, exato, numeracao: true, dica: exato ? "" : `Está certo. Na escrita, use os hifens assim: ${certo.nome}.` };
  const mesmasLetras = aceitos.some(a => letras(a) === letras(r));
  if (mesmasLetras) return { certo: false, exato: false, numeracao: false, dica: certo.funcoes && certo.funcoes.length ? "As partes do nome estão certas, mas os números (a numeração) não. Comece a numerar pela ponta mais perto do grupo funcional: ele ganha o menor número; depois vêm a ligação múltipla e os ramos." : "As partes do nome estão certas, mas os números (a numeração) não. Comece a numerar pela ponta mais perto da ligação múltipla ou, se não houver, do primeiro ramo." };
  return { certo: false, exato: false, numeracao: digitos(r) === digitos(certo.nome), dica: certo.foraDaCadeia ? "Confira a cadeia principal: pela IUPAC 2013 ela é a mais longa, mesmo sem a ligação dupla ou tripla. Essa ligação fica num ramo (metilideno =CH₂, etilideno =CH–CH₃, etenil –CH=CH₂, etinil –C≡CH). Depois confira a numeração e a ordem alfabética dos ramos." : certo.funcoes && certo.funcoes.length ? "Confira a cadeia principal (a mais longa que contém o carbono do grupo), a numeração (o menor número vai para o grupo) e a terminação da função: ol (álcool), al (aldeído), ona (cetona), “ácido …oico” (ácido), “…oato de …ila” (éster), “…oato de sódio” (sal); no éter, o grupo menor vira “…óxi”." : "Confira a cadeia principal (a mais longa; se houver empate, a que tem mais ligações duplas ou triplas), o nome e a ordem alfabética dos ramos e o sufixo da ligação: an, en ou in + o." };
}
/* Confere a fórmula molecular dada como números de C e H */
export const conferirFormula = (c, h, certa) => Number(c) === certa.c && Number(h) === certa.h;

/* Fórmula condensada da cadeia montada (sem ramos): H₃C–CH=CH–CH₃ */
export function condensada(cad) {
  const m = montar({ ...cad, ramos: [] }), h = hidrogenios(m);
  const grupo = i => h[i] === 0 ? "C" : (i === 0 && cad.n > 1 ? `H${h[i] > 1 ? sub(h[i]) : ""}C` : `CH${h[i] > 1 ? sub(h[i]) : ""}`);
  let s = "";
  for (let i = 0; i < cad.n; i++) {
    if (i) s += cad.lig !== "an" && cad.pos === i ? INFIXOS[cad.lig].simbolo : "–";
    s += grupo(i);
  }
  return s;
}
/* Classe do hidrocarboneto (só cadeias abertas nesta fase) */
export const classe = cad => INFIXOS[cad.lig].classe;
/* Fórmula geral da classe */
export const FORMULA_GERAL = { alcano: "CₙH₂ₙ₊₂", alceno: "CₙH₂ₙ", alcino: "CₙH₂ₙ₋₂" };

/* ---------- montagens possíveis de uma combinação sorteada ----------
   comb = { n, lig, tams: [tamanho de cada ramo] }. Devolve as montagens { pos, ramos } que o motor
   consegue nomear com segurança (valência certa e sem divergência entre edições da IUPAC). */
/* fixo (opcional) prende parte da montagem: { pos, ramos: [posições já escolhidas], fpos } */
export function montagens(comb, limite = Infinity, fixo = {}) {
  if (comb.fn && impossivel({ n: comb.n, lig: comb.lig, pos: 1, ramos: [], fn: comb.fn, fpos: 1 })) return [];
  const out = [], tams = comb.tams || [], F = comb.fn ? FUNCOES_R4[comb.fn] : null;
  let ps = comb.lig === "an" ? [0] : F && F.tipo === "anel" ? [7] : posicoesLigacao(comb.n, comb.lig);
  if (F && F.ponta) ps = ps.filter(p => p !== 1);   // o C1 do grupo não faz dupla nem tripla com o C2
  if (fixo.pos != null) ps = ps.filter(p => p === fixo.pos);
  const fr = fixo.ramos || [], fps = fixo.fpos != null ? [fixo.fpos] : null;
  for (const pos of ps) {
    const base = { n: comb.n, lig: comb.lig, pos, ramos: [] };
    const fecha = ramos => {
      if (!F) { const r = nomeCerto({ ...base, ramos }); if (r.ok) out.push({ pos, ramos, fpos: 0 }); return; }
      for (const fpos of fps || posGrupo(comb.n, comb.fn)) {
        if (out.length >= limite) return;
        const cad = { ...base, ramos, fn: comb.fn, fpos };
        if (valido(cad) && nomeCerto(cad).ok) out.push({ pos, ramos, fpos });
      }
    };
    const rec = (ramos) => {
      if (out.length >= limite) return;
      if (ramos.length === tams.length) return fecha(ramos);
      const k = ramos.length, livres = posicoesRamo(base, ramos);
      for (const p of fr[k] != null ? livres.filter(x => x === fr[k]) : livres) { rec([...ramos, { pos: p, tam: tams[k] }]); if (out.length >= limite) return; }
    };
    if (tams.length && comb.n < 3) continue;
    rec([]);
  }
  return out;
}
/* por que a combinação não tem montagem: explica com o primeiro problema encontrado */
export function semMontagem(comb) {
  const imp = impossivel({ n: comb.n, lig: comb.lig, pos: 1, ramos: (comb.tams || []).map(t => ({ pos: 2, tam: t })) });
  if (imp && (comb.lig !== "an" && comb.n < 2 || (comb.tams || []).length && comb.n < 3)) return imp;
  if (comb.lig === "in" && (comb.tams || []).length) return {
    motivo: `Com ${comb.n} carbonos e uma ligação tripla, não há como prender ${comb.tams.length === 1 ? "o ramo" : "os dois ramos"} em um carbono do meio com valência livre${comb.tams.length > 1 ? "" : ""}, ou o nome resultante não é único.`,
    dica: "Nos carbonos da tripla sobra só uma ligação (ou nenhuma). Jogue de novo o dado 04 ou o da cadeia." };
  // o motor recusou todas as montagens: usa o motivo da primeira tentativa
  const pos = comb.lig === "an" ? 0 : 1, base = { n: comb.n, lig: comb.lig, pos, ramos: [] };
  const ps = posicoesRamo(base), r = ps.length ? nomeCerto({ ...base, ramos: comb.tams.map(t => ({ pos: ps[0], tam: t })) }) : null;
  if (r && /mais de 22|comprido/.test(r.motivo || "")) return { motivo: "Com ramos desse tamanho, a cadeia principal passaria de 22 carbonos, além do que o nome automático cobre com segurança.",
    dica: "Jogue de novo os dados do radical para sortear um radical menor." };
  return { motivo: "Com esse tamanho de ramo, nenhuma montagem tem um nome que o jogo saiba dar com segurança.",
    dica: "Jogue de novo os dados do radical." };
}
/* critérios do nome: separa a parte dos ramos (antes da raiz) para conferir as ramificações */
export function parteRamos(nome) {
  const m = String(nome).toLowerCase().match(/^(.*?)(met|et|prop|but|pent|hex|hept|oct|non|dec|undec|dodec|tridec|tetradec|pentadec|hexadec|heptadec|octadec|nonadec|icos|henicos|docos)(-\d+(?:,\d+)*-)?(an|en|in|dien)?o$/);
  return m ? m[1].replace(/[\d,\-\s]/g, "") : null;
}
