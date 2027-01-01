/* RadioLab 3D · sem internet e instalação (PWA)
   Registra o sw.js (que guarda a plataforma no aparelho), mostra um aviso quando a conexão cai,
   oferece o botão "Instalar" quando o navegador permite e, sem conexão, troca as telas que
   dependem do servidor por uma explicação. */
export const PRECISA_INTERNET = new Set(["auditoria"]);
let pedido = null, pronto = false;
const semRede = () => navigator.onLine === false;

export function iniciar(aviso) {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js?v=20261231g", { scope: "./" })
      .then(() => navigator.serviceWorker.ready).then(() => { pronto = true; atualizarSlots(); })
      .catch(() => { /* navegador sem suporte ou bloqueado: o laboratório segue funcionando com internet */ });
  }
  const mostrar = () => {
    if (!aviso) return;
    aviso.hidden = !semRede();
    aviso.innerHTML = "📴 <b>Sem internet.</b> Você pode ver os radionuclídeos, as fichas, as contas e o mapa das séries; o que fizer fica guardado e vai para a sua conta quando a conexão voltar. Os pareceres da revisão científica precisam de internet.";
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
  const selo = pronto ? `<span class="dica">📴 Já funciona sem internet neste aparelho.</span>` : "";
  if (pedido && !instalado()) {
    el.innerHTML = `<button type="button" class="btn" data-instalar-bt>📲 Instalar o RadioLab</button> ${selo}`;
    el.querySelector("[data-instalar-bt]").addEventListener("click", async () => {
      const p = pedido; pedido = null; p.prompt();
      try { await p.userChoice; } catch (e) {}
      atualizarSlots();
    });
  } else if (iOS() && !instalado()) {
    el.innerHTML = `<span class="dica">📲 Para instalar no iPhone ou iPad: toque em Compartilhar e depois em "Adicionar à Tela de Início".</span> ${selo}`;
  } else el.innerHTML = selo;
  el.hidden = !el.innerHTML;
}

/* sem conexão, as telas do servidor mostram isto em vez de tentar e falhar */
export function barrar(main, rota) {
  if (!semRede() || !PRECISA_INTERNET.has(rota)) return false;
  main.innerHTML = `<h1>📴 Esta parte precisa de internet</h1>
   <p class="lead">A auditoria confere a sua conta de administrador no servidor do GEPTEC.</p>
   <div class="painel">Sem conexão, você ainda pode ver os <a href="#/nuclideos">⚛️ radionuclídeos</a> e o <a href="#/series">🗺️ mapa das séries</a>.</div>
   <p><button type="button" class="btn pri" id="offDeNovo">🔄 Tentar de novo</button></p>`;
  main.querySelector("#offDeNovo").addEventListener("click", () => dispatchEvent(new HashChangeEvent("hashchange")));
  return true;
}
