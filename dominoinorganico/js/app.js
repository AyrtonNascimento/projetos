/* =========================================================
   Dominó Inorgânico Digital · telas (1.0: núcleo jogável · 2.0: ambiente pedagógico)
   Rotas: #/inicio #/aprender[/módulo] #/regras #/jogar #/biblioteca[/fórmula] #/tabela[/símbolo] #/quiz #/desafios[/tipo] #/questoes #/desempenho #/sobre
   As telas da 2.0 (aprender, tabela, quiz, desafios) ficam em telas2.js.
   ========================================================= */
import { FUNCOES, ORDEM_FUNCOES, ELEMENTOS, COMPOSTOS, PECAS, AUDITORIA, QUESTOES_CAPITULO, XP, CREDITOS, BIBLIO } from "./dados.js?v=20261226m";
import * as M from "./motor.js?v=20261226m";
import * as T2 from "./telas2.js?v=20261226m";
import * as O from "./online.js?v=20261226m";
import * as PN from "./painel.js?v=20261226m";
import * as MI from "./gamificacao.js?v=20261226m";
import * as G from "./graficos.js?v=20261226m";
import { NIVEIS } from "./quiz.js?v=20261226m";
import * as MOLS from "./moleculas.js?v=20261226m";
import * as MESA from "./mesa3d.js?v=20261226m";
import * as T3 from "./telas3.js?v=20261226m";
import * as T4 from "./telas4.js?v=20261226m";
import * as OFF from "./offline.js?v=20261226m";

const V = "6.0.0";
const PDF_CAP = encodeURI("Capítulo 04 - Dominó Inorgânico.pdf");
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const main = $("#conteudo");
const B = M.bonita;
const fnNome = f => FUNCOES[f].nome;
const ler = t => { try { window.GEPTEC_A11Y && GEPTEC_A11Y.ler(t); } catch (e) {} };
const anunciar = t => { const a = $("#anuncio"); if (a) { a.textContent = ""; setTimeout(() => (a.textContent = t), 30); } };
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-movimento");

/* ---------- progresso do estudante (salvo na conta pelo GEPTEC_AUTH) ---------- */
const novoProgresso = () => ({ xp: 0, partidas: 0, partidasVencidas: 0, rodadas: 0, rodadasVencidas: 0, batidas: 0,
  certos: 0, erros: 0, melhorSequencia: 0, porFuncao: Object.fromEntries(ORDEM_FUNCOES.map(f => [f, { certos: 0, erros: 0 }])),
  errosFormula: {}, questoes: {}, classificador: { certos: 0, total: 0 }, historico: [], dicas: 0, missoes: { total: 0 }, ...T2.novoProgresso2() });
let P = novoProgresso();
try { const l = JSON.parse(localStorage.getItem("domino_prog") || "null"); if (l) P = { ...novoProgresso(), ...l }; } catch (e) {}
function salvar() {
  try { localStorage.setItem("domino_prog", JSON.stringify(P)); } catch (e) {}
  const novas = MI.verificar(P, ganharXP, XP.missao);   // missões do dia e da semana
  if (novas.length) { try { localStorage.setItem("domino_prog", JSON.stringify(P)); } catch (e) {} anunciar(`🎯 Missão concluída: ${novas.map(m => m.texto).join("; ")}. +${XP.missao * novas.length} XP.`); }
  try { window.GEPTEC_AUTH && GEPTEC_AUTH.salvarProgresso && GEPTEC_AUTH.salvarProgresso("domino"); } catch (e) {}
  chipXP();
}
if (window.GEPTEC_AUTH && GEPTEC_AUTH.progresso) GEPTEC_AUTH.progresso("domino", {
  obter: () => ({ ...P, historico: P.historico.slice(0, 50) }),
  aplicar: d => { if (d) P = { ...novoProgresso(), ...d }; chipXP(); if (rotaAtual() === "desempenho") desenhar(); }
});
const nivelXP = xp => { let n = 1, falta = 150; let resto = xp; while (resto >= falta) { resto -= falta; n++; falta = Math.round(falta * 1.35); } return { n, resto, falta }; };
function ganharXP(v) { P.xp += v; }
function chipXP() { const c = $("#xpChip"); if (!c) return; const lv = nivelXP(P.xp); c.hidden = false; c.textContent = `⭐ ${P.xp} XP · nível ${lv.n}`; }
window.DOMINO_STATS = () => [
  ["XP", P.xp], ["Partidas (vencidas)", `${P.partidas} (${P.partidasVencidas})`], ["Rodadas (vencidas)", `${P.rodadas} (${P.rodadasVencidas})`],
  ["Encaixes certos", P.certos], ["Tentativas de encaixe recusadas", P.erros],
  ...ORDEM_FUNCOES.map(f => [`${fnNome(f)} (certos/recusados)`, `${P.porFuncao[f].certos}/${P.porFuncao[f].erros}`]),
  ["Questões do capítulo certas", `${Object.values(P.questoes).filter(Boolean).length} de ${QUESTOES_CAPITULO.length}`],
  ["Quiz feitos (questões certas)", `${P.quiz.sessoes} (${P.quiz.certos} de ${P.quiz.total})`], ["Desafios resolvidos", P.desafios.feitos]
];

/* ---------- peças em HTML ---------- */
const ladoHTML = (l, grande) => l.tipo === "formula"
  ? `<span class="lado"><span class="formula">${B(l.valor)}</span></span>`
  : `<span class="lado funcao fn-${l.valor}"><span aria-hidden="true">${FUNCOES[l.valor].simbolo}</span>${fnNome(l.valor)}${grande ? `<small>${FUNCOES[l.valor].marca}</small>` : ""}</span>`;
const falaLado = l => l.tipo === "formula" ? `fórmula ${M.bonita(l.valor)}` : `função ${fnNome(l.valor)}`;
function pecaHTML(p, { lados, attrs = "", classe = "", grande = false } = {}) {
  const ls = lados || [{ tipo: "funcao", valor: p.rotulo }, { tipo: "formula", valor: p.formula }];
  return `<button type="button" class="peca ${classe} ${grande ? "grande" : ""}" ${attrs} aria-label="Peça ${p.id}: ${falaLado(ls[0])} e ${falaLado(ls[1])}">${ls.map(l => ladoHTML(l, grande)).join("")}</button>`;
}
const selo = f => `<span class="selo fn fn-${f}"><span aria-hidden="true">${FUNCOES[f].simbolo}</span>${fnNome(f)}</span>`;

/* ---------- rotas ---------- */
const ROTAS = { inicio: telaInicio, aprender: r => T2.telaAprender(r), regras: telaRegras, jogar: telaJogar, biblioteca: telaBiblioteca, tabela: r => T2.telaTabela(r),
  quiz: () => T2.telaQuiz(), desafios: r => T2.telaDesafios(r), questoes: telaQuestoes, desempenho: telaDesempenho, sobre: telaSobre,
  painel: r => PN.telaPainel(r), personalizar: r => PN.telaPersonalizar(r), modelos: r => PN.telaModelos(r), certificado: r => PN.telaCertificado(r), verificar: r => PN.telaVerificar(r),
  laboratorio: r => T3.telaLaboratorio(r), cartoes: r => T3.telaCartoes(r),
  validacao: () => T4.telaValidacao(main), acessibilidade: r => T4.telaAcessibilidade(r), relatorio: () => T4.telaRelatorio(),
  online: () => O.telaOnline(), mesa: r => O.telaMesa(r), aovivo: () => O.telaAoVivo(), sala: r => O.telaSala(r), turmas: r => O.telaTurmas(r) };
