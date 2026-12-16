/* =========================================================
   GeoMol Quest · Salas ao vivo
   O professor é o HOST: cria a sala, mostra código e QR Code, inicia, pausa,
   revela, avança e encerra. Os estudantes entram com o código no próprio aparelho.
   Sincronização: consulta a cada 1,5 s; o servidor só envia dados quando a versão muda.
   ========================================================= */
import { $, $$, esc, api, msgErro, toast, confirmar, TOPICOS, NIVEIS, barras, ler } from "./util.js";
import { montarQuiz } from "./arena.js";
import { DESAFIOS_PADRAO, NOMES_FORMA, miniConstrutor } from "./construtor.js";

const ARQ = "geomol-sala.php";
const sala = (acao, corpo, extra = "") => api(acao, corpo, ARQ, extra);
const AJ_ICONE = { tempo: "⏳ mais tempo", voz: "🔊 voz", libras: "🤟 Libras", legendas: "💬 legendas", fonte: "🔠 fonte", contraste: "◐ contraste", alvos: "👆 botões grandes", leitura: "📖 leitura", foco: "⌨️ teclado", movimento: "🧘 sem animação", cores: "🔷 cores", brilho: "🌙 brilho" };
const MODOS = { individual: "Individual", equipes: "Equipes", colaborativo: "Colaborativo (turma toda)" };

export async function montar(el, ctx, params, rota){
  if (rota === "sala" && params[0]) return salaAoVivo(el, ctx, params[0].toUpperCase());
  return hub(el, ctx);
}

/* ---------- entrada e criação ---------- */
async function hub(el, ctx){
  const { D, S } = ctx;
  const prof = ctx.ehProfessor();
  el.innerHTML = `
  <div class="tit-linha"><h1>👥 Salas ao vivo</h1><p class="sub">Atividades em tempo real com a turma. O(a) professor(a) é o host e controla o ritmo.</p></div>
  <div class="grade2">
    <form class="painel" id="slEntrar">
      <h2>Entrar numa sala</h2>
      <label class="campo">Código da sala (6 letras/números)<input id="slCod" maxlength="6" autocomplete="off" autocapitalize="characters" inputmode="text" placeholder="EX.: K7MPQ2" required></label>
      <label class="tg"><input type="checkbox" id="slNome"> Mostrar meu nome para a turma no ranking da sala</label>
      <p class="dica">Sem marcar, você aparece como “Participante N” para os colegas. O(a) professor(a) sempre vê seu nome.</p>
      <button class="btn pri" type="submit">Continuar</button>
      <div id="slEquipe"></div>
    </form>
    <section class="painel">
      ${prof ? `<h2>Criar sala (host)</h2><p>Monte uma atividade ao vivo de quiz ou de construção de moléculas.</p>
        <button type="button" class="btn pri" id="slNova">➕ Nova sala</button>
        <h3 class="h3">Minhas salas</h3><div id="slMinhas"><p class="dica">Carregando…</p></div>`
      : `<h2>Como funciona</h2><ul class="lst"><li>O(a) professor(a) mostra o código ou o QR Code.</li><li>Você entra, escolhe a equipe (se houver) e espera o início.</li>
         <li>Cada item tem tempo; depois da resposta, todos veem a explicação.</li><li>Seus acertos vão para o seu histórico e geram XP.</li></ul>
         <p class="dica">É professor(a)? Peça o perfil em <a href="#/estudante">Meu espaço</a>.</p>`}
    </section>
  </div>
  <section class="painel" id="slForm" hidden></section>`;

  const params = new URLSearchParams(location.hash.split("?")[1] || "");
  if (params.get("c")) $("#slCod").value = params.get("c");

  $("#slEntrar").addEventListener("submit", async e => {
    e.preventDefault();
    const cod = $("#slCod").value.trim().toUpperCase();
    if (cod.length !== 6) { toast("O código tem 6 caracteres.", "info"); return; }
    const mostrar = $("#slNome").checked;
    try {
      let st = null;
      try { st = await sala("estado", null, `&codigo=${cod}`); } catch (x) { if (x.status !== 403) throw x; }
      if (st && st.sou_host) { location.hash = "#/sala/" + cod; return; }
      if (st && st.eu) { location.hash = "#/sala/" + cod; return; }
      if (st && st.modo === "equipes") {
        $("#slEquipe").innerHTML = `<fieldset class="equipes-esc"><legend>Escolha sua equipe</legend>${st.equipes.map((n, i) => `<button type="button" class="btn" data-eq="${i}">${esc(n)} <small>(${st.membros[i]})</small></button>`).join("")}</fieldset>`;
        $$("[data-eq]", el).forEach(b => b.addEventListener("click", async () => {
          try { await sala("entrar", { codigo: cod, equipe: +b.dataset.eq, mostrar_nome: mostrar }); location.hash = "#/sala/" + cod; } catch (x) { msgErro(x); }
        }));
        return;
      }
      await sala("entrar", { codigo: cod, equipe: 0, mostrar_nome: mostrar });
      location.hash = "#/sala/" + cod;
    } catch (x) { msgErro(x); }
  });

  if (!prof) return;
  const minhas = async () => {
    try {
      const r = await sala("minhas");
      $("#slMinhas").innerHTML = r.salas.length ? `<ul class="lst salas-l">${r.salas.slice(0, 12).map(s => `<li><a href="#/sala/${s.codigo}"><b>${esc(s.codigo)}</b> ${esc(s.nome)}</a>
        <small>${esc(s.modulo === "construtor" ? "construção" : "quiz")} · ${esc(MODOS[s.modo] || s.modo)} · ${s.participantes} part. · ${esc({ lobby: "aguardando", pergunta: "em andamento", revelada: "em andamento", fim: "encerrada" }[s.estado] || s.estado)}</small></li>`).join("")}</ul>`
        : `<p class="dica">Você ainda não criou salas.</p>`;
    } catch (x) { $("#slMinhas").innerHTML = `<p class="dica">${esc(x.message)}</p>`; }
  };
  minhas();
  $("#slNova").addEventListener("click", () => formCriar($("#slForm"), ctx));

}

