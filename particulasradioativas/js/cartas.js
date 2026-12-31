/* RadioLab 3D · galeria das cartas (V2.0): as 80 cartas do jogo físico, já corrigidas, e as complementares digitais.
   Cada carta abre com Virar (verso novo), Ouvir e Ver em 3D, e mostra o que estava impresso na carta original. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { baralho, PRANCHAS, C8, EMISSOES } from "./baralho.js";
import { CORRECOES } from "./sobre.js";
import { carta, versoHTML, falar, ouvir } from "./cartaui.js";

const TODAS = [...CORRECOES, C8];
const prancha = c => c.cod.split("-")[0];

export function montar(el, ctx, [cod]){
  const D = ctx.D, B = baralho(D);
  let fP = "todas", fT = "todos";
  el.innerHTML = `
  <div class="cab"><h1>As cartas</h1><p>As 80 cartas do jogo físico <b>Partículas Radioativas</b> (Ayrton Matheus da Silva Nascimento, 2025), com as correções aprovadas,
  e ${B.length - 80} cartas complementares que a versão digital criou para completar as séries. Toque numa carta para abrir.</p></div>
  <div class="ct-filtros" role="group" aria-label="Filtrar as cartas">
    <div class="series-bt" id="fP">${[["todas", "Todas"], ...PRANCHAS.map(p => [p.id, p.nome])].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === fP}">${esc(t)}</button>`).join("")}</div>
    <div class="series-bt" id="fT">${[["todos", "Todos os tipos"], ["nuclideo", "Núcleos"], ["emissao", "Emissões"]].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === fT}">${t}</button>`).join("")}</div>
  </div>
  <p class="dica" id="sobreP"></p>
  <section class="ct-detalhe painel" id="det" hidden aria-live="polite"></section>
  <ul class="ct-grade" id="grade" aria-label="Cartas"></ul>
  <section class="painel"><h2>O verso</h2><div class="ct-versos">${versoHTML(150)}<p>O verso digital mostra uma escada de decaimentos α e β⁻ sobre a carta de nuclídeos, até um núcleo estável.
  O verso original, com o trevo de risco radiológico, fica só no registro histórico (correção C7).</p></div></section>`;

  function desenhar(){
    const lista = B.filter(c => (fP === "todas" || prancha(c) === fP) && (fT === "todos" || c.tipo === fT));
    const p = PRANCHAS.find(x => x.id === fP);
    $("#sobreP", el).textContent = `${lista.length} carta${lista.length === 1 ? "" : "s"}${p ? ` · ${p.sobre}` : ""}.`;
    $("#grade", el).innerHTML = lista.map(c => `<li><button type="button" class="ct-bt" data-cod="${c.cod}">${carta(D, c, { mini: true })}</button></li>`).join("");
  }
  function abrir(c, foco = true){
    const det = $("#det", el), corr = (c.corr || []).map(k => TODAS.find(x => x[0] === k)).filter(Boolean);
    const n = c.tipo === "nuclideo" ? D.porId.get(c.id) : null, imp = c.impresso;
    det.hidden = false;
    det.innerHTML = `<div class="ct-det-grade">
      <div class="ct-giro" id="giro">${carta(D, c)}</div>
      <div>
        <h2>${esc(n ? n.nome : EMISSOES[c.em].nome)} <small>· carta ${esc(c.cod)}</small></h2>
        <div class="linha">
          <button type="button" class="btn" id="virar" aria-pressed="false">↻ Virar</button>
          <button type="button" class="btn" id="ouvir">🔊 Ouvir</button>
          <a class="btn" href="${n ? `#/nuclideo/${n.id}` : "#/universo"}">🧊 Ver em 3D</a>
          <button type="button" class="btn" id="fechar">Fechar</button>
        </div>
        <p>${c.cod.startsWith("C-") ? "Carta <b>complementar</b>: não existe no jogo físico. A versão digital a criou para a série ficar completa." + (c.ramo ? " Ela fica fora do caminho mais provável (ramificação) e aparece no nível Especialista." : "")
          : `Carta da <b>${esc(PRANCHAS.find(x => x.id === prancha(c)).nome)}</b> do jogo físico.`}</p>
        ${imp ? `<p><b>Impresso na carta original:</b> ${esc(imp.s)}, A = ${imp.A}, Z = ${imp.Z}. A carta digital é a do ${esc(n.nome)} (A = ${n.A}, Z = ${n.Z}).</p>` : ""}
        ${corr.length ? `<ul class="corr">${corr.map(([k, a, b]) => `<li><b>${k}${k === "C8" ? " (proposta, aguarda aprovação)" : ""}.</b> ${esc(a)} <b>Na versão digital:</b> ${esc(b)}</li>`).join("")}</ul>` : ""}
        ${n ? `<p><a href="#/nuclideo/${n.id}">Ficha completa do ${esc(n.nome)}</a>, com a fonte e a revisão científica.</p>` : ""}
      </div></div>`;
    $("#virar", det).onclick = e => { const v = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", String(v)); $("#giro", det).innerHTML = v ? versoHTML(230) : carta(D, c); };
    $("#ouvir", det).onclick = e => { if (!ouvir(falar(D, c))) e.currentTarget.textContent = "Voz indisponível neste navegador"; };
    $("#fechar", det).onclick = () => { det.hidden = true; if ("speechSynthesis" in window) speechSynthesis.cancel(); const b = $(`.ct-bt[data-cod="${c.cod}"]`, el); if (b) b.focus(); };
    if (foco) { det.scrollIntoView({ block: "start", behavior: "smooth" }); $("#virar", det).focus({ preventScroll: true }); }
  }
  const filtro = (id, set) => $$(`#${id} button`, el).forEach(b => b.onclick = () => { set(b.dataset.v); $$(`#${id} button`, el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); desenhar(); });
  filtro("fP", v => fP = v); filtro("fT", v => fT = v);
  $("#grade", el).onclick = e => { const b = e.target.closest(".ct-bt"); if (b) abrir(B.find(c => c.cod === b.dataset.cod)); };
  desenhar();
  const ini = cod && B.find(c => c.cod === cod); if (ini) abrir(ini, false);
  return { desmontar(){ if ("speechSynthesis" in window) speechSynthesis.cancel(); } };
}
