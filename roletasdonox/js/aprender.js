/* Roletas do NOX · Aprender: a lista das cinco unidades (#/aprender) e cada unidade (#/aprender/1 a 5) */
import { $, $$ } from "../../geometriamolecular/js/util.js";
import { UNIDADES } from "./conteudo.js";
import { VIS } from "./figuras.js";
import { tocar, confete } from "./festa.js";

export function montar(el, ctx, [n]){
  const P = ctx.progresso.dados, i = +n - 1, U = UNIDADES[i], feitas = k => +P.unidades[k + 1] || 0;
  if (!U) { el.innerHTML = `<div class="cab"><h1>Aprender o NOX</h1><p>Cinco unidades curtas. Comece pela primeira ou vá direto à dúvida.</p></div><ol class="uns">${UNIDADES.map((u, k) => `<li><a href="#/aprender/${k + 1}"><i aria-hidden="true">${k + 1}</i><span><b>${u.t}</b><small>${u.r}</small></span><em>${feitas(k)} de ${u.q.length} questões</em></a></li>`).join("")}</ol><p class="linha un-s"><a class="btn pri" href="#/simulado">Fazer um simulado</a></p>`; return; }
  el.innerHTML = `<div class="cab"><p class="un-n"><a href="#/aprender">Aprender</a>, unidade ${i + 1} de ${UNIDADES.length}</p><h1>${U.t}</h1><p>${U.obj}</p></div><div class="un">
    <section class="painel"><h2>Antes de ler, o que você acha?</h2><p>${U.hip[0]}</p><div class="linha" role="group">${U.hip[1].map(t => `<button type="button" class="btn" data-h aria-pressed="false">${t}</button>`).join("")}</div><p class="dica" id="unH" role="status"></p></section>
    <section class="painel un-c"><div>${U.txt.map(([a, b]) => `<h2>${a}</h2><p>${b}</p>`).join("")}</div><div class="un-v" id="unV"></div></section>
    <section class="painel"><h2>${U.ex[0]}</h2><p>${U.ex[1]}</p><p class="estado aviso"><b>Atenção.</b> ${U.erro}</p></section>
    <section class="painel"><h2>Confira o que aprendeu</h2><div id="unQ">${U.q.map(([p, A], k) => `<fieldset class="qz" data-q="${k}"><legend>${k + 1}. ${p}</legend>${A.map((a, j) => `<button type="button" class="op" data-a="${j}">${a}</button>`).join("")}<p role="status" class="estado" hidden></p></fieldset>`).join("")}</div><p id="unP" role="status"></p></section>
    <p class="linha">${i ? `<a class="btn" href="#/aprender/${i}">Unidade anterior</a>` : ""}${i < UNIDADES.length - 1 ? `<a class="btn pri" href="#/aprender/${i + 2}">Próxima unidade</a>` : ""}<a class="btn${i < UNIDADES.length - 1 ? "" : " pri"}" href="#/jogar">Praticar na roleta</a></p></div>`;
  VIS[U.vis]($("#unV"));
  $$("[data-h]", el).forEach(b => b.onclick = () => { $$("[data-h]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); $("#unH").textContent = "Guarde a sua ideia e compare com o texto. Esta pergunta não vale nota."; });
  const R = new Map(); // só a primeira resposta de cada questão conta nesta visita; o melhor resultado fica guardado
  $$("[data-q]", el).forEach(f => $$("[data-a]", f).forEach(b => b.onclick = () => {
    const [, A, c, x] = U.q[+f.dataset.q], ok = +b.dataset.a === c, s = $(".estado", f); R.set(f.dataset.q, ok); $$("[data-a]", f).forEach((o, j) => { o.disabled = true; if (j === c) o.classList.add("certa"); else if (o === b) o.classList.add("errada"); });
    s.hidden = false; s.className = `estado ${ok ? "" : "erro"}`; s.innerHTML = `<b>${ok ? "Certo." : `Não. A resposta é “${A[c]}”.`}</b> ${x}`; tocar(ok ? "certa" : "errada"); document.dispatchEvent(new CustomEvent("nox:resposta", { detail: ok }));
    if (R.size === U.q.length) { const t = [...R.values()].filter(Boolean).length; if (t > feitas(i)) { P.unidades[i + 1] = t; ctx.progresso.salvar(); } $("#unP").innerHTML = `<b>Você acertou ${t} de ${U.q.length}.</b> ${t === U.q.length ? "Pode seguir em frente." : "Releia a unidade e abra de novo para tentar outra vez."}`; if (t === U.q.length) confete(30); }
  }));
}
