/* Gráficos das unidades: linhas por número de carbonos e barras de temperatura. SVG, com tabela equivalente. */
import { $, $$, esc, num } from "../../geometriamolecular/js/util.js";
import { SERIES } from "./propriedades.js";
const T = v => num(v, 0).replace("-", "−") + " °C";

/* linhas: temperatura de ebulição × número de carbonos. chaves = séries à mostra */
export function linhas(el, chaves, { titulo = "Temperatura de ebulição e número de carbonos", agua = false } = {}){
  const W = 620, H = 340, mE = 52, mD = 92, mT = 14, mB = 44, min = -180, max = 180, X = n => mE + (n - 1) * (W - mE - mD) / 5, Y = v => mT + (max - v) * (H - mT - mB) / (max - min);
  const S = chaves.map(k => SERIES[k]);
  // nomes no fim das linhas, afastados para não se sobrepor
  const fim = S.map((s, i) => ({ i, y: Y(s.pe.at(-1)), x: X(s.pe.length) })).sort((a, b) => a.y - b.y); fim.forEach((f, i) => { if (i && f.y - fim[i - 1].y < 17) f.y = fim[i - 1].y + 17; });
  el.innerHTML = `<figure class="graf"><figcaption>${titulo}</figcaption><div class="graf-leg">${S.map(s => `<span><i style="background:${s.cor}"></i>${s.nome}</span>`).join("")}</div>
    <div class="graf-cx"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}. Os valores estão na tabela logo abaixo.">
    ${[-150, -100, -50, 0, 50, 100, 150].map(v => `<line x1="${mE}" x2="${W - mD}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 0 ? "#b6c0c7" : "#e6eaed"}"/><text x="${mE - 8}" y="${Y(v) + 4}" text-anchor="end">${String(v).replace("-", "−")}</text>`).join("")}
    ${agua ? `<line x1="${mE}" x2="${W - mD}" y1="${Y(100)}" y2="${Y(100)}" stroke="#4a545c" stroke-dasharray="5 4"/><text x="${mE + 6}" y="${Y(100) - 6}">água, 100 °C</text>` : ""}
    ${[1, 2, 3, 4, 5, 6].map(n => `<text x="${X(n)}" y="${H - mB + 20}" text-anchor="middle">${n}</text>`).join("")}<text x="${(mE + W - mD) / 2}" y="${H - 4}" text-anchor="middle">Número de carbonos da cadeia</text><text x="${mE - 8}" y="${mT + 2}" text-anchor="end">°C</text>
    <line class="gf-mira" y1="${mT}" y2="${H - mB}" stroke="#8d99a1" hidden/>
    ${S.map(s => `<polyline points="${s.pe.map((v, i) => `${X(i + 1)},${Y(v)}`).join(" ")}" fill="none" stroke="${s.cor}" stroke-width="2"/>${s.pe.map((v, i) => `<circle cx="${X(i + 1)}" cy="${Y(v)}" r="4.5" fill="${s.cor}" stroke="#fff" stroke-width="2"/>`).join("")}`).join("")}
    ${fim.map(f => `<text x="${W - mD + 12}" y="${f.y + 4}" class="gf-nome">${S[f.i].nome}</text>${S[f.i].pe.length < 6 ? `<line x1="${f.x + 6}" x2="${W - mD + 8}" y1="${Y(S[f.i].pe.at(-1))}" y2="${f.y}" stroke="#b6c0c7" stroke-dasharray="2 3"/>` : ""}`).join("")}
    ${[1, 2, 3, 4, 5, 6].map(n => `<rect class="gf-alvo" data-n="${n}" x="${X(n) - 46}" y="${mT}" width="92" height="${H - mT - mB}" fill="transparent"/>`).join("")}</svg><div class="gf-dica" hidden></div></div>
    <details><summary>Ver os valores em tabela</summary><div class="rola"><table class="tab"><thead><tr><th scope="col">Carbonos</th>${S.map(s => `<th scope="col">${s.nome}</th>`).join("")}</tr></thead><tbody>${[0, 1, 2, 3, 4, 5].map(i => `<tr><th scope="row">${i + 1}</th>${S.map(s => `<td>${s.pe[i] === undefined ? "—" : `${T(s.pe[i])}<br><small>${s.ex[i]}</small>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>
    <p class="dica">Cadeias normais com o grupo na ponta, a 1 atm. Valores arredondados. Fonte: PubChem.</p></figure>`;
  const d = $(".gf-dica", el), mira = $(".gf-mira", el);
  $$(".gf-alvo", el).forEach(r => {
    const mostra = () => { const n = +r.dataset.n; d.innerHTML = `<b>${n} ${n > 1 ? "carbonos" : "carbono"}</b>` + S.filter(s => s.pe[n - 1] !== undefined).map(s => [s, s.pe[n - 1]]).sort((a, b) => b[1] - a[1]).map(([s, v]) => `<span><i style="background:${s.cor}"></i>${s.nome}: ${T(v)}</span>`).join(""); d.hidden = false; d.style.left = n < 4 ? `${(X(n) + 14) / W * 100}%` : ""; d.style.right = n < 4 ? "" : `${(W - X(n) + 14) / W * 100}%`; mira.removeAttribute("hidden"); mira.setAttribute("x1", X(n)); mira.setAttribute("x2", X(n)); };
    r.addEventListener("pointerenter", mostra); r.addEventListener("click", mostra);
  });
  $(".graf-cx", el).addEventListener("pointerleave", () => { d.hidden = true; mira.setAttribute("hidden", ""); });
}
/* barras horizontais a partir do zero: itens [{nome, v, cor}] em °C */
export function barras(itens, rotulo = "Temperatura de ebulição"){
  const v = itens.map(i => i.v), min = Math.min(0, ...v), max = Math.max(0, ...v), k = 100 / (max - min || 1), z = -min * k;
  return `<div class="bars" role="img" aria-label="${esc(rotulo + ": " + itens.map(i => `${i.nome}, ${T(i.v)}`).join("; "))}">${itens.map(i => `<div class="bar"><span>${esc(i.nome)}</span><div><i style="left:${i.v < 0 ? z + i.v * k : z}%;width:${Math.max(0.6, Math.abs(i.v) * k)}%;background:${i.cor || "#4a545c"}"></i><em style="left:${z}%"></em></div><b>${T(i.v)}</b></div>`).join("")}</div>`;
}
export { T };
