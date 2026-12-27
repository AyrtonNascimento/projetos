/* =========================================================
   RoletasLab 3D · Roletas (Etapa 2)
   #/roletas            → jogar (1ª, 2ª ou 3ª etapa do Capítulo 13)
   #/roletas/desafios   → os 8 desafios do construtor
   #/roletas/livre      → as quatro roletas soltas, para a turma girar
   #/roletas/imprimir   → folha das quatro rodas com 15 cm, para MDF ou papelão
   A correção vem do motor do OrganiLab 3D (estrutura.js + nomenclatura.js, IUPAC 2013).
   ========================================================= */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { ROLETAS, criarRoleta, discoSVG, som } from "./roletas/roleta.js";
import * as R from "./roletas/rodada.js";
import * as Q from "./roletas/quimica.js";
import { estruturaSVG } from "./roletas/desenho.js";
import { suporta3D } from "./molecula.js";

const ETAPAS = {
  1: { t: "1ª etapa", d: "Roletas 01 e 02: monte a cadeia, complete as valências e dê o nome." },
  2: { t: "2ª etapa", d: "Roletas 01, 02 e 03: prenda os radicais e ache a cadeia principal, que pode mudar." },
  3: { t: "3ª etapa", d: "Roletas 01, 02 e 04: entra o grupo nitrogenado. O carbono do –C≡N e do –CONH₂ conta!" }
};

/* os 8 desafios do prompt do Capítulo 13. ok(av) diz se a montagem cumpre o objetivo */
export const DESAFIOS = [
  { id: "r1", t: "Prefixo + infixo válido", d: "A roleta deu 4 carbonos e “en”. Monte um buteno, complete as valências e dê o nome.", etapa: 1, comb: { n: 4, lig: "en" }, ok: av => av.correta },
  { id: "r2", t: "Detectar impossibilidade", d: "A roleta deu 1 carbono e “in”. Dá para montar essa molécula?", pergunta: {
      texto: "1 carbono com ligação tripla (“metino”):", opcoes: ["Existe: é o metino, HC≡", "Não existe: uma ligação tripla precisa de dois carbonos", "Existe, mas só como gás", "Existe se o carbono tiver 5 ligações"],
      certa: "Não existe: uma ligação tripla precisa de dois carbonos", exp: "Uma ligação dupla ou tripla liga <b>dois</b> átomos. Com um carbono só não há com quem fazer a tripla: no jogo, gira-se a roleta 02 de novo." } },
  { id: "r3", t: "Cadeia mais longa × ramificação", d: "Hexano com um metil e um propil. Prenda os radicais de modo que a cadeia principal fique <b>maior</b> que 6 carbonos.", etapa: 2, comb: { n: 6, lig: "an", tams: [1, 3] }, ok: av => av.correta && av.certo.nPrincipal > 6, nao: "Desta vez a cadeia principal continuou com 6 carbonos. Prenda o propil mais perto do meio e conte de novo." },
  { id: "r4", t: "Ordem alfabética dos radicais", d: "Pentano com um metil e um etil. O nome final deve ter os <b>dois</b> radicais, em ordem alfabética.", etapa: 2, comb: { n: 5, lig: "an", tams: [1, 2] }, ok: av => av.correta && /etil/.test(av.certo.nome.replace(/metil/g, "")) && /metil/.test(av.certo.nome), nao: "O etil virou parte da cadeia principal. Prenda-o no carbono do meio para ele continuar radical." },
  { id: "r5", t: "Amina primária × secundária", d: "Duas aminas com 3 carbonos. Qual delas é secundária?", pergunta: {
      texto: "Qual é a amina secundária?", opcoes: ["CH₃–CH₂–CH₂–NH₂ (propan-1-amina)", "CH₃–CH₂–NH–CH₃ (N-metiletanamina)"],
      certa: "CH₃–CH₂–NH–CH₃ (N-metiletanamina)", exp: "Conte os carbonos presos ao <b>nitrogênio</b>: um só = amina primária (–NH₂); dois = secundária (–NH–); três = terciária. Na N-metiletanamina o N prende o etil e o metil. O jogo do capítulo usa só aminas primárias." } },
  { id: "r6", t: "Carbonila da amida na contagem", d: "3 carbonos, “an” e amida. Monte e responda: quantos carbonos tem a cadeia principal?", etapa: 3, comb: { n: 3, lig: "an", fn: "amida" }, ok: av => av.correta },
  { id: "r7", t: "Carbono da nitrila na cadeia", d: "4 carbonos, “an” e nitrila. O carbono do –C≡N entra na contagem do prefixo?", etapa: 3, comb: { n: 4, lig: "an", fn: "nitrila" }, ok: av => av.correta },
  { id: "r8", t: "Nitrocomposto ramificado", d: "Pentano com um metil e o grupo –NO₂. Monte um nitrocomposto que tenha o metil como radical.", etapa: 3, comb: { n: 5, lig: "an", tams: [1], fn: "nitro" }, ok: av => av.correta && /metil/.test(av.certo.nome) && /nitro/.test(av.certo.nome), nao: "O nome precisa ter “metil” e “nitro”. Prenda o metil num carbono do meio." }
];

