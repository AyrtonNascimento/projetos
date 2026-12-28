/* =========================================================
   OxigenoDados 3D · Dados (Etapa 2)
   #/dados            → jogar (1ª, 2ª ou 3ª etapa do Capítulo 11)
   #/dados/desafios   → os 8 desafios do construtor
   #/dados/livre      → os sete dados soltos, para a turma jogar
   #/dados/imprimir   → as sete planificações para recortar e montar
   A correção vem do motor do OrganiLab 3D (estrutura.js + nomenclatura.js, IUPAC 2013).
   Veio das Roletas do RoletasLab 3D: o que mudou foram os dados e as funções oxigenadas.
   ========================================================= */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { DADOS, ORDEM, criarDado, planificacaoSVG, som, animacao } from "./dados/dado.js";
import * as R from "./dados/rodada.js";
import * as Q from "./dados/quimica.js";
import { prontoDesenho } from "./dados/desenho.js";
import { suporta3D } from "./molecula.js";
import { funcoes } from "./funcoes.js";

const ETAPAS = {
  1: { t: "1ª etapa", d: "Dados 01, 02 ou 03 e 04: monte a cadeia, complete as valências e dê o nome." },
  2: { t: "2ª etapa", d: "A cadeia e o dado 05: prenda os radicais e ache a cadeia principal, que pode mudar." },
  3: { t: "3ª etapa", d: "A cadeia e o dado 01 → 06 ou 07: entra o grupo da função oxigenada." }
};

/* os 8 desafios. ok(av) diz se a montagem cumpre o objetivo */
export const DESAFIOS = [
  { id: "d1", t: "Prefixo + infixo válido", d: "Os dados deram 4 carbonos e “en”. Monte um buteno, complete as valências e dê o nome.", etapa: 1, comb: { n: 4, lig: "en" }, ok: av => av.correta },
  { id: "d2", t: "Detectar impossibilidade", d: "O dado 02 deu 1 carbono e o dado 04 deu “in”. Dá para montar essa molécula?", pergunta: {
      texto: "1 carbono com ligação tripla (“metino”):", opcoes: ["Existe: é o metino, HC≡", "Não existe: uma ligação tripla precisa de dois carbonos", "Existe, mas só como gás", "Existe se o carbono tiver 5 ligações"],
      certa: "Não existe: uma ligação tripla precisa de dois carbonos", exp: "Uma ligação dupla ou tripla liga <b>dois</b> átomos. Com um carbono só não há com quem fazer a tripla: no jogo, joga-se o dado 04 de novo." } },
  { id: "d3", t: "Cadeia mais longa × radical", d: "Hexano com um metil e um propil. Prenda os radicais de modo que a cadeia principal fique <b>maior</b> que 6 carbonos.", etapa: 2, comb: { n: 6, lig: "an", tams: [1, 3] }, ok: av => av.correta && av.certo.nPrincipal > 6, nao: "Prenda o propil num carbono do meio: a cadeia mais longa passa por ele." },
  { id: "d4", t: "Ordem alfabética dos radicais", d: "Pentano com um metil e um etil. O nome final deve ter os <b>dois</b> radicais, em ordem alfabética.", etapa: 2, comb: { n: 5, lig: "an", tams: [1, 2] }, ok: av => av.correta && /etil/.test(av.certo.nome.replace(/metil/g, "")) && /metil/.test(av.certo.nome), nao: "Com o etil no C2, a cadeia principal cresce e ele some do nome. Tente o etil no C3." },
  { id: "d5", t: "Álcool × fenol", d: "Os dois têm –OH. Qual deles é um fenol?", pergunta: {
      texto: "Qual é o fenol?", opcoes: ["C₆H₅–OH: o –OH preso direto ao anel benzênico", "C₆H₅–CH₂–OH: o –OH preso a um carbono fora do anel"],
      certa: "C₆H₅–OH: o –OH preso direto ao anel benzênico", exp: "No <b>fenol</b>, o –OH está preso a um carbono do anel aromático. Se houver um carbono entre o anel e o –OH (como no fenilmetanol, C₆H₅–CH₂–OH), a molécula é um <b>álcool</b>." } },
  { id: "d6", t: "Aldeído × cetona", d: "4 carbonos, “an” e cetona. Ponha o C=O no lugar certo e dê o nome.", etapa: 3, comb: { n: 4, lig: "an", fn: "cetona" }, ok: av => av.correta },
  { id: "d7", t: "O carbono do sal conta", d: "2 carbonos, “an” e sal. Monte o sal e responda: quantos carbonos tem a cadeia principal?", etapa: 3, comb: { n: 2, lig: "an", fn: "sal" }, ok: av => av.correta },
  { id: "d8", t: "Éster: de que lado está o ácido?", d: "3 carbonos e éster. Monte o <b>etanoato de metila</b>: a parte do ácido tem 2 carbonos e o C=O.", etapa: 3, comb: { n: 3, lig: "an", fn: "ester" }, ok: av => av.correta && /^etanoato de metila$/.test(av.certo.nome), nao: "Esse é o metanoato de etila. Troque o lado do C=O: ele fica na parte de 2 carbonos." }
];

