/* Dados Pauling · funcionar sem internet (lado da página)
   Registra o sw.js (que guarda o jogo no aparelho), mostra o aviso "Sem internet" acima do conteúdo
   e, onde houver [data-instalar], o botão de instalar e o selo "Já funciona sem internet".
   Uso: <script src="js/offline.js?v=20261226a" defer></script> no index.html. */
(function () {
  const V = "20261226a";
  const BASE = new URL("../", document.currentScript.src).href;
  let pedido = null, pronto = false;

  const css = document.createElement("style");
  css.textContent = `
  .dp-off{max-width:80rem;margin:.75rem auto 0;width:calc(100% - 2rem);box-sizing:border-box;padding:.75rem 1rem;border:2px solid #0F172A;border-left:8px solid #F59E0B;border-radius:1rem;background:#FFFBEB;color:#0F172A;font:600 .92rem/1.45 Inter,system-ui,sans-serif}
  .dp-off[hidden],[data-instalar][hidden]{display:none}
  [data-instalar]{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;max-width:80rem;margin:.75rem auto 0;width:calc(100% - 2rem);font:600 .85rem/1.4 Inter,system-ui,sans-serif;color:#334155}
  [data-instalar] button{font:700 .85rem Inter,system-ui,sans-serif;padding:.5rem .9rem;border:2px solid #0F172A;border-radius:.75rem;background:#fff;color:#0F172A;cursor:pointer}
  [data-instalar] button:focus-visible{outline:3px solid #2563EB;outline-offset:2px}
  .dp-selo{display:inline-block;padding:.3rem .7rem;border-radius:999px;background:#DCFCE7;color:#14532D;border:1.5px solid #16A34A}`;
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
    el.innerHTML = navigator.onLine ? "" : "📴 <b>Sem internet.</b> O jogo funciona inteiro: os dados, a distribuição eletrônica, o diagrama de Pauling, a tabela periódica, os exercícios e a autoavaliação da aba. "
      + "O progresso fica neste aparelho e vai para a sua conta quando a conexão voltar. O envio da autoavaliação do GEPTEC e o primeiro login precisam de internet.";
  }

  const iOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  function preencher(el) {
    const selo = pronto ? `<span class="dp-selo">📴 Já funciona sem internet neste aparelho.</span>` : "";
    if (pedido && !instalado()) {
      el.innerHTML = `<button type="button" data-instalar-bt>📲 Instalar o Dados Pauling</button> ${selo}`;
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
