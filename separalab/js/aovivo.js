/* SeparaLab 360° · aula ao vivo. Quem conduz lança perguntas do Quiz, sistemas para contar fases e componentes,
   enquetes e cenas 3D dos processos (a etapa acompanha a de quem conduz). O botão "Sair da aula" fica sempre na tela:
   ninguém fica preso, e dá para voltar com o mesmo código. Sem ranking público: cada estudante vê só os próprios pontos. */
import { $, $$, esc, embaralhar, P, registrar, ler, CATEGORIAS } from "./util.js?v=20261226r";
import { sala, logado } from "./rede.js?v=20261226r";
import { BANCO } from "./quiz.js?v=20261226r";
import { SISTEMAS } from "./sistemas.js?v=20261226r";
import { FICHAS } from "./fichas.js?v=20261226r";
import { METODOS } from "./metodos.js?v=20261226r";
import { CENAS as LISTA_CENAS } from "./cenasids.js?v=20261226r";
import { baixarCsv } from "./turmas.js?v=20261226r";
import { imprimir, barraPdf, emFormato } from "./relatorio.js?v=20261226r";

const POLL = 1500;
const LETRAS = "ABCDEF";
const nomeProc = id => METODOS[id] ? METODOS[id].nome : (FICHAS[id] && FICHAS[id].nome) || id;
const CENAS = [...LISTA_CENAS].filter(id => METODOS[id]).sort((a, b) => nomeProc(a).localeCompare(nomeProc(b), "pt"));
const limpa = s => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

