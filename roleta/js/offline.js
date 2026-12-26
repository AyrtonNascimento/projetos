/* Roleta · funcionar sem internet (lado da página)
   Registra o sw.js (que guarda o jogo no aparelho), mostra o aviso "Sem internet" acima do conteúdo
   e, onde houver [data-instalar], o botão de instalar e o selo "Já funciona sem internet".
   Uso: <script src="js/offline.js?v=20261226a" defer></script> no index.html. */
(function () {
  const V = "20261226a";
  const BASE = new URL("../", document.currentScript.src).href;
  let pedido = null, pronto = false;

  const css = document.createElement("style");
  css.textContent = `
  .dp-off{margin:0 0 16px;box-sizing:border-box;padding:.75rem 1rem;border:2px solid #e9c46a;border-left:8px solid #e9c46a;border-radius:14px;background:#073d23;color:#f6f1e3;font:600 .95rem/1.45 Outfit,system-ui,sans-serif}
  .dp-off[hidden],[data-instalar][hidden]{display:none}
  [data-instalar]{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:14px 0 0;font:600 .9rem/1.4 Outfit,system-ui,sans-serif;color:#bcd8c6}
  [data-instalar] button{font:700 .9rem Outfit,system-ui,sans-serif;padding:.55rem .95rem;border:2px solid #e9c46a;border-radius:12px;background:#0a4a2b;color:#f6f1e3;cursor:pointer}
  [data-instalar] button:focus-visible{outline:3px solid #e9c46a;outline-offset:2px}
  .dp-selo{display:inline-block;padding:.3rem .7rem;border-radius:999px;background:#0a4a2b;color:#f6f1e3;border:1.5px solid #e9c46a}`;
  document.head.appendChild(css);

  function aviso() {
    let el = document.getElementById("dpOffAviso");
    if (!el) {
      el = document.createElement("p"); el.id = "dpOffAviso"; el.className = "dp-off"; el.setAttribute("role", "status"); el.hidden = true;
      const alvo = document.querySelector(".top") || document.querySelector("main") || document.body.firstElementChild;
      alvo.parentNode.insertBefore(el, alvo);
    }
    return el;
  }
  function atualizarAviso() {
    const el = aviso();
    el.hidden = navigator.onLine;
    el.innerHTML = navigator.onLine ? "" : "📴 <b>Sem internet.</b> A roleta funciona inteira: apostar, girar, ver o histórico e as estatísticas. "
      + "O saldo e o histórico ficam neste aparelho e vão para a sua conta quando a conexão voltar. O envio da autoavaliação do GEPTEC e o primeiro login precisam de internet.";
  }

  const iOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  function preencher(el) {
    const selo = pronto ? `<span class="dp-selo">📴 Já funciona sem internet neste aparelho.</span>` : "";
    if (pedido && !instalado()) {
      el.innerHTML = `<button type="button" data-instalar-bt>📲 Instalar a Roleta</button> ${selo}`;
      el.querySelector("[data-instalar-bt]").addEventListener("click", async () => {
        const p = pedido; pedido = null; p.prompt();
        try { await p.userChoice; } catch (e) {}
        atualizarSlots();
      });
    } else if (iOS() && !instalado()) {
      el.innerHTML = `<span>📲 Para instalar no iPhone ou iPad: toque em Compartilhar e depois em "Adicionar à Tela de Início".</span> ${selo}`;
    } else el.innerHTML = selo;
    el.hidden = !el.innerHTML;
  }
  function atualizarSlots() { document.querySelectorAll("[data-instalar]").forEach(preencher); }

  function iniciar() {
    atualizarAviso(); atualizarSlots();
    addEventListener("online", atualizarAviso); addEventListener("offline", atualizarAviso);
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedido = e; atualizarSlots(); });
    addEventListener("appinstalled", () => { pedido = null; atualizarSlots(); });
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register(BASE + "sw.js?v=" + V, { scope: BASE })
        .then(() => navigator.serviceWorker.ready).then(() => { pronto = true; atualizarSlots(); })
        .catch(() => { /* navegador sem suporte ou bloqueado: o jogo segue funcionando com internet */ });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
