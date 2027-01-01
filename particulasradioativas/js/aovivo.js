/* RadioLab 3D · Aula ao vivo (V9.0, seção 33). Cópia de dadosoxigenados/js/aovivo.js, com as atividades do RadioLab. #/aovivo (entrar, criar, anteriores) · #/aovivo/<código> (a sala) · #/aovivo/<código>/relatorio
   O navegador pergunta ao servidor a cada 1,5 s o que mudou; nada aqui é encenado. */
import { $, $$, esc, api, toast, msgErro, dialogo, confirmar, baixar } from "../../geometriamolecular/js/util.js";
import { montarAtividade, TIPOS, etq } from "./sala-pecas.js";

const ARQ = "radiolab-sala.php", chamar = (acao, corpo, extra) => api(acao, corpo, ARQ, extra);
const AJ = { fonte: "Letra maior", contraste: "Contraste", brilho: "Menos brilho", cores: "Cores adaptadas", movimento: "Menos movimento", leitura: "Leitura facilitada", voz: "Leitura em voz alta", libras: "Libras", legendas: "Legendas", alvos: "Botões maiores", foco: "Foco", tempo: "Mais tempo" };
const dataBR = s => { const [d, h] = String(s || "").split(" "); return d ? d.split("-").reverse().join("/") + (h ? ", " + h : "") : ""; };
export { chamar as chamarSala, dataBR, AJ };

export async function montar(el, ctx, [cod, parte]){
  if (cod && parte === "relatorio") return relatorio(el, cod.toUpperCase());
  return cod ? sala(el, ctx, cod.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)) : porta(el);
}

/* ---------- porta de entrada ---------- */
async function porta(el){
  el.innerHTML = `<div class="cab"><h1>Aula ao vivo</h1><p>Responda, construa séries radioativas em grupo, receba cartas, veja o mesmo núcleo em 3D e use o quadro junto com a turma, cada pessoa no seu aparelho.</p></div>
    <form class="entrar" id="avF"><label class="campo">Código da aula<input id="avC" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234"></label><button class="btn pri gr">Entrar na aula</button></form><div id="avM"><p class="dica">Carregando as suas aulas…</p></div>`;
  $("#avF").onsubmit = e => { e.preventDefault(); const c = $("#avC").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 6) return toast("O código tem 6 letras e números.", "info"); location.hash = "#/aovivo/" + c; };
  let r; try { r = await chamar("minhas"); } catch (e) { if ($("#avM")) $("#avM").innerHTML = `<p class="vazio">${esc(e.message)}</p>`; return; }
  const M = $("#avM"); if (!M) return;
  const linha = (s, host) => `<li><a href="#/aovivo/${s.codigo}${s.estado === "aberta" ? "" : "/relatorio"}"><b>${esc(s.nome)}</b><small>${dataBR(s.criada_em)} · ${s.atividades === 1 ? "1 atividade" : s.atividades + " atividades"}${host ? ` · ${s.participantes === 1 ? "1 pessoa" : s.participantes + " pessoas"}` : ""}</small></a>${s.estado === "aberta" ? `<span class="ao">Aberta: ${s.codigo}</span>` : `<span class="dica">Encerrada</span>`}</li>`;
  M.innerHTML = `${r.professor ? `<section class="painel av-n"><h2>Nova aula</h2><form id="avN" class="av-f"><label class="campo">Nome da aula<input id="avNo" type="text" maxlength="120" placeholder="Séries radioativas, 2º B" required></label><label class="campo">Turma<select id="avT"><option value="">Aberta: qualquer pessoa com o código</option>${r.turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label><label class="tg" id="avSl" hidden><input type="checkbox" id="avS" checked> Só quem é da turma entra</label><button class="btn pri">Criar e abrir a sala</button></form></section>` : ""}
    ${r.conduzo.length ? `<section class="av-l"><h2>Aulas que você conduziu</h2><ul class="lst">${r.conduzo.map(s => linha(s, true)).join("")}</ul></section>` : ""}
    ${r.participei.length ? `<section class="av-l"><h2>Aulas de que você participou</h2><ul class="lst">${r.participei.map(s => linha(s)).join("")}</ul></section>` : ""}
    ${r.professor ? "" : `<p class="jor-nota">Dá aula? Peça o perfil de professor em <a href="#/turmas">Turmas</a> para criar salas.</p>`}`;
  if (!r.professor) return;
  $("#avT").onchange = e => { $("#avSl").hidden = !e.target.value; };
  $("#avN").onsubmit = async e => { e.preventDefault(); const b = $("#avN button"); b.disabled = true; try { const x = await chamar("criar", { nome: $("#avNo").value, turma_id: +$("#avT").value || 0, so_turma: $("#avS").checked }); location.hash = "#/aovivo/" + x.codigo; } catch (er) { msgErro(er); b.disabled = false; } };
}

