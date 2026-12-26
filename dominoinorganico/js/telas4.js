/* =========================================================
   Dominó Inorgânico · versão 6.0: validação científica
   Rotas: #/validacao · #/acessibilidade · #/relatorio (administrador)
   - Validação: os instrumentos do GEPTEC Valida usados no Dominó, o CEALE aplicado, a ética
     e os resultados que a coordenação publicou (nada é mostrado antes disso; nada é simulado).
   - Acessibilidade: o que o produto oferece (com a situação real de cada recurso) e a auditoria
     automática de todas as telas pelas WCAG 2.2 que dá para conferir por programa.
   - Relatório científico: junta identificação, método, auditoria científica, dados agregados do
     servidor, resultados publicados e a última auditoria; exporta em Word e PDF.
   ========================================================= */
import { FUNCOES, ORDEM_FUNCOES, AUDITORIA, CREDITOS } from "./dados.js?v=20261226m";
import * as M from "./motor.js?v=20261226m";
import * as G from "./graficos.js?v=20261226m";

let C = null;
export function iniciar(ctx) { C = ctx; }
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const B = M.bonita;
const API = new URL("../../api/", import.meta.url);
const ehAdmin = () => !!(window.GEPTEC_AUTH && GEPTEC_AUTH.usuario && GEPTEC_AUTH.usuario.admin);
const hoje = () => new Date().toLocaleDateString("pt-BR");
async function pegar(url) {
  let r;
  try { r = await fetch(url, { credentials: "same-origin", headers: { Accept: "application/json" } }); }
  catch (e) { throw Object.assign(new Error("Sem conexão com o servidor."), { status: 0 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || String(j.success) !== "true") throw Object.assign(new Error(j.message || `Erro ${r.status} no servidor.`), { status: r.status });
  return j;
}
const validaProduto = () => pegar(new URL("valida.php?a=produto&p=domino", API)).then(j => j.produto);

/* gerador de arquivos do GEPTEC Valida (Word, PDF, CSV) */
let exp = null;
const EXP = () => exp || (exp = new Promise((ok, no) => {
  if (window.GV_EXP) return ok(window.GV_EXP);
  const s = document.createElement("script"); s.src = new URL("../../valida/exportar.js?v=1", import.meta.url).href;
  s.onload = () => window.GV_EXP ? ok(window.GV_EXP) : no(new Error("gerador indisponível"));
  s.onerror = () => { exp = null; no(new Error("Não foi possível carregar o gerador de arquivos. Verifique a conexão.")); };
  document.head.appendChild(s);
}));
const csv = (cab, linhas) => "\ufeff" + [cab, ...linhas].map(l => l.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
function baixarTexto(txt, nome, tipo = "text/csv;charset=utf-8") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = nome;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* no celular as tabelas .tab viram cartões: cada célula ganha o nome da coluna e os papéis ARIA de tabela */
export function cartoesTabela(raiz) {
  raiz.querySelectorAll("table.tab").forEach(tb => {
    const cab = [...tb.querySelectorAll("thead th")].map(th => th.textContent.trim());
    tb.setAttribute("role", "table"); tb.querySelectorAll("thead, tbody").forEach(g => g.setAttribute("role", "rowgroup"));
    tb.querySelectorAll("tr").forEach(tr => { tr.setAttribute("role", "row"); [...tr.children].forEach((c, i) => {
      c.setAttribute("role", c.closest("thead") ? "columnheader" : c.tagName === "TH" ? "rowheader" : "cell");
      if (!c.closest("thead") && i > 0 && cab[i]) c.dataset.rot = cab[i]; }); });
  });
}
/* =================== O QUE É AVALIADO (spec §20) =================== */
export const INSTRUMENTOS = [
  { o: "Engajamento e experiência de jogo", inst: "E-GameFlow", etapa: "4b", quem: "Estudantes", ana: "Concordância por item e por elemento; alfa de Cronbach por elemento." },
  { o: "Zona de Interação do Flow (ZIF)", inst: "E-GameFlow (elementos)", etapa: "4b", quem: "Estudantes", ana: "Elemento na ZIF com ≥ 80% de respostas favoráveis; de 60% a 80%, mediação docente; abaixo, revisão." },
  { o: "Ciclo de Experiência (CEALE)", inst: "As cinco etapas da aplicação", etapa: "4b", quem: "Turma e pesquisador", ana: "Antevisão, Preparação, Intervenção, Referendo e Reconstrução, com os instrumentos de cada uma." },
  { o: "Avaliação técnico-pedagógica", inst: "Juízes especialistas (até 3 rodadas Delphi)", etapa: "2", quem: "6 a 10 juízes", ana: "IVC-I ≥ 0,78, IVC da escala, kappa modificado e CVR crítico." },
  { o: "Acessibilidade", inst: "Checklist WCAG 2.2 AA e DUA + itens D6", etapa: "2", quem: "Especialistas e NAPNE", ana: "Frequência de “Atende” por critério; barreiras relatadas em texto. A auditoria automática desta página entra como apoio." },
  { o: "Usabilidade", inst: "System Usability Scale (SUS)", etapa: "4a", quem: "10 a 15 estudantes", ana: "Nota de 0 a 100; referência 68." },
  { o: "Aprendizagem conceitual", inst: "Pré-teste e pós-teste (12 questões autorais)", etapa: "4b", quem: "Estudantes, com o mesmo código", ana: "Ganho de Hake; teste pareado só quando os requisitos são atendidos." },
  { o: "Satisfação dos estudantes", inst: "Questionário dos estudantes e registro de sugestões", etapa: "4b", quem: "Estudantes", ana: "Concordância por item e respostas abertas." },
  { o: "Percepção dos professores", inst: "Avaliação dos professores", etapa: "3", quem: "10 a 20 professores", ana: "≥ 80% de concordância por item." },
  { o: "Validade semântica", inst: "Validação semântica", etapa: "4a", quem: "Estudantes do piloto", ana: "≥ 80% de compreensão de cada frase do jogo." }
];
export const CEALE_DOMINO = [
  { n: 1, nome: "Antevisão", oque: "Pré-teste com as 12 questões do Dominó e a lista de dificuldades em funções inorgânicas.", link: "" },
  { n: 2, nome: "Preparação", oque: "Módulos do Aprender, Biblioteca, Tabela periódica e Laboratório 3D, focando as lacunas da Antevisão.", link: "#/aprender" },
  { n: 3, nome: "Intervenção Lúdica Tecnológica", oque: "Partidas no modo clássico, online ou na Sala ao vivo, depois da leitura das regras.", link: "#/aovivo" },
  { n: 4, nome: "Referendo", oque: "Pós-teste com as mesmas questões e o mesmo código pessoal do pré-teste.", link: "" },
  { n: 5, nome: "Reconstrução Conceitual", oque: "E-GameFlow, sugestões, autoavaliação e conversa sobre o que mudou.", link: "" }
];

export async function telaValidacao(main) {
  main.innerHTML = `<h1>Validação do Produto Educacional</h1>
  <p class="lead">O Dominó Inorgânico é avaliado pelo protocolo de validação do GEPTEC, no <b>GEPTEC Valida</b>. Esta página mostra o que é avaliado, com quais instrumentos, como a aplicação segue o CEALE e os resultados que a coordenação já publicou.</p>
  <section class="cartao" aria-labelledby="vlRes"><h2 id="vlRes">📈 Resultados publicados</h2><div id="vlPub" aria-live="polite"><p>Consultando o GEPTEC Valida…</p></div></section>
  <h2>O que é avaliado</h2>
  <div class="tabela"><table class="tab"><caption>Instrumentos do GEPTEC Valida usados no Dominó Inorgânico</caption>
    <thead><tr><th scope="col">O que se avalia</th><th scope="col">Instrumento</th><th scope="col">Etapa</th><th scope="col">Quem responde</th><th scope="col">Como se analisa</th></tr></thead>
    <tbody>${INSTRUMENTOS.map(i => `<tr><th scope="row">${esc(i.o)}</th><td>${esc(i.inst)}</td><td>${esc(i.etapa)}</td><td>${esc(i.quem)}</td><td>${esc(i.ana)}</td></tr>`).join("")}</tbody></table></div>
  <p class="nota">Os instrumentos são usados como o protocolo os publica, com as mesmas dimensões, escalas e critérios. Uma adaptação de texto fica registrada na coleta, com a redação original e a justificativa. As questões do pré e do pós-teste são autorais (GEPTEC) e passam pelos juízes antes da aplicação. Por isso elas não aparecem aqui: ver as respostas antes do teste mudaria o resultado.</p>
  <h2>O CEALE aplicado ao Dominó</h2>
  <ol class="passos">${CEALE_DOMINO.map(e => `<li><b>${e.n}. ${esc(e.nome)}.</b> ${esc(e.oque)}${e.link ? ` <a href="${e.link}">Abrir</a>` : ""}</li>`).join("")}</ol>
  <h2>Ética e proteção de dados</h2>
  <ul>
    <li>As etapas com pessoas de fora do GEPTEC (juízes, professores e estudantes) só abrem depois do parecer do Comitê de Ética em Pesquisa (CEP).</li>
    <li>Quem participa aceita o TCLE. Estudantes menores de idade respondem ao TALE e precisam da autorização do responsável.</li>
    <li>O formulário não pede nome nem e-mail: cada pessoa recebe um código (E01, P01…). A lista que liga código e pessoa fica com o pesquisador, fora do site.</li>
    <li>Só números agregados, revisados e autorizados são publicados. Respostas individuais e comentários nunca aparecem aqui (LGPD).</li>
    <li>Com pré e pós-teste numa turma só, sem grupo de comparação, não dá para dizer que o jogo causou a diferença: o resultado é descrito como ganho observado.</li>
    <li>Nenhum número desta página é simulado. A demonstração do GEPTEC Valida usa dados fictícios e avisa isso na tela.</li>
  </ul>
  <p class="linha"><a class="bt pri" href="validacao.html">✅ Abrir a validação no GEPTEC Valida</a><a class="bt" href="#/acessibilidade">♿ Acessibilidade e auditoria</a>${ehAdmin() ? '<a class="bt" href="#/relatorio">📄 Relatório científico</a>' : ""}</p>`;
  cartoesTabela(main);
  const caixa = $("#vlPub");
  try {
    const p = await validaProduto();
    if (!$("#vlPub")) return;
    caixa.innerHTML = publicadoHTML(p);
  } catch (e) { if ($("#vlPub")) caixa.innerHTML = `<div class="aviso">Não foi possível consultar o GEPTEC Valida agora (${esc(e.message)}). Tente de novo mais tarde.</div>`; }
}
export function publicadoHTML(p) {
  const pub = p && p.publico;
  if (!pub) return `<p>Nenhum resultado foi publicado ainda. A página não mostra números antes da coleta, da revisão e da autorização da coordenação.</p>
    <p class="nota">Situação das etapas: ${etapasTxt(p)}.</p>`;
  const ind = pub.indicadores || [];
  return `<p>Versão ${esc(pub.versao || "")} · publicado em ${esc(pub.em ? pub.em.split("-").reverse().join("/") : "")}${pub.caae ? ` · CAAE ${esc(pub.caae)}` : ""}</p>
    ${ind.length ? `<ul>${ind.map(i => `<li>${esc(i.nome)}: <b>${esc(i.txt)}</b> <small>(n = ${esc(i.n)})</small></li>`).join("")}</ul>` : "<p>O resumo publicado não traz indicadores numéricos.</p>"}
    ${pub.texto ? `<p>${esc(pub.texto)}</p>` : ""}
    ${ind.some(i => i.n < 5) ? '<p class="nota">Indicadores com menos de 5 respostas são só descritivos.</p>' : ""}`;
}
const ETAPA_NOME = { "0": "Protótipo", "1": "Validação interna", "2": "Juízes", "3": "Professores", "4a": "Piloto", "4b": "Aplicação", "5": "Versão final" };
function etapasTxt(p) {
  const e = (p && p.etapas) || {}, l = Object.entries(e).map(([k, v]) => `${ETAPA_NOME[k] || k}: ${typeof v === "object" ? (v.situacao || v.status || "registrada") : v}`);
  return l.length ? esc(l.join("; ")) : "nenhuma etapa registrada no GEPTEC Valida";
}

/* =================== ACESSIBILIDADE (spec §19) =================== */
const S = { sim: "Atende", parte: "Atende em parte", nao: "Não atende", na: "Não se aplica" };
export const RECURSOS = [
  ["Leitor de tela", "parte", "Controles com nome, regiões da página, tabelas com cabeçalho e anúncios de vez, acerto e erro (aria-live). As cenas 3D têm descrição em texto e versão 2D. Ainda falta o teste com pessoas que usam NVDA, JAWS ou TalkBack."],
  ["Navegação por teclado", "sim", "Toda jogada se faz com Tab e Enter: escolher a peça e depois a ponta. Há o link “Pular para o conteúdo”."],
  ["Foco visível", "sim", "Contorno de foco em todos os controles; o botão ♿ do portal tem o ajuste de foco reforçado."],
  ["Alto contraste", "sim", "Tema escuro (🌓) e ajuste de contraste do portal."],
  ["Ampliação de fontes e peças", "sim", "Letra maior pelo portal; A− e A+ mudam o tamanho das peças na mesa; a página aceita zoom de 200%."],
  ["Descrição textual de imagens", "sim", "Figuras, gráficos, moléculas, átomos e cenas 3D têm texto alternativo ou descrição ao lado."],
  ["Leitura das fórmulas em voz alta", "sim", "🔊 na mesa (lê as pontas e a mão), nas moléculas, nos módulos e no átomo. A voz é a do navegador, em português."],
  ["Narração das regras", "sim", "🔊 Ouvir as regras em Como jogar."],
  ["Legendas e transcrições", "na", "O jogo não tem vídeos nem sons. Todo aviso aparece em texto na tela."],
  ["Controle de volume", "na", "O jogo não toca sons. A narração usa o volume do próprio aparelho."],
  ["Redução de movimentos", "sim", "Respeita o “reduzir movimento” do sistema e do portal: animações e cenas 3D param, e as etapas trocam sem animação."],
  ["Baixa estimulação visual", "parte", "Ajustes de brilho reduzido e de menos movimento do portal. Não há um modo próprio de baixa estimulação."],
  ["Tempo adicional", "sim", "O ajuste “mais tempo” do portal aumenta os cronômetros do quiz e dos desafios em 50%."],
  ["Partidas sem cronômetro", "sim", "Nenhuma partida tem tempo de vez. Na mesa online, a vez só passa sozinha quando o jogador sai ou fica sem conexão."],
  ["Alternativas ao arrastar e soltar", "sim", "Nada exige arrastar: tudo se faz com toque, clique ou teclado."],
  ["Instruções simplificadas", "parte", "Como jogar em passos curtos e o ajuste de leitura facilitada do portal. Ainda não há uma versão completa em linguagem simples."],
  ["Identificação por símbolos e padrões", "sim", "Cada função tem cor, símbolo, padrão gráfico e nome escrito, na tela, no 3D e nos cartões impressos."],
  ["Configurações para daltonismo", "sim", "A função nunca é informada só pela cor: o símbolo, o padrão e o nome vêm sempre juntos."],
  ["Recursos em Libras", "parte", "A janela do VLibras (tradutor automático do governo federal) abre pelo botão ♿. Ainda não há vídeos em Libras gravados e validados."]
];

/* ---------- auditoria automática: só o que um programa consegue conferir ---------- */
export const ROTAS_AUDITORIA = ["inicio", "aprender", "regras", "jogar", "jogar*", "online", "aovivo", "turmas", "biblioteca", "biblioteca/NaCl", "tabela", "tabela/Fe",
  "laboratorio", "laboratorio/bancada/HCl", "laboratorio/ph", "quiz", "desafios", "questoes", "desempenho", "cartoes", "validacao", "acessibilidade", "sobre"];
export const CRITERIOS = {
  "1.1.1": ["Conteúdo não textual", "A", "Imagem, ícone, gráfico ou canvas sem texto alternativo."],
  "1.3.1": ["Informação e relações", "A", "Títulos fora de ordem, página sem título principal (h1) ou com mais de um."],
  "1.4.3": ["Contraste mínimo", "AA", "Texto com contraste abaixo de 4,5:1 (3:1 para letra grande)."],
  "1.4.10": ["Reflow", "AA", "Rolagem lateral na largura atual da tela."],
  "2.3.3": ["Animação por interação", "AAA", "Folha de estilos sem regra para quem pede menos movimento."],
  "2.4.2": ["Título da página", "A", "Página sem título."],
  "2.4.3": ["Ordem do foco", "A", "Elemento com tabindex positivo, que bagunça a ordem do Tab."],
  "2.5.8": ["Tamanho do alvo", "AA", "Botão ou controle menor que 24 × 24 px."],
  "3.1.1": ["Idioma da página", "A", "Página sem o idioma declarado."],
  "4.1.2": ["Nome, função, valor", "A", "Controle sem nome para o leitor de tela, campo sem rótulo ou foco preso dentro de área escondida."],
  "rob": ["Robustez (IDs únicos)", "—", "Dois elementos com o mesmo id: rótulos e leitores de tela podem apontar para o elemento errado."]
};
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const rgba = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const misturar = (fg, bg) => [0, 1, 2].map(i => fg[i] * fg[3] + bg[i] * (1 - fg[3]));
function fundoDe(el) {   // cor de fundo efetiva; null quando há imagem ou degradê (não dá para medir)
  const pilha = [];
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.backgroundImage && s.backgroundImage !== "none") return null;
    const c = rgba(s.backgroundColor); if (c && c[3] > 0) { pilha.push(c); if (c[3] >= 1) break; }
  }
  let base = [255, 255, 255];
  for (let i = pilha.length - 1; i >= 0; i--) base = misturar(pilha[i], base);
  return base;
}
const visivel = e => { if (!e.isConnected) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const s = getComputedStyle(e); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity !== 0; };
function nomeAcessivel(e) {
  const lb = e.getAttribute("aria-labelledby");
  if (lb) { const t = lb.split(/\s+/).map(id => (document.getElementById(id) || {}).textContent || "").join(" ").trim(); if (t) return t; }
  const a = (e.getAttribute("aria-label") || "").trim(); if (a) return a;
  if (e.labels && e.labels.length) return [...e.labels].map(l => l.textContent).join(" ").trim();
  const t = (e.innerText || e.textContent || "").trim(); if (t) return t;
  const img = e.querySelector("img[alt]"); if (img && img.alt.trim()) return img.alt.trim();
  const sv = e.querySelector("svg[aria-label], svg title"); if (sv) return (sv.getAttribute("aria-label") || sv.textContent || "").trim();
  return (e.getAttribute("title") || e.value || e.getAttribute("placeholder") || "").trim();
}
const trecho = e => { const t = (e.getAttribute("aria-label") || e.innerText || e.textContent || e.getAttribute("alt") || "").replace(/\s+/g, " ").trim().slice(0, 60); const id = e.id ? "#" + e.id : (e.classList[0] ? "." + e.classList[0] : ""); return `<${e.tagName.toLowerCase()}${id}>${t ? " “" + t + "”" : ""}`; };
const foraDaAuditoria = e => e.closest("#audOv, .a11y-ov, .a11y-bt, [vw], #gkBar");

/* confere a tela que está aberta agora; devolve [{c, t}] */
export function auditarTela(raiz = document.body) {
  const ach = [], add = (c, e, extra = "") => ach.push({ c, t: (e ? trecho(e) : "") + extra });
  const els = [...raiz.querySelectorAll("*")].filter(e => !foraDaAuditoria(e));
  // 1.1.1
  els.forEach(e => {
    if (e.closest("[aria-hidden=true]")) return;
    const n = e.tagName;
    if (n === "IMG" && !e.hasAttribute("alt") && visivel(e)) add("1.1.1", e);
    else if ((n === "svg" || n === "SVG") && !e.parentElement.closest("svg") && visivel(e)) {
      const temNome = e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.querySelector(":scope > title");
      const dono = e.closest("button, a, [role=button], figure, label");
      if (!temNome && !(dono && nomeAcessivel(dono)) && !e.closest("[role=img][aria-label]")) add("1.1.1", e);
    } else if (n === "CANVAS" && visivel(e) && !e.getAttribute("aria-label") && !e.closest("[aria-label], [role=img], [aria-describedby]")) add("1.1.1", e);
  });
  // 4.1.2: controles sem nome, campos sem rótulo, foco dentro de área escondida
  els.forEach(e => {
    if (!visivel(e) || e.closest("[aria-hidden=true]")) return;
    if (e.matches("button, a[href], [role=button], [role=link], summary, [role=tab]") && !nomeAcessivel(e)) add("4.1.2", e, " sem nome");
    if (e.matches("input:not([type=hidden]):not([type=button]):not([type=submit]), select, textarea") && !(e.labels && e.labels.length) && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby") && !e.title) add("4.1.2", e, " sem rótulo");
  });
  els.filter(e => e.matches("[aria-hidden=true]")).forEach(h => h.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])").forEach(f => { if (visivel(f)) add("4.1.2", f, " focável dentro de aria-hidden"); }));
  // 1.4.3: contraste do texto
  els.forEach(e => {
    if (!visivel(e) || e.closest("svg, [aria-hidden=true], :disabled, [disabled]")) return;
    const txt = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (!txt) return;
    const s = getComputedStyle(e), fg = rgba(s.color), bg = fundoDe(e); if (!fg || !bg) return;
    const cor = fg[3] < 1 ? misturar(fg, bg) : fg.slice(0, 3), r = contraste(cor, bg), px = parseFloat(s.fontSize), negrito = +s.fontWeight >= 700;
    const min = px >= 24 || (negrito && px >= 18.66) ? 3 : 4.5;
    if (r < min - .005) add("1.4.3", e, ` ${r.toFixed(2)}:1 (mínimo ${min}:1)`);
  });
  // 2.5.8: alvo mínimo de 24 × 24 px (links dentro do texto ficam de fora, como a norma permite)
  els.forEach(e => {
    if (!e.matches("button, [role=button], a.bt, input[type=checkbox], input[type=radio], select, summary") || !visivel(e) || e.closest("[aria-hidden=true]")) return;
    const r = e.getBoundingClientRect(); if (r.width < 23.5 || r.height < 23.5) add("2.5.8", e, ` ${Math.round(r.width)} × ${Math.round(r.height)} px`);
  });
  // 1.3.1: um h1 e níveis sem pular
  const main = document.querySelector("main") || raiz, hs = [...main.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(visivel);
  const h1 = hs.filter(h => h.tagName === "H1").length; if (h1 !== 1) ach.push({ c: "1.3.1", t: `${h1} título(s) h1 na área principal` });
  hs.forEach((h, i) => { if (i && +h.tagName[1] > +hs[i - 1].tagName[1] + 1) add("1.3.1", h, ` (h${hs[i - 1].tagName[1]} → h${h.tagName[1]})`); });
  // 2.4.3, robustez, reflow
  els.forEach(e => { if (+e.getAttribute("tabindex") > 0) add("2.4.3", e); });
  const ids = {}; els.forEach(e => { if (e.id) ids[e.id] = (ids[e.id] || 0) + 1; }); Object.entries(ids).filter(([, n]) => n > 1).forEach(([id, n]) => ach.push({ c: "rob", t: `id “${id}” usado ${n} vezes` }));
  if (document.documentElement.scrollWidth > innerWidth + 1) ach.push({ c: "1.4.10", t: `conteúdo com ${document.documentElement.scrollWidth} px numa tela de ${innerWidth} px` });
  return ach;
}
export function auditarPagina() {   // o que vale para o documento todo
  const ach = [];
  if (!/^pt/i.test(document.documentElement.lang || "")) ach.push({ c: "3.1.1", t: `lang = “${document.documentElement.lang}”` });
  if (!document.title.trim()) ach.push({ c: "2.4.2", t: "sem <title>" });
  let rm = false;
  try { for (const f of document.styleSheets) { let rs; try { rs = f.cssRules; } catch (e) { continue; } for (const r of rs) if (r.media && /prefers-reduced-motion/.test(r.media.mediaText)) { rm = true; break; } if (rm) break; } } catch (e) {}
  if (!rm) ach.push({ c: "2.3.3", t: "sem @media (prefers-reduced-motion)" });
  return ach;
}
const CHAVE = "domino_auditoria";
export const ultimaAuditoria = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { return null; } };
let rodando = false, ultimo = null;
const espera = ms => new Promise(r => setTimeout(r, ms));
async function irPara(rota) {
  const alvo = "#/" + rota.replace("*", "");
  if (location.hash !== alvo) { const p = new Promise(r => addEventListener("hashchange", r, { once: true })); location.hash = alvo; await p; }
  await espera(700);
  if (rota === "jogar*") { const b = $("#comecar"); if (b) { b.click(); await espera(600); } }   // a mesa da partida
}
async function rodarAuditoria() {
  if (rodando) return; rodando = true;
  const ov = document.createElement("div"); ov.id = "audOv"; ov.className = "aud-ov"; ov.setAttribute("role", "status"); ov.innerHTML = `<div><b>Auditando as telas…</b><p id="audPasso">Preparando.</p><button type="button" class="bt" id="audParar">Parar</button></div>`;
  document.body.appendChild(ov); let parar = false; $("#audParar").addEventListener("click", () => { parar = true; });
  const tema = document.documentElement.classList.contains("escuro") ? "escuro" : "claro", res = { em: new Date().toISOString(), largura: innerWidth, tema, rotas: [], pagina: auditarPagina() };
  try {
    for (const [i, r] of ROTAS_AUDITORIA.entries()) {
      if (parar) break;
      $("#audPasso").textContent = `Tela ${i + 1} de ${ROTAS_AUDITORIA.length}: ${r.replace("*", " (mesa da partida)")}`;
      await irPara(r);
      res.rotas.push({ r, ach: auditarTela() });
    }
    res.completa = !parar && res.rotas.length === ROTAS_AUDITORIA.length;
    ultimo = res; try { localStorage.setItem(CHAVE, JSON.stringify(res)); } catch (e) {}
  } finally {
    rodando = false; ov.remove();
    const p = new Promise(r => addEventListener("hashchange", r, { once: true })); location.hash = "#/acessibilidade/resultado"; await p;
  }
}
export function resumoAuditoria(res) {   // critério → { telas, n, ex }
  const o = {};
  Object.keys(CRITERIOS).forEach(c => (o[c] = { telas: new Set(), n: 0, ex: [] }));
  (res.pagina || []).forEach(a => { o[a.c].telas.add("todas"); o[a.c].n++; o[a.c].ex.push(a.t); });
  res.rotas.forEach(({ r, ach }) => ach.forEach(a => { const x = o[a.c]; x.telas.add(r); x.n++; if (x.ex.length < 6) x.ex.push(`${r}: ${a.t}`); }));
  return o;
}
function auditoriaHTML(res) {
  if (!res) return `<p>Ainda não há auditoria neste aparelho.</p>`;
  const o = resumoAuditoria(res), total = Object.values(o).reduce((s, x) => s + x.n, 0), data = new Date(res.em).toLocaleString("pt-BR");
  return `<p>Feita em ${esc(data)}, numa tela de ${res.largura} px, no tema ${res.tema}, em ${res.rotas.length} telas${res.completa ? "" : " (interrompida antes do fim)"}. <b>${total ? `${total} ocorrência(s)` : "Nenhuma ocorrência"}</b> nos critérios que o programa confere.</p>
  <div class="tabela"><table class="tab"><caption>Auditoria automática pelas WCAG 2.2</caption><thead><tr><th scope="col">Critério</th><th scope="col">Nível</th><th scope="col">O que o programa procura</th><th scope="col">Telas</th><th scope="col">Ocorrências</th></tr></thead>
  <tbody>${Object.entries(CRITERIOS).map(([c, [nome, nivel, oque]]) => { const x = o[c]; return `<tr><th scope="row">${c === "rob" ? "" : esc(c) + " "}${esc(nome)}</th><td>${esc(nivel)}</td><td>${esc(oque)}</td><td>${x.telas.size}</td><td>${x.n ? `<b>${x.n}</b>` : "✓ 0"}</td></tr>`; }).join("")}</tbody></table></div>
  ${Object.entries(o).filter(([, x]) => x.n).map(([c, x]) => `<details class="cartao"><summary>${esc(c === "rob" ? CRITERIOS.rob[0] : c + " " + CRITERIOS[c][0])}: ${x.n} ocorrência(s)</summary><ul>${x.ex.map(t => `<li><code>${esc(t)}</code></li>`).join("")}</ul>${x.n > x.ex.length ? `<p class="nota">E mais ${x.n - x.ex.length}. A lista completa vai no CSV.</p>` : ""}</details>`).join("")}`;
}

export function telaAcessibilidade(rota) {
  const main = C.main, res = ultimo || ultimaAuditoria();
  main.innerHTML = `<h1>Acessibilidade</h1>
  <p class="lead">O Dominó segue os princípios do Desenho Universal para a Aprendizagem (DUA) e busca as WCAG 2.2, nível AA. O botão ♿ do portal, no canto da tela, liga os ajustes. O professor vê só os ajustes que o estudante ligou, nunca o motivo.</p>
  <h2>O que o produto oferece</h2>
  <div class="tabela"><table class="tab"><caption>Recursos de inclusão e acessibilidade e a situação de cada um</caption><thead><tr><th scope="col">Recurso</th><th scope="col">Situação</th><th scope="col">Como funciona</th></tr></thead>
  <tbody>${RECURSOS.map(([r, s, t]) => `<tr><th scope="row">${esc(r)}</th><td><span class="sit sit-${s}">${s === "sim" ? "✓" : s === "parte" ? "◐" : s === "nao" ? "✗" : "—"} ${S[s]}</span></td><td>${esc(t)}</td></tr>`).join("")}</tbody></table></div>
  <section class="cartao" aria-labelledby="audTit"><h2 id="audTit">🧭 Auditoria automática</h2>
   <p>O programa abre cada tela do jogo, uma por uma, e confere o que dá para medir: texto alternativo, nome dos controles, contraste, tamanho dos alvos de toque, ordem dos títulos, rolagem lateral, idioma e IDs repetidos.</p>
   <p class="nota">Uma auditoria automática encontra só parte das barreiras. Ela não substitui o teste com pessoas com deficiência nem o checklist dos especialistas no GEPTEC Valida (WCAG 2.2 e DUA, com o NAPNE). Rode também com o tema escuro e numa tela de celular: o resultado muda com a largura e o tema.</p>
   <p class="linha"><button type="button" class="bt pri" id="audRodar">▶ Rodar a auditoria em ${ROTAS_AUDITORIA.length} telas</button>${res ? '<button type="button" class="bt" id="audCsv">⬇️ CSV</button><button type="button" class="bt" id="audPdf">🖨️ PDF</button>' : ""}</p>
   <div id="audRes" aria-live="polite">${auditoriaHTML(res)}</div></section>
  <p class="linha"><a class="bt" href="validacao.html">✅ Checklist dos especialistas no GEPTEC Valida</a><a class="bt" href="#/validacao">Validação do produto</a></p>`;
  cartoesTabela(main);
  $("#audRodar").addEventListener("click", rodarAuditoria);
  if (res) {
    $("#audCsv").addEventListener("click", () => {
      const l = [...(res.pagina || []).map(a => ["todas", a.c, (CRITERIOS[a.c] || [""])[0], a.t]), ...res.rotas.flatMap(({ r, ach }) => ach.map(a => [r, a.c, (CRITERIOS[a.c] || [""])[0], a.t]))];
      baixarTexto(csv(["Tela", "Critério", "Nome", "Ocorrência"], l), `auditoria-acessibilidade-domino-${res.em.slice(0, 10)}.csv`);
    });
    $("#audPdf").addEventListener("click", async e => { try { (await EXP()).imprimir(`<h1>Auditoria automática de acessibilidade · Dominó Inorgânico</h1>${auditoriaHTML(res)}`, "Auditoria de acessibilidade"); } catch (x) { e.target.insertAdjacentHTML("afterend", `<span class="aviso erro">${esc(x.message)}</span>`); } });
  }
  if (rota && rota[1] === "resultado") $("#audRes").scrollIntoView({ block: "start" });
}

/* =================== RELATÓRIO CIENTÍFICO (administrador) =================== */
export async function telaRelatorio() {
  const main = C.main;
  if (!ehAdmin()) { main.innerHTML = `<h1>Relatório científico</h1><div class="aviso">Só o administrador gera o relatório científico do produto, porque ele junta os dados de todas as turmas.</div><p><a class="bt" href="#/validacao">← Validação</a></p>`; return; }
  main.innerHTML = `<h1>Relatório científico</h1><p class="lead">Junta, num documento só, a identificação do produto, o método, a auditoria do conteúdo, os dados agregados do servidor, os resultados publicados da validação e a última auditoria de acessibilidade.</p>
   <form class="linha" id="rcF"><label>De <input type="date" name="de"></label><label>Até <input type="date" name="ate"></label><button class="bt" type="submit">Atualizar</button></form>
   <p class="linha"><button type="button" class="bt pri" id="rcWord" disabled>⬇️ Word</button><button type="button" class="bt" id="rcPdf" disabled>🖨️ PDF</button></p>
   <div id="rcMsg" aria-live="polite"></div><article class="relatorio" id="rcDoc"><p>Carregando…</p></article>`;
  const carregar = async (de = "", ate = "") => {
    $("#rcMsg").textContent = "";
    const [srv, val] = await Promise.allSettled([pegar(new URL(`domino.php?acao=relatorio_produto${de ? "&de=" + de : ""}${ate ? "&ate=" + ate : ""}`, API)), validaProduto()]);
    if (!$("#rcDoc")) return;
    $("#rcDoc").innerHTML = relatorioHTML({ srv: srv.status === "fulfilled" ? srv.value : null, erroSrv: srv.status === "rejected" ? srv.reason.message : "", val: val.status === "fulfilled" ? val.value : null, aud: ultimaAuditoria(), de, ate, versao: C.versao });
    cartoesTabela($("#rcDoc"));
    $("#rcWord").disabled = $("#rcPdf").disabled = false;
  };
  $("#rcF").addEventListener("submit", e => { e.preventDefault(); const f = new FormData(e.target); carregar(f.get("de"), f.get("ate")); });
  $("#rcWord").addEventListener("click", async () => { try { const X = await EXP(); X.baixar(await X.docx($("#rcDoc"), "Relatório científico · Dominó Inorgânico"), `relatorio-cientifico-domino-${new Date().toISOString().slice(0, 10)}.docx`); } catch (x) { $("#rcMsg").innerHTML = `<div class="aviso erro">${esc(x.message)}</div>`; } });
  $("#rcPdf").addEventListener("click", async () => { try { (await EXP()).imprimir($("#rcDoc").innerHTML, "Relatório científico · Dominó Inorgânico"); } catch (x) { $("#rcMsg").innerHTML = `<div class="aviso erro">${esc(x.message)}</div>`; } });
  await carregar();
}
const pc = (a, b) => (a + b) ? Math.round(100 * a / (a + b)) + "%" : "—";
const tab = (cap, cab, linhas) => `<table class="tab"><caption>${esc(cap)}</caption><thead><tr>${cab.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
export const NAO_IMPLEMENTADO = [
  "Perfis de pesquisador e de visitante dentro do jogo (no GEPTEC Valida eles já existem); campeonatos entre turmas e entre instituições.",
  "Baralhos de peças dos níveis 4 e 5 (o quiz já cobre esses níveis) e modo cooperativo.",
  "QuimiGuia, o assistente com inteligência artificial: depende da chave de IA no servidor.",
  "Vídeos em Libras gravados e validados; versão completa em linguagem simples; modo próprio de baixa estimulação visual.",
  "Teste com pessoas usuárias de leitor de tela e teste da RA e da RV em celulares reais."
];
export function relatorioHTML({ srv, erroSrv, val, aud, de, ate, versao }) {
  const periodo = de || ate ? `de ${de ? de.split("-").reverse().join("/") : "o início"} até ${ate ? ate.split("-").reverse().join("/") : "hoje"}` : "todo o período registrado";
  let dados;
  if (!srv) dados = `<p>Os dados do servidor não puderam ser lidos (${esc(erroSrv)}).</p>`;
  else {
    const r = srv.resumo, e = srv.estrutura, pf = srv.por_funcao || [];
    dados = `<p>Período: ${esc(periodo)}. Registros das partidas online e da Sala ao vivo, em que o servidor confere cada jogada. As partidas contra o computador e o estudo individual ficam no aparelho ou na conta e não entram aqui. Nenhum nome ou identificador sai do servidor.</p>
    ${r.estudantes < 5 ? `<p><b>Atenção:</b> só ${r.estudantes} participante(s) no período. Com menos de 5, os números servem para conferência interna e não devem ser publicados.</p>` : ""}
    ${tab("Tabela 1. Uso registrado pelo servidor", ["Indicador", "Valor"], [["Participantes com jogadas registradas", r.estudantes], ["Partidas concluídas por participante (soma)", r.partidas], ["Encaixes válidos", r.certos], ["Tentativas recusadas", r.erros], ["Taxa de acerto nos encaixes", pc(r.certos, r.erros)], ["Mesas encerradas (todas)", e.mesas_concluidas], ["Mesas online encerradas", e.mesas_online], ["Salas ao vivo criadas", e.salas], ["Turmas criadas", e.turmas], ["Professores aprovados", e.professores], ["Contas com progresso salvo", e.contas_com_progresso]].map(([a, b]) => [esc(a), esc(b)]))}
    ${G.barras(pf.map(x => ({ rotulo: FUNCOES[x.funcao] ? FUNCOES[x.funcao].nome : x.funcao, valor: x.certos + x.erros ? Math.round(100 * x.certos / (x.certos + x.erros)) : null, detalhe: `${x.certos + x.erros} tentativas`, cor: G.COR[x.funcao] })), { titulo: "Figura 1. Acerto nos encaixes por função inorgânica" })}
    ${tab("Tabela 2. Encaixes por função inorgânica da ponta", ["Função", "Válidos", "Recusados", "Acerto"], pf.map(x => [esc(FUNCOES[x.funcao] ? FUNCOES[x.funcao].nome : x.funcao), x.certos, x.erros, pc(x.certos, x.erros)]))}
    ${(srv.compostos || []).length ? tab("Tabela 3. Compostos com mais recusas", ["Fórmula", "Função", "Válidos", "Recusados"], srv.compostos.slice(0, 10).map(x => [B(x.formula), esc(FUNCOES[x.funcao] ? FUNCOES[x.funcao].nome : x.funcao), x.certos, x.erros])) : ""}
    ${(srv.evolucao || []).length ? tab("Tabela 4. Evolução semanal dos encaixes", ["Semana (início)", "Válidos", "Recusados", "Acerto"], srv.evolucao.map(x => [esc(x.semana.split("-").reverse().join("/")), x.certos, x.erros, pc(x.certos, x.erros)])) : ""}`;
  }
  const pub = val && val.publico;
  const validacao = !val ? "<p>O GEPTEC Valida não respondeu; os resultados da validação ficaram de fora.</p>"
    : pub ? `<p>Resultados publicados pela coordenação (versão ${esc(pub.versao || "")}, ${esc(pub.em ? pub.em.split("-").reverse().join("/") : "")}${pub.caae ? `, CAAE ${esc(pub.caae)}` : ""}):</p>${tab("Tabela 5. Indicadores da validação", ["Indicador", "Resultado", "n"], (pub.indicadores || []).map(i => [esc(i.nome), esc(i.txt), esc(i.n)]))}${pub.texto ? `<p>${esc(pub.texto)}</p>` : ""}`
    : `<p>Nenhum resultado foi publicado ainda no GEPTEC Valida (situação das etapas: ${etapasTxt(val)}). Este relatório não traz números de validação antes da coleta e da revisão.</p>`;
  const audTxt = aud ? (() => { const o = resumoAuditoria(aud); return `<p>Última auditoria automática deste aparelho: ${esc(new Date(aud.em).toLocaleString("pt-BR"))}, ${aud.rotas.length} telas, largura de ${aud.largura} px, tema ${aud.tema}.</p>${tab("Tabela 6. Auditoria automática (WCAG 2.2)", ["Critério", "Nível", "Telas", "Ocorrências"], Object.entries(CRITERIOS).map(([c, [n, nv]]) => [esc(c === "rob" ? n : c + " " + n), esc(nv), o[c].telas.size, o[c].n]))}`; })()
    : "<p>A auditoria automática ainda não foi rodada neste aparelho (Acessibilidade → Rodar a auditoria).</p>";
  const rec = RECURSOS.map(([r, s]) => `${r}: ${S[s].toLowerCase()}`).join("; ");
  return `<h1>Relatório científico do produto educacional: Dominó Inorgânico Digital</h1>
  <p>GEPTEC, IFAL Campus Batalha · versão ${esc(versao)} do jogo · gerado em ${hoje()}</p>
  <h2>1. Identificação</h2>
  <p><b>Produto original:</b> ${esc(CREDITOS.produto)}, de ${esc(CREDITOS.autores)}. In: <i>${esc(CREDITOS.obra)}</i>, ${esc(CREDITOS.capitulo)}. DOI: ${esc(CREDITOS.doi)}. ${esc(CREDITOS.instituicoes)}.</p>
  <p><b>Desenvolvimento digital:</b> Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência (GEPTEC). Linhas de Pesquisa 1 (Tecnologias Educacionais e Jogos) e 4 (Recursos Didáticos e Inovação Pedagógica).</p>
  <h2>2. Descrição e objetivos</h2>
  <p>Jogo digital de dominó com as 28 peças do capítulo original. Cada peça tem o nome de uma função inorgânica numa ponta e uma fórmula na outra, e só encaixa quem classifica a fórmula corretamente. A validação dos encaixes é feita por regras fixas e por um banco de dados químico, no navegador e, nas partidas online, também no servidor. Em volta das partidas: módulos para aprender, biblioteca dos compostos, tabela periódica, quiz, desafios, laboratório 3D, realidade aumentada e virtual, turmas, sala ao vivo e painéis do professor.</p>
  <p>Objetivos: classificar ácidos, bases, sais e óxidos (Arrhenius); relacionar fórmula, nome e uso no cotidiano; ler os elementos de uma fórmula e consultar a tabela periódica; planejar jogadas e aprender com o erro por meio da explicação de cada encaixe. Público: Ensino Médio, técnico e superior.</p>
  <h2>3. Método de validação</h2>
  <p>Protocolo de Validação de Produtos Educacionais do GEPTEC, no GEPTEC Valida, em etapas: validação interna, juízes especialistas (até três rodadas Delphi), professores, piloto com estudantes e aplicação. A aplicação segue o Ciclo de Experiência de Atividade Lúdica e Educativa (CEALE; Nascimento e Leite, 2025): ${CEALE_DOMINO.map(e => `${e.n}. ${e.nome}`).join("; ")}.</p>
  ${tab("Quadro 1. O que é avaliado e com qual instrumento", ["O que se avalia", "Instrumento", "Etapa", "Análise"], INSTRUMENTOS.map(i => [esc(i.o), esc(i.inst), esc(i.etapa), esc(i.ana)]))}
  <p>Ética: as etapas externas só abrem com o parecer do CEP; TCLE e TALE; respostas por código, sem nome; só números agregados são publicados.</p>
  <h2>4. Auditoria científica do conteúdo</h2>
  <p>Antes da publicação, as fórmulas, nomes e classificações das 28 peças foram revisados. Correções e notas em relação ao jogo analógico:</p>
  ${tab("Quadro 2. Registro das correções e adaptações", ["Peça", "Tipo", "Registro"], AUDITORIA.map(a => [String(a.peca).padStart(2, "0"), esc(a.tipo), esc(a.texto)]))}
  <h2>5. Dados de uso</h2>${dados}
  <h2>6. Resultados da validação</h2>${validacao}
  <h2>7. Acessibilidade</h2>
  <p>Recursos (DUA e WCAG 2.2 AA): ${esc(rec)}.</p>${audTxt}
  <p>A auditoria automática confere só o que um programa consegue medir. A conformidade com as WCAG depende também do checklist dos especialistas, com o NAPNE, e do teste com pessoas com deficiência.</p>
  <h2>8. Limitações</h2><ul>
   <li>Os dados de uso descrevem o que aconteceu nas partidas registradas. Eles não medem aprendizagem nem permitem dizer que o jogo causou qualquer mudança.</li>
   <li>Com pré e pós-teste numa turma só, sem grupo de comparação, o ganho é descrito como observado, não como efeito do jogo.</li>
   <li>Amostras pequenas (menos de 5 participantes) servem só para descrição interna.</li>
   <li>A auditoria automática foi feita numa largura e num tema; outras combinações podem mostrar outros problemas.</li></ul>
  <h2>9. Funcionalidades ainda não implementadas</h2><ul>${NAO_IMPLEMENTADO.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
  <h2>10. Como citar</h2>
  <p>NASCIMENTO, A. M. S.; VIANA, K. S. L. Dominó Inorgânico. In: ${esc(CREDITOS.obra)}. p. 51–59. DOI: ${esc(CREDITOS.doi)}.</p>
  <p>GEPTEC. Dominó Inorgânico Digital, versão ${esc(versao)}. Batalha: IFAL, ${new Date().getFullYear()}. Jogo digital. Disponível em: https://institutoidv.org/geptec/dominoinorganico/.</p>`;
}
