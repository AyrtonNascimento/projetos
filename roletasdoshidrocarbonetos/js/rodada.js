/* =========================================================
   Roletas dos Hidrocarbonetos · uma rodada
   sorteio(): as roletas do capítulo, na ordem das etapas (01 → 02 → 03 → 01 para cada ramo), com as
              perguntas de prefixo, infixo e nome do ramo; combinações impossíveis viram explicação.
   construcao(): o jogador decide onde ficam a ligação e os ramos, completa as valências (1ª etapa),
              escreve a fórmula molecular e o nome. avaliar() confere tudo com o motor do OrganiLab.
   ========================================================= */
import { ROLETAS, criarRoleta, sortear } from "./roleta.js?v=20261227i";
import * as Q from "./quimica.js?v=20261227i";
import { estruturaSVG, descrever } from "./desenho.js?v=20261227i";
import { botao3D } from "./mol3d.js?v=20261227i";
import { FALAS } from "./carbonito.js?v=20261227i";

const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const embaralhar = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = sortear(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sorteia = l => l[sortear(l.length)];

/* pergunta de escolha única; devolve uma Promise com { certo, escolha } */
function perguntar(el, texto, opcoes, certa, explicar) {
  return new Promise(res => {
    const box = document.createElement("fieldset"); box.className = "pergunta";
    box.innerHTML = `<legend>${texto}</legend><div class="opcoes">${opcoes.map((o, i) => `<button type="button" class="bt" data-i="${i}">${esc(o)}</button>`).join("")}</div><p class="retorno" aria-live="polite"></p>`;
    el.appendChild(box);
    box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i, certo = opcoes[i] === certa;
      box.querySelectorAll("button").forEach(x => { x.disabled = true; if (opcoes[+x.dataset.i] === certa) x.classList.add("certa"); });
      if (!certo) b.classList.add("errada");
      box.querySelector(".retorno").innerHTML = (certo ? "✅ Certo! " : `❌ A resposta é <b>${esc(certa)}</b>. `) + explicar;
      res({ certo, escolha: opcoes[i] });
    }));
    box.querySelector("button").focus();
  });
}

