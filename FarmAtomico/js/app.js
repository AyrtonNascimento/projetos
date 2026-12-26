/* =========================================================
   Farm Atômico — O Caminho da Aura · aplicação (roteador, sessão, início, módulo, acessibilidade, configurações)
   ========================================================= */
import { $, $$, esc, rico, api, msgErro, toast, pref, salvarPref, semMovimento, avatar, num, dialogo, ler, fatorA11y } from "./util.js";
import { TEXTOS_INICIO, BOTOES_HEROI, CARTOES_INICIO } from "./textos-inicio.js?v=1";
import { iniciar as iniciarOffline, preencher as preencherInstalar, barrar } from "./offline.js?v=20261226a";

const V = "20261226a";
const main = $("#conteudo");
const D = { eixos: [], questoes: [], porId: {}, extras: [], dificuldades: [], degraus: [], auditoria: null };
const S = { pronto: false, perfil: null, nivel: null, papel: "estudante", turmas: [], atividades: [], missoes: null, sequencia: null, adaptacoes: {}, fator_tempo: 1,
            medalhas: [], visitas: [], dominio: {}, supremo: null };
let resolverPronto; const prontoP = new Promise(r => { resolverPronto = r; });

export const ctx = {
  D, S, V,
  pronto: () => prontoP,
  ir: h => { location.hash = h; },
  ehProfessor: () => S.papel === "professor" || S.papel === "admin",
  eixo: id => D.eixos.find(e => e.id === id) || { id, nome: id, curto: id, ic: "⚛️", n: 0 },
  q: id => D.porId[id],
  /* Banco para os modos de estudo: o original auditado + questões novas visíveis (professores das turmas, admin). */
  banco: () => D.questoes.filter(q => q.ativa !== false),
  /* Tempo: o maior entre o ♿ (+50%) e a adaptação do professor; null = sem cronômetro. */
  fatorTempo: () => S.adaptacoes && S.adaptacoes.sem_cronometro ? null : Math.max(fatorA11y(), S.fator_tempo || 1),
  async recarregar(){
    try {
      const r = await api("eu");
      guardarPerfil(r);
      const vinhaSemPerfil = S.semPerfil; S.semPerfil = false; S.semInternet = false;
      Object.assign(S, { perfil: r.perfil, nivel: r.nivel, papel: r.papel, pedidoProfessor: r.pedido_professor, turmas: r.turmas, atividades: r.atividades,
        missoes: r.missoes, sequencia: r.sequencia, adaptacoes: r.adaptacoes, fator_tempo: r.fator_tempo, medalhas: r.medalhas, visitas: r.visitas,
        dominio: r.dominio, supremo: r.supremo, avatares: r.avatares, cores: r.cores, pronto: true });
      if (r.missoes && r.missoes.novas && r.missoes.novas.length) toast(`📅 Missão do dia concluída! <b class="aura-txt">+${r.missoes.aura * r.missoes.novas.length} Aura</b>`, "conquista");
      await carregarExtras();
      atualizarTopo();
      resolverPronto();
      document.dispatchEvent(new CustomEvent("fa:sessao"));
      if (vinhaSemPerfil) rotear();
    } catch (e) {
      if (e.status === 0 && usarPerfilGuardado()) return;
      if (e.status === 0) { S.semPerfil = true; addEventListener("online", () => ctx.recarregar(), { once: true }); rotear(); return; }
      if (e.status !== 401) msgErro(e);
    }
  }
};
/* sem internet: o último perfil que veio do servidor (Aura, nível, eixos estudados, medalhas) fica neste aparelho,
   para o Módulo 01, o Laboratório e a Jornada abrirem offline. Quando a conexão volta, o perfil é recarregado do servidor. */
const CAMPOS = ["perfil", "nivel", "papel", "turmas", "atividades", "missoes", "sequencia", "adaptacoes", "fator_tempo", "medalhas", "visitas", "dominio", "supremo", "avatares", "cores"];
const chavePerfil = () => "farm_perfil_" + ((window.GEPTEC_AUTH && GEPTEC_AUTH.usuario && GEPTEC_AUTH.usuario.id) || 0);
function guardarPerfil(r){
  const o = {}; CAMPOS.forEach(k => { o[k] = r[k]; });
  if (o.missoes) o.missoes = Object.assign({}, o.missoes, { novas: [] });
  try { localStorage.setItem(chavePerfil(), JSON.stringify(o)); } catch (e) {}
}
function usarPerfilGuardado(){
  let o = null; try { o = JSON.parse(localStorage.getItem(chavePerfil()) || "null"); } catch (e) {}
  if (!o || !o.perfil) return false;
  Object.assign(S, o, { pronto: true, semInternet: true, semPerfil: false });
  atualizarTopo(); resolverPronto();
  document.dispatchEvent(new CustomEvent("fa:sessao"));
  addEventListener("online", () => ctx.recarregar(), { once: true });
  return true;
}
window.FA_CTX = ctx;
document.addEventListener("fa:atualizar", () => ctx.recarregar());

