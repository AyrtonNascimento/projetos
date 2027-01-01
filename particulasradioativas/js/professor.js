/* RadioLab 3D · Professor (V10.0, seções 35 e 36): fundamentação pedagógica, caderno do professor em 8 momentos,
   aulas de 50 minutos, sequência didática, projetos interdisciplinares, BNCC com o texto oficial e a matriz
   unidade × objetivo × atividade × habilidade × evidência. Página pública: visitante também lê. #/professor */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { UNIDADES, carregarUnidade } from "./jornada/indice.js";
import { RECURSOS, FUNDAMENTOS, MOMENTOS, AULAS, SEQUENCIA, PROJETOS, BNCC, BNCC_FONTE, MATRIZ, COMPONENTES } from "./professor-dados.js";

const SECOES = [["pf-como", "Como usar"], ["pf-fund", "Fundamentação pedagógica"], ["pf-caderno", "Caderno do professor"], ["pf-aulas", "Aulas de 50 minutos"],
  ["pf-seq", "Sequência didática"], ["pf-proj", "Projetos interdisciplinares"], ["pf-bncc", "BNCC"], ["pf-matriz", "Matriz"], ["pf-comp", "Componentes curriculares"]];

export const link = k => { const r = RECURSOS[k]; return r ? `<a href="#/${r[0]}">${esc(r[1])}</a>` : ""; };
const links = l => l.map(link).filter(Boolean).join(" · ");

