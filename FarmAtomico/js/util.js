/* =========================================================
   Farm Atômico · utilidades de interface (API, avisos, diálogos, sons, avatares, preferências)
   ========================================================= */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* Textos do banco podem ter <sub>, <sup>, <b>, <i>, <br>, listas e parágrafos (vindos do jogo original ou do professor). Todo o resto é escapado. */
export function rico(s){
  const ok = /^<\/?(sub|sup|b|i|br|p|ol|ul|li|em|strong)(\s+type="[IiAa1]")?\s*\/?>$/i;
  return String(s ?? "").split(/(<[^>]{0,40}>)/g).map(p => ok.test(p) ? p : esc(p)).join("");
}
export const semTags = s => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
export const num = (x, d = 0) => (x === null || x === undefined || x === "") ? "—" : Number(x).toLocaleString("pt-BR", { maximumFractionDigits: d });
export const embaralhar = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const LETRAS = "ABCDE";
export const MODOS = { farm: "Farm Individual", diario: "Desafio Diário", revisao: "Revisão Inteligente", simulado: "Simulado", atividade: "Atividade do professor", lab: "Fixação no Laboratório", sala: "Arena de Química" };
export const tempoTxt = s => { s = Math.max(0, Math.round(s || 0)); const m = Math.floor(s / 60); return m ? `${m} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`; };

/* ---------- API (mesma sessão do GEPTEC: ../api/) ---------- */
const BASE_API = new URL("../api/", location.href);
export class ErroApi extends Error { constructor(m, status){ super(m); this.status = status; } }
export async function api(acao, corpo, arquivo = "farm.php", extra = ""){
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
export const urlApi = (arquivo, params) => new URL(`${arquivo}?${params}`, BASE_API).href;

/* ---------- preferências deste aparelho (somam-se às do botão ♿) ---------- */
const PREF = "farm_pref";
const padrao = { som: true, volume: 0.6, fonte: 0, calmo: false, voz_auto: false };
export const pref = Object.assign({}, padrao, (() => { try { return JSON.parse(localStorage.getItem(PREF) || "{}"); } catch (e) { return {}; } })());
export function salvarPref(){ try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) {} aplicarPref(); }
export function aplicarPref(){
  const h = document.documentElement;
  ["fa-fonte--1", "fa-fonte-1", "fa-fonte-2", "fa-fonte-3"].forEach(c => h.classList.remove(c));
  if (pref.fonte) h.classList.add("fa-fonte-" + pref.fonte);
  h.classList.toggle("fa-calmo", !!pref.calmo);
}
aplicarPref();