const tirarTags = t => String(t).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");

export async function montar(el, ctx, params){
  const P = ctx.progresso.dados, r0 = P.rodadas && typeof P.rodadas === "object" ? P.rodadas : {};
  P.rodadas = { j: +r0.j || 0, c: +r0.c || 0, e: [1, 2, 3].includes(+r0.e) ? +r0.e : 1, m: r0.m && typeof r0.m === "object" ? r0.m : {} };
  const aba = ["desafios", "livre", "imprimir"].includes(params[0]) ? params[0] : "jogar";
  const anunciar = t => { const a = $("#rlAnuncio"); if (a) { a.textContent = ""; setTimeout(() => { a.textContent = tirarTags(t); }, 30); } };
  const cb = { dizer: t => { if (ctx.mediador) ctx.mediador.dizer(tirarTags(t)); } };
  let visor = null, cap = null;
  const limpar3D = () => { if (cap) cap.remover(); if (visor) visor.destruir(); cap = visor = null; };

  el.innerHTML = `<div class="cab"><h1>Roletas</h1><p>As quatro roletas do Capítulo 13: sorteie, monte a molécula e dê o nome. O jogo confere tudo pela IUPAC 2013.</p></div>
    <nav class="seg rl-abas" aria-label="Partes das roletas">${[["jogar", "🎯 Jogar", ""], ["desafios", "🏅 Desafios", "/desafios"], ["livre", "🎡 Roleta livre", "/livre"], ["imprimir", "🖨️ Imprimir as rodas", "/imprimir"]].map(([id, t, h]) => `<a href="#/roletas${h}" ${id === aba ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
    <p class="sr" id="rlAnuncio" aria-live="polite"></p>
    <div class="rlj" id="rlCorpo"></div>`;
  const corpo = $("#rlCorpo");

  /* mostra a molécula montada em 3D, com RA e RV */
  async function ver3D(box, av){
    if (!suporta3D()) { box.innerHTML = `<p class="aviso">Este navegador não mostra 3D. A estrutura acima é a mesma.</p>`; box.hidden = false; return; }
    box.hidden = false; box.innerHTML = `<p>Montando o 3D…</p>`;
    try {
      const [q3, mv, E] = await Promise.all([import("../../organica/js/quim3d.js"), import("./visor.js"), import("../../organica/js/estrutura.js")]);
      const OCL = await q3.carregarOCL(), m = av.certo.m, d3 = q3.gerar3D(OCL, q3.paraOCL(OCL, m).M);
      const mol = { ...d3, id: "minha", nome: av.certo.nome, iupac: av.certo.nome, formula: E.formula(m), cadeia: E.cadeia(m) }; mol.funcoes = E.funcoes(mol);
      ctx.minha = { id: "minha", nome: av.certo.nome, iupac: av.certo.nome, formula: mol.formula, funcoes: [...new Set(mol.funcoes.map(f => f.f).filter(Boolean))], cadeia: mol.cadeia, usos: "", d3, _3d: mol };
      limpar3D();
      box.innerHTML = `<div class="palco rl-palco"><div class="visor"></div></div><p class="dica">Arraste para girar; use dois dedos para aproximar. ${esc(mv.descricao(mol))}</p>
        <div class="linha"><a class="btn" href="#/ra/minha">📷 Ver em Realidade Aumentada</a><a class="btn" href="#/rv/minha">🥽 Ver em Realidade Virtual</a></div>`;
      visor = new mv.Visor($(".visor", box)); visor.mostrar(mol); visor.enquadrar();
      cap = mv.capturarVisor($(".palco", box), visor, () => `roletaslab-${av.certo.nome}-3d`);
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
      <div class="linha"><button type="button" class="btn" data-som aria-pressed="${som.ligado}">${som.ligado ? "🔊 Som ligado" : "🔇 Som desligado"}</button></div>
      <section class="painel rl-sorteio"><h2>Sorteio</h2><div class="rl-s"></div></section><div class="rl-ct"></div>`;
    $$("[data-et]", corpo).forEach(b => b.onclick = () => jogar(+b.dataset.et));
    $("[data-som]", corpo).onclick = e => { som.alternar(); e.currentTarget.setAttribute("aria-pressed", String(som.ligado)); e.currentTarget.textContent = som.ligado ? "🔊 Som ligado" : "🔇 Som desligado"; };
    R.sorteio($(".rl-s", corpo), { etapa, cb, anunciar, aoFim: comb => {
      let contada = false;
      painelConstrucao($(".rl-ct", corpo), comb, etapa, (av, res) => {
        if (!contada) { contada = true; P.rodadas.j++; if (av.correta) P.rodadas.c++; }
        P.rodadas.m[etapa] = Math.max(+P.rodadas.m[etapa] || 0, av.pontos); ctx.progresso.salvar(); if (av.correta) document.dispatchEvent(new Event("qo:xp"));
        res.insertAdjacentHTML("beforeend", `<div class="linha"><button type="button" class="btn pri" data-nova>🎯 Nova rodada</button></div>`);
        $("[data-nova]", res).onclick = () => jogar(etapa);
      });
      $(".rl-ct", corpo).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    } });
  }

  /* ---------- DESAFIOS ---------- */
  function desafios(abrir){
    limpar3D();
    const feitos = new Set(P.desafios);
    corpo.innerHTML = `<p class="dica">Oito situações que mais confundem na hora de nomear. Cada desafio concluído vale 20 XP. <b>${DESAFIOS.filter(d => feitos.has(d.id)).length} de 8</b> concluídos.</p>
      <ol class="rl-des">${DESAFIOS.map((d, i) => `<li><button type="button" class="rl-d${feitos.has(d.id) ? " feito" : ""}" data-d="${d.id}" aria-expanded="${abrir === d.id}"><span class="rl-dn" aria-hidden="true">${feitos.has(d.id) ? "✓" : i + 1}</span><span><b>${esc(d.t)}</b><small>${feitos.has(d.id) ? "Concluído" : d.pergunta ? "Pergunta" : `Construção · ${ETAPAS[d.etapa].t}`}</small></span></button></li>`).join("")}</ol>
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
      cb.dizer("Pense antes de responder: conte as ligações de cada átomo.");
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

  /* ---------- ROLETA LIVRE ---------- */
  function livre(){
    corpo.innerHTML = `<p class="dica">As quatro roletas soltas, para girar com a turma no projetor. Elas não conferem nada: use-as junto com as rodas de MDF ou papelão.</p>
      <div class="rodas rl-livre"></div>`;
    const lugar = $(".rl-livre", corpo);
    [ROLETAS.prefixos, ROLETAS.infixos, ROLETAS.ramos, ROLETAS.funcao].forEach(Rr => { const d = document.createElement("div"); lugar.appendChild(d); criarRoleta(d, Rr, { anunciar, ler: anunciar }); });
    cb.dizer("Gire uma por vez, na ordem do capítulo: 01, 02 e depois 03 ou 04.");
  }

  /* ---------- IMPRIMIR ---------- */
  function imprimir(){
    const rodas = [ROLETAS.prefixos, ROLETAS.infixos, ROLETAS.ramos, ROLETAS.funcao];
    corpo.innerHTML = `<section class="painel rl-imp-txt"><h2>Rodas para imprimir</h2>
      <p>Cada roda sai com <b>15 cm de diâmetro</b>, como no Apêndice do Capítulo 13. Imprima em A4, em tamanho real (100%, sem “ajustar à página”), cole sobre MDF de 3 mm ou papelão e prenda no centro com um parafuso ou percevejo e uma arruela, para girar solta. A seta pode ser um palito colado na base.</p>
      <div class="linha"><button type="button" class="btn pri" data-imp>🖨️ Imprimir</button></div></section>
      <div class="rl-folha">${rodas.map(Rr => `<figure class="rl-roda"><figcaption><b>${esc(Rr.titulo)}</b> · ${esc(Rr.pergunta)}</figcaption><div class="rl-disco">${discoSVG(Rr, 300)}</div></figure>`).join("")}</div>`;
    $("[data-imp]", corpo).onclick = () => print();
    cb.dizer("Confira na prévia de impressão: a escala tem de estar em 100%.");
  }

  ({ jogar: () => jogar(P.rodadas.e), desafios: () => desafios(params[1]), livre, imprimir })[aba]();
  return { desmontar(){ limpar3D(); document.querySelectorAll(".roleta-ov").forEach(o => o.remove()); document.body.classList.remove("roleta-cheia"); } };
}
