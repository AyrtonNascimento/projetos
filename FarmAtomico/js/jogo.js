/* =========================================================
   Farm Atômico · motor dos modos de jogo
   Farm Individual (regras do jogo original), Desafio Diário, Revisão Inteligente, Simulado,
   Atividade do professor e fixação do Laboratório. A Aura e os acertos são calculados no servidor.
   ========================================================= */
import { $, $$, esc, rico, semTags, num, embaralhar, LETRAS, MODOS, tempoTxt, api, msgErro, toast, pref, som, estouro, celebrar,
         dialogo, confirmar, ler, anunciar, semMovimento } from "./util.js";

const NIVEL_DIF = ["", "Iniciante", "Intermediário", "Avançado", "Mestre"];
const OK_MSG = ["Mandou bem!", "Isso mesmo!", "Aura em expansão!", "Excelente raciocínio!", "Resposta certa!"];
const ERRO_MSG = ["Ainda não foi dessa vez, e tudo bem: errar faz parte de aprender.", "Quase! Vamos entender o que aconteceu.", "Essa pegou! Olhe a explicação com calma."];
const sorteio = a => a[Math.floor(Math.random() * a.length)];

/* ---------- autoavaliação (6 perguntas, escala de 1 a 5) ---------- */
export const AUTO_PERGUNTAS = [
  { t: "Consegui compreender o conteúdo?", c: "Compreensão", e: ["Nada", "Pouco", "Em parte", "Bem", "Totalmente"] },
  { t: "Quais conceitos foram mais difíceis?", c: "Dificuldade", e: ["Muito fácil", "Fácil", "Médio", "Difícil", "Muito difícil"], sub: "Quão difícil foi? Depois marque os eixos que pesaram mais." },
  { t: "Consigo explicar os modelos atômicos estudados?", c: "Explicar", e: ["Não consigo", "Com muita ajuda", "Em parte", "Quase todos", "Com segurança"] },
  { t: "Preciso revisar algum assunto?", c: "Revisar", e: ["Não preciso", "Um pouco", "Alguns pontos", "Bastante", "Preciso muito"] },
  { t: "Como avalio minha participação?", c: "Participação", e: ["Muito fraca", "Fraca", "Regular", "Boa", "Excelente"] },
  { t: "O que aprendi com esta atividade?", c: "Aprendizado", e: ["Quase nada", "Pouco", "Algumas coisas", "Bastante", "Muito"], sub: "Quanto você aprendeu? Conte com suas palavras no campo de reflexão." }
];
const ROSTOS = ["😟", "🙁", "😐", "🙂", "😄"];

export function formAutoavaliacao(el, ctx, { tentativa_id = null, modo = "", eixosSugeridos = [], aoEnviar } = {}){
  el.innerHTML = `<form class="painel brilho" id="faAuto" aria-labelledby="faAutoT">
    <h2 id="faAutoT">🪞 Autoavaliação</h2>
    <p class="dica">Não vale nota e ninguém vê seu nome nos gráficos da turma. É para você perceber como está aprendendo. Leva 1 minuto.</p>
    ${AUTO_PERGUNTAS.map((p, i) => `<fieldset><legend>${i + 1}. ${esc(p.t)}</legend>${p.sub ? `<p class="dica" style="margin:0">${esc(p.sub)}</p>` : ""}
      <div class="escala">${p.e.map((r, k) => `<label><input type="radio" name="n${i}" value="${k + 1}" required><span aria-hidden="true">${ROSTOS[k]}</span><b>${k + 1} · ${esc(r)}</b></label>`).join("")}</div>
      ${i === 1 ? `<div class="conceitos" role="group" aria-label="Eixos mais difíceis">${ctx.D.eixos.map(e => `<label class="tg" style="margin:2px 8px 2px 0"><input type="checkbox" name="dif" value="${e.id}" ${eixosSugeridos.includes(e.id) ? "checked" : ""}> ${e.ic} ${esc(e.curto)}</label>`).join("")}</div>` : ""}
    </fieldset>`).join("")}
    <label class="campo">Reflexão pessoal (opcional): o que você aprendeu, o que quer revisar, como se sentiu.<textarea name="reflexao" maxlength="2000" rows="3"></textarea></label>
    <p class="btns"><button class="btn pri">Enviar autoavaliação</button> <button type="button" class="btn" id="faAutoPular">Agora não</button></p>
  </form>`;
  const f = $("#faAuto", el);
  $("#faAutoPular", el).onclick = () => { el.innerHTML = `<p class="dica">Tudo bem! Você pode fazer a autoavaliação depois em <a href="#/autoavaliacao">Autoavaliação</a>.</p>`; };
  f.onsubmit = async e => {
    e.preventDefault();
    const n = AUTO_PERGUNTAS.map((_, i) => +((f.querySelector(`input[name=n${i}]:checked`) || {}).value || 0));
    if (n.some(x => !x)) { toast("Responda as 6 perguntas (de 1 a 5).", "erro"); return; }
    const b = f.querySelector("button.pri"); b.disabled = true;
    try {
      const r = await api("autoavaliacao", { tentativa_id, modo, n, dificeis: $$("input[name=dif]:checked", f).map(x => x.value), reflexao: f.reflexao.value });
      el.innerHTML = `<section class="painel"><h2>🪞 Obrigado pela reflexão!</h2><p>Sua autoavaliação foi registrada e aparece na <a href="#/evolucao">Central de Evolução</a>, separada do seu desempenho nas questões.</p></section>`;
      celebrar(r); if (aoEnviar) aoEnviar(r);
    } catch (x) { b.disabled = false; msgErro(x); }
  };
}

