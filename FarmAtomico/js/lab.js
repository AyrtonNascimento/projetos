/* =========================================================
   Farm Atômico · Laboratório da Aura — aprenda e revise
   Explicação, história, animação interativa com legenda, mídias do jogo original com descrição,
   simulações PhET, materiais do professor (vídeos com legenda/Libras), fixação comentada e fórum.
   ========================================================= */
import { $, $$, esc, rico, api, msgErro, toast, estouro, celebrar, embed, embaralhar, num } from "./util.js";
import { animar } from "./anim.js?v=20261225b";
import { rodar, midiaHTML } from "./jogo.js";

const MAPA3D = { atomismo: "democrito", dalton: "dalton", thomson: "thomson", catodicos: "thomson", rutherford: "rutherford", laminaouro: "rutherford", bohr: "bohr", chama: "bohr", particulas: "chadwick", numeros: "chadwick", isotopos: "chadwick", atual: "quantico" };
let LAB = null;
async function carregar(ctx){
  if (LAB) return LAB;
  const r = await fetch(`dados/laboratorio.json?v=${ctx.V}`);
  if (!r.ok) throw new Error("Não foi possível carregar o conteúdo do laboratório.");
  return LAB = (await r.json()).eixos;
}
function midiasDoEixo(ctx, id, extras){
  const todas = {};
  ctx.D.questoes.forEach(q => { if (q.midia && !q.professor) todas[q.midia.id] = q.midia; });
  const ids = new Set(extras || []);
  ctx.D.questoes.forEach(q => { if (q.midia && !q.professor && q.eixo === id) ids.add(q.midia.id); });
  return [...ids].map(k => todas[k]).filter(Boolean);
}

