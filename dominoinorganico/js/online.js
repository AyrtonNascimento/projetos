/* =========================================================
   Dominó Inorgânico Digital · Versão 3.0 · partidas online, sala de aula ao vivo e turmas
   O servidor (api/domino-mesa.php, domino-sala.php, domino.php) embaralha, guarda as mãos e confere cada jogada;
   esta tela só mostra o que o servidor manda e envia a escolha do estudante.
   Tempo real: consulta a cada 1,5 s; o servidor só manda dados quando a versão muda.
   ========================================================= */
import { FUNCOES, ORDEM_FUNCOES, COMPOSTOS, XP } from "./dados.js?v=20261226j";
import * as M from "./motor.js?v=20261226j";
import * as MESA from "./mesa3d.js?v=20261226j";
import { gerarBanco, TEMAS, NIVEIS } from "./quiz.js?v=20261226j";

let C;
export function iniciar(ctx) { C = ctx; }
const $ = (s, el = document) => el.querySelector(s);
const B = M.bonita, esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fnNome = f => FUNCOES[f].nome;
const API = new URL("../../api/", import.meta.url);
const AJ = { tempo: "⏳ mais tempo", voz: "🔊 voz", libras: "🤟 Libras", legendas: "💬 legendas", fonte: "🔠 fonte", contraste: "◐ contraste", alvos: "👆 botões grandes",
  leitura: "📖 leitura", foco: "🎯 foco", cores: "🎨 cores", movimento: "🌀 menos movimento", brilho: "🔅 brilho" };

class ErroApi extends Error { constructor(m, status) { super(m); this.status = status; } }
async function api(arq, acao, corpo, extra = "") {
  let r;
  try {
    r = await fetch(new URL(`${arq}?acao=${encodeURIComponent(acao)}${extra}`, API), { method: corpo ? "POST" : "GET", credentials: "same-origin",
      headers: corpo ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined });
  } catch (e) { throw new ErroApi("Sem conexão com o servidor. Confira a internet: a partida continua guardada.", 0); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && window.GEPTEC_AUTH) GEPTEC_AUTH.mostrarLogin();
  if (!r.ok || String(j.success) !== "true") throw new ErroApi(j.message || `Erro ${r.status} no servidor.`, r.status);
  return j;
}
const mesa = (a, c, e) => api("domino-mesa.php", a, c, e), sala = (a, c, e) => api("domino-sala.php", a, c, e), geral = (a, c, e) => api("domino.php", a, c, e);

/* consulta periódica: para quando a rota muda (app.js chama parar) */
let timer = null, ciclo = 0;
export function parar() { clearTimeout(timer); timer = null; ciclo++; }
function sondar(fn) {
  parar(); const meu = ciclo;
  const tick = async () => {
    if (meu !== ciclo) return;
    try { await fn(); } catch (e) { const s = $("#onStatus"); if (s) s.textContent = "⚠️ " + e.message; }
    if (meu === ciclo) timer = setTimeout(tick, document.hidden ? 4000 : 1500);
  };
  tick();
}
const aviso = (el, t, ok = false) => { if (el) el.innerHTML = `<div class="aviso ${ok ? "ok" : "erro"}">${t}</div>`; };
function exigirLogin(main, titulo) {
  if (window.GEPTEC_AUTH && GEPTEC_AUTH.usuario) return true;
  main.innerHTML = `<h1>${titulo}</h1><p class="aviso">Para jogar online, entrar numa sala ou numa turma, faça login com a sua conta do GEPTEC.</p>
    <p><button type="button" class="bt pri" id="onLogin">🔑 Entrar</button></p>`;
  $("#onLogin").addEventListener("click", () => GEPTEC_AUTH && GEPTEC_AUTH.mostrarLogin());
  document.addEventListener("geptec:login", () => { if (location.hash.match(/online|mesa|aovivo|sala|turmas/)) dispatchEvent(new HashChangeEvent("hashchange")); }, { once: true });
  return false;
}
const qr = async (el, link) => {
  if (!el) return;
  try { const { default: qrcode } = await import("../lib/qrcode/qrcode.js"); const q = qrcode(0, "M"); q.addData(link); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); }
  catch (e) { el.textContent = link; }
};
const linkDe = h => location.href.split("#")[0] + h;
const copiar = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } };
const radio = (n, v, t, atual) => `<label><input type="radio" name="${n}" value="${v}" ${String(atual) === String(v) ? "checked" : ""}> ${t}</label>`;
const regrasHTML = c => `<fieldset><legend>Meta da partida</legend><div class="opcoes">${[1, 2, 3, 4, 5, 6].map(n => radio("meta", n, `${n} ponto${n > 1 ? "s" : ""}`, c.meta ?? 3)).join("")}</div></fieldset>
  <fieldset><legend>Pontos das peças (número atômico)</legend><div class="opcoes">${radio("criterio", "distintos", "Soma dos Z dos elementos", c.criterio || "distintos")}${radio("criterio", "atomos", "Z × número de átomos", c.criterio)}</div></fieldset>
  <fieldset><legend>Empate no fechamento</legend><div class="opcoes">${radio("empate", "ninguem", "Rodada sem vencedor", c.empate || "ninguem")}${radio("empate", "menos_pecas", "Vence quem tem menos peças", c.empate)}</div></fieldset>
  <fieldset><legend>Explicação dos erros</legend><div class="opcoes">${radio("explicacoes", "agora", "Na hora", c.explicacoes || "agora")}${radio("explicacoes", "fim", "Só no fim da rodada (sem vantagem na partida)", c.explicacoes)}</div></fieldset>`;

/* modelos de partida do professor (versão 4.0): a escolha substitui as regras do formulário */
const modeloHTML = id => `<label class="campo">Modelo de partida (opcional)<select name="modelo_id" id="${id}"><option value="">Nenhum: usar as regras abaixo</option></select></label>
  <p class="msg" id="${id}Info">Com um modelo, valem as peças, a mão, a meta e as regras que o professor escolheu.</p>`;
function carregarModelos(sel, pre) {
  geral("modelos").then(r => {
    if (!r.modelos.length) { sel.closest("label").hidden = true; $("#" + sel.id + "Info").hidden = true; return; }
    sel.insertAdjacentHTML("beforeend", r.modelos.map(m => `<option value="${m.id}" ${m.id === pre ? "selected" : ""}>${esc(m.nome)}${m.turma ? ` · ${esc(m.turma)}` : ""}</option>`).join(""));
    const info = () => { const m = r.modelos.find(x => x.id === +sel.value); $("#" + sel.id + "Info").textContent = m ? `${m.objetivo ? "🎯 " + m.objetivo + " · " : ""}${m.cfg.pecas ? m.cfg.pecas.length : 28} peças, até ${m.cfg.porMao || 6} por mão, meta ${m.cfg.meta || 3}. As regras abaixo são ignoradas.` : "Com um modelo, valem as peças, a mão, a meta e as regras que o professor escolheu."; };
    sel.addEventListener("change", info); info();
  }).catch(() => { sel.closest("label").hidden = true; });
}
const modeloTxt = c => c && c.modelo ? `<p class="msg">🧩 Modelo do professor: <b>${esc(c.modelo)}</b>${c.objetivo ? ` · 🎯 ${esc(c.objetivo)}` : ""}${c.pecas ? ` · ${c.pecas.length} peças` : ""}${c.porMao ? ` · ${c.porMao} por mão` : ""}</p>` : "";

