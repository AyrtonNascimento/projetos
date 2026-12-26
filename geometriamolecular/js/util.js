/* =========================================================
   GeoMol Quest · utilidades de interface
   ========================================================= */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const num = (x, d = 1) => (x === null || x === undefined || x === "") ? "—" : Number(x).toLocaleString("pt-BR", { maximumFractionDigits: d });
export const grau = (x, d = 1) => x === null || x === undefined ? "—" : num(x, d) + "°";
export const embaralhar = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sorteio = (a, rnd = Math.random) => a[Math.floor(rnd() * a.length)];
/* Data no fuso do aparelho (AAAA-MM-DD). Com toISOString o "dia" viraria às 21h no Brasil. */
export const dataLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const hoje = () => dataLocal();

/* Fórmula com índices Unicode → HTML acessível (o leitor de tela lê "S F 4"). */
export const formulaHtml = f => `<span class="formula">${esc(f)}</span>`;

export const NIVEIS = { medio: "Ensino Médio", superior: "Ensino Superior" };
export const TOPICOS = {
  conceitos: "Conceitos e VSEPR", pares: "Pares ligantes e isolados", axe: "Notação AXE e regiões",
  geo_eletronica: "Geometria eletrônica × molecular", geo_molecular: "Classificação da geometria", angulos: "Ângulos de ligação",
  multiplas: "Ligações múltiplas", polaridade: "Polaridade", expansao: "Camada expandida", limites: "Limitações do modelo",
  modelo3d: "Leitura de modelos 3D", construcao: "Construção de moléculas"
};

/* ---------- API (mesma sessão do GEPTEC: ../api/) ---------- */
const BASE_API = new URL("../api/", location.href);
export async function api(acao, corpo, arquivo = "geomol.php", extra = ""){
  let r;
  try {
    r = await fetch(new URL(`${arquivo}?acao=${encodeURIComponent(acao)}${extra}`, BASE_API), {
      method: corpo ? "POST" : "GET", credentials: "same-origin",
      headers: corpo ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
      body: corpo ? JSON.stringify(corpo) : undefined
    });
  } catch (e) { throw new ErroApi("Sem conexão com o servidor. Confira a internet e tente de novo.", 0); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && window.GEPTEC_AUTH) window.GEPTEC_AUTH.mostrarLogin();
  if (!r.ok || String(j.success) !== "true") throw new ErroApi(j.message || `Erro ${r.status} no servidor.`, r.status);
  return j;
}
export class ErroApi extends Error { constructor(m, status){ super(m); this.status = status; } }
export const urlApi = (arquivo, params) => new URL(`${arquivo}?${params}`, BASE_API).href;

/* ---------- avisos ---------- */
let pilha;
export function toast(html, tipo = "info", ms = 4200){
  if (!pilha) { pilha = document.createElement("div"); pilha.className = "toasts"; pilha.setAttribute("aria-live", "polite"); document.body.appendChild(pilha); }
  const t = document.createElement("div");
  t.className = "toast " + tipo; t.innerHTML = html;
  pilha.appendChild(t);
  setTimeout(() => { t.classList.add("sai"); setTimeout(() => t.remove(), 400); }, ms);
  if (window.GEPTEC_A11Y && tipo !== "info") GEPTEC_A11Y.legenda(t.textContent);
}
export function msgErro(e){ toast("⚠️ " + esc(e && e.message ? e.message : String(e)), "erro", 6000); }

/* ---------- diálogo simples ---------- */
export function dialogo({ titulo, html, botoes = [{ rotulo: "Fechar", valor: null }], largo = false }){
  return new Promise(res => {
    const ov = document.createElement("div");
    ov.className = "dlg-ov";
    ov.innerHTML = `<div class="dlg${largo ? " largo" : ""}" role="dialog" aria-modal="true" aria-labelledby="dlgT">
      <h2 id="dlgT">${titulo}</h2><div class="dlg-corpo">${html}</div>
      <div class="dlg-acoes">${botoes.map((b, i) => `<button type="button" class="btn ${b.classe || (i === botoes.length - 1 ? "pri" : "")}" data-i="${i}">${b.rotulo}</button>`).join("")}</div></div>`;
    const antes = document.activeElement;
    const fechar = v => { ov.remove(); document.removeEventListener("keydown", tecla); if (antes && antes.focus) antes.focus(); res(v); };
    const tecla = e => { if (e.key === "Escape") fechar(null); };
    ov.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) fechar(botoes[+b.dataset.i].valor === undefined ? true : (typeof botoes[+b.dataset.i].valor === "function" ? botoes[+b.dataset.i].valor(ov) : botoes[+b.dataset.i].valor)); else if (e.target === ov) fechar(null); });
    document.addEventListener("keydown", tecla);
    document.body.appendChild(ov);
    setTimeout(() => (ov.querySelector("input,select,textarea") || ov.querySelector(".dlg-acoes button:last-child")).focus(), 30);
  });
}
export const confirmar = (titulo, html, sim = "Confirmar") => dialogo({ titulo, html, botoes: [{ rotulo: "Cancelar", valor: false }, { rotulo: sim, valor: true }] });