const semConsulta = () => location.hash.replace(/^#\/?/, "").split("?")[0];   // #/jogar?modelo=3 → jogar
const partesRota = () => semConsulta().split("/").map(decodeURIComponent);
const rotaAtual = () => (semConsulta().split("/")[0] || "inicio");
const consultaRota = () => new URLSearchParams(location.hash.split("?")[1] || "");
function desenhar() {
  const r = ROTAS[rotaAtual()] ? rotaAtual() : "inicio";
  document.querySelectorAll("#abas a").forEach(a => { if (a.dataset.r === r) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false");
  pararBots(); O.parar(); T2.pararMol(); MESA.sairMesa(); T3.parar();
  if (!OFF.barrar(main, r)) ROTAS[r](partesRota());   // sem internet, as telas do servidor explicam em vez de falhar
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
addEventListener("hashchange", desenhar);
OFF.iniciar($("#offAviso"));   // guarda o jogo no aparelho (sw.js) e avisa quando a conexão cai
$("#menuBt").addEventListener("click", () => { const a = $("#abas").classList.toggle("aberto"); $("#menuBt").setAttribute("aria-expanded", String(a)); });
$("#temaBt").addEventListener("click", () => {
  const r = document.documentElement, escuro = !r.classList.contains("escuro");
  r.classList.toggle("escuro", escuro); try { localStorage.setItem("domino_tema", escuro ? "escuro" : "claro"); } catch (e) {}
});
try { if (localStorage.getItem("domino_tema") === "escuro") document.documentElement.classList.add("escuro"); } catch (e) {}

/* ================= INÍCIO ================= */
function telaInicio() {
  const ex = [25, 26, 27].map(id => M.PECA[id]);
  main.innerHTML = `
  <h1>Dominó Inorgânico</h1>
  <p class="lead"><b>${CREDITOS.slogan}</b> Um dominó em que cada peça tem o <b>nome de uma função inorgânica</b> numa ponta e uma <b>fórmula</b> na outra. Só encaixa quem reconhece a função da fórmula: ácido, base, sal ou óxido.</p>
  <div class="mesa" aria-label="Exemplo de sequência válida"><div class="corrente">
    ${pecaHTML(ex[0], { lados: [{ tipo: "formula", valor: "CO2" }, { tipo: "funcao", valor: "acido" }], classe: "fixa", attrs: "tabindex='-1'" })}
    ${pecaHTML(ex[1], { lados: [{ tipo: "formula", valor: "HNO3" }, { tipo: "funcao", valor: "base" }], classe: "fixa", attrs: "tabindex='-1'" })}
    ${pecaHTML(ex[2], { lados: [{ tipo: "formula", valor: "Pb(OH)4" }, { tipo: "funcao", valor: "sal" }], classe: "fixa", attrs: "tabindex='-1'" })}
  </div><p class="mesa-vazia" style="padding:.2rem">"Ácido" encaixa no HNO₃ (um ácido); "Base" encaixa no Pb(OH)₄ (uma base).</p></div>
  <div class="linha" style="margin:1rem 0"><a class="bt pri" href="#/jogar">🎲 Jogar agora</a><a class="bt" href="#/online">🌐 Jogar online</a><a class="bt" href="#/aovivo">👩‍🏫 Sala ao vivo</a><a class="bt" href="#/aprender">📚 Aprender antes de jogar</a><a class="bt" href="#/regras">📜 Como jogar</a><a class="bt" href="#/quiz">❓ Quiz</a><a class="bt" href="#/desafios">🧩 Desafios</a><a class="bt" href="#/tabela">🔬 Tabela periódica</a></div>
  <p data-instalar></p>
  <h2 class="sr">As quatro funções inorgânicas</h2><div class="grade">
    ${ORDEM_FUNCOES.map(f => `<div class="cartao"><h3>${selo(f)}</h3><p>${{ acido: "Liberam H⁺ em água. Ex.: HCl, H₂SO₄.", base: "Liberam OH⁻ em água. Ex.: NaOH, KOH.", sal: "Cátion de base com ânion de ácido. Ex.: NaCl, CaCO₃.", oxido: "Binários com oxigênio. Ex.: CO₂, CaO." }[f]}</p></div>`).join("")}
  </div>
  <p class="aviso">Versão ${V}: o jogo completo com as 28 peças e as regras do capítulo, módulos para aprender, tabela periódica, quiz em cinco níveis, desafios químicos, partidas online, sala de aula ao vivo com campeonato e turmas, missões, ranking opcional, certificados, painel do professor, modelos de partida, moléculas em 3D, RA e RV no Aprender e, na versão 5.0, a mesa em 3D com tela cheia, o Laboratório 3D (com as vidrarias do LABQUIM), o átomo em camadas na tabela periódica e os cartões com QR Code e RA e, na versão 6.0, a validação no GEPTEC Valida, a auditoria de acessibilidade e o relatório científico.</p>`;
  OFF.preencher(main.querySelector("[data-instalar]"));   // botão Instalar e o selo "funciona sem internet"
}

/* ================= APRENDER: os módulos ficam em telas2.js; aqui, o treino rápido "qual é a função?" ================= */
let ultimaPergunta = null;
function novaPergunta() {
  const caixa = $("#treino"); if (!caixa) return;
  const ks = Object.keys(COMPOSTOS).filter(k => k !== ultimaPergunta), k = ks[Math.floor(Math.random() * ks.length)]; ultimaPergunta = k;
  caixa.innerHTML = `<p>Classifique a fórmula: <b style="font-size:1.6rem;font-family:Cambria,serif">${B(k)}</b></p>
    <div class="linha">${ORDEM_FUNCOES.map(f => `<button type="button" class="bt" data-f="${f}">${FUNCOES[f].simbolo} ${fnNome(f)}</button>`).join("")}</div>
    <p class="msg" aria-live="polite"></p><p class="nota" style="color:var(--suave)">Acertos: ${P.classificador.certos} de ${P.classificador.total}</p>`;
  caixa.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => {
    const certo = b.dataset.f === COMPOSTOS[k].funcao, c = COMPOSTOS[k];
    P.classificador.total++; if (certo) { P.classificador.certos++; ganharXP(2); } salvar();
    caixa.querySelector(".msg").innerHTML = `${certo ? "✅ Isso!" : `💡 Ainda não: é ${c.funcao === "base" ? "uma" : "um"} ${fnNome(c.funcao).toLowerCase()}.`} ${B(k)}, ${c.nome.toLowerCase()}: ${c.porque} <button type="button" class="bt mini" id="proxima">Próxima</button>`;
    caixa.querySelectorAll("[data-f]").forEach(x => (x.disabled = true));
    $("#proxima").addEventListener("click", novaPergunta); $("#proxima").focus();
  }));
}

/* ================= REGRAS ================= */
function telaRegras() {
  main.innerHTML = `<h1>Como jogar</h1>
  <p class="lead">As regras do Capítulo 04, como o jogo digital as aplica.</p>
  <p><button type="button" class="bt" id="ouvirRegras">🔊 Ouvir as regras</button></p>
  <h2 class="sr">As regras</h2><div class="grade">
   <div class="cartao"><h3>🧩 As peças</h3><p>São <b>28 peças</b>. Cada uma tem duas pontas: numa, o <b>nome de uma função</b> (Ácido, Base, Sal ou Óxido); na outra, uma <b>fórmula</b>. A função escrita <b>não</b> é a da fórmula da mesma peça.</p></div>
   <div class="cartao"><h3>🔗 O encaixe</h3><p>Uma ponta com <b>nome de função</b> recebe uma <b>fórmula dessa função</b>. Uma ponta com <b>fórmula</b> recebe o <b>nome da função</b> dela. Ex.: na ponta "Ácido", encaixa o HNO₃; na ponta CO₂, encaixa "Óxido".</p></div>
   <div class="cartao"><h3>🃏 A distribuição</h3><p>De 2 a 4 jogadores, <b>6 peças</b> para cada um. As que sobram ficam no <b>dorme</b>, viradas para baixo, e só são mostradas no fim da rodada. Com 4 jogadores, sobram 4.</p></div>
   <div class="cartao"><h3>▶️ A vez</h3><p>Quem começa é sorteado (ou decidido no pedra, papel e tesoura) e sai com <b>qualquer peça</b>. Nas rodadas seguintes, começa quem ganhou a anterior. Sem jogada possível, <b>passa a vez</b>.</p></div>
   <div class="cartao"><h3>🏁 O fim da rodada</h3><p>Quem <b>bate</b> (fica sem peças) ganha a rodada. Se ninguém mais consegue jogar, o jogo <b>fecha</b>: ganha quem tem <b>menos pontos</b> nas peças da mão.</p></div>
   <div class="cartao"><h3>🔒 O fechamento forçado</h3><p>Quem fecha o jogo tendo outra jogada possível precisa ter <b>menos pontos</b> que todos os adversários. Se empatar ou tiver mais, <b>perde</b>.</p></div>
   <div class="cartao"><h3>🔢 Os pontos das peças</h3><p>Soma-se o <b>número atômico (Z)</b> dos elementos da fórmula. Ex.: H₂SO₄ = H (1) + S (16) + O (8) = 25. Antes da partida, escolha se os índices multiplicam: 2×1 + 16 + 4×8 = 50.</p></div>
   <div class="cartao"><h3>🏆 A partida</h3><p>Cada rodada vencida vale <b>1 ponto</b>. Ganha a partida quem chegar primeiro à meta, de <b>3 a 6 pontos</b>. Não há "batida de carro" nem "batida cruzada".</p></div>
  </div>
  <h2>Adaptações do jogo digital</h2><ul>${AUDITORIA.filter(a => a.tipo === "Adaptação de regra").map(a => `<li>${esc(a.texto)}</li>`).join("")}</ul>
  <p><a class="bt pri" href="#/jogar">🎲 Jogar agora</a> <a class="bt" href="https://doi.org/10.31692/978-85-85074-05-0.51-59" target="_blank" rel="noopener">📄 Capítulo 04 (DOI)</a> <a class="bt" href="${PDF_CAP}" target="_blank" rel="noopener">📥 Capítulo 04 em PDF</a></p>`;
  $("#ouvirRegras").addEventListener("click", () => ler([...main.querySelectorAll("h1, h2, h3, p, li")].filter(e => !e.closest("button, .linha")).map(e => e.textContent.trim()).filter(Boolean).join(". ")));
}

/* ================= BIBLIOTECA ================= */
const metal = el => !["H", "C", "N", "O", "F", "P", "S", "Cl", "I"].includes(el);
function telaBiblioteca() {
  const alvo = decodeURIComponent(location.hash.split("/")[2] || "");
  main.innerHTML = `<h1>Biblioteca de compostos</h1>
  <p class="lead">Os 28 compostos das peças: função, elementos, número atômico, massa molar, propriedades, usos e impactos. Fontes: Peruzzo e Canto (2006), Fonseca (2012) e o CRC Handbook of Chemistry and Physics (dados físicos).</p>
  <div class="linha" style="margin-bottom:.8rem"><label class="campo" style="flex:1 1 220px">Buscar<input type="search" id="busca" placeholder="Nome ou fórmula, ex.: sulfato"></label>
  <label class="campo" style="flex:0 1 200px">Função<select id="filtro"><option value="">Todas</option>${ORDEM_FUNCOES.map(f => `<option value="${f}">${FUNCOES[f].plural}</option>`).join("")}</select></label></div>
  <h2 class="sr">Compostos</h2><div class="grade" id="lista"></div>`;
  const mostrar = () => {
    const q = $("#busca").value.trim().toLowerCase(), f = $("#filtro").value;
    $("#lista").innerHTML = Object.entries(COMPOSTOS).filter(([k, c]) => (!f || c.funcao === f) && (!q || (k + " " + c.nome + " " + (c.usual || "")).toLowerCase().includes(q)))
      .map(([k, c]) => {
        const at = M.atomos(k), ionico = k === "NH4OH" ? "Solução aquosa de amônia (NH₃ + H₂O), representada como NH₄OH." :
          Object.keys(at).some(metal) ? "Composto iônico: a fórmula é uma <b>unidade de fórmula</b> de um retículo cristalino, não uma molécula isolada." : "Composto molecular.";
        const peca = PECAS.find(p => p.formula === k);
        return `<article class="cartao" id="c-${encodeURIComponent(k)}"><h3><span style="font-family:Cambria,serif;font-size:1.4rem">${B(k)}</span> · ${esc(c.nome)}</h3>
          <p>${selo(c.funcao)} ${esc(c.tipo)}${c.usual ? ` · <i>${esc(c.usual)}</i>` : ""}</p>
          <p>${esc(c.porque)}</p>
          <div class="linha" style="align-items:center">${MOLS.svg2D(k, { largura: 120 })}<a class="bt" href="#/aprender/moleculas/${encodeURIComponent(k)}">🧊 Ver em 3D, RA e RV</a></div>
          <div class="tabela"><table><thead><tr><th>Elemento</th><th>Z</th><th>Átomos</th></tr></thead><tbody>${Object.entries(at).map(([el, n]) => `<tr><td><a href="#/tabela/${el}">${el}</a> (${ELEMENTOS[el].nome})</td><td>${ELEMENTOS[el].z}</td><td>${n}</td></tr>`).join("")}</tbody></table></div>
          <p>Pontos da peça: <b>${M.pontosFormula(k)}</b> (elementos distintos) ou <b>${M.pontosFormula(k, "atomos")}</b> (com os índices). Massa molar: <b>${M.massaMolar(k).toFixed(2).replace(".", ",")} g/mol</b>.</p>
          <dl class="ficha"><dt>Estado (25 °C)</dt><dd>${esc(BIBLIO[k].estado)}</dd><dt>Propriedades</dt><dd>${esc(BIBLIO[k].prop)}</dd>
           <dt>🏠 Cotidiano</dt><dd>${esc(c.cotidiano)}</dd><dt>🏭 Indústria</dt><dd>${esc(BIBLIO[k].industria)}</dd>
           <dt>🌎 Ambiente</dt><dd>${esc(BIBLIO[k].ambiente)}</dd><dt>⚠️ Segurança</dt><dd>${esc(c.seguranca)}</dd>
           <dt>Representação</dt><dd>${ionico}</dd></dl>
          ${c.nota ? `<p class="aviso">📝 ${esc(c.nota)}</p>` : ""}
          <p style="color:var(--suave);font-size:.9rem">Está na peça ${peca.id}, junto com o nome "${fnNome(peca.rotulo)}".</p></article>`;
      }).join("") || `<p>Nenhum composto encontrado.</p>`;
  };
  $("#busca").addEventListener("input", mostrar); $("#filtro").addEventListener("change", mostrar); mostrar();
  if (alvo) { const el = document.getElementById("c-" + encodeURIComponent(alvo)); if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 50); }
}

/* ================= QUESTÕES DO CAPÍTULO ================= */
function telaQuestoes() {
  main.innerHTML = `<h1>Questões do capítulo</h1>
  <p class="lead">Os cinco exercícios complementares do Capítulo 04, com a fonte indicada no capítulo. Cada questão tem o comentário da resposta.</p>
  ${QUESTOES_CAPITULO.map((q, i) => `<section class="cartao" style="margin-bottom:.8rem" data-q="${i}"><h2 style="margin-top:0">${i + 1}ª questão <small style="color:var(--suave)">(${esc(q.fonte)})</small></h2>
    <p>${q.enunciado}</p><div class="alt">${q.alternativas.map((a, k) => `<button type="button" class="bt" data-k="${k}">${"abcde"[k]}) ${a}</button>`).join("")}</div><p class="msg" aria-live="polite"></p></section>`).join("")}`;
  main.querySelectorAll("[data-q]").forEach(sec => {
    const i = +sec.dataset.q, q = QUESTOES_CAPITULO[i];
    sec.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.k, certo = k === q.correta, primeira = !(i in P.questoes);
      if (primeira) { P.questoes[i] = certo; if (certo) ganharXP(XP.questao); if (Object.keys(P.questoes).length === QUESTOES_CAPITULO.length) ganharXP(XP.questoesTodas); salvar(); }
      sec.querySelectorAll("[data-k]").forEach(x => { x.classList.remove("certa", "errada"); });
      b.classList.add(certo ? "certa" : "errada");
      if (certo) sec.querySelector(`[data-k="${q.correta}"]`).classList.add("certa");
      sec.querySelector(".msg").innerHTML = `${certo ? "✅ Resposta certa." : "💡 Ainda não. Releia o comentário e tente de novo."} ${certo ? q.comentario : ""}${primeira ? "" : " <small>(só a primeira resposta conta no desempenho)</small>"}`;
    }));
  });
}

