/* RadioLab 3D · unidade da Jornada Nuclear em oito passos (seção 7, padrão do OrganiLab). #/unidade/<id>/<passo 1 a 8>
   Cada passo é uma tela. O progresso (passos vistos, hipótese, atividades, questões, autoavaliação e reflexão)
   fica na conta do estudante, pelo GEPTEC_AUTH, e neste aparelho para o visitante. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { MUNDOS, UNIDADES, REFS, carregarUnidade } from "./jornada/indice.js";
import { novoC, montarBlocos, pergunta, marcar, vale, nivelDe, TRILHAS } from "./blocos.js";
import { ouvir } from "./cartaui.js";
import { mascote } from "./mascote.js";

export const PASSOS = [
  ["Despertar", "Uma situação para pensar antes de estudar"], ["Explorar", "Os conceitos, com exemplos"], ["Visualizar", "Modelos em 2D e 3D (com RA e RV)"],
  ["Investigar", "Dados, hipóteses e evidências"], ["Experimentar", "Uma atividade para fazer"], ["Aplicar", "Onde isso aparece no mundo"],
  ["Avaliar", "Questões com explicação"], ["Refletir", "Retomar a hipótese e registrar o que aprendeu"]
];
const FALAS = ["Arrisque um palpite. Aqui ninguém perde nada por errar.", "Vá devagar e confira cada número com o desenho.", "Gire o modelo, pause a animação e compare com o desenho 2D.",
  "Antes de concluir, olhe os dados. O que eles mostram?", "Mãos à obra: eu confiro e explico cada resposta.", "Repare como a mesma ideia aparece fora da sala de aula.",
  "Leia a explicação depois de cada resposta, mesmo quando acertar.", "Compare o que você pensava no começo com o que sabe agora."];

/* resumo de uma unidade no registro do estudante */
export function resumoUnidade(r){
  r = r || {}; const p = (r.p || []).length, q = Object.values(r.q || {}), certas = q.filter(Boolean).length;
  return { passos: p, respondidas: q.length, certas, total: r.n || 0, feita: p >= 8 && r.n > 0 && q.length >= r.n };
}

