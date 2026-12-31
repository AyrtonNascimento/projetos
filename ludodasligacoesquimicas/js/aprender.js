/* Ludo das Ligações Químicas · Aprender Ligações Químicas (Etapa 2).
   #/aprender                 → trilhas, mapa conceitual, recomendações e os 11 módulos
   #/aprender/trilha/<em|sup> → abre com a trilha já escolhida (o professor manda o link)
   #/aprender/glossario       → glossário científico com busca
   #/aprender/<módulo>        → texto, figura, exemplo resolvido passo a passo, termos e três exercícios
   XP só na primeira vez: módulo concluído e exercício certo na primeira tentativa. Errar não tira nada. */
import { esc, guardado, guardar } from "./util.js";
import { MODULOS, TRILHAS, GLOSSARIO, MOD_DO_TEMA, porId } from "./conteudo/modulos.js";
import { TEMAS } from "./cartas.js";
import { embaralhar } from "../../geometriamolecular/js/util.js";
import { figura } from "./figuras.js";
import { DO_MODULO } from "./cenas-lugar.js";

const limpar = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
function ler(t){ try { if (!window.speechSynthesis) return false; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); return true; } catch (e) { return false; } }
export const estado = (P, id) => (P.mods[id] = P.mods[id] || { fim: 0, ex: [] });
const feitos = P => MODULOS.filter(m => P.mods[m.id]?.fim).length;

/* módulos recomendados: temas com mais erros do que acertos nas cartas */
export function recomendados(P){
  const ids = new Set(); Object.entries(P.temas).forEach(([t, [a, n]]) => { if (n > a && MOD_DO_TEMA[t]) ids.add(MOD_DO_TEMA[t]); });
  return MODULOS.filter(m => ids.has(m.id) && !P.mods[m.id]?.fim);
}

export function montar(el, ctx, par){
  if (par[0] === "glossario") return glossario(el);
  if (par[0] === "trilha" && TRILHAS[par[1]]) { guardar("trilha", par[1]); }
  else if (par[0] && porId(par[0])) return modulo(el, ctx, porId(par[0]));
  return inicio(el, ctx);
}

function inicio(el, ctx){
  const P = ctx.P, tr = guardado("trilha", "em"), L = MODULOS.filter(m => tr === "sup" || m.trilha === "em"), rec = recomendados(P);
  const url = t => location.href.split("#")[0] + "#/aprender/trilha/" + t;
  el.innerHTML = `<section class="pagina aprender"><h1>Aprender Ligações Químicas</h1>
  <p class="lead">Estude antes, durante ou depois das partidas. São ${MODULOS.length} módulos, do átomo às teorias da ligação, cada um com texto, figura, exemplo resolvido e exercícios com explicação.</p>
  <form class="trilha" aria-label="Trilha de estudo"><fieldset><legend>Trilha</legend>${Object.entries(TRILHAS).map(([k, v]) => `<label class="ck"><input type="radio" name="tr" value="${k}" ${tr === k ? "checked" : ""}> ${v} <span class="mini">(${k === "em" ? "módulos 1 a 10" : "os 11 módulos"})</span></label>`).join("")}</fieldset>
    <details class="mini"><summary>Para o professor: link com a trilha já escolhida</summary><p>Ensino Médio: <code>${esc(url("em"))}</code><br>Ensino Superior: <code>${esc(url("sup"))}</code></p></details></form>
  <div class="faixa"><p><b>${feitos(P)} de ${L.length} módulos concluídos</b> nesta trilha. <a href="#/aprender/glossario">Glossário científico (${GLOSSARIO.length} termos)</a> · <a href="#/lab">LabLigações</a></p></div>
  ${rec.length ? `<section class="rec" aria-labelledby="recT"><h2 id="recT">Recomendado para você</h2><p>Pelas cartas que você errou no jogo, estes módulos podem ajudar:</p><ul>${rec.map(m => `<li><a href="#/aprender/${m.id}">Módulo ${m.n} · ${esc(m.titulo)}</a> <span class="mini">(${m.temas.map(t => esc(TEMAS[t] || t)).join(", ")})</span></li>`).join("")}</ul></section>` : ""}
  <ol class="mods">${L.map(m => { const s = P.mods[m.id] || { fim: 0, ex: [] }, ok = s.ex.filter(x => x === 1).length;
    return `<li class="mod${s.fim ? " feito" : ""}"><a href="#/aprender/${m.id}"><span class="mod-ic" aria-hidden="true">${m.icone}</span><span class="mod-tx"><b>Módulo ${m.n} · ${esc(m.titulo)}</b><span>${esc(m.resumo)}</span>
      <span class="mini">${s.fim ? "✔ Concluído" : "Não concluído"} · exercícios certos de primeira: ${ok} de ${m.ex.length}${m.trilha === "sup" ? " · Ensino Superior" : ""}</span></span></a></li>`; }).join("")}</ol>
  <h2>Mapa conceitual</h2><div class="fig">${figura("mapa")}</div>
  <h2>Em desenvolvimento</h2><ul class="mini"><li>Videoaulas e áudios gravados: ainda não há. Cada módulo já tem o botão “Ouvir”, com a voz do aparelho.</li><li>Modelos 3D, Realidade Aumentada e Realidade Virtual das moléculas: Etapa 3.</li><li>Banco de questões e modos de jogo novos (treinamento, desafio, avaliação): Etapa 4.</li></ul></section>`;
  el.querySelector(".trilha").addEventListener("change", e => { if (e.target.name === "tr") { guardar("trilha", e.target.value); inicio(el, ctx); el.querySelector(`[value=${e.target.value}]`).focus(); } });
}

