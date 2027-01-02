/* Ludo das Ligações Químicas · Modo aventura: oito mundos temáticos, três fases cada, com as questões do banco.
   Cada mundo reparte as próprias questões em três fases, da mais fácil para a mais difícil. Uma fase tem 5 questões,
   uma tentativa cada: 3 certas dão 1 estrela (passa), 4 dão 2 e 5 dão 3. Passar abre a fase seguinte; a 3ª fase abre o próximo mundo.
   O XP vem das questões (uma vez por questão), como nos Desafios. */
import { $, esc, guardado, guardar, confete, tocar } from "./util.js";
import { TEMAS } from "./cartas.js";
import { mostrarQuestao } from "./questao.js";
import { escolher } from "./conteudo/regras-questoes.js";
import { MUNDOS, FASES, POR_FASE, PASSA, fatias, estrelas, aberta, chave } from "./conteudo/mundos.js";

let vivo = 0, atual = null;
export function montar(el, ctx){ vivo++; mapa(el, ctx, vivo); return { desmontar(){ vivo++; atual?.desmontar(); atual = null; } }; }

function mapa(el, ctx, k){
  const AV = ctx.P.av || {}, total = Object.values(AV).reduce((s, x) => s + x, 0);
  el.innerHTML = `<section class="pagina"><h1>Aventura</h1>
  <p class="lead">Oito mundos das ligações químicas, com três fases cada. Em cada fase, responda ${POR_FASE} questões; acertando ${PASSA}, você passa e abre a próxima. Estrelas: ${total} de ${MUNDOS.length * FASES * 3}.</p>
  <ol class="av-mundos">${MUNDOS.map((m, i) => { const livre = aberta(AV, i, 0), feitas = [0, 1, 2].filter(f => (AV[chave(i, f)] || 0) > 0).length;
    return `<li class="av-m cartao${livre ? "" : " av-fechado"}"><h2><span aria-hidden="true">${m.ic}</span> ${i + 1}. ${esc(m.nome)}</h2><p>${esc(m.hist)}</p>
      <p class="mini">${m.temas.map(t => esc(TEMAS[t])).join(" · ")}${m.final ? " · e as questões avançadas de todos os mundos" : ""}</p>
      <div class="av-fases" role="group" aria-label="Fases de ${esc(m.nome)}">${[0, 1, 2].map(f => { const e = AV[chave(i, f)] || 0, ok = aberta(AV, i, f);
        return `<button type="button" class="bt ${e ? "" : "sec"} av-f" data-m="${i}" data-f="${f}" ${ok ? "" : "disabled"} aria-label="Fase ${f + 1}${ok ? "" : ", fechada"}${e ? `, ${e} de 3 estrelas` : ""}">Fase ${f + 1} <span class="av-est" aria-hidden="true">${ok ? "★".repeat(e) + "☆".repeat(3 - e) : "🔒"}</span></button>`; }).join("")}</div>
      ${livre ? `<p class="mini">${feitas === 3 ? "Mundo concluído." : `${feitas} de 3 fases concluídas.`}</p>` : `<p class="mini">Conclua o mundo anterior para abrir.</p>`}</li>`; }).join("")}</ol>
  <p class="mini">As questões vêm do <a href="#/banco">banco de questões</a>. O XP é o mesmo dos Desafios: a primeira vez que se acerta cada questão. Errar não tira nada; dá para refazer qualquer fase.</p></section>`;
  el.querySelector(".av-mundos").addEventListener("click", e => { const b = e.target.closest(".av-f"); if (b && !b.disabled) fase(el, ctx, +b.dataset.m, +b.dataset.f, k); });
}