export async function montar(el, ctx, [id, n]){
  const info = UNIDADES.find(u => u.id === id);
  if (!info) { el.innerHTML = `<p class="vazio">Esta unidade não existe. <a href="#/jornada">Ver a Jornada Nuclear</a></p>`; return; }
  const U = await carregarUnidade(id), P = ctx.progresso.dados, nv = nivelDe(P.trilha), mundo = MUNDOS.find(m => m.n === info.m);
  if (!U) { el.innerHTML = `<p class="vazio">O conteúdo desta unidade não carregou. <a href="#/jornada">Voltar</a></p>`; return; }
  const reg = () => P.unidades[id] || (P.unidades[id] = { p: [], q: {}, at: [] }), salvar = () => ctx.progresso.salvar();
  const R0 = P.unidades[id] || { p: [] };
  const k = Math.min(8, Math.max(1, parseInt(n, 10) || ((R0.p || []).length && R0.p.length < 8 ? [1, 2, 3, 4, 5, 6, 7, 8].find(x => !R0.p.includes(x)) : 1)));
  if (!reg().p.includes(k)) { reg().p.push(k); salvar(); }
  const C = novoC(ctx, nv, ch => { const r = reg(); r.at = r.at || []; if (!r.at.includes(ch)) { r.at.push(ch); salvar(); } });
  document.title = `${info.t}: ${PASSOS[k - 1][0]} · RadioLab 3D`;
  const lista = UNIDADES, pos = lista.findIndex(u => u.id === id), prox = lista[pos + 1], quest = (U.q || []).filter(q => vale(q, nv));
  const feito = i => reg().p.includes(i);
  el.innerHTML = `<div class="un" style="--c:${mundo.cor}"><div class="cab un-h"><div class="cab-t"><p class="un-mod"><a href="#/jornada/${mundo.n}">Mundo ${mundo.n}: ${esc(mundo.t)}</a> · unidade ${lista.filter(u => u.m === info.m).indexOf(info) + 1} de 6</p><h1>${esc(info.t)}</h1>
      <p class="dica">Trilha: ${esc((TRILHAS.find(t => t.id === P.trilha) || TRILHAS[1]).nome)} · <a href="#/jornada">trocar</a></p></div></div>
    <nav class="passos-n" aria-label="Passos da unidade"><ol>${PASSOS.map(([t], i) => `<li><a href="#/unidade/${id}/${i + 1}" ${i + 1 === k ? `aria-current="step"` : ""} class="${feito(i + 1) ? "feito" : ""}"><i>${i + 1}</i><span>${t}</span></a></li>`).join("")}</ol></nav>
    <section class="passo" aria-labelledby="paT"><div class="passo-cab"><div><h2 id="paT">${k}. ${PASSOS[k - 1][0]}</h2><p class="dica">${PASSOS[k - 1][1]}</p></div><button type="button" class="btn peq sec" id="paOuvir">🔊 Ouvir</button></div><div id="paC"></div></section>
    <div class="linha un-fim">${k > 1 ? `<a class="btn" href="#/unidade/${id}/${k - 1}">← ${PASSOS[k - 2][0]}</a>` : `<a class="btn" href="#/jornada/${mundo.n}">← Mundo ${mundo.n}</a>`}${k < 8 ? `<a class="btn pri" href="#/unidade/${id}/${k + 1}">${PASSOS[k][0]} →</a>` : prox ? `<a class="btn pri" href="#/unidade/${prox.id}/1">Próxima unidade: ${esc(prox.t)} →</a>` : `<a class="btn pri" href="#/jornada">Fim da Jornada 🎉</a>`}</div></div>`;
  const at = $(".passos-n [aria-current]", el); if (at) at.parentElement.parentElement.scrollLeft = at.parentElement.offsetLeft - 60;
  const X = $("#paC", el), masc = mascote($(".un-h", el), FALAS[k - 1]);
  $("#paOuvir", el).onclick = () => { if (!ouvir(`${PASSOS[k - 1][0]}. ${X.innerText}`)) $("#paOuvir", el).textContent = "Sem voz neste navegador"; };
  const B = l => (l || []).filter(Boolean);
  ({
    1(){
      const d = U.d, pintar = () => { const h = reg().h;
        $("#paH", el).innerHTML = `<p class="q-p">${marcar(C.D, d.q)}</p><div class="ops">${d.op.map((o, i) => `<button type="button" class="op" data-h="${i}" aria-pressed="${h === i}">${marcar(C.D, o)}</button>`).join("")}</div>
          ${h !== undefined ? `<p class="ret ok" role="status">Hipótese guardada. Você vai voltar a ela no passo Refletir.</p>` : ""}`;
        $$("[data-h]", el).forEach(b => b.onclick = () => { reg().h = +b.dataset.h; salvar(); pintar(); $(`[data-h="${b.dataset.h}"]`, el).focus(); }); };
      X.innerHTML = `<p class="situacao">${marcar(C.D, d.x)}</p><div id="paH"></div><div id="paO"></div>`; pintar();
      montarBlocos($("#paO", el), [{ b: "obj", l: U.o }], C, "o");
    },
    2(){ montarBlocos(X, B(U.e), C, "e"); },
    3(){ montarBlocos(X, B(U.v), C, "v"); },
    4(){ montarBlocos(X, B(U.i), C, "i"); },
    5(){ montarBlocos(X, B(U.x), C, "x"); },
    6(){ montarBlocos(X, [...B(U.a), U.c && { b: "curio", t: U.c }].filter(Boolean), C, "a"); },
    7(){
      X.innerHTML = `<p>${quest.length} questões. A explicação aparece logo depois de cada resposta.</p>${quest.map(() => `<div class="questao painel"></div>`).join("")}<div id="paF"></div>`;
      const ja = {};
      $$(".questao", X).forEach((d, i) => pergunta(d, quest[i], C, ok => {
        ja[i] = ok ? 1 : 0; const r = reg(); r.q[i] = ja[i]; r.n = quest.length; salvar();
        if (Object.keys(ja).length === quest.length) { const c = Object.values(ja).filter(Boolean).length; $("#paF", el).innerHTML = `<div class="ret ${c === quest.length ? "ok" : "erro"}"><p><b>${c} de ${quest.length} certas.</b> ${c === quest.length ? "Muito bem." : "Releia as explicações e, se quiser, volte ao passo Explorar."}</p></div>`;
          masc.dizer(resumoUnidade(r).feita ? "Unidade concluída. Vá ao passo Refletir." : "Falta passar por todos os passos para concluir a unidade."); }
      }));
    },
    8(){
      const r = reg(), d = U.d, q = Object.values(r.q || {}), c = q.filter(Boolean).length, s = resumoUnidade(r);
      X.innerHTML = `<div class="refl">
        <section class="painel"><h3>A sua hipótese</h3>${r.h !== undefined ? `<p>No começo você pensou: <b>${marcar(C.D, d.op[r.h])}</b></p>` : `<p>Você não registrou uma hipótese no passo Despertar.</p>`}<p>${marcar(C.D, d.r)}</p></section>
        <section class="painel"><h3>Ideias principais</h3><ul>${(U.k || []).map(x => `<li>${marcar(C.D, x)}</li>`).join("")}</ul></section>
        <section class="painel"><h3>Seu resultado</h3><p>${s.passos} de 8 passos vistos · ${q.length ? `${c} de ${r.n} questões certas` : "questões ainda não respondidas"} · ${(r.at || []).length} atividade(s) feita(s).</p>${s.feita ? `<p class="ret ok">✔ Unidade concluída.</p>` : ""}</section>
        <section class="painel"><h3>Autoavaliação</h3><div class="ops" role="group" aria-label="Como você se sente sobre esta unidade">${["Entendi bem", "Entendi em parte", "Preciso rever"].map((t, i) => `<button type="button" class="op" data-auto="${i}" aria-pressed="${r.auto === i}">${t}</button>`).join("")}</div></section>
        <section class="painel"><h3>Com as suas palavras</h3><label class="campo">O que mudou no seu entendimento? O que ainda está confuso?<textarea id="paT2" rows="4" maxlength="600">${esc(r.t || "")}</textarea></label><p class="dica" id="paS" role="status">Fica salvo no seu progresso. Não escreva dados pessoais.</p></section>
        ${(U.g || []).length ? `<section class="painel"><h3>Glossário</h3><dl class="glo">${U.g.map(([t, x]) => `<dt>${esc(t)}</dt><dd>${marcar(C.D, x)}</dd>`).join("")}</dl><p><a href="#/biblioteca">Ver o glossário completo na Biblioteca</a></p></section>` : ""}
        <section class="painel"><h3>Referências</h3><ul class="refs">${(U.ref || []).map(x => `<li>${esc(REFS[x] || x)}</li>`).join("")}</ul></section></div>`;
      $$("[data-auto]", X).forEach(b => b.onclick = () => { reg().auto = +b.dataset.auto; salvar(); $$("[data-auto]", X).forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
      let tm; $("#paT2", el).oninput = e => { clearTimeout(tm); tm = setTimeout(() => { reg().t = e.target.value.slice(0, 600); salvar(); $("#paS", el).textContent = "Texto salvo."; }, 600); };
    }
  })[k]();
  return { desmontar(){ masc.desmontar(); C.desmontar(); if ("speechSynthesis" in window) speechSynthesis.cancel(); } };
}
