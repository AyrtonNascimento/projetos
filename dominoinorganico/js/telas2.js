/* =========================================================
   Dominó Inorgânico · telas da versão 2.0 (ambiente pedagógico)
   Aprender (módulos conceituais), Tabela periódica interativa, Quiz inorgânico e Desafios químicos.
   app.js chama iniciar(ctx) com as ferramentas comuns (progresso, XP, peças em HTML).
   ========================================================= */
import { FUNCOES, ORDEM_FUNCOES, COMPOSTOS, PECAS, ELEMENTOS, XP } from "./dados.js?v=20261226h";
import * as M from "./motor.js?v=20261226h";
import { TABELA, POR_SIMBOLO, CATEGORIAS, ESTADOS, posicao, massaNum } from "./tabela.js?v=20261226h";
import { NIVEIS, TEMAS, gerarBanco } from "./quiz.js?v=20261226h";
import { CATIONS, ANIONS, cargaTxt, bonitaIon, bonitaEq, conferirMontagem, formulaIonica, neutralizar, ACIDOS_NEUTRALIZACAO, BASES_NEUTRALIZACAO,
  nox, noxTxt, PH, carater, INDICADORES, corIndicador } from "./quimica.js?v=20261226h";

import * as MOL from "./mol3d.js?v=20261226h";
import { FORMULAS_3D } from "./moleculas.js?v=20261226h";
import { cenasHTML, ligarCenas } from "./cotidiano.js?v=20261226h";
import { painelAtomo, pararAtomo } from "./atomo.js?v=20261226h";

let C = null;                       // contexto vindo do app.js
export const pararMol = () => { MOL.parar(); pararAtomo(); };
/* moléculas em 3D + Química no cotidiano (filtro = função ou nada) */
function blocoMoleculas(el, filtro, inicial) {
  const lista = filtro ? FORMULAS_3D.filter(f => COMPOSTOS[f].funcao === filtro) : FORMULAS_3D;
  el.innerHTML = `<div class="mol-host"></div>
    <h2>🌍 Química no cotidiano</h2><p class="lead">Situações reais com as substâncias do dominó. Toque em 🧊 3D para girar a molécula, ver em realidade aumentada ou virtual.</p>
    ${filtro ? "" : `<div class="linha cena-filtro" role="group" aria-label="Filtrar as situações por função"><button type="button" class="bt mini" data-cf="" aria-pressed="true">Todas</button>${ORDEM_FUNCOES.map(f => `<button type="button" class="bt mini" data-cf="${f}" aria-pressed="false">${FUNCOES[f].simbolo} ${FUNCOES[f].plural}</button>`).join("")}</div>`}
    <div class="cenas-host">${cenasHTML(filtro)}</div>`;
  const v = MOL.visor(el.querySelector(".mol-host"), lista, { inicial, ler: C.ler, titulo: filtro ? `${FUNCOES[filtro].plural} em 3D, RA e RV` : "Moléculas em 3D, RA e RV" });
  ligarCenas(el.querySelector(".cenas-host"), { ler: C.ler, abrir3D: f => { if (lista.includes(f)) v.escolher(f); else location.hash = "#/aprender/moleculas/" + encodeURIComponent(f); } });
  el.querySelectorAll("[data-cf]").forEach(b => b.addEventListener("click", () => {
    el.querySelectorAll("[data-cf]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    el.querySelector(".cenas-host").innerHTML = cenasHTML(b.dataset.cf || null);
  }));
}
function telaMoleculas(f) {
  const main = C.main;
  main.innerHTML = `<p><a href="#/aprender">← Aprender</a></p><h1>Moléculas e cristais em 3D</h1>
   <p class="lead">Modelos de bolas e varetas das 28 substâncias do dominó. Gire com o dedo ou o mouse (setas do teclado também), aproxime, veja em tela cheia, em realidade aumentada (RA) ou virtual (RV).
   Cada átomo tem a cor do padrão usado nos livros <b>e</b> o símbolo escrito; a descrição em texto vem junto.</p><div id="molBloco"></div>`;
  blocoMoleculas($("#molBloco"), null, f);
}
export const nomeTema = t => TEMAS[t] || t;
export function iniciar(ctx) { C = ctx; }
const $ = (s, el = document) => el.querySelector(s);
const B = M.bonita, esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sorteio = a => a[Math.floor(Math.random() * a.length)];
const emb = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const semTags = t => String(t).replace(/<[^>]+>/g, "");
let BANCO = null; const banco = () => (BANCO ||= gerarBanco());
const ELS_PECAS = new Set(Object.keys(COMPOSTOS).flatMap(k => Object.keys(M.atomos(k))));

/* progresso da versão 2.0 (fica dentro do mesmo progresso do jogo) */
export const novoProgresso2 = () => ({ quiz: { sessoes: 0, certos: 0, total: 0, porTema: {}, melhorNivel: {} }, desafios: { feitos: 0, porTipo: {} },
  montagens: 0, justificativas: 0, identificacoes: 0, modulos: {} });
const P2 = () => { const P = C.P(); for (const [k, v] of Object.entries(novoProgresso2())) if (P[k] === undefined) P[k] = v; return P; };

/* ================= uma questão (múltipla escolha, V ou F, associação) ================= */
export function questaoHTML(item, n) {
  if (item.tipo === "associacao") {
    return `<p>${item.enunciado}</p><div class="assoc">${item.pares.map(([f], i) => `<label class="campo"><span class="formula">${B(f)}</span>
      <select data-par="${i}"><option value="">escolha…</option>${ORDEM_FUNCOES.map(fn => `<option value="${fn}">${FUNCOES[fn].simbolo} ${FUNCOES[fn].nome}</option>`).join("")}</select></label>`).join("")}</div>
      <p><button type="button" class="bt pri" data-conferir>Conferir</button></p>`;
  }
  return `<p>${item.enunciado}</p>${item.dica ? `<p class="aviso">💡 ${item.dica}</p>` : ""}
    <div class="alt" role="group" aria-label="Alternativas">${item.alternativas.map((a, k) => `<button type="button" class="bt" data-k="${k}">${item.tipo === "vf" ? "" : "abcde"[k] + ") "}${a.t}</button>`).join("")}</div>`;
}
/* liga os botões; chama fim(certo) uma vez, depois de mostrar as justificativas */
export function ligarQuestao(caixa, item, fim) {
  const msg = caixa.querySelector(".msg") || caixa.appendChild(Object.assign(document.createElement("div"), { className: "msg" }));
  msg.setAttribute("aria-live", "polite");
  if (item.tipo === "associacao") {
    caixa.querySelector("[data-conferir]").addEventListener("click", e => {
      const sel = [...caixa.querySelectorAll("[data-par]")];
      if (sel.some(s => !s.value)) { msg.innerHTML = "Escolha a função de todas as fórmulas."; return; }
      let certos = 0;
      const linhas = sel.map(s => { const [f, fn] = item.pares[+s.dataset.par], ok = s.value === fn; certos += ok; s.disabled = true; s.classList.add(ok ? "certa" : "errada");
        return `<li>${ok ? "✅" : "💡"} ${B(f)} é ${FUNCOES[fn].nome.toLowerCase()}: ${esc(COMPOSTOS[f].porque)}</li>`; });
      e.target.disabled = true;
      msg.innerHTML = `<p><b>${certos} de ${sel.length}</b> certas.</p><ul>${linhas.join("")}</ul>`;
      fim(certos === sel.length);
    });
    return;
  }
  caixa.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
    const k = +b.dataset.k, ok = k === item.correta;
    caixa.querySelectorAll("[data-k]").forEach(x => { x.disabled = true; });
    b.classList.add(ok ? "certa" : "errada"); caixa.querySelector(`[data-k="${item.correta}"]`).classList.add("certa");
    msg.innerHTML = `<p>${ok ? "✅ " : "💡 "}${item.alternativas[k].porque}</p>${ok ? "" : `<p><b>Resposta certa:</b> ${item.alternativas[item.correta].t}. ${item.alternativas[item.correta].porque}</p>`}
      <details><summary>Ver a justificativa de todas as alternativas</summary><ul>${item.alternativas.map(a => `<li><b>${a.t}</b>: ${a.porque}</li>`).join("")}</ul></details>`;
    fim(ok);
  }));
}