/* ================= SORTEIO ================= */
/* comb = { n, lig, tams: [], acertos: { prefixo, infixo, ramos: [] }, giros: [textos] } */
export function sorteio(el, { etapa = 1, ctx, aoFim }) {
  const cb = ctx.carbonito, comb = { n: 0, lig: "", tams: [], acertos: { prefixo: null, infixo: null, ramos: [] }, giros: [] };
  el.innerHTML = `<div class="rodas"></div><div class="perguntas"></div>`;
  const rodas = $(".rodas", el), pergs = $(".perguntas", el);
  // cada roleta avisa o fim do giro com um evento, e os passos esperam por ele
  const roda = (R, rot) => {
    const d = document.createElement("div"); rodas.appendChild(d);
    return criarRoleta(d, R, { anunciar: ctx.anunciar, ler: ctx.ler, rotuloBotao: rot, aoSortear: s => d.dispatchEvent(new CustomEvent("roleta:fim", { detail: s })) });
  };
  const fim = r => new Promise(res => r.el.addEventListener("roleta:fim", e => res(e.detail), { once: true }));
  const limparRodas = () => { rodas.innerHTML = ""; };
  /* girar de novo: mantém na tela as roletas que valem (manter = quantas), apaga as perguntas antigas e volta a perguntar o que mudou */
  const refazer = (manter, ...zerar) => { while (rodas.children.length > manter) rodas.lastChild.remove(); pergs.innerHTML = ""; zerar.forEach(k => { comb.acertos[k] = k === "ramos" ? [] : null; }); };

  async function prefixo() {
    limparRodas();
    const r1 = roda(etapa === 2 ? ROLETAS.cadeia2 : ROLETAS.prefixos, "🎯 Girar a roleta 01");
    cb.dizer(etapa === 2 ? "Gire a <b>Roleta 01</b>: ela diz quantos carbonos a cadeia principal vai ter. Na 2ª etapa ela vai de 3 a 8, porque com 1 ou 2 carbonos não há onde prender um ramo." : "Gire a <b>Roleta 01</b>: ela diz quantos carbonos a cadeia principal vai ter.", "neutro");
    const s = await fim(r1); comb.n = s.v; comb.giros.push(`Roleta 01: ${s.rotulo}`); r1.desabilitar(true);
    if (comb.acertos.prefixo === null) {
      cb.dizer(FALAS.prefixo(comb.n), "pensando");
      const ops = embaralhar([Q.PREFIXOS[comb.n], ...embaralhar(Q.PREFIXOS.slice(1, 9).filter(p => p !== Q.PREFIXOS[comb.n])).slice(0, 3)]);
      const r = await perguntar(pergs, `Qual é o prefixo de ${comb.n} carbono${comb.n > 1 ? "s" : ""}?`, ops, Q.PREFIXOS[comb.n], `O prefixo <b>${Q.PREFIXOS[comb.n]}</b> indica ${comb.n} carbono${comb.n > 1 ? "s" : ""}.`);
      comb.acertos.prefixo = r.certo;
    }
  }
  async function infixo() {
    const r2 = roda(ROLETAS.infixos, "🎯 Girar a roleta 02"); cb.dizer(FALAS.infixo, "neutro");
    let s = await fim(r2);
    while (s.v === "gire") { comb.giros.push("Roleta 02: GIRE NOVAMENTE"); cb.dizer(FALAS.gire, "atencao"); r2.rotulo("🎯 Girar de novo"); s = await fim(r2); }
    comb.lig = s.v; comb.giros.push(`Roleta 02: ${s.rotulo}`); r2.desabilitar(true);
    if (comb.acertos.infixo === null) {
      const I = Q.INFIXOS[comb.lig];
      cb.dizer(`Saiu <b>${I.nome}</b>. Que ligação esse infixo indica entre os carbonos?`, "pensando");
      const r = await perguntar(pergs, `O infixo “${I.nome}” indica ligação:`, ["simples", "dupla", "tripla"], I.ligacao, `<b>${I.nome}</b> = ligação ${I.ligacao} (${I.simbolo}). Classe: ${I.classe}.`);
      comb.acertos.infixo = r.certo;
    }
  }
  /* explica por que não dá e espera a escolha do jogador; devolve "r1", "r2" ou "ramo" */
  function impasse(imp, botoes) {
    return new Promise(res => {
      cb.dizer(`<b>Essa combinação não existe.</b> ${imp.motivo} ${imp.dica}`, "atencao");
      const box = document.createElement("div"); box.className = "aviso impasse";
      box.innerHTML = `<p><b>🔎 Desafio conceitual:</b> ${imp.motivo}</p><p>${imp.dica}</p><div class="linha">${botoes.map(([v, t]) => `<button type="button" class="bt pri" data-v="${v}">${t}</button>`).join("")}</div>`;
      pergs.appendChild(box);
      box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { box.querySelectorAll("button").forEach(x => (x.disabled = true)); res(b.dataset.v); }));
      box.querySelector("button").focus();
      ctx.anunciar("Essa combinação não existe. " + imp.motivo);
    });
  }
  async function ramos() {
    const r3 = roda(ROLETAS.ramos, "🎯 Girar a roleta 03"); cb.dizer(FALAS.ramos, "neutro");
    let s = await fim(r3); comb.giros.push(`Roleta 03: ${s.rotulo}`);
    // propeno: o carbono do meio tem um só hidrogênio, então cabe um ramo, não dois. Só a roleta 03 gira de novo.
    while (comb.n === 3 && comb.lig === "en" && s.v === 2) {
      await impasse({ motivo: "No propeno (H₂C=CH–CH₃), o carbono do meio já usa três ligações e tem um só hidrogênio: cabe <b>um</b> ramo, não dois.", dica: "Gire de novo só a roleta 03." }, [["r3", "🎯 Girar de novo a roleta 03"]]);
      r3.rotulo("🎯 Girar de novo a roleta 03"); s = await fim(r3); comb.giros.push(`Roleta 03 de novo: ${s.rotulo}`);
    }
    r3.desabilitar(true);
    comb.tams = [];
    for (let k = 0; k < s.v; k++) {
      const r = roda(ROLETAS.prefixos, `🎯 Girar a roleta 01 (ramo ${k + 1})`);
      cb.dizer(`Ramo ${k + 1} de ${s.v}: gire a roleta 01 para saber quantos carbonos ele tem.`, "neutro");
      const t = await fim(r); comb.tams.push(t.v); comb.giros.push(`Ramo ${k + 1}: ${t.rotulo}`); r.desabilitar(true);
      const nomeR = Q.RAMO_NOME[t.v];
      const ops = embaralhar([nomeR, ...embaralhar(Q.RAMO_NOME.slice(1).filter(x => x !== nomeR)).slice(0, 3)]);
      const p = await perguntar(pergs, `Um ramo de ${t.v} carbono${t.v > 1 ? "s" : ""} chama-se:`, ops, nomeR, `Ramo = prefixo + <b>il</b>: ${Q.PREFIXOS[t.v]} + il = <b>${nomeR}</b>.`);
      comb.acertos.ramos[k] = p.certo;
    }
  }

  (async () => {
    for (;;) {
      if (!comb.n) await prefixo();
      if (!comb.lig) await infixo();
      const imp = Q.impossivel({ n: comb.n, lig: comb.lig, pos: 1, ramos: etapa === 2 ? [{ pos: 2, tam: 1 }] : [] });
      if (imp && (comb.lig !== "an" && comb.n < 2 || etapa === 2 && comb.n < 3)) {
        const v = await impasse(imp, comb.lig !== "an" && comb.n < 2 ? [["r2", "🎯 Girar de novo a roleta 02"], ["r1", "🎯 Girar as duas de novo"]] : [["r1", "🎯 Girar de novo a roleta 01"]]);
        if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo"); } else { comb.lig = ""; refazer(1, "infixo"); }
        continue;
      }
      // propino: o carbono do meio já faz a tripla e não tem hidrogênio. Só a roleta 02 gira de novo.
      if (etapa === 2 && comb.n === 3 && comb.lig === "in") {
        await impasse({ motivo: "No propino (HC≡C–CH₃), o carbono do meio já faz quatro ligações (três da tripla e uma simples): não sobra lugar para ramo.", dica: "Gire de novo só a roleta 02." }, [["r2", "🎯 Girar de novo a roleta 02"]]);
        comb.lig = ""; refazer(1, "infixo"); continue;
      }
      if (etapa === 2) {
        await ramos();
        if (!Q.montagens(comb, 1).length) {
          const sm = Q.semMontagem(comb);
          const v = await impasse(sm, [["ramo", "🎯 Girar de novo os ramos"], ["r2", "🎯 Girar de novo a roleta 02"], ["r1", "🎯 Girar tudo de novo"]]);
          comb.tams = [];
          if (v === "r1") { comb.n = 0; comb.lig = ""; refazer(0, "prefixo", "infixo", "ramos"); } else if (v === "r2") { comb.lig = ""; refazer(1, "infixo", "ramos"); } else refazer(2, "ramos");
          continue;
        }
      }
      break;
    }
    cb.dizer(etapa === 1 ? `Sorteio feito: <b>${comb.n} carbono${comb.n > 1 ? "s" : ""}</b> e ligação <b>${Q.INFIXOS[comb.lig].ligacao}</b>. Agora é com você: construa a cadeia.`
      : `Sorteio feito: cadeia de <b>${comb.n} carbonos</b>, ligação <b>${Q.INFIXOS[comb.lig].ligacao}</b> e ${comb.tams.length} ramo${comb.tams.length > 1 ? "s" : ""} (${comb.tams.map(t => Q.RAMO_NOME[t]).join(" e ")}).`, "feliz");
    aoFim(comb);
  })();
  return comb;
}

