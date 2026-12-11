/* =========================================================
   NUCLEO LAB · utilidades (API, avisos, diálogos, leitura em voz alta, linguagem simples)
   ========================================================= */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* Textos de questões podem ter <sub>, <sup>, <b>, <i> e <br> (o servidor já limpou). Todo o resto é escapado. */
export function rico(s){
  const ok = /^<\/?(sub|sup|b|i|br)\s*\/?>$/i;
  return String(s ?? "").split(/(<[^>]{0,12}>)/g).map(p => ok.test(p) ? p : esc(p)).join("");
}
export const semTags = s => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
export const num = (x, d = 0) => (x === null || x === undefined || x === "" || !isFinite(x)) ? "—" : Number(x).toLocaleString("pt-BR", { maximumFractionDigits: d });
/* número em notação científica legível: 3,2 × 10¹⁴ */
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export function cient(x, d = 2){
  if (!isFinite(x)) return "—";
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e < 7) return num(x, d);
  const m = x / Math.pow(10, e);
  return `${m.toLocaleString("pt-BR", { maximumFractionDigits: d })} × 10${String(e).split("").map(c => SUP[c]).join("")}`;
}
export const embaralhar = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* gerador pseudoaleatório com semente (embaralhar sempre igual para a mesma questão) */
export function rndSemente(txt){ let h = 2166136261; for (const c of String(txt)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
export const tempoTxt = s => { s = Math.max(0, Math.round(s || 0)); const m = Math.floor(s / 60); return m ? `${m} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`; };
export const dataTxt = d => { if (!d) return "—"; const x = new Date(String(d).replace(" ", "T")); return isNaN(x) ? d : x.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); };

/* ---------- API (mesma sessão dos jogos do GEPTEC: ../api/) ---------- */
const BASE_API = new URL("../api/", location.href);
export class ErroApi extends Error { constructor(m, status){ super(m); this.status = status; } }
export async function api(acao, corpo, extra = ""){
  let r;
  try {
    r = await fetch(new URL(`nucleo.php?acao=${encodeURIComponent(acao)}${extra}`, BASE_API), {
      method: corpo ? "POST" : "GET", credentials: "same-origin",
      headers: corpo ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
      body: corpo ? JSON.stringify(corpo) : undefined
    });
  } catch (e) { throw new ErroApi("Sem conexão com o servidor. Confira a internet e tente de novo.", 0); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && window.GEPTEC_AUTH) window.GEPTEC_AUTH.mostrarLogin && window.GEPTEC_AUTH.mostrarLogin();
  if (!r.ok || String(j.success) !== "true") throw new ErroApi(j.message || `Erro ${r.status} no servidor.`, r.status);
  return j;
}

/* ---------- preferências deste aparelho (somam-se às do botão ♿) ---------- */
const PREF = "nucleo_pref";
export const pref = Object.assign({ simples: false }, (() => { try { return JSON.parse(localStorage.getItem(PREF) || "{}"); } catch (e) { return {}; } })());
export function salvarPref(){ try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) {} document.dispatchEvent(new CustomEvent("nl:pref")); }
/* Linguagem simples: ligada aqui ou pelo ♿ ("instruções diretas" / dislexia ligam a leitura facilitada). */
export const simples = () => !!pref.simples;
export const semMovimento = () => (window.GEPTEC_A11Y && GEPTEC_A11Y.tem && GEPTEC_A11Y.tem("movimento")) || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const fatorA11y = () => (window.GEPTEC_A11Y && GEPTEC_A11Y.fatorTempo) ? GEPTEC_A11Y.fatorTempo() : 1;
export function ler(texto){
  const t = semTags(texto);
  if (window.GEPTEC_A11Y && GEPTEC_A11Y.ler) { if (GEPTEC_A11Y.ler(t) !== false) return true; }
  else if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); return true; }
  toast("Leitura em voz alta indisponível neste navegador. Use o leitor de tela do aparelho.", "info", 5000);
  return false;
}
export const pararLeitura = () => { try { speechSynthesis.cancel(); } catch (e) {} };
export function anunciar(txt){
  let r = $("#nlAnuncio");
  if (!r) { r = document.createElement("div"); r.id = "nlAnuncio"; r.className = "so-leitor"; r.setAttribute("aria-live", "polite"); document.body.appendChild(r); }
  r.textContent = ""; setTimeout(() => { r.textContent = txt; }, 50);
}
export function legendaSom(txt){ if (window.GEPTEC_A11Y && GEPTEC_A11Y.legenda) GEPTEC_A11Y.legenda(txt); }

