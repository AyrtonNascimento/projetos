/* Oxigenados no Mundo Real. #/mundo (temas) · #/mundo/<tema> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { TEMAS } from "./conteudo/mundo.js";
import { UNIDADES } from "./conteudo/indice.js";
import { temaFeito, PONTOS } from "./xp.js";
import { no, CORES } from "./mapa.js";
import { novoC, montarBlocos, pergunta } from "./blocos.js";


export async function montar(el, ctx, [id]){
  await ctx.estruturas(); const P = ctx.progresso.dados;
  if (!id) {
    el.innerHTML = `<div class="cab"><h1>Oxigenados no Mundo Real</h1><p>${TEMAS.length} temas da cozinha, da farmácia, da usina e de casa, com exemplos do Brasil. Cada um traz as moléculas envolvidas, um estudo de caso e uma investigação para fazer fora da tela. Os ${TEMAS.filter(t => t.rev).length} últimos são de <b>revisão e aprofundamento</b>: giram em torno de outras funções, e o oxigênio aparece ao lado.</p></div>
    <ul class="mapa larga">${TEMAS.map((t, k) => { const r = P.mundo[t.id], ok = temaFeito(r), meio = r && r.c !== undefined; return no(`#/mundo/${t.id}`, ctx.est(t.m), CORES[k % CORES.length], t.t, ok ? 100 : meio ? 50 : 0, ok ? "Concluído" : meio ? "Falta o registro da investigação" : (t.rev ? "Revisão e aprofundamento · " : "") + t.r, `${PONTOS.tema} XP`); }).join("")}</ul>
    <p class="dica">Os casos são situações típicas, escritas para o estudo. Não descrevem uma empresa ou uma pessoa real.</p>`;
    return;
  }
  const k = TEMAS.findIndex(t => t.id === id), T = TEMAS[k];
  if (!T) { el.innerHTML = `<p class="vazio">Este tema não existe. <a href="#/mundo">Ver todos os temas</a></p>`; return; }
  document.title = `${T.t} · Mundo Real · OxigenoDados 3D`;
  const R = () => P.mundo[id] || (P.mundo[id] = {}), r = P.mundo[id] || {}, salvar = () => ctx.progresso.salvar(), C = novoC(ctx, P.trilha), ant = TEMAS[k - 1], prox = TEMAS[k + 1];
  el.innerHTML = `<div class="un unj"><div class="un-h"><div><p class="un-mod"><a href="#/mundo">Oxigenados no Mundo Real</a>${T.rev ? " · Revisão e aprofundamento" : ""}</p><h1>${T.t}</h1></div></div><section class="etapa"><div id="muA"></div></section>
    <section class="etapa"><h2>As moléculas</h2><div id="muB"></div></section>
    <section class="etapa"><h2>Estudo de caso</h2><h3>${T.caso.t}</h3><p>${T.caso.x}</p><div id="muC" class="questao"></div></section>
    <section class="etapa"><h2>Investigue</h2><h3>${T.inv.t}</h3><ol class="regras">${T.inv.p.map(x => `<li>${x}</li>`).join("")}</ol>
      <label class="campo">Registro: o que você observou e qual foi a sua conclusão?<textarea id="muT" rows="4" maxlength="600">${esc(r.t || "")}</textarea></label><p class="dica" id="muS" role="status">Fica salvo na sua conta. Não escreva dados pessoais.</p></section>
    ${T.u.length ? `<p class="dica">Para estudar mais: ${T.u.map(u => `<a href="#/unidade/${u}">${UNIDADES.find(x => x.id === u).t}</a>`).join(", ")}.</p>` : `<p class="dica">Este tema retoma conteúdos de outras aulas. Para aprofundar, veja o OrganiLab 3D.</p>`}
    <div class="linha un-fim">${ant ? `<a class="btn" href="#/mundo/${ant.id}">Anterior: ${ant.t}</a>` : `<a class="btn" href="#/mundo">Todos os temas</a>`}${prox ? `<a class="btn pri" href="#/mundo/${prox.id}">Próximo: ${prox.t}</a>` : `<a class="btn pri" href="#/mundo">Todos os temas</a>`}</div></div>`;
  montarBlocos($("#muA"), T.x, C); montarBlocos($("#muB"), [{ b: "cards", l: T.l }, ...(T.b || [])], C);
  const caso = () => pergunta($("#muC"), T.caso.q, C, ok => { R().c = ok ? 1 : 0; salvar(); if (!ok) { $("[data-r]", $("#muC")).insertAdjacentHTML("beforeend", `<button type="button" class="btn peq" data-rf>Responder de novo</button>`); $("[data-rf]", el).onclick = caso; } });
  caso(); if (r.c !== undefined) $("#muC").insertAdjacentHTML("afterbegin", `<p class="q-n">Você já respondeu a este caso${r.c ? " e acertou" : ""}.</p>`);
  let tm = 0; const t = $("#muT"), guarda = () => { clearTimeout(tm); tm = 0; R().t = t.value.slice(0, 600); salvar(); if (t.isConnected) $("#muS").textContent = "Texto salvo."; };
  t.oninput = () => { clearTimeout(tm); tm = setTimeout(guarda, 600); };
  return { desmontar(){ if (tm) guarda(); C.desmontar(); } };
}