/* resumo do sorteio, para mostrar acima da construção */
export const resumoComb = (comb, etapa) => `${comb.n}C · ${Q.PREFIXOS[comb.n]} · ${comb.lig} (${Q.INFIXOS[comb.lig].ligacao})${etapa === 2 ? ` · ${comb.tams.length} ramo${comb.tams.length > 1 ? "s" : ""}: ${comb.tams.map(t => `${t}C`).join(" e ")}` : ""}`;

/* ================= CONSTRUÇÃO ================= */
export const novaResp = comb => ({ pos: comb.lig === "an" ? 0 : null, ramos: comb.tams.map(() => null), h: Array(comb.n).fill(""), c: "", hh: "", nome: "", nPrincipal: "", just: "" });
/* cad (a molécula) que a resposta define, ou null se ainda faltam escolhas */
export function cadDe(comb, resp) {
  if (comb.lig !== "an" && !resp.pos) return null;
  if (resp.ramos.some(p => !p)) return null;
  return { n: comb.n, lig: comb.lig, pos: resp.pos || 0, ramos: comb.tams.map((t, k) => ({ pos: resp.ramos[k], tam: t })) };
}

export function construcao(el, comb, { etapa = 1, ctx, resp = novaResp(comb), aoMudar = () => {}, bloqueado = false }) {
  const cb = ctx.carbonito, I = Q.INFIXOS[comb.lig];
  const mudou = () => aoMudar(resp);
  // na 2ª etapa, só ficam disponíveis as escolhas que levam a uma molécula com nome único
  const MONT = etapa === 2 ? Q.montagens(comb) : null;
  const posLigOk = p => !MONT || MONT.some(m => m.pos === p);
  const posRamoOk = (k, p) => MONT.some(m => m.pos === (resp.pos || 0) && m.ramos.every((r, j) => j > k || (j < k ? r.pos === resp.ramos[j] : r.pos === p)));
  function desenhar() {
    const cad = cadDe(comb, resp);
    // a cadeia: carbonos numerados da esquerda e os espaços das ligações
    let cadeia = "";
    for (let i = 1; i <= comb.n; i++) {
      if (i > 1) {
        const p = i - 1, esc_ = resp.pos === p;
        cadeia += comb.lig === "an" ? `<span class="lig-fixa" aria-hidden="true">—</span>`
          : `<button type="button" class="lig${esc_ ? " escolhida" : ""}" data-pos="${p}" aria-pressed="${esc_}" aria-label="Ligação entre os carbonos ${p} e ${i}${esc_ ? `: ligação ${I.ligacao}` : ": simples"}" ${bloqueado || !posLigOk(p) ? "disabled" : ""}>${esc_ ? I.simbolo : "—"}</button>`;
      }
      cadeia += `<span class="carb"><b>C</b><small>${i}</small>${etapa === 1 ? `<label class="hsel"><span class="sr">Hidrogênios do carbono ${i}</span><select data-h="${i - 1}" ${bloqueado ? "disabled" : ""}><option value="">H?</option>${[0, 1, 2, 3, 4].map(v => `<option value="${v}" ${String(resp.h[i - 1]) === String(v) ? "selected" : ""}>${v ? "H" + (v > 1 ? Q.sub(v) : "") : "sem H"}</option>`).join("")}</select></label>` : ""}</span>`;
    }
    // ramos (2ª etapa)
    let ramosHTML = "";
    if (etapa === 2) {
      ramosHTML = comb.tams.map((t, k) => {
        const antesOk = resp.ramos.slice(0, k).every(Boolean);
        const livres = comb.lig !== "an" && !resp.pos || !antesOk ? [] : Array.from({ length: comb.n - 2 }, (_, j) => j + 2).filter(p => posRamoOk(k, p));
        return `<fieldset class="ramo"><legend>Ramo ${k + 1}: ${t} carbono${t > 1 ? "s" : ""}. Em que carbono ele entra?</legend><div class="opcoes">${
          comb.lig !== "an" && !resp.pos ? `<small>Primeiro escolha onde fica a ligação ${I.ligacao}.</small>` :
          !antesOk ? `<small>Primeiro prenda o ramo ${k}.</small>` : Array.from({ length: comb.n - 2 }, (_, j) => j + 2).map(p => `<button type="button" class="bt mini" data-ramo="${k}" data-p="${p}" aria-pressed="${resp.ramos[k] === p}" ${!livres.includes(p) && resp.ramos[k] !== p || bloqueado ? "disabled" : ""}>C${p}</button>`).join("")}</div></fieldset>`;
      }).join("");
    }
    let previa = "";
    if (etapa === 2 && cad) {
      const nc = Q.nomeCerto(cad);
      previa = `<figure class="previa">${estruturaSVG(cad, { titulo: "A estrutura que você montou" })}<figcaption class="sr">${descrever(cad)}</figcaption></figure>`;
      if (!nc.ok) previa += `<p class="aviso erro">🔎 ${esc(nc.motivo)}</p>`;
      else if (nc.foraDaCadeia) previa += `<p class="aviso">📏 Atenção: nessa montagem, a cadeia mais longa <b>não passa</b> pela ligação ${esc(I.ligacao)}. Pela IUPAC 2013, a cadeia principal é sempre a mais longa, e a ligação ${esc(I.ligacao)} fica num ramo.</p>`;
    }
    el.innerHTML = `
      ${comb.lig !== "an" ? `<p class="passo">1. Toque no espaço entre dois carbonos para pôr a ligação <b>${I.ligacao} (${I.simbolo})</b>. Os carbonos estão numerados da esquerda; a numeração do nome você decide depois.</p>` : `<p class="passo">1. A cadeia tem só ligações simples (an).</p>`}
      <div class="cadeia" role="group" aria-label="Cadeia de ${comb.n} carbonos">${cadeia}</div>
      ${etapa === 1 ? `<p class="passo">2. Complete as valências: escolha quantos hidrogênios cada carbono tem. <small>(Cada carbono faz 4 ligações.)</small></p>` : `<p class="passo">2. Prenda os ramos. <small>Os carbonos apagados não têm valência livre ou levariam a um nome que não é único.</small></p>${ramosHTML}${previa}
        <label class="campo curto">3. Quantos carbonos tem a cadeia principal? <input type="number" inputmode="numeric" min="1" max="20" data-campo="nPrincipal" value="${esc(resp.nPrincipal)}" ${bloqueado ? "disabled" : ""}></label>`}
      <div class="linha formula-in"><span class="passo">${etapa === 1 ? 3 : 4}. Fórmula molecular:</span>
        <label>C <input type="number" inputmode="numeric" min="1" max="40" data-campo="c" value="${esc(resp.c)}" aria-label="Número de carbonos" ${bloqueado ? "disabled" : ""}></label>
        <label>H <input type="number" inputmode="numeric" min="0" max="90" data-campo="hh" value="${esc(resp.hh)}" aria-label="Número de hidrogênios" ${bloqueado ? "disabled" : ""}></label></div>
      <label class="campo">${etapa === 1 ? 4 : 5}. Nome (IUPAC) <input type="text" data-campo="nome" value="${esc(resp.nome)}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="ex.: but-2-eno" ${bloqueado ? "disabled" : ""}></label>
      <label class="campo">${etapa === 1 ? 5 : 6}. Justificativa (opcional): por que esse nome e essa numeração? <textarea data-campo="just" rows="2" ${bloqueado ? "disabled" : ""}>${esc(resp.just)}</textarea></label>`;
    el.querySelectorAll("button.lig").forEach(b => b.addEventListener("click", () => { resp.pos = +b.dataset.pos; if (etapa === 2) resp.ramos = resp.ramos.map(() => null); mudou(); desenhar(); el.querySelector(`button.lig[data-pos="${resp.pos}"]`)?.focus(); ctx.anunciar(`Ligação ${I.ligacao} entre os carbonos ${resp.pos} e ${resp.pos + 1}.`); if (etapa === 1) cb.dizer(FALAS.valencia, "pensando"); else cb.dizer(FALAS.ramoPos, "pensando"); }));
    el.querySelectorAll("[data-ramo]").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.ramo; resp.ramos[k] = +b.dataset.p;
      for (let j = k + 1; j < resp.ramos.length; j++) resp.ramos[j] = null;   // os seguintes dependem deste
      mudou(); desenhar(); el.querySelector(`[data-ramo="${k}"][data-p="${b.dataset.p}"]`)?.focus();
      if (cadDe(comb, resp)) cb.dizer(FALAS.principal, "pensando");
    }));
    el.querySelectorAll("select[data-h]").forEach(s => s.addEventListener("change", () => { resp.h[+s.dataset.h] = s.value; mudou(); }));
    el.querySelectorAll("[data-campo]").forEach(i => i.addEventListener("input", () => { resp[i.dataset.campo] = i.value; mudou(); }));
  }
  desenhar();
  if (!bloqueado) cb.dizer(comb.lig !== "an" ? FALAS.posicao : etapa === 1 ? FALAS.valencia : FALAS.ramoPos, "pensando");
  return { resp, desenhar };
}

