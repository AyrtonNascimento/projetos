/* =========================================================
   Roletas dos Hidrocarbonetos Digital (Carbon Spin 3D) · V1.1: núcleo pedagógico + moléculas em 3D, RA e RV
   Rotas: #/inicio #/aprender[/unidade] #/roletas #/treino #/classico #/questoes #/moleculas #/regras #/desempenho #/sobre
   Base: Capítulo 10 de Elaboração de Jogos Didáticos no Ensino de Química (Nascimento, Medeiros e Viana).
   ========================================================= */
import { ROLETAS, criarRoleta, som } from "./roleta.js?v=20261227j";
import * as Q from "./quimica.js?v=20261227j";
import { criarCarbonito, FALAS } from "./carbonito.js?v=20261227j";
import { UNIDADES, EXEMPLO_CAP, PASSOS_EXEMPLO, QUESTOES_CAP, REVISAO, ver3D } from "./conteudo.js?v=20261227j";
import * as M3 from "./mol3d.js?v=20261227j";
import * as CAP from "./cap2d.js?v=20261227j";
import { estruturaSVG } from "./desenho.js?v=20261227j";
import * as R from "./rodada.js?v=20261227j";
import * as C from "./classico.js?v=20261227j";
import * as OFF from "./offline.js?v=20261227j";

const V = "1.1.8";
const PDF_CAP = encodeURI("Capítulo 10 - Roletas dos Hidrocarbonetos.pdf");
const PDF_PUBLICADO = true;    // publicado com o aval do autor em 27/12/2026 (como no Dominó)
const botaoPDF = (t = "📄 Abrir o PDF do Capítulo 10") => PDF_PUBLICADO ? `<p><a class="bt" href="${PDF_CAP}" target="_blank" rel="noopener">${t}</a></p>` : "";
/* limoneno em bastão (2ª questão do capítulo) */
const LIMONENO = `<svg class="limoneno" viewBox="0 0 250 100" role="img" aria-label="Fórmula em bastão do limoneno: anel de seis carbonos com uma ligação dupla; à esquerda, um metil; à direita, um grupo isopropenil com uma dupla terminal"><title>Limoneno</title>
<g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><line x1="20" y1="50" x2="60" y2="50"/><polygon points="60,50 80,16 120,16 140,50 120,84 80,84"/><line x1="70" y1="47" x2="86" y2="20"/>
<line x1="140" y1="50" x2="180" y2="50"/><line x1="180" y1="50" x2="200" y2="16"/><line x1="187" y1="53" x2="207" y2="19"/><line x1="180" y1="50" x2="200" y2="84"/></g></svg>`;
const DOI = "https://doi.org/10.31692/978-85-85074-05-0.135-147";
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const main = $("#conteudo");
const ler = t => { try { window.GEPTEC_A11Y && GEPTEC_A11Y.ler(t); } catch (e) {} };
const anunciar = t => { const a = $("#anuncio"); if (a) { a.textContent = ""; setTimeout(() => (a.textContent = t), 30); } };

/* ---------- progresso (aparelho + conta GEPTEC) ---------- */
const novoProgresso = () => ({ pontos: 0, rodadas: 0, corretas: 0, porEtapa: { 1: { r: 0, c: 0 }, 2: { r: 0, c: 0 } }, criterios: {},
  unidades: {}, questoes: {}, giros: 0, partidasClassico: 0, historico: [] });