/* ---------- sons (Web Audio, sem arquivos; volume independente) ---------- */
let ctxAudio = null;
export function som(tipo){
  if (!pref.som || pref.volume <= 0) return legendaSom(tipo);
  try {
    ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
    const notas = { acerto: [523, 659, 784], erro: [330, 247], conquista: [523, 659, 784, 1047], clique: [880], fim: [392, 523, 659, 784], alerta: [700, 700] }[tipo] || [600];
    const t0 = ctxAudio.currentTime;
    notas.forEach((f, i) => {
      const o = ctxAudio.createOscillator(), g = ctxAudio.createGain();
      o.type = tipo === "erro" ? "triangle" : "sine"; o.frequency.value = f;
      const ini = t0 + i * 0.11;
      g.gain.setValueAtTime(0.0001, ini); g.gain.exponentialRampToValueAtTime(0.18 * pref.volume, ini + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ini + 0.22);
      o.connect(g).connect(ctxAudio.destination); o.start(ini); o.stop(ini + 0.25);
    });
  } catch (e) {}
  legendaSom(tipo);
}
function legendaSom(tipo){
  const txt = { acerto: "[som de acerto]", erro: "[som de erro]", conquista: "[som de conquista]", fim: "[som de fim de atividade]", alerta: "[alerta: tempo acabando]" }[tipo];
  if (txt && window.GEPTEC_A11Y && GEPTEC_A11Y.legenda) GEPTEC_A11Y.legenda(txt);
}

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
/* Efeito de "+Aura" no centro da tela (desligado com "sem animações"). */
export function estouro(txt){
  if (semMovimento()) return;
  const d = document.createElement("div"); d.className = "estouro"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<span>${esc(txt)}</span>`; document.body.appendChild(d); setTimeout(() => d.remove(), 1200);
}
/* Conquistas e missões recém-ganhas que a API devolveu. */
export function celebrar(r){
  (r.medalhas_novas || []).forEach((m, i) => setTimeout(() => { toast(`${m.ic} <b>Conquista desbloqueada:</b> ${esc(m.nome)}<br><small>${esc(m.desc)}</small>`, "conquista", 6500); som("conquista"); }, 600 + i * 900));
  if ((r.missoes_novas || []).length) setTimeout(() => toast(`📅 Missão do dia concluída! <b class="aura-txt">+${300 * r.missoes_novas.length} Aura</b>`, "conquista", 5000), 400);
  if ((r.medalhas_novas || []).length || (r.missoes_novas || []).length) document.dispatchEvent(new CustomEvent("fa:atualizar"));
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
      if (e.key === "Tab") { // mantém o foco dentro do diálogo
        const f = $$("button,input,select,textarea,a[href]", ov).filter(x => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-i]");
      if (b) {
        const bt = botoes[+b.dataset.i];
        if (typeof bt.valor === "function") { const v = bt.valor(ov); if (v !== undefined) fechar(v); }   // undefined = validação falhou, fica aberto
        else fechar(bt.valor === undefined ? true : bt.valor);
      }
      else if (e.target === ov) fechar(null);
    });
    document.addEventListener("keydown", tecla);
    document.body.appendChild(ov);
    if (aoAbrir) aoAbrir(ov);
    setTimeout(() => (ov.querySelector("input,select,textarea") || ov.querySelector(".dlg-acoes button:last-child")).focus(), 30);
  });
}
export const confirmar = (titulo, html, sim = "Confirmar") => dialogo({ titulo, html, botoes: [{ rotulo: "Cancelar", valor: false }, { rotulo: sim, valor: true }] });

/* ---------- acessibilidade ---------- */
export function ler(texto){
  const t = semTags(texto);
  if (window.GEPTEC_A11Y && GEPTEC_A11Y.ler) return GEPTEC_A11Y.ler(t);
  if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); }
}
export const fatorA11y = () => (window.GEPTEC_A11Y && GEPTEC_A11Y.fatorTempo) ? GEPTEC_A11Y.fatorTempo() : 1;
export const semMovimento = () => pref.calmo || (window.GEPTEC_A11Y && GEPTEC_A11Y.tem && GEPTEC_A11Y.tem("movimento")) || matchMedia("(prefers-reduced-motion: reduce)").matches;
export function anunciar(txt){
  let r = $("#faAnuncio");
  if (!r) { r = document.createElement("div"); r.id = "faAnuncio"; r.className = "so-leitor"; r.setAttribute("aria-live", "assertive"); document.body.appendChild(r); }
  r.textContent = ""; setTimeout(() => { r.textContent = txt; }, 50);
}

/* ---------- avatares (desenhos próprios, sem imagens externas) ---------- */
const AV = {
  proton: `<circle cx="50" cy="50" r="30" fill="#ff6b6b"/><text x="50" y="62" font-size="36" text-anchor="middle" fill="#fff" font-weight="900">+</text>`,
  neutron: `<circle cx="50" cy="50" r="30" fill="#9aa7b4"/><text x="50" y="61" font-size="30" text-anchor="middle" fill="#fff" font-weight="900">0</text>`,
  eletron: `<ellipse cx="50" cy="50" rx="38" ry="14" fill="none" stroke="#7cc7ff" stroke-width="4"/><circle cx="86" cy="50" r="9" fill="#7cc7ff"/><circle cx="50" cy="50" r="8" fill="#fff"/>`,
  nucleo: `<circle cx="42" cy="44" r="14" fill="#ff6b6b"/><circle cx="58" cy="44" r="14" fill="#9aa7b4"/><circle cx="50" cy="58" r="14" fill="#ff6b6b"/><circle cx="42" cy="60" r="10" fill="#9aa7b4"/>`,
  orbita: `<circle cx="50" cy="50" r="9" fill="#ffd166"/><circle cx="50" cy="50" r="24" fill="none" stroke="#fff" stroke-width="3"/><circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="3"/><circle cx="74" cy="50" r="5" fill="#7cc7ff"/><circle cx="50" cy="12" r="5" fill="#7cc7ff"/>`,
  chama: `<path d="M50 12 C70 36 78 52 66 72 C60 84 40 84 34 72 C24 54 40 46 44 30 C50 42 56 44 50 12Z" fill="#ffb02e"/><path d="M50 50 C58 60 58 70 50 76 C42 70 44 60 50 50Z" fill="#fff3b0"/>`,
  raio: `<path d="M58 8 L26 56 H48 L40 92 L76 40 H54 Z" fill="#ffe14d"/>`,
  cristal: `<path d="M50 10 L80 38 L50 90 L20 38 Z" fill="#7ee0ff"/><path d="M20 38 H80 M50 10 L40 38 L50 90 L60 38 Z" stroke="#fff" stroke-width="2" fill="none"/>`,
  quantum: `<circle cx="50" cy="50" r="7" fill="#fff"/>${[0, 60, 120].map(a => `<ellipse cx="50" cy="50" rx="38" ry="12" fill="none" stroke="#c38bff" stroke-width="3" transform="rotate(${a} 50 50)"/>`).join("")}`,
  alfa: `<text x="50" y="68" font-size="58" text-anchor="middle" fill="#fff" font-weight="900" font-family="serif">α</text>`,
  foton: `<path d="M8 50 Q20 26 32 50 T56 50 T80 50" fill="none" stroke="#ffd166" stroke-width="5"/><path d="M80 40 L94 50 L80 60 Z" fill="#ffd166"/>`,
  isotopo: `<text x="22" y="40" font-size="20" fill="#fff" font-weight="900">A</text><text x="22" y="82" font-size="20" fill="#fff" font-weight="900">Z</text><text x="56" y="70" font-size="44" text-anchor="middle" fill="#fff" font-weight="900" transform="translate(10 0)">X</text>`
};
export const NOMES_AVATAR = { proton: "Próton", neutron: "Nêutron", eletron: "Elétron", nucleo: "Núcleo", orbita: "Órbita", chama: "Chama", raio: "Raio catódico", cristal: "Cristal", quantum: "Átomo quântico", alfa: "Partícula alfa", foton: "Fóton", isotopo: "Isótopo" };
export function avatar(id, cor = "#4ecca3", tam = 48, rot = ""){
  const nome = NOMES_AVATAR[id] || "Avatar";
  return `<span class="avatar" style="width:${tam}px;height:${tam}px;background:${esc(cor)}" ${rot ? `role="img" aria-label="${esc(rot || nome)}"` : 'aria-hidden="true"'}>
    <svg viewBox="0 0 100 100">${AV[id] || AV.proton}</svg></span>`;
}

/* ---------- gráficos simples em HTML/SVG ---------- */
export function barras(itens, { max = 100, sufixo = "%", vazio = "Sem dados ainda." } = {}){
  if (!itens.length) return `<p class="vazio">${vazio}</p>`;
  return `<ul class="barras">${itens.map(i => {
    const p = i.valor === null ? 0 : Math.max(0, Math.min(100, 100 * i.valor / max));
    const cls = i.valor === null ? "" : (sufixo !== "%" ? "" : i.valor >= 70 ? "bom" : i.valor >= 50 ? "medio" : "fraco");
    return `<li><span class="b-rot" title="${esc(i.rotulo)}">${esc(i.rotulo)}</span><span class="b-trilho" aria-hidden="true"><span class="b-barra ${cls}" style="width:${p}%"></span></span><span class="b-val">${i.valor === null ? "—" : num(i.valor) + sufixo}${i.extra ? ` <small>${i.extra}</small>` : ""}</span></li>`;
  }).join("")}</ul>`;
}
export function baixar(blob, nome){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
/* Link de vídeo externo → incorporação (YouTube sem cookies, Vimeo). Outros: null (vira link). */
export function embed(url){
  try {
    const u = new URL(url);
    let id = null;
    if (/youtube\.com$/.test(u.hostname.replace(/^www\.|^m\./, ""))) id = u.searchParams.get("v") || (u.pathname.match(/\/(embed|shorts)\/([\w-]{6,})/) || [])[2];
    if (u.hostname === "youtu.be") id = u.pathname.slice(1);
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?cc_load_policy=1&hl=pt-BR&cc_lang_pref=pt`;
    const v = u.hostname.endsWith("vimeo.com") && u.pathname.match(/\/(\d{5,})/);
    if (v) return `https://player.vimeo.com/video/${v[1]}?texttrack=pt-BR`;
  } catch (e) {}
  return null;
}
