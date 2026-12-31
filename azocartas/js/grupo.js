/* AzoCartas · achar o grupo funcional: tocar em um átomo dele, na própria estrutura. Vale XP na primeira vez de cada estrutura. */
import { $, $$, tocar } from "./util.js"; import { bt3d } from "./ver3d.js"; import { MOL } from "./moleculas.js"; import { FUNCOES, ditar } from "./cartas.js"; import { molecula } from "./arte.js"; import { reagir } from "./mascote.js";
const Z = 2.1, CX = 125, CY = 125;
export function acharGrupo(el, ctx, lista){
  const L = [...lista].sort((a, b) => ctx.P.grupos.includes(a) - ctx.P.grupos.includes(b)); let i = 0, foco = false;
  function abrir(){
    const k = L[i % L.length], m = MOL[k], des = g => `<svg viewBox="0 0 250 250" aria-hidden="true">${molecula(k, { cx: CX, cy: CY, z: Z, grupo: g })}</svg>`;
    el.innerHTML = `<div class="gr"><p><b>Toque em um átomo do grupo funcional.</b></p><div class="gr-m" role="group" aria-label="Estrutura ${ditar(m.cond)}"><div class="gr-s">${des(false)}</div>${m.a.map(([t, x, y], n) => `<button type="button" data-n="${n}" style="left:${(CX + x * Z) / 2.5}%;top:${(CY + y * Z) / 2.5}%" aria-label="Átomo ${n + 1}: ${t === "N" ? "nitrogênio" : t === "O" ? "oxigênio" : "carbono"}${m.a[n][4] ? " com hidrogênio" : ""}"></button>`).join("")}</div><div class="gr-r" role="status"></div><button type="button" class="bt" data-outra>Outra estrutura</button></div>`;
    $$("[data-n]", el).forEach(b => { b.onclick = () => { const ok = m.g.includes(+b.dataset.n), r = $(".gr-r", el); tocar(ok ? "certa" : "ainda"); reagir(ok);
      if (!ok) { b.classList.add("nao"); r.innerHTML = `<div class="fb nao"><p><b>Esse átomo não faz parte.</b> Procure o nitrogênio e os átomos ligados a ele.</p></div>`; return; }
      $(".gr-s", el).innerHTML = des(true); $$("[data-n]", el).forEach(x => { x.disabled = true; }); r.innerHTML = `<div class="fb sim"><p><b>É ${FUNCOES[m.f].art} ${FUNCOES[m.f].um}: ${m.nome}.</b> ${FUNCOES[m.f].porque}</p></div><p class="linha gr-3">${bt3d([k])}</p>`; if (!ctx.P.grupos.includes(k)) { ctx.P.grupos.push(k); ctx.ponto("grupo"); } $("[data-outra]", el).focus({ preventScroll: true }); }; });
    $("[data-outra]", el).onclick = () => { i++; foco = true; abrir(); }; if (foco) $("[data-n]", el).focus({ preventScroll: true });
  }
  abrir();
}
