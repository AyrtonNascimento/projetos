/* RadioLab 3D · o jogo das séries radioativas (V2.0). #/jogar abre a escolha do modo e as configurações;
   #/jogar/<modo> joga as rodadas. Toda correção vem de partida.js (regras de A, Z e da base), nunca de IA.
   Foto e gravação da mesa: só o administrador (capdom.js). */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { capturaHTML } from "../../capdom.js?v=2";
import * as Pm from "./partida.js";
import { EMISSOES, ROT } from "./baralho.js";
import { cartaNucleo, cartaEmissao } from "./cartaui.js";
import { PROCESSOS } from "./motor.js";
import { linhas, COR } from "./lab/grafico.js";
import { num } from "./lab/mv.js";
import { memoria, coop, professor, codificar } from "./modos-extra.js";

const CHAVE = "radiolab-config", HIST = "radiolab-historico";
const PADRAO = { nivel: "intermediario", sid: "", rodadas: 5, dicas: true, tempo: 0, gabarito: true, pontos: true, grupos: false, nomes: ["Grupo 1", "Grupo 2"] };
const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado: segue sem guardar */ } };
const config = () => ({ ...PADRAO, ...ler(CHAVE, {}) });
const SERIES_JOGO = [["", "Todas as séries"], ["u238", "Urânio-238"], ["u235", "Urânio-235"], ["th232", "Tório-232"], ["np237", "Neptúnio-237"]];
const nucCarta = (D, id) => cartaNucleo(D, { cod: "", id, cor: D.porId.get(id).estavel ? "#363435" : "#1b3a5a" }, { mini: true });
const emBt = (D, em, extra = "") => `<button type="button" class="ct-bt mao-c${extra}" data-em="${em}" aria-label="Jogar a carta ${esc(EMISSOES[em].nome)}">${cartaEmissao(D, em, { mini: true })}</button>`;

export function montar(el, ctx, [modo, arg]){
  if (!modo) return lobby(el, ctx);
  if (!Pm.JOGAVEIS.includes(modo)) { el.innerHTML = `<p class="vazio">Este modo não existe. <a href="#/jogar">Escolher outro modo</a></p>`; return; }
  if (modo === "memoria") return memoria(el, ctx, config());
  if (modo === "coop") return coop(el);
  if (modo === "professor") {
    let sub = null;
    professor(el, ctx, arg, d => { sub = d.modo === "memoria" ? memoria(el, ctx, { ...config(), ...d }, { sair: "#/jogar/professor/" + arg, titulo: d.titulo }) : partida(el, ctx, d.modo, d); });
    return { desmontar(){ if (sub && sub.desmontar) sub.desmontar(); } };
  }
  return partida(el, ctx, modo);
}