/* ================= PARTIDAS ONLINE ================= */
export function telaOnline() {
  const main = C.main;
  if (!exigirLogin(main, "Partidas online")) return;
  main.innerHTML = `<h1>🌐 Partidas online</h1>
  <p class="lead">Jogue com 2 a 4 colegas, cada um no seu aparelho. O servidor embaralha, guarda as peças de cada um e confere cada encaixe: ninguém vê a mão dos outros.
   Se a internet cair, volte pelo código: o seu lugar e as suas peças continuam lá.</p>
  <div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(290px,1fr))">
   <form class="cartao" id="onEntrar"><h2>Entrar numa mesa</h2>
    <label class="campo">Código da mesa (6 letras ou números)<input id="onCod" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="EX.: K7MPQ2" required></label>
    <p><button class="bt pri" type="submit">Entrar</button></p><div id="onEntrarMsg"></div></form>
   <form class="cartao" id="onCriar"><h2>Criar uma mesa</h2>
    ${modeloHTML("onModelo")}
    <fieldset><legend>Jogadores</legend><div class="opcoes">${[2, 3, 4].map(n => radio("jogadores", n, n, 2)).join("")}</div></fieldset>
    ${regrasHTML({ meta: 3 })}
    <p><button class="bt pri" type="submit">➕ Criar e chamar os colegas</button></p><div id="onCriarMsg"></div></form>
  </div>
  <h2>Minhas mesas abertas</h2><div id="onMinhas"><p class="carregando">Carregando…</p></div>
  <h2>Meu histórico online</h2><div id="onHist"><p class="carregando">Carregando…</p></div>
  <p class="linha"><a class="bt" href="#/aovivo">👩‍🏫 Sala de aula ao vivo</a><a class="bt" href="#/turmas">🏫 Turmas</a></p>`;
  carregarModelos($("#onModelo"), 0);
  $("#onEntrar").addEventListener("submit", e => { e.preventDefault(); const c = $("#onCod").value.trim().toUpperCase(); if (c.length === 6) location.hash = "#/mesa/" + c; else aviso($("#onEntrarMsg"), "O código tem 6 caracteres."); });
  $("#onCriar").addEventListener("submit", async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    try { const r = await mesa("criar", { jogadores: +d.jogadores, meta: +d.meta, criterio: d.criterio, empate: d.empate, explicacoes: d.explicacoes, modelo_id: +d.modelo_id || undefined }); location.hash = "#/mesa/" + r.codigo; }
    catch (x) { aviso($("#onCriarMsg"), esc(x.message)); }
  });
  mesa("minhas").then(r => {
    $("#onMinhas").innerHTML = r.mesas.length ? `<ul>${r.mesas.map(m => `<li><a href="#/mesa/${m.codigo}"><b>${m.codigo}</b></a> · ${m.estado === "espera" ? "esperando jogadores" : "em andamento"} · ${m.jogadores} jogador(es)${m.sala_id ? " · sala ao vivo" : ""}${+m.saiu ? " · <b>você saiu: toque para voltar</b>" : ""}</li>`).join("")}</ul>` : "<p>Nenhuma mesa aberta.</p>";
  }).catch(x => aviso($("#onMinhas"), esc(x.message)));
  geral("historico").then(r => {
    $("#onHist").innerHTML = r.partidas.length ? `<div class="tabela"><table><thead><tr><th>Data</th><th>Onde</th><th>Jogadores</th><th>Resultado</th><th>Rodadas vencidas</th><th>Encaixes certos / recusados</th></tr></thead><tbody>
      ${r.partidas.map(p => `<tr><td>${esc(p.data)}</td><td>${p.sala ? esc(p.sala) : "mesa avulsa"}</td><td>${p.jogadores}</td><td>${+p.venceu ? "🏆 venceu" : +p.completa ? "—" : "encerrada pelo professor"}</td><td>${p.rodadas_vencidas}</td><td>${p.jogadas} / ${p.erros}</td></tr>`).join("")}</tbody></table></div>` : "<p>Você ainda não terminou nenhuma partida online.</p>";
  }).catch(x => aviso($("#onHist"), esc(x.message)));
}

