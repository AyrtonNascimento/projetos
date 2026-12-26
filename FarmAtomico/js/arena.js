/* =========================================================
   Farm Atômico · ARENA DE QUÍMICA — Desafio ao vivo (e Desafio Cooperativo)
   Sincronização real pelo servidor (api/farm-sala.php): consulta a cada 1,5 s; o servidor só manda
   dados quando a versão da sala muda. O gabarito fica no servidor até a hora de revelar.
   ========================================================= */
import { $, $$, esc, rico, num, embaralhar, LETRAS, api, msgErro, toast, som, estouro, celebrar, confirmar, avatar, anunciar, ler, semTags, barras } from "./util.js";
import { midiaHTML, formAutoavaliacao } from "./jogo.js";

const sala = (acao, corpo, extra = "") => api(acao, corpo, "farm-sala.php", extra);
const MODO_NOME = { individual: "Individual", equipes: "Equipes (média dos membros)", cooperativo: "Cooperativo (uma resposta por equipe)" };
const GAB_NOME = { imediato: "logo após cada resposta", apos_todos: "depois que todos respondem", final: "só no final" };
const ICONE_AJ = { tempo: "⏳", foco: "🎯", contraste: "🌓", fonte: "🔠", leitura: "📖", voz: "🔊", legendas: "💬", libras: "🤟", movimento: "🧘", alvos: "👆", cores: "🎨", brilho: "🔅" };

export async function montar(el, ctx, args, nome){
  await ctx.pronto();
  if (nome === "sala" && args[0]) return salaAoVivo(el, ctx, args[0].toUpperCase());
  return entrada(el, ctx);
}

/* ---------- entrada: código (estudante) e criação de sala (professor) ---------- */
async function entrada(el, ctx){
  const coop = /modo=cooperativo/.test(location.hash);
  const prof = ctx.ehProfessor();
  el.innerHTML = `<div class="tit-linha"><h1>🏟️ Arena de Química</h1><p class="sub">Desafio ao vivo: o(a) professor(a) abre a sala, a turma entra com o código e todos respondem juntos.</p></div>
    <div class="grade2">
      <form class="painel brilho" id="arEntrar"><h2>Entrar numa sala</h2>
        <label class="campo">Código da sala (6 letras ou números)<input name="codigo" required maxlength="8" autocomplete="off" autocapitalize="characters" inputmode="text" style="text-transform:uppercase;font-size:1.4rem;letter-spacing:.2em;font-weight:900"></label>
        <button class="btn pri grande">Entrar</button>
        <p class="dica">O código aparece na tela do(a) professor(a). Também dá para entrar lendo o QR Code.</p></form>
      <section class="painel"><h2>${coop ? "🤝 Desafio Cooperativo" : "Como funciona"}</h2>
        ${coop ? `<p>No Desafio Cooperativo a turma joga em <b>duplas ou equipes</b>. A equipe conversa, decide e <b>uma pessoa envia a resposta</b>, que vale para todos. Ninguém fica de fora: a resposta é do grupo.</p>
          <p>Peça ao(à) professor(a) o código da sala cooperativa e escolha a sua equipe ao entrar.</p>`
        : `<ul class="lst"><li>As questões aparecem ao mesmo tempo para todos.</li><li>O cronômetro respeita quem precisa de mais tempo.</li>
          <li>O ranking é opcional; se ligado, você escolhe se o seu nome aparece.</li><li>No final, você vê seu resultado, a correção e faz a autoavaliação.</li></ul>`}
      </section>
    </div>
    ${prof ? `<section id="arProf"><p class="carregando"><span class="spin"></span> Carregando…</p></section>` : `<p class="dica">É professor(a)? <a href="#/config">Peça o perfil de professor(a)</a> para criar salas.</p>`}`;
  $("#arEntrar", el).onsubmit = e => { e.preventDefault(); const c = e.target.codigo.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length >= 4) location.hash = "#/sala/" + c; };
  if (prof) criarSala($("#arProf", el), ctx, coop);
}

