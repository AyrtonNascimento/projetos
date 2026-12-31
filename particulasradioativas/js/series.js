/* RadioLab 3D · Mapa das séries: cada série no diagrama N × Z, com a conta do motor e a lista em texto. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { diagrama, cadeiaTexto } from "./diagrama.js";
import { balanco, documentada } from "./motor.js";

export function montar(el, ctx, [sid]){
  const D = ctx.D, por = D.porId; let atual = D.series.some(s => s.id === sid) ? sid : D.series[0].id;
  el.innerHTML = `
  <div class="cab"><h1>Mapa das séries</h1><p>No diagrama, a posição de cada nuclídeo é dada pelos nêutrons (N, para a direita) e pelos prótons (Z, para cima). Toque num quadrado para abrir a ficha.</p></div>
  <div class="series-bt" role="group" aria-label="Série">${D.series.map(s => `<button type="button" data-s="${s.id}" aria-pressed="${s.id === atual}">${esc(s.nome.replace("Série do ", ""))}</button>`).join("")}</div>
  <div id="serie"></div>`;
  const desenhar = () => {
    const s = D.series.find(x => x.id === atual), b = balanco(por.get(s.inicio), por.get(s.fim)), d = documentada(D, s.inicio, s.fim);
    const ext = s.fimEstendido ? balanco(por.get(s.inicio), por.get(s.fimEstendido)) : null;
    $("#serie", el).innerHTML = `<h2 style="margin-bottom:6px">${esc(s.nome)} <span class="dica">· família ${esc(s.familia)}</span></h2><p>${esc(s.texto)}</p>
      <p><b>${esc(por.get(s.inicio).nome)} → ${esc(por.get(s.fim).nome)}: ${b.alfa} α e ${b.betaMenos} β⁻</b>${ext ? ` · até o ${esc(por.get(s.fimEstendido).nome)}: ${ext.alfa} α e ${ext.betaMenos} β⁻` : ""}. ${d.caminhos.length} caminhos documentados pelas ramificações; todos com as mesmas quantidades.</p>
      <figure class="diag"><div style="overflow-x:auto">${diagrama(D, s.id)}</div><figcaption>Vermelho e linha cheia: α (A − 4, Z − 2). Azul e tracejado: β⁻ (Z + 1). Quadrado vermelho: início da série; verde: fim. A porcentagem aparece nas ramificações menores.</figcaption></figure>
      <details class="painel"><summary><b>A série em texto</b></summary>${cadeiaTexto(D, s.id)}</details>`;
  };
  $$(".series-bt button", el).forEach(bt => bt.addEventListener("click", () => { atual = bt.dataset.s; $$(".series-bt button", el).forEach(x => x.setAttribute("aria-pressed", String(x === bt))); history.replaceState(null, "", `#/series/${atual}`); desenhar(); }));
  desenhar();
}
