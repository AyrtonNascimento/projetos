/* =========================================================
   NÚCLEO LAB · glossário nuclear acessível (linguagem simples, leitura em voz alta, apoio em Libras)
   ========================================================= */
import { $, $$, esc, simples, ler, pararLeitura, anunciar, toast } from "./util.js?v=20261220b";
import { GLOSSARIO, CATEGORIAS } from "./conteudo.js?v=20261225d";

const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[-‐‑–—_/().,;:]+/g, " ").replace(/\s+/g, " ").trim();

export function montar(el, ctx, args){
  let busca = "", cat = "todas", atual = GLOSSARIO.find(g => g.id === args[0]) ? args[0] : GLOSSARIO[0].id;
  let libras = false;

  el.innerHTML = `
  <section class="painel">
    <div class="cab"><div>
      <span class="selo">📖 Glossário · voz · Libras · linguagem simples</span>
      <h1>Glossário nuclear acessível</h1>
      <p class="muted">Termos de física e química nuclear com resumo simples, definição técnica, exemplo e apoio em Libras.</p>
    </div></div>
    <div class="form-grade">
      <label class="campo" style="grid-column:span 2;min-width:0"><span>Buscar termo ou conceito</span><input type="search" id="gBusca" placeholder="Ex.: meia-vida, becquerel, moderador, fusão…" autocomplete="off"></label>
      <label class="campo"><span>Categoria</span><select id="gCat"><option value="todas">Todas as categorias</option>${CATEGORIAS.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join("")}</select></label>
    </div>
    <p class="so-leitor" id="gConta" aria-live="polite"></p>
    <div class="glos">
      <ul class="glos-lista" id="gLista" aria-label="Termos"></ul>
      <article id="gVerbete" class="bloco" style="margin:0" aria-live="polite"></article>
    </div>
  </section>`;

  const filtrados = () => GLOSSARIO.filter(g => (cat === "todas" || g.cat === +cat) &&
    (!busca || norm(`${g.termo} ${g.simples} ${g.tecnico} ${g.exemplo}`).includes(norm(busca))));

  function lista(){
    const f = filtrados();
    $("#gConta").textContent = `${f.length} termo(s) encontrado(s).`;
    $("#gLista").innerHTML = f.length ? f.map(g => `<li><button type="button" data-id="${g.id}" aria-current="${g.id === atual}">${esc(g.termo)}<small>${esc(CATEGORIAS[g.cat])}</small></button></li>`).join("")
      : `<li class="vazio">Nenhum termo encontrado. Tente outra palavra.</li>`;
    $$("#gLista [data-id]").forEach(b => b.onclick = () => { atual = b.dataset.id; history.replaceState(null, "", `#/glossario/${atual}`); lista(); verbete(); if (innerWidth < 820) $("#gVerbete").scrollIntoView({ block: "start" }); });
  }
  function verbete(){
    const g = GLOSSARIO.find(x => x.id === atual) || GLOSSARIO[0];
    const s = simples();
    const vlibrasOn = window.GEPTEC_A11Y && GEPTEC_A11Y.tem("libras");
    $("#gVerbete").innerHTML = `
      <span class="selo cinza">${esc(CATEGORIAS[g.cat])}</span>
      <h2>${esc(g.termo)}</h2>
      <div class="btns">
        <button type="button" class="btn peq" id="gOuvir">🔊 Ouvir</button>
        <button type="button" class="btn peq" id="gParar">⏹ Parar</button>
        <button type="button" class="btn peq" id="gLibras" aria-expanded="${libras}">🤟 ${libras ? "Fechar apoio em Libras" : "Apoio em Libras"}</button>
      </div>
      <h3>${s ? "Em poucas palavras" : "Resumo em linguagem simples"}</h3><p>${esc(g.simples)}</p>
      ${s ? `<details><summary>Ver a definição técnica</summary><p>${esc(g.tecnico)}</p></details>` : `<h3>Definição técnica</h3><p>${esc(g.tecnico)}</p>`}
      <h3>Exemplo</h3><p>${esc(g.exemplo)}</p>
      <div class="libras-box" id="gLibrasBox" ${libras ? "" : "hidden"}>
        <p><b>Palavras-chave para apoio visual:</b> <span class="mono">${esc(g.glosa)}</span></p>
        <p class="dica">${vlibrasOn ? "O VLibras está ligado: selecione o texto do verbete e toque na mãozinha azul para ver a tradução em Libras." :
          "Para tradução automática em Libras, ligue o VLibras (tradutor oficial do governo federal)."}</p>
        ${vlibrasOn ? "" : `<button type="button" class="btn peq" id="gLigarVL">🤟 Ligar o VLibras</button>`}
      </div>`;
    $("#gOuvir").onclick = () => ler(`${g.termo}. ${s ? g.simples : g.tecnico} Exemplo: ${g.exemplo}`);
    $("#gParar").onclick = () => { pararLeitura(); anunciar("Leitura interrompida."); };
    $("#gLibras").onclick = () => { libras = !libras; verbete(); $("#gLibras").focus(); };
    const lv = $("#gLigarVL");
    if (lv) lv.onclick = () => {
      if (!window.GEPTEC_A11Y) return;
      const aj = GEPTEC_A11Y.ajustes; if (!aj.includes("libras")) aj.push("libras");
      GEPTEC_A11Y.definir(GEPTEC_A11Y.necessidades, aj);
      toast("🤟 VLibras ligado. A mãozinha azul aparece no canto da tela em alguns segundos.", "ok", 6000);
      verbete();
    };
  }
  $("#gBusca").oninput = e => { busca = e.target.value; lista(); };
  $("#gCat").onchange = e => { cat = e.target.value; lista(); };
  lista(); verbete();
  return { desmontar: pararLeitura, redesenhar(){ verbete(); } };
}
