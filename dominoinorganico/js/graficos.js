/* =========================================================
   Dominó Inorgânico · gráficos da versão 4.0 (SVG e tabela, sem biblioteca)
   - As cores vêm de variáveis do CSS com um valor de reserva, para os gráficos saírem
     iguais na tela, no tema escuro e na impressão (PDF), onde o CSS do jogo não chega.
   - Cada marca tem <title> (dica ao passar o mouse ou tocar) e o valor escrito ao lado:
     a cor nunca é a única pista (função = símbolo + nome).
   - Paleta das funções validada (tema claro e escuro) com o validador de cores do dataviz.
   ========================================================= */
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const COR = { acido: "var(--g-acido,#c62828)", base: "var(--g-base,#1d4ed8)", sal: "var(--g-sal,#15803d)", oxido: "var(--g-oxido,#c2410c)", serie: "var(--g-serie,#257de0)" };
const TXT = "var(--texto,#132032)", SUAVE = "var(--suave,#4a5b70)", GRADE = "var(--borda,#d5dfea)", TRILHO = "var(--realce,#e8f1fb)";
export const pct = (a, t) => t ? Math.round(100 * a / t) : null;

/* barras horizontais: rótulo e valor numa linha, a barra embaixo (cabe em 360 px).
   itens: [{ rotulo, valor (0..max) ou null, detalhe, cor, dica }] */
export function barras(itens, { titulo = "", max = 100, unidade = "%", vazio = "sem dados" } = {}) {
  const L = 360, AL = 44, top = 4, H = top + itens.length * AL + 4;
  const linhas = itens.map((it, i) => {
    const y = top + i * AL, v = it.valor, w = v == null ? 0 : Math.max(v > 0 ? 4 : 0, Math.round((L - 2) * Math.min(v, max) / max));
    const val = v == null ? vazio : `${v}${unidade}`;
    return `<g><title>${esc(it.dica || `${it.rotulo}: ${val}${it.detalhe ? " · " + it.detalhe : ""}`)}</title>
      <text x="0" y="${y + 14}" font-size="13" font-weight="700" fill="${TXT}">${esc(it.rotulo)}</text>
      <text x="${L}" y="${y + 14}" font-size="13" text-anchor="end" fill="${TXT}">${esc(val)}${it.detalhe ? `<tspan fill="${SUAVE}" font-size="11.5"> · ${esc(it.detalhe)}</tspan>` : ""}</text>
      <rect x="0" y="${y + 21}" width="${L}" height="12" rx="4" fill="${TRILHO}"/>
      ${w ? `<rect x="0" y="${y + 21}" width="${w}" height="12" rx="4" fill="${it.cor || COR.serie}"/>` : ""}</g>`;
  }).join("");
  return `<figure class="grafico"><svg viewBox="0 0 ${L} ${H}" width="100%" role="img" aria-label="${esc(titulo)}" style="max-width:640px;display:block;overflow:visible">${linhas}</svg>
    ${titulo ? `<figcaption>${esc(titulo)}</figcaption>` : ""}</figure>`;
}