async function formCriar(box, ctx){
  const { D, S } = ctx;
  let turmas = [];
  try { turmas = (await api("turmas")).turmas; } catch (e) {}
  let itens = [];
  box.hidden = false;
  box.innerHTML = `<h2>➕ Nova sala ao vivo</h2>
  <form id="ncForm" class="form-grade">
    <label class="campo">Nome da atividade<input name="nome" maxlength="120" required placeholder="Ex.: Revisão VSEPR – 2º B"></label>
    <label class="sel">Nível<select name="nivel"><option value="medio" ${S.nivel === "medio" ? "selected" : ""}>Ensino Médio</option><option value="superior" ${S.nivel === "superior" ? "selected" : ""}>Ensino Superior</option></select></label>
    <label class="sel">Atividade<select name="modulo"><option value="quiz">Quiz</option><option value="construtor">Construção de moléculas</option></select></label>
    <label class="sel">Modo<select name="modo"><option value="individual">Individual</option><option value="equipes">Equipes</option><option value="colaborativo">Colaborativo (meta da turma)</option></select></label>
    <label class="campo" id="ncEqBox" hidden>Equipes (uma por linha, 2 a 8)<textarea name="equipes" rows="4">Equipe Azul\nEquipe Verde\nEquipe Laranja\nEquipe Roxa</textarea></label>
    <label class="sel">Tempo por item<select name="tempo"><option value="0">sem limite</option><option value="30">30 s</option><option value="45">45 s</option><option value="60" selected>60 s</option><option value="90">90 s</option><option value="120">120 s</option></select></label>
    <label class="campo">Duração máxima (min, 0 = sem limite)<input name="duracao" type="number" min="0" max="180" value="0"></label>
    <label class="campo">Máximo de participantes<input name="max" type="number" min="2" max="300" value="60"></label>
    <label class="sel">Turma (opcional)<select name="turma"><option value="">—</option>${turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label>
    <label class="tg"><input type="checkbox" name="ranking" checked> Mostrar o ranking individual para os estudantes (cada um escolhe se o nome aparece)</label>
    <fieldset class="nc-itens"><legend>Itens</legend><div id="ncItensCfg"></div><ol id="ncItens" class="lst itens-prev"></ol></fieldset>
    <p><button class="btn pri" type="submit">Criar sala</button> <button class="btn" type="button" id="ncCancelar">Cancelar</button></p>
  </form>`;
  const f = $("#ncForm", box);
  const cfgItens = () => {
    if (f.modulo.value === "quiz") {
      $("#ncItensCfg").innerHTML = `<div class="linha-campos"><label class="sel">Conteúdo<select id="ncTop"><option value="">todos</option>${Object.entries(D.topicos).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join("")}</select></label>
        <label class="sel">Quantidade<select id="ncN"><option>5</option><option selected>8</option><option>10</option><option>15</option><option>20</option></select></label>
        <button type="button" class="btn" id="ncGerar">🎲 Sortear questões</button></div>`;
      const gerar = () => {
        const top = $("#ncTop").value;
        itens = montarQuiz(D, f.nivel.value, { topicos: top ? [top] : null, n: +$("#ncN").value }).map(q => ({ ref: q.id, topico: q.topico, enunciado: q.enunciado, contexto: q.contexto,
          explicacao: q.explicacao, molecula: q.molecula, opcoes: q.opcoes, correta: q.correta }));
        listar();
      };
      $("#ncGerar").onclick = gerar; gerar();
    } else {
      const lista = DESAFIOS_PADRAO.filter(d => !d.sup || f.nivel.value === "superior");
      $("#ncItensCfg").innerHTML = `<p class="dica">Marque as formas que os estudantes devem montar:</p>${lista.map((d, i) => `<label class="tg"><input type="checkbox" class="ncD" value="${i}" ${i < 5 ? "checked" : ""}> ${esc(d.enunciado)}</label>`).join("")}`;
      const ler_ = () => { itens = $$(".ncD:checked", box).map(c => lista[+c.value]).map(d => ({ ref: "des:" + d.geometria + (d.E !== null ? ":" + d.E : ""), topico: "construcao", enunciado: d.enunciado, explicacao: d.dica, alvo: { geometria: d.geometria, E: d.E } })); listar(); };
      $$(".ncD", box).forEach(c => c.addEventListener("change", ler_)); ler_();
    }
  };
  const listar = () => {
    $("#ncItens").innerHTML = itens.map((it, i) => `<li><span>${esc(it.enunciado)}</span> <small>${esc(TOPICOS[it.topico] || it.topico)}</small>
      ${f.modulo.value === "quiz" ? `<button type="button" class="btn peq" data-rem="${i}" aria-label="Remover item ${i + 1}">✕</button>` : ""}</li>`).join("");
    $$("[data-rem]", box).forEach(b => b.onclick = () => { itens.splice(+b.dataset.rem, 1); listar(); });
  };
  f.modo.addEventListener("change", () => { $("#ncEqBox").hidden = f.modo.value !== "equipes"; });
  f.modulo.addEventListener("change", cfgItens);
  f.nivel.addEventListener("change", cfgItens);
  $("#ncCancelar").onclick = () => { box.hidden = true; box.innerHTML = ""; };
  f.addEventListener("submit", async e => {
    e.preventDefault();
    if (!itens.length) { toast("Inclua pelo menos um item.", "info"); return; }
    try {
      const r = await sala("criar", { nome: f.nome.value, nivel: f.nivel.value, modulo: f.modulo.value, modo: f.modo.value,
        equipes: f.equipes.value.split("\n").map(x => x.trim()).filter(Boolean), tempo: +f.tempo.value, duracao: +f.duracao.value, max: +f.max.value,
        turma_id: f.turma.value || null, ranking_publico: f.ranking.checked, itens });
      location.hash = "#/sala/" + r.codigo;
    } catch (x) { msgErro(x); }
  });
  cfgItens();
  box.scrollIntoView({ behavior: "smooth" });
}

