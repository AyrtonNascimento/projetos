/* =========================================================
   Dominó Inorgânico · sem internet e instalação (PWA)
   Registra o sw.js (que guarda o jogo no aparelho), mostra um aviso quando a conexão cai,
   oferece o botão "Instalar" quando o navegador permite e barra, com uma explicação,
   as telas que dependem do servidor enquanto não houver conexão.
   ========================================================= */
/* telas que conversam com o servidor: sem conexão, mostram o aviso em vez de um erro */
export const PRECISA_INTERNET = new Set(["online", "mesa", "aovivo", "sala", "turmas", "painel", "personalizar", "modelos", "certificado", "verificar", "validacao"]);
let pedido = null, pronto = false;
const semRede = () => navigator.onLine === false;

export function iniciar(aviso) {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js?v=20261226k", { scope: "./" })
      .then(() => navigator.serviceWorker.ready).then(() => { pronto = true; atualizarSlots(); })
      .catch(() => { /* navegador sem suporte ou bloqueado: o jogo segue funcionando com internet */ });
  }
  const mostrar = () => {
    if (!aviso) return;
    aviso.hidden = !semRede();
    aviso.innerHTML = "📴 <b>Sem internet.</b> Você pode jogar contra o computador, estudar e fazer o quiz; o progresso fica guardado e vai para a sua conta quando a conexão voltar. Online, sala ao vivo e turmas precisam de internet.";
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
    el.innerHTML = `<button type="button" class="bt" data-instalar-bt>📲 Instalar o Dominó</button> ${selo}`;
    el.querySelector("[data-instalar-bt]").addEventListener("click", async () => {
      const p = pedido; pedido = null; p.prompt();
      try { await p.userChoice; } catch (e) {}
      atualizarSlots();
    });
  } else if (iOS() && !instalado()) {
    el.innerHTML = `<small>📲 Para instalar no iPhone ou iPad: toque em Compartilhar e depois em "Adicionar à Tela de Início".</small> ${selo}`;
  } else el.innerHTML = selo;
}

/* sem conexão, as telas do servidor mostram isto em vez de tentar e falhar */
export function barrar(main, rota) {
  if (!semRede() || !PRECISA_INTERNET.has(rota)) return false;
  main.innerHTML = `<h1>📴 Esta parte precisa de internet</h1>
   <p class="lead">Partidas online, salas ao vivo, turmas, o painel do professor e a validação conversam com o servidor do GEPTEC.</p>
   <div class="aviso">Sem conexão, você ainda pode <a href="#/jogar">🎲 jogar contra o computador ou com colegas na mesma tela</a>, <a href="#/aprender">📚 estudar</a>, fazer o <a href="#/quiz">❓ quiz</a> e os <a href="#/desafios">🧩 desafios</a>. O que fizer fica guardado e vai para a sua conta quando a conexão voltar.</div>
   <p><button type="button" class="bt pri" id="offDeNovo">🔄 Tentar de novo</button></p>`;
  main.querySelector("#offDeNovo").addEventListener("click", () => dispatchEvent(new HashChangeEvent("hashchange")));
  return true;
}
