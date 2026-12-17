/* Mapa das unidades e escolha da trilha. #/aprender · #/aprender/medio · #/aprender/superior (o professor manda o link já com a trilha) */
import { $$ } from "../../geometriamolecular/js/util.js";
import { MODULOS, daTrilha, resumoUnidade, TRILHAS } from "./conteudo/indice.js";
import { funcoes } from "./estrutura.js";
import { svg2D } from "./desenho2d.js";

export async function montar(el, ctx, [tr]){
  await ctx.estruturas(); const P = ctx.progresso.dados;
  if (TRILHAS[tr] && P.trilha !== tr) { P.trilha = tr; ctx.progresso.salvar(); }
  const desenhar = () => {
    const L = daTrilha(P.trilha), R = L.map(u => resumoUnidade(P.unidades[u.id])), conc = R.filter(r => r.feita).length, i = L.findIndex((u, k) => !R[k].feita), seg = L[i];
    el.innerHTML = `<div class="cab"><h1>Aprender</h1><p>Cada unidade parte de uma situação, passa por conceito, modelo 3D, investigação e construção, e termina com questões comentadas.</p></div>
    <div class="trilhas" role="group" aria-label="Trilha de estudo">${Object.entries(TRILHAS).map(([k, t]) => `<button type="button" class="trilha" data-t="${k}" aria-pressed="${P.trilha === k}"><b>${t.nome}</b><small>${t.desc}</small></button>`).join("")}</div>
    <div class="andam"><div><b>${conc} de ${L.length}</b> unidades concluídas<div class="barra" aria-hidden="true"><i style="width:${100 * conc / L.length}%"></i></div></div>${seg ? `<a class="btn pri" href="#/unidade/${seg.id}">${R[i].passos ? "Continuar" : "Começar"}: ${seg.t}</a>` : `<b>Trilha concluída.</b>`}</div>
    ${MODULOS.map(m => { const us = L.filter(u => u.mod === m.id); return !us.length ? "" : `<section class="modulo cat-${m.cat}"><header><h2><span>${m.n}</span>${m.t}</h2><p>${m.d}</p></header><ol>${us.map(u => { const r = resumoUnidade(P.unidades[u.id]), x = ctx.est(u.m); return `<li><a href="#/unidade/${u.id}" class="${r.feita ? "feita" : ""}"><span class="un-d">${svg2D(x.d2, { destaque: funcoes(x.d2).filter(f => f.f && (!u.f || f.f === u.f)), maxEsc: 1.1 })}</span><span class="un-t"><b>${u.t}</b><small>${r.feita ? `Concluída · ${r.certas} de ${r.total} certas` : r.passos ? `${r.passos} de 8 passos` : u.r}</small></span></a></li>`; }).join("")}</ol></section>`; }).join("")}
    <p class="dica">Professor: para abrir a plataforma já na trilha da turma, envie o endereço desta página com <b>/medio</b> ou <b>/superior</b> no final (…/organica/#/aprender/superior).</p>`;
    $$("[data-t]", el).forEach(b => b.onclick = () => { P.trilha = b.dataset.t; ctx.progresso.salvar(); if (location.hash !== "#/aprender") history.replaceState(null, "", "#/aprender"); desenhar(); el.querySelector(`[data-t="${P.trilha}"]`).focus(); });
  };
  desenhar();
}