/* ================= DESEMPENHO ================= */
const CONQUISTAS = [
  ["🔗", "Primeiro encaixe", () => P.certos >= 1], ["🔥", "Três encaixes certos seguidos", () => P.melhorSequencia >= 3],
  ["🥇", "Primeira rodada vencida", () => P.rodadasVencidas >= 1], ["💥", "Bateu: ficou sem peças", () => P.batidas >= 1],
  ["🏆", "Primeira partida vencida", () => P.partidasVencidas >= 1],
  ["🧪", "As quatro funções: 10 encaixes certos em cada", () => ORDEM_FUNCOES.every(f => P.porFuncao[f].certos >= 10)],
  ["📝", "As 5 questões do capítulo certas", () => QUESTOES_CAPITULO.every((_, i) => P.questoes[i])],
  ["🎯", "20 classificações certas no treino", () => P.classificador.certos >= 20],
  ["❓", "Primeiro quiz concluído", () => P.quiz.sessoes >= 1], ["🎓", "80% ou mais num quiz do nível 5 (Mestre da Química)", () => (P.quiz.melhorNivel[5] || 0) >= 80],
  ["🧩", "10 desafios químicos resolvidos", () => P.desafios.feitos >= 10], ["⚗️", "10 fórmulas montadas", () => P.montagens >= 10],
  ["🧠", "10 justificativas científicas certas", () => P.justificativas >= 10], ["📚", "Exercícios de todos os módulos do Aprender", () => ["acido", "base", "sal", "oxido", "elementos", "ligacoes", "nox", "ph", "neutralizacao"].every(k => P.modulos[k])]
];
function relatorioTexto() {
  const lv = nivelXP(P.xp);
  const linhas = [
    "DOMINÓ INORGÂNICO DIGITAL — MEU DESEMPENHO", `GEPTEC · IFAL Campus Batalha · ${new Date().toLocaleString("pt-BR")}`,
    `Referência: ${CREDITOS.autores}, ${CREDITOS.doi}`, "",
    `XP: ${P.xp} (nível ${lv.n})`, `Partidas: ${P.partidas} (vencidas: ${P.partidasVencidas}) · Rodadas: ${P.rodadas} (vencidas: ${P.rodadasVencidas})`,
    `Encaixes certos: ${P.certos} · Tentativas recusadas: ${P.erros} · Maior sequência: ${P.melhorSequencia}`, "",
    "POR FUNÇÃO (encaixes certos / recusados)", ...ORDEM_FUNCOES.map(f => `  - ${fnNome(f)}: ${P.porFuncao[f].certos} / ${P.porFuncao[f].erros}`), "",
    "FÓRMULAS COM MAIS TENTATIVAS RECUSADAS", ...(Object.entries(P.errosFormula).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `  - ${B(k)}: ${n}`)), "",
    `Questões do capítulo certas (1ª resposta): ${Object.values(P.questoes).filter(Boolean).length} de ${QUESTOES_CAPITULO.length}`,
    `Treino de classificação: ${P.classificador.certos} de ${P.classificador.total}`,
    `Quiz: ${P.quiz.sessoes} concluído(s) · ${P.quiz.certos} de ${P.quiz.total} questões certas`,
    ...Object.entries(P.quiz.porTema).map(([t, v]) => `  - ${t}: ${v.c} de ${v.t}`),
    ...Object.entries(P.quiz.melhorNivel).map(([n, v]) => `  - melhor resultado no nível ${n}: ${v}%`),
    `Desafios resolvidos: ${P.desafios.feitos} · fórmulas montadas: ${P.montagens} · justificativas certas: ${P.justificativas}`, "",
    "ÚLTIMAS PARTIDAS", ...(P.historico.slice(0, 15).map(h => `  - ${h.data} · ${h.modo} · ${h.jogadores} jogadores · ${h.venceu ? "venceu" : "não venceu"} · placar ${h.placar}`))
  ];
  return linhas.join("\n");
}
function telaDesempenho() {
  const lv = nivelXP(P.xp);
  const pior = Object.entries(P.errosFormula).sort((a, b) => b[1] - a[1]).slice(0, 6);
  main.innerHTML = `<h1>Meu desempenho</h1>
  <p class="lead">O seu progresso fica salvo na sua conta. Usar os recursos de acessibilidade ou jogar sem pressa nunca tira pontos.</p>
  <h2 class="sr">Resumo</h2><div class="grade">
    <div class="cartao"><h3>⭐ ${P.xp} XP · nível ${lv.n}</h3><div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${lv.falta}" aria-valuenow="${lv.resto}" aria-label="Progresso até o próximo nível"><i style="width:${Math.round(lv.resto / lv.falta * 100)}%"></i></div><p>${lv.falta - lv.resto} XP para o nível ${lv.n + 1}.</p></div>
    <div class="cartao"><h3>🎲 Partidas</h3><p>${P.partidas} partidas (${P.partidasVencidas} vencidas) · ${P.rodadas} rodadas (${P.rodadasVencidas} vencidas)</p><p>Encaixes certos: <b>${P.certos}</b> · recusados: <b>${P.erros}</b> · maior sequência: <b>${P.melhorSequencia}</b></p></div>
  </div>
  <h2>Por função</h2><div class="tabela"><table><thead><tr><th>Função</th><th>Encaixes certos</th><th>Recusados</th><th>Acerto</th></tr></thead><tbody>
   ${ORDEM_FUNCOES.map(f => { const x = P.porFuncao[f], t = x.certos + x.erros; return `<tr><td>${selo(f)}</td><td>${x.certos}</td><td>${x.erros}</td><td>${t ? Math.round(x.certos / t * 100) + "%" : "—"}</td></tr>`; }).join("")}</tbody></table></div>
  <p style="color:var(--suave);font-size:.9rem">"Recusados" são as tentativas de encaixe que o jogo não aceitou. A rapidez das jogadas não entra nestes números.</p>
  <h2>Quiz e desafios</h2><div class="grade">
    <div class="cartao"><h3>❓ Quiz</h3><p>${P.quiz.sessoes} concluído(s) · ${P.quiz.certos} de ${P.quiz.total} questões certas</p>${Object.keys(P.quiz.melhorNivel).length ? `<p>Melhor por nível: ${Object.entries(P.quiz.melhorNivel).map(([n, v]) => `${n}: ${v}%`).join(" · ")}</p>` : ""}</div>
    <div class="cartao"><h3>🧩 Desafios</h3><p>${P.desafios.feitos} resolvido(s) · ${P.montagens} fórmula(s) montada(s) · ${P.justificativas} justificativa(s) certa(s)</p></div></div>
  ${Object.keys(P.quiz.porTema).length ? `<div class="tabela"><table><thead><tr><th>Tema do quiz</th><th>Certas</th><th>Acerto</th></tr></thead><tbody>${Object.entries(P.quiz.porTema).map(([t, v]) => `<tr><td>${esc(T2.nomeTema(t))}</td><td>${v.c} de ${v.t}</td><td>${Math.round(v.c / v.t * 100)}%</td></tr>`).join("")}</tbody></table></div>` : ""}
  ${pior.length ? `<h2>Para revisar</h2><p>${pior.map(([k, n]) => `<a href="#/biblioteca/${encodeURIComponent(k)}">${B(k)}</a> (${n})`).join(" · ")}</p>` : ""}
  ${PN.missoesHTML(P)}
  ${Object.keys(P.quiz.melhorNivel).length ? `<h2>Progresso por nível do quiz</h2>${G.barras(Object.entries(NIVEIS).map(([n, nv]) => ({ rotulo: `Nível ${n} · ${nv.nome}`, valor: P.quiz.melhorNivel[n] ?? null, detalhe: P.quiz.melhorNivel[n] != null ? "melhor resultado" : "ainda não feito", cor: G.COR.serie })), { titulo: "Melhor resultado em cada nível do quiz", vazio: "ainda não feito" })}` : ""}
  ${PN.xpTurma ? `<p class="msg">🏫 Os valores de XP seguem a personalização da turma <b>${esc(PN.xpTurma)}</b>.</p>` : ""}
  <section id="servidorDes"></section>
  <h2>Conquistas</h2><div class="grade">${CONQUISTAS.map(([e, t, f]) => `<div class="cartao medalha ${f() ? "tem" : ""}"><b aria-hidden="true">${e}</b><span>${t}${f() ? "" : " <small>(ainda não)</small>"}</span></div>`).join("")}</div>
  <h2>Relatório</h2><div class="linha"><button type="button" class="bt" id="copiar">📋 Copiar</button><button type="button" class="bt" id="baixar">⬇ Baixar .txt</button></div><p class="msg" aria-live="polite" id="relMsg"></p>`;
  $("#copiar").addEventListener("click", async () => { try { await navigator.clipboard.writeText(relatorioTexto()); $("#relMsg").textContent = "Relatório copiado."; } catch (e) { $("#relMsg").textContent = "O navegador não deixou copiar: use o Baixar."; } });
  $("#baixar").addEventListener("click", () => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([relatorioTexto()], { type: "text/plain;charset=utf-8" }));
    a.download = "desempenho-domino-inorganico.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); $("#relMsg").textContent = "Relatório baixado.";
  });
  PN.secaoServidor($("#servidorDes"));
}

