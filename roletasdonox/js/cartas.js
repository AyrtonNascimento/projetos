/* Roletas do NOX · as 84 cartas originais: vira, mostra a resposta e a resolução. #/cartas ou #/cartas/azul */
import { $, $$ } from "../../geometriamolecular/js/util.js";
import { CARTAS, BARALHOS, htmlDe, pergunta, correcao } from "./nox/cartas.js";
import { sinal, formulaFala } from "./nox/quimica.js";

export function montar(el, ctx, [corUrl]){
  let cor = BARALHOS[corUrl] ? corUrl : "verde", aberta = null; const P = ctx.progresso.dados;
  el.innerHTML = `<div class="cab"><h1>As cartas do jogo</h1><p>São ${CARTAS.length} cartas em quatro cores. Pense na resposta e toque na carta para virar.</p></div><div class="cats" role="group" aria-label="Cor da carta">${Object.entries(BARALHOS).map(([k, b]) => `<button type="button" class="btn" data-c="${k}">${b.nome}: ${b.L.length} <small>${b.tipo.toLowerCase()}</small></button>`).join("")}</div><p class="jor-nota" id="ctN"></p><ul class="ct-g" id="ctG"></ul>`;
  function lista(){
    $$("[data-c]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === cor)));
    $("#ctN").textContent = cor === "vermelho" ? "As cartas vermelhas trazem as mesmas perguntas das verdes." : cor === "verde" ? "Substâncias simples e íons de um átomo só." : "Compostos. O elemento perguntado aparece destacado.";
    $("#ctG").innerHTML = CARTAS.filter(c => c.cor === cor).map(c => { const on = aberta === c.id; return `<li class="${on ? "on" : ""}"><button type="button" class="ct ct-${c.cor}" data-id="${c.id}" aria-expanded="${on}" aria-label="Carta ${c.n}. ${pergunta(c)} Fórmula: ${formulaFala(c.partes, c.carga)}.${on ? ` Resposta: ${sinal(c.certa)}.` : ""}${P.cartas.includes(c.chave) ? " Você já acertou." : ""}"><p>Qual é o NOX?</p><span class="fg">${htmlDe(c)}</span>${on ? `<span class="ct-r">Resposta: <b>${sinal(c.certa)}</b></span>` : `<small>${P.cartas.includes(c.chave) ? "✓ Você já acertou" : "Toque para virar"}</small>`}</button>${on ? `<div class="painel ct-x"><h2>Resolução</h2><ol class="passos">${c.conta.passos.map(p => `<li>${p}</li>`).join("")}</ol>${c.conta.nota ? `<p>${c.conta.nota}</p>` : ""}${c.corrigida ? `<p class="estado aviso"><b>Carta corrigida.</b> ${correcao(c)}</p>` : ""}</div>` : ""}</li>`; }).join("");
    $$("[data-id]", el).forEach(b => b.onclick = () => { aberta = aberta === b.dataset.id ? null : b.dataset.id; lista(); const x = $(`[data-id="${b.dataset.id}"]`); x.focus({ preventScroll: true }); x.parentElement.scrollIntoView({ block: "nearest" }); });
  }
  $$("[data-c]", el).forEach(b => b.onclick = () => { cor = b.dataset.c; aberta = null; lista(); }); lista();
}
