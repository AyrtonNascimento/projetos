/* SeparaLab 360° · Curvas de aquecimento e resfriamento (seção 40) */
import { $, $$, esc, t, fmt, embaralhar, pontuar, registrar, aviso, ehSuperior } from "./util.js?v=20261226r";
import { tEbulicao } from "./materiais.js?v=20261226r";
import { classificar } from "./motor.js?v=20261226r";
import { criarVisor } from "./desenho.js?v=20261226r";

/* segmentos: [Tinicial, Tfinal, duração (s), estado, explicação] */
function agua(P = 1){
  const m = 100, W = 200, te = tEbulicao("agua", P), d = (J) => J / W;
  return [[-20, 0, d(m * 2.09 * 20), "s", "Gelo aquecendo: as partículas vibram mais, mas continuam organizadas."],
    [0, 0, d(m * 334), "s+l", "Fusão: patamar. O calor rompe a organização do sólido; a temperatura não muda enquanto houver gelo."],
    [0, te, d(m * 4.18 * te), "l", "Água líquida aquecendo: as partículas se movem mais rápido."],
    [te, te, d(m * 2257), "l+g", `Ebulição: patamar a ${fmt(te, 1)} °C (${String(P).replace(".", ",")} atm). O calor separa as partículas, que viram vapor.`],
    [te, te + 20, d(m * 2.0 * 20), "g", "Vapor aquecendo (em recipiente fechado)."]];
}
const CURVAS = {
  pura: { nome: "Substância pura (água, 1 atm)", seg: () => agua(1), tipo: "pura", resumo: "Dois patamares: a temperatura fica constante na fusão e na ebulição." },
  pressao: { nome: "Água pura em La Paz (0,65 atm)", seg: () => agua(0.65), tipo: "pura", resumo: "Também tem patamares, mas a ebulição ocorre a uma temperatura menor, porque a pressão externa é menor." },
  mistura: { nome: "Mistura comum (água + sal, 10 g/100 g)", tipo: "mistura", resumo: "Sem patamares de fusão e de ebulição: elas ocorrem numa faixa de temperatura (modelo ideal, esquemático).",
    seg: () => [[-30, -21.1, 60, "s", "Gelo e sal sólidos aquecendo."], [-21.1, -21.1, 50, "s+l", "Começa a fundir a porção eutética (gelo + sal), a −21,1 °C."], [-21.1, -6.4, 220, "s+l", "Faixa de fusão: o gelo vai derretendo e diluindo a salmoura; a temperatura sobe."], [-6.4, 101.8, 230, "l", "Solução líquida aquecendo."], [101.8, 107, 900, "l+g", "Faixa de ebulição: a água sai, o sal concentra e a temperatura sobe (ebulioscopia)."]] },
  eutetica: { nome: "Mistura eutética (solda Sn-Pb 63/37)", tipo: "eutetica", resumo: "Patamar na fusão (183 °C), como se fosse pura; a ebulição (acima de 1700 °C) ocorreria numa faixa.",
    seg: () => [[25, 183, 300, "s", "Liga sólida aquecendo."], [183, 183, 200, "s+l", "Fusão eutética: patamar a 183 °C, os dois sólidos fundem juntos."], [183, 300, 220, "l", "Liga líquida aquecendo."]] },
  azeotropica: { nome: "Mistura azeotrópica (etanol 95,6% + água)", tipo: "azeotropica", resumo: "Patamar na ebulição (78,15 °C), como se fosse pura: o vapor tem a mesma composição do líquido, e por isso a destilação não separa.",
    seg: () => [[20, 78.15, 260, "l", "Líquido aquecendo."], [78.15, 78.15, 600, "l+g", "Ebulição azeotrópica a 78,15 °C: vapor com 95,6% de etanol, igual ao líquido."], [78.15, 95, 80, "g", "Vapor aquecendo (fechado)."]] },
  etanol50: { nome: "Etanol 50% + água (não azeotrópica)", tipo: "mistura", resumo: "A ebulição começa perto de 80 °C e a temperatura sobe à medida que o etanol, mais volátil, sai.",
    seg: () => [[20, 79.8, 250, "l", "Líquido aquecendo."], [79.8, 84, 300, "l+g", "Começa a ferver: o vapor sai mais rico em etanol."], [84, 99, 600, "l+g", "Faixa de ebulição: o líquido empobrece em etanol e a temperatura sobe até perto de 100 °C."]] }
};
const NOME_E = { s: "sólido", "s+l": "sólido + líquido", l: "líquido", "l+g": "líquido + vapor", g: "vapor" };
/* equilíbrio líquido-vapor etanol-água a 1 atm (Perry): x = fração molar de etanol no líquido, y = no vapor */
const XYT = { x: [0, .019, .0721, .0966, .1238, .1661, .2337, .2608, .3273, .3965, .5079, .5198, .5732, .6763, .7472, .8943, 1],
  T: [100, 95.5, 89, 86.7, 85.3, 84.1, 82.7, 82.3, 81.5, 80.7, 79.8, 79.7, 79.3, 78.74, 78.41, 78.15, 78.3],
  y: [0, .17, .3891, .4375, .4704, .5089, .5445, .558, .5826, .6122, .6564, .6599, .6841, .7385, .7815, .8943, 1] };