/* ================= SOBRE ================= */
function telaSobre() {
  main.innerHTML = `<h1>Sobre o projeto</h1>
  <div class="cartao"><p><b>Produto original:</b> ${CREDITOS.produto}<br><b>Autores:</b> ${CREDITOS.autores}<br><b>Obra:</b> <i>${CREDITOS.obra}</i>, ${CREDITOS.capitulo}<br>
  <b>DOI:</b> <a href="${CREDITOS.doi}" target="_blank" rel="noopener">${CREDITOS.doi}</a><br><b>Capítulo em PDF:</b> <a href="${PDF_CAP}" target="_blank" rel="noopener">Capítulo 04 – Dominó Inorgânico (PDF, 2,2 MB)</a><br><b>Instituições do material original:</b> ${CREDITOS.instituicoes}<br>
  <b>Desenvolvimento digital:</b> ${CREDITOS.digital}<br><b>Linhas de Pesquisa:</b> Linha 1 – Tecnologias Educacionais e Jogos; Linha 4 – Recursos Didáticos e Inovação Pedagógica<br><b>Versão:</b> ${V}</p></div>
  <h2>Como citar</h2><p class="cartao">NASCIMENTO, A. M. S.; VIANA, K. S. L. Dominó Inorgânico. In: <i>${CREDITOS.obra}</i>. Capítulo 04, p. 51–59. DOI: 10.31692/978-85-85074-05-0.51-59. Versão digital: GEPTEC – IFAL Campus Batalha, 2026.</p>
  <h2>Auditoria científica das peças</h2><p>As correções e adaptações em relação ao jogo impresso:</p>
  <div class="tabela"><table><thead><tr><th>Peça</th><th>Tipo</th><th>O que foi feito</th></tr></thead><tbody>${AUDITORIA.map(a => `<tr><td>${a.peca ?? "—"}</td><td>${esc(a.tipo)}</td><td>${esc(a.texto)}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que já funciona (versão ${V})</h2><ul>
   <li>As 28 peças do capítulo, com a validação química de cada encaixe e a explicação dos erros.</li>
   <li>Partidas de 2 a 4 jogadores contra o computador (3 níveis) ou na mesma tela com colegas, com dorme, passe, batida, fechamento natural e forçado e meta de 3 a 6 pontos.</li>
   <li>Pontuação química pelos números atômicos, com os dois critérios, e o cálculo mostrado no fim de cada rodada.</li>
   <li>Modo treinamento (dicas, explicações na hora e desfazer), XP, conquistas e relatório de desempenho.</li>
   <li>Aprender antes de jogar: módulos de ácidos, bases, sais e óxidos e de elementos, ligações, número de oxidação, pH e indicadores e neutralização, com mapa mental, narração e exercícios comentados.</li>
   <li>Biblioteca dos 28 compostos com propriedades, usos industriais, impactos ambientais e segurança.</li>
   <li>Tabela periódica interativa (118 elementos), calculadora de pontos químicos e consulta durante a partida (o professor pode bloquear no modo clássico).</li>
   <li>Quiz inorgânico com cinco níveis (Explorador Químico a Mestre da Química), nove temas, mais de 250 questões com justificativa de cada alternativa; desafios químicos (corrente incompleta, peça misteriosa, montagem de fórmulas, classificação com justificativa e conta dos pontos).</li>
   <li>As questões do capítulo e a autoavaliação.</li>
   <li>Partidas online de 2 a 4 jogadores, cada um no seu aparelho: o servidor embaralha, guarda as mãos e confere cada jogada; quem cai volta pelo código e reencontra o lugar e as peças.</li>
   <li>Sala de aula ao vivo: o professor distribui a turma em mesas simultâneas, acompanha as jogadas, pausa, manda orientações, faz perguntas relâmpago e exporta os resultados (CSV); campeonato com regulamento (rodadas, pontos por vitória, mesas por pontuação).</li>
   <li>Turmas com código, perfil de professor aprovado pelo administrador e resumo das partidas de cada estudante.</li>
   <li>Missões diárias e semanais, troféus, progresso por nível do quiz, metas coletivas da turma, ranking opcional (o estudante escolhe se o nome aparece) e certificados de participação com código de verificação.</li>
   <li>Painel do professor: filtros por turma, estudante, período e modalidade; acerto por função, compostos com mais recusas, evolução semanal, mapa de calor e estudo individual; relatórios em PDF, Excel e CSV.</li>
   <li>Moléculas e cristais das 28 substâncias em 3D, com realidade aumentada (câmera, WebXR ou AR Quick Look) e realidade virtual (óculos de celular, visor WebXR ou tela inteira), desenho 2D e descrição em texto; 11 situações do cotidiano ilustradas e animadas.</li>
   <li>Versão 5.0: mesa da partida em tela cheia, com tamanho das peças ajustável e mesa em 3D (RA e RV); Laboratório 3D com dissociação, ionização, neutralização e óxido + água em etapas (com versão 2D), bancada com as vidrarias 3D do LABQUIM (indicadores, papel de tornassol, pHmetro e condutividade) e escala de pH em tubos de ensaio; as 28 peças em 3D; átomo de cada um dos 118 elementos com as camadas eletrônicas e os elétrons em movimento (2D e 3D); 28 cartões para imprimir com QR Code e marcador de RA, e leitor pela câmera. Foto e gravação da cena (administrador) em todo 3D, RA e RV.</li>
   <li>Personalização docente: valores de XP e ranking por turma, e modelos de partida (peças escolhidas, tamanho da mão, meta, regras e objetivo pedagógico) para sala, mesa online e jogo contra o computador.</li>
   <li>Versão 6.0: validação no GEPTEC Valida (12 questões autorais para o pré e o pós-teste, lista de dificuldades em funções inorgânicas e checklist de acessibilidade WCAG 2.2 e DUA para especialistas e NAPNE), página de validação com os resultados publicados, auditoria automática de acessibilidade das telas e relatório científico em Word e PDF.</li></ul>
  <h2>Ainda não implementado (próximas versões)</h2><ul>
   <li>Perfis de pesquisador e de visitante; campeonatos entre turmas e instituições.</li>
   <li>Baralhos de peças dos níveis 4 e 5 (o quiz já cobre esses níveis), modo cooperativo e QuimiGuia (assistente).</li>
   <li>Vídeos em Libras gravados e validados, versão completa em linguagem simples e modo próprio de baixa estimulação visual.</li>
   <li>Teste com pessoas usuárias de leitor de tela e teste da RA e da RV em celulares reais.</li></ul>`;
}

/* ================= JOGAR ================= */
let J = null;          // { cfg, partida, rodada, humanos, nomes, modo, ... }
let timerBot = null;
const pararBots = () => { clearTimeout(timerBot); timerBot = null; };
const NIVEL = { facil: "Fácil", medio: "Médio", dificil: "Difícil" };
let CFG = { modo: "classico", jogadores: 4, nivel: "medio", meta: 3, criterio: "distintos", empate: "ninguem", explicacao: "agora", inicio: "sorteio", consulta: "livre", nomes: ["", "", "", ""] };
try { const c = JSON.parse(localStorage.getItem("domino_cfg") || "null"); if (c) CFG = { ...CFG, ...c }; } catch (e) {}

function telaJogar() {
  if (J && J.partida && J.partida.vencedor === null && J.rodada && !J.rodada.fim) return desenharMesa();
  const r = (n, v, t, atual) => `<label><input type="radio" name="${n}" value="${v}" ${String(atual) === String(v) ? "checked" : ""}> ${t}</label>`;
  main.innerHTML = `<h1>Jogar agora</h1>
  <form id="cfg" class="grade" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">
   <fieldset><legend>Modo</legend><div class="opcoes">
     ${r("modo", "classico", "🎲 Clássico", CFG.modo)}${r("modo", "treino", "🧭 Treinamento", CFG.modo)}${r("modo", "mesa", "👥 Mesa compartilhada", CFG.modo)}</div>
     <p style="font-size:.9rem;color:var(--suave)" id="modoTxt"></p></fieldset>
   <fieldset><legend>Jogadores</legend><div class="opcoes">${[2, 3, 4].map(n => r("jogadores", n, n, CFG.jogadores)).join("")}</div>
     <div id="nomes" class="linha" style="margin-top:.5rem"></div></fieldset>
   <fieldset id="fsNivel"><legend>Adversários do computador</legend><div class="opcoes">${Object.entries(NIVEL).map(([k, t]) => r("nivel", k, t, CFG.nivel)).join("")}</div></fieldset>
   <fieldset><legend>Meta da partida</legend><div class="opcoes">${[3, 4, 5, 6].map(n => r("meta", n, `${n} pontos`, CFG.meta)).join("")}</div></fieldset>
   <fieldset><legend>Pontos das peças (número atômico)</legend><div class="opcoes">${r("criterio", "distintos", "Soma dos Z dos elementos", CFG.criterio)}${r("criterio", "atomos", "Soma dos Z × número de átomos", CFG.criterio)}</div>
     <p style="font-size:.9rem;color:var(--suave)">Ex.: H₂SO₄ vale 25 no primeiro critério e 50 no segundo.</p></fieldset>
   <fieldset><legend>Empate no fechamento</legend><div class="opcoes">${r("empate", "ninguem", "Rodada sem vencedor", CFG.empate)}${r("empate", "menos_pecas", "Vence quem tem menos peças", CFG.empate)}</div></fieldset>
   <fieldset id="fsExp"><legend>Explicação dos erros</legend><div class="opcoes">${r("explicacao", "agora", "Na hora", CFG.explicacao)}${r("explicacao", "fim", "Só no fim da rodada", CFG.explicacao)}</div></fieldset>
   <fieldset id="fsCons"><legend>Consulta à tabela periódica na partida</legend><div class="opcoes">${r("consulta", "livre", "Liberada", CFG.consulta)}${r("consulta", "bloqueada", "Bloqueada (partida avaliativa)", CFG.consulta)}</div>
     <p style="font-size:.9rem;color:var(--suave)">No treinamento, a consulta fica sempre liberada.</p></fieldset>
   <fieldset><legend>Quem começa</legend><div class="opcoes">${r("inicio", "sorteio", "Sorteio", CFG.inicio)}${r("inicio", "ppt", "Pedra, papel e tesoura", CFG.inicio)}</div></fieldset>
  </form>
  <p class="linha" style="margin-top:1rem"><button type="button" class="bt pri" id="comecar">▶ Começar a partida</button> <a class="bt" href="#/regras">📜 Regras</a></p>
  <div id="modelosJogo"></div>`;
  PN.modelosParaJogar($("#modelosJogo"), jogarModelo, +consultaRota().get("modelo") || 0);
  const f = $("#cfg");
  const atualizar = () => {
    const d = Object.fromEntries(new FormData(f));
    const modo = d.modo, n = +d.jogadores;
    $("#modoTxt").textContent = { classico: "Você contra o computador, como no capítulo.", treino: "Contra o computador, com dicas, explicações na hora e desfazer. Sem pressa.", mesa: "Todos jogam no mesmo aparelho, um de cada vez. As peças de cada um ficam escondidas até a sua vez." }[modo];
    $("#fsNivel").hidden = modo === "mesa"; $("#fsExp").hidden = modo === "treino"; $("#fsCons").hidden = modo === "treino";
    $("#nomes").innerHTML = modo === "mesa" ? Array.from({ length: n }, (_, j) => `<label class="campo" style="flex:1 1 120px">Jogador ${j + 1}<input type="text" maxlength="20" data-nome="${j}" value="${esc(CFG.nomes[j] || "")}" placeholder="Jogador ${j + 1}"></label>`).join("") : "";
  };
  f.addEventListener("change", atualizar); atualizar();
  $("#comecar").addEventListener("click", () => {
    const d = Object.fromEntries(new FormData(f));
    CFG = { ...CFG, modo: d.modo, jogadores: +d.jogadores, nivel: d.nivel, meta: +d.meta, criterio: d.criterio, empate: d.empate, explicacao: d.modo === "treino" ? "agora" : d.explicacao, inicio: d.inicio, consulta: d.consulta || "livre",
      nomes: [...f.querySelectorAll("[data-nome]")].map(i => i.value.trim()).concat(CFG.nomes.slice(4)).slice(0, 4) };
    try { localStorage.setItem("domino_cfg", JSON.stringify(CFG)); } catch (e) {}
    MODELO = null; iniciarPartida();
  });
}

/* partida preparada pelo professor (modelo): contra o computador, nível médio, com as peças e as regras do modelo */
let MODELO = null;
function jogarModelo(m) {
  const c = m.cfg || {};
  MODELO = m;
  CFG = { ...CFG, modo: "classico", nivel: "medio", jogadores: c.jogadores || 2, meta: c.meta || 3, criterio: c.criterio || "distintos", empate: c.empate || "ninguem",
    explicacao: c.explicacoes === "fim" ? "fim" : "agora", consulta: c.consulta === "bloqueada" ? "bloqueada" : "livre", inicio: "sorteio" };
  iniciarPartida();
}
function iniciarPartida() {
  const n = CFG.jogadores, mesa = CFG.modo === "mesa";
  const bar = MODELO ? M.baralho(MODELO.cfg.pecas, MODELO.cfg.porMao || 6, n) : { porMao: 6 };
  const humanos = Array.from({ length: n }, (_, j) => mesa || j === 0);
  const nomes = Array.from({ length: n }, (_, j) => mesa ? (CFG.nomes[j] || `Jogador ${j + 1}`) : j === 0 ? "Você" : `Computador ${j}`);
  J = { cfg: { jogadores: n, criterio: CFG.criterio, empate: CFG.empate, meta: CFG.meta, ...bar }, modo: CFG.modo, modelo: MODELO, nivel: CFG.nivel, humanos, nomes,
        partida: null, rodada: null, sel: null, seq: 0, pendentes: [], desfazer: null, mostrarMao: !mesa, ultimoHumano: null, erroAgora: CFG.explicacao === "agora", fimRodada: null, contar: !mesa,
        consulta: CFG.modo === "treino" || CFG.consulta !== "bloqueada" };
  if (CFG.inicio === "ppt") return telaPPT();
  const comeca = Math.floor(Math.random() * n);
  comecarRodadas(comeca, `Sorteio: começa ${nomes[comeca]}.`);
}
function comecarRodadas(comeca, msg) {
  J.partida = M.novaPartida(J.cfg, comeca);
  novaRodadaJogo(msg);
}
function telaPPT() {
  const n = J.cfg.jogadores, OP = { pedra: "✊", papel: "✋", tesoura: "✌️" };
  let vivos = [...Array(n).keys()], escolhas = {}, k = 0, log = [];
  const passo = () => {
    while (k < vivos.length && !J.humanos[vivos[k]]) { escolhas[vivos[k]] = Object.keys(OP)[Math.floor(Math.random() * 3)]; k++; }
    if (k >= vivos.length) {
      log.push(vivos.map(j => `${J.nomes[j]} ${OP[escolhas[j]]}`).join(" · "));
      const ficam = M.pptRodada(escolhas);
      vivos = ficam; escolhas = {}; k = 0;
      if (vivos.length === 1) return comecarRodadas(vivos[0], `Pedra, papel e tesoura: ${log.join(" | ")}. Começa ${J.nomes[vivos[0]]}.`);
    }
    const j = vivos[k];
    main.innerHTML = `<h1>Pedra, papel e tesoura</h1><p>${log.length ? log.map(esc).join("<br>") + "<br>Empate entre os que sobraram: de novo." : "Quem vencer começa a partida."}</p>
      <p><b>${esc(J.nomes[j])}</b>, escolha${J.modo === "mesa" ? " (sem os outros verem)" : ""}:</p>
      <div class="ppt">${Object.entries(OP).map(([o, e]) => `<button type="button" class="bt" data-o="${o}" aria-label="${o}">${e}</button>`).join("")}</div>`;
    main.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => { escolhas[j] = b.dataset.o; k++; passo(); }));
  };
  passo();
}
function novaRodadaJogo(msg) {
  J.rodada = M.novaRodada(J.cfg, Math.random, J.partida.proximo);
  J.sel = null; J.pendentes = []; J.desfazer = null; J.fimRodada = null; J.msg = msg || `Rodada ${J.partida.rodadas.length + 1}: começa ${J.nomes[J.rodada.vez]}.`;
  J.ultimoHumano = null; J.mostrarMao = J.modo !== "mesa";
  desenharMesa(); seguir();
}

function seguir() {
  pararBots();
  const r = J.rodada;
  if (r.fim) return terminarRodada();
  if (!J.humanos[r.vez]) {
    timerBot = setTimeout(() => {
      const m = M.escolherJogada(r, r.vez, J.modo === "treino" ? "facil" : J.nivel);
      const quem = J.nomes[r.vez];
      if (m) { const p = M.PECA[m.id]; M.jogar(r, r.vez, m.id, m.lado); J.msg = `${quem} encaixou ${B(p.formula)} / ${fnNome(p.rotulo)} na ponta ${m.lado === "esq" ? "esquerda" : "direita"}.`; J.nova = m.id; }
      else { M.passar(r, r.vez); J.msg = `${quem} passou a vez.`; J.nova = null; }
      anunciar(J.msg); desenharMesa(); seguir();
    }, semMovimento() ? 250 : 900);
    return;
  }
  // vez de uma pessoa
  if (J.modo === "mesa" && J.ultimoHumano !== r.vez) { J.mostrarMao = false; desenharMesa(); return; }
  J.ultimoHumano = r.vez;
  desenharMesa();
}

function desenharMesa() {
  const r = J.rodada, p = J.partida, vez = r.vez, eu = J.humanos[vez] && !r.fim;
  const esq = M.pontaEsq(r), dir = M.pontaDir(r);
  const validas = eu ? M.jogadasValidas(r, vez) : [];
  if (J.modo === "mesa" && eu && !J.mostrarMao) {
    main.innerHTML = `<div class="capa-vez"><h1>Vez de ${esc(J.nomes[vez])}</h1><p>${esc(J.msg || "")}</p><p>Os outros jogadores, olhem para o outro lado. 🙈</p>
      <button type="button" class="bt pri" id="verMao">👀 Ver minhas peças</button></div>`;
    $("#verMao").addEventListener("click", () => { J.mostrarMao = true; J.ultimoHumano = vez; J.desfazer = null; desenharMesa(); });
    $("#verMao").focus(); return;
  }
  const dono = J.modo === "mesa" ? vez : 0;
  const sel = J.sel, selOk = lado => J.modo === "treino" && sel != null && validas.some(m => m.id === sel && m.lado === lado); // destaque da ponta certa: só no treinamento
  const pontaBt = (lado, pt) => `<button type="button" class="ponta ${selOk(lado) ? "alvo" : ""}" data-lado="${lado}" ${!eu || sel == null ? "disabled" : ""} aria-label="Encaixar na ponta ${lado === "esq" ? "esquerda" : "direita"}, que mostra ${pt ? falaLado(pt) : "nada"}">
     <span>${lado === "esq" ? "◀ ponta esquerda" : "ponta direita ▶"}</span>${pt ? (pt.tipo === "formula" ? `<b class="formula">${B(pt.valor)}</b>` : `<b>${FUNCOES[pt.valor].simbolo} ${fnNome(pt.valor)}</b>`) : "<b>—</b>"}</button>`;
  main.innerHTML = `
  <div class="linha" style="justify-content:space-between"><h1 style="margin:0">Rodada ${p.rodadas.length + 1}</h1>
    <div class="placar" aria-label="Placar">${J.nomes.map((nm, j) => `<span>${esc(nm)}: <b>${p.placar[j]}</b></span>`).join("")}<span>meta ${p.cfg.meta}</span></div></div>
  <div class="adversarios">${J.nomes.map((nm, j) => j === dono && J.modo !== "mesa" ? "" : `<div class="adv ${j === vez && !r.fim ? "davez" : ""}"><b>${esc(nm)}</b> ${j === vez && !r.fim ? "· joga agora" : ""}<br>${'<span class="costas" aria-hidden="true"></span>'.repeat(r.maos[j].length)}<span class="sr">${r.maos[j].length} peças</span> ${r.maos[j].length} peça(s)</div>`).join("")}
    <div class="adv">🛏️ Dorme: ${r.dorme.length} peça(s) ocultas</div></div>
  ${MESA.barraMesaHTML()}
  <section class="mesa" aria-label="Mesa">
    ${r.mesa.length ? `<div class="pontas">${pontaBt("esq", esq)}${pontaBt("dir", dir)}</div>` : ""}
    <div class="corrente" id="corrente">${r.mesa.length ? r.mesa.map(m => pecaHTML(M.PECA[m.id], { lados: m.lados, classe: "fixa" + (m.id === J.nova ? " nova" : ""), attrs: "tabindex='-1'" })).join("") :
      `<p class="mesa-vazia">${eu ? `${esc(J.nomes[vez])}, saia com qualquer peça: toque nela e depois em "Colocar na mesa".` : "Mesa vazia."}</p>`}</div>
    ${!r.mesa.length && eu ? `<p style="text-align:center"><button type="button" class="ponta" data-lado="dir" ${sel == null ? "disabled" : ""} style="margin:auto;max-width:320px;width:100%">Colocar na mesa</button></p>` : ""}
  </section>
  <p class="msg" id="msg">${esc(J.msg || "")}</p>
  ${J.retorno ? `<div class="aviso ${J.retorno.ok ? "ok" : "erro"}" id="retorno">${J.retorno.html}</div>` : ""}
  <h2 style="margin-top:.6rem">${J.modo === "mesa" ? `Peças de ${esc(J.nomes[dono])}` : "Suas peças"} ${eu ? "· sua vez" : ""}</h2>
  <div class="mao" id="mao" role="group" aria-label="Peças na mão">${r.maos[dono].map(id => pecaHTML(M.PECA[id], { grande: true, attrs: `data-id="${id}" aria-pressed="${sel === id}" ${eu ? "" : "disabled"}`, classe: J.dica && J.dica.includes(id) ? "dica" : "" })).join("") || "<p>Sem peças.</p>"}</div>
  <div class="linha nao-imprime" style="margin-top:.7rem">
    <button type="button" class="bt" id="passar" ${eu ? "" : "disabled"}>⏭ Passar a vez</button>
    ${J.modo === "treino" ? `<button type="button" class="bt" id="dica" ${eu ? "" : "disabled"}>💡 Dica</button><button type="button" class="bt" id="desfazerBt" ${J.ultimaJogadaHumana ? "" : "disabled"}>↩ Desfazer minha última jogada</button>` : ""}
    <button type="button" class="bt" id="lerMesa">🔊 Ler a mesa</button>
    ${J.consulta ? `<button type="button" class="bt" id="consultaBt">🔎 Consultar Z</button>` : ""}
    <button type="button" class="bt" id="sair">🚪 Sair da partida</button></div>`;
  MESA.ligarMesa(main, { mesa: r.mesa, nova: J.nova, redesenhar: desenharMesa, captura: () => J && J.rodada === r ? {
    titulo: `Rodada ${p.rodadas.length + 1}`, placar: J.nomes.map((nm, j) => `${nm}: ${p.placar[j]}`).join(" · ") + ` · meta ${p.cfg.meta} · dorme: ${r.dorme.length}`,
    mesa: r.mesa, pontas: [M.pontaEsq(r), M.pontaDir(r)], nova: ([...r.jogadas].reverse().find(a => a.tipo === "jogou") || {}).id ?? null,
    msg: J.msg || "", rotuloMao: J.modo === "mesa" ? null : "Suas peças", mao: J.modo === "mesa" ? [] : r.maos[dono].map(id => M.PECA[id]) } : null });
  J.nova = null;
  // seleção e encaixe (toque/teclado)
  main.querySelectorAll("#mao [data-id]").forEach(b => {
    b.addEventListener("click", () => { J.sel = J.sel === +b.dataset.id ? null : +b.dataset.id; J.retorno = null; desenharMesa(); const nb = main.querySelector(`#mao [data-id="${b.dataset.id}"]`); nb && nb.focus(); });
    ligarArraste(b);
  });
  main.querySelectorAll("[data-lado]").forEach(b => b.addEventListener("click", () => tentar(b.dataset.lado)));
  const bp = $("#passar"); bp && bp.addEventListener("click", () => {
    const x = M.passar(r, vez);
    if (!x.ok) { J.retorno = { ok: false, html: `💡 ${esc(x.erro)} Procure uma peça que encaixe numa das pontas.` }; return desenharMesa(); }
    J.msg = `${J.nomes[vez]} passou a vez.`; J.sel = null; J.retorno = null; J.dica = null; anunciar(J.msg); seguir();
  });
  const bd = $("#dica"); bd && bd.addEventListener("click", () => {
    J.dica = [...new Set(validas.map(m => m.id))]; P.dicas = (P.dicas || 0) + 1;
    J.retorno = { ok: true, html: J.dica.length ? `💡 ${J.dica.length} peça(s) suas encaixam: estão destacadas. Pense na função de cada fórmula da mesa e das suas peças.` : "💡 Nenhuma peça sua encaixa agora: passe a vez." };
    desenharMesa();
  });
  const bdz = $("#desfazerBt"); bdz && bdz.addEventListener("click", () => {
    if (!J.ultimaJogadaHumana) return;
    pararBots(); J.rodada = J.ultimaJogadaHumana; J.ultimaJogadaHumana = null; J.sel = null; J.dica = null;
    J.msg = "Jogada desfeita: é a sua vez de novo."; J.retorno = null; desenharMesa();
  });
  $("#lerMesa").addEventListener("click", () => {
    const t = r.mesa.length ? `Na mesa, ${r.mesa.length} peças. Ponta esquerda: ${falaLado(esq)}. Ponta direita: ${falaLado(dir)}.` : "A mesa está vazia.";
    const mao = r.maos[dono].map(id => { const pc = M.PECA[id]; return `${fnNome(pc.rotulo)} e ${M.bonita(pc.formula)}`; }).join("; ");
    ler(`${t} Suas peças: ${mao}.`); anunciar(t);
  });
  const bc = $("#consultaBt"); bc && bc.addEventListener("click", () => T2.abrirConsulta([...r.mesa.map(m => M.PECA[m.id].formula), ...r.maos[dono].map(id => M.PECA[id].formula)]));
  $("#sair").addEventListener("click", () => { if (confirm("Sair da partida? Ela não será contada.")) { pararBots(); J = null; desenhar(); } });
}

