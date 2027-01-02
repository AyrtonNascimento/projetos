/* Ludo das Ligações Químicas · Desafios com o banco de questões.
   Treinamento: dicas, tentar de novo, explicação, sem placar. Desafio científico: uma tentativa por questão, placar no fim
   e 60 XP na primeira vez que se acerta 70% de um desafio de 10 ou mais questões de um tema e nível.
   Cooperativo: 2 a 6 pessoas no mesmo aparelho; a cada questão uma pessoa lê e conduz, a equipe decide junto e pode pedir a dica.
   A equipe vence com 70% de 5 ou mais questões; a primeira vitória de cada tema e nível vale 30 XP (atividade cooperativa).
   As questões vistas há pouco ficam para o fim da fila, para não repetir.
   Avaliação (#/desafio/aval/<ref>, passada pelo professor em Turmas): as mesmas questões para toda a turma, uma tentativa, sem dica, tempo opcional
   (multiplicado pelo ajuste "mais tempo" do ♿). Vale a primeira vez: sair no meio conta o que já foi respondido. */
import { $, esc, guardado, guardar, confete, tocar } from "./util.js";
import { QUESTOES } from "./conteudo/questoes.js";
import { TEMAS } from "./cartas.js";
import { mostrarQuestao } from "./questao.js";
import { NIVEIS, META, escolher, filtrar } from "./conteudo/regras-questoes.js";
import { minhas } from "./banco.js";
import { lerAval, questoesAval, notaAval } from "./conteudo/avaliacao.js";
import { confirmar } from "./comum.js";

const PADRAO = { modo: "treino", tema: "", nivel: "", qtd: 10, minhas: true, equipe: ["", "", "", "", "", ""] };
const nomesEquipe = cfg => (cfg.equipe || []).map(x => String(x || "").trim().slice(0, 30)).filter(Boolean);
const MAX_VISTAS = 300;

let vivo = 0;
let aoSair = null;
export function montar(el, ctx, [modo, ref] = []){ const k = ++vivo;
  if (modo === "aval") avaliacao(el, ctx, ref, k); else configurar(el, ctx, { ...PADRAO, ...guardado("desafioCfg", {}) }, k);
  return { desmontar(){ aoSair?.(); aoSair = null; vivo++; atual?.desmontar(); atual = null; } }; }

/* ---------- avaliação da turma ---------- */
function avaliacao(el, ctx, ref, k){
  const A = lerAval(ref), lista = A ? questoesAval(ref, QUESTOES) : [], feita = ctx.P.aval && ctx.P.aval[ref];
  const fator = window.GEPTEC_A11Y?.fatorTempo?.() || 1, seg = A ? Math.round(A.min * 60 * fator) : 0;
  const nome = A ? `${A.tema ? TEMAS[A.tema] : "Todos os temas"} · ${A.nivel ? NIVEIS[A.nivel] : "todos os níveis"}` : "";
  if (!A || !lista.length) { el.innerHTML = `<section class="pagina"><h1>Avaliação</h1><p class="faixa">Este endereço de avaliação não é válido. Abra a tarefa de novo pela página de Turmas.</p><p><a class="bt sec" href="#/turmas">Turmas</a></p></section>`; return; }
  if (feita) { el.innerHTML = `<section class="pagina"><h1>Avaliação</h1><p class="lead">${esc(nome)}</p><div class="faixa ds-aval"><p>Você já fez esta avaliação em ${esc(String(feita.d || "").split("-").reverse().join("/"))}: <b>${feita.c} de ${feita.n}</b> (${feita.pc}%).</p><p class="mini">A avaliação vale uma tentativa. Para estudar de novo, use o treinamento do mesmo tema.</p></div><p><a class="bt" href="#/desafio">Treinar nos Desafios</a> <a class="bt sec" href="#/turmas">Turmas</a></p></section>`; return; }
  el.innerHTML = `<section class="pagina"><h1>Avaliação</h1><p class="lead">${esc(nome)}</p><div class="faixa ds-aval"><ul><li><b>${lista.length} ${lista.length === 1 ? "questão" : "questões"}</b> do banco, as mesmas para toda a turma.</li><li>Uma tentativa por questão, sem dica. A explicação aparece depois de responder.</li><li>${seg ? `Tempo: <b>${Math.floor(seg / 60)} min${seg % 60 ? ` ${seg % 60} s` : ""}</b>${fator > 1 ? " (já com o ajuste de mais tempo do ♿)" : ""}. Quando acabar, o que não foi respondido conta como errado.` : "Sem limite de tempo."}</li><li>Vale a primeira vez. Se sair no meio, conta o que você já respondeu.</li></ul></div>
    <p><button type="button" class="bt grande" id="avCo">Começar a avaliação</button> <a class="bt sec" href="#/turmas">Voltar</a></p></section>`;
  $("#avCo", el).onclick = () => rodar(el, ctx, { modo: "aval", ref, seg, nome }, lista, k);
}
let atual = null;

