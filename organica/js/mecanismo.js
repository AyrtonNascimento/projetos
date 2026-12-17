/* Mecanismos passo a passo: quadros com as espécies e setas curvas (cada seta = um par de elétrons). */
import { pecas, limites, ESTILO_LIG, ESTILO_TXT, U } from "./desenho2d.js";

/* q: quadros { esp:[ids], setas:[[de,para]] , t }. "2" = átomo numerado 2; "2-3" = ligação entre eles. */
export const MECANISMOS = {
  sn2: { t: "SN2: hidróxido e bromoetano", q: [
    { esp: ["hidroxido", "bromoetano"], setas: [["1", "2"], ["2-3", "3"]], t: "O hidróxido, rico em elétrons (nucleófilo), ataca o carbono pelo lado oposto ao bromo. Ao mesmo tempo, o par de elétrons da ligação C–Br vai para o bromo. É uma etapa só." },
    { esp: ["etanol", "brometo"], setas: [], t: "Forma-se o etanol e sai o brometo. Como as duas partículas participam da etapa, a velocidade depende da concentração das duas. Se o carbono for quiral, a configuração se inverte." }] },
  sn1: { t: "SN1: água e 2-bromo-2-metilpropano", q: [
    { esp: ["tbuBr"], setas: [["2-3", "3"]], t: "Etapa lenta: a ligação C–Br se rompe sozinha e o bromo leva o par de elétrons. Só o haleto participa, por isso a velocidade depende apenas dele." },
    { esp: ["tbuMais", "agua"], setas: [["1", "2"]], t: "O carbocátion terciário é o mais estável entre os simples. Ele é plano, e a água pode atacar por qualquer um dos lados." },
    { esp: ["tbuOH2", "agua2"], setas: [["4", "5", -1], ["1-5", "1"]], t: "Outra molécula de água retira um H⁺ do oxigênio com carga positiva." },
    { esp: ["tbuOH", "hidronio"], setas: [], t: "Resta o 2-metilpropan-2-ol. Se o carbono atacado fosse quiral, sairia uma mistura das duas configurações." }] },
  trans: { t: "Transesterificação em meio básico (biodiesel)", q: [
    { esp: ["metoxido", "ester"], setas: [["1", "2"], ["2-3", "3"]], t: "O íon metóxido ataca o carbono da carbonila. Os elétrons da ligação pi vão para o oxigênio. O éster do quadro representa uma das três cadeias do óleo." },
    { esp: ["tetraedrico"], setas: [["3", "2-3"], ["2-4", "4"]], t: "Intermediário tetraédrico: o carbono passou de sp² a sp³. A carbonila se refaz e expulsa o grupo alcóxido." },
    { esp: ["esterMetilico", "etoxido"], setas: [], t: "O novo éster metílico é o biodiesel. O alcóxido que saiu retira H⁺ do metanol, forma o álcool (no óleo, o glicerol) e refaz o metóxido, que volta a reagir." }] },
  sear: { t: "Nitração do benzeno (substituição eletrofílica aromática)", q: [
    { esp: ["benzeno", "nitronio"], setas: [["3-4", "1"], ["1-2", "2"]], t: "O ácido sulfúrico e o ácido nítrico formam o íon nitrônio, NO₂⁺, pobre em elétrons (eletrófilo). Um par de elétrons do anel ataca o nitrogênio. É a etapa lenta, porque o anel perde a aromaticidade." },
    { esp: ["arenio", "agua2"], setas: [["4", "5", -1], ["3-5", "3-6"]], t: "O intermediário tem carga positiva, espalhada por ressonância. Uma base retira o H do carbono que recebeu o grupo nitro, e os elétrons da ligação C–H voltam para o anel." },
    { esp: ["nitrobenzeno", "hidronio"], setas: [], t: "O anel volta a ser aromático. Por isso o benzeno sofre substituição, e não adição." }] }
};
export function quadro(E, { esp, setas }){
  let x0 = 0; const partes = [], pos = {}, lig = {}; let alt = 0;
  const caixas = esp.map(id => { const m = E.especies[id], b = limites(m, 34); alt = Math.max(alt, b[3]); return { m, b }; });
  caixas.forEach(({ m, b }, k) => {
    if (k) { partes.push(`<text x="${x0 + 12}" y="${alt / 2 + 7}" text-anchor="middle" font-size="24" fill="#4a545c">+</text>`); x0 += 24; }
    const dx = x0 - b[0], dy = alt / 2 - (b[1] + b[3] / 2), p = pecas(m, { comH: m.atomos.length < 2 });
    partes.push(`<g transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)})"><g ${ESTILO_LIG}>${p.ligacoes}</g><g ${ESTILO_TXT}>${p.atomos}</g></g>`);
    m.atomos.forEach(a => { if (a.n) pos[a.n] = [a.x * U + dx, a.y * U + dy]; });
    m.ligacoes.forEach(l => { const a = m.atomos[l.a], c = m.atomos[l.b]; if (a.n && c.n) lig[[a.n, c.n].sort().join("-")] = 1; });
    x0 += b[2];
  });
  const ponto = s => { const n = s.split("-"); return n.length > 1 ? [(pos[n[0]][0] + pos[n[1]][0]) / 2, (pos[n[0]][1] + pos[n[1]][1]) / 2] : pos[s]; };
  const cen = Object.values(pos).reduce((s, p) => [s[0] + p[0] / Object.keys(pos).length, s[1] + p[1] / Object.keys(pos).length], [0, 0]);
  const arcos = setas.map(([d, p, inv = 1]) => {
    const A = ponto(d), B = ponto(p), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L], mx = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const lado = L > 60 ? (n[1] < 0 ? 1 : -1) : ((mx[0] - cen[0]) * n[0] + (mx[1] - cen[1]) * n[1] >= 0 ? 1 : -1), h = Math.max(L < 40 ? 15 : 26, Math.min(58, L * 0.5)) * lado * inv, C = [mx[0] + n[0] * h, mx[1] + n[1] * h];
    const corta = (P, r) => { const l = Math.hypot(C[0] - P[0], C[1] - P[1]) || 1; return [P[0] + (C[0] - P[0]) * r / l, P[1] + (C[1] - P[1]) * r / l]; }, a = corta(A, d.includes("-") ? 4 : 15), b = corta(B, p.includes("-") ? 6 : 16);
    return `<path d="M${a.map(v => v.toFixed(1))} Q${C.map(v => v.toFixed(1))} ${b.map(v => v.toFixed(1))}" fill="none" stroke="#c2312b" stroke-width="2.4" marker-end="url(#mcP)"/>`;
  }).join("");
  return `<svg viewBox="-6 -14 ${(x0 + 12).toFixed(0)} ${(alt + 28).toFixed(0)}" style="max-width:${Math.round(x0 * 1.5)}px" aria-hidden="true"><defs><marker id="mcP" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 8 4 0 8z" fill="#c2312b"/></marker></defs>${partes.join("")}${arcos}</svg>`;
}
export function montarMecanismo(el, E, id){
  const M = MECANISMOS[id]; let k = 0;
  const des = () => {
    el.innerHTML = `<div class="mec"><h3>${M.t}</h3><div class="mec-q">${quadro(E, M.q[k])}</div><p aria-live="polite"><b>Passo ${k + 1} de ${M.q.length}.</b> ${M.q[k].t}</p>
      <p class="linha"><button type="button" class="btn peq" data-p="-1" ${k ? "" : "disabled"}>Passo anterior</button><button type="button" class="btn peq" data-p="1" ${k < M.q.length - 1 ? "" : "disabled"}>Próximo passo</button></p><p class="dica">Cada seta curva mostra o caminho de um par de elétrons: sai de onde ele está e aponta para onde vai.</p></div>`;
    el.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { const d = +b.dataset.p; k += d; des(); const n = el.querySelector(`[data-p="${d}"]:not(:disabled)`) || el.querySelector("[data-p]:not(:disabled)"); if (n) n.focus(); });
  }; des();
}