let P = novoProgresso();
try { const l = JSON.parse(localStorage.getItem("rh_prog") || "null"); if (l) P = { ...novoProgresso(), ...l }; } catch (e) {}
function salvar() {
  try { localStorage.setItem("rh_prog", JSON.stringify(P)); } catch (e) {}
  try { window.GEPTEC_AUTH && GEPTEC_AUTH.salvarProgresso && GEPTEC_AUTH.salvarProgresso("hidrocarbonetos"); } catch (e) {}
  chip();
}
if (window.GEPTEC_AUTH && GEPTEC_AUTH.progresso) GEPTEC_AUTH.progresso("hidrocarbonetos", {
  obter: () => ({ ...P, historico: P.historico.slice(0, 60) }),
  aplicar: d => { if (d) P = { ...novoProgresso(), ...d }; chip(); if (rotaAtual() === "desempenho") desenhar(); }
});
function chip() { const c = $("#ptChip"); if (!c) return; c.hidden = !P.rodadas; c.textContent = `⭐ ${P.pontos} pts · ${P.corretas} cadeias certas`; }
/* registra uma rodada avaliada (treino ou clássico) */
export function registrar(av, etapa, modo) {
  P.rodadas++; P.porEtapa[etapa].r++; P.pontos += av.pontos;
  if (av.correta) { P.corretas++; P.porEtapa[etapa].c++; }
  av.crit.forEach(k => { const x = P.criterios[k.id] || (P.criterios[k.id] = { ok: 0, total: 0 }); x.total++; if (k.ok) x.ok++; });
  P.historico.unshift({ d: new Date().toISOString().slice(0, 16).replace("T", " "), etapa, modo, nome: av.certo.nome, pontos: av.pontos, correta: av.correta });
  P.historico = P.historico.slice(0, 60);
  salvar();
}
window.RH_STATS = () => [
  ["Rodadas avaliadas", P.rodadas], ["Cadeias corretas", P.corretas], ["Pontos acumulados", P.pontos],
  ["1ª etapa (certas/rodadas)", `${P.porEtapa[1].c}/${P.porEtapa[1].r}`], ["2ª etapa (certas/rodadas)", `${P.porEtapa[2].c}/${P.porEtapa[2].r}`],
  ["Unidades estudadas", `${Object.keys(P.unidades).length} de ${UNIDADES.length}`], ["Questões do capítulo certas", `${Object.values(P.questoes).filter(Boolean).length} de ${QUESTOES_CAP.length}`]
];
const ctxBase = () => ({ anunciar, ler, registrar, salvar, P: () => P });

/* ---------- rotas ---------- */
const ROTAS = { inicio: telaInicio, aprender: telaAprender, roletas: telaRoletas, treino: telaTreino, classico: () => C.telaClassico(main, ctxComCarbonito()),
  questoes: telaQuestoes, moleculas: telaMoleculas, regras: telaRegras, desempenho: telaDesempenho, sobre: telaSobre };