/* ---------- peças de questão ---------- */
export function midiaHTML(m){
  if (!m) return "";
  const leg = m.legenda ? `<figcaption>${esc(m.legenda)}</figcaption>` : "";
  const desc = m.alt ? `<details class="transcricao"><summary>📝 Descrição da ${m.tipo === "video" ? "animação" : "imagem"}</summary>${esc(m.alt)}</details>` : "";
  if (m.tipo === "video") {
    const auto = semMovimento() ? "" : "autoplay";
    return `<figure class="q-midia"><video src="${esc(m.src)}" ${m.poster ? `poster="${esc(m.poster)}"` : ""} ${auto} muted loop playsinline controls preload="metadata" aria-label="${esc(m.alt || "Animação da questão")}"></video>${leg}${desc}<div data-compartilhar data-compacta data-rotulo="Compartilhar a animação:" data-url="${esc(m.src)}" data-titulo="${esc(m.legenda || "Animação · Farm Atômico")}" data-texto="🎬 ${esc(m.legenda || "Animação de Química")} · Farm Atômico (GEPTEC)"></div></figure>`;
  }
  return `<figure class="q-midia zoom"><img src="${esc(m.src)}" alt="${esc(m.alt || "")}" loading="lazy" tabindex="0" data-zoom>${leg}${desc}</figure>`;
}
function ligarZoom(el){
  $$("[data-zoom]", el).forEach(img => {
    const abrir = () => dialogo({ titulo: "Imagem ampliada", largo: true, html: `<img src="${esc(img.src)}" alt="${esc(img.alt)}" style="width:100%;border-radius:10px;background:#fff">` });
    img.onclick = abrir; img.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } };
  });
}
export function questaoHTML(ctx, q, i, total, { escolha = null } = {}){
  const e = ctx.eixo(q.eixo);
  return `<article class="q-card" aria-labelledby="qEnun">
    <div class="q-meta"><span class="selo aura">${e.ic} Eixo ${e.n} · ${esc(e.curto)}</span><span class="selo">${NIVEL_DIF[q.dificuldade] || ""}</span>
      ${q.professor && !q.editada ? `<span class="selo">✍️ questão do(a) professor(a)</span>` : ""}
      <button type="button" class="btn peq" data-ouvir title="Ouvir a questão em voz alta">🔊 Ouvir</button></div>
    <div class="q-enun" id="qEnun"><span class="so-leitor">Questão ${i + 1} de ${total}. </span>${rico(q.enunciado)}</div>
    ${q.contexto ? `<div class="q-contexto">${rico(q.contexto)}</div>` : ""}
    ${midiaHTML(q.midia)}
    <div class="alts" role="group" aria-label="Alternativas">${q.alternativas.map((a, k) => `<button type="button" class="alt${escolha === k ? " marcada" : ""}" data-alt="${k}" aria-pressed="${escolha === k}">
      <span class="letra" aria-hidden="true">${LETRAS[k]}</span><span><span class="so-leitor">Alternativa ${LETRAS[k]}: </span>${rico(a)}</span></button>`).join("")}</div>
    <div class="feed-box" aria-live="polite"></div>
  </article>`;
}
const textoParaLer = q => semTags(q.enunciado) + ". " + (q.contexto ? semTags(q.contexto) + ". " : "") + q.alternativas.map((a, k) => `Alternativa ${LETRAS[k]}: ${semTags(a)}.`).join(" ");

/* Feedback pedagógico de uma resposta (acerto, erro ou "não sei"). */
export function feedbackHTML(ctx, q, escolha, { aura = 0, extra = "", links = true } = {}){
  const e = ctx.eixo(q.eixo), certa = q.correta;
  const rev = links ? `<p class="btns"><a class="btn peq" href="#/laboratorio/${e.id}" target="_blank" rel="noopener">📖 Revisar “${esc(e.curto)}” no Laboratório</a>
    <a class="btn peq" href="#/forum/q:${esc(q.id)}" target="_blank" rel="noopener">💬 Tirar dúvida sobre esta questão</a></p>` : "";
  const curio = q.curiosidade ? `<p class="curio">${rico(q.curiosidade)}</p>` : "";
  if (escolha === certa) return `<div class="feed ok"><p class="f-tit">✅ ${sorteio(OK_MSG)}${aura ? ` <span class="aura-txt">+${num(aura)} Aura</span>` : ""}</p>
    <p><b>Por que a ${LETRAS[certa]} está certa:</b> ${rico(q.explicacao)}</p>${curio}${extra}${links ? `<p class="dica"><a href="#/forum/q:${esc(q.id)}" target="_blank" rel="noopener">💬 Comentar esta questão</a></p>` : ""}</div>`;
  const porque = escolha !== null && q.porque && q.porque[escolha];
  return `<div class="feed ${escolha === null ? "neutro" : "erro"}"><p class="f-tit">${escolha === null ? "💡 Veja a resposta comentada" : "❌ " + sorteio(ERRO_MSG)}</p>
    ${escolha !== null ? `<p><b>Sobre a sua escolha (${LETRAS[escolha]}):</b> ${porque ? rico(porque) : "esta alternativa não responde corretamente ao que foi pedido."}</p>` : ""}
    <p><b>Resposta correta: ${LETRAS[certa]}</b> — ${rico(q.alternativas[certa])}</p>
    <p>${rico(q.explicacao)}</p>${curio}${extra}${rev}</div>`;
}
function marcarAlternativas(box, q, escolha){
  $$(".alt", box).forEach((b, k) => {
    b.disabled = true;
    if (k === q.correta) { b.classList.add("certa"); b.insertAdjacentHTML("beforeend", `<span class="marca-res">✓ correta</span>`); }
    else if (k === escolha) { b.classList.add("errada"); b.insertAdjacentHTML("beforeend", `<span class="marca-res">✗ sua resposta</span>`); }
  });
}

/* ---------- relógio com pausa ---------- */
class Relogio {
  constructor(seg, aoTick, aoFim){ this.resta = seg * 1000; this.aoTick = aoTick; this.aoFim = aoFim; this.ini = null; this.id = null; this.avisou = false; }
  iniciar(){ if (this.id || this.resta === null) return; this.ini = performance.now(); this.id = setInterval(() => this.tick(), 250); this.tick(); }
  restante(){ return this.ini ? Math.max(0, this.resta - (performance.now() - this.ini)) : this.resta; }
  tick(){
    const r = this.restante(); this.aoTick(r);
    if (r <= 60000 && !this.avisou && this.resta > 90000) { this.avisou = true; som("alerta"); anunciar("Falta 1 minuto."); }
    if (r <= 0) { this.parar(); this.aoFim(); }
  }
  pausar(){ if (!this.id) return; this.resta = this.restante(); clearInterval(this.id); this.id = null; this.ini = null; }
  parar(){ this.pausar(); }
}
const relogioTxt = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/* =========================================================
   Partida: um motor para todos os modos individuais.
   cfg = { modo, titulo, questoes:[q], farm?, navegavel?, feedback:"imediato"|"final"|"nenhum",
           tempoSeg?, eixo?, atividade_id?, naoSei?, aoFim?(r), voltar }
   ========================================================= */