/* ---------- avisos ---------- */
let pilha;
export function toast(html, tipo = "info", ms = 4200){
  if (!pilha) { pilha = document.createElement("div"); pilha.className = "toasts"; pilha.setAttribute("aria-live", "polite"); pilha.setAttribute("role", "status"); document.body.appendChild(pilha); }
  const t = document.createElement("div");
  t.className = "toast " + tipo; t.innerHTML = html;
  pilha.appendChild(t);
  setTimeout(() => { t.classList.add("sai"); setTimeout(() => t.remove(), 400); }, ms);
}
export function msgErro(e){ toast("⚠️ " + esc(e && e.message ? e.message : String(e)), "erro", 6500); }
export function estouro(txt){
  if (semMovimento()) return;
  const d = document.createElement("div"); d.className = "estouro"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<span>${esc(txt)}</span>`; document.body.appendChild(d); setTimeout(() => d.remove(), 1200);
}
/* XP ganho, nível novo e desafios desbloqueados que a API devolveu. */
export function celebrar(r){
  if (!r) return;
  if (r.xp_ganho > 0) { estouro(`+${r.xp_ganho} XP`); anunciar(`Você ganhou ${r.xp_ganho} XP.`); }
  (r.desafios_novos || []).forEach((d, i) => setTimeout(() => {
    toast(`${d.ic} <b>Desafio concluído: ${esc(d.nome)}</b><br>${esc(d.medalha)} · <b>+${d.xp} XP</b>`, "conquista", 7000);
    legendaSom("[conquista desbloqueada]");
  }, 500 + i * 900));
  if (r.xp !== undefined) document.dispatchEvent(new CustomEvent("nl:xp", { detail: { xp: r.xp, nivel: r.nivel } }));
}

/* ---------- diálogo ---------- */
export function dialogo({ titulo, html, botoes = [{ rotulo: "Fechar", valor: null }], largo = false, aoAbrir }){
  return new Promise(res => {
    const ov = document.createElement("div");
    ov.className = "dlg-ov";
    ov.innerHTML = `<div class="dlg${largo ? " largo" : ""}" role="dialog" aria-modal="true" aria-labelledby="dlgT">
      <h2 id="dlgT">${titulo}</h2><div class="dlg-corpo">${html}</div>
      <div class="dlg-acoes">${botoes.map((b, i) => `<button type="button" class="btn ${b.classe || (i === botoes.length - 1 ? "pri" : "")}" data-i="${i}">${b.rotulo}</button>`).join("")}</div></div>`;
    const antes = document.activeElement;
    const fechar = v => { ov.remove(); document.removeEventListener("keydown", tecla); if (antes && antes.focus) antes.focus(); res(v); };
    const tecla = e => {
      if (e.key === "Escape") fechar(null);
      if (e.key === "Tab") {
        const f = $$("button,input,select,textarea,a[href]", ov).filter(x => !x.disabled && x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    ov.addEventListener("click", e => {
      const b = e.target.closest(".dlg-acoes [data-i]");
      if (b) {
        const bt = botoes[+b.dataset.i];
        if (typeof bt.valor === "function") { const v = bt.valor(ov); if (v !== undefined) fechar(v); }
        else fechar(bt.valor === undefined ? true : bt.valor);
      } else if (e.target === ov) fechar(null);
    });
    document.addEventListener("keydown", tecla);
    document.body.appendChild(ov);
    if (aoAbrir) aoAbrir(ov);
    setTimeout(() => (ov.querySelector("input,select,textarea") || ov.querySelector(".dlg-acoes button:last-child")).focus(), 30);
  });
}
export const confirmar = (titulo, html, sim = "Confirmar") => dialogo({ titulo, html, botoes: [{ rotulo: "Cancelar", valor: false }, { rotulo: sim, valor: true }] });

/* ---------- gráficos simples ---------- */
export function barras(itens, { max = 100, sufixo = "%", vazio = "Sem dados ainda.", inverso = false } = {}){
  if (!itens.length) return `<p class="vazio">${vazio}</p>`;
  return `<ul class="barras">${itens.map(i => {
    const p = i.valor === null ? 0 : Math.max(0, Math.min(100, 100 * i.valor / max));
    const v = inverso ? 100 - (i.valor ?? 0) : i.valor;
    const cls = i.valor === null || sufixo !== "%" ? "" : v >= 70 ? "bom" : v >= 50 ? "medio" : "fraco";
    return `<li><span class="b-rot" title="${esc(i.rotulo)}">${esc(i.rotulo)}</span><span class="b-trilho" aria-hidden="true"><span class="b-barra ${cls}" style="width:${p}%"></span></span><span class="b-val">${i.valor === null ? "—" : num(i.valor) + sufixo}${i.extra ? ` <small class="fraco">${i.extra}</small>` : ""}</span></li>`;
  }).join("")}</ul>`;
}
export function baixar(blob, nome){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
/* Canvas nítido em telas de alta densidade; devolve o contexto já escalado e as medidas em px CSS. */
export function prepararCanvas(cv, alturaPorLargura = 0.56, alturaMin = 220){
  const w = Math.max(260, cv.parentElement.clientWidth || 600);
  const h = Math.max(alturaMin, Math.round(w * alturaPorLargura));
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cv.style.height = h + "px";
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w, h };
}
