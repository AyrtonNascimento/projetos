/* OxiCartas · sem internet e instalação (PWA) */
let pedido = null, pronto = false;
export function iniciar(aviso){
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js?v=20261230j", { scope: "./" }).then(() => navigator.serviceWorker.ready).then(() => { pronto = true; slots(); }).catch(() => { /* bloqueado ou sem suporte: segue com internet */ });
  const mostrar = () => { aviso.hidden = navigator.onLine !== false; aviso.innerHTML = "<b>Sem internet.</b> O jogo, as unidades e o 3D continuam funcionando. A sala ao vivo e as turmas esperam a conexão. O seu progresso fica guardado neste aparelho e vai para a conta quando a conexão voltar."; };
  addEventListener("online", mostrar); addEventListener("offline", mostrar); mostrar();
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedido = e; slots(); }); addEventListener("appinstalled", () => { pedido = null; slots(); });
}
const slots = () => document.querySelectorAll("[data-instalar]").forEach(preencher), instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export function preencher(el){
  if (!el) return; const selo = pronto ? `<span class="mini">Já funciona sem internet neste aparelho.</span>` : "";
  if (pedido && !instalado()) { el.innerHTML = `<button type="button" class="bt">Instalar no aparelho</button> ${selo}`; el.firstChild.onclick = async () => { const p = pedido; pedido = null; p.prompt(); try { await p.userChoice; } catch (e) { /* fechou */ } slots(); }; }
  else el.innerHTML = /iphone|ipad|ipod/i.test(navigator.userAgent) && !instalado() ? `<span class="mini">Para instalar no iPhone ou iPad: toque em Compartilhar e em "Adicionar à Tela de Início".</span> ${selo}` : selo;
  el.hidden = !el.innerHTML.trim();
}
