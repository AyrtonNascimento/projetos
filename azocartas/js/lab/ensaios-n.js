/* AzoCartas · testes das funções nitrogenadas, os mesmos do NitrogenoDados 3D (os outros vêm de organica/js/ensaios.js). Cada um: (el, b, C) → monta em el; C.fez(id) registra.
   ph-amina: fração da amina na forma livre, pela equação de Henderson-Hasselbalch, com pKa tabelado do ácido conjugado (25 °C).
   adubo: massa de cada adubo para uma mesma massa de nitrogênio, calculada pelas massas molares. */
import { $, $$, esc, num } from "../../../geometriamolecular/js/util.js";

/* pKa do ácido conjugado (a amina com um H⁺ a mais), a 25 °C, arredondado */
export const PKA = { trimetilamina: 9.8, metanamina: 10.6, piridina: 5.2, anilina: 4.6 };
/* fração livre (sem carga) da amina em um pH */
export const livre = (pka, ph) => 1 / (1 + 10 ** (pka - ph));
/* "1 em 2 mil": dois algarismos significativos */
export function umEm(f){
  const x = 1 / f; if (f > 0.995) return "mais de 99% das moléculas"; if (x < 10) return `${num(f * 100, 0)}% das moléculas`;
  const p = 10 ** (Math.floor(Math.log10(x)) - 1), v = Math.round(x / p) * p;
  return `1 em cada ${v >= 1e9 ? `${num(v / 1e9, 1)} ${v >= 2e9 ? "bilhões" : "bilhão"}` : v >= 1e6 ? `${num(v / 1e6, 1)} ${v >= 2e6 ? "milhões" : "milhão"}` : v >= 1000 ? `${num(v / 1000, 1)} mil` : num(v, 0)}`;
}
const LUGARES = [[2.5, "suco de limão"], [3, "vinagre"], [6.5, "carne do peixe"], [10, "água com sabão"]];

function ph(el, b, C){
  const ids = b.l || Object.keys(PKA), W = 520, H = 250, mE = 46, mB = 40, mT = 12, mD = 14, X = v => mE + (v - 2) * (W - mE - mD) / 10, Y = f => mT + (1 - f) * (H - mT - mB); let id = ids[0], v = 6.5;
  el.innerHTML = `<div class="ativ"><p><b>Mude o pH e veja quanto da amina fica livre, pronta para evaporar.</b></p><div class="seg" role="group" aria-label="Substância">${ids.map(k => `<button type="button" data-s="${k}">${esc(C.ctx.est(k).nome)}</button>`).join("")}</div>
    <label class="campo rg-c">pH da água<input type="range" min="2" max="12" step="0.5" value="${v}"></label><p class="linha"><output class="rg-t"></output>${LUGARES.map(([p, t]) => `<button type="button" class="btn peq" data-v="${p}">${t}</button>`).join("")}</p>
    <div class="ph-g"><svg viewBox="0 0 ${W} ${H}" role="img"></svg><div data-r role="status"></div></div>
    <p class="dica">Cálculo pela equação de Henderson-Hasselbalch, com valores tabelados a 25 °C, arredondados. O pH do limão, do vinagre, do peixe e do sabão é aproximado. O modelo trata a carne do peixe como se fosse só água.</p></div>`;
  const r = $("input", el);
  const ver = () => {
    const k = PKA[id], f = livre(k, v), nome = C.ctx.est(id).nome, pts = Array.from({ length: 101 }, (_, i) => 2 + i / 10).map(p => `${X(p).toFixed(1)},${Y(livre(k, p)).toFixed(1)}`).join(" ");
    $$("[data-s]", el).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.s === id))); $$("[data-v]", el).forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.v === v)));
    r.value = v; r.setAttribute("aria-valuetext", `pH ${num(v, 1)}`); $(".rg-t", el).textContent = `pH ${num(v, 1)}`;
    const s = $("svg", el); s.setAttribute("aria-label", `Gráfico da fração livre de ${nome} de acordo com o pH. No pH ${num(v, 1)}: ${umEm(f)}.`);
    s.innerHTML = `${[0, 0.25, 0.5, 0.75, 1].map(y => `<line x1="${mE}" x2="${W - mD}" y1="${Y(y)}" y2="${Y(y)}" stroke="#dfe4e8"/><text x="${mE - 6}" y="${Y(y) + 4}" text-anchor="end">${y * 100}%</text>`).join("")}${[2, 4, 6, 8, 10, 12].map(p => `<text x="${X(p)}" y="${H - mB + 18}" text-anchor="middle">${p}</text>`).join("")}<text x="${(mE + W - mD) / 2}" y="${H - 4}" text-anchor="middle">pH</text><polyline points="${pts}" fill="none" stroke="#2553c4" stroke-width="3"/><line x1="${X(v)}" x2="${X(v)}" y1="${mT}" y2="${H - mB}" stroke="#1b2126" stroke-dasharray="4 4"/><circle cx="${X(v)}" cy="${Y(f)}" r="7" fill="#b3261e" stroke="#fff" stroke-width="2"/>`;
    $("[data-r]", el).innerHTML = `<div class="estado neutro"><b>Forma livre, sem carga: ${umEm(f)}.</b> ${f < 0.5 ? "A maior parte está com um H⁺ a mais e carga positiva, presa na água." : "A maior parte está sem carga e pode passar para o ar."}</div>`;
  };
  r.oninput = () => { v = +r.value; ver(); C.fez("ph-amina"); };
  $$("[data-v]", el).forEach(x => x.onclick = () => { v = +x.dataset.v; ver(); C.fez("ph-amina"); }); $$("[data-s]", el).forEach(x => x.onclick = () => { id = x.dataset.s; ver(); C.fez("ph-amina"); }); ver();
}