let S = null;   // estado da página
export function montar(el, params = []){
  const cod = (params[0] || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  S = { el, cod, v: 0, timer: 0, vivo: true, est: null, c3: null, cenaN: 0, registradas: new Set(), ultimaAtv: 0, relogio: 0, difHora: 0, erros: 0 };
  el.innerHTML = `<h1>📡 Aula ao vivo</h1><div id="av"><p class="dica">Esperando o login na conta GEPTEC…</p></div>`;
  logado().then(u => { if (!S || !S.vivo) return; const box = $("#av", el);
    if (!u) { box.innerHTML = `<div class="feedback info">Faça login para participar das aulas ao vivo.</div>`; return; }
    cod ? entrar(box) : saguao(box); });
  return { desmontar(){ if (!S) return; S.vivo = false; clearTimeout(S.timer); if (S.alto) removeEventListener("resize", S.alto); clearInterval(S.relogio); if (S.c3) S.c3.parar(); S = null; } };
}

/* ---------- antes de entrar ---------- */
async function saguao(box){
  box.innerHTML = `<section class="tu-bloco"><h2>Entrar numa aula</h2>
      <form id="avEntrar" class="linha"><label>Código da aula <input name="codigo" class="codigo" maxlength="8" autocomplete="off" required placeholder="EX: K7P2QM"></label>
      <label class="check"><input type="checkbox" name="nome"> Mostrar meu nome para a turma</label><button class="bt pri">Entrar</button></form>
      <p class="dica">Sem marcar, a turma vê você como “Participante 3”, por exemplo. Quem conduz a aula sempre vê o seu nome.</p></section>
    <div id="avMinhas"><p class="dica">Carregando suas aulas…</p></div>`;
  $("#avEntrar", box).onsubmit = e => { e.preventDefault(); sessionStorage.setItem("sl_av_nome", e.target.nome.checked ? "1" : "0"); location.hash = "#/aovivo/" + e.target.codigo.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); };
  let D; try { D = await sala("minhas"); } catch (e) { $("#avMinhas", box).innerHTML = `<div class="feedback erro">⚠️ ${esc(e.message)}</div>`; return; }
  if (!S || !S.vivo) return;
  const lista = l => `<ul class="tu-salas">${l.map(s => `<li><a href="#/aovivo/${esc(s.codigo)}"><b>${esc(s.nome)}</b></a> <span class="dica">${esc(s.criada_em)} · ${s.atividades} atividade(s)${s.participantes != null ? ` · ${s.participantes} participante(s)` : ""} · ${s.estado === "aberta" ? "🟢 aberta" : "encerrada"}</span></li>`).join("")}</ul>`;
  $("#avMinhas", box).innerHTML = `${D.professor ? `<section class="tu-bloco"><h2>🧑‍🏫 Criar aula ao vivo</h2>
      <form id="avCriar" class="pilha"><label>Nome da aula <input name="nome" maxlength="120" required placeholder="Revisão: fases e componentes"></label>
      <div class="linha"><label>Turma (opcional) <select name="turma"><option value="">— aberta a quem tiver o código —</option>${D.turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label>
      <label class="check"><input type="checkbox" name="so"> Só estudantes da turma</label></div>
      <label>Link da videochamada (opcional) <input name="video" type="url" placeholder="https://meet.google.com/…"></label>
      <button class="bt pri">Criar e abrir a aula</button></form><div id="avCriarMsg"></div>
      ${D.conduzo.length ? `<h3>Aulas que conduzi</h3>${lista(D.conduzo)}` : ""}</section>` : ""}
    ${D.participei.length ? `<section class="tu-bloco"><h2>Aulas de que participei</h2>${lista(D.participei)}</section>` : ""}`;
  const f = $("#avCriar", box);
  if (f) f.onsubmit = async e => { e.preventDefault();
    try { const r = await sala("criar", { nome: f.nome.value, turma_id: +f.turma.value || 0, so_turma: f.so.checked, video: f.video.value }); location.hash = "#/aovivo/" + r.codigo; }
    catch (er) { $("#avCriarMsg", box).innerHTML = `<div class="feedback erro">⚠️ ${esc(er.message)}</div>`; } };
}

async function entrar(box){
  box.innerHTML = `<p class="dica">Entrando na aula ${esc(S.cod)}…</p>`;
  try { await sala("entrar", { codigo: S.cod, mostrar_nome: sessionStorage.getItem("sl_av_nome") === "1" }); }
  catch (e) { box.innerHTML = `<div class="feedback erro" role="alert">⚠️ ${esc(e.message)}</div><p><a class="bt" href="#/aovivo">← Voltar</a></p>`; return; }
  if (!S || !S.vivo) return;
  box.innerHTML = `<div class="av-topo" role="region" aria-label="Aula ao vivo">
      <div><b class="av-nome"></b><span class="dica av-sub"></span></div>
      <div class="linha av-acoes"><button class="bt mini" id="avMao" aria-pressed="false" hidden>✋ Levantar a mão</button>
      <button class="bt perigo" id="avSair">🚪 Sair da aula</button></div></div>
    <div id="avVideo"></div><div id="avAtv" aria-live="polite"></div><div id="avHost"></div>`;
  $("#avSair", box).onclick = sair;
  const topo = document.querySelector(".topo"), alto = () => document.documentElement.style.setProperty("--topo-h", (topo ? topo.offsetHeight : 0) + "px");
  alto(); S.alto = alto; addEventListener("resize", alto);
  $("#avMao", box).onclick = async () => { const on = $("#avMao", box).getAttribute("aria-pressed") !== "true"; try { await sala("mao", { codigo: S.cod, mao: on }); } catch (e) {} puxar(true); };
  S.relogio = setInterval(relogio, 500);
  puxar(true);
}

async function sair(){
  if (!S) return;
  const host = S.est && S.est.sou_host;
  if (!host) { try { await sala("sair", { codigo: S.cod }); } catch (e) {} }
  location.hash = "#/aovivo";
}

async function puxar(ja){
  if (!S || !S.vivo) return;
  clearTimeout(S.timer);
  try {
    const r = await sala("estado", null, `&codigo=${encodeURIComponent(S.cod)}&v=${ja ? 0 : S.v}`);
    if (!S || !S.vivo) return;
    S.erros = 0; S.difHora = r.agora_ms - Date.now();
    if (r.mudou) { S.v = r.v; S.est = r; desenhar(); }
    else if (S.est && S.est.sou_host) { S.est.on = r.on; marcarOnline(); }
  } catch (e) {
    if (!S || !S.vivo) return; S.erros++;
    const box = $("#avAtv", S.el); if (box && S.erros === 3) box.insertAdjacentHTML("afterbegin", `<div class="feedback erro av-conexao">⚠️ ${esc(e.message)} Tentando de novo…</div>`);
    if (e.status === 404 || e.status === 403) return;
  }
  S.timer = setTimeout(() => puxar(false), document.hidden ? POLL * 3 : POLL);
}

/* ---------- desenho do estado ---------- */
function desenhar(){
  const E = S.est, el = S.el, atvBox = $("#avAtv", el);
  $(".av-nome", el).textContent = E.nome;
  $(".av-sub", el).textContent = ` · código ${E.codigo} · ${E.estado === "aberta" ? "🟢 ao vivo" : "aula encerrada"}${E.host ? " · conduz: " + E.host : ""}${!E.sou_host && typeof E.participantes === "number" ? ` · ${E.participantes} na sala` : ""}`;
  if (E.fora) {
    if (S.c3) { S.c3.parar(); S.c3 = null; S.cenaN = 0; }
    atvBox.innerHTML = E.retirado ? `<div class="feedback erro">Quem conduz a aula retirou você desta sala.</div><p><a class="bt" href="#/aovivo">← Voltar</a></p>`
      : `<div class="feedback info">Você não está nesta aula agora.</div><p><button class="bt pri" id="avVoltar">Entrar de novo</button> <a class="bt" href="#/aovivo">← Voltar</a></p>`;
    const b = $("#avVoltar", el); if (b) b.onclick = () => entrar($("#av", el));
    $("#avMao", el).hidden = true; $("#avHost", el).innerHTML = ""; return;
  }
  const mao = $("#avMao", el); mao.hidden = E.sou_host || E.estado !== "aberta";
  if (E.eu) { mao.setAttribute("aria-pressed", String(E.eu.mao)); mao.textContent = E.eu.mao ? "✋ Baixar a mão" : "✋ Levantar a mão"; }
  $("#avSair", el).textContent = E.sou_host ? "← Sair do painel (a aula continua)" : "🚪 Sair da aula";
  $("#avVideo", el).innerHTML = E.video ? `<p><a class="bt" href="${esc(E.video)}" target="_blank" rel="noopener">🎥 Abrir a videochamada</a></p>` : "";

  const A = E.atv;
  if (E.estado !== "aberta") { if (S.c3) { S.c3.parar(); S.c3 = null; S.cenaN = 0; } atvBox.innerHTML = fim(E); }
  else if (!A) { if (S.c3) { S.c3.parar(); S.c3 = null; S.cenaN = 0; } atvBox.innerHTML = `<div class="av-espera"><span class="av-pulso" aria-hidden="true">🧪</span><p>${E.sou_host ? "Lance a primeira atividade no painel abaixo." : "Aguarde: quem conduz vai lançar a primeira atividade."}</p></div>`; }
  else atividade(atvBox, A, E);
  if (A && A.fase === "revelada" && !E.sou_host) registrarNoProgresso(A);
  if (E.sou_host) painelHost(E); else $("#avHost", el).innerHTML = "";
}

function fim(E){
  const eu = E.eu;
  return `<div class="av-espera"><span aria-hidden="true">🏁</span><h2>Aula encerrada</h2>
    ${eu ? `<p>Você acertou <b>${eu.ac}</b> de <b>${eu.n}</b> respostas e fez <b>${eu.pts}</b> pontos nesta aula.</p>` : ""}
    ${E.sou_host ? `<p><button class="bt pri" data-host="pdf">🖨️ Relatório (PDF)</button> <button class="bt" data-host="docx">📄 Relatório (Word)</button> <button class="bt" data-host="csv">⬇️ Relatório (CSV)</button> <button class="bt perigo" data-host="excluir">🗑️ Excluir a aula</button></p>` : ""}
    <p><a class="bt" href="#/aovivo">← Aulas ao vivo</a></p></div>`;
}

function atividade(box, A, E){
  const host = E.sou_host;
  if (A.tipo === "cena") {
    if (!S.c3 || S.cenaN !== A.n) {
      if (S.c3) { S.c3.parar(); S.c3 = null; }
      S.cenaN = A.n;
      box.innerHTML = `<div class="av-atv"><p class="av-tipo">🎬 Processo em 3D · atividade ${A.n}</p><h2>${esc(A.titulo)}</h2>
        <p class="dica">${host ? "Mude a etapa na cena: a turma acompanha a sua etapa." : "A etapa acompanha a de quem conduz a aula. Você pode girar e aproximar a cena."}</p><div id="avCena"></div></div>`;
      const n = A.n;
      import("./processo3d.js?v=20261226r").then(m => m.cena3D($("#avCena", box), A.dados.id, { altura: 380, aoPasso: host ? p => sala("passo", { codigo: S.cod, passo: p }).catch(() => {}) : null }))
        .then(c => { if (!S || S.cenaN !== n) { c && c.parar(); return; } S.c3 = c; if (c && !host) c.irPara(S.est.atv ? S.est.atv.passo : 0); });
    } else if (!host) S.c3.irPara(A.passo);
    return;
  }
  if (S.c3) { S.c3.parar(); S.c3 = null; S.cenaN = 0; }
  const aberta = A.fase === "aberta", rev = A.fase === "revelada", G = A.gabarito;
  const fator = E.eu ? E.eu.fator : 1;
  let corpo = "";
  if (A.tipo === "perg" || A.tipo === "enq") {
    const dist = A.dist || {}, total = Object.values(dist).reduce((s, x) => s + x, 0);
    corpo = `<p class="av-perg">${esc(A.dados.p)}</p>
      <div class="av-ops">${A.dados.op.map((o, i) => { const certa = G && A.tipo === "perg" && G.certa === i, minha = A.minha === String(i), q = dist[i] || 0;
        return `<button type="button" class="av-op${minha ? " sel" : ""}${(rev || host) && certa ? " certa" : ""}${rev && minha && !certa && A.tipo === "perg" ? " errada" : ""}" data-r="${i}" ${aberta && !host ? "" : "disabled"} aria-pressed="${minha}">
          <b>${LETRAS[i]}</b><span>${esc(o)}</span>${A.dist ? `<i class="av-dist" style="width:${total ? q / total * 100 : 0}%"></i><em>${q}</em>` : ""}</button>`; }).join("")}</div>
      ${A.dados.fonte ? `<p class="dica">Fonte: ${esc(A.dados.fonte)}</p>` : ""}`;
  } else if (A.tipo === "sistema") {
    const [mf, mc] = (A.minha || ",").split(",");
    corpo = `<p class="av-perg">Quantas <b>fases</b> e quantos <b>componentes</b> tem este sistema?</p>
      <p class="av-sistema">🧫 ${esc(A.dados.nome)}</p>${A.dados.cond ? `<p class="dica">Condição: ${esc(A.dados.cond)}</p>` : ""}
      ${host ? "" : `<form class="linha av-fc"><label>Fases <select name="f" ${aberta ? "" : "disabled"}>${[1, 2, 3, 4, 5, 6].map(n => `<option${String(n) === mf ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        <label>Componentes <select name="c" ${aberta ? "" : "disabled"}>${[1, 2, 3, 4, 5, 6].map(n => `<option${String(n) === mc ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        ${aberta ? `<button class="bt pri">${A.minha ? "Trocar resposta" : "Enviar"}</button>` : ""}</form>`}
      ${A.dist ? `<div class="av-tally">${Object.entries(A.dist).sort((a, b) => b[1] - a[1]).map(([k, q]) => { const [f, c] = k.split(","); return `<span class="${G && +f === G.f && +c === G.c ? "certa" : ""}">${f} fase(s), ${c} comp.: <b>${q}</b></span>`; }).join("")}</div>` : ""}`;
  }
  const res = rev && A.tipo !== "enq" ? (A.minha == null ? `<div class="feedback info">Você não respondeu esta.</div>` : A.acertei ? `<div class="feedback ok">✅ Você acertou! +10 pontos.</div>` : `<div class="feedback erro">❌ Não foi desta vez.</div>`) : "";
  const gab = G && (rev || host) ? (A.tipo === "sistema" ? `<p><b>Resposta:</b> ${G.f} fase(s) e ${G.c} componente(s).</p>` : "") + (G.ex ? `<div class="av-ex">💡 ${esc(G.ex)}</div>` : "") : "";
  box.innerHTML = `<div class="av-atv"><p class="av-tipo">${A.tipo === "perg" ? "❓ Pergunta" : A.tipo === "enq" ? "📊 Enquete" : "🧫 Fases e componentes"} · atividade ${A.n}
      <span class="av-relogio" data-ini="${A.inicio_ms}" data-t="${A.tempo_s}" data-f="${fator}" ${aberta && A.tempo_s ? "" : "hidden"}></span></p>
    <h2>${esc(A.titulo)}</h2>${corpo}
    <p class="dica av-status">${aberta ? (host ? `${A.respostas} resposta(s) até agora.` : A.minha != null ? "✔️ Resposta enviada. Você pode trocar enquanto a atividade estiver aberta." : "Escolha a sua resposta.") : rev ? "" : "⏸ Respostas encerradas. Aguarde a correção."}</p>
    ${res}${rev || host ? gab : ""}
    <p>${(A.dados.p || A.dados.nome) ? `<button type="button" class="bt mini" data-ler-atv>🔊 Ouvir</button>` : ""}</p></div>`;
  $$("[data-r]", box).forEach(b => b.onclick = () => responder(A, b.dataset.r));
  const fc = $(".av-fc", box); if (fc) fc.onsubmit = e => { e.preventDefault(); responder(A, `${fc.f.value},${fc.c.value}`); };
  const ouv = $("[data-ler-atv]", box); if (ouv) ouv.onclick = () => ler(A.tipo === "sistema" ? `Quantas fases e quantos componentes tem: ${A.dados.nome}?` : `${A.dados.p}. ${A.dados.op.map((o, i) => `${LETRAS[i]}: ${o}`).join(". ")}`);
  relogio();
}

async function responder(A, r){
  const st = $(".av-status", S.el); if (st) st.textContent = "Enviando…";
  try { await sala("responder", { codigo: S.cod, n: A.n, resposta: r }); }
  catch (e) { if (st) st.textContent = "⚠️ " + e.message; return; }
  puxar(true);
}

function relogio(){
  if (!S) return;
  const r = $(".av-relogio", S.el); if (!r || r.hidden) return;
  const fim = +r.dataset.ini + +r.dataset.t * +r.dataset.f * 1000, falta = Math.max(0, Math.ceil((fim - (Date.now() + S.difHora)) / 1000));
  r.textContent = `⏱ ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}`; r.classList.toggle("acabando", falta <= 10);
}

/* depois da correção, a resposta conta no painel de aprendizagem do estudante (eixo da pergunta) */
function registrarNoProgresso(A){
  const k = S.cod + ":" + A.n; if (S.registradas.has(k) || A.minha == null || A.tipo === "enq" || A.tipo === "cena") return;
  S.registradas.add(k);
  const cat = A.tipo === "sistema" ? "fases" : (BANCO.find(q => q.id === A.dados.ref) || {}).cat;
  if (cat && CATEGORIAS[cat]) registrar(cat, !!A.acertei, "pratica", "aovivo:" + (A.dados.ref || A.dados.id || ""));
}

/* ---------- painel de quem conduz ---------- */
function painelHost(E){
  const box = $("#avHost", S.el), A = E.atv, aberta = E.estado === "aberta";
  const parts = E.participantes || [];
  const htmlParts = `<section class="tu-bloco"><h3>👥 Participantes (${parts.length})</h3>
    ${parts.length ? `<div class="tabela"><table class="tabela av-parts"><thead><tr><th>Nome</th><th>Agora</th><th>Respondeu</th><th>Acertos</th><th>Pontos</th><th></th></tr></thead><tbody>
    ${parts.map(p => `<tr data-id="${p.id}"><td><span class="av-on" aria-hidden="true"></span> ${esc(p.nome)} ${p.mao ? `<span class="av-maoi" title="mão levantada">✋</span>` : ""} ${p.fator > 1 ? `<span class="tu-aj" title="mais tempo nas atividades cronometradas">⏱×${String(p.fator).replace(".", ",")}</span>` : ""}</td>
      <td class="av-online">—</td><td>${A && A.tipo !== "cena" ? (p.fez ? "✔️" : "…") : "—"}</td><td>${p.ac}/${p.n}</td><td>${p.pts}</td>
      <td>${aberta ? `<button class="bt mini" data-tirar="${p.id}" aria-label="Retirar ${esc(p.nome)} da aula">Retirar</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`
    : `<p class="vazio">Ninguém entrou ainda. Passe o código <b class="codigo">${esc(E.codigo)}</b> — a turma entra em SeparaLab → Ao vivo.</p>`}</section>`;
  if (!aberta) { box.innerHTML = htmlParts; ligarHost(box); return; }
  // o formulário de lançar não é redesenhado a cada consulta (para não perder o que está sendo digitado)
  if (!$("#avLancar", box)) {
    box.innerHTML = `<section class="tu-bloco av-painel"><h3>🎛️ Painel de quem conduz</h3>
      <div class="linha" id="avCtl"></div>
      <details open><summary><b>Lançar atividade</b></summary>
      <form id="avLancar" class="pilha">
        <div class="linha av-tipos" role="radiogroup" aria-label="Tipo de atividade">
          ${[["banco", "❓ Pergunta do Quiz"], ["propria", "✍️ Pergunta minha"], ["sistema", "🧫 Fases e componentes"], ["enq", "📊 Enquete"], ["cena", "🎬 Processo em 3D"]].map(([v, n], i) => `<label class="check"><input type="radio" name="tipo" value="${v}"${i ? "" : " checked"}> ${n}</label>`).join("")}</div>
        <div data-t="banco"><div class="linha"><label>Eixo <select name="cat"><option value="">todos</option>${Object.entries(CATEGORIAS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select></label></div>
          <label>Questão <select name="q"></select></label></div>
        <div data-t="propria enq" hidden><label>Pergunta <textarea name="p" rows="2" maxlength="900"></textarea></label>
          <div class="av-opsform">${[0, 1, 2, 3].map(i => `<label class="linha"><input type="radio" name="certa" value="${i}"${i ? "" : " checked"} aria-label="Alternativa ${LETRAS[i]} é a certa" class="so-propria"> ${LETRAS[i]} <input name="op${i}" maxlength="300" placeholder="${i < 2 ? "obrigatória" : "opcional"}"></label>`).join("")}</div>
          <label class="so-propria">Explicação para mostrar na correção (opcional) <input name="ex" maxlength="900"></label></div>
        <div data-t="sistema" hidden><label>Sistema <select name="sis">${SISTEMAS.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join("")}</select></label></div>
        <div data-t="cena" hidden><label>Processo <select name="cena">${CENAS.map(id => `<option value="${id}">${esc(nomeProc(id))}</option>`).join("")}</select></label></div>
        <div class="linha"><label>Tempo <select name="tempo">${[[0, "sem tempo"], [30, "30 s"], [60, "1 min"], [90, "1 min 30 s"], [120, "2 min"], [180, "3 min"], [300, "5 min"]].map(([v, n]) => `<option value="${v}">${n}</option>`).join("")}</select></label>
          <button class="bt pri">🚀 Lançar para a turma</button></div>
        <p class="dica">Quem tem “mais tempo” ligado (no ♿ ou definido na turma) ganha o tempo multiplicado automaticamente.</p>
      </form><div id="avLancarMsg"></div></details></section><div id="avParts"></div>`;
    montarForm($("#avLancar", box));
  }
  $("#avCtl", box).innerHTML = `${A && A.tipo !== "cena" && A.fase === "aberta" ? `<button class="bt" data-host="fechar">⏸ Encerrar respostas</button>` : ""}
    ${A && A.tipo !== "cena" && A.fase !== "revelada" ? `<button class="bt pri" data-host="revelar">✅ Mostrar a correção</button>` : ""}
    <button class="bt" data-host="pdf">🖨️ Relatório (PDF)</button><button class="bt" data-host="docx">📄 Relatório (Word)</button><button class="bt" data-host="csv">⬇️ Relatório (CSV)</button><button class="bt perigo" data-host="encerrar">🏁 Encerrar a aula</button>`;
  $("#avParts", box).innerHTML = htmlParts;
  marcarOnline(); ligarHost(box);
}

function ligarHost(box){
  $$("[data-host]", S.el).forEach(b => b.onclick = () => acaoHost(b.dataset.host));
  $$("[data-tirar]", box).forEach(b => b.onclick = async () => { if (!confirm("Retirar esta pessoa da aula? Ela não poderá voltar a esta sala.")) return; try { await sala("remover", { codigo: S.cod, usuario_id: +b.dataset.tirar }); puxar(true); } catch (e) { alert(e.message); } });
}
function marcarOnline(){
  if (!S || !S.est) return; const on = new Set(S.est.on || []);
  $$(".av-parts tr[data-id]", S.el).forEach(tr => { const o = on.has(+tr.dataset.id); tr.classList.toggle("on", o); const c = $(".av-online", tr); if (c) c.textContent = o ? "🟢 na tela" : "⚪ ausente"; });
}

async function acaoHost(a){
  try {
    if (a === "csv") return relatorio();
    if (a === "pdf") return relatorioPdf();
    if (a === "docx") return emFormato("docx", relatorioPdf);
    if (a === "encerrar" && !confirm("Encerrar a aula para todos? Depois dá para baixar o relatório.")) return;
    if (a === "excluir") { if (!confirm("Excluir a aula e todas as respostas? Isto não pode ser desfeito.")) return; await sala("excluir", { codigo: S.cod }); location.hash = "#/aovivo"; return; }
    await sala(a, { codigo: S.cod }); puxar(true);
  } catch (e) { alert(e.message); }
}

function montarForm(f){
  const qs = () => { const c = f.cat.value; f.q.innerHTML = BANCO.filter(q => !c || q.cat === c).map(q => `<option value="${q.id}">${esc(limpa(q.q).slice(0, 110))}${limpa(q.q).length > 110 ? "…" : ""}</option>`).join(""); };
  const tipo = () => { const t = f.tipo.value; $$("[data-t]", f).forEach(d => d.hidden = !d.dataset.t.split(" ").includes(t)); $$(".so-propria", f).forEach(x => x.hidden = t !== "propria"); };
  f.cat.onchange = qs; $$("[name=tipo]", f).forEach(r => r.onchange = tipo); qs(); tipo();
  f.onsubmit = async e => {
    e.preventDefault(); const t = f.tipo.value, m = $("#avLancarMsg", S.el); let corpo;
    if (t === "banco") {
      const q = BANCO.find(x => x.id === f.q.value); if (!q) return;
      const ordem = embaralhar(q.ops.map((o, i) => [o, i]));
      corpo = { tipo: "perg", titulo: "Pergunta", dados: { p: limpa(q.q), op: ordem.map(x => limpa(x[0])), certa: ordem.findIndex(x => x[1] === q.c), ex: q.exp, ref: q.id, fonte: q.fonte } };
    } else if (t === "propria" || t === "enq") {
      const op = [0, 1, 2, 3].map(i => f["op" + i].value.trim());
      const usadas = op.map((o, i) => [o, i]).filter(x => x[0]);
      const certa = usadas.findIndex(x => x[1] === +f.certa.value);
      if (t === "propria" && certa < 0) { m.innerHTML = `<div class="feedback erro">Marque como certa uma alternativa preenchida.</div>`; return; }
      corpo = { tipo: t === "enq" ? "enq" : "perg", titulo: t === "enq" ? "Enquete" : "Pergunta", dados: { p: f.p.value, op: usadas.map(x => x[0]), certa, ex: f.ex.value } };
    } else if (t === "sistema") {
      const s = SISTEMAS.find(x => x.id === f.sis.value);
      corpo = { tipo: "sistema", titulo: "Fases e componentes", dados: { id: s.id, nome: s.nome, cond: s.cond || "", f: s.esperado[0], c: s.esperado[1],
        ex: `${s.esperado[0]} fase(s) e ${s.esperado[1]} componente(s)${s.cond ? ", " + s.cond : ""}. Fase é cada porção com o mesmo aspecto e as mesmas propriedades; componente é cada substância presente.` } };
    } else {
      corpo = { tipo: "cena", titulo: nomeProc(f.cena.value), dados: { id: f.cena.value, nome: nomeProc(f.cena.value) } };
    }
    corpo.codigo = S.cod; corpo.tempo_s = t === "cena" ? 0 : +f.tempo.value;
    try { await sala("lancar", corpo); m.innerHTML = ""; if (t === "propria" || t === "enq") { f.p.value = ""; [0, 1, 2, 3].forEach(i => f["op" + i].value = ""); f.ex.value = ""; } puxar(true); }
    catch (er) { m.innerHTML = `<div class="feedback erro">⚠️ ${esc(er.message)}</div>`; }
  };
}

async function relatorio(){
  const R = await sala("relatorio", null, "&codigo=" + encodeURIComponent(S.cod));
  const at = Object.fromEntries(R.atividades.map(a => [a.n, a]));
  const txt = (a, r) => { if (!a) return r; if (a.tipo === "sistema") { const [f, c] = r.split(","); return `${f} fase(s), ${c} componente(s)`; } const o = (a.dados.op || [])[+r]; return o != null ? `${LETRAS[+r]}) ${o}` : r; };
  const certa = a => !a ? "" : a.tipo === "sistema" ? `${a.gabarito.f} fase(s), ${a.gabarito.c} componente(s)` : a.tipo === "perg" ? `${LETRAS[a.gabarito.certa]}) ${a.dados.op[a.gabarito.certa]}` : "";
  const linhas = [["Atividade", "Tipo", "Enunciado", "Estudante", "Resposta", "Resposta certa", "Acertou", "Pontos", "Tempo (s)"],
    ...R.respostas.map(r => { const a = at[r.n]; return [r.n, a ? a.tipo : "", a ? (a.dados.p || a.dados.nome || a.titulo) : "", r.nome, txt(a, r.resposta), certa(a), a && a.tipo !== "enq" ? (r.acertou ? "sim" : "não") : "", r.pontos, (r.tempo_ms / 1000).toFixed(1)]; })];
  baixarCsv(`separalab-aula-${R.codigo}.csv`, linhas);
}

/* relatório da aula em PDF: acerto por atividade (com a distribuição) e resumo por participante */
async function relatorioPdf(){
  const R = await sala("relatorio", null, "&codigo=" + encodeURIComponent(S.cod));
  const por = {}; R.respostas.forEach(r => (por[r.n] = por[r.n] || []).push(r));
  const pessoas = {}; R.respostas.forEach(r => { const p = pessoas[r.usuario_id] = pessoas[r.usuario_id] || { nome: r.nome, n: 0, ac: 0, pts: 0 }; const a = R.atividades.find(x => x.n === r.n); if (a && a.tipo !== "enq") { p.n++; p.ac += r.acertou; } p.pts += r.pontos; });
  const tipo = { perg: "Pergunta", sistema: "Fases e componentes", enq: "Enquete", cena: "Cena 3D" };
  const linhaAtv = a => {
    const L = por[a.n] || [], ok = L.filter(r => r.acertou).length;
    if (a.tipo === "cena") return `<tr><td>${a.n}</td><td>${tipo[a.tipo]}</td><td>${esc(a.dados.nome || a.titulo)}</td><td colspan="2">—</td></tr>`;
    const dist = {}; L.forEach(r => dist[r.resposta] = (dist[r.resposta] || 0) + 1);
    const nomeR = k => a.tipo === "sistema" ? k.replace(",", " fase(s), ") + " comp." : `${LETRAS[+k]}) ${(a.dados.op || [])[+k] || ""}`;
    const certa = a.tipo === "perg" ? `${LETRAS[a.gabarito.certa]}) ${a.dados.op[a.gabarito.certa]}` : a.tipo === "sistema" ? `${a.gabarito.f} fase(s), ${a.gabarito.c} componente(s)` : "";
    return `<tr><td>${a.n}</td><td>${tipo[a.tipo] || a.tipo}</td><td>${esc(a.dados.p || a.dados.nome || a.titulo)}${certa ? `<br><span class="rp-ok">Certa: ${esc(certa)}</span>` : ""}
      <br><span class="rp-nota">${Object.entries(dist).sort((x, y) => y[1] - x[1]).map(([k, q]) => `${esc(nomeR(k))}: ${q}`).join(" · ") || "sem respostas"}</span></td>
      <td>${L.length}</td><td>${a.tipo === "enq" ? "—" : L.length ? `${Math.round(ok / L.length * 100)}% ${barraPdf(ok / L.length)}` : "—"}</td></tr>`;
  };
  const corpo = `<section class="rp-resumo"><div><b>${R.atividades.length}</b><span>atividades</span></div><div><b>${Object.keys(pessoas).length}</b><span>participantes que responderam</span></div><div><b>${R.respostas.length}</b><span>respostas</span></div></section>
    <h2>Atividades</h2><table><thead><tr><th>#</th><th>Tipo</th><th>Enunciado e respostas</th><th>Respostas</th><th>Acerto</th></tr></thead><tbody>${R.atividades.map(linhaAtv).join("")}</tbody></table>
    <h2>Participantes</h2>${Object.keys(pessoas).length ? `<table><thead><tr><th>Participante</th><th>Acertos</th><th>Pontos</th></tr></thead><tbody>${Object.values(pessoas).sort((a, b) => a.nome.localeCompare(b.nome, "pt")).map(p => `<tr><td>${esc(p.nome)}</td><td>${p.ac}/${p.n}</td><td>${p.pts}</td></tr>`).join("")}</tbody></table>` : "<p>Ninguém respondeu.</p>"}
    <p class="rp-nota">Relatório para uso de quem conduziu a aula. Os nomes não aparecem para a turma durante a aula.</p>`;
  imprimir({ titulo: `Aula ao vivo: ${R.nome}`, subtitulo: `código ${esc(R.codigo)}`, corpo, arquivo: `separalab-aula-${R.codigo}` });
}
