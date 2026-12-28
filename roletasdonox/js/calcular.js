/* Roletas do NOX · calculadora: a fórmula digitada vira a conta passo a passo. #/calcular ou #/calcular/KMnO4 */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { resolver, formulaHTML, textoHTML, nomeDe, sinal } from "./nox/quimica.js";

const EXEMPLOS = [["H2SO4", 0, "ácido sulfúrico"], ["KMnO4", 0, "permanganato de potássio"], ["Fe2O3", 0, "óxido de ferro(III)"], ["CuSO4", 0, "sulfato de cobre(II)"], ["H2O2", 0, "água oxigenada"], ["NaH", 0, "hidreto de sódio"], ["NH4", 1, "íon amônio"], ["Cr2O7", -2, "íon dicromato"], ["Fe3O4", 0, "magnetita"]];
export function montar(el, ctx, [f0, q0]){
  el.innerHTML = `<div class="cab"><h1>Calcular o NOX</h1><p>Escreva a fórmula de uma substância ou de um íon e veja a conta inteira.</p></div>
    <form class="painel clc" id="clF"><label class="campo">Fórmula<input id="clI" name="f" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="H2SO4" aria-describedby="clA"></label>
      <label class="campo">Carga<select id="clQ">${[4, 3, 2, 1, 0, -1, -2, -3, -4].map(n => `<option value="${n}" ${n ? "" : "selected"}>${n ? sinal(n) : "0 (neutra)"}</option>`).join("")}</select></label><button class="btn pri gr">Calcular</button>
      <p class="dica" id="clA">Use maiúsculas e minúsculas como na tabela periódica: CO é monóxido de carbono, Co é cobalto. Parênteses também valem: Fe2(SO4)3.</p></form>
    <p class="linha clc-e" role="group" aria-label="Exemplos">${EXEMPLOS.map(([f, q, n]) => `<button type="button" class="btn peq" data-f="${f}" data-q="${q}" aria-label="${n}">${textoHTML(f)}${q ? `<sup>${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}</sup>` : ""}</button>`).join("")}</p><div id="clR" aria-live="polite"></div>`;
  const I = $("#clI"), Q = $("#clQ"), S = $("#clR");
  function faz(){
    let r; try { r = resolver(I.value, +Q.value); } catch (e) { S.innerHTML = `<p class="estado erro">${esc(e.message)}</p>`; return; }
    S.innerHTML = `<section class="painel ex1"><div><p class="fg">${r.grupos.length ? textoHTML(esc(r.f)) + (r.carga ? `<sup>${Math.abs(r.carga) > 1 ? Math.abs(r.carga) : ""}${r.carga > 0 ? "+" : "−"}</sup>` : "") : formulaHTML(r.partes, r.carga)}</p><ul class="clc-r">${r.partes.map(([e]) => `<li><b>${e}</b><span>${sinal(r.nox.get(e))}</span><small>${esc(nomeDe(e))}</small></li>`).join("")}</ul></div>
      <div><h2>A conta, passo a passo</h2><ol class="passos">${r.passos.map(p => `<li>${p}</li>`).join("")}</ol>${r.nota ? `<p class="estado aviso">${r.nota}</p>` : ""}<p class="dica">A conta segue as regras do NOX. Ela não confere se a substância existe.</p></div></section>`;
  }
  $("#clF").onsubmit = e => { e.preventDefault(); faz(); };
  $$("[data-f]", el).forEach(b => b.onclick = () => { I.value = b.dataset.f; Q.value = b.dataset.q; faz(); });
  I.value = f0 || "H2SO4"; if ([...Q.options].some(o => o.value === String(q0))) Q.value = q0; faz();
}
