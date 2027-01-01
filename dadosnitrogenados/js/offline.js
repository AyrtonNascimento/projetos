/* NitrogenoDados 3D · sem internet e instalação (PWA)
   Registra o sw.js (que guarda o laboratório no aparelho), mostra um aviso quando a conexão cai,
   oferece o botão "Instalar" quando o navegador permite e, sem conexão, troca as telas que
   dependem do servidor por uma explicação. */
export const PRECISA_INTERNET = new Set(["turmas", "aovivo"]);
let pedido = null, pronto = false;
const semRede = () => navigator.onLine === false;

export function iniciar(aviso) {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js?v=20270101v", { scope: "./" })
      .then(() => navigator.serviceWorker.ready).then(() => { pronto = true; atualizarSlots(); })
      .catch(() => { /* navegador sem suporte ou bloqueado: o laboratório segue funcionando com internet */ });
  }
  const mostrar = () => {
    if (!aviso) return;
    aviso.hidden = !semRede();
    aviso.innerHTML = "📴 <b>Sem internet.</b> Você pode estudar as unidades, girar as moléculas em 3D, jogar os dados, fazer as investigações, ler o Mundo Real e usar a RA e a RV; o progresso fica guardado e vai para a sua conta quando a conexão voltar. Turmas e aula ao vivo precisam de internet.";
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
    el.innerHTML = `<button type="button" class="btn" data-instalar-bt>📲 Instalar o NitrogenoDados</button> ${selo}`;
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
   <p class="lead">Turmas e aula ao vivo conversam com o servidor do GEPTEC.</p>
   <div class="painel">Sem conexão, você ainda pode <a href="#/aprender">📚 estudar na Jornada</a>, <a href="#/dados">🎲 jogar os dados</a>, <a href="#/investigar">🔎 investigar</a>, ver as <a href="#/moleculas">🧬 moléculas em 3D</a>, <a href="#/comparar">⚖️ comparar</a> e usar a <a href="#/ra">📱 RA</a>. O que fizer fica guardado e vai para a sua conta quando a conexão voltar.</div>
   <p><button type="button" class="btn pri" id="offDeNovo">🔄 Tentar de novo</button></p>`;
  main.querySelector("#offDeNovo").addEventListener("click", () => dispatchEvent(new HashChangeEvent("hashchange")));
  return true;
}
