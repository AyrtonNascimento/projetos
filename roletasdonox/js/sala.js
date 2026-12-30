/* Roletas do NOX · sala ao vivo. #/sala: entrar com o código ou abrir uma sala; #/sala/CODIGO: a sala.
   Quem conduz gira a roda (ou segue uma prova), todos respondem no próprio aparelho, a turma conversa sobre as respostas e só então o gabarito aparece.
   Sem cronômetro. A tela de quem conduz pode ir para o projetor: os nomes ficam em uma parte fechada. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { sala, logado, limpaCodigo, confirma } from "./rede.js";
import { fonte, planilha } from "./nox/sala.js";
import { ROLETAS, NIVEIS, TEMATICAS, roletaSVG } from "./nox/roletas.js";
import { TODAS } from "./nox/extras.js";
import { TEMAS } from "./nox/banco.js";
import { DISTINTAS } from "./nox/cartas.js";
import { BAU, CORES } from "./jogar.js";
import { LETRA } from "./simulado.js";
import { botaoNota, ligarNotas } from "./diario.js";
import { capturarPartida } from "./cap.js";
import { calmo, tocar, confete, suporta3D } from "./festa.js";

const ESPERA = 2000, COR = { 1: "verde", 2: "azul", 3: "roxo" }, grupo = g => `Grupo ${"ABCDEFGH"[g - 1] || ""}`, eletrons = n => `${n} ${n === 1 ? "elétron" : "elétrons"}`, pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const MODO = { individual: "Individual", dupla: "Em dupla", grupos: "Em grupos" }, erroP = m => `<p class="estado erro" role="alert">${esc(m)}</p>`;
let grupoEscolhido = 0;

export function montar(el, ctx, [codUrl]){
  const cod = limpaCodigo(codUrl); let fim = () => {}, vivo = true;
  el.innerHTML = cod ? `<div id="sl" class="sl"><p class="carregando">Entrando na sala ${cod}…</p></div>` : `<div class="cab"><h1>Sala ao vivo</h1><p>A turma joga junta: a roda gira para todos, cada pessoa responde no próprio aparelho e o resultado aparece na tela.</p></div><div id="sl"></div>`;
  if (!cod) $("#sl", el).innerHTML = `<p class="carregando">Esperando você entrar na conta GEPTEC…</p>`;
  if (navigator.onLine === false) $("#sl", el).innerHTML = `<p class="estado aviso">A sala ao vivo precisa de internet. Sem ela, você ainda pode <a href="#/jogar">jogar</a> e fazer um <a href="#/simulado">simulado</a> neste aparelho.</p>`;
  else logado().then(u => { if (!vivo) return; const C = $("#sl", el); if (!u) C.innerHTML = `<p class="estado aviso">Entre na conta GEPTEC para participar da sala.</p>`; else fim = (cod ? naSala : saguao)(C, ctx, cod) || fim; });
  return { desmontar(){ vivo = false; fim(); } };
}

/* ---------- antes de entrar ---------- */
function saguao(C, ctx){
  let vivo = true; const P = ctx.progresso.dados;
  C.innerHTML = `<section class="painel sl-e"><h2>Entrar com o código</h2><form id="slE" class="sl-f"><label class="campo">Código da sala<input name="c" id="slCod" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="Ex.: K7P2QM" required></label><button class="btn pri gr">Entrar</button></form><p class="dica">Quem conduz a sala vê o seu nome e as suas respostas. Para a turma aparecem só os totais, sem nomes.</p></section><div id="slM"><p class="carregando">Procurando as suas salas…</p></div>`;
  $("#slE", C).onsubmit = e => { e.preventDefault(); const i = e.target.c, c = limpaCodigo(i.value); if (c.length !== 6) { i.setCustomValidity("São 6 letras e números."); i.reportValidity(); i.oninput = () => i.setCustomValidity(""); return; } location.hash = "#/sala/" + c; };
  const lista = (L, t) => L.length ? `<section class="painel pf-s"><h2>${t}</h2><ul class="of-g">${L.map(s => `<li><span><b>${esc(s.nome)}</b><small>${s.criada_em}, ${pl(+s.perguntas, "pergunta", "perguntas")}${s.participantes === undefined ? "" : `, ${pl(+s.participantes, "participante", "participantes")}`}. ${s.estado === "aberta" ? "Aberta" : "Encerrada"}</small></span><a class="btn peq" href="#/sala/${s.codigo}" aria-label="${s.estado === "aberta" ? "Voltar para" : "Ver o resultado de"} ${esc(s.nome)}">${s.estado === "aberta" ? "Voltar" : "Ver o resultado"}</a></li>`).join("")}</ul></section>` : "";
  sala("minhas").then(D => {
    if (!vivo) return; const op = (L, f) => L.map(f).join(""), ro = R => `<option value="${R.id}">${R.nome}</option>`, R = (n, v, t, d, on) => `<label><input type="radio" name="${n}" value="${v}" ${on ? "checked" : ""}><span><b>${t}</b><small>${d}</small></span></label>`;
    $("#slM", C).innerHTML = (D.professor ? `<section class="painel pf-s"><h2>Abrir uma sala</h2><form id="slN"><div class="pj-op"><label class="campo">Nome da sala<input name="nome" maxlength="80" minlength="3" required autocomplete="off" placeholder="Ex.: Revisão do 2º B"></label>
      <label class="campo">De onde vêm as perguntas<select name="origem"><optgroup label="Roletas do jogo original">${op(Object.values(ROLETAS), ro)}</optgroup><optgroup label="Níveis avançados">${op(NIVEIS, ro)}</optgroup><optgroup label="Roletas temáticas">${op(TEMATICAS, ro)}</optgroup>${P.minhas.length ? `<optgroup label="Suas roletas">${op(P.minhas, ([n, c]) => `<option value="t.${c}">${n}</option>`)}</optgroup>` : ""}${P.provas.length ? `<optgroup label="Suas provas, na ordem">${op(P.provas, ([n, c]) => `<option value="p.${c}">${n}</option>`)}</optgroup>` : ""}</select></label></div>
      <fieldset class="pj-modos"><legend>Como vão responder?</legend>${R("modo", "individual", "Individual", "Cada pessoa no seu aparelho.", true)}${R("modo", "dupla", "Em dupla", "Duas pessoas em um aparelho só.")}${R("modo", "grupos", "Em grupos", "Cada pessoa no seu aparelho, e um baú por grupo.")}</fieldset>
      <div class="pj-op"><label class="campo" id="slG" hidden>Número de grupos<select name="ngrupos">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option ${n === 4 ? "selected" : ""}>${n}</option>`).join("")}</select></label><label class="campo">Turma (se quiser)<select name="turma"><option value="0">Aberta a quem tiver o código</option>${op(D.turmas, t => `<option value="${t.id}">${esc(t.nome)}</option>`)}</select></label></div>
      <p id="slT" hidden><label class="tg"><input type="checkbox" name="so"> Só entra quem está nesta turma</label></p><div id="slX" role="status"></div><p class="linha"><button class="btn pri gr">Abrir a sala</button><a class="btn" href="#/turmas">Suas turmas</a><a class="btn" href="#/professor/roleta">Criar uma roleta</a></p></form>
      <p class="dica">Na sala, a roda só tem divisões com pergunta, porque todos respondem juntos.</p></section>` : `<p class="dica">Você dá aula? Peça o perfil de professor na página <a href="#/turmas">Turmas</a> para abrir salas.</p>`) + lista(D.conduzo, "Salas que você conduz") + lista(D.participei, "Salas de que você participou");
    const F = $("#slN", C); if (!F) return; F.onchange = () => { $("#slG", C).hidden = F.modo.value !== "grupos"; $("#slT", C).hidden = F.turma.value === "0"; };
    F.onsubmit = async e => { e.preventDefault(); const b = $("button", F); b.disabled = true; try { fonte(F.origem.value); const r = await sala("criar", { nome: F.nome.value, origem: F.origem.value, modo: F.modo.value, ngrupos: +F.ngrupos.value, turma_id: +F.turma.value, so_turma: F.so.checked }); location.hash = "#/sala/" + r.codigo; } catch (x) { $("#slX", C).innerHTML = erroP(x.message); b.disabled = false; } };
  }).catch(e => { if (vivo) $("#slM", C).innerHTML = erroP(e.message); });
  return () => { vivo = false; };
}

/* ---------- na sala ---------- */
function naSala(C, ctx, cod){
  let vivo = true, E = null, F = null, v = 0, timer = 0, erros = 0, vista = null, girando = false, cena = null, cap = null, soltar = null, ocupado = false, angulo = 0, parou = "", pedido = 0;
  const feito = new Set(), url = location.origin + location.pathname + "#/sala/" + cod;
  const poe = (s, h) => { const a = $(s, C); if (!a || a._h === h) return false; const f = a.contains(document.activeElement) && document.activeElement.dataset.f; a._h = h; a.innerHTML = h; if (f) { const n = $(`[data-f="${f}"]:not(:disabled)`, a); if (n) n.focus({ preventScroll: true }); } return true; }; // só redesenha o que mudou, sem tirar o foco
  const diz = t => { const r = $("#slR", C); if (r) r.textContent = t; }, aviso = m => { const a = $("#slA", C); if (a) a.innerHTML = m ? erroP(m) : ""; };

  entrar();
  async function entrar(){
    try { await sala("entrar", { codigo: cod, grupo: grupoEscolhido }); } catch (e) { if (vivo) C.innerHTML = `<h1>Sala ao vivo</h1>${erroP(e.message)}<p class="linha"><a class="btn" href="#/sala">Voltar</a>${e.status === 403 ? `<a class="btn" href="#/turmas">Turmas</a>` : ""}</p>`; return; }
    if (!vivo) return;
    C.innerHTML = `<header class="sl-t"><div><h1 id="slNome" tabindex="-1">Sala</h1><p id="slSub"></p></div><p class="linha" id="slAc"></p></header><div class="cap-jogo" id="slCap"></div><div id="slA"></div>
      <div id="slP"></div><div id="slC"></div>
      <section class="roda" id="slRoda" aria-label="Roleta" hidden><p class="roda-t" id="slRt"></p><div class="roda-c" id="slRc"></div><p class="linha roda-b"><button type="button" class="btn gr" id="slSeg" hidden>Continuar</button></p></section>
      <div id="slB"></div><details class="painel sl-n" id="slD" hidden><summary>Participantes e nomes: feche antes de projetar</summary><div id="slL"></div></details><p class="sr" role="status" id="slR"></p>`;
    C.onclick = clique; $("#slSeg", C).onclick = () => soltar && soltar(); if (cap) cap.remover(); cap = capturarPartida($("#slCap", C), olhar, () => "roletas-do-nox-sala"); v = 0; puxar();
  }
  async function puxar(){
    clearTimeout(timer); if (!vivo) return; const meu = ++pedido;
    try { const r = await sala("estado", null, `&codigo=${cod}&v=${v}`); if (!vivo || meu !== pedido) return; if (erros >= 3) aviso(""); erros = 0;
      if (r.mudou) { v = r.v; E = r; await desenhar(); } else if (E && E.sou_host) { E.on = r.on; nomes(); }
    } catch (e) { if (!vivo || meu !== pedido) return; if (e.status === 404) { C.innerHTML = `<h1>Sala ao vivo</h1>${erroP("Esta sala foi apagada por quem a conduz.")}<p><a class="btn" href="#/sala">Voltar</a></p>`; return; } if (!e.status && e.constructor.name !== "ErroApi") console.error(e); if (++erros === 3) aviso(`${e.message} A sala continua tentando sozinha.`); }
    if (vivo && meu === pedido) timer = setTimeout(puxar, document.hidden ? ESPERA * 3 : ESPERA);
  }
  /* envia uma ação e atualiza a tela na hora */
  async function acao(nome, corpo = {}){
    if (ocupado) return false; ocupado = true; aviso(""); try { await sala(nome, { codigo: cod, ...corpo }); ocupado = false; if (vivo) await puxar(); return true; } catch (e) { ocupado = false; if (vivo) { aviso(e.message); puxar(); } return false; }
  }

  async function desenhar(){
    const q = E.perg; if (girando) return;
    $("#slNome", C).textContent = E.nome; document.title = `${E.nome} · Roletas do NOX`;
    if (E.fora) { poe("#slSub", ""); poe("#slAc", ""); ["#slC", "#slB"].forEach(s => poe(s, "")); $("#slRoda", C).hidden = true; poe("#slP", `<div class="painel"><p>${E.retirado ? "Quem conduz a sala retirou você. Converse com essa pessoa." : "Você saiu desta sala. Suas respostas continuam guardadas."}</p><p class="linha">${E.retirado || E.estado !== "aberta" ? "" : `<button type="button" class="btn pri" data-a="voltar">Entrar de novo</button>`}<a class="btn" href="#/sala">Outras salas</a></p></div>`); return; }
    if (!F) try { F = fonte(E.origem); roda(); } catch (e) { F = { tipo: "prova", nome: "", R: null, item: () => null, proxima: () => null, restam: () => 0 }; aviso(`Não foi possível ler a roleta desta sala: ${e.message}`); }
    poe("#slSub", `<span>Código <b class="sl-cod">${E.codigo}</b></span><span>${E.sou_host ? `<b>${pl(E.participantes, E.modo === "dupla" ? "aparelho" : "pessoa", E.modo === "dupla" ? "aparelhos" : "pessoas")}</b> na sala` : `${MODO[E.modo]}${E.eu.grupo ? `: <b>${grupo(E.eu.grupo)}</b>` : ""}`}</span>${E.sou_host ? "" : `<span class="sl-bau">${BAU}<b>${eletrons(E.eu.e)}</b></span>`}`);
    poe("#slAc", `${document.fullscreenEnabled && E.sou_host ? `<button type="button" class="btn peq" data-a="cheia" data-f="cheia">Tela cheia</button>` : ""}${E.sou_host ? `<a class="btn peq" href="#/sala">Suas salas</a>` : E.estado === "aberta" ? `<button type="button" class="btn peq" data-a="sair" data-f="sair">Sair da sala</button>` : `<a class="btn peq" href="#/sala">Outras salas</a>`}`);
    // chegou uma pergunta nova enquanto a pessoa estava na sala: a roda gira para todos
    const nova = q && vista !== null && q.n !== vista; vista = q ? q.n : 0; if (nova && q.setor >= 0 && F.R && q.setor < F.R.setores.length && E.estado === "aberta") { await girar(q.setor); if (!vivo) return; if (E.perg && E.perg.n !== q.n) vista = E.perg.n; }
    if (E.estado !== "aberta") resultado(); else if (E.perg) pergunta(nova); else espera();
    controles(); baus(); nomes();
  }
  function roda(){
    const c = $("#slRc", C); if (!F.R || !c) return; c.innerHTML = roletaSVG(F.R); if (cena) { cena.destruir(); cena = null; }
    if (suporta3D()) import("./cena3d.js").then(({ Cena }) => { const c = $("#slRc", C); if (!vivo || !c || girando) return; c.innerHTML = ""; cena = new Cena(c, { quem: "roda", R: F.R, rotulo: `${F.nome}: roda com ${F.R.setores.length} divisões, todas com pergunta.` }); }).catch(e => { console.error(e); const c = $("#slRc", C); if (c) c.innerHTML = roletaSVG(F.R); });
  }
  async function girar(i){
    const box = $("#slRoda", C), rt = $("#slRt", C), seg = $("#slSeg", C), s = F.R.setores[i]; if (calmo()) { if (cena) cena.girar(i); diz(`A roleta parou em ${s.fala}.`); return; }
    girando = true; poe("#slP", ""); poe("#slC", ""); box.hidden = false; box.className = "roda cheia"; document.body.classList.add("sem-rola"); rt.textContent = "Girando…"; parou = ""; tocar("gira");
    if (cena) await cena.girar(i, () => tocar("tique")); else { const a = 360 / F.R.setores.length, d = $(".disco", box); angulo += 1800 + ((((-i * a) % 360 + 360) % 360) - (angulo % 360) + 360) % 360; await new Promise(f => requestAnimationFrame(f)); d.style.transition = "transform 4s cubic-bezier(.12,.72,.18,1)"; d.style.transform = `rotate(${angulo}deg)`; await new Promise(f => setTimeout(f, 4050)); }
    if (vivo) { parou = `Parou em: ${s.fala}`; rt.innerHTML = `Parou em: <b>${s.fala}</b>`; tocar("carta"); diz(`A roleta parou em ${s.fala}.`); box.classList.add("parou"); seg.hidden = false; seg.focus({ preventScroll: true }); let t; await new Promise(f => { soltar = f; t = setTimeout(f, 1800); }); clearTimeout(t); soltar = null; }
    seg.hidden = true; box.className = "roda"; box.hidden = true; document.body.classList.remove("sem-rola"); girando = false;
  }

  function espera(){
    $("#slRoda", C).hidden = !F.R; if (F.R) $("#slRt", C).textContent = F.nome;
    if (E.sou_host) { if (poe("#slP", `<div class="painel sl-q"><div id="slQ" class="sl-qr"></div><div><h2>Para entrar na sala</h2><ol><li>Aponte a câmera do celular para o quadro, ou abra o Roletas do NOX e toque em <b>Sala ao vivo</b>.</li><li>Entre na conta GEPTEC.</li><li>Digite o código:</li></ol><p class="sl-g">${E.codigo}</p><p class="linha"><button type="button" class="btn" data-a="copiar" data-f="copiar">Copiar o link</button><span role="status" id="slK"></span></p></div></div>`)) import("../../geometriamolecular/vendor/qrcode/qrcode.js").then(({ default: qr }) => { const k = $("#slQ", C); if (!k) return; const x = qr(0, "M"); x.addData(url); x.make(); k.innerHTML = x.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); const s = $("svg", k); s.setAttribute("role", "img"); s.setAttribute("aria-label", `Código QR com o link da sala ${E.codigo}`); }).catch(() => {}); }
    else poe("#slP", `<div class="painel sl-w"><h2>Você está na sala</h2><p>Espere: a primeira pergunta aparece aqui sozinha.${E.modo === "dupla" ? " Combinem a resposta antes de tocar." : ""}</p>${E.ngrupos ? `<div class="linha" role="group" aria-label="Escolha o seu grupo">${E.grupos.map(g => `<button type="button" class="btn sl-gb" data-a="grupo" data-g="${g.g}" data-f="g${g.g}" aria-pressed="${g.g === E.eu.grupo}"><i style="background:${CORES[g.g - 1]}"></i>${grupo(g.g)} <small>(${g.pessoas})</small></button>`).join("")}</div><p class="dica">Dá para trocar de grupo até a sua primeira resposta. O baú do grupo é a média de quem respondeu.</p>` : ""}</div>`);
  }
  const cartao = (x, q) => x.texto ? `<div class="painel en-t sl-en ct-${COR[q.mult]}"><p class="dica">${x.onde}</p>${x.texto}<p class="en-q">${x.q}</p></div>` : `<div class="ct ct-${COR[q.mult]}${x.corpo ? "" : " sl-so"}"><p>${x.q}</p>${x.corpo ? `<div class="fg${/<|^[^\s]{1,14}$/.test(x.corpo) ? "" : " tx"}" aria-hidden="true">${x.corpo}</div><span class="sr">${x.fala}.</span>` : ""}${x.onde ? `<small class="ct-o">${x.onde}</small>` : ""}</div>`;
  function pergunta(nova){
    $("#slRoda", C).hidden = true; const q = E.perg, x = F.item(q.ref), host = E.sou_host, rev = q.fase === "revelada", dist = q.dist, tot = dist ? dist.reduce((a, b) => a + b, 0) : 0, acertou = rev && q.minha === q.certa;
    if (!x) { poe("#slP", `<p class="estado aviso">Esta pergunta é de uma versão mais nova do jogo. Recarregue a página para continuar.</p>`); return; }
    const alt = x.A.map((a, i) => { const n = dist ? dist[i] : 0, cls = `op sl-o${rev && i === q.certa ? " certa" : ""}${rev && i === q.minha && !acertou ? " errada" : ""}`, dentro = `<b>${LETRA[i]})</b> <span>${a}</span>${dist ? `<small>${pl(n, "resposta", "respostas")}</small><i style="width:${pct(n, tot)}%"></i>` : ""}${rev && i === q.certa ? `<span class="sr"> Resposta certa.</span>` : ""}`; return host ? `<li class="${cls}">${dentro}</li>` : `<li><button type="button" class="${cls}" data-a="resp" data-i="${i}" data-f="o${i}" aria-pressed="${q.minha === i}" ${rev ? "disabled" : ""}>${dentro}</button></li>`; }).join("");
    const quem = E.modo === "dupla" ? "Combinem a resposta antes de tocar." : E.modo === "grupos" ? "Converse com o grupo e responda no seu aparelho." : "Faça a conta no seu ritmo: não há tempo marcado.";
    let topo; if (host) topo = rev ? `<h3 class="sl-v">${!tot ? "Ninguém respondeu esta pergunta" : `${pct(q.dist[q.certa], tot)}% da sala acertou`}</h3>` : q.fase === "conversa" ? `<h3 class="sl-v">Hora de conversar: quem marcou diferente explica a sua conta</h3>` : "";
    else topo = rev ? `<h3 class="sl-v ${acertou ? "certo" : "errado"}">${q.minha === null ? "Você não respondeu esta pergunta" : acertou ? `Certo! +${eletrons(10 * q.mult)}` : "Não foi desta vez"}</h3>` : q.fase === "conversa" ? `<p class="estado">A turma já respondeu. Converse com quem marcou diferente. Se mudar de ideia, toque em outra resposta.</p>` : q.minha === null ? `<p>${quem}</p>` : `<p class="estado">Resposta enviada: <b>${LETRA[q.minha]}) ${x.A[q.minha]}</b>. Você pode trocar enquanto o gabarito não aparece.</p>`;
    const mudou = poe("#slP", `<div class="qx sl-p"><div>${cartao(x, q)}</div><div class="painel qx-r"><h2 class="sl-h" tabindex="-1" data-f="h">Pergunta ${q.n} <small>vale ${eletrons(10 * q.mult)}; errar tira 5</small></h2>${topo}<ul class="sl-l">${alt}</ul>${rev ? `<h3>Resolução</h3><ol class="passos">${x.passos.map(p => `<li>${p}</li>`).join("")}</ol>` : `<p class="sl-c"><b id="slN2"></b> <span>de</span> <b id="slN3"></b> ${E.modo === "dupla" ? "duplas" : "pessoas"} já responderam</p>`}</div></div>`);
    if (!rev) { $("#slN2", C).textContent = q.respostas; $("#slN3", C).textContent = E.participantes; }
    if (nova) { $(".sl-h", C).focus({ preventScroll: true }); $("#slP", C).scrollIntoView({ block: "start", behavior: calmo() ? "auto" : "smooth" }); }
    if (mudou && rev && !feito.has(q.n)) { const jaVi = feito.has("f" + q.n); feito.add(q.n); if (host) { if (jaVi) tocar("fim"); } else { if (acertou) anotar(x); if (jaVi && q.minha !== null) { tocar(acertou ? "certa" : "errada"); if (acertou) confete(40); } if (jaVi) diz(`${q.minha === null ? "" : acertou ? "Certo. " : "Não foi desta vez. "}A resposta é ${x.A[q.certa].replace(/<[^>]+>/g, "")}.`); } }
    if (!rev) { if (q.fase === "conversa" && !feito.has("c" + q.n)) { feito.add("c" + q.n); diz("As respostas da turma apareceram, sem o gabarito. Converse e troque a sua se quiser."); } feito.add("f" + q.n); }
  }
  /* o acerto na sala também conta para as perguntas já descobertas e para as conquistas */
  function anotar(x){ if (x.tema === "enem") { const E = ctx.progresso.dados.enem; if (!E.includes(x.id)) { E.push(x.id); ctx.progresso.salvar(); } return; } const c = TODAS.get(x.id), P = ctx.progresso.dados; if (!c) return; const L = DISTINTAS.includes(c.chave) ? P.cartas : P.extras; if (!L.includes(c.chave)) { L.push(c.chave); ctx.progresso.salvar(); } }

  function controles(){
    if (!E.sou_host || E.estado !== "aberta") return poe("#slC", ""); const q = E.perg, livre = !q || q.fase === "revelada", resta = F.restam(E.usadas), b = (a, t, c = "") => `<button type="button" class="btn gr ${c}" data-a="${a}" data-f="${a}">${t}</button>`;
    poe("#slC", `<div class="sl-ct">${livre ? resta ? b("lancar", F.tipo === "prova" ? q ? "Próxima questão" : "Começar a prova" : "Girar a roleta", "pri") : `<p>Todas as perguntas ${F.tipo === "prova" ? "desta prova" : "desta roleta"} já saíram.</p>` : `${q.fase === "aberta" ? b("conversar", "Mostrar as respostas e conversar") : ""}${b("revelar", "Revelar o gabarito", "pri")}`}<button type="button" class="btn" data-a="encerrar" data-f="encerrar">Encerrar a sala</button>${!livre && q.fase === "aberta" ? `<p class="dica">Mostrar as respostas não mostra qual é a certa. A turma conversa e ainda pode trocar.</p>` : ""}</div>`);
  }
  function baus(){ poe("#slB", E.ngrupos && (E.perg || E.estado !== "aberta") ? `<section class="sl-bs"><h2>Baú de cada grupo</h2><ul class="pj-pl">${E.grupos.map(g => `<li ${E.eu && E.eu.grupo === g.g ? 'aria-current="true"' : ""}><i style="background:${CORES[g.g - 1]}"></i>${grupo(g.g)}${BAU}<b>${g.e}<span class="sr"> elétrons</span><span aria-hidden="true"> e⁻</span></b></li>`).join("")}</ul><p class="sl-d">Média de quem respondeu: um grupo maior não leva vantagem.</p></section>` : ""); }
  function nomes(){
    const D = $("#slD", C); if (!D) return; D.hidden = !E.sou_host; if (!E.sou_host) return; const aberta = E.estado === "aberta", on = new Set(E.on);
    poe("#slL", E.lista.length ? `<div class="tab-x" tabindex="0" role="region" aria-label="Participantes"><table class="tab"><thead><tr><th scope="col">Nome</th>${E.ngrupos ? `<th scope="col">Grupo</th>` : ""}${aberta ? `<th scope="col">Agora</th>` : ""}<th scope="col">Acertos</th><th scope="col">Baú</th>${aberta ? `<th scope="col"><span class="sr">Ações</span></th>` : ""}</tr></thead><tbody>${E.lista.map(p => `<tr><th scope="row">${esc(p.nome)}${E.modo === "dupla" ? " e dupla" : ""}</th>${E.ngrupos ? `<td>${grupo(p.grupo)}</td>` : ""}${aberta ? `<td>${!on.has(p.id) ? "Sem sinal" : E.perg && E.perg.fase !== "revelada" ? p.fez ? "Respondeu" : "Pensando" : "Na sala"}</td>` : ""}<td>${p.ac} de ${p.n}</td><td>${p.e}</td>${aberta ? `<td><button type="button" class="btn peq" data-a="remover" data-id="${p.id}" data-f="r${p.id}" aria-label="Retirar ${esc(p.nome)} da sala">Retirar</button></td>` : ""}</tr>`).join("")}</tbody></table></div>` : `<p>Ninguém entrou ainda.</p>`);
  }
  function resultado(){
    $("#slRoda", C).hidden = true; const L = E.resultado, r = L.reduce((s, q) => s + q.respostas, 0), c = L.reduce((s, q) => s + q.certas, 0), a = L.reduce((s, q) => s + q.antes, 0), T = new Map();
    L.forEach(q => { const x = F.item(q.ref); if (x && q.certas < q.respostas * 0.7) T.set(x.tema, (TEMAS.find(t => t[0] === x.tema) || TEMAS[1])); });
    if (poe("#slP", `<section class="painel" id="slF" tabindex="-1"><h2>Resultado da turma</h2>${!L.length ? `<p>A sala terminou sem perguntas respondidas.</p>` : `<p class="pj-res">${pct(c, r)}% de acerto</p><p>${pl(L.length, "pergunta", "perguntas")}, ${pl(r, "resposta", "respostas")}.${a !== c ? ` Antes da conversa, o acerto era de ${pct(a, r)}%.` : ""}</p>${E.eu ? `<p class="estado">Você acertou ${E.eu.ac} de ${E.eu.n} e guardou ${eletrons(E.eu.e)}.</p><p class="linha">${botaoNota()}</p>` : ""}
      <ol class="sl-r">${L.map(q => { const x = F.item(q.ref), p = pct(q.certas, q.respostas); return `<li><details><summary><span>${x ? x.curto || `${x.q} ${x.corpo ? `<b>${x.corpo}</b>` : ""}` : "Pergunta de outra versão"}</span><em>${p}%</em><i aria-hidden="true"><u style="width:${p}%"></u></i></summary><p>${q.certas} de ${q.respostas} acertaram.${q.antes !== q.certas ? ` Antes da conversa, ${q.antes}.` : ""}</p>${x ? `<p>Resposta: <b>${x.A[x.certa]}</b></p><ol class="passos">${x.passos.map(t => `<li>${t}</li>`).join("")}</ol>` : ""}</details></li>`; }).join("")}</ol>
      ${T.size ? `<h3>Para rever com a turma</h3><p class="linha">${[...T.values()].map(t => `<a class="btn" href="#/${t[2]}">${t[1]}</a>`).join("")}</p>` : ""}`}${E.sou_host ? `<p class="linha sl-fim">${L.length ? `<button type="button" class="btn pri" data-a="csv" data-f="csv">Baixar a planilha</button>` : ""}<button type="button" class="btn" data-a="excluir" data-f="excluir">Apagar a sala</button></p><p class="dica">A planilha tem os nomes: guarde com cuidado e não publique. Apagar a sala apaga as respostas de todos.</p>` : ""}</section>`) && true) { ligarNotas($("#slP", C), ctx); if (feito.size) { $("#slF", C).focus({ preventScroll: true }); $("#slNome", C).scrollIntoView({ block: "center" }); tocar("fim"); } }
  }

  async function clique(e){
    const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; const a = b.dataset.a;
    if (a === "resp") { if (+b.dataset.i === E.perg.minha) return; $$(".sl-o", C).forEach(x => x.setAttribute("aria-pressed", String(x === b))); if (await acao("responder", { n: E.perg.n, resposta: +b.dataset.i })) diz("Resposta enviada."); else $$(".sl-o", C).forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.i === (E.perg && E.perg.minha)))); }
    else if (a === "lancar") { const p = F.proxima(E.usadas); if (p) { b.disabled = true; if (!await acao("lancar", { n: (E.perg ? E.perg.n : 0) + 1, ...p })) b.disabled = false; } }
    else if (a === "conversar" || a === "revelar") acao(a);
    else if (a === "encerrar") { if (confirma(b, "Encerrar mesmo?")) acao("encerrar"); }
    else if (a === "remover") { if (confirma(b, "Retirar mesmo?")) acao("remover", { usuario_id: +b.dataset.id }); }
    else if (a === "grupo") { grupoEscolhido = +b.dataset.g; acao("grupo", { grupo: grupoEscolhido }); }
    else if (a === "sair") { if (confirma(b, "Sair mesmo?")) acao("sair"); }
    else if (a === "voltar") { vista = null; entrar(); }
    else if (a === "cheia") document.fullscreenElement ? document.exitFullscreen() : C.requestFullscreen().catch(() => {});
    else if (a === "copiar") { const k = $("#slK", C); try { await navigator.clipboard.writeText(url); k.textContent = "Link copiado."; } catch (x) { k.textContent = url; } }
    else if (a === "excluir") { if (!confirma(b, "Apagar para sempre?")) return; try { await sala("excluir", { codigo: cod }); if (vivo) location.hash = "#/sala"; } catch (x) { aviso(x.message); } }
    else if (a === "csv") try { const D = await sala("relatorio", null, `&codigo=${cod}`), l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([planilha(D, F, grupo)], { type: "text/csv;charset=utf-8" })); l.download = `sala-nox-${cod}.csv`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); } catch (x) { aviso(x.message); }
  }
  /* o que aparece na foto e na gravação (só administrador): nunca os nomes */
  function olhar(){
    if (!E || E.fora || !F) return null; const q = E.perg, x = q && !girando && F.item(q.ref), placar = E.grupos.map(g => `${grupo(g.g)}: ${g.e} e⁻`).join("   "), limpo = t => t.replace(/<[^>]+>/g, "");
    if (E.estado !== "aberta") { const L = E.resultado, r = L.reduce((s, y) => s + y.respostas, 0); return { titulo: "Resultado da turma", placar, fim: [`${pct(L.reduce((s, y) => s + y.certas, 0), r)}% de acerto`, pl(L.length, "pergunta", "perguntas")] }; }
    return { cena, titulo: girando ? parou || "Girando…" : E.nome, placar, carta: x ? { cor: COR[q.mult], pergunta: x.texto ? x.onde : x.q, texto: x.texto ? x.titulo : TODAS.has(x.id) && !x.corpo.includes("<") ? x.corpo : limpo(x.corpo), linhas: q.fase === "revelada" ? [`Resposta: ${limpo(x.A[q.certa])}`, ...x.passos.slice(-3).map(limpo)] : x.A.map((t, i) => `${LETRA[i]}) ${limpo(t)}`) } : null };
  }
  const cheia = () => { const b = $('[data-a="cheia"]', C); if (b) b.textContent = document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia"; }, volta = () => { if (!document.hidden && !girando) puxar(); }, tecla = e => { if (e.key === "Escape" && soltar) soltar(); };
  document.addEventListener("fullscreenchange", cheia); document.addEventListener("visibilitychange", volta); document.addEventListener("keydown", tecla);
  return () => { vivo = false; clearTimeout(timer); if (soltar) soltar(); if (cap) cap.remover(); if (cena) cena.destruir(); C.onclick = null; document.body.classList.remove("sem-rola"); document.removeEventListener("fullscreenchange", cheia); document.removeEventListener("visibilitychange", volta); document.removeEventListener("keydown", tecla); if (document.fullscreenElement) document.exitFullscreen(); };
}