const semConsulta = () => location.hash.replace(/^#\/?/, "").split("?")[0];
const partesRota = () => semConsulta().split("/").map(decodeURIComponent);
const rotaAtual = () => semConsulta().split("/")[0] || "inicio";
function desenhar() {
  const r = ROTAS[rotaAtual()] ? rotaAtual() : "inicio";
  document.querySelectorAll("#abas a").forEach(a => { if (a.dataset.r === r) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false");
  C.parar(); M3.fechar(); CAP.rota(r);
  if (!OFF.barrar(main, r)) ROTAS[r](partesRota());
  main.focus({ preventScroll: true }); window.scrollTo(0, 0);
}
addEventListener("hashchange", desenhar);
OFF.iniciar($("#offAviso"));
M3.ligar3D(); M3.configurar({ falar: t => ler(t) });
$("#menuBt").addEventListener("click", () => { const a = $("#abas").classList.toggle("aberto"); $("#menuBt").setAttribute("aria-expanded", String(a)); });
$("#temaBt").addEventListener("click", () => {
  const r = document.documentElement, escuro = !r.classList.contains("escuro");
  r.classList.toggle("escuro", escuro); try { localStorage.setItem("rh_tema", escuro ? "escuro" : "claro"); } catch (e) {}
});
try { if (localStorage.getItem("rh_tema") === "escuro") document.documentElement.classList.add("escuro"); } catch (e) {}
const somBt = $("#somBt");
const pintarSom = () => { somBt.textContent = som.ligado ? "🔊" : "🔇"; somBt.setAttribute("aria-pressed", String(som.ligado)); somBt.setAttribute("aria-label", som.ligado ? "Desligar os sons das roletas" : "Ligar os sons das roletas"); };
somBt.addEventListener("click", () => { som.alternar(); pintarSom(); }); pintarSom();

/* põe o Carbonito no topo da tela e devolve o contexto com ele */
function mediador(fala, humor = "neutro") {
  const d = document.createElement("div"); main.prepend(d);
  return criarCarbonito(d, fala, humor);
}
function ctxComCarbonito() { return { ...ctxBase(), mediador, main }; }

/* ================= INÍCIO ================= */
function telaInicio() {
  main.innerHTML = `<section class="heroi">
    <div class="heroi-txt"><p class="marca-vis">Carbon Spin 3D</p><h1>Roletas dos Hidrocarbonetos <span>Digital</span></h1>
    <p class="lead">Gire, construa, explore e aprenda Química! As três roletas do jogo original sorteiam o número de carbonos, o tipo de ligação e as ramificações. Você monta a cadeia, completa as valências e dá o nome IUPAC.</p>
    <div class="linha"><a class="bt pri" href="#/treino">🎯 Treinar com o Carbonito</a><a class="bt verde" href="#/classico">👥 Modo clássico (grupos)</a><a class="bt" href="#/aprender">📚 Aprender</a></div>
    <p data-instalar></p></div>
    <div class="heroi-roda" aria-hidden="true"><div id="rodaHeroi"></div></div></section>
    <div class="grade">
      <a class="cartao link" href="#/aprender"><h3>📚 Aprenda Hidrocarbonetos</h3><p>Cinco unidades: fundamentos, cadeias, classes, nomenclatura IUPAC e propriedades, com exercícios de fixação.</p></a>
      <a class="cartao link" href="#/roletas"><h3>🎡 As três roletas</h3><p>Prefixos, infixos e ramificações, como nos apêndices do capítulo. Gire livremente e veja o histórico.</p></a>
      <a class="cartao link" href="#/treino"><h3>🎯 Treino guiado</h3><p>Modo aprendizagem: uma molécula por vez, sem cronômetro, com dicas e tentativas ilimitadas.</p></a>
      <a class="cartao link" href="#/classico"><h3>👥 Modo clássico</h3><p>As regras do jogo físico: grupos com líder, quatro rodadas por etapa e 5 ou 10 minutos para a entrega.</p></a>
      <a class="cartao link" href="#/questoes"><h3>📝 Questões do capítulo</h3><p>Os cinco exercícios complementares, com a explicação de cada resposta.</p></a>
      <a class="cartao link" href="#/sobre"><h3>ℹ️ Sobre o produto</h3><p>Autoria, DOI, revisão científica e o que vem nas próximas versões.</p></a>
    </div>`;
  mediador(FALAS.inicio, "feliz");
  const d = $("#rodaHeroi"); criarRoleta(d, ROLETAS.prefixos, { anunciar, ler, rotuloBotao: "🎯 Girar", tam: 220 });
  OFF.preencher($("[data-instalar]"));
}

/* ================= APRENDER ================= */
function telaAprender([, id]) {
  const u = UNIDADES.find(x => x.id === id);
  if (!u) {
    main.innerHTML = `<h1>📚 Aprenda Hidrocarbonetos</h1><p class="lead">Uma trilha em cinco unidades. Cada uma termina com exercícios de fixação: errar mostra a explicação, sem perder nada.</p>
      <div class="grade">${UNIDADES.map(x => `<a class="cartao link" href="#/aprender/${x.id}"><h3>${x.emoji} Unidade ${x.n} · ${x.titulo}</h3><p>${x.resumo}</p>${P.unidades[x.id] ? `<p class="ok-txt">✓ Estudada · fixação ${P.unidades[x.id].acertos}/${x.quiz.length}</p>` : ""}</a>`).join("")}</div>`;
    mediador("Comece pela Unidade 01 se ainda não conhece a tetravalência. Se já conhece, pule para a nomenclatura e treine nas roletas!");
    return;
  }
  const i = UNIDADES.indexOf(u), ant = UNIDADES[i - 1], prox = UNIDADES[i + 1];
  main.innerHTML = `<p><a href="#/aprender">← Unidades</a></p><h1>${u.emoji} Unidade ${u.n} · ${u.titulo}</h1>
    ${u.secoes.map(s => `<section class="secao"><h2>${s.t}</h2>${s.html}</section>`).join("")}
    <section class="secao"><h2>✍️ Exercícios de fixação</h2><div id="fix"></div><p id="fixRes" aria-live="polite"></p></section>
    <nav class="linha navu" aria-label="Outras unidades">${ant ? `<a class="bt" href="#/aprender/${ant.id}">← ${ant.titulo}</a>` : ""}${prox ? `<a class="bt pri" href="#/aprender/${prox.id}">${prox.titulo} →</a>` : `<a class="bt pri" href="#/treino">🎯 Treinar nas roletas →</a>`}</nav>`;
  const cb = mediador(u.id === "nomenclatura" ? "Veja o exemplo animado: é o mesmo do capítulo, em que a cadeia principal muda depois que os ramos entram." : `Unidade ${u.n}: leia com calma e depois faça os exercícios. Eu explico cada resposta.`);
  if (u.id === "nomenclatura") exemploAnimado($("#exemploAnimado"));
  let acertos = 0, feitas = 0;
  const fix = $("#fix");
  u.quiz.forEach((q, k) => {
    const f = document.createElement("fieldset"); f.className = "pergunta";
    f.innerHTML = `<legend>${k + 1}. ${q.p}</legend><div class="opcoes">${q.op.map((o, j) => `<button type="button" class="bt" data-j="${j}">${o}</button>`).join("")}</div><p class="retorno" aria-live="polite"></p>`;
    fix.appendChild(f);
    f.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const j = +b.dataset.j, ok = j === q.c; feitas++; if (ok) acertos++;
      f.querySelectorAll("button").forEach(x => { x.disabled = true; if (+x.dataset.j === q.c) x.classList.add("certa"); }); if (!ok) b.classList.add("errada");
      f.querySelector(".retorno").innerHTML = (ok ? "✅ Certo! " : "❌ ") + q.ex;
      cb.dizer(ok ? "Isso! " + q.ex : "Quase. " + q.ex, ok ? "feliz" : "pensando");
      if (feitas === u.quiz.length) { P.unidades[u.id] = { acertos, quando: Date.now() }; salvar(); $("#fixRes").innerHTML = `<b>${acertos} de ${u.quiz.length}</b> na primeira tentativa. ${acertos === u.quiz.length ? "Excelente!" : "Releia a unidade e tente o treino nas roletas."}`; }
    }));
  });
}
/* o exemplo da 2ª etapa do capítulo, em passos: hexano + metil + propil → 4-etil-2-metil-heptano */
function exemploAnimado(el) {
  const nc = Q.nomeCerto(EXEMPLO_CAP);
  let k = 0;
  const pintar = () => {
    const mostra = k >= 2;
    el.innerHTML = `<div class="exemplo"><figure class="previa">${estruturaSVG(EXEMPLO_CAP, { principal: mostra ? nc.principal : null, numerar: k >= 3, titulo: "Exemplo do capítulo" })}</figure>${k === PASSOS_EXEMPLO.length - 1 ? ver3D([EXEMPLO_CAP, "4-etil-2-metil-heptano"]) : ""}
      <p class="passo-ex" aria-live="polite">${PASSOS_EXEMPLO[k]}</p>
      <div class="linha"><button type="button" class="bt" id="exAnt" ${k ? "" : "disabled"}>← Passo anterior</button><button type="button" class="bt pri" id="exProx" ${k < PASSOS_EXEMPLO.length - 1 ? "" : "disabled"}>Próximo passo →</button><span class="suave">Passo ${k + 1} de ${PASSOS_EXEMPLO.length}</span></div></div>`;
    $("#exAnt", el).addEventListener("click", () => { k--; pintar(); $("#exAnt", el).focus(); });
    $("#exProx", el).addEventListener("click", () => { k++; pintar(); ($("#exProx", el).disabled ? $("#exAnt", el) : $("#exProx", el)).focus(); });
  };
  pintar();
}

