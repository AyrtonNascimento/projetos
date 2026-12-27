/* =========================================================
   Roletas dos Hidrocarbonetos · química das rodadas
   Monta a molécula que as roletas e o jogador definem (cadeia de n carbonos, uma ligação simples,
   dupla ou tripla numa posição e até dois ramos alquila) e confere tudo com o motor do OrganiLab 3D
   (organica/js/estrutura.js e nomenclatura.js), que nunca chuta um nome: quando a IUPAC não dá uma
   resposta única, ele recusa e o jogo explica o motivo.
   ========================================================= */
import { verificar, formula, contagem, preparar } from "../../organica/js/estrutura.js";
import { nomear } from "../../organica/js/nomenclatura.js";

export const PREFIXOS = ["", "met", "et", "prop", "but", "pent", "hex", "hept", "oct", "non", "dec", "undec", "dodec", "tridec", "tetradec", "pentadec", "hexadec", "heptadec", "octadec", "nonadec", "icos", "henicos", "docos"];
export const INFIXOS = {
  an: { nome: "an", ligacao: "simples", ordem: 1, simbolo: "—", classe: "alcano", sufixo: "ano" },
  en: { nome: "en", ligacao: "dupla", ordem: 2, simbolo: "=", classe: "alceno", sufixo: "eno" },
  in: { nome: "in", ligacao: "tripla", ordem: 3, simbolo: "≡", classe: "alcino", sufixo: "ino" }
};
export const RAMO_NOME = ["", "metil", "etil", "propil", "butil", "pentil", "hexil", "heptil", "octil"];
const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const sub = n => String(n).split("").map(d => SUB[d]).join("");
export const formulaTexto = (c, h) => `C${c > 1 ? sub(c) : ""}H${h > 1 ? sub(h) : ""}`;

/* ---------- a molécula de uma rodada ----------
   cad = { n, lig: "an"|"en"|"in", pos (ligação entre os carbonos pos e pos+1, contando da esquerda),
           ramos: [{ pos, tam }] }
   Átomos 0..n-1 são a cadeia que o jogador montou, da esquerda para a direita; os ramos vêm depois. */
export function montar(cad) {
  const atomos = [], ligacoes = [], ramoDe = [];
  for (let i = 0; i < cad.n; i++) { atomos.push({ el: "C" }); ramoDe.push(-1); if (i) ligacoes.push({ a: i - 1, b: i, ordem: 1 }); }
  if (cad.lig !== "an" && cad.n > 1) ligacoes[cad.pos - 1].ordem = INFIXOS[cad.lig].ordem;
  (cad.ramos || []).forEach((r, k) => {
    let ant = r.pos - 1;
    for (let j = 0; j < r.tam; j++) { atomos.push({ el: "C" }); ramoDe.push(k); ligacoes.push({ a: ant, b: atomos.length - 1, ordem: 1 }); ant = atomos.length - 1; }
  });
  return { atomos, ligacoes, ramoDe };
}

/* hidrogênios de cada carbono (o que o jogador precisa completar) */
export const hidrogenios = m => preparar(m).h;
export function formulaDe(m) { const c = contagem(m); return { c: c.C || 0, h: c.H || 0, texto: formula(m) }; }

/* ---------- o que pode ser construído ----------
   Devolve null quando dá, ou { motivo, dica } explicando por que a combinação sorteada não existe. */
export function impossivel(cad) {
  if (cad.lig !== "an" && cad.n < 2) return {
    motivo: `Uma ligação ${INFIXOS[cad.lig].ligacao} carbono–carbono precisa de pelo menos dois carbonos, e a roleta sorteou só um (met).`,
    dica: "Com um carbono só existe o metano (CH₄), que tem apenas ligações simples C–H. Gire de novo a roleta das ligações ou a dos carbonos."
  };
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
  const m = montar(cad), r = nomear(m, { iupac: 2013 });
  if (!r.ok) return { ok: false, motivo: r.motivo, divergencia: /edições da IUPAC/.test(r.motivo) };
  const principal = r.principal || [];
  const nPrincipal = principal.length;
  return { ok: true, nome: r.nome, passos: r.passos || [], principal, locantes: r.locantes || {}, nPrincipal, m, aceitos: variantes(r.nome, nPrincipal), foraDaCadeia: !!r.foraDaCadeia };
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
  return [...v];
}