/* ================= APRENDER: módulos conceituais ================= */
const MOD = {
  acido: { titulo: "Ácidos", f: "acido", secoes: [
    ["Conceito", "Para Arrhenius, ácido é a substância que, em água, sofre <b>ionização</b> e libera <b>H⁺</b> (que se junta à água como H₃O⁺) como único cátion."],
    ["Ionização", "HCl + H₂O → H₃O⁺ + Cl⁻<br>H₂SO₄ + 2 H₂O → 2 H₃O⁺ + SO₄²⁻ (em duas etapas)<br>Na ionização, a ligação covalente se rompe dentro da água e surgem íons que antes não existiam."],
    ["Classificação", "<b>Hidrácidos</b> não têm oxigênio (HCl, HI, HF, HCN); <b>oxiácidos</b> têm (HNO₃, H₂SO₄, H₃PO₄).<br>Pelo número de H ionizáveis: monoácido (HCl), diácido (H₂SO₄), triácido (H₃PO₄).<br>Força: HCl, HI e HBr são fortes; HF é moderado; HCN é fraco. Nos oxiácidos, a diferença (nº de O − nº de H) indica a força: 2 ou mais, forte (HNO₃, H₂SO₄); 1, moderado (H₃PO₄); 0, fraco."],
    ["Nomenclatura", "Hidrácido: <b>ácido + nome do elemento + ídrico</b>: ácido clorídrico, iodídrico, fluorídrico, cianídrico.<br>Oxiácido: <b>ácido + elemento + ico</b> (o de maior NOX) ou <b>oso</b> (o de menor): ácido sulfúrico (H₂SO₄) e sulfuroso (H₂SO₃); nítrico (HNO₃) e nitroso (HNO₂); fosfórico (H₃PO₄)."],
    ["Propriedades", "Sabor azedo (nunca prove substâncias no laboratório); conduzem corrente elétrica em solução; deixam o tornassol vermelho e a fenolftaleína incolor; reagem com bases (neutralização), com metais como o zinco (liberando H₂) e com carbonatos (liberando CO₂)."],
    ["Aplicações", "H₂SO₄ em baterias e fertilizantes; HCl no estômago e na limpeza de pisos; H₃PO₄ em refrigerantes de cola; HNO₃ em fertilizantes; HF na gravação de vidro."]] },
  base: { titulo: "Bases", f: "base", secoes: [
    ["Conceito", "Para Arrhenius, base é a substância que, em água, sofre <b>dissociação iônica</b> e libera <b>OH⁻</b> (hidroxila) como único ânion."],
    ["Dissociação", "NaOH → Na⁺ + OH⁻<br>Ca(OH)₂ → Ca²⁺ + 2 OH⁻<br>Na dissociação, os íons já existiam no sólido iônico e apenas se separam na água."],
    ["Classificação", "Pelo número de OH: monobase (NaOH), dibase (Ca(OH)₂), tribase (Al(OH)₃), tetrabase (Pb(OH)₄).<br>Solubilidade: as de metais alcalinos e o NH₄OH são solúveis; as de alcalino-terrosos, pouco solúveis; as demais, praticamente insolúveis.<br>Força: as de metais alcalinos e alcalino-terrosos são fortes (exceto Be(OH)₂ e Mg(OH)₂); NH₄OH e as demais são fracas."],
    ["Nomenclatura", "<b>Hidróxido de + nome do cátion</b>: hidróxido de sódio, de cálcio, de amônio. Se o metal tem dois NOX, indica-se em algarismos romanos ou com -oso/-ico: hidróxido de ferro(II) = ferroso; de ferro(III) = férrico."],
    ["Propriedades", "Sabor adstringente e sensação escorregadia (não toque nem prove); conduzem corrente em solução; deixam o tornassol azul e a fenolftaleína rosa; neutralizam ácidos."],
    ["Aplicações", "NaOH em sabões e desentupidores; Mg(OH)₂ e Al(OH)₃ em antiácidos; Ca(OH)₂ (cal hidratada) em argamassas e na correção do solo; NH₄OH em produtos de limpeza."]] },
  sal: { titulo: "Sais", f: "sal", secoes: [
    ["Conceito", "Sal é o composto iônico com <b>pelo menos um cátion diferente de H⁺</b> e <b>um ânion diferente de OH⁻</b> (e de O²⁻)."],
    ["Neutralização", "Ácido + base → sal + água: HCl + NaOH → NaCl + H₂O. O essencial é H⁺ + OH⁻ → H₂O; o cátion da base e o ânion do ácido formam o sal. Experimente na seção Neutralização, abaixo."],
    ["Classificação", "Normal ou neutro (NaCl, CaCO₃); hidrogenossal ou ácido (NaHCO₃, o bicarbonato); hidroxissal ou básico (Mg(OH)Cl).<br>O caráter da solução depende da origem: ácido forte + base forte → neutra (NaCl); base forte + ácido fraco → básica (Na₂CO₃); ácido forte + base fraca → ácida (NH₄Cl)."],
    ["Nomenclatura", "<b>Nome do ânion + de + nome do cátion</b>. O ânion vem do ácido: -ídrico vira <b>-eto</b> (clorídrico → cloreto); -ico vira <b>-ato</b> (sulfúrico → sulfato, nítrico → nitrato, carbônico → carbonato); -oso vira <b>-ito</b> (sulfuroso → sulfito)."],
    ["Propriedades", "Sólidos iônicos, com temperaturas de fusão altas; conduzem corrente fundidos ou dissolvidos. Solubilidade: nitratos e sais de metais alcalinos e de amônio são solúveis; a maioria dos carbonatos e fosfatos, não."],
    ["Aplicações", "NaCl no sal de cozinha e na indústria cloro-soda; CaCO₃ no calcário, no giz e no cimento; NaHCO₃ no fermento e no antiácido; KCl e NaNO₃ em fertilizantes; MgSO₄ em sais de banho."]] },
  oxido: { titulo: "Óxidos", f: "oxido", secoes: [
    ["Conceito", "Óxido é o composto <b>binário</b> (dois elementos) em que o <b>oxigênio é o mais eletronegativo</b>. Por isso o OF₂ não é óxido: o flúor é mais eletronegativo que o oxigênio."],
    ["Classificação", "<b>Básicos</b> (metais alcalinos e alcalino-terrosos: Na₂O, CaO, MgO): + água → base; + ácido → sal + água.<br><b>Ácidos</b> ou anidridos (ametais: CO₂, SO₃, SO₂, NO₂): + água → ácido; + base → sal + água.<br><b>Anfóteros</b> (ZnO, Al₂O₃): reagem com ácidos e com bases fortes.<br><b>Neutros</b> (CO, NO, N₂O): não reagem com água, ácidos nem bases.<br><b>Peróxidos</b> (H₂O₂, Na₂O₂): oxigênio com NOX −1."],
    ["Reações", "CaO + H₂O → Ca(OH)₂ (cal viva vira cal apagada)<br>SO₃ + H₂O → H₂SO₄ (chuva ácida)<br>CO₂ + H₂O ⇌ H₂CO₃ (a chuva natural já é levemente ácida)<br>CO₂ + Ca(OH)₂ → CaCO₃ + H₂O (a água de cal turva)"],
    ["Nomenclatura", "<b>Óxido de + elemento</b>, com o NOX em algarismos romanos quando há mais de um: óxido de ferro(II) (FeO), óxido de ferro(III) (Fe₂O₃). Para ametais, prefixos: <b>mono-, di-, tri-</b>: monóxido de carbono (CO), dióxido de carbono (CO₂), trióxido de enxofre (SO₃)."],
    ["Ambiente e indústria", "CO₂: principal gás de efeito estufa de origem humana. SO₂, SO₃ e os óxidos de nitrogênio: chuva ácida. CaO: construção e correção de solos. ZnO: protetor solar. Fe₂O₃: a ferrugem e o minério de ferro. SiO₂: areia e vidro."]] },
  elementos: { titulo: "Elementos, tabela e número atômico", secoes: [
    ["Elemento químico", "É o conjunto de átomos com o mesmo <b>número atômico (Z)</b>, que é o número de prótons do núcleo. O Z identifica o elemento: Z = 8 é sempre oxigênio."],
    ["Símbolo", "Uma ou duas letras, a primeira maiúscula: H, O, Na (natrium, sódio), K (kalium, potássio), Fe (ferrum, ferro), Pb (plumbum, chumbo)."],
    ["Tabela periódica", "Os 118 elementos em ordem crescente de Z, em <b>7 períodos</b> (linhas: o número de camadas) e <b>18 grupos</b> (colunas: propriedades parecidas). À esquerda e no centro estão os metais; à direita, os ametais; na coluna 18, os gases nobres. <a href='#/tabela'>Abra a tabela interativa</a>."],
    ["No dominó", "Os pontos de cada peça somam o Z dos elementos da fórmula. Os 19 elementos das peças aparecem destacados na tabela."]] },
  ligacoes: { titulo: "Ligações e fórmulas", secoes: [
    ["Ligação iônica", "Entre um metal e um ametal (ou o NH₄⁺): o metal perde elétrons e vira cátion; o ametal ganha e vira ânion. Formam um <b>retículo cristalino</b>, e a fórmula (NaCl, CaCO₃) é uma <b>unidade de fórmula</b>, a proporção entre os íons, não uma molécula isolada."],
    ["Ligação covalente", "Entre ametais (e o hidrogênio): os átomos compartilham elétrons e formam <b>moléculas</b> (HCl, CO₂, H₂SO₄)."],
    ["Lendo uma fórmula", "O índice depois de um símbolo conta aquele átomo; o índice depois de um parêntese multiplica tudo o que está dentro. Ba(OH)₂ tem 1 Ba, 2 O e 2 H; Na₂CO₃ tem 2 Na, 1 C e 3 O. Teste abaixo."],
    ["Cargas que se anulam", "Num composto iônico, a soma das cargas é zero: Al³⁺ e SO₄²⁻ formam Al₂(SO₄)₃ (2 × 3+ = 6+ e 3 × 2− = 6−). Pratique em <a href='#/desafios'>Desafios: monte a fórmula</a>."]] },
  nox: { titulo: "Número de oxidação (NOX)", secoes: [
    ["O que é", "É a carga que o átomo tem (num íon) ou teria se todas as ligações fossem iônicas. Serve para nomear compostos (ácido sulfúrico × sulfuroso; ferro(II) × ferro(III)) e para estudar reações."],
    ["Regras", "Substância simples: 0. Íon simples: a própria carga. H: +1 (com ametais). O: −2 (exceto nos peróxidos, −1). Metais alcalinos: +1; alcalino-terrosos: +2; Al: +3; Zn: +2; F: −1. Num composto neutro, a <b>soma dos NOX é zero</b>; num íon, é a carga do íon."],
    ["Exemplo", "H₂SO₄: 2(+1) + S + 4(−2) = 0 → S = +6. HNO₃: +1 + N + 3(−2) = 0 → N = +5. Escolha um composto do dominó abaixo."]] },
  ph: { titulo: "Escala de pH e indicadores", secoes: [
    ["Escala de pH", "A 25 °C, pH 7 é neutro; abaixo de 7, ácido; acima, básico. Cada unidade a menos significa 10 vezes mais H⁺: o pH 3 é 100 vezes mais ácido que o pH 5."],
    ["Indicadores", "Substâncias que mudam de cor conforme o pH: fenolftaleína (incolor no ácido, rosa no básico), tornassol (vermelho no ácido, azul no básico), alaranjado de metila, azul de bromotimol e o extrato de repolho roxo, um indicador caseiro. Mova o controle abaixo."]] },
  neutralizacao: { titulo: "Reações de neutralização", secoes: [
    ["A reação", "Ácido + base → sal + água. Na neutralização total, todos os H⁺ do ácido reagem com todos os OH⁻ da base: H⁺ + OH⁻ → H₂O."],
    ["Balanceando", "Os coeficientes igualam H⁺ e OH⁻: H₂SO₄ tem 2 H⁺, NaOH tem 1 OH⁻, então H₂SO₄ + 2 NaOH → Na₂SO₄ + 2 H₂O. Escolha um ácido e uma base abaixo."]] }
};
const MAPA = { acido: ["H⁺ em água", "hidrácidos × oxiácidos", "-ídrico, -ico, -oso"], base: ["OH⁻ em água", "metal + OH", "hidróxido de…"],
  sal: ["cátion + ânion", "neutralização", "-eto, -ato, -ito"], oxido: ["binário com O", "básico, ácido, anfótero", "óxido de… / dióxido"] };