/* ================= AVALIAÇÃO ================= */
const PESOS = {
  1: { prefixo: 10, infixo: 10, construcao: 25, numeracao: 10, nome: 25, formula: 15, just: 5 },
  2: { prefixo: 10, infixo: 10, principal: 20, ramos: 15, numeracao: 10, nome: 20, formula: 10, just: 5 }
};
export function avaliar(comb, resp, etapa) {
  const cad = cadDe(comb, resp);
  if (!cad) return { pronta: false, falta: comb.lig !== "an" && !resp.pos ? "Escolha onde fica a ligação dupla ou tripla." : "Prenda todos os ramos." };
  const certo = Q.nomeCerto(cad);
  if (!certo.ok) return { pronta: false, falta: certo.motivo };
  const P = { ...PESOS[etapa] }, crit = [], fm = Q.formulaDe(certo.m);
  if (comb.lig === "an") { P.nome += P.numeracao; P.numeracao = 0; }
  const add = (id, nome, ok, txt, parcial) => { const pts = parcial != null ? Math.round(P[id] * parcial) : ok ? P[id] : 0; if (P[id]) crit.push({ id, nome, ok, pts, max: P[id], txt }); };
  add("prefixo", "Prefixo", !!comb.acertos.prefixo, `${comb.n} carbono${comb.n > 1 ? "s" : ""} → ${Q.PREFIXOS[comb.n]}.`);
  add("infixo", "Infixo", !!comb.acertos.infixo, `${comb.lig} → ligação ${Q.INFIXOS[comb.lig].ligacao}.`);
  const hReal = Q.hidrogenios(certo.m);
  if (etapa === 1) {
    const erradosH = hReal.slice(0, comb.n).map((h, i) => String(resp.h[i]) === String(h) ? null : i + 1).filter(Boolean);
    add("construcao", "Construção da cadeia (valências)", !erradosH.length, erradosH.length ? `Confira o${erradosH.length > 1 ? "s" : ""} carbono${erradosH.length > 1 ? "s" : ""} ${erradosH.join(", ")}: cada carbono faz 4 ligações (uma dupla conta 2, uma tripla conta 3).` : "Todas as valências completas: cada carbono com 4 ligações.");
  } else {
    const okP = Number(resp.nPrincipal) === certo.nPrincipal;
    add("principal", "Cadeia principal", okP, okP ? `Isso: ${certo.nPrincipal} carbonos.` : `A cadeia principal tem ${certo.nPrincipal} carbonos (destacados no desenho). Ela é a mais longa${certo.foraDaCadeia ? `, mesmo sem passar pela ligação ${Q.INFIXOS[comb.lig].ligacao} (IUPAC 2013): a ligação ficou num ramo` : comb.lig !== "an" ? "; no empate, a que tem a ligação " + Q.INFIXOS[comb.lig].ligacao : ""}.`);
    const okSorteio = comb.acertos.ramos.filter(Boolean).length, rNome = Q.parteRamos(resp.nome), rCerto = certo.aceitos.map(Q.parteRamos);
    const okNomeRamos = rNome != null && rCerto.includes(rNome);
    const parcial = ((okSorteio / Math.max(1, comb.tams.length)) + (okNomeRamos ? 1 : 0)) / 2;
    add("ramos", "Ramificações", parcial === 1, `${okNomeRamos ? "Os ramos do nome estão certos" : `No nome certo, os ramos são: ${Q.parteRamos(certo.nome) || "nenhum (a cadeia ficou normal)"}`}. Nomes dos ramos sorteados: ${okSorteio} de ${comb.tams.length} certos.`, parcial);
  }
  const conf = Q.conferirNome(resp.nome, certo);
  const temLoc = /\d/.test(certo.nome);
  if (P.numeracao) add("numeracao", "Numeração", conf.certo || conf.numeracao && temLoc, conf.certo ? "Numeração certa." : certo.foraDaCadeia ? "A ligação múltipla está num ramo: numere pela ponta que dá os menores números ao conjunto dos ramos (o metilideno ou o etenil também são ramos)." : "Numere pela ponta que dá o menor número à ligação múltipla; depois, aos ramos.");
  add("nome", "Nomenclatura IUPAC", conf.certo, conf.certo ? (conf.dica || "Nome certo.") : conf.dica);
  const okF = Q.conferirFormula(resp.c, resp.hh, fm);
  add("formula", "Fórmula molecular", okF, okF ? `${fm.texto}.` : `A fórmula é ${fm.texto}. Conte os carbonos de todos os ramos e os hidrogênios de cada carbono.`);
  const okJ = String(resp.just || "").trim().length >= 20;
  add("just", "Justificativa", okJ, okJ ? "Registrada para o professor ler." : "Sem justificativa (opcional).");
  const pontos = crit.reduce((s, c) => s + c.pts, 0);
  const correta = conf.certo && okF && (etapa === 2 || crit.find(c => c.id === "construcao").ok);
  return { pronta: true, cad, certo, crit, pontos, total: 100, correta, formula: fm };
}

