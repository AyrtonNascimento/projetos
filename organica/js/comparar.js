/* Comparação de duas moléculas. #/comparar/<a>/<b> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { FUNCOES } from "./estrutura.js";
import { svg2D } from "./desenho2d.js";
import { suporta3D, controles, ligarControles, linhasFicha } from "./molecula.js";

export async function montar(el, ctx, [a, b]){
  const D = ctx.D, ids = [D.porId.has(a) ? a : "etanol"]; ids[1] = D.porId.has(b) && b !== ids[0] ? b : ids[0] === "etanol" ? "etanotiol" : "etanol";
  const ordem = D.moleculas.slice().sort((x, y) => x.nome.localeCompare(y.nome, "pt")), op = s => ordem.map(m => `<option value="${m.id}" ${m.id === s ? "selected" : ""}>${esc(m.nome)} (${m.formula})</option>`).join("");
  const tem = suporta3D(), mv = tem ? await import("./visor.js") : null;
  el.innerHTML = `<div class="cab"><h1>Comparar moléculas</h1><p>Escolha duas. Os modelos usam a mesma escala: o maior na tela é também a maior molécula.</p></div>
  <div class="comp">${[0, 1].map(i => `<div><label class="campo">${i ? "Segunda molécula" : "Primeira molécula"}<select data-s="${i}">${op(ids[i])}</select></label><div class="palco" style="margin-top:10px">${tem ? `<div class="visor" data-v="${i}"></div>` : `<div class="visor sem3d">Sem 3D neste navegador.</div>`}</div></div>`).join("")}</div>
  ${tem ? controles() : ""}<table class="tab"><thead id="cH"></thead><tbody id="cB"></tbody></table>`;
  const vs = tem ? $$("[data-v]", el).map(x => new mv.Visor(x)) : [];
  const igualar = () => { // mesma distância da câmera nos dois
    vs.forEach(v => v.enquadrar());
    const d = Math.max(0, ...vs.map(v => v.camera.position.length())); vs.forEach(v => { v.camera.position.setLength(d); v.controles.update(); });
  };
  const desenhar = () => {
    const [x, y] = ids.map(i => D.porId.get(i)), fx = linhasFicha(x, D), fy = linhasFicha(y, D);
    const L = [["Nome sistemático", x.iupac, y.iupac], ["Funções", ...[x, y].map(m => m.funcoes.map(f => FUNCOES[f].nome).join(", "))], ...fx.map(([t, v], i) => [t, v, fy[i][1]])];
    $("#cH").innerHTML = `<tr><th scope="col"><span class="sr">Característica</span></th>${[x, y].map(m => `<th scope="col"><a href="#/molecula/${m.id}">${esc(m.nome)}</a></th>`).join("")}</tr>`;
    $("#cB").innerHTML = `<tr><th scope="row">Estrutura</th>${[x, y].map(m => `<td>${svg2D(m.d2, { maxEsc: 1.1, rotulo: "Estrutura: " + m.nome })}</td>`).join("")}</tr>` + L.map(([t, p, q]) => `<tr><th scope="row">${t}</th><td>${esc(p)}</td><td>${esc(q)}</td></tr>`).join("");
    vs.forEach((v, i) => v.mostrar(ctx.modelo([x, y][i]))); igualar();
    history.replaceState(null, "", `#/comparar/${ids.join("/")}`);
  };
  $$("[data-s]", el).forEach(s => s.onchange = () => { ids[+s.dataset.s] = s.value; desenhar(); });
  desenhar();
  // um conjunto de controles para os dois visores
  if (tem) ligarControles(el, { opcoes: vs[0].opcoes, definir(o){ vs.forEach(v => v.definir(o)); }, pivo: { rotation: { set(){ vs.forEach(v => v.pivo.rotation.set(0, 0, 0)); } } }, enquadrar: igualar });
  return { desmontar(){ vs.forEach(v => v.destruir()); } };
}
