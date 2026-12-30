/* Roletas do NOX · questões do ENEM: #/enem (lista por assunto) e #/enem/2017-104 (uma questão, com resolução, fonte e diário). Sem cronômetro. */
import { $, $$ } from "../../geometriamolecular/js/util.js";
import { ENEM, GRUPOS } from "./nox/enem.js";
import { codigoProva } from "./nox/banco.js";
import { LETRA } from "./simulado.js";
import { botaoNota, ligarNotas } from "./diario.js";
import { tocar, confete } from "./festa.js";

const curto = x => x.id.slice(5), reagir = ok => document.dispatchEvent(new CustomEvent("nox:reagir", { detail: ok }));
export function montar(el, ctx, [qual]){
  const P = ctx.progresso.dados, x = ENEM.find(y => curto(y) === qual); if (x) uma(); else lista(); return null;

  function lista(){
    const ano = ENEM.map(y => +curto(y).slice(0, 4)), sorteia = L => L.map(y => [Math.random(), y]).sort((a, b) => a[0] - b[0]).map(y => y[1].id);
    el.innerHTML = `<div class="cab"><h1>Questões do ENEM</h1><p>${ENEM.length} questões das provas de ${Math.min(...ano)} a ${Math.max(...ano)} sobre NOX, pilhas, eletrólise e corrosão. Texto e gabarito são os do INEP; a resolução é nossa.</p></div>
      <p class="linha en-to"><span class="en-pl">Você já acertou <b>${P.enem.length} de ${ENEM.length}</b></span><button type="button" class="btn pri" id="enS">Simulado com 10 delas</button><a class="btn" href="#/diario">Diário de bordo</a></p>
      <div class="en-g">${GRUPOS.map(([g, t, r]) => `<section class="painel"><h2>${t}</h2><ul class="en-l">${ENEM.filter(y => y.grupo === g).map(y => { const ok = P.enem.includes(y.id); return `<li><a href="#/enem/${curto(y)}"><b>${y.titulo}</b><small>${y.onde}</small>${ok ? `<em>✓<span class="sr"> Acertada</span></em>` : ""}</a></li>`; }).join("")}</ul><p><a href="#/${r}">Estudar antes: unidade ${r.slice(-1)}</a></p></section>`).join("")}</div>`;
    $("#enS", el).onclick = () => { location.hash = "#/simulado/" + codigoProva("Simulado do ENEM", sorteia(ENEM).slice(0, 10)); };
  }
  function uma(){
    const i = ENEM.indexOf(x), prox = ENEM[i + 1]; let marcada = null, fim = false;
    el.innerHTML = `<div class="cab"><h1>${x.titulo}</h1><p>${x.onde}. Leia com calma: não há tempo marcado.</p></div><section class="painel en-t">${x.texto}<form id="enF"><fieldset class="sm-q"><legend class="en-q">${x.q}</legend><div class="sm-o">${x.A.map((a, j) => `<label><input type="radio" name="q" value="${j}"><b>${LETRA[j]})</b> <span>${a}</span></label>`).join("")}</div></fieldset><div id="enR" role="status"></div><p class="linha"><button class="btn pri gr" id="enB">Conferir</button><button type="button" class="btn" id="enV" hidden>Ver a resolução</button></p></form><div id="enX"></div>
      <p class="en-cr en-fo">Fonte: INEP, ${x.onde}, 2º dia, Caderno 5 (Amarelo). <a href="${x.prova}" target="_blank" rel="noopener">Prova oficial (PDF)</a> <a href="${x.gabarito}" target="_blank" rel="noopener">Gabarito oficial (PDF)</a></p></section>
      <p class="linha en-n"><a class="btn" href="#/enem">Todas as questões</a>${prox ? `<a class="btn" href="#/enem/${curto(prox)}">Próxima: ${prox.titulo}</a>` : ""}</p>`;
    const F = $("#enF", el), R = $("#enR", el), diz = (c, t) => { R.innerHTML = `<p class="estado ${c}">${t}</p>`; };
    F.onchange = () => { if (!fim) R.innerHTML = ""; };
    F.onsubmit = e => { e.preventDefault(); if (fim) return; const m = $("input:checked", F); if (!m) return diz("aviso", "Marque uma alternativa primeiro."); marcada = +m.value;
      if (marcada === x.certa) { if (!P.enem.includes(x.id)) { P.enem.push(x.id); ctx.progresso.salvar(); } tocar("certa"); confete(40); reagir(true); mostra(true); }
      else { diz("aviso", `A alternativa ${LETRA[marcada]} não é a certa. Releia a pergunta e tente outra vez, ou veja a resolução.`); $("#enV", el).hidden = false; tocar("errada"); reagir(false); } };
    $("#enV", el).onclick = () => mostra(false);
    function mostra(ok){
      fim = true; $$("input", F).forEach((n, j) => { n.disabled = true; n.checked = j === (ok ? x.certa : marcada); n.parentElement.classList.toggle("en-c", j === x.certa); n.parentElement.classList.toggle("en-x", !ok && j === marcada); if (j === x.certa || (!ok && j === marcada)) n.parentElement.insertAdjacentHTML("beforeend", `<em>${j === x.certa ? "Certa" : "Você marcou"}</em>`); }); $("#enB", el).hidden = $("#enV", el).hidden = true;
      diz(ok ? "" : "aviso", ok ? "<b>Certo!</b> Confira se a sua conta foi parecida com esta." : `A resposta é a <b>${LETRA[x.certa]}</b>. Veja o caminho.`);
      $("#enX", el).innerHTML = `<h2 tabindex="-1" id="enH">Resolução</h2><ol class="passos">${x.passos.map(p => `<li>${p}</li>`).join("")}</ol><p class="linha">${botaoNota(x.id)}<button type="button" class="btn" id="enD">Fazer de novo</button></p>`; ligarNotas($("#enX", el), ctx); $("#enD", el).onclick = () => { uma(); $("#enF input", el).focus(); }; $("#enH", el).focus({ preventScroll: true }); $("#enX", el).scrollIntoView({ block: "nearest" });
    }
  }
}