export function rodar(el, ctx, cfg){
  const Q = cfg.questoes, N = Q.length;
  const st = { i: 0, resp: Q.map(() => ({ escolha: null, pulo: false, ajuda: false, tempo_ms: 0, respondida: false })), vidas: 3, pulos: 3, ajuda: 1, auraLocal: 0,
               t0: Date.now(), tq: Date.now(), pausado: false, fim: false, enviado: false, pausaMs: 0 };
  const farm = !!cfg.farm, nav = !!cfg.navegavel;
  const deg = ctx.D.degraus;
  let relogio = null;
  if (cfg.tempoSeg) relogio = new Relogio(cfg.tempoSeg, ms => { const c = $("#jgTempo", el); if (c) { c.textContent = relogioTxt(ms); c.classList.toggle("alerta", ms < 60000); } },
    () => { toast("⏰ O tempo acabou. Suas respostas foram entregues.", "info"); terminar(true); });

  const topo = () => {
    const resp = st.resp.filter(r => r.respondida).length;
    if (farm) {
      const nivel = st.i < 10 ? "Iniciante" : st.i < 20 ? "Intermediário" : st.i < 30 ? "Avançado" : "Mestre";
      return `<div class="jogo-topo">
        <div class="bloco"><small>Degrau</small><b>${Math.min(st.i + 1, N)}/${N}</b></div>
        <div class="bloco"><small>Vale</small><b class="aura-txt">${num(deg[Math.min(st.i, deg.length - 1)])}</b></div>
        <div class="bloco"><small>Aura no farm</small><b class="aura-txt">${num(st.auraLocal)}</b></div>
        <div class="bloco"><small>Vidas</small><span class="vidas" role="img" aria-label="${st.vidas} de 3 vidas">${[0, 1, 2].map(k => `<span class="${k < st.vidas ? "" : "perdida"}">${k < st.vidas ? "❤️" : "🖤"}</span>`).join("")}</span></div>
        <div class="bloco"><small>Nível</small><b>${nivel}</b></div>
        <div class="ajudas"><button type="button" class="btn peq" id="jgPular" ${st.pulos ? "" : "disabled"}>⏭ Pular (${st.pulos})</button>
          <button type="button" class="btn peq" id="jgAjuda" ${st.ajuda ? "" : "disabled"}>🎓 Universitários (${st.ajuda})</button>
          <button type="button" class="btn peq perigo" id="jgParar">Parar e guardar</button></div>
      </div><div class="escada" aria-hidden="true">${Q.map((_, k) => `<span class="${k === st.i ? "atual" : st.resp[k].pulo ? "pulo" : st.resp[k].respondida ? (st.resp[k].escolha === Q[k].correta ? "feito" : "erro") : ""}"></span>`).join("")}</div>`;
    }
    return `<div class="jogo-topo">
      <div class="bloco"><small>${esc(cfg.rotuloModo || MODOS[cfg.modo] || "")}</small><b>${nav ? `Questão ${st.i + 1}/${N}` : `${Math.min(st.i + 1, N)}/${N}`}</b></div>
      <div class="bloco"><small>Respondidas</small><b>${resp}/${N}</b></div>
      ${relogio ? `<div class="bloco"><small>Tempo</small><b class="cronometro" id="jgTempo" role="timer" aria-live="off">${relogioTxt(relogio.restante())}</b></div>` : ""}
      <div class="ajudas"><button type="button" class="btn peq" id="jgPausa" title="Pausar (P)">⏸ Pausar</button>
        ${nav ? `<button type="button" class="btn peq pri" id="jgEntregar">Entregar</button>` : `<button type="button" class="btn peq perigo" id="jgParar">Encerrar</button>`}</div>
    </div>${nav ? `<nav class="navq" aria-label="Ir para a questão">${Q.map((_, k) => `<button type="button" data-ir="${k}" class="${st.resp[k].respondida ? "resp" : ""} ${k === st.i ? "atual" : ""}" aria-label="Questão ${k + 1}${st.resp[k].respondida ? ", respondida" : ""}" ${k === st.i ? 'aria-current="true"' : ""}>${k + 1}</button>`).join("")}</nav>` : ""}`;
  };

  function desenhar(){
    if (st.fim) return;
    const q = Q[st.i], r = st.resp[st.i];
    el.innerHTML = `<div class="tit-linha"><h1>${esc(cfg.titulo)}</h1></div><div id="jgTopo">${topo()}</div>
      <div id="jgQ">${questaoHTML(ctx, q, st.i, N, { escolha: nav ? r.escolha : null })}</div>
      <div id="jgUni"></div>
      <p class="btns" id="jgAcoes">${nav ? `<button type="button" class="btn" id="jgAnt" ${st.i ? "" : "disabled"}>← Anterior</button>
          <button type="button" class="btn" id="jgLimpar" ${r.escolha === null ? "disabled" : ""}>Limpar resposta</button>
          <button type="button" class="btn pri" id="jgProx">${st.i === N - 1 ? "Revisar e entregar" : "Próxima →"}</button>`
        : (!farm && cfg.naoSei !== false ? `<button type="button" class="btn" id="jgNaoSei">🤔 Não sei — ver a explicação</button>` : "")}</p>
      <p class="dica nao-imprimir">Teclado: <kbd>A</kbd>–<kbd>E</kbd> escolhem${nav ? ", <kbd>←</kbd> <kbd>→</kbd> trocam de questão" : ""}, <kbd>P</kbd> pausa${farm ? "" : ""}.</p>`;
    st.tq = Date.now();
    ligar();
    ligarZoom(el);
    if (pref.voz_auto) ler(textoParaLer(q));
    const alvo = $("#qEnun", el); if (alvo) { alvo.setAttribute("tabindex", "-1"); if (st.i || nav) alvo.focus({ preventScroll: false }); }
  }

  function ligar(){
    const q = Q[st.i];
    $$("[data-alt]", el).forEach(b => b.onclick = () => escolher(+b.dataset.alt));
    $("[data-ouvir]", el).onclick = () => ler(textoParaLer(q));
    $("#jgPausa", el) && ($("#jgPausa", el).onclick = pausar);
    $("#jgParar", el) && ($("#jgParar", el).onclick = async () => {
      const ok = await confirmar(farm ? "Parar o farm?" : "Encerrar agora?", farm ? `<p>A Aura das questões que você já acertou será guardada.</p>` : `<p>As questões respondidas até aqui serão registradas.</p>`, farm ? "Parar e guardar" : "Encerrar");
      if (ok) terminar(false);
    });
    $("#jgEntregar", el) && ($("#jgEntregar", el).onclick = entregar);
    $("#jgPular", el) && ($("#jgPular", el).onclick = pular);
    $("#jgAjuda", el) && ($("#jgAjuda", el).onclick = universitarios);
    $("#jgNaoSei", el) && ($("#jgNaoSei", el).onclick = () => responder(null));
    $$("[data-ir]", el).forEach(b => b.onclick = () => irPara(+b.dataset.ir));
    $("#jgAnt", el) && ($("#jgAnt", el).onclick = () => irPara(st.i - 1));
    $("#jgProx", el) && ($("#jgProx", el).onclick = () => st.i === N - 1 ? entregar() : irPara(st.i + 1));
    $("#jgLimpar", el) && ($("#jgLimpar", el).onclick = () => { const r = st.resp[st.i]; r.escolha = null; r.respondida = false; desenhar(); });
  }

  function acumulaTempo(){ const r = st.resp[st.i]; r.tempo_ms += Date.now() - st.tq; st.tq = Date.now(); }

  function escolher(k){
    if (st.fim || st.pausado) return;
    if (nav) {
      const r = st.resp[st.i]; r.escolha = k; r.respondida = true; som("clique");
      $$(".alt", el).forEach((b, j) => { b.classList.toggle("marcada", j === k); b.setAttribute("aria-pressed", j === k); });
      $("#jgLimpar", el).disabled = false;
      const bt = $(`[data-ir="${st.i}"]`, el); if (bt) bt.classList.add("resp");
      anunciar(`Alternativa ${LETRAS[k]} marcada.`);
      return;
    }
    responder(k);
  }

  function responder(k){
    const r = st.resp[st.i], q = Q[st.i];
    if (r.respondida) return;
    acumulaTempo();
    r.escolha = k; r.respondida = true;
    const certo = k !== null && k === q.correta;
    let aura = 0;
    if (farm) { if (certo) { aura = deg[Math.min(st.i, deg.length - 1)]; st.auraLocal += aura; } else if (k !== null) st.vidas--; }
    const card = $(".q-card", el);
    marcarAlternativas(card, q, k);
    $("#jgUni", el).innerHTML = "";
    const mostra = cfg.feedback === "imediato";
    if (mostra) {
      let extra = "";
      if (farm && !certo) extra = st.vidas > 0 ? `<p><b>Você ainda tem ${st.vidas} ${st.vidas === 1 ? "vida" : "vidas"}.</b> Siga em frente!</p>` : `<p><b>Suas 3 vidas acabaram.</b> A Aura que você conquistou fica guardada.</p>`;
      $(".feed-box", card).innerHTML = feedbackHTML(ctx, q, k, { aura: farm ? aura : 0, extra });
    }
    card.classList.add(certo ? "brilho-ok" : "brilho-erro");
    som(certo ? "acerto" : k === null ? "clique" : "erro");
    if (certo && farm) estouro(`+${num(aura)} Aura`);
    anunciar(certo ? "Resposta certa." : k === null ? `A resposta correta é a ${LETRAS[q.correta]}.` : `Resposta incorreta. A correta é a ${LETRAS[q.correta]}.`);
    const fimFarm = farm && st.vidas <= 0;
    const ultima = st.i >= N - 1;
    $("#jgAcoes", el).innerHTML = fimFarm || ultima
      ? `<button type="button" class="btn pri grande" id="jgSeg">${fimFarm ? "SEM VIDAS! VER RESULTADO" : "VER RESULTADO"} →</button>`
      : `<button type="button" class="btn pri grande" id="jgSeg">${farm ? (certo ? "AURA COLETADA! CONTINUAR ➡️" : `CONTINUAR (${st.vidas} ${st.vidas === 1 ? "vida" : "vidas"}) ➡️`) : "Próxima questão →"}</button>`;
    const seg = $("#jgSeg", el);
    seg.onclick = () => { if (fimFarm || ultima) terminar(false); else { st.i++; desenhar(); } };
    if (farm) { $("#jgTopo", el).innerHTML = topo(); ligar(); }
    if (!mostra) seg.focus(); else setTimeout(() => $(".feed", el)?.scrollIntoView({ block: "nearest", behavior: semMovimento() ? "auto" : "smooth" }), 60);
  }

  function pular(){
    if (!st.pulos || st.fim || st.resp[st.i].respondida) return;
    acumulaTempo();
    st.pulos--;
    const r = st.resp[st.i]; r.pulo = true; r.respondida = true; r.escolha = null;
    toast(`⏭ Questão pulada. Restam ${st.pulos} ${st.pulos === 1 ? "pulo" : "pulos"}.`);
    if (st.i >= N - 1) terminar(false); else { st.i++; desenhar(); }
  }

  /* Ajuda dos universitários: votos que somam 100%, com a maioria (55% a 80%) na correta, como no original. */
  function universitarios(){
    if (!st.ajuda || st.fim || st.resp[st.i].respondida) return;
    st.ajuda--; st.resp[st.i].ajuda = true;
    const q = Q[st.i], n = q.alternativas.length;
    const v = Array(n).fill(0); v[q.correta] = 55 + Math.floor(Math.random() * 26);
    const outros = [...Array(n).keys()].filter(k => k !== q.correta);
    const pesos = outros.map(() => Math.random() + 0.15), soma = pesos.reduce((a, b) => a + b, 0);
    let resto = 100 - v[q.correta];
    outros.forEach((k, j) => { v[k] = j === outros.length - 1 ? resto : Math.floor((100 - v[q.correta]) * pesos[j] / soma); resto -= j === outros.length - 1 ? 0 : v[k]; });
    $("#jgUni", el).innerHTML = `<section class="uni-box" aria-labelledby="uniT"><h3 id="uniT">🎓 Os universitários votaram</h3>
      <div class="uni-barras" aria-hidden="true">${v.map((p, k) => `<div><b>${p}%</b><i style="height:${p}%"></i><span>${LETRAS[k]}</span></div>`).join("")}</div>
      <p class="so-leitor">${v.map((p, k) => `${LETRAS[k]}: ${p}%`).join("; ")}.</p>
      <p class="dica">A mais votada é sempre a correta. Antes de confirmar, pense no porquê: na prova não há universitários.</p>
      <button type="button" class="btn peq" id="uniFechar">Fechar</button></section>`;
    $("#uniFechar", el).onclick = () => { $("#jgUni", el).innerHTML = ""; };
    const b = $("#jgAjuda", el); if (b) { b.disabled = true; b.textContent = "🎓 Universitários (0)"; }
    $("#uniT", el).setAttribute("tabindex", "-1"); $("#uniT", el).focus();
  }

  function irPara(k){ if (k < 0 || k >= N) return; acumulaTempo(); st.i = k; desenhar(); }

  async function entregar(){
    const falta = st.resp.filter(r => !r.respondida).length;
    const ok = await confirmar("Entregar?", falta ? `<p>Você deixou <b>${falta}</b> ${falta === 1 ? "questão" : "questões"} sem resposta. Elas contam como não respondidas.</p>` : `<p>Todas as questões foram respondidas.</p>`, "Entregar");
    if (ok) terminar(false);
  }

  function pausar(){
    if (st.pausado || st.fim) return;
    st.pausado = true; acumulaTempo();
    if (relogio) relogio.pausar();
    const c = document.createElement("div");
    c.className = "pausa-cortina"; c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "true"); c.setAttribute("aria-label", "Atividade pausada");
    c.innerHTML = `<p style="font-size:3rem;margin:0" aria-hidden="true">⏸</p><h2>Atividade pausada</h2><p class="dica">${relogio ? "O cronômetro parou. " : ""}A questão fica escondida enquanto você descansa.</p>
      <button type="button" class="btn pri grande">▶ Continuar</button>`;
    document.body.appendChild(c);
    const b = $("button", c); b.focus();
    b.onclick = () => { c.remove(); st.pausado = false; st.tq = Date.now(); if (relogio) relogio.iniciar(); $("#qEnun", el)?.focus(); };
  }

  const tecla = e => {
    if (st.fim || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector(".dlg-ov")) return;
    if (st.pausado) return;
    const k = e.key.toUpperCase();
    const ix = LETRAS.indexOf(k);
    if (ix >= 0 && k.length === 1 && Q[st.i] && ix < Q[st.i].alternativas.length) { const b = $(`[data-alt="${ix}"]`, el); if (b && !b.disabled) { e.preventDefault(); escolher(ix); } }
    else if (k === "P") { e.preventDefault(); pausar(); }
    else if (nav && e.key === "ArrowRight") irPara(st.i + 1);
    else if (nav && e.key === "ArrowLeft") irPara(st.i - 1);
  };
  document.addEventListener("keydown", tecla);

  /* ---------- fim ---------- */
  async function terminar(porTempo){
    if (st.fim) return;
    if (!nav) { /* questões não alcançadas não são enviadas (no farm, só até onde chegou) */ }
    else acumulaTempo();
    st.fim = true;
    if (relogio) relogio.parar();
    document.removeEventListener("keydown", tecla);
    const usadas = nav ? Q.map((q, k) => [q, st.resp[k]]) : Q.map((q, k) => [q, st.resp[k]]).filter(([, r]) => r.respondida);
    if (!usadas.length) { el.innerHTML = `<section class="painel"><h1>Atividade encerrada</h1><p>Nenhuma questão foi respondida, então nada foi registrado.</p>${voltarHTML()}</section>`; return; }
    const corpo = {
      modo: cfg.modo, eixo: cfg.eixo || "", atividade_id: cfg.atividade_id || null, tempo_s: Math.round((Date.now() - st.t0) / 1000),
      respostas: usadas.map(([q, r]) => ({ q: q.id, escolha: r.escolha, pulo: r.pulo, ajuda: r.ajuda, tempo_ms: r.tempo_ms }))
    };
    el.innerHTML = `<div class="carregando"><span class="spin" aria-hidden="true"></span> Registrando suas respostas…</div>`;
    enviar(corpo, usadas, porTempo);
  }
  const voltarHTML = () => `<p class="btns">${cfg.voltar || ""}<a class="btn" href="#/inicio">Início</a></p>`;

  async function enviar(corpo, usadas, porTempo){
    const nivelAntes = ctx.S.nivel ? ctx.S.nivel.n : 0;
    let r;
    try { r = await api("tentativa", corpo); }
    catch (e) {
      el.innerHTML = `<section class="painel"><h1>Não foi possível registrar</h1><p>${esc(e.message)}</p>
        <p class="dica">Suas respostas continuam aqui. Confira a internet e tente de novo.</p>
        <p class="btns"><button type="button" class="btn pri" id="jgReenviar">Tentar de novo</button></p></section>`;
      $("#jgReenviar", el).onclick = () => { el.innerHTML = `<div class="carregando"><span class="spin"></span> Enviando…</div>`; setTimeout(() => enviar(corpo, usadas, porTempo), 1200); };
      return;
    }
    st.enviado = true;
    som("fim");
    if (r.aura > 0) estouro(`+${num(r.aura)} Aura`);
    document.dispatchEvent(new CustomEvent("fa:aura", { detail: { aura: r.aura_total, nivel: r.nivel } }));
    if (r.nivel && r.nivel.n > nivelAntes) setTimeout(() => { toast(`🎉 <b>Novo nível: ${esc(r.nivel.nome)}!</b>`, "conquista", 6500); som("conquista"); }, 900);
    celebrar(r);
    resultado(r, usadas, porTempo);
    if (cfg.aoFim) cfg.aoFim(r);
  }

  function resultado(r, usadas, porTempo){
    const d = r.detalhes || {};
    const verGab = cfg.feedback !== "nenhum";
    let titulo = "Resultado";
    if (farm) titulo = d.completou ? "👑 MESTRE DA AURA" : st.vidas <= 0 ? "Fim das vidas, mas a Aura ficou!" : "Farm encerrado";
    const msg = r.pct >= 80 ? "Excelente! Seu domínio do assunto está brilhando." : r.pct >= 50 ? "Bom trabalho! Revise os pontos que escaparam e sua Aura vai crescer ainda mais." : "Cada erro mostrou um caminho para estudar. Use as recomendações abaixo e tente de novo: persistência também vale Aura.";
    const errosPorEixo = {};
    usadas.forEach(([q, x]) => { if (x.escolha !== q.correta) errosPorEixo[q.eixo] = (errosPorEixo[q.eixo] || 0) + 1; });
    const recs = Object.entries(errosPorEixo).sort((a, b) => b[1] - a[1]);
    const acertosEixo = {};
    usadas.forEach(([q, x]) => { if (x.escolha === q.correta) acertosEixo[q.eixo] = (acertosEixo[q.eixo] || 0) + 1; });
    const fortes = Object.entries(acertosEixo).filter(([e]) => !errosPorEixo[e]).map(([e]) => ctx.eixo(e));
    el.innerHTML = `<section class="painel brilho" aria-labelledby="resT">
      <h1 id="resT" ${farm && d.completou ? 'style="color:var(--ouro)"' : ""}>${titulo}</h1>
      <p>${porTempo ? "⏰ O tempo acabou e suas respostas foram entregues. " : ""}${msg}</p>
      <div class="numeros">
        <div class="num"><b>${r.total}</b><span>questões</span></div>
        <div class="num ok"><b>${r.acertos}</b><span>acertos</span></div>
        <div class="num erro"><b>${r.erros}</b><span>erros</span></div>
        <div class="num"><b>${r.nao_resp}</b><span>não respondidas${farm && d.pulos ? ` (${d.pulos} pulo${d.pulos > 1 ? "s" : ""})` : ""}</span></div>
        <div class="num"><b>${r.pct}%</b><span>aproveitamento</span></div>
        <div class="num"><b style="font-size:1.15rem">${tempoTxt(r.tempo_s)}</b><span>tempo</span></div>
        <div class="num aura"><b>+${num(r.aura)}</b><span>Aura conquistada</span></div>
        <div class="num ouro"><b style="font-size:1.1rem">${esc(r.nivel.nome)}</b><span>nível (${num(r.aura_total)} de Aura)</span></div>
      </div>
      ${farm ? `<p>Você chegou ao degrau <b>${d.degrau}</b> de ${N}${d.ajuda ? " e usou a ajuda dos universitários" : ""}.</p>` : ""}
      ${r.ja_fez_diario ? `<p class="dica">Você já tinha feito o Desafio Diário hoje: este treino não soma Aura. Volte amanhã para um desafio novo!</p>` : ""}
      ${r.limite_dia ? `<p class="dica">Você chegou ao limite diário de Aura (${num(150000)}). O que passou disso não foi somado hoje; descanse e volte amanhã!</p>` : ""}
      <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.nivel.pct}" aria-label="Progresso até o próximo nível"><span style="width:${r.nivel.pct}%"></span></div>
      <p class="dica">${r.nivel.prox ? `Faltam ${num(r.nivel.prox - r.aura_total)} de Aura para ${esc(r.nivel.prox_nome)}.` : "Nível máximo!"}</p>
      <div class="grade2">
        <div><h2>💪 Pontos fortes</h2>${fortes.length ? `<ul class="lst">${fortes.map(e => `<li>${e.ic} ${esc(e.nome)}</li>`).join("")}</ul>` : `<p class="dica">Continue praticando: seus pontos fortes aparecem aqui.</p>`}</div>
        <div><h2>🎯 Recomendações de revisão</h2>${recs.length ? `<ul class="lst">${recs.map(([e, n]) => { const x = ctx.eixo(e); return `<li>${x.ic} <b>${esc(x.nome)}</b> (${n} ${n === 1 ? "erro" : "erros"}): <a href="#/laboratorio/${x.id}">estudar</a> · <a href="#/revisao/${x.id}">praticar</a></li>`; }).join("")}</ul>` : `<p>Nenhum erro! 🎉</p>`}</div>
      </div>
      <p class="btns nao-imprimir">${cfg.denovo !== false ? `<button type="button" class="btn pri" id="resDeNovo">↻ Jogar de novo</button>` : ""}${cfg.voltar || ""}<a class="btn" href="#/evolucao">📈 Central de Evolução</a><a class="btn" href="#/inicio">Início</a></p>
    </section>
    ${verGab ? `<section class="painel"><h2>📋 Correção comentada</h2><ol class="revisao">${usadas.map(([q, x], k) => {
      const cls = x.escolha === null ? "nr" : x.escolha === q.correta ? "ok" : "erro";
      return `<li class="${cls}"><p><b>${k + 1}.</b> ${rico(q.enunciado)}</p>
        <p>${x.escolha === null ? (x.pulo ? "⏭ Pulada" : "— Não respondida") : x.escolha === q.correta ? `✅ Você marcou ${LETRAS[x.escolha]} (correta)` : `❌ Você marcou ${LETRAS[x.escolha]}; a correta é <b>${LETRAS[q.correta]}</b>`}</p>
        <details><summary>Ver explicação</summary>${feedbackHTML(ctx, q, x.escolha, { links: true })}</details></li>`;
    }).join("")}</ol></section>` : `<section class="painel"><p class="dica">Nesta atividade o(a) professor(a) escolheu não mostrar o gabarito. Ele(a) vai comentar as questões com a turma.</p></section>`}
    <div id="resAuto"></div>`;
    $("#resDeNovo", el) && ($("#resDeNovo", el).onclick = () => cfg.denovo ? cfg.denovo() : location.reload());
    formAutoavaliacao($("#resAuto", el), ctx, { tentativa_id: r.tentativa_id, modo: cfg.modo, eixosSugeridos: recs.slice(0, 3).map(([e]) => e) });
    const h = $("#resT", el); h.setAttribute("tabindex", "-1"); h.focus();
  }

  desenhar();
  if (relogio) relogio.iniciar();
  return {
    desmontar(){ document.removeEventListener("keydown", tecla); if (relogio) relogio.parar(); $(".pausa-cortina")?.remove(); if ("speechSynthesis" in window) speechSynthesis.cancel(); },
    emAndamento: () => !st.fim && st.resp.some(r => r.respondida)
  };
}