function tentar(lado) {
  const r = J.rodada, vez = r.vez, id = J.sel;
  if (id == null || !J.humanos[vez]) return;
  const antes = M.clonar(r), p = M.PECA[id];
  const ponta = !r.mesa.length ? null : lado === "esq" ? M.pontaEsq(r) : M.pontaDir(r);
  const x = M.jogar(r, vez, id, lado);
  if (!x.ok) {
    if (x.explicacao) {
      if (J.contar) {
        P.erros++; const fEsperada = ponta.tipo === "funcao" ? ponta.valor : M.funcaoDe(ponta.valor);
        P.porFuncao[fEsperada].erros++; const k = ponta.tipo === "funcao" ? p.formula : ponta.valor; P.errosFormula[k] = (P.errosFormula[k] || 0) + 1; salvar();
      }
      J.seq = 0;
      if (J.erroAgora) J.retorno = { ok: false, html: `🧪 Esse encaixe não vale. ${esc(x.explicacao)}` };
      else { J.pendentes.push(x.explicacao); J.retorno = { ok: false, html: "🧪 Esse encaixe não vale. Tente outra peça ou a outra ponta. A explicação aparece no fim da rodada." }; }
    } else J.retorno = { ok: false, html: esc(x.erro) };
    anunciar("Encaixe não aceito."); return desenharMesa();
  }
  // encaixe certo
  if (J.contar && ponta) {
    const f = ponta.tipo === "funcao" ? ponta.valor : M.funcaoDe(ponta.valor);
    P.certos++; P.porFuncao[f].certos++; ganharXP(XP.encaixe); J.seq++; P.melhorSequencia = Math.max(P.melhorSequencia, J.seq);
    if (J.seq % 3 === 0) ganharXP(XP.sequencia3);
    salvar();
  }
  J.ultimaJogadaHumana = J.modo === "treino" ? antes : null;
  const porque = ponta ? (ponta.tipo === "funcao" ? `${B(p.formula)} é ${ponta.valor === "base" ? "uma" : "um"} ${fnNome(ponta.valor).toLowerCase()}.` : `${B(ponta.valor)} é ${M.funcaoDe(ponta.valor) === "base" ? "uma" : "um"} ${fnNome(M.funcaoDe(ponta.valor)).toLowerCase()}.`) : "";
  J.msg = `${J.nomes[vez]} encaixou ${B(p.formula)} / ${fnNome(p.rotulo)}. ${porque}`;
  J.retorno = J.modo === "treino" && ponta ? { ok: true, html: `✅ Encaixe certo! ${porque} ${esc(COMPOSTOS[ponta.tipo === "funcao" ? p.formula : ponta.valor].porque)}` } : null;
  J.sel = null; J.dica = null; J.nova = id; J.ultimoHumano = J.modo === "mesa" ? vez : J.ultimoHumano;
  anunciar(J.msg); desenharMesa(); seguir();
}

