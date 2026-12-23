/* SeparaLab 360° · Curvas de aquecimento e resfriamento (seção 40) */
import { $, $$, esc, t, fmt, embaralhar, pontuar, registrar, aviso, ehSuperior } from "./util.js";
import { tEbulicao } from "./materiais.js";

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

function plot(cv, seg, { resfriar = false, sel = -1 } = {}){
  const c = cv.getContext("2d"), W = cv.width, H = cv.height;
  const segs = resfriar ? [...seg].reverse().map(([a, b, d, e, x]) => [b, a, d, e, x]) : seg;
  const tt = segs.reduce((s, x) => s + x[2], 0), Ts = segs.flatMap(x => [x[0], x[1]]), tmin = Math.min(...Ts), tmax = Math.max(...Ts), pad = (tmax - tmin) * 0.08 || 5;
  const X = s => 46 + (W - 56) * s / tt, Y = T => H - 26 - (H - 36) * (T - tmin + pad) / (tmax - tmin + 2 * pad);
  c.clearRect(0, 0, W, H); c.font = "11px system-ui"; c.strokeStyle = c.fillStyle = "#7d93a3"; c.lineWidth = 1;
  c.beginPath(); c.moveTo(46, 6); c.lineTo(46, H - 26); c.lineTo(W - 8, H - 26); c.stroke(); c.fillText("tempo →", W - 60, H - 8); c.fillText("T (°C)", 4, 12);
  const ticks = [...new Set(segs.flatMap(x => [x[0], x[1]]).map(v => Math.round(v * 10) / 10))];
  ticks.forEach(T => { c.fillText(fmt(T, 1), 2, Y(T) + 4); c.setLineDash([2, 4]); c.beginPath(); c.moveTo(46, Y(T)); c.lineTo(W - 8, Y(T)); c.stroke(); c.setLineDash([]); });
  let s = 0; const pos = [];
  segs.forEach(([a, b, d, e], i) => { c.strokeStyle = i === sel ? "#f2c94c" : a === b ? "#12a37a" : "#1c8fd6"; c.lineWidth = i === sel ? 5 : 3; c.beginPath(); c.moveTo(X(s), Y(a)); c.lineTo(X(s + d), Y(b)); c.stroke(); pos.push([X(s), X(s + d)]); s += d; });
  cv.setAttribute("aria-label", "Curva: " + segs.map(([a, b, , e]) => `${NOME_E[e]} de ${fmt(a, 1)} a ${fmt(b, 1)} °C`).join("; "));
  return { segs, pos };
}

export function montar(el, [ini]){
  let atual = CURVAS[ini] ? ini : "pura", resfriar = false, info = null;
  el.innerHTML = `<h1>📈 Curvas de aquecimento e resfriamento</h1>
    <p class="lead">${t({ fund: "Numa substância pura, a temperatura “para” enquanto ela muda de estado. Numa mistura, em geral não para.", medio: "Substância pura: patamares na fusão e na ebulição. Mistura comum: faixas. Mistura eutética: patamar só na fusão. Mistura azeotrópica: patamar só na ebulição." })}</p>
    <div class="chips" role="group" aria-label="Curvas" id="cvC">${Object.entries(CURVAS).map(([k, c]) => `<button type="button" class="chip" data-c="${k}">${esc(c.nome)}</button>`).join("")}</div>
    <div class="linha"><label class="chip"><input type="checkbox" id="cvR"> Resfriamento (curva inversa)</label></div>
    <div class="duas"><canvas id="cvCv" width="560" height="300" style="width:100%;max-width:560px;cursor:pointer" role="img" tabindex="0"></canvas><div><p class="lead" id="cvRes"></p><div id="cvInfo" aria-live="polite"><p class="dica">Toque num trecho da curva (ou use as setas do teclado) para ver o que acontece com as partículas.</p></div></div></div>
    ${ehSuperior() ? `<section class="painel"><h2 style="margin-top:0">Ensino Superior: diagrama T–x–y etanol-água (1 atm)</h2><canvas id="cvXY" width="520" height="300" style="width:100%;max-width:520px" role="img" aria-label="Diagrama T-x-y etanol-água com azeótropo em x = 0,894"></canvas><p class="dica">Curva de bolha (líquido, azul) e de orvalho (vapor, laranja). Dados de Perry. No azeótropo (x = y ≈ 0,894; 78,15 °C) as curvas se tocam: cada estágio de destilação deixa de enriquecer.</p></section>` : ""}
    <section class="painel"><h2 style="margin-top:0">🎯 Que curva é esta?</h2><div class="duas"><canvas id="cvQc" width="420" height="240" style="width:100%;max-width:420px" role="img"></canvas><div id="cvQ"></div></div></section>`;
  const cv = $("#cvCv", el);
  const desenhar = (sel = -1) => { info = plot(cv, CURVAS[atual].seg(), { resfriar, sel }); $("#cvRes", el).textContent = CURVAS[atual].resumo; $$("[data-c]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === atual))); };
  const mostrarSeg = i => { const [a, b, , e, x] = info.segs[i]; desenhar(i);
    $("#cvInfo", el).innerHTML = `<p><b>${NOME_E[e]}</b> · ${fmt(a, 1)} → ${fmt(b, 1)} °C ${a === b ? "(patamar)" : ""}</p><p>${esc(resfriar ? x.replace("aquecendo", "resfriando").replace("Fusão", "Solidificação").replace("fusão", "solidificação").replace("Ebulição", "Condensação").replace("ebulição", "condensação") : x)}</p>`; };
  let selI = -1;
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, i = info.pos.findIndex(([a, b]) => x >= a && x <= b); if (i >= 0) { selI = i; mostrarSeg(i); } };
  cv.onkeydown = e => { if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return; e.preventDefault(); selI = Math.max(0, Math.min(info.segs.length - 1, selI + (e.key === "ArrowRight" ? 1 : -1))); mostrarSeg(selI); };
  $("#cvC", el).onclick = e => { const b = e.target.closest("[data-c]"); if (b) { atual = b.dataset.c; selI = -1; desenhar(); $("#cvInfo", el).innerHTML = ""; registrar("curvas", true, "pratica", "ver:" + atual); } };
  $("#cvR", el).onchange = e => { resfriar = e.target.checked; selI = -1; desenhar(); };
  desenhar();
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
}