/* ---------- a sala ---------- */
async function sala(el, ctx, codigo){
  let vivo = true, v = 0, dif = 0, tempo = null, vista = null, chave = "", montando = false, falhas = 0, lidas = -1, host = null, emVoo = false;
  const S = { ctx, codigo, host: false, privado: false, nomes: false, E: null, agora: () => Date.now() + dif, chamar: (a, c) => chamar(a, { codigo, ...c }),
    async mandar(a, c = {}){ try { await S.chamar(a, c); await pedir(); return true; } catch (e) { msgErro(e); pedir(); return false; } }, pedir: () => pedir(), refazer(){ if (vista && S.E && S.E.atv) vista.atualizar(S.E.atv); } };
  el.innerHTML = `<p class="carregando">Abrindo a aula…</p>`;

  async function pedir(){
    if (!vivo || emVoo) return; emVoo = true; clearTimeout(tempo);
    try {
      const r = await chamar("estado", null, `&codigo=${codigo}&v=${v}&t=${vista && vista.ultimo ? vista.ultimo() : 0}`); if (!vivo) return;
      dif = r.agora_ms - Date.now(); if (falhas > 2) $("#avOff") && ($("#avOff").hidden = true); falhas = 0;
      if (r.mudou) { v = r.v; S.E = r; S.host = r.sou_host; await receber(r); } else if (S.E && r.on) { S.E.on = r.on; if (host) host.presenca(); }
    } catch (e) {
      if (!vivo) return; falhas++;
      if ([403, 404, 422].includes(e.status)) { v = -1; el.innerHTML = `<div class="vazio"><p>${esc(e.message)}</p><a class="btn pri" href="#/aovivo">Voltar</a></div>`; vivo = false; return; }
      if (e.status === 401) { falhas = 3; }
      if (!S.E) el.innerHTML = `<div class="vazio"><p>${esc(e.message)}</p><p>Tentando de novo…</p><a class="btn" href="#/aovivo">Voltar</a></div>`; else if (falhas > 2 && $("#avOff")) $("#avOff").hidden = false;
    } finally { emVoo = false; if (vivo) { clearTimeout(tempo); tempo = setTimeout(pedir, document.hidden ? 5000 : Math.min(8000, 1500 + falhas * 1500)); } }
  }

  const desfazer = () => { if (vista) vista.desmontar(); vista = null; chave = ""; };
  async function receber(E){
    if (E.fora) { desfazer(); return entrada(E); }
    if (E.estado !== "aberta") { vivo = false; desfazer(); guardar(E); location.hash = `#/aovivo/${codigo}/relatorio`; return; }
    if (!$("#avP")) casca(E);
    barra(E); guardar(E);
    const a = E.atv, k = a ? `${a.n}-${E.eu ? E.eu.grupo && a.modo === "grupo" : ""}-${E.eu && a.modo === "grupo" ? E.eu.grupo : ""}` : "nada";
    if (k !== chave && !montando) { desfazer(); chave = k; await palco(a); }
    else if (vista && a) { vista.atualizar(a); rodape(a); }
    chat(E); gente(E); if (host) host.atualizar(E);
  }
  /* XP da aula: atividades respondidas e acertos já mostrados */
  function guardar(E){ if (!E.eu || !E.eu.n) return; const P = ctx.progresso.dados; P.salas = P.salas || {}; const r = P.salas[codigo] || {}; if ((r.r || 0) >= E.eu.n && (r.c || 0) >= E.eu.ac) return; P.salas[codigo] = { r: E.eu.n, c: E.eu.ac }; ctx.progresso.salvar(); }

  /* quem ainda não entrou escolhe como aparece para os colegas */
  function entrada(E){
    if (E.estado !== "aberta") { el.innerHTML = `<div class="vazio"><p>A aula “${esc(E.nome)}” já terminou.</p><a class="btn pri" href="#/aovivo">Voltar</a></div>`; vivo = false; return; }
    if ($("#avE")) return;
    el.innerHTML = `<section class="painel av-e" id="avE"><h1>${esc(E.nome)}</h1>${E.retirado ? `<p>Quem conduz a aula retirou você desta sala.</p><a class="btn" href="#/aovivo">Voltar</a>` : `<p>Como você quer aparecer para os colegas? Quem conduz a aula sempre vê o seu nome.</p><div class="linha"><button type="button" class="btn pri" data-e="1">Com o meu nome</button><button type="button" class="btn" data-e="0">Como participante numerado</button><a class="btn" href="#/aovivo">Voltar</a></div><p class="dica" style="margin:14px 0 0">Ninguém vê a sua resposta antes da correção. Você pode sair quando quiser e voltar com o código <b>${codigo}</b>.</p>`}</section>`;
    $$("[data-e]", el).forEach(b => b.onclick = async () => { $$("[data-e]", el).forEach(x => { x.disabled = true; }); v = 0; if (!await S.mandar("entrar", { mostrar_nome: +b.dataset.e })) $$("[data-e]", el).forEach(x => { x.disabled = false; }); });
  }

  function casca(E){
    lidas = null;
    el.innerHTML = `<div class="av ${S.host ? "av-h" : ""}"><header class="av-b"><div><p class="av-c">${S.host ? `<button type="button" id="avCo" aria-label="Código ${codigo.split("").join(" ")}. Mostrar em tela cheia">Código <b>${codigo}</b></button>` : `Aula de <span id="avHo"></span>`}</p><h1>${esc(E.nome)}</h1></div>
      <div class="linha av-a"><span id="avG"></span><a class="btn" id="avV" target="_blank" rel="noopener noreferrer" hidden>Videochamada</a>${S.host ? `<button type="button" class="btn" id="avFim">Encerrar a aula</button>` : `<button type="button" class="btn" id="avMao" aria-pressed="false">✋ Levantar a mão</button><button type="button" class="btn" id="avSair">🚪 Sair</button>`}</div></header>
      <p class="estado aviso" id="avOff" role="status" hidden>Sem conexão com a aula. Tentando voltar…</p>
      <div class="av-g"><div class="av-p"><section class="painel" id="avP" aria-label="Atividade"></section><div class="painel av-r" id="avR" hidden></div>${S.host ? `<div id="avL"></div>` : ""}</div>
      <aside class="av-d"><section class="painel" id="avGe"></section><section class="painel" id="avPl" hidden></section><section class="painel" id="avCh" hidden><h2>Chat</h2><ol class="msgs" id="avMs" tabindex="0" aria-label="Mensagens" aria-live="polite"></ol><form id="avCf"><label class="campo">Mensagem<input id="avCt" type="text" maxlength="300" autocomplete="off"></label><label class="tg" id="avCg" hidden><input type="checkbox" id="avCi"> Só para o meu grupo</label><button class="btn pri">Enviar</button></form></section></aside></div></div>`;
    $("#avCf").onsubmit = async e => { e.preventDefault(); const i = $("#avCt"), t = i.value.trim(); if (!t) return; i.value = ""; if (!await S.mandar("msg", { texto: t, so_grupo: $("#avCi").checked ? 1 : 0 })) i.value = t; };
    if (S.host) { $("#avCo").onclick = () => mostrarCodigo(codigo, E.nome); $("#avFim").onclick = async () => { if (await confirmar("Encerrar a aula?", "<p>Todos saem da sala e veem o próprio resultado. O relatório fica guardado.</p>", "Encerrar")) S.mandar("encerrar"); }; import("./sala-host.js").then(m => { if (!vivo) return; host = m.painel($("#avL"), S); host.atualizar(S.E); gente(S.E); }).catch(msgErro); return; }
    $("#avHo").textContent = E.host; $("#avMao").onclick = () => S.mandar("mao", { v: S.E.eu.mao ? 0 : 1 });
    $("#avSair").onclick = async () => { if (!await confirmar("Sair da aula?", `<p>O que você já respondeu fica guardado. Para voltar, use o código <b>${codigo}</b>.</p>`, "Sair")) return; vivo = false; clearTimeout(tempo); chamar("sair", { codigo }).catch(() => {}); location.hash = "#/aovivo"; }; // sai mesmo sem resposta do servidor
  }

  function barra(E){
    const l = $("#avV"); l.hidden = !E.config.video; if (E.config.video) l.href = E.config.video;
    if (S.host) return; $("#avG").innerHTML = etq(E.eu.grupo) + (E.eu.papel ? ` <span class="gr-p" title="Papel na equipe">🎭 ${esc(E.eu.papel)}</span>` : ""); const m = $("#avMao"); m.setAttribute("aria-pressed", String(E.eu.mao)); m.textContent = E.eu.mao ? "✋ Abaixar a mão" : "✋ Levantar a mão";
  }

  /* atividade na tela */
  async function palco(a){
    const p = $("#avP"); montando = true; $("#avR").hidden = true;
    try {
      if (!a) { const E = S.E; p.innerHTML = S.host ? `<div class="av-o"><h2>Sala aberta</h2><p>Projete o código e espere a turma. Quando quiser, proponha a primeira atividade abaixo.</p><p class="av-co">${codigo}</p><button type="button" class="btn" id="avQr">Mostrar com QR Code</button></div>` : `<div class="av-o"><h2>Você está na aula.</h2><p>A próxima atividade aparece aqui sozinha. Não precisa atualizar a página.</p></div>`; if (S.host) $("#avQr").onclick = () => mostrarCodigo(codigo, E.nome); return; }
      p.innerHTML = `<p class="av-t"><span>${esc(a.titulo === TIPOS[a.tipo] ? TIPOS[a.tipo] : `${TIPOS[a.tipo]}: ${a.titulo}`)}${a.modo === "grupo" ? " · em grupo" : ""}</span><time id="avTm" hidden></time></p><div id="avX"></div>`;
      const x = await montarAtividade($("#avX"), S, a); if (!vivo) { x.desmontar(); return; } vista = x; vista.atualizar(a); rodape(a);
      if (!S.host && !$("#avP").contains(document.activeElement)) $("#avP").scrollIntoView({ block: "nearest" });
    } catch (e) { console.error(e); p.innerHTML = `<p class="vazio">Não foi possível abrir esta atividade: ${esc(e.message)}</p>`; }
    finally { montando = false; }
  }
  const relogio = setInterval(() => {
    const t = $("#avTm"), E = S.E, a = E && E.atv; if (!t || !a) return; const on = a.tempo_s > 0 && a.fase === "aberta"; t.hidden = !on; if (!on) return;
    const r = Math.ceil((a.inicio_ms - S.agora()) / 1000 + (S.host ? a.tempo_max : a.tempo_s * E.eu.fator)); t.textContent = r > 0 ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}` : "Tempo encerrado"; t.classList.toggle("fim", r <= 10);
  }, 500);
  /* botões de quem conduz */
  function rodape(a){
    if (!S.host) return; const r = $("#avR"), E = S.E, ab = a.fase === "aberta", corrige = a.tipo === "perg" || a.tipo === "serie", n = E.participantes.length, responde = ["perg", "enq", "serie"].includes(a.tipo);
    const gr = a.modo === "grupo" && a.tipo === "serie", feitos = gr ? (a.trabalhos || []).filter(w => w.entregue).length : a.respondidas; r.hidden = false;
    r.innerHTML = `${responde ? `<p class="av-q"><b>${feitos} de ${gr ? E.config.grupos : n}</b> ${gr ? "grupos entregaram" : "responderam"}</p>` : ""}<div class="linha">${ab && responde ? `<button type="button" class="btn pri" data-h="revelar">${a.tipo === "enq" ? "Mostrar o resultado" : corrige ? "Corrigir e mostrar" : ""}</button>` : ""}${ab && a.tipo === "quadro" ? `<button type="button" class="btn" data-h="revelar">Travar o quadro</button>` : ""}<button type="button" class="btn ${ab && responde ? "" : "pri"}" data-h="fechar">Tirar da tela</button>${ab && responde ? `<button type="button" class="btn" data-h="mais">${a.tempo_s ? "Mais 1 minuto" : "Dar 1 minuto"}</button>${a.tempo_s ? `<button type="button" class="btn" data-h="sem">Tirar o tempo</button>` : ""}<label class="tg"><input type="checkbox" data-pv ${S.privado ? "checked" : ""}> Ver a parcial${corrige ? " e a correção" : ""}</label>` : ""}${a.tipo === "serie" && a.modo === "cada" ? `<label class="tg"><input type="checkbox" data-nm ${S.nomes ? "checked" : ""}> Mostrar nomes</label>` : ""}</div>${ab && responde ? `<p class="dica" style="margin:8px 0 0">A turma não vê a parcial. Se a sua tela está projetada, deixe desmarcado.</p>` : ""}`;
    $$("[data-h]", r).forEach(b => b.onclick = async () => { b.disabled = true; const h = b.dataset.h; if (h === "revelar") await S.mandar("revelar"); else if (h === "mais") await S.mandar("tempo", { s: 60 }); else if (h === "sem") await S.mandar("tempo", { s: 0 }); else await S.mandar("fechar"); b.disabled = false; });
    if ($("[data-pv]", r)) $("[data-pv]", r).onchange = e => { S.privado = e.target.checked; S.refazer(); }; if ($("[data-nm]", r)) $("[data-nm]", r).onchange = e => { S.nomes = e.target.checked; S.refazer(); };
  }

  /* participantes e pontos */
  function gente(E){
    if (!(S.host && host)) { const G = $("#avGe"), n = E.participantes.length, meus = E.eu && E.eu.grupo ? E.participantes.filter(p => p.grupo === E.eu.grupo) : []; if (!S.host) G.innerHTML = `<h2>${n === 1 ? "1 pessoa na sala" : n + " pessoas na sala"}</h2>${meus.length ? `<p class="dica">${etq(E.eu.grupo)} O seu grupo:</p><ul class="pes">${meus.map(p => `<li>${esc(p.nome)}${p.eu ? " (você)" : ""}${p.papel ? ` <small>· ${esc(p.papel)}</small>` : ""}</li>`).join("")}</ul>` : `<ul class="pes">${E.participantes.slice(0, 40).map(p => `<li>${esc(p.nome)}${p.eu ? " (você)" : ""}${p.mao ? " ✋" : ""}</li>`).join("")}</ul>`}<p class="dica" style="margin:8px 0 0">Seus pontos nesta aula: <b>${E.eu.pts}</b></p>`; }
    const p = $("#avPl"), Q = E.placar, L = Q && (Q.grupos.length ? Q.grupos.map(g => [etq(g.grupo), g.pontos, g.meu]) : Q.pessoas.slice(0, S.host ? 5 : 40).map(x => [esc(x.nome), x.pontos, x.eu]));
    p.hidden = !E.config.ranking || !L || !L.some(x => x[1] > 0) && !S.host; if (p.hidden) return;
    const max = Math.max(1, ...L.map(x => x[1])); p.innerHTML = `<h2>Pontos ${Q.grupos.length ? "dos grupos" : "da turma"}</h2><ul class="plac">${L.map(([n, x, eu]) => `<li class="${eu ? "eu" : ""}"><span>${n}${eu && !Q.grupos.length ? " (você)" : ""}</span><b>${x}</b><i style="width:${x / max * 100}%"></i></li>`).join("")}</ul>${Q.grupos.length ? `<p class="dica">Média de pontos por pessoa.</p>` : ""}`;
  }
  function chat(E){
    const c = $("#avCh"); c.hidden = !E.config.chat; if (c.hidden) return; $("#avCg").hidden = !(E.eu && E.eu.grupo);
    const M = E.msgs || [], ult = M.length ? M[M.length - 1].id : 0, k = M.map(m => m.id).join(); if (k === lidas) return; const o = $("#avMs"), fim = o.scrollHeight - o.scrollTop - o.clientHeight < 60; lidas = k;
    o.innerHTML = M.length ? M.map(m => `<li class="${m.eu ? "eu" : ""} ${m.prof ? "prof" : ""}"><small>${esc(m.nome)}${m.prof ? " · conduz a aula" : ""}${m.grupo ? " · só o grupo" + (S.host ? " " + m.grupo : "") : ""} · ${m.h}</small><span>${esc(m.texto)}</span>${S.host ? `<button type="button" data-ma="${m.id}" aria-label="Apagar a mensagem de ${esc(m.nome)}">Apagar</button>` : ""}</li>`).join("") : `<li class="dica">Nenhuma mensagem ainda. Não escreva telefone, endereço nem senha.</li>`;
    $$("[data-ma]", o).forEach(b => b.onclick = () => S.mandar("msg_apagar", { id: +b.dataset.ma })); if (fim || ult && M[M.length - 1].eu) o.scrollTop = o.scrollHeight;
  }

  await pedir();
  const voltou = () => { if (!document.hidden) pedir(); }; document.addEventListener("visibilitychange", voltou);
  return { desmontar(){ vivo = false; clearTimeout(tempo); clearInterval(relogio); document.removeEventListener("visibilitychange", voltou); desfazer(); } };
}

async function mostrarCodigo(codigo, nome){
  const url = location.href.split("#")[0] + "#/aovivo/" + codigo; let qr = "";
  try { const q = (await import("../../geometriamolecular/vendor/qrcode/qrcode.js")).default(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); } catch (e) { console.error(e); }
  dialogo({ titulo: esc(nome), largo: true, html: `<div class="av-qr"><div>${qr}</div><div><p>Aponte a câmera para o QR Code ou abra o RadioLab 3D, toque em Turmas › Aula ao Vivo e digite:</p><p class="av-co">${codigo}</p><p class="dica" style="overflow-wrap:anywhere">${esc(url)}</p></div></div>` });
}

/* ---------- relatório ---------- */
async function relatorio(el, cod){
  el.innerHTML = `<p class="carregando">Montando o relatório…</p>`; let R;
  try { R = await chamar("relatorio", null, "&codigo=" + encodeURIComponent(cod)); } catch (e) { el.innerHTML = `<div class="vazio"><p>${esc(e.message)}</p><a class="btn" href="#/aovivo">Voltar</a></div>`; return; }
  const conta = R.atividades.filter(a => ["perg", "enq", "serie"].includes(a.tipo)), vale = conta.filter(a => a.tipo !== "enq" && a.fase === "revelada"), ac = p => p.r.filter(x => x.ok).length, pts = p => p.r.reduce((s, x) => s + x.pts, 0);
  const cel = (p, a) => { const r = p.r.find(x => x.n === a.n); return !r ? `<td class="v"><span class="sr">sem resposta</span>·</td>` : r.ok === null ? `<td>enviou</td>` : `<td class="${r.ok ? "s" : "n"}">${r.ok ? "✓ certa" : "✗ errada"}</td>`; };
  const de = a => { const L = R.pessoas.map(p => p.r.find(x => x.n === a.n)).filter(Boolean); return { n: L.length, ok: L.filter(x => x.ok).length }; }, eu = R.pessoas[0];
  el.innerHTML = `<div class="cab"><h1>${esc(R.nome)}</h1><p>${dataBR(R.criada_em)} · ${R.sou_host ? `${R.pessoas.length === 1 ? "1 pessoa" : R.pessoas.length + " pessoas"} · ` : ""}${R.atividades.length === 1 ? "1 atividade" : R.atividades.length + " atividades"}${R.estado === "aberta" ? ` · aula ainda aberta` : ""}</p></div>
    ${R.sou_host ? `<section class="painel"><h2>Atividade por atividade</h2>${vale.length ? `<ul class="plac">${vale.map(a => { const d = de(a); return `<li><span>${a.n}. ${esc(a.p || a.titulo)}</span><b>${d.ok} de ${d.n}</b><i style="width:${d.n ? d.ok / d.n * 100 : 0}%"></i></li>`; }).join("")}</ul><p class="dica">Acertos entre quem respondeu. As barras menores mostram o que vale retomar.</p>` : `<p>Nenhuma atividade foi corrigida nesta aula.</p>`}</section>
      <section class="painel" style="margin-top:16px"><h2>Participação</h2>${R.pessoas.length && conta.length ? `<div class="rola"><table class="tab fixa"><thead><tr><th scope="col">Estudante</th>${conta.map(a => `<th scope="col" title="${esc(a.titulo)}">${a.n}. ${TIPOS[a.tipo]}</th>`).join("")}<th scope="col">Respostas</th><th scope="col">Acertos</th><th scope="col">Mensagens</th></tr></thead><tbody>${R.pessoas.map(p => `<tr><th scope="row">${esc(p.nome)}${p.saiu ? ` <small>(saiu antes do fim)</small>` : ""}</th>${conta.map(a => cel(p, a)).join("")}<td>${p.r.length} de ${conta.length}</td><td>${ac(p)} de ${vale.length}</td><td>${p.msgs}</td></tr>`).join("")}</tbody></table></div>` : `<p>Ninguém respondeu a atividades nesta aula.</p>`}<p class="linha" style="margin:14px 0 0"><button type="button" class="btn pri" id="reC">Baixar planilha (CSV)</button>${R.estado === "aberta" ? `<a class="btn" href="#/aovivo/${R.codigo}">Voltar à aula</a>` : ""}<button type="button" class="btn" id="reX">Apagar esta aula</button></p></section>`
    : `<section class="painel"><h2>O seu resultado</h2><p><b>${ac(eu)} de ${vale.length}</b> acertos e <b>${pts(eu)} pontos</b>.</p>${conta.filter(a => a.fase === "revelada").map(a => { const r = eu.r.find(x => x.n === a.n); return `<div class="re-i"><h3>${esc(a.p || a.titulo)}</h3><p class="${r && r.ok ? "re-s" : ""}">${!r ? "Você não respondeu." : r.ok === null ? "Resposta enviada." : r.ok ? "✓ Você acertou." : "✗ Desta vez, não."}</p>${a.certa && !a.est ? `<p>Resposta: ${esc(a.certa)}</p>` : ""}${a.ex ? `<p class="dica">${esc(a.ex)}</p>` : ""}</div>`; }).join("")}</section>`}
    <p class="linha" style="margin-top:20px"><a class="btn" href="#/aovivo">Todas as aulas</a></p>`;
  if (!R.sou_host) return;
  $("#reC").onclick = () => { const q = s => { s = String(s); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; }; // texto de estudante nunca vira fórmula na planilha
    const L = [["Estudante", "Grupo", ...conta.map(a => `${a.n}. ${a.p || a.titulo}`), "Respostas", "Acertos", "Pontos", "Mensagens"], ...R.pessoas.map(p => [p.nome, p.grupo || "", ...conta.map(a => { const r = p.r.find(x => x.n === a.n); return !r ? "" : r.ok === null ? "enviou" : r.ok ? "certa" : "errada"; }), p.r.length, ac(p), pts(p), p.msgs])];
    baixar(new Blob(["﻿" + L.map(l => l.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `radiolab-aula-${R.codigo}.csv`); };
  $("#reX").onclick = async () => { if (!await confirmar("Apagar esta aula?", "<p>Some tudo: respostas, quadro, chat e relatório. Não dá para desfazer.</p>", "Apagar")) return; try { await chamar("excluir", { codigo: R.codigo }); location.hash = "#/aovivo"; } catch (e) { msgErro(e); } };
}