/* Questões novas (professores das turmas do estudante, admin) e revisões do admin. */
async function carregarExtras(){
  try {
    const r = await api("banco");
    r.questoes.forEach(q => {
      if (D.porId[q.id]) { const i = D.questoes.findIndex(x => x.id === q.id); D.questoes[i] = q; }
      else D.questoes.push(q);
      D.porId[q.id] = q;
    });
  } catch (e) { console.warn(e); }
}

/* ---------- topo ---------- */
function atualizarTopo(){
  if (!S.perfil) return;
  $("#chipAura").innerHTML = `⚡ <span class="aura-txt">${num(S.perfil.aura)}</span> <small>Aura</small>`;
  $("#chipNivel").innerHTML = `${["", "🌱", "🔷", "🔥", "👑", "💠"][S.nivel.n] || "⚛️"} ${esc(S.nivel.nome)}`;
  $("#chipNivel").title = S.nivel.prox ? `Faltam ${num(S.nivel.prox - S.perfil.aura)} de Aura para ${S.nivel.prox_nome}` : "Nível máximo";
  $("#chipAvatar").innerHTML = avatar(S.perfil.avatar, S.perfil.cor, 32, "Seu avatar: " + (S.perfil.apelido || S.perfil.nome));
  $("#abaProf").hidden = !ctx.ehProfessor();
}
document.addEventListener("fa:aura", e => { if (S.perfil) { S.perfil.aura = e.detail.aura; if (e.detail.nivel) S.nivel = e.detail.nivel; atualizarTopo(); } });