/* =========================================================
   Telas de entrada de cada modo
   ========================================================= */
export async function montar(el, ctx, args, nome){
  await ctx.pronto();
  let partida = null;
  const iniciar = cfg => { if (partida) partida.desmontar(); window.scrollTo(0, 0); partida = rodar(el, ctx, cfg); };
  const avisoSair = e => { if (partida && partida.emAndamento()) { e.preventDefault(); e.returnValue = ""; } };
  window.addEventListener("beforeunload", avisoSair);
  const fim = { desmontar(){ window.removeEventListener("beforeunload", avisoSair); if (partida) partida.desmontar(); } };
  const banco = ctx.banco();

  /* ----- Farm Individual ----- */
  if (nome === "farm") {
    const Q = ctx.D.questoes.filter(q => (!q.professor || q.editada) && q.ativa !== false);
    const deg = ctx.D.degraus;
    const cfg = { modo: "farm", farm: true, titulo: "⚡ Farm Individual", questoes: Q, feedback: "imediato", denovo: () => iniciar(cfg) };
    el.innerHTML = `<section class="painel brilho"><h1>⚡ Farm Individual</h1>
      <p>O jogo original do Farm Atômico: suba os <b>${Q.length} degraus</b> do Caminho da Aura respondendo questões sobre modelos atômicos. Cada degrau vale mais Aura que o anterior, de <b>${num(deg[0])}</b> até <b>${num(deg[deg.length - 1])}</b>.</p>
      <div class="grade3">
        <div class="num"><b>❤️❤️❤️</b><span><b>3 vidas.</b> No terceiro erro o farm termina, mas a Aura conquistada fica guardada.</span></div>
        <div class="num"><b>⏭ ×3</b><span><b>3 pulos.</b> A questão pulada não vale Aura nem tira vida.</span></div>
        <div class="num"><b>🎓 ×1</b><span><b>1 ajuda dos universitários:</b> veja como uma turma votou.</span></div>
      </div>
      <p>Depois de cada resposta você vê a explicação: por que a certa está certa e qual foi o equívoco, se errar. Sem limite de tempo: leia com calma.</p>
      <p class="dica">Chegou aos ${Q.length} degraus? Você vira <b>Mestre da Aura</b>. Erros não tiram Aura, e jogar de novo sempre ajuda a aprender.</p>
      <p class="btns"><button type="button" class="btn pri grande" id="fmIni">⚡ INICIAR FARM</button> <a class="btn" href="#/laboratorio">Estudar antes no Laboratório</a></p></section>`;
    $("#fmIni", el).onclick = () => iniciar(cfg);
    return fim;
  }

  /* ----- Desafio Diário ----- */
  if (nome === "diario") {
    let r;
    try { r = await api("diario"); } catch (e) { msgErro(e); el.innerHTML = `<section class="painel"><h1>Desafio Diário</h1><p>${esc(e.message)}</p></section>`; return fim; }
    const Q = r.questoes.map(id => ctx.q(id)).filter(Boolean);
    const seq = r.sequencia;
    const cfg = { modo: "diario", titulo: "📅 Desafio Diário", questoes: Q, feedback: "imediato", denovo: false, voltar: `<a class="btn" href="#/revisao">🎯 Revisão Inteligente</a>` };
    const dataBr = r.dia.split("-").reverse().join("/");
    el.innerHTML = `<section class="painel brilho"><h1>📅 Desafio Diário · ${dataBr}</h1>
      <p>${Q.length} questões sorteadas para hoje, <b>as mesmas para todos</b>, da mais fácil à mais difícil. Cada acerto vale 100 × o nível da questão, e completar o desafio dá <b>+200 de Aura</b> (uma vez por dia).</p>
      <div class="numeros"><div class="num aura"><b>🔥 ${seq.atual}</b><span>dia(s) seguidos</span></div><div class="num"><b>${seq.maior}</b><span>maior sequência</span></div>
        <div class="num ${r.feito ? "ok" : ""}"><b>${r.feito ? "✔" : "—"}</b><span>${r.feito ? "feito hoje" : "ainda não fez hoje"}</span></div></div>
      ${r.feito ? `<p class="dica">Você já fez o desafio de hoje. Pode treinar de novo, mas só a primeira vez do dia soma Aura. Amanhã tem desafio novo!</p>` : ""}
      <p class="btns"><button type="button" class="btn pri grande" id="dIni">${r.feito ? "Treinar de novo" : "Começar o desafio"}</button></p>
      <p class="dica">Fazer o desafio em 3 e 7 dias seguidos libera conquistas especiais.</p></section>`;
    $("#dIni", el).onclick = () => iniciar(cfg);
    return fim;
  }

  /* ----- Revisão Inteligente ----- */
  if (nome === "revisao") {
    let hist = null;
    try { hist = await api("historico"); } catch (e) { /* segue sem sugestões */ }
    const dom = (hist && hist.dominio) || ctx.S.dominio || {};
    const erradas = (hist && hist.erradas) || [];
    const sugeridos = ctx.D.eixos.map(e => ({ e, d: dom[e.id] || {} }))
      .sort((a, b) => (a.d.respondidas ? (a.d.recentes ?? 100) : 55) - (b.d.respondidas ? (b.d.recentes ?? 100) : 55)).slice(0, 3);
    const doEixo = id => banco.filter(q => q.eixo === id || (q.eixos_relacionados || []).includes(id));
    const montarCfg = (titulo, Q, eixo) => { const cfg = { modo: "revisao", titulo, questoes: Q, eixo, feedback: "imediato", voltar: `<a class="btn" href="#/revisao">Escolher outro eixo</a>` }; cfg.denovo = () => iniciar({ ...cfg, questoes: embaralhar(Q) }); return cfg; };
    const comecar = (eixo, qtd) => {
      let Q = eixo === "_erradas" ? erradas.map(x => ctx.q(x.questao)).filter(Boolean) : eixo === "_tudo" ? banco : doEixo(eixo);
      Q = embaralhar(Q).slice(0, qtd);
      if (!Q.length) { toast("Ainda não há questões para essa escolha.", "erro"); return; }
      const t = eixo === "_erradas" ? "🎯 Revisão: questões que você errou" : eixo === "_tudo" ? "🎯 Revisão: todos os eixos" : `🎯 Revisão: ${ctx.eixo(eixo).nome}`;
      iniciar(montarCfg(t, Q, eixo.startsWith("_") ? "" : eixo));
    };
    const desenhar = () => {
      el.innerHTML = `<div class="tit-linha"><h1>🎯 Revisão Inteligente</h1><p class="sub">Pratique por eixo, sem tempo e sem perder nada: cada resposta vem comentada.</p></div>
      <section class="painel brilho"><h2>Sugestão para você</h2>
        <p class="dica">Com base nas suas últimas respostas${hist ? "" : " (entre para ver sugestões personalizadas)"}: comece pelos eixos com menor domínio ou que você ainda não praticou.</p>
        <div class="btns">${sugeridos.map(({ e, d }) => `<button type="button" class="btn" data-eixo="${e.id}">${e.ic} ${esc(e.curto)} <small>${d.respondidas ? `${d.recentes}% recente` : "novo"}</small></button>`).join("")}
          ${erradas.length ? `<button type="button" class="btn ouro" data-eixo="_erradas">❌ Refazer as ${erradas.length} que mais errei</button>` : ""}</div>
        <label class="sel" style="max-width:260px">Quantidade de questões<select id="rvQtd"><option value="5">5 questões</option><option value="10" selected>10 questões</option><option value="999">Todas do eixo</option></select></label>
      </section>
      <h2>Escolha um eixo</h2>
      <div class="eixos">${ctx.D.eixos.map(e => { const d = dom[e.id] || {}; const n = doEixo(e.id).length;
        return `<button type="button" class="eixo-card" data-eixo="${e.id}" style="text-align:left;font:inherit;cursor:pointer"><span class="e-num">EIXO ${e.n}</span><span class="e-ic" aria-hidden="true">${e.ic}</span><b>${esc(e.nome)}</b>
          <small class="dica">${n} questões${d.respondidas ? ` · seu domínio: ${d.recentes}%` : ""}</small></button>`; }).join("")}
        <button type="button" class="eixo-card" data-eixo="_tudo" style="text-align:left;font:inherit;cursor:pointer"><span class="e-ic" aria-hidden="true">🌀</span><b>Misturar todos os eixos</b><small class="dica">${banco.length} questões</small></button></div>`;
      $$("[data-eixo]", el).forEach(b => b.onclick = () => comecar(b.dataset.eixo, +$("#rvQtd", el).value));
    };
    if (args[0] && ctx.D.eixos.some(e => e.id === args[0])) comecar(args[0], 10); else desenhar();
    return fim;
  }

  /* ----- Simulado ----- */
  if (nome === "simulados") {
    const ft = ctx.fatorTempo();
    el.innerHTML = `<div class="tit-linha"><h1>📝 Simulado</h1><p class="sub">Como uma prova: você responde, pode voltar e mudar, e a correção comentada vem no final.</p></div>
    <form class="painel brilho" id="smForm"><div class="form-grade">
      <label class="sel">Quantidade de questões<select name="qtd"><option>10</option><option selected>15</option><option>20</option><option>30</option><option value="${banco.length}">Todas (${banco.length})</option></select></label>
      <label class="sel">Tempo<select name="tempo"><option value="0">Sem limite de tempo</option><option value="10">10 minutos</option><option value="20" selected>20 minutos</option><option value="30">30 minutos</option><option value="45">45 minutos</option><option value="60">60 minutos</option></select></label>
      <label class="sel">Dificuldade<select name="dif"><option value="mix">Misturada (da mais fácil à mais difícil)</option><option value="1">Só Iniciante e Intermediário</option><option value="3">Só Avançado e Mestre</option></select></label>
      <div class="dica" style="align-self:center">${ft === null ? "⏱ Sem cronômetro (adaptação definida pelo(a) professor(a))." : ft > 1 ? `⏱ Seu tempo será multiplicado por ${ft} (adaptação de tempo).` : "Precisa de mais tempo? Ligue “mais tempo” na Central de Acessibilidade."}</div>
      <fieldset class="largo"><legend>Eixos</legend><label class="tg"><input type="checkbox" id="smTodos" checked> Todos os eixos</label>
        <div class="conceitos">${ctx.D.eixos.map(e => `<label class="tg" style="margin:2px 8px 2px 0"><input type="checkbox" name="eixo" value="${e.id}" checked> ${e.ic} ${esc(e.curto)}</label>`).join("")}</div></fieldset>
    </div><p class="dica">Pontuação: 60 × o nível de cada questão acertada, mais 100 de Aura por concluir um simulado de 10 ou mais questões. 70% ou mais libera a conquista “Simulado aprovado”.</p>
    <p class="btns"><button class="btn pri grande">Começar o simulado</button></p></form>`;
    const f = $("#smForm", el);
    $("#smTodos", el).onchange = e => $$("input[name=eixo]", f).forEach(c => { c.checked = e.target.checked; });
    f.onsubmit = e => {
      e.preventDefault();
      const eixos = $$("input[name=eixo]:checked", f).map(c => c.value);
      if (!eixos.length) { toast("Escolha pelo menos um eixo.", "erro"); return; }
      const dif = f.dif.value;
      let pool = banco.filter(q => eixos.includes(q.eixo) && (dif === "mix" || (dif === "1" ? q.dificuldade <= 2 : q.dificuldade >= 3)));
      const fam = new Set(), Q = [];
      for (const q of embaralhar(pool)) { const k = q.variante_de || q.id; if (fam.has(k)) continue; fam.add(k); Q.push(q); }
      pool.forEach(q => { if (!Q.includes(q)) Q.push(q); });     // completa com variantes se faltar
      const sel = Q.slice(0, +f.qtd.value).sort((a, b) => dif === "mix" ? a.dificuldade - b.dificuldade : 0);
      if (sel.length < 3) { toast("Poucas questões com esses filtros. Escolha mais eixos.", "erro"); return; }
      const min = +f.tempo.value;
      const cfg = { modo: "simulado", titulo: `📝 Simulado (${sel.length} questões)`, questoes: sel, navegavel: true, feedback: "final",
                    tempoSeg: min && ft !== null ? Math.round(min * 60 * ft) : null, voltar: `<a class="btn" href="#/simulados">Novo simulado</a>`, denovo: false };
      iniciar(cfg);
    };
    return fim;
  }

  /* ----- Atividade do professor ----- */
  if (nome === "atividade") {
    const id = +args[0];
    if (!id) {
      const l = ctx.S.atividades || [];
      el.innerHTML = `<section class="painel"><h1>📌 Atividades</h1>${l.length ? `<ul class="lst">${l.map(a => `<li><a href="#/atividade/${a.id}"><b>${esc(a.titulo)}</b></a> · ${a.n} questões ${a.feitas ? `· feita ${a.feitas}× (melhor: ${a.melhor}%)` : ""}</li>`).join("")}</ul>` : `<p>Você ainda não tem atividades. Entre numa turma no <a href="#/estudante">Meu painel</a>.</p>`}</section>`;
      return fim;
    }
    let a;
    try { a = (await api("atividade", null, "farm.php", `&id=${id}`)).atividade; }
    catch (e) { el.innerHTML = `<section class="painel"><h1>Atividade</h1><p>${esc(e.message)}</p><p><a class="btn" href="#/estudante">Meu painel</a></p></section>`; return fim; }
    let Q = a.questoes.map(x => ctx.q(x)).filter(Boolean);
    const faltam = a.questoes.length - Q.length;
    if (a.embaralhar) Q = embaralhar(Q);
    const ft = ctx.fatorTempo();
    const tempoSeg = a.tempo_min && ft !== null ? Math.round(a.tempo_min * 60 * ft) : null;
    const restam = a.tentativas ? a.tentativas - a.feitas : null;
    const prazoPassou = a.prazo && new Date(a.prazo.replace(" ", "T")) < new Date();
    const pode = a.ativa && !prazoPassou && (restam === null || restam > 0) && Q.length;
    const fb = { imediato: "A correção aparece depois de cada questão.", final: "A correção comentada aparece no final.", nenhum: "O(a) professor(a) vai comentar as questões depois; você verá só o total de acertos." }[a.feedback];
    el.innerHTML = `<section class="painel brilho"><h1>📌 ${esc(a.titulo)}</h1>
      ${a.instrucoes ? `<div class="q-contexto">${esc(a.instrucoes).replace(/\n/g, "<br>")}</div>` : ""}
      <ul class="lst"><li>${Q.length} questões${faltam ? ` <span class="selo alerta">${faltam} indisponível(is)</span>` : ""}</li>
        <li>${tempoSeg ? `Tempo: ${tempoTxt(tempoSeg)}${ft > 1 ? ` (já com seu tempo adicional ×${ft})` : ""}. Você pode pausar.` : "Sem limite de tempo."}</li>
        <li>${fb}</li><li>Cada acerto vale ${a.pontos} pontos (${a.pontos * 10} de Aura).</li>
        <li>${restam === null ? "Tentativas ilimitadas." : `Tentativas restantes: ${Math.max(0, restam)} de ${a.tentativas}.`}</li>
        ${a.prazo ? `<li>Prazo: ${esc(a.prazo.slice(0, 16).split(" ")[0].split("-").reverse().join("/"))} ${esc(a.prazo.slice(11, 16))}</li>` : ""}</ul>
      ${pode ? `<p class="btns"><button type="button" class="btn pri grande" id="atIni">Começar</button></p>`
        : `<p class="selo alerta">${!a.ativa ? "Atividade fechada pelo(a) professor(a)." : prazoPassou ? "O prazo terminou." : !Q.length ? "As questões desta atividade não estão disponíveis." : "Você já usou todas as tentativas."}</p>`}
      <p><a href="#/estudante">← Meu painel</a></p></section>`;
    $("#atIni", el) && ($("#atIni", el).onclick = () => iniciar({
      modo: "atividade", atividade_id: a.id, titulo: "📌 " + a.titulo, questoes: Q, rotuloModo: "Atividade",
      navegavel: a.feedback !== "imediato", feedback: a.feedback, tempoSeg, naoSei: true, denovo: false,
      voltar: `<a class="btn" href="#/atividade/${a.id}">Voltar à atividade</a>`
    }));
    return fim;
  }
  return fim;
}