/* ---------- voz ---------- */
export function ler(texto){
  const t = String(texto).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (window.GEPTEC_A11Y && GEPTEC_A11Y.ler) return GEPTEC_A11Y.ler(t);
  if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); }
}
export const fatorTempo = () => (window.GEPTEC_A11Y && GEPTEC_A11Y.fatorTempo) ? GEPTEC_A11Y.fatorTempo() : 1;
export const semMovimento = () => (window.GEPTEC_A11Y && GEPTEC_A11Y.tem && GEPTEC_A11Y.tem("movimento")) || matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Baixar arquivo gerado no navegador. */
export function baixar(blob, nome){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* Gráfico de barras horizontal acessível (tabela visual). */
export function barras(itens, { max = 100, sufixo = "%", vazio = "Sem dados ainda." } = {}){
  if (!itens.length) return `<p class="vazio">${vazio}</p>`;
  return `<ul class="barras">${itens.map(i => {
    const p = Math.max(0, Math.min(100, 100 * (i.valor ?? 0) / max));
    const cls = i.valor === null ? "" : (i.valor >= 70 ? "bom" : i.valor >= 50 ? "medio" : "fraco");
    return `<li><span class="b-rot">${i.rotulo}</span><span class="b-trilho" aria-hidden="true"><span class="b-barra ${cls}" style="width:${p}%"></span></span><span class="b-val">${i.valor === null ? "—" : num(i.valor, 0) + sufixo}${i.extra ? ` <small>${i.extra}</small>` : ""}</span></li>`;
  }).join("")}</ul>`;
}
/* Linha de evolução em SVG. */
export function linhaSvg(pontos, { alto = 160, rotulo = "Aproveitamento (%)" } = {}){
  if (pontos.length < 2) return `<p class="vazio">A evolução aparece depois de pelo menos duas semanas com atividades.</p>`;
  const L = 560, A = alto, m = 30, dx = (L - 2 * m) / (pontos.length - 1);
  const y = v => A - m - (A - 2 * m) * v / 100;
  const d = pontos.map((p, i) => `${i ? "L" : "M"}${(m + i * dx).toFixed(1)},${y(p.valor).toFixed(1)}`).join(" ");
  return `<svg viewBox="0 0 ${L} ${A}" class="linha" role="img" aria-label="${esc(rotulo)}: ${pontos.map(p => `${p.rotulo} ${p.valor}%`).join(", ")}">
    ${[0, 50, 100].map(v => `<line x1="${m}" x2="${L - m}" y1="${y(v)}" y2="${y(v)}" class="grade"/><text x="4" y="${y(v) + 4}">${v}</text>`).join("")}
    <path d="${d}" class="traco"/>
    ${pontos.map((p, i) => `<circle cx="${m + i * dx}" cy="${y(p.valor)}" r="4"><title>${esc(p.rotulo)}: ${p.valor}%</title></circle>`).join("")}
  </svg>`;
}

/* fórmula química no canvas: índices (₂) e cargas (²⁻) desenhados à mão, menores e
   abaixo/acima da linha; os caracteres Unicode saíam na altura das letras em algumas fontes */
const SUB = "₀₁₂₃₄₅₆₇₈₉", SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻";
export function formulaNoCanvas(c, txt, x, y, px, peso, fonte){
  const pedacos = [...String(txt)].map(ch => { const i = SUB.indexOf(ch), j = SUP.indexOf(ch);
    return i >= 0 ? { t: String(i), k: "sub" } : j >= 0 ? { t: j < 10 ? String(j) : j === 10 ? "+" : "−", k: "sup" } : { t: ch, k: "" }; });
  const fonteDe = p => `${peso} ${p.k ? px * 0.62 : px}px ${fonte}`;
  c.save(); c.textAlign = "left";
  const larg = pedacos.map(p => { c.font = fonteDe(p); return c.measureText(p.t).width; }), total = larg.reduce((a, b) => a + b, 0);
  let cx = x - total / 2;
  pedacos.forEach((p, i) => { c.font = fonteDe(p); c.fillText(p.t, cx, y + (p.k === "sub" ? px * 0.14 : p.k === "sup" ? -px * 0.42 : 0)); cx += larg[i]; });
  c.restore();
}
