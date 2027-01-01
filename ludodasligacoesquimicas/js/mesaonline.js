/* Ludo das Ligações Químicas · o tabuleiro da sala entre amigos. O servidor (api/ludo-sala.php) lança o dado, guarda as peças
   e só aceita as jogadas das regras; esta tela mostra o tabuleiro, oferece as jogadas da vez e abre a carta para quem parou na Casa de Questão.
   Os outros veem a pergunta e a resposta ao mesmo tempo. O desenho é o da partida neste aparelho (desenho.js, tabuleiro.js). */
import { $, $$, esc, tocar, confete, semAnimar, telaCheia } from "./util.js";
import { INFO, TAM, ZF, ULTIMA, casaDe, vagaBase, vagaZF, usarTabuleiro } from "./tabuleiro.js";
import { ocupacao, chave, onde, caminho, BONUS } from "./motor.js";
import { tabuleiroSVG, pecaSVG, dadoHTML, GIRO } from "./desenho.js";
import { porId, CATEGORIAS } from "./cartas.js";
import { abrirCarta } from "./carta.js";
import { ligarCaptura } from "./captura-tab.js";
const espera = ms => new Promise(r => setTimeout(r, ms));

export function mesaOnline(el, ctx, acao, chaveMesa){
  let M = null, tab = 0, cartaAberta = false, cartaVista = null, animado = -1, dadoVisto = -1, fimVisto = false, cap = null, vivo = true;
  const tema = "ficha";
  const pos = ([l, c]) => `left:${((c + 0.5) / TAM * 100).toFixed(3)}%;top:${((l + 0.5) / TAM * 100).toFixed(3)}%`;
  const assento = b => M.E.bases.indexOf(b);
  const nome = b => { const n = M.nomes[assento(b)] || "Computador"; return n === "Computador" ? `Computador ${INFO[b].nome.toLowerCase()}` : n; };
  const eComp = b => !M.lugares.includes(assento(b));
  const narra = t => esc(t).replace(/\{([a-z]+)\}/g, (_, b) => INFO[b] ? `<b class="sl-nome" style="--c:${INFO[b].cor}">${esc(nome(b))}</b>` : b);
  const minhaVez = () => M && !M.E.fim && M.eu === M.E.vez;
  const fala = m => m.tipo === "sair" ? "tirar uma peça da Base Química" : `${m.bonus ? "⭐ bônus: " : ""}${m.tipo === "torre" ? "a Torre Química" : "a peça " + (m.k + 1)} ${onde(m.de).replace(/^no /, "do ").replace(/^na /, "da ").replace(/^do percurso, /, "da ")} para ${m.para === ZF ? "a Zona Final" : m.para > ULTIMA ? "a casa " + (m.para - ULTIMA) + " da Área de Segurança" : "a " + (m.para + 1) + "ª casa"}${m.captura.length ? " e capturar" : ""}${m.forma ? " e formar uma torre" : ""}${m.desfaz ? " (desfaz a torre)" : ""}`;

  function montar(){
    usarTabuleiro(M.E.tab); tab = M.E.tab;
    el.innerHTML = `<section class="jogo-area sl-jogo">
      <div class="jogo-topo"><div class="vez" id="vez" aria-live="polite"></div>
        <div class="jogo-bts"><a class="bt sec mini-bt" href="#/manual" target="_blank" rel="noopener">Regras</a><button type="button" class="bt sec mini-bt" data-a="sair" data-f="sair">🚪 Sair</button></div></div>
      <div class="jogo-meio">
        <div class="tab-caixa"><div class="tab" style="--u:${(100 / TAM).toFixed(3)}%">${tabuleiroSVG()}<div class="tab-marcas" id="marcas" aria-hidden="true"></div><div class="tab-pecas" id="pecas"></div></div></div>
        <aside class="jogo-lado">
          <div class="dado-caixa"><button type="button" class="dado" id="dado" aria-label="Lançar o dado" disabled>${dadoHTML()}</button><p class="dado-txt" id="dadoTxt"></p></div>
          <div class="jogadas" id="jogadas" role="group" aria-label="Jogadas possíveis"></div>
          <div id="slCq"></div>
          <ol class="placar" id="placar" aria-label="Bases em jogo"></ol>
          <details class="diario" open><summary>O que aconteceu</summary><ol id="diario" class="diario-l"></ol></details>
        </aside>
      </div>
    </section>`;
    $("#dado", el).onclick = () => { if (minhaVez() && M.fase === "rolar") { $("#dado", el).disabled = true; acao("rolar", { p: M.p }); } };
    telaCheia(true);
    cap?.parar(); cap = ligarCaptura($(".jogo-area", el), { nome: () => `sala-${M.E.tab}-bases-rodada-${M.E.rodada}` });
  }

  function pecas(){
    const E = M.E, occ = ocupacao(E), feitas = new Set(); let h = "";
    for (const b of E.bases) E.pecas[b].forEach((r, k) => {
      let lugar, torre = false;
      if (r < 0) lugar = vagaBase(b, k);
      else if (r === ZF) lugar = vagaZF(b, k);
      else { const c = chave(b, r), lst = occ[c] || []; torre = lst.length === 2; if (torre && feitas.has(c)) return; feitas.add(c); lugar = casaDe(b, r); }
      const txt = `${torre ? "Torre Química de duas peças" : "Peça " + (k + 1)} de ${nome(b)}, ${onde(r)}`;
      h += `<button type="button" class="peca ${torre ? "torre" : ""} ${r === ZF ? "fim" : ""}" data-b="${b}" data-k="${k}" style="${pos(lugar)}" aria-label="${esc(txt)}" tabindex="-1" disabled>${pecaSVG(b, tema, torre)}</button>`;
    });
    $("#pecas", el).innerHTML = h;
  }
  /* a peça que andou faz o caminho casa por casa (quem pede menos movimento vê só o lugar novo) */
  async function animar(){
    const a = M.anda; if (!a || a.p === animado) return; const primeira = animado < 0; animado = a.p;
    if (primeira || semAnimar() || a.de < 0) return;
    const p = $(`.peca[data-b="${a.b}"][data-k="${a.ks[0]}"]`, el); if (!p) return;
    const fim = p.style.cssText; p.classList.add("andando"); p.style.cssText = pos(casaDe(a.b, a.de));
    for (const r of caminho(a.de, a.n)) { if (!vivo || !p.isConnected) return; p.style.cssText = pos(casaDe(a.b, r)); tocar("tique"); await espera(120); }
    if (p.isConnected) { p.style.cssText = fim; p.classList.remove("andando"); }
  }

  function placar(){
    const E = M.E;
    $("#placar", el).innerHTML = E.bases.map((b, i) => { const P = E.pecas[b], I = INFO[b], on = M.on.includes(i);
      return `<li class="${i === E.vez && !E.fim ? "agora" : ""}" style="--c:${I.cor}"><span class="pl-peca">${pecaSVG(b, tema)}</span><b>${esc(nome(b))}</b>${i === M.eu ? ' <span class="mini">você</span>' : ""} <span class="mini">${eComp(b) ? "computador" : on ? "" : "sem sinal: o computador joga por enquanto"}</span>
        <span class="pl-num">Na BQ: ${P.filter(r => r < 0).length} · no percurso: ${P.filter(r => r >= 0 && r < ZF).length} · na ZF: ${P.filter(r => r === ZF).length}${E.pular[b] ? " · fica uma rodada sem jogar" : ""}${E.par ? ` · equipe com ${esc(nome(E.par[b]))}` : ""}</span></li>`; }).join("");
    const b = E.bases[E.vez], I = INFO[b];
    $("#vez", el).innerHTML = E.fim ? "<b>Fim da partida</b>" : `<span class="vez-peca" style="--c:${I.cor}">${pecaSVG(b, tema)}</span><span>${M.eu === E.vez ? "<b>Sua vez</b>" : `Vez de <b>${esc(nome(b))}</b>`} · Base ${I.nome} (${I.forma})${E.lances ? " · lance extra" : ""}</span>`;
    $("#diario", el).innerHTML = M.historico.map(t => `<li>${narra(t)}</li>`).join("");
  }

  function jogadas(){
    const E = M.E, box = $("#jogadas", el), dado = $("#dado", el), txt = $("#dadoTxt", el), b = E.bases[E.vez];
    if (M.dado && M.dadoP !== dadoVisto) { const novo = dadoVisto >= 0; dadoVisto = M.dadoP; const cubo = $(".cubo", dado); if (semAnimar() || !novo) { dado.classList.add("sem-giro"); cubo.style.transform = GIRO[M.dado]; } else { cubo.style.transform = `rotateX(${360 + Math.random() * 360}deg) rotateY(${360 + Math.random() * 360}deg)`; dado.classList.remove("sem-giro"); void cubo.offsetWidth; cubo.style.transform = GIRO[M.dado]; tocar("tique"); } }
    const meu = minhaVez(), foco = box.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    dado.disabled = !(meu && M.fase === "rolar");
    txt.innerHTML = E.fim ? "Partida encerrada" : M.fase === "rolar" ? (meu ? "<b>Sua vez:</b> lance o dado" : `${esc(nome(b))} vai lançar o dado`) : M.fase === "mover" ? (M.bonus ? `${esc(nome(b))}: bônus de ${BONUS} casas` : `${esc(nome(b))} tirou ${E.dado}`) : M.fase === "carta" ? `${esc(nome(b))} parou numa Casa de Questão` : "";
    $$(".peca", el).forEach(p => { p.disabled = true; p.tabIndex = -1; p.classList.remove("pode"); });
    if (!(meu && M.fase === "mover")) { box.innerHTML = ""; $("#marcas", el).innerHTML = ""; return; }
    const L = M.L, acha = (pb, k) => L.map((m, i) => [m, i]).filter(([m]) => m.base === pb && (m.k === k || (m.tipo === "sair" && E.pecas[pb][k] < 0)));
    $$(".peca", el).forEach(p => { const op = acha(p.dataset.b, +p.dataset.k); if (!op.length) return; p.disabled = false; p.tabIndex = 0; p.classList.add("pode");
      p.onclick = () => { if (op.length === 1) mover(op[0][1]); else $(`.jog[data-i="${op[0][1]}"]`, box)?.focus(); }; });
    const marcar = m => { $("#marcas", el).innerHTML = m ? `<span class="alvo ${m.captura.length ? "captura" : ""}" style="${pos(m.tipo === "sair" ? casaDe(m.base, 0) : casaDe(m.base, m.para))}"></span>` : ""; };
    box.innerHTML = `<p class="mini">${M.bonus ? `⭐ Bônus: escolha uma peça para avançar ${BONUS} casas.` : "Toque numa peça destacada ou escolha aqui:"}</p>` + L.map((m, i) => `<button type="button" class="bt sec jog" data-i="${i}" data-f="j${i}">${esc(fala(m)[0].toUpperCase() + fala(m).slice(1))}</button>`).join("");
    $$(".jog", box).forEach(x => { x.onclick = () => mover(+x.dataset.i); x.onmouseenter = x.onfocus = () => marcar(L[+x.dataset.i]); x.onmouseleave = x.onblur = () => marcar(null); });
    (foco && $(`[data-f="${foco}"]`, box) || $(".jog", box))?.focus({ preventScroll: true });
  }
  const mover = i => { $("#jogadas", el).innerHTML = ""; acao("mover", { p: M.p, i }); };

  /* a Casa de Questão: quem parou responde na janela da carta (o servidor corrige); os outros acompanham ao lado */
  function carta(){
    const caixa = $("#slCq", el), E = M.E;
    if (M.fase === "carta" && M.carta) {
      const c = porId(M.carta.id), b = M.carta.b, meu = minhaVez();
      if (meu && !cartaAberta && cartaVista !== M.p) { cartaVista = M.p; abrir(c, b); }
      if (!meu) caixa.innerHTML = `<div class="faixa sl-cq" style="--c:${INFO[b].cor}"><p class="mini">CQ · ${esc(CATEGORIAS[c.cat].nome)}</p><p><b>${esc(nome(b))}</b> parou numa Casa de Questão e está respondendo${eComp(b) || !M.on.includes(assento(b)) ? " (o computador responde)" : ""}:</p><p class="sl-cq-p">${esc(c.p)}</p><ul class="sl-cq-a">${c.alt.map(a => `<li>${esc(a)}</li>`).join("")}</ul></div>`;
      else caixa.innerHTML = "";
      return;
    }
    const u = M.ultCarta;
    if (u && M.p - u.p < 6) { const c = porId(u.id);
      caixa.innerHTML = `<div class="faixa sl-cq ${u.ok ? "ok" : "nao"}" style="--c:${INFO[u.b].cor}"><p><b>${esc(nome(u.b))}</b> ${u.ok ? "acertou" : "errou"} a carta: ${esc(c.p)}</p><p><b>Resposta:</b> ${esc(c.r)}</p><p class="mini">${esc(c.explica)}</p></div>`; }
    else caixa.innerHTML = "";
  }
  async function abrir(c, b){
    cartaAberta = true; const p = M.p, lb = M.carta.leitor;
    const julgar = async v => { const r = await acao("responder", { p, alt: c.alt.indexOf(v) }); return r ? !!r.ok : null; };
    await abrirCarta({ carta: c, jogador: { base: b, nome: nome(b), bot: false }, leitor: { base: lb, nome: nome(lb) }, modo: "auto", inclusivo: M.inclusivo, julgar });
    cartaAberta = false; if (vivo && M) desenhar();
  }

  function fim(){
    if (!M.E.fim || fimVisto) return; fimVisto = true; telaCheia(false);
    const E = M.E, ordem = M.fim?.ordem || [];
    const itens = E.par ? ordem.map((b, i) => `<li style="--c:${INFO[b].cor}"><span class="pl-peca">${pecaSVG(b, tema)}${pecaSVG(E.par[b], tema)}</span><b>${i + 1}º lugar: equipe ${esc(nome(b))} e ${esc(nome(E.par[b]))}</b></li>`).join("")
      : ordem.map((b, i) => `<li style="--c:${INFO[b].cor}"><span class="pl-peca">${pecaSVG(b, tema)}</span><b>${i + 1}º lugar: ${esc(nome(b))}</b></li>`).join("");
    const meus = M.reg || [], venci = E.par ? [ordem[0], E.par[ordem[0]]].includes(E.bases[M.eu]) : ordem[0] === E.bases[M.eu];
    const caixa = document.createElement("div"); caixa.className = "fim-partida";
    caixa.innerHTML = `<h2 tabindex="-1">Fim da partida</h2><ol class="placar">${itens}</ol><p>${meus.length ? `Você respondeu ${meus.length} ${meus.length === 1 ? "carta" : "cartas"} e acertou ${meus.filter(r => r[2]).length}.` : "Você não parou em Casas de Questão nesta partida."}</p>
      <p class="mini">Quem abriu a sala pode começar outra partida.</p>`;
    $(".jogo-meio", el).before(caixa); caixa.querySelector("h2").focus();
    if (venci) { confete(); tocar("festa"); }
  }

  function desenhar(){
    if (!M) return;
    if (M.E.tab !== tab) montar();
    pecas(); placar(); jogadas(); carta(); animar(); fim();
  }
  return {
    atualizar(m){ M = m; if (!vivo) return; if (!tab) montar(); if (!cartaAberta) desenhar(); else { pecas(); placar(); } },
    desmontar(){ vivo = false; cap?.parar(); telaCheia(false); document.querySelector(".carta-fundo")?.remove(); }
  };
}