export function montar(el, ctx){
  el.innerHTML = `<div class="pf">
  <header class="painel pf-topo"><p class="dica" style="margin:0">Turmas · Professor</p><h1>Caderno do professor</h1>
    <p>Como usar o RadioLab 3D em sala: a base pedagógica, um roteiro em oito momentos, aulas prontas de 50 minutos, uma sequência de seis aulas, projetos com outras disciplinas e o mapa da BNCC.</p>
    <p class="linha pf-acoes"><button type="button" class="btn pri" id="pfImp">Imprimir ou salvar em PDF</button><a class="btn" href="#/turmas">Criar uma turma</a><a class="btn" href="#/aovivo">Abrir uma aula ao vivo</a></p>
    <nav class="pf-sum" aria-label="Seções desta página"><ol>${SECOES.map(([id, t]) => `<li><a href="#/professor" data-ir="${id}">${esc(t)}</a></li>`).join("")}</ol></nav></header>

  <section class="painel" id="pf-como" tabindex="-1"><h2>Como usar</h2>
    <ul class="pf-lista"><li>Tudo o que esta página cita existe no site: cada nome azul abre o recurso.</li>
    <li>O caderno não é uma receita. Os tempos são sugestões para uma turma de 30 a 40 estudantes com um celular ou computador por dupla.</li>
    <li>Para acompanhar a turma, crie uma <a href="#/turmas">turma</a>, passe tarefas e veja o <a href="#/painel">painel pedagógico</a>. Sem internet, as páginas de estudo e o jogo continuam funcionando; turmas e aula ao vivo precisam dela.</li>
    <li>A fundamentação e o mapa da BNCC são uma proposta da equipe do RadioLab: ainda passam pela revisão pedagógica e pela validação no <a href="validacao.html">GEPTEC Valida</a>.</li></ul></section>

  <section class="painel" id="pf-fund" tabindex="-1"><h2>Fundamentação pedagógica</h2><p class="dica">Onze referenciais e onde cada um aparece no RadioLab.</p>
    <div class="pf-grade">${FUNDAMENTOS.map(f => `<article class="pf-card"><h3>${esc(f.t)}</h3><p>${esc(f.ideia)}</p><p><b>No RadioLab:</b> ${esc(f.no)}</p><p class="pf-rec">${links(f.r)}</p>
      <details><summary>Referência</summary><p class="pf-ref">${esc(f.ref)}</p></details></article>`).join("")}</div></section>

  <section class="painel" id="pf-caderno" tabindex="-1"><h2>Caderno do professor: os oito momentos</h2>
    <p class="dica">Uma forma de conduzir o tema do começo ao fim. Cada momento diz o objetivo, o que o professor e o estudante fazem, os recursos, a evidência de aprendizagem e um cuidado de inclusão.</p>
    <ol class="pf-momentos">${MOMENTOS.map(m => `<li class="pf-mom"><h3><span class="pf-n" aria-hidden="true">${m.n}</span>${esc(m.t)} <small>${esc(m.min)}</small></h3>
      <dl><dt>Objetivo</dt><dd>${esc(m.obj)}</dd><dt>Professor</dt><dd>${esc(m.prof)}</dd><dt>Estudante</dt><dd>${esc(m.est)}</dd>
      <dt>Recursos</dt><dd>${links(m.r)}</dd><dt>Evidência</dt><dd>${esc(m.ev)}</dd><dt>Inclusão (DUA)</dt><dd>${esc(m.dua)}</dd></dl></li>`).join("")}</ol></section>

  <section class="painel" id="pf-aulas" tabindex="-1"><h2>Aulas de 50 minutos</h2>
    ${AULAS.map(a => `<article class="pf-aula"><h3>${esc(a.t)}</h3><p class="dica">${esc(a.publico)} · ${esc(a.obj)}</p>
      <div class="rola"><table class="tab pf-tab"><caption class="sr">${esc(a.t)}: roteiro minuto a minuto</caption><thead><tr><th scope="col">Tempo</th><th scope="col">O que fazer</th><th scope="col">Recursos</th></tr></thead>
      <tbody>${(() => { let t = 0; return a.passos.map(([m, o, r]) => { const de = t; t += m; return `<tr><td>${de}–${t} min</td><td>${esc(o)}</td><td>${links(r)}</td></tr>`; }).join(""); })()}</tbody></table></div>
      <p><b>Avaliação:</b> ${esc(a.aval)}</p></article>`).join("")}</section>

  <section class="painel" id="pf-seq" tabindex="-1"><h2>Sequência didática de seis aulas</h2>
    <div class="rola"><table class="tab pf-tab"><caption class="sr">Sequência didática: aula, tema, momentos do caderno, atividades e recursos</caption><thead><tr><th scope="col">Aula</th><th scope="col">Tema</th><th scope="col">Momentos</th><th scope="col">Atividades</th><th scope="col">Recursos</th></tr></thead>
    <tbody>${SEQUENCIA.map(([n, t, m, a, r]) => `<tr><td>${n}</td><td>${esc(t)}</td><td>${m.join(" e ")}</td><td>${esc(a)}</td><td>${links(r)}</td></tr>`).join("")}</tbody></table></div></section>

  <section class="painel" id="pf-proj" tabindex="-1"><h2>Projetos interdisciplinares</h2>
    <div class="pf-grade">${PROJETOS.map(p => `<article class="pf-card"><h3>${esc(p.t)}</h3><p class="pf-areas">${p.areas.map(x => `<span>${esc(x)}</span>`).join("")}</p>
      <p><b>Pergunta:</b> ${esc(p.pergunta)}</p><p><b>Produto:</b> ${esc(p.produto)}</p><p class="pf-rec">${links(p.r)}</p></article>`).join("")}</div></section>

  <section class="painel" id="pf-bncc" tabindex="-1"><h2>BNCC: habilidades do ensino médio</h2>
    <p class="dica">Texto oficial, sem alteração. Cada habilidade lista só as atividades que a trabalham de fato, e diz o que fica de fora.</p>
    ${BNCC.map(h => `<article class="pf-hab"><h3>${h.cod}${h.extra ? ` <small>(acrescentada: trata de risco e segurança)</small>` : ""}</h3><blockquote>${esc(h.texto)}</blockquote>
      <p class="dica">BNCC, página ${h.pag} do arquivo PDF.</p><p><b>No RadioLab:</b> ${links(h.r)}</p>${h.nao ? `<p><b>Não cobre:</b> ${esc(h.nao)}</p>` : ""}</article>`).join("")}
    <p class="pf-ref">${esc(BNCC_FONTE)}</p></section>

  <section class="painel" id="pf-matriz" tabindex="-1"><h2>Matriz: unidade, objetivo, atividade, habilidade e evidência</h2>
    <p class="dica">O objetivo vem da própria unidade da Jornada.</p>
    <div class="rola"><table class="tab pf-tab"><caption class="sr">Matriz de unidades, objetivos, atividades, habilidades e evidências</caption><thead><tr><th scope="col">Unidade</th><th scope="col">Objetivo</th><th scope="col">Atividade</th><th scope="col">Habilidade</th><th scope="col">Evidência</th></tr></thead>
    <tbody id="pfMz">${MATRIZ.map(([u, a, h, e]) => { const U = UNIDADES.find(x => x.id === u); return `<tr><td><a href="#/unidade/${u}">${esc(U ? U.t : u)}</a></td><td data-obj="${u}">…</td><td>${link(a)}</td><td>${h.join(", ")}</td><td>${esc(e)}</td></tr>`; }).join("")}</tbody></table></div></section>

  <section class="painel" id="pf-comp" tabindex="-1"><h2>Componentes curriculares e temas</h2>
    <div class="rola"><table class="tab pf-tab"><caption class="sr">Relação com os componentes curriculares</caption><thead><tr><th scope="col">Componente</th><th scope="col">Onde aparece</th></tr></thead>
    <tbody>${COMPONENTES.map(([c, o]) => `<tr><th scope="row">${esc(c)}</th><td>${esc(o)}</td></tr>`).join("")}</tbody></table></div></section>
  </div>`;

  $("#pfImp", el).onclick = () => window.print();
  $$("[data-ir]", el).forEach(a => a.onclick = e => { e.preventDefault(); const s = document.getElementById(a.dataset.ir); if (s) { s.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); s.focus({ preventScroll: true }); } });
  let vivo = true;
  Promise.all(MATRIZ.map(([u]) => carregarUnidade(u).catch(() => null))).then(L => {
    if (!vivo) return;
    L.forEach((U, i) => { const c = $(`[data-obj="${MATRIZ[i][0]}"]`, el); if (c) c.textContent = U && U.o && U.o[0] ? U.o[0] : "—"; });
  });
  return { desmontar(){ vivo = false; } };
}