/* ================= ROLETAS (modo livre) ================= */
function telaRoletas() {
  main.innerHTML = `<h1>🎡 As três roletas</h1><p class="lead">Modo livre: gire à vontade. As roletas reproduzem os Apêndices B, C e D do capítulo. O sorteio é feito antes da animação, sem favorecer ninguém.</p>
    <div class="tres-rodas"><div id="rl1"></div><div id="rl2"></div><div id="rl3"></div></div>
    <div class="linha"><a class="bt pri" id="levar" href="#/treino">🧪 Construir uma molécula com as roletas</a><button type="button" class="bt" id="ajudaBt" aria-expanded="false" aria-controls="ajuda">❓ Ajuda conceitual</button></div>
    <section id="ajuda" class="cartao" hidden><h2>O que cada roleta indica</h2>
      <div class="tabela"><table><caption>Roleta 01 · prefixos</caption><thead><tr><th scope="col">Carbonos</th>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<th scope="col">${n}</th>`).join("")}</tr></thead><tbody><tr><th scope="row">Prefixo</th>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<td>${Q.PREFIXOS[n]}</td>`).join("")}</tr></tbody></table></div>
      <p><b>Roleta 02 · infixos:</b> an = ligação simples; en = dupla; in = tripla; <i>gire novamente</i> = gire de novo. Cada opção aparece em dois setores.</p>
      <p><b>Roleta 03 · ramificações:</b> 1 ou 2 ramos (radicais) na cadeia principal. Para saber o tamanho de cada ramo, gire de novo a roleta 01.</p></section>
    <h2>Histórico dos sorteios</h2><ol id="hist" class="hist" aria-live="off"></ol>`;
  const cb = mediador("Gire as roletas para conhecer cada uma. Quando quiser, toque em “Construir uma molécula” e eu guio você.");
  const hist = $("#hist"), add = (R, s) => { P.giros++; try { localStorage.setItem("rh_prog", JSON.stringify(P)); } catch (e) {} const li = document.createElement("li"); li.textContent = `${R.titulo}: ${s.rotulo}`; hist.prepend(li); };
  const fala = { prefixos: s => `Saiu ${s.rotulo}: prefixo ${Q.PREFIXOS[s.v]}.`, infixos: s => s.v === "gire" ? "Gire novamente! Na partida, essa casa manda girar de novo." : `Saiu ${s.v}: ligação ${Q.INFIXOS[s.v].ligacao}.`, ramos: s => `Saiu ${s.rotulo}: ${s.v === 1 ? "uma ramificação" : "duas ramificações"}.` };
  [["rl1", ROLETAS.prefixos], ["rl2", ROLETAS.infixos], ["rl3", ROLETAS.ramos]].forEach(([id, Rr]) =>
    criarRoleta($("#" + id), Rr, { anunciar, ler, tam: 220, aoSortear: s => { add(Rr, s); cb.dizer(fala[Rr.id](s), "feliz"); } }));
  const aj = $("#ajudaBt"); aj.addEventListener("click", () => { const a = $("#ajuda").hidden = !$("#ajuda").hidden; aj.setAttribute("aria-expanded", String(!a)); });
}