function glossario(el){
  el.innerHTML = `<section class="pagina"><p class="mini"><a href="#/aprender">← Aprender</a></p><h1>Glossário científico</h1>
  <p class="lead">${GLOSSARIO.length} termos dos módulos. Os termos do tabuleiro (BQ, TQ, CQ…) estão no <a href="#/manual">Manual do jogo</a>.</p>
  <label class="campo">Buscar um termo<input type="search" id="busca" autocomplete="off"></label><p class="mini" id="gn" role="status"></p><dl class="gloss" id="gl"></dl></section>`;
  const b = el.querySelector("#busca"), gl = el.querySelector("#gl"), norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const pintar = () => { const q = norm(b.value.trim()), L = GLOSSARIO.filter(g => !q || norm(g.t + " " + g.d).includes(q));
    el.querySelector("#gn").textContent = `${L.length} ${L.length === 1 ? "termo" : "termos"}`;
    gl.innerHTML = L.map(g => `<dt>${esc(g.t)}</dt><dd>${esc(g.d)} <a class="mini" href="#/aprender/${g.m}">Módulo ${g.n}</a></dd>`).join(""); };
  b.addEventListener("input", pintar); pintar();
}

function modulo(el, ctx, m){
  const P = ctx.P, s = estado(P, m.id), i = MODULOS.indexOf(m), ant = MODULOS[i - 1], prox = MODULOS[i + 1], fig = figura(m.id);
  const L3 = DO_MODULO[m.id] || [], slot = k => `<div class="c3d-slot" data-c="${k}"></div>`, topo3 = L3.filter(x => !x[0]).map(x => slot(x[1])).join("");
  el.innerHTML = `<article class="pagina modulo"><p class="mini"><a href="#/aprender">← Aprender</a></p>
  <header class="mod-cab"><span class="mod-ic grande" aria-hidden="true">${m.icone}</span><div><p class="sobretit">Módulo ${m.n} de ${MODULOS.length}${m.trilha === "sup" ? " · Ensino Superior" : ""}</p><h1>${esc(m.titulo)}</h1></div></header>
  <p class="lead">${esc(m.resumo)}</p>
  <p class="mod-bts"><button type="button" class="bt sec" data-a="ouvir">🔊 Ouvir o módulo</button> <a class="bt sec" href="#/lab/${m.lab[0]}">🧪 Praticar no LabLigações: ${esc(m.lab[1])}</a></p>
  ${topo3 || (fig ? `<figure class="fig">${fig}</figure>` : "")}
  ${m.secoes.map(([t, h]) => `<section class="mod-sec"><h2>${esc(t)}</h2>${h}</section>` + L3.filter(x => x[0] === t).map(x => slot(x[1])).join("")).join("")}
  <section class="exemplo" aria-labelledby="exT"><h2 id="exT">Exemplo resolvido</h2><p><b>${esc(m.exemplo.p)}</b></p><ol class="passos"></ol>
    <p><button type="button" class="bt" data-a="passo">Mostrar o primeiro passo</button></p><p class="ex-r" hidden><b>Resposta:</b> ${esc(m.exemplo.r)}</p></section>
  <section aria-labelledby="tT"><h2 id="tT">Termos deste módulo</h2><dl class="gloss">${m.termos.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("")}</dl></section>
  <section aria-labelledby="eT"><h2 id="eT">Exercícios</h2><p class="mini">Sem tempo marcado. Acertar de primeira vale XP; errar mostra a explicação e você pode tentar de novo.</p><div class="exs"></div></section>
  <div class="mod-fim"></div>
  <nav class="mod-nav" aria-label="Outros módulos">${ant ? `<a href="#/aprender/${ant.id}">← Módulo ${ant.n}</a>` : "<span></span>"}${prox ? `<a href="#/aprender/${prox.id}">Módulo ${prox.n} →</a>` : ""}</nav></article>`;
  const $ = q => el.querySelector(q);
  $("[data-a=ouvir]").onclick = e => { if (!ler(m.titulo + ". " + m.resumo + " " + m.secoes.map(([t, h]) => t + ". " + limpar(h)).join(" "))) e.target.textContent = "Este aparelho não tem voz"; };
  let k = 0; const pb = $("[data-a=passo]"), ol = $(".passos");
  pb.onclick = () => { const li = document.createElement("li"); li.textContent = m.exemplo.passos[k++]; ol.appendChild(li); li.tabIndex = -1; li.focus();
    if (k >= m.exemplo.passos.length) { pb.hidden = true; $(".ex-r").hidden = false; } else pb.textContent = "Mostrar o próximo passo"; };
  const exs = $(".exs");
  m.ex.forEach((x, j) => {
    const d = document.createElement("div"); d.className = "exr"; exs.appendChild(d);
    const pintar = () => { const alts = embaralhar([x.c, ...x.o]);
      d.innerHTML = `<p class="exr-p"><b>${j + 1}.</b> ${esc(x.p)}</p><div class="carta-alts" role="group" aria-label="Alternativas do exercício ${j + 1}">${alts.map(a => `<button type="button" class="alt" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div><div class="exr-f" role="status"></div>`;
      d.querySelectorAll(".alt").forEach(b => b.onclick = () => {
        const ok = b.dataset.v === x.c, prim = s.ex[j] == null;
        d.querySelectorAll(".alt").forEach(y => { y.disabled = true; if (y.dataset.v === x.c) y.classList.add("certa"); else if (y === b) y.classList.add("errada"); });
        if (prim) { s.ex[j] = ok ? 1 : 0; if (ok) P.pts.exap = (P.pts.exap || 0) + 1; ctx.salvar(); }
        d.querySelector(".exr-f").innerHTML = `<p class="carta-res ${ok ? "ok" : "nao"}"><b>${ok ? "Certo!" : "Ainda não."}</b> ${esc(x.e)}</p>${ok ? "" : `<button type="button" class="bt sec" data-a="de-novo">Tentar de novo</button>`}`;
        const dn = d.querySelector("[data-a=de-novo]"); if (dn) dn.onclick = () => { pintar(); d.querySelector(".alt").focus(); };
        fim();
      });
    };
    pintar();
  });
  function fim(){
    const f = $(".mod-fim"), resp = m.ex.every((_, j) => s.ex[j] != null);
    if (s.fim) { f.innerHTML = `<p class="faixa">✔ Você concluiu este módulo.${prox ? ` Siga para o <a href="#/aprender/${prox.id}">módulo ${prox.n}</a>.` : ""}</p>`; return; }
    f.innerHTML = resp ? `<p><button type="button" class="bt grande" data-a="fim">Concluí o módulo</button></p>` : `<p class="mini">Responda os ${m.ex.length} exercícios para concluir o módulo.</p>`;
    const b = f.querySelector("[data-a=fim]"); if (b) b.onclick = () => { s.fim = 1; P.pts.modulo = (P.pts.modulo || 0) + 1; ctx.salvar(); fim(); f.querySelector("p").tabIndex = -1; f.querySelector("p").focus(); };
  }
  fim();
  let cenas = [], vivo = true;
  if (L3.length) import("./cenas3d2.js").then(M => { if (vivo) cenas = M.montarSlots(el); })
    .catch(() => el.querySelectorAll(".c3d-slot").forEach((s, k) => { s.innerHTML = `<p class="mini">O 3D não carregou neste aparelho.</p>${k === 0 && fig ? `<figure class="fig">${fig}</figure>` : ""}`; }));
  return { desmontar(){ vivo = false; cenas.forEach(c => c.destruir()); try { speechSynthesis.cancel(); } catch (e) {} } };
}
