/* Unidade de estudo em oito passos. #/unidade/<id>/<passo 1 a 8> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { UNIDADES, MODULOS, carregarUnidade, daTrilha, resumoUnidade } from "./conteudo/indice.js";
import { novoC, montarBlocos, pergunta } from "./blocos.js";
import { daUnidade } from "./conteudo/cientistas.js";
import { estrelinhas } from "./aprender.js";
import { estrelas, totalUnidade, certasDe } from "./xp.js";
import { mascote, convidado } from "./mascote.js";
import { confete } from "./festa.js";

export const PASSOS = [["Despertar", "Uma situação para pensar antes de estudar"], ["Explorar", "Conceitos, estrutura e nomes"], ["Visualizar", "A mesma molécula em várias representações"], ["Investigar", "Propriedades, previsões e dados"], ["Experimentar", "Mão na massa"], ["Aplicar", "Onde isso aparece"], ["Avaliar", "Confira o que aprendeu"], ["Refletir", "O que mudou no seu entendimento"]];
/* falas do mascote */
const FALAS = ["Aqui vale o palpite. Ninguém perde ponto por errar.", "Vamos por partes: primeiro o grupo, depois o nome.", "A mesma molécula, vários desenhos. Gire a 3D!", "Antes de ver os dados, arrisque uma previsão.", "Mãos à obra. O carbono faz quatro ligações; o nitrogênio, três.", "Olhe em volta: isso está na cozinha, no posto, na farmácia.", "Leia com calma. Não há tempo correndo.", "Escrever com as suas palavras ajuda a fixar."];

