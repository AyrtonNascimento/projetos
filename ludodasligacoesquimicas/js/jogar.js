/* Ludo das Ligações Químicas · a partida. Configuração, tabuleiro, dado, jogadas, cartas e fim.
   Toda jogada vem do motor (motor.js): a tela só oferece o que é permitido.
   Mesmo aparelho para todas as pessoas; adversários do sistema em dois níveis. A partida fica salva neste aparelho. */
import { $, $$, esc, aviso, confete, tocar, pref, guardado, guardar, semAnimar, telaCheia } from "./util.js";
import { BASES, INFO, ORDEM, TAMANHOS, TAM, N, casaDe, vagaBase, vagaZF, ZF, ULTIMA, CQ, DONO_BRACO, absoluta, usarTabuleiro } from "./tabuleiro.js";
import { novaPartida, jogadasBonus, jogadasAvanco, avancarMelhor, recuarMelhor, BONUS, jogadas, aplicar, proxima, efeitoCarta, rolar, escolher, onde, caminho, ocupacao, chave, equipesDe, parceiro, quemMove, fora, equipes } from "./motor.js";
import { tabuleiroSVG, pecaSVG, dadoHTML, GIRO } from "./desenho.js";
import { baralho, porId, CATEGORIAS } from "./cartas.js";
import { abrirCarta } from "./carta.js";
import { QUESTOES } from "./conteudo/questoes.js";
import { paraCarta, pilhaCQ } from "./conteudo/regras-questoes.js";
const cartaDe = id => { if (String(id).startsWith("Q:")) { const q = QUESTOES.find(x => x.id === id.slice(2)); return q ? paraCarta(q) : null; } return porId(id); };
import { embaralhar } from "../../geometriamolecular/js/util.js";
import { ligarCaptura } from "./captura-tab.js";
import { ESPECIAIS, MAO, AVANCO, AVANCO_COOP, RECUO, novaPilha, sacar, abrirEspecial } from "./especiais.js";
import { confirmar } from "./comum.js";

const TIPOS = { pessoa: "Pessoa", facil: "Computador (fácil)", estrategico: "Computador (estratégico)" };
const PADRAO = { jog: { azul: { em: true, nome: "Rei Azul", tipo: "pessoa" }, roxo: { em: false, nome: "Rei Roxo", tipo: "estrategico" }, vermelho: { em: true, nome: "Rei Vermelho", tipo: "estrategico" }, verde: { em: false, nome: "Rei Verde", tipo: "pessoa" },
    laranja: { em: false, nome: "Rei Laranja", tipo: "estrategico" }, amarelo: { em: false, nome: "Rei Amarelo", tipo: "estrategico" } },
  nb: 4, duplas: false, torres: true, bonus: true, especiais: false, modo: "auto", inclusivo: true, conjunto: "todas", cq: "cartas", cqNivel: "", ordem: "sorteio", tema: "ficha", vista: "plana" };
const espera = ms => new Promise(r => setTimeout(r, ms));
let vivo = 0;                                                         // muda a cada montagem: laços antigos param sozinhos

export async function montar(el, ctx, par){
  const minha = ++vivo, cfg = { ...PADRAO, ...guardado("cfg", {}), jog: { ...PADRAO.jog, ...(guardado("cfg", {}).jog || {}) } };
  const salva = guardado("partida", null);
  if (par[0] === "nova" || !salva || salva.E?.fim) return configurar(el, ctx, cfg, salva && !salva.E?.fim ? salva : null, minha);
  return partida(el, ctx, salva, minha);
}