/* normaliza para comparar: minúsculas, sem espaços, sem hifens e sem travessões */
const limpar = s => String(s || "").toLowerCase().normalize("NFC").replace(/[\s\u2010-\u2015\-–—_]/g, "").replace(/[‘’'"]/g, "");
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
  if (mesmasLetras) return { certo: false, exato: false, numeracao: false, dica: "As partes do nome estão certas, mas os números (a numeração) não. Comece a numerar pela ponta mais perto da ligação múltipla ou, se não houver, do primeiro ramo." };
  return { certo: false, exato: false, numeracao: digitos(r) === digitos(certo.nome), dica: certo.foraDaCadeia ? "Confira a cadeia principal: pela IUPAC 2013 ela é a mais longa, mesmo sem a ligação dupla ou tripla. Essa ligação fica num ramo (metilideno =CH₂, etilideno =CH–CH₃, etenil –CH=CH₂, etinil –C≡CH). Depois confira a numeração e a ordem alfabética dos ramos." : "Confira a cadeia principal (a mais longa; se houver empate, a que tem mais ligações duplas ou triplas), o nome e a ordem alfabética dos ramos e o sufixo da ligação: an, en ou in + o." };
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
export function montagens(comb, limite = Infinity) {
  const out = [], tams = comb.tams || [];
  const ps = comb.lig === "an" ? [0] : posicoesLigacao(comb.n, comb.lig);
  for (const pos of ps) {
    const base = { n: comb.n, lig: comb.lig, pos, ramos: [] };
    const rec = (ramos) => {
      if (out.length >= limite) return;
      if (ramos.length === tams.length) { const r = nomeCerto({ ...base, ramos }); if (r.ok) out.push({ pos, ramos }); return; }
      for (const p of posicoesRamo(base, ramos)) rec([...ramos, { pos: p, tam: tams[ramos.length] }]);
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
    dica: "Nos carbonos da tripla sobra só uma ligação (ou nenhuma). Gire de novo a roleta das ligações ou a dos carbonos." };
  // o motor recusou todas as montagens: usa o motivo da primeira tentativa
  const pos = comb.lig === "an" ? 0 : 1, base = { n: comb.n, lig: comb.lig, pos, ramos: [] };
  const ps = posicoesRamo(base), r = ps.length ? nomeCerto({ ...base, ramos: comb.tams.map(t => ({ pos: ps[0], tam: t })) }) : null;
  if (r && /mais de 22|comprido/.test(r.motivo || "")) return { motivo: "Com ramos desse tamanho, a cadeia principal passaria de 22 carbonos, além do que o nome automático cobre com segurança.",
    dica: "Gire de novo a roleta 01 para sortear um ramo menor." };
  return { motivo: "Com esse tamanho de ramo, nenhuma montagem tem um nome que o jogo saiba dar com segurança.",
    dica: "Gire de novo a roleta do tamanho do ramo." };
}
/* critérios do nome: separa a parte dos ramos (antes da raiz) para conferir as ramificações */
export function parteRamos(nome) {
  const m = String(nome).toLowerCase().match(/^(.*?)(met|et|prop|but|pent|hex|hept|oct|non|dec|undec|dodec|tridec|tetradec|pentadec|hexadec|heptadec|octadec|nonadec|icos|henicos|docos)(-\d+(?:,\d+)*-)?(an|en|in|dien)?o$/);
  return m ? m[1].replace(/[\d,\-\s]/g, "") : null;
}