/* ================= MESA ONLINE ================= */
let T = null; // estado da tela da mesa: { cod, st, sel, retorno, enviando }
export async function telaMesa(partes) {
  const main = C.main, cod = String(partes[1] || "").toUpperCase();
  if (!exigirLogin(main, "Mesa online")) return;
  T = { cod, st: null, v: 0, sel: null, retorno: null, enviando: false, contado: {} };
  main.innerHTML = `<p class="carregando">Entrando na mesa ${esc(cod)}…</p><p id="onStatus" class="msg"></p>`;
  try { const r = await mesa("entrar", { codigo: cod }), k = "dm_mesa_" + cod, ja = (() => { try { const v = sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); return v; } catch (e) { return null; } })(); if (r.voltou && ja) T.retorno = { ok: true, html: "🔌 Você voltou para a mesa: o seu lugar e as suas peças estavam guardados." }; }
  catch (x) { if (x.status !== 403 || !/sala ao vivo/.test(x.message)) { main.innerHTML = `<h1>Mesa ${esc(cod)}</h1><div class="aviso erro">${esc(x.message)}</div><p><a class="bt" href="#/online">← Partidas online</a></p>`; return; } }
  sondar(async () => {
    const r = await mesa("estado", null, `&codigo=${cod}&v=${T.v}`);
    if (T.st && T.st.sala && T.st.estado === "fim" && T.st.eu != null) {
      const s = await sala("estado", null, `&codigo=${T.st.sala.codigo}&v=${T.sv || 0}`);
      if (s.mudou) {
        T.sv = s.v;
        const nova = (s.mesas || []).find(m => m.minha && m.estado !== "fim" && m.codigo !== cod);
        if (nova) { location.hash = "#/mesa/" + nova.codigo; return; }
        const q = !!(s.quiz && s.quiz.estado === "aberto" && s.quiz.minha == null), msg = s.mensagem || "";
        if (q !== T.st.sala.quiz_aberto || msg !== T.st.sala.mensagem) { T.st.sala.quiz_aberto = q; T.st.sala.mensagem = msg; desenharMesaOnline(); }
      }
    }
    if (!r.mudou) return;
    const antes = T.st; T.st = r; T.v = r.v;
    if (antes && antes.rodada_n !== r.rodada_n) { T.sel = null; T.retorno = null; }
    contarProgresso(antes, r);
    desenharMesaOnline();
  });
}
/* progresso local (XP e desempenho) a partir do que o servidor confirmou */
function contarProgresso(antes, st) {
  const P = C.P(); if (st.eu == null) return;
  P.online = P.online || { partidas: 0, vitorias: 0, mesas: {} };
  if (st.estado === "fim" && !P.online.mesas[st.codigo]) {
    P.online.mesas[st.codigo] = 1; P.online.partidas++; P.partidas++;
    const venceu = st.vencedor === st.eu;
    if (venceu) { P.online.vitorias++; P.partidasVencidas++; C.ganharXP(XP.partida); }
    P.historico.unshift({ data: new Date().toLocaleDateString("pt-BR"), modo: st.sala ? "sala ao vivo" : "online", jogadores: st.jogadores.length, venceu, placar: (st.placar || []).join("×") });
    const ks = Object.keys(P.online.mesas); if (ks.length > 80) delete P.online.mesas[ks[0]];
    C.salvar();
  }
}
function desenharMesaOnline() {
  const main = C.main, st = T.st, cod = T.cod;
  const banner = st.sala ? `<div class="aviso ${st.sala.pausada ? "erro" : ""}">👩‍🏫 Sala <b>${esc(st.sala.nome)}</b>${st.sala.pausada ? " · <b>⏸ pausada pelo professor</b>" : ""}${st.sala.mensagem ? `<br>📣 ${esc(st.sala.mensagem)}` : ""}${st.sala.quiz_aberto ? `<br>❓ <a href="#/sala/${st.sala.codigo}/quiz">O professor abriu uma pergunta: responder</a>` : ""}</div>` : "";
  const voltar = st.sala ? `<a class="bt" href="#/sala/${st.sala.codigo}">← Sala ao vivo</a>` : `<a class="bt" href="#/online">← Partidas online</a>`;
  if (st.estado === "espera") {
    const link = linkDe("#/mesa/" + cod), cheia = st.jogadores.length >= st.cfg.jogadores;
    main.innerHTML = `<h1>Mesa ${esc(cod)}</h1>${banner}
     <div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">
      <div class="cartao" style="text-align:center"><p>Chame os colegas com o código</p><p class="codigo-grande">${esc(cod)}</p><div id="onQr" class="qr" aria-label="QR Code da mesa"></div>
        <p><button type="button" class="bt" id="onCopiar">📋 Copiar o link</button></p></div>
      <div class="cartao"><h2>Na mesa (${st.jogadores.length} de ${st.cfg.jogadores})</h2><ul>${st.jogadores.map(j => `<li>${esc(j.nome)}${j.eu ? " (você)" : ""}</li>`).join("")}</ul>
        ${modeloTxt(st.cfg)}<p>Meta: ${st.cfg.meta} ponto(s) · ${st.cfg.criterio === "atomos" ? "Z × átomos" : "soma dos Z"} · explicações ${st.cfg.explicacoes === "fim" ? "no fim da rodada" : "na hora"}</p>
        ${st.sou_host ? `<p><button type="button" class="bt pri" id="onComecar" ${st.jogadores.length < 2 ? "disabled" : ""}>▶ Começar com ${st.jogadores.length} jogador(es)</button></p>
          <p class="msg">${cheia ? "Mesa completa." : "Dá para começar com quem já entrou (mínimo 2)."}</p>` : `<p class="msg">Esperando quem criou a mesa começar a partida…</p>`}
      </div></div>
     <p class="linha"><button type="button" class="bt" id="onSair">🚪 Sair da mesa</button>${voltar}</p><p id="onStatus" class="msg"></p>`;
    qr($("#onQr"), link);
    $("#onCopiar").addEventListener("click", async () => { $("#onCopiar").textContent = (await copiar(link)) ? "✅ Link copiado" : link; });
    const bc = $("#onComecar"); bc && bc.addEventListener("click", () => acao("iniciar", {}));
    $("#onSair").addEventListener("click", async () => { try { await mesa("sair", { codigo: cod }); } catch (e) {} location.hash = "#/online"; });
    return;
  }
  const meu = st.eu, prof = st.professor, rfim = !!st.fim, vez = st.vez;
  const minhaVez = meu != null && vez === meu && !rfim && st.estado === "jogando" && !(st.sala && st.sala.pausada);
  const nome = a => { const j = st.jogadores.find(x => x.assento === a); return j ? j.nome + (j.eu ? " (você)" : "") : "Jogador " + (a + 1); };
  const pe = st.mesa.length ? st.mesa[0].lados[0] : null, pd = st.mesa.length ? st.mesa[st.mesa.length - 1].lados[1] : null;
  const pontaBt = (lado, pt) => `<button type="button" class="ponta" data-lado="${lado}" ${!minhaVez || T.sel == null || T.enviando ? "disabled" : ""} aria-label="Encaixar na ponta ${lado === "esq" ? "esquerda" : "direita"}, que mostra ${pt ? C.falaLado(pt) : "nada"}">
     <span>${lado === "esq" ? "◀ ponta esquerda" : "ponta direita ▶"}</span>${pt ? (pt.tipo === "formula" ? `<b class="formula">${B(pt.valor)}</b>` : `<b>${FUNCOES[pt.valor].simbolo} ${fnNome(pt.valor)}</b>`) : "<b>—</b>"}</button>`;
  const placar = st.placar ? `<div class="placar" aria-label="Placar">${st.jogadores.map(j => `<span>${esc(j.nome)}: <b>${st.placar[j.assento]}</b></span>`).join("")}<span>meta ${st.cfg.meta}</span></div>` : "";
  const adv = `<div class="adversarios">${st.jogadores.filter(j => !j.eu).map(j => `<div class="adv ${j.assento === vez && !rfim ? "davez" : ""}"><b>${esc(j.nome)}</b>
      ${j.saiu ? "· 🤖 saiu: o computador joga a vez" : j.online ? "· 🟢 na mesa" : "· ⚪ sem sinal"}${j.assento === vez && !rfim ? " · joga agora" : ""}${prof && j.ajustes.length ? `<br><small>${j.ajustes.map(a => AJ[a] || a).join(" · ")}</small>` : ""}<br>
      ${prof && st.maos && !rfim ? `<span class="mao-mini">${st.maos[j.assento].map(id => C.pecaHTML(M.PECA[id], { classe: "fixa mini", attrs: "tabindex='-1'" })).join("")}</span>` : `${'<span class="costas" aria-hidden="true"></span>'.repeat(j.pecas)}<span class="sr">${j.pecas} peças</span>`}</div>`).join("")}
      <div class="adv">🛏️ Dorme: ${st.dorme_n} peça(s) ocultas</div></div>`;
  const ultimas = (st.ultimas || []).slice(-3).map(l => l.tipo === "passou" ? `${nome(l.j)} passou.` : `${nome(l.j)} jogou ${B(M.PECA[l.id].formula)} / ${fnNome(M.PECA[l.id].rotulo)}.`).join(" ");
  if (rfim) return desenharFimOnline(banner, voltar, placar, nome);
  main.innerHTML = `${banner}
  <div class="linha" style="justify-content:space-between"><h1 style="margin:0">Rodada ${st.rodadas ? st.rodadas.length + 1 : 1} · mesa ${esc(cod)}</h1>${placar}</div>
  ${adv}
  ${MESA.barraMesaHTML()}
  <section class="mesa" aria-label="Mesa">
    ${st.mesa.length ? `<div class="pontas">${pontaBt("esq", pe)}${pontaBt("dir", pd)}</div>` : ""}
    <div class="corrente">${st.mesa.length ? st.mesa.map(m => C.pecaHTML(M.PECA[m.id], { lados: m.lados, classe: "fixa", attrs: "tabindex='-1'" })).join("") : `<p class="mesa-vazia">${minhaVez ? "Você sai: toque numa peça e depois em “Colocar na mesa”." : `Mesa vazia: ${esc(nome(vez))} começa.`}</p>`}</div>
    ${!st.mesa.length && minhaVez ? `<p style="text-align:center"><button type="button" class="ponta" data-lado="dir" ${T.sel == null ? "disabled" : ""} style="margin:auto;max-width:320px;width:100%">Colocar na mesa</button></p>` : ""}
  </section>
  <p class="msg" aria-live="polite">${minhaVez ? "<b>Sua vez.</b> " : `Vez de ${esc(nome(vez))}. `}${esc(ultimas)}</p>
  ${T.retorno ? `<div class="aviso ${T.retorno.ok ? "ok" : "erro"}">${T.retorno.html}</div>` : ""}
  ${meu != null ? `<h2 style="margin-top:.6rem">Suas peças ${minhaVez ? "· sua vez" : ""}</h2>
  <div class="mao" role="group" aria-label="Peças na mão">${st.mao.map(id => C.pecaHTML(M.PECA[id], { grande: true, attrs: `data-id="${id}" aria-pressed="${T.sel === id}" ${minhaVez ? "" : "disabled"}` })).join("") || "<p>Sem peças.</p>"}</div>
  <div class="linha nao-imprime" style="margin-top:.7rem">
    <button type="button" class="bt" id="onPassar" ${minhaVez && !T.enviando ? "" : "disabled"}>⏭ Passar a vez</button>
    <button type="button" class="bt" id="onLer">🔊 Ler a mesa</button>
    ${st.cfg.consulta !== "bloqueada" ? `<button type="button" class="bt" id="onConsulta">🔎 Consultar Z</button>` : ""}
    <button type="button" class="bt" id="onSair">🚪 Sair da partida</button>${voltar}</div>` : `<p class="aviso">👁 Você está acompanhando esta mesa (as mãos de todos aparecem só para o professor).</p><p class="linha">${voltar}</p>`}
  <p id="onStatus" class="msg"></p>`;
  MESA.ligarMesa(main, { mesa: st.mesa, redesenhar: desenharMesaOnline, captura: () => ({
    titulo: `Rodada ${st.rodadas ? st.rodadas.length + 1 : 1} · mesa ${cod}`, placar: (st.placar ? st.jogadores.map(j => `${j.nome}: ${st.placar[j.assento]}`).join(" · ") + ` · meta ${st.cfg.meta} · ` : "") + `dorme: ${st.dorme_n}`,
    mesa: st.mesa, pontas: [pe, pd], nova: ((st.ultimas || []).filter(l => l.tipo !== "passou").pop() || {}).id ?? null,
    msg: (minhaVez ? "Sua vez. " : `Vez de ${nome(vez)}. `) + ultimas, mao: meu != null ? st.mao.map(id => M.PECA[id]) : [] }) });
  main.querySelectorAll(".mao [data-id]").forEach(b => b.addEventListener("click", () => { T.sel = T.sel === +b.dataset.id ? null : +b.dataset.id; T.retorno = null; desenharMesaOnline(); const nb = main.querySelector(`.mao [data-id="${b.dataset.id}"]`); nb && nb.focus(); }));
  main.querySelectorAll("[data-lado]").forEach(b => b.addEventListener("click", () => jogarOnline(b.dataset.lado)));
  const bp = $("#onPassar"); bp && bp.addEventListener("click", async () => {
    const r = await acao("passar", { rodada: st.rodada_n });
    if (r && r.valido === false) { T.retorno = { ok: false, html: `💡 ${esc(r.erro)} Procure uma peça que encaixe numa das pontas.` }; desenharMesaOnline(); }
  });
  const bl = $("#onLer"); bl && bl.addEventListener("click", () => {
    const t = st.mesa.length ? `Na mesa, ${st.mesa.length} peças. Ponta esquerda: ${C.falaLado(pe)}. Ponta direita: ${C.falaLado(pd)}.` : "A mesa está vazia.";
    C.ler(`${t} ${minhaVez ? "É a sua vez." : "Vez de " + nome(vez) + "."} Suas peças: ${st.mao.map(id => `${fnNome(M.PECA[id].rotulo)} e ${B(M.PECA[id].formula)}`).join("; ")}.`);
  });
  const bc = $("#onConsulta"); bc && bc.addEventListener("click", () => C.abrirConsulta([...st.mesa.map(m => M.PECA[m.id].formula), ...st.mao.map(id => M.PECA[id].formula)]));
  const bs = $("#onSair"); bs && bs.addEventListener("click", async () => {
    if (!confirm("Sair da partida? O computador joga a sua vez até você voltar com o código " + cod + ".")) return;
    try { await mesa("sair", { codigo: cod }); } catch (e) {}
    location.hash = st.sala ? "#/sala/" + st.sala.codigo : "#/online";
  });
}
async function acao(a, corpo) {
  if (T.enviando) return null;
  T.enviando = true;
  try { const r = await mesa(a, { codigo: T.cod, ...corpo }); T.v = 0; return r; }   // v = 0: pede o estado novo na próxima consulta
  catch (x) { T.retorno = { ok: false, html: esc(x.message) }; desenharMesaOnline(); return null; }
  finally { T.enviando = false; }
}
async function jogarOnline(lado) {
  const st = T.st, id = T.sel; if (id == null) return;
  const P = C.P(), p = M.PECA[id], pt = !st.mesa.length ? null : lado === "esq" ? st.mesa[0].lados[0] : st.mesa[st.mesa.length - 1].lados[1];
  const r = await acao("jogar", { rodada: st.rodada_n, peca: id, lado });
  if (!r) return;
  if (r.valido) {
    if (pt) { const f = pt.tipo === "funcao" ? pt.valor : M.funcaoDe(pt.valor); P.certos++; P.porFuncao[f].certos++; C.ganharXP(XP.encaixe); C.salvar(); }
    T.sel = null; T.retorno = pt ? { ok: true, html: `✅ Encaixe certo: ${pt.tipo === "funcao" ? `${B(p.formula)} é ${pt.valor === "base" ? "uma" : "um"} ${fnNome(pt.valor).toLowerCase()}.` : `${B(pt.valor)} é ${M.funcaoDe(pt.valor) === "base" ? "uma" : "um"} ${fnNome(M.funcaoDe(pt.valor)).toLowerCase()}.`}` } : null;
  } else if (r.encaixe === false) {
    const f = pt.tipo === "funcao" ? pt.valor : M.funcaoDe(pt.valor); P.erros++; P.porFuncao[f].erros++; C.salvar();
    T.retorno = { ok: false, html: r.explicacao ? `🧪 Esse encaixe não vale. ${esc(r.explicacao)}` : "🧪 Esse encaixe não vale. Tente outra peça ou a outra ponta. A explicação aparece no fim da rodada." };
    C.anunciar("Encaixe não aceito.");
  } else T.retorno = { ok: false, html: esc(r.erro) };
  desenharMesaOnline();
}
function desenharFimOnline(banner, voltar, placar, nome) {
  const main = C.main, st = T.st, res = st.resultado, crit = st.cfg.criterio;
  const como = st.fim.como === "bateu" ? `${nome(st.fim.quem)} bateu: ficou sem peças.` : `O jogo fechou: ninguém mais conseguia jogar. ${st.fim.forcado ? `Fechamento forçado por ${nome(st.fim.quem)}, que tinha outra jogada.` : "Foi um fechamento natural."}`;
  const venceu = res.vencedor === null ? "Rodada sem vencedor (empate)." : `🏅 ${nome(res.vencedor)} venceu a rodada (${res.motivo}).`;
  const det = id => { const pc = M.PECA[id], d = M.detalhePontos(pc.formula, crit); return `${B(pc.formula)} = ${d.map(x => `${x.el} ${x.n > 1 ? x.n + "×" : ""}${x.z}`).join(" + ")} = <b>${M.pontosFormula(pc.formula, crit)}</b>`; };
  const acabou = st.estado === "fim";
  main.innerHTML = `${banner}<h1>Fim da rodada ${st.rodadas.length} · mesa ${esc(T.cod)}</h1>
   <p class="aviso ok"><b>${esc(como)}</b><br>${esc(venceu)}</p>
   <div class="tabela"><table><thead><tr><th>Jogador</th><th>Peças que sobraram</th><th>Total</th></tr></thead><tbody>
    ${st.jogadores.map(j => `<tr><td>${esc(nome(j.assento))}</td><td>${(st.maos[j.assento] || []).map(det).join("<br>") || "—"}</td><td><b>${res.pontos[j.assento]}</b></td></tr>`).join("")}</tbody></table></div>
   <h2>🛏️ O dorme</h2><div class="mao">${res.dorme.map(id => C.pecaHTML(M.PECA[id], { classe: "fixa", attrs: "tabindex='-1'" })).join("") || "<p>Sem peças no dorme.</p>"}</div>
   ${st.explicacoes && st.explicacoes.length ? `<h2>As explicações dos seus encaixes recusados</h2><ul>${st.explicacoes.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
   <h2>Placar</h2>${placar}
   ${acabou ? `<p class="aviso ok" style="font-size:1.15rem">${st.vencedor !== null ? `🏆 <b>${esc(nome(st.vencedor))} venceu a partida!</b>` : "A partida foi encerrada pelo professor."}</p>` : ""}
   <p class="linha">${!acabou && st.eu != null ? `<button type="button" class="bt pri" id="onProx">▶ Próxima rodada</button>` : ""}${acabou && !st.sala ? `<a class="bt pri" href="#/online">🔁 Nova partida</a>` : ""}${voltar}</p>
   ${acabou && st.sala && st.eu != null ? `<p class="msg">Quando o professor começar a próxima rodada, esta tela leva você direto para a sua nova mesa.</p>` : ""}<p id="onStatus" class="msg"></p>`;
  C.ler(`${como} ${venceu}`);
  const bp = $("#onProx"); bp && bp.addEventListener("click", () => acao("proxima", { rodada: st.rodada_n }));
}

/* ================= SALA DE AULA AO VIVO ================= */
let papelCache = null;
const papel = async () => papelCache || (papelCache = await geral("eu"));
export async function telaAoVivo() {
  const main = C.main;
  if (!exigirLogin(main, "Sala de aula ao vivo")) return;
  main.innerHTML = `<p class="carregando">Carregando…</p>`;
  let eu; try { eu = await papel(); } catch (x) { main.innerHTML = `<div class="aviso erro">${esc(x.message)}</div>`; return; }
  const prof = eu.papel === "professor" || eu.papel === "admin";
  main.innerHTML = `<h1>👩‍🏫 Sala de aula ao vivo</h1>
  <p class="lead">O professor abre a sala e mostra o código ou o QR Code. A cada rodada, o servidor distribui a turma em mesas simultâneas de 2 a 4 e embaralha as peças.
   O professor acompanha as mesas, pausa, manda orientações, faz perguntas relâmpago e, no campeonato, a classificação soma as vitórias.</p>
  <div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(290px,1fr))">
   <form class="cartao" id="avEntrar"><h2>Entrar numa sala</h2>
    <label class="campo">Código da sala<input id="avCod" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="EX.: K7MPQ2" required></label>
    <label><input type="checkbox" id="avNome"> Mostrar meu nome para a turma na classificação</label>
    <p class="msg">Sem marcar, você aparece como “Participante N” para os colegas. O professor sempre vê o seu nome.</p>
    <p><button class="bt pri" type="submit">Entrar</button></p><div id="avMsg"></div></form>
   ${prof ? `<form class="cartao" id="avCriar"><h2>Abrir uma sala (professor)</h2>
    <label class="campo">Nome da atividade<input name="nome" maxlength="120" required placeholder="Ex.: Campeonato do 1º A"></label>
    ${modeloHTML("avModelo")}
    <label class="campo">Turma (opcional: só os estudantes dela entram)<select name="turma_id" id="avTurma"><option value="">Qualquer estudante com o código</option></select></label>
    <fieldset><legend>Tipo</legend><div class="opcoes">${radio("tipo", "aula", "Aula (rodadas livres)", "aula")}${radio("tipo", "campeonato", "🏆 Campeonato", "aula")}</div></fieldset>
    <fieldset id="avCamp" hidden><legend>Regulamento do campeonato</legend>
      <label class="campo">Rodadas<select name="rodadas">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="campo">Pontos por vitória<select name="pts_vitoria">${[1, 2, 3, 4, 5].map(n => `<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <p class="msg">Desempate: rodadas vencidas, depois pontos químicos, depois menos encaixes recusados. Da 2ª rodada em diante, as mesas juntam quem tem pontuação parecida.</p></fieldset>
    <fieldset><legend>Jogadores por mesa</legend><div class="opcoes">${[2, 3, 4].map(n => radio("por_mesa", n, n, 4)).join("")}</div></fieldset>
    ${regrasHTML({ meta: 2 })}
    <fieldset><legend>Consulta à tabela periódica</legend><div class="opcoes">${radio("consulta", "livre", "Liberada", "livre")}${radio("consulta", "bloqueada", "Bloqueada (avaliativa)", "livre")}</div></fieldset>
    <label><input type="checkbox" name="ranking_publico"> Mostrar a classificação completa para a turma</label>
    <p><button class="bt pri" type="submit">➕ Abrir a sala</button></p><div id="avCriarMsg"></div></form>`
    : `<div class="cartao"><h2>É professor?</h2><p>Peça o perfil de professor na página <a href="#/turmas">Turmas</a>. O administrador aprova o pedido.
       Se você já é professor aprovado em outro jogo do GEPTEC, o perfil já vale aqui.</p></div>`}
  </div>
  ${prof ? `<h2>Minhas salas</h2><div id="avMinhas"><p class="carregando">Carregando…</p></div>` : ""}`;
  const q = new URLSearchParams(location.hash.split("?")[1] || ""); if (q.get("c")) $("#avCod").value = q.get("c");
  $("#avEntrar").addEventListener("submit", async e => {
    e.preventDefault();
    const c = $("#avCod").value.trim().toUpperCase();
    try { await sala("entrar", { codigo: c, mostrar_nome: $("#avNome").checked }); location.hash = "#/sala/" + c; } catch (x) { aviso($("#avMsg"), esc(x.message)); }
  });
  if (!prof) return;
  const f = $("#avCriar");
  f.addEventListener("change", () => { $("#avCamp").hidden = new FormData(f).get("tipo") !== "campeonato"; });
  carregarModelos($("#avModelo"), +q.get("modelo") || 0);
  geral("turmas").then(r => { $("#avTurma").insertAdjacentHTML("beforeend", r.turmas.map(t => `<option value="${t.id}">${esc(t.nome)} (${t.alunos})</option>`).join("")); }).catch(() => {});
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    try {
      const r = await sala("criar", { nome: d.nome, turma_id: d.turma_id ? +d.turma_id : null, tipo: d.tipo, rodadas: +d.rodadas, pts_vitoria: +d.pts_vitoria, por_mesa: +d.por_mesa,
        meta: +d.meta, criterio: d.criterio, empate: d.empate, explicacoes: d.explicacoes, consulta: d.consulta, ranking_publico: !!d.ranking_publico, modelo_id: +d.modelo_id || undefined });
      location.hash = "#/sala/" + r.codigo;
    } catch (x) { aviso($("#avCriarMsg"), esc(x.message)); }
  });
  sala("minhas").then(r => {
    $("#avMinhas").innerHTML = r.salas.length ? `<div class="tabela"><table><thead><tr><th>Código</th><th>Atividade</th><th>Tipo</th><th>Situação</th><th>Estudantes</th><th>Criada</th></tr></thead><tbody>
     ${r.salas.map(s => `<tr><td><a href="#/sala/${s.codigo}"><b>${s.codigo}</b></a></td><td>${esc(s.nome)}</td><td>${s.tipo === "campeonato" ? `🏆 ${s.rodada}/${s.rodadas_total}` : "aula"}</td><td>${{ lobby: "esperando", jogando: "rodada em andamento", intervalo: "intervalo", fim: "encerrada" }[s.estado] || s.estado}</td><td>${s.participantes}</td><td>${esc(s.criada_em)}</td></tr>`).join("")}</tbody></table></div>` : "<p>Nenhuma sala ainda.</p>";
  }).catch(x => aviso($("#avMinhas"), esc(x.message)));
}