/* arrastar e soltar (o toque e o teclado continuam valendo) */
function ligarArraste(b) {
  let fantasma = null, ini = null;
  b.addEventListener("pointerdown", e => { if (b.disabled || e.button > 0) return; ini = { x: e.clientX, y: e.clientY }; });
  b.addEventListener("pointermove", e => {
    if (!ini) return;
    if (!fantasma && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 12) {
      J.sel = +b.dataset.id; fantasma = b.cloneNode(true); fantasma.classList.add("arrastando"); document.body.appendChild(fantasma);
      b.setPointerCapture(e.pointerId);
      main.querySelectorAll(".ponta").forEach(pt => { pt.disabled = false; });
    }
    if (fantasma) { fantasma.style.left = e.clientX + "px"; fantasma.style.top = e.clientY + "px"; }
  });
  const fim = e => {
    if (fantasma) {
      fantasma.remove(); fantasma = null;
      const alvo = document.elementFromPoint(e.clientX, e.clientY), pt = alvo && alvo.closest("[data-lado]");
      ini = null;
      if (pt) return tentar(pt.dataset.lado);
      desenharMesa(); return;
    }
    ini = null;
  };
  b.addEventListener("pointerup", fim); b.addEventListener("pointercancel", () => { if (fantasma) fantasma.remove(); fantasma = null; ini = null; });
}

