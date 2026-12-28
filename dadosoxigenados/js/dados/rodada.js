/* =========================================================
   OxigenoDados 3D · uma rodada dos sete dados (vem do RoletasLab 3D, com as regras do Capítulo 11)
   sorteio(): os dados na ordem das etapas do capítulo
              cadeia: dado 01 (indicador) → 1: dado 02 (1 a 4 C) · 2: dado 03 (5 a 8 C); depois o dado 04 (an, en, in)
              1ª etapa: só a cadeia
              2ª etapa: a cadeia + dado 05 (quantos radicais); para cada radical, dado 01 → 02 ou 03 (o tamanho)
              3ª etapa: a cadeia + dado 01 → 1: dado 06 (fenóis, aldeídos, ácidos, cetonas) · 2: dado 07 (álcool, ésteres, éteres, sais)
              A face "Escolha" deixa o jogador decidir. Combinações impossíveis viram explicação e novo lance.
   construcao(): o jogador decide onde ficam a ligação, os radicais e o grupo, conta os carbonos,
              escreve a fórmula molecular e o nome. avaliar() confere tudo com o motor do OrganiLab 3D
              (que nunca chuta: quando não sabe, recusa e a rodada não é oferecida).
   ========================================================= */
import { DADOS, criarDado, sortear } from "./dado.js";
import * as Q from "./quimica.js";
import { estruturaSVG, descrever } from "./desenho.js";

const $ = (s, el = document) => el.querySelector(s);
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const embaralhar = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = sortear(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sorteia = l => l[sortear(l.length)];
const F4 = Q.FUNCOES_D;

export const FALAS = {
  prefixo: n => `O dado deu <b>${n} carbono${n > 1 ? "s" : ""}</b>. Qual prefixo indica essa quantidade?`,
  indicador: "Jogue o dado 01, o indicador: se cair 1, o próximo é o dado 02 (1 a 4 carbonos); se cair 2, o dado 03 (5 a 8 carbonos).",
  infixo: "Agora o dado 04: o infixo conta que tipo de ligação existe entre os carbonos.",
  ramos: "O dado 05 diz quantos radicais entram. Para cada um, jogue de novo o dado 01 e depois o 02 ou o 03: eles dão o tamanho do radical.",
  funcao: "Jogue o dado 01 de novo: se cair 1, o próximo é o dado 06 (fenóis, aldeídos, ácidos, cetonas); se cair 2, o dado 07 (álcool, ésteres, éteres, sais).",
  posicao: "Você decide onde fica a ligação. Toque no espaço entre dois carbonos.",
  valencia: "Cada carbono faz quatro ligações. Conte as ligações com os vizinhos e complete com hidrogênios o que faltar.",
  ramoPos: "Escolha em que carbono o radical entra. Atenção: depois de prender os radicais, a cadeia mais longa pode mudar!",
  grupoPos: "Escolha onde o grupo entra. Depois conte os carbonos e dê o nome.",
  ponta: f => `No ${F4[f].nome.toLowerCase()}, ${F4[f].texto}. Na hora de contar, ele vale!`,
  principal: "Antes de dar o nome, procure a cadeia principal: a sequência mais longa de carbonos com o grupo.",
  certo: ["Isso! Contou os carbonos certinho.", "Muito bem! Nome e estrutura conferem.", "Certo! A IUPAC concorda com você."],
  quase: ["Quase! Leia a explicação e compare com a sua resposta.", "Esse ponto engana muita gente. Veja o porquê abaixo.", "Errar faz parte: a explicação mostra o caminho."]
};

/* pergunta de escolha única; devolve uma Promise com { certo, escolha } */
export function perguntar(el, texto, opcoes, certa, explicar) {
  return new Promise(res => {
    const box = document.createElement("fieldset"); box.className = "pergunta";
    box.innerHTML = `<legend>${texto}</legend><div class="opcoes">${opcoes.map((o, i) => `<button type="button" class="btn" data-i="${i}">${esc(o)}</button>`).join("")}</div><p class="retorno" aria-live="polite"></p>`;
    el.appendChild(box);
    box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i, certo = opcoes[i] === certa;
      box.querySelectorAll("button").forEach(x => { x.disabled = true; if (opcoes[+x.dataset.i] === certa) x.classList.add("certa"); });
      if (!certo) b.classList.add("errada");
      box.querySelector(".retorno").innerHTML = (certo ? "✅ Certo! " : `❌ A resposta é <b>${esc(certa)}</b>. `) + explicar;
      document.dispatchEvent(new CustomEvent("qo:resposta", { detail: certo }));
      res({ certo, escolha: opcoes[i] });
    }));
    box.querySelector("button").focus();
  });
}