let S = null; // { cod, st, v, banco, item }
export async function telaSala(partes) {
  const main = C.main, cod = String(partes[1] || "").toUpperCase();
  if (!exigirLogin(main, "Sala ao vivo")) return;
  S = { cod, st: null, v: 0, item: null, minhaMesa: null, respondida: {}, ficar: partes[2] === "quiz" };
  main.innerHTML = `<p class="carregando">Abrindo a sala ${esc(cod)}…</p><p id="onStatus" class="msg"></p>`;
  try { await sala("entrar", { codigo: cod, mostrar_nome: false }); }
  catch (x) { if (x.status !== 409) { main.innerHTML = `<h1>Sala ${esc(cod)}</h1><div class="aviso erro">${esc(x.message)}</div><p><a class="bt" href="#/aovivo">← Sala ao vivo</a></p>`; return; } }
  sondar(async () => {
    const r = await sala("estado", null, `&codigo=${cod}&v=${S.v}`);
    if (!r.mudou) return;
    const antes = S.st; S.st = r; S.v = r.v;
    // começou uma rodada nova: o estudante vai direto para a mesa dele
    const minha = (r.mesas || []).find(m => m.minha && m.estado !== "fim");
    if (!r.sou_host && minha && (S.ficar ? antes && antes.rodada !== r.rodada : !antes || antes.rodada !== r.rodada) && minha.codigo !== S.minhaMesa) { S.minhaMesa = minha.codigo; location.hash = "#/mesa/" + minha.codigo; return; }
    desenharSala();
  });
}
function desenharSala() {
  const main = C.main, st = S.st, cod = S.cod, host = st.sou_host, link = linkDe("#/aovivo?c=" + cod);
  const foco = document.activeElement && document.activeElement.id, msgTxt = $("#slMsgTxt") ? $("#slMsgTxt").value : null;
  const situacao = { lobby: "esperando a turma", jogando: `rodada ${st.rodada} em andamento`, intervalo: `intervalo depois da rodada ${st.rodada}`, fim: "encerrada" }[st.estado];
  const cab = `<h1>${st.tipo === "campeonato" ? "🏆" : "👩‍🏫"} ${esc(st.nome)}</h1>
    <p>Sala <b>${esc(cod)}</b> · ${situacao}${st.tipo === "campeonato" ? ` · rodada ${st.rodada} de ${st.rodadas_total}` : ""} · ${st.n_participantes} estudante(s)${st.pausada ? " · <b>⏸ pausada</b>" : ""}</p>
    ${modeloTxt(st.cfg)}${st.estado === "fim" && !host ? `<p><a class="bt" href="#/certificado/${esc(cod)}">📜 Meu certificado de participação</a></p>` : ""}
    ${st.mensagem ? `<div class="aviso">📣 ${esc(st.mensagem)}</div>` : ""}`;
  const quiz = st.quiz ? quizHTML(st.quiz, host) : "";
  const mesas = (st.mesas || []).length ? `<h2>Mesas da rodada ${st.rodada}</h2><div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${st.mesas.map(m => `<div class="cartao mesa-card ${m.minha ? "minha" : ""}">
      <h3 style="margin:.1rem 0">${esc(m.nome)} ${m.minha ? "· a sua" : ""}</h3>
      <ul class="lista-curta">${m.jogadores.map((j, a) => `<li>${m.vez === a && m.estado === "jogando" && !m.fim_rodada ? "▶ " : ""}${esc(j.nome)}${j.eu ? " (você)" : ""}${j.saiu ? " · 🤖" : ""} — <b>${m.placar[a] ?? 0}</b></li>`).join("")}</ul>
      <p class="msg">${m.estado === "fim" ? (m.vencedor !== null ? `🏆 ${esc(m.jogadores[m.vencedor]?.nome || "")} venceu` : "encerrada") : m.fim_rodada ? "fim de rodada" : `${m.pecas_mesa} peça(s) na mesa`}${host ? ` · ${m.erros} encaixe(s) recusado(s)` : ""} · meta ${m.meta}</p>
      <a class="bt ${m.minha && m.estado !== "fim" ? "pri" : ""}" href="#/mesa/${m.codigo}">${host ? "👁 Acompanhar" : m.minha && m.estado !== "fim" ? "🎲 Ir para a minha mesa" : "Ver"}</a></div>`).join("")}</div>` : "";
  const cl = (st.classificacao || []).length ? `<h2>${st.tipo === "campeonato" ? "Classificação" : "Resultados da aula"}</h2><div class="tabela"><table><thead><tr><th>#</th><th>Estudante</th><th>Pontos</th><th>Partidas</th><th>Vitórias</th><th>Rodadas vencidas</th><th>Pontos químicos</th><th>Encaixes certos / recusados</th></tr></thead><tbody>
    ${st.classificacao.map((c, i) => `<tr ${c.eu ? 'class="eu"' : ""}><td>${host || st.cfg.ranking_publico ? i + 1 : "—"}</td><td>${esc(c.nome)}${c.eu ? " (você)" : ""}</td><td><b>${c.pontos}</b></td><td>${c.partidas}</td><td>${c.vitorias}</td><td>${c.rodadas}</td><td>${c.quimicos}</td><td>${c.jogadas} / ${c.erros}</td></tr>`).join("")}</tbody></table></div>` : "";
  if (!host) {
    main.innerHTML = `${cab}${quiz}${mesas || (st.estado !== "fim" ? `<p class="aviso">⏳ Espere o professor começar a rodada: você vai direto para a sua mesa.</p>` : "")}${cl}
     <p class="linha"><button type="button" class="bt" id="slSair">🚪 Sair da sala</button><a class="bt" href="#/online">🌐 Partidas online</a></p><p id="onStatus" class="msg"></p>`;
    ligarQuiz();
    $("#slSair").addEventListener("click", async () => { if (!confirm("Sair da sala? Enquanto ela estiver aberta, dá para voltar com o código " + cod + ".")) return; try { await sala("sair", { codigo: cod }); } catch (e) {} location.hash = "#/aovivo"; });
    return;
  }
  const todasFim = (st.mesas || []).length && st.mesas.every(m => m.estado === "fim");
  const podeRodada = st.estado !== "fim" && (st.estado !== "jogando" || todasFim) && (st.tipo !== "campeonato" || st.rodada < st.rodadas_total);
  const dif = (st.dificuldades || []).length ? `<h2>Dificuldades por função (encaixes nas mesas desta sala)</h2><div class="tabela"><table><thead><tr><th>Função em jogo</th><th>Certos</th><th>Recusados</th><th>Taxa de erro</th></tr></thead><tbody>
     ${ORDEM_FUNCOES.map(f => { const d = st.dificuldades.find(x => x.funcao === f) || { certos: 0, erros: 0 }, t = d.certos + d.erros; return `<tr><td>${C.selo(f)}</td><td>${d.certos}</td><td>${d.erros}</td><td>${t ? Math.round(100 * d.erros / t) + "%" : "—"}</td></tr>`; }).join("")}</tbody></table></div>
     <p class="msg">A função com mais recusas é a primeira candidata a uma orientação coletiva ou a uma pergunta relâmpago.</p>` : "";
  main.innerHTML = `${cab}
   <div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">
    <div class="cartao" style="text-align:center"><p>Código da sala</p><p class="codigo-grande">${esc(cod)}</p><div id="slQr" class="qr" aria-label="QR Code da sala"></div>
      <p><button type="button" class="bt" id="slCopiar">📋 Copiar o link</button></p></div>
    <div class="cartao"><h2>Comandos</h2><div class="linha">
      ${podeRodada ? `<button type="button" class="bt pri" data-h="rodada" ${st.n_participantes < 2 ? "disabled" : ""}>▶ ${st.rodada ? "Próxima rodada" : "Começar a 1ª rodada"}</button>` : ""}
      ${st.estado === "jogando" ? (st.pausada ? `<button type="button" class="bt" data-h="retomar">▶ Retomar</button>` : `<button type="button" class="bt" data-h="pausar">⏸ Pausar</button>`) : ""}
      ${st.estado === "jogando" ? `<button type="button" class="bt" data-h="encerrar_rodada">⏹ Encerrar a rodada</button>` : ""}
      ${st.estado !== "fim" ? `<button type="button" class="bt" data-h="encerrar">🏁 Encerrar a atividade</button>` : ""}
      <a class="bt" href="${new URL(`domino-sala.php?acao=csv&codigo=${cod}`, API)}" download>⬇ Resultados (CSV)</a></div>
      ${st.estado === "jogando" && todasFim ? `<p class="aviso ok">Todas as mesas terminaram a partida.</p>` : ""}
      ${st.n_participantes < 2 && st.estado !== "fim" ? `<p class="msg">São precisos pelo menos 2 estudantes para formar uma mesa.</p>` : ""}
      ${st.estado !== "fim" ? `<form id="slMsg" class="linha" style="margin-top:.6rem"><label class="campo" style="flex:1 1 200px">Orientação para todos<input id="slMsgTxt" maxlength="300" value="${esc(st.mensagem)}" placeholder="Ex.: Lembrem que sal não tem H⁺ nem OH⁻ sozinhos."></label>
        <button class="bt" type="submit">📣 Enviar</button></form>` : ""}
      <div id="slAviso"></div></div>
   </div>
   ${quiz}${st.estado !== "fim" ? quizPainel() : ""}
   ${mesas}${cl}${dif}
   ${(st.quiz_temas || []).length ? `<h2>Perguntas relâmpago por tema</h2><ul>${st.quiz_temas.map(t => `<li>${esc(TEMAS[t.tema] || t.tema)}: ${t.acertos} acerto(s) em ${t.n} resposta(s)</li>`).join("")}</ul>` : ""}
   <h2>Estudantes na sala</h2><ul class="lista-curta">${(st.participantes || []).map(p => `<li>${esc(p.nome)}${p.saiu ? " · saiu" : ""}${p.ajustes.length ? ` · <small>${p.ajustes.map(a => AJ[a] || a).join(" · ")}</small>` : ""}
      ${!p.saiu && st.estado !== "fim" ? ` <button type="button" class="bt mini" data-remover="${p.id}">remover</button>` : ""}</li>`).join("") || "<li>Ninguém ainda.</li>"}</ul>
   <p class="msg">Dos estudantes, você vê só os ajustes de acessibilidade que eles ligaram, nunca o tipo de deficiência.</p>
   <p class="linha"><a class="bt" href="#/aovivo">← Minhas salas</a></p><p id="onStatus" class="msg"></p>`;
  qr($("#slQr"), link);
  $("#slCopiar").addEventListener("click", async () => { $("#slCopiar").textContent = (await copiar(link)) ? "✅ Link copiado" : link; });
  main.querySelectorAll("[data-h]").forEach(b => b.addEventListener("click", async () => {
    const a = b.dataset.h;
    if (a === "encerrar" && !confirm("Encerrar a atividade? As mesas em andamento fecham e a classificação fica final.")) return;
    if (a === "encerrar_rodada" && !confirm("Encerrar a rodada? As mesas que não terminaram fecham; vence quem tiver mais rodadas ganhas (se for um só).")) return;
    b.disabled = true;
    try { await sala(a, { codigo: cod }); S.v = 0; } catch (x) { aviso($("#slAviso"), esc(x.message)); b.disabled = false; }
  }));
  main.querySelectorAll("[data-remover]").forEach(b => b.addEventListener("click", async () => { if (confirm("Remover este estudante da sala?")) { try { await sala("remover", { codigo: cod, usuario_id: +b.dataset.remover }); S.v = 0; } catch (x) { aviso($("#slAviso"), esc(x.message)); } } }));
  $("#slMsg") && $("#slMsg").addEventListener("submit", async e => { e.preventDefault(); try { await sala("mensagem", { codigo: cod, texto: $("#slMsgTxt").value }); S.v = 0; } catch (x) { aviso($("#slAviso"), esc(x.message)); } });
  if (msgTxt !== null && foco === "slMsgTxt") { $("#slMsgTxt").value = msgTxt; $("#slMsgTxt").focus(); }
  ligarQuiz(); ligarQuizPainel();
}
function quizHTML(q, host) {
  const rev = q.estado === "revelado", dist = q.distribuicao || [], tot = dist.reduce((a, b) => a + b, 0);
  return `<section class="cartao quiz-vivo" aria-live="polite"><h2>❓ Pergunta relâmpago ${q.estado === "aberto" ? "· aberta" : "· resposta"}</h2>
   <p class="msg">${esc(TEMAS[q.tema] || "")}</p><p style="font-size:1.1rem">${esc(q.enunciado)}</p>
   <div class="opcoes-quiz">${q.alternativas.map((a, i) => `<button type="button" class="bt alt ${rev && i === q.correta ? "certa" : ""} ${q.minha === i ? "minha" : ""}" data-q="${i}"
     ${host || q.minha != null || q.estado !== "aberto" ? "disabled" : ""}>${String.fromCharCode(97 + i)}) ${esc(a)}${host || rev ? ` <small>· ${dist[i] || 0}${tot ? ` (${Math.round(100 * (dist[i] || 0) / tot)}%)` : ""}</small>` : ""}${host && i === q.correta ? " ✔" : ""}</button>`).join("")}</div>
   ${rev && q.porque ? `<details open><summary>Por que cada alternativa</summary><ul>${q.porque.map((p, i) => `<li><b>${String.fromCharCode(97 + i)})</b> ${esc(p)}</li>`).join("")}</ul></details>` : ""}
   ${!host && q.minha != null && !rev ? "<p class='msg'>Resposta enviada. Espere o professor mostrar a correção.</p>" : ""}
   ${!host && rev && q.minha != null ? `<p class="aviso ${q.acertei ? "ok" : ""}">${q.acertei ? "✅ Você acertou!" : "💡 Não foi dessa vez: leia a explicação da alternativa certa."}</p>` : ""}
   ${host ? `<p>${q.respostas} resposta(s). <span class="linha">${q.estado === "aberto" ? `<button type="button" class="bt pri" data-qh="quiz_revelar">✔ Mostrar a resposta</button>` : ""}<button type="button" class="bt" data-qh="quiz_fechar">Fechar a pergunta</button></span></p>` : ""}</section>`;
}
function ligarQuiz() {
  const st = S.st;
  C.main.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", async () => {
    try { await sala("quiz_responder", { codigo: S.cod, n: st.quiz.n, escolha: +b.dataset.q }); S.v = 0; C.main.querySelectorAll("[data-q]").forEach(x => { x.disabled = true; }); b.classList.add("minha"); }
    catch (x) { alert(x.message); }
  }));
  C.main.querySelectorAll("[data-qh]").forEach(b => b.addEventListener("click", async () => { try { await sala(b.dataset.qh, { codigo: S.cod }); S.v = 0; } catch (x) { alert(x.message); } }));
}
let BANCO = null;
function quizPainel() {
  return `<details class="cartao" id="qzPainel" ${S.item ? "open" : ""}><summary><b>❓ Fazer uma pergunta relâmpago</b> (do banco do quiz)</summary>
   <div class="linha" style="margin-top:.5rem"><label class="campo">Tema<select id="qzTema">${Object.entries(TEMAS).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join("")}</select></label>
    <label class="campo">Nível<select id="qzNivel"><option value="">Qualquer</option>${Object.entries(NIVEIS).map(([k, n]) => `<option value="${k}">${k}. ${esc(n.nome)}</option>`).join("")}</select></label>
    <button type="button" class="bt" id="qzSortear">🎲 Sortear pergunta</button></div>
   <div id="qzPrevia">${S.item ? `<p>${S.item.enunciado}</p><ol type="a">${S.item.alternativas.map((a, i) => `<li>${a.t}${i === S.item.correta ? " ✔" : ""}</li>`).join("")}</ol>
     <p class="msg">${esc(S.item.fonte || "")}</p><p><button type="button" class="bt pri" id="qzAbrir">📤 Abrir para a turma</button></p>` : ""}</div></details>`;
}
function ligarQuizPainel() {
  const bs = $("#qzSortear"); if (!bs) return;
  if (S.tema) { $("#qzTema").value = S.tema; $("#qzNivel").value = S.nivel || ""; }
  bs.addEventListener("click", () => {
    BANCO = BANCO || gerarBanco();
    S.tema = $("#qzTema").value; S.nivel = $("#qzNivel").value;
    const ops = BANCO.filter(q => q.tema === S.tema && (!S.nivel || String(q.nivel) === S.nivel) && q.alternativas && q.alternativas.length >= 2 && q.alternativas.length <= 5 && q.tipo !== "associacao");
    if (!ops.length) { $("#qzPrevia").innerHTML = "<p class='msg'>Não há perguntas desse tema nesse nível.</p>"; return; }
    S.item = ops[Math.floor(Math.random() * ops.length)];
    desenharSala();
  });
  const ba = $("#qzAbrir"); ba && ba.addEventListener("click", async () => {
    const it = S.item;
    try { await sala("quiz_abrir", { codigo: S.cod, item: { enunciado: it.enunciado, alternativas: it.alternativas.map(a => ({ t: a.t, porque: a.porque })), correta: it.correta, tema: it.tema } }); S.item = null; S.v = 0; }
    catch (x) { alert(x.message); }
  });
}

