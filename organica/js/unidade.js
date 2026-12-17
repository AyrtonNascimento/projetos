/* Unidade de estudo em oito passos. #/unidade/<id>/<passo 1 a 8> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { UNIDADES, MODULOS, carregarUnidade, daTrilha, resumoUnidade } from "./conteudo/indice.js";
import { novoC, montarBlocos, pergunta } from "./blocos.js";
import { daUnidade } from "./conteudo/cientistas.js";
import { cartao, ligarCartoes } from "./retrato.js";
import { estrelinhas } from "./aprender.js";
import { estrelas, totalUnidade, certasDe } from "./xp.js";
import { suporta3D } from "./molecula.js";
import { confete } from "./festa.js";

export const PASSOS = [["Despertar", "Uma situação para pensar antes de estudar"], ["Explorar", "Conceitos, estrutura e nomes"], ["Visualizar", "A mesma molécula em várias representações"], ["Investigar", "Propriedades, previsões e dados"], ["Experimentar", "Mão na massa"], ["Aplicar", "Onde isso aparece"], ["Avaliar", "Confira o que aprendeu"], ["Refletir", "O que mudou no seu entendimento"]];
/* falas do mascote */
const FALAS = ["Aqui vale o palpite. Ninguém perde ponto por errar.", "Vamos por partes: primeiro o grupo, depois o nome.", "A mesma molécula, vários desenhos. Gire a 3D!", "Antes de ver os dados, arrisque uma previsão.", "Mãos à obra. Eu faço quatro ligações, lembra?", "Olhe em volta: isso está na cozinha, no posto, na farmácia.", "Leia com calma. Não há tempo correndo.", "Escrever com as suas palavras ajuda a fixar."];
const BOAS = ["Isso! Ligação firme.", "Certo! Está pegando o jeito.", "Boa leitura da estrutura!"], QUASE = ["Quase. A explicação mostra o caminho.", "Essa engana muita gente. Leia o porquê.", "Tudo bem errar aqui. Siga em frente."];

