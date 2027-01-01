/* RadioLab 3D · Exercícios e avaliação (V8.0, seções 29 e 30). #/questoes/<aba>
   Abas: praticar (filtros e correção na hora), lista (personalizada e imprimível, com gabarito opcional), simulado (correção no fim, cronômetro opcional),
   diagnóstica (duas questões por tema e recomendações) e ENEM e Vestibulares (fontes oficiais; nada reproduzido, nada atribuído).
   XP: cada questão certa conta uma vez (conquista "bq"), em qualquer aba. Errar não tira nada. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import * as B from "./banco/indice.js";
import { TEMAS, FORMATOS, NIVEIS, ERROS, tema, BNCC_RADIACOES } from "./banco/temas.js";
import { mostrar, impressa, resolucao, etiqueta } from "./banco/render.js";
import { MUNDOS } from "./jornada/indice.js";

const ABAS = [["praticar", "Praticar"], ["lista", "Lista personalizada"], ["simulado", "Simulado"], ["diagnostica", "Avaliação diagnóstica"], ["enem", "ENEM e Vestibulares"]];
const OFICIAIS = [
  ["INEP: provas e gabaritos do ENEM", "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos"],
  ["Fuvest (USP): acervo de provas anteriores", "https://www.fuvest.br/acervo-vestibular/"],
  ["Comvest (Unicamp): vestibulares anteriores", "https://www.comvest.unicamp.br/vestibulares-anteriores/"]
];
const opts = (lista, sel = "") => lista.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? "selected" : ""}>${esc(t)}</option>`).join("");
const TEMA_OP = [["", "Todos os temas"], ...TEMAS.map(t => [t.id, t.t])], FORM_OP = [["", "Todos os formatos"], ...Object.entries(FORMATOS)], NIV_OP = [["", "Todos os níveis"], ...NIVEIS.map(n => [n.n, `${n.n}. ${n.t}`])];
const ORIG_OP = [["", "Todas as origens"], ...Object.entries(B.ORIGENS)];
const filtrosHTML = (p) => `<div class="bq-filtros">
  <label>Tema <select data-f="tema">${opts(TEMA_OP)}</select></label><label>Formato <select data-f="formato">${opts(FORM_OP)}</select></label>
  <label>Nível <select data-f="nivel">${opts(NIV_OP)}</select></label>${p.origem ? `<label>Origem <select data-f="origem">${opts(ORIG_OP)}</select></label>` : ""}</div>`;
const lerFiltros = el => { const v = k => ($(`[data-f="${k}"]`, el) || {}).value || ""; return { temas: v("tema") ? [v("tema")] : [], formatos: v("formato") ? [v("formato")] : [], niveis: v("nivel") ? [+v("nivel")] : [], origens: v("origem") ? [v("origem")] : [] }; };
/* atalho da aba ENEM: a aba Praticar abre já filtrada pelo tema escolhido */
const CHAVE_TEMA = "radiolab-bq-tema";
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;