/* ---------- roteador ---------- */
const v = `?v=${V}`;
const ROTAS = {
  inicio: () => ({ montar: montarInicio }),
  modulo: () => ({ montar: montarModulo }),
  acessibilidade: () => ({ montar: montarAcess }),
  config: () => ({ montar: montarConfig }),
  sobre: () => ({ montar: montarSobre }),
  laboratorio: () => import("./lab.js" + v),
  jornada: () => import("./jornada.js" + v), moleculas: () => import("./jornada.js" + v),
  farm: () => import("./jogo.js" + v), diario: () => import("./jogo.js" + v), revisao: () => import("./jogo.js" + v),
  simulados: () => import("./jogo.js" + v), atividade: () => import("./jogo.js" + v),
  arena: () => import("./arena.js" + v), sala: () => import("./arena.js" + v),
  forum: () => import("./forum.js" + v),
  estudante: () => import("./estudante.js" + v), conquistas: () => import("./estudante.js" + v),
  evolucao: () => import("./estudante.js" + v), autoavaliacao: () => import("./estudante.js" + v),
  professor: () => import("./professor.js" + v)
};
const ABA = { sala: "arena", atividade: "estudante", autoavaliacao: "evolucao" };
let atual = null, seq = 0;
async function rotear(){
  const partes = (location.hash.replace(/^#\/?/, "").split("?")[0] || "inicio").split("/");
  const nome = ROTAS[partes[0]] ? partes[0] : "inicio";
  const minha = ++seq;
  if (atual && atual.desmontar) { try { atual.desmontar(); } catch (e) { console.error(e); } }
  atual = null;
  $$(".abas a").forEach(a => a.toggleAttribute("aria-current", a.dataset.r === (ABA[nome] || nome)));
  fecharMenu();
  main.innerHTML = `<div class="carregando"><span class="spin" aria-hidden="true"></span> Carregando…</div>`;
  try {
    if (barrar(main, nome, S.semPerfil)) { main.className = "rota-" + nome; return; }
    const mod = await ROTAS[nome]();
    if (minha !== seq) return;
    main.innerHTML = ""; main.className = "rota-" + nome;
    const r = await mod.montar(main, ctx, partes.slice(1).map(decodeURIComponent), nome);
    if (minha !== seq) { if (r && r.desmontar) r.desmontar(); return; }
    atual = r || null;
    const h = main.querySelector("h1"); document.title = (h ? h.textContent.trim() + " · " : "") + "Farm Atômico — O Caminho da Aura";
    if (sessionStorage.getItem("fa_primeiro")) main.focus({ preventScroll: true }); else sessionStorage.setItem("fa_primeiro", "1");
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<section class="painel"><h1>Algo deu errado</h1><p>${esc(e.message || e)}</p><p><a class="btn" href="#/inicio">Voltar ao início</a></p></section>`;
  }
}

/* ---------- início ---------- */
/* textos e cartões do início: originais em textos-inicio.js; o administrador edita pelo editar.html (data-tx / data-bt) */
const TX = Object.fromEntries(TEXTOS_INICIO.map(t => [t.k, t.html]));
function montarInicio(el){
  const desenhar = () => {
    const p = S.perfil, nv = S.nivel;
    const nome = p ? (p.apelido || p.nome.split(" ")[0]) : "";
    const ativ = (S.atividades || []).filter(a => !a.feitas);
    el.innerHTML = `
    <section class="heroi">
      <div>
        <div class="logos-prof"><img src="img/minhalogo.png" alt="Professor Ayrton"><img src="img/alquimiacomayrton.jpg" alt="Alquimia com o Professor Ayrton"></div>
        <h1 class="logo-farm">FARM ATÔMICO<span data-tx="ini-subtitulo">${TX["ini-subtitulo"]}</span></h1>
        <p class="slogan" data-tx="ini-slogan">${TX["ini-slogan"]}</p>
        <p>${nome ? `Olá, <b>${esc(nome)}</b>! ` : ""}<span data-tx="ini-texto">${TX["ini-texto"]}</span></p>
        <p class="btns">${BOTOES_HEROI.map(b => `<a class="${b.cls}" href="${b.href}" data-bt="heroi-${b.k}"><span data-tx="heroi-${b.k}-txt">${esc(b.txt)}</span></a>`).join(" ")}</p>
        <p data-instalar hidden></p>
      </div>
      <section class="painel brilho" aria-label="Sua Aura">
        ${p ? `<div class="perfil-cab">${avatar(p.avatar, p.cor, 64)}<div><b style="font-size:1.1rem">${esc(p.apelido || p.nome)}</b><br>
          <span class="selo aura">${esc(nv.nome)}</span></div></div>
          <p style="margin:10px 0 0"><span class="aura-txt" style="font-size:2rem">${num(p.aura)}</span> de Aura</p>
          <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${nv.pct}" aria-label="Progresso até o próximo nível"><span style="width:${nv.pct}%"></span></div>
          <p class="dica">${nv.prox ? `Faltam ${num(nv.prox - p.aura)} de Aura para <b>${esc(nv.prox_nome)}</b>.` : "Você chegou ao nível máximo!"}
          ${nv.supremo_bloqueado ? `<br>Para ser <b>Mestre Supremo</b>, estude os 12 eixos no Laboratório (${S.supremo.eixos_estudados}/12) e mantenha 70% de acertos (${S.supremo.pct_geral}%).` : ""}</p>
          <p><a href="#/estudante">Abrir meu painel →</a></p>` : `<p class="dica">Entre com a sua conta do GEPTEC para guardar sua Aura.</p>`}
      </section>
    </section>

    ${ativ.length ? `<section class="painel brilho"><h2>📌 Atividades do(a) professor(a) para você</h2><ul class="lst">${ativ.slice(0, 5).map(a => `<li><a href="#/atividade/${a.id}"><b>${esc(a.titulo)}</b></a> · ${a.n} questões${a.prazo ? ` · prazo ${esc(a.prazo.slice(0, 16))}` : ""}</li>`).join("")}</ul></section>` : ""}

    <a class="faixa-3d" href="#/jornada" data-bt="faixa-3d"><span class="f3-ic" aria-hidden="true">🧬</span><span><b data-tx="ini-3d-titulo">${TX["ini-3d-titulo"]}</b><small data-tx="ini-3d-texto">${TX["ini-3d-texto"]}</small></span><span class="f3-ir" aria-hidden="true">→</span></a>

    <h2 data-tx="ini-modos">${TX["ini-modos"]}</h2>
    <div class="ambientes">${CARTOES_INICIO.map(c => `<a class="amb${c.destaque ? " destaque" : ""}" href="${c.href}" data-bt="modo-${c.k}">${c.extra === "diario" && S.sequencia && !S.sequencia.fez_hoje ? `<span class="amb-tag">HOJE</span>` : ""}<span class="amb-ic" aria-hidden="true">${c.ic}</span><h3 data-tx="modo-${c.k}-titulo">${esc(c.titulo)}</h3><p><span data-tx="modo-${c.k}-texto">${esc(c.texto)}</span>${c.extra === "diario" && S.sequencia ? ` Sequência: ${S.sequencia.atual} dia(s).` : ""}</p></a>`).join("")}
    </div>

    <div class="grade2">
      <section class="painel"><h2>📅 Missões de hoje</h2>
        ${S.missoes ? `<ul class="missoes">${S.missoes.lista.map(m => `<li class="${m.ok ? "ok" : ""}"><span aria-hidden="true">${m.ok ? "✅" : m.ic}</span> ${esc(m.txt)} <small>${m.feito}/${m.alvo}</small></li>`).join("")}</ul>
          <p class="dica">Cada missão concluída vale +${S.missoes.aura} de Aura.</p>` : `<p class="dica">Entre para ver suas missões.</p>`}
      </section>
      <section class="painel"><h2>🧭 Por onde começar?</h2>
        <ol class="lst"><li>Leia um eixo no <a href="#/laboratorio">Laboratório da Aura</a> e mexa na animação.</li>
          <li>Faça a <b>fixação</b> no fim do eixo e veja os comentários de cada alternativa.</li>
          <li>Encare o <a href="#/farm">Farm</a> e tente chegar aos 10.000 de Aura no último degrau.</li>
          <li>Ficou com dúvida? Pergunte em <a href="#/forum">Dúvidas e Comentários</a>.</li>
          <li>No fim, faça a <a href="#/autoavaliacao">autoavaliação</a> e acompanhe a <a href="#/evolucao">Central de Evolução</a>.</li></ol>
      </section>
    </div>
    ${ctx.ehProfessor() ? `<section class="painel"><h2>🧑‍🏫 Área do professor</h2><p>Crie turmas, atividades e salas ao vivo; acompanhe respostas, autoavaliações e relatórios.</p>
      <p class="btns"><a class="btn pri" href="#/professor">Abrir painel do professor</a> <a class="btn" href="#/arena">Criar sala na Arena</a></p></section>` : ""}`;
    preencherInstalar(el.querySelector("[data-instalar]"));
  };
  desenhar();
  document.addEventListener("fa:sessao", desenhar);
  return { desmontar(){ document.removeEventListener("fa:sessao", desenhar); } };
}

/* ---------- Módulo 01 ---------- */
async function montarModulo(el){
  await ctx.pronto();
  const dom = S.dominio || {};
  const contar = id => ctx.banco().filter(q => q.eixo === id).length;
  el.innerHTML = `<div class="tit-linha"><h1>⚛️ Módulo 01 — A Evolução dos Modelos Atômicos</h1></div>
    <p class="dica">O primeiro módulo da plataforma. Os 12 eixos seguem a ordem histórica e conceitual; cada um tem explicação, linha do tempo, animação interativa, mídias e questões de fixação.
      Novos módulos de Química poderão ser abertos depois.</p>
    <div class="numeros">
      <div class="num aura"><b>${S.visitas.length}/12</b><span>eixos estudados</span></div>
      <div class="num"><b>${Object.values(dom).filter(d => d.respondidas > 0).length}/12</b><span>eixos praticados</span></div>
      <div class="num ok"><b>${Object.values(dom).filter(d => d.respondidas >= 5 && d.pct >= 80).length}</b><span>eixos dominados (≥ 80%)</span></div>
      <div class="num"><b>${ctx.banco().length}</b><span>questões no banco</span></div>
    </div>
    <div class="eixos">${D.eixos.map(e => {
      const d = dom[e.id] || {}; const est = S.visitas.includes(e.id);
      const st = d.respondidas >= 3 ? (d.recentes >= 70 ? `<span class="selo ok">✔ bom domínio</span>` : `<span class="selo alerta">↺ revisar</span>`) : est ? `<span class="selo aura">estudado</span>` : `<span class="selo">novo</span>`;
      return `<a class="eixo-card" href="#/laboratorio/${e.id}"><span class="e-num">EIXO ${e.n}</span><span class="e-ic" aria-hidden="true">${e.ic}</span><b>${esc(e.nome)}</b>
        <small class="dica">${contar(e.id)} questões${d.respondidas ? ` · ${d.pct}% de acertos em ${d.respondidas}` : ""}</small>${st}</a>`;
    }).join("")}</div>
    <section class="painel" style="margin-top:16px"><h2>🔎 Sobre o banco de questões</h2>
      <p>As ${D.auditoria.questoes_unicas} questões vieram do jogo original e foram <b>auditadas</b>: textos, alternativas e imagens foram preservados; uma questão repetida foi unificada,
        alternativas repetidas e um gabarito foram corrigidos com justificativa científica, e ${D.auditoria.para_revisao_do_professor.length} questões foram marcadas para o(a) professor(a) revisar.
        Cada questão traz explicação da resposta certa e de cada alternativa errada.</p>
      <p><a href="#/sobre">Ver o relatório da auditoria →</a></p></section>`;
}

/* ---------- Central de Acessibilidade ---------- */
function montarAcess(el){
  const desenhar = () => {
    const aj = window.GEPTEC_A11Y ? GEPTEC_A11Y.ajustes : [];
    const nomes = window.GEPTEC_A11Y ? GEPTEC_A11Y.NOMES_AJUSTE : {};
    const ft = ctx.fatorTempo();
    el.innerHTML = `<div class="tit-linha"><h1>♿ Acessibilidade e Inclusão</h1><p class="sub">Escolha o que ajuda você a estudar. Nada aqui é obrigatório.</p></div>
    <div class="grade2">
      <section class="painel brilho"><h2>Adaptações da sua conta</h2>
        <p>As adaptações valem em todos os jogos do GEPTEC e acompanham sua conta. Você pode dizer <b>o que te ajuda</b> (sem precisar informar diagnóstico) e a plataforma liga os ajustes.</p>
        <p><b>Ligadas agora:</b> ${aj.length ? aj.map(a => `<span class="selo aura">${esc(nomes[a] || a)}</span>`).join(" ") : "nenhuma"}</p>
        <p class="btns"><button type="button" class="btn pri" id="acAbrir">♿ Abrir o painel de adaptações</button></p>
        <ul class="lst dica"><li><b>Visual:</b> texto maior, alto contraste, menos brilho, cores com símbolos, fonte de fácil leitura com mais espaçamento, sem animações.</li>
          <li><b>Auditiva:</b> legendas dos sons e alertas visuais, janela de Libras (VLibras), leitura em voz alta.</li>
          <li><b>Navegação:</b> foco do teclado bem visível, botões maiores, tudo funciona com Tab, Enter e setas.</li>
          <li><b>Pedagógica:</b> mais tempo (+50% nos cronômetros), pausa nas atividades, feedback sem exposição.</li></ul>
      </section>
      <section class="painel"><h2>Ajustes do Farm Atômico neste aparelho</h2>
        <fieldset><legend>Tamanho do texto</legend><div class="btns">
          ${[[-1, "A−"], [0, "Normal"], [1, "A+"], [2, "A++"], [3, "A+++"]].map(([k, r]) => `<button type="button" class="btn peq" data-fonte="${k}" aria-pressed="${pref.fonte === k}">${r}</button>`).join("")}</div></fieldset>
        <fieldset><legend>Sons</legend>
          <label class="tg"><input type="checkbox" id="acSom" ${pref.som ? "checked" : ""}> Efeitos sonoros de acerto, erro e conquista</label>
          <label class="campo">Volume dos efeitos: <span id="acVolV">${Math.round(pref.volume * 100)}%</span><input type="range" id="acVol" min="0" max="100" step="5" value="${Math.round(pref.volume * 100)}"></label>
          <p class="dica">Todo som tem um sinal visual equivalente (cores, ícones e mensagens). Com “legendas” ligadas, os sons também aparecem escritos.</p></fieldset>
        <fieldset><legend>Estímulos visuais</legend>
          <label class="tg"><input type="checkbox" id="acCalmo" ${pref.calmo ? "checked" : ""}> Modo calmo: sem partículas no fundo, sem efeitos de “+Aura” e sem brilhos animados</label>
          <label class="tg"><input type="checkbox" id="acVoz" ${pref.voz_auto ? "checked" : ""}> Ler cada questão em voz alta automaticamente</label></fieldset>
        <p class="dica">Tempo nas atividades com cronômetro: ${ft === null ? "<b>sem cronômetro</b> (definido pelo(a) professor(a))" : `<b>×${ft}</b>`}.</p>
      </section>
    </div>
    <section class="painel"><h2>Como a plataforma foi pensada</h2>
      <p>Seguimos a WCAG 2.2 (nível AA), o eMAG, as Game Accessibility Guidelines, a Lei Brasileira de Inclusão (Lei 13.146/2015) e os princípios do Desenho Universal para a Aprendizagem (DUA):</p>
      <ul class="lst"><li><b>Várias formas de apresentar</b> cada conceito: texto, linha do tempo, animação interativa com legenda, imagens com descrição, vídeos e questões comentadas.</li>
        <li><b>Várias formas de agir:</b> clique, toque ou teclado; sem arrastar e soltar; sem limite de tempo no Farm, na Revisão e no Laboratório.</li>
        <li><b>Várias formas de engajar:</b> Aura, missões, conquistas por persistência e colaboração (não só por acerto) e autoavaliação.</li>
        <li><b>Erro sem punição excessiva:</b> todo erro vem com explicação e um atalho para revisar o assunto; o ranking é opcional e anônimo por padrão.</li>
        <li><b>Privacidade:</b> o(a) professor(a) vê apenas quais ajustes você ligou (por exemplo, “mais tempo”), nunca informações de saúde. O tipo de deficiência é opcional e só o administrador vê.</li>
        <li><b>Libras:</b> a janela do VLibras traduz os textos da tela. Quando o(a) professor(a) cadastrar vídeos sinalizados no Laboratório, eles aparecem com o selo 🤟.</li></ul>
      <p class="dica">Atalhos: <kbd>Tab</kbd> navega, <kbd>Enter</kbd> ou <kbd>Espaço</kbd> escolhe, nas questões <kbd>A</kbd>–<kbd>E</kbd> marcam a alternativa e <kbd>P</kbd> pausa.</p>
    </section>`;
    $("#acAbrir").onclick = () => window.GEPTEC_A11Y ? GEPTEC_A11Y.abrir() : toast("O painel de acessibilidade não carregou. Recarregue a página.", "erro");
    $$("[data-fonte]", el).forEach(b => b.onclick = () => { pref.fonte = +b.dataset.fonte; salvarPref(); desenhar(); });
    $("#acSom").onchange = e => { pref.som = e.target.checked; salvarPref(); };
    $("#acVol").oninput = e => { pref.volume = e.target.value / 100; $("#acVolV").textContent = e.target.value + "%"; };
    $("#acVol").onchange = () => salvarPref();
    $("#acCalmo").onchange = e => { pref.calmo = e.target.checked; salvarPref(); particulas(); };
    $("#acVoz").onchange = e => { pref.voz_auto = e.target.checked; salvarPref(); };
  };
  desenhar();
  document.addEventListener("geptec:a11y", desenhar);
  return { desmontar(){ document.removeEventListener("geptec:a11y", desenhar); } };
}

/* ---------- Configurações ---------- */
async function montarConfig(el){
  await ctx.pronto();
  el.innerHTML = `<div class="tit-linha"><h1>⚙️ Configurações</h1></div>
  <div class="grade2">
    <section class="painel"><h2>Perfil e avatar</h2><p>Apelido, avatar, cor e participação no ranking ficam no <a href="#/estudante">Meu painel</a>.</p>
      <p class="btns"><a class="btn" href="#/estudante">Personalizar perfil</a></p></section>
    <section class="painel"><h2>Acessibilidade, sons e texto</h2><p>Tamanho do texto, volume, modo calmo e as adaptações da conta.</p>
      <p class="btns"><a class="btn" href="#/acessibilidade">Abrir a Central de Acessibilidade</a></p></section>
    <section class="painel"><h2>Conta</h2><p>Você usa a mesma conta dos jogos do GEPTEC (${esc(S.perfil.nome)}).</p>
      <p class="btns"><button type="button" class="btn" id="cfDados">⬇️ Baixar meus dados (LGPD)</button> <button type="button" class="btn perigo" id="cfSair">Sair da conta</button></p></section>
    <section class="painel"><h2>Sou professor(a)</h2>
      ${ctx.ehProfessor() ? `<p>Seu perfil de professor(a) está ativo.</p><p><a class="btn pri" href="#/professor">Abrir o painel do professor</a></p>`
        : S.pedidoProfessor === "pendente" ? `<p>Seu pedido está <b>aguardando a aprovação</b> do administrador.</p>`
        : `<p>Professores criam turmas, atividades e salas da Arena. O administrador do GEPTEC aprova o pedido.</p>
           <form id="cfProf"><label class="campo">Instituição em que leciona<input name="inst" required maxlength="160"></label>
           <label class="campo">Mensagem (opcional)<textarea name="msg" maxlength="400" rows="2"></textarea></label><button class="btn pri">Pedir perfil de professor(a)</button></form>`}
    </section>
  </div>`;
  $("#cfDados").onclick = async () => {
    try { const r = await api("meus_dados"); const { baixar } = await import("./util.js"); baixar(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }), "farm-atomico-meus-dados.json"); }
    catch (e) { msgErro(e); }
  };
  $("#cfSair").onclick = () => window.GEPTEC_AUTH && GEPTEC_AUTH.sair();
  $("#cfProf")?.addEventListener("submit", async e => {
    e.preventDefault();
    try { const r = await api("professor_solicitar", { instituicao: e.target.inst.value, mensagem: e.target.msg.value }); toast(r.status === "aprovado" ? "Perfil de professor(a) ativo!" : "Pedido enviado ao administrador.", "ok"); await ctx.recarregar(); montarConfig(el); }
    catch (x) { msgErro(x); }
  });
}

/* ---------- sobre e auditoria ---------- */
function montarSobre(el){
  const a = D.auditoria;
  const auditadas = D.questoes.filter(q => (q.auditoria || []).length);
  el.innerHTML = `<section class="painel"><h1>Sobre o Farm Atômico</h1>
    <p><b>FARM ATÔMICO — O CAMINHO DA AURA</b> é uma plataforma do projeto <b>Alquimia com o Professor Ayrton</b>, desenvolvida no GEPTEC (IFAL Campus Batalha),
      a partir do jogo original de perguntas sobre modelos atômicos.</p>
    <p><b>Linhas de Pesquisa:</b> <b>Linha 1 – Tecnologias Educacionais e Jogos</b> (jogo digital, gamificação, salas ao vivo e acessibilidade) e
      <b>Linha 4 – Recursos Didáticos e Inovação Pedagógica</b> (banco de questões comentadas, Laboratório com animações, autoavaliação e relatórios para o professor).</p>
    <h2>Privacidade (LGPD)</h2>
    <ul class="lst"><li>Usamos a conta GEPTEC (nome, e-mail, idade, escolaridade, instituição) para guardar sua Aura e gerar relatórios pedagógicos.</li>
      <li>O(a) professor(a) vê só os estudantes das turmas dele(a) e de quem entrou nas salas que ele(a) criou.</li>
      <li>No ranking geral seu nome só aparece se você autorizar; nas salas, você escolhe se o nome aparece para a turma.</li>
      <li>A comparação com a média da turma só aparece se o(a) professor(a) ligar, e com pelo menos 3 estudantes (ninguém é identificado).</li>
      <li>Você baixa uma cópia dos seus dados em <a href="#/config">Configurações</a> e pode pedir a exclusão ao GEPTEC. Menores de 18 anos usam a plataforma com o conhecimento da escola e dos responsáveis.</li></ul>
    <h2>Requisitos</h2><p>Qualquer navegador atual (Chrome, Edge, Firefox, Safari), no celular, tablet ou computador. As salas da Arena atualizam a cada 1,5 s e precisam de internet estável.</p>
  </section>
  <section class="painel" id="auditoria"><h2>🔎 Relatório da auditoria do jogo original</h2>
    <h3>Código (FarmAtomico.HTML)</h3>
    <ul class="lst">
      <li><b>Erro de sintaxe no array de questões:</b> uma vírgula dupla (<code>},,</code>) criava uma posição vazia; o jogo travava ao chegar nela (questão 40). Corrigido.</li>
      <li><b>Questão duplicada:</b> a do potássio-41 aparecia nas posições ${a.duplicatas_exatas.map(d => d.posicoes.join(" e ")).join("; ")}. Ficou uma só, e o banco tem ${a.questoes_unicas} questões: uma para cada degrau dos 40 da escala de Aura.</li>
      <li><b>Imagens:</b> o código pedia <code>.GIF</code>, <code>.JPG</code> e <code>.PNG</code> em maiúsculas, mas os arquivos estavam em minúsculas; num servidor Linux (como a Hostinger) elas não carregavam. Os 74 MB de GIFs e PNGs viraram 2,8 MB em vídeo MP4 e JPEG, com capa, descrição e legenda.</li>
      <li><b>Vidas:</b> as regras diziam “no quarto erro o farm é encerrado”, mas o jogo terminava no terceiro. Mantivemos 3 vidas (como o código e os 3 corações) e corrigimos o texto.</li>
      <li><b>Ajuda dos universitários:</b> os percentuais nem sempre somavam 100%. Agora somam.</li>
      <li><b>Pulo na última questão:</b> declarava “Mestre da Aura” mesmo sem responder. Agora a conquista exige chegar ao fim com vidas, e o pulo conta como não respondida.</li>
      <li><b>Outros:</b> dependia do Tailwind por CDN (aviso de produção e lentidão), não tinha foco de teclado, textos alternativos nem rótulos, e a pontuação não era guardada. Tudo refeito.</li>
      <li><b>Arquivo “Novo(a) Documento de Texto.txt”:</b> é uma versão antiga com questões de Química Orgânica. Ficou fora do banco, porque o Módulo 01 é só Modelos Atômicos.</li>
    </ul>
    <h3>Questões (${auditadas.length} com anotações)</h3>
    <p class="dica">Gabaritos alterados: ${a.gabaritos_alterados.map(g => `${g.id} (${g.de}→${g.para})`).join(", ") || "nenhum"} · alternativas corrigidas: ${a.alternativas_alteradas.join(", ")} ·
      variantes (mesmo assunto, outras alternativas): ${a.variantes.map(x => `${x.id}~${x.de}`).join(", ")} · para revisão do(a) professor(a): ${a.para_revisao_do_professor.join(", ")}.</p>
    <details><summary>Ver as anotações de cada questão</summary>
      <ol class="revisao">${auditadas.map(q => `<li><b>${esc(q.id)}</b> · ${esc(ctx.eixo(q.eixo).curto)} — ${rico(q.enunciado).slice(0, 400)}
        <ul class="lst">${q.auditoria.map(x => `<li><span class="selo">${esc(x.tipo.replace(/_/g, " "))}</span> ${esc(x.nota)}</li>`).join("")}</ul></li>`).join("")}</ol></details>
  </section>`;
}

/* ---------- fundo de partículas (decorativo; desligado no modo calmo e "sem animações") ---------- */
let rafPart = 0;
function particulas(){
  cancelAnimationFrame(rafPart);
  const cv = $("#particulas"); if (!cv) return;
  const g = cv.getContext("2d");
  if (semMovimento()) { g.clearRect(0, 0, cv.width, cv.height); return; }
  const P = Array.from({ length: Math.min(60, Math.round(innerWidth / 22)) }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, vx: (Math.random() - .5) * .0004, vy: -.0002 - Math.random() * .0005 }));
  const passo = () => {
    if (document.hidden) { rafPart = requestAnimationFrame(passo); return; }
    cv.width = innerWidth; cv.height = innerHeight;
    g.clearRect(0, 0, cv.width, cv.height);
    for (const p of P) {
      p.x += p.vx; p.y += p.vy; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      g.beginPath(); g.arc(p.x * cv.width, p.y * cv.height, p.r, 0, 7);
      g.fillStyle = "rgba(78,204,163,.8)"; g.shadowColor = "#4ecca3"; g.shadowBlur = 8; g.fill();
    }
    rafPart = requestAnimationFrame(passo);
  };
  passo();
}
document.addEventListener("geptec:a11y", particulas);

/* ---------- partida ---------- */
(async function iniciar(){
  try {
    const r = await fetch(`dados/questoes.json?v=${V}`);
    if (!r.ok) throw new Error("Não foi possível carregar o banco de questões.");
    const j = await r.json();
    D.eixos = j.eixos; D.dificuldades = j.dificuldades; D.degraus = j.aura_degraus; D.auditoria = j.resumo_auditoria;
    D.questoes = j.questoes; j.questoes.forEach(q => { D.porId[q.id] = q; });
  } catch (err) {
    main.innerHTML = `<section class="painel"><h1>Não foi possível carregar os dados</h1><p>${esc(err.message)} Recarregue a página.</p></section>`;
    return;
  }
  particulas();
  iniciarOffline(document.getElementById("offAviso"));
  window.addEventListener("hashchange", rotear);
  // link para a própria rota (ex.: "Novo simulado" estando no simulado) também recarrega a tela
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#/"]');
    if (a && !a.target && a.getAttribute("href") === location.hash && !e.ctrlKey && !e.metaKey) { e.preventDefault(); rotear(); }
  });
  rotear();
  if (window.GEPTEC_AUTH) GEPTEC_AUTH.pronto(() => ctx.recarregar());
  const gk = document.getElementById("gkBtnAuto");
  if (gk) gk.onclick = () => { location.hash = "#/autoavaliacao"; };   // a autoavaliação do Farm tem as 6 perguntas do módulo
})();

/* ---------- menu das abas (no celular vira botão ☰) ---------- */
function fecharMenu(){ const t = $(".app-topo"), b = $("#menuBtn"); if (t) t.classList.remove("menu-aberto"); if (b) { b.setAttribute("aria-expanded", "false"); b.textContent = "☰ Menu"; } }
(() => {
  const b = $("#menuBtn"); if (!b) return;
  b.addEventListener("click", () => {
    const aberto = $(".app-topo").classList.toggle("menu-aberto");
    b.setAttribute("aria-expanded", String(aberto)); b.textContent = aberto ? "✕ Fechar" : "☰ Menu";
    if (aberto) { const a = $(".abas a[aria-current]") || $(".abas a"); if (a) a.focus(); }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && $(".app-topo").classList.contains("menu-aberto")) { fecharMenu(); b.focus(); } });
})();
