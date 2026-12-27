/* =========================================================
   Roletas dos Hidrocarbonetos · modo clássico (as regras do jogo de mesa)
   Um aparelho (ou o projetor) conduz a turma: grupos com líder, ordem sorteada ("zerinho ou um"),
   quatro sorteios por grupo, depois 5 minutos (1ª etapa) ou 10 minutos (2ª etapa) para a entrega.
   O professor pode mudar o tempo, desligar o cronômetro e encerrar a entrega antes.
   Com "mais tempo" ligado no botão ♿, o cronômetro ganha 50%.
   A partida fica guardada no aparelho: recarregar a página não perde nada.
   ========================================================= */
import * as R from "./rodada.js?v=20261227f";
import { sortear } from "./roleta.js?v=20261227f";

const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CHAVE = "rh_classico";
const fator = () => { try { return window.GEPTEC_A11Y ? GEPTEC_A11Y.fatorTempo() : 1; } catch (e) { return 1; } };
let S = null, relogio = null;
const novo = () => ({ fase: "config", etapa: 1, rodadas: 4, minutos: 5, semTempo: false, grupos: [1, 2, 3, 4].map(i => ({ nome: `Grupo ${i}`, lider: "" })),
  ordem: [], vez: 0, combos: {}, resp: {}, fimEntrega: 0, sobra: 0 });
function carregar() { try { S = JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { S = null; } if (!S || !S.fase) S = novo(); }
const guardar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} };
export function parar() { if (relogio) { clearInterval(relogio); relogio = null; } }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const nomeG = g => esc(S.grupos[g].nome) + (S.grupos[g].lider ? ` <small>(líder: ${esc(S.grupos[g].lider)})</small>` : "");

export function telaClassico(main, ctx) {
  carregar();
  ({ config: config, sorteio: sorteio, entrega: entrega, correcao: correcao })[S.fase](main, ctx);
}
const ir = (fase, main, ctx) => { S.fase = fase; guardar(); parar(); telaClassico(main, ctx); main.focus({ preventScroll: true }); window.scrollTo(0, 0); };