export function telaAprender(rota) {
  const id = rota[1];
  if (id === "moleculas") return telaMoleculas(rota[2] ? decodeURIComponent(rota[2]) : null);
  if (id && MOD[id]) return moduloTela(id);
  const main = C.main;
  main.innerHTML = `<h1>Aprenda antes de jogar</h1>
  <p class="lead">Módulos curtos sobre as quatro funções inorgânicas e os assuntos que o dominó usa. Cada módulo tem narração e exercícios com resposta comentada.</p>
  <h2>Mapa mental</h2>
  <div class="mapa" role="img" aria-label="Mapa mental: funções inorgânicas se dividem em ácidos, bases, sais e óxidos">
    <div class="mapa-centro">Funções inorgânicas<br><small>Arrhenius</small></div>
    ${ORDEM_FUNCOES.map(f => `<a class="mapa-ramo fn-${f}" href="#/aprender/${f}"><b>${FUNCOES[f].simbolo} ${FUNCOES[f].plural}</b>${MAPA[f].map(t => `<span>${t}</span>`).join("")}</a>`).join("")}
  </div>
  <p class="linha"><a class="bt pri" href="#/aprender/moleculas">🧊 Moléculas em 3D, RA e RV</a><a class="bt" href="#/laboratorio">🔬 Laboratório 3D</a><a class="bt" href="#/cartoes">🃏 Cartões com QR e RA</a><button type="button" class="bt" id="irCotidiano">🌍 Química no cotidiano</button></p>
  <h2>As quatro funções</h2>
  <div class="grade">${ORDEM_FUNCOES.map(f => `<a class="cartao modulo fn-borda-${f}" href="#/aprender/${f}"><h3>${C.selo(f)}</h3><p>${MOD[f].secoes[0][1]}</p>${feito(f)}</a>`).join("")}</div>
  <h2>Conteúdos complementares</h2>
  <div class="grade">${["elementos", "ligacoes", "nox", "ph", "neutralizacao"].map(k => `<a class="cartao modulo" href="#/aprender/${k}"><h3>${MOD[k].titulo}</h3><p>${semTags(MOD[k].secoes[0][1]).slice(0, 130)}…</p>${feito(k)}</a>`).join("")}</div>
  <h2>Treine: qual é a função?</h2><div class="cartao" id="treino"></div>
  <div id="cotidianoAp"></div>`;
  C.novaPergunta();
  blocoMoleculas($("#cotidianoAp"), null);
  $("#irCotidiano").addEventListener("click", () => { const h = $("#cotidianoAp h2"); h.tabIndex = -1; h.scrollIntoView({ behavior: "smooth" }); h.focus({ preventScroll: true }); });
}
const feito = k => (P2().modulos[k] ? `<p class="ok-txt">✔ exercícios feitos</p>` : "");