export async function montar(el, ctx, args){
  await ctx.pronto();
  const lab = await carregar(ctx);
  const id = args[0];
  const eixo = ctx.D.eixos.find(e => e.id === id);
  if (!eixo) return indice(el, ctx);

  const c = lab[id] || {};
  const i = ctx.D.eixos.indexOf(eixo);
  const ant = ctx.D.eixos[i - 1], prox = ctx.D.eixos[i + 1];
  const fix = ctx.banco().filter(q => q.eixo === id);
  const rel = ctx.banco().filter(q => q.eixo !== id && (q.eixos_relacionados || []).includes(id));
  const dom = (ctx.S.dominio || {})[id] || {};
  el.innerHTML = `
    <nav class="dica" aria-label="Caminho"><a href="#/laboratorio">Laboratório da Aura</a> › Eixo ${eixo.n}</nav>
    <header class="lab-cab"><span class="e-ic" aria-hidden="true">${eixo.ic}</span><div><p class="dica" style="margin:0">EIXO ${eixo.n} DE 12</p><h1 style="margin:0">${esc(eixo.nome)}</h1></div></header>
    ${MAPA3D[id] ? `<a class="faixa-3d peq" href="#/jornada/${MAPA3D[id]}"><span class="f3-ic" aria-hidden="true">🧬</span><span><b>Ver em 3D, RA e RV</b><small>Retrato vivo do cientista, modelo 3D, experimento interativo e Química no dia a dia.</small></span><span class="f3-ir" aria-hidden="true">→</span></a>` : ""}
    <div class="grade2" style="margin-top:12px">
      <section class="painel texto-lab" aria-labelledby="lbExp"><h2 id="lbExp">📖 Explicação</h2>${(c.resumo || []).map(p => `<p>${rico(p)}</p>`).join("")}
        ${c.conceitos ? `<h3>Conceitos-chave</h3><div class="conceitos">${c.conceitos.map(k => `<span class="selo aura">${esc(k)}</span>`).join("")}</div>` : ""}
        ${c.equivoco ? `<div class="feed neutro" style="margin-top:12px"><p class="f-tit">⚠️ Cuidado com este equívoco</p><p style="margin:0">${rico(c.equivoco)}</p></div>` : ""}
      </section>
      <section class="painel" aria-labelledby="lbAnim"><h2 id="lbAnim">🎞️ Animação interativa</h2><div id="lbPalco"></div>
        ${c.phet ? `<p class="dica" style="margin-top:10px">🧪 Simulação para explorar: <a href="${esc(c.phet.url)}" target="_blank" rel="noopener">${esc(c.phet.nome)} (PhET, em português)</a> — abre em nova aba.</p>` : ""}</section>
    </div>
    <div class="grade2">
      <section class="painel" aria-labelledby="lbHist"><h2 id="lbHist">🕰️ Linha do tempo</h2><ol class="linha-tempo">${(c.historia || []).map(h => `<li><b>${esc(h.ano)}</b> — ${rico(h.txt)}</li>`).join("")}</ol></section>
      <section class="painel" aria-labelledby="lbMid"><h2 id="lbMid">🖼️ Imagens e animações do jogo</h2><div class="midias-lab">${midiasDoEixo(ctx, id, c.midias).map(midiaHTML).join("") || `<p class="vazio">Sem mídias para este eixo.</p>`}</div></section>
    </div>
    <section class="painel" aria-labelledby="lbMat"><h2 id="lbMat">🎬 Vídeos e materiais do(a) professor(a)</h2><div id="lbMateriais"><p class="dica">Carregando…</p></div></section>
    <section class="painel brilho" aria-labelledby="lbFix"><h2 id="lbFix">✍️ Questões de fixação</h2>
      <p>${fix.length} questões deste eixo${rel.length ? ` e ${rel.length} de outros eixos que também usam este conteúdo` : ""}. Cada resposta vem comentada.
        ${dom.respondidas ? `Seu domínio aqui: <b>${dom.recentes}%</b> nas últimas respostas.` : ""}</p>
      <div id="lbQuiz"><p class="btns"><button type="button" class="btn pri" id="lbIni" ${fix.length + rel.length ? "" : "disabled"}>Começar a fixação</button>
        <a class="btn" href="#/revisao/${id}">🎯 Revisão deste eixo</a> <a class="btn" href="#/forum/${id}">💬 Dúvidas sobre este eixo</a></p></div>
    </section>
    <nav class="btns" aria-label="Outros eixos">${ant ? `<a class="btn" href="#/laboratorio/${ant.id}">← ${ant.ic} ${esc(ant.curto)}</a>` : ""}${prox ? `<a class="btn pri" href="#/laboratorio/${prox.id}">${prox.ic} ${esc(prox.curto)} →</a>` : `<a class="btn pri" href="#/farm">⚡ Testar tudo no Farm</a>`}</nav>`;

  const parar = animar($("#lbPalco", el), c.anim, id);
  let quiz = null;
  $("#lbIni", el).onclick = () => {
    const Q = [...embaralhar(fix), ...embaralhar(rel)].slice(0, 6);
    quiz = rodar($("#lbQuiz", el), ctx, { modo: "lab", eixo: id, titulo: `Fixação: ${eixo.curto}`, questoes: Q, feedback: "imediato",
      denovo: false, voltar: `<a class="btn pri" href="#/laboratorio/${id}">↻ Recomeçar o eixo</a>${prox ? `<a class="btn" href="#/laboratorio/${prox.id}">Próximo eixo →</a>` : ""}` });
    $("#lbQuiz", el).scrollIntoView({ block: "start" });
  };
  ligarZoomLab(el);

  // materiais do professor (vídeos externos com legenda, Libras, links, textos)
  api("materiais", null, "farm.php", `&eixo=${id}`).then(r => {
    const box = $("#lbMateriais", el); if (!box) return;
    box.innerHTML = r.materiais.length ? r.materiais.map(m => {
      const e = m.tipo === "video" && embed(m.url), lib = m.libras_url && embed(m.libras_url);
      return `<article class="post"><h3>${m.tipo === "video" ? "🎬" : m.tipo === "texto" ? "📄" : "🔗"} ${esc(m.titulo)}</h3>
        ${m.legendado ? `<span class="selo ok">CC com legendas</span>` : ""}${m.libras_url ? `<span class="selo aura">🤟 Libras</span>` : ""}
        ${e ? `<div class="video-ext"><iframe src="${esc(e)}" title="${esc(m.titulo)}" loading="lazy" allow="fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe></div><div data-compartilhar data-compacta data-rotulo="Compartilhar o vídeo:" data-url="${esc(m.url)}" data-titulo="${esc(m.titulo)}" data-texto="🎬 ${esc(m.titulo)} (indicado no Farm Atômico · GEPTEC)"></div>` : m.url ? `<p><a href="${esc(m.url)}" target="_blank" rel="noopener">Abrir: ${esc(m.url)}</a></p>` : ""}
        ${m.texto ? `<p class="corpo">${esc(m.texto)}</p>` : ""}
        ${m.libras_url ? (lib ? `<details class="transcricao"><summary>🤟 Ver em Libras</summary><div class="video-ext"><iframe src="${esc(lib)}" title="${esc(m.titulo)} em Libras" loading="lazy" allow="fullscreen"></iframe></div></details>` : `<p><a href="${esc(m.libras_url)}" target="_blank" rel="noopener">🤟 Versão em Libras</a></p>`) : ""}
        <p class="dica">Indicado por ${esc(m.autor)} · ${esc(m.criado_em.split("-").reverse().join("/"))}</p></article>`;
    }).join("") : `<p class="dica">O(a) professor(a) ainda não indicou vídeos para este eixo. ${ctx.ehProfessor() ? `<a href="#/professor/materiais">Cadastrar um vídeo ou material</a> (YouTube e Vimeo aparecem aqui com legendas; dá para indicar a versão em Libras).` : "Enquanto isso, use a animação e as mídias acima."}</p>`;
  }).catch(() => { const b = $("#lbMateriais", el); if (b) b.innerHTML = `<p class="dica">Não foi possível carregar os materiais agora.</p>`; });

  // registra o estudo do eixo (vale +100 de Aura na primeira vez)
  api("visita", { eixo: id }).then(r => {
    if (r.primeira) { toast(`🔬 Primeiro estudo de “${esc(eixo.curto)}”! <b class="aura-txt">+${num(r.aura)} Aura</b>`, "conquista"); if (r.aura) estouro(`+${r.aura} Aura`); }
    if (!ctx.S.visitas.includes(id)) ctx.S.visitas.push(id);
    document.dispatchEvent(new CustomEvent("fa:aura", { detail: { aura: r.aura_total } }));
    celebrar(r);
  }).catch(e => { if (e.status !== 401) console.warn(e); });

  return { desmontar(){ parar(); if (quiz) quiz.desmontar(); } };
}
function ligarZoomLab(el){
  $$("[data-zoom]", el).forEach(img => { img.onclick = () => window.open(img.src, "_blank", "noopener"); });
}

function indice(el, ctx){
  const vis = ctx.S.visitas || [], dom = ctx.S.dominio || {};
  el.innerHTML = `<div class="tit-linha"><h1>🔬 Laboratório da Aura</h1><p class="sub">Aprenda e revise: cada eixo tem explicação, história, animação com legenda, mídias e questões comentadas.</p></div>
    <section class="painel brilho"><div class="perfil-cab"><div style="flex:1;min-width:220px"><b>Seu caminho pelos 12 eixos</b>
      <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="12" aria-valuenow="${vis.length}" aria-label="Eixos estudados"><span style="width:${vis.length / 12 * 100}%"></span></div>
      <p class="dica" style="margin:0">${vis.length}/12 estudados. Cada eixo estudado pela primeira vez vale +100 de Aura. Os 12 liberam a conquista “Explorador do laboratório” e são exigidos para o nível Mestre Supremo.</p></div>
      <img src="midia/sequencia-modelos.svg" alt="Sequência histórica dos modelos atômicos: Dalton (esfera maciça), Thomson (pudim de passas), Rutherford (núcleo e eletrosfera), Bohr (níveis de energia) e modelo atual (nuvem eletrônica)." style="max-width:340px;width:100%;background:#fff;border-radius:10px;padding:4px"></div></section>
    <div class="eixos">${ctx.D.eixos.map(e => { const d = dom[e.id] || {}; const est = vis.includes(e.id);
      return `<a class="eixo-card" href="#/laboratorio/${e.id}"><span class="e-num">EIXO ${e.n}</span>${est ? `<span class="e-est selo ok">✔ estudado</span>` : ""}<span class="e-ic" aria-hidden="true">${e.ic}</span>
        <b>${esc(e.nome)}</b><small class="dica">${d.respondidas ? `Domínio: ${d.recentes}%` : est ? "Estudado; pratique a fixação" : "Ainda não estudado"}</small></a>`; }).join("")}</div>`;
}
