/* RadioLab 3D · gráficos dos experimentos (V7.0). SVG desenhado aqui mesmo, sem biblioteca:
   um eixo só, linhas finas, legenda, cruz com os valores ao passar o dedo ou o mouse, e a tabela com os dados.
   Cores da paleta de referência (azul, laranja, verde-água) e a curva teórica tracejada em tinta escura. */
import { esc } from "../../../geometriamolecular/js/util.js";
import { num } from "./mv.js";

export const COR = { teoria: "#16212c", s1: "#257de0", s2: "#f47230", s3: "#00b894", grade: "#e3e9ef", eixo: "#8796a8", texto: "#47566a" };
/* o desenho usa a largura real da tela (entre 300 e 1000): assim as letras dos eixos ficam com 12 px de verdade, também no celular */
const M = { e: 62, d: 16, t: 14, b: 46 };
const medidas = el => { const w = Math.round(Math.max(300, Math.min(1000, (el.clientWidth || 640) - 26))); return { W: w, H: Math.round(Math.max(260, Math.min(380, w * 0.45))) }; };

/* marcas "redondas" do eixo: 1, 2 ou 5 × 10ⁿ */
export function marcas(min, max, n = 5){
  if (!(max > min)) max = min + 1;
  const bruto = (max - min) / n, p = 10 ** Math.floor(Math.log10(bruto)), f = bruto / p, passo = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
  const r = []; for (let v = Math.ceil(min / passo) * passo; v <= max + passo * 1e-9; v += passo) r.push(+v.toPrecision(12));
  return r;
}

/* spec = { titulo, x: { rot }, y: { rot, log }, series: [{ nome, cor, pts: [{x, y}], tracejado, fina, opac, semLegenda }],
           linhaY: { y, rot }, simulado, fmtX, fmtY } */
