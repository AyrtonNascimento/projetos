/* =========================================================
   GEPTEC · conteúdo editável de um projeto (o que o administrador muda em <projeto>/editar.html)
   Uso na página do jogo:  <script src="../projeto-conteudo.js?v=1" data-p="labquim"></script>
     · data-tx="chave"  → o texto do elemento pode ser trocado (aceita **negrito** e _itálico_)
     · data-bt="chave"  → o botão pode ficar ativo, desativado (apagado, não clica) ou oculto
     · listas           → PROJ_CONTEUDO.lista("nome", padrao) devolve a lista editada ou a original
   Partes desenhadas depois pelo JavaScript também recebem as edições (MutationObserver).
   Quando chega a versão do servidor, dispara o evento "projeto:conteudo" para o jogo redesenhar.
   ========================================================= */
(function(){
  const SCRIPT = document.currentScript;
  const P = SCRIPT.dataset.p;
  const API = new URL("api/projeto-conteudo.php?p=" + encodeURIComponent(P), new URL("./", SCRIPT.src)).href;
  const CACHE = "proj_conteudo_" + P;
  let dados = {};
  try { dados = JSON.parse(localStorage.getItem(CACHE) || "{}") || {}; } catch (e) {}

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // **negrito** e _itálico_ → HTML (o resto é escapado)
  const formatar = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])_(.+?)_(?=$|[\s.,;:!?)])/g, "$1<em>$2</em>").replace(/\n/g, "<br>");

  const css = document.createElement("style");
  css.textContent = `[data-bt].bt-off{opacity:.45!important;filter:grayscale(1);pointer-events:none!important;cursor:not-allowed}`;
  document.head.appendChild(css);

  function aplicar(){
    const tx = dados.textos || {}, bt = dados.botoes || {};
    document.querySelectorAll("[data-tx]").forEach(el => {
      if (!("txOrig" in el.dataset)) el.dataset.txOrig = el.innerHTML;
      const v = tx[el.dataset.tx];
      el.innerHTML = typeof v === "string" && v.trim() ? formatar(v) : el.dataset.txOrig;
    });
    document.querySelectorAll("[data-bt]").forEach(el => {
      el.dataset.btVisto = "1";
      const v = bt[el.dataset.bt];
      el.classList.toggle("bt-off", v === "off");
      if (v === "off") { el.setAttribute("aria-disabled", "true"); el.tabIndex = -1; el.title = "Desativado pelo professor"; }
      else if (el.getAttribute("aria-disabled") === "true") { el.removeAttribute("aria-disabled"); el.removeAttribute("tabindex"); el.removeAttribute("title"); }
      if (v === "oculto") { if (!("btDisplay" in el.dataset)) el.dataset.btDisplay = el.style.display; el.style.display = "none"; }
      else if ("btDisplay" in el.dataset) { el.style.display = el.dataset.btDisplay; delete el.dataset.btDisplay; }
    });
  }
  const avisar = () => document.dispatchEvent(new CustomEvent("projeto:conteudo", { detail: dados }));

  window.PROJ_CONTEUDO = {
    projeto: P, api: API, formatar,
    dados: () => JSON.parse(JSON.stringify(dados)),
    lista: (nome, padrao) => { const l = (dados.listas || {})[nome]; return Array.isArray(l) && l.length ? l : padrao; },
    /* o painel de edição usa para mostrar na hora o que acabou de salvar */
    trocar(novo){ dados = novo || {}; try { localStorage.setItem(CACHE, JSON.stringify(dados)); } catch (e) {} aplicar(); avisar(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", aplicar); else aplicar();
  // páginas que desenham partes com JavaScript (ex.: GeoMol): aplica também no que aparecer depois
  let agendado = false;
  new MutationObserver(() => {
    if (agendado) return; agendado = true;
    requestAnimationFrame(() => { agendado = false;
      if (document.querySelector("[data-tx]:not([data-tx-orig]),[data-bt]:not([data-bt-visto])")) aplicar(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  fetch(API, { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || String(j.success) !== "true") return;
    const novo = Array.isArray(j.dados) ? {} : (j.dados || {});
    if (JSON.stringify(novo) === JSON.stringify(dados)) return;
    window.PROJ_CONTEUDO.trocar(novo);
  }).catch(() => {});
})();