/* ================= TURMAS ================= */
export async function telaTurmas(partes) {
  const main = C.main;
  if (!exigirLogin(main, "Turmas")) return;
  main.innerHTML = `<p class="carregando">Carregando…</p>`;
  let eu; try { papelCache = null; eu = await papel(); } catch (x) { main.innerHTML = `<div class="aviso erro">${esc(x.message)}</div>`; return; }
  const prof = eu.papel === "professor" || eu.papel === "admin";
  if (prof && partes[1]) return telaTurma(+partes[1]);
  main.innerHTML = `<h1>🏫 Turmas</h1>
  <div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(290px,1fr))">
   <form class="cartao" id="tuEntrar"><h2>Entrar numa turma</h2>
     <label class="campo">Código da turma (o professor passa)<input id="tuCod" maxlength="6" autocapitalize="characters" autocomplete="off" required></label>
     <p><button class="bt pri" type="submit">Entrar</button></p><div id="tuMsg"></div>
     <h3>Minhas turmas</h3>${eu.turmas.length ? `<ul>${eu.turmas.map(t => `<li><b>${esc(t.nome)}</b> · prof. ${esc(t.professor)} <button type="button" class="bt mini" data-sair="${t.id}">sair</button></li>`).join("")}</ul>` : "<p>Você ainda não está em nenhuma turma.</p>"}</form>
   ${prof ? `<form class="cartao" id="tuCriar"><h2>Criar turma (professor)</h2>
     <label class="campo">Nome da turma<input name="nome" maxlength="80" required placeholder="Ex.: 1º A · Química"></label>
     <p><button class="bt pri" type="submit">➕ Criar</button></p><div id="tuCriarMsg"></div><h3>Minhas turmas como professor</h3><div id="tuLista"><p class="carregando">Carregando…</p></div></form>`
   : `<form class="cartao" id="tuPedir"><h2>Sou professor</h2>
     ${eu.pedido === "pendente" ? `<p class="aviso">Seu pedido está esperando a aprovação do administrador.</p>` : eu.pedido === "recusado" ? `<p class="aviso erro">O pedido anterior não foi aprovado. Você pode pedir de novo.</p>` : ""}
     <p>Com o perfil de professor você cria turmas e salas ao vivo e acompanha as partidas dos seus estudantes.</p>
     <label class="campo">Instituição<input name="instituicao" maxlength="160"></label>
     <label class="campo">Mensagem para o administrador (opcional)<input name="mensagem" maxlength="400" placeholder="Disciplina, turmas, campus…"></label>
     <p><button class="bt" type="submit" ${eu.pedido === "pendente" ? "disabled" : ""}>Pedir o perfil de professor</button></p><div id="tuPedirMsg"></div></form>`}
  </div>
  ${eu.papel === "admin" ? `<h2>Pedidos de perfil de professor (administrador)</h2><div id="tuAdmin"><p class="carregando">Carregando…</p></div>` : ""}
  ${eu.resumo ? `<h2>Minhas partidas online</h2><p>${eu.resumo.partidas} partida(s), ${eu.resumo.vitorias} vitória(s), ${eu.resumo.certos} encaixe(s) certo(s) e ${eu.resumo.erros} recusado(s). <a href="#/online">Ver o histórico</a></p>` : ""}`;
  $("#tuEntrar").addEventListener("submit", async e => { e.preventDefault(); try { const r = await geral("turma_entrar", { codigo: $("#tuCod").value.trim() }); papelCache = null; aviso($("#tuMsg"), `✅ Você entrou na turma ${esc(r.turma.nome)}.`, true); setTimeout(() => telaTurmas([]), 900); } catch (x) { aviso($("#tuMsg"), esc(x.message)); } });
  main.querySelectorAll("[data-sair]").forEach(b => b.addEventListener("click", async () => { if (confirm("Sair desta turma?")) { await geral("turma_sair", { id: +b.dataset.sair }).catch(() => {}); papelCache = null; telaTurmas([]); } }));
  const fp = $("#tuPedir"); fp && fp.addEventListener("submit", async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(fp)); try { await geral("professor_solicitar", d); papelCache = null; telaTurmas([]); } catch (x) { aviso($("#tuPedirMsg"), esc(x.message)); } });
  const fc = $("#tuCriar");
  if (fc) {
    fc.addEventListener("submit", async e => { e.preventDefault(); try { await geral("turma_criar", { nome: new FormData(fc).get("nome") }); telaTurmas([]); } catch (x) { aviso($("#tuCriarMsg"), esc(x.message)); } });
    geral("turmas").then(r => { $("#tuLista").innerHTML = r.turmas.length ? `<ul>${r.turmas.map(t => `<li><a href="#/turmas/${t.id}"><b>${esc(t.nome)}</b></a> · código <b>${t.codigo}</b> · ${t.alunos} estudante(s)</li>`).join("")}</ul>` : "<p>Nenhuma turma ainda.</p>"; }).catch(x => aviso($("#tuLista"), esc(x.message)));
  }
  if (eu.papel === "admin") geral("admin_professores").then(r => {
    $("#tuAdmin").innerHTML = r.pedidos.length ? `<div class="tabela"><table><thead><tr><th>Pessoa</th><th>Instituição</th><th>Mensagem</th><th>Situação</th><th></th></tr></thead><tbody>${r.pedidos.map(p => `<tr><td>${esc(p.nome)}</td><td>${esc(p.instituicao)}</td><td>${esc(p.mensagem)}</td><td>${esc(p.status)}</td>
      <td>${p.status !== "aprovado" ? `<button type="button" class="bt mini" data-dec="aprovado" data-u="${p.usuario_id}">Aprovar</button>` : ""}${p.status !== "recusado" ? `<button type="button" class="bt mini" data-dec="recusado" data-u="${p.usuario_id}">Recusar</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : "<p>Nenhum pedido.</p>";
    $("#tuAdmin").querySelectorAll("[data-dec]").forEach(b => b.addEventListener("click", async () => { await geral("admin_professor_decidir", { usuario_id: +b.dataset.u, status: b.dataset.dec }).catch(x => alert(x.message)); telaTurmas([]); }));
  }).catch(x => aviso($("#tuAdmin"), esc(x.message)));
}
async function telaTurma(id) {
  const main = C.main;
  let r; try { r = await geral("turma_alunos", null, `&id=${id}`); } catch (x) { main.innerHTML = `<div class="aviso erro">${esc(x.message)}</div><p><a class="bt" href="#/turmas">← Turmas</a></p>`; return; }
  const t = r.turma;
  main.innerHTML = `<h1>🏫 ${esc(t.nome)}</h1><p>Código para os estudantes entrarem: <b class="codigo-grande" style="font-size:1.4rem">${t.codigo}</b></p>
   <p class="linha"><a class="bt pri" href="#/aovivo">👩‍🏫 Abrir uma sala ao vivo para esta turma</a><a class="bt" href="#/painel/${t.id}">📊 Painel da turma</a><a class="bt" href="#/personalizar/${t.id}">⚙️ Personalizar</a><a class="bt" href="#/modelos">🧩 Modelos</a><a class="bt" href="#/turmas">← Turmas</a></p>
   <h2>Estudantes (${r.alunos.length})</h2>
   ${r.alunos.length ? `<div class="tabela"><table><thead><tr><th>Estudante</th><th>Partidas online</th><th>Vitórias</th><th>Encaixes certos / recusados</th><th>Recusas por função</th><th>Ajustes</th><th></th></tr></thead><tbody>
    ${r.alunos.map(a => { const s = a.resumo || {}; const pf = s.por_funcao || {}; return `<tr><td>${esc(a.nome)}</td><td>${s.partidas || 0}</td><td>${s.vitorias || 0}</td><td>${s.certos || 0} / ${s.erros || 0}</td>
      <td>${ORDEM_FUNCOES.filter(f => pf[f]).map(f => `${FUNCOES[f].simbolo} ${fnNome(f)}: ${pf[f]}`).join(" · ") || "—"}</td><td><small>${a.ajustes.map(x => AJ[x] || x).join(" · ") || "—"}</small></td>
      <td><button type="button" class="bt mini" data-rm="${a.id}">remover</button></td></tr>`; }).join("")}</tbody></table></div>` : "<p>Ninguém entrou ainda. Passe o código acima para a turma.</p>"}
   <p class="msg">Você vê só os ajustes de acessibilidade que cada estudante ligou, nunca o tipo de deficiência.</p>
   <p><button type="button" class="bt" id="tuExcluir">🗑 Apagar a turma</button></p>`;
  main.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", async () => { if (confirm("Remover este estudante da turma?")) { await geral("turma_remover_aluno", { id, usuario_id: +b.dataset.rm }).catch(x => alert(x.message)); telaTurma(id); } }));
  $("#tuExcluir").addEventListener("click", async () => { if (confirm("Apagar a turma? Os estudantes saem dela; os resultados das partidas continuam no histórico de cada um.")) { await geral("turma_excluir", { id }).catch(x => alert(x.message)); location.hash = "#/turmas"; } });
}
