/* RadioLab 3D · os três modos que faltavam (V10.0): Memória radioativa, Missão cooperativa e Desafio do professor.
   - Memória: pares de cartas (memoria.js), sem relógio obrigatório; errar não tira XP.
   - Missão cooperativa: a série em grupo, cada um no seu aparelho, pela Aula ao Vivo (correção no servidor).
   - Desafio do professor: o professor escolhe modo, nível, série, rodadas, tempo e ajudas; o link leva as regras
     para a turma (pode ir como tarefa da turma). O código do link é conferido campo a campo antes de valer. */
import { $, $$, esc, toast, msgErro, api } from "../../geometriamolecular/js/util.js";
import * as Pm from "./partida.js";
import { gerarMemoria, formaPar, pontosMemoria } from "./memoria.js";

const HIST = "radiolab-historico";
const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } };
const TIPO_ROT = { emissao: "Emissão", conceito: "Conceito", nome: "Nuclídeo", produto: "Decaimento" };

/* ---------- Memória radioativa ---------- */
export function memoria(el, ctx, c, { sair = "#/jogar", titulo = "" } = {}){
  const D = ctx.D, NV = Pm.NIVEIS.find(n => n.id === c.nivel) || Pm.NIVEIS[2], seed = (Date.now() % 100000) + 1;
  const G = gerarMemoria(D, NV.id, seed), S = { abertas: [], feitos: new Set(), erros: 0, tent: 0, fim: false };
  el.innerHTML = `<div class="jogo-cab"><h1>🧠 Memória radioativa${titulo ? ` · ${esc(titulo)}` : ""}</h1><p id="placar" aria-live="polite"></p>
    <div class="linha"><a class="btn" href="${sair}">✕ Sair</a></div></div>
    <section class="mesa" aria-label="Mesa da memória"><h2 class="sr" tabindex="-1" id="memT">Memória radioativa</h2>
    <p class="dica">Vire duas cartas. Se elas significam a mesma coisa (a notação e o nome, a emissão e o que sai do núcleo, o conceito e a definição, ou o decaimento e o produto), o par fica aberto. ${esc(NV.nome)}: ${G.pares.length} pares.</p>
    <ul class="mem-g" role="list">${G.cartas.map((k, i) => `<li><button type="button" class="mem-c" data-i="${i}" aria-label="Carta ${i + 1}, virada para baixo"><span class="mem-v" aria-hidden="true">☢</span><span class="mem-f" hidden><small>${esc(TIPO_ROT[G.pares[k.p].tipo])}</small>${esc(k.t)}</span></button></li>`).join("")}</ul>
    <p id="memMsg" class="mem-msg" role="status"></p><div id="memFim"></div></section>`;
  const bts = $$(".mem-c", el), msg = $("#memMsg", el);
  const placar = () => { $("#placar", el).textContent = `${S.feitos.size} de ${G.pares.length} pares · ${S.tent} tentativa${S.tent === 1 ? "" : "s"}`; };
  const mostra = (i, ab) => { const b = bts[i], k = G.cartas[i]; b.querySelector(".mem-v").hidden = ab; b.querySelector(".mem-f").hidden = !ab; b.classList.toggle("aberta", ab);
    b.setAttribute("aria-label", ab ? `Carta ${i + 1}: ${TIPO_ROT[G.pares[k.p].tipo]}, ${k.t}` : `Carta ${i + 1}, virada para baixo`); };
  const fecharErradas = () => { if (S.abertas.length === 2) { S.abertas.forEach(i => mostra(i, false)); S.abertas = []; } };
  bts.forEach(b => b.onclick = () => {
    if (S.fim) return; const i = +b.dataset.i; if (S.feitos.has(G.cartas[i].p)) return;
    fecharErradas(); if (S.abertas.includes(i)) return; mostra(i, true); S.abertas.push(i);
    if (S.abertas.length < 2) { msg.textContent = `Aberta: ${G.cartas[i].t}. Escolha outra carta.`; return; }
    S.tent++; const [x, y] = S.abertas.map(j => G.cartas[j]);
    if (formaPar(x, y)) { S.feitos.add(x.p); S.abertas.forEach(j => { bts[j].classList.add("feita"); bts[j].setAttribute("aria-disabled", "true"); }); S.abertas = []; msg.textContent = `Par certo: ${G.pares[x.p].a} e ${G.pares[x.p].b}.`; }
    else { S.erros++; msg.textContent = `Não formam par: ${x.t} · ${y.t}. Toque em outra carta para continuar.`; }
    placar(); if (S.feitos.size === G.pares.length) acabar();
  });
  function acabar(){
    S.fim = true; const pts = pontosMemoria(G.pares.length, S.erros);
    const reg = { modo: "memoria", modoNome: "Memória radioativa", nivel: NV.id, nivelNome: NV.nome, total: G.pares.length, acertos: G.pares.length, pontos: pts, quando: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) };
    gravar(HIST, [...ler(HIST, []), reg].slice(-30)); if (ctx.progresso.registrar) ctx.progresso.registrar(reg);
    $("#memFim", el).innerHTML = `<div class="ret ok"><h2 tabindex="-1" id="memFimT">Todos os pares encontrados!</h2><p>${G.pares.length} pares em ${S.tent} tentativas · <b>${pts}</b> pontos.</p>
      <details><summary>Os pares desta partida</summary><ul>${G.pares.map(p => `<li>${esc(p.a)} ↔ ${esc(p.b)}</li>`).join("")}</ul></details>
      <p class="linha"><a class="btn" href="#/jogar/memoria/${Date.now()}">↻ Jogar de novo</a> <a class="btn sec" href="${sair}">Voltar</a></p></div>`;
    $("#memFimT", el).focus();
  }
  placar(); $("#memT", el).focus();
}

