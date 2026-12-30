/* Roletas do NOX · diário de bordo (#/diario) e a janela de anotação, que também abre no simulado, no ENEM, na sala e no fim da partida.
   As anotações ficam no progresso da pessoa: nem quem dá a aula nem a turma leem. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { ASSUNTOS, CAMPOS, MAX, LETRAS, aparar, vazia, assuntoDe } from "./nox/diario.js";
import { porId } from "./nox/banco.js";
import { corpo, titulo, LETRA } from "./simulado.js";

const RASC = new Map(), comConta = () => !!(window.GEPTEC_AUTH && GEPTEC_AUTH.usuario), nomeA = a => ASSUNTOS.find(x => x[0] === a)[1], br = t => esc(t).replace(/\n/g, "<br>"); // rascunhos: fechar sem querer não apaga o que foi escrito
const quando = d => new Date(d).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
export const questao = x => `<h4>${titulo(x)}</h4>${corpo(x)}<p>Resposta: <b>${LETRA[x.certa]}) ${x.A[x.certa]}</b></p>`;

/* abre a janela. ref: questão do banco; nota: anotação que já existe; depois: chamada só se salvou */
export function anotar(ctx, { ref = "", nota = null, depois = () => {} } = {}){
  const P = ctx.progresso.dados, velho = $("#dbJ"); if (velho) velho.remove(); if (nota) ref = nota.q;
  const x = porId.get(ref) || null, chave = nota ? "n" + nota.d : "r" + ref, N = RASC.get(chave) || nota || { a: assuntoDe(x) }, cheio = !nota && P.diario.length >= MAX, D = document.createElement("dialog"); D.id = "dbJ"; D.className = "db-j painel"; D.setAttribute("aria-labelledby", "dbT");
  D.innerHTML = `<form method="dialog"><h2 id="dbT">${nota ? "Editar a anotação" : "Anotar no diário"}</h2>${cheio ? `<p class="estado aviso">O diário está cheio (${MAX} anotações). Apague ou imprima as antigas para escrever outra.</p><p class="linha"><button type="button" class="btn" data-f>Fechar</button></p>` : `<p>Escreva do seu jeito. Preencha só o que fizer sentido.</p>
    ${x ? `<details class="db-q"><summary>Ver a questão</summary>${questao(x)}</details>` : ""}
    <label class="campo">Assunto<select name="a">${ASSUNTOS.map(([k, t]) => `<option value="${k}" ${k === N.a ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    ${CAMPOS.map(([k, t, p]) => `<label class="campo">${t}<textarea name="${k}" rows="3" maxlength="${LETRAS}" placeholder="${p}">${esc(N[k] || "")}</textarea></label>`).join("")}
    <p class="estado erro" id="dbE" role="alert" hidden>Escreva em pelo menos um dos campos.</p><p class="linha"><button class="btn pri gr" value="ok">Guardar no diário</button><button type="button" class="btn" data-f>Fechar</button></p><p class="dica">Só você lê o seu diário. Não escreva dados pessoais de outras pessoas.</p>`}</form>`;
  const sai = () => { removeEventListener("hashchange", sai); D.onclose = null; if (D.open) D.close(); D.remove(); };
  document.body.append(D); const F = $("form", D), ler = () => { const n = { a: F.a.value }; for (const [k] of CAMPOS) n[k] = F[k].value; return n; };
  if (!cheio) { F.oninput = () => { RASC.set(chave, ler()); $("#dbE", D).hidden = true; };
    F.onsubmit = e => { e.preventDefault(); const n = ler(); for (const [k] of CAMPOS) n[k] = aparar(n[k]); if (vazia(n)) { $("#dbE", D).hidden = false; F.x.focus(); return; }
      const velha = nota && P.diario.find(m => m.d === nota.d); if (velha) Object.assign(velha, n); else { let d = Date.now(); while (P.diario.some(m => m.d === d)) d++; P.diario.unshift({ d, q: ref, ...n }); } RASC.delete(chave); ctx.progresso.salvar(); sai(); depois(); }; }
  $$("[data-f]", D).forEach(b => b.onclick = sai); addEventListener("hashchange", sai); D.onclose = sai; D.showModal(); if (F.x) F.x.focus();
}
/* liga os botões [data-nota="id da questão"] de uma página; o botão confirma no próprio lugar */
export function ligarNotas(el, ctx){ $$("[data-nota]", el).forEach(b => b.onclick = () => anotar(ctx, { ref: b.dataset.nota, depois: () => { b.textContent = "Anotado no diário ✓"; b.focus(); } })); }
export const botaoNota = (ref = "", t = "Anotar no diário") => `<button type="button" class="btn" data-nota="${ref}">${t}</button>`;

export function montar(el, ctx){
  const P = ctx.progresso.dados; let filtro = "";
  el.innerHTML = `<div class="cab"><h1>Diário de bordo</h1><p>Anote o que descobriu, onde errou e como corrigiu. Reler os próprios erros ajuda a não repetir.</p></div><div id="db"></div>`; const C = $("#db", el); pinta();
  function pinta(foco){
    const T = P.diario, L = filtro ? T.filter(n => n.a === filtro) : T, usados = ASSUNTOS.filter(([k]) => T.some(n => n.a === k));
    C.innerHTML = `${comConta() ? "" : `<p class="estado aviso">Você não entrou na conta GEPTEC. As anotações ficam só até fechar esta página: entre na conta, ou imprima antes de sair.</p>`}
      <p class="linha db-b"><button type="button" class="btn pri gr" id="dbN">Nova anotação</button>${T.length ? `<button type="button" class="btn" id="dbP">Imprimir ou salvar em PDF</button>` : ""}${usados.length > 1 ? `<label class="db-fi">Mostrar <select id="dbF"><option value="">todos os assuntos (${T.length})</option>${usados.map(([k, t]) => `<option value="${k}" ${k === filtro ? "selected" : ""}>${t} (${T.filter(n => n.a === k).length})</option>`).join("")}</select></label>` : ""}</p>
      ${L.length ? `<ol class="db-l">${L.map(n => { const x = porId.get(n.q); return `<li class="painel" data-d="${n.d}"><header><h2>${nomeA(n.a)}</h2><time datetime="${new Date(n.d).toISOString()}">${quando(n.d)}</time></header><dl>${CAMPOS.filter(([k]) => n[k]).map(([k, t]) => `<div class="db-${k}"><dt>${t}</dt><dd>${br(n[k])}</dd></div>`).join("")}</dl>${x ? `<details class="db-q"><summary>Ver a questão</summary>${questao(x)}</details>` : ""}<p class="linha"><button type="button" class="btn peq" data-e="${n.d}" aria-label="Editar a anotação de ${quando(n.d)}">Editar</button><button type="button" class="btn peq" data-x="${n.d}" aria-label="Apagar a anotação de ${quando(n.d)}">Apagar</button></p></li>`; }).join("")}</ol>` : `<div class="painel db-0"><h2>Seu diário ainda está em branco</h2><p>Comece por algo simples: qual foi a última pergunta que você errou, e por quê?</p><p>No fim da partida, no <a href="#/simulado">simulado</a> e nas <a href="#/enem">questões do ENEM</a> há um botão para anotar na hora.</p></div>`}
      <p class="db-pr">Só você lê o seu diário: ele não aparece para quem dá a aula nem para a turma. Se quiser mostrar, imprima.</p>`;
    $("#dbN", C).onclick = () => anotar(ctx, { depois: () => { filtro = ""; pinta(P.diario[0].d); } }); if ($("#dbP", C)) $("#dbP", C).onclick = () => imprimir(L); if ($("#dbF", C)) $("#dbF", C).onchange = e => { filtro = e.target.value; pinta(); $("#dbF", C).focus(); };
    $$("[data-e]", C).forEach(b => b.onclick = () => anotar(ctx, { nota: P.diario.find(n => n.d === +b.dataset.e), depois: () => pinta(+b.dataset.e) }));
    $$("[data-x]", C).forEach(b => b.onclick = () => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "Apagar mesmo?"; b.setAttribute("aria-label", "Confirmar: apagar esta anotação"); return; } P.diario.splice(P.diario.findIndex(n => n.d === +b.dataset.x), 1); if (!P.diario.some(n => n.a === filtro)) filtro = ""; ctx.progresso.salvar(); pinta(); $("#dbN", C).focus(); });
    if (foco) { const li = $(`[data-d="${foco}"]`, C); if (li) { li.scrollIntoView({ block: "center" }); $("[data-e]", li).focus({ preventScroll: true }); } }
  }
  function imprimir(L){
    const f = document.createElement("div"), v = $("#folha"); if (v) v.remove(); f.id = "folha";
    f.innerHTML = `<h1>Diário de bordo</h1><p class="fo-l"><span>Nome:</span><span>Turma:</span></p>${L.map(n => { const x = porId.get(n.q); return `<section class="fo-d"><h2>${nomeA(n.a)}, ${quando(n.d)}</h2>${x ? `<p class="fo-o">Questão: ${x.curto || `${x.q} ${x.corpo}`} Resposta: ${x.A[x.certa]}</p>` : ""}${CAMPOS.filter(([k]) => n[k]).map(([k, t]) => `<p><b>${t}:</b> ${br(n[k])}</p>`).join("")}</section>`; }).join("")}<p class="fo-p">Roletas do NOX · GEPTEC, IFAL Campus Batalha</p>`;
    document.body.append(f); document.body.classList.add("imprime"); addEventListener("afterprint", () => { document.body.classList.remove("imprime"); f.remove(); }, { once: true }); window.print();
  }
  return { desmontar(){ document.body.classList.remove("imprime"); const f = $("#folha"); if (f) f.remove(); } };
}
