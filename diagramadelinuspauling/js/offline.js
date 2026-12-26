/* Diagrama de Linus Pauling · funcionar sem internet (lado da página)
   Registra o sw.js (que guarda o jogo no aparelho), mostra o aviso "Sem internet" acima do conteúdo
   e, onde houver [data-instalar], o botão de instalar e o selo "Já funciona sem internet".
   Uso: <script src="js/offline.js?v=20261226a" defer></script> no index.html. */
(function () {
  const V = "20261226a";
  const BASE = new URL("../", document.currentScript.src).href;
  let pedido = null, pronto = false;

  const css = document.createElement("style");
  css.textContent = `
  .dp-off{max-width:1180px;margin:14px auto 0;width:calc(100% - 32px);box-sizing:border-box;padding:.75rem 1rem;border:2px solid #0d3b66;border-left:8px solid #f7b32b;border-radius:14px;background:#fff6dd;color:#10213a;font:700 .95rem/1.45 Nunito,system-ui,sans-serif}
  .dp-off[hidden],[data-instalar][hidden]{display:none}
  [data-instalar]{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;max-width:1180px;margin:14px auto 0;width:calc(100% - 32px);font:700 .9rem/1.4 Nunito,system-ui,sans-serif;color:#5d6e85}
  [data-instalar] button{font:800 .9rem Nunito,system-ui,sans-serif;padding:.55rem .95rem;border:2px solid #0d3b66;border-radius:12px;background:#fff;color:#0d3b66;cursor:pointer}
  [data-instalar] button:focus-visible{outline:3px solid #f7b32b;outline-offset:2px}
  .dp-selo{display:inline-block;padding:.3rem .7rem;border-radius:999px;background:#e8f5ec;color:#18722f;border:1.5px solid #1f8a3b}`;
  document.head.appendChild(css);

  function aviso() {
    let el = document.getElementById("dpOffAviso");
    if (!el) {
      el = document.createElement("p"); el.id = "dpOffAviso"; el.className = "dp-off"; el.setAttribute("role", "status"); el.hidden = true;
      const alvo = document.querySelector("main") || document.body.firstElementChild;
      alvo.parentNode.insertBefore(el, alvo);
    }
    return el;
  }
  function atualizarAviso() {
    const el = aviso();
    el.hidden = navigator.onLine;
    el.innerHTML = navigator.onLine ? "" : "📴 <b>Sem internet.</b> O jogo funciona inteiro: o diagrama, as distribuições, as dicas, a resolução e a pontuação. "
      + "O progresso fica neste aparelho e vai para a sua conta quando a conexão voltar. O envio da autoavaliação e o primeiro login precisam de internet.";
  }

  const iOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  function preencher(el) {
    const selo = pronto ? `<span class="dp-selo">📴 Já funciona sem internet neste aparelho.</span>` : "";
    if (pedido && !instalado()) {
      el.innerHTML = `<button type="button" data-instalar-bt>📲 Instalar o Diagrama de Pauling</button> ${selo}`;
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