/* ---------- Missão cooperativa ---------- */
export function coop(el){
  el.innerHTML = `<div class="cab"><h1>🤝 Missão cooperativa</h1><p>A turma constrói uma série radioativa em grupo, cada pessoa no próprio aparelho. Acontece na Aula ao Vivo: a lousa é do grupo, a caneta passa de mão em mão e o servidor confere se a série chega ao núcleo final.</p></div>
  <div class="pf-grade">
    <section class="painel"><h2>Quem conduz</h2><ol class="pf-lista"><li>Abra uma <a href="#/aovivo">aula ao vivo</a> e mostre o código ou o QR Code.</li><li>Em <b>Pessoas e grupos</b>, forme os grupos (e ligue os papéis, se quiser).</li><li>Lance <b>Construir a série</b> no modo <b>Em grupo</b> e escolha o desafio (por exemplo, do U-238 ao Pb-206).</li><li>Quando os grupos entregarem, toque em <b>Revelar</b>: a correção vem do servidor.</li></ol><p><a class="btn pri" href="#/aovivo">Abrir a Aula ao Vivo</a></p></section>
    <section class="painel"><h2>Quem joga</h2><form id="coF" class="av-f"><label class="campo">Código da aula<input id="coC" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" required></label><button class="btn pri">Entrar</button></form>
      <p class="dica">Com a caneta, você põe as emissões na lousa do grupo; os colegas acompanham e opinam. Quando terminar, passe a caneta.</p></section></div>`;
  $("#coF", el).onsubmit = e => { e.preventDefault(); const c = $("#coC", el).value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 6) return toast("O código tem 6 letras e números.", "info"); location.hash = "#/aovivo/" + c; };
}

