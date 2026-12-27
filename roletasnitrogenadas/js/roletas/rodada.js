/* =========================================================
   RoletasLab 3D · uma rodada (vem das Roletas dos Hidrocarbonetos, com a 3ª etapa do Capítulo 13)
   sorteio(): as roletas na ordem das etapas do capítulo
              1ª etapa: 01 (carbonos) → 02 (ligação)
              2ª etapa: 01 → 02 → 03 (quantos radicais) → 01 para o tamanho de cada radical
              3ª etapa: 01 → 02 → 04 (grupo funcional nitrogenado)
              Combinações impossíveis viram explicação ("Caso de impossibilidade") e novo giro.
   construcao(): o jogador decide onde ficam a ligação, os radicais e o grupo, conta os carbonos da
              cadeia principal, escreve a fórmula molecular e o nome. avaliar() confere tudo com o motor
              do OrganiLab 3D (que nunca chuta: quando não sabe, recusa e a rodada não é oferecida).
   ========================================================= */
import { ROLETAS, criarRoleta, sortear } from "./roleta.js";
import * as Q from "./quimica.js";
import { estruturaSVG, descrever } from "./desenho.js";

const $ = (s, el = document) => el.querySelector(s);
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const embaralhar = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = sortear(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sorteia = l => l[sortear(l.length)];
const F4 = Q.FUNCOES_R4;

export const FALAS = {
  prefixo: n => `A roleta deu <b>${n} carbono${n > 1 ? "s" : ""}</b>. Qual prefixo indica essa quantidade?`,
  infixo: "Agora a roleta 02: o infixo conta que tipo de ligação existe entre os carbonos.",
  gire: "Caiu em <b>GIRE NOVAMENTE</b>. É a regra do jogo: gire a roleta 02 de novo.",
  ramos: "A roleta 03 diz quantos radicais entram. Para cada um, gire a roleta 01 de novo: ela diz o tamanho do radical.",
  funcao: "A roleta 04 sorteia o grupo funcional nitrogenado que entra na cadeia.",
  posicao: "Você decide onde fica a ligação. Toque no espaço entre dois carbonos.",
  valencia: "Cada carbono faz quatro ligações. Conte as ligações com os vizinhos e complete com hidrogênios o que faltar.",
  ramoPos: "Escolha em que carbono o radical entra. Atenção: depois de prender os radicais, a cadeia mais longa pode mudar!",
  grupoPos: "Escolha em que carbono o grupo entra. Depois conte os carbonos da cadeia principal.",
  ponta: f => `Na ${F4[f].nome.toLowerCase()}, ${F4[f].texto}. Na hora de contar, ele vale!`,
  principal: "Antes de dar o nome, procure a cadeia principal: a sequência mais longa de carbonos.",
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
  el.innerHTML = `<div class="rodas"></div><div class="perguntas"></div>`;
  const rodas = $(".rodas", el), pergs = $(".perguntas", el);
  const roda = (R, rot) => {
    const d = document.createElement("div"); d.className = "roleta"; rodas.appendChild(d);
    return criarRoleta(d, R, { anunciar, ler: anunciar, rotuloBotao: rot, aoSortear: s => d.dispatchEvent(new CustomEvent("roleta:fim", { detail: s })) });
  };
  const fim = r => new Promise(res => r.el.addEventListener("roleta:fim", e => res(e.detail), { once: true }));
  const limparRodas = () => { rodas.innerHTML = ""; };
  /* girar de novo: mantém na tela as roletas que valem (manter = quantas), apaga as perguntas antigas e volta a perguntar o que mudou */
  const refazer = (manter, ...zerar) => { while (rodas.children.length > manter) rodas.lastChild.remove(); pergs.innerHTML = ""; zerar.forEach(k => { comb.acertos[k] = k === "ramos" ? [] : null; }); };

  async function prefixo() {
    limparRodas();
    const r1 = roda(etapa === 2 ? ROLETAS.cadeia2 : ROLETAS.prefixos, "🎯 Girar a roleta 01");
    cb.dizer(etapa === 2 ? "Gire a roleta 01: ela diz quantos carbonos a cadeia principal vai ter. Na 2ª etapa ela vai de 3 a 8, porque com 1 ou 2 carbonos não há onde prender um radical." : "Gire a roleta 01: ela diz quantos carbonos a cadeia principal vai ter.");
    const s = await fim(r1); comb.n = s.v; comb.giros.push(`Roleta 01: ${s.rotulo}`); r1.desabilitar(true);
    if (comb.acertos.prefixo === null) {
      cb.dizer(FALAS.prefixo(comb.n));
      const ops = embaralhar([Q.PREFIXOS[comb.n], ...embaralhar(Q.PREFIXOS.slice(1, 9).filter(p => p !== Q.PREFIXOS[comb.n])).slice(0, 3)]);
      const r = await perguntar(pergs, `Qual é o prefixo de ${comb.n} carbono${comb.n > 1 ? "s" : ""}?`, ops, Q.PREFIXOS[comb.n], `O prefixo <b>${Q.PREFIXOS[comb.n]}</b> indica ${comb.n} carbono${comb.n > 1 ? "s" : ""}.`);
      comb.acertos.prefixo = r.certo;
    }
  }
  async function infixo() {
    const r2 = roda(ROLETAS.infixos, "🎯 Girar a roleta 02"); cb.dizer(FALAS.infixo);
    let s = await fim(r2);
    while (s.v === "gire") { comb.giros.push("Roleta 02: GIRE NOVAMENTE"); cb.dizer(FALAS.gire); r2.rotulo("🎯 Girar de novo"); s = await fim(r2); }
    comb.lig = s.v; comb.giros.push(`Roleta 02: ${s.rotulo}`); r2.desabilitar(true);
    if (comb.acertos.infixo === null) {
      const I = Q.INFIXOS[comb.lig];
      const r = await perguntar(pergs, `O infixo “${I.nome}” indica ligação:`, ["simples", "dupla", "tripla"], I.ligacao, `<b>${I.nome}</b> = ligação ${I.ligacao} (${I.simbolo}).`);
      comb.acertos.infixo = r.certo;
    }
  }
  async function ramos() {
    const r3 = roda(ROLETAS.ramos, "🎯 Girar a roleta 03"); cb.dizer(FALAS.ramos);
    let s = await fim(r3); comb.giros.push(`Roleta 03: ${s.rotulo}`);
    while (comb.n === 3 && comb.lig === "en" && s.v === 2) {
      await impasse(pergs, cb, { motivo: "No propeno (H₂C=CH–CH₃), o carbono do meio já usa três ligações e tem um só hidrogênio: cabe <b>um</b> radical, não dois.", dica: "Gire de novo só a roleta 03." }, [["r3", "🎯 Girar de novo a roleta 03"]]);
      r3.rotulo("🎯 Girar de novo a roleta 03"); s = await fim(r3); comb.giros.push(`Roleta 03 de novo: ${s.rotulo}`);
    }
    r3.desabilitar(true);
    comb.tams = [];
    for (let k = 0; k < s.v; k++) {
      const r = roda(ROLETAS.prefixos, `🎯 Girar a roleta 01 (radical ${k + 1})`);
      cb.dizer(`Radical ${k + 1} de ${s.v}: gire a roleta 01 para saber quantos carbonos ele tem.`);
      const t = await fim(r); comb.tams.push(t.v); comb.giros.push(`Radical ${k + 1}: ${t.rotulo}`); r.desabilitar(true);
      const nomeR = Q.RAMO_NOME[t.v];
      const ops = embaralhar([nomeR, ...embaralhar(Q.RAMO_NOME.slice(1).filter(x => x !== nomeR)).slice(0, 3)]);
      const p = await perguntar(pergs, `Um radical de ${t.v} carbono${t.v > 1 ? "s" : ""} chama-se:`, ops, nomeR, `Radical = prefixo + <b>il</b>: ${Q.PREFIXOS[t.v]} + il = <b>${nomeR}</b>.`);
      comb.acertos.ramos[k] = p.certo;
    }
  }
  async function funcao() {
    const r4 = roda(ROLETAS.funcao, "🎯 Girar a roleta 04"); cb.dizer(FALAS.funcao);
    const s = await fim(r4); comb.fn = s.v; comb.giros.push(`Roleta 04: ${s.rotulo}`); r4.desabilitar(true);
    if (comb.acertos.funcao === null) {
      const F = F4[comb.fn], ops = embaralhar(Object.values(F4).map(x => x.grupo));
      const r = await perguntar(pergs, `Qual é o grupo funcional das ${F.plural.toLowerCase()}?`, ops, F.grupo, `${F.plural}: <b>${F.grupo}</b>. ${F.ponta ? `O carbono do grupo faz parte da cadeia e conta no prefixo.` : `O grupo não tem carbono: ele entra preso a um carbono da cadeia.`}`);
      comb.acertos.funcao = r.certo;
    }
  }

  (async () => {
    for (;;) {
      if (!comb.n) await prefixo();
      if (!comb.lig) await infixo();
      if (comb.lig !== "an" && comb.n < 2) {
        const imp = Q.impossivel({ n: comb.n, lig: comb.lig, pos: 1, ramos: [] });
        const v = await impasse(pergs, cb, imp, [["r2", "🎯 Girar de novo a roleta 02"], ["r1", "🎯 Girar as duas de novo"]]);
        if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo"); } else { comb.lig = ""; refazer(1, "infixo"); }
        continue;
      }
      if (etapa === 2 && comb.n === 3 && comb.lig === "in") {
        await impasse(pergs, cb, { motivo: "No propino (HC≡C–CH₃), o carbono do meio já faz quatro ligações (três da tripla e uma simples): não sobra lugar para radical.", dica: "Gire de novo só a roleta 02." }, [["r2", "🎯 Girar de novo a roleta 02"]]);
        comb.lig = ""; refazer(1, "infixo"); continue;
      }
      if (etapa === 2) {
        await ramos();
        if (!Q.montagens(comb, 1).length) {
          const v = await impasse(pergs, cb, Q.semMontagem(comb), [["ramo", "🎯 Girar de novo os radicais"], ["r2", "🎯 Girar de novo a roleta 02"], ["r1", "🎯 Girar tudo de novo"]]);
          comb.tams = [];
          if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo", "ramos"); } else if (v === "r2") { comb.lig = ""; refazer(1, "infixo", "ramos"); } else refazer(2, "ramos");
          continue;
        }
      }
      if (etapa === 3) {
        if (!comb.fn) await funcao();
        const imp = Q.impossivel({ n: comb.n, lig: comb.lig, pos: 1, ramos: [], fn: comb.fn, fpos: 1 });
        if (imp || !Q.montagens(comb, 1).length) {
          const v = await impasse(pergs, cb, imp || { motivo: "Nenhuma montagem dessa combinação tem um nome que o jogo saiba dar com segurança.", dica: "Gire de novo uma das roletas." },
            [["r4", "🎯 Girar de novo a roleta 04"], ["r2", "🎯 Girar de novo a roleta 02"], ["r1", "🎯 Girar tudo de novo"]]);
          comb.fn = null;
          if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo", "funcao"); } else if (v === "r2") { comb.lig = ""; refazer(1, "infixo", "funcao"); } else refazer(2, "funcao");
          continue;
        }
      }
      break;
    }
    cb.dizer(etapa === 1 ? `Sorteio feito: ${comb.n} carbono${comb.n > 1 ? "s" : ""} e ligação ${Q.INFIXOS[comb.lig].ligacao}. Agora construa a cadeia.`
      : etapa === 2 ? `Sorteio feito: cadeia de ${comb.n} carbonos, ligação ${Q.INFIXOS[comb.lig].ligacao} e ${comb.tams.length} radica${comb.tams.length > 1 ? "is" : "l"} (${comb.tams.map(t => Q.RAMO_NOME[t]).join(" e ")}).`
      : `Sorteio feito: ${comb.n} carbono${comb.n > 1 ? "s" : ""}, ligação ${Q.INFIXOS[comb.lig].ligacao} e grupo ${F4[comb.fn].nome.toLowerCase()} (${F4[comb.fn].grupo}).`);
    aoFim(comb);
  })();
  return comb;
}

export const resumoComb = (comb, etapa) => `${comb.n}C · ${Q.PREFIXOS[comb.n]} · ${comb.lig} (${Q.INFIXOS[comb.lig].ligacao})${comb.tams.length ? ` · ${comb.tams.length} radica${comb.tams.length > 1 ? "is" : "l"}: ${comb.tams.map(t => `${t}C`).join(" e ")}` : ""}${comb.fn ? ` · ${F4[comb.fn].nome} (${F4[comb.fn].grupo})` : ""}`;

/* ================= CONSTRUÇÃO ================= */
export const novaResp = comb => ({ pos: comb.lig === "an" ? 0 : null, ramos: comb.tams.map(() => null), fpos: comb.fn ? (F4[comb.fn].ponta ? 1 : null) : 0, h: Array(comb.n).fill(""), c: "", hh: "", nn: "", oo: "", nome: "", nPrincipal: "", just: "" });
export function cadDe(comb, resp) {
  if (comb.lig !== "an" && !resp.pos) return null;
  if (resp.ramos.some(p => !p)) return null;
  if (comb.fn && !resp.fpos) return null;
  return { n: comb.n, lig: comb.lig, pos: resp.pos || 0, ramos: comb.tams.map((t, k) => ({ pos: resp.ramos[k], tam: t })), fn: comb.fn, fpos: resp.fpos || 0 };
}

/* Casos de validação: a valência fecha e a IUPAC dá o nome, mas a química real pede um aviso */
export function validacao(cad) {
  const out = [];
  if (cad.fn === "nitrila" && cad.n === 1) out.push("A metanonitrila é o <b>cianeto de hidrogênio (HCN)</b>, o ácido cianídrico: existe, é extremamente tóxico, e muitos livros o tratam como substância inorgânica. Aqui ele vale como caso de validação.");
  if (cad.fn === "amina" && cad.lig !== "an" && (cad.fpos === cad.pos || cad.fpos === cad.pos + 1)) out.push(`O nitrogênio ficou num carbono da ligação ${Q.INFIXOS[cad.lig].ligacao}. O nome segue a IUPAC, mas uma amina assim (${cad.lig === "en" ? "enamina" : "inamina"}) é instável: o hidrogênio do N migra e ela vira uma imina. Na prática, prefira prender o NH₂ longe da ligação múltipla.`);
  return out;
}

export function construcao(el, comb, { etapa = 1, cb, anunciar = () => {}, resp = novaResp(comb), aoMudar = () => {}, bloqueado = false, fixo = false }) {
  const I = Q.INFIXOS[comb.lig], F = comb.fn ? F4[comb.fn] : null;
  const mudou = () => aoMudar(resp);
  const MONT = etapa >= 2 || comb.fn ? Q.montagens(comb) : null;
  const posLigOk = p => !MONT || MONT.some(m => m.pos === p);
  const posRamoOk = (k, p) => MONT.some(m => m.pos === (resp.pos || 0) && m.ramos.every((r, j) => j > k || (j < k ? r.pos === resp.ramos[j] : r.pos === p)));
  const posGrupoOk = p => MONT.some(m => m.pos === (resp.pos || 0) && m.ramos.every((r, j) => r.pos === resp.ramos[j]) && m.fpos === p);
  const campoN = (rot, campo, max) => `<label>${rot} <input type="number" inputmode="numeric" min="0" max="${max}" data-campo="${campo}" value="${esc(resp[campo])}" aria-label="Número de átomos de ${rot}" ${bloqueado ? "disabled" : ""}></label>`;
  function desenhar() {
    const cad = cadDe(comb, resp);
    let cadeia = "";
    if (F && F.ponta) cadeia += `<span class="grp-p" title="${esc(F.nome)}">${comb.fn === "nitrila" ? "N≡" : "H₂N–C(=O)"}</span>`;
    for (let i = 1; i <= comb.n; i++) {
      if (i > 1) {
        const p = i - 1, esc_ = resp.pos === p;
        cadeia += comb.lig === "an" ? `<span class="lig-fixa" aria-hidden="true">—</span>`
          : `<button type="button" class="lig${esc_ ? " escolhida" : ""}" data-pos="${p}" aria-pressed="${esc_}" aria-label="Ligação entre os carbonos ${p} e ${i}${esc_ ? `: ligação ${I.ligacao}` : ": simples"}" ${bloqueado || fixo || !posLigOk(p) ? "disabled" : ""}>${esc_ ? I.simbolo : "—"}</button>`;
      }
      const ehGrupo = F && F.ponta && i === 1;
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
    if (F && !F.ponta) {
      const antes = (comb.lig === "an" || resp.pos) && resp.ramos.every(Boolean);
      grupoHTML = `<fieldset class="ramo grupo-f"><legend>Grupo ${esc(F.grupo)}: em que carbono ele entra?</legend><div class="opcoes">${!antes ? `<small>Primeiro escolha a ligação${comb.tams.length ? " e os radicais" : ""}.</small>` :
        Array.from({ length: comb.n }, (_, j) => j + 1).map(p => `<button type="button" class="btn peq" data-fpos="${p}" aria-pressed="${resp.fpos === p}" ${!posGrupoOk(p) && resp.fpos !== p || bloqueado ? "disabled" : ""}>C${p}</button>`).join("")}</div></fieldset>`;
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
      ${comb.lig !== "an" ? passo(`Toque no espaço entre dois carbonos para pôr a ligação <b>${I.ligacao} (${I.simbolo})</b>. Os carbonos estão numerados da esquerda; a numeração do nome você decide depois.`) : passo("A cadeia tem só ligações simples (an).")}
      ${F && F.ponta ? `<p class="aviso grp">🧪 ${esc(F.nome)} (${esc(F.grupo)}): ${esc(F.texto)}. Por isso a cadeia começa nele (C1).</p>` : ""}
      <div class="cadeia" role="group" aria-label="Cadeia de ${comb.n} carbonos">${cadeia}</div>
      ${etapa === 1 && !comb.fn ? passo("Complete as valências: escolha quantos hidrogênios cada carbono tem. <small>(Cada carbono faz 4 ligações.)</small>") : ""}
      ${comb.tams.length ? passo("Prenda os radicais. <small>Os carbonos apagados não têm valência livre ou levariam a um nome que não é único.</small>") + ramosHTML : ""}
      ${F && !F.ponta ? passo(`Prenda o grupo ${esc(F.grupo)}.`) + grupoHTML : ""}
      ${previa}
      ${etapa >= 2 || comb.fn ? `<label class="campo curto">${n++}. Quantos carbonos tem a cadeia principal?${F && F.ponta ? " <small>(o carbono do grupo conta?)</small>" : ""} <input type="number" inputmode="numeric" min="1" max="20" data-campo="nPrincipal" value="${esc(resp.nPrincipal)}" ${bloqueado ? "disabled" : ""}></label>` : ""}
      <div class="linha formula-in"><span class="passo">${n++}. Fórmula molecular:</span>${campoN("C", "c", 40)}${campoN("H", "hh", 90)}${comb.fn ? campoN("N", "nn", 4) + campoN("O", "oo", 4) : ""}</div>
      <label class="campo">${n++}. Nome (IUPAC) <input type="text" data-campo="nome" value="${esc(resp.nome)}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${comb.fn ? "ex.: propanamida" : "ex.: but-2-eno"}" ${bloqueado ? "disabled" : ""}></label>
      <label class="campo">${n++}. Justificativa (opcional): por que esse nome e essa numeração? <textarea data-campo="just" rows="2" ${bloqueado ? "disabled" : ""}>${esc(resp.just)}</textarea></label>`;
    el.querySelectorAll("button.lig").forEach(b => b.addEventListener("click", () => { resp.pos = +b.dataset.pos; resp.ramos = resp.ramos.map(() => null); if (F && !F.ponta) resp.fpos = null; mudou(); desenhar(); el.querySelector(`button.lig[data-pos="${resp.pos}"]`)?.focus(); anunciar(`Ligação ${I.ligacao} entre os carbonos ${resp.pos} e ${resp.pos + 1}.`); }));
    el.querySelectorAll("[data-ramo]").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.ramo; resp.ramos[k] = +b.dataset.p;
      for (let j = k + 1; j < resp.ramos.length; j++) resp.ramos[j] = null;
      if (F && !F.ponta) resp.fpos = null;
      mudou(); desenhar(); el.querySelector(`[data-ramo="${k}"][data-p="${b.dataset.p}"]`)?.focus();
      if (cadDe(comb, resp)) cb.dizer(FALAS.principal);
    }));
    el.querySelectorAll("[data-fpos]").forEach(b => b.addEventListener("click", () => { resp.fpos = +b.dataset.fpos; mudou(); desenhar(); el.querySelector(`[data-fpos="${resp.fpos}"]`)?.focus(); anunciar(`Grupo ${F.nome} no carbono ${resp.fpos}.`); cb.dizer(FALAS.principal); }));
    el.querySelectorAll("select[data-h]").forEach(s => s.addEventListener("change", () => { resp.h[+s.dataset.h] = s.value; mudou(); }));
    el.querySelectorAll("[data-campo]").forEach(i => i.addEventListener("input", () => { resp[i.dataset.campo] = i.value; mudou(); }));
  }
  desenhar();
  if (!bloqueado) cb.dizer(F && F.ponta ? FALAS.ponta(comb.fn) : comb.lig !== "an" ? FALAS.posicao : F ? FALAS.grupoPos : etapa === 1 ? FALAS.valencia : FALAS.ramoPos);
  return { resp, desenhar };
}

/* ================= AVALIAÇÃO ================= */
const PESOS = {
  1: { prefixo: 10, infixo: 10, construcao: 25, numeracao: 10, nome: 25, formula: 15, just: 5 },
  2: { prefixo: 10, infixo: 10, principal: 20, ramos: 15, numeracao: 10, nome: 20, formula: 10, just: 5 },
  3: { prefixo: 10, infixo: 10, funcao: 15, principal: 15, numeracao: 10, nome: 20, formula: 15, just: 5 }
};
export function avaliar(comb, resp, etapa) {
  const cad = cadDe(comb, resp);
  if (!cad) return { pronta: false, falta: comb.lig !== "an" && !resp.pos ? "Escolha onde fica a ligação dupla ou tripla." : resp.ramos.some(p => !p) ? "Prenda todos os radicais." : "Prenda o grupo funcional." };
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
    add("principal", "Carbonos da cadeia principal", okP, okP ? `Isso: ${certo.nPrincipal} carbono${certo.nPrincipal > 1 ? "s" : ""}.` : `A cadeia principal tem ${certo.nPrincipal} carbono${certo.nPrincipal > 1 ? "s" : ""} (${certo.nPrincipal > 1 ? "destacados" : "destacado"} no desenho).${F && F.ponta ? ` Na ${F.nome.toLowerCase()}, o carbono do ${F.grupo} é o C1 e entra na conta.` : " Ela é a sequência mais longa de carbonos."}`);
  }
  if (P.ramos) {
    const okSorteio = comb.acertos.ramos.filter(Boolean).length, rNome = Q.parteRamos(resp.nome), rCerto = certo.aceitos.map(Q.parteRamos);
    const okNomeRamos = rNome != null && rCerto.includes(rNome);
    const parcial = ((okSorteio / Math.max(1, comb.tams.length)) + (okNomeRamos ? 1 : 0)) / 2;
    add("ramos", "Radicais", parcial === 1, `${okNomeRamos ? "Os radicais do nome estão certos" : `No nome certo, os radicais são: ${Q.parteRamos(certo.nome) || "nenhum (a cadeia ficou normal)"}`}. Nomes dos radicais sorteados: ${okSorteio} de ${comb.tams.length} certos. Radicais diferentes vão em ordem alfabética.`, parcial);
  }
  const conf = Q.conferirNome(resp.nome, certo);
  if (P.numeracao) add("numeracao", "Numeração", conf.certo || conf.numeracao, conf.certo ? "Numeração certa." : comb.fn ? `Numere pela ponta que dá o menor número ao grupo ${F4[comb.fn].grupo}${F4[comb.fn].ponta ? " (ele é sempre o C1)" : ""}; depois, à ligação múltipla e aos radicais.` : "Numere pela ponta que dá os menores números à ligação múltipla ou aos radicais.");
  add("nome", "Nomenclatura IUPAC", conf.certo, conf.certo ? (conf.dica || "Nome certo.") : conf.dica);
  const okF = Number(resp.c) === fm.c && Number(resp.hh) === fm.h && (!comb.fn || Number(resp.nn || 0) === fm.n && Number(resp.oo || 0) === fm.o);
  add("formula", "Fórmula molecular", okF, okF ? `${fm.texto}.` : `A fórmula é ${fm.texto}. Conte os carbonos de todos os radicais${comb.fn ? " e do grupo, os nitrogênios e os oxigênios" : ""} e os hidrogênios de cada átomo.`);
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
