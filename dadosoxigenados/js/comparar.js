/* Comparação de duas a quatro moléculas. #/comparar/<a>/<b>/<c>/<d> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { FUNCOES } from "./funcoes.js";
import { svg2D } from "../../organica/js/desenho2d.js";
import { props } from "../../organica/js/propriedades.js";
import { suporta3D, controles, ligarControles, linhasFicha } from "./molecula.js";

const MAX = 4, PADRAO = ["etanol", "metoximetano", "etanal", "acido-etanoico", "propanona"]; // quatro funções com dois carbonos: as ligações de hidrogênio explicam a ordem de ebulição
export async function montar(el, ctx, params){
  const D = ctx.D, livre = () => PADRAO.find(x => !ids.includes(x)) || D.moleculas.find(m => !ids.includes(m.id)).id;
  const ids = [...new Set(params.filter(x => D.porId.has(x)))].slice(0, MAX); while (ids.length < 2) ids.push(livre());
  const ordem = D.moleculas.slice().sort((x, y) => x.nome.localeCompare(y.nome, "pt"));
  const tem = suporta3D(), mv = tem ? await import("./visor.js") : null; let vs = [], op = null;
  el.innerHTML = `<div class="cab"><h1>Comparar moléculas</h1><p>Escolha de duas a quatro. Os modelos usam a mesma escala: o maior na tela é também a maior molécula.</p></div>
  <div class="comp" id="cM"></div><p class="linha"><button type="button" class="btn" id="cMais">Acrescentar molécula</button><span class="sr" role="status" id="cS"></span></p>
  ${tem ? controles() : ""}<div class="rola" id="cR" tabindex="0" role="region" aria-label="Tabela de comparação"><table class="tab fixa"><thead id="cH"></thead><tbody id="cB"></tbody></table></div>
  <p class="dica">Polaridade, forças e reações são deduzidas da estrutura: indicam tendências. As temperaturas são valores de referência arredondados, a 1 atm. Compare as quatro funções com três carbonos: quem forma ligação de hidrogênio ferve mais alto?</p>`;
  const igualar = () => { vs.forEach(v => v.enquadrar()); const d = Math.max(0, ...vs.map(v => v.camera.position.length())); vs.forEach(v => { v.camera.position.setLength(d); v.controles.update(); }); }; // mesma distância da câmera em todos
  const tabela = () => {
    const M = ids.map(i => D.porId.get(i)), F = M.map(m => linhasFicha(m, D)), p = M.map(m => props(m)), F0 = t => F[0].findIndex(l => l[0] === t), lin = t => [t, ...F.map(f => f[F0(t)][1])];
    const L = [["Nome sistemático", ...M.map(m => m.iupac)], ["Funções", ...M.map(m => m.funcoes.map(f => FUNCOES[f].nome).join(", "))], lin("Fórmula molecular"), lin("Massa molar"), lin("Cadeia"), lin("Carbonos na cadeia principal"), ["Polaridade", ...p.map(x => x.polaridade)], ["Forças entre as moléculas", ...p.map(x => x.forcas)], ["Ligação de hidrogênio", ...p.map(x => x.lh)], lin("Fusão"), lin("Ebulição"), lin("Em água"), ["Reações típicas", ...p.map(x => x.reacoes)], lin("Aplicações")];
    $("#cH").innerHTML = `<tr><th scope="col"><span class="sr">Característica</span></th>${M.map(m => `<th scope="col"><a href="#/molecula/${m.id}">${esc(m.nome)}</a></th>`).join("")}</tr>`;
    $("#cB").innerHTML = `<tr><th scope="row">Estrutura</th>${M.map(m => `<td>${svg2D(m.d2, { maxEsc: 1, rotulo: "Estrutura: " + m.nome })}</td>`).join("")}</tr>` + L.map(([t, ...v]) => `<tr><th scope="row">${t}</th>${v.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("");
    $("#cR .tab").style.minWidth = ids.length > 2 ? `${130 + ids.length * 165}px` : ""; history.replaceState(null, "", `#/comparar/${ids.join("/")}`);
  };
  /* monta de novo os seletores e os visores (só quando muda a quantidade) */
  const montarTudo = () => {
    vs.forEach(v => v.destruir()); const c = $("#cM"); c.dataset.n = ids.length;
    c.innerHTML = ids.map((s, i) => `<div><label class="campo">${i + 1}ª molécula<select data-s="${i}">${ordem.map(m => `<option value="${m.id}" ${m.id === s ? "selected" : ""}>${esc(m.nome)} (${m.formula})</option>`).join("")}</select></label><div class="palco" style="margin-top:10px">${tem ? `<div class="visor" data-v="${i}"></div>` : `<div class="visor sem3d">Sem 3D neste navegador.</div>`}</div>${ids.length > 2 ? `<button type="button" class="btn peq" data-x="${i}" aria-label="Retirar ${esc(D.porId.get(s).nome)}">Retirar</button>` : ""}</div>`).join("");
    vs = tem ? $$("[data-v]", c).map(x => new mv.Visor(x)) : []; vs.forEach((v, i) => mv.capturarVisor(v.renderer.domElement.closest(".palco"), v, () => `oxigenodados-${ids[i]}-3d`)); if (op) vs.forEach(v => v.definir(op)); vs.forEach((v, i) => v.mostrar(ctx.modelo(D.porId.get(ids[i])))); igualar();
    $$("[data-s]", c).forEach(s => s.onchange = () => { const i = +s.dataset.s, j = ids.indexOf(s.value); if (j >= 0 && j !== i) { ids[j] = ids[i]; ids[i] = s.value; montarTudo(); c.querySelector(`[data-s="${i}"]`).focus(); return; } // já estava na lista: troca de lugar
      ids[i] = s.value; if (vs[i]) { vs[i].mostrar(ctx.modelo(D.porId.get(s.value))); igualar(); } const x = c.querySelector(`[data-x="${i}"]`); if (x) x.setAttribute("aria-label", `Retirar ${D.porId.get(s.value).nome}`); tabela(); });
    $$("[data-x]", c).forEach(x => x.onclick = () => { const n = D.porId.get(ids[+x.dataset.x]).nome; ids.splice(+x.dataset.x, 1); montarTudo(); $("#cS").textContent = `${n} saiu da comparação.`; $("#cMais").focus(); });
    $("#cMais").hidden = ids.length >= MAX; tabela();
  };
  $("#cMais").onclick = () => { ids.push(livre()); montarTudo(); $(`[data-s="${ids.length - 1}"]`, el).focus(); };
  montarTudo();
  // um conjunto de controles para todos os visores
  if (tem) ligarControles(el, { get opcoes(){ return vs[0].opcoes; }, definir(o){ op = { ...op, ...o }; vs.forEach(v => v.definir(o)); }, pivo: { rotation: { set(){ vs.forEach(v => v.pivo.rotation.set(0, 0, 0)); } } }, enquadrar: igualar });
  return { desmontar(){ vs.forEach(v => v.destruir()); } };
}