/* ---------- 1. preparação ---------- */
function config(main, ctx) {
  main.innerHTML = `<h1>👥 Modo clássico</h1><p class="lead">As regras do jogo de mesa, conduzidas por um aparelho ou pelo projetor da sala. O professor prepara os grupos e acompanha a entrega.</p>
    <form id="cfg" class="cartao">
      <fieldset><legend>Etapa</legend><div class="opcoes">
        <label><input type="radio" name="etapa" value="1" ${S.etapa === 1 ? "checked" : ""}> 1ª etapa · cadeias normais</label>
        <label><input type="radio" name="etapa" value="2" ${S.etapa === 2 ? "checked" : ""}> 2ª etapa · cadeias ramificadas</label></div></fieldset>
      <div class="linha campos">
        <label class="campo curto">Grupos <input type="number" id="nG" min="2" max="10" value="${S.grupos.length}"></label>
        <label class="campo curto">Rodadas por grupo <input type="number" id="nR" min="1" max="6" value="${S.rodadas}"></label>
        <label class="campo curto">Minutos para a entrega <input type="number" id="min" min="1" max="40" value="${S.minutos}"></label>
        <label class="marca-op"><input type="checkbox" id="semTempo" ${S.semTempo ? "checked" : ""}> Sem cronômetro</label></div>
      <p class="suave">No capítulo: 4 rodadas; 5 minutos na 1ª etapa e 10 na 2ª. ${fator() > 1 ? "Com “mais tempo” ligado no ♿, o cronômetro ganha 50%." : ""}</p>
      <div id="gruposCfg" class="grupos-cfg"></div>
      <p><button type="submit" class="bt pri">🎲 Sortear a ordem dos líderes</button></p></form>`;
  const cb = ctx.mediador("Divida a turma em grupos e escolha um líder para cada um. Eu sorteio a ordem, como o “zerinho ou um” do jogo de mesa.");
  const pintarGrupos = () => {
    const n = Math.max(2, Math.min(10, +$("#nG").value || 2));
    while (S.grupos.length < n) S.grupos.push({ nome: `Grupo ${S.grupos.length + 1}`, lider: "" });
    S.grupos.length = n;
    $("#gruposCfg").innerHTML = S.grupos.map((g, i) => `<fieldset class="g-cfg"><legend>Grupo ${i + 1}</legend>
      <label class="campo">Nome <input type="text" data-g="${i}" data-c="nome" value="${esc(g.nome)}" maxlength="30"></label>
      <label class="campo">Líder <input type="text" data-g="${i}" data-c="lider" value="${esc(g.lider)}" maxlength="40" placeholder="opcional"></label></fieldset>`).join("");
    main.querySelectorAll("[data-g]").forEach(inp => inp.addEventListener("input", () => { S.grupos[+inp.dataset.g][inp.dataset.c] = inp.value; guardar(); }));
  };
  pintarGrupos();
  $("#nG").addEventListener("change", pintarGrupos);
  main.querySelectorAll("input[name=etapa]").forEach(r => r.addEventListener("change", () => { $("#min").value = r.value === "2" ? 10 : 5; }));
  $("#cfg").addEventListener("submit", e => {
    e.preventDefault();
    S.etapa = +main.querySelector("input[name=etapa]:checked").value;
    S.rodadas = Math.max(1, Math.min(6, +$("#nR").value || 4)); S.minutos = Math.max(1, Math.min(40, +$("#min").value || 5)); S.semTempo = $("#semTempo").checked;
    S.grupos.forEach((g, i) => { if (!g.nome.trim()) g.nome = `Grupo ${i + 1}`; });
    // ordem sorteada (embaralhamento justo)
    const o = S.grupos.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = sortear(i + 1); [o[i], o[j]] = [o[j], o[i]]; }
    S.ordem = o; S.vez = 0; S.combos = {}; S.resp = {}; S.grupos.forEach((_, i) => { S.combos[i] = []; S.resp[i] = []; });
    guardar();
    main.innerHTML = `<h1>🎲 Ordem dos líderes</h1><ol class="ordem">${o.map(g => `<li>${nomeG(g)}</li>`).join("")}</ol>
      <p><button type="button" class="bt pri" id="ir">▶️ Começar a ${S.etapa}ª etapa</button> <button type="button" class="bt" id="voltar">← Mudar os grupos</button></p>`;
    ctx.mediador(`Sorteado! Começa o <b>${esc(S.grupos[o[0]].nome)}</b>. Cada grupo gira ${S.rodadas} vezes, na ordem da lista.`, "feliz");
    ctx.anunciar("Ordem sorteada: " + o.map(g => S.grupos[g].nome).join(", "));
    $("#ir").addEventListener("click", () => ir("sorteio", main, ctx));
    $("#voltar").addEventListener("click", () => ir("config", main, ctx));
    $("#ir").focus();
  });
}