const COR_E = { s: "rgba(90,169,230,.16)", "s+l": "rgba(18,163,122,.14)", l: "rgba(28,143,214,.10)", "l+g": "rgba(224,138,30,.14)", g: "rgba(230,90,60,.12)" };
const nomeMud = (e, resfriar, tipo) => e === "s+l" ? (resfriar ? "solidificação" : "fusão") + (tipo === "eutetica" ? " eutética" : "") : e === "l+g" ? (resfriar ? "condensação" : "ebulição") + (tipo === "azeotropica" ? " azeotrópica" : "") : "";
function seta(c, x, y, ang, cor){ c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = cor; c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, -6); c.lineTo(-6, 6); c.closePath(); c.fill(); c.restore(); }
function plot(cv, seg, { resfriar = false, sel = -1, marca = null, tipo = "" } = {}){
  const c = cv.getContext("2d"), W = cv.width, H = cv.height;
  const segs = resfriar ? [...seg].reverse().map(([a, b, d, e, x]) => [b, a, d, e, x]) : seg;
  const tt = segs.reduce((s, x) => s + x[2], 0), Ts = segs.flatMap(x => [x[0], x[1]]), tmin = Math.min(...Ts), tmax = Math.max(...Ts), pad = (tmax - tmin) * 0.08 || 5;
  const X = s => 46 + (W - 56) * s / tt, Y = T => H - 40 - (H - 52) * (T - tmin + pad) / (tmax - tmin + 2 * pad);
  c.clearRect(0, 0, W, H); c.font = "11px system-ui";
  // faixas de estado físico ao fundo, com o nome embaixo
  let s0 = 0; segs.forEach(([a, b, d, e]) => { c.fillStyle = COR_E[e]; c.fillRect(X(s0), 6, X(s0 + d) - X(s0), H - 46); c.fillStyle = "#9fb3c2"; c.textAlign = "center"; if (X(s0 + d) - X(s0) > 34) c.fillText(NOME_E[e], (X(s0) + X(s0 + d)) / 2, H - 28); s0 += d; }); c.textAlign = "left";
  c.strokeStyle = c.fillStyle = "#7d93a3"; c.lineWidth = 1;
  c.beginPath(); c.moveTo(46, 6); c.lineTo(46, H - 40); c.lineTo(W - 8, H - 40); c.stroke(); c.fillText("tempo (calor fornecido) →", W - 150, H - 10); c.fillText("T (°C)", 4, 12);
  const ticks = [...new Set(segs.flatMap(x => [x[0], x[1]]).map(v => Math.round(v * 10) / 10))];
  ticks.forEach(T => { c.fillStyle = "#7d93a3"; c.fillText(fmt(T, 1), 2, Y(T) + 4); c.strokeStyle = "rgba(125,147,163,.5)"; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(46, Y(T)); c.lineTo(W - 8, Y(T)); c.stroke(); c.setLineDash([]); });
  let s = 0; const pos = [];
  segs.forEach(([a, b, d, e], i) => {
    const x0 = X(s), x1 = X(s + d), y0 = Y(a), y1 = Y(b), plano = Math.abs(a - b) < .05, cor = i === sel ? "#f2c94c" : plano ? "#12a37a" : b > a ? "#e0533a" : "#2f86de";
    c.strokeStyle = cor; c.lineWidth = i === sel ? 6 : plano ? 5 : 4; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (plano) { const n = nomeMud(e, resfriar, tipo); c.fillStyle = "#12a37a"; c.font = "bold 12px system-ui"; c.textAlign = "center"; c.fillText((n ? n + " · " : "") + "T constante", mx, my - 10); c.textAlign = "left"; c.font = "11px system-ui"; }
    else if (x1 - x0 > 18) { seta(c, mx, my, Math.atan2(y1 - y0, x1 - x0), cor); c.fillStyle = cor; c.font = "bold 12px system-ui"; c.fillText(b > a ? "▲ aquece" : "▼ resfria", mx + 8, my + (b > a ? 16 : -10)); c.font = "11px system-ui"; }
    pos.push([x0, x1]); s += d; });
  if (marca !== null) { let acc = 0, T = segs[0][0]; for (const [a, b, d] of segs) { if (marca <= acc + d) { T = a + (b - a) * (marca - acc) / d; break; } acc += d; T = b; }
    const x = X(Math.min(marca, tt)), y = Y(T); c.strokeStyle = "rgba(242,201,76,.6)"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, 6); c.lineTo(x, H - 40); c.stroke(); c.setLineDash([]);
    const gr = c.createRadialGradient(x, y, 0, x, y, 14); gr.addColorStop(0, "rgba(255,230,120,1)"); gr.addColorStop(1, "rgba(255,230,120,0)"); c.fillStyle = gr; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.fillStyle = "#f2c94c"; c.font = "bold 13px system-ui"; c.fillText(fmt(T, 1) + " °C", Math.min(x + 10, W - 70), Math.max(16, y - 12)); }
  cv.setAttribute("aria-label", "Curva: " + segs.map(([a, b, , e]) => `${NOME_E[e]} de ${fmt(a, 1)} a ${fmt(b, 1)} °C${Math.abs(a - b) < .05 ? " (patamar)" : b > a ? " (aquecendo)" : " (resfriando)"}`).join("; "));
  return { segs, pos, tt };
}
/* o que está no béquer em cada momento (o motor do SeparaLab classifica): e = estado do trecho, f = fração já transformada */
function sistemaDe(id, e, T, fLiq){
  const P = id === "pressao" ? .65 : 1, it = (...x) => x.filter(([, m]) => m > .5).map(([mat, massa]) => ({ mat, massa }));
  if (id === "pura" || id === "pressao") {
    const te = tEbulicao("agua", P);
    if (e === "s") return { itens: it(["gelo", 100]), T, P };
    if (e === "s+l") return { itens: it(["gelo", 100 * (1 - fLiq)], ["agua", 100 * fLiq]), T: 0, P };
    if (e === "l") return { itens: it(["agua", 100]), T: Math.min(T, te - .2), P };
    if (e === "l+g") return { itens: it(["agua", Math.max(4, 100 * fLiq)]), T: te - .2, P, ferver: true };
    return { itens: it(["vapor", 100]), T, P };
  }
  if (id === "mistura") return T > 101.6 ? { itens: it(["agua", Math.max(10, 100 * fLiq)], ["sal", 10]), T: 99.5, ferver: true } : { itens: it(["agua", 100], ["sal", 10]), T };
  if (id === "azeotropica") return e === "g" ? { itens: it(["etanol", 95.6], ["agua", 4.4]), T: 90 } : { itens: it(["etanol", 95.6 * (e === "l+g" ? Math.max(.08, fLiq) : 1)], ["agua", 4.4 * (e === "l+g" ? Math.max(.08, fLiq) : 1)]), T: Math.min(T, 78), ferver: e === "l+g" };
  if (id === "etanol50") return { itens: it(["etanol", 50 * (e === "l+g" ? Math.max(.1, fLiq) ** 2 : 1)], ["agua", 50 * (e === "l+g" ? Math.max(.3, fLiq) : 1)]), T: Math.min(T, 78), ferver: e === "l+g" };
  return null;
}