/* tela cheia: some tudo o que não é jogo. No iPhone, que não libera a tela cheia do navegador, o jogo ocupa a janela */
let recusou = false;   // quem saiu da tela cheia não volta a ela sem pedir
const cheia = { get ligada() { return document.body.classList.contains("modo-jogo"); },
  entrar() { document.body.classList.add("modo-jogo"); recusou = false; const h = document.documentElement, f = h.requestFullscreen || h.webkitRequestFullscreen; if (f && !document.fullscreenElement) Promise.resolve(f.call(h)).catch(() => {}); pintarBarra(); scrollTo(0, 0); },
  sair() { document.body.classList.remove("modo-jogo"); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); pintarBarra(); } };
function pintarBarra() {
  const b = $("#dxBarra"); if (!b) return; const t = $("[data-cheia]", b), s = $("[data-som]", b), a = $("[data-anim]", b);
  t.textContent = cheia.ligada ? "✕ Sair" : "⛶ Tela cheia"; t.setAttribute("aria-pressed", String(cheia.ligada)); t.setAttribute("aria-label", cheia.ligada ? "Sair da tela cheia" : "Tela cheia");
  s.textContent = som.ligado ? "🔊 Som ligado" : "🔇 Som desligado"; s.setAttribute("aria-pressed", String(som.ligado));
  a.textContent = animacao.ligada ? "🎬 Animação ligada" : "🎬 Animação desligada"; a.setAttribute("aria-pressed", String(animacao.ligada)); a.disabled = animacao.presa; a.title = animacao.presa ? "O botão ♿ está com menos movimento" : "";
}

const tirarTags = t => String(t).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");

/* 3D do que o jogador montou. O motor 3D não conhece o sódio: monta o ânion e põe o Na⁺ ao lado do O⁻ */
function montar3D(q3, OCL, m) {
  const sem = { atomos: m.atomos.filter(a => a.el !== "Na"), ligacoes: m.ligacoes };
  const d3 = q3.gerar3D(OCL, q3.paraOCL(OCL, sem).M);
  if (m.atomos.some(a => a.el === "Na")) {
    const om = sem.atomos.findIndex(a => a.el === "O" && a.q === -1), l = d3.ligacoes.find(x => x.a === om || x.b === om);
    if (om >= 0 && l) {
      const c = l.a === om ? l.b : l.a, po = d3.atomos[om].pos, pc = d3.atomos[c].pos, v = po.map((x, k) => x - pc[k]), L = Math.hypot(...v) || 1;
      d3.atomos.push({ el: "Na", pos: po.map((x, k) => x + v[k] / L * 2.3), q: 1 });
      d3.atomos[om].q = -1;
    }
  }
  return d3;
}