/* ================= TREINO GUIADO (modo aprendizagem) ================= */
function telaTreino() {
  let etapa = 1;
  main.innerHTML = `<h1>🎯 Treino guiado</h1><p class="lead">Modo aprendizagem: sem cronômetro, com dicas e quantas tentativas quiser. A pontuação é só para você acompanhar.</p>
    <fieldset class="etapas"><legend>Escolha a etapa</legend><div class="opcoes">
      <label><input type="radio" name="et" value="1" checked> 1ª etapa · cadeias normais (roletas 01 e 02)</label>
      <label><input type="radio" name="et" value="2"> 2ª etapa · cadeias ramificadas (roletas 01, 02 e 03)</label></div></fieldset>
    <p><button type="button" class="bt pri" id="comecar">🎯 Começar a rodada</button></p><div id="area"></div>`;
  const cb = mediador("Na 1ª etapa você monta cadeias normais. Na 2ª, entram os ramos, e a cadeia principal pode mudar. Escolha e comece!");
  const ctx = { ...ctxBase(), carbonito: cb };
  $("#comecar").addEventListener("click", () => {
    etapa = +main.querySelector("input[name=et]:checked").value;
    main.querySelector(".etapas").disabled = true; $("#comecar").hidden = true;
    const area = $("#area"); area.innerHTML = `<div id="sort"></div>`;
    R.sorteio($("#sort"), { etapa, ctx, aoFim: comb => construir(area, comb) });
  });
  function construir(area, comb) {
    let resp = R.novaResp(comb), nivelDica = 0, tentativas = 0;
    area.innerHTML = `<p class="resumo"><b>Sorteio:</b> ${R.resumoComb(comb, etapa)}</p><div id="cons" class="cartao"></div>
      <div class="linha"><button type="button" class="bt pri" id="conferir">✔️ Conferir</button><button type="button" class="bt" id="dica">💡 Dica</button><button type="button" class="bt" id="nova">🎯 Nova rodada</button></div><div id="res" aria-live="polite"></div>`;
    R.construcao($("#cons"), comb, { etapa, ctx, resp, aoMudar: r => (resp = r) });
    $("#dica").addEventListener("click", () => { const d = dicas(comb, resp, etapa); cb.dizer(d[Math.min(nivelDica, d.length - 1)], "pensando"); nivelDica++; });
    $("#nova").addEventListener("click", () => desenhar());
    $("#conferir").addEventListener("click", () => {
      const av = R.avaliar(comb, resp, etapa);
      $("#res").innerHTML = R.resultadoHTML(av, etapa);
      if (!av.pronta) { cb.dizer(av.falta, "atencao"); return; }
      tentativas++;
      if (tentativas === 1) registrar(av, etapa, "treino");
      cb.dizer(R.falaResultado(av) + (av.correta ? "" : " Corrija e confira de novo: no treino, as tentativas são ilimitadas."), av.correta ? "festa" : "pensando");
      $("#res").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}
/* dicas em níveis: primeiro uma pergunta, depois uma pista, por fim o caminho */
function dicas(comb, resp, etapa) {
  const cad = R.cadDe(comb, resp), I = Q.INFIXOS[comb.lig];
  const l = [];
  if (comb.lig !== "an" && !resp.pos) l.push(`Onde você quer pôr a ligação ${I.ligacao}? Qualquer espaço vale; depois você numera pela ponta mais perto dela.`);
  if (etapa === 1) l.push("Pergunta: quantas ligações cada carbono já faz com os vizinhos? O que falta para chegar a 4 é o número de hidrogênios.", `A fórmula geral do ${I.classe} é ${Q.FORMULA_GERAL[I.classe]}. Com n = ${comb.n}, quantos H dá?`);
  else l.push("Pergunta: se você seguir por dentro de um ramo, a cadeia fica mais comprida?", "Conte os carbonos de todos os caminhos de ponta a ponta. O maior é a cadeia principal.");
  if (cad) { const nc = Q.nomeCerto(cad); if (nc.ok) l.push(`A cadeia principal tem ${nc.nPrincipal} carbonos: o prefixo é “${Q.PREFIXOS[nc.nPrincipal] || "?"}”. Agora numere e junte as partes.`); }
  return l;
}

/* ================= QUESTÕES DO CAPÍTULO ================= */
function telaQuestoes() {
  main.innerHTML = `<h1>📝 Questões do capítulo</h1><p class="lead">Os cinco exercícios complementares do Capítulo 10, com a explicação de cada resposta.</p><div id="qs"></div>`;
  const cb = mediador("Estas são as questões do livro. Leia a explicação mesmo quando acertar: ela traz a escrita atual da IUPAC.");
  const qs = $("#qs");
  QUESTOES_CAP.forEach((q, k) => {
    const f = document.createElement("fieldset"); f.className = "pergunta cartao";
    f.innerHTML = `<legend>${k + 1}ª questão <small>(${q.fonte})</small></legend><p>${q.p}</p>${q.id === "q2" ? `<p>${LIMONENO}</p>` : ""}
      <div class="opcoes col">${q.op.map((o, j) => `<button type="button" class="bt" data-j="${j}">${String.fromCharCode(97 + j)}) ${o}</button>`).join("")}</div><p class="retorno" aria-live="polite"></p>`;
    qs.appendChild(f);
    f.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const j = +b.dataset.j, ok = j === q.c;
      f.querySelectorAll("button").forEach(x => { x.disabled = true; if (+x.dataset.j === q.c) x.classList.add("certa"); }); if (!ok) b.classList.add("errada");
      f.querySelector(".retorno").innerHTML = (ok ? "✅ Certo! " : `❌ A resposta é a letra ${String.fromCharCode(97 + q.c)}. `) + q.ex;
      if (q.m3d) f.querySelector(".retorno").insertAdjacentHTML("beforeend", ver3D(...q.m3d));
      if (P.questoes[q.id] === undefined) { P.questoes[q.id] = ok; salvar(); }
      cb.dizer(ok ? "Acertou! " + q.ex : "Veja o porquê: " + q.ex, ok ? "feliz" : "pensando");
    }));
  });
}