/* explica por que não dá e espera a escolha do jogador; devolve o valor do botão escolhido */
export function impasse(el, cb, imp, botoes, titulo = "🔎 Caso de impossibilidade") {
  return new Promise(res => {
    cb.dizer(`Essa combinação não existe. ${imp.motivo}`);
    const box = document.createElement("div"); box.className = "aviso impasse";
    box.innerHTML = `<p><b>${titulo}:</b> ${imp.motivo}</p><p>${imp.dica}</p><div class="linha">${botoes.map(([v, t]) => `<button type="button" class="btn pri" data-v="${v}">${t}</button>`).join("")}</div>`;
    el.appendChild(box);
    box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { box.querySelectorAll("button").forEach(x => (x.disabled = true)); res(b.dataset.v); }));
    box.querySelector("button").focus();
  });
}

/* ================= SORTEIO ================= */
/* comb = { n, lig, tams: [], fn, acertos: { prefixo, infixo, ramos: [], funcao }, giros: [textos] } */
export function sorteio(el, { etapa = 1, cb, anunciar = () => {}, aoFim }) {
  const comb = { n: 0, lig: "", tams: [], fn: null, acertos: { prefixo: null, infixo: null, ramos: [], funcao: null }, giros: [] };
  el.innerHTML = `<div class="rodas dados-mesa"></div><div class="perguntas"></div>`;
  const rodas = $(".rodas", el), pergs = $(".perguntas", el);
  const dado = (D, rot) => {
    const d = document.createElement("div"); rodas.appendChild(d);
    const o = criarDado(d, D, { anunciar, rotuloBotao: rot, girar: true, aoSortear: s => d.dispatchEvent(new CustomEvent("dado:fim", { detail: s })) });
    d.scrollIntoView?.({ behavior: "auto", block: "nearest" });
    return o;
  };
  const fim = r => new Promise(res => r.el.addEventListener("dado:fim", e => res(e.detail), { once: true }));
  /* jogar de novo: mantém na mesa os dados que valem (manter = quantos), apaga as perguntas antigas */
  const refazer = (manter, ...zerar) => { while (rodas.children.length > manter) rodas.lastChild.remove(); pergs.innerHTML = ""; zerar.forEach(k => { comb.acertos[k] = k === "ramos" ? [] : null; }); };
  /* dado 01 e, conforme a face, o 02 ou o 03: devolve o número de carbonos */
  async function carbonos(quem) {
    const d1 = dado(DADOS.d01, `🎲 Jogar o dado 01${quem ? ` (${quem})` : ""}`);
    const s1 = await fim(d1); comb.giros.push(`Dado 01${quem ? ` (${quem})` : ""}: ${s1.r}`); d1.desabilitar(true);
    const D = s1.v === 1 ? DADOS.d02 : DADOS.d03;
    cb.dizer(`Caiu ${s1.v}: agora o ${D.titulo.toLowerCase()} (${D.nome.toLowerCase()}).`);
    const d = dado(D, `🎲 Jogar o ${D.titulo.toLowerCase()}`);
    const s = await fim(d); comb.giros.push(`${D.titulo}: ${s.escolhida ? `Escolha → ${s.r}` : s.r}`); d.desabilitar(true);
    return s.v;
  }
  async function cadeia() {
    rodas.innerHTML = ""; cb.dizer(FALAS.indicador);
    comb.n = await carbonos();
    if (comb.acertos.prefixo === null) {
      cb.dizer(FALAS.prefixo(comb.n));
      const ops = embaralhar([Q.PREFIXOS[comb.n], ...embaralhar(Q.PREFIXOS.slice(1, 9).filter(p => p !== Q.PREFIXOS[comb.n])).slice(0, 3)]);
      const r = await perguntar(pergs, `Qual é o prefixo de ${comb.n} carbono${comb.n > 1 ? "s" : ""}?`, ops, Q.PREFIXOS[comb.n], `O prefixo <b>${Q.PREFIXOS[comb.n]}</b> indica ${comb.n} carbono${comb.n > 1 ? "s" : ""}.`);
      comb.acertos.prefixo = r.certo;
    }
  }
  async function infixo() {
    const d4 = dado(DADOS.d04, "🎲 Jogar o dado 04"); cb.dizer(FALAS.infixo);
    const s = await fim(d4); comb.lig = s.v; comb.giros.push(`Dado 04: ${s.r}`); d4.desabilitar(true);
    if (comb.acertos.infixo === null) {
      const I = Q.INFIXOS[comb.lig];
      const r = await perguntar(pergs, `O infixo “${I.nome}” indica ligação:`, ["simples", "dupla", "tripla"], I.ligacao, `<b>${I.nome}</b> = ligação ${I.ligacao} (${I.simbolo}).`);
      comb.acertos.infixo = r.certo;
    }
  }
  async function ramos() {
    const d5 = dado(DADOS.d05, "🎲 Jogar o dado 05"); cb.dizer(FALAS.ramos);
    const s = await fim(d5); comb.giros.push(`Dado 05: ${s.r} radica${s.v > 1 ? "is" : "l"}`); d5.desabilitar(true);
    comb.tams = [];
    for (let k = 0; k < s.v; k++) {
      cb.dizer(`Radical ${k + 1} de ${s.v}: jogue o dado 01 e depois o 02 ou o 03 para saber quantos carbonos ele tem.`);
      const t = await carbonos(`radical ${k + 1}`); comb.tams.push(t);
      const nomeR = Q.RAMO_NOME[t];
      const ops = embaralhar([nomeR, ...embaralhar(Q.RAMO_NOME.slice(1).filter(x => x !== nomeR)).slice(0, 3)]);
      const p = await perguntar(pergs, `Um radical de ${t} carbono${t > 1 ? "s" : ""} chama-se:`, ops, nomeR, `Radical = prefixo + <b>il</b>: ${Q.PREFIXOS[t]} + il = <b>${nomeR}</b>.`);
      comb.acertos.ramos[k] = p.certo;
    }
  }
  async function funcao() {
    cb.dizer(FALAS.funcao);
    const d1 = dado(DADOS.d01, "🎲 Jogar o dado 01 (função)");
    const s1 = await fim(d1); comb.giros.push(`Dado 01 (função): ${s1.r}`); d1.desabilitar(true);
    const D = s1.v === 1 ? DADOS.d06 : DADOS.d07;
    cb.dizer(`Caiu ${s1.v}: agora o ${D.titulo.toLowerCase()}.`);
    const d = dado(D, `🎲 Jogar o ${D.titulo.toLowerCase()}`);
    const s = await fim(d); comb.fn = s.v; comb.giros.push(`${D.titulo}: ${s.escolhida ? `Escolha → ${s.r}` : s.r}`); d.desabilitar(true);
    if (comb.acertos.funcao === null) {
      const F = F4[comb.fn], ops = embaralhar([F.grupo, ...embaralhar(Object.values(F4).map(x => x.grupo).filter(g => g !== F.grupo)).slice(0, 3)]);
      const DE = { alcool: "dos álcoois", fenol: "dos fenóis", eter: "dos éteres", aldeido: "dos aldeídos", cetona: "das cetonas", acido: "dos ácidos carboxílicos", ester: "dos ésteres", sal: "dos sais de ácido carboxílico" };
      const r = await perguntar(pergs, `Qual é o grupo funcional ${DE[comb.fn]}?`, ops, F.grupo, `${F.plural}: <b>${F.grupo}</b>. ${F.ponta ? "O carbono do grupo faz parte da cadeia e conta no prefixo." : F.tipo === "ponte" ? "O oxigênio fica entre dois carbonos." : F.tipo === "anel" ? "O –OH fica preso direto ao anel benzênico." : "O grupo fica preso a um carbono da cadeia."}`);
      comb.acertos.funcao = r.certo;
    }
  }

  (async () => {
    for (;;) {
      if (!comb.n) await cadeia();
      if (etapa === 2 && comb.n < 3) {
        await impasse(pergs, cb, { motivo: `Na 2ª etapa a cadeia recebe radicais, e um radical precisa de um carbono no meio da cadeia. Com ${comb.n} carbono${comb.n > 1 ? "s" : ""} não há carbono no meio.`, dica: "A cadeia precisa de pelo menos 3 carbonos. Jogue de novo os dados da cadeia." }, [["r1", "🎲 Jogar de novo a cadeia"]]);
        comb.n = 0; refazer(0, "prefixo"); continue;
      }
      if (!comb.lig) await infixo();
      if (comb.lig !== "an" && comb.n < 2) {
        const imp = Q.impossivel({ n: comb.n, lig: comb.lig, pos: 1, ramos: [] });
        const v = await impasse(pergs, cb, imp, [["r4", "🎲 Jogar de novo o dado 04"], ["r1", "🎲 Jogar tudo de novo"]]);
        if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo"); } else { comb.lig = ""; refazer(2, "infixo"); }
        continue;
      }
      if (etapa === 2 && comb.n === 3 && comb.lig === "in") {
        await impasse(pergs, cb, { motivo: "No propino (HC≡C–CH₃), o carbono do meio já faz quatro ligações (três da tripla e uma simples): não sobra lugar para radical.", dica: "Jogue de novo só o dado 04." }, [["r4", "🎲 Jogar de novo o dado 04"]]);
        comb.lig = ""; refazer(2, "infixo"); continue;
      }
      if (etapa === 2) {
        await ramos();
        if (!Q.montagens(comb, 1).length) {
          const v = await impasse(pergs, cb, Q.semMontagem(comb), [["ramo", "🎲 Jogar de novo os radicais"], ["r4", "🎲 Jogar de novo o dado 04"], ["r1", "🎲 Jogar tudo de novo"]]);
          comb.tams = [];
          if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo", "ramos"); } else if (v === "r4") { comb.lig = ""; refazer(2, "infixo", "ramos"); } else refazer(3, "ramos");
          continue;
        }
      }
      if (etapa === 3) {
        if (!comb.fn) await funcao();
        const imp = Q.impossivel({ n: comb.n, lig: comb.lig, pos: 1, ramos: [], fn: comb.fn, fpos: 1 });
        if (imp || !Q.montagens(comb, 1).length) {
          const v = await impasse(pergs, cb, imp || { motivo: "Nenhuma montagem dessa combinação tem um nome que o jogo saiba dar com segurança.", dica: "Jogue de novo um dos dados." },
            [["fn", "🎲 Jogar de novo os dados da função"], ["r4", "🎲 Jogar de novo o dado 04"], ["r1", "🎲 Jogar tudo de novo"]]);
          comb.fn = null;
          if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo", "funcao"); } else if (v === "r4") { comb.lig = ""; refazer(2, "infixo", "funcao"); } else refazer(3, "funcao");
          continue;
        }
      }
      break;
    }
    cb.dizer(etapa === 1 ? `Lance feito: ${comb.n} carbono${comb.n > 1 ? "s" : ""} e ligação ${Q.INFIXOS[comb.lig].ligacao}. Agora construa a cadeia.`
      : etapa === 2 ? `Lance feito: cadeia de ${comb.n} carbonos, ligação ${Q.INFIXOS[comb.lig].ligacao} e ${comb.tams.length} radica${comb.tams.length > 1 ? "is" : "l"} (${comb.tams.map(t => Q.RAMO_NOME[t]).join(", ")}).`
      : `Lance feito: ${comb.n} carbono${comb.n > 1 ? "s" : ""}, ligação ${Q.INFIXOS[comb.lig].ligacao} e ${F4[comb.fn].nome.toLowerCase()} (${F4[comb.fn].grupo}).`);
    aoFim(comb);
  })();
  return comb;
}