function fase(el, ctx, mi, fi, k){
  const m = MUNDOS[mi], lista = escolher(fatias(m)[fi], POR_FASE, guardado("qvistas", [])), R = [];
  let i = 0;
  el.innerHTML = `<section class="pagina"><div class="ds-topo"><h1><span aria-hidden="true">${m.ic}</span> ${esc(m.nome)} · Fase ${fi + 1}</h1><button type="button" class="bt sec" data-a="mapa">Voltar ao mapa</button></div>
    <p class="mini" id="avPasso" aria-live="polite"></p><div class="barra" aria-hidden="true"><span id="avBarra"></span></div><div id="avQ"></div>
    <p class="ds-bts"><button type="button" class="bt" data-a="prox" hidden>Próxima questão</button></p></section>`;
  const prox = $("[data-a=prox]", el);
  const passo = () => {
    if (k !== vivo) return; atual?.desmontar();
    if (i >= lista.length) return fim();
    const q = lista[i], v = guardado("qvistas", []).filter(x => x !== q.id); v.push(q.id); guardar("qvistas", v.slice(-300));
    $("#avPasso", el).textContent = `Questão ${i + 1} de ${lista.length} · certas: ${R.filter(r => r.ok).length}`; $("#avBarra", el).style.width = `${Math.round(i / lista.length * 100)}%`; prox.hidden = true;
    atual = mostrarQuestao($("#avQ", el), q, { dica: true, aoResponder(ok, primeira, final){ if (primeira) { R[i] = { q, ok }; ctx.questao(q, ok); } if (final) { prox.hidden = false; prox.textContent = i + 1 < lista.length ? "Próxima questão" : "Ver o resultado"; prox.focus(); } } });
  };
  const h = e => { const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "prox") { i++; passo(); }
    else if (a === "mapa" || a === "de-novo" || a === "seguir") { el.removeEventListener("click", h); atual?.desmontar(); atual = null;
      if (a === "de-novo") fase(el, ctx, mi, fi, k); else if (a === "seguir") { const [m2, f2] = fi + 1 < FASES ? [mi, fi + 1] : [mi + 1, 0]; if (m2 < MUNDOS.length) fase(el, ctx, m2, f2, k); else mapa(el, ctx, k); } else mapa(el, ctx, k); } };
  el.addEventListener("click", h);
  const fim = () => {
    atual?.desmontar(); atual = null;
    const c = R.filter(r => r.ok).length, e = estrelas(c), antes = (ctx.P.av || {})[chave(mi, fi)] || 0;
    if (e) ctx.aventura(chave(mi, fi), e);
    const ultima = mi === MUNDOS.length - 1 && fi === FASES - 1;
    if (e) { tocar("festa"); if (e === 3 || fi === FASES - 1) confete(); }
    el.querySelector(".pagina").innerHTML = `<h1>${e ? (fi === FASES - 1 ? (ultima ? "Você concluiu a Aventura!" : `${esc(m.nome)} concluído!`) : "Fase concluída!") : "Quase lá"}</h1>
      <p class="lead">Você acertou <b>${c} de ${lista.length}</b>. <span class="av-est av-est-g" aria-label="${e} de 3 estrelas">${"★".repeat(e)}${"☆".repeat(3 - e)}</span></p>
      ${e ? (e > antes ? `<p>Seu melhor resultado nesta fase agora é ${e} ${e === 1 ? "estrela" : "estrelas"}.</p>` : "") : `<p>Para passar, acerte ${PASSA} de ${POR_FASE}. Um <a href="#/desafio">treinamento</a> dos temas deste mundo ajuda.</p>`}
      ${R.filter(r => !r.ok).length ? `<h2>Para revisar</h2><ul class="ds-rev">${R.filter(r => !r.ok).map(r => `<li><p><b>${esc(r.q.p)}</b></p><p>${esc(r.q.e)}</p></li>`).join("")}</ul>` : ""}
      <p>${e && !ultima ? `<button type="button" class="bt grande" data-a="seguir">${fi + 1 < FASES ? "Próxima fase" : "Próximo mundo"}</button> ` : ""}<button type="button" class="bt ${e ? "sec" : "grande"}" data-a="de-novo">Refazer a fase</button> <button type="button" class="bt sec" data-a="mapa">Voltar ao mapa</button></p>`;
  };
  passo();
}
