/* SeparaLab 360° · sem internet e instalação (PWA)
   Registra o sw.js (que guarda o laboratório no aparelho), mostra um aviso quando a conexão cai,
   oferece o botão "Instalar" quando o navegador permite e, sem conexão, troca as telas que
   dependem do servidor por uma explicação. */
export const PRECISA_INTERNET = new Set(["turmas", "aovivo", "diagnostico"]);
let pedido = null, pronto = false;
const semRede = () => navigator.onLine === false;

export function iniciar(aviso) {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js?v=20261226r", { scope: "./" })
      .then(() => navigator.serviceWorker.ready).then(() => { pronto = true; atualizarSlots(); })
      .catch(() => { /* navegador sem suporte ou bloqueado: o laboratório segue funcionando com internet */ });
  }
  const mostrar = () => {
    if (!aviso) return;
    aviso.hidden = !semRede();
    aviso.innerHTML = "📴 <b>Sem internet.</b> Você pode estudar, montar misturas, simular, ver os processos em 3D, jogar as missões e fazer o quiz; o progresso fica guardado e vai para a sua conta quando a conexão voltar. Turmas, aula ao vivo e o QuimiTutor precisam de internet.";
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
    el.innerHTML = `<button type="button" class="bt mini" data-instalar-bt>📲 Instalar o SeparaLab</button> ${selo}`;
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
   <p class="lead">Turmas, aula ao vivo e o diagnóstico conversam com o servidor do GEPTEC.</p>
   <div class="feedback info">Sem conexão, você ainda pode <a href="#/aprender">📚 estudar</a>, <a href="#/mixbuilder">🧪 montar misturas</a>, ver os <a href="#/processos">⚗️ processos de separação em 3D</a>, jogar as <a href="#/missoes">🎯 missões</a> e fazer o <a href="#/quiz">❓ quiz</a>. O que fizer fica guardado e vai para a sua conta quando a conexão voltar.</div>
   <p><button type="button" class="bt verde" id="offDeNovo">🔄 Tentar de novo</button></p>`;
  main.querySelector("#offDeNovo").addEventListener("click", () => dispatchEvent(new HashChangeEvent("hashchange")));
  return true;
}