/* ================= MOLÉCULAS 3D (cotidiano) ================= */
function telaMoleculas() {
  main.innerHTML = `<h1>🧊 Moléculas em 3D</h1><p class="lead">Hidrocarbonetos do dia a dia em modelo de esferas e varetas, com a geometria real (109,5°, 120° e 180°). Toque em uma molécula para girar, aproximar, ver em <b>Realidade Aumentada</b> (na sua mesa, pela câmera) ou em <b>Realidade Virtual</b> (com óculos de papelão ou em tela cheia).</p>
    <p class="suave">Cinza-escuro = carbono · branco = hidrogênio · dourado = cadeia principal · azul = número do carbono. Cada modelo tem descrição em texto e em voz.</p>
    ${M3.galeriaHTML()}<p class="suave">Toda cadeia que você montar no Treino e no Modo clássico também abre em 3D, no botão 🧊 do resultado.</p>`;
  mediador("Escolha uma molécula e gire com o dedo. Repare como o carbono com só ligações simples fica em forma de tetraedro!");
}

/* ================= COMO JOGAR ================= */
function telaRegras() {
  main.innerHTML = `<h1>📏 Como jogar</h1>
    <section class="secao"><h2>O jogo original (Capítulo 10)</h2>
    <p>Para os 3º anos do Ensino Médio. A turma se divide em grupos, cada grupo indica um <b>líder</b>, e os líderes tiram "zerinho ou um" (ou um número em papel) para definir quem começa.</p>
    <div class="tabela"><table><caption>Grupos sugeridos no capítulo</caption><thead><tr><th scope="col">Alunos</th><th scope="col">Grupos</th><th scope="col">Alunos por grupo</th></tr></thead><tbody>
      <tr><td>40</td><td>8 ou 10</td><td>5 ou 4</td></tr><tr><td>30</td><td>6 ou 10</td><td>5 ou 3</td></tr><tr><td>20</td><td>4 ou 10</td><td>5 ou 2</td></tr><tr><td>10</td><td>2 ou 5</td><td>5 ou 2</td></tr></tbody></table></div>
    <h3>1ª etapa · cadeias normais</h3><ol><li>Gire a roleta 01 (prefixo: número de carbonos).</li><li>Gire a roleta 02 (infixo: an, en ou in). Em “gire novamente”, gire de novo.</li><li>O jogador decide a posição da ligação, monta a estrutura e dá o nome.</li><li>Cada grupo faz isso <b>4 vezes</b> e tem <b>5 minutos</b> para entregar as estruturas ao professor.</li></ol>
    <h3>2ª etapa · cadeias ramificadas</h3><ol><li>Repita as roletas 01 e 02 (cadeia principal). No digital, a roleta 01 da cadeia principal vai de 3C a 8C nesta etapa, porque com 1 ou 2 carbonos não há onde prender um ramo.</li><li>Gire a roleta 03: 1 ou 2 ramos. Para cada ramo, gire a roleta 01 de novo: ela diz o tamanho do ramo.</li><li>O jogador decide onde cada ramo entra. Cuidado: a cadeia principal é sempre a mais longa!</li><li>4 rodadas e <b>10 minutos</b> para entregar estruturas e nomes.</li></ol>
    <p>Vence o grupo que formar mais cadeias carbônicas corretas, mas, como diz o capítulo, <b>o intuito não é vencer, e sim aprender</b>.</p></section>
    <section class="secao"><h2>O que a versão digital acrescenta</h2><ul>
      <li><b>Sorteio justo</b>, feito antes da animação; com movimento reduzido, a roleta para na hora.</li>
      <li><b>Combinações impossíveis</b> (como uma ligação dupla com um carbono só) viram explicação e um novo giro.</li>
      <li><b>Correção automática</b> com o motor de nomenclatura do OrganiLab 3D: aceita a escrita atual (pent-2-eno) e a tradicional (2-penteno).</li>
      <li><b>Pontos por critério</b>: prefixo, infixo, construção, ramificações, numeração, nome, fórmula e justificativa (100 por molécula).</li>
      <li><b>Carbonito</b>, o mediador, pergunta antes de responder e dá dicas em níveis.</li>
      <li>Acessibilidade: teclado (Tab, Enter e Espaço), leitor de tela, roletas com texto além da cor, leitura em voz alta, modo escuro, sons opcionais e cronômetro com tempo ampliado ou desligado.</li></ul></section>
    ${botaoPDF()}`;
  mediador("Estas são as regras do jogo de mesa, que o modo clássico segue. No treino guiado você joga sozinho, sem pressa.");
}