export const resumoComb = (comb, etapa) => `${comb.n}C · ${Q.PREFIXOS[comb.n]} · ${comb.lig} (${Q.INFIXOS[comb.lig].ligacao})${comb.tams.length ? ` · ${comb.tams.length} radica${comb.tams.length > 1 ? "is" : "l"}: ${comb.tams.map(t => `${t}C`).join(" e ")}` : ""}${comb.fn ? ` · ${F4[comb.fn].nome} (${F4[comb.fn].grupo})` : ""}`;

/* ================= CONSTRUÇÃO ================= */
const anel = comb => comb.fn && F4[comb.fn].tipo === "anel";
export const novaResp = comb => { const ps = Q.posGrupo(comb.n, comb.fn); return { pos: comb.lig === "an" ? 0 : anel(comb) ? 7 : null, ramos: comb.tams.map(() => null), fpos: comb.fn ? (ps.length === 1 ? ps[0] : null) : 0, h: Array(comb.n).fill(""), c: "", hh: "", oo: "", na: "", nome: "", nPrincipal: "", just: "" }; };
export function cadDe(comb, resp) {
  if (comb.lig !== "an" && !resp.pos) return null;
  if (resp.ramos.some(p => !p)) return null;
  if (comb.fn && !resp.fpos) return null;
  return { n: comb.n, lig: comb.lig, pos: resp.pos || 0, ramos: comb.tams.map((t, k) => ({ pos: resp.ramos[k], tam: t })), fn: comb.fn, fpos: resp.fpos || 0 };
}

