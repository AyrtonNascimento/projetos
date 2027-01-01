/* RadioLab 3D · Mundo Real: radioatividade no cotidiano (V7.0, seção 25). #/mundoreal e #/mundoreal/<id>
   Conteúdo em js/lab/mundoreal.js; meias-vidas e modos sempre da base (IAEA). */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { marcar, pergunta } from "./blocos.js";
import { MUNDO } from "./lab/mundoreal.js";
import { CIENTISTAS, DESCOBERTAS } from "./cientistas.js";
import { ref } from "./laboratorio.js";
import * as MV from "./lab/mv.js";
import * as CAD from "./lab/caderno.js";

export function montar(el, ctx, [id]){
  const x = MUNDO.find(m => m.id === id);
  if (!x) return lista(el);
  return modulo(el, ctx, x);
}

function lista(el){
  el.innerHTML = `
  <div class="cab"><h1>Mundo Real</h1><p>Quinze módulos sobre a radioatividade no cotidiano: na saúde, nos alimentos, na agricultura, na indústria, na energia, no ambiente e na história. Cada um traz benefícios, limites e questões éticas.</p></div>
  <ul class="lab-g">${MUNDO.map(m => `<li><a class="lab-c" href="#/mundoreal/${m.id}"><span class="lab-i" aria-hidden="true">${m.ic}</span><b>${m.n}. ${esc(m.t)}</b><span>${esc(m.problema)}</span></a></li>`).join("")}</ul>`;
}

