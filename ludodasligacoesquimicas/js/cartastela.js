/* Ludo das Ligações Químicas · as 78 cartas, com o texto do jogo de papel, a versão revisada e o histórico de correções */
import { esc } from "./util.js";
import { CARTAS, CATEGORIAS, PARTES, TEMAS, REF } from "./cartas.js";
import { INFO } from "./tabuleiro.js";
import { MOD_DO_TEMA, porId } from "./conteudo/modulos.js";
import { ver3D } from "./carta.js";

export function montar(el, ctx, par){
  const corr = CARTAS.filter(c => c.correcao);
  el.innerHTML = `<section class="pagina"><h1>As cartas das Casas de Questão</h1>
  <p class="lead">${CARTAS.length} cartas: as 36 do jogo de papel (Partes 1 a 3), 12 de ligações covalentes do GT de Jogos (Parte 4) e 30 novas do banco ampliado (Parte 5), que cobrem geometria, polaridade, interações entre moléculas, propriedades dos materiais e orbitais. Antes de entrar no jogo, todas passaram por revisão de grafia, de conceito e de Química.</p>
  <div class="faixa"><p><b>${corr.length} cartas foram corrigidas.</b> Cada uma mostra como estava, como ficou, por que mudou e a referência. A equipe do GEPTEC aprovou as correções em 31/12/2026.</p></div>
  <form class="filtros" id="filtros" role="search" aria-label="Filtrar cartas"><label class="campo">Mostrar<select name="f"><option value="todas">Todas as cartas</option><option value="corrigidas">Só as corrigidas</option>${Object.entries(PARTES).map(([k, v]) => `<option value="p${k}">${esc(v)}</option>`).join("")}</select></label>
  <label class="campo">Tema<select name="t"><option value="">Todos os temas</option>${Object.entries(TEMAS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select></label></form>
  <p class="mini" id="conta" role="status"></p><div class="cartas-l" id="lista"></div>
  <h2>Referências usadas na revisão</h2><ul class="refs">${Object.values(REF).map(r => `<li>${esc(r)}</li>`).join("")}</ul></section>`;
  const f = el.querySelector("#filtros"), lista = el.querySelector("#lista");
  const desenhar = () => {
    const v = f.f.value, t = f.t.value;
    const L = CARTAS.filter(c => (v === "todas" || (v === "corrigidas" && c.correcao) || v === "p" + c.parte) && (!t || c.tema === t));
    el.querySelector("#conta").textContent = `${L.length} ${L.length === 1 ? "carta" : "cartas"}`;
    lista.innerHTML = L.map(c => { const cor = c.cor ? INFO[c.cor] : null, h = ctx.P.cartas[c.id];
      return `<article class="carta-item" id="c-${c.id}" ${cor ? `style="--c:${cor.cor}"` : ""}><header><b>${c.id}</b> · ${esc(CATEGORIAS[c.cat].nome)} (${esc(CATEGORIAS[c.cat].nivel)}) · ${esc(TEMAS[c.tema])}${cor ? ` · só no baralho ${esc(cor.nome.toLowerCase())}` : ""}${h ? ` · você acertou ${h[0]} de ${h[1]}` : ""}</header>
      <p class="ci-p">${esc(c.p)}</p><details><summary>Ver a resposta e a explicação</summary><p><b>Resposta:</b> ${esc(c.r)}</p><p>${esc(c.explica)}</p>${ver3D(c, false)}<p class="mini">Alternativas no modo automático: ${c.alt.map(esc).join(" · ")}</p>${porId(MOD_DO_TEMA[c.tema]) ? `<p class="mini">Para estudar: <a href="#/aprender/${MOD_DO_TEMA[c.tema]}">Módulo ${porId(MOD_DO_TEMA[c.tema]).n} · ${esc(porId(MOD_DO_TEMA[c.tema]).titulo)}</a></p>` : ""}</details>
      ${c.correcao ? `<details class="ci-corr" open><summary>Correção</summary><p><b>Como estava no jogo de papel:</b> ${esc(c.original.p)} <i>Resposta: ${esc(c.original.r)}</i></p><p><b>Por que mudou:</b> ${esc(c.correcao.porque)}</p><p class="mini">Referência: ${esc(REF[c.correcao.ref])}</p></details>` : c.original.p ? `<p class="mini">Texto do jogo de papel: ${esc(c.original.p)} <i>Resposta: ${esc(c.original.r)}</i></p>` : `<p class="mini">Carta nova do banco ampliado: não existe no jogo de papel.</p>`}</article>`; }).join("");
  };
  f.addEventListener("change", desenhar); desenhar();
  if (par[0]) setTimeout(() => el.querySelector("#c-" + CSS.escape(par[0]))?.scrollIntoView(), 50);
}