/* Casos de validação: a valência fecha e a IUPAC dá o nome, mas a química real pede um aviso */
export function validacao(cad) {
  const out = [], ligC = cad.lig !== "an" && cad.pos ? [cad.pos, cad.pos + 1] : [];
  if (cad.fn === "alcool" && ligC.includes(cad.fpos)) out.push(`O –OH ficou num carbono da ligação ${Q.INFIXOS[cad.lig].ligacao}. O nome segue a IUPAC, mas um álcool assim (${cad.lig === "en" ? "enol" : "inol"}) é instável: o H do –OH migra para o carbono vizinho e ele vira ${cad.fpos === 1 || cad.fpos === cad.n ? "um aldeído" : "uma cetona"} (tautomeria). Na prática, prenda o –OH longe da ligação múltipla.`);
  if (cad.fn === "sal") out.push("O sal é um composto <b>iônico</b>: o Na⁺ não faz ligação com o O⁻, ele fica ao lado, preso pela atração das cargas. Por isso o desenho mostra os dois separados.");
  if (cad.fn === "aldeido" && cad.n === 1) out.push("O metanal é o <b>formaldeído</b>: existe, é tóxico e, dissolvido em água, é o formol.");
  return out;
}

export function construcao(el, comb, { etapa = 1, cb, anunciar = () => {}, resp = novaResp(comb), aoMudar = () => {}, bloqueado = false, fixo = false }) {
  const I = Q.INFIXOS[comb.lig], F = comb.fn ? F4[comb.fn] : null, ehAnel = anel(comb), PG = Q.posGrupo(comb.n, comb.fn);
  const mudou = () => aoMudar(resp);
  // só pergunta ao motor se ainda existe uma montagem certa com o que já foi escolhido (e guarda a resposta)
  const conta = etapa >= 2 || comb.fn, memo = new Map();
  const existe = fixo => { const k = JSON.stringify(fixo); if (!memo.has(k)) memo.set(k, Q.montagens(comb, 1, fixo).length > 0); return memo.get(k); };
  const posLigOk = p => !conta || existe({ pos: p });
  const posRamoOk = (k, p) => existe({ pos: resp.pos || 0, ramos: [...resp.ramos.slice(0, k), p] });
  const posGrupoOk = p => existe({ pos: resp.pos || 0, ramos: resp.ramos, fpos: p });
  const campoN = (rot, campo, max) => `<label>${rot} <input type="number" inputmode="numeric" min="0" max="${max}" data-campo="${campo}" value="${esc(resp[campo])}" aria-label="Número de átomos de ${rot}" ${bloqueado ? "disabled" : ""}></label>`;
  function desenhar() {
    const cad = cadDe(comb, resp);
    let cadeia = "";
    if (F && F.ponta) cadeia += `<span class="grp-p" title="${esc(F.nome)}">${{ aldeido: "H(O=)", acido: "HO(O=)", sal: "Na⁺ ⁻O(O=)" }[comb.fn]}</span>`;
    for (let i = 1; i <= comb.n; i++) {
      if (i > 1) {
        const p = i - 1, esc_ = resp.pos === p;
        cadeia += comb.lig === "an" ? `<span class="lig-fixa" aria-hidden="true">—</span>`
          : `<button type="button" class="lig${esc_ ? " escolhida" : ""}" data-pos="${p}" aria-pressed="${esc_}" aria-label="Ligação entre os carbonos ${p} e ${i}${esc_ ? `: ligação ${I.ligacao}` : ": simples"}" ${bloqueado || fixo || ehAnel || !posLigOk(p) ? "disabled" : ""}>${esc_ ? I.simbolo : "—"}</button>`;
      }
      const ehGrupo = F && F.ponta && i === 1 || ehAnel && i <= 6;
      cadeia += `<span class="carb${ehGrupo ? " cg" : ""}"><b>C</b><small>${i}</small>${etapa === 1 && !comb.fn ? `<label class="hsel"><span class="sr">Hidrogênios do carbono ${i}</span><select data-h="${i - 1}" ${bloqueado ? "disabled" : ""}><option value="">H?</option>${[0, 1, 2, 3, 4].map(v => `<option value="${v}" ${String(resp.h[i - 1]) === String(v) ? "selected" : ""}>${v === 0 ? "sem H" : "H" + (v > 1 ? Q.sub(v) : "")}</option>`).join("")}</select></label>` : ""}</span>`;
    }
    let ramosHTML = "";
    if (comb.tams.length) ramosHTML = comb.tams.map((t, k) => {
      const antesOk = resp.ramos.slice(0, k).every(Boolean);
      const livres = comb.lig !== "an" && !resp.pos || !antesOk ? [] : Array.from({ length: comb.n - 2 }, (_, j) => j + 2).filter(p => posRamoOk(k, p));
      return `<fieldset class="ramo"><legend>Radical ${k + 1}: ${t} carbono${t > 1 ? "s" : ""} (${Q.RAMO_NOME[t]}). Em que carbono ele entra?</legend><div class="opcoes">${
        comb.lig !== "an" && !resp.pos ? `<small>Primeiro escolha onde fica a ligação ${I.ligacao}.</small>` :
        !antesOk ? `<small>Primeiro prenda o radical ${k}.</small>` : Array.from({ length: comb.n - 2 }, (_, j) => j + 2).map(p => `<button type="button" class="btn peq" data-ramo="${k}" data-p="${p}" aria-pressed="${resp.ramos[k] === p}" ${!livres.includes(p) && resp.ramos[k] !== p || bloqueado || fixo ? "disabled" : ""}>C${p}</button>`).join("")}</div></fieldset>`;
    }).join("");
    let grupoHTML = "";
    if (F && PG.length > 1) {
      const antes = (comb.lig === "an" || resp.pos) && resp.ramos.every(Boolean);
      const leg = { c: `Grupo ${F.grupo}: em que carbono ele entra?`, meio: "Carbonila (C=O): em que carbono do meio ela fica?", anel: "O –OH está no C1 do anel. Em que posição fica a cadeia lateral?", ponte: comb.fn === "eter" ? "Oxigênio do éter: entre quais carbonos ele entra?" : "Grupo –COO– do éster: entre quais carbonos entra o oxigênio, e de que lado fica o C=O?" }[F.tipo];
      grupoHTML = `<fieldset class="ramo grupo-f"><legend>${esc(leg)}</legend><div class="opcoes">${!antes ? `<small>Primeiro escolha a ligação${comb.tams.length ? " e os radicais" : ""}.</small>` :
        PG.map(p => `<button type="button" class="btn peq" data-fpos="${p}" aria-pressed="${resp.fpos === p}" ${!posGrupoOk(p) && resp.fpos !== p || bloqueado ? "disabled" : ""}>${esc(Q.textoPos(comb.fn, p))}</button>`).join("")}</div></fieldset>`;
    }
    let previa = "";
    if (cad && (etapa >= 2 || comb.fn)) {
      const nc = Q.nomeCerto(cad);
      previa = `<figure class="previa">${estruturaSVG(cad, { titulo: "A estrutura que você montou" })}<figcaption class="sr">${descrever(cad)}</figcaption></figure>`;
      if (!nc.ok) previa += `<p class="aviso erro">🔎 ${esc(nc.motivo)}</p>`;
      validacao(cad).forEach(v => { previa += `<p class="aviso valid">🧪 <b>Caso de validação:</b> ${v}</p>`; });
    }
    let n = 1; const passo = t => `<p class="passo">${n++}. ${t}</p>`;
    el.innerHTML = `
      ${ehAnel ? `<p class="aviso grp">🧪 Fenol: os carbonos C1 a C6 fecham o anel benzênico (com as três ligações duplas alternadas), e o –OH fica no C1.${comb.n > 6 ? ` Os carbonos ${comb.n > 7 ? "C7 e C8 formam" : "C7 forma"} a cadeia lateral${comb.lig !== "an" ? `, com a ligação ${I.ligacao} entre C7 e C8` : ""}.` : ""}</p>`
        : comb.lig !== "an" ? passo(`Toque no espaço entre dois carbonos para pôr a ligação <b>${I.ligacao} (${I.simbolo})</b>. Os carbonos estão numerados da esquerda; a numeração do nome você decide depois.`) : passo("A cadeia tem só ligações simples (an).")}
      ${F && F.ponta ? `<p class="aviso grp">🧪 ${esc(F.nome)} (${esc(F.grupo)}): ${esc(F.texto)}. Por isso a cadeia começa nele (C1).</p>` : ""}
      ${F && F.tipo === "ponte" ? `<p class="aviso grp">🧪 ${esc(F.nome)} (${esc(F.grupo)}): ${esc(F.texto)}. Os ${comb.n} carbonos sorteados ficam divididos em dois grupos, um de cada lado do oxigênio.</p>` : ""}
      <div class="cadeia" role="group" aria-label="Cadeia de ${comb.n} carbonos">${cadeia}</div>
      ${etapa === 1 && !comb.fn ? passo("Complete as valências: escolha quantos hidrogênios cada carbono tem. <small>(Cada carbono faz 4 ligações.)</small>") : ""}
      ${comb.tams.length ? passo("Prenda os radicais. <small>Os carbonos apagados não têm valência livre ou levariam a um nome que não é único.</small>") + ramosHTML : ""}
      ${grupoHTML ? passo(`Prenda o grupo ${esc(F.grupo)}.`) + grupoHTML : ""}
      ${previa}
      ${etapa >= 2 || comb.fn ? `<label class="campo curto">${n++}. ${perguntaPrincipal(comb)} <input type="number" inputmode="numeric" min="1" max="20" data-campo="nPrincipal" value="${esc(resp.nPrincipal)}" ${bloqueado ? "disabled" : ""}></label>` : ""}
      <div class="linha formula-in"><span class="passo">${n++}. Fórmula molecular:</span>${campoN("C", "c", 40)}${campoN("H", "hh", 90)}${comb.fn ? campoN("O", "oo", 4) : ""}${comb.fn === "sal" ? campoN("Na", "na", 2) : ""}</div>
      <label class="campo">${n++}. Nome (IUPAC) <input type="text" data-campo="nome" value="${esc(resp.nome)}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${comb.fn ? "ex.: propan-2-ol" : "ex.: but-2-eno"}" ${bloqueado ? "disabled" : ""}></label>
      <label class="campo">${n++}. Justificativa (opcional): por que esse nome e essa numeração? <textarea data-campo="just" rows="2" ${bloqueado ? "disabled" : ""}>${esc(resp.just)}</textarea></label>`;
    el.querySelectorAll("button.lig").forEach(b => b.addEventListener("click", () => { resp.pos = +b.dataset.pos; resp.ramos = resp.ramos.map(() => null); if (F && PG.length > 1) resp.fpos = null; mudou(); desenhar(); el.querySelector(`button.lig[data-pos="${resp.pos}"]`)?.focus(); anunciar(`Ligação ${I.ligacao} entre os carbonos ${resp.pos} e ${resp.pos + 1}.`); }));
    el.querySelectorAll("[data-ramo]").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.ramo; resp.ramos[k] = +b.dataset.p;
      for (let j = k + 1; j < resp.ramos.length; j++) resp.ramos[j] = null;
      if (F && PG.length > 1) resp.fpos = null;
      mudou(); desenhar(); el.querySelector(`[data-ramo="${k}"][data-p="${b.dataset.p}"]`)?.focus();
      if (cadDe(comb, resp)) cb.dizer(FALAS.principal);
    }));
    el.querySelectorAll("[data-fpos]").forEach(b => b.addEventListener("click", () => { resp.fpos = +b.dataset.fpos; mudou(); desenhar(); el.querySelector(`[data-fpos="${resp.fpos}"]`)?.focus(); anunciar(`${F.nome}: ${Q.textoPos(comb.fn, resp.fpos)}.`); cb.dizer(FALAS.principal); }));
    el.querySelectorAll("select[data-h]").forEach(s => s.addEventListener("change", () => { resp.h[+s.dataset.h] = s.value; mudou(); }));
    el.querySelectorAll("[data-campo]").forEach(i => i.addEventListener("input", () => { resp[i.dataset.campo] = i.value; mudou(); }));
  }
  desenhar();
  if (!bloqueado) cb.dizer(F && F.ponta ? FALAS.ponta(comb.fn) : comb.lig !== "an" && !ehAnel ? FALAS.posicao : F ? FALAS.grupoPos : etapa === 1 ? FALAS.valencia : FALAS.ramoPos);
  return { resp, desenhar };
}

