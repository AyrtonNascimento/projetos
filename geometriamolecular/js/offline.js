/* GeoMol Quest · sem internet e instalação (PWA)
   Registra o sw.js (que guarda o laboratório no aparelho), mostra um aviso quando a conexão cai,
   oferece o botão "Instalar" quando o navegador permite e, sem conexão, troca as telas que
   dependem do servidor por uma explicação. */
export const PRECISA_INTERNET = new Set(["salas", "sala", "professor", "estudante"]);
let pedido = null, pronto = false;
const semRede = () => navigator.onLine === false;

export function iniciar(aviso) {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js?v=20261226a", { scope: "./" })
      .then(() => navigator.serviceWorker.ready).then(() => { pronto = true; atualizarSlots(); })
      .catch(() => { /* navegador sem suporte ou bloqueado: o laboratório segue funcionando com internet */ });
  }
  const mostrar = () => {
    if (!aviso) return;
    aviso.hidden = !semRede();
    aviso.innerHTML = "📴 <b>Sem internet.</b> Você pode usar o laboratório 3D, o construtor, a biblioteca, a RA, a RV e treinar na Arena; o progresso fica guardado e vai para a sua conta quando a conexão voltar. Salas ao vivo, turmas, ranking e o registro do XP da Arena precisam de internet.";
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
    el.innerHTML = `<button type="button" class="btn" data-instalar-bt>📲 Instalar o GeoMol</button> ${selo}`;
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
   <p class="lead">Salas ao vivo, o espaço do estudante (turmas e ranking) e o do professor conversam com o servidor do GEPTEC.</p>
   <div class="painel">Sem conexão, você ainda pode usar o <a href="#/laboratorio">🔬 laboratório 3D</a>, o <a href="#/construtor">🧩 construtor</a>, a <a href="#/biblioteca">📚 biblioteca</a>, a <a href="#/ra">📱 RA</a> e treinar na <a href="#/arena">🏆 Arena</a>. O XP da Arena só é registrado com internet.</div>
   <p><button type="button" class="btn pri" id="offDeNovo">🔄 Tentar de novo</button></p>`;
  main.querySelector("#offDeNovo").addEventListener("click", () => dispatchEvent(new HashChangeEvent("hashchange")));
  return true;
}