export function montar(el, [ini]){
  let atual = CURVAS[ini] ? ini : "pura", resfriar = false, info = null;
  el.innerHTML = `<h1>📈 Curvas de aquecimento e resfriamento</h1>
    <p class="lead">${t({ fund: "Numa substância pura, a temperatura “para” enquanto ela muda de estado. Numa mistura, em geral não para.", medio: "Substância pura: patamares na fusão e na ebulição. Mistura comum: faixas. Mistura eutética: patamar só na fusão. Mistura azeotrópica: patamar só na ebulição." })}</p>
    <div class="chips" role="group" aria-label="Curvas" id="cvC">${Object.entries(CURVAS).map(([k, c]) => `<button type="button" class="chip" data-c="${k}">${esc(c.nome)}</button>`).join("")}</div>
    <div class="linha"><label class="chip"><input type="checkbox" id="cvR"> Resfriamento (curva inversa)</label><button type="button" class="bt pri" id="cvPlay">▶ Aquecer e ver acontecer</button><input type="range" id="cvT" min="0" max="1000" value="0" style="flex:1;min-width:140px" aria-label="Momento da curva"></div>
    <p class="dica cv-leg"><span style="color:#e0533a">▲ vermelho: a temperatura sobe (aquece)</span> · <span style="color:#2f86de">▼ azul: a temperatura desce (resfria)</span> · <span style="color:#12a37a">▬ verde: patamar, a temperatura não muda (mudança de estado)</span></p>
    <div class="duas"><div><canvas id="cvCv" width="620" height="330" style="width:100%;max-width:620px;cursor:pointer" role="img" tabindex="0"></canvas><p class="lead" id="cvRes"></p><div id="cvInfo" aria-live="polite"><p class="dica">Toque num trecho da curva (ou use as setas do teclado) para ver o que acontece com as partículas.</p></div></div><div id="cvVis"></div></div>
    ${ehSuperior() ? `<section class="painel"><h2 style="margin-top:0">Ensino Superior: diagrama T–x–y etanol-água (1 atm)</h2><canvas id="cvXY" width="520" height="300" style="width:100%;max-width:520px" role="img" aria-label="Diagrama T-x-y etanol-água com azeótropo em x = 0,894"></canvas><p class="dica">Curva de bolha (líquido, azul) e de orvalho (vapor, laranja). Dados de Perry. No azeótropo (x = y ≈ 0,894; 78,15 °C) as curvas se tocam: cada estágio de destilação deixa de enriquecer.</p></section>` : ""}
    <section class="painel"><h2 style="margin-top:0">🎯 Que curva é esta?</h2><div class="duas"><canvas id="cvQc" width="420" height="240" style="width:100%;max-width:420px" role="img"></canvas><div id="cvQ"></div></div></section>`;
  const cv = $("#cvCv", el);
  let marca = 0, play = false, raf = 0, ult = 0;
  const visor = criarVisor($("#cvVis", el), { altura: 300 });
  const momento = () => { if (!info) return; let acc = 0; for (let i = 0; i < info.segs.length; i++) { const [a, b, d, e, x] = info.segs[i]; if (marca <= acc + d || i === info.segs.length - 1) { const f = Math.max(0, Math.min(1, (marca - acc) / d)); return { i, e, f, T: a + (b - a) * f, x, sobe: b > a + .05, desce: b < a - .05 }; } acc += d; } };
  const mostrarMomento = () => { const m = momento(); if (!m) return; const fLiq = m.e === "s+l" ? (resfriar ? 1 - m.f : m.f) : m.e === "l+g" ? (resfriar ? m.f : 1 - m.f) : 1;
    const sis = sistemaDe(atual, m.e, m.T, fLiq);
    $("#cvVis", el).hidden = !sis;
    if (sis) { const r = classificar({ itens: sis.itens, T: sis.T, P: sis.P || 1, repouso: 600 }); visor.atualizar(r, { T: m.T, tend: m.sobe ? 1 : m.desce ? -1 : resfriar ? -1 : 1, forcaFerver: !!sis.ferver && !resfriar }); } };
  const desenhar = (sel = -1) => { info = plot(cv, CURVAS[atual].seg(), { resfriar, sel, marca, tipo: CURVAS[atual].tipo }); $("#cvT", el).value = Math.round(marca / info.tt * 1000); $("#cvRes", el).textContent = CURVAS[atual].resumo; $$("[data-c]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === atual))); };
  const mostrarSeg = i => { const [a, b, , e, x] = info.segs[i]; parar(); marca = info.segs.slice(0, i).reduce((s, q) => s + q[2], 0) + info.segs[i][2] / 2; desenhar(i); mostrarMomento();
    $("#cvInfo", el).innerHTML = `<p><b>${NOME_E[e]}</b> · ${fmt(a, 1)} → ${fmt(b, 1)} °C ${a === b ? "(patamar)" : ""}</p><p>${esc(resfriar ? x.replace("aquecendo", "resfriando").replace("Fusão", "Solidificação").replace("fusão", "solidificação").replace("Ebulição", "Condensação").replace("ebulição", "condensação") : x)}</p>`; };
  let selI = -1;
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, i = info.pos.findIndex(([a, b]) => x >= a && x <= b); if (i >= 0) { selI = i; mostrarSeg(i); } };
  cv.onkeydown = e => { if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return; e.preventDefault(); selI = Math.max(0, Math.min(info.segs.length - 1, selI + (e.key === "ArrowRight" ? 1 : -1))); mostrarSeg(selI); };
  $("#cvC", el).onclick = e => { const b = e.target.closest("[data-c]"); if (b) { parar(); atual = b.dataset.c; selI = -1; marca = 0; desenhar(); mostrarMomento(); $("#cvInfo", el).innerHTML = ""; registrar("curvas", true, "pratica", "ver:" + atual); } };
  $("#cvR", el).onchange = e => { resfriar = e.target.checked; selI = -1; marca = 0; $("#cvPlay", el).textContent = resfriar ? "▶ Resfriar e ver acontecer" : "▶ Aquecer e ver acontecer"; desenhar(); mostrarMomento(); };
  const parar = () => { play = false; cancelAnimationFrame(raf); $("#cvPlay", el).textContent = (resfriar ? "▶ Resfriar" : "▶ Aquecer") + " e ver acontecer"; };
  let ultMostra = 0;
  const passo = t => { if (!play) return; const dt = Math.min(.1, (t - (ult || t)) / 1000); ult = t; marca = Math.min(info.tt, marca + info.tt * dt / 14); desenhar(); if (t - ultMostra > 380 || marca >= info.tt) { ultMostra = t; mostrarMomento(); } if (marca >= info.tt) { parar(); registrar("curvas", true, "pratica", "animar:" + atual); return; } raf = requestAnimationFrame(passo); };
  $("#cvPlay", el).onclick = () => { if (play) { parar(); return; } if (marca >= info.tt) marca = 0; play = true; ult = 0; $("#cvPlay", el).textContent = "⏸ Pausar"; raf = requestAnimationFrame(passo); };
  $("#cvT", el).oninput = e => { parar(); marca = info.tt * e.target.value / 1000; desenhar(); mostrarMomento(); };
  desenhar(); mostrarMomento();
  if (ehSuperior()) { const c2 = $("#cvXY", el), g = c2.getContext("2d"), W = c2.width, H = c2.height, X = x => 46 + (W - 56) * x, Y = T => H - 26 - (H - 36) * (T - 76) / 26;
    g.font = "11px system-ui"; g.strokeStyle = g.fillStyle = "#7d93a3"; g.beginPath(); g.moveTo(46, 6); g.lineTo(46, H - 26); g.lineTo(W - 8, H - 26); g.stroke();
    [78, 82, 86, 90, 94, 98, 102].forEach(T => g.fillText(T, 18, Y(T) + 4)); [0, .2, .4, .6, .8, 1].forEach(x => g.fillText(fmt(x, 1), X(x) - 8, H - 10));
    [["x", "#1c8fd6"], ["y", "#e08a3d"]].forEach(([k, cor]) => { g.strokeStyle = cor; g.lineWidth = 2; g.beginPath(); XYT[k].forEach((v, i) => i ? g.lineTo(X(v), Y(XYT.T[i])) : g.moveTo(X(v), Y(XYT.T[i]))); g.stroke(); });
    g.fillStyle = "#f2c94c"; g.beginPath(); g.arc(X(0.8943), Y(78.15), 5, 0, 7); g.fill(); g.fillText("azeótropo", X(0.8943) - 70, Y(78.15) - 8); }
  // desafio
  const banco = embaralhar(["pura", "mistura", "eutetica", "azeotropica", "etanol50", "pressao"]); let k = 0, ac = 0;
  const OPS = [["pura", "Substância pura"], ["mistura", "Mistura comum"], ["eutetica", "Mistura eutética"], ["azeotropica", "Mistura azeotrópica"]];
  const prox = () => { const box = $("#cvQ", el);
    if (k >= banco.length) { aviso(box, "ok", `Você acertou ${ac} de ${banco.length}.`); pontuar("curvas", ac * 5, banco.length * 5); return; }
    const id = banco[k], cert = CURVAS[id].tipo; plot($("#cvQc", el), CURVAS[id].seg());
    box.innerHTML = `<p><b>${k + 1}/${banco.length}.</b> A curva ao lado (aquecimento) é de:</p><div class="ops">${OPS.map(([v, n]) => `<button type="button" class="op" data-r="${v}">${n}</button>`).join("")}</div><div class="fb" aria-live="polite"></div>`;
    $$("[data-r]", box).forEach(b => b.onclick = () => { const ok = b.dataset.r === cert; ac += ok; registrar("curvas", ok, "pratica", "id:" + id); $$("[data-r]", box).forEach(x => { x.disabled = true; if (x.dataset.r === cert) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); });
      aviso($(".fb", box), ok ? "ok" : "erro", `${esc(CURVAS[id].nome)}: ${esc(CURVAS[id].resumo)} <button type="button" class="bt mini" id="cvPx">Próxima</button>`); $("#cvPx", el).onclick = () => { k++; prox(); }; }); };
  prox();
  return { desmontar(){ parar(); visor.parar(); } };
}