function modulo(el, ctx, x){
  const D = ctx.D, m = s => marcar(D, s), k = MUNDO.indexOf(x), chave = "mundo:" + x.id, salvo = (CAD.entrada(chave) || { campos: {} }).campos;
  const n3 = x.modelo && D.porId.get(x.modelo), nc = x.calc && D.porId.get(x.calc.id);
  const lista_ = a => `<ul>${a.map(t => `<li>${m(t)}</li>`).join("")}</ul>`;
  el.innerHTML = `
  <p class="migalha"><a href="#/mundoreal">Mundo Real</a> › módulo ${x.n} de ${MUNDO.length}</p>
  <div class="cab"><h1>${x.ic} ${esc(x.t)}</h1></div>
  <article class="mr">
    <section class="painel mr-prob"><h2>Situação-problema</h2><p>${m(x.problema)}</p></section>
    <section class="painel"><h2>Contextualização</h2><p>${m(x.contexto)}</p></section>
    <section class="painel"><h2>Conceitos científicos</h2>${lista_(x.conceitos)}</section>
    <section class="painel"><h2>Ilustração</h2><ol class="esquema" aria-label="Esquema do processo, em etapas">${x.esquema.map(t => `<li>${esc(t)}</li>`).join("")}</ol><p class="dica">Esquema ilustrativo, fora de escala.</p></section>
    <section class="painel"><h2>Estudo de caso</h2><p>${m(x.caso)}</p></section>
    ${x.historia ? `<section class="painel"><h2>Linha do tempo das descobertas</h2><ol class="linha-tempo">${DESCOBERTAS.map(([t, c]) => { const ci = CIENTISTAS.find(z => z.id === c); return `<li><b>${esc(ci ? ci.nome : c)}</b>: ${esc(t)}</li>`; }).join("")}</ol></section>` : ""}
    <section class="painel"><h2>Recursos interativos</h2>
      ${nc ? `<div class="mr-calc"><p>${esc(x.calc.pergunta)} <label class="sr" for="mrT">tempo</label><input id="mrT" type="number" min="0" step="any" value="${x.calc.t}"> <select id="mrU" aria-label="Unidade">${MV.UNIDADES.filter(u => ["min", "h", "d", "a"].includes(u.id)).map(u => `<option value="${u.id}"${u.id === x.calc.u ? " selected" : ""}>${u.nome}</option>`).join("")}</select>?</p><p class="geiger" id="mrR" role="status" aria-live="polite"></p><p class="dica">${esc(nc.nome)}: T½ = ${m(`[[mv:${nc.id}]]`)} (base IAEA). Só o decaimento físico; no corpo ou no ambiente, outros processos também retiram o material.</p></div>` : ""}
      <p class="linha">${x.links.map(([t, h]) => `<a class="btn sec" href="${h}">${esc(t)}</a>`).join(" ")}</p></section>
    ${n3 ? `<section class="painel"><h2>Modelo 3D</h2><p>${esc(n3.nome)}: ${n3.Z} prótons e ${n3.N} nêutrons${n3.estavel ? " (estável)" : `; decai por ${m(`[[modos:${n3.id}]]`)}`}. Modelo didático, fora de escala.</p>
      <p class="linha"><button type="button" class="btn" id="mr3">🧊 Abrir o modelo 3D (com RA e RV)</button> <a class="btn sec" href="#/nuclideo/${n3.id}">Ficha do ${esc(n3.nome)}</a></p><div class="c3d-slot" id="mrP"></div></section>` : ""}
    <section class="painel mr-duas"><div><h2>Benefícios</h2>${lista_(x.benef)}</div><div><h2>Limitações</h2>${lista_(x.limites)}</div></section>
    <section class="painel"><h2>Questões éticas, sociais e ambientais</h2>${lista_(x.etica)}
      <label class="campo">A sua opinião, com argumentos <textarea id="mrO" rows="3" maxlength="2000" placeholder="O que você pensa sobre isso? Que informações ainda faltam para decidir?">${esc(salvo["Opinião"] || "")}</textarea></label>
      <p class="linha"><button type="button" class="btn sec" id="mrCad">📓 Guardar no caderno</button> <span id="mrCR" class="dica" role="status"></span></p></section>
    <section class="painel"><h2>Exercícios</h2><ol class="qs">${x.ex.map((q, i) => `<li class="bl-q" id="mrQ${i}"></li>`).join("")}</ol></section>
    <section class="painel"><h2>Referências</h2><ul class="refs">${x.refs.map(r => `<li>${esc(ref(r))}</li>`).join("")}</ul></section>
  </article>
  <nav class="linha pag">${MUNDO[k - 1] ? `<a class="btn sec" href="#/mundoreal/${MUNDO[k - 1].id}">◀ ${esc(MUNDO[k - 1].t)}</a>` : ""}${MUNDO[k + 1] ? `<a class="btn" href="#/mundoreal/${MUNDO[k + 1].id}">${esc(MUNDO[k + 1].t)} ▶</a>` : ""}</nav>`;
  /* XP (V8.0): cada exercício certo conta uma vez (o mesmo código do banco de questões); o tema conclui com a opinião escrita e os dois exercícios respondidos */
  const resp = new Set(), fechar = () => { if (resp.size >= x.ex.length && $("#mrO", el).value.trim().length >= 20) ctx.progresso.conquistar("tema", x.id); };
  x.ex.forEach((q, i) => pergunta($("#mrQ" + i, el), q, { D }, ok => { resp.add(i); if (ok) ctx.progresso.conquistar("bq", `mr-${x.id}-${i + 1}`); fechar(); }));
  $("#mrO", el).addEventListener("change", fechar);
  if (nc) {
    const calc = () => { const t = +$("#mrT", el).value, u = $("#mrU", el).value; if (!(t >= 0)) return; const s = MV.paraSegundos(t, u), f = MV.fracao(s, nc.meiaVida.segundos);
      $("#mrR", el).textContent = `Resta ${MV.pct(f, f < 0.01 ? 4 : 2)} (${MV.num(s / nc.meiaVida.segundos, 3)} ${Math.abs(s / nc.meiaVida.segundos - 1) < 0.0005 ? "meia-vida" : "meias-vidas"}).`; };
    $("#mrT", el).oninput = calc; $("#mrU", el).onchange = calc; calc();
  }
  let palco = null, saiu = false;
  const b3 = $("#mr3", el);
  if (b3) b3.onclick = () => { b3.disabled = true; Promise.all([import("./palco3d.js"), import("./cenas3d.js")]).then(([Pc, Cn]) => { if (saiu) return; palco = Pc.montarCena($("#mrP", el), { titulo: n3.nome, itens: [{ rot: n3.nome, f: Cn.cNucleo, a: { D, id: n3.id } }] }); b3.hidden = true; }).catch(e => { b3.disabled = false; b3.textContent = "O 3D não abriu: " + e.message; }); };
  $("#mrCad", el).onclick = () => { $("#mrCR", el).textContent = CAD.guardar(chave, { tipo: "mundo", titulo: x.t, rota: `#/mundoreal/${x.id}`, campos: { "Opinião": $("#mrO", el).value } }) ? "Guardado no caderno deste aparelho." : "O navegador não deixou guardar."; };
  return { desmontar(){ saiu = true; if (palco && palco.destruir) palco.destruir(); } };
}
