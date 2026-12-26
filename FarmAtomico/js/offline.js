/* Farm Atômico · sem internet e instalação (PWA)
   Registra o sw.js (que guarda o Laboratório da Aura e a Jornada no aparelho), mostra um aviso quando a conexão cai,
   oferece o botão "Instalar" quando o navegador permite e, sem conexão, troca as telas que
   dependem do servidor por uma explicação. */
/* sem conexão e sem perfil guardado (nunca abriu o Farm com internet neste aparelho): só estas abrem */
const SEM_PERFIL_ABREM = new Set(["inicio", "sobre", "acessibilidade"]);
export const PRECISA_INTERNET = new Set(["farm", "diario", "revisao", "simulados", "atividade", "arena", "sala", "forum", "estudante", "conquistas", "evolucao", "autoavaliacao", "professor", "config"]);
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
    aviso.innerHTML = "📴 <b>Sem internet.</b> Você pode estudar o Módulo 01 e o Laboratório da Aura (com as questões de fixação), a Jornada 3D, a RA e a RV. A Aura, o farm, o Desafio Diário, a revisão, os simulados, a arena, o fórum, a sua evolução e as turmas precisam de internet.";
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
    el.innerHTML = `<button type="button" class="btn" data-instalar-bt>📲 Instalar o Farm Atômico</button> ${selo}`;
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
export function barrar(main, rota, semPerfil) {
  if (!semRede()) return false;
  const nunca = semPerfil && !SEM_PERFIL_ABREM.has(rota);
  if (!nunca && !PRECISA_INTERNET.has(rota)) return false;
  main.innerHTML = `<section class="painel"><h1>📴 ${nunca ? "Abra o Farm uma vez com internet" : "Esta parte precisa de internet"}</h1>
   <p>${nunca ? "Este aparelho ainda não tem o seu perfil (Aura, nível, eixos estudados). Entre no Farm Atômico uma vez com internet; depois o estudo abre mesmo sem conexão."
     : "A Aura, o farm, o Desafio Diário, a revisão, os simulados e as atividades são corrigidos e somados no servidor do GEPTEC; a arena, o fórum, a sua evolução e a área do professor também conversam com ele."}</p>
   ${nunca ? "" : `<p>Sem conexão, você ainda pode estudar o <a href="#/modulo">⚛️ Módulo 01</a> e o Laboratório da Aura, fazer as questões de fixação de cada eixo (para a Aura delas somar, envie quando a internet voltar, sem fechar a tela) e visitar a <a href="#/jornada">🧭 Jornada 3D</a>.</p>`}
   <p class="btns"><button type="button" class="btn pri" id="offDeNovo">🔄 Tentar de novo</button> <a class="btn" href="#/inicio">Início</a></p></section>`;
  main.querySelector("#offDeNovo").addEventListener("click", () => dispatchEvent(new HashChangeEvent("hashchange")));
  return true;
}
