/* Ludo das Ligações Químicas · Aula ao vivo do professor (Etapa 5). #/aula (entrar, criar, anteriores) · #/aula/<código> (a sala) · #/aula/<código>/relatorio
   Adaptado de particulasradioativas/js/aovivo.js. O navegador pergunta ao servidor (api/ludo-aula.php) a cada 1,5 s o que mudou; nada aqui é encenado.
   A partida entre amigos (#/sala) é outra coisa: lá se joga o Ludo; aqui quem dá a aula conduz atividades para a turma. */
import { $, $$, esc, api, toast, msgErro, dialogo, confirmar, baixar, dataBR, plural, celCSV } from "./comum.js";
import { montarAtividade, TIPOS, etq } from "./aula-pecas.js";

const ARQ = "ludo-aula.php", chamar = (acao, corpo, extra) => api(acao, corpo, ARQ, extra);

export async function montar(el, ctx, [cod, parte]){
  if (cod && parte === "relatorio") return relatorio(el, cod.toUpperCase());
  return cod ? sala(el, ctx, cod.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)) : porta(el);
}

/* ---------- porta de entrada ---------- */
async function porta(el){
  el.innerHTML = `<section class="pagina au-pg"><h1>Aula ao vivo</h1><p class="lead">Quem dá a aula propõe atividades e a turma faz junto, cada pessoa no seu aparelho: perguntas, enquetes, montar fórmulas em grupo, cartas do Ludo, moléculas em 3D e um quadro para desenhar.</p>
    <form class="gx-entrar linha" id="auF"><label class="campo">Código da aula<input id="auC" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234"></label><button class="bt grande">Entrar na aula</button></form><div id="auM"><p class="mini">Carregando as suas aulas…</p></div>
    <p class="mini">Quer jogar o Ludo com amigos, cada um no seu aparelho? Isso fica em <a href="#/sala">Ao vivo</a>.</p></section>`;
  $("#auF").onsubmit = e => { e.preventDefault(); const c = $("#auC").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 6) return toast("O código tem 6 letras e números.", "info"); location.hash = "#/aula/" + c; };
  let r; try { r = await chamar("minhas"); } catch (e) { if ($("#auM")) $("#auM").innerHTML = `<p class="faixa">${esc(e.message)}</p>${e.status === 401 ? `<p>Entre com a sua conta GEPTEC para usar a aula ao vivo.</p>` : ""}`; return; }
  const M = $("#auM"); if (!M) return;
  const linha = (s, host) => `<li><a href="#/aula/${s.codigo}${s.estado === "aberta" ? "" : "/relatorio"}"><b>${esc(s.nome)}</b><small>${dataBR(s.criada_em)} · ${plural(s.atividades, "atividade", "atividades")}${host ? ` · ${plural(s.participantes, "pessoa", "pessoas")}` : ""}</small></a>${s.estado === "aberta" ? `<span class="gx-cod">Aberta: ${s.codigo}</span>` : `<span class="mini">Encerrada</span>`}</li>`;
  M.innerHTML = `${r.professor ? `<section class="cartao au-n"><h2>Nova aula</h2><form id="auN" class="au-f"><label class="campo">Nome da aula<input id="auNo" type="text" maxlength="120" placeholder="Ligação iônica, 1º B" required></label><label class="campo">Turma<select id="auT"><option value="">Aberta: qualquer pessoa com o código</option>${r.turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label><label class="ck" id="auSl" hidden><input type="checkbox" id="auS" checked> Só quem é da turma entra</label><button class="bt">Criar e abrir a sala</button></form></section>` : ""}
    ${r.conduzo.length ? `<section class="gx-sec"><h2>Aulas que você conduziu</h2><ul class="gx-lst">${r.conduzo.map(s => linha(s, true)).join("")}</ul></section>` : ""}
    ${r.participei.length ? `<section class="gx-sec"><h2>Aulas de que você participou</h2><ul class="gx-lst">${r.participei.map(s => linha(s)).join("")}</ul></section>` : ""}
    ${r.professor ? "" : `<p class="mini">Dá aula? Peça o perfil de professor em <a href="#/turmas">Turmas</a> para criar salas.</p>`}`;
  if (!r.professor) return;
  $("#auT").onchange = e => { $("#auSl").hidden = !e.target.value; };
  $("#auN").onsubmit = async e => { e.preventDefault(); const b = $("#auN button"); b.disabled = true; try { const x = await chamar("criar", { nome: $("#auNo").value, turma_id: +$("#auT").value || 0, so_turma: $("#auS").checked }); location.hash = "#/aula/" + x.codigo; } catch (er) { msgErro(er); b.disabled = false; } };
}

