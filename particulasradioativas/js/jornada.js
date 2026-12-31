/* RadioLab 3D · Jornada Nuclear (V4.0, seção 6): a trilha, os 10 mundos e as 60 unidades. #/jornada e #/jornada/<mundo> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { MUNDOS, UNIDADES, daMundo } from "./jornada/indice.js";
import { TRILHAS } from "./blocos.js";
import { resumoUnidade } from "./unidade.js";

export function montar(el, ctx, [mn]){
  const P = ctx.progresso.dados, m = MUNDOS.find(x => String(x.n) === String(mn));
  const est = id => resumoUnidade(P.unidades[id]);
  const feitasDe = n => daMundo(n).filter(u => est(u.id).feita).length;
  const cartao = u => { const s = est(u.id), passo = s.passos && s.passos < 8 ? "continuar" : s.feita ? "rever" : "começar";
    return `<li><a class="un-card${s.feita ? " feita" : ""}" href="#/unidade/${u.id}"><b>${esc(u.t)}</b><span>${esc(u.r)}</span><small>${s.feita ? `✔ concluída · ${s.certas} de ${s.total} certas` : s.passos ? `${s.passos} de 8 passos` : "nova"} · ${passo}</small></a></li>`; };
  if (m) {
    el.innerHTML = `<div class="cab"><p class="un-mod"><a href="#/jornada">Jornada Nuclear</a></p><h1>${m.ic} Mundo ${m.n}: ${esc(m.t)}</h1><p>${esc(m.d)} Cada unidade tem oito passos: Despertar, Explorar, Visualizar, Investigar, Experimentar, Aplicar, Avaliar e Refletir.</p></div>
      <ol class="un-lista" style="--c:${m.cor}">${daMundo(m.n).map(cartao).join("")}</ol>
      <p class="linha">${m.n > 1 ? `<a class="btn" href="#/jornada/${m.n - 1}">← Mundo ${m.n - 1}</a>` : ""}${m.n < 10 ? `<a class="btn" href="#/jornada/${m.n + 1}">Mundo ${m.n + 1} →</a>` : ""}</p>`;
    return;
  }
  const total = UNIDADES.filter(u => est(u.id).feita).length;
  el.innerHTML = `<div class="cab"><h1>Jornada Nuclear</h1><p>Dez mundos e sessenta unidades, do átomo à sociedade. Escolha a sua trilha: ela ajusta a profundidade, as contas e as questões. Você pode trocar quando quiser.</p></div>
    <section class="painel jn-tr"><h2>Sua trilha</h2><div class="jn-trs" role="radiogroup" aria-label="Trilha">${TRILHAS.map(t => `<label class="jn-t"><input type="radio" name="trilha" value="${t.id}"${P.trilha === t.id ? " checked" : ""}><span><b>${esc(t.nome)}</b><small>${esc(t.desc)}</small></span></label>`).join("")}</div>
      <p class="dica" id="jnS" role="status">${total} de ${UNIDADES.length} unidades concluídas.</p></section>
    <ol class="mundos">${MUNDOS.map(x => `<li><a class="mundo" href="#/jornada/${x.n}" style="--c:${x.cor}"><span class="mundo-n" aria-hidden="true">${x.ic}</span><b>Mundo ${x.n}: ${esc(x.t)}</b><span>${esc(x.d)}</span><small>${feitasDe(x.n)} de 6 unidades concluídas</small><span class="mundo-bar" aria-hidden="true"><i style="width:${feitasDe(x.n) / 6 * 100}%"></i></span></a></li>`).join("")}</ol>`;
  $$("[name=trilha]", el).forEach(r => r.onchange = () => { P.trilha = r.value; ctx.progresso.salvar(); $("#jnS", el).textContent = `Trilha trocada para ${TRILHAS.find(t => t.id === r.value).nome}. ${total} de ${UNIDADES.length} unidades concluídas.`; });
}