export async function montar(el, ctx, [id, n]){
  const info = UNIDADES.find(u => u.id === id);
  if (!info) { el.innerHTML = `<p class="vazio">Esta unidade não existe. <a href="#/aprender">Ver todas as unidades</a></p>`; return; }
  await ctx.estruturas(); const U = await carregarUnidade(id), P = ctx.progresso.dados, nivel = P.trilha, mod = MODULOS.find(m => m.id === info.mod);
  const reg = () => P.unidades[id] || (P.unidades[id] = { p: [], a: [], q: {} }), R = P.unidades[id] || { p: [], a: [], q: {} };
  const k = Math.min(8, Math.max(1, parseInt(n, 10) || (R.p.length && R.p.length < 8 ? [1, 2, 3, 4, 5, 6, 7, 8].find(x => !R.p.includes(x)) : 1))), salvar = () => ctx.progresso.salvar();
  const C = novoC(ctx, nivel, ch => { const r = reg(); if (!r.a.includes(ch)) { r.a.push(ch); salvar(); } });
  document.title = `${info.t}: ${PASSOS[k - 1][0]} · NitrogenoDados 3D`;
  if (!reg().p.includes(k)) { reg().p.push(k); salvar(); }

  const quest = U.q.filter(q => !q.n || q.n === nivel), feito = i => reg().p.includes(i);
  const vizinhas = daTrilha(nivel), pos = vizinhas.findIndex(u => u.id === id), prox = vizinhas[pos + 1];
  const sab = daUnidade(id); let solta = () => {};
  el.innerHTML = `<div class="un unj cat-${mod.cat}"><div class="un-h"><div><p class="un-mod"><a href="#/aprender">Mundo ${mod.n}: ${mod.t}</a></p><h1>${info.t}</h1><p class="un-xp" id="unX"></p></div></div>
    <nav class="passos-n" aria-label="Passos da unidade"><ol>${PASSOS.map(([t], i) => `<li><a href="#/unidade/${id}/${i + 1}" ${i + 1 === k ? `aria-current="step"` : ""} class="${feito(i + 1) ? "feito" : ""}"><i>${i + 1}</i><span>${t}</span></a></li>`).join("")}</ol></nav>
    <section class="passo" aria-labelledby="paT"><h2 id="paT">${PASSOS[k - 1][0]}</h2><p class="dica">${PASSOS[k - 1][1]}</p><div id="paC"></div></section><div id="unS"></div>
    <div class="linha un-fim">${k > 1 ? `<a class="btn" href="#/unidade/${id}/${k - 1}">Voltar: ${PASSOS[k - 2][0]}</a>` : `<a class="btn" href="#/aprender">Todas as unidades</a>`}${k < 8 ? `<a class="btn pri" href="#/unidade/${id}/${k + 1}">Continuar: ${PASSOS[k][0]}</a>` : prox ? `<a class="btn pri" href="#/unidade/${prox.id}/1">Próxima unidade: ${prox.t}</a>` : `<a class="btn pri" href="#/aprender">Voltar ao mapa</a>`}</div></div>`;
  const at = $(".passos-n [aria-current]", el); if (at) at.parentElement.parentElement.scrollLeft = at.parentElement.offsetLeft - 60;
  const X = $("#paC"), placar = () => { const r = P.unidades[id]; $("#unX").innerHTML = `${estrelinhas(estrelas(r), " nesta unidade")}<b>${totalUnidade(r)} XP</b> nesta unidade`; }; placar();
  if (sab && (k === 1 || k === 8)) solta = convidado($("#unS"), sab, k === 1 ? "Quem abriu este caminho" : "Um lembrete de quem abriu este caminho", ctx);
  const masc = mascote($(".un-h", el), FALAS[k - 1], placar);
  ({
    1(){
      const d = U.d, pintar = () => { const h = reg().h; $("#paH").innerHTML = `<p class="q-p">${d.q}</p><div class="ops">${d.op.map((o, i) => `<button type="button" class="op" data-h="${i}" aria-pressed="${h === i}"><span>${o}</span></button>`).join("")}</div>${h !== undefined ? `<div class="estado neutro"><b>Hipótese guardada.</b> Estude a unidade e volte a ela no passo Refletir. Ainda não dizemos se está certa.</div>` : `<p class="dica">Escolha o que faz mais sentido para você agora. Não vale nota.</p>`}`;
        $$("[data-h]", el).forEach(b => b.onclick = () => { const i = +b.dataset.h; reg().h = i; salvar(); pintar(); $(`[data-h="${i}"]`, el).focus(); }); };
      X.innerHTML = `<p class="situacao">${d.x}</p><div id="paH"></div>`; pintar();
    },
    2(){ montarBlocos(X, U.e, C); },
    3(){ montarBlocos(X, [U.v && { b: "reps", l: U.v }, ...(U.v2 || [])], C); },
    4(){ montarBlocos(X, U.i, C); },
    5(){ montarBlocos(X, [...(U.x || []), U.desafio && { b: "constr", u: id, d: U.desafio }], C); },
    6(){ montarBlocos(X, [{ b: "cards", l: U.a }, ...(U.a2 || [])], C); },
    7(){
      const refazer = () => { X.innerHTML = `<p>${quest.length} questões curtas. A explicação aparece depois de cada resposta, e o resultado vai para o passo Refletir.</p>${quest.map(() => `<div class="questao"></div>`).join("")}<div id="paF"></div>`; const ja = {};
        $$(".questao", X).forEach((d, i) => pergunta(d, quest[i], C, ok => { ja[i] = ok ? 1 : 0; { const r = reg(), era = r.fim; r.q[i] = ja[i]; r.n = quest.length; salvar(); placar(); if (!era && resumoUnidade(r).feita) { r.fim = 1; confete(); masc.dizer("Unidade concluída! Veja as suas estrelas."); } }
          if (Object.keys(ja).length === quest.length) { const c = Object.values(ja).filter(Boolean).length; $("#paF").innerHTML = `<div class="estado ${c === quest.length ? "" : "neutro"}"><b>${c} de ${quest.length} certas.</b> ${c === quest.length ? "Você acertou todas." : "Releia as explicações das que errou. Dá para refazer quantas vezes quiser."}</div><button type="button" class="btn" data-ref>Refazer as questões</button>`; $("[data-ref]", X).onclick = () => { const r = reg(); r.mel = certasDe(r); if (resumoUnidade(r).feita) r.fim = 1; r.q = {}; salvar(); refazer(); scrollTo(0, 0); }; } }, i)); };
      refazer();
    },
    8(){
      const r = reg(), d = U.d, qs = Object.values(r.q), c = qs.filter(Boolean).length, errou = quest.filter((q, i) => r.q[i] === 0);
      X.innerHTML = `<div class="refl"><section class="painel estr-g">${estrelinhas(estrelas(r))}<div><h3>${estrelas(r).every(Boolean) ? "Três estrelas!" : "Suas estrelas"}</h3><ul><li>${estrelas(r)[0] ? "Feito" : "Falta"}: percorrer os oito passos</li><li>${estrelas(r)[1] ? "Feito" : "Falta"}: acertar 70% das questões</li><li>${estrelas(r)[2] ? "Feito" : "Falta"}: acertar todas e escrever a reflexão</li></ul></div></section><section class="painel"><h3>A pergunta do começo</h3><p><b>${d.q}</b></p>${r.h !== undefined ? `<p>Sua hipótese foi: “${d.op[r.h]}”</p>` : `<p>Você não guardou uma hipótese no passo Despertar. <a href="#/unidade/${id}/1">Escolher agora</a></p>`}<div class="estado"><b>O que se sabe:</b> ${d.r}</div></section>
        <section class="painel"><h3>Ideias principais</h3><ul>${U.k.map(x => `<li>${x}</li>`).join("")}</ul></section>
        <section class="painel"><h3>Seu resultado</h3>${qs.length ? `<p><b>${c} de ${r.n || quest.length}</b> questões certas.</p>${errou.length ? `<p>Vale rever: ${[...new Set(errou.map(q => q.rev || 2))].map(x => `<a href="#/unidade/${id}/${x}">${PASSOS[x - 1][0]}</a>`).join(", ")}.</p>` : ""}` : `<p>${certasDe(r) ? `Seu melhor resultado é ${certasDe(r)} de ${r.n}, e ele continua valendo.` : "Você ainda não respondeu às questões."} <a href="#/unidade/${id}/7">Ir para Avaliar</a></p>`}</section>
        <section class="painel"><h3>Com as suas palavras</h3><label class="campo">O que mudou no seu entendimento? O que ainda está confuso?<textarea id="paT2" rows="4" maxlength="600">${esc(r.t || "")}</textarea></label><p class="dica" id="paS" role="status">Fica salvo na sua conta. Não escreva dados pessoais.</p></section></div>`;
      let tm; $("#paT2").oninput = e => { clearTimeout(tm); tm = setTimeout(() => { reg().t = e.target.value.slice(0, 600); salvar(); placar(); $("#paS").textContent = "Texto salvo."; }, 600); };
    }
  })[k]();
  return { desmontar(){ solta(); masc.desmontar(); C.desmontar(); } };
}