function moduloTela(id) {
  const m = MOD[id], main = C.main;
  main.innerHTML = `<p><a href="#/aprender">← Aprender</a></p><h1>${m.f ? C.selo(m.f) + " " : ""}${m.titulo}</h1>
   <p><button type="button" class="bt" id="ouvir">🔊 Ouvir o módulo</button></p>
   ${m.secoes.map(([t, x]) => `<section class="cartao secao"><h2>${t}</h2><p>${x}</p></section>`).join("")}
   <div id="extra"></div>
   ${m.f ? `<div id="molModulo"></div>` : ""}
   ${m.f ? `<h2>No dominó</h2><p>${Object.keys(COMPOSTOS).filter(k => COMPOSTOS[k].funcao === m.f).map(k => `<a href="#/biblioteca/${encodeURIComponent(k)}">${B(k)}</a>`).join(" · ")}</p>` : ""}
   <h2>Exercícios</h2><div id="exs"></div>`;
  $("#ouvir").addEventListener("click", () => C.ler(`${m.titulo}. ` + m.secoes.map(([t, x]) => `${t}. ${semTags(x.replace(/<br>/g, ". "))}`).join(" ")));
  const extra = $("#extra");
  if (m.f) blocoMoleculas($("#molModulo"), m.f);
  if (id === "ligacoes") {
    extra.innerHTML = `<div class="cartao"><label class="campo">Digite uma fórmula<input id="fx" value="Ba(OH)2" autocomplete="off" spellcheck="false"></label><div id="fxR" aria-live="polite"></div></div>`;
    const f = () => { $("#fxR").innerHTML = composicaoHTML($("#fx").value.trim()); };
    $("#fx").addEventListener("input", f); f();
  }
  if (id === "nox") {
    const lista = Object.keys(COMPOSTOS).filter(k => nox(k));
    extra.innerHTML = `<div class="cartao"><label class="campo">Composto do dominó<select id="nxS">${lista.map(k => `<option value="${k}">${B(k)} · ${esc(COMPOSTOS[k].nome)}</option>`).join("")}</select></label><div id="nxR" aria-live="polite"></div></div>`;
    const f = () => { const k = $("#nxS").value, v = nox(k), at = M.atomos(k);
      $("#nxR").innerHTML = `<div class="tabela"><table><thead><tr><th>Elemento</th><th>Átomos</th><th>NOX</th><th>Soma</th></tr></thead><tbody>${Object.entries(at).map(([el, n]) => `<tr><td>${el}</td><td>${n}</td><td>${noxTxt(v[el])}</td><td>${noxTxt(n * v[el])}</td></tr>`).join("")}</tbody></table></div>
        <p>Soma: ${Object.entries(at).map(([el, n]) => noxTxt(n * v[el])).join(" ")} = <b>0</b>${k === "HCN" ? " (no HCN, C = +2 e N = −3 são os valores usuais)" : ""}.</p>`; };
    $("#nxS").addEventListener("change", f); f();
  }
  if (id === "ph") {
    extra.innerHTML = `<div class="cartao"><label class="campo">pH: <output id="phV">7</output><input type="range" id="phR" min="0" max="14" step="0.5" value="7" aria-describedby="phC"></label>
      <div class="ph-barra" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<i style="background:hsl(${i * 18},75%,48%)">${i}</i>`).join("")}</div>
      <p id="phC" aria-live="polite"></p><div class="grade" id="phI" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))"></div>
      <h3>Substâncias do dia a dia (pH aproximado)</h3><div class="tabela"><table><thead><tr><th>pH</th><th>Substância</th><th>Caráter</th></tr></thead><tbody>${PH.map(x => `<tr><td>${String(x.ph).replace(".", ",")}</td><td>${x.nome}${x.nota ? ` <small>(${x.nota})</small>` : ""}</td><td>${carater(x.ph)}</td></tr>`).join("")}</tbody></table></div></div>`;
    const f = () => { const v = +$("#phR").value; $("#phV").textContent = String(v).replace(".", ",");
      const perto = PH.filter(x => Math.abs(x.ph - v) <= 0.75).map(x => x.nome).join(", ");
      $("#phC").innerHTML = `Meio <b>${carater(v)}</b>.${perto ? ` Perto deste pH: ${perto}.` : ""}`;
      $("#phI").innerHTML = INDICADORES.map(ind => { const c = corIndicador(ind, v); return `<div class="indicador"><i style="background:${c.hex}"></i><b>${ind.nome}</b><span>${c.cor}</span></div>`; }).join(""); };
    $("#phR").addEventListener("input", f); f();
  }
  if (id === "neutralizacao") {
    extra.innerHTML = `<div class="cartao"><div class="linha"><label class="campo" style="flex:1 1 140px">Ácido<select id="neA">${ACIDOS_NEUTRALIZACAO.map(a => `<option value="${a}">${B(a)}</option>`).join("")}</select></label>
      <label class="campo" style="flex:1 1 140px">Base<select id="neB">${Object.keys(BASES_NEUTRALIZACAO).map(b => `<option value="${b}">${B(b)}</option>`).join("")}</select></label></div><div id="neR" aria-live="polite"></div></div>`;
    const f = () => { const N = neutralizar($("#neA").value, $("#neB").value);
      $("#neR").innerHTML = `<p class="equacao">${bonitaEq(N.equacao)}</p><p>Sal formado: <b>${B(N.sal)}</b>, ${N.nomeSal}. Equação iônica: ${N.ionica}.</p><p style="color:var(--suave)">Coeficientes: ${N.cA} : ${N.cB} : 1 : ${N.cAgua}. Os H⁺ do ácido (${N.cA} × ${N.cAgua / N.cA}) igualam os OH⁻ da base (${N.cB} × ${N.cAgua / N.cB}).</p>`; };
    $("#neA").addEventListener("change", f); $("#neB").addEventListener("change", f); f();
  }
  // exercícios do módulo: duas questões do banco
  const filtro = m.f ? (x => x.funcao === m.f && ["funcoes", "nomenclatura"].includes(x.tema) && x.tipo === "multipla")
    : { elementos: x => x.tema === "elementos" || x.tema === "pontos", ligacoes: x => x.id.startsWith("io") || x.tema === "elementos", nox: x => x.tema === "nox", ph: x => x.tema === "ph", neutralizacao: x => x.id.startsWith("ne") || (x.tema === "reacoes" && x.nivel === 4) }[id];
  const dois = emb(banco().filter(filtro)).slice(0, 2);
  let feitos = 0;
  $("#exs").innerHTML = dois.map((x, i) => `<section class="cartao" data-ex="${i}" style="margin-bottom:.7rem"><h3>Exercício ${i + 1}</h3>${questaoHTML(x)}<div class="msg"></div></section>`).join("");
  dois.forEach((x, i) => ligarQuestao($(`[data-ex="${i}"]`), x, ok => {
    if (ok) C.ganharXP(5);
    if (++feitos === dois.length) { P2().modulos[id] = true; }
    C.salvar();
  }));
}

/* composição de uma fórmula qualquer, com a tabela de 118 elementos */
function composicaoHTML(f) {
  if (!f) return "";
  if (!/^[A-Za-z0-9()]+$/.test(f) || !/^[A-Z]/.test(f)) return `<p class="aviso erro">Use só letras, números e parênteses, começando por maiúscula (ex.: H2SO4, Ca(OH)2).</p>`;
  let at; try { at = M.atomos(f); } catch (e) { at = {}; }
  const desconhecidos = Object.keys(at).filter(el => !POR_SIMBOLO[el]);
  if (!Object.keys(at).length || desconhecidos.length) return `<p class="aviso erro">Símbolo não encontrado na tabela: ${esc(desconhecidos.join(", ") || f)}. Confira maiúsculas e minúsculas (Co é cobalto; CO é carbono e oxigênio).</p>`;
  const z = (el, n, todos) => POR_SIMBOLO[el].z * (todos ? n : 1);
  const d = Object.entries(at), s1 = d.reduce((s, [el, n]) => s + z(el, n), 0), s2 = d.reduce((s, [el, n]) => s + z(el, n, true), 0);
  const massa = d.reduce((s, [el, n]) => s + massaNum(POR_SIMBOLO[el]) * n, 0), conhecido = COMPOSTOS[f];
  return `<p><b class="formula" style="font-size:1.4rem">${B(f)}</b>${conhecido ? ` · ${esc(conhecido.nome)} ${C.selo(conhecido.funcao)}` : ""}</p>
   <div class="tabela"><table><thead><tr><th>Elemento</th><th>Z</th><th>Átomos</th><th>Massa atômica</th></tr></thead><tbody>${d.map(([el, n]) => `<tr><td>${el} (${POR_SIMBOLO[el].nome})</td><td>${POR_SIMBOLO[el].z}</td><td>${n}</td><td>${String(POR_SIMBOLO[el].massa).replace(".", ",")}</td></tr>`).join("")}</tbody></table></div>
   <p>Pontos químicos: <b>${s1}</b> (${d.map(([el]) => POR_SIMBOLO[el].z).join(" + ")}, elementos distintos) ou <b>${s2}</b> (${d.map(([el, n]) => `${n > 1 ? n + "×" : ""}${POR_SIMBOLO[el].z}`).join(" + ")}, com os índices).<br>Massa molar: <b>${massa.toFixed(2).replace(".", ",")} g/mol</b>.</p>`;
}

/* ================= TABELA PERIÓDICA ================= */
export function telaTabela(rota) {
  const main = C.main, alvo = rota[1];
  main.innerHTML = `<h1>Tabela periódica interativa</h1>
  <p class="lead">Os 118 elementos. Toque num elemento para ver o número atômico, a massa, o grupo, o período e em quais peças do dominó ele aparece.</p>
  <div class="linha" style="margin-bottom:.6rem"><label class="campo" style="flex:1 1 220px">Buscar elemento<input type="search" id="tpBusca" placeholder="Nome, símbolo ou Z (ex.: sódio, Na, 11)" autocomplete="off"></label>
   <label class="linha" style="gap:.35rem"><input type="checkbox" id="tpPecas"> Destacar os 19 elementos das peças</label></div>
  <div id="tpRes" aria-live="polite"></div>
  <div class="tp-rolar" tabindex="0" aria-label="Tabela periódica: role para os lados no celular"><div class="tp" id="tp" role="grid" aria-label="Tabela periódica">
   ${TABELA.map(e => { const p = posicao(e); return `<button type="button" class="tp-el cat-${e.categoria}${ELS_PECAS.has(e.simbolo) ? " nas-pecas" : ""}" style="grid-row:${p.linha};grid-column:${p.coluna}" data-el="${e.simbolo}" aria-label="${e.nome}, ${e.simbolo}, Z ${e.z}"><small>${e.z}</small><b>${e.simbolo}</b></button>`; }).join("")}
   <span class="tp-f" style="grid-row:6;grid-column:3">57–71</span><span class="tp-f" style="grid-row:7;grid-column:3">89–103</span>
   ${Array.from({ length: 18 }, (_, i) => `<span class="tp-g" style="grid-row:8;grid-column:${i + 1}" aria-hidden="true"></span>`).join("")}
  </div></div>
  <div class="tp-legenda">${Object.entries(CATEGORIAS).map(([k, t]) => `<span><i class="cat-${k}"></i>${t}</span>`).join("")}</div>
  <section class="cartao" id="tpDet" aria-live="polite" style="margin-top:.8rem"><p>Escolha um elemento.</p></section>
  <h2>Calculadora de pontos químicos</h2>
  <div class="cartao"><div class="linha"><label class="campo" style="flex:1 1 200px">Fórmula<input id="tpF" placeholder="ex.: H2SO4" autocomplete="off" spellcheck="false"></label>
   <label class="campo" style="flex:1 1 200px">ou uma fórmula das peças<select id="tpS"><option value="">escolha…</option>${Object.keys(COMPOSTOS).map(k => `<option value="${k}">${B(k)}</option>`).join("")}</select></label></div>
   <div id="tpCalc" aria-live="polite"></div></div>`;
  const det = sim => {
    const e = POR_SIMBOLO[sim]; if (!e) return;
    const comps = Object.keys(COMPOSTOS).filter(k => sim in M.atomos(k));
    $("#tpDet").innerHTML = `<h2 style="margin-top:0"><span class="tp-sim cat-${e.categoria}">${e.simbolo}</span> ${e.nome}</h2>
     <div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">
      <p><b>Número atômico (Z)</b><br>${e.z} prótons</p><p><b>Massa atômica</b><br>${String(e.massa).replace(".", ",")} u${typeof e.massa === "string" ? "<br><small>isótopo mais estável</small>" : ""}</p>
      <p><b>Período</b><br>${e.periodo}º (${e.periodo} camadas)</p><p><b>Grupo</b><br>${e.grupo ? e.grupo : e.categoria === "lantanideo" ? "lantanídeos (3)" : "actinídeos (3)"}</p>
      <p><b>Categoria</b><br>${CATEGORIAS[e.categoria]}</p><p><b>Estado a 25 °C</b><br>${ESTADOS[e.estado]}</p><p><b>Eletronegatividade</b><br>${e.eletroneg ?? "—"}</p></div>
     ${comps.length ? `<p><b>No dominó:</b> ${comps.map(k => `<a href="#/biblioteca/${encodeURIComponent(k)}">${B(k)}</a>`).join(" · ")}. Cada vez que ele aparece numa fórmula, soma <b>${e.z}</b> pontos (ou ${e.z} × o número de átomos).</p>` : `<p style="color:var(--suave)">Este elemento não aparece nas peças do dominó.</p>`}`
     + `<div class="atomo-painel" id="tpAtomo"></div>`;
    painelAtomo($("#tpAtomo"), sim, { ler: C.ler });
    main.querySelectorAll(".tp-el").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.el === sim)));
  };
  main.querySelectorAll(".tp-el").forEach(b => b.addEventListener("click", () => { det(b.dataset.el); }));
  $("#tpPecas").addEventListener("change", e => $("#tp").classList.toggle("so-pecas", e.target.checked));
  $("#tpBusca").addEventListener("input", e => {
    const q = e.target.value.trim().toLowerCase(), norm = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (!q) { $("#tpRes").innerHTML = ""; return; }
    const r = TABELA.filter(x => String(x.z) === q || x.simbolo.toLowerCase() === q || norm(x.nome).includes(norm(q))).slice(0, 8);
    $("#tpRes").innerHTML = r.length ? `<p class="linha">${r.map(x => `<button type="button" class="bt mini" data-ir="${x.simbolo}">${x.simbolo} · ${x.nome} (Z ${x.z})</button>`).join("")}</p>` : "<p>Nenhum elemento encontrado.</p>";
    $("#tpRes").querySelectorAll("[data-ir]").forEach(b => b.addEventListener("click", () => { det(b.dataset.ir); $("#tpDet").scrollIntoView({ block: "nearest" }); }));
  });
  const calc = v => { $("#tpCalc").innerHTML = composicaoHTML(v); };
  $("#tpF").addEventListener("input", e => { $("#tpS").value = ""; calc(e.target.value.trim()); });
  $("#tpS").addEventListener("change", e => { $("#tpF").value = e.target.value; calc(e.target.value); });
  if (alvo && POR_SIMBOLO[alvo]) det(alvo);
}

/* consulta rápida durante a partida (o professor pode bloquear no modo clássico) */
export function abrirConsulta(formulas) {
  let d = $("#consulta");
  if (!d) { d = document.createElement("dialog"); d.id = "consulta"; d.className = "cartao"; document.body.appendChild(d); }
  const els = [...new Set(formulas.flatMap(f => Object.keys(M.atomos(f))))].sort((a, b) => POR_SIMBOLO[a].z - POR_SIMBOLO[b].z);
  d.innerHTML = `<h2 style="margin-top:0">Consulta: número atômico (Z)</h2>
   <div class="tabela"><table><thead><tr><th>Elemento</th><th>Z</th></tr></thead><tbody>${els.map(el => `<tr><td>${el} (${POR_SIMBOLO[el].nome})</td><td>${POR_SIMBOLO[el].z}</td></tr>`).join("")}</tbody></table></div>
   <label class="campo">Calcular uma fórmula<select id="cqS"><option value="">escolha…</option>${formulas.map(k => `<option value="${k}">${B(k)}</option>`).join("")}</select></label><div id="cqR"></div>
   <p><button type="button" class="bt pri" id="cqF">Fechar</button></p>`;
  d.querySelector("#cqS").addEventListener("change", e => { d.querySelector("#cqR").innerHTML = composicaoHTML(e.target.value); });
  d.querySelector("#cqF").addEventListener("click", () => d.close());
  if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  d.querySelector("#cqF").focus();
}

/* ================= QUIZ INORGÂNICO ================= */
let QZ = null;
const XP_TEMA = t => (t === "nomenclatura" ? XP.nomenclatura : XP.identificacao);
export function telaQuiz() {
  const main = C.main;
  if (QZ && QZ.i < QZ.itens.length) return quizPergunta();
  const P = P2(); let ult = {}; try { ult = JSON.parse(localStorage.getItem("domino_quiz") || "{}") || {}; } catch (e) {}
  const cont = (nv, tm) => banco().filter(x => (nv === "misto" || x.nivel === +nv) && (!tm || x.tema === tm)).length;
  main.innerHTML = `<h1>Quiz inorgânico</h1>
  <p class="lead">Questões geradas a partir das 28 peças e questões autorais do GEPTEC, em cinco níveis. Toda alternativa tem justificativa, a certa e as erradas. Sem cronômetro.</p>
  <form id="qzCfg" class="grade" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">
   <fieldset><legend>Nível</legend><div class="opcoes coluna">${Object.entries(NIVEIS).map(([n, v]) => `<label><input type="radio" name="nivel" value="${n}" ${String(ult.nivel || 1) === n ? "checked" : ""}> <b>${n}. ${v.nome}</b><br><small>${v.desc}${P.quiz.melhorNivel[n] != null ? ` · seu melhor: ${P.quiz.melhorNivel[n]}%` : ""}</small></label>`).join("")}
     <label><input type="radio" name="nivel" value="misto" ${ult.nivel === "misto" ? "checked" : ""}> <b>Misto</b><br><small>Todos os níveis juntos.</small></label></div></fieldset>
   <fieldset><legend>Tema</legend><select name="tema" id="qzTema" class="campo-sel" aria-label="Tema"></select>
     <legend style="margin-top:.8rem">Quantidade</legend><div class="opcoes">${[5, 10, 15].map(n => `<label><input type="radio" name="qtd" value="${n}" ${(ult.qtd || 10) === n ? "checked" : ""}> ${n}</label>`).join("")}</div>
     <p style="font-size:.9rem;color:var(--suave)" id="qzDisp"></p></fieldset>
  </form>
  <p><button type="button" class="bt pri" id="qzIr">▶ Começar o quiz</button></p>
  <p style="color:var(--suave);font-size:.9rem">Feitos: ${P.quiz.sessoes} quiz · ${P.quiz.certos} de ${P.quiz.total} questões certas. Os cinco exercícios do capítulo estão em <a href="#/questoes">Questões</a>.</p>`;
  const f = $("#qzCfg");
  const temas = () => { const nv = new FormData(f).get("nivel"), atual = $("#qzTema").value || ult.tema || "";
    $("#qzTema").innerHTML = `<option value="">Todos os temas (${cont(nv)})</option>` + Object.entries(TEMAS).map(([k, t]) => { const c = cont(nv, k); return c ? `<option value="${k}" ${atual === k ? "selected" : ""}>${t} (${c})</option>` : ""; }).join("");
    $("#qzDisp").textContent = `${cont(nv, $("#qzTema").value)} questões disponíveis neste filtro.`; };
  f.addEventListener("change", temas); temas();
  $("#qzIr").addEventListener("click", () => {
    const d = Object.fromEntries(new FormData(f)); try { localStorage.setItem("domino_quiz", JSON.stringify({ nivel: d.nivel, tema: d.tema, qtd: +d.qtd })); } catch (e) {}
    const lista = emb(banco().filter(x => (d.nivel === "misto" || x.nivel === +d.nivel) && (!d.tema || x.tema === d.tema))).slice(0, +d.qtd);
    QZ = { itens: lista, i: 0, certos: 0, erros: [], nivel: d.nivel, xp: 0 };
    quizPergunta();
  });
}
function quizPergunta() {
  const main = C.main, x = QZ.itens[QZ.i];
  main.innerHTML = `<div class="linha" style="justify-content:space-between"><h1 style="margin:0">Quiz · ${QZ.nivel === "misto" ? "misto" : NIVEIS[QZ.nivel].nome}</h1><span>${QZ.i + 1} de ${QZ.itens.length}</span></div>
   <div class="barra" role="progressbar" aria-label="Progresso do quiz" aria-valuemin="0" aria-valuemax="${QZ.itens.length}" aria-valuenow="${QZ.i}"><i style="width:${QZ.i / QZ.itens.length * 100}%"></i></div>
   <section class="cartao" id="qzQ" style="margin-top:.8rem"><p style="color:var(--suave);font-size:.85rem">${TEMAS[x.tema]} · nível ${x.nivel} · ${esc(x.fonte)}</p>${questaoHTML(x)}<div class="msg"></div></section>
   <p class="linha"><button type="button" class="bt pri" id="qzProx" hidden>${QZ.i + 1 < QZ.itens.length ? "Próxima →" : "Ver o resultado"}</button><button type="button" class="bt" id="qzSair">Sair do quiz</button></p>`;
  ligarQuestao($("#qzQ"), x, ok => {
    const P = P2(), t = P.quiz.porTema[x.tema] ||= { c: 0, t: 0 };
    t.t++; P.quiz.total++;
    if (ok) { QZ.certos++; t.c++; P.quiz.certos++; const v = XP_TEMA(x.tema); C.ganharXP(v); QZ.xp += v; if (x.tema === "funcoes") P.identificacoes++; }
    else QZ.erros.push(x);
    C.salvar();
    $("#qzProx").hidden = false; $("#qzProx").focus();
  });
  $("#qzProx").addEventListener("click", () => { QZ.i++; QZ.i < QZ.itens.length ? quizPergunta() : quizFim(); });
  $("#qzSair").addEventListener("click", () => { if (confirm("Sair do quiz? As questões respondidas já contam no desempenho.")) { QZ = null; telaQuiz(); } });
}
function quizFim() {
  const P = P2(), pct = Math.round(QZ.certos / QZ.itens.length * 100);
  P.quiz.sessoes++; C.ganharXP(XP.quiz); QZ.xp += XP.quiz;
  if (QZ.nivel !== "misto") P.quiz.melhorNivel[QZ.nivel] = Math.max(P.quiz.melhorNivel[QZ.nivel] || 0, pct);
  C.salvar();
  const prox = QZ.nivel !== "misto" && pct >= 80 && +QZ.nivel < 5 ? +QZ.nivel + 1 : null;
  C.main.innerHTML = `<h1>Resultado do quiz</h1>
   <p class="aviso ok" style="font-size:1.15rem"><b>${QZ.certos} de ${QZ.itens.length}</b> certas (${pct}%) · +${QZ.xp} XP</p>
   ${prox ? `<p>🎉 Com 80% ou mais, você pode tentar o nível ${prox}: ${NIVEIS[prox].nome}.</p>` : pct < 60 ? `<p>Releia os módulos em <a href="#/aprender">Aprender</a> e tente de novo: cada tentativa sorteia outras questões.</p>` : ""}
   ${QZ.erros.length ? `<h2>Para revisar</h2>${QZ.erros.map(x => `<div class="cartao" style="margin-bottom:.6rem"><p>${x.enunciado}</p>${x.tipo === "associacao" ? `<ul>${x.pares.map(([f, fn]) => `<li>${B(f)}: ${FUNCOES[fn].nome}</li>`).join("")}</ul>` : `<p><b>Resposta certa:</b> ${x.alternativas[x.correta].t}. ${x.alternativas[x.correta].porque}</p>`}</div>`).join("")}` : ""}
   <p class="linha"><button type="button" class="bt pri" id="qzDe">🔁 Outro quiz</button><a class="bt" href="#/desempenho">📊 Meu desempenho</a></p>`;
  C.ler(`Você acertou ${QZ.certos} de ${QZ.itens.length}.`);
  QZ = null;
  $("#qzDe").addEventListener("click", () => telaQuiz());
}

/* ================= DESAFIOS QUÍMICOS ================= */
export const TIPOS_DESAFIO = {
  corrente: { e: "🔗", t: "Complete a corrente", d: "Uma peça sumiu da sequência: qual delas encaixa nos dois vizinhos?" },
  misteriosa: { e: "🕵️", t: "Peça misteriosa", d: "Descubra a fórmula pelas pistas." },
  montar: { e: "⚗️", t: "Monte a fórmula", d: "Junte um cátion e um ânion até as cargas se anularem." },
  justificar: { e: "🧠", t: "Classifique e justifique", d: "Diga a função e escolha a explicação científica certa." },
  pontos: { e: "🔢", t: "Conta dos pontos", d: "Calcule os pontos químicos de uma mão, como no fim da rodada." }
};
export function telaDesafios(rota) {
  const tipo = rota[1];
  if (tipo && TIPOS_DESAFIO[tipo]) return desafio(tipo);
  const P = P2();
  C.main.innerHTML = `<h1>Desafios químicos</h1>
   <p class="lead">Problemas rápidos com as peças do dominó. Cada desafio resolvido vale ${XP.desafio} XP; não há tempo nem perda de pontos.</p>
   <h2 class="sr">Escolha um desafio</h2><div class="grade">${Object.entries(TIPOS_DESAFIO).map(([k, v]) => `<a class="cartao modulo" href="#/desafios/${k}"><h3>${v.e} ${v.t}</h3><p>${v.d}</p><p class="ok-txt">${P.desafios.porTipo[k] ? `✔ ${P.desafios.porTipo[k]} resolvido(s)` : ""}</p></a>`).join("")}</div>`;
}
function concluir(tipo, extraXP = 0) {
  const P = P2(); P.desafios.feitos++; P.desafios.porTipo[tipo] = (P.desafios.porTipo[tipo] || 0) + 1;
  C.ganharXP(XP.desafio + extraXP); C.salvar();
}
function moldura(tipo, corpo) {
  const v = TIPOS_DESAFIO[tipo];
  C.main.innerHTML = `<p><a href="#/desafios">← Desafios</a></p><h1>${v.e} ${v.t}</h1><p class="lead">${v.d}</p><section class="cartao" id="dsf">${corpo}</section>
   <p class="linha" style="margin-top:.8rem"><button type="button" class="bt" id="outro">🔁 Outro desafio</button></p>`;
  $("#outro").addEventListener("click", () => desafio(tipo));
}
const posicaoPecaHTML = (m, oculto) => oculto ? `<span class="peca fixa oculta" aria-label="Peça escondida">?</span>` : C.pecaHTML(M.PECA[m.id], { lados: m.lados, classe: "fixa", attrs: "tabindex='-1'" });

function desafio(tipo) {
  if (tipo === "corrente") {
    // monta uma corrente válida de 5 peças com o próprio motor e esconde uma do meio
    let r;
    for (;;) {
      r = { cfg: { ...M.CONFIG_PADRAO, jogadores: 1 }, maos: [emb(PECAS.map(p => p.id))], dorme: [], mesa: [], vez: 0, inicio: 0, passes: 0, jogadas: [], fim: null };
      M.jogar(r, 0, r.maos[0][0], "dir");
      while (r.mesa.length < 5 && !r.fim) { r.vez = 0; const ops = M.jogadasValidas(r, 0).filter(m => m.lado === "dir"); if (!ops.length) break; const m = sorteio(ops); M.jogar(r, 0, m.id, "dir"); }
      if (r.mesa.length === 5) break;
    }
    const k = 1 + Math.floor(Math.random() * 3), L = r.mesa[k - 1].lados[1], Rr = r.mesa[k + 1].lados[0], usadas = new Set(r.mesa.map(m => m.id));
    const serve = p => L.tipo === "funcao" ? M.funcaoDe(p.formula) === L.valor && p.rotulo === M.funcaoDe(Rr.valor) : p.rotulo === M.funcaoDe(L.valor) && M.funcaoDe(p.formula) === Rr.valor;
    const certa = r.mesa[k].id, erradas = emb(PECAS.filter(p => !usadas.has(p.id) && !serve(p))).slice(0, 3).map(p => p.id);
    const ops = emb([certa, ...erradas]);
    moldura("corrente", `<div class="mesa"><div class="corrente">${r.mesa.map((m, i) => posicaoPecaHTML(m, i === k)).join("")}</div></div>
      <p>Qual peça entra no lugar do <b>?</b>, encaixando à esquerda e à direita?</p><div class="mao">${ops.map(id => C.pecaHTML(M.PECA[id], { attrs: `data-op="${id}"` })).join("")}</div><div class="msg" aria-live="polite"></div>`);
    const fala = l => (l.tipo === "formula" ? `a fórmula ${B(l.valor)} (${FUNCOES[M.funcaoDe(l.valor)].nome.toLowerCase()})` : `o nome "${FUNCOES[l.valor].nome}"`);
    C.main.querySelectorAll("[data-op]").forEach(b => b.addEventListener("click", () => {
      const p = M.PECA[+b.dataset.op], ok = serve(p);
      C.main.querySelectorAll("[data-op]").forEach(x => (x.disabled = true));
      b.classList.add(ok ? "certa" : "errada");
      $("#dsf .msg").innerHTML = ok ? `✅ Isso! À esquerda está ${fala(L)} e, à direita, ${fala(Rr)}: a peça [${FUNCOES[p.rotulo].nome} | ${B(p.formula)}] liga as duas. +${XP.desafio} XP`
        : `💡 Ainda não. À esquerda está ${fala(L)} e, à direita, ${fala(Rr)}. A peça certa era [${FUNCOES[M.PECA[certa].rotulo].nome} | ${B(M.PECA[certa].formula)}].`;
      if (ok) concluir("corrente");
    }));
  }
  if (tipo === "misteriosa") {
    const k = sorteio(Object.keys(COMPOSTOS)), c = COMPOSTOS[k], at = M.atomos(k), els = Object.keys(at);
    const pistas = [`É ${c.funcao === "base" ? "uma" : "um"} ${FUNCOES[c.funcao].nome.toLowerCase()}.`, `Tem ${els.length} elementos diferentes e ${Object.values(at).reduce((a, b) => a + b, 0)} átomos ao todo.`,
      `Um dos elementos é o ${ELEMENTOS[sorteio(els)].nome}.`, `A soma dos Z dos elementos é ${M.pontosFormula(k)}.`, `No dia a dia: ${c.cotidiano}`];
    const ops = emb([k, ...emb(Object.keys(COMPOSTOS).filter(x => x !== k)).slice(0, 5)]);
    let vistas = 1;
    moldura("misteriosa", `<ol id="pistas"></ol><p><button type="button" class="bt" id="mais">🔎 Mais uma pista</button></p><p>Qual é a fórmula?</p>
      <div class="alt">${ops.map(x => `<button type="button" class="bt" data-op="${x}">${B(x)}</button>`).join("")}</div><div class="msg" aria-live="polite"></div>`);
    const mostrar = () => { $("#pistas").innerHTML = pistas.slice(0, vistas).map(t => `<li>${esc(t)}</li>`).join(""); $("#mais").disabled = vistas >= pistas.length; };
    $("#mais").addEventListener("click", () => { vistas++; mostrar(); }); mostrar();
    C.main.querySelectorAll("[data-op]").forEach(b => b.addEventListener("click", () => {
      const ok = b.dataset.op === k;
      b.classList.add(ok ? "certa" : "errada"); b.disabled = true;
      if (ok) { C.main.querySelectorAll("[data-op]").forEach(x => (x.disabled = true)); vistas = pistas.length; mostrar();
        $("#dsf .msg").innerHTML = `✅ É ${B(k)}, ${esc(c.nome.toLowerCase())}. ${esc(c.porque)} +${XP.desafio} XP`; concluir("misteriosa"); }
      else $("#dsf .msg").innerHTML = `💡 ${B(b.dataset.op)} não combina com todas as pistas (${esc(COMPOSTOS[b.dataset.op].nome.toLowerCase())}, ${FUNCOES[COMPOSTOS[b.dataset.op].funcao].nome.toLowerCase()}). Tente outra ou peça mais uma pista.`;
    }));
  }
  if (tipo === "montar") {
    const pares = Object.keys(CATIONS).flatMap(c => Object.keys(ANIONS).map(a => [c, a])).filter(([c, a]) => !(c === "NH4" && a === "O"));
    const [cat, an] = sorteio(pares), Ct = CATIONS[cat], At = ANIONS[an];
    const ion = (f, q) => `${bonitaIon(f)}<sup>${cargaTxt(q)}</sup>`;
    let nC = 1, nA = 1;
    moldura("montar", `<p class="equacao">${ion(Ct.f || cat, Ct.q)} &nbsp;+&nbsp; ${ion(an, -At.q)}</p>
      <div class="linha" style="justify-content:center;gap:1.5rem">
       <div class="contador"><span>Cátions ${bonitaIon(Ct.f || cat)}</span><div class="linha"><button type="button" class="bt mini" data-m="c-">−</button><output id="oC">1</output><button type="button" class="bt mini" data-m="c+">+</button></div></div>
       <div class="contador"><span>Ânions ${bonitaIon(an)}</span><div class="linha"><button type="button" class="bt mini" data-m="a-">−</button><output id="oA">1</output><button type="button" class="bt mini" data-m="a+">+</button></div></div></div>
      <p id="carga" aria-live="polite" style="text-align:center"></p><p style="text-align:center"><button type="button" class="bt pri" id="conf">Conferir</button></p><div class="msg" aria-live="polite"></div>`);
    const atual = () => { $("#oC").textContent = nC; $("#oA").textContent = nA; const s = Ct.q * nC - At.q * nA; $("#carga").innerHTML = `Carga total: ${nC} × (${cargaTxt(Ct.q)}) + ${nA} × (${cargaTxt(-At.q)}) = <b>${s > 0 ? "+" : s < 0 ? "−" : ""}${Math.abs(s)}</b>`; };
    C.main.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { const m = b.dataset.m; if (m === "c+") nC = Math.min(6, nC + 1); if (m === "c-") nC = Math.max(1, nC - 1); if (m === "a+") nA = Math.min(6, nA + 1); if (m === "a-") nA = Math.max(1, nA - 1); atual(); }));
    atual();
    $("#conf").addEventListener("click", () => {
      const r = conferirMontagem(cat, an, nC, nA);
      if (r.ok) { $("#conf").disabled = true; C.main.querySelectorAll("[data-m]").forEach(x => (x.disabled = true)); P2().montagens++;
        $("#dsf .msg").innerHTML = `✅ <b class="formula">${B(r.certa.formula)}</b>: ${r.certa.nome}. É ${r.certa.funcao === "base" ? "uma base" : r.certa.funcao === "oxido" ? "um óxido" : "um sal"}. +${XP.desafio} XP`; concluir("montar"); }
      else $("#dsf .msg").innerHTML = `💡 ${r.motivo}`;
    });
  }
  if (tipo === "justificar") {
    const k = sorteio(Object.keys(COMPOSTOS)), c = COMPOSTOS[k];
    moldura("justificar", `<p>Classifique: <b class="formula" style="font-size:1.6rem">${B(k)}</b></p><div class="alt" id="fase1">${ORDEM_FUNCOES.map(f => `<button type="button" class="bt" data-f="${f}">${FUNCOES[f].simbolo} ${FUNCOES[f].nome}</button>`).join("")}</div>
      <div id="fase2"></div><div class="msg" aria-live="polite"></div>`);
    C.main.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => {
      const ok = b.dataset.f === c.funcao;
      if (!ok) { b.classList.add("errada"); b.disabled = true; $("#dsf .msg").innerHTML = `💡 Ainda não é ${FUNCOES[b.dataset.f].nome.toLowerCase()}. Olhe os elementos e os grupos da fórmula.`; return; }
      C.main.querySelectorAll("[data-f]").forEach(x => (x.disabled = true)); b.classList.add("certa");
      P2().identificacoes++; C.ganharXP(XP.identificacao); C.salvar();
      const outras = emb(Object.keys(COMPOSTOS).filter(x => COMPOSTOS[x].funcao !== c.funcao)).slice(0, 2).map(x => COMPOSTOS[x].porque.replace(/^[^:]*: /, ""));
      const jus = emb([{ t: c.porque, ok: true }, ...outras.map(t => ({ t }))]);
      $("#dsf .msg").innerHTML = `✅ É ${FUNCOES[c.funcao].nome.toLowerCase()}. +${XP.identificacao} XP. Agora, por quê?`;
      $("#fase2").innerHTML = `<p><b>Qual explicação é a certa para ${B(k)}?</b></p><div class="alt">${jus.map((j, i) => `<button type="button" class="bt" data-j="${i}">${esc(j.t)}</button>`).join("")}</div>`;
      $("#fase2").querySelectorAll("[data-j]").forEach(x => x.addEventListener("click", () => {
        const certo = jus[+x.dataset.j].ok;
        if (!certo) { x.classList.add("errada"); x.disabled = true; $("#dsf .msg").innerHTML = "💡 Essa explicação é de outra função. Tente de novo."; return; }
        $("#fase2").querySelectorAll("[data-j]").forEach(y => (y.disabled = true)); x.classList.add("certa");
        P2().justificativas++; $("#dsf .msg").innerHTML = `✅ Justificativa certa! +${XP.justificativa} XP e +${XP.desafio} XP do desafio.`; concluir("justificar", XP.justificativa);
      }));
    }));
  }
  if (tipo === "pontos") {
    const crit = Math.random() < 0.5 ? "distintos" : "atomos", mao = emb(PECAS).slice(0, 3), total = M.pontosMao(mao.map(p => p.id), crit);
    moldura("pontos", `<p>A rodada fechou e esta mão sobrou. Critério: <b>${crit === "atomos" ? "Z × número de átomos" : "soma dos Z dos elementos distintos"}</b>.</p>
      <div class="mao">${mao.map(p => C.pecaHTML(p, { classe: "fixa", attrs: "tabindex='-1'" })).join("")}</div>
      <div class="linha"><label class="campo">Total de pontos<input type="number" inputmode="numeric" id="ptV" min="0" max="999"></label><button type="button" class="bt pri" id="ptC" style="align-self:flex-end">Conferir</button>
      <button type="button" class="bt" id="ptZ" style="align-self:flex-end">🔎 Consultar Z</button></div><div class="msg" aria-live="polite"></div>`);
    $("#ptZ").addEventListener("click", () => abrirConsulta(mao.map(p => p.formula)));
    const conta = () => mao.map(p => `${B(p.formula)} = ${M.detalhePontos(p.formula, crit).map(x => `${x.n > 1 ? x.n + "×" : ""}${x.z}`).join(" + ")} = ${M.pontosFormula(p.formula, crit)}`).join("<br>");
    $("#ptC").addEventListener("click", () => {
      const v = +$("#ptV").value;
      if ($("#ptV").value === "") { $("#dsf .msg").textContent = "Digite um número."; return; }
      if (v === total) { $("#ptC").disabled = true; $("#dsf .msg").innerHTML = `✅ Isso: ${total} pontos.<br>${conta()} +${XP.desafio} XP`; concluir("pontos"); }
      else $("#dsf .msg").innerHTML = `💡 Ainda não: ${v} não é o total. ${v === M.pontosMao(mao.map(p => p.id), crit === "atomos" ? "distintos" : "atomos") ? "Esse é o valor pelo outro critério. " : ""}Some o Z de cada elemento de cada fórmula${crit === "atomos" ? ", multiplicado pelo número de átomos" : ", uma vez por fórmula"}.`;
    });
  }
}