/* ---------- a sala ---------- */
async function sala(el, ctx, codigo){
  let vivo = true, v = 0, dif = 0, tempo = null, vista = null, chave = "", montando = false, falhas = 0, lidas = -1, host = null, emVoo = false;
  const S = { ctx, codigo, host: false, privado: false, nomes: false, E: null, agora: () => Date.now() + dif, chamar: (a, c) => chamar(a, { codigo, ...c }),
    async mandar(a, c = {}){ try { await S.chamar(a, c); await pedir(); return true; } catch (e) { msgErro(e); pedir(); return false; } }, pedir: () => pedir(), refazer(){ if (vista && S.E && S.E.atv) vista.atualizar(S.E.atv); } };
  el.innerHTML = `<p class="mini">Abrindo a aula…</p>`;

  async function pedir(){
    if (!vivo || emVoo) return; emVoo = true; clearTimeout(tempo);
    try {
      const r = await chamar("estado", null, `&codigo=${codigo}&v=${v}&t=${vista && vista.ultimo ? vista.ultimo() : 0}`); if (!vivo) return;
      dif = r.agora_ms - Date.now(); if (falhas > 2) $("#auOff") && ($("#auOff").hidden = true); falhas = 0;
      if (r.mudou) { v = r.v; S.E = r; S.host = r.sou_host; await receber(r); } else if (S.E && r.on) { S.E.on = r.on; if (host) host.presenca(); }
    } catch (e) {
      if (!vivo) return; falhas++;
      if ([403, 404, 422].includes(e.status)) { v = -1; el.innerHTML = `<section class="pagina"><p class="faixa">${esc(e.message)}</p><a class="bt" href="#/aula">Voltar</a></section>`; vivo = false; return; }
      if (e.status === 401) { falhas = 3; }
      if (!S.E) el.innerHTML = `<section class="pagina"><p class="faixa">${esc(e.message)}</p><p>Tentando de novo…</p><a class="bt sec" href="#/aula">Voltar</a></section>`; else if (falhas > 2 && $("#auOff")) $("#auOff").hidden = false;
    } finally { emVoo = false; if (vivo) { clearTimeout(tempo); tempo = setTimeout(pedir, document.hidden ? 5000 : Math.min(8000, 1500 + falhas * 1500)); } }
  }

  const desfazer = () => { if (vista) vista.desmontar(); vista = null; chave = ""; };
  async function receber(E){
    if (E.fora) { desfazer(); return entrada(E); }
    if (E.estado !== "aberta") { vivo = false; desfazer(); guardar(E); location.hash = `#/aula/${codigo}/relatorio`; return; }
    if (!$("#auP")) casca(E);
    barra(E); guardar(E);
    const a = E.atv, k = a ? `${a.n}-${E.eu ? E.eu.grupo && a.modo === "grupo" : ""}-${E.eu && a.modo === "grupo" ? E.eu.grupo : ""}` : "nada";
    if (k !== chave && !montando) { desfazer(); chave = k; await palco(a); }
    else if (vista && a) { vista.atualizar(a); rodape(a); }
    chat(E); gente(E); if (host) host.atualizar(E);
  }
  /* o que a pessoa fez na aula vai para o progresso da conta (o professor vê quantas aulas ela frequentou) */
  function guardar(E){ if (!E.eu || !E.eu.n) return; const P = ctx.P; P.aulas = P.aulas || {}; const r = P.aulas[codigo] || {}; if ((r.r || 0) >= E.eu.n && (r.c || 0) >= E.eu.ac) return; P.aulas[codigo] = { r: E.eu.n, c: E.eu.ac }; ctx.salvar(); }

  /* quem ainda não entrou escolhe como aparece para os colegas */
  function entrada(E){
    if (E.estado !== "aberta") { el.innerHTML = `<section class="pagina"><p class="faixa">A aula “${esc(E.nome)}” já terminou.</p><a class="bt" href="#/aula">Voltar</a></section>`; vivo = false; return; }
    if ($("#auE")) return;
    el.innerHTML = `<section class="pagina au-e cartao" id="auE"><h1>${esc(E.nome)}</h1>${E.retirado ? `<p>Quem conduz a aula retirou você desta sala.</p><a class="bt sec" href="#/aula">Voltar</a>` : `<p>Como você quer aparecer para os colegas? Quem conduz a aula sempre vê o seu nome.</p><div class="linha"><button type="button" class="bt" data-e="1">Com o meu nome</button><button type="button" class="bt sec" data-e="0">Como participante numerado</button><a class="bt sec" href="#/aula">Voltar</a></div><p class="mini" style="margin:14px 0 0">Ninguém vê a sua resposta antes da correção. Você pode sair quando quiser e voltar com o código <b>${codigo}</b>.</p>`}</section>`;
    $$("[data-e]", el).forEach(b => b.onclick = async () => { $$("[data-e]", el).forEach(x => { x.disabled = true; }); v = 0; if (!await S.mandar("entrar", { mostrar_nome: +b.dataset.e })) $$("[data-e]", el).forEach(x => { x.disabled = false; }); });
  }

  function casca(E){
    lidas = null;
    el.innerHTML = `<div class="au ${S.host ? "au-h" : ""}"><header class="au-b"><div><p class="au-c">${S.host ? `<button type="button" id="auCo" aria-label="Código ${codigo.split("").join(" ")}. Mostrar em tela cheia">Código <b>${codigo}</b></button>` : `Aula de <span id="auHo"></span>`}</p><h1>${esc(E.nome)}</h1></div>
      <div class="linha au-a"><span id="auG"></span><a class="bt sec" id="auV" target="_blank" rel="noopener noreferrer" hidden>Videochamada</a>${S.host ? `<button type="button" class="bt sec" id="auFim">Encerrar a aula</button>` : `<button type="button" class="bt sec" id="auMao" aria-pressed="false">✋ Levantar a mão</button><button type="button" class="bt sec" id="auSair">🚪 Sair</button>`}</div></header>
      <p class="faixa" id="auOff" role="status" hidden>Sem conexão com a aula. Tentando voltar…</p>
      <div class="au-g"><div class="au-p"><section class="au-painel" id="auP" aria-label="Atividade"></section><div class="au-painel au-r" id="auR" hidden></div>${S.host ? `<div id="auL"></div>` : ""}</div>
      <aside class="au-d"><section class="au-painel" id="auGe"></section><section class="au-painel" id="auPl" hidden></section><section class="au-painel" id="auCh" hidden><h2>Chat</h2><ol class="au-msgs" id="auMs" tabindex="0" aria-label="Mensagens" aria-live="polite"></ol><form id="auCf"><label class="campo">Mensagem<input id="auCt" type="text" maxlength="300" autocomplete="off"></label><label class="ck" id="auCg" hidden><input type="checkbox" id="auCi"> Só para o meu grupo</label><button class="bt">Enviar</button></form></section></aside></div></div>`;
    $("#auCf").onsubmit = async e => { e.preventDefault(); const i = $("#auCt"), t = i.value.trim(); if (!t) return; i.value = ""; if (!await S.mandar("msg", { texto: t, so_grupo: $("#auCi").checked ? 1 : 0 })) i.value = t; };
    if (S.host) { $("#auCo").onclick = () => mostrarCodigo(codigo, E.nome); $("#auFim").onclick = async () => { if (await confirmar("Encerrar a aula?", "<p>Todos saem da sala e veem o próprio resultado. O relatório fica guardado.</p>", "Encerrar")) S.mandar("encerrar"); }; import("./aula-host.js").then(m => { if (!vivo) return; host = m.painel($("#auL"), S); host.atualizar(S.E); gente(S.E); }).catch(msgErro); return; }
    $("#auHo").textContent = E.host; $("#auMao").onclick = () => S.mandar("mao", { v: S.E.eu.mao ? 0 : 1 });
    $("#auSair").onclick = async () => { if (!await confirmar("Sair da aula?", `<p>O que você já respondeu fica guardado. Para voltar, use o código <b>${codigo}</b>.</p>`, "Sair")) return; vivo = false; clearTimeout(tempo); chamar("sair", { codigo }).catch(() => {}); location.hash = "#/aula"; }; // sai mesmo sem resposta do servidor
  }

  function barra(E){
    const l = $("#auV"); l.hidden = !E.config.video; if (E.config.video) l.href = E.config.video;
    if (S.host) return; $("#auG").innerHTML = etq(E.eu.grupo) + (E.eu.papel ? ` <span class="au-gp" title="Papel na equipe">🎭 ${esc(E.eu.papel)}</span>` : ""); const m = $("#auMao"); m.setAttribute("aria-pressed", String(E.eu.mao)); m.textContent = E.eu.mao ? "✋ Abaixar a mão" : "✋ Levantar a mão";
  }

  /* atividade na tela */
  async function palco(a){
    const p = $("#auP"); montando = true; $("#auR").hidden = true;
    try {
      if (!a) { const E = S.E; p.innerHTML = S.host ? `<div class="au-o"><h2>Sala aberta</h2><p>Projete o código e espere a turma. Quando quiser, proponha a primeira atividade abaixo.</p><p class="au-co">${codigo}</p><button type="button" class="bt sec" id="auQr">Mostrar com QR Code</button></div>` : `<div class="au-o"><h2>Você está na aula.</h2><p>A próxima atividade aparece aqui sozinha. Não precisa atualizar a página.</p></div>`; if (S.host) $("#auQr").onclick = () => mostrarCodigo(codigo, E.nome); return; }
      p.innerHTML = `<p class="au-t"><span>${esc(a.titulo === TIPOS[a.tipo] ? TIPOS[a.tipo] : `${TIPOS[a.tipo]}: ${a.titulo}`)}${a.modo === "grupo" ? " · em grupo" : ""}</span><time id="auTm" hidden></time></p><div id="auX"></div>`;
      const x = await montarAtividade($("#auX"), S, a); if (!vivo) { x.desmontar(); return; } vista = x; vista.atualizar(a); rodape(a);
      if (!S.host && !$("#auP").contains(document.activeElement)) $("#auP").scrollIntoView({ block: "nearest" });
    } catch (e) { console.error(e); p.innerHTML = `<p class="faixa">Não foi possível abrir esta atividade: ${esc(e.message)}</p>`; }
    finally { montando = false; }
  }
  const relogio = setInterval(() => {
    const t = $("#auTm"), E = S.E, a = E && E.atv; if (!t || !a) return; const on = a.tempo_s > 0 && a.fase === "aberta"; t.hidden = !on; if (!on) return;
    const r = Math.ceil((a.inicio_ms - S.agora()) / 1000 + (S.host ? a.tempo_max : a.tempo_s * E.eu.fator)); t.textContent = r > 0 ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}` : "Tempo encerrado"; t.classList.toggle("fim", r <= 10);
  }, 500);
  /* botões de quem conduz */
  function rodape(a){
    if (!S.host) return; const r = $("#auR"), E = S.E, ab = a.fase === "aberta", corrige = a.tipo === "perg" || a.tipo === "formula", n = E.participantes.length, responde = ["perg", "enq", "formula"].includes(a.tipo);
    const gr = a.modo === "grupo" && a.tipo === "formula", feitos = gr ? (a.trabalhos || []).filter(w => w.entregue).length : a.respondidas; r.hidden = false;
    r.innerHTML = `${responde ? `<p class="au-q"><b>${feitos} de ${gr ? E.config.grupos : n}</b> ${gr ? "grupos entregaram" : "responderam"}</p>` : ""}<div class="linha">${ab && responde ? `<button type="button" class="bt" data-h="revelar">${a.tipo === "enq" ? "Mostrar o resultado" : "Corrigir e mostrar"}</button>` : ""}${ab && a.tipo === "quadro" ? `<button type="button" class="bt sec" data-h="revelar">Travar o quadro</button>` : ""}<button type="button" class="bt ${ab && responde ? "sec" : ""}" data-h="fechar">Tirar da tela</button>${ab && responde ? `<button type="button" class="bt sec" data-h="mais">${a.tempo_s ? "Mais 1 minuto" : "Dar 1 minuto"}</button>${a.tempo_s ? `<button type="button" class="bt sec" data-h="sem">Tirar o tempo</button>` : ""}<label class="ck"><input type="checkbox" data-pv ${S.privado ? "checked" : ""}> Ver a parcial${corrige ? " e a correção" : ""}</label>` : ""}${a.tipo === "formula" && a.modo === "cada" ? `<label class="ck"><input type="checkbox" data-nm ${S.nomes ? "checked" : ""}> Mostrar nomes</label>` : ""}</div>${ab && responde ? `<p class="mini" style="margin:8px 0 0">A turma não vê a parcial. Se a sua tela está projetada, deixe desmarcado.</p>` : ""}`;
    $$("[data-h]", r).forEach(b => b.onclick = async () => { b.disabled = true; const h = b.dataset.h; if (h === "revelar") await S.mandar("revelar"); else if (h === "mais") await S.mandar("tempo", { s: 60 }); else if (h === "sem") await S.mandar("tempo", { s: 0 }); else await S.mandar("fechar"); b.disabled = false; });
    if ($("[data-pv]", r)) $("[data-pv]", r).onchange = e => { S.privado = e.target.checked; S.refazer(); }; if ($("[data-nm]", r)) $("[data-nm]", r).onchange = e => { S.nomes = e.target.checked; S.refazer(); };
  }

  /* participantes e pontos */
  function gente(E){
    if (!(S.host && host)) { const G = $("#auGe"), n = E.participantes.length, meus = E.eu && E.eu.grupo ? E.participantes.filter(p => p.grupo === E.eu.grupo) : []; if (!S.host) G.innerHTML = `<h2>${plural(n, "pessoa na sala", "pessoas na sala")}</h2>${meus.length ? `<p class="mini">${etq(E.eu.grupo)} O seu grupo:</p><ul class="au-pes">${meus.map(p => `<li>${esc(p.nome)}${p.eu ? " (você)" : ""}${p.papel ? ` <small>· ${esc(p.papel)}</small>` : ""}</li>`).join("")}</ul>` : `<ul class="au-pes">${E.participantes.slice(0, 40).map(p => `<li>${esc(p.nome)}${p.eu ? " (você)" : ""}${p.mao ? " ✋" : ""}</li>`).join("")}</ul>`}<p class="mini" style="margin:8px 0 0">Seus pontos nesta aula: <b>${E.eu.pts}</b></p>`; }
    const p = $("#auPl"), Q = E.placar, L = Q && (Q.grupos.length ? Q.grupos.map(g => [etq(g.grupo), g.pontos, g.meu]) : Q.pessoas.slice(0, S.host ? 5 : 40).map(x => [esc(x.nome), x.pontos, x.eu]));
    p.hidden = !E.config.ranking || !L || !L.some(x => x[1] > 0) && !S.host; if (p.hidden) return;
    const max = Math.max(1, ...L.map(x => x[1])); p.innerHTML = `<h2>Pontos ${Q.grupos.length ? "dos grupos" : "da turma"}</h2><ul class="au-plac">${L.map(([n, x, eu]) => `<li class="${eu ? "eu" : ""}"><span>${n}${eu && !Q.grupos.length ? " (você)" : ""}</span><b>${x}</b><i style="width:${x / max * 100}%"></i></li>`).join("")}</ul>${Q.grupos.length ? `<p class="mini">Média de pontos por pessoa.</p>` : ""}`;
  }
  function chat(E){
    const c = $("#auCh"); c.hidden = !E.config.chat; if (c.hidden) return; $("#auCg").hidden = !(E.eu && E.eu.grupo);
    const M = E.msgs || [], ult = M.length ? M[M.length - 1].id : 0, k = M.map(m => m.id).join(); if (k === lidas) return; const o = $("#auMs"), fim = o.scrollHeight - o.scrollTop - o.clientHeight < 60; lidas = k;
    o.innerHTML = M.length ? M.map(m => `<li class="${m.eu ? "eu" : ""} ${m.prof ? "prof" : ""}"><small>${esc(m.nome)}${m.prof ? " · conduz a aula" : ""}${m.grupo ? " · só o grupo" + (S.host ? " " + m.grupo : "") : ""} · ${m.h}</small><span>${esc(m.texto)}</span>${S.host ? `<button type="button" data-ma="${m.id}" aria-label="Apagar a mensagem de ${esc(m.nome)}">Apagar</button>` : ""}</li>`).join("") : `<li class="mini">Nenhuma mensagem ainda. Não escreva telefone, endereço nem senha.</li>`;
    $$("[data-ma]", o).forEach(b => b.onclick = () => S.mandar("msg_apagar", { id: +b.dataset.ma })); if (fim || ult && M[M.length - 1].eu) o.scrollTop = o.scrollHeight;
  }

  await pedir();
  const voltou = () => { if (!document.hidden) pedir(); }; document.addEventListener("visibilitychange", voltou);
  return { desmontar(){ vivo = false; clearTimeout(tempo); clearInterval(relogio); document.removeEventListener("visibilitychange", voltou); desfazer(); } };
}

async function mostrarCodigo(codigo, nome){
  const url = location.href.split("#")[0] + "#/aula/" + codigo; let qr = "";
  try { const q = (await import("../../geometriamolecular/vendor/qrcode/qrcode.js")).default(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); } catch (e) { console.error(e); }
  dialogo({ titulo: esc(nome), largo: true, html: `<div class="au-qr"><div>${qr}</div><div><p>Aponte a câmera para o QR Code ou abra o Ludo das Ligações Químicas, toque em Turmas › Aula ao vivo e digite:</p><p class="au-co">${codigo}</p><p class="mini" style="overflow-wrap:anywhere">${esc(url)}</p></div></div>` });
}

/* ---------- relatório ---------- */
async function relatorio(el, cod){
  el.innerHTML = `<p class="mini">Montando o relatório…</p>`; let R;
  try { R = await chamar("relatorio", null, "&codigo=" + encodeURIComponent(cod)); } catch (e) { el.innerHTML = `<section class="pagina"><p class="faixa">${esc(e.message)}</p><a class="bt sec" href="#/aula">Voltar</a></section>`; return; }
  const conta = R.atividades.filter(a => ["perg", "enq", "formula"].includes(a.tipo)), vale = conta.filter(a => a.tipo !== "enq" && a.fase === "revelada"), ac = p => p.r.filter(x => x.ok).length, pts = p => p.r.reduce((s, x) => s + x.pts, 0);
  const cel = (p, a) => { const r = p.r.find(x => x.n === a.n); return !r ? `<td class="v"><span class="sr">sem resposta</span>·</td>` : r.ok === null ? `<td>enviou</td>` : `<td class="${r.ok ? "s" : "n"}">${r.ok ? "✓ certa" : "✗ errada"}</td>`; };
  const de = a => { const L = R.pessoas.map(p => p.r.find(x => x.n === a.n)).filter(Boolean); return { n: L.length, ok: L.filter(x => x.ok).length }; }, eu = R.pessoas[0];
  el.innerHTML = `<section class="pagina au-pg"><h1>${esc(R.nome)}</h1><p class="lead">${dataBR(R.criada_em)} · ${R.sou_host ? `${plural(R.pessoas.length, "pessoa", "pessoas")} · ` : ""}${plural(R.atividades.length, "atividade", "atividades")}${R.estado === "aberta" ? ` · aula ainda aberta` : ""}</p>
    ${R.sou_host ? `<section class="au-painel"><h2>Atividade por atividade</h2>${vale.length ? `<ul class="au-plac">${vale.map(a => { const d = de(a); return `<li><span>${a.n}. ${esc(a.p || a.titulo)}</span><b>${d.ok} de ${d.n}</b><i style="width:${d.n ? d.ok / d.n * 100 : 0}%"></i></li>`; }).join("")}</ul><p class="mini">Acertos entre quem respondeu. As barras menores mostram o que vale retomar.</p>` : `<p>Nenhuma atividade foi corrigida nesta aula.</p>`}</section>
      <section class="au-painel" style="margin-top:16px"><h2>Participação</h2>${R.pessoas.length && conta.length ? `<div class="gx-rola"><table class="tabela au-fixa"><thead><tr><th scope="col">Estudante</th>${conta.map(a => `<th scope="col" title="${esc(a.titulo)}">${a.n}. ${TIPOS[a.tipo]}</th>`).join("")}<th scope="col">Respostas</th><th scope="col">Acertos</th><th scope="col">Mensagens</th></tr></thead><tbody>${R.pessoas.map(p => `<tr><th scope="row">${esc(p.nome)}${p.saiu ? ` <small>(saiu antes do fim)</small>` : ""}</th>${conta.map(a => cel(p, a)).join("")}<td>${p.r.length} de ${conta.length}</td><td>${ac(p)} de ${vale.length}</td><td>${p.msgs}</td></tr>`).join("")}</tbody></table></div>` : `<p>Ninguém respondeu a atividades nesta aula.</p>`}<p class="linha" style="margin:14px 0 0"><button type="button" class="bt" id="reC">Baixar planilha (CSV)</button>${R.estado === "aberta" ? `<a class="bt sec" href="#/aula/${R.codigo}">Voltar à aula</a>` : ""}<button type="button" class="bt sec" id="reX">Apagar esta aula</button></p></section>`
    : `<section class="au-painel"><h2>O seu resultado</h2><p><b>${ac(eu)} de ${vale.length}</b> acertos e <b>${pts(eu)} pontos</b>.</p>${conta.filter(a => a.fase === "revelada").map(a => { const r = eu.r.find(x => x.n === a.n); return `<div class="au-re"><h3>${esc(a.p || a.titulo)}</h3><p class="${r && r.ok ? "au-ok" : ""}">${!r ? "Você não respondeu." : r.ok === null ? "Resposta enviada." : r.ok ? "✓ Você acertou." : "✗ Desta vez, não."}</p>${a.certa && !a.est ? `<p>Resposta: ${esc(a.certa)}</p>` : ""}${a.ex ? `<p class="mini">${esc(a.ex)}</p>` : ""}</div>`; }).join("")}</section>`}
    <p class="linha" style="margin-top:20px"><a class="bt sec" href="#/aula">Todas as aulas</a></p></section>`;
  if (!R.sou_host) return;
  $("#reC").onclick = () => { // texto de estudante nunca vira fórmula na planilha (celCSV)
    const L = [["Estudante", "Grupo", ...conta.map(a => `${a.n}. ${a.p || a.titulo}`), "Respostas", "Acertos", "Pontos", "Mensagens"], ...R.pessoas.map(p => [p.nome, p.grupo || "", ...conta.map(a => { const r = p.r.find(x => x.n === a.n); return !r ? "" : r.ok === null ? "enviou" : r.ok ? "certa" : "errada"; }), p.r.length, ac(p), pts(p), p.msgs])];
    baixar(new Blob(["\ufeff" + L.map(l => l.map(celCSV).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `ludo-aula-${R.codigo}.csv`); };
  $("#reX").onclick = async () => { if (!await confirmar("Apagar esta aula?", "<p>Some tudo: respostas, quadro, chat e relatório. Não dá para desfazer.</p>", "Apagar")) return; try { await chamar("excluir", { codigo: R.codigo }); location.hash = "#/aula"; } catch (e) { msgErro(e); } };
}