/* ---------- 2. sorteios (vez de cada grupo) ---------- */
function quadro() {
  return `<div class="tabela"><table class="quadro"><caption>Sorteios por grupo</caption><thead><tr><th scope="col">Grupo</th>${Array.from({ length: S.rodadas }, (_, r) => `<th scope="col">${r + 1}ª</th>`).join("")}</tr></thead><tbody>${
    S.ordem.map(g => `<tr><th scope="row">${esc(S.grupos[g].nome)}</th>${Array.from({ length: S.rodadas }, (_, r) => { const c = S.combos[g][r]; return `<td>${c ? R.resumoComb(c, S.etapa).split(" · ").slice(0, 1).join("") + " " + c.lig + (S.etapa === 2 ? ` +${c.tams.length}r` : "") : "—"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function sorteio(main, ctx) {
  const total = S.ordem.length * S.rodadas;
  if (S.vez >= total) return ir("entrega", main, ctx);
  const g = S.ordem[S.vez % S.ordem.length], r = Math.floor(S.vez / S.ordem.length);
  main.innerHTML = `<h1>🎡 ${S.etapa}ª etapa · sorteios</h1><p class="vez">Vez do <b>${nomeG(g)}</b> · molécula ${r + 1} de ${S.rodadas}</p>
    <div id="sort"></div>${quadro()}<p><button type="button" class="bt" id="cancelar">✖ Encerrar a partida</button></p>`;
  const cb = ctx.mediador(`É a vez do <b>${esc(S.grupos[g].nome)}</b>. O líder gira as roletas e o grupo responde junto.`);
  R.sorteio($("#sort"), { etapa: S.etapa, ctx: { ...ctx, carbonito: cb }, aoFim: comb => {
    S.combos[g][r] = comb; S.resp[g][r] = R.novaResp(comb); S.vez++; guardar();
    const prox = $("#sort").appendChild(document.createElement("p"));
    const ultimo = S.vez >= total;
    prox.innerHTML = `<button type="button" class="bt pri" id="prox">${ultimo ? "✍️ Ir para a entrega" : "➡️ Próximo grupo"}</button>`;
    $("#prox").addEventListener("click", () => ir(ultimo ? "entrega" : "sorteio", main, ctx)); $("#prox").focus();
  } });
  $("#cancelar").addEventListener("click", () => { if (confirm("Encerrar a partida? Os sorteios feitos serão apagados.")) { S = novo(); guardar(); ir("config", main, ctx); } });
}

/* ---------- 3. entrega (com cronômetro) ---------- */
function entrega(main, ctx) {
  const tempoTotal = Math.round(S.minutos * 60 * fator());
  if (!S.semTempo && !S.fimEntrega && !S.sobra) {
    main.innerHTML = `<h1>✍️ Entrega · ${S.etapa}ª etapa</h1><p class="lead">Todos os sorteios foram feitos. Cada grupo agora constrói as suas ${S.rodadas} estruturas${S.etapa === 2 ? " e dá os nomes" : ""}.</p>
      <p>Tempo: <b>${mmss(tempoTotal)}</b>${fator() > 1 ? " (com 50% a mais)" : ""}.</p><p><button type="button" class="bt pri" id="iniciar">⏱️ Iniciar o cronômetro</button></p>${quadro()}`;
    ctx.mediador(`Quando todos estiverem prontos, inicie o cronômetro. São ${S.minutos} minutos${fator() > 1 ? " mais 50%" : ""}.`);
    $("#iniciar").addEventListener("click", () => { S.fimEntrega = Date.now() + tempoTotal * 1000; guardar(); entrega(main, ctx); });
    return;
  }
  let aba = 0;
  main.innerHTML = `<h1>✍️ Entrega · ${S.etapa}ª etapa</h1>
    ${S.semTempo ? `<p class="relogio">⏱️ Sem cronômetro</p>` : `<p class="relogio" id="relogio" role="timer" aria-live="off"></p>`}
    <div class="abas-g" role="tablist" aria-label="Grupos">${S.ordem.map((g, i) => `<button type="button" role="tab" class="bt mini" id="ab${i}" aria-selected="${i === 0}" aria-controls="painelG" data-i="${i}">${esc(S.grupos[g].nome)}</button>`).join("")}</div>
    <div id="painelG" role="tabpanel"></div>
    <p class="linha"><button type="button" class="bt" id="pausar" ${S.semTempo ? "hidden" : ""}>${S.sobra ? "▶️ Continuar" : "⏸️ Pausar"}</button><button type="button" class="bt verde" id="encerrar">🏁 Encerrar a entrega e corrigir</button></p>`;
  const cb = ctx.mediador("Cada grupo usa a sua aba. Prendam as ligações e os ramos, completem as valências e escrevam fórmula e nome. As respostas ficam salvas.");
  const pintar = () => {
    const g = S.ordem[aba], pg = $("#painelG");
    main.querySelectorAll("[role=tab]").forEach((b, i) => b.setAttribute("aria-selected", String(i === aba)));
    pg.setAttribute("aria-labelledby", "ab" + aba);
    pg.innerHTML = S.combos[g].map((c, k) => `<section class="cartao molecula"><h2>${esc(S.grupos[g].nome)} · molécula ${k + 1}</h2><p class="resumo"><b>Sorteio:</b> ${R.resumoComb(c, S.etapa)}</p><div data-k="${k}"></div></section>`).join("");
    S.combos[g].forEach((c, k) => R.construcao(pg.querySelector(`[data-k="${k}"]`), c, { etapa: S.etapa, ctx: { ...ctx, carbonito: cb }, resp: S.resp[g][k], aoMudar: r => { S.resp[g][k] = r; guardar(); } }));
  };
  main.querySelectorAll("[role=tab]").forEach(b => {
    b.addEventListener("click", () => { aba = +b.dataset.i; pintar(); });
    b.addEventListener("keydown", e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { aba = (aba + (e.key === "ArrowRight" ? 1 : -1) + S.ordem.length) % S.ordem.length; pintar(); $("#ab" + aba).focus(); } });
  });
  pintar();
  const fimDoTempo = () => { parar(); S.fimEntrega = 0; S.sobra = 0; guardar(); ctx.anunciar("Tempo esgotado! Hora da correção."); alert("⏱️ Tempo esgotado! Vamos à correção."); ir("correcao", main, ctx); };
  const tic = () => {
    const el = $("#relogio"); if (!el) return parar();
    const resta = S.sobra ? S.sobra : Math.round((S.fimEntrega - Date.now()) / 1000);
    el.textContent = `⏱️ ${mmss(resta)}${S.sobra ? " (pausado)" : ""}`; el.classList.toggle("acabando", resta <= 60);
    if ([60, 30, 10].includes(resta)) ctx.anunciar(`Faltam ${resta} segundos.`);
    if (resta <= 0 && !S.sobra) fimDoTempo();
  };
  if (!S.semTempo) { tic(); relogio = setInterval(tic, 1000); }
  $("#pausar").addEventListener("click", () => {
    if (S.sobra) { S.fimEntrega = Date.now() + S.sobra * 1000; S.sobra = 0; } else { S.sobra = Math.max(1, Math.round((S.fimEntrega - Date.now()) / 1000)); }
    guardar(); $("#pausar").textContent = S.sobra ? "▶️ Continuar" : "⏸️ Pausar"; tic();
  });
  $("#encerrar").addEventListener("click", () => { if (confirm("Encerrar a entrega agora e corrigir?")) { parar(); S.fimEntrega = 0; S.sobra = 0; ir("correcao", main, ctx); } });
}

/* ---------- 4. correção ---------- */
function correcao(main, ctx) {
  const res = S.ordem.map(g => {
    const avs = S.combos[g].map((c, k) => R.avaliar(c, S.resp[g][k], S.etapa));
    return { g, avs, certas: avs.filter(a => a.pronta && a.correta).length, pontos: avs.reduce((s, a) => s + (a.pronta ? a.pontos : 0), 0) };
  });
  const rank = [...res].sort((a, b) => b.certas - a.certas || b.pontos - a.pontos);
  const topo = rank[0], empate = rank.filter(x => x.certas === topo.certas && x.pontos === topo.pontos).length > 1;
  main.innerHTML = `<h1>🏁 Correção · ${S.etapa}ª etapa</h1>
    <div class="tabela"><table><caption>Resultado (vence quem formou mais cadeias corretas; no empate, mais pontos)</caption><thead><tr><th scope="col">Posição</th><th scope="col">Grupo</th><th scope="col">Cadeias corretas</th><th scope="col">Pontos</th></tr></thead>
      <tbody>${rank.map((x, i) => `<tr><td>${i + 1}º</td><th scope="row">${nomeG(x.g)}</th><td>${x.certas} de ${S.rodadas}</td><td>${x.pontos} de ${S.rodadas * 100}</td></tr>`).join("")}</tbody></table></div>
    <p class="aviso ok">🏆 ${empate ? "Empate no topo!" : `Destaque: <b>${esc(S.grupos[topo.g].nome)}</b>.`} Lembrem: o intuito não é vencer, e sim aprender. Vejam abaixo cada molécula com a explicação.</p>
    ${res.map(x => `<details class="cartao"><summary><b>${esc(S.grupos[x.g].nome)}</b>: ${x.certas} correta${x.certas === 1 ? "" : "s"}, ${x.pontos} pontos</summary>
      ${x.avs.map((a, k) => `<h3>Molécula ${k + 1} · ${R.resumoComb(S.combos[x.g][k], S.etapa)}</h3>${R.resultadoHTML(a, S.etapa)}`).join("")}</details>`).join("")}
    <p class="linha">${S.etapa === 1 ? `<button type="button" class="bt pri" id="etapa2">➡️ 2ª etapa com os mesmos grupos</button>` : ""}<button type="button" class="bt" id="nova">🔄 Nova partida</button></p>`;
  ctx.mediador(empate ? "Empate! Que tal comparar as estruturas dos grupos e discutir as diferenças?" : `Parabéns ao <b>${esc(S.grupos[topo.g].nome)}</b>! Agora vale abrir as moléculas erradas e discutir: é ali que mais se aprende.`, "festa");
  if (!S.contado) { S.contado = true; guardar(); const P = ctx.P(); P.partidasClassico = (P.partidasClassico || 0) + 1; ctx.salvar(); }
  $("#etapa2")?.addEventListener("click", () => { const gs = S.grupos; S = novo(); S.grupos = gs; S.etapa = 2; S.minutos = 10; guardar(); ir("config", main, ctx); });
  $("#nova").addEventListener("click", () => { const gs = S.grupos; S = novo(); S.grupos = gs; guardar(); ir("config", main, ctx); });
}