function configurar(el, ctx, cfg, k){
  const M = minhas(), todas = () => cfg.minhas ? [...QUESTOES, ...M] : QUESTOES;
  const conta = (t, n) => filtrar(todas(), { tema: t, nivel: n }).length;
  el.innerHTML = `<section class="pagina"><h1>Desafios</h1>
  <p class="lead">Perguntas do banco de questões do Ludo: ${QUESTOES.length} questões em cinco níveis, de conceito, cálculo, modelo 3D e situações do dia a dia. Escolha o tema e o nível. Prefere uma jornada? Na <a href="#/aventura">Aventura</a>, as mesmas questões viram oito mundos com três fases cada.</p>
  <form id="dsCfg" class="cfg">
    <fieldset><legend>Modo</legend>
      <label class="ck"><input type="radio" name="modo" value="treino" ${cfg.modo === "treino" ? "checked" : ""}> <span><b>Treinamento</b>: com dica, pode tentar de novo e lê a explicação. Sem placar.</span></label>
      <label class="ck"><input type="radio" name="modo" value="desafio" ${cfg.modo === "desafio" ? "checked" : ""}> <span><b>Desafio científico</b>: uma tentativa por questão e placar no fim. Acertando ${Math.round(META * 100)}% de 10 ou mais questões de um tema e nível, ganha 60 XP (uma vez por tema e nível).</span></label>
      <label class="ck"><input type="radio" name="modo" value="coop" ${cfg.modo === "coop" ? "checked" : ""}> <span><b>Cooperativo</b>: de 2 a 6 pessoas no mesmo aparelho resolvem juntas. A cada questão, uma pessoa lê em voz alta e conduz; a equipe conversa, decide e pode pedir a dica. A equipe vence com ${Math.round(META * 100)}% de acertos (30 XP na primeira vitória de cada tema e nível).</span></label>
    </fieldset>
    <fieldset id="dsEquipe" ${cfg.modo === "coop" ? "" : "hidden"}><legend>Equipe (de 2 a 6 pessoas)</legend><div class="ds-equipe">${[0, 1, 2, 3, 4, 5].map(i => `<label class="campo">Pessoa ${i + 1}<input name="eq${i}" maxlength="30" value="${esc((cfg.equipe || [])[i] || "")}" autocomplete="off"></label>`).join("")}</div></fieldset>
    <fieldset><legend>Questões</legend>
      <label class="campo">Tema<select name="tema"><option value="">Todos os temas</option>${Object.entries(TEMAS).map(([t, v]) => `<option value="${t}" ${cfg.tema === t ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
      <label class="campo">Nível<select name="nivel"><option value="">Todos os níveis</option>${Object.entries(NIVEIS).map(([n, v]) => `<option value="${n}" ${String(cfg.nivel) === n ? "selected" : ""}>${n} · ${v}</option>`).join("")}</select></label>
      <label class="campo">Quantas questões<select name="qtd">${[5, 10, 15, 20].map(n => `<option ${cfg.qtd === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      ${M.length ? `<label class="ck"><input type="checkbox" name="minhas" ${cfg.minhas ? "checked" : ""}> Incluir as ${M.length} questões do professor guardadas neste aparelho (não somam XP)</label>` : ""}
      <p class="mini" id="dsConta" aria-live="polite"></p>
    </fieldset>
    <p><button type="submit" class="bt grande">Começar</button> <a class="bt sec" href="#/banco">Ver o banco de questões</a></p>
  </form></section>`;
  const f = $("#dsCfg", el), ler = () => { const d = new FormData(f); Object.assign(cfg, { modo: d.get("modo"), tema: d.get("tema") || "", nivel: d.get("nivel") || "", qtd: +d.get("qtd") || 10, minhas: !!d.get("minhas"), equipe: [0, 1, 2, 3, 4, 5].map(i => String(d.get("eq" + i) || "")) }); };
  const pintar = () => { ler(); const n = conta(cfg.tema, cfg.nivel); $("#dsConta", el).textContent = n ? `${n} ${n === 1 ? "questão disponível" : "questões disponíveis"} com essa escolha.` : "Nenhuma questão com essa escolha. Troque o tema ou o nível."; const coop = cfg.modo === "coop", ne = nomesEquipe(cfg).length; $("#dsEquipe", el).hidden = !coop;
    if (coop && ne < 2) $("#dsConta", el).textContent += " Escreva o nome de pelo menos duas pessoas da equipe.";
    f.querySelector("[type=submit]").disabled = !n || (coop && ne < 2); };
  f.addEventListener("input", e => { if (/^eq/.test(e.target.name)) pintar(); });
  f.addEventListener("change", pintar); pintar();
  f.addEventListener("submit", e => { e.preventDefault(); ler(); guardar("desafioCfg", cfg);
    const vistas = guardado("qvistas", []), lista = escolher(filtrar(todas(), cfg), cfg.qtd, vistas);
    if (lista.length) rodar(el, ctx, cfg, lista, k); });
}

function rodar(el, ctx, cfg, lista, k){
  const treino = cfg.modo === "treino", coop = cfg.modo === "coop", aval = cfg.modo === "aval", EQ = coop ? nomesEquipe(cfg) : [], R = [];
  let i = 0, relogio = null, acabou = false;
  /* avaliação: a primeira tentativa fica na conta, mesmo se a pessoa sair no meio */
  const registrar = () => { if (!aval || acabou) return; acabou = true; clearInterval(relogio); const c = R.filter(r => r && r.ok).length; ctx.avaliacao(cfg.ref, { pc: notaAval(c, lista.length), c, n: lista.length }); };
  if (aval) aoSair = () => { if (R.some(Boolean)) registrar(); };
  el.innerHTML = `<section class="pagina ds-jogo"><div class="ds-topo"><h1>${treino ? "Treinamento" : coop ? "Desafio cooperativo" : aval ? "Avaliação" : "Desafio científico"}</h1>${aval && cfg.seg ? `<time class="ds-relogio" id="dsRel" aria-live="off"></time>` : ""}<button type="button" class="bt sec" data-a="sair">${aval ? "Entregar" : "Encerrar"}</button></div>
    <p class="mini" id="dsPasso" aria-live="polite"></p>${coop ? `<p class="ds-vez" id="dsVez" aria-live="polite"></p>` : ""}<div class="barra" aria-hidden="true"><span id="dsBarra"></span></div>
    <div id="dsQ"></div><p class="ds-bts"><button type="button" class="bt" data-a="prox" hidden>Próxima questão</button> ${treino ? `<button type="button" class="bt sutil" data-a="pular">Pular</button>` : ""}</p></section>`;
  const prox = $("[data-a=prox]", el), pular = $("[data-a=pular]", el);
  const vista = id => { const v = guardado("qvistas", []).filter(x => x !== id); v.push(id); guardar("qvistas", v.slice(-MAX_VISTAS)); };
  const passo = () => {
    if (k !== vivo) return;
    atual?.desmontar();
    if (i >= lista.length) return fim();
    const q = lista[i]; vista(q.id);
    $("#dsPasso", el).textContent = `Questão ${i + 1} de ${lista.length}`; $("#dsBarra", el).style.width = `${Math.round(i / lista.length * 100)}%`;
    prox.hidden = true; if (pular) pular.hidden = false;
    const quem = coop ? EQ[i % EQ.length] : null;
    if (coop) $("#dsVez", el).innerHTML = `Vez de <b>${esc(quem)}</b>: leia a questão em voz alta e conduza a conversa. A equipe decide junto. · Equipe: ${R.filter(r => r && r.ok).length} de ${i} certas`;
    atual = mostrarQuestao($("#dsQ", el), q, { treino, dica: coop, rotulo: quem ? "conduz: " + quem : "", aoResponder(ok, primeira, final){
      if (primeira) { R[i] = { q, ok, quem }; ctx.questao(q, ok); }
      if (final) { prox.hidden = false; if (pular) pular.hidden = true; prox.textContent = i + 1 < lista.length ? "Próxima questão" : "Ver o resultado"; prox.focus(); }
    } });
    $("#dsQ .q-p", el)?.focus?.();
  };
  const h = async e => { const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "prox" || a === "pular") { if (a === "pular" && !R[i]) R[i] = { q: lista[i], ok: false, pulou: true }; i++; passo(); }
    else if (a === "sair") { if (aval && i < lista.length) { if (!await confirmar("Entregar a avaliação?", "<p>As questões sem resposta contam como erradas. Não dá para fazer de novo.</p>", "Entregar")) return; } fim(); }
    else if (a === "de-novo") { el.removeEventListener("click", h); configurar(el, ctx, cfg, k); } };
  el.addEventListener("click", h);
  if (aval && cfg.seg) { const t0 = Date.now(), rel = () => { const r = Math.max(0, Math.ceil(cfg.seg - (Date.now() - t0) / 1000)), e = $("#dsRel", el); if (e) { e.textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`; e.classList.toggle("fim", r <= 30); } if (!r && k === vivo) fim(); }; relogio = setInterval(rel, 500); rel(); }
  const fim = () => {
    if (k !== vivo) return; atual?.desmontar(); atual = null;
    if (aval) { registrar(); aoSair = null; return fimAval(); }
    const feitos = R.filter(Boolean), certos = feitos.filter(r => r.ok).length, n = feitos.length;
    const ganhou = !treino && !coop && n >= 10 && certos / n >= META && ctx.desafio(cfg);
    const venceu = coop && n >= 5 && certos / n >= META, xpCoop = venceu && ctx.coop(cfg);
    if (certos && certos === n) { confete(); tocar("festa"); }
    const erradas = feitos.filter(r => !r.ok);
    el.innerHTML = `<section class="pagina"><h1>${treino ? "Fim do treinamento" : coop ? (venceu ? "Vitória da equipe!" : "Fim do desafio cooperativo") : "Resultado do desafio"}</h1>
      <p class="lead">${coop ? "A equipe" : "Você"} acertou <b>${certos} de ${n}</b> ${n === 1 ? "questão" : "questões"} na primeira tentativa.</p>
      ${coop ? `${xpCoop === "novo" ? `<div class="faixa"><p><b>Atividade cooperativa concluída: +30 XP!</b></p></div>` : ""}${!venceu ? `<p>A meta da equipe era ${Math.ceil(META * Math.max(n, 5))} de ${Math.max(n, 5)}. Conversem sobre as explicações abaixo e tentem de novo.</p>` : ""}
        <table class="tabela"><caption>Quem conduziu cada questão</caption><thead><tr><th scope="col">Pessoa</th><th scope="col">Questões conduzidas</th><th scope="col">Certas</th></tr></thead><tbody>${EQ.map(p => { const d = feitos.filter(r => r.quem === p); return `<tr><th scope="row">${esc(p)}</th><td>${d.length}</td><td>${d.filter(r => r.ok).length}</td></tr>`; }).join("")}</tbody></table>
        <p class="mini">No cooperativo, o resultado é da equipe inteira. O XP vai para a conta aberta neste aparelho.</p>` : ""}
      ${ganhou === "novo" ? `<div class="faixa"><p><b>Desafio científico vencido: +60 XP!</b> (${esc(cfg.tema ? TEMAS[cfg.tema] : "todos os temas")}, ${esc(cfg.nivel ? NIVEIS[cfg.nivel] : "todos os níveis")})</p></div>` :
        !treino && n >= 10 && certos / n < META ? `<p>Para vencer o desafio e ganhar os 60 XP, acerte ${Math.ceil(META * n)} de ${n}. Um treinamento do mesmo tema ajuda.</p>` : ""}
      ${erradas.length ? `<h2>Para revisar</h2><ul class="ds-rev">${erradas.map(r => `<li><p><b>${esc(r.q.p)}</b></p><p>${r.q.f === "me" ? `Resposta: ${esc(r.q.a[0])}. ` : r.q.f === "vf" ? `Resposta: ${r.q.v ? "verdadeiro" : "falso"}. ` : ""}${esc(r.q.e)}</p></li>`).join("")}</ul>` : ""}
      <p class="mini">O XP do banco vem da primeira vez que se acerta cada questão: 10 nas de nível Iniciante e Básico, 20 nas Intermediárias, 30 nas Avançadas e Especialistas. Errar não tira nada.</p>
      <p><button type="button" class="bt grande" data-a="de-novo">Outro desafio</button> <a class="bt sec" href="#/desempenho">Meu desempenho</a></p></section>`;
  };
  /* o resultado da avaliação: nota da primeira vez e o que revisar */
  const fimAval = () => {
    const certos = R.filter(r => r && r.ok).length, n = lista.length, erradas = lista.filter((q, j) => !(R[j] && R[j].ok));
    if (certos && certos === n) { confete(); tocar("festa"); }
    el.innerHTML = `<section class="pagina"><h1>Avaliação entregue</h1><p class="lead">${esc(cfg.nome)}</p><div class="faixa ds-aval"><p>Você acertou <b>${certos} de ${n}</b> (${notaAval(certos, n)}%).</p><p class="mini">A nota fica na sua conta e aparece para quem conduz a turma.</p></div>
      ${erradas.length ? `<h2>Para revisar</h2><ul class="ds-rev">${erradas.map(q => `<li><p><b>${esc(q.p)}</b></p><p>${q.f === "me" ? `Resposta: ${esc(q.a[0])}. ` : q.f === "vf" ? `Resposta: ${q.v ? "verdadeiro" : "falso"}. ` : ""}${esc(q.e)}</p></li>`).join("")}</ul>` : ""}
      <p><a class="bt grande" href="#/turmas">Voltar às tarefas</a> <a class="bt sec" href="#/desafio">Treinar nos Desafios</a></p></section>`;
  };
  passo();
}