/* [nome, fórmula, massa molar, átomos de N] */
export const ADUBOS = [["Ureia", "CO(NH₂)₂", 60.06, 2], ["Nitrato de amônio", "NH₄NO₃", 80.04, 2], ["Sulfato de amônio", "(NH₄)₂SO₄", 132.14, 2], ["Nitrato de potássio", "KNO₃", 101.1, 1]];
export const teorN = ([, , M, n]) => n * 14.007 / M;
function adubo(el, b, C){
  let kg = 50; const max = 100 / Math.min(...ADUBOS.map(teorN));
  el.innerHTML = `<div class="ativ"><p><b>Escolha quanto nitrogênio a lavoura precisa e compare a massa de cada adubo.</b></p><label class="campo rg-c">Nitrogênio (N)<input type="range" min="10" max="100" step="5" value="${kg}"></label><p class="linha"><output class="rg-t"></output></p><div data-r></div><p class="dica">Conta feita com as massas molares das substâncias puras. O adubo do saco tem um pouco menos nitrogênio: leia o rótulo. A quantidade certa para uma lavoura depende da análise do solo.</p></div>`;
  const r = $("input", el), ver = () => { $(".rg-t", el).textContent = `${kg} kg de N`; r.setAttribute("aria-valuetext", `${kg} quilos de nitrogênio`);
    $("[data-r]", el).innerHTML = `<div class="rola"><table class="tab"><thead><tr><th scope="col">Adubo</th><th scope="col">Massa molar</th><th scope="col">N na massa</th><th scope="col">Quanto usar</th></tr></thead><tbody>${ADUBOS.map(a => { const m = kg / teorN(a); return `<tr><th scope="row">${a[0]}<br><small>${a[1]}</small></th><td>${num(a[2], 0)} g/mol</td><td>${num(teorN(a) * 100, 0)}%</td><td><span class="sol-b"><i style="left:0;width:${m / max * 100}%"></i></span> <b>${num(m, 0)} kg</b></td></tr>`; }).join("")}</tbody></table></div>`; };
  r.oninput = () => { kg = +r.value; ver(); C.fez("adubo"); }; ver();
}
export const ENSAIOS_N = { "ph-amina": ph, adubo };