/* ================= MEU DESEMPENHO ================= */
const NOMES_CRIT = { prefixo: "Prefixo", infixo: "Infixo", construcao: "Construção (valências)", principal: "Cadeia principal", ramos: "Ramificações", numeracao: "Numeração", nome: "Nomenclatura IUPAC", formula: "Fórmula molecular", just: "Justificativa" };
function telaDesempenho() {
  const crit = Object.entries(P.criterios);
  main.innerHTML = `<h1>📈 Meu desempenho</h1><p class="lead">O seu progresso fica neste aparelho e, com login, na sua conta. Usar acessibilidade ou jogar sem pressa nunca tira pontos.</p>
    <div class="grade numeros">
      <div class="cartao"><p class="num">${P.rodadas}</p><p>rodadas avaliadas</p></div><div class="cartao"><p class="num">${P.corretas}</p><p>cadeias corretas</p></div>
      <div class="cartao"><p class="num">${P.pontos}</p><p>pontos acumulados</p></div><div class="cartao"><p class="num">${Object.keys(P.unidades).length}/${UNIDADES.length}</p><p>unidades estudadas</p></div></div>
    <h2>Acertos por critério</h2>${crit.length ? `<div class="tabela"><table><caption>Na primeira tentativa de cada molécula</caption><thead><tr><th scope="col">Critério</th><th scope="col">Acertos</th><th scope="col">%</th></tr></thead><tbody>${crit.map(([id, x]) => `<tr><th scope="row">${NOMES_CRIT[id] || id}</th><td>${x.ok} de ${x.total}</td><td><span class="barra" style="--p:${Math.round(100 * x.ok / x.total)}%"></span> ${Math.round(100 * x.ok / x.total)}%</td></tr>`).join("")}</tbody></table></div>` : `<p>Ainda sem rodadas. <a href="#/treino">Comece um treino</a>.</p>`}
    <h2>Últimas moléculas</h2>${P.historico.length ? `<ol class="hist">${P.historico.slice(0, 15).map(h => `<li>${h.correta ? "✅" : "🔁"} ${esc(h.nome)} · ${h.etapa}ª etapa · ${h.pontos} pts <small>(${h.modo}, ${h.d})</small></li>`).join("")}</ol>` : "<p>—</p>"}`;
  const pior = crit.filter(([, x]) => x.total >= 2).sort((a, b) => a[1].ok / a[1].total - b[1].ok / b[1].total)[0];
  mediador(pior ? `O critério que mais pede revisão é <b>${NOMES_CRIT[pior[0]]}</b>. ${pior[0] === "nome" || pior[0] === "numeracao" ? "A Unidade 04 tem um exemplo animado." : pior[0] === "construcao" ? "A Unidade 01 explica a tetravalência." : "Treine mais algumas rodadas."}` : "Jogue algumas rodadas e eu mostro onde você está indo bem e o que revisar.");
}

