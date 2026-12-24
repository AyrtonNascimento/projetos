/* SeparaLab 360° · catálogo dos processos de separação */
import { $, $$, esc, P } from "./util.js?v=20261224d";
import { METODOS, PROPRIEDADES, filhos } from "./metodos.js?v=20261224d";
import { FICHAS, CURTAS } from "./fichas.js?v=20261224d";

const selo = m => [m.material ? `<span class="etiqueta azul">Tópico 5</span>` : "", FICHAS[m.id]?.virtual ? `<span class="etiqueta virtual">só virtual</span>` : "",
  P.ativ["processo:" + m.id] ? `<span class="etiqueta">${P.ativ["processo:" + m.id].p} pts</span>` : ""].join(" ");
const item = m => FICHAS[m.id]
  ? `<a class="cartao" href="#/processo/${m.id}"><b>${esc(m.nome)}</b><span>${m.props.map(p => PROPRIEDADES[p]).join(" · ")}</span><span>${selo(m)}</span></a>`
  : `<details class="cartao"><summary><b>${esc(m.nome)}</b></summary><span>${esc(CURTAS[m.id] || "")}</span><span class="dica">Ficha curta: fora do Tópico 5, sem as 12 etapas.</span></details>`;

export function montar(el){
  const principais = Object.values(METODOS).filter(m => m.papel === "principal");
  el.innerHTML = `<h1>🧪 Processos de separação</h1>
    <p class="lead">${Object.keys(FICHAS).length} processos completos, com 12 etapas e cena 3D (hipótese, propriedade, materiais em 3D, segurança, montagem, execução, resultados e aplicações). O selo Tópico 5 marca os que estão no material do Prof. Ayrton.${Object.keys(CURTAS).length ? ` Ainda há ${Object.keys(CURTAS).length} fichas curtas de técnicas complementares, que vão virar completas.` : " As técnicas complementares, fora do Tópico 5, também têm ficha completa e cena 3D."}</p>
    <div class="cond"><label class="campo">Buscar <input type="search" id="prBusca" placeholder="ex.: filtração, densidade"></label>
    <label class="campo">Tipo de mistura <select id="prTipo"><option value="">Todas</option><option value="het">Heterogênea</option><option value="hom">Homogênea</option></select></label>
    <label class="campo">Propriedade <select id="prProp"><option value="">Todas</option>${Object.entries(PROPRIEDADES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label></div>
    <p><a class="bt mini" href="#/comparador">⚖️ Comparar métodos lado a lado</a></p>
    <div id="prLista"></div>`;
  const desenhar = () => {
    const b = $("#prBusca", el).value.trim().toLowerCase(), tp = $("#prTipo", el).value, pr = $("#prProp", el).value;
    const ok = m => (!b || (m.nome + " " + m.props.map(p => PROPRIEDADES[p]).join(" ")).toLowerCase().includes(b)) && (!tp || m.tipo === tp) && (!pr || m.props.includes(pr));
    const grupos = principais.map(p => [p, [p, ...filhos(p.id), ...filhos(p.id).flatMap(f => filhos(f.id))].filter(ok)]).filter(([, l]) => l.length);
    $("#prLista", el).innerHTML = grupos.length ? grupos.map(([p, l]) => `<section class="painel"><h2 style="margin-top:0">${esc(p.nome)} <small class="dica">${p.tipo === "het" ? "mistura heterogênea" : "mistura homogênea"}</small></h2>
      <div class="grade">${l.map(item).join("")}</div></section>`).join("") : `<p class="feedback info">Nenhum processo com esses filtros.</p>`;
  };
  ["#prBusca", "#prTipo", "#prProp"].forEach(s => $(s, el).oninput = desenhar);
  desenhar();
}
