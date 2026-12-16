/* =========================================================
   GEPTEC · contador de acessos (pessoas online, visualizações e visitantes)
   Uso: <script src="../contador.js" defer></script>  (opcional: data-pagina="nome")
   Mostra os números em qualquer elemento [data-contador] ("completo" ou "mini").
   Sem elemento na página, acrescenta uma linha discreta no rodapé.
   Privacidade: o navegador cria um número aleatório (sem nome, e-mail ou IP) e o servidor guarda só o hash dele.
   ========================================================= */
(() => {
  "use strict";
  const eu = document.currentScript;
  const raiz = new URL(".", eu.src);                         // pasta projetos/ (= /geptec/ no servidor)
  const API = new URL("api/visitas.php", raiz).href;
  const pagina = eu.dataset.pagina || decodeURIComponent(location.pathname).replace(decodeURIComponent(raiz.pathname), "").replace(/index\.html?$/, "").replace(/\/$/, "") || "inicio";
  let v = "";
  try { v = localStorage.getItem("geptec_visitante") || ""; } catch (e) { /* sem armazenamento */ }
  if (!/^[a-f0-9]{32}$/.test(v)) {
    const b = new Uint8Array(16); (crypto.getRandomValues ? crypto.getRandomValues(b) : b.forEach((_, i) => { b[i] = Math.random() * 256; }));
    v = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
    try { localStorage.setItem("geptec_visitante", v); } catch (e) { /* nada */ }
  }
  const fmt = n => Number(n || 0).toLocaleString("pt-BR");
  const css = `.gc-mini{display:inline-flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:.84rem;font-weight:700;opacity:.92}
    .gc-mini span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
    .gc-mini .gc-on{width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.7);animation:gcPulso 2s infinite}
    @keyframes gcPulso{70%{box-shadow:0 0 0 7px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}
    @media (prefers-reduced-motion:reduce){.gc-mini .gc-on{animation:none}}
    p.gc-rodape{text-align:center;margin:10px auto 0}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function mini(d){
    return `<span class="gc-mini" role="status" aria-label="Acessos"><span><i class="gc-on" aria-hidden="true"></i><b>${fmt(d.online)}</b>&nbsp;online agora</span>`
      + `<span>👁️ <b>${fmt(d.pagina_visualizacoes)}</b>&nbsp;visualizações</span><span>🧑 <b>${fmt(d.pagina_visitantes)}</b>&nbsp;visitantes</span></span>`;
  }
  function desenhar(d){
    window.GEPTEC_ACESSOS = d;
    let alvos = document.querySelectorAll("[data-contador]");
    if (!alvos.length) {
      const rod = [...document.querySelectorAll("footer")].pop();
      if (!rod) return;
      const p = document.createElement("p"); p.className = "gc-rodape"; p.dataset.contador = "mini"; rod.appendChild(p); alvos = [p];
    }
    alvos.forEach(el => { if (el.dataset.contador !== "completo") el.innerHTML = mini(d); });
    document.dispatchEvent(new CustomEvent("geptec:acessos", { detail: d }));
  }
  let pausaAte = 0, ultimo = 0;
  async function enviar(nova){
    // "ainda estou aqui" no máximo 1 vez por minuto (trocar de aplicativo várias vezes não conta de novo)
    if (!nova && (Date.now() < pausaAte || Date.now() - ultimo < 60000)) return;
    ultimo = Date.now();
    try {
      const r = await fetch(API, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pagina, v, nova }), keepalive: true });
      if (r.status === 503) { pausaAte = Date.now() + 600000; return; }   // banco sobrecarregado: o contador espera 10 min
      const j = await r.json(); if (j && String(j.success) === "true") desenhar(j);
    } catch (e) { /* sem servidor: não mostra nada */ }
  }
  const iniciar = () => { enviar(true); setInterval(() => { if (document.visibilityState === "visible") enviar(false); }, 180000); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") enviar(false); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
  window.GEPTEC_CONTADOR = { pagina, atualizar: () => enviar(false) };
})();
