/* Investigar. #/investigar (lista) · #/investigar/<id>: pergunta, hipótese, teste, evidências, explicação e conclusão */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { INVESTIGACOES } from "./conteudo/investigacoes.js";
import { UNIDADES } from "./conteudo/indice.js";
import { novoC, montarBlocos, des } from "./blocos.js";
import { funcoes } from "./estrutura.js";

export const concluida = r => !!(r && r.h !== undefined && r.e && (r.t || "").trim().length >= 20);

export async function montar(el, ctx, [id]){
  await ctx.estruturas(); const P = ctx.progresso.dados;
  if (!id) {
    const n = INVESTIGACOES.filter(i => concluida(P.investigacoes[i.id])).length;
    el.innerHTML = `<div class="cab"><h1>Investigar</h1><p>Cinco perguntas sobre as propriedades dos compostos orgânicos. Você dá uma hipótese, testa, confere o que os dados mostram e escreve a sua conclusão.</p></div>
    <p><b>${n} de ${INVESTIGACOES.length}</b> investigações concluídas</p>
    <ol class="invs">${INVESTIGACOES.map(i => { const r = P.investigacoes[i.id], m = ctx.est(i.m); return `<li><a href="#/investigar/${i.id}" class="${concluida(r) ? "feita" : ""}"><span class="un-d">${des(m, { destaque: funcoes(m.d2).filter(f => f.f), maxEsc: 1.3 })}</span><span class="un-t"><small>${i.tag}</small><b>${i.t}</b><small>${concluida(r) ? "Concluída" : r && r.h !== undefined ? "Em andamento" : "Ainda não começada"}</small></span></a></li>`; }).join("")}</ol>
    <section class="sec"><h2>Teste por conta própria</h2><p>Na página de comparação, você escolhe de duas a quatro moléculas e vê lado a lado a massa, a polaridade, as forças, a ebulição e as reações.</p><a class="btn" href="#/comparar">Comparar moléculas</a></section>`;
    return;
  }
  const I = INVESTIGACOES.find(i => i.id === id);
  if (!I) { el.innerHTML = `<p class="vazio">Esta investigação não existe. <a href="#/investigar">Ver todas</a></p>`; return; }
  document.title = `${I.t} · OrganiLab 3D`;
  const R = () => P.investigacoes[id] || (P.investigacoes[id] = {}), ler = () => P.investigacoes[id] || {}, salvar = () => ctx.progresso.salvar(), C = novoC(ctx, P.trilha);
  const etapa = (n, t, k) => `<section class="etapa" id="et${n}"><h2><i>${n}</i>${t}</h2><div data-${k}></div></section>`;
  el.innerHTML = `<div class="un"><p class="un-mod"><a href="#/investigar">Investigar</a></p><h1>${I.t}</h1><p class="situacao">${I.x}</p>
    ${etapa(1, "Hipótese", "h")}${etapa(2, "Teste", "te")}${etapa(3, "Evidências", "ev")}${etapa(4, "Explicação", "ex")}${etapa(5, "Conclusão", "co")}
    <div class="linha un-fim"><a class="btn" href="#/investigar">Todas as investigações</a>${(() => { const p = INVESTIGACOES[INVESTIGACOES.indexOf(I) + 1]; return p ? `<a class="btn pri" href="#/investigar/${p.id}">Próxima: ${p.t}</a>` : `<a class="btn pri" href="#/mundo">Ir para o Mundo real</a>`; })()}</div></div>`;
  const q = k => $(`[data-${k}]`, el);
  const aviso = t => `<p class="dica">${t}</p>`;

  const hip = () => {
    const h = ler().h, fechada = !!ler().e; // depois das evidências a hipótese não muda mais: é o registro do que se pensava antes
    q("h").innerHTML = `<p>O que você acha, antes de testar?</p><div class="ops">${I.op.map((o, i) => `<button type="button" class="op" data-i="${i}" aria-pressed="${h === i}" ${fechada ? "disabled" : ""}><span>${o}</span></button>`).join("")}</div>${h === undefined ? "" : aviso(fechada ? "Esta foi a sua hipótese antes do teste." : "Hipótese guardada. Você pode mudar até conferir as evidências.")}`;
    $$("[data-i]", q("h")).forEach(b => b.onclick = () => { const i = +b.dataset.i, prim = ler().h === undefined; R().h = i; salvar(); hip(); $(`[data-i="${i}"]`, q("h")).focus({ preventScroll: true }); if (prim) { teste(); evid(); } });
  };
  let montado = false;
  const teste = () => { if (ler().h === undefined) { q("te").innerHTML = aviso("Escolha uma hipótese para abrir o teste."); return; } if (montado) return; montado = true; q("te").innerHTML = ""; montarBlocos(q("te"), I.teste, C); };
  const evid = () => {
    const x = q("ev"); if (ler().h === undefined) { x.innerHTML = aviso("Abre depois da hipótese."); return; }
    const e = ler().e, sel = e ? e.slice() : I.ev.map(() => null);
    const linha = ([t, v, c], i) => `<li><p id="ev${i}">${t}</p><div class="seg" role="group" aria-labelledby="ev${i}">${[[1, "Os dados mostram"], [0, "Os dados não mostram"]].map(([k, r]) => `<button type="button" data-i="${i}" data-k="${k}" aria-pressed="${sel[i] === k}" ${e ? "disabled" : ""}>${r}</button>`).join("")}</div>${e ? `<div class="estado ${e[i] === +v ? "" : "erro"}"><b>${e[i] === +v ? "Certo." : v ? "Os dados mostram, sim." : "Os dados não mostram isso."}</b> ${c}</div>` : ""}</li>`;
    x.innerHTML = `<p>Volte aos testes e julgue cada frase só pelo que eles mostram.</p><ol class="evs">${I.ev.map(linha).join("")}</ol>${e ? `<p><b>${e.filter((v, i) => v === +I.ev[i][1]).length} de ${I.ev.length}</b> leituras certas. <button type="button" class="btn peq" data-de-novo>Responder de novo</button></p>` : `<button type="button" class="btn pri" data-cf disabled>Conferir as evidências</button>`}`;
    $$("[data-k]", x).forEach(b => b.onclick = () => { const i = +b.dataset.i; sel[i] = +b.dataset.k; $$(`[data-i="${i}"]`, x).forEach(y => y.setAttribute("aria-pressed", String(y === b))); $("[data-cf]", x).disabled = sel.includes(null); });
    if (e) $("[data-de-novo]", x).onclick = () => { delete R().e; salvar(); evid(); hip(); expl(); conc(); };
    else $("[data-cf]", x).onclick = () => { R().e = sel; salvar(); evid(); hip(); expl(); conc(); $("[data-de-novo]", x).focus({ preventScroll: true }); $("#et3", el).scrollIntoView({ block: "start" }); };
  };
  const expl = () => { const x = q("ex"), r = ler(); x.innerHTML = ""; if (!r.e) { x.innerHTML = aviso("Abre depois que você conferir as evidências."); return; }
    x.innerHTML = `<div class="estado ${r.h === I.r ? "" : "aviso"}"><b>${r.h === I.r ? "Os testes apoiam a sua hipótese." : "Os testes não apoiam a sua hipótese."}</b> ${r.h === I.r ? "" : `A que combina com os dados é: “${I.op[I.r]}” Mudar de ideia diante dos dados faz parte da investigação.`}</div>`; montarBlocos(x, I.ex, C);
    x.insertAdjacentHTML("beforeend", `<p class="dica">Para estudar mais: ${I.u.map(u => `<a href="#/unidade/${u}">${UNIDADES.find(k => k.id === u).t}</a>`).join(", ")}.</p>`); };
  const conc = () => { const x = q("co"), r = ler(); if (!r.e) { x.innerHTML = aviso("Abre depois que você conferir as evidências."); return; }
    x.innerHTML = `<label class="campo">Responda à pergunta com as suas palavras e cite pelo menos um dado do teste.<textarea rows="4" maxlength="600" placeholder="Minha resposta é… porque o teste mostrou que…">${esc(r.t || "")}</textarea></label><p class="dica" role="status">${concluida(r) ? "Investigação concluída. O texto está salvo na sua conta." : "Fica salvo na sua conta. Não escreva dados pessoais."}</p>`;
    let tm; const t = $("textarea", x), guarda = () => { clearTimeout(tm); tm = 0; R().t = t.value.slice(0, 600); salvar(); $("[role=status]", x).textContent = concluida(ler()) ? "Texto salvo. Investigação concluída." : "Texto salvo. Escreva um pouco mais para concluir."; };
    t.oninput = () => { clearTimeout(tm); tm = setTimeout(guarda, 600); }; C.fim.push(() => { if (tm) guarda(); }); };
  hip(); teste(); evid(); expl(); conc();
  return { desmontar(){ C.desmontar(); } };
}