async function criarSala(box, ctx, coop){
  let turmas = [], minhas = [];
  try { [turmas, minhas] = await Promise.all([api("turmas").then(r => r.turmas), sala("minhas").then(r => r.salas)]); } catch (e) { msgErro(e); }
  const banco = ctx.banco();
  const porEixo = ctx.D.eixos.map(e => ({ e, qs: banco.filter(q => q.eixo === e.id) })).filter(x => x.qs.length);
  box.innerHTML = `<form class="painel" id="arCriar"><h2>🧑‍🏫 Criar uma sala</h2>
    <div class="form-grade">
      <label class="campo largo">Nome da atividade<input name="nome" required maxlength="120" placeholder="Ex.: Revisão — Modelos de Thomson e Rutherford"></label>
      <label class="sel">Turma<select name="turma_id"><option value="">Sem turma cadastrada</option>${turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label>
      <label class="campo">…ou identificação da turma<input name="turma_nome" maxlength="80" placeholder="Ex.: 1º ano B"></label>
      <label class="sel">Modo<select name="modo"><option value="individual">Individual</option><option value="equipes">Equipes: cada um responde; vale a média</option><option value="cooperativo" ${coop ? "selected" : ""}>Cooperativo: uma resposta por equipe</option></select></label>
      <label class="campo" data-eq hidden>Equipes ou duplas (uma por linha, de 2 a 12)<textarea name="equipes" rows="3">Equipe Próton
Equipe Nêutron
Equipe Elétron</textarea></label>
      <label class="sel">Tempo por questão<select name="tempo"><option value="0">Sem limite (o professor fecha)</option><option value="20">20 s</option><option value="30" selected>30 s</option><option value="45">45 s</option><option value="60">60 s</option><option value="90">90 s</option><option value="120">2 min</option><option value="180">3 min</option></select></label>
      <label class="campo">Pontos por acerto<input name="pontos" type="number" min="10" max="1000" step="10" value="100"></label>
      <label class="sel">Mostrar o gabarito<select name="gabarito"><option value="imediato">Logo após cada resposta</option><option value="apos_todos" selected>Depois que todos responderem</option><option value="final">Só no final (não mostrar durante)</option></select></label>
      <label class="sel">Ranking<select name="ranking"><option value="nao" selected>Desligado (ninguém é exposto)</option><option value="sim">Ligado (cada estudante escolhe se mostra o nome)</option></select></label>
      <label class="campo">Máximo de participantes<input name="max" type="number" min="2" max="300" value="60"></label>
      <label class="tg" style="align-self:center"><input type="checkbox" name="bonus_vel"> Bônus por rapidez (até +50%)</label>
    </div>
    <fieldset><legend>Questões (<span id="arN">0</span> de no máximo 40)</legend>
      <p class="btns" style="margin-top:0"><button type="button" class="btn peq" data-sort="5">Sortear 5</button><button type="button" class="btn peq" data-sort="10">Sortear 10</button><button type="button" class="btn peq" data-sort="0">Limpar</button></p>
      ${porEixo.map(({ e, qs }) => `<details><summary><b>${e.ic} ${esc(e.nome)}</b> <small class="dica">(${qs.length})</small> <button type="button" class="btn peq" data-tudo="${e.id}">marcar todas</button></summary>
        ${qs.map(q => `<label class="tg"><input type="checkbox" name="q" value="${esc(q.id)}" data-eixo="${e.id}"> <span><small class="selo">${esc(q.id)}</small> ${rico(q.enunciado).slice(0, 300)}</span></label>`).join("")}</details>`).join("")}
    </fieldset>
    <p class="btns"><button class="btn pri grande">Criar sala e gerar código</button></p>
  </form>
  <section class="painel"><h2>Minhas salas</h2>${minhas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Código</th><th>Atividade</th><th>Turma</th><th>Modo</th><th>Situação</th><th>Part.</th><th>Criada</th></tr></thead><tbody>
    ${minhas.map(s => `<tr><td><a href="#/sala/${esc(s.codigo)}"><b>${esc(s.codigo)}</b></a></td><td>${esc(s.nome)}</td><td>${esc(s.turma_nome || "—")}</td><td>${esc(s.modo)}</td><td>${{ lobby: "aguardando", pergunta: "em andamento", revelada: "em andamento", fim: "encerrada" }[s.estado] || esc(s.estado)}</td><td>${s.participantes}</td><td>${esc(s.criada_em)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma sala ainda.</p>`}</section>`;
  const f = $("#arCriar", box);
  const conta = () => { const n = $$("input[name=q]:checked", f).length; $("#arN", f).textContent = n; return n; };
  const modoEq = () => { $("[data-eq]", f).hidden = f.modo.value === "individual"; };
  f.modo.onchange = modoEq; modoEq();
  f.addEventListener("change", e => { if (e.target.name === "q") conta(); });
  $$("[data-tudo]", f).forEach(b => b.onclick = e => { e.preventDefault(); $$(`input[data-eixo="${b.dataset.tudo}"]`, f).forEach(c => { c.checked = true; }); conta(); });
  $$("[data-sort]", f).forEach(b => b.onclick = () => {
    const n = +b.dataset.sort, cx = $$("input[name=q]", f);
    cx.forEach(c => { c.checked = false; });
    embaralhar(cx).slice(0, n).forEach(c => { c.checked = true; });
    conta();
  });
  f.onsubmit = async e => {
    e.preventDefault();
    const qs = $$("input[name=q]:checked", f).map(c => c.value);
    if (!qs.length || qs.length > 40) { toast("Escolha de 1 a 40 questões.", "erro"); return; }
    const corpo = { nome: f.nome.value, turma_id: f.turma_id.value || null, turma_nome: f.turma_nome.value, modo: f.modo.value,
      equipes: f.equipes.value.split("\n").map(s => s.trim()).filter(Boolean), tempo: +f.tempo.value, pontos: +f.pontos.value, bonus_vel: f.bonus_vel.checked,
      gabarito: f.gabarito.value, ranking: f.ranking.value, max: +f.max.value, questoes: qs };
    const b = $("button.pri", f); b.disabled = true;
    try { const r = await sala("criar", corpo); location.hash = "#/sala/" + r.codigo; } catch (x) { b.disabled = false; msgErro(x); }
  };
}

/* ---------- sala ao vivo ---------- */
function salaAoVivo(el, ctx, codigo){
  let st = null, v = 0, timer = 0, relogio = 0, vivo = true, offset = 0, enviando = false, autoRevelado = -1, ultimoEstado = "", ultimaPos = -2, autoFechar = true, falhas = 0;
  const link = new URL(`#/sala/${codigo}`, location.href).href;

  async function puxar(){
    if (!vivo) return;
    try {
      const r = await sala("estado", null, `&codigo=${encodeURIComponent(codigo)}&v=${v}`);
      if (!vivo) return;   // saiu da sala enquanto a resposta vinha
      falhas = 0;
      offset = r.agora_ms - Date.now();
      if (r.mudou) { st = r; v = r.v; desenhar(); }
      else if (st && st.sou_host && r.online !== undefined && r.online !== st.online) { st.online = r.online; const o = $("#svOnline", el); if (o) o.textContent = r.online; }
      autoHost();
    } catch (e) {
      falhas++;
      if (e.status === 404 || e.status === 403) { vivo = false; el.innerHTML = `<section class="painel"><h1>Arena de Química</h1><p>${esc(e.message)}</p><p><a class="btn" href="#/arena">Voltar</a></p></section>`; return; }
      if (falhas === 3) toast("Conexão instável: tentando de novo…", "erro");
    }
    if (vivo) timer = setTimeout(puxar, falhas ? Math.min(30000, 3000 * 2 ** (falhas - 1)) : document.hidden ? 10000 : 2500);   // com erro, espera cada vez mais
  }

  const restanteMs = () => {
    if (!st || st.estado !== "pergunta" || !st.tempo_q) return null;
    const f = st.sou_host ? (st.tempo_maximo === null ? null : st.tempo_maximo / st.tempo_q) : (st.eu ? st.eu.fator_tempo : 1);
    if (f === null) return null;
    return st.q_inicio_ms + st.tempo_q * f * 1000 - (Date.now() + offset);
  };
  function tic(){
    const c = $("#svTempo", el);
    if (c && st && !st.pausada) {
      const r = restanteMs();
      if (r === null) c.textContent = "sem limite";
      else { const s = Math.max(0, Math.ceil(r / 1000)); c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; c.classList.toggle("alerta", s <= 5);
        if (s === 0 && !st.sou_host) $$(".alt", el).forEach(b => { b.disabled = true; }); }
    }
    autoHost();
  }

  /* host: fecha a questão sozinho quando todos responderam ou o tempo (com as adaptações) acabou */
  async function autoHost(){
    if (!st || !st.sou_host || !autoFechar || st.estado !== "pergunta" || st.pausada || autoRevelado === st.pos || enviando) return;
    const todos = st.esperados > 0 && st.respondidas >= st.esperados;
    const r = restanteMs();
    if (todos || (r !== null && r < -1500)) { autoRevelado = st.pos; acao("revelar"); }
  }
  async function acao(a, extra = {}){
    if (enviando) return; enviando = true;
    try { await sala(a, { codigo, ...extra }); v = 0; clearTimeout(timer); await puxar(); }
    catch (e) { msgErro(e); } finally { enviando = false; }
  }

  /* ----- desenho ----- */
  function cab(){
    return `<div class="sv-cab"><div><p class="dica" style="margin:0">🏟️ ARENA DE QUÍMICA${st.modo === "cooperativo" ? " · 🤝 COOPERATIVO" : st.modo === "equipes" ? " · EQUIPES" : ""}</p>
      <h1 style="margin:2px 0">${esc(st.nome)}</h1><p class="dica" style="margin:0">Prof. ${esc(st.professor)}${st.turma ? ` · Turma: ${esc(st.turma)}` : ""}</p></div>
      <div style="text-align:right"><span class="sv-codigo" aria-label="Código da sala">${esc(st.codigo)}</span>
      ${st.precisa_entrar ? "" : `<p class="dica" style="margin:4px 0 0">👥 ${st.n_participantes} participante(s) · <span id="svOnline">${st.online}</span> on-line</p>`}</div></div>`;
  }
  function desenhar(){
    if (!st) return;
    const mudouQ = st.estado !== ultimoEstado || st.pos !== ultimaPos;
    if (mudouQ && st.estado === "pergunta" && !st.sou_host) { som("clique"); anunciar(`Questão ${st.pos + 1} de ${st.total}.`); }
    if (mudouQ && st.estado === "revelada" && !st.sou_host && st.item && st.item.correta !== undefined && st.item.acertei !== undefined) som(st.item.acertei ? "acerto" : "erro");
    if (mudouQ && st.estado === "fim" && !st.sou_host) som("fim");
    ultimoEstado = st.estado; ultimaPos = st.pos;
    const foco = document.activeElement && el.contains(document.activeElement) && document.activeElement.id;
    if (st.precisa_entrar || (!st.sou_host && !st.eu)) el.innerHTML = `<section class="painel brilho">${cab()}${formEntrar()}</section>`;
    else if (st.sou_host) el.innerHTML = `<section class="painel brilho">${cab()}${host()}</section>${participantes(true)}`;
    else el.innerHTML = `<section class="painel brilho">${cab()}${aluno()}</section>${st.estado !== "fim" ? participantes(false) : ""}`;
    ligar();
    if (foco && $("#" + foco, el)) $("#" + foco, el).focus();
    if (mudouQ && (st.estado === "pergunta" || st.estado === "fim")) { const h = $("#svQ", el) || $("h2", el); if (h && !st.sou_host) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
    tic();
  }

  function formEntrar(){
    if (st.estado === "fim") return `<p>Esta atividade já terminou.</p><p><a class="btn" href="#/arena">Voltar</a></p>`;
    return `<form id="svEntrar"><h2>Entrar na sala</h2>
      ${st.modo !== "individual" ? `<fieldset><legend>Escolha a sua ${st.modo === "cooperativo" ? "equipe (vocês enviam uma resposta juntos)" : "equipe"}</legend>
        ${st.equipes.map((n, k) => `<label class="tg"><input type="radio" name="equipe" value="${k}" required> ${esc(n)} <small class="dica">(${st.membros[k] || 0} pessoa(s))</small></label>`).join("")}</fieldset>` : ""}
      ${st.ranking === "sim" ? `<label class="tg"><input type="checkbox" name="mostrar_nome"> Mostrar meu nome no ranking (sem marcar, apareço como “Participante”)</label>` : `<p class="dica">O ranking desta sala está desligado: ninguém vê o seu nome nem a sua pontuação.</p>`}
      ${st.estado !== "lobby" ? `<p class="dica">A atividade já começou: você entra a partir da questão atual.</p>` : ""}
      <p class="btns"><button class="btn pri grande">Entrar</button> <a class="btn" href="#/arena">Cancelar</a></p></form>`;
  }

  function questaoHTML(it, host){
    const marca = k => it.correta !== undefined ? (k === it.correta ? " certa" : (it.minha === k ? " errada" : "")) : (it.minha === k ? " marcada" : "");
    const dist = it.distribuicao, tot = dist ? dist.reduce((a, b) => a + b, 0) : 0;
    return `<article class="q-card" style="margin-top:12px"><div class="q-meta"><span class="selo aura">Questão ${it.pos + 1} de ${st.total}</span><span class="selo">${esc(ctx.eixo(it.eixo).curto)}</span>
        <button type="button" class="btn peq" id="svOuvir">🔊 Ouvir</button></div>
      <h2 class="q-enun" id="svQ">${rico(it.enunciado)}</h2>${it.contexto ? `<div class="q-contexto">${rico(it.contexto)}</div>` : ""}${midiaHTML(it.midia)}
      <div class="alts" role="group" aria-label="Alternativas">${it.alternativas.map((a, k) => `<button type="button" class="alt${marca(k)}" data-alt="${k}" ${host || it.minha !== undefined || st.estado !== "pergunta" || st.pausada ? "disabled" : ""} aria-pressed="${it.minha === k}">
        <span class="letra" aria-hidden="true">${LETRAS[k]}</span><span><span class="so-leitor">Alternativa ${LETRAS[k]}: </span>${rico(a)}</span>
        ${dist ? `<span class="dist">${dist[k]}${tot ? ` · ${Math.round(100 * dist[k] / tot)}%` : ""}</span>` : ""}${it.correta === k ? `<span class="marca-res">✓</span>` : ""}</button>`).join("")}</div>
    </article>`;
  }

  function host(){
    if (st.estado === "lobby") return `<div class="sv-lobby-host" style="margin-top:12px"><div id="svQr" class="qr" aria-label="QR Code com o link da sala"></div>
      <div><p>Peça para a turma abrir o <b>Farm Atômico → Arena</b> e digitar:</p><span class="sv-codigo gigante">${esc(st.codigo)}</span>
        <p class="dica">${esc(link)}</p>
        <ul class="lst dica"><li>Modo: ${MODO_NOME[st.modo]} · ${st.total} questões · ${st.tempo_q ? st.tempo_q + " s por questão" : "sem limite de tempo"} · ${st.pontos_base} pontos${st.bonus_vel ? " + bônus por rapidez" : ""}</li>
          <li>Gabarito: ${GAB_NOME[st.gabarito]} · Ranking: ${st.ranking === "sim" ? "ligado" : "desligado"}</li></ul>
        <div class="sv-ctrl"><button type="button" class="btn pri grande" id="svIniciar" ${st.n_participantes ? "" : "disabled"}>▶ Iniciar desafio</button>
          <button type="button" class="btn" id="svCopiar">📋 Copiar link</button><button type="button" class="btn" id="svTela">⛶ Tela cheia</button>
          ${st.modo !== "individual" ? `<button type="button" class="btn" id="svAutoEq">🔀 Distribuir equipes</button>` : ""}<button type="button" class="btn perigo" id="svExcluir">Excluir sala</button></div>
        ${st.n_participantes ? "" : `<p class="dica">Esperando o primeiro estudante entrar…</p>`}</div></div>`;
    if (st.estado === "fim") return fimHost();
    const it = st.item;
    const r = st.respondidas, e = st.esperados;
    return `<div class="sv-ctrl" role="toolbar" aria-label="Controles do professor">
        <span><b>⏱ <span id="svTempo" class="cronometro">—</span></b></span>
        <span>📨 <b>${r}/${e}</b> ${st.modo === "cooperativo" ? "equipes responderam" : "responderam"}</span>
        ${st.estado === "pergunta" ? (st.pausada ? `<button type="button" class="btn" id="svRetomar">▶ Retomar</button>` : `<button type="button" class="btn" id="svPausar">⏸ Pausar</button>`)
          + `<button type="button" class="btn pri" id="svRevelar">✔ Fechar questão${st.gabarito === "final" ? "" : " e mostrar gabarito"}</button>`
          : `<button type="button" class="btn pri" id="svProxima">${st.pos + 1 >= st.total ? "🏁 Ver resultado final" : "Próxima questão →"}</button>`}
        <button type="button" class="btn perigo" id="svEncerrar">Encerrar</button>
        <label class="tg" style="margin:0"><input type="checkbox" id="svAuto" ${autoFechar ? "checked" : ""}> fechar sozinho quando todos responderem ou o tempo acabar</label>
      </div>
      <div class="prog" aria-hidden="true"><span style="width:${e ? Math.round(100 * r / e) : 0}%"></span></div>
      ${st.pausada ? `<p class="selo alerta">⏸ Pausado: o cronômetro dos estudantes parou.</p>` : ""}
      ${it ? questaoHTML(it, true) : ""}
      ${st.estado === "revelada" && it ? `<div class="feed neutro"><p class="f-tit">Resposta correta: ${LETRAS[it.correta]}</p><p>${rico(it.explicacao)}</p>
        <p class="dica">${it.acertos !== undefined ? `${it.acertos} de ${r} acertaram.` : ""}${st.gabarito === "final" ? " Os estudantes ainda não veem o gabarito (só no final)." : ""}</p></div>` : ""}
      ${st.modo !== "individual" && st.estado === "revelada" ? placar() : ""}`;
  }

  function placar(){
    const max = Math.max(1, ...st.placar);
    return `<section class="placar-eq" aria-label="Placar das equipes"><h3>Placar das equipes</h3>${st.equipes.map((n, k) => `<div class="eq-l ${st.eu && st.eu.equipe === k ? "minha" : ""}">
      <span>${esc(n)}</span><span class="b-trilho" aria-hidden="true"><span class="b-barra" style="width:${100 * st.placar[k] / max}%"></span></span><b>${num(st.placar[k])}</b>
      <span class="ganho">${st.ultimo_ganho[k] ? "+" + num(st.ultimo_ganho[k]) : ""}</span></div>`).join("")}</section>`;
  }

  function fimHost(){
    const c = st.coletivo || {};
    return `<h2>🏁 Resultado final</h2>
      <div class="numeros"><div class="num"><b>${st.n_participantes}</b><span>participantes</span></div><div class="num"><b>${c.itens}</b><span>questões</span></div>
        <div class="num"><b>${c.respostas}</b><span>respostas</span></div><div class="num ok"><b>${c.pct}%</b><span>acertos da turma</span></div></div>
      ${st.modo !== "individual" ? placar() : ""}
      <div class="grade2"><section><h3>Acertos por questão</h3>${barras((st.por_item || []).map((x, k) => ({ rotulo: `${k + 1}. ${semTags(x.enunciado).slice(0, 50)}`, valor: x.respostas ? x.pct : null, extra: `${x.acertos}/${x.respostas}` })))}</section>
        <section><h3>${st.ranking === "sim" ? "Ranking" : "Participantes (só você vê)"}</h3><ol class="ranking">${(st.ranking_lista || []).map(p => `<li>${avatar(p.avatar, p.cor, 28)} ${esc(p.nome)}${st.modo !== "individual" ? ` <small class="dica">${esc(st.equipes[p.equipe] || "")}</small>` : ""} <b>${num(p.pontos)} pts · ${p.acertos}/${c.itens}</b></li>`).join("")}</ol></section></div>
      <details><summary>Distribuição das respostas por questão</summary><div class="tabela-box"><table class="tab"><thead><tr><th>#</th><th>Questão</th>${LETRAS.split("").map(l => `<th>${l}</th>`).join("")}<th>Acertos</th></tr></thead><tbody>
        ${(st.por_item || []).map((x, k) => `<tr><td>${k + 1}</td><td>${esc(semTags(x.enunciado).slice(0, 90))}</td>${x.distribuicao.map((d, j) => `<td ${j === x.correta ? 'style="color:var(--ok);font-weight:900"' : ""}>${d}${j === x.correta ? " ✓" : ""}</td>`).join("")}${"<td></td>".repeat(5 - x.distribuicao.length)}<td>${x.pct}%</td></tr>`).join("")}</tbody></table></div></details>
      <p class="btns nao-imprimir"><button type="button" class="btn" onclick="print()">🖨️ Imprimir / PDF</button><a class="btn" href="#/professor">📊 Painel do professor</a><a class="btn" href="#/arena">Nova sala</a><button type="button" class="btn perigo" id="svExcluir">Excluir sala</button></p>
      <p class="dica">As respostas já entraram no histórico de cada estudante e nos gráficos do painel do professor.</p>`;
  }

  function aluno(){
    const eq = st.modo !== "individual" && st.eu ? `<p class="selo aura">${st.modo === "cooperativo" ? "🤝" : "👥"} ${esc(st.equipes[st.eu.equipe])}</p>` : "";
    if (st.estado === "lobby") return `${eq}<div class="espera"><p style="font-size:3rem;margin:0" aria-hidden="true">⚛️</p><p class="grande">Você está na sala!</p><p>Aguarde o(a) professor(a) iniciar o desafio.</p>
      ${st.eu.fator_tempo === null ? `<p class="dica">Para você não há limite de tempo.</p>` : st.eu.fator_tempo > 1 ? `<p class="dica">Você terá ${Math.round((st.eu.fator_tempo - 1) * 100)}% de tempo a mais em cada questão.</p>` : ""}
      <p class="btns" style="justify-content:center"><button type="button" class="btn perigo peq" id="svSair">Sair da sala</button></p></div>`;
    if (st.estado === "fim") return fimAluno(eq);
    const it = st.item;
    if (!it) return `${eq}<div class="espera"><p class="grande">Aguarde…</p></div>`;
    let fb = "";
    if (it.minha !== undefined && it.correta === undefined) fb = `<div class="feed neutro"><p class="f-tit">📨 ${it.por_colega ? `Sua equipe respondeu ${LETRAS[it.minha]}.` : `Resposta ${LETRAS[it.minha]} enviada!`}</p><p>${st.gabarito === "final" ? "O gabarito aparece no final da atividade." : "Aguarde o(a) professor(a) fechar a questão."}</p></div>`;
    if (it.correta !== undefined && it.minha !== undefined) {
      const reservado = st.eu.reservado;
      fb = `<div class="feed ${it.acertei ? "ok" : "erro"}"><p class="f-tit">${it.acertei ? `✅ Acertou!${it.pontos ? ` <span class="aura-txt">+${num(it.pontos)}</span>` : ""}` : `❌ Não foi dessa vez${it.por_colega ? " (resposta da equipe)" : ""}.`}</p>
        ${!it.acertei && it.porque && it.porque[it.minha] ? `<p><b>Sobre a ${LETRAS[it.minha]}:</b> ${rico(it.porque[it.minha])}</p>` : ""}
        <p><b>Correta: ${LETRAS[it.correta]}.</b> ${rico(it.explicacao)}</p>${reservado ? "" : ""}</div>`;
    } else if (it.correta !== undefined) fb = `<div class="feed neutro"><p class="f-tit">Você não respondeu esta. Correta: ${LETRAS[it.correta]}</p><p>${rico(it.explicacao)}</p></div>`;
    else if (st.estado === "revelada") fb = `<div class="feed neutro"><p class="f-tit">Questão fechada.</p><p>O gabarito aparece no final. Aguarde a próxima questão.</p></div>`;
    return `${eq}<div class="sv-ctrl"><span><b>⏱ <span id="svTempo" class="cronometro" role="timer">—</span></b></span>
        <span>📨 ${st.respondidas}/${st.esperados} ${st.modo === "cooperativo" ? "equipes" : ""} responderam</span>
        ${st.modo === "cooperativo" && it.minha === undefined ? `<span class="dica">Conversem e enviem <b>uma</b> resposta pela equipe.</span>` : ""}
        <button type="button" class="btn perigo peq" id="svSair" style="margin-left:auto">🚪 Sair</button></div>
      ${st.pausada ? `<div class="espera"><p style="font-size:2.4rem;margin:0" aria-hidden="true">⏸</p><p class="grande">Pausado pelo(a) professor(a)</p><p>O cronômetro parou.</p></div>` : questaoHTML(it, false)}
      <div aria-live="polite">${fb}</div>`;
  }

  function fimAluno(eq){
    const m = st.meu || {};
    const pct = m.total ? Math.round(100 * m.acertos / m.total) : 0;
    const lista = st.ranking_lista || [];
    return `${eq}<h2>🏁 Fim do desafio!</h2>
      <div class="numeros"><div class="num"><b>${m.total}</b><span>questões</span></div><div class="num ok"><b>${m.acertos}</b><span>acertos</span></div>
        <div class="num erro"><b>${m.respondidas - m.acertos}</b><span>erros</span></div><div class="num"><b>${m.total - m.respondidas}</b><span>sem resposta</span></div>
        <div class="num"><b>${pct}%</b><span>aproveitamento</span></div><div class="num aura"><b>+${num(m.pontos)}</b><span>Aura</span></div></div>
      <p>${pct >= 70 ? "Excelente participação!" : "Obrigado por participar! Revise as questões abaixo: cada uma traz a explicação."} A turma acertou ${st.coletivo ? st.coletivo.pct : 0}% no total.</p>
      ${st.modo !== "individual" ? placar() : ""}
      ${st.ranking === "sim" && lista.length > 1 ? `<h3>Ranking</h3><ol class="ranking">${lista.slice(0, 10).map(p => `<li class="${p.eu ? "eu" : ""}">${avatar(p.avatar, p.cor, 28)} ${esc(p.nome)} <b>${num(p.pontos)}</b></li>`).join("")}</ol>` : ""}
      <h3>📋 Correção comentada</h3><ol class="revisao">${(m.detalhes || []).map(d => `<li class="${d.escolha === null ? "nr" : d.acertou ? "ok" : "erro"}"><p>${rico(d.enunciado)}</p>
        <p>${d.escolha === null ? "— Sem resposta" : d.acertou ? `✅ ${LETRAS[d.escolha]} (correta)` : `❌ ${LETRAS[d.escolha]}; correta: <b>${LETRAS[d.correta]}</b>`} — ${rico(d.alternativas[d.correta])}</p>
        <details><summary>Ver explicação</summary>${d.escolha !== null && !d.acertou && d.porque && d.porque[d.escolha] ? `<p><b>Sobre a ${LETRAS[d.escolha]}:</b> ${rico(d.porque[d.escolha])}</p>` : ""}<p>${rico(d.explicacao)}</p>
          <p><a href="#/laboratorio/${esc(d.eixo)}">📖 Revisar no Laboratório</a></p></details></li>`).join("")}</ol>
      <div id="svAutoaval"></div><p class="btns"><a class="btn" href="#/evolucao">📈 Central de Evolução</a><a class="btn" href="#/inicio">Início</a></p>`;
  }

  function participantes(host){
    if (!st.participantes || !st.participantes.length) return "";
    const grupos = st.modo !== "individual" ? st.equipes.map((n, k) => [n, st.participantes.filter(p => p.equipe === k)]) : [["", st.participantes]];
    return `<section class="painel parts" aria-label="Participantes"><h2>👥 Participantes (${st.participantes.length})</h2>
      ${host ? `<p class="dica">♿ Ícones = ajustes de acessibilidade que o estudante ligou (o tipo de deficiência nunca aparece). ⏳ = tempo adicional nesta sala.</p>` : ""}
      ${grupos.map(([n, ps]) => `${n ? `<h3>${esc(n)}</h3>` : ""}<ul>${ps.map(p => `<li class="${p.eu ? "eu" : ""} ${p.respondeu && st.estado === "pergunta" ? "resp" : ""}">
        <span class="on ${p.online ? "sim" : ""}" title="${p.online ? "on-line" : "fora da sala"}"></span>${avatar(p.avatar, p.cor, 24)} ${esc(p.nome)}
        ${st.estado === "pergunta" && p.respondeu ? `<small aria-label="respondeu">✔</small>` : ""}
        ${host && p.ajustes.length ? `<small title="${esc(p.ajustes.join(", "))}">${p.ajustes.map(a => ICONE_AJ[a] || "♿").join("")}</small>` : ""}${host && p.mais_tempo ? `<small>⏳${esc(p.mais_tempo)}</small>` : ""}
        ${host && st.estado !== "fim" ? `<button type="button" class="btn peq perigo" data-rem="${p.id}" aria-label="Remover ${esc(p.nome)}" style="min-height:26px;padding:0 6px">×</button>` : ""}</li>`).join("")}</ul>`).join("")}
    </section>`;
  }

  function ligar(){
    const q = id => $("#" + id, el);
    q("svEntrar") && (q("svEntrar").onsubmit = async e => {
      e.preventDefault();
      const f = e.target;
      try { const r = await sala("entrar", { codigo, equipe: f.equipe ? +f.equipe.value : 0, mostrar_nome: f.mostrar_nome ? f.mostrar_nome.checked : false }); if (r.aviso) toast(r.aviso); v = 0; clearTimeout(timer); puxar(); }
      catch (x) { msgErro(x); }
    });
    $$("[data-alt]", el).forEach(b => b.onclick = async () => {
      if (enviando) return;
      const k = +b.dataset.alt;
      if (st.modo === "cooperativo" && !(await confirmar("Enviar pela equipe?", `<p>A alternativa <b>${LETRAS[k]}</b> vai valer para toda a equipe. Vocês combinaram?</p>`, "Enviar"))) return;
      enviando = true; $$(".alt", el).forEach(x => { x.disabled = true; }); b.classList.add("marcada");
      try {
        const r = await sala("responder", { codigo, escolha: k });
        if (r.acertou !== undefined) { som(r.acertou ? "acerto" : "erro"); if (r.acertou && r.pontos) estouro(`+${r.pontos}`); } else som("clique");
        v = 0;
      } catch (x) { msgErro(x); v = 0; }
      finally { enviando = false; clearTimeout(timer); puxar(); }
    });
    q("svOuvir") && (q("svOuvir").onclick = () => { const it = st.item; ler(semTags(it.enunciado) + ". " + it.alternativas.map((a, k) => `${LETRAS[k]}: ${semTags(a)}`).join(". ")); });
    q("svIniciar") && (q("svIniciar").onclick = () => acao("iniciar"));
    q("svPausar") && (q("svPausar").onclick = () => acao("pausar"));
    q("svRetomar") && (q("svRetomar").onclick = () => acao("retomar"));
    q("svRevelar") && (q("svRevelar").onclick = () => { autoRevelado = st.pos; acao("revelar"); });
    q("svProxima") && (q("svProxima").onclick = () => acao("proxima"));
    q("svAuto") && (q("svAuto").onchange = e => { autoFechar = e.target.checked; });
    q("svAutoEq") && (q("svAutoEq").onclick = () => acao("equipes_auto"));
    q("svEncerrar") && (q("svEncerrar").onclick = async () => { if (await confirmar("Encerrar a atividade?", `<p>A questão aberta será descartada e os resultados serão gravados.</p>`, "Encerrar")) acao("encerrar"); });
    q("svExcluir") && (q("svExcluir").onclick = async () => {
      if (!(await confirmar("Excluir a sala?", `<p>A sala some da sua lista. As respostas já gravadas continuam no histórico dos estudantes.</p>`, "Excluir"))) return;
      try { await sala("excluir", { codigo }); vivo = false; location.hash = "#/arena"; } catch (e) { msgErro(e); }
    });
    q("svSair") && (q("svSair").onclick = async () => {
      if (st.estado !== "lobby" && !(await confirmar("Sair do desafio?", `<p>A turma continua, e o que você já respondeu fica no seu histórico.</p><p>Enquanto o desafio não terminar, dá para voltar com o código <b>${esc(codigo)}</b>.</p>`, "Sair"))) return;
      // sai na hora, mesmo com a internet ruim: ninguém fica preso esperando o servidor
      vivo = false; clearTimeout(timer); location.hash = "#/arena";
      try { await sala("sair", { codigo }); toast("Você saiu da sala.", "ok", 2500); }
      catch (e) { if (e.status !== 404) toast("Você saiu neste aparelho, mas o servidor não confirmou: " + esc(e.message), "erro", 7000); }
    });
    q("svCopiar") && (q("svCopiar").onclick = async () => { try { await navigator.clipboard.writeText(link); toast("Link copiado.", "ok", 1800); } catch (e) { toast(esc(link), "info", 8000); } });
    q("svTela") && (q("svTela").onclick = () => document.documentElement.requestFullscreen?.().catch(() => {}));
    $$("[data-rem]", el).forEach(b => b.onclick = async () => { if (await confirmar("Remover participante?", st.modo === "cooperativo" ? "<p>Ele(a) sai da sala. As respostas que enviou pela equipe continuam valendo para a equipe.</p>" : "<p>As respostas dele(a) nesta sala serão apagadas.</p>", "Remover")) acao("remover", { usuario_id: +b.dataset.rem }); });
    if (q("svQr")) import("../lib/qrcode/qrcode.js").then(({ default: qrcode }) => { const x = qrcode(0, "M"); x.addData(link); x.make(); const b = q("svQr"); if (b) b.innerHTML = x.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); });
    if (q("svAutoaval") && !q("svAutoaval").dataset.ok) {
      q("svAutoaval").dataset.ok = 1;
      formAutoavaliacao(q("svAutoaval"), ctx, { tentativa_id: st.meu && st.meu.tentativa_id, modo: "sala", eixosSugeridos: [...new Set((st.meu.detalhes || []).filter(d => !d.acertou).map(d => d.eixo))].slice(0, 3) });
      document.dispatchEvent(new CustomEvent("fa:atualizar"));
    }
  }

  el.innerHTML = `<div class="carregando"><span class="spin"></span> Conectando à sala ${esc(codigo)}…</div>`;
  puxar();
  relogio = setInterval(tic, 500);
  const vis = () => { if (!document.hidden && vivo) { clearTimeout(timer); puxar(); } };
  document.addEventListener("visibilitychange", vis);
  return { desmontar(){ vivo = false; clearTimeout(timer); clearInterval(relogio); document.removeEventListener("visibilitychange", vis); } };
}
