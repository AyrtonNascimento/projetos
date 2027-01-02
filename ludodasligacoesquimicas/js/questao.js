/* Ludo das Ligações Químicas · uma questão do banco na tela (múltipla escolha, verdadeiro ou falso, classificação e associação).
   A resposta certa só aparece depois da tentativa. O modelo 3D (quando a questão tem molécula) abre dentro da própria questão.
   mostrarQuestao(box, q, { treino, aoResponder(ok, primeira), rotulo }) → { desmontar } */
import { esc, tocar } from "./util.js";
import { embaralhar } from "../../geometriamolecular/js/util.js";
import { TEMAS } from "./cartas.js";
import { DICAS } from "./carta.js";
import { MOD_DO_TEMA } from "./conteudo/modulos.js";

export { NIVEIS, FORMATOS, TIPOS_Q, XP_NIVEL, conferir } from "./conteudo/regras-questoes.js";
import { NIVEIS, FORMATOS, conferir } from "./conteudo/regras-questoes.js";

let seq = 0;
export function mostrarQuestao(box, q, o = {}){
  const id = "q" + (++seq), alts = q.f === "me" ? embaralhar(q.a.slice()) : null, direita = q.f === "assoc" ? embaralhar(q.pares.map(x => x[1])) : null;
  let tentativas = 0, cena = null, fim = false;
  const cab = `<p class="q-meta"><span class="q-selo">${esc(NIVEIS[q.n])}</span> <span>${esc(TEMAS[q.t] || q.t)}</span> · <span>${esc(FORMATOS[q.f])}</span>${q.o === "a" ? " · autoral" : ""}${q.o === "p" ? " · questão do professor" : ""}${o.rotulo ? ` · ${esc(o.rotulo)}` : ""}</p>`;
  const corpo = () => {
    if (q.f === "me") return `<div class="carta-alts" role="group" aria-labelledby="${id}p">${alts.map(a => `<button type="button" class="alt" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div>`;
    if (q.f === "vf") return `<div class="carta-alts q-vf" role="group" aria-labelledby="${id}p"><button type="button" class="alt" data-v="1">Verdadeiro</button><button type="button" class="alt" data-v="0">Falso</button></div>`;
    const sel = (i, ops, rot) => `<select id="${id}s${i}" aria-label="${esc(rot)}"><option value="">Escolha…</option>${ops.map((x, k) => `<option value="${k}">${esc(x)}</option>`).join("")}</select>`;
    const linhas = q.f === "classif" ? q.itens.map((x, i) => `<li class="q-li" data-i="${i}"><label for="${id}s${i}">${esc(x[0])}</label>${sel(i, q.grupos, "Grupo de " + x[0])}<span class="q-marca" aria-hidden="true"></span></li>`)
                                     : q.pares.map((x, i) => `<li class="q-li" data-i="${i}"><label for="${id}s${i}">${esc(x[0])}</label>${sel(i, direita, "Par de " + x[0])}<span class="q-marca" aria-hidden="true"></span></li>`);
    return `<ul class="q-lista">${linhas.join("")}</ul><p><button type="button" class="bt" data-a="conferir">Conferir</button></p>`;
  };
  box.innerHTML = `<article class="questao cartao" data-q="${esc(q.id)}" aria-labelledby="${id}p">${cab}<p class="q-p" id="${id}p">${esc(q.p)}</p>
    ${q.m ? `<p><button type="button" class="bt sec" data-a="ver3d" aria-expanded="false">🧬 Ver o modelo 3D</button></p><div class="q-3d c3d-slot" hidden></div>` : ""}
    <div class="q-corpo">${corpo()}</div>
    ${o.treino || o.dica ? `<p><button type="button" class="bt sutil" data-a="dica">💡 Dica</button></p><p class="q-dica" hidden></p>` : ""}
    <div class="q-fb" role="status" aria-live="polite"></div></article>`;
  const A = box.querySelector(".questao"), fb = A.querySelector(".q-fb");
  const ler = () => {
    if (q.f === "classif" || q.f === "assoc") { const v = [...A.querySelectorAll(".q-li select")].map(s => s.value === "" ? null : +s.value); if (v.some(x => x === null)) return undefined;
      return q.f === "classif" ? v : v.map(k => direita[k]); }
  };
  const resultado = (ok, r, b) => {
    tentativas++; const primeira = tentativas === 1;
    if (q.f === "me" || q.f === "vf") A.querySelectorAll(".alt").forEach(y => { const certa = q.f === "me" ? y.dataset.v === q.a[0] : (y.dataset.v === "1") === q.v;
      if (ok || !o.treino) { y.disabled = true; if (certa) y.classList.add("certa"); } if (y === b && !ok) { y.classList.add("errada"); y.disabled = true; } });
    else A.querySelectorAll(".q-li").forEach((li, i) => { const bom = q.f === "classif" ? r[i] === q.itens[i][1] : r[i] === q.pares[i][1]; li.classList.toggle("ok", bom); li.classList.toggle("nao", !bom);
      li.querySelector(".q-marca").textContent = bom ? "✔" : "✘"; if (ok || !o.treino) { li.querySelector("select").disabled = true;
        if (!bom) li.querySelector(".q-marca").textContent = "✘ " + (q.f === "classif" ? q.grupos[q.itens[i][1]] : q.pares[i][1]); } });
    tocar(ok ? "certa" : "errada");
    const final = ok || !o.treino, mod = MOD_DO_TEMA[q.t];
    fb.innerHTML = `<p class="${ok ? "q-ok" : "q-nao"}"><b>${ok ? "Certo!" : final ? "Não foi desta vez." : "Ainda não. Leia a explicação e tente de novo."}</b></p>${final || tentativas >= 2 ? `<p>${esc(q.e)}</p>` : ""}
      ${!ok && mod ? `<p class="mini">Para estudar: <a href="#/aprender/${mod}">módulo do Aprender sobre ${esc((TEMAS[q.t] || "").toLowerCase())}</a>.</p>` : ""}`;
    if (final) { fim = true; A.querySelector("[data-a=conferir]")?.setAttribute("hidden", ""); const d = A.querySelector("[data-a=dica]"); if (d) d.parentElement.hidden = true; }
    o.aoResponder?.(ok, primeira, final);
  };
  A.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || fim) { if (b?.dataset.a === "ver3d") abrir3D(b); return; }
    if (b.classList.contains("alt")) { const r = q.f === "me" ? b.dataset.v : b.dataset.v === "1"; resultado(conferir(q, r), r, b); }
    else if (b.dataset.a === "conferir") { const r = ler(); if (r === undefined) { fb.innerHTML = `<p class="q-nao">Escolha uma opção em cada linha antes de conferir.</p>`; return; } resultado(conferir(q, r), q.f === "classif" ? r : r, null); }
    else if (b.dataset.a === "dica") { const d = A.querySelector(".q-dica"); d.hidden = false; d.textContent = DICAS[q.t] || "Releia a pergunta e pense no que acontece com os elétrons de valência."; b.disabled = true; }
    else if (b.dataset.a === "ver3d") abrir3D(b);
  });
  async function abrir3D(b){
    const slot = A.querySelector(".q-3d"), abrir = slot.hidden; slot.hidden = !abrir; b.setAttribute("aria-expanded", String(abrir)); b.textContent = abrir ? "🧬 Fechar o modelo 3D" : "🧬 Ver o modelo 3D";
    if (abrir && !cena) { slot.innerHTML = `<p class="mini">Carregando o modelo 3D…</p>`;
      try { const { molecula3D } = await import("./moleculas.js"); slot.innerHTML = ""; cena = await molecula3D(slot, q.m); if (!cena) slot.innerHTML = `<p class="mini">O modelo desta substância não está disponível agora.</p>`; }
      catch (err) { slot.innerHTML = `<p class="mini">Não foi possível abrir o modelo 3D (${esc(err.message)}).</p>`; } }
  }
  return { desmontar(){ cena?.destruir?.(); cena = null; }, get respondida(){ return fim; } };
}