export async function montar(el, ctx, [id, n]){
  const info = UNIDADES.find(u => u.id === id);
  if (!info) { el.innerHTML = `<p class="vazio">Esta unidade não existe. <a href="#/aprender">Ver todas as unidades</a></p>`; return; }
  await ctx.estruturas(); const U = await carregarUnidade(id), P = ctx.progresso.dados, nivel = P.trilha, mod = MODULOS.find(m => m.id === info.mod);
  const reg = () => P.unidades[id] || (P.unidades[id] = { p: [], a: [], q: {} }), R = P.unidades[id] || { p: [], a: [], q: {} };
  const k = Math.min(8, Math.max(1, parseInt(n, 10) || (R.p.length && R.p.length < 8 ? [1, 2, 3, 4, 5, 6, 7, 8].find(x => !R.p.includes(x)) : 1))), salvar = () => ctx.progresso.salvar();
  const C = novoC(ctx, nivel, ch => { const r = reg(); if (!r.a.includes(ch)) { r.a.push(ch); salvar(); } });
  document.title = `${info.t}: ${PASSOS[k - 1][0]} · OrganiLab 3D`;
  if (!reg().p.includes(k)) { reg().p.push(k); salvar(); }

  const quest = U.q.filter(q => !q.n || q.n === nivel), feito = i => reg().p.includes(i);
  const vizinhas = daTrilha(nivel), pos = vizinhas.findIndex(u => u.id === id), prox = vizinhas[pos + 1];
  const tem3D = suporta3D(), sab = daUnidade(id); let palco = null, solta = () => {}, vivo = true;
  el.innerHTML = `<div class="un unj cat-${mod.cat}"><div class="un-h"><div><p class="un-mod"><a href="#/aprender">Mundo ${mod.n}: ${mod.t}</a></p><h1>${info.t}</h1><p class="un-xp" id="unX"></p></div><div class="tetra"><p class="balao" id="unB" role="status">${FALAS[k - 1]}</p><div class="tetra-c" id="unT">${tem3D ? "" : `<svg viewBox="0 0 80 80" aria-hidden="true"><g stroke="#aab6be" stroke-width="6"><path d="M40 40 12 24M40 40 68 24M40 40 24 70M40 40 56 70"/></g><g fill="#f2f5f7"><circle cx="12" cy="24" r="9"/><circle cx="68" cy="24" r="9"/><circle cx="24" cy="70" r="9"/><circle cx="56" cy="70" r="9"/></g><circle cx="40" cy="40" r="22" fill="#56636d"/><circle cx="33" cy="36" r="4" fill="#fff"/><circle cx="47" cy="36" r="4" fill="#fff"/><path d="M33 46q7 7 14 0" stroke="#fff" stroke-width="3" fill="none"/></svg>`}</div></div></div>
    <nav class="passos-n" aria-label="Passos da unidade"><ol>${PASSOS.map(([t], i) => `<li><a href="#/unidade/${id}/${i + 1}" ${i + 1 === k ? `aria-current="step"` : ""} class="${feito(i + 1) ? "feito" : ""}"><i>${i + 1}</i><span>${t}</span></a></li>`).join("")}</ol></nav>
    <section class="passo" aria-labelledby="paT"><h2 id="paT">${PASSOS[k - 1][0]}</h2><p class="dica">${PASSOS[k - 1][1]}</p><div id="paC"></div></section><div id="unS"></div>
    <div class="linha un-fim">${k > 1 ? `<a class="btn" href="#/unidade/${id}/${k - 1}">Voltar: ${PASSOS[k - 2][0]}</a>` : `<a class="btn" href="#/aprender">Todas as unidades</a>`}${k < 8 ? `<a class="btn pri" href="#/unidade/${id}/${k + 1}">Continuar: ${PASSOS[k][0]}</a>` : prox ? `<a class="btn pri" href="#/unidade/${prox.id}/1">Próxima unidade: ${prox.t}</a>` : `<a class="btn pri" href="#/aprender">Voltar ao mapa</a>`}</div></div>`;
  const at = $(".passos-n [aria-current]", el); if (at) at.parentElement.parentElement.scrollLeft = at.parentElement.offsetLeft - 60;
  const X = $("#paC"), placar = () => { const r = P.unidades[id]; $("#unX").innerHTML = `${estrelinhas(estrelas(r), " nesta unidade")}<b>${totalUnidade(r)} XP</b> nesta unidade`; }; placar();
  if (sab && (k === 1 || k === 8)) { $("#unS").innerHTML = cartao(sab, k === 1 ? "Quem abriu este caminho" : "Um lembrete de quem abriu este caminho"); solta = ligarCartoes($("#unS"), c => { if (!P.sab.includes(c)) { P.sab.push(c); salvar(); } }); }
  const sorteia = l => l[Math.floor(Math.random() * l.length)], aoResp = e => { $("#unB").textContent = sorteia(e.detail ? BOAS : QUASE); if (palco) palco.reagir(e.detail ? "certa" : "errada"); }, aoXp = () => { placar(); if (palco && !palco.acao) palco.reagir("acena"); };
  document.addEventListener("qo:resposta", aoResp); document.addEventListener("qo:xp", aoXp);
  if (tem3D) import("./palco3d.js").then(m => { if (!vivo || !$("#unT")) return; palco = new m.Palco($("#unT"), { so: true, rotulo: "Tetra, o mascote: uma molécula de metano com olhos, braços e pernas" }); palco.reagir("acena"); }).catch(e => console.error(e));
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
        $$(".questao", X).forEach((d, i) => pergunta(d, quest[i], C, ok => { ja[i] = ok ? 1 : 0; { const r = reg(), era = r.fim; r.q[i] = ja[i]; r.n = quest.length; salvar(); placar(); if (!era && resumoUnidade(r).feita) { r.fim = 1; confete(); $("#unB").textContent = "Unidade concluída! Veja as suas estrelas."; } }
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
  return { desmontar(){ vivo = false; solta(); document.removeEventListener("qo:resposta", aoResp); document.removeEventListener("qo:xp", aoXp); if (palco) palco.destruir(); C.desmontar(); } };
}
