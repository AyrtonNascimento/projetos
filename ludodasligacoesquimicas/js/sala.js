/* Ludo das Ligações Químicas · sala entre amigos. #/sala: entrar com o código ou abrir uma sala; #/sala/CODIGO: a sala.
   Qualquer pessoa com login abre a sala, passa o código e joga junto num tabuleiro só, de até 6 pessoas, cada uma no próprio aparelho.
   O dado sai do servidor, que só aceita as jogadas das regras e corrige as cartas. Feita a partir da sala do AzoCartas. */
import { $, esc, guardado, guardar } from "./util.js"; import { sala, logado, limpaCodigo, confirma } from "./rede.js";
import { mesaOnline } from "./mesaonline.js";
/* as regras que quem abre a sala escolhe (as mesmas da partida neste aparelho, no modo automático) */
const PADRAO = { nb: 4, torres: true, bonus: true, equipes: false, completar: false, inclusivo: true, conjunto: "todas" };
const ck = (n, c, t) => `<label class="ck"><input type="checkbox" name="${n}" ${c[n] ? "checked" : ""}> ${t}</label>`;
function formRegras(c, id){
  c = { ...PADRAO, ...c };
  return `<form id="${id}" class="cfg sl-rg"><fieldset><legend>Tabuleiro Atômico</legend><div class="linha">${[4, 5, 6].map(n => `<label class="ck"><input type="radio" name="nb" value="${n}" ${c.nb === n ? "checked" : ""}> ${n} bases</label>`).join("")}</div>
    <p class="mini">Se entrarem mais pessoas que bases, o tabuleiro cresce até 6.</p>
    ${ck("completar", c, "Completar as bases vazias com o computador")}${ck("equipes", c, "Jogar em equipes de duas bases (bases opostas são parceiras; o computador completa o tabuleiro de 4 ou 6)")}</fieldset>
    <fieldset><legend>Regras</legend>${ck("torres", c, "Usar as Torres Químicas")}${ck("bonus", c, "Bônus de 10 casas ao capturar ou levar uma peça à Zona Final")}${ck("inclusivo", c, "Modo inclusivo: no lugar de “fica uma rodada sem jogar”, uma atividade de recuperação")}
    <label class="campo">Cartas<select name="conjunto"><option value="todas" ${c.conjunto === "todas" ? "selected" : ""}>Todas as 78 cartas</option><option value="originais" ${c.conjunto === "originais" ? "selected" : ""}>Só as 36 do jogo de papel</option></select></label></fieldset></form>`;
}
const lerRegras = f => ({ nb: +f.nb.value, torres: f.torres.checked, bonus: f.bonus.checked, equipes: f.equipes.checked, completar: f.completar.checked, inclusivo: f.inclusivo.checked, conjunto: f.conjunto.value });
const ESPERA = 2000, pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, erroP = m => `<p class="faixa ruim" role="alert">${esc(m)}</p>`;
export async function montar(el, ctx, [codUrl]){
  const cod = limpaCodigo(codUrl); let fim = () => {}, vivo = true;
  el.innerHTML = `<section class="pagina sl-pg">${cod ? "" : `<h1>Ao vivo</h1><p class="lead">Jogue com amigos, cada pessoa no próprio aparelho: abra uma sala e passe o código, ou entre na sala que alguém abriu.</p><p class="mini">Dá aula? Na <a href="#/aula">aula ao vivo do professor</a> você conduz atividades para a turma, e em <a href="#/turmas">Turmas</a> passa tarefas e avaliações.</p>`}<div id="sl"><p class="vazio">${cod ? `Entrando na sala ${cod}…` : "Esperando você entrar na conta GEPTEC…"}</p></div></section>`; const C = $("#sl", el);
  if (navigator.onLine === false) C.innerHTML = `<p class="faixa">A sala ao vivo precisa de internet. Sem ela, você ainda pode <a href="#/jogar">jogar neste aparelho</a>.</p>`;
  else logado().then(u => { if (!vivo) return; if (!u) C.innerHTML = `<p class="faixa">Entre na conta GEPTEC para jogar na sala.</p>`; else fim = (cod ? naSala : saguao)(C, ctx, cod) || fim; });
  return { desmontar(){ vivo = false; fim(); } };
}

