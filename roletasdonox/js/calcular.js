/* Roletas do NOX · calculadora: a conta é feita na hora, passo a passo, como em um quadro. #/calcular ou #/calcular/KMnO4
   Com movimento reduzido nada anda sozinho: a pessoa avança cada passo pelo botão. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { resolver, formulaHTML, textoHTML, nomeDe, sinal, roteiro } from "./nox/quimica.js";
import { calmo, tocar } from "./festa.js";

const EXEMPLOS = [["H2SO4", 0, "ácido sulfúrico"], ["KMnO4", 0, "permanganato de potássio"], ["Fe2O3", 0, "óxido de ferro(III)"], ["CuSO4", 0, "sulfato de cobre(II)"], ["H2O2", 0, "água oxigenada"], ["NaH", 0, "hidreto de sódio"], ["NH4", 1, "íon amônio"], ["Cr2O7", -2, "íon dicromato"], ["Fe3O4", 0, "magnetita"]];
const cor = v => v > 0 ? "mais" : v < 0 ? "menos" : "zero", MAXB = 12;
export function montar(el, ctx, [f0, q0]){
  el.innerHTML = `<div class="cab"><h1>Calcular o NOX</h1><p>Escreva a fórmula de uma substância ou de um íon e acompanhe a conta sendo feita.</p></div>
    <form class="painel clc" id="clF"><label class="campo">Fórmula<input id="clI" name="f" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="H2SO4" aria-describedby="clA"></label>
      <label class="campo">Carga<select id="clQ">${[4, 3, 2, 1, 0, -1, -2, -3, -4].map(n => `<option value="${n}" ${n ? "" : "selected"}>${n ? sinal(n) : "0 (neutra)"}</option>`).join("")}</select></label><button class="btn pri gr">Calcular</button>
      <p class="dica" id="clA">Use maiúsculas e minúsculas como na tabela periódica: CO é monóxido de carbono, Co é cobalto. Parênteses também valem: Fe2(SO4)3.</p></form>
    <p class="linha clc-e" role="group" aria-label="Exemplos">${EXEMPLOS.map(([f, q, n]) => `<button type="button" class="btn peq" data-f="${f}" data-q="${q}" aria-label="${n}"><span>${textoHTML(f)}${q ? `<sup>${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}</sup>` : ""}</span></button>`).join("")}</p><div id="clR"></div><p class="sr" id="clS" role="status"></p>`;
  const I = $("#clI"), Q = $("#clQ"), S = $("#clR"); let relogio = 0, r = null, L = [], k = 0, anda = false, olho = null;
  const depois = (f, ms) => { clearTimeout(relogio); relogio = setTimeout(f, ms); };

  function faz(rola){
    clearTimeout(relogio); try { r = resolver(I.value, +Q.value); } catch (e) { r = null; S.innerHTML = `<p class="estado erro" role="alert">${esc(e.message)}</p>`; return; }
    L = roteiro(r); k = 0; anda = !calmo(); const cargaS = r.carga ? `<sup>${Math.abs(r.carga) > 1 ? Math.abs(r.carga) : ""}${r.carga > 0 ? "+" : "−"}</sup>` : "";
    S.innerHTML = `<section class="painel cq" aria-label="A conta"><div class="cq-q"><p class="fg">${r.grupos.length ? textoHTML(esc(r.f)) + cargaS : formulaHTML(r.partes, r.carga)}</p><div class="cq-a" id="cqA"></div><p class="cq-s" id="cqS"></p></div>
      <div class="cq-p"><h2>A conta, passo a passo</h2><ol class="passos" id="cqL"></ol><div id="cqN"></div>
      <div class="linha cq-b" role="group" aria-label="Controles da conta"><button type="button" class="btn peq" id="cqV">Voltar</button><button type="button" class="btn peq" id="cqP"></button><button type="button" class="btn peq pri" id="cqF">Avançar</button></div></div></section>`;
    $("#cqV").onclick = () => { anda = false; vai(Math.max(0, k - 1), false); }; $("#cqF").onclick = () => { anda = false; vai(k < L.length ? k + 1 : k, true); };
    $("#cqP").onclick = () => { if (k >= L.length) { anda = !calmo(); vai(calmo() ? 1 : 0, true); if (anda) depois(segue, 700); } else { anda = !anda; pintaBotoes(); if (anda) segue(); else { clearTimeout(relogio); vai(k, false); } } };
    vai(calmo() ? 1 : 0, false); const cena = $(".cq", S); if (rola) cena.scrollIntoView({ block: innerHeight < cena.offsetHeight + 80 ? "start" : "center", behavior: calmo() ? "auto" : "smooth" });
    if (olho) olho.disconnect(); if (anda) { olho = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) { olho.disconnect(); if (anda && !k) depois(segue, 900); } }, { threshold: 0.35 }); olho.observe(cena); } // a conta espera a pessoa chegar até ela
  }
  const segue = () => { if (!S.isConnected || !anda) return; if (k < L.length) vai(k + 1, true); };
  function pintaBotoes(){ const fim = k >= L.length; $("#cqP").textContent = fim ? "Fazer de novo" : anda ? "Pausar" : "Continuar sozinho"; $("#cqP").hidden = !fim && calmo(); $("#cqV").disabled = k <= (calmo() ? 1 : 0); $("#cqF").disabled = fim; }
  /* desenha o quadro com n passos feitos; o último é encenado quando anima = true */
  function vai(n, anima){
    clearTimeout(relogio); k = n; anima = anima && !calmo(); const feitos = L.slice(0, n), atual = L[n - 1], sabe = new Set(feitos.filter(p => p.el).map(p => p.el)), somou = feitos.some(p => p.tipo === "conta" || p.tipo === "unico"), fim = n === L.length;
    $("#cqA").innerHTML = r.partes.map(([e, q]) => { const v = r.nox.get(e), s = sabe.has(e), agora = atual && atual.el === e, b = Math.min(q, MAXB);
      return `<div class="cq-c ${agora ? "agora" : ""}"><b class="cq-e">${e}</b><small>${esc(nomeDe(e))}</small><div class="cq-o">${Array.from({ length: b }, (_, i) => `<i class="${s ? cor(v) : ""} ${agora && anima ? "novo" : ""}" style="--d:${Math.round(i * Math.min(160, 900 / b))}ms"><span>${s ? sinal(v) : "?"}</span></i>`).join("")}</div>${q > b ? `<small>e mais ${q - b}</small>` : ""}<p class="cq-t">${s ? `${q} × (${sinal(v)}) = <b>${sinal(Math.round(q * v))}</b>` : somou && r.incognita === e ? `${q > 1 ? q + " × " : ""}x` : `${q} ${q > 1 ? "átomos" : "átomo"}`}</p></div>`; }).join("");
    $("#cqS").innerHTML = r.partes.length === 1 ? "" : fim ? `${r.partes.map(([e, q]) => `<span class="${cor(r.nox.get(e))}">${sinal(Math.round(q * r.nox.get(e)))}</span>`).join(" ")} = <b>${sinal(r.carga)}</b> ✓` : somou ? r.conta : ""; $("#cqS").classList.toggle("novo", !!(anima && atual && (atual.tipo === "conta" || fim)));
    const O = $("#cqL"); O.innerHTML = feitos.map((p, i) => `<li value="${i + 1}" ${i === n - 1 ? 'class="agora"' : ""}>${p.t}</li>`).join(""); $("#cqN").innerHTML = fim ? `${r.nota ? `<p class="estado aviso">${r.nota}</p>` : ""}<p class="dica">A conta segue as regras do NOX. Ela não confere se a substância existe.</p>` : ""; pintaBotoes(); $(".cq", S).classList.toggle("fim", fim);
    if (!atual) return; $("#clS").textContent = `Passo ${n} de ${L.length}. ${atual.t}`;
    const acaba = () => { if (fim) { tocar("certa"); if (ctx.mago) ctx.mago.dizer("Pronto, a conta fechou! Quer tentar com outra fórmula?"); } else if (anda) depois(segue, 1300); };
    if (!anima) return acaba();
    const li = O.lastElementChild; let i = 0; li.classList.add("escreve"); tocar("tique"); // escreve a frase letra por letra; o texto inteiro já ocupa o lugar, para nada pular
    const letra = () => { if (!li.isConnected) return; i += 1; li.innerHTML = `${esc(atual.t.slice(0, i))}<span class="cq-x">${esc(atual.t.slice(i))}</span>`; if (i < atual.t.length) depois(letra, 24); else { li.classList.remove("escreve"); li.textContent = atual.t; acaba(); } }; letra();
  }
  /* o exemplo é digitado no campo, como se alguém estivesse escrevendo */
  function exemplo(f, q){ clearTimeout(relogio); anda = false; Q.value = q; if (calmo()) { I.value = f; return faz(true); } S.innerHTML = ""; let i = 0; const t = () => { if (!I.isConnected) return; I.value = f.slice(0, ++i); depois(i < f.length ? t : () => faz(true), i < f.length ? 130 : 350); }; t(); }
  $("#clF").onsubmit = e => { e.preventDefault(); faz(true); }; I.oninput = () => { if (r) { anda = false; clearTimeout(relogio); if ($("#cqL")) vai(k, false); } };
  $$("[data-f]", el).forEach(b => b.onclick = () => exemplo(b.dataset.f, b.dataset.q));
  I.value = f0 || "H2SO4"; if ([...Q.options].some(o => o.value === String(q0))) Q.value = q0; faz();
  return { desmontar(){ anda = false; if (olho) olho.disconnect(); clearTimeout(relogio); } };
}
