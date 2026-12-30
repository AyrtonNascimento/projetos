/* Página de uma unidade conceitual, comum aos jogos de cartas do GEPTEC (Baralho do NOX e OxiCartas): hipótese, texto com figura, exemplo, atenção e questões.
   A unidade tem o formato de conteudo.js. "figura" recebe a caixa e desenha; "aoFechar" recebe o número de acertos na primeira resposta de cada questão. */
import { $, $$ } from "../../geometriamolecular/js/util.js";
export const listaUnidades = (U, feitas) => `<ol class="uns">${U.map((u, k) => `<li><a href="#/aprender/${k + 1}"><span><b>${k + 1}. ${u.t}</b>${u.r}</span><small>${feitas(k)} de ${u.q.length} questões</small></a></li>`).join("")}</ol>`;
export function montarUnidade(el, { U, i, figura, praticar = ["#/jogar", "Praticar com as cartas"], tocar = () => {}, aoFechar = () => {} }){
  const u = U[i];
  el.innerHTML = `<div class="cab"><p class="etapa"><a href="#/aprender">Aprender</a>, unidade ${i + 1} de ${U.length}</p><h1>${u.t}</h1><p>${u.obj}</p></div><div class="un">
    <section class="un-h"><h2>Antes de ler, o que você acha?</h2><p>${u.hip[0]}</p><div class="linha" role="group" aria-label="Sua ideia">${u.hip[1].map(t => `<button type="button" class="bt" data-h aria-pressed="false">${t}</button>`).join("")}</div><p class="mini" data-hr role="status"></p></section>
    <section class="un-c"><div>${u.txt.map(([a, b]) => `<h2>${a}</h2><p>${b}</p>`).join("")}</div><div class="un-v"></div></section>
    <section><h2>${u.ex[0]}</h2><p>${u.ex[1]}</p><p class="fb"><b>Atenção.</b> ${u.erro}</p></section>
    <section><h2>Confira o que aprendeu</h2>${u.q.map(([p, A], k) => `<fieldset class="qz" data-q="${k}"><legend>${k + 1}. ${p}</legend><div class="qz-o">${A.map((a, j) => `<button type="button" class="bt" data-a="${j}">${a}</button>`).join("")}</div><div role="status"></div></fieldset>`).join("")}<p data-fim role="status"></p></section>
    <p class="linha">${i ? `<a class="bt" href="#/aprender/${i}">Unidade anterior</a>` : ""}${i < U.length - 1 ? `<a class="bt pri" href="#/aprender/${i + 2}">Próxima unidade</a>` : ""}<a class="bt${i < U.length - 1 ? "" : " pri"}" href="${praticar[0]}">${praticar[1]}</a></p></div>`;
  const parar = figura($(".un-v", el));
  $$("[data-h]", el).forEach(b => { b.onclick = () => { $$("[data-h]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); $("[data-hr]", el).textContent = "Guarde a sua ideia e compare com o texto. Esta pergunta não vale pontos."; }; });
  const R = new Map();
  $$("[data-q]", el).forEach(f => $$("[data-a]", f).forEach(b => { b.onclick = () => {
    const [, A, c, x, rot] = u.q[+f.dataset.q], ok = +b.dataset.a === c; R.set(f.dataset.q, ok); $$("[data-a]", f).forEach((o, j) => { o.disabled = true; if (j === c) o.classList.add("sim"); else if (o === b) o.classList.add("nao"); });
    $("[role=status]", f).innerHTML = `<div class="fb ${ok ? "sim" : "nao"}"><p><b>${ok ? "Certo." : `Não. A resposta é “${rot || A[c]}”.`}</b> ${x}</p></div>`; tocar(ok ? "certa" : "ainda");
    if (R.size === u.q.length) { const t = [...R.values()].filter(Boolean).length; aoFechar(t, u.q.length); $("[data-fim]", el).innerHTML = `<b>Você acertou ${t} de ${u.q.length}.</b> ${t === u.q.length ? "Pode seguir em frente." : "Releia a unidade e abra de novo para tentar outra vez."}`; }
  }; }));
  return { desmontar(){ parar?.(); } };
}