export async function montar(el, ctx, params){
  const P = ctx.progresso.dados, r0 = P.rodadas && typeof P.rodadas === "object" ? P.rodadas : {};
  P.rodadas = { j: +r0.j || 0, c: +r0.c || 0, e: [1, 2, 3].includes(+r0.e) ? +r0.e : 1, m: r0.m && typeof r0.m === "object" ? r0.m : {} };
  const aba = ["desafios", "livre", "imprimir"].includes(params[0]) ? params[0] : "jogar";
  const anunciar = t => { const a = $("#rlAnuncio"); if (a) { a.textContent = ""; setTimeout(() => { a.textContent = tirarTags(t); }, 30); } };
  const cb = { dizer: t => { if (ctx.mediador) ctx.mediador.dizer(tirarTags(t)); } };
  let visor = null, cap = null;
  const limpar3D = () => { if (cap) cap.remover(); if (visor) visor.destruir(); cap = visor = null; };

  el.innerHTML = `<div class="cab"><h1>Dados</h1><p>Os sete dados do Capítulo 11: jogue, monte a molécula e dê o nome. O jogo confere tudo pela IUPAC 2013 e mostra a molécula em 3D.</p></div>
    <nav class="seg rl-abas" aria-label="Partes do jogo">${[["jogar", "🎲 Jogar", ""], ["desafios", "🏅 Desafios", "/desafios"], ["livre", "🎲 Dados soltos", "/livre"], ["imprimir", "🖨️ Planificações", "/imprimir"]].map(([id, t, h]) => `<a href="#/dados${h}"${aba === id ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
    ${aba === "imprimir" ? "" : `<div class="linha dx-barra" id="dxBarra"><button type="button" class="btn" data-cheia></button><button type="button" class="btn" data-som></button><button type="button" class="btn" data-anim></button></div>`}
    <p class="sr" id="rlAnuncio" aria-live="polite"></p>
    <div class="rlj" id="rlCorpo"><p class="dica">Preparando os desenhos…</p></div>`;
  const corpo = $("#rlCorpo");
  if (aba !== "imprimir") {
    $("[data-cheia]", el).onclick = () => { if (cheia.ligada) { recusou = true; cheia.sair(); } else cheia.entrar(); };
    $("[data-som]", el).onclick = () => { som.alternar(); pintarBarra(); }; $("[data-anim]", el).onclick = () => { animacao.alternar(); pintarBarra(); }; pintarBarra();
  }
  const aoJogar = () => { if (!recusou && !cheia.ligada) cheia.entrar(); }, aoMudarTela = () => { if (!document.fullscreenElement && cheia.ligada) { recusou = true; cheia.sair(); } };
  corpo.addEventListener("dado:jogar", aoJogar); document.addEventListener("fullscreenchange", aoMudarTela);
  if (aba === "jogar" || aba === "desafios") await prontoDesenho();

  /* mostra a molécula montada em 3D, com RA e RV */
  async function ver3D(box, av){
    if (!suporta3D()) { box.innerHTML = `<p class="aviso">Este navegador não mostra 3D. A estrutura acima é a mesma.</p>`; box.hidden = false; return; }
    box.hidden = false; box.innerHTML = `<p>Montando o 3D…</p>`;
    try {
      const [q3, mv] = await Promise.all([import("../../organica/js/quim3d.js"), import("./visor.js")]);
      const OCL = await q3.carregarOCL(), m = av.certo.m, d3 = montar3D(q3, OCL, m), fm = Q.formulaDe(m);
      const mol = { ...d3, id: "minha", nome: av.certo.nome, iupac: av.certo.nome, formula: fm.texto, cadeia: "" }; mol.funcoes = funcoes(mol);
      ctx.minha = { id: "minha", nome: av.certo.nome, iupac: av.certo.nome, formula: fm.texto, funcoes: [...new Set(mol.funcoes.map(f => f.f).filter(Boolean))], cadeia: "", usos: "", d3, _3d: mol };
      limpar3D();
      box.innerHTML = `<div class="palco rl-palco"><div class="visor"></div></div><p class="dica">Arraste para girar; use dois dedos para aproximar. ${esc(mv.descricao(mol))}</p>
        <div class="linha"><a class="btn" href="#/ra/minha">📷 Ver em Realidade Aumentada</a><a class="btn" href="#/rv/minha">🥽 Ver em Realidade Virtual</a></div>`;
      visor = new mv.Visor($(".visor", box)); visor.mostrar(mol); visor.enquadrar();
      cap = mv.capturarVisor($(".palco", box), visor, () => `oxigenodados-${av.certo.nome}-3d`);
    } catch (e) { console.error(e); box.innerHTML = `<p class="aviso">Não consegui montar o 3D agora (${esc(e.message)}). A estrutura acima continua valendo.</p>`; }
  }

  /* um painel de construção + Conferir, usado na rodada e nos desafios */
  function painelConstrucao(onde, comb, etapa, aoConferir){
    onde.innerHTML = `<section class="painel rl-cons"><h2>Construa a molécula</h2><p class="rl-comb">${esc(R.resumoComb(comb, etapa))}</p><div class="rl-c"></div>
      <div class="linha"><button type="button" class="btn pri" data-conf>✔ Conferir</button></div><div class="rl-res" aria-live="polite"></div><div class="rl-3d" hidden></div></section>`;
    const c = R.construcao($(".rl-c", onde), comb, { etapa, cb, anunciar });
    $("[data-conf]", onde).onclick = () => {
      const av = R.avaliar(comb, c.resp, etapa), res = $(".rl-res", onde);
      res.innerHTML = R.resultadoHTML(av);
      if (!av.pronta) { cb.dizer(av.falta); return; }
      document.dispatchEvent(new CustomEvent("qo:resposta", { detail: av.correta }));
      cb.dizer(R.falaResultado(av));
      const b = $("[data-ver3d]", res); if (b) b.onclick = () => { b.disabled = true; ver3D($(".rl-3d", onde), av); };
      aoConferir(av, res);
    };
    return c;
  }

  /* ---------- JOGAR ---------- */
  function jogar(etapa){
    limpar3D(); P.rodadas.e = etapa;
    corpo.innerHTML = `<div class="seg rl-etapas" role="group" aria-label="Etapa do jogo">${[1, 2, 3].map(k => `<button type="button" data-et="${k}" aria-pressed="${k === etapa}">${ETAPAS[k].t}</button>`).join("")}</div>
      <p class="dica">${ETAPAS[etapa].d} <span class="rl-placar">Rodadas: <b>${P.rodadas.j}</b> · certas: <b>${P.rodadas.c}</b>${P.rodadas.m[etapa] ? ` · melhor nota nesta etapa: <b>${P.rodadas.m[etapa]}</b>` : ""}</span></p>
      <section class="painel rl-sorteio"><h2>Lance dos dados</h2><div class="rl-s"></div></section><div class="rl-ct"></div>`;
    $$("[data-et]", corpo).forEach(b => b.onclick = () => jogar(+b.dataset.et));
    R.sorteio($(".rl-s", corpo), { etapa, cb, anunciar, aoFim: comb => {
      let contada = false;
      painelConstrucao($(".rl-ct", corpo), comb, etapa, (av, res) => {
        if (!contada) { contada = true; P.rodadas.j++; if (av.correta) P.rodadas.c++; }
        P.rodadas.m[etapa] = Math.max(+P.rodadas.m[etapa] || 0, av.pontos); ctx.progresso.salvar(); if (av.correta) document.dispatchEvent(new Event("qo:xp"));
        res.insertAdjacentHTML("beforeend", `<div class="linha"><button type="button" class="btn pri" data-nova>🎲 Nova rodada</button></div>`);
        $("[data-nova]", res).onclick = () => jogar(etapa);
      });
      $(".rl-ct", corpo).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    } });
  }

  /* ---------- DESAFIOS ---------- */
  function desafios(abrir){
    limpar3D();
    const feitos = new Set(P.desafios);
    corpo.innerHTML = `<p class="dica">Oito situações que mais confundem na hora de montar e nomear. Cada desafio concluído vale 20 XP. <b>${DESAFIOS.filter(d => feitos.has(d.id)).length} de 8</b> concluídos.</p>
      <ol class="rl-des">${DESAFIOS.map((d, i) => `<li><button type="button" class="rl-d${feitos.has(d.id) ? " feito" : ""}" data-d="${d.id}" aria-expanded="${abrir === d.id}"><span class="rl-dn" aria-hidden="true">${feitos.has(d.id) ? "✓" : i + 1}</span><span><b>${esc(d.t)}</b><small>${feitos.has(d.id) ? "Concluído" : d.pergunta ? "Pergunta" : ETAPAS[d.etapa].t}</small></span></button></li>`).join("")}</ol>
      <div class="rl-dp"></div>`;
    $$("[data-d]", corpo).forEach(b => b.onclick = () => desafios(b.dataset.d));
    const d = DESAFIOS.find(x => x.id === abrir); if (!d) return;
    const dp = $(".rl-dp", corpo), concluir = () => {
      if (!P.desafios.includes(d.id)) { ctx.progresso.marcar("desafios", d.id); document.dispatchEvent(new Event("qo:xp")); }
      const li = $(`[data-d="${d.id}"]`, corpo); li.classList.add("feito"); $(".rl-dn", li).textContent = "✓"; $("small", li).textContent = "Concluído";
    };
    dp.innerHTML = `<section class="painel"><h2>${DESAFIOS.indexOf(d) + 1}. ${esc(d.t)}</h2><p>${d.d}</p><div class="rl-dc"></div></section>`;
    const dc = $(".rl-dc", dp);
    if (d.pergunta) {
      cb.dizer("Pense antes de responder: onde está o oxigênio, e a quem ele está preso?");
      R.perguntar(dc, d.pergunta.texto, d.pergunta.opcoes, d.pergunta.certa, d.pergunta.exp).then(r => { if (r.certo) concluir(); else dc.insertAdjacentHTML("beforeend", `<button type="button" class="btn" data-de>Tentar de novo</button>`), $("[data-de]", dc).onclick = () => desafios(d.id); });
    } else {
      const comb = { n: d.comb.n, lig: d.comb.lig, tams: d.comb.tams || [], fn: d.comb.fn || null, acertos: { ramos: (d.comb.tams || []).map(() => true) }, giros: [] };
      painelConstrucao(dc, comb, d.etapa, (av, res) => {
        if (d.ok(av)) { concluir(); res.insertAdjacentHTML("afterbegin", `<p class="aviso ok">🏅 Desafio concluído!</p>`); }
        else if (av.correta && d.nao) res.insertAdjacentHTML("afterbegin", `<p class="aviso">🎯 A molécula está certa, mas o desafio pede outra coisa. ${d.nao}</p>`);
      });
    }
    dp.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  /* ---------- DADOS SOLTOS ---------- */
  function livre(){
    corpo.innerHTML = `<p class="dica">Os sete dados soltos, para jogar com a turma no projetor. Eles não conferem nada: use-os junto com os dados de papel (veja as planificações).</p>
      <div class="rodas dados-mesa rl-livre"></div>`;
    const lugar = $(".rl-livre", corpo);
    ORDEM.forEach(k => { const d = document.createElement("div"); lugar.appendChild(d); criarDado(d, DADOS[k], { anunciar }); });
    cb.dizer("Comece pelo dado 01: ele diz se o próximo é o 02 ou o 03. Na 3ª etapa, ele diz se a função vem do 06 ou do 07.");
  }

  /* ---------- PLANIFICAÇÕES ---------- */
  function imprimir(){
    corpo.innerHTML = `<section class="painel rl-imp-txt"><h2>Planificações para imprimir</h2>
      <p>Cada dado sai com <b>4,5 cm de aresta</b>. Imprima em A4, em tamanho real (100%, sem “ajustar à página”), de preferência em papel 180 g ou mais grosso. Recorte pelo contorno, vinque nas linhas, passe cola nas abas cinzas e feche o cubo. A face preta é a <b>Escolha</b>: quem tirar decide o valor.</p>
      <div class="linha"><button type="button" class="btn pri" data-imp>🖨️ Imprimir</button></div></section>
      <div class="rl-folha dados-folha">${ORDEM.map(k => `<figure class="rl-roda"><figcaption><b>${esc(DADOS[k].titulo)}</b> · ${esc(DADOS[k].nome)}</figcaption><div class="rl-disco">${planificacaoSVG(DADOS[k])}</div></figure>`).join("")}</div>`;
    $("[data-imp]", corpo).onclick = () => print();
    cb.dizer("Confira na prévia de impressão: a escala tem de estar em 100%.");
  }

  ({ jogar: () => jogar(P.rodadas.e), desafios: () => desafios(params[1]), livre, imprimir })[aba]();
  return { desmontar(){ limpar3D(); document.removeEventListener("fullscreenchange", aoMudarTela); document.querySelectorAll(".dado-ov").forEach(o => { if (o.fechar) o.fechar(); o.remove(); }); const ficou = /^#\/dados(\/|$)/.test(location.hash) && !/imprimir/.test(location.hash); if (cheia.ligada && !ficou) cheia.sair(); document.body.classList.remove("dado-cheio"); } };
}