/* ---------- Desafio do professor ---------- */
export const BASES = ["serie", "cadeia", "perdida", "emissao", "inicial", "final", "detetive", "meiavida", "memoria"];
const SERIES = ["", "u238", "u235", "th232", "np237"], RODADAS = [5, 10, 15, 20], TEMPOS = [0, 60, 120, 180];
/* o desafio vira um código curto no link: modo.nível.série.rodadas.tempo.ajudas.gabarito.título */
export function codificar(d){
  const t = encodeURIComponent(String(d.titulo || "").slice(0, 60)).replace(/\./g, "%2E");
  return [d.modo, d.nivel, d.sid || "-", d.rodadas, d.tempo, d.dicas ? 1 : 0, d.gabarito ? 1 : 0, t].join(".");
}
export function decodificar(s){
  const p = String(s || "").split("."); if (p.length !== 8) return null;
  const [modo, nivel, sid, rod, tem, di, ga, t] = p; let titulo = "";
  try { titulo = decodeURIComponent(t).slice(0, 60); } catch (e) { return null; }
  const d = { modo, nivel, sid: sid === "-" ? "" : sid, rodadas: +rod, tempo: +tem, dicas: di === "1", gabarito: ga === "1", titulo };
  if (!BASES.includes(d.modo) || !Pm.NIVEIS.some(n => n.id === d.nivel) || !SERIES.includes(d.sid) || !RODADAS.includes(d.rodadas) || !TEMPOS.includes(d.tempo) || !/^[01]$/.test(di) || !/^[01]$/.test(ga) || /[<>]/.test(titulo)) return null;
  return d;
}
const nomeModo = id => (Pm.MODOS.find(m => m.id === id) || {}).nome || id;
const resumo = d => `${nomeModo(d.modo)} · ${(Pm.NIVEIS.find(n => n.id === d.nivel) || {}).nome} · ${d.sid ? { u238: "Urânio-238", u235: "Urânio-235", th232: "Tório-232", np237: "Neptúnio-237" }[d.sid] : "todas as séries"}${d.modo === "memoria" ? "" : ` · ${d.rodadas} rodadas · ${d.tempo ? `${d.tempo / 60} min por rodada` : "sem limite de tempo"}`} · ajudas ${d.dicas ? "ligadas" : "desligadas"}`;

