/* DOMINOX Digital · a pergunta "qual é o NOX?": onze valores, quatro dicas em sequência, nova tentativa e resolução.
   Dica, demora e erro não tiram pontos. Quem pede a resolução antes de acertar fica sem os XP daquela pergunta. */
import { $, $$, tocar } from "./util.js";
import { ESPECIES, pergunta, dicas, diagnostico, sinal, html, fala, nomeDe } from "./pecas.js"; import { metadeSVG } from "./arte.js";
export const VALORES = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];
export const resolucao = k => `<ol class="passos">${ESPECIES[k].passos.map(p => `<li>${p}</li>`).join("")}</ol>${ESPECIES[k].nota ? `<p>${ESPECIES[k].nota}</p>` : ""}`;
/* modo "avaliar": sem dicas, uma resposta só, e a explicação fica para o relatório final */
export function perguntar(el, k, { conj = "revisado", avaliar = false, seguir = "Continuar", voltar = null, contexto = "" } = {}){
  return new Promise(fim => {
    const s = ESPECIES[k], D = dicas(k); let dica = 0, tent = 0;
    el.innerHTML = `<section class="q">${contexto ? `<p class="etapa">${contexto}</p>` : ""}<div class="q-c"><div class="q-m" role="img" aria-label="${fala(s.k, conj)}">${metadeSVG(k, conj)}</div><div><h2 tabindex="-1">${pergunta(k)}</h2><p>${s.nome[0].toUpperCase() + s.nome.slice(1)}${conj === "original" && k === "Cr2O7" ? `. <small>A peça impressa está sem a carga 2−. Considere o íon ${html(k)}.</small>` : ""}</p></div></div>
      <div class="vals" role="group" aria-label="Valores de NOX">${VALORES.map(v => `<button type="button" data-n="${v}" aria-label="${v > 0 ? "mais " + v : v < 0 ? "menos " + -v : "zero"}">${sinal(v)}</button>`).join("")}</div><div class="q-f" role="status"></div>
      <div class="linha q-b">${avaliar ? "" : `<button type="button" class="bt" data-dica>Dica</button><button type="button" class="bt sutil" data-ver>Ver a resolução</button>`}${voltar ? `<button type="button" class="bt sutil" data-volta>${voltar}</button>` : ""}</div></section>`;
    const f = $(".q-f", el), acabar = (ok, viu, v) => { $$("[data-n]", el).forEach(b => { b.disabled = true; if (!avaliar && +b.dataset.n === s.nox) b.classList.add("sim"); });
      const r = { k, ok, viu, tent, v }; if (avaliar) return fim(r); $(".q-b", el).innerHTML = `<button type="button" class="bt pri" data-seg>${seguir}</button>`; const b = $("[data-seg]", el); b.onclick = () => fim(r); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); };
    $$("[data-n]", el).forEach(b => { b.onclick = () => { const v = +b.dataset.n; tent++; if (v === s.nox) { tocar("certa"); if (!avaliar) f.innerHTML = `<div class="fb sim"><p><b>Certo: ${sinal(v)}.</b>${tent > 1 ? " Você corrigiu e chegou lá." : ""}</p>${resolucao(k)}</div>`; return acabar(true, false, v); }
      if (avaliar) return acabar(false, false, v); tocar("ainda"); b.classList.add("nao"); b.disabled = true; f.innerHTML = `<div class="fb nao"><p><b>Ainda não é ${sinal(v)}.</b> ${diagnostico(k, v)}</p></div>`; $("[data-dica]", el).focus({ preventScroll: true }); }; });
    if (!avaliar) { $("[data-dica]", el).onclick = e => { f.innerHTML = `<div class="fb"><p><b>Dica ${dica + 1} de 4:</b> ${D[dica]}</p></div>`; dica = (dica + 1) % 4; e.target.textContent = dica ? "Outra dica" : "Ver as dicas de novo"; }; $("[data-ver]", el).onclick = () => { f.innerHTML = `<div class="fb"><p><b>Resolução.</b> O NOX do ${nomeDe(s.el)} é ${sinal(s.nox)}. Esta pergunta não soma pontos, e nada é descontado.</p>${resolucao(k)}</div>`; acabar(false, true, null); }; }
    if (voltar) $("[data-volta]", el).onclick = () => fim({ k, voltou: true }); $("h2", el).focus({ preventScroll: true });
  });
}
