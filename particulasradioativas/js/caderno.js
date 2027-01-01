/* RadioLab 3D · Caderno científico digital (V7.0, seção 24). #/caderno
   Reúne o que foi guardado nos experimentos, nas investigações, no simulador e no Mundo Real. Fica só neste aparelho. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import * as CAD from "./lab/caderno.js";

export function montar(el){
  const desenhar = () => {
    const c = CAD.ler(), ents = Object.entries(c).sort((a, b) => String(b[1].em).localeCompare(String(a[1].em)));
    el.innerHTML = `
    <div class="cab"><h1>Caderno científico</h1><p>As suas hipóteses, dados, análises e conclusões. Tudo fica guardado <b>neste aparelho</b> (não vai para o servidor); baixe o arquivo para entregar ou guardar.</p></div>
    <p class="linha"><button type="button" class="btn" id="caB"${ents.length ? "" : " disabled"}>⬇ Baixar o caderno (.txt)</button> <button type="button" class="btn sec" id="caI"${ents.length ? "" : " disabled"}>🖨 Imprimir</button> <button type="button" class="btn sec" id="caL"${ents.length ? "" : " disabled"}>🗑 Apagar tudo</button> <span id="caR" class="dica" role="status"></span></p>
    ${ents.length ? ents.map(([id, e]) => `<article class="painel cad-e"><h2>${esc(CAD.TIPOS[e.tipo] || e.tipo)}: ${esc(e.titulo)}</h2><p class="dica">Atualizado em ${esc(new Date(e.em).toLocaleString("pt-BR"))}${e.rota ? ` · <a href="${esc(e.rota)}">abrir de novo</a>` : ""}</p>
      <dl class="cad-dl">${Object.entries(e.campos).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v).replace(/\n/g, "<br>")}</dd></div>`).join("")}</dl>
      <p><button type="button" class="btn sec" data-rm="${esc(id)}">Apagar este registro</button></p></article>`).join("")
    : `<p class="vazio">O caderno está vazio. Comece por um <a href="#/laboratorio">experimento</a>, uma <a href="#/investigar">investigação</a> ou o <a href="#/meiavida">simulador de meia-vida</a>.</p>`}`;
    const b = $("#caB", el); if (b && ents.length) b.onclick = () => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([CAD.texto(c)], { type: "text/plain;charset=utf-8" })); a.download = "caderno-radiolab.txt"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    };
    $("#caI", el).onclick = () => print();
    $("#caL", el).onclick = () => { if (confirm("Apagar todo o caderno deste aparelho? Isso não pode ser desfeito.")) { CAD.apagarTudo(); desenhar(); $("#caR", el).textContent = "Caderno apagado."; } };
    $$("button[data-rm]", el).forEach(x => x.onclick = () => { CAD.remover(x.dataset.rm); desenhar(); $("#caR", el).textContent = "Registro apagado."; });
  };
  desenhar();
}