/* linha (0 a 100%) ao longo das semanas; pontos de 8 px com dica; rótulos do 1º e do último ponto */
export function linha(pontos, { titulo = "", rotuloY = "acerto" } = {}) {
  if (!pontos.length) return `<p class="msg">Ainda não há semanas com partidas para mostrar a evolução.</p>`;
  const L = 360, H = 190, e = 34, d = 12, t = 12, b = 30, w = L - e - d, h = H - t - b;
  const X = i => e + (pontos.length === 1 ? w / 2 : w * i / (pontos.length - 1)), Y = v => t + h - h * v / 100;
  const grade = [0, 50, 100].map(v => `<line x1="${e}" x2="${L - d}" y1="${Y(v)}" y2="${Y(v)}" stroke="${GRADE}" stroke-width="1"/><text x="${e - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="${SUAVE}">${v}%</text>`).join("");
  const val = pontos.filter(p => p.y != null);
  const caminho = val.map((p, i) => `${i ? "L" : "M"}${X(pontos.indexOf(p)).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ");
  const marcas = pontos.map((p, i) => p.y == null ? "" : `<g><title>${esc(`${p.x}: ${p.y}% de ${rotuloY} (${p.n} lance${p.n === 1 ? "" : "s"})`)}</title>
      <circle cx="${X(i)}" cy="${Y(p.y)}" r="12" fill="transparent"/><circle cx="${X(i)}" cy="${Y(p.y)}" r="4.5" fill="${COR.serie}" stroke="var(--cartao,#fff)" stroke-width="2"/></g>`).join("");
  const rot = [0, pontos.length - 1].filter((v, i, a) => a.indexOf(v) === i).map(i => `<text x="${X(i)}" y="${H - 8}" font-size="11" text-anchor="${pontos.length === 1 ? "middle" : i ? "end" : "start"}" fill="${SUAVE}">${esc(pontos[i].x)}</text>`).join("");
  const ult = val[val.length - 1];
  const lbl = ult ? `<text x="${Math.min(X(pontos.indexOf(ult)), L - d)}" y="${Y(ult.y) - 10}" font-size="12" font-weight="700" text-anchor="end" fill="${TXT}">${ult.y}%</text>` : "";
  return `<figure class="grafico"><svg viewBox="0 0 ${L} ${H}" width="100%" role="img" aria-label="${esc(titulo)}" style="max-width:640px;display:block;overflow:visible">${grade}
    <path d="${caminho}" fill="none" stroke="${COR.serie}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${marcas}${rot}${lbl}</svg>
    ${titulo ? `<figcaption>${esc(titulo)}</figcaption>` : ""}</figure>`;
}

/* mapa de calor em tabela (estudante × função): azul, do claro (pouco) ao escuro (muito); o número fica escrito na célula */
const RAMPA = ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"];
export function calor(linhas, colunas, valor, { titulo = "", legenda = "" } = {}) {
  const cel = v => {
    if (!v || !v.n) return `<td class="calor-vazio" title="sem lances">—</td>`;
    const k = Math.min(RAMPA.length - 1, Math.floor(v.taxa / 100 * RAMPA.length));
    return `<td style="background:${RAMPA[k]};color:${k >= 3 ? "#fff" : "#0b1b2e"};text-align:center;font-weight:700" title="${esc(`${v.dica || ""}${v.taxa}% (${v.n} lance${v.n === 1 ? "" : "s"})`)}">${v.taxa}%<br><small style="font-weight:400">${v.n}</small></td>`;
  };
  return `<figure class="grafico"><div class="tabela"><table class="calor"><thead><tr><th>${esc(titulo)}</th>${colunas.map(c => `<th>${c.rotulo}</th>`).join("")}</tr></thead>
    <tbody>${linhas.map(l => `<tr><th scope="row">${esc(l.rotulo)}</th>${colunas.map(c => cel(valor(l, c))).join("")}</tr>`).join("")}</tbody></table></div>
    <figcaption>${esc(legenda)} <span class="calor-escala" aria-hidden="true">${RAMPA.map(c => `<i style="background:${c}"></i>`).join("")}</span> 0% → 100%</figcaption></figure>`;
}

/* número em destaque (KPI) */
export const kpi = (rotulo, valor, nota = "") => `<div class="cartao kpi"><span>${esc(rotulo)}</span><b>${esc(valor)}</b>${nota ? `<small>${esc(nota)}</small>` : ""}</div>`;
/* barra de progresso simples (missões, metas) */
export const progresso = (v, meta, rotulo) => `<div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${meta}" aria-valuenow="${Math.min(v, meta)}" aria-label="${esc(rotulo)}"><i style="width:${Math.round(100 * Math.min(v, meta) / Math.max(1, meta))}%"></i></div>`;