function configurar(el, ctx, cfg, salva, minha){
  telaCheia(false);
  if (!ORDEM[cfg.nb]) cfg.nb = 4;
  usarTabuleiro(cfg.nb);
  const linhaBase = b => { const j = cfg.jog[b], I = INFO[b]; return `<div class="cfg-base" style="--c:${I.cor}"><label class="ck"><input type="checkbox" name="em-${b}" ${j.em ? "checked" : ""}> <span class="cfg-peca">${pecaSVG(b, cfg.tema)}</span> Base ${I.nome} <span class="mini">(${I.forma})</span></label>
      <label class="campo">Nome do Rei da Base${cfg.duplas ? " (ou da dupla)" : ""}<input name="nome-${b}" maxlength="30" value="${esc(j.nome)}"></label>
      <label class="campo">Quem joga<select name="tipo-${b}">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${j.tipo === k ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>`; };
  el.innerHTML = `<section class="pagina"><h1>Jogar</h1><p class="lead">Escolha as bases, quem joga com cada uma e as regras. Todos jogam no mesmo aparelho; o computador pode ocupar bases vazias.</p>
  ${salva ? `<div class="faixa"><p><b>Há uma partida salva neste aparelho</b> (rodada ${salva.E.rodada}).</p><p><a class="bt" href="#/jogar/continuar">Continuar a partida salva</a></p></div>` : ""}
  <form id="cfg" class="cfg">
    <fieldset><legend>Tabuleiro Atômico</legend>
      <div class="cfg-tabs" role="radiogroup" aria-label="Quantas bases tem o tabuleiro">${TAMANHOS.map(n => `<label class="cfg-tab"><input type="radio" name="nb" value="${n}" ${cfg.nb === n ? "checked" : ""}><span class="cfg-tab-mini" aria-hidden="true">${(usarTabuleiro(n), tabuleiroSVG().replace(/role="img"[^>]*>/, ">").replace(/<title[\s\S]*?<\/desc>/, "").replace(/id="(tx-[a-z]+|tabFundo|tabNuc)"/g, `id="$1-m${n}"`).replace(/url\(#(tx-[a-z]+|tabFundo|tabNuc)\)/g, `url(#$1-m${n})`))}</span><b>${n} bases</b><span class="mini">${13 * n} casas · ${4 * n} Casas de Questão</span></label>`).join("")}${(usarTabuleiro(cfg.nb), "")}</div></fieldset>
    <fieldset><legend>Bases Químicas (de 2 a <span id="cfgMax">${cfg.nb}</span>)</legend>
    <div id="cfgBases">${BASES.map(linhaBase).join("")}</div>
    <label class="ck"><input type="checkbox" name="duplas" ${cfg.duplas ? "checked" : ""}> Jogar em duplas (até 12 pessoas: cada dupla cuida de uma base e decide junto)</label>
    <label class="ck"><input type="checkbox" name="equipes" ${cfg.equipes ? "checked" : ""}> Jogar em equipes de duas bases: as bases opostas são parceiras. Quem leva as quatro peças à Zona Final continua no jogo e passa a mover as peças da parceira; a equipe vence junta. Precisa de todas as bases do tabuleiro de 4 ou 6.</label></fieldset>
    <fieldset><legend>Regras</legend>
      <label class="ck"><input type="checkbox" name="torres" ${cfg.torres ? "checked" : ""}> Usar as Torres Químicas (duas peças da mesma cor na mesma casa bloqueiam a passagem)</label>
      <label class="ck"><input type="checkbox" name="bonus" ${cfg.bonus !== false ? "checked" : ""}> Bônus de 10 casas: quem captura uma peça ou leva uma peça à Zona Final escolhe uma peça para avançar 10 casas</label>
      <label class="ck"><input type="checkbox" name="especiais" ${cfg.especiais ? "checked" : ""}> Cartas especiais (modo expandido): quem acerta uma Casa de Questão ganha uma carta especial (Escudo Químico, Catalisador, Geometria Secreta e outras) para usar antes de lançar o dado. As 10 cartas estão no <a href="#/manual" target="_blank" rel="noopener">Manual</a>.</label>
      <label class="campo">Casas de Questão<select name="modo"><option value="auto" ${cfg.modo === "auto" ? "selected" : ""}>Modo automático: o sistema mostra as alternativas e corrige</option><option value="classico" ${cfg.modo === "classico" ? "selected" : ""}>Modo clássico: o Rei da Base lê e diz se acertou</option></select></label>
      <label class="ck"><input type="checkbox" name="inclusivo" ${cfg.inclusivo ? "checked" : ""}> Modo inclusivo: no lugar de “fica uma rodada sem jogar”, uma atividade de recuperação</label>
      <label class="campo">Cartas<select name="conjunto"><option value="todas" ${cfg.conjunto === "todas" ? "selected" : ""}>Todas: as 36 do jogo de papel, as 12 de covalentes do GT de Jogos e as 30 do banco ampliado</option><option value="originais" ${cfg.conjunto === "originais" ? "selected" : ""}>Só as 36 do jogo de papel</option></select></label>
      <label class="campo">Perguntas das Casas de Questão<select name="cq"><option value="cartas" ${(cfg.cq || "cartas") === "cartas" ? "selected" : ""}>Só as cartas do jogo</option><option value="misto" ${cfg.cq === "misto" ? "selected" : ""}>Cartas e questões do banco, misturadas</option><option value="banco" ${cfg.cq === "banco" ? "selected" : ""}>Só questões do banco (${QUESTOES.filter(q => q.f === "me" || q.f === "vf").length} de múltipla escolha e verdadeiro ou falso)</option></select></label>
      <label class="campo">Nível das questões do banco<select name="cqNivel"><option value="" ${!cfg.cqNivel ? "selected" : ""}>Todos (Iniciante e Básico viram Categoria I, Intermediário II, Avançado e Especialista III)</option><option value="2" ${cfg.cqNivel === "2" ? "selected" : ""}>Só Iniciante e Básico</option><option value="3" ${cfg.cqNivel === "3" ? "selected" : ""}>Até Intermediário</option></select></label>
      <label class="campo">Quem começa<select name="ordem"><option value="sorteio" ${cfg.ordem === "sorteio" ? "selected" : ""}>Sorteio</option><option value="dado" ${cfg.ordem === "dado" ? "selected" : ""}>Cada base lança o dado; o maior começa</option></select></label></fieldset>
    <fieldset><legend>Aparência da partida</legend>
      <label class="campo">Peças<select name="tema"><option value="ficha" ${cfg.tema === "ficha" ? "selected" : ""}>Fichas com símbolo</option><option value="atomo" ${cfg.tema === "atomo" ? "selected" : ""}>Átomos</option><option value="vidraria" ${cfg.tema === "vidraria" ? "selected" : ""}>Vidrarias (erlenmeyer)</option></select></label>
      <label class="campo">Vista do tabuleiro<select name="vista"><option value="plana" ${cfg.vista === "plana" ? "selected" : ""}>De cima (2D)</option><option value="inclinada" ${cfg.vista === "inclinada" ? "selected" : ""}>Inclinada, em perspectiva (3D)</option></select></label></fieldset>
    <p class="erro" id="cfgErro" role="alert" hidden></p>
    <p><button type="submit" class="bt grande">Começar a partida</button> <a class="bt sec" href="#/manual">Ler as regras</a></p>
  </form></section>`;
  const f = $("#cfg", el);
  const lerJog = () => { const d = new FormData(f); BASES.forEach(b => { cfg.jog[b] = { em: !!d.get("em-" + b), nome: (String(d.get("nome-" + b) || "").trim() || "Rei " + INFO[b].nome).slice(0, 30), tipo: d.get("tipo-" + b) || cfg.jog[b].tipo }; }); };
  f.addEventListener("change", e => {
    if (e.target.name === "tema") { cfg.tema = e.target.value; $$(".cfg-peca", f).forEach((s, i) => s.innerHTML = pecaSVG(BASES[i], e.target.value)); }
    if (e.target.name === "nb") { lerJog(); cfg.nb = +e.target.value; usarTabuleiro(cfg.nb); $("#cfgBases", f).innerHTML = BASES.map(linhaBase).join(""); $("#cfgMax", f).textContent = cfg.nb; }
  });
  f.onsubmit = e => {
    e.preventDefault(); const d = new FormData(f), g = k => d.get(k);
    const nc = { nb: cfg.nb, duplas: !!g("duplas"), equipes: !!g("equipes"), torres: !!g("torres"), bonus: !!g("bonus"), especiais: !!g("especiais"), modo: g("modo"), inclusivo: !!g("inclusivo"), conjunto: g("conjunto"), cq: g("cq") || "cartas", cqNivel: g("cqNivel") || "", ordem: g("ordem"), tema: g("tema"), vista: g("vista"),
      jog: { ...cfg.jog, ...Object.fromEntries(BASES.map(b => [b, { em: !!g("em-" + b), nome: (String(g("nome-" + b) || "").trim() || "Rei " + INFO[b].nome).slice(0, 30), tipo: g("tipo-" + b) }])) } };
    const em = BASES.filter(b => nc.jog[b].em);
    if (em.length < 2) { const x = $("#cfgErro", el); x.hidden = false; x.textContent = "Escolha pelo menos duas bases."; return; }
    if (nc.equipes && (usarTabuleiro(nc.nb), !equipesDe(em))) { const x = $("#cfgErro", el); x.hidden = false; x.textContent = `As equipes precisam de todas as bases do tabuleiro e de um número par de bases (4 ou 6). Marque as ${nc.nb} bases ou desligue as equipes.`; return; }
    guardar("cfg", nc);
    const E = novaPartida(em, { torres: nc.torres, bonus: nc.bonus, equipes: nc.equipes, tab: nc.nb });
    const S = { E, cfg: nc, pilhas: {}, stats: { capturas: {}, concluidas: {}, cartas: 0, certas: 0, recuperacoes: 0, torres: 0, especiais: 0 }, log: [], ordem: null, ini: Date.now(),
      esp: nc.especiais ? { pilha: novaPilha(), mao: Object.fromEntries(em.map(b => [b, []])), usou: false, catal: null } : null };
    if (nc.ordem === "dado") { const lances = em.map(b => [b, rolar()]); lances.sort((a, b) => b[1] - a[1]); E.vez = em.indexOf(lances[0][0]); S.ordem = lances; }
    else E.vez = Math.floor(Math.random() * em.length);
    guardar("partida", S); ctx.P.jogos.iniciadas = (ctx.P.jogos.iniciadas || 0) + 1;
    location.hash = "#/jogar/continuar";
  };
}

function partida(el, ctx, S, minha){
  const { E, cfg } = S, J = b => ({ base: b, nome: cfg.jog[b].nome, bot: cfg.jog[b].tipo !== "pessoa", nivel: cfg.jog[b].tipo });
  let fase = "rolar", L = [], ocupado = false;
  usarTabuleiro(E.tab || 4); E.tab = E.tab || 4;
  telaCheia(true);
  el.innerHTML = `<section class="jogo-area ${cfg.vista === "inclinada" ? "inclinada" : ""}">
    <div class="jogo-topo"><div class="vez" id="vez" aria-live="polite"></div>
      <div class="jogo-bts"><a class="bt sec mini-bt" href="#/manual" target="_blank" rel="noopener">Regras</a><button type="button" class="bt sec mini-bt" id="btSit" aria-expanded="false" aria-controls="sit">Situação</button><button type="button" class="bt sec mini-bt" id="btSair">🚪 Sair</button></div></div>
    <div class="jogo-meio">
      <div class="tab-caixa"><div class="tab" id="tab" style="--u:${(100 / TAM).toFixed(3)}%">${tabuleiroSVG()}<div class="tab-marcas" id="marcas" aria-hidden="true"></div><div class="tab-pecas" id="pecas"></div></div></div>
      <aside class="jogo-lado">
        <div class="dado-caixa"><button type="button" class="dado" id="dado" aria-label="Lançar o dado">${dadoHTML()}</button><p class="dado-txt" id="dadoTxt">Lance o dado</p></div>
        <div class="jogadas" id="jogadas" role="group" aria-label="Jogadas possíveis"></div>
        <div class="esp-mao" id="espMao" hidden></div>
        <p class="msg" id="msg" role="status" aria-live="polite"></p>
        <ol class="placar" id="placar" aria-label="Bases em jogo"></ol>
        <details class="diario"><summary>O que aconteceu</summary><ol id="diario" class="diario-l"></ol></details>
      </aside>
    </div>
    <div class="sit" id="sit" hidden></div>
  </section>`;
  const tab = $("#tab", el), pecasEl = $("#pecas", el), marcas = $("#marcas", el), msg = $("#msg", el), dado = $("#dado", el), dadoTxt = $("#dadoTxt", el), boxJ = $("#jogadas", el);
  const pos = ([l, c]) => `left:${((c + 0.5) / TAM * 100).toFixed(3)}%;top:${((l + 0.5) / TAM * 100).toFixed(3)}%`;
  const vivoAinda = () => minha === vivo && el.isConnected;
  const salvar = () => guardar("partida", S);
  const diz = (t, tom = "") => { msg.textContent = t; msg.className = "msg " + tom; S.log.unshift(t); S.log = S.log.slice(0, 40); $("#diario", el).innerHTML = S.log.map(x => `<li>${esc(x)}</li>`).join(""); };

  /* desenha as peças nos lugares do estado (agrupando torres) */
  function pintar(){
    const occ = ocupacao(E), feitas = new Set(); let h = "";
    for (const b of E.bases) E.pecas[b].forEach((r, k) => {
      let lugar, torre = false;
      if (r < 0) lugar = vagaBase(b, k);
      else if (r === ZF) lugar = vagaZF(b, k);
      else { const c = chave(b, r), lst = occ[c] || []; torre = lst.length === 2; if (torre && feitas.has(c)) return; feitas.add(c); lugar = casaDe(b, r); }
      const esc1 = E.escudo && (E.escudo[b] === k || (torre && E.pecas[b][E.escudo[b]] === r));
      const txt = `${torre ? "Torre Química de duas peças" : "Peça " + (k + 1)} ${INFO[b].nome.toLowerCase()}, ${onde(r)}${esc1 ? ", com o Escudo Químico" : ""}`;
      h += `<button type="button" class="peca ${torre ? "torre" : ""} ${r === ZF ? "fim" : ""} ${esc1 ? "escudo" : ""}" data-b="${b}" data-k="${k}" style="${pos(lugar)}" aria-label="${esc(txt)}" tabindex="-1" disabled>${pecaSVG(b, cfg.tema, torre)}</button>`;
    });
    pecasEl.innerHTML = h;
    $$(".peca", pecasEl).forEach(p => p.addEventListener("click", () => tocarPeca(p.dataset.b, +p.dataset.k)));
    $$(".peca", pecasEl).forEach(p => { p.addEventListener("mouseenter", () => prever(p)); p.addEventListener("focus", () => prever(p)); p.addEventListener("mouseleave", limparPrevia); p.addEventListener("blur", limparPrevia); });
    placar();
  }
  function placar(){
    $("#placar", el).innerHTML = E.bases.map((b, i) => { const P = E.pecas[b], I = INFO[b], lugar = E.colocacao.indexOf(b);
      return `<li class="${i === E.vez && !E.fim ? "agora" : ""}" style="--c:${I.cor}"><span class="pl-peca">${pecaSVG(b, cfg.tema)}</span><b>${esc(cfg.jog[b].nome)}</b> <span class="mini">${cfg.jog[b].tipo !== "pessoa" ? "computador" : cfg.duplas ? "dupla" : "pessoa"}</span>
      <span class="pl-num">Na BQ: ${P.filter(r => r < 0).length} · no percurso: ${P.filter(r => r >= 0 && r < ZF).length} · na ZF: ${P.filter(r => r === ZF).length}${E.pular[b] ? " · fica uma rodada sem jogar" : ""}${S.esp ? ` · cartas especiais: ${(S.esp.mao[b] || []).length}` : ""}${E.par ? ` · equipe com ${esc(cfg.jog[parceiro(E, b)].nome)}${quemMove(E, b) !== b ? " · terminou e joga pelas peças da parceira" : ""}${E.lugarEquipes.includes(b) || E.lugarEquipes.includes(parceiro(E, b)) ? ` · <b>equipe em ${E.lugarEquipes.indexOf(E.lugarEquipes.includes(b) ? b : parceiro(E, b)) + 1}º lugar</b>` : ""}` : lugar >= 0 ? ` · <b>${lugar + 1}º lugar</b>` : ""}</span></li>`; }).join("");
    const b = E.bases[E.vez], I = INFO[b];
    $("#vez", el).innerHTML = E.fim ? "<b>Fim da partida</b>" : `<span class="vez-peca" style="--c:${I.cor}">${pecaSVG(b, cfg.tema)}</span><span>Vez de <b>${esc(cfg.jog[b].nome)}</b> · Base ${I.nome} (${I.forma})${E.lances ? " · lance extra" : ""}${quemMove(E) !== b ? ` · move as peças de ${esc(cfg.jog[quemMove(E)].nome)}` : ""}</span>`;
  }
  function situacao(){
    const s = $("#sit", el);
    s.innerHTML = `<h2>Situação da partida</h2><table class="tabela"><caption>Onde está cada peça, rodada ${E.rodada}</caption><thead><tr><th scope="col">Base</th>${[1, 2, 3, 4].map(n => `<th scope="col">Peça ${n}</th>`).join("")}</tr></thead><tbody>${E.bases.map(b => `<tr><th scope="row">${esc(cfg.jog[b].nome)} (${INFO[b].nome})</th>${E.pecas[b].map(r => `<td>${esc(onde(r))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  const fala = m => m.tipo === "escudo" ? `🛡️ proteger a peça ${m.k + 1}, ${onde(m.de)}` : m.tipo === "sair" ? "tirar uma peça da Base Química" : `${m.esp === "energia" ? "⚡ Energia de Ligação: " : m.bonus ? "⭐ bônus: " : ""}${m.tipo === "torre" ? "a Torre Química" : "a peça " + (m.k + 1)} ${onde(m.de).replace(/^no /, "do ").replace(/^na /, "da ").replace(/^do percurso, /, "da ")} para ${m.para === ZF ? "a Zona Final" : m.para > ULTIMA ? "a casa " + (m.para - ULTIMA) + " da Área de Segurança" : "a " + (m.para + 1) + "ª casa"}${m.captura.length ? " e capturar" : ""}${m.forma ? " e formar uma torre" : ""}${m.desfaz ? " (desfaz a torre)" : ""}`;
  function marcar(m){ marcas.innerHTML = m ? `<span class="alvo ${m.captura.length ? "captura" : ""}" style="${pos(m.tipo === "sair" ? casaDe(m.base, 0) : casaDe(m.base, m.para))}"></span>` : ""; }
  function prever(p){ if (fase !== "mover") return; const m = L.find(j => j.base === p.dataset.b && (j.k === +p.dataset.k || (j.tipo === "sair" && E.pecas[j.base][+p.dataset.k] < 0))); marcar(m); }
  const limparPrevia = () => marcar(null);

  function oferecer(){
    const b = E.bases[E.vez];
    $$(".peca", pecasEl).forEach(p => { const pode = L.some(j => j.base === p.dataset.b && (j.k === +p.dataset.k || (j.tipo === "sair" && p.dataset.b === b && E.pecas[b][+p.dataset.k] < 0))); p.disabled = !pode; p.tabIndex = pode ? 0 : -1; p.classList.toggle("pode", pode); });
    boxJ.innerHTML = `<p class="mini">Toque numa peça destacada ou escolha aqui:</p>` + L.map((m, i) => `<button type="button" class="bt sec jog" data-i="${i}">${esc(fala(m)[0].toUpperCase() + fala(m).slice(1))}</button>`).join("")
      + (L[0]?.esp ? `<button type="button" class="bt sutil" id="espVolta">Voltar sem usar a carta</button>` : "");
    const volta = $("#espVolta", boxJ); if (volta) volta.onclick = () => { if (ocupado) return; delete S.esp.pend; diz("A carta especial voltou para a mão."); voltarRolar(); };
    $$(".jog", boxJ).forEach(x => { x.onclick = () => executar(L[+x.dataset.i]); x.onmouseenter = x.onfocus = () => marcar(L[+x.dataset.i]); x.onmouseleave = x.onblur = limparPrevia; });
    $(".jog", boxJ)?.focus({ preventScroll: true });
  }
  function tocarPeca(b, k){
    if (fase !== "mover" || ocupado) return;
    const op = L.filter(j => j.base === b && (j.k === k || (j.tipo === "sair" && E.pecas[b][k] < 0)));
    if (op.length === 1) executar(op[0]); else if (op.length > 1) { diz("Esta peça tem mais de uma jogada: escolha na lista ao lado."); $$(".jog", boxJ).find(x => op.includes(L[+x.dataset.i]))?.focus(); }
  }
  function travar(){ fase = "esperar"; boxJ.innerHTML = ""; marcar(null); $$(".peca", pecasEl).forEach(p => { p.disabled = true; p.tabIndex = -1; p.classList.remove("pode"); }); maoEsp(); }

  /* anima a peça casa por casa (ou pula direto, sem movimento) */
  async function andar(m){
    const sel = `.peca[data-b="${m.base}"][data-k="${m.k}"]`, p = $(sel, pecasEl); if (!p || semAnimar()) return;
    p.classList.add("andando");
    const passos = m.tipo === "sair" ? [0] : caminho(m.de, m.n || (m.bonus ? BONUS : E.dado));
    for (const r of passos) { p.style.cssText = pos(casaDe(m.base, r)); tocar("tique"); await espera(150); if (!vivoAinda()) return; }
  }

  async function lancar(){
    if (fase !== "rolar" || ocupado || !vivoAinda()) return; ocupado = true; fase = "rolando"; dado.disabled = true;
    let d = rolar();
    if (S.esp && S.esp.catal === E.bases[E.vez]) { const d2 = rolar(); S.esp.catal = null; diz(`🧪 Catalisador: o dado saiu ${d} e ${d2}; vale o ${Math.max(d, d2)}.`, "ok"); d = Math.max(d, d2); }
    E.dado = d; maoEsp();
    if (!semAnimar()) { const cubo = $(".cubo", dado); cubo.style.transition = "none"; cubo.style.transform = `rotateX(${360 + Math.random() * 360}deg) rotateY(${360 + Math.random() * 360}deg)`; void cubo.offsetWidth; cubo.style.transition = ""; cubo.style.transform = GIRO[d]; tocar("tique"); await espera(700); }
    else { dado.classList.add("sem-giro"); $(".cubo", dado).style.transform = GIRO[d]; }
    if (!vivoAinda()) return;
    const b = E.bases[E.vez], quem = cfg.jog[b].nome; dadoTxt.textContent = `${quem} tirou ${d}`;
    L = jogadas(E); salvar(); ocupado = false;
    if (!L.length) { diz(`${quem} tirou ${d} e não tem jogada${d === 6 ? ", mas o 6 dá outro lance" : ""}.`); await espera(J(b).bot ? 900 : 1500); return seguir(d === 6); }
    diz(`${quem} tirou ${d}. ${L.length === 1 ? "Uma jogada possível." : L.length + " jogadas possíveis."}`);
    if (J(b).bot) { travar(); await espera(650); if (vivoAinda()) executar(escolher(E, L, cfg.jog[b].tipo)); return; }
    fase = "mover"; oferecer();
  }

  async function executar(m){
    if (m?.esp) return aplicarEsp(m);
    if (!m || ocupado || !vivoAinda()) return; ocupado = true; travar();
    const b = E.bases[E.vez], dono = m.base, quem = cfg.jog[b].nome + (dono !== b ? ` (pelas peças de ${cfg.jog[dono].nome})` : ""), seis = m.bonus ? !!S.bonus?.seis : E.dado === 6;
    if (m.bonus) delete S.bonus;
    await andar(m); if (!vivoAinda()) return;
    const ev = aplicar(E, m);
    if (m.captura.length) { S.stats.capturas[b] = (S.stats.capturas[b] || 0) + m.captura.length; const vit = m.captura[0].base; diz(`🌊 Onda Eletromagnética! ${quem} mandou ${m.captura.length === 2 ? "a torre" : "uma peça"} de ${cfg.jog[vit].nome} de volta à Base Química.`, "forte"); tocar("para"); if (!J(b).bot) ctx.P.jogos.capturas++; }
    else if (m.tipo === "sair") diz(`${quem} tirou uma peça da Base Química.`);
    else if (m.forma) { S.stats.torres++; diz(`${quem} formou uma Torre Química: ninguém passa por ela.`); if (!J(b).bot) ctx.P.jogos.torres++; }
    else diz(m.bonus ? `⭐ ${quem} usou o bônus e avançou ${BONUS} casas.` : `${quem} andou ${E.dado} ${E.dado === 1 ? "casa" : "casas"}.`);
    if (ev.concluiu) { S.stats.concluidas[b] = (S.stats.concluidas[b] || 0) + 1; diz(`${quem} levou uma peça à Zona Final.`, "forte"); tocar("certa"); if (!J(b).bot) ctx.P.jogos.concluidas++; }
    pintar(); salvar();
    let capCarta = false;
    if (ev.cq !== null && !E.fim && !m.bonus) capCarta = !!(await carta(b, m.tipo === "torre" ? m.ks[0] : m.k, ev.cq, dono));
    if (!vivoAinda()) return;
    if (ev.passou) diz(`${cfg.jog[dono].nome} levou as quatro peças à Zona Final. Agora, na vez de ${cfg.jog[dono].nome}, o dado move as peças de ${cfg.jog[ev.passou].nome}, a parceira de equipe.`, "forte");
    if (ev.venceu && ev.equipe) { diz(`🏆 A equipe ${cfg.jog[ev.equipe[0]].nome} e ${cfg.jog[ev.equipe[1]].nome} levou as oito peças à Zona de Isolamento Químico e venceu!${E.fim ? "" : " A partida segue pelas outras colocações."}`, "forte"); confete(); tocar("festa"); }
    else if (ev.equipe) diz(`A equipe ${cfg.jog[ev.equipe[0]].nome} e ${cfg.jog[ev.equipe[1]].nome} concluiu o percurso em ${ev.lugar}º lugar.`, "forte");
    else if (ev.venceu) { diz(`🏆 ${quem} levou as quatro peças à Zona de Isolamento Químico e venceu! A partida segue pelas outras colocações.`, "forte"); confete(); tocar("festa"); }
    else if (ev.lugar) diz(`${quem} concluiu o percurso em ${ev.lugar}º lugar.`, "forte");
    ocupado = false;
    /* bônus de 10 casas: por levar uma peça à Zona Final ou por capturar (no lance ou no avanço da carta); um por jogada */
    const porque = ev.concluiu ? "da Zona Final" : (m.captura.length || capCarta) ? "da captura" : "";
    if (porque && !E.fim && !fora(E, b) && await bonus(b, seis, porque)) return;
    seguir(seis);
  }

  /* o bônus de 10 casas (Zona Final ou captura): escolher uma peça para avançar 10 casas */
  async function bonus(b, seis, porque = "da Zona Final"){
    const LB = jogadasBonus(E), quem = cfg.jog[b].nome;
    if (!LB.length) { if (E.regras.bonus !== false) diz(`${quem} ganhou o bônus de ${BONUS} casas, mas nenhuma peça pode usá-lo agora.`); return false; }
    S.bonus = { seis }; salvar();
    diz(`⭐ Bônus ${porque}: ${quem} escolhe uma peça para avançar ${BONUS} casas.`, "forte"); tocar("certa");
    dadoTxt.textContent = `${quem}: bônus de ${BONUS} casas`; L = LB;
    if (J(b).bot) { travar(); await espera(650); if (vivoAinda()) executar(escolher(E, L, cfg.jog[b].tipo)); return true; }
    fase = "mover"; oferecer(); return true;
  }

  /* a Casa de Questão: a carta sai do baralho do Rei da Base dono do braço, sem repetir até acabar */
  async function carta(b, k, abs, peca = b){
    let cap = false;
    const dono = DONO_BRACO(abs), leitorB = E.bases.includes(dono) && dono !== b ? dono : E.bases[(E.vez + 1) % E.bases.length];
    let pilha = S.pilhas[dono]; if (!pilha || !pilha.length) pilha = S.pilhas[dono] = pilhaCQ(baralho(dono, cfg.conjunto).map(c => c.id), QUESTOES, cfg);
    let c = null; while (!c && pilha.length) c = cartaDe(pilha.pop()); if (!c) c = porId(embaralhar(baralho(dono, cfg.conjunto).map(x => x.id))[0]); salvar();
    const abrir = cc => abrirCarta({ carta: cc, jogador: J(b), leitor: { base: leitorB, nome: cfg.jog[leitorB].nome }, modo: cfg.modo, inclusivo: cfg.inclusivo, rapido: true });
    const registrar = (cc, rr) => { S.stats.cartas++; if (rr.ok) S.stats.certas++; if (rr.recuperou) S.stats.recuperacoes++; if (!J(b).bot) { if (cc.banco) ctx.questao(cc.q, !!rr.ok); else ctx.carta(cc, rr); } };
    let r = await abrir(c);
    if (!vivoAinda()) return;
    registrar(c, r);
    /* carta especial Segunda Chance: outra carta da mesma cor, e vale o resultado da nova */
    if (S.esp && !r.ok && !r.recuperou && (S.esp.mao[b] || []).includes("segunda")
        && (J(b).bot || await confirmar("Usar a Segunda Chance?", `<p>${esc(cfg.jog[b].nome)} tem a carta especial 🔁 Segunda Chance: responde outra carta da mesma cor, e vale o resultado da nova.</p>`, "Usar a Segunda Chance"))) {
      if (!vivoAinda()) return;
      S.esp.mao[b].splice(S.esp.mao[b].indexOf("segunda"), 1); S.stats.especiais = (S.stats.especiais || 0) + 1; diz(`🔁 ${cfg.jog[b].nome} usou a Segunda Chance.`, "ok");
      let c2 = null; while (!c2 && pilha.length) c2 = cartaDe(pilha.pop());
      if (!c2) { pilha = S.pilhas[dono] = pilhaCQ(baralho(dono, cfg.conjunto).map(x => x.id), QUESTOES, cfg); while (!c2 && pilha.length) c2 = cartaDe(pilha.pop()); }
      if (c2) { c = c2; salvar(); r = await abrir(c); if (!vivoAinda()) return; registrar(c, r); }
    }
    const cat = CATEGORIAS[c.cat], quem = cfg.jog[b].nome;
    if (r.ok) { const x = efeitoCarta(E, peca, k, cat.acerto); cap = !!x.ev?.captura?.length; diz(x.ok ? `${quem} acertou e avançou ${cat.acerto === 1 ? "uma casa" : "duas casas"}${x.ev?.captura?.length ? ", com captura" : ""}.` : `${quem} acertou, mas não pôde avançar: ${x.motivo}.`, "ok"); if (x.ev?.captura?.length) S.stats.capturas[b] = (S.stats.capturas[b] || 0) + x.ev.captura.length; if (x.ev?.venceu) { diz(`🏆 ${quem} venceu!`, "forte"); confete(); } }
    else if (cat.erro === -1) { const x = efeitoCarta(E, peca, k, -1); diz(x.ok ? `${quem} errou e voltou uma casa.` : `${quem} errou; ia voltar uma casa, mas ${x.motivo}.`); }
    else if (cat.erro === "rodada") { if (r.recuperou) diz(`${quem} fez a atividade de recuperação e segue jogando.`, "ok"); else { E.pular[b] = (E.pular[b] || 0) + 1; diz(`${quem} errou e fica uma rodada sem jogar.`); } }
    else diz(`${quem} errou e fica na mesma casa.`);
    if (r.ok) ganharEsp(b);
    pintar(); salvar();
    return cap;
  }

  async function seguir(deNovo){
    if (!vivoAinda()) return;
    if (E.fim) return terminar();
    const pulos = proxima(E, deNovo);
    if (S.esp && !E.lances) { S.esp.usou = false; S.esp.catal = null; delete S.esp.pend; }   // nova vez: pode usar outra carta especial
    pulos.forEach(pb => diz(`${cfg.jog[pb].nome} fica esta rodada sem jogar.`));
    salvar(); pintar(); fase = "rolar"; L = []; maoEsp();
    const b = E.bases[E.vez];
    dadoTxt.textContent = deNovo && E.lances ? `${cfg.jog[b].nome}: o 6 dá outro lance!` : `Vez de ${cfg.jog[b].nome}`;
    if (J(b).bot) { dado.disabled = true; await espera(700); if (!vivoAinda()) return; if (await botEsp(b)) return; lancar(); }
    else { dado.disabled = false; dado.focus({ preventScroll: true }); }
  }

  function terminar(){
    telaCheia(false); travar(); dado.disabled = true;
    if (!S.contou) { S.contou = true; ctx.P.jogos.fim++; ctx.salvar(); }
    salvar();
    const ord = E.par ? E.lugarEquipes.map((b, i) => { const p = parceiro(E, b); return `<li style="--c:${INFO[b].cor}"><span class="pl-peca">${pecaSVG(b, cfg.tema)}${pecaSVG(p, cfg.tema)}</span><b>${i + 1}º lugar: equipe ${esc(cfg.jog[b].nome)} e ${esc(cfg.jog[p].nome)}</b> · capturas: ${(S.stats.capturas[b] || 0) + (S.stats.capturas[p] || 0)}</li>`; }).join("")
      : E.colocacao.map((b, i) => `<li style="--c:${INFO[b].cor}"><span class="pl-peca">${pecaSVG(b, cfg.tema)}</span><b>${i + 1}º lugar: ${esc(cfg.jog[b].nome)}</b> · capturas: ${S.stats.capturas[b] || 0}</li>`).join("");
    const caixa = document.createElement("div"); caixa.className = "fim-partida";
    caixa.innerHTML = `<h2>Fim da partida</h2><ol class="placar">${ord}</ol>
      <p>Cartas respondidas: <b>${S.stats.cartas}</b>, com <b>${S.stats.certas}</b> acertos${S.stats.recuperacoes ? ` e ${S.stats.recuperacoes} recuperações` : ""}. Torres formadas: ${S.stats.torres}.${S.esp ? ` Cartas especiais usadas: ${S.stats.especiais || 0}.` : ""}</p>
      <p class="mini">Vencer não vale nota: o que conta para aprender está em <a href="#/desempenho">Meu desempenho</a>.</p>
      <p><a class="bt" href="#/jogar/nova">Nova partida</a> <a class="bt sec" href="#/cartas">Rever as cartas</a></p>`;
    $(".jogo-meio", el).before(caixa); caixa.querySelector("a").focus();
  }

  /* ---------- cartas especiais (modo expandido): ver especiais.js ---------- */
  function maoEsp(){
    const box = $("#espMao", el); if (!box) return; if (!S.esp || E.fim) { box.hidden = true; return; }
    const b = E.bases[E.vez], mao = S.esp.mao[b] || [], humano = !J(b).bot, pode = humano && fase === "rolar" && !ocupado && !S.esp.usou;
    box.hidden = false;
    box.innerHTML = `<h3 class="esp-tit">✨ Cartas especiais de ${esc(cfg.jog[b].nome)} <span class="mini">(${mao.length} de ${MAO})</span></h3>`
      + (mao.length ? `<ul class="esp-lista">${mao.map((k, i) => { const d = ESPECIAIS[k]; return `<li><details><summary><span aria-hidden="true">${d.ic}</span> ${esc(d.nome)}</summary><p class="mini">${esc(d.faz)}</p></details>${d.quando === "vez" ? `<button type="button" class="bt sec mini-bt" data-esp="${i}" ${pode ? "" : "disabled"}>Usar</button>` : `<span class="mini">usada ao errar</span>`}</li>`; }).join("")}</ul>`
        : `<p class="mini">Acerte uma Casa de Questão para ganhar uma carta especial.</p>`)
      + (S.esp.usou && humano ? `<p class="mini">Uma carta especial por vez: a desta vez já foi usada.</p>` : pode && mao.some(k => ESPECIAIS[k].quando === "vez") ? `<p class="mini">Use antes de lançar o dado.</p>` : "");
    $$("[data-esp]", box).forEach(x => x.onclick = () => usarEsp(b, +x.dataset.esp));
  }
  function ganharEsp(b){
    if (!S.esp || E.fim) return; const mao = S.esp.mao[b] = S.esp.mao[b] || [], quem = cfg.jog[b].nome;
    if (mao.length >= MAO) { diz(`${quem} já tem ${MAO} cartas especiais e não ganhou outra.`); return; }
    const k = sacar(S.esp, J(b).bot); mao.push(k); diz(`✨ ${quem} ganhou a carta especial ${ESPECIAIS[k].ic} ${ESPECIAIS[k].nome}.`, "ok"); salvar();
  }
  const gastarEsp = (b, k) => { const mao = S.esp.mao[b], i = mao.indexOf(k); if (i >= 0) mao.splice(i, 1); S.esp.usou = true; delete S.esp.pend; S.stats.especiais = (S.stats.especiais || 0) + 1; };
  function voltarRolar(){
    const b = E.bases[E.vez]; fase = "rolar"; L = []; boxJ.innerHTML = ""; marcar(null); salvar(); pintar(); maoEsp();
    if (J(b).bot) { dado.disabled = true; setTimeout(() => vivoAinda() && lancar(), 600); }
    else { dado.disabled = false; dadoTxt.textContent = `${cfg.jog[b].nome}: agora lance o dado`; dado.focus({ preventScroll: true }); }
  }
  /* conta o que um avanço de carta especial fez (sem Casa de Questão e sem bônus de 10 casas) */
  function depoisEsp(x, quem, n, b){
    if (!x.ok) { diz(`${quem}: nenhuma peça pôde avançar (${x.motivo}).`); return; }
    const ev = x.ev; diz(`✨ ${quem} avançou ${n} casas${ev.captura?.length ? " e capturou" : ""}.`, "ok");
    if (ev.captura?.length) { S.stats.capturas[b] = (S.stats.capturas[b] || 0) + ev.captura.length; if (!J(b).bot) ctx.P.jogos.capturas++; }
    if (ev.concluiu) { S.stats.concluidas[b] = (S.stats.concluidas[b] || 0) + 1; diz(`${quem} levou uma peça à Zona Final.`, "forte"); if (!J(b).bot) ctx.P.jogos.concluidas++; }
    if (ev.venceu) { diz(`🏆 ${ev.equipe ? `A equipe ${cfg.jog[ev.equipe[0]].nome} e ${cfg.jog[ev.equipe[1]].nome}` : quem} venceu!`, "forte"); confete(); tocar("festa"); }
    else if (ev.lugar) diz(`${quem} concluiu o percurso em ${ev.lugar}º lugar.`, "forte");
    if (ev.passou) diz(`${cfg.jog[x.ev.base].nome} terminou; agora joga pelas peças de ${cfg.jog[ev.passou].nome}.`, "forte");
  }
  async function usarEsp(b, i){
    if (ocupado || fase !== "rolar" || !S.esp || S.esp.usou || b !== E.bases[E.vez]) return;
    const k = S.esp.mao[b][i], d = ESPECIAIS[k], quem = cfg.jog[b].nome, dono = quemMove(E, b); if (!d) return;
    if (k === "catalisador") { gastarEsp(b, k); S.esp.catal = b; diz(`🧪 ${quem} usou o Catalisador: neste lance, o dado é jogado duas vezes e vale o maior número.`, "forte"); salvar(); maoEsp(); dado.focus({ preventScroll: true }); return; }
    if (k === "escudo" || k === "energia") {
      const LL = k === "escudo" ? E.pecas[dono].map((r, kk) => ({ tipo: "escudo", esp: k, base: dono, k: kk, de: r, para: r, captura: [] })).filter(m => m.de >= 0 && m.de <= ULTIMA)
        : jogadasAvanco(E, AVANCO).map(m => ({ ...m, esp: k, n: AVANCO }));
      if (!LL.length) { diz(k === "escudo" ? `Nenhuma peça de ${quem} está no percurso para receber o Escudo Químico. A carta fica na mão.` : `Nenhuma peça de ${quem} pode avançar ${AVANCO} casas agora. A carta fica na mão.`); return; }
      S.esp.pend = k; L = LL; fase = "mover"; dado.disabled = true;
      diz(k === "escudo" ? `🛡️ ${quem}: escolha a peça que recebe o Escudo Químico.` : `⚡ ${quem}: escolha a peça que avança ${AVANCO} casas com a Energia de Ligação.`);
      oferecer(); maoEsp(); return;
    }
    ocupado = true; travar(); dado.disabled = true;
    const outras = E.bases.filter(x => x !== b && !fora(E, x)).map(J);
    const r = await abrirEspecial({ id: k, quem: J(b), outras, aoQuestao: (q, ok) => ctx.questao(q, ok) });
    if (!vivoAinda()) return;
    ocupado = false;
    if (r.cancelou) { diz(`${quem} guardou a carta ${d.nome} para depois.`); return voltarRolar(); }
    gastarEsp(b, k);
    if (k === "compartilhamento") {
      if (r.ok) { depoisEsp(avancarMelhor(E, dono, AVANCO_COOP), quem, AVANCO_COOP, b); if (!E.fim) depoisEsp(avancarMelhor(E, quemMove(E, r.com), AVANCO_COOP), cfg.jog[r.com].nome, AVANCO_COOP, r.com); }
      else diz(`🤝 ${quem} e ${cfg.jog[r.com].nome} não acertaram; as peças ficam onde estão.`);
    } else if (k === "cientista") {
      const alvo = cfg.jog[r.alvo].nome;
      if (r.ok) { const x = recuarMelhor(E, quemMove(E, r.alvo), RECUO); diz(x.ok ? `🔬 ${alvo} errou o desafio de ${quem}: uma peça voltou ${x.n} ${x.n === 1 ? "casa" : "casas"}.` : `🔬 ${alvo} errou o desafio, mas ${x.motivo}.`, "forte"); }
      else diz(`🔬 ${alvo} acertou o desafio de ${quem}.`, "ok");
    } else if (r.ok) depoisEsp(avancarMelhor(E, dono, AVANCO), quem, AVANCO, b);
    else diz(`${quem} não acertou a carta ${d.nome}; a peça fica onde está.`);
    pintar(); salvar();
    if (E.fim) return terminar();
    voltarRolar();
  }
  /* Escudo Químico (escolhido) ou Energia de Ligação (a jogada escolhida) */
  async function aplicarEsp(m){
    if (ocupado || !vivoAinda()) return; ocupado = true; travar();
    const b = E.bases[E.vez], quem = cfg.jog[b].nome; gastarEsp(b, m.esp);
    if (m.esp === "escudo") { E.escudo = { ...(E.escudo || {}), [m.base]: m.k }; diz(`🛡️ ${quem} protegeu a peça ${m.k + 1} com o Escudo Químico até a próxima vez.`, "ok"); tocar("certa"); }
    else { await andar(m); if (!vivoAinda()) return; depoisEsp({ ok: true, ev: aplicar(E, m) }, quem, m.n, b); }
    pintar(); salvar(); ocupado = false;
    if (E.fim) return terminar();
    voltarRolar();
  }
  /* o computador usa no máximo uma carta por vez: Energia, depois Catalisador, depois Escudo (Segunda Chance, ao errar) */
  async function botEsp(b){
    if (!S.esp || S.esp.usou || fora(E, b)) return false;
    const mao = S.esp.mao[b] || [], dono = quemMove(E, b), quem = cfg.jog[b].nome;
    if (mao.includes("energia")) { const LL = jogadasAvanco(E, AVANCO).map(m => ({ ...m, esp: "energia", n: AVANCO })); if (LL.length) { diz(`⚡ ${quem} usou a Energia de Ligação.`); aplicarEsp(escolher(E, LL, cfg.jog[b].tipo)); return true; } }
    if (mao.includes("catalisador")) { gastarEsp(b, "catalisador"); S.esp.catal = b; diz(`🧪 ${quem} usou o Catalisador.`); salvar(); maoEsp(); return false; }
    if (mao.includes("escudo")) { const ks = E.pecas[dono].map((r, k) => [r, k]).filter(([r]) => r >= 0 && r <= ULTIMA).sort((x, y) => y[0] - x[0]);
      if (ks.length) { aplicarEsp({ tipo: "escudo", esp: "escudo", base: dono, k: ks[0][1], de: ks[0][0], para: ks[0][0], captura: [] }); return true; } }
    return false;
  }

  dado.onclick = lancar;
  $("#btSit", el).onclick = e => { const s = $("#sit", el), ab = s.hidden; s.hidden = !ab; e.target.setAttribute("aria-expanded", String(ab)); if (ab) { situacao(); s.scrollIntoView({ behavior: semAnimar() ? "auto" : "smooth" }); } };
  $("#btSair", el).onclick = () => { if (E.fim || confirm("Sair da partida? Ela fica salva neste aparelho e dá para continuar depois.")) { salvar(); location.hash = "#/jogar/nova"; } };
  if (S.esp) delete S.esp.pend;
  pintar(); maoEsp();
  if (S.ordem && !S.ordemDita) { S.ordemDita = true; diz("Lances para decidir quem começa: " + S.ordem.map(([b, d]) => `${cfg.jog[b].nome} ${d}`).join(", ") + "."); }
  if (E.fim) terminar();
  else { const b = E.bases[E.vez]; dadoTxt.textContent = `Vez de ${cfg.jog[b].nome}`; if (S.bonus) { L = jogadasBonus(E); dadoTxt.textContent = `${cfg.jog[b].nome}: bônus de ${BONUS} casas`; if (!L.length) { delete S.bonus; seguir(false); } else if (J(b).bot) { travar(); setTimeout(() => vivoAinda() && executar(escolher(E, L, cfg.jog[b].tipo)), 700); } else { fase = "mover"; oferecer(); } }
    else if (E.dado) { L = jogadas(E); if (!L.length) seguir(E.dado === 6); else if (J(b).bot) { travar(); setTimeout(() => vivoAinda() && executar(escolher(E, L, cfg.jog[b].tipo)), 600); } else if (L.length) { fase = "mover"; oferecer(); dado.disabled = true; $(".cubo", dado).style.transform = GIRO[E.dado]; } else seguir(E.dado === 6); }
    else if (J(b).bot) { dado.disabled = true; setTimeout(() => vivoAinda() && lancar(), 700); } else dado.focus({ preventScroll: true }); }
  const cap = ligarCaptura($(".jogo-area", el), { nome: () => `${E.tab}-bases-rodada-${E.rodada}` });
  return { desmontar(){ vivo++; cap.parar(); telaCheia(false); } };
}
