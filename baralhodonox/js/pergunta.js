/* Baralho do NOX Digital · a pergunta "qual é o NOX?": onze valores, quatro dicas em sequência, nova tentativa e resolução.
   Dica, demora e erro não tiram pontos. Quem pede a resolução antes de acertar fica sem os XP daquela pergunta. */
import { $, $$, tocar } from "./util.js";
import { ESPECIES, pergunta, dicas, diagnostico, sinal, html, fala, nomeDe } from "./cartas.js"; import { cartaSVG } from "./arte.js";
export const VALORES = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];
export const resolucao = k => `<ol class="passos">${ESPECIES[k].passos.map(p => `<li>${p}</li>`).join("")}</ol>${ESPECIES[k].nota ? `<p>${ESPECIES[k].nota}</p>` : ""}`;
/* modo "avaliar": sem dicas, uma resposta só, e a explicação fica para o relatório final */
export function perguntar(el, k, { conj = "revisado", avaliar = false, seguir = "Continuar", voltar = null, contexto = "" } = {}){
  return new Promise(fim => {
    const s = ESPECIES[k], D = dicas(k); let dica = 0, tent = 0;
    el.innerHTML = `<section class="q">${contexto ? `<p class="etapa">${contexto}</p>` : ""}<div class="q-c"><div class="q-m" role="img" aria-label="${fala(s.k, conj)}">${cartaSVG(k, conj)}</div><div><h2 tabindex="-1">${pergunta(k)}</h2><p>${s.nome[0].toUpperCase() + s.nome.slice(1)}${conj === "original" && k === "Cr2O7" ? `. <small>A carta impressa está sem a carga 2−. Considere o íon ${html(k)}.</small>` : ""}</p></div></div>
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
/* a justificativa do par: qual regra explica o NOX? Errar mostra o porquê e deixa tentar de novo. */
import { JUST, opcoes } from "./cartas.js";
export function justificar(el, k, { contexto = "" } = {}){
  return new Promise(fim => { const s = ESPECIES[k]; let tent = 0; el.innerHTML = `<section class="q"><p class="etapa">${contexto}</p><h2 tabindex="-1">Por que o NOX do ${nomeDe(s.el)} em ${html(k)} é ${sinal(s.nox)}?</h2><div class="just">${opcoes(k).map(o => `<button type="button" class="bt" data-j="${o}">${JUST[o]}</button>`).join("")}</div><div class="q-f" role="status"></div><div class="linha q-b"></div></section>`;
    $$("[data-j]", el).forEach(b => { b.onclick = () => { tent++; if (b.dataset.j === s.regra) { tocar("certa"); $$("[data-j]", el).forEach(x => { x.disabled = true; }); b.classList.add("sim"); $(".q-f", el).innerHTML = `<div class="fb sim"><p><b>Isso mesmo.</b> ${s.nota || s.regras[0]}</p></div>`; $(".q-b", el).innerHTML = `<button type="button" class="bt pri">Guardar o par</button>`; const c = $(".q-b button", el); c.onclick = () => fim({ k, ok: true, tent }); c.focus({ preventScroll: true }); c.scrollIntoView({ block: "nearest" }); return; }
      tocar("ainda"); b.disabled = true; b.classList.add("nao"); const v = { simples: "Substância simples tem um elemento só e nenhuma carga.", ion1: "Aqui não há um átomo sozinho com carga.", soma: "A soma só é zero quando a espécie não tem carga.", ionpoli: "Essa regra vale para íons com mais de um átomo. Olhe se há carga e quantos átomos existem.", peroxido: "Não há ligação entre dois oxigênios nesta espécie.", hidreto: "Não é um metal ligado ao hidrogênio.", fluor: "Não há flúor nesta espécie." }[b.dataset.j]; $(".q-f", el).innerHTML = `<div class="fb nao"><p><b>Essa regra não explica.</b> ${v}</p></div>`; $("[data-j]:not(:disabled)", el)?.focus({ preventScroll: true }); }; });
    $("h2", el).focus({ preventScroll: true }); });
}