/* ================= SOBRE ================= */
function telaSobre() {
  main.innerHTML = `<h1>ℹ️ Sobre o Roletas dos Hidrocarbonetos Digital</h1>
    <p class="lead">Versão digital do jogo <b>Roletas dos Hidrocarbonetos</b>, Capítulo 10 de <i>Elaboração de Jogos Didáticos no Ensino de Química: Desafios e Perspectivas</i>. <b>Carbon Spin 3D</b> é a marca visual da plataforma.</p>
    <section class="secao"><h2>Autoria do produto original</h2><p>Ayrton Matheus da Silva Nascimento; Gabriela Rejane Silva de Medeiros; Kilma da Silva Lima Viana.<br>DOI: <a href="${DOI}" target="_blank" rel="noopener">${DOI}</a></p>
      <p>Versão digital: GEPTEC – IFAL Campus Batalha. A correção dos nomes usa o motor de nomenclatura do <a href="../organica/">OrganiLab 3D</a>, do mesmo ecossistema.</p>
      ${botaoPDF("📄 PDF do Capítulo 10")}</section>
    <section class="secao"><h2>Linhas de Pesquisa</h2><p><b>Linha 1 – Tecnologias Educacionais e Jogos</b>: jogo digital gamificado, com acessibilidade. <b>Linha 4 – Recursos Didáticos e Inovação Pedagógica</b>: recurso didático derivado de um jogo publicado, com material de estudo e avaliação.</p></section>
    <section class="secao"><h2>Revisão científica do capítulo</h2><p>Pontos do texto original que a versão digital corrige ou atualiza. As correções foram <b>aprovadas pelo autor</b> em 27/12/2026.</p>
      <div class="tabela"><table><caption>Correções e atualizações aprovadas pelo autor</caption><thead><tr><th scope="col">Onde</th><th scope="col">No capítulo</th><th scope="col">Na versão digital</th><th scope="col">Por quê</th></tr></thead><tbody>${REVISAO.map(r => `<tr><td>${r.onde}</td><td>${r.original}</td><td>${r.digital}</td><td>${r.porque}</td></tr>`).join("")}</tbody></table></div></section>
    <section class="secao"><h2>Versões</h2><ol class="versoes">
      <li class="feito"><b>V1.0 · Núcleo pedagógico</b>: identidade visual, Carbonito, as cinco unidades, as três roletas originais, treino guiado, modo clássico e as questões do capítulo.</li>
      <li class="feito"><b>V1.1 · Moléculas em 3D, RA e RV</b> (esta): toda estrutura do jogo abre em 3D, com Realidade Aumentada e Virtual, a galeria de moléculas do cotidiano e foto/gravação para o administrador. Estava prevista para as versões 1.3 a 1.5 e foi antecipada.</li>
      <li><b>V1.2</b> · construtor molecular livre e validação química completa.</li><li><b>V1.3</b> · gamificação: níveis, conquistas e missões.</li>
      <li><b>V1.4</b> · laboratório virtual (combustão, densidade e ebulição).</li><li><b>V1.5</b> · sala de aula ao vivo.</li>
      <li><b>V1.6</b> · painéis, avaliações e relatórios.</li><li><b>V1.7</b> · cartões moleculares com QR Code.</li>
      <li><b>V1.8</b> · cadeias fechadas e aromáticos.</li><li><b>V1.9</b> · validação no GEPTEC Valida.</li><li><b>V2.0</b> · auditoria e consolidação.</li></ol></section>
    <p class="suave">Versão ${V}.</p>`;
  mediador("Este jogo nasceu no papel, com MDF e cartolina. A versão digital mantém as regras e a autoria, e marca o que é novo.");
}

desenhar();