/* a página do desafio: sem código, o editor do professor; com código, as regras e o botão de começar */
export function professor(el, ctx, codigo, jogar){
  if (codigo) {
    const d = decodificar(codigo);
    if (!d) { el.innerHTML = `<p class="vazio">Este link de desafio está incompleto ou foi alterado. Peça um novo a quem o enviou. <a href="#/jogar">Escolher outro modo</a></p>`; return; }
    el.innerHTML = `<div class="cab"><h1>🎯 Desafio do professor</h1>${d.titulo ? `<p class="pf-desafio">${esc(d.titulo)}</p>` : ""}</div>
      <section class="painel"><h2>As regras deste desafio</h2><p>${esc(resumo(d))}.</p><p class="dica">Quem preparou o desafio escolheu estas regras; as suas configurações do jogo continuam guardadas como estavam.</p>
      <p class="linha"><button type="button" class="btn pri" id="pfCo">Começar o desafio</button><a class="btn" href="#/jogar">Voltar</a></p></section>`;
    $("#pfCo", el).onclick = () => jogar(d);
    return;
  }
  const P0 = { modo: "cadeia", nivel: "intermediario", sid: "", rodadas: 5, tempo: 0, dicas: true, gabarito: true, titulo: "" };
  el.innerHTML = `<div class="cab"><h1>🎯 Desafio do professor</h1><p>Escolha as regras e envie o link para a turma. Quem abrir joga com as suas regras, sem mudar as próprias configurações.</p></div>
  <form class="painel cfg" id="pfF"><h2>Regras</h2>
    <label class="campo">Título (aparece para a turma)<input name="titulo" maxlength="60" placeholder="Série do urânio, 2º B"></label>
    <label class="campo">Modo <select name="modo">${BASES.map(m => `<option value="${m}"${m === P0.modo ? " selected" : ""}>${esc(nomeModo(m))}</option>`).join("")}</select></label>
    <label class="campo">Nível <select name="nivel">${Pm.NIVEIS.map(n => `<option value="${n.id}"${n.id === P0.nivel ? " selected" : ""}>${esc(n.nome)}</option>`).join("")}</select></label>
    <label class="campo">Série <select name="sid">${SERIES.map(s => `<option value="${s}">${s ? { u238: "Urânio-238", u235: "Urânio-235", th232: "Tório-232", np237: "Neptúnio-237" }[s] : "Todas as séries"}</option>`).join("")}</select></label>
    <label class="campo">Rodadas <select name="rodadas">${RODADAS.map(n => `<option>${n}</option>`).join("")}</select></label>
    <label class="campo">Tempo por rodada <select name="tempo">${TEMPOS.map(v => `<option value="${v}">${v ? `${v / 60} minuto${v > 60 ? "s" : ""}` : "Sem limite"}</option>`).join("")}</select></label>
    <label class="chk"><input type="checkbox" name="dicas" checked> Ajudas (conceito, conta e exemplo)</label>
    <label class="chk"><input type="checkbox" name="gabarito" checked> Mostrar o gabarito no fim</label>
  </form>
  <section class="painel"><h2>O link do desafio</h2><p id="pfRes" class="dica"></p><p class="pf-link"><input id="pfL" readonly aria-label="Link do desafio"></p>
    <p class="linha"><button type="button" class="btn pri" id="pfCp">Copiar o link</button><button type="button" class="btn" id="pfQr">Mostrar o QR Code</button><a class="btn" id="pfTe">Testar o desafio</a></p>
    <div id="pfQ"></div><div id="pfT"></div></section>`;
  const f = $("#pfF", el);
  const atual = () => { const x = new FormData(f); return { modo: x.get("modo"), nivel: x.get("nivel"), sid: x.get("sid"), rodadas: +x.get("rodadas"), tempo: +x.get("tempo"), dicas: !!x.get("dicas"), gabarito: !!x.get("gabarito"), titulo: String(x.get("titulo") || "").replace(/[<>]/g, "").trim() }; };
  const url = () => location.href.split("#")[0] + "#/jogar/professor/" + codificar(atual());
  const mostrar = () => { $("#pfL", el).value = url(); $("#pfRes", el).textContent = resumo(atual()) + "."; $("#pfTe", el).href = "#/jogar/professor/" + codificar(atual()); $("#pfQ", el).innerHTML = ""; };
  f.addEventListener("input", mostrar); f.addEventListener("change", mostrar); f.addEventListener("submit", e => e.preventDefault()); mostrar();
  $("#pfCp", el).onclick = async () => { try { await navigator.clipboard.writeText(url()); toast("Link copiado.", "ok"); } catch (e) { $("#pfL", el).select(); toast("Selecione e copie o link.", "info"); } };
  $("#pfQr", el).onclick = async () => { try { const q = (await import("../../geometriamolecular/vendor/qrcode/qrcode.js")).default(0, "M"); q.addData(url()); q.make(); $("#pfQ", el).innerHTML = `<figure class="pf-qr">${q.createSvgTag({ cellSize: 5, margin: 10, scalable: true })}<figcaption>Aponte a câmera do celular para abrir o desafio.</figcaption></figure>`; } catch (e) { toast("Não foi possível desenhar o QR Code.", "erro"); } };
  /* mandar como tarefa: só para quem conduz turmas (o servidor confere o papel) */
  api("eu", null, "radiolab-turmas.php").then(r => {
    if (!r || !r.conduzo || !r.conduzo.length) return;
    $("#pfT", el).innerHTML = `<form class="av-f" id="pfTf" style="margin-top:12px"><label class="campo">Enviar como tarefa para a turma<select id="pfTu">${r.conduzo.map(t => `<option value="${t.id}">${esc(t.nome)} (${t.alunos})</option>`).join("")}</select></label><button class="btn">Enviar</button></form>`;
    $("#pfTf", el).onsubmit = async e => { e.preventDefault(); const d = atual();
      try { await api("tarefa_criar", { id: +$("#pfTu", el).value, tipo: "link", ref: url(), titulo: (d.titulo || "Desafio do professor: " + nomeModo(d.modo)).slice(0, 120) }, "radiolab-turmas.php"); toast("Tarefa enviada para a turma.", "ok"); }
      catch (er) { msgErro(er); } };
  }).catch(() => { /* sem login ou sem internet: o link continua valendo */ });
}