export function resultadoHTML(av, etapa) {
  if (!av.pronta) return `<p class="aviso">${esc(av.falta)}</p>`;
  const c = av.certo;
  return `<div class="resultado ${av.correta ? "ok" : "erro"} aviso">
    <p class="res-tit">${av.correta ? "✅ Cadeia correta!" : "🔁 Ainda não está completa."} <b>${av.pontos}</b> de 100 pontos.</p>
    <ul class="criterios">${av.crit.map(k => `<li class="${k.ok ? "sim" : "nao"}"><span aria-hidden="true">${k.ok ? "✅" : k.pts ? "🟡" : "❌"}</span> <b>${k.nome}</b> (${k.pts}/${k.max}): ${esc(k.txt)}</li>`).join("")}</ul>
    <figure class="previa">${estruturaSVG(av.cad, { principal: c.principal, numerar: true, titulo: `Estrutura de ${c.nome}` })}<figcaption>Cadeia principal destacada e numerada como a IUPAC numera.</figcaption></figure>
    <p class="linha">${botao3D(av.cad, c.nome, "🧊 Ver esta molécula em 3D, RA e RV")}</p>
    <p><b>Nome:</b> ${esc(c.nome)}${c.aceitos.length > 1 ? ` <small>(também aceito: ${c.aceitos.slice(1).map(esc).join(", ")})</small>` : ""} · <b>Fórmula:</b> ${av.formula.texto}${etapa === 1 ? ` · <b>Condensada:</b> ${Q.condensada(av.cad)}` : ""}</p>
    <details><summary>Como se chega ao nome (passo a passo)</summary><ol>${c.passos.map(p => `<li>${esc(p)}</li>`).join("")}</ol></details>
  </div>`;
}
export const falaResultado = av => av.correta ? sorteia(FALAS.certo) : sorteia(FALAS.quase);