/* a pergunta da contagem muda com a função: no éter e no éster o oxigênio divide a molécula */
export function perguntaPrincipal(comb) {
  const F = comb.fn ? F4[comb.fn] : null;
  if (!F) return "Quantos carbonos tem a cadeia principal?";
  if (F.tipo === "anel") return "Quantos carbonos tem o anel benzênico?";
  if (comb.fn === "eter") return "Quantos carbonos tem o grupo maior (o que dá a parte final do nome, “…ano”)?";
  if (comb.fn === "ester") return "Quantos carbonos tem a parte que vem do ácido (a que tem o C=O)?";
  return `Quantos carbonos tem a cadeia principal?${F.ponta ? " <small>(o carbono do grupo conta?)</small>" : ""}`;
}

/* ================= AVALIAÇÃO ================= */
const PESOS = {
  1: { prefixo: 10, infixo: 10, construcao: 25, numeracao: 10, nome: 25, formula: 15, just: 5 },
  2: { prefixo: 10, infixo: 10, principal: 20, ramos: 15, numeracao: 10, nome: 20, formula: 10, just: 5 },
  3: { prefixo: 10, infixo: 10, funcao: 15, principal: 15, numeracao: 10, nome: 20, formula: 15, just: 5 }
};
export function avaliar(comb, resp, etapa) {
  const cad = cadDe(comb, resp);
  if (!cad) return { pronta: false, falta: comb.lig !== "an" && !resp.pos ? "Escolha onde fica a ligação dupla ou tripla." : resp.ramos.some(p => !p) ? "Prenda todos os radicais." : "Escolha onde fica o grupo funcional." };
  const certo = Q.nomeCerto(cad);
  if (!certo.ok) return { pronta: false, falta: certo.motivo };
  const P = { ...PESOS[etapa] }, crit = [], fm = Q.formulaDe(certo.m);
  if (comb.acertos.prefixo === undefined) { P.nome += P.prefixo; P.prefixo = 0; }
  if (comb.acertos.infixo === undefined) { P.nome += P.infixo; P.infixo = 0; }
  if (P.funcao && comb.acertos.funcao === undefined) { P.principal += P.funcao; P.funcao = 0; }
  const temLoc = /\d/.test(certo.nome);
  if (!temLoc) { P.nome += P.numeracao; P.numeracao = 0; }
  const add = (id, nome, ok, txt, parcial) => { const pts = parcial != null ? Math.round(P[id] * parcial) : ok ? P[id] : 0; if (P[id]) crit.push({ id, nome, ok, pts, max: P[id], txt }); };
  add("prefixo", "Prefixo", !!comb.acertos.prefixo, `${comb.n} carbono${comb.n > 1 ? "s" : ""} → ${Q.PREFIXOS[comb.n]}.`);
  add("infixo", "Infixo", !!comb.acertos.infixo, `${comb.lig} → ligação ${Q.INFIXOS[comb.lig].ligacao}.`);
  if (P.funcao) add("funcao", "Grupo funcional", !!comb.acertos.funcao, `${F4[comb.fn].plural}: ${F4[comb.fn].grupo}.`);
  if (P.construcao) {
    const hReal = Q.hidrogenios(certo.m), erradosH = hReal.slice(0, comb.n).map((h, i) => String(resp.h[i]) === String(h) ? null : i + 1).filter(Boolean);
    add("construcao", "Construção da cadeia (valências)", !erradosH.length, erradosH.length ? `Confira o${erradosH.length > 1 ? "s" : ""} carbono${erradosH.length > 1 ? "s" : ""} ${erradosH.join(", ")}: cada carbono faz 4 ligações (uma dupla conta 2, uma tripla conta 3).` : "Todas as valências completas: cada carbono com 4 ligações.");
  }
  if (P.principal) {
    const okP = Number(resp.nPrincipal) === certo.nPrincipal, F = comb.fn && F4[comb.fn];
    const expl = !F ? " Ela é a sequência mais longa de carbonos, que pode passar pelos radicais." : F.ponta ? ` No ${F.nome.toLowerCase()}, o carbono do ${F.grupo} é o C1 e entra na conta.` : F.tipo === "anel" ? " No fenol, o nome vem do anel: 6 carbonos." : comb.fn === "eter" ? " No éter, o grupo maior dá o nome (…ano) e o menor vira o prefixo …óxi." : comb.fn === "ester" ? " No éster, a parte do ácido (a do C=O) dá o “…oato”; a outra vira “de …ila”." : " Ela é a sequência mais longa de carbonos que contém o carbono do grupo.";
    add("principal", comb.fn === "eter" ? "Carbonos do grupo maior" : comb.fn === "ester" ? "Carbonos da parte do ácido" : F && F.tipo === "anel" ? "Carbonos do anel" : "Carbonos da cadeia principal", okP, okP ? `Isso: ${certo.nPrincipal} carbono${certo.nPrincipal > 1 ? "s" : ""}.` : `São ${certo.nPrincipal} carbono${certo.nPrincipal > 1 ? "s" : ""} (${certo.nPrincipal > 1 ? "numerados" : "numerado"} no desenho).${expl}`);
  }
  if (P.ramos) {
    const okSorteio = comb.acertos.ramos.filter(Boolean).length, rNome = Q.parteRamos(resp.nome), rCerto = certo.aceitos.map(Q.parteRamos);
    const okNomeRamos = rNome != null && rCerto.includes(rNome);
    const parcial = ((okSorteio / Math.max(1, comb.tams.length)) + (okNomeRamos ? 1 : 0)) / 2;
    add("ramos", "Radicais", parcial === 1, `${okNomeRamos ? "Os radicais do nome estão certos" : `No nome certo, os radicais são: ${Q.parteRamos(certo.nome) || "nenhum (a cadeia ficou normal)"}`}. Nomes dos radicais sorteados: ${okSorteio} de ${comb.tams.length} certos. Radicais diferentes vão em ordem alfabética.`, parcial);
  }
  const conf = Q.conferirNome(resp.nome, certo);
  if (P.numeracao) add("numeracao", "Numeração", conf.certo || conf.numeracao, conf.certo ? "Numeração certa." : comb.fn ? `Numere pela ponta que dá o menor número ao grupo ${F4[comb.fn].grupo}${F4[comb.fn].ponta ? " (ele é sempre o C1)" : F4[comb.fn].tipo === "anel" ? " (o C1 é o do –OH)" : ""}; depois, à ligação múltipla e aos radicais.` : "Numere pela ponta que dá os menores números à ligação múltipla ou aos radicais.");
  add("nome", "Nomenclatura IUPAC", conf.certo, conf.certo ? (conf.dica || "Nome certo.") : conf.dica);
  const okF = Number(resp.c) === fm.c && Number(resp.hh) === fm.h && (!comb.fn || Number(resp.oo || 0) === fm.o) && (comb.fn !== "sal" || Number(resp.na || 0) === fm.na);
  add("formula", "Fórmula molecular", okF, okF ? `${fm.texto}.` : `A fórmula é ${fm.texto}. Conte os carbonos de todos os radicais${comb.fn ? " e do grupo, os oxigênios" + (comb.fn === "sal" ? " e o sódio" : "") : ""} e os hidrogênios de cada átomo.`);
  const okJ = String(resp.just || "").trim().length >= 20;
  add("just", "Justificativa", okJ, okJ ? "Registrada para o professor ler." : "Sem justificativa (opcional).");
  const pontos = crit.reduce((s, c) => s + c.pts, 0), total = crit.reduce((s, c) => s + c.max, 0);
  const correta = conf.certo && okF && (!P.construcao || crit.find(c => c.id === "construcao").ok) && (!P.principal || crit.find(c => c.id === "principal").ok);
  return { pronta: true, cad, certo, crit, pontos, total, correta, formula: fm, validacao: validacao(cad) };
}