/* ---------- antes de entrar ---------- */
function saguao(C){
  let vivo = true;
  C.innerHTML = `<section class="bloco"><h2>Entrar com o código</h2><form id="slE" class="linha"><label class="campo">Código da sala<input name="c" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="Ex.: K7P2QM" required></label><button class="bt pri">Entrar</button></form><p class="mini">Quem está na sala vê o seu primeiro nome.</p></section>
    <section class="bloco"><h2>Jogar com amigos</h2><p>Você abre a sala, passa o código e joga junto. Cabem até 6 pessoas no tabuleiro, cada uma com uma base. O dado sai do servidor, que confere as jogadas e corrige as cartas.</p>${formRegras(guardado("sala_cfg", {}), "slAmR")}<form id="slAm"><button class="bt">Abrir a sala</button></form><p id="slAx"></p></section><div id="slM"><p class="vazio">Procurando as suas salas…</p></div>`;
  $("#slE", C).onsubmit = e => { e.preventDefault(); const i = e.target.c, c = limpaCodigo(i.value); if (c.length !== 6) { i.setCustomValidity("São 6 letras e números."); i.reportValidity(); i.oninput = () => i.setCustomValidity(""); return; } location.hash = "#/sala/" + c; };
  const Fa = $("#slAm", C); Fa.onsubmit = async e => { e.preventDefault(); const b = $("button", Fa); b.disabled = true; const cfg = lerRegras($("#slAmR", C)); guardar("sala_cfg", cfg); try { const r = await sala("criar", { cfg }); location.hash = "#/sala/" + r.codigo; } catch (x) { $("#slAx", C).innerHTML = erroP(x.message); b.disabled = false; } };
  sala("minhas").then(D => {
    if (!vivo) return; const L = D.salas || [];
    $("#slM", C).innerHTML = L.length ? `<section class="bloco"><h2>Suas salas</h2><ul class="lis">${L.map(s => { const ab = s.estado === "aberta"; return `<li><span><b>${esc(s.nome)}</b><small>${s.criada_em}. ${pl(+s.partidas, "partida", "partidas")}. ${ab ? "Aberta" : "Encerrada"}${s.abri ? ", aberta por você" : ""}.</small></span><a class="bt" href="#/sala/${s.codigo}" aria-label="${ab ? "Voltar para" : "Ver"} ${esc(s.nome)}">${ab ? "Voltar" : "Ver"}</a></li>`; }).join("")}</ul></section>` : "";
  }).catch(e => { if (vivo) $("#slM", C).innerHTML = erroP(e.message); });
  return () => { vivo = false; };
}