function terminarRodada() {
  const r = J.rodada, p = J.partida;
  const res = M.registrarRodada(p, r);
  const dono = J.modo === "mesa" ? null : 0;
  if (J.contar) {
    P.rodadas++; if (res.vencedor === 0) { P.rodadasVencidas++; ganharXP(XP.rodada); if (r.fim.como === "bateu") P.batidas++; }
    if (p.vencedor !== null) {
      P.partidas++; if (p.vencedor === 0) { P.partidasVencidas++; ganharXP(XP.partida); }
      P.historico.unshift({ data: new Date().toLocaleDateString("pt-BR"), modo: { classico: "clássico", treino: "treinamento" }[J.modo] || J.modo, jogadores: J.cfg.jogadores, venceu: p.vencedor === 0, placar: p.placar.join("×") });
    }
    salvar();
  }
  const como = r.fim.como === "bateu" ? `${J.nomes[r.fim.quem]} bateu: ficou sem peças.` : `O jogo fechou: ninguém mais conseguia jogar. ${r.fim.forcado ? `Foi um fechamento forçado por ${J.nomes[r.fim.quem]}, que tinha outra jogada.` : "Foi um fechamento natural."}`;
  const det = id => { const pc = M.PECA[id], d = M.detalhePontos(pc.formula, J.cfg.criterio); return `${B(pc.formula)} = ${d.map(x => `${x.el} ${x.n > 1 ? x.n + "×" : ""}${x.z}`).join(" + ")} = <b>${M.pontosFormula(pc.formula, J.cfg.criterio)}</b>`; };
  const venceu = res.vencedor === null ? "Rodada sem vencedor (empate)." : `🏅 ${J.nomes[res.vencedor]} venceu a rodada (${res.motivo}).`;
  main.innerHTML = `<h1>Fim da rodada ${p.rodadas.length}</h1>
   <p class="aviso ok"><b>${esc(como)}</b><br>${esc(venceu)}${res.vencedor !== null && r.fim.como !== "bateu" ? ` Leva ${res.levou} pontos químicos dos adversários.` : ""}</p>
   <h2>Pontos das peças na mão <small style="color:var(--suave)">(${J.cfg.criterio === "atomos" ? "Z × número de átomos" : "soma dos Z dos elementos"})</small></h2>
   <div class="tabela"><table><thead><tr><th>Jogador</th><th>Peças que sobraram</th><th>Total</th></tr></thead><tbody>
    ${J.nomes.map((nm, j) => `<tr><td>${esc(nm)}</td><td>${r.maos[j].map(det).join("<br>") || "—"}</td><td><b>${res.pontos[j]}</b></td></tr>`).join("")}</tbody></table></div>
   <h2>🛏️ O dorme</h2><div class="mao">${res.dorme.map(id => pecaHTML(M.PECA[id], { classe: "fixa", attrs: "tabindex='-1'" })).join("") || "<p>Sem peças no dorme.</p>"}</div>
   ${J.pendentes.length ? `<h2>As explicações dos encaixes recusados</h2><ul>${J.pendentes.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
   <h2>Placar</h2><p class="placar">${J.nomes.map((nm, j) => `<span>${esc(nm)}: <b>${p.placar[j]}</b> · ${p.quimicos[j]} pts químicos</span>`).join("")}<span>meta ${p.cfg.meta}</span></p>
   ${p.vencedor !== null ? `<p class="aviso ok" style="font-size:1.15rem">🏆 <b>${esc(J.nomes[p.vencedor])} venceu a partida!</b></p>` : ""}
   <p class="linha">${p.vencedor === null ? `<button type="button" class="bt pri" id="prox">▶ Próxima rodada</button>` : `<button type="button" class="bt pri" id="nova">🔁 Nova partida</button>`}
     <a class="bt" href="#/desempenho">📊 Meu desempenho</a></p>`;
  ler(`${como} ${venceu}`);
  const bp = $("#prox"); bp && bp.addEventListener("click", () => novaRodadaJogo());
  const bn = $("#nova"); bn && bn.addEventListener("click", () => { const m = J.modelo; J = null; if (m) jogarModelo(m); else desenhar(); });
  (bp || bn).focus();
}

T2.iniciar({ main, P: () => P, salvar, ganharXP, selo, pecaHTML, ler, novaPergunta });
O.iniciar({ main, P: () => P, salvar, ganharXP, selo, pecaHTML, falaLado, ler, anunciar, abrirConsulta: T2.abrirConsulta });
PN.iniciar({ main });
T3.iniciar({ main, ler, ganharXP, salvar });
T4.iniciar({ main, versao: V });
/* XP definido pelo professor na turma: aplicado ao entrar e a cada login */
const xpTurma = () => PN.aplicarXPdaTurma().then(() => { if (rotaAtual() === "desempenho") desenhar(); });
addEventListener("geptec:login", xpTurma); xpTurma();
desenhar(); chipXP();
