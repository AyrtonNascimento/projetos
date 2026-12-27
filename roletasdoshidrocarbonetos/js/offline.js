/* =========================================================
   Roletas dos Hidrocarbonetos · sem internet e instalação (PWA)
   Registra o sw.js (que guarda o jogo no aparelho), mostra um aviso quando a conexão cai,
   oferece o botão "Instalar" quando o navegador permite e barra, com uma explicação,
   as telas que dependem do servidor enquanto não houver conexão.
   ========================================================= */
/* telas que conversam com o servidor: sem conexão, mostram o aviso em vez de um erro */
export const PRECISA_INTERNET = new Set([]);   // na V1.0 nenhuma tela depende do servidor (a sala ao vivo chega na V1.6)
let pedido = null, pronto = false;
const semRede = () => navigator.onLine === false;

export function iniciar(aviso) {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js?v=20261227i", { scope: "./" })
      .then(() => navigator.serviceWorker.ready).then(() => { pronto = true; atualizarSlots(); })
      .catch(() => { /* navegador sem suporte ou bloqueado: o jogo segue funcionando com internet */ });
  }
  const mostrar = () => {
    if (!aviso) return;
    aviso.hidden = !semRede();
    aviso.innerHTML = "📴 <b>Sem internet.</b> Tudo o que há nesta versão funciona sem conexão: roletas, treino, modo clássico, Aprender e questões. O progresso fica guardado e vai para a sua conta quando a conexão voltar.";
  };
  addEventListener("online", mostrar); addEventListener("offline", mostrar); mostrar();
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedido = e; atualizarSlots(); });
  addEventListener("appinstalled", () => { pedido = null; atualizarSlots(); });
}

/* o lugar do botão "Instalar" e do selo "funciona sem internet" na tela Início */
const iOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function atualizarSlots() { document.querySelectorAll("[data-instalar]").forEach(preencher); }
export function preencher(el) {
  if (!el) return;
  const selo = pronto ? `<span class="ok-txt">📴 Já funciona sem internet neste aparelho.</span>` : "";
  if (pedido && !instalado()) {
    el.innerHTML = `<button type="button" class="bt" data-instalar-bt>📲 Instalar as Roletas</button> ${selo}`;
    el.querySelector("[data-instalar-bt]").addEventListener("click", async () => {
      const p = pedido; pedido = null; p.prompt();
      try { await p.userChoice; } catch (e) {}
      atualizarSlots();
    });
  } else if (iOS() && !instalado()) {
    el.innerHTML = `<small>📲 Para instalar no iPhone ou iPad: toque em Compartilhar e depois em "Adicionar à Tela de Início".</small> ${selo}`;
  } else el.innerHTML = selo;
}

/* sem conexão, as telas do servidor mostrariam um aviso aqui (nenhuma nesta versão) */
export function barrar(main, rota) {
  if (!semRede() || !PRECISA_INTERNET.has(rota)) return false;
  main.innerHTML = `<h1>📴 Esta parte precisa de internet</h1><p class="lead">Ela conversa com o servidor do GEPTEC.</p><p><a class="bt" href="#/treino">🎯 Treinar sem internet</a></p>`;
  return true;
}
