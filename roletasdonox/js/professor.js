/* Roletas do NOX · aba Professor: #/professor (guia de aula e o que está guardado), #/professor/roleta (criar uma roleta) e #/professor/prova (banco de questões).
   A roleta e a prova vão inteiras no link. O que precisa do servidor (sala ao vivo e turmas) fica em sala.js e turmas.js. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import * as O from "./nox/oficina.js";
import * as B from "./nox/banco.js";
import { ROLETAS, roletaSVG } from "./nox/roletas.js";
import { sinal, nomeDe } from "./nox/quimica.js";
import { escrito } from "./nox/extras.js";
import { UNIDADES } from "./conteudo.js";
import { corpo, onde as ondeDe, titulo as tituloDe, LETRA } from "./simulado.js";

const MAX_G = 12, link = h => location.origin + location.pathname + "#/" + h, comConta = () => !!(window.GEPTEC_AUTH && GEPTEC_AUTH.usuario), M_ = t => t[0].toUpperCase() + t.slice(1);
const daRoleta = R => R.setores.map(s => s.tipo);
let roda = { nome: "", setores: daRoleta(ROLETAS[3]), assuntos: ["jogo"], proprias: [] }, prova = { nome: "", ids: [] }, filtro = { temas: ["jogo"], valores: [1, 2, 3], n: 10 };

export function montar(el, ctx, [parte, codigo]){
  const P = ctx.progresso.dados, casa = ctx.casa, onde = (casa ? ["prova"] : ["roleta", "prova"]).includes(parte) ? parte : ""; let recado = "";
  if (codigo) try { if (onde === "roleta") roda = O.lerCodigo(codigo); else if (onde === "prova") { const L = B.lerProva(codigo); prova = { nome: L.nome, ids: L.questoes.map(x => x.id) }; } } catch (e) { recado = e.message; }
  const titulo = { "": ["Professor", casa ? casa.sub : "Crie roletas e provas para a sua turma e veja uma sugestão de aula."], roleta: ["Criar uma roleta", "Escolha as divisões e as perguntas. A turma joga pelo link."], prova: ["Banco de questões", `${B.BANCO.length} questões com resolução. Monte uma prova para a tela ou para o papel.`] }[onde];
  el.innerHTML = `<div class="cab"><h1>${titulo[0]}</h1><p>${titulo[1]}</p></div><nav class="cats" aria-label="Partes da aba Professor">${[["", "Guia de aula"], ["roleta", "Criar uma roleta"], ["prova", "Banco de questões"]].filter(([r]) => !casa || r !== "roleta").map(([r, t]) => `<a class="btn" href="#/professor${r && "/" + r}" ${r === onde ? 'aria-current="page"' : ""}>${t}</a>`).join("")}${casa ? '<a class="btn" href="#/simulado">Simulado</a><a class="btn" href="#/enem">Questões do ENEM</a>' : '<a class="btn" href="#/sala">Sala ao vivo</a><a class="btn" href="#/turmas">Turmas</a><a class="btn" href="#/manual">Manual</a>'}</nav>${recado ? `<p class="estado erro" role="alert">${esc(recado)}</p>` : ""}<div id="pf"></div>`;
  const C = $("#pf", el); return ({ "": guia, roleta: oficina, prova: banco }[onde](), { desmontar(){ document.body.classList.remove("imprime"); const f = $("#folha"); if (f) f.remove(); } });

  /* mostra o link e tenta copiar; o campo fica na tela para quem precisar copiar à mão */
  async function entregar(alvo, h, que){
    const u = link(h); alvo.hidden = false; alvo.innerHTML = `<label class="campo">Link ${que}<input readonly value="${esc(u)}"></label><p class="dica" role="status"></p>`; const i = $("input", alvo), p = $("p", alvo); i.onfocus = () => i.select();
    try { await navigator.clipboard.writeText(u); p.textContent = "Link copiado. Cole no grupo da turma."; } catch (e) { i.focus(); p.textContent = "Selecione o link acima e copie."; }
  }
  /* guarda o código na conta; o mesmo nome substitui o anterior */
  function guardar(lista, nome, cod, alvo){
    const k = P[lista].findIndex(c => c[0] === nome); if (k < 0 && P[lista].length >= MAX_G) { alvo.hidden = false; alvo.innerHTML = `<p class="estado erro" role="status">Já há ${MAX_G} guardadas. Apague uma no Guia de aula.</p>`; return; }
    if (k < 0) P[lista].push([nome, cod]); else P[lista][k] = [nome, cod]; ctx.progresso.salvar(); alvo.hidden = false;
    alvo.innerHTML = `<p class="estado ${comConta() ? "" : "aviso"}" role="status">${comConta() ? `“${nome}” está guardada na sua conta.` : "Você não entrou na conta: ela fica só até fechar esta página. Copie o link para não perder."}</p>`;
  }

  function guia(){
    const itens = (lista, r, abre, t, vazio) => `<section class="painel"><h2>${t}</h2>${P[lista].length ? `<ul class="of-g">${P[lista].map(([n, c], i) => `<li><b>${n}</b><span class="linha"><a class="btn peq" href="#/${abre}${c}">Abrir</a><a class="btn peq" href="#/professor/${r}/${c}">Editar</a><button type="button" class="btn peq" data-x="${lista}|${i}" aria-label="Apagar ${n}">Apagar</button></span></li>`).join("")}</ul>` : `<p>${vazio}</p>`}</section>`;
    const erros = `<section class="painel pf-s"><h2>Erros comuns, para conversar com a turma</h2><ul>${UNIDADES.map((u, i) => `<li>${u.erro} <a href="#/aprender/${i + 1}">Unidade ${i + 1}</a></li>`).join("")}</ul></section>`;
    if (casa) C.innerHTML = `${itens("provas", "prova", "simulado/", "Suas provas", "Nenhuma prova guardada ainda.")}<section class="painel pf-s"><h2>Sugestão de aula</h2><p>É uma ideia da plataforma, para adaptar à sua turma e ao seu tempo.</p><ol class="pf-p">${casa.aula.map(x => `<li>${x}</li>`).join("")}</ol></section>${erros}<section class="painel pf-s"><h2>O que chega até você</h2><p>Nada: a prova vai inteira no link, e nenhuma resposta é enviada. A partida em grupos também não pede nomes.</p><p>Para acompanhar a turma pela internet, use a <a href="#/sala">sala ao vivo</a> e as <a href="#/turmas">turmas</a>.</p></section>`;
    else C.innerHTML = `<div class="pf-2">${itens("minhas", "roleta", "jogar/t.", "Suas roletas", "Nenhuma roleta guardada ainda.")}${itens("provas", "prova", "simulado/", "Suas provas", "Nenhuma prova guardada ainda.")}</div>
      <section class="painel pf-s"><h2>Sugestão de aula</h2><p>É uma ideia da plataforma, para adaptar à sua turma e ao seu tempo.</p><ol class="pf-p">
        <li><b>Levante as ideias.</b> Abra <a href="#/cotidiano">Onde está o NOX?</a> no projetor e pergunte, antes de tocar na resposta: quem perde elétrons aqui?</li>
        <li><b>Organize o conceito.</b> Use as <a href="#/aprender">unidades 2 e 3</a> e resolva uma fórmula no quadro. A <a href="#/calcular">calculadora</a> mostra a conta para conferir.</li>
        <li><b>Jogue.</b> Forme grupos em <a href="#/jogar">Jogar</a>, em uma tela só, ou abra uma <a href="#/sala">sala ao vivo</a>, com cada pessoa no seu aparelho. Peça que o grupo explique a conta antes de concluir.</li>
        <li><b>Converse sobre os erros.</b> Na sala ao vivo, use “Mostrar as respostas e conversar” antes do gabarito. Na partida, a tela final traz “Para rever”: escolha uma carta e refaça com a turma.</li>
        <li><b>Verifique.</b> Passe uma prova curta do <a href="#/professor/prova">banco de questões</a>, na tela ou no papel, e volte ao que mais errarem. Ele tem também <a href="#/enem">questões do ENEM</a>.</li>
        <li><b>Registre.</b> Peça que cada estudante escreva no <a href="#/diario">diário de bordo</a> um erro e como corrigiu. O diário é só da pessoa: quem quiser mostrar imprime.</li></ol></section>
      ${erros}
      <section class="painel pf-s"><h2>O que chega até você</h2><p><b>Pelo link da roleta ou da prova:</b> nada. Elas vão inteiras no link, e nenhuma resposta é enviada.</p><p><b>Na <a href="#/sala">sala ao vivo</a>:</b> o nome de quem entrou, as respostas e o baú, só das salas que você abriu. Dá para baixar uma planilha e apagar a sala.</p><p><b>Na <a href="#/turmas">turma</a>:</b> o nome e contagens do progresso de quem entrou com o seu código.</p></section>`;
    $$("[data-x]", C).forEach(b => b.onclick = () => { const [l, i] = b.dataset.x.split("|"); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "Apagar mesmo?"; b.setAttribute("aria-label", `Confirmar: apagar ${P[l][+i][0]}`); return; } P[l].splice(+i, 1); ctx.progresso.salvar(); guia(); $("#pf h2").setAttribute("tabindex", "-1"); $("#pf h2").focus(); });
  }

  function oficina(){
    C.innerHTML = `<div class="of"><section class="painel of-e"><label class="campo">Nome da roleta<input id="ofN" maxlength="40" autocomplete="off" placeholder="Ex.: Revisão do 2º ano" value="${esc(roda.nome)}"></label>
      <h2>Divisões</h2><p class="linha of-m"><span>Começar com a</span>${Object.values(ROLETAS).map(R => `<button type="button" class="btn peq" data-m="${R.id}">Roleta ${R.id}</button>`).join("")}</p><ol class="of-d" id="ofD"></ol><p class="linha"><button type="button" class="btn peq" id="ofMais">Pôr mais uma divisão</button></p>
      <h2>Perguntas</h2><fieldset class="lab-f"><legend>Assuntos</legend><div class="of-as">${O.ASSUNTOS.map(([id, t]) => `<label class="tg"><input type="checkbox" name="as" value="${id}" ${roda.assuntos.includes(id) ? "checked" : ""}> ${t}</label>`).join("")}</div></fieldset>
      <fieldset class="lab-f"><legend>Suas fórmulas (se quiser)</legend><p class="dica">Escreva a fórmula, e o programa calcula o NOX pelas regras. Se as regras não bastarem, ele avisa e não aceita.</p><div class="of-n"><label class="campo">Fórmula<input id="ofF" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="Ex.: K2Cr2O7"></label><label class="campo">Carga<select id="ofQ">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(q => `<option value="${q}" ${q ? "" : "selected"}>${q ? sinal(q) : "neutra"}</option>`).join("")}</select></label><button type="button" class="btn" id="ofC">Calcular</button></div><div id="ofR" role="status"></div><ul class="of-g" id="ofP"></ul></fieldset></section>
      <section class="of-v"><div id="ofV"></div><p id="ofT" class="of-t"></p><div id="ofE" role="status"></div><p class="linha"><button type="button" class="btn pri gr" id="ofJ">Jogar com ela</button><button type="button" class="btn" id="ofL">Copiar o link</button><button type="button" class="btn" id="ofG">Guardar</button></p><div class="painel of-l" id="ofO" hidden></div></section></div>`;
    const ver = () => {
      const E = O.problemas(roda), n = roda.setores.length, q = roda.setores.filter(t => O.TIPOS.find(x => x[0] === t)[3]).length, L = O.montesDe(roda), T = L.verde.length + L.azul.length + L.roxo.length;
      $("#ofV").innerHTML = roletaSVG({ setores: roda.setores.map(t => ({ tipo: t, cor: O.corDe(t) })) }, { attrs: `role="img" aria-label="Roda com ${n} divisões"` });
      $("#ofT").textContent = `${n} divisões, com a mesma chance cada uma. ${q === 1 ? "Uma tem" : `${q} têm`} pergunta. ${T} ${T === 1 ? "pergunta" : "perguntas"} no monte.`;
      $("#ofE").innerHTML = E.length ? `<ul class="estado aviso of-x">${E.map(t => `<li>${t}</li>`).join("")}</ul>` : ""; ["ofJ", "ofL", "ofG"].forEach(i => { $("#" + i).disabled = !!E.length; }); $("#ofO").hidden = true;
    };
    const divs = foco => {
      const n = roda.setores.length; $("#ofD").innerHTML = roda.setores.map((t, i) => `<li><i style="background:${O.corDe(t)}" aria-hidden="true"></i><select data-d="${i}" aria-label="Divisão ${i + 1}">${O.TIPOS.map(([k, , nome]) => `<option value="${k}" ${k === t ? "selected" : ""}>${nome}</option>`).join("")}</select><button type="button" class="btn peq" data-t="${i}" aria-label="Tirar a divisão ${i + 1}" ${n <= O.MIN ? "disabled" : ""}>Tirar</button></li>`).join(""); $("#ofMais").disabled = n >= O.MAX;
      $$("[data-d]", C).forEach(s => s.onchange = () => { roda.setores[+s.dataset.d] = s.value; s.previousElementSibling.style.background = O.corDe(s.value); ver(); });
      $$("[data-t]", C).forEach(b => b.onclick = () => { roda.setores.splice(+b.dataset.t, 1); divs(Math.min(+b.dataset.t, roda.setores.length - 1)); }); ver(); if (foco !== undefined) $(`[data-d="${foco}"]`, C).focus();
    };
    const proprias = () => { $("#ofP").innerHTML = roda.proprias.map((p, i) => { const c = O.cartaPropria(p); return `<li><span><b>${c.corpo}</b> ${M_(nomeDe(p.el))}: ${sinal(c.certa)}, vale ${p.v}x</span><button type="button" class="btn peq" data-r="${i}" aria-label="Tirar ${p.f}">Tirar</button></li>`; }).join(""); $$("[data-r]", C).forEach(b => b.onclick = () => { roda.proprias.splice(+b.dataset.r, 1); proprias(); ver(); $("#ofF").focus(); }); };
    $("#ofN").oninput = e => { roda.nome = e.target.value; ver(); }; $$("[data-m]", C).forEach(b => b.onclick = () => { roda.setores = daRoleta(ROLETAS[b.dataset.m]); divs(); }); $("#ofMais").onclick = () => { roda.setores.push("verde"); divs(roda.setores.length - 1); };
    $$("[name=as]", C).forEach(x => x.onchange = () => { roda.assuntos = $$("[name=as]:checked", C).map(y => y.value); ver(); });
    const calcula = () => {
      const f = $("#ofF").value.replace(/\s/g, ""), q = +$("#ofQ").value, R = $("#ofR"), erro = t => { R.innerHTML = `<p class="estado erro">${esc(t)}</p>`; }; let E; try { E = O.elementosDe(f, q); } catch (e) { return erro(e.message); } const S = E.filter(x => x.serve);
      if (!S.length) return erro("Nesta fórmula, o NOX dá fração. O jogo só tem botões com números inteiros.");
      R.innerHTML = `<p>Em ${escrito(f, q)}: ${E.map(x => `${nomeDe(x.el)} ${sinal(x.v)}`).join(", ")}.</p><div class="of-n"><label class="campo">Perguntar sobre<select id="ofX">${S.map(x => `<option value="${x.el}">${M_(nomeDe(x.el))} (${sinal(x.v)})</option>`).join("")}</select></label><label class="campo">Vale<select id="ofW"><option>1</option><option>2</option><option selected>3</option></select></label><button type="button" class="btn" id="ofI">Incluir</button></div>`;
      $("#ofI").onclick = () => { const p = { f, q, el: $("#ofX").value, v: +$("#ofW").value }; let c; try { c = O.cartaPropria(p); } catch (e) { return erro(e.message); } if (roda.proprias.length >= O.MAX_PROPRIAS) return erro(`Cabem até ${O.MAX_PROPRIAS} fórmulas.`); if (roda.proprias.some(x => O.cartaPropria(x).id === c.id)) return erro("Esta pergunta já está na lista."); roda.proprias.push(p); proprias(); ver(); $("#ofF").value = ""; R.innerHTML = `<p>${c.texto} entrou na roleta.</p>`; $("#ofF").focus(); };
    };
    $("#ofC").onclick = calcula; $("#ofF").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); calcula(); } }; $("#ofF").oninput = $("#ofQ").onchange = () => { $("#ofR").innerHTML = ""; };
    const cod = () => O.codigoDe(roda); $("#ofJ").onclick = () => { location.hash = "#/jogar/t." + cod(); }; $("#ofL").onclick = () => entregar($("#ofO"), "jogar/t." + cod(), "da roleta"); $("#ofG").onclick = () => guardar("minhas", O.limpo(roda.nome), cod(), $("#ofO"));
    divs(); proprias();
  }

  function banco(){
    let mostra = 12;
    C.innerHTML = `<div class="bq"><section class="painel"><fieldset class="lab-f"><legend>Assuntos</legend><div class="of-as">${B.TEMAS.map(([id, t]) => `<label class="tg"><input type="checkbox" name="bt" value="${id}" ${filtro.temas.includes(id) ? "checked" : ""}> <span>${t} <small>(${B.filtrar([id]).length})</small></span></label>`).join("")}</div></fieldset>
      <fieldset class="lab-f"><legend>Dificuldade</legend><div class="linha">${[[1, "Simples"], [2, "Média"], [3, "Maior"]].map(([v, t]) => `<label class="tg"><input type="checkbox" name="bv" value="${v}" ${filtro.valores.includes(v) ? "checked" : ""}> ${t}</label>`).join("")}</div></fieldset>
      <div class="of-n"><label class="campo">Sortear<select id="bqN">${[1, 5, 10, 15, 20].map(n => `<option value="${n}" ${n === filtro.n ? "selected" : ""}>${n === 1 ? "1 questão" : n + " questões"}</option>`).join("")}</select></label><button type="button" class="btn" id="bqS">Pôr na prova</button></div><p id="bqM" role="status" class="dica"></p>
      <h2 id="bqT"></h2><ul class="bq-l" id="bqL"></ul><p class="linha"><button type="button" class="btn" id="bqX">Mostrar mais</button></p></section>
      <section class="painel bq-p"><h2 id="bqH" tabindex="-1"></h2><label class="campo">Nome da prova<input id="bqNo" maxlength="60" autocomplete="off" placeholder="Ex.: NOX, 2º ano B" value="${esc(prova.nome)}"></label><ol class="bq-o" id="bqO"></ol>
      <div id="bqA"><p class="linha"><button type="button" class="btn pri" id="bqI">Imprimir a prova</button><button type="button" class="btn" id="bqG">Imprimir o gabarito</button></p><p class="linha"><button type="button" class="btn" id="bqK">Copiar o link</button><button type="button" class="btn" id="bqU">Guardar</button><a class="btn" id="bqV" href="#/simulado">Ver na tela</a></p><div class="of-l" id="bqR" hidden></div><p class="linha"><button type="button" class="btn peq" id="bqZ">Esvaziar a prova</button></p></div></section></div>`;
    const cod = () => B.codigoProva(prova.nome || "Prova", prova.ids), curto = x => x.curto || `${x.q}${x.corpo ? ` <b>${x.corpo}</b>` : ""}`, diz = t => { $("#bqM").textContent = t; };
    const pinta = () => {
      const L = B.filtrar(filtro.temas, filtro.valores), n = prova.ids.length; $("#bqT").textContent = L.length === 1 ? "1 questão" : `${L.length} questões`; $("#bqX").hidden = L.length <= mostra;
      $("#bqL").innerHTML = L.slice(0, mostra).map(x => { const on = prova.ids.includes(x.id); return `<li><details data-id="${x.id}"><summary>${curto(x)}</summary>${x.texto ? corpo(x) : ondeDe(x)}<ol type="a">${x.A.map((a, j) => `<li>${j === x.certa ? `<b>${a} ✓</b>` : a}</li>`).join("")}</ol><p>${x.passos.join(" ")}</p></details><button type="button" class="btn peq" data-p="${x.id}" aria-pressed="${on}">${on ? "Tirar" : "Pôr na prova"}</button></li>`; }).join("") || "<li>Escolha pelo menos um assunto e uma dificuldade.</li>";
      $$("[data-p]", C).forEach(b => b.onclick = () => { const i = prova.ids.indexOf(b.dataset.p); if (i < 0 && prova.ids.length >= B.MAXQ) return diz(`A prova tem o máximo de ${B.MAXQ} questões.`); i < 0 ? prova.ids.push(b.dataset.p) : prova.ids.splice(i, 1); const on = i < 0; b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Tirar" : "Pôr na prova"; daProva(); }); daProva();
      function daProva(){ const n = prova.ids.length; $("#bqH").textContent = n ? `Sua prova: ${n} ${n === 1 ? "questão" : "questões"}` : "Sua prova está vazia"; $("#bqA").hidden = !n; $("#bqR").hidden = true; $("#bqV").href = "#/simulado/" + cod();
        $("#bqO").innerHTML = prova.ids.map((id, i) => `<li><span>${curto(B.porId.get(id))}</span><span class="linha"><button type="button" class="btn peq" data-tr="${i}" aria-label="Trocar a questão ${i + 1}">Trocar</button><button type="button" class="btn peq" data-ti="${i}" aria-label="Tirar a questão ${i + 1}">Tirar</button></span></li>`).join("");
        $$("[data-ti]", C).forEach(b => b.onclick = () => { prova.ids.splice(+b.dataset.ti, 1); pinta(); $("#bqH").focus({ preventScroll: true }); });
        $$("[data-tr]", C).forEach(b => b.onclick = () => { const i = +b.dataset.tr, x = B.porId.get(prova.ids[i]), [nova] = B.sortearProva([x.tema], [x.mult], 1, prova.ids); if (!nova) return diz("Não há outra questão deste assunto e desta dificuldade."); prova.ids[i] = nova; pinta(); $(`[data-tr="${i}"]`, C).focus({ preventScroll: true }); }); }
    };
    const lidos = () => { filtro.temas = $$("[name=bt]:checked", C).map(x => x.value); filtro.valores = $$("[name=bv]:checked", C).map(x => +x.value); mostra = 12; diz(""); pinta(); }; $$("[name=bt],[name=bv]", C).forEach(x => x.onchange = lidos);
    $("#bqX").onclick = () => { const a = mostra; mostra += 24; pinta(); $$("#bqL summary", C)[a].focus(); }; $("#bqN").onchange = e => { filtro.n = +e.target.value; };
    $("#bqS").onclick = () => { const cabem = B.MAXQ - prova.ids.length, S = B.sortearProva(filtro.temas, filtro.valores, Math.min(filtro.n, cabem), prova.ids); prova.ids.push(...S); pinta(); diz(!S.length ? cabem ? "Não há mais questões com esses filtros." : `A prova tem o máximo de ${B.MAXQ} questões.` : `${S.length === 1 ? "Entrou 1 questão" : `Entraram ${S.length} questões`} na prova${S.length < filtro.n ? ", o que havia ou cabia" : ""}.`); };
    $("#bqNo").oninput = e => { prova.nome = O.limpo(e.target.value, 60); $("#bqV").href = "#/simulado/" + cod(); $("#bqR").hidden = true; }; $("#bqZ").onclick = () => { prova.ids = []; pinta(); $("#bqH").focus(); };
    $("#bqK").onclick = () => entregar($("#bqR"), "simulado/" + cod(), "da prova"); $("#bqU").onclick = () => guardar("provas", prova.nome || "Prova", cod(), $("#bqR")); $("#bqI").onclick = () => imprimir(false); $("#bqG").onclick = () => imprimir(true); pinta();
  }

  /* a folha fica fora da página e só aparece no papel */
  async function imprimir(gabarito){
    const Q = prova.ids.map(i => B.porId.get(i)), f = document.createElement("div"); f.id = "folha"; const velha = $("#folha"); if (velha) velha.remove();
    f.innerHTML = `<h1>${prova.nome || "Prova"}${gabarito ? ": gabarito" : ""}</h1>${gabarito ? `<p class="fo-r">${Q.map((x, i) => `<span>${i + 1}. <b>${LETRA[x.certa]}</b></span>`).join("")}</p>` : `<p class="fo-l"><span>Escola:</span><span>Turma:</span></p><p class="fo-l"><span>Nome:</span><span>Data:</span></p>`}
      <ol>${Q.map(x => `<li${x.texto ? ' class="fo-e"' : ""}><p>${tituloDe(x)}</p>${corpo(x)}${x.onde && !x.texto ? `<p class="fo-o">${x.onde}</p>` : ""}${gabarito ? `<p>Resposta: <b>${LETRA[x.certa]}) ${x.A[x.certa]}</b></p><p>${x.passos.join(" ")}</p>` : `<ol class="fo-a" type="a">${x.A.map(a => `<li>${a}</li>`).join("")}</ol>`}</li>`).join("")}</ol><p class="fo-p">${document.title.split(" · ").pop()} · GEPTEC, IFAL Campus Batalha</p>`;
    document.body.append(f); await Promise.all($$("img", f).map(i => i.decode().catch(() => {}))); if (!f.isConnected) return; document.body.classList.add("imprime"); // espera as figuras, para não saírem em branco
    addEventListener("afterprint", () => { document.body.classList.remove("imprime"); f.remove(); }, { once: true }); window.print();
  }
}