export function linhas(el, spec){
  const { W, H } = medidas(el), uid = "g" + Math.random().toString(36).slice(2, 8);
  el.classList.add("graf");
  el.innerHTML = `<div class="graf-cab">${spec.titulo ? `<p class="graf-tit">${esc(spec.titulo)}</p>` : ""}${spec.simulado ? `<span class="simul">dados simulados</span>` : ""}</div>
    <ul class="graf-leg" aria-hidden="true"></ul>
    <div class="graf-area"><svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${uid}t" preserveAspectRatio="xMidYMid meet"><title id="${uid}t"></title><g class="gg"></g></svg><div class="graf-dica" hidden></div></div>
    <details class="graf-tab"><summary>Ver os dados em tabela</summary><div class="tab-rol"></div></details>`;
  const svg = el.querySelector("svg"), g = el.querySelector(".gg"), dica = el.querySelector(".graf-dica");
  let S = spec, esc2 = null;
  function desenhar(){
    const ser = S.series.filter(s => s.pts && s.pts.length), todos = ser.flatMap(s => s.pts);
    /* nada para mostrar ainda (as telas começam com um ponto só): um aviso no lugar de eixos vazios */
    if (todos.length < 2) { g.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="14" fill="${COR.texto}">O gráfico aparece com a simulação.</text>`; el.querySelector("svg title").textContent = (S.titulo || "Gráfico") + ": ainda sem dados"; el.querySelector(".graf-leg").innerHTML = ""; el.querySelector(".tab-rol").innerHTML = ""; return; }
    const fx = S.fmtX || (v => num(v, 2)), fy = S.fmtY || (v => num(v, 1));
    const xMin = Math.min(...todos.map(p => p.x)), xMax = Math.max(...todos.map(p => p.x));
    const log = !!(S.y && S.y.log), ys = todos.map(p => p.y).filter(v => !log || v > 0);
    let yMax = Math.max(...ys, S.linhaY ? S.linhaY.y : 0), yMin = log ? Math.max(Math.min(...ys), 0.5) : 0;
    if (!(yMax > 0)) yMax = 1;
    const lo = log ? Math.floor(Math.log10(yMin)) : 0, hi = log ? Math.ceil(Math.log10(yMax)) : 0;
    const X = v => M.e + (v - xMin) / ((xMax - xMin) || 1) * (W - M.e - M.d);
    const Y = v => log ? H - M.b - (Math.log10(Math.max(v, 10 ** lo)) - lo) / ((hi - lo) || 1) * (H - M.t - M.b) : H - M.b - v / yMax * (H - M.t - M.b);
    const tx = marcas(xMin, xMax), ty = log ? Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i)) : marcas(0, yMax);
    const yTop = log ? 10 ** hi : Math.max(yMax, ty[ty.length - 1]);
    const Y2 = log ? Y : v => H - M.b - v / yTop * (H - M.t - M.b);
    const caminho = pts => pts.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${Y2(p.y).toFixed(1)}`).join("");
    g.innerHTML = `
      ${ty.map(v => `<line x1="${M.e}" x2="${W - M.d}" y1="${Y2(v)}" y2="${Y2(v)}" stroke="${COR.grade}"/><text x="${M.e - 8}" y="${Y2(v) + 4}" text-anchor="end" font-size="12" fill="${COR.texto}">${esc(fy(v))}</text>`).join("")}
      ${tx.map(v => `<text x="${X(v)}" y="${H - M.b + 18}" text-anchor="middle" font-size="12" fill="${COR.texto}">${esc(fx(v))}</text>`).join("")}
      <line x1="${M.e}" x2="${W - M.d}" y1="${H - M.b}" y2="${H - M.b}" stroke="${COR.eixo}"/>
      <text x="${(M.e + W - M.d) / 2}" y="${H - 6}" text-anchor="middle" font-size="13" fill="${COR.texto}">${esc(S.x.rot)}</text>
      <text transform="translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)" text-anchor="middle" font-size="13" fill="${COR.texto}">${esc(S.y.rot)}${log ? " (escala log)" : ""}</text>
      ${S.linhaY ? `<line x1="${M.e}" x2="${W - M.d}" y1="${Y2(S.linhaY.y)}" y2="${Y2(S.linhaY.y)}" stroke="${COR.eixo}" stroke-dasharray="3 4"/><text x="${W - M.d - 4}" y="${Y2(S.linhaY.y) - 6}" text-anchor="end" font-size="12" fill="${COR.texto}">${esc(S.linhaY.rot)}</text>` : ""}
      ${ser.filter(s => !s.soPontos).map(s => `<path d="${caminho(s.pts)}" fill="none" stroke="${s.cor}" stroke-width="${s.fina ? 1.5 : 2}" stroke-linejoin="round" stroke-linecap="round"${s.tracejado ? ' stroke-dasharray="6 5"' : ""}${s.opac ? ` stroke-opacity="${s.opac}"` : ""}/>`).join("")}
      ${ser.filter(s => s.marcas || s.soPontos).map(s => s.pts.map(p => `<circle cx="${X(p.x)}" cy="${Y2(p.y)}" r="${s.soPontos ? 3.5 : 4}" fill="${s.cor}" stroke="#fff" stroke-width="2"/>`).join("")).join("")}
      <line class="cruz" y1="${M.t}" y2="${H - M.b}" stroke="${COR.eixo}" visibility="hidden"/>
      <rect class="alvo" x="${M.e}" y="${M.t}" width="${W - M.e - M.d}" height="${H - M.t - M.b}" fill="transparent"/>`;
    svg.querySelector("title").textContent = `${S.titulo || "Gráfico"}: ${S.y.rot} em função de ${S.x.rot}.`;
    const vis = ser.filter(s => !s.semLegenda);
    el.querySelector(".graf-leg").innerHTML = vis.length > 1 ? vis.map(s => `<li><i style="background:${s.cor}${s.tracejado ? ";background:repeating-linear-gradient(90deg," + s.cor + " 0 6px,transparent 6px 10px)" : ""}"></i>${esc(s.legenda || s.nome)}</li>`).join("") : "";
    /* a tabela: uma coluna por série com nome (as repetições sem legenda entram numeradas) */
    const cols = ser.filter(s => s.nome), base = cols[0] ? cols[0].pts : [];
    const soltos = ser.filter(s => s.soPontos);
    if (soltos.length) el.querySelector(".tab-rol").innerHTML = `<table class="tab"><thead><tr><th>Série</th><th>${esc(S.x.rot)}</th><th>${esc(S.y.rot)}</th></tr></thead><tbody>${soltos.flatMap(s => s.pts.map(p => `<tr><td>${esc(s.nome)}</td><td>${esc(fx(p.x))}</td><td>${esc(fy(p.y))}</td></tr>`)).join("")}</tbody></table>`;
    else el.querySelector(".tab-rol").innerHTML = `<table class="tab"><thead><tr><th>${esc(S.x.rot)}</th>${cols.map(s => `<th>${esc(s.nome)}</th>`).join("")}</tr></thead><tbody>${base.map((p, i) => `<tr><td>${esc(fx(p.x))}</td>${cols.map(s => `<td>${s.pts[i] ? esc(fy(s.pts[i].y)) : ""}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    /* a cruz: o instante mais perto do dedo e o valor de cada série com nome */
    const alvo = g.querySelector(".alvo"), cruz = g.querySelector(".cruz");
    const mover = e => {
      if (S.semDica) return;
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      let i = 0, d = 1e9; base.forEach((p, k) => { const dd = Math.abs(X(p.x) - x); if (dd < d) { d = dd; i = k; } });
      if (!base[i]) return;
      cruz.setAttribute("x1", X(base[i].x)); cruz.setAttribute("x2", X(base[i].x)); cruz.setAttribute("visibility", "visible");
      dica.hidden = false;
      dica.innerHTML = `<b>${esc(S.x.rot)}: ${esc(fx(base[i].x))}</b>${cols.filter(s => !s.semLegenda).map(s => s.pts[i] ? `<span><i style="background:${s.cor}"></i>${esc(s.nome)}: ${esc(fy(s.pts[i].y))}</span>` : "").join("")}`;
      const px = X(base[i].x) / W * r.width; const w = dica.offsetWidth, esq = px + 12 + w > r.width - 4 ? px - 12 - w : px + 12; dica.style.left = Math.max(4, Math.min(esq, r.width - w - 4)) + "px";
    };
    const sair = () => { cruz.setAttribute("visibility", "hidden"); dica.hidden = true; };
    alvo.addEventListener("pointermove", mover); alvo.addEventListener("pointerdown", mover); alvo.addEventListener("pointerleave", sair);
    esc2 = { X, Y: Y2 };
  }
  desenhar();
  return { atualizar(novo){ S = { ...S, ...novo }; desenhar(); }, get escala(){ return esc2; } };
}

/* barras horizontais: itens = [{ rot, v, cor?, nota? }] com o valor escrito ao lado */
export function barras(el, { titulo, itens, unid = "", fmt = v => num(v, 2), simulado = false }){
  const max = Math.max(...itens.map(i => i.v)) || 1;
  el.classList.add("graf");
  el.innerHTML = `<div class="graf-cab">${titulo ? `<p class="graf-tit">${esc(titulo)}</p>` : ""}${simulado ? `<span class="simul">dados simulados</span>` : ""}</div>
    <ul class="barras" role="list">${itens.map(i => `<li><span class="b-rot">${esc(i.rot)}</span><span class="b-trilho"><span class="b-barra" style="width:${(i.v / max * 100).toFixed(1)}%;background:${i.cor || COR.s1}"></span></span><span class="b-v">${esc(fmt(i.v))}${unid ? " " + esc(unid) : ""}</span>${i.nota ? `<small>${esc(i.nota)}</small>` : ""}</li>`).join("")}</ul>`;
}
