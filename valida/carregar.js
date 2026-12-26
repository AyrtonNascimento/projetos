/* =========================================================
   GEPTEC Valida · carregador. Uma linha por página:
     <script src="../valida/carregar.js" data-pagina="produto"></script>
   data-pagina: produto | central | responder. A pasta da página diz qual é o produto.
   Ao mudar qualquer arquivo de valida/, troque só o V abaixo.
   ========================================================= */
(() => {
  "use strict";
  const V = "20261226a", eu = document.currentScript, B = new URL("./", eu.src), pag = eu.dataset.pagina || "produto", demo = new URLSearchParams(location.search).get("demo") === "1";
  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = new URL("valida.css?v=" + V, B).href; document.head.appendChild(css);
  const com = ["instrumentos", "bancos", "estatistica", "svg", "exportar", "nucleo", "tarefas", "responder", ...(pag === "responder" ? [] : ["foto"])], de = { central: ["central"], responder: [], produto: ["analise", "coletas", "relatorio", "produto"] }[pag];
  const l = [...com, ...(demo ? ["demo"] : []), ...de];
  l.forEach((n, i) => { const s = document.createElement("script"); s.src = new URL(`${n}.js?v=${V}`, B).href; s.async = false; if (i === l.length - 1) s.onload = () => { const el = document.getElementById("gv"); ({ central: GV.paginaCentral, responder: GV.paginaResponder, produto: GV.paginaProduto })[pag](el); }; document.head.appendChild(s); });
})();