/* ---------- sala ao vivo ---------- */
async function salaAoVivo(el, ctx, codigo){
  const { G } = ctx;
  let st = null, v = 0, offset = 0, parado = false, timerPoll = null, timerRel = null, mini = null, enviando = false, pedidoRevelar = -1, registrouSala = false;
  let autoRevelar = true;
  const agora = () => Date.now() + offset;
  const link = new URL("#/salas?c=" + codigo, location.href).href;

  el.innerHTML = `<div id="svRaiz"><div class="carregando"><span class="spin"></span> Entrando na sala ${esc(codigo)}…</div></div>`;
  const raiz = $("#svRaiz");

  let falhas = 0;
  async function poll(){
    if (parado) return;
    try {
      const r = await sala("estado", null, `&codigo=${codigo}&v=${v}`);
      if (parado) return;   // saiu da sala enquanto a resposta vinha
      offset = r.agora_ms - Date.now(); falhas = 0;
      if (r.mudou) { const antes = st; st = r; v = r.v; render(antes); }
    } catch (e) {
      falhas++;
      if (e.status === 404) { raiz.innerHTML = `<section class="painel"><h1>Sala não encontrada</h1><p>Ela pode ter sido excluída.</p><a class="btn" href="#/salas">Voltar</a></section>`; parado = true; return; }
      if (e.status === 403) { raiz.innerHTML = `<section class="painel"><h1>Entre na sala</h1><p>${esc(e.message)}</p><a class="btn pri" href="#/salas?c=${codigo}">Entrar com o código</a></section>`; parado = true; return; }
    }
    // servidor fora (ex.: banco sobrecarregado): espera cada vez mais, até 30 s, para não piorar a sobrecarga
    timerPoll = setTimeout(poll, falhas ? Math.min(30000, 3000 * 2 ** (falhas - 1)) : document.hidden ? 10000 : 2500);
  }
  const acao = async (a, corpo = {}) => { try { await sala(a, { codigo, ...corpo }); v = 0; clearTimeout(timerPoll); poll(); } catch (e) { msgErro(e); } };

  function tempoRestante(){
    if (!st || !st.tempo_q || st.estado !== "pergunta") return null;
    const lim = st.sou_host ? st.tempo_maximo : st.tempo_q * (st.eu ? st.eu.fator_tempo : 1);
    const ref = st.pausada ? st._pausaAgora || agora() : agora();
    return Math.max(0, Math.ceil((st.q_inicio_ms + lim * 1000 - ref) / 1000));
  }
  function relogio(){
    const t = tempoRestante(), elT = $("#svTempo");
    if (elT && t !== null) { elT.textContent = `⏱ ${t}s`; elT.classList.toggle("alerta", t <= 5); }
    if (st && st.fim_ms && $("#svFim")) { const m = Math.max(0, Math.round((st.fim_ms - agora()) / 1000)); $("#svFim").textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; }
    if (st && st.sou_host && st.estado === "pergunta" && !st.pausada && autoRevelar && pedidoRevelar !== st.pos) {
      const todos = st.n_participantes > 0 && st.respondidas >= st.n_participantes;
      if (todos || (t !== null && t <= 0 && agora() > st.q_inicio_ms + (st.tempo_maximo + 2) * 1000)) { pedidoRevelar = st.pos; acao("revelar"); }
    }
    if (st && !st.sou_host && st.estado === "pergunta" && t === 0 && !st.item?.minha) $$(".alt", raiz).forEach(b => b.disabled = true);
  }

  function cabecalho(){
    return `<div class="sv-cab">
      <div><h1 class="sv-nome">${esc(st.nome)}</h1><p class="dica">${esc(NIVEIS[st.nivel])} · ${st.modulo === "construtor" ? "Construção" : "Quiz"} · ${esc(MODOS[st.modo])}${st.duracao_min ? ` · termina em <b id="svFim">—</b>` : ""}</p></div>
      <div class="sv-codigo" aria-label="Código da sala">${esc(st.codigo)}</div>
    </div>`;
  }
  function itemHtml(host){
    const it = st.item; if (!it) return "";
    const revelada = st.estado === "revelada";
    let corpo = "";
    if (it.tipo === "multipla") {
      const minha = it.minha ? it.minha.escolha : -1;
      corpo = `<div class="alts">${it.opcoes.map((o, k) => {
        const cls = revelada ? (k === it.correta ? "certa" : (k === minha ? "errada" : "")) : (k === minha ? "marcada" : "");
        const dist = revelada && it.distribuicao ? `<span class="dist">${it.distribuicao[k]}</span>` : "";
        return `<button type="button" class="alt ${cls}" data-k="${k}" ${host || revelada || minha >= 0 || st.pausada ? "disabled" : ""}><span class="letra">${"ABCDE"[k]}</span><span>${esc(o)}</span>${dist}</button>`;
      }).join("")}</div>`;
    } else if (!host) {
      corpo = it.minha ? `<p class="enviada">✅ Estrutura enviada: ${esc(it.minha.central)} com ${it.minha.n} ligante(s) e ${it.minha.E} par(es) isolado(s)${it.minha.forma ? ` → ${esc(NOMES_FORMA[it.minha.forma] || it.minha.forma)}` : ""}.</p>`
        : revelada ? "" : `<div id="svMini"></div><button type="button" class="btn pri" id="svEnviar" ${st.pausada ? "disabled" : ""}>Enviar estrutura</button>`;
    }
    const rev = revelada ? `<div class="feed ${it.acertei === true ? "ok" : it.acertei === false ? "erro" : ""}">
      ${!host && it.acertei !== undefined ? `<p class="f-tit">${it.acertei ? "✅ Você acertou!" : "❌ Não foi dessa vez."}</p>` : !host && !it.minha ? `<p class="f-tit">Você não respondeu este item.</p>` : ""}
      ${it.alvo ? `<p>Forma pedida: <b>${esc(NOMES_FORMA[it.alvo.geometria] || it.alvo.geometria)}</b>${it.alvo.E !== null ? ` com ${it.alvo.E} par(es) isolado(s)` : ""}.</p>` : ""}
      ${it.explicacao ? `<p>${esc(it.explicacao)}</p>` : ""}<p class="dica">${it.acertos} de ${st.respondidas} resposta(s) corretas.</p></div>` : "";
    return `<section class="sv-item">
      <div class="qz-topo"><span class="chip">${it.pos + 1}/${st.total}</span><span class="chip">${esc(TOPICOS[it.topico] || it.topico)}</span>
        ${st.tempo_q && st.estado === "pergunta" ? `<span class="chip tempo" id="svTempo">⏱</span>` : ""}
        <span class="chip">${st.respondidas}/${st.n_participantes} responderam</span>
        <button type="button" class="btn peq" id="svOuvir">🔊</button></div>
      ${it.contexto ? `<p class="contexto">${esc(it.contexto)}</p>` : ""}
      <h2 class="enun">${esc(it.enunciado)}</h2>
      ${st.pausada ? `<p class="pausa">⏸ Atividade pausada pelo professor.</p>` : ""}
      ${corpo}${rev}</section>`;
  }
  function placarHtml(){
    if (st.modo === "individual") return "";
    if (st.modo === "colaborativo") {
      const tot = st.placar[0] || 0, max = 10 * Math.max(1, st.pos + (st.estado === "revelada" || st.estado === "fim" ? 1 : 0));
      return `<div class="colab"><p>🎯 Meta da turma: acertar juntos!</p>${barras([{ rotulo: "Aproveitamento coletivo", valor: Math.round(100 * tot / max) }])}</div>`;
    }
    const mx = Math.max(1, ...st.placar);
    return `<div class="placar-eq grande">${st.equipes.map((n, i) => `<div class="eq-l ${st.eu && st.eu.equipe === i ? "minha" : ""}"><span>${esc(n)} <small>(${st.membros[i]})</small></span>
      <span class="b-trilho"><span class="b-barra" style="width:${100 * st.placar[i] / mx}%"></span></span><b>${st.placar[i]}</b>${st.ultimo_ganho[i] && st.estado === "revelada" ? `<small class="ganho">+${st.ultimo_ganho[i]}</small>` : ""}</div>`).join("")}</div>`;
  }
  function participantesHtml(host){
    return `<details class="parts" ${host ? "open" : ""}><summary>👥 ${st.n_participantes} participante(s)${st.max ? ` de ${st.max}` : ""}</summary><ul class="lst">
      ${st.participantes.map(p => `<li class="${p.eu ? "eu" : ""}">${p.respondeu && st.estado === "pergunta" ? "✅ " : ""}${esc(p.nome)}${st.modo === "equipes" ? ` <small>· ${esc(st.equipes[p.equipe])}</small>` : ""}
        ${host && p.ajustes.length ? `<small class="ajustes" title="Ajustes de acessibilidade ligados">${p.ajustes.map(a => AJ_ICONE[a] || a).join(" · ")}</small>` : ""}
        ${host ? `<button type="button" class="btn peq" data-rem="${p.id}" aria-label="Remover ${esc(p.nome)}">✕</button>` : ""}</li>`).join("") || "<li>Ninguém entrou ainda.</li>"}</ul></details>`;
  }
  function fimHtml(host){
    const rk = st.ranking || [];
    return `<section class="sv-fim">
      <h2>🏁 Atividade encerrada</h2>
      ${st.modo === "equipes" ? `<div class="placar-final">${st.equipes.map((n, i) => ({ n, p: st.placar[i] })).sort((a, b) => b.p - a.p).map((x, i) => `<p class="${i ? "" : "venc"}">${i ? "" : "🏆 "}${esc(x.n)}: <b>${x.p}</b></p>`).join("")}</div>` : ""}
      <p>Resultado coletivo: <b>${st.coletivo.pct}%</b> de acertos (${st.coletivo.acertos} de ${st.coletivo.respostas} respostas).</p>
      ${st.meu ? `<div class="cartao"><h3>Seu desempenho</h3><p class="grande-num">${st.meu.acertos}/${st.meu.total}</p><p>${st.meu.pontos} pontos · respondeu ${st.meu.respondidas} item(ns)</p>
        <ol class="revisao">${st.meu.detalhes.map(d => `<li class="${d.acertou ? "ok" : "erro"}"><p>${d.acertou ? "✅" : d.respondeu ? "❌" : "➖"} ${esc(d.enunciado)}</p>${!d.acertou && d.certa ? `<p>Resposta: <b>${esc(d.certa)}</b></p>` : ""}${!d.acertou && d.explicacao ? `<p class="dica">${esc(d.explicacao)}</p>` : ""}</li>`).join("")}</ol>
        <button type="button" class="btn pri" id="svAuto">📝 Autoavaliação</button></div>` : ""}
      ${rk.length ? `<h3>${host ? "Ranking (você vê todos os nomes)" : st.ranking_publico ? "Ranking da sala" : "Sua posição"}</h3>
        <ol class="ranking">${rk.map(r => `<li class="${r.eu ? "eu" : ""}"><span>${esc(r.nome)}${st.modo === "equipes" ? ` <small>${esc(st.equipes[r.equipe])}</small>` : ""}</span><b>${r.pontos} pts</b><small>${r.acertos} acertos</small></li>`).join("")}</ol>` : ""}
      ${host ? `<p><a class="btn pri" href="#/professor">📊 Ver no painel</a> <button type="button" class="btn perigo" id="svExcluir">Excluir sala</button></p>
        <p class="dica">As participações já estão no histórico de cada estudante e nos relatórios (CSV/PDF) do painel.</p>` : `<p><a class="btn" href="#/salas">Voltar</a></p>`}
    </section>`;
  }

  function render(antes){
    const host = st.sou_host;
    if (!host && st.estado === "fim" && !registrouSala) { registrouSala = true; G.registrar("sala"); }
    if (st.pausada && (!antes || !antes.pausada)) st._pausaAgora = agora(); else if (antes && antes.pausada && st.pausada) st._pausaAgora = antes._pausaAgora;
    // não recria o mini-construtor enquanto o estudante monta a estrutura
    const manterMini = !host && antes && antes.estado === "pergunta" && st.estado === "pergunta" && antes.pos === st.pos && st.item && st.item.tipo === "construir" && !st.item.minha && mini && !st.pausada === !antes.pausada;
    if (manterMini) {
      const cont = $(".sv-item .qz-topo .chip:nth-child(3)", raiz); if (cont) cont.textContent = `${st.respondidas}/${st.n_participantes} responderam`;
      return;
    }
    let corpo = "";
    if (st.estado === "lobby") {
      corpo = host ? `<div class="sv-lobby-host">
          <div class="qr" id="svQr" aria-hidden="true"></div>
          <div><p class="grande">Entre em <b>${esc(location.host + location.pathname.replace(/index\.html$/, ""))}</b> → Salas ao vivo e digite o código:</p>
            <p class="sv-codigo gigante">${esc(st.codigo)}</p>
            <p><button type="button" class="btn peq" id="svCopiar">📋 Copiar link</button> <button type="button" class="btn peq" id="svTela">⛶ Tela cheia</button></p></div></div>`
        : `<div class="espera"><p class="grande">⏳ Aguardando o(a) professor(a) iniciar…</p>${st.modo === "equipes" && st.eu ? `<p>Sua equipe: <b>${esc(st.equipes[st.eu.equipe])}</b></p>` : ""}
          <button type="button" class="btn peq" id="svSair">Sair da sala</button></div>`;
    } else if (st.estado === "fim") corpo = fimHtml(host);
    else corpo = itemHtml(host);

    const controles = host ? `<div class="sv-ctrl" role="toolbar" aria-label="Controles do host">
      ${st.estado === "lobby" ? `${st.modo === "equipes" ? `<button type="button" class="btn" data-h="equipes_auto">🔀 Distribuir equipes</button>` : ""}<button type="button" class="btn pri" data-h="iniciar" ${st.n_participantes ? "" : "disabled"}>▶ Iniciar</button>` : ""}
      ${st.estado === "pergunta" ? `<button type="button" class="btn" data-h="${st.pausada ? "retomar" : "pausar"}">${st.pausada ? "▶ Retomar" : "⏸ Pausar"}</button><button type="button" class="btn pri" data-h="revelar">👁 Revelar resposta</button>
        <label class="tg inline"><input type="checkbox" id="svAuto2" ${autoRevelar ? "checked" : ""}> revelar sozinho quando todos responderem ou o tempo acabar</label>` : ""}
      ${st.estado === "revelada" ? `<button type="button" class="btn" data-h="${st.pausada ? "retomar" : "pausar"}">${st.pausada ? "▶ Retomar" : "⏸ Pausar"}</button><button type="button" class="btn pri" data-h="proxima">${st.pos + 1 < st.total ? "Próximo item →" : "🏁 Finalizar"}</button>` : ""}
      ${st.estado !== "fim" && st.estado !== "lobby" ? `<button type="button" class="btn perigo" data-h="encerrar">⏹ Encerrar</button>` : ""}
    </div>` : st.estado === "pergunta" || st.estado === "revelada" ? `<p style="text-align:right;margin:0 0 8px"><button type="button" class="btn peq" id="svSair">🚪 Sair da atividade</button></p>` : "";

    raiz.innerHTML = `<section class="painel sv ${host ? "host" : "aluno"}">${cabecalho()}${controles}${corpo}${st.estado !== "lobby" ? placarHtml() : ""}${participantesHtml(host)}</section>`;

    if ($("#svQr")) import("../vendor/qrcode/qrcode.js").then(({ default: qrcode }) => {
      const q = qrcode(0, "M"); q.addData(link); q.make();
      $("#svQr").innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    });
    $("#svCopiar")?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(link); toast("Link copiado.", "ok", 1800); } catch (e) { toast(link, "info", 8000); } });
    $("#svTela")?.addEventListener("click", () => { document.documentElement.requestFullscreen?.().catch(() => {}); });
    $("#svSair")?.addEventListener("click", async () => {
      if (st.estado !== "lobby" && !(await confirmar("Sair da atividade?", `<p>A turma continua, e o que você já respondeu fica no seu histórico.</p><p>Enquanto a atividade não terminar, dá para voltar com o código <b>${esc(codigo)}</b>.</p>`, "Sair"))) return;
      // sai na hora, mesmo com a internet ruim: ninguém fica preso esperando o servidor
      parado = true; clearTimeout(timerPoll); location.hash = "#/salas";
      try { await sala("sair", { codigo }); toast("Você saiu da sala.", "ok", 2500); }
      catch (e) { if (e.status !== 404) toast("Você saiu neste aparelho, mas o servidor não confirmou: " + esc(e.message), "erro", 7000); }
    });
    $("#svAuto")?.addEventListener("click", () => window.GEPTEC && GEPTEC.autoavaliacao());
    $("#svExcluir")?.addEventListener("click", async () => { if (await confirmar("Excluir sala", "A sala sai da lista. As participações continuam no histórico dos estudantes.", "Excluir")) { await acao("excluir"); location.hash = "#/salas"; } });
    $("#svAuto2")?.addEventListener("change", e => { autoRevelar = e.target.checked; });
    $("#svOuvir")?.addEventListener("click", () => st.item && ler(st.item.enunciado + (st.item.opcoes ? ". " + st.item.opcoes.map((o, k) => `${"ABCDE"[k]}: ${o}`).join(". ") : "")));
    $$("[data-h]", raiz).forEach(b => b.addEventListener("click", async () => {
      const h = b.dataset.h;
      if (h === "encerrar" && !(await confirmar("Encerrar a atividade", "Os itens ainda não revelados não contam. Encerrar agora?", "Encerrar"))) return;
      b.disabled = true; acao(h);
    }));
    $$("[data-rem]", raiz).forEach(b => b.addEventListener("click", async () => { if (await confirmar("Remover participante", "Remover da sala? As respostas dele(a) nesta sala serão apagadas.", "Remover")) acao("remover", { usuario_id: +b.dataset.rem }); }));
    $$(".sv-item .alt", raiz).forEach(b => b.addEventListener("click", async () => {
      if (enviando) return; enviando = true;
      $$(".sv-item .alt", raiz).forEach(x => x.disabled = true); b.classList.add("marcada");
      try { await sala("responder", { codigo, escolha: +b.dataset.k }); v = 0; } catch (e) { msgErro(e); $$(".sv-item .alt", raiz).forEach(x => x.disabled = false); }
      enviando = false;
    }));
    if ($("#svMini")) mini = miniConstrutor($("#svMini")); else mini = null;
    $("#svEnviar")?.addEventListener("click", async () => {
      const est = mini.estrutura();
      if (!est.central || !est.ligantes.length) { toast("Escolha o átomo central e pelo menos um ligante.", "info"); return; }
      try { const r = await sala("responder", { codigo, estrutura: est }); if (r.motivo) toast("Enviada. Observação: " + esc(r.motivo), "info", 6000); else toast("Estrutura enviada!", "ok", 2000); mini = null; v = 0; clearTimeout(timerPoll); poll(); } catch (e) { msgErro(e); }
    });
    relogio();
  }

  timerRel = setInterval(relogio, 250);
  poll();
  return { desmontar(){ parado = true; clearTimeout(timerPoll); clearInterval(timerRel); } };
}
