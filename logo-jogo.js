/* =========================================================
   GEPTEC · logo do jogo na interface (pedido da coordenação, 31/12/2026).
   1. Cabeçalho: o desenho da marca vira o ícone do app escolhido no painel de logos (icone-192.png da pasta),
      e o cabeçalho fica preso no alto (sticky) quando é uma barra baixa, para a logo seguir visível na partida.
   2. Mesa: um selo pequeno com a logo no canto da mesa da partida (cartas, tabuleiro ou roletas).
   3. Foto e vídeo: captura.js desenha o mesmo ícone ao lado do nome (ver carimbar e faixa).
   Uso: <script src="../logo-jogo.js?v=2" defer></script>. Atributos opcionais no script:
   data-marca="seletor" (onde fica o desenho da marca) e data-mesa="seletor" (as mesas de jogo).
   Sem dependências; não muda nada se a página não tiver o ícone.
   ========================================================= */
(function(){
  const eu = document.currentScript, L = document.querySelector('link[href*="icone-192"]');
  if (!L) return;
  const SRC = L.href;
  /* jogos sem a classe .marca/.brand: onde fica o desenho do cabeçalho */
  const MARCA = { dadospauling: ["header .w-11.h-11", "troca"], roleta: [".wrap > h1", "antes"], auraorganica: ["#hero .txt", "antes"] };
  const MESA = { roleta: ".table", roletasdonox: "#pj" };
  const pasta = (location.pathname.split("/").filter(Boolean).slice(-2, -1)[0] || "");
  const esp = MARCA[pasta] || null, selMarca = (eu && eu.dataset.marca) || (esp && esp[0]) || "header .marca, header .brand, .topo .marca, .app-topo .marca, .topbar .brand";
  const selMesa = (eu && eu.dataset.mesa) || MESA[pasta] || ".mesa, .tab-caixa, .rodas, .tabuleiro, .mesa3d";

  const css = document.createElement("style");
  css.textContent = `.gk-logo{display:block;width:100%;height:100%;object-fit:contain;border-radius:22%}
.gk-logo-cx{display:inline-flex;flex:none;width:40px;height:40px;align-items:center;justify-content:center}
h1 > .gk-logo-cx{width:1.15em;height:1.15em;vertical-align:-.15em;margin-right:.35em;display:inline-flex}
.gk-logo-mesa{position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:22%;opacity:.9;pointer-events:none;z-index:2;box-shadow:0 1px 4px rgba(0,0,0,.25)}
.mesa:has(> .gk-logo-mesa) > .mesa-h{padding-right:40px}
.gk-preso{position:sticky!important;top:0;z-index:40}
@media print{.gk-logo-mesa{display:none}}`;
  document.head.appendChild(css);
  const img = (cls) => { const i = new Image(); i.src = SRC; i.alt = ""; i.className = cls; i.decoding = "async"; return i; };

  /* 1. cabeçalho */
  function cabecalho(){
    const m = document.querySelector(selMarca); if (!m || m.dataset.gkLogo) return !!m;
    m.dataset.gkLogo = "1";
    const alvo = esp ? (esp[1] === "troca" ? m : null) : [...m.children].find(c => c.matches("svg, img, .brand-mark, .logo-box, .marca-ic") || (c.children.length === 1 && c.firstElementChild.matches("svg, img, i") && !c.textContent.trim()));
    if (alvo && (alvo.matches("svg, img"))) {
      const r = alvo.getBoundingClientRect(), cx = document.createElement("span"); cx.className = "gk-logo-cx";
      if (r.width > 8) { cx.style.width = r.width + "px"; cx.style.height = r.height + "px"; }
      cx.appendChild(img("gk-logo")); alvo.replaceWith(cx);
    } else if (alvo) { const r = alvo.getBoundingClientRect(); alvo.textContent = ""; alvo.appendChild(img("gk-logo")); if (r.width > 8) { alvo.style.width = r.width + "px"; alvo.style.height = r.height + "px"; } alvo.style.padding = "0"; alvo.style.background = "none"; }
    else { const cx = document.createElement("span"); cx.className = "gk-logo-cx"; cx.appendChild(img("gk-logo")); m.prepend(cx); }
    /* barra baixa (até 96 px) e ainda não presa: fica no alto da tela */
    const h = m.closest("header") || m.parentElement;
    if (h) { const st = getComputedStyle(h); if (st.position === "static" && h.getBoundingClientRect().height <= 96) h.classList.add("gk-preso"); }
    return true;
  }
  /* 2. mesa */
  function mesas(raiz){
    (raiz.matches && raiz.matches(selMesa) ? [raiz] : []).concat([...(raiz.querySelectorAll ? raiz.querySelectorAll(selMesa) : [])]).forEach(el => {
      const meu = el.querySelector(":scope > .gk-logo-mesa");
      /* só a mesa mais interna ganha o selo (a de fora perde, se uma de dentro aparecer) */
      if (el.querySelector(selMesa)) { if (meu) meu.remove(); return; }
      if (meu || el.closest(".gk-sem-logo") || el.getBoundingClientRect().width < 160) return;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.appendChild(img("gk-logo-mesa"));
    });
  }
  function iniciar(){
    if (!cabecalho()) { let n = 0; const t = setInterval(() => { if (cabecalho() || ++n > 20) clearInterval(t); }, 300); }
    mesas(document.body);
    let pend = false;
    new MutationObserver(() => { if (pend) return; pend = true; setTimeout(() => { pend = false; mesas(document.body); }, 120); }).observe(document.body, { childList: true, subtree: true });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", iniciar) : iniciar();
})();