export function montar(el, ctx, [aba]){
  const D = ctx.D, Q = B.banco(D), C = { D };
  if (!ABAS.some(a => a[0] === aba)) aba = "praticar";
  const ganhar = (q, r) => { if (r && r.certo) ctx.progresso.conquistar("bq", q.id); else if (r && r.certo === false) ctx.progresso.errou(q.id); };
  const contar = f => Q.filter(q => f(q)).length;
  el.innerHTML = `<div class="cab nao-imprimir"><h1>Exercícios e avaliação</h1>
    <p>${Q.length} questões em ${TEMAS.length} temas e ${Object.keys(FORMATOS).length} formatos: ${contar(q => q.origem === "autoral")} autorais, ${contar(q => q.origem === "base")} calculadas com os dados da base do IAEA e ${contar(q => q.origem === "experimento" || q.origem === "mundo")} do Laboratório e do Mundo Real. Cada questão certa vale XP uma vez; errar não tira nada.</p>
    <p class="dica">Todas as questões aguardam a revisão da equipe. Nenhuma é de prova oficial.</p></div>
  <nav class="bq-abas nao-imprimir" aria-label="Seções dos exercícios">${ABAS.map(([k, t]) => `<a class="btn ${k === aba ? "" : "sec"}" href="#/questoes/${k}" ${k === aba ? 'aria-current="page"' : ""}>${esc(t)}</a>`).join("")}</nav>
  <div id="bqAba"></div>`;
  const A = $("#bqAba", el);
  const telas = { praticar, lista, simulado, diagnostica, enem };
  let fim = telas[aba](A);
  const reiniciar = () => { if (fim) fim(); fim = telas[aba](A); };
  return { desmontar(){ if (fim) fim(); } };

  /* ---------- Praticar ---------- */
  function praticar(A){
    A.innerHTML = `<section class="painel nao-imprimir">${filtrosHTML({ origem: true })}<p class="linha"><span id="bqCont" class="dica" role="status"></span></p></section>
      <section class="painel"><div id="bqQ"></div><nav class="linha pag"><button type="button" class="btn sec" id="bqAnt">◀ Anterior</button><span id="bqPos" class="dica"></span><button type="button" class="btn" id="bqProx">Próxima ▶</button></nav></section>`;
    let lista = [], i = 0;
    const seed = Math.floor(Date.now() / 86400000);
    const ir = () => { const q = lista[i]; $("#bqPos", A).textContent = lista.length ? `${i + 1} de ${lista.length}` : "";
      $("#bqAnt", A).disabled = i <= 0; $("#bqProx", A).disabled = i >= lista.length - 1;
      if (!q) { $("#bqQ", A).innerHTML = `<p>Nenhuma questão com esses filtros. Tente outro nível ou outro formato.</p>`; return; }
      mostrar($("#bqQ", A), q, C, { modo: "pratica", seed: seed + i, aoResponder: (_, r) => ganhar(q, r) }); };
    const aplicar = () => { lista = B.sortear(B.filtrar(Q, lerFiltros(A)), 1e6, seed); i = 0; $("#bqCont", A).textContent = `${lista.length} questões com esses filtros.`; ir(); };
    $$("[data-f]", A).forEach(s => s.onchange = aplicar);
    const veio = sessionStorage.getItem(CHAVE_TEMA); if (veio && TEMAS.some(t => t.id === veio)) { $('[data-f="tema"]', A).value = veio; sessionStorage.removeItem(CHAVE_TEMA); }
    $("#bqAnt", A).onclick = () => { if (i > 0) { i--; ir(); $("#bqQ", A).scrollIntoView({ block: "start" }); } };
    $("#bqProx", A).onclick = () => { if (i < lista.length - 1) { i++; ir(); $("#bqQ", A).scrollIntoView({ block: "start" }); } };
    aplicar();
  }

  /* ---------- Lista personalizada (para imprimir) ---------- */
  function lista(A){
    A.innerHTML = `<section class="painel nao-imprimir"><h2>Montar uma lista</h2>${filtrosHTML({ origem: false })}
      <div class="bq-filtros"><label>Quantidade <select id="lsN">${opts([[5, "5"], [10, "10"], [15, "15"], [20, "20"]], 10)}</select></label>
      <label>Título <input id="lsT" value="Lista de exercícios: radioatividade" maxlength="90"></label>
      <label>Turma ou escola (opcional) <input id="lsE" maxlength="90"></label></div>
      <p class="linha"><label class="bq-crit"><input type="checkbox" id="lsD"> Incluir questões discursivas</label><label class="bq-crit"><input type="checkbox" id="lsG" checked> Gabarito no fim</label><label class="bq-crit"><input type="checkbox" id="lsAv"> Cabeçalho de avaliação (nome, data e nota)</label></p>
      <p class="linha"><button type="button" class="btn" id="lsGerar">Montar a lista</button><button type="button" class="btn sec" id="lsImp" disabled>🖨 Imprimir ou salvar em PDF</button><span id="lsR" class="dica" role="status"></span></p></section>
      <article id="lsOut" class="bq-lista"></article>`;
    $("#lsGerar", A).onclick = () => {
      const f = lerFiltros(A), n = +$("#lsN", A).value, comD = $("#lsD", A).checked;
      const base = B.filtrar(Q, f).filter(q => comD || q.formato !== "discursiva"), sel = B.sortear(base, n, Date.now());
      if (!sel.length) { $("#lsR", A).textContent = "Nenhuma questão com esses filtros."; $("#lsOut", A).innerHTML = ""; $("#lsImp", A).disabled = true; return; }
      const itens = sel.map((q, k) => impressa(q, C, k + 1));
      $("#lsOut", A).innerHTML = `<header class="bq-lcab"><h2>${esc($("#lsT", A).value || "Lista de exercícios")}</h2>${$("#lsE", A).value ? `<p>${esc($("#lsE", A).value)}</p>` : ""}
        ${$("#lsAv", A).checked ? `<p class="bq-aval">Nome: ______________________________________ &nbsp; Data: ____/____/______ &nbsp; Nota: ______</p>` : ""}
        <p class="dica">RadioLab 3D · questões autorais e calculadas da base do IAEA, em revisão pela equipe.</p></header>
        <ol class="bq-itens">${itens.map(x => x.h).join("")}</ol>
        ${$("#lsG", A).checked ? `<section class="bq-gab"><h3>Gabarito</h3><ol>${itens.map(x => x.gab).join("")}</ol></section>` : ""}`;
      $("#lsR", A).textContent = `${sel.length} questões${sel.length < n ? ` (só havia ${sel.length} com esses filtros)` : ""}.`;
      $("#lsImp", A).disabled = false;
    };
    $("#lsImp", A).onclick = () => window.print();
  }

  /* ---------- Simulado e diagnóstica: a mesma máquina, com relatórios diferentes ---------- */
  function prova(A, itens, { titulo, diag = false, cronometro = false }){
    const resp = itens.map(() => null), t0 = Date.now();
    A.innerHTML = `<section class="painel"><div class="linha bq-prova-cab"><h2>${esc(titulo)}</h2><span class="dica" id="pvC" role="timer" aria-live="off"></span></div>
      <p class="dica">Responda na ordem que quiser. A correção aparece no fim. ${diag ? "Esta avaliação mostra o que revisar; não vale nota." : ""}</p>
      <ol class="bq-prova">${itens.map((_, k) => `<li id="pv${k}"></li>`).join("")}</ol>
      <p class="linha"><button type="button" class="btn" id="pvFim">Terminar e ver o relatório</button><button type="button" class="btn sec" id="pvSair">Sair sem terminar</button><span id="pvR" class="dica" role="status"></span></p></section><section id="pvRel"></section>`;
    itens.forEach((q, k) => mostrar($("#pv" + k, A), q, C, { modo: "prova", seed: k + 11, numero: k + 1, aoResponder: (r, res) => { resp[k] = { r, res }; $("#pvR", A).textContent = `${resp.filter(Boolean).length} de ${itens.length} respondidas.`; } }));
    let tick = null;
    if (cronometro) { const c = $("#pvC", A); tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); c.textContent = `⏱ ${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; }, 1000); }
    $("#pvSair", A).onclick = () => { clearInterval(tick); reiniciar(); };
    $("#pvFim", A).onclick = () => {
      const faltam = resp.filter(x => !x).length;
      if (faltam && !$("#pvFim", A).dataset.conf) { $("#pvFim", A).dataset.conf = "1"; $("#pvR", A).textContent = `Faltam ${faltam}. Clique de novo para terminar assim mesmo (as que faltam contam como não respondidas).`; return; }
      clearInterval(tick);
      itens.forEach((q, k) => { if (resp[k] && resp[k].res && resp[k].res.certo) ganhar(q, resp[k].res); });
      $$(".bq-prova button, .bq-prova input, .bq-prova select, .bq-prova textarea", A).forEach(x => x.disabled = true);
      $("#pvFim", A).hidden = true; $("#pvSair", A).textContent = "Fazer outra";
      relatorio($("#pvRel", A), itens, resp, { diag, seg: Math.round((Date.now() - t0) / 1000), cronometro });
      $("#pvRel", A).scrollIntoView({ block: "start" });
    };
    return () => clearInterval(tick);
  }

  function relatorio(box, itens, resp, { diag, seg, cronometro }){
    const objetivas = itens.map((q, k) => ({ q, r: resp[k] ? resp[k].res : { certo: false, cat: null } })).filter(x => x.q.formato !== "discursiva");
    const R = B.relatorio(objetivas), cats = Object.entries(R.porCat).sort((a, b) => b[1] - a[1]);
    /* V9.0: o resultado entra no progresso, para o painel comparar a diagnóstica com os simulados */
    ctx.progresso.avaliacao(diag ? "diag" : "sim", pct(R.certas, R.total), Object.fromEntries(Object.entries(R.porTema).map(([k, v]) => [k, pct(v.certas, v.total)])));
    objetivas.forEach(({ q, r }) => { if (r && r.certo === false) ctx.progresso.errou(q.id); });
    const linhaTema = ([id, v]) => { const p = pct(v.certas, v.total), t = tema(id), m = MUNDOS.find(x => x.n === t.mundo);
      return `<li><span>${esc(t.t)}</span><span class="bq-barra" role="img" aria-label="${p} por cento"><i style="width:${p}%"></i></span><b>${v.certas}/${v.total}</b>${diag && p < 60 && m ? ` <a href="#/jornada/${m.n}">revisar no Mundo ${m.n}</a>` : ""}</li>`; };
    box.innerHTML = `<div class="painel bq-rel"><h2>${diag ? "Resultado da avaliação diagnóstica" : "Relatório do simulado"}</h2>
      <p class="bq-nota"><b>${R.certas} de ${R.total}</b> questões objetivas certas (${pct(R.certas, R.total)} %)${cronometro ? ` · tempo: ${Math.floor(seg / 60)} min ${seg % 60} s` : ""}.</p>
      <h3>Por tema</h3><ul class="bq-temas">${Object.entries(R.porTema).map(linhaTema).join("")}</ul>
      <h3>Tipos de erro</h3>${cats.length ? `<ul class="bq-cats">${cats.map(([c, n]) => `<li><b>${n}×</b> ${esc(ERROS[c])}</li>`).join("")}</ul><p class="dica">O tipo de erro mais frequente indica o que estudar primeiro.</p>` : `<p>Nenhum erro com tipo identificado.</p>`}
      ${diag ? `<h3>Recomendações</h3><p>${Object.entries(R.porTema).filter(([, v]) => pct(v.certas, v.total) < 60).map(([id]) => esc(tema(id).t)).join(", ") || "Nenhum tema abaixo de 60 %: siga para os níveis mais altos na aba Praticar."}</p>` : ""}
      <h3>Correção questão a questão</h3><ol class="bq-corr">${itens.map((q, k) => { const x = resp[k], r = x && x.res;
        const st = q.formato === "discursiva" ? "discursiva: compare com a resposta esperada" : !x ? "não respondida" : r.certo ? "✔ certa" : "✘ errada";
        return `<li>${etiqueta(q)}<p>${esc(q.enun)}</p><p class="${r && r.certo ? "ok" : "erro"}"><b>${st}</b>${r && r.certo === false && r.texto ? `: ${esc(r.texto)}` : ""}</p>${r && r.cat ? `<p class="bq-cat">Tipo de erro: <b>${esc(ERROS[r.cat])}</b></p>` : ""}${q.formato === "discursiva" ? `<p><b>Resposta esperada:</b> ${esc(q.esperada)}</p><ul>${q.criterios.map(c => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}${resolucao(q, C)}</li>`; }).join("")}</ol></div>`;
  }

  function simulado(A){
    A.innerHTML = `<section class="painel"><h2>Simulado</h2><p>Questões objetivas sorteadas de vários temas. Você responde todas e vê a correção no fim, com o relatório por tema e por tipo de erro. Não há limite de tempo.</p>
      ${filtrosHTML({ origem: false })}<div class="bq-filtros"><label>Quantidade <select id="smN">${opts([[5, "5"], [10, "10"], [15, "15"], [20, "20"]], 10)}</select></label></div>
      <p class="linha"><label class="bq-crit"><input type="checkbox" id="smC"> Mostrar um cronômetro (só marca o tempo; não encerra a prova)</label></p>
      <p class="linha"><button type="button" class="btn" id="smIr">Começar o simulado</button><span id="smR" class="dica" role="status"></span></p></section>`;
    let parar = null;
    $("#smIr", A).onclick = () => { const f = lerFiltros(A), it = B.simulado(Q, { n: +$("#smN", A).value, seed: Date.now(), ...f });
      if (!it.length) { $("#smR", A).textContent = "Nenhuma questão com esses filtros."; return; }
      parar = prova(A, it, { titulo: `Simulado: ${it.length} questões`, cronometro: $("#smC", A).checked }); };
    return () => parar && parar();
  }
  function diagnostica(A){
    A.innerHTML = `<section class="painel"><h2>Avaliação diagnóstica</h2><p>Duas questões de cada um dos ${TEMAS.length} temas, dos níveis 1 a 3. No fim, você vê em quais temas foi bem e o que revisar na Jornada Nuclear.</p>
      <p class="linha"><button type="button" class="btn" id="dgIr">Começar</button></p></section>`;
    let parar = null;
    $("#dgIr", A).onclick = () => { parar = prova(A, B.diagnostica(Q, Date.now()), { titulo: "Avaliação diagnóstica", diag: true }); };
    return () => parar && parar();
  }

  /* ---------- ENEM e Vestibulares ---------- */
  function enem(A){
    A.innerHTML = `<section class="painel"><h2>ENEM e Vestibulares</h2>
      <p>A radioatividade aparece em provas de Química, de Física e de Ciências da Natureza: emissões α, β e γ, meia-vida, equações nucleares, séries radioativas, datação, aplicações na medicina e acidentes como o de Goiânia. A habilidade mais ligada ao tema é a ${esc(BNCC_RADIACOES)}.</p>
      <p><b>O RadioLab não reproduz questões de provas oficiais.</b> As provas têm direitos de reprodução, e cada item precisaria da instituição, do ano, da prova e da fonte conferidos. Por isso, aqui ficam só os endereços oficiais, onde as provas e os gabaritos estão publicados:</p>
      <ul class="refs">${OFICIAIS.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul>
      <p class="dica">As ${contar(q => q.origem === "autoral")} questões autorais e as ${contar(q => q.origem === "base")} calculadas do RadioLab não são do ENEM nem de vestibular: foram escritas para este projeto.</p>
      <h3>Para treinar os mesmos conteúdos</h3>
      <ul class="bq-atalhos">${TEMAS.map(t => `<li><a class="btn sec" href="#/questoes/praticar" data-tema="${t.id}">${esc(t.t)}: ${contar(q => q.tema === t.id)} questões</a></li>`).join("")}</ul></section>`;
    $$("[data-tema]", A).forEach(a => a.onclick = () => { sessionStorage.setItem(CHAVE_TEMA, a.dataset.tema); });
  }
}
