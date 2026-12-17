/* Química Orgânica no Mundo Real. #/mundo (temas) · #/mundo/<tema> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { TEMAS } from "./conteudo/mundo.js";
import { UNIDADES } from "./conteudo/indice.js";
import { novoC, montarBlocos, pergunta, des } from "./blocos.js";
import { funcoes } from "./estrutura.js";

export const temaFeito = r => !!(r && r.c !== undefined && (r.t || "").trim().length >= 20);

export async function montar(el, ctx, [id]){
  await ctx.estruturas(); const P = ctx.progresso.dados;
  if (!id) {
    el.innerHTML = `<div class="cab"><h1>Química Orgânica no Mundo Real</h1><p>Treze temas da indústria, do campo e de casa, com exemplos do Brasil. Cada um traz as moléculas envolvidas, um estudo de caso e uma investigação para fazer fora da tela.</p></div>
    <p><b>${TEMAS.filter(t => temaFeito(P.mundo[t.id])).length} de ${TEMAS.length}</b> temas concluídos</p>
    <ul class="invs temas">${TEMAS.map(t => { const r = P.mundo[t.id], m = ctx.est(t.m); return `<li><a href="#/mundo/${t.id}" class="${temaFeito(r) ? "feita" : ""}"><span class="un-d">${des(m, { destaque: funcoes(m.d2).filter(f => f.f), maxEsc: 1.2 })}</span><span class="un-t"><b>${t.t}</b><small>${temaFeito(r) ? "Concluído" : r && r.c !== undefined ? "Falta o registro da investigação" : t.r}</small></span></a></li>`; }).join("")}</ul>
    <p class="dica">Os casos são situações típicas, escritas para o estudo. Não descrevem uma empresa ou uma pessoa real.</p>`;
    return;
  }
  const k = TEMAS.findIndex(t => t.id === id), T = TEMAS[k];
  if (!T) { el.innerHTML = `<p class="vazio">Este tema não existe. <a href="#/mundo">Ver todos os temas</a></p>`; return; }
  document.title = `${T.t} · Mundo Real · OrganiLab 3D`;
  const R = () => P.mundo[id] || (P.mundo[id] = {}), r = P.mundo[id] || {}, salvar = () => ctx.progresso.salvar(), C = novoC(ctx, P.trilha), ant = TEMAS[k - 1], prox = TEMAS[k + 1];
  el.innerHTML = `<div class="un"><p class="un-mod"><a href="#/mundo">Química Orgânica no Mundo Real</a></p><h1>${T.t}</h1><div id="muA"></div>
    <section class="etapa"><h2>As moléculas</h2><div id="muB"></div></section>
    <section class="etapa"><h2>Estudo de caso</h2><h3>${T.caso.t}</h3><p>${T.caso.x}</p><div id="muC" class="questao"></div></section>
    <section class="etapa"><h2>Investigue</h2><h3>${T.inv.t}</h3><ol class="regras">${T.inv.p.map(x => `<li>${x}</li>`).join("")}</ol>
      <label class="campo">Registro: o que você observou e qual foi a sua conclusão?<textarea id="muT" rows="4" maxlength="600">${esc(r.t || "")}</textarea></label><p class="dica" id="muS" role="status">Fica salvo na sua conta. Não escreva dados pessoais.</p></section>
    <p class="dica">Para estudar mais: ${T.u.map(u => `<a href="#/unidade/${u}">${UNIDADES.find(x => x.id === u).t}</a>`).join(", ")}.</p>
    <div class="linha un-fim">${ant ? `<a class="btn" href="#/mundo/${ant.id}">Anterior: ${ant.t}</a>` : `<a class="btn" href="#/mundo">Todos os temas</a>`}${prox ? `<a class="btn pri" href="#/mundo/${prox.id}">Próximo: ${prox.t}</a>` : `<a class="btn pri" href="#/mundo">Todos os temas</a>`}</div></div>`;
  montarBlocos($("#muA"), T.x, C); montarBlocos($("#muB"), [{ b: "cards", l: T.l }, ...(T.b || [])], C);
  const caso = () => pergunta($("#muC"), T.caso.q, C, ok => { R().c = ok ? 1 : 0; salvar(); if (!ok) { $("[data-r]", $("#muC")).insertAdjacentHTML("beforeend", `<button type="button" class="btn peq" data-rf>Responder de novo</button>`); $("[data-rf]", el).onclick = caso; } });
  caso(); if (r.c !== undefined) $("#muC").insertAdjacentHTML("afterbegin", `<p class="q-n">Você já respondeu a este caso${r.c ? " e acertou" : ""}.</p>`);
  let tm = 0; const t = $("#muT"), guarda = () => { clearTimeout(tm); tm = 0; R().t = t.value.slice(0, 600); salvar(); if (t.isConnected) $("#muS").textContent = "Texto salvo."; };
  t.oninput = () => { clearTimeout(tm); tm = setTimeout(guarda, 600); };
  return { desmontar(){ if (tm) guarda(); C.desmontar(); } };
}