/* ---------- na sala ---------- */
function naSala(C, ctx, cod){
  let vivo = true, E = null, v = "", timer = 0, erros = 0, pedido = 0, ocupado = false, mesa = null, mesaN = "", visto = null; const url = location.origin + location.pathname + "#/sala/" + cod;
  /* só refaz o que mudou, sem tirar o foco */
  const poe = (s, h) => { const a = $(s, C); if (!a || a._h === h) return false; const f = a.contains(document.activeElement) && document.activeElement.dataset.f; a._h = h; a.innerHTML = h; if (f) $(`[data-f="${f}"]:not(:disabled)`, a)?.focus({ preventScroll: true }); return true; };
  const diz = t => { const r = $("#slR", C); if (r) r.textContent = t; }, aviso = m => { const a = $("#slA", C); if (a) a.innerHTML = m ? erroP(m) : ""; }, b = (a, t, c = "", mais = "") => `<button type="button" class="bt ${c}" data-a="${a}" data-f="${a}" ${mais}>${t}</button>`;
  entrar();
  async function entrar(){
    try { await sala("entrar", { codigo: cod }); } catch (e) { if (vivo) C.innerHTML = `<h1>Ao vivo</h1>${erroP(e.message)}<p class="linha"><a class="bt" href="#/sala">Voltar</a></p>`; return; } if (!vivo) return;
    C.innerHTML = `<header class="sl-t"><div><h1 id="slNome" tabindex="-1">Sala</h1><p id="slSub"></p></div><p class="linha" id="slAc"></p></header><div id="slA"></div><div id="slC"></div><div id="slP"></div><div id="slO"></div><p class="sr" role="status" id="slR"></p>`; C.onclick = clique; v = ""; puxar();
  }
  async function puxar(){
    clearTimeout(timer); if (!vivo) return; const meu = ++pedido;
    try { const r = await sala("estado", null, `&codigo=${cod}&v=${v}`); if (!vivo || meu !== pedido) return; if (erros >= 3) aviso(""); erros = 0; if (r.mudou) { v = r.v; E = r; desenhar(); } }
    catch (e) { if (!vivo || meu !== pedido) return; if (e.status === 404) { largarMesa(); C.innerHTML = `<h1>Ao vivo</h1>${erroP("Esta sala foi apagada por quem a abriu.")}<p><a class="bt" href="#/sala">Voltar</a></p>`; return; } if (e.constructor.name !== "ErroApi") console.error(e); if (++erros === 3) aviso(`${e.message} A sala continua tentando sozinha.`); }
    if (vivo && meu === pedido) timer = setTimeout(puxar, document.hidden ? ESPERA * 3 : ESPERA);
  }
  /* envia uma ação e atualiza a tela na hora; devolve a resposta do servidor (ou false) */
  async function acao(nome, corpo = {}){ if (ocupado) return false; ocupado = true; aviso(""); try { const r = await sala(nome, { codigo: cod, ...corpo }); ocupado = false; if (vivo) await puxar(); return r; } catch (e) { ocupado = false; if (vivo) { await puxar(); aviso(e.message); } return false; } }
  const largarMesa = () => { mesa?.desmontar(); mesa = null; mesaN = ""; document.body.classList.remove("em-jogo"); };

  function desenhar(){
    $("#slNome", C).textContent = E.nome; if (!mesa) document.title = `${E.nome} · Ludo das Ligações Químicas`;
    if (E.fora) { largarMesa(); ["#slSub", "#slAc", "#slC", "#slO"].forEach(s => poe(s, "")); poe("#slP", `<div class="faixa"><p>${E.retirado ? "Quem abriu a sala retirou você. Converse com essa pessoa." : "Você saiu desta sala."}</p><p class="linha">${E.retirado || E.estado !== "aberta" ? "" : b("voltar", "Entrar de novo", "pri")}<a class="bt" href="#/sala">Outras salas</a></p></div>`); return; }
    const host = E.sou_host, aberta = E.estado === "aberta";
    poe("#slSub", `<span>Código <b class="cod">${E.codigo}</b></span><span><b>${pl(E.participantes, "pessoa", "pessoas")}</b> na sala</span>${aberta ? "" : "<span>Encerrada</span>"}`);
    poe("#slAc", `${host || !aberta ? `<a class="bt" href="#/sala">Suas salas</a>` : b("sair", "Sair da sala")}`);
    controles();
    if (!aberta) { largarMesa(); resultado(); } else if (E.atividade === "mesas") naMesa(); else { largarMesa(); espera(); }
    poe("#slO", host && aberta && E.atividade !== "mesas" ? regras() : ""); ligarRegras();
  }
  function controles(){
    if (!E.sou_host || E.estado !== "aberta") return poe("#slC", ""); const em = E.atividade === "mesas";
    poe("#slC", `<div class="linha sl-ct">${em ? E.acabou ? b("mesas", "Jogar de novo", "pri") + b("parar", "Voltar à espera") : b("parar", "Terminar a partida") : b("mesas", "Começar a partida", "pri")}${b("encerrar", "Encerrar a sala", "sutil")}</div>${em ? "" : `<p class="mini">A partida começa com quem estiver com a sala aberta no aparelho: pelo menos duas pessoas.</p>`}`);
  }
  const regras = () => `<section class="bloco"><h2>Regras</h2>${formRegras(E.cfg, "slRg")}<p class="mini">As regras mudam entre uma partida e outra. Quem entrar depois do começo joga a próxima partida.</p></section>`;
  function ligarRegras(){ const f = $("#slRg", C); if (!f || f._l) return; f._l = 1; f.onchange = () => { const cfg = lerRegras(f); guardar("sala_cfg", cfg); acao("config", { cfg }); }; }
  const gente = () => `<section class="bloco"><h2>Na sala: ${E.gente.length} de 6</h2><ul class="lis">${E.gente.map(g => `<li><span><b>${esc(g.nome)}</b>${g.dono ? " <small>abriu a sala</small>" : ""}${g.eu ? " <small>você</small>" : ""}${g.on ? "" : " <small>(sem sinal)</small>"}</span>${E.sou_host && !g.dono && E.estado === "aberta" ? `<button type="button" class="bt sutil" data-a="remover" data-id="${g.id}" data-f="r${g.id}" aria-label="Retirar ${esc(g.nome)} da sala">Retirar</button>` : ""}</li>`).join("")}</ul></section>`;
  function espera(){
    if (!E.sou_host) return poe("#slP", `<div class="faixa grandao"><h2>Você está na sala</h2><p>Espere ${esc(E.dono)} começar a partida. Ela aparece aqui sozinha.</p></div>${gente()}`);
    if (poe("#slP", `<section class="faixa sl-q"><div id="slQ" class="sl-qr"></div><div><h2>Para entrar na sala</h2><ol><li>Aponte a câmera do celular para o quadro, ou abra o Ludo das Ligações Químicas e toque em <b>Ao vivo</b>.</li><li>Entre na conta GEPTEC.</li><li>Digite o código:</li></ol><p class="sl-g">${E.codigo}</p><p class="linha">${b("copiar", "Copiar o link")}<span role="status" id="slK"></span></p></div></section>${gente()}`)) import("../../geometriamolecular/vendor/qrcode/qrcode.js").then(({ default: qr }) => { const k = $("#slQ", C); if (!k) return; const x = qr(0, "M"); x.addData(url); x.make(); k.innerHTML = x.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); const s = $("svg", k); s.setAttribute("role", "img"); s.setAttribute("aria-label", `QR Code com o link da sala ${E.codigo}`); }).catch(() => {});
  }
  function naMesa(){
    if (!E.mesa) { largarMesa(); poe("#slP", `<div class="faixa grandao"><h2>A partida já começou</h2><p>Você entra na próxima. Enquanto isso, reveja <a href="#/cartas">as cartas</a> em outra guia ou espere aqui.</p></div>${gente()}`); return; }
    const k = `${cod}.${E.partidas}.${E.mesa.num}`; if (mesaN !== k || !mesa) { largarMesa(); const P = $("#slP", C); P._h = k; P.innerHTML = `<div></div>`; mesaN = k; mesa = mesaOnline(P.firstChild, ctx, acao, k); document.body.classList.add("em-jogo"); if (visto !== k) { visto = k; $("#slNome", C).scrollIntoView({ block: "start" }); diz("A partida começou."); } } mesa.atualizar(E.mesa);
  }
  function resultado(){
    const eu = E.eu || {};
    poe("#slP", `<section class="rel" id="slF"><h2 tabindex="-1">A sala terminou</h2><p>Foram ${pl(E.partidas, "partida", "partidas")}.${eu.jogos ? ` Você jogou ${pl(eu.jogos, "partida", "partidas")} e venceu ${pl(eu.venceu || 0, "vez", "vezes")}.` : ""}${eu.cartas ? ` Respondeu ${pl(eu.cartas, "carta", "cartas")} e acertou ${eu.certas}.` : ""}</p><p class="linha"><a class="bt pri" href="#/sala">Abrir outra sala</a><a class="bt" href="#/jogar">Jogar neste aparelho</a>${E.sou_host ? b("excluir", "Apagar a sala", "sutil") : ""}</p></section>`);
  }
  async function clique(e){
    const x = e.target.closest("[data-a]"); if (!x || x.disabled) return; const a = x.dataset.a;
    if (a === "mesas") acao("mesas");
    else if (a === "parar") { if (E.atividade !== "mesas" || E.acabou || confirma(x, "Terminar para todos?")) acao("parar"); }
    else if (a === "encerrar") { if (confirma(x, "Encerrar mesmo?")) acao("encerrar"); }
    else if (a === "remover") { if (confirma(x, "Retirar mesmo?")) acao("remover", { usuario_id: +x.dataset.id }); }
    else if (a === "sair") { if (confirma(x, "Sair mesmo?")) { const dono = E.sou_host; await acao("sair"); if (dono && vivo) location.hash = "#/sala"; } }      // quem abriu sai para Suas salas; o computador joga pela base dele else if (a === "voltar") entrar();
    else if (a === "copiar") { const k = $("#slK", C); try { await navigator.clipboard.writeText(url); k.textContent = "Link copiado."; } catch (er) { k.textContent = url; } }
    else if (a === "excluir") { if (!confirma(x, "Apagar para sempre?")) return; try { await sala("excluir", { codigo: cod }); if (vivo) location.hash = "#/sala"; } catch (er) { aviso(er.message); } }
  }
  const volta = () => { if (!document.hidden) puxar(); }; document.addEventListener("visibilitychange", volta);
  return () => { vivo = false; clearTimeout(timer); largarMesa(); C.onclick = null; document.removeEventListener("visibilitychange", volta); };
}