/* ---------- escolha do modo e configurações ---------- */
function lobby(el, ctx){
  const c = config(), h = ler(HIST, []);
  el.innerHTML = `
  <div class="cab"><h1>Jogar: Séries Radioativas</h1><p>Escolha o modo. As configurações abaixo valem para todos. <a href="#/regras">Ler as regras</a></p></div>
  <ul class="modos-g">${Pm.MODOS.map(m => m.v
    ? `<li class="modo-c breve"><span class="modo-i" aria-hidden="true">⏳</span><b>${esc(m.nome)}</b><span>${esc(m.sobre)}</span><small>em desenvolvimento, entra na ${m.v}</small></li>`
    : `<li><a class="modo-c" href="#/jogar/${m.id}"><span class="modo-i" aria-hidden="true">${m.icone}</span><b>${esc(m.nome)}</b><span>${esc(m.sobre)}</span></a></li>`).join("")}</ul>
  <form class="painel cfg" id="cfg"><h2>Configurações</h2>
    <label class="campo">Nível <select name="nivel">${Pm.NIVEIS.map(n => `<option value="${n.id}"${n.v ? " disabled" : ""}${n.id === c.nivel ? " selected" : ""}>${esc(n.nome)}${n.v ? ` (${n.v})` : ""}</option>`).join("")}</select></label>
    <p class="dica" id="nivSobre"></p>
    <label class="campo">Série <select name="sid">${SERIES_JOGO.map(([v, t]) => `<option value="${v}"${v === c.sid ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="campo">Rodadas <select name="rodadas">${[5, 10, 15, 20].map(n => `<option${n === c.rodadas ? " selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="campo">Tempo por rodada <select name="tempo">${[[0, "Sem limite"], [60, "1 minuto"], [120, "2 minutos"], [180, "3 minutos"]].map(([v, t]) => `<option value="${v}"${v === c.tempo ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="chk"><input type="checkbox" name="dicas"${c.dicas ? " checked" : ""}> Ajudas (conceito, conta e exemplo)</label>
    <label class="chk"><input type="checkbox" name="gabarito"${c.gabarito ? " checked" : ""}> Mostrar o gabarito no fim</label>
    <label class="chk"><input type="checkbox" name="pontos"${c.pontos ? " checked" : ""}> Contar pontos</label>
    <fieldset class="campo"><legend>Quem joga</legend>
      <label class="chk"><input type="radio" name="grupos" value="0"${c.grupos ? "" : " checked"}> Individual</label>
      <label class="chk"><input type="radio" name="grupos" value="1"${c.grupos ? " checked" : ""}> Grupos no mesmo aparelho (revezam a cada rodada)</label>
      <div id="nomes"${c.grupos ? "" : " hidden"}>${[0, 1, 2, 3].map(i => `<label class="campo">Grupo ${i + 1} <input name="n${i}" maxlength="24" value="${esc(c.nomes[i] || "")}" placeholder="${i < 2 ? `Grupo ${i + 1}` : "(vazio: não joga)"}"></label>`).join("")}</div>
    </fieldset>
  </form>
  <section class="painel"><h2>Partidas anteriores</h2>${h.length ? `<ul class="hist">${h.slice(-10).reverse().map(r => `<li><b>${esc(r.modoNome)}</b> · ${esc(r.nivelNome)} · ${r.acertos} de ${r.total} certas${r.pontos != null ? ` · ${r.pontos} pontos` : ""} <small>${esc(r.quando)}</small></li>`).join("")}</ul>` : `<p>Nenhuma partida ainda neste aparelho.</p>`}</section>`;
  const f = $("#cfg", el);
  const salvar = () => {
    const d = new FormData(f), nomes = [0, 1, 2, 3].map(i => String(d.get("n" + i) || "").trim());
    const cfg = { nivel: d.get("nivel"), sid: d.get("sid"), rodadas: +d.get("rodadas"), tempo: +d.get("tempo"), dicas: !!d.get("dicas"), gabarito: !!d.get("gabarito"), pontos: !!d.get("pontos"), grupos: d.get("grupos") === "1", nomes };
    gravar(CHAVE, cfg); $("#nomes", el).hidden = !cfg.grupos;
    $("#nivSobre", el).textContent = Pm.NIVEIS.find(n => n.id === cfg.nivel).sobre;
  };
  f.addEventListener("change", salvar); f.addEventListener("submit", e => e.preventDefault()); salvar();
}

/* ---------- a partida ---------- */
function partida(el, ctx, modo, desafio = null){
  const D = ctx.D, c = desafio ? { ...config(), ...desafio, pontos: true } : config(), M = Pm.MODOS.find(m => m.id === modo), NV = Pm.NIVEIS.find(n => n.id === c.nivel) || Pm.NIVEIS[2];
  const jog = c.grupos ? c.nomes.map((n, i) => n || (i < 2 ? `Grupo ${i + 1}` : "")).filter(Boolean) : ["Você"];
  const total = modo === "aprender" ? 1 : c.rodadas, base = (Date.now() % 100000) + 1;
  const S = { i: 0, pts: jog.map(() => 0), rodadas: [], q: null, erros: 0, ajudas: 0, fim: false, relogio: null };
  el.innerHTML = `
  <div class="jogo-cab"><h1>${M.icone} ${esc(M.nome)}</h1><p id="placar" aria-live="polite"></p>
    <div class="linha"><span id="tempo" class="tempo" aria-live="off"></span><a class="btn" href="#/jogar" id="sair">✕ Sair</a></div></div>
  <div class="cap-jogo" id="capJ"></div>
  <section class="mesa" id="mesa" aria-label="Mesa do jogo"></section>`;
  const mesa = $("#mesa", el);
  const cap = capturaHTML($("#capJ", el), () => mesa, { nome: () => `radiolab-${modo}`, marca: "RadioLab 3D · GEPTEC/IFAL" });

  const foco = () => { const h = $("h2", mesa); if (h) { h.tabIndex = -1; h.focus(); } };
  const vez = () => jog[S.i % jog.length];
  function placar(){
    $("#placar", el).innerHTML = `${modo === "aprender" ? "Tutorial" : `Rodada <b>${Math.min(S.i + 1, total)}</b> de ${total}`} · ${esc(NV.nome)}${jog.length > 1 ? ` · Vez de <b>${esc(vez())}</b>` : ""}${c.pontos && modo !== "aprender" ? ` · ${jog.map((n, k) => `${esc(n)}: <b>${S.pts[k]}</b>`).join(" · ")}` : ""}`;
  }
  function relogio(){
    clearInterval(S.relogio); const t = $("#tempo", el);
    if (!c.tempo || modo === "aprender") { t.textContent = ""; return; }
    let resta = c.tempo; t.textContent = `⏱ ${resta}s`;
    S.relogio = setInterval(() => { resta--; t.textContent = `⏱ ${resta}s`; if (resta === 10) t.setAttribute("aria-live", "polite"); if (resta <= 0) { clearInterval(S.relogio); t.setAttribute("aria-live", "off"); fimRodada(false, "O tempo acabou."); } }, 1000);
  }
  const ret = (r, extra = "") => `<div class="ret ${r.certo ? "ok" : "erro"}" role="status"><b>${r.certo ? "✔ Certo" : "✘ Ainda não"}${r.cat ? ` · ${esc(Pm.ERROS[r.cat] || r.cat)}` : ""}</b><p>${esc(r.texto)}</p>${extra}</div>`;
  const tabela = () => NV.id === "iniciante" || modo === "aprender" ? `<table class="delta"><caption>O que cada emissão faz</caption><tr><th>Carta</th><th>ΔA</th><th>ΔZ</th></tr>${Object.values(EMISSOES).map(e => `<tr><td>${e.simbolo} ${esc(e.nome)}</td><td>${e.dA}</td><td>${e.dZ > 0 ? "+" : ""}${e.dZ}</td></tr>`).join("")}</table>` : "";
  const ajudaHTML = () => !c.dicas ? "" : `<div class="ajuda"><button type="button" class="btn" id="ajudaBt"${S.ajudas >= 3 ? " disabled" : ""}>💡 Ajuda (${S.ajudas} de 3)</button><ol id="ajudas">${S.q.ajudas.slice(0, S.ajudas).map((a, k) => `<li><b>${["Conceito", "Conta", "Exemplo"][k]}:</b> ${esc(a)}</li>`).join("")}</ol></div>`;
  const ligarAjuda = () => { const b = $("#ajudaBt", mesa); if (b) b.onclick = () => { if (S.ajudas < 3) { S.ajudas++; $(".ajuda", mesa).outerHTML = ajudaHTML(); ligarAjuda(); $("#ajudaBt", mesa).focus(); } }; };
  const desistir = () => `<button type="button" class="btn sec" id="verResp">Ver a resposta</button>`;
  const ligarDesistir = () => { const b = $("#verResp", mesa); if (b) b.onclick = () => fimRodada(false, "Você pediu a resposta."); };
  const quadro = (a, b, meio = "→") => `<div class="duelo">${a}<span class="seta" aria-hidden="true">${meio}</span>${b}</div>`;

  function nova(){
    S.q = Pm.gerar(D, modo, { nivel: NV.id, sid: c.sid || null, seed: base * 131 + S.i * 7919 }); S.erros = 0; S.ajudas = 0;
    placar(); relogio(); desenhar(); cap.agora();
  }
  function desenhar(){
    const q = S.q, a = D.porId.get(q.de), b = D.porId.get(q.para);
    const cab = `<p class="mesa-serie">${esc(q.serie ? q.serie.nome : "")}</p>`;
    if (modo === "emissao") {
      mesa.innerHTML = `${cab}<h2>Que emissão transformou um núcleo no outro?</h2>${quadro(nucCarta(D, q.de), nucCarta(D, q.para), "→ ? →")}${tabela()}
        <div class="mao" role="group" aria-label="Cartas de emissão">${q.opcoes.map(em => emBt(D, em)).join("")}</div><div id="ret"></div>${ajudaHTML()}${desistir()}`;
      $$(".mao-c", mesa).forEach(bt => bt.onclick = () => responder(Pm.corrigirEmissao(D, q, bt.dataset.em)));
    } else if (modo === "final" || modo === "inicial") {
      const em = Pm.tipoCarta(q.tipo), conhecido = modo === "final" ? q.de : q.para;
      const ver = `<div class="ct-vazio" aria-label="Núcleo a descobrir">?</div>`;
      mesa.innerHTML = `${cab}<h2>${modo === "final" ? "Que núcleo se forma?" : "De que núcleo ele veio?"}</h2>
        <div class="duelo">${modo === "final" ? nucCarta(D, conhecido) : ver}<span class="seta" aria-hidden="true">→</span>${cartaEmissao(D, em, { mini: true })}${q.tipo === "ti" ? `<small class="dica">γ da transição isomérica</small>` : ""}<span class="seta" aria-hidden="true">→</span>${modo === "final" ? ver : nucCarta(D, conhecido)}</div>
        ${tabela()}<form class="resp-nuc" id="fn"><label class="campo">A (massa)<input name="A" inputmode="numeric" required></label><label class="campo">Z (atômico)<input name="Z" inputmode="numeric" required></label><label class="campo">Símbolo<input name="s" maxlength="3" required autocapitalize="characters"></label><button class="btn">Conferir</button></form>
        <div id="ret"></div>${ajudaHTML()}${desistir()}`;
      $("#fn", mesa).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); responder(Pm.corrigirNucleo(D, q, { A: d.get("A"), Z: d.get("Z"), s: d.get("s") })); };
    } else if (modo === "serie") {
      mesa.innerHTML = `${cab}<h2>Quantas emissões levam de um ao outro?</h2>${quadro(nucCarta(D, q.de), nucCarta(D, q.para), "→ … →")}${tabela()}
        <form class="resp-nuc" id="fs"><label class="campo">Partículas α<input name="alfa" inputmode="numeric" required></label><label class="campo">Partículas β⁻<input name="betaMenos" inputmode="numeric" required></label>
        <label class="campo">Radiação γ<select name="gama"><option value="indeterminado">Não dá para saber só com A e Z</option>${[0, 1, 2, 3].map(n => `<option>${n}</option>`).join("")}</select></label><button class="btn">Conferir</button></form>
        <div id="ret"></div>${ajudaHTML()}${desistir()}`;
      $("#fs", mesa).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); responder(Pm.corrigirSerie(D, q, { alfa: d.get("alfa"), betaMenos: d.get("betaMenos"), gama: d.get("gama") })); };
    } else if (modo === "perdida") {
      const fila = q.ids.map((id, k) => (k === q.falta ? `<div class="ct-vazio" aria-label="Carta perdida">?</div>` : nucCarta(D, id)) + (k < q.passos.length ? `<span class="seta" aria-label="${esc(PROCESSOS[q.passos[k]].nome)}">${ROT[q.passos[k]]} →</span>` : "")).join("");
      mesa.innerHTML = `${cab}<h2>Uma carta da cadeia sumiu. Qual é?</h2><div class="fila">${fila}</div>${tabela()}
        <div class="mao" role="group" aria-label="Escolha a carta que falta">${q.opcoes.map(id => `<button type="button" class="ct-bt mao-c" data-id="${id}" aria-label="${esc(D.porId.get(id).nome)}">${nucCarta(D, id)}</button>`).join("")}</div>
        <div id="ret"></div>${ajudaHTML()}${desistir()}`;
      $$(".mao-c", mesa).forEach(bt => bt.onclick = () => responder(Pm.corrigirPerdida(D, q, bt.dataset.id)));
    } else if (modo === "detetive") {
      mesa.innerHTML = `${cab}<h2>Uma destas equações tem um erro científico. Qual?</h2>
        <p class="dica">Confira cada equação: A e carga se conservam? O símbolo combina com o Z? A base registra esse decaimento?</p>${tabela()}
        <ol class="det-lista" role="list">${q.linhas.map((l, i) => `<li><button type="button" class="det-bt mao-c" data-i="${i}"><span class="det-n">${i + 1}</span> ${esc(Pm.linhaDet(l))}</button></li>`).join("")}</ol>
        <div id="ret"></div>${ajudaHTML()}${desistir()}`;
      $$(".det-bt", mesa).forEach(bt => bt.onclick = () => { const r = Pm.corrigirDetetive(D, q, +bt.dataset.i); if (!r.certo) bt.classList.add("det-ok"); responder(r); if (r.certo) bt.classList.add("det-erro"); });
    } else if (modo === "meiavida") {
      mesa.innerHTML = `<h2>${esc(q.enun)}</h2>${q.grafico ? `<div id="mvGraf"></div>` : ""}
        ${q.tabela ? `<div class="tab-rol"><table class="tab">${q.simulado ? `<caption>Dados simulados</caption>` : ""}<thead><tr>${q.tabela.cab.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${q.tabela.lin.map(l => `<tr>${l.map(c => `<td>${esc(String(c))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}
        <div class="ops mv-ops" role="group" aria-label="Alternativas">${q.op.map((o, i) => `<button type="button" class="op mao-c" data-i="${i}">${esc(o)}</button>`).join("")}</div><div id="ret"></div>${ajudaHTML()}${desistir()}`;
      if (q.grafico) linhas($("#mvGraf", mesa), { titulo: q.grafico.titulo, x: { rot: `tempo (${q.grafico.u.nome})` }, y: { rot: "núcleos restantes" }, series: [{ nome: "Núcleos restantes", cor: COR.s1, marcas: true, pts: q.grafico.pts }], linhaY: { y: q.grafico.N0 / 2, rot: "metade" }, fmtY: v => num(v, 0) });
      $$(".mv-ops .op", mesa).forEach(bt => bt.onclick = () => { const r = Pm.corrigirMV(q, +bt.dataset.i); if (!r.certo) { bt.classList.add("errada"); bt.disabled = true; } else bt.classList.add("certa"); responder(r); });
    } else cadeiaMesa();
    ligarAjuda(); ligarDesistir();
  }

  /* cadeia radioativa e tutorial: palpite, cartas uma a uma, conservação, ramificações e comparação com a série */
  function cadeiaMesa(){
    const q = S.q, tut = modo === "aprender"; S.E = { cur: q.de, fim: q.para, feitos: [] }; S.palpite = null;
    mesa.innerHTML = `<p class="mesa-serie">${esc(q.serie.nome)}</p><h2>${tut ? "Vamos montar uma cadeia juntos" : "Monte a cadeia, carta por carta"}</h2>
      ${quadro(nucCarta(D, q.de), nucCarta(D, q.para), "→ … →")}
      ${tut ? `<p class="dica">No tutorial, a carta certa fica destacada e cada passo é explicado. Fora dele, o RadioLab nunca mostra a solução antes da sua tentativa.</p>` : `
      <form class="resp-nuc" id="fp"><p><b>Palpite antes de começar:</b> quantas α e quantas β⁻?</p><label class="campo">α<input name="alfa" inputmode="numeric"></label><label class="campo">β⁻<input name="betaMenos" inputmode="numeric"></label><button class="btn">Guardar palpite</button><button type="button" class="btn sec" id="semP">Pular</button></form>`}
      ${tabela()}<div id="jogo" ${tut ? "" : "hidden"}><ol class="trilha" id="trilha" aria-label="A cadeia que você montou"></ol>
      <p class="agora" id="agora" aria-live="polite"></p><div class="mao" role="group" aria-label="Cartas de emissão">${["alfa", "betaMenos", "gama"].map(em => emBt(D, em)).join("")}</div></div>
      <div id="ret"></div>${ajudaHTML()}${tut ? "" : desistir()}`;
    const comecar = () => { const f = $("#fp", mesa); if (f) f.remove(); $("#jogo", mesa).hidden = false; vezCadeia(); $(".mao-c", mesa).focus(); };
    if (!tut) {
      $("#fp", mesa).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); S.palpite = { alfa: d.get("alfa"), betaMenos: d.get("betaMenos") }; comecar(); };
      $("#semP", mesa).onclick = comecar;
    } else vezCadeia();
    $$(".mao-c", mesa).forEach(bt => bt.onclick = () => jogarCarta(bt.dataset.em));
  }
  function vezCadeia(){
    const cur = D.porId.get(S.E.cur), tut = modo === "aprender";
    $("#trilha", mesa).innerHTML = [`<li>${nucCarta(D, S.q.de)}</li>`, ...S.E.feitos.map(p => `<li class="entra"><span class="seta">${ROT[p.tipo]} →</span>${nucCarta(D, p.para)}</li>`)].join("");
    $("#agora", mesa).innerHTML = `Núcleo da vez: <b>${esc(cur.nome)}</b> (A ${cur.A}, Z ${cur.Z}). Qual carta ele joga?`;
    if (tut && S.E.feitos.length < S.q.passos.length) { const k = S.E.feitos.length, certa = Pm.tipoCarta(S.q.passos[k]); $$(".mao-c", mesa).forEach(b => b.classList.toggle("destaque", b.dataset.em === certa));
      $("#agora", mesa).innerHTML += ` <span class="dica">Passo ${k + 1}: o ${esc(cur.nome)} decai por ${esc(PROCESSOS[S.q.passos[k]].nome)}. Toque na carta destacada.</span>`; }
  }
  function jogarCarta(em){
    if (S.fim) return;
    const r = Pm.jogarCarta(D, S.E, em);
    if (!r.ok) { S.erros++; $("#ret", mesa).innerHTML = ret({ certo: false, cat: r.cat, texto: r.texto }); return; }
    S.E.feitos.push(r.passo); S.E.cur = r.passo.para;
    $("#ret", mesa).innerHTML = `<div class="ret ok" role="status"><b>✔ ${esc(PROCESSOS[r.passo.tipo].nome)}</b><p>${esc(r.texto)}</p></div>`;
    if (S.E.cur === S.E.fim) return fimCadeia(); vezCadeia();
  }
  function fimCadeia(){
    const q = S.q, k = Pm.conservacao(D, q.de, S.E.feitos), ids = [q.de, ...S.E.feitos.map(p => p.para)], igual = ids.join() === q.ids.join();
    const ramos = S.E.feitos.filter(p => (D.porId.get(p.de).modos || []).filter(m => m.produto).length > 1);
    let palp = "";
    if (S.palpite && S.palpite.alfa !== "") { const ok = +S.palpite.alfa === k.alfa && +S.palpite.betaMenos === k.betaMenos; palp = `<p><b>Seu palpite:</b> ${esc(S.palpite.alfa)} α e ${esc(S.palpite.betaMenos)} β⁻. ${ok ? "Acertou! ✔" : `A cadeia usou ${k.alfa} α e ${k.betaMenos} β⁻.`}</p>`; }
    vezCadeia(); $(".mao", mesa).hidden = true; $("#agora", mesa).textContent = "A cadeia chegou ao fim.";
    fimRodada(true, `Você montou a cadeia com ${k.alfa} α e ${k.betaMenos} β⁻${k.gama ? ` e ${k.gama} γ da transição isomérica` : ""}.`, `${palp}
      <p><b>Conservação:</b> ${esc(k.texto)} ${k.ok ? "✔" : "✘"}</p>
      ${ramos.length ? `<p><b>Ramificações:</b> ${ramos.map(p => `o ${esc(D.porId.get(p.de).nome)} também decai por outro caminho; você seguiu o de ${String(p.pct).replace(".", ",")} %`).join("; ")}.</p>` : ""}
      <p><b>Série conhecida (caminho mais provável):</b> ${q.ids.map(id => esc(Pm.nota(D.porId.get(id)))).join(" → ")}. ${igual ? "A sua cadeia é igual a ela." : "A sua cadeia seguiu outro caminho documentado."}</p>`);
  }

  function responder(r){
    if (S.fim) return;
    if (r.certo) return fimRodada(true, r.texto);
    S.erros++; $("#ret", mesa).innerHTML = ret(r);
  }
  function fimRodada(certo, texto, extra = ""){
    if (S.fim) return; S.fim = true; clearInterval(S.relogio);
    const p = certo && c.pontos ? Pm.pontos(modo, S.erros, S.ajudas) : 0, quem = S.i % jog.length;
    S.pts[quem] += p;
    S.rodadas.push({ certo, erros: S.erros, ajudas: S.ajudas, pontos: p, quem, gab: Pm.gabarito(D, S.q) });
    $$(".mao-c, #fn button, #fs button, #ajudaBt, #verResp", mesa).forEach(b => { b.disabled = true; });
    const ultimo = S.i + 1 >= total;
    $("#ret", mesa).innerHTML = ret({ certo, cat: null, texto }, `${extra}${!certo ? `<p><b>Resposta:</b> ${esc(Pm.gabarito(D, S.q))}</p>` : ""}
      ${c.pontos && modo !== "aprender" ? `<p>${certo ? `+${p} pontos` : "Sem pontos nesta rodada"}${S.erros ? ` · ${S.erros} erro${S.erros > 1 ? "s" : ""}` : ""}${S.ajudas ? ` · ${S.ajudas} ajuda${S.ajudas > 1 ? "s" : ""}` : ""}.</p>` : ""}
      <p class="linha"><button type="button" class="btn" id="prox">${ultimo ? "Ver o resultado" : "Próxima rodada ▶"}</button> <a class="btn sec" href="#/nuclideo/${S.q.de}">🧊 Ver ${esc(D.porId.get(S.q.de).nome)} em 3D</a></p>`);
    placar(); $("#prox", mesa).onclick = () => { if (ultimo) return resultado(); S.i++; S.fim = false; nova(); foco(); };
    $("#prox", mesa).focus(); cap.agora();
  }
  function resultado(){
    const ac = S.rodadas.filter(r => r.certo).length, sug = modo === "aprender" ? null : Pm.sugerirNivel(S.rodadas, NV.id);
    const reg = { modo, modoNome: M.nome, nivel: NV.id, nivelNome: NV.nome, total, acertos: ac, pontos: c.pontos && modo !== "aprender" ? S.pts.reduce((s, x) => s + x, 0) : null, quando: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) };
    gravar(HIST, [...ler(HIST, []), reg].slice(-30)); if (ctx.progresso.registrar) ctx.progresso.registrar(reg);
    const ord = jog.map((n, k) => [n, S.pts[k]]).sort((a, b) => b[1] - a[1]);
    mesa.innerHTML = `<h2 tabindex="-1">${modo === "aprender" ? "Tutorial concluído!" : "Fim da partida"}</h2>
      <p>${ac} de ${total} rodada${total > 1 ? "s" : ""} certa${ac === 1 ? "" : "s"}.${c.pontos && modo !== "aprender" ? ` ${jog.length > 1 ? `Placar: ${ord.map(([n, p]) => `${esc(n)} ${p}`).join(" · ")}.` : `Você fez <b>${S.pts[0]}</b> pontos.`}` : ""}</p>
      ${sug && !desafio ? `<div class="ret ok"><b>Sugestão:</b> ${esc(sug.por)} Que tal o nível <b>${esc(Pm.NIVEIS.find(n => n.id === sug.para).nome)}</b>? <button type="button" class="btn" id="mudaN">Mudar para ${esc(Pm.NIVEIS.find(n => n.id === sug.para).nome)}</button></div>` : ""}
      ${c.gabarito && modo !== "aprender" ? `<details class="painel"><summary>Gabarito das rodadas</summary><ol>${S.rodadas.map(r => `<li>${r.certo ? "✔" : "✘"} ${esc(r.gab)}</li>`).join("")}</ol></details>` : ""}
      <p class="linha"><a class="btn" href="${desafio ? `#/jogar/professor/${codificar(desafio)}` : `#/jogar/${modo}/${Date.now()}`}">↻ Jogar de novo</a> <a class="btn sec" href="#/jogar">Outro modo</a> ${modo === "aprender" ? `<a class="btn" href="#/jogar/cadeia">Agora sozinho: Cadeia radioativa ▶</a>` : ""}</p>`;
    const mn = $("#mudaN", mesa); if (mn) mn.onclick = () => { gravar(CHAVE, { ...config(), nivel: sug.para }); mn.textContent = "Nível trocado ✔"; mn.disabled = true; };
    foco(); $("#placar", el).textContent = "Partida encerrada"; cap.agora();
  }
  nova();
  return { desmontar(){ clearInterval(S.relogio); cap.remover(); } };
}
