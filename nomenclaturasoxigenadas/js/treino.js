/* OxiNomes · o nome em partes: tocar na parte que mostra a função, os carbonos, os ramos ou a ligação. Vale XP na primeira vez de cada nome. */
import { $, tocar } from "./util.js"; import { bt3d } from "./ver3d.js"; import { MOL } from "./moleculas.js"; import { FUNCOES7 } from "./cartas.js"; import { estrutura } from "./pergunta.js"; import { tocarParte, cabem, PEDIDO, PAPEL, legenda, SINAL } from "./partes.js"; import { reagir } from "./mascote.js";
export function treinar(el, ctx, lista){
  const L = [...lista].sort((a, b) => ctx.P.lidos.includes(a) - ctx.P.lidos.includes(b)); let i = 0, foco = false;
  function abrir(){
    const k = L[i % L.length], m = MOL[k], C = cabem(m.nome, m.f), volta = Math.floor(i / L.length), alvo = ctx.P.lidos.includes(k) ? C[(volta + i) % C.length] : "func"; let um = null;
    el.innerHTML = `<div class="tr"><p><b>${PEDIDO[alvo]}</b></p><div data-n></div><div data-r role="status"></div><button type="button" class="bt" data-outra>Outro nome</button></div>`; const r = $("[data-r]", el);
    tocarParte($("[data-n]", el), m.nome, alvo, { aoTocar(ok, p, n){ if (n === 1) um = ok; tocar(ok ? "certa" : "ainda"); reagir(ok);
      if (!ok) { r.innerHTML = `<div class="fb nao"><p><b>Essa parte ${p === "ramo" || p === "anel" ? "é outra coisa" : "não é"}.</b> ${PAPEL[p][0]}: ${PAPEL[p][1]}.</p></div>`; return; }
      r.innerHTML = `<div class="fb sim"><p><b>Certo.</b> ${alvo === "func" ? `É ${FUNCOES7[m.f].art} ${FUNCOES7[m.f].um}. ${SINAL[m.f]}` : m.nota}</p></div><div class="q-m" role="img" aria-label="Estrutura de ${m.nome}">${estrutura(k, { grupo: true })}</div>${legenda(m.nome)}<p class="linha">${bt3d([k])}</p>`;
      if (alvo === "func") { const nova = !ctx.P.lidos.includes(k); if (nova) ctx.P.lidos.push(k); ctx.resposta(m.f, um, nova && um ? "funcao" : null); } $("[data-outra]", el).focus({ preventScroll: true }); } });
    $("[data-outra]", el).onclick = () => { i++; foco = true; abrir(); }; if (foco) $("[data-p]", el)?.focus({ preventScroll: true });
  }
  abrir();
}