export function resultadoHTML(av) {
  if (!av.pronta) return `<p class="aviso">${esc(av.falta)}</p>`;
  const c = av.certo;
  return `<div class="resultado ${av.correta ? "ok" : "erro"} aviso">
    <p class="res-tit">${av.correta ? "✅ Estrutura correta!" : "🔁 Ainda não está completa."} <b>${av.pontos}</b> de ${av.total} pontos.</p>
    <ul class="criterios">${av.crit.map(k => `<li class="${k.ok ? "sim" : "nao"}"><span aria-hidden="true">${k.ok ? "✅" : k.pts ? "🟡" : "❌"}</span> <b>${k.nome}</b> (${k.pts}/${k.max}): ${esc(k.txt)}</li>`).join("")}</ul>
    ${av.validacao.map(v => `<p class="aviso valid">🧪 <b>Caso de validação:</b> ${v}</p>`).join("")}
    <figure class="previa">${estruturaSVG(av.cad, { principal: c.principal, numerar: true, titulo: `Estrutura de ${c.nome}` })}<figcaption>Cadeia principal destacada e numerada como a IUPAC numera.</figcaption></figure>
    <p><b>Nome:</b> ${esc(c.nome)}${c.aceitos.length > 1 ? ` <small>(também aceito: ${c.aceitos.slice(1).map(esc).join(", ")})</small>` : ""} · <b>Fórmula:</b> ${av.formula.texto} · <b>Carbonos na cadeia principal:</b> ${c.nPrincipal}</p>
    <div class="linha"><button type="button" class="btn" data-ver3d>🧊 Ver em 3D</button></div><div class="r3d" hidden></div>
    <details><summary>Como se chega ao nome (passo a passo)</summary><ol>${c.passos.map(p => `<li>${esc(p)}</li>`).join("")}</ol></details>
  </div>`;
}
export const falaResultado = av => av.correta ? sorteia(FALAS.certo) : sorteia(FALAS.quase);
