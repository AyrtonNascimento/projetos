/* Roletas do NOX · simulado: #/simulado escolhe os assuntos; #/simulado/CODIGO mostra as questões, corrige e aponta o que rever. Sem cronômetro. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { TEMAS, filtrar, sortearProva, codigoProva, lerProva, corrigir } from "./nox/banco.js";
import { botaoNota, ligarNotas } from "./diario.js";
import { confete, tocar } from "./festa.js";

const RESP = new Map(); // respostas de cada prova, na memória: dá para abrir a tabela e voltar
export const LETRA = "abcdefgh";
/* nas questões do ENEM o texto vem antes da pergunta, e o título é a prova de onde ela veio */
export const titulo = x => x.texto ? x.onde : x.q, onde = x => x.onde && !x.texto ? `<p class="dica">${x.onde}</p>` : "";
export const enunciado = (x, i) => `${i + 1}. ${titulo(x)}`;
export const corpo = x => x.texto ? `<div class="en-t">${x.texto}<p class="en-q">${x.q}</p></div>` : x.corpo ? `<p class="sm-c" aria-hidden="true">${x.corpo}</p><span class="sr">${x.fala}.</span>` : "";

export function montar(el, ctx, [codigo]){
  const P = ctx.progresso.dados; let L = null, falha = "";
  if (codigo) try { L = lerProva(codigo); } catch (e) { falha = e.message; }
  if (!L) return escolher();
  const R = RESP.get(codigo) || new Map(); RESP.set(codigo, R); fazer(); return null;

  function escolher(){
    el.innerHTML = `<div class="cab"><h1>Simulado</h1><p>Escolha os assuntos e responda no seu ritmo. No fim, você vê a resolução e o que vale a pena rever.</p></div>${falha ? `<p class="estado erro" role="alert"><b>${esc(falha)}</b> Peça o link de novo a quem o enviou, ou monte um simulado aqui.</p>` : ""}
      <form class="painel sm-f" id="smF"><fieldset class="lab-f"><legend>Assuntos</legend><div class="of-as">${TEMAS.map(([id, t], i) => `<label class="tg"><input type="checkbox" name="t" value="${id}" ${i < 3 ? "checked" : ""}> <span>${t} <small>(${filtrar([id]).length})</small></span></label>`).join("")}</div></fieldset>
      <div class="pj-op"><label class="campo">Número de questões<select name="n">${[5, 10, 15, 20].map(n => `<option ${n === 10 ? "selected" : ""}>${n}</option>`).join("")}</select></label></div><p class="estado erro" id="smE" role="alert" hidden></p><p class="linha"><button class="btn pri gr">Começar o simulado</button></p></form>`;
    $("#smF").onsubmit = e => { e.preventDefault(); const T = $$("[name=t]:checked", el).map(x => x.value), er = $("#smE"); er.hidden = !!T.length; er.textContent = "Escolha pelo menos um assunto."; if (T.length) location.hash = `#/simulado/${codigoProva("Simulado", sortearProva(T, [1, 2, 3], +e.target.n.value))}`; };
    return null;
  }
  function fazer(){
    const Q = L.questoes; el.innerHTML = `<div class="cab"><h1>${L.nome}</h1><p>${Q.length === 1 ? "Uma questão" : `${Q.length} questões`}, sem tempo marcado. Você pode mudar as respostas até entregar.</p></div>${L.sumiram ? `<p class="estado aviso">${L.sumiram === 1 ? "Uma questão deste link não existe" : `${L.sumiram} questões deste link não existem`} mais no banco e não aparece${L.sumiram === 1 ? "" : "m"} aqui.</p>` : ""}
      <form id="smP" class="sm" novalidate>${Q.map((x, i) => `<fieldset class="painel sm-q" id="sq${i}"><legend>${enunciado(x, i)}</legend>${corpo(x)}${onde(x)}<div class="sm-o">${x.A.map((a, j) => `<label><input type="radio" name="q${i}" value="${j}" ${R.get(x.id) === j ? "checked" : ""}><b>${LETRA[j]})</b> <span>${a}</span></label>`).join("")}</div></fieldset>`).join("")}
      <p class="estado aviso" id="smA" role="alert" hidden></p><p class="linha"><button class="btn pri gr" id="smB">Entregar</button><a class="btn" href="#/tabela">Tabela do NOX</a><span id="smN" class="sm-n"></span></p></form>`;
    const F = $("#smP"), conta = () => { $("#smN").textContent = `${R.size} de ${Q.length} respondidas`; }; let avisou = false; conta();
    F.onchange = e => { R.set(Q[+e.target.name.slice(1)].id, +e.target.value); conta(); };
    F.onsubmit = e => { e.preventDefault(); const f = Q.map((x, i) => R.has(x.id) ? 0 : i + 1).filter(Boolean);
      if (f.length && !avisou) { avisou = true; const a = $("#smA"); a.hidden = false; a.innerHTML = `<b>${f.length === 1 ? "Falta a questão" : "Faltam as questões"} ${f.join(", ")}.</b> Responda, ou toque de novo para entregar assim.`; $("#smB").textContent = "Entregar assim mesmo"; return; }
      resultado(); };
  }
  function resultado(){
    const Q = L.questoes, X = corrigir(Q, R), rever = X.temas.filter(t => t.c < t.n);
    P.simulados++; Q.forEach(x => { if (x.tema === "enem" && R.get(x.id) === x.certa && !P.enem.includes(x.id)) P.enem.push(x.id); }); ctx.progresso.salvar();
    el.innerHTML = `<div class="cab"><h1>${L.nome}</h1><p>Resultado e resolução.</p></div><section class="painel" id="smR" tabindex="-1"><h2>Você acertou ${X.certas} de ${X.total}</h2>
      <div class="tab-x" tabindex="0" role="region" aria-label="Acertos por assunto"><table class="tab"><thead><tr><th scope="col">Assunto</th><th scope="col">Acertos</th><th scope="col">Estudar</th></tr></thead><tbody>${X.temas.map(t => `<tr><th scope="row">${t.nome}</th><td>${t.c} de ${t.n}</td><td>${t.c < t.n ? `<a href="#/${t.rota}">Rever o assunto</a>` : "Em dia"}</td></tr>`).join("")}</tbody></table></div>
      <p class="dica">${rever.length ? "Leia a resolução das questões que errou antes de tentar outra vez." : "Todas certas. Que tal outro assunto?"} O resultado fica só nesta tela: ele não é enviado ao professor.</p><p class="linha"><button type="button" class="btn pri" id="smD">Fazer de novo</button><a class="btn" href="#/simulado">Outro simulado</a><a class="btn" href="#/jogar">Praticar na roleta</a></p></section>
      <ol class="sm sm-g">${Q.map((x, i) => { const r = R.get(x.id), ok = r === x.certa; return `<li class="painel sm-q"><p class="sm-t ${ok ? "certo" : "errado"}">${ok ? "Certa" : r === undefined ? "Sem resposta" : "Errada"}</p><h3>${enunciado(x, i)}</h3>${corpo(x)}${onde(x)}<p>${ok || r === undefined ? "" : `Você marcou ${LETRA[r]}) ${x.A[r]}. `}Resposta: <b>${LETRA[x.certa]}) ${x.A[x.certa]}</b></p><ul class="passos">${x.passos.map(p => `<li>${p}</li>`).join("")}</ul>${ok ? "" : `<p class="linha">${botaoNota(x.id)}</p>`}</li>`; }).join("")}</ol>`;
    ligarNotas(el, ctx); $("#smD").onclick = () => { R.clear(); fazer(); scrollTo(0, 0); $("#sq0 input").focus({ preventScroll: true }); }; $("#smR").focus({ preventScroll: true }); scrollTo(0, 0); tocar("fim"); if (X.certas === X.total) confete(40); if (ctx.mago) ctx.mago.dizer(X.certas === X.total ? "Tudo certo! A conta fechou em todas." : "Os erros mostram por onde continuar. Vamos rever?");
  }
}
