/* GEPTEC Publicações · quiz e cartões, usados na página inicial e na página de cada publicação. */
import { $, $$, esc } from "./base.js";
export const cartas = l => `<div class="pb-cartas">${(l || []).map(c => `<details><summary>${esc(c.frente)}</summary><p>${esc(c.verso)}</p></details>`).join("")}</div>`;
export const quiz = (d, id) => `<form class="pb-quiz" data-quiz style="margin-top:12px">${(d.questoes || []).map((q, n) => `<fieldset data-c="${+q.correta}"><legend><b>${n + 1}. ${esc(q.enunciado)}</b></legend>${q.alternativas.map((a, k) => `<label><input type="radio" name="q${id}-${n}" value="${k}"><span>${esc(a)}</span></label>`).join("")}<p class="exp" hidden>${esc(q.explicacao)}</p></fieldset>`).join("")}
  <div class="bts"><button class="btn pri">Conferir respostas</button><button class="btn" type="reset">Refazer</button></div><p role="status"><b></b></p></form>`;
export function ligarQuiz(){
  const limpa = f => { $$("label", f).forEach(l => { l.className = ""; $("em", l)?.remove(); }); $$(".exp", f).forEach(p => p.hidden = true); $("[role=status] b", f).textContent = ""; };
  document.addEventListener("submit", e => {
    const f = e.target; if (!f.matches("[data-quiz]")) return; e.preventDefault(); limpa(f); let ok = 0; const qs = $$("fieldset", f);
    qs.forEach(q => { const c = +q.dataset.c, m = $("input:checked", q), ls = $$("label", q); ls[c].className = "certa"; ls[c].insertAdjacentHTML("beforeend", "<em>✓ correta</em>"); if (m && +m.value === c) ok++; else if (m) { const l = m.closest("label"); l.className = "errada"; l.insertAdjacentHTML("beforeend", "<em>✗ sua resposta</em>"); } $(".exp", q).hidden = false; });
    $("[role=status] b", f).textContent = `Você acertou ${ok} de ${qs.length}.`;
  });
  document.addEventListener("reset", e => { if (e.target.matches("[data-quiz]")) limpa(e.target); });
}
