/* =========================================================
   GEPTEC · botões de compartilhar (WhatsApp, Instagram, Facebook, X, Telegram, LinkedIn, e-mail, copiar link)
   Uso: <script src="../compartilhar.js" defer></script>
     HTML: <div data-compartilhar data-url="..." data-titulo="..." data-texto="..."></div>
     JS:   GEPTEC_SHARE.html({ url, titulo, texto })  → devolve o HTML da barra
   Sem data-url, compartilha a página atual. No celular, "Mais…" abre o compartilhamento do próprio aparelho.
   O Instagram não aceita links pela web: o botão copia o link e, no celular, abre o compartilhamento do aparelho.
   ========================================================= */
(() => {
  "use strict";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const enc = encodeURIComponent;
  const REDES = [
    { id: "whatsapp", nome: "WhatsApp", cor: "#25D366", url: (u, t) => `https://wa.me/?text=${enc(t + " " + u)}` },
    { id: "instagram", nome: "Instagram", cor: "#E1306C", acao: "instagram" },
    { id: "facebook", nome: "Facebook", cor: "#1877F2", url: u => `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}` },
    { id: "x", nome: "X", cor: "#111111", url: (u, t) => `https://twitter.com/intent/tweet?text=${enc(t)}&url=${enc(u)}` },
    { id: "telegram", nome: "Telegram", cor: "#229ED9", url: (u, t) => `https://t.me/share/url?url=${enc(u)}&text=${enc(t)}` },
    { id: "linkedin", nome: "LinkedIn", cor: "#0A66C2", url: u => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}` },
    { id: "email", nome: "E-mail", cor: "#6B7280", url: (u, t, ti) => `mailto:?subject=${enc(ti)}&body=${enc(t + "\n\n" + u)}` },
    { id: "copiar", nome: "Copiar link", cor: "#374151", acao: "copiar" },
    { id: "mais", nome: "Mais…", cor: "#4B5563", acao: "nativo" }
  ];
  const ICONE = {
    whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.6-.1 1.2Z"/>',
    instagram: '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4ZM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4ZM12 2c-2.7 0-3 0-4.1.1C4.6 2.2 2.2 4.6 2.1 7.9 2 9 2 9.3 2 12s0 3 .1 4.1c.1 3.3 2.5 5.7 5.8 5.8 1.1.1 1.4.1 4.1.1s3 0 4.1-.1c3.3-.1 5.7-2.5 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3-.1-4.1c-.1-3.3-2.5-5.7-5.8-5.8C15 2 14.7 2 12 2Zm0 1.8c2.7 0 3 0 4 .1 2.4.1 3.9 1.6 4 4 .1 1 .1 1.3.1 4s0 3-.1 4c-.1 2.4-1.6 3.9-4 4-1 .1-1.3.1-4 .1s-3 0-4-.1c-2.4-.1-3.9-1.6-4-4-.1-1-.1-1.3-.1-4s0-3 .1-4c.1-2.4 1.6-3.9 4-4 1-.1 1.3-.1 4-.1Z"/>',
    facebook: '<path d="M14 8V6.3c0-.8.2-1.3 1.4-1.3H17V2.1C16.7 2 15.8 2 14.7 2 12.4 2 11 3.4 11 5.9V8H8.5v3H11v11h3V11h2.6l.4-3h-3Z"/>',
    x: '<path d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.3l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/>',
    telegram: '<path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5l18.5-7.1c.9-.3 1.6.2 1.4 1.2Z"/>',
    linkedin: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm6.5 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.9-1.8-2.9s-2 1.4-2 2.8V21h-4V9.5Z"/>',
    email: '<path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 2.2V17h16V7.2l-8 5.3-8-5.3ZM5.5 7l6.5 4.3L18.5 7h-13Z"/>',
    copiar: '<path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a3 3 0 1 1 4.2 4.2l-2 2a1 1 0 1 1-1.4-1.4l2-2a1 1 0 0 0-1.4-1.4L12 13.4a1 1 0 0 1-1.4 0Zm2.8-2.8a1 1 0 0 1 0 1.4l-3.5 3.5a3 3 0 1 1-4.2-4.2l2-2a1 1 0 1 1 1.4 1.4l-2 2a1 1 0 0 0 1.4 1.4L12 10.6a1 1 0 0 1 1.4 0Z"/>',
    mais: '<path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7a3 3 0 0 0 .1.8L8.4 11.2a3 3 0 1 0 0 1.6l6.7 3.4A3 3 0 1 0 18 16Z"/>'
  };
  const css = `.gs-barra{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}
    .gs-barra .gs-rot{font-weight:800;font-size:.85rem;margin-right:2px}
    .gs-bt{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:40px;min-height:40px;padding:6px 10px;border-radius:999px;border:0;background:var(--gs);color:#fff;font:800 .8rem system-ui,sans-serif;cursor:pointer;text-decoration:none;line-height:1}
    .gs-bt svg{width:18px;height:18px;fill:currentColor;flex:0 0 auto}
    .gs-bt:hover{filter:brightness(1.12)} .gs-bt:focus-visible{outline:3px solid #ffd166;outline-offset:2px}
    .gs-barra.compacta .gs-bt span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
    .gs-barra.compacta .gs-bt{padding:6px;width:40px}
    .gs-aviso{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;background:#111;color:#fff;padding:10px 16px;border-radius:12px;font:700 .92rem system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:92vw;text-align:center}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function aviso(t){ const d = document.createElement("div"); d.className = "gs-aviso"; d.setAttribute("role", "status"); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); }
  async function copiar(u){ try { await navigator.clipboard.writeText(u); return true; } catch (e) { const t = document.createElement("textarea"); t.value = u; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (x) { /* nada */ } t.remove(); return ok; } }

  function html({ url, titulo, texto, compacta = false, rotulo = "Compartilhar:" } = {}){
    const u = url || location.href, ti = titulo || document.title, tx = texto || ti;
    const nativo = !!navigator.share;
    return `<div class="gs-barra${compacta ? " compacta" : ""}" role="group" aria-label="Compartilhar ${esc(ti)}" data-gs-url="${esc(u)}" data-gs-titulo="${esc(ti)}" data-gs-texto="${esc(tx)}">
      ${rotulo ? `<span class="gs-rot">${esc(rotulo)}</span>` : ""}
      ${REDES.filter(r => r.id !== "mais" || nativo).map(r => r.url
        ? `<a class="gs-bt" style="--gs:${r.cor}" href="${esc(r.url(u, tx, ti))}" target="_blank" rel="noopener" data-gs="${r.id}" aria-label="Compartilhar no ${esc(r.nome)}" title="${esc(r.nome)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[r.id]}</svg><span>${esc(r.nome)}</span></a>`
        : `<button type="button" class="gs-bt" style="--gs:${r.cor}" data-gs="${r.id}" aria-label="${esc(r.id === "copiar" ? "Copiar o link" : r.id === "instagram" ? "Compartilhar no Instagram" : "Mais opções de compartilhamento")}" title="${esc(r.nome)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[r.id]}</svg><span>${esc(r.nome)}</span></button>`).join("")}
    </div>`;
  }
  document.addEventListener("click", async e => {
    const b = e.target.closest("button[data-gs]"); if (!b) return;
    const bar = b.closest(".gs-barra"), u = bar.dataset.gsUrl, ti = bar.dataset.gsTitulo, tx = bar.dataset.gsTexto;
    const acao = b.dataset.gs;
    if (acao === "copiar") { aviso(await copiar(u) ? "Link copiado! Cole onde quiser." : "Não deu para copiar. Link: " + u); return; }
    if (acao === "nativo" || (acao === "instagram" && navigator.share)) {
      if (acao === "instagram") await copiar(u);
      try { await navigator.share({ title: ti, text: tx, url: u }); } catch (x) { /* cancelado */ }
      return;
    }
    if (acao === "instagram") { const ok = await copiar(u); aviso(ok ? "Link copiado! No Instagram, cole no Direct, na bio ou num story (figurinha de link)." : "Copie este link para o Instagram: " + u); window.open("https://www.instagram.com/", "_blank", "noopener"); }
  });
  function montarTodos(raiz = document){
    raiz.querySelectorAll("[data-compartilhar]:not([data-gs-pronto])").forEach(el => {
      el.dataset.gsPronto = "1";
      el.innerHTML = html({ url: el.dataset.url ? new URL(el.dataset.url, location.href).href : "", titulo: el.dataset.titulo, texto: el.dataset.texto, compacta: el.hasAttribute("data-compacta"), rotulo: el.dataset.rotulo ?? "Compartilhar:" });
    });
  }
  window.GEPTEC_SHARE = { html, montarTodos };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => montarTodos()); else montarTodos();
  let pend = 0;
  new MutationObserver(() => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; montarTodos(); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();
