/* Ludo das Ligações Químicas · a carta digital da Casa de Questão (CQ).
   Modo automático: alternativas, correção na hora e explicação. Modo clássico: o Rei da Base lê e julga;
   a resposta só aparece quando ele pede, com aviso para os outros não olharem.
   A resposta nunca aparece antes da tentativa. No modo inclusivo, o "fica uma rodada sem jogar" vira recuperação. */
import { esc } from "./util.js";
import { CATEGORIAS, TEMAS, REF, PARTES } from "./cartas.js";
import { INFO } from "./tabuleiro.js";
import { embaralhar } from "../../geometriamolecular/js/util.js";
import { MOD_DO_TEMA, porId } from "./conteudo/modulos.js";
import { citadas } from "./formulas.js";
/* "Ver em 3D": as substâncias que a carta cita, na página Moléculas (em outra aba, para não perder a partida) */
export const ver3D = (c, outraAba) => { const s = citadas([c.p, c.r, c.explica].join(" ")); return s.length ? `<p class="carta-3d">🧬 Ver em 3D: ${s.map(x => `<a href="#/moleculas/${encodeURIComponent(x.id)}"${outraAba ? ' target="_blank" rel="noopener"' : ""}>${esc(x.formula)}</a>`).join(" ")}${outraAba ? ' <span class="mini">(abre em outra aba)</span>' : ""}</p>` : ""; };

export const DICAS = {
  valencia: "Valência é quantas ligações o átomo faz. Ela não tem sinal.",
  ions: "Metais costumam perder elétrons (cátions, +). Ametais costumam ganhar (ânions, −). Conte os elétrons da camada de valência.",
  ionica: "Ligação iônica: um átomo passa elétrons ao outro, e os íons de cargas opostas se atraem num cristal.",
  covalente: "Ligação covalente: os átomos compartilham pares de elétrons. Cada par é um traço na fórmula.",
  metalica: "Nos metais, os elétrons ficam livres entre os cátions, como um mar.",
  octeto: "Pense em quantos elétrons faltam para chegar a 8 na camada de valência (2, se só houver a camada K).",
  ligacao: "Ligação química une átomos ou íons dentro da substância.",
  geometria: "Conte as regiões de elétrons em volta do átomo central (ligações e pares livres). Elas se afastam o máximo possível.",
  polaridade: "Veja se as setas das ligações polares se anulam pela simetria da molécula.",
  intermoleculares: "Entre moléculas: ligação de hidrogênio (H com F, O ou N), dipolo-dipolo e forças de London.",
  propriedades: "Pense no que está preso e no que está livre: íons, elétrons ou moléculas.",
  orbitais: "Conte os elétrons nos orbitais ligantes e antiligantes, ou as regiões de elétrons em volta do átomo."
};
export const consequencia = (cat, ok) => { const c = CATEGORIAS[cat]; return ok ? `avança ${c.acerto === 1 ? "uma casa" : "duas casas"}` : c.erro === 0 ? "fica na mesma casa" : c.erro === -1 ? "volta uma casa" : "fica uma rodada sem jogar"; };
function ler(t){ try { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); } catch (e) { /* sem voz */ } }

/* abre a carta e resolve com { ok, recuperou } quando o jogo pode seguir.
   o = { carta, jogador: {base, nome, bot, nivel}, leitor: {base, nome}, modo: "auto"|"classico", inclusivo, rapido, julgar? } */
export function abrirCarta(o){
  const { carta: c, jogador: J, leitor: L } = o, cat = CATEGORIAS[c.cat], I = INFO[L.base] || INFO[J.base];
  return new Promise(res => {
    const fundo = document.createElement("div"); fundo.className = "carta-fundo"; const antes = document.activeElement;
    const alts = c.banco && c.alt[0] === "Verdadeiro" ? c.alt : embaralhar(c.alt);
    fundo.innerHTML = `<section class="carta" role="dialog" aria-modal="true" aria-labelledby="cartaP" style="--c:${I.cor};--cc:${I.clara}">
      <header class="carta-cab"><span class="carta-tag">CQ · ${esc(cat.nome)} · nível ${esc(cat.nivel)}</span><span class="carta-tema">${esc(TEMAS[c.tema])}</span></header>
      <p class="carta-quem">${esc(J.nome)} parou numa Casa de Questão. ${o.modo === "classico" && !J.bot ? `Quem lê: <b>${esc(L.nome)}</b>, Rei da Base ${esc(INFO[L.base].nome.toLowerCase())}.` : ""}</p>
      <h2 id="cartaP" class="carta-p">${esc(c.p)}</h2>
      <p class="carta-cons"><b>Se acertar:</b> ${esc(consequencia(c.cat, true))}. <b>Se errar:</b> ${esc(consequencia(c.cat, false))}${o.inclusivo && cat.erro === "rodada" ? " (no modo inclusivo, vira uma atividade de recuperação)" : ""}.</p>
      <div class="carta-ferr"><button type="button" class="bt sec" data-a="ouvir">🔊 Ouvir</button><button type="button" class="bt sec" data-a="dica">💡 Dica</button></div>
      <p class="carta-dica" hidden></p>
      <div class="carta-corpo"></div>
      <div class="carta-fim" hidden></div>
    </section>`;
    document.body.appendChild(fundo);
    const $ = s => fundo.querySelector(s), corpo = $(".carta-corpo"), fim = $(".carta-fim");
    $("[data-a=ouvir]").onclick = () => ler(c.p + (o.modo === "auto" ? ". Alternativas: " + alts.join("; ") : ""));
    $("[data-a=dica]").onclick = e => { const d = $(".carta-dica"); d.hidden = false; d.textContent = DICAS[c.tema]; e.target.disabled = true; };
    fundo.addEventListener("keydown", e => { if (e.key === "Tab") { const f = [...fundo.querySelectorAll("button:not([disabled]),[href],input,summary")].filter(x => !x.closest("[hidden]")); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
    const fechar = r => { fundo.remove(); try { speechSynthesis.cancel(); } catch (e) {} antes?.focus?.(); res(r); };

    function explicar(ok, escolhida){
      corpo.querySelectorAll("button").forEach(b => { b.disabled = true; if (b.dataset.v === c.certa) b.classList.add("certa"); else if (b.dataset.v === escolhida) b.classList.add("errada"); });
      const orig = c.correcao ? `<details class="carta-orig"><summary>Como estava no jogo de papel</summary><p><b>Pergunta:</b> ${esc(c.original.p)}<br><b>Resposta:</b> ${esc(c.original.r)}</p><p><b>Por que mudou:</b> ${esc(c.correcao.porque)}</p><p class="mini">${esc(REF[c.correcao.ref])}</p></details>` : "";
      fim.hidden = false;
      fim.innerHTML = `<p class="carta-res ${ok ? "ok" : "nao"}" role="status"><b>${ok ? "Acertou!" : "Não foi dessa vez."}</b> ${esc(J.nome)} ${esc(consequencia(c.cat, ok))}.</p>
        <p><b>Resposta:</b> ${esc(c.r)}</p><p class="carta-exp">${esc(c.explica)}</p>${J.bot ? "" : ver3D(c, true)}${!ok && !J.bot && porId(MOD_DO_TEMA[c.tema]) ? (m => `<p class="carta-rec">📘 Para estudar depois: <a href="#/aprender/${m.id}" target="_blank" rel="noopener">Módulo ${m.n} · ${esc(m.titulo)}</a> <span class="mini">(abre em outra aba; a partida continua aqui)</span></p>`)(porId(MOD_DO_TEMA[c.tema])) : ""}${orig}<p class="mini">${esc(PARTES[c.parte])} · carta ${esc(c.id)}</p>
        <div class="carta-bts"><button type="button" class="bt" data-a="seguir">Continuar a partida</button></div>`;
      const seguir = fim.querySelector("[data-a=seguir]");
      if (!ok && cat.erro === "rodada" && o.inclusivo && !J.bot) recuperar(seguir);
      else { seguir.onclick = () => fechar({ ok, recuperou: false }); seguir.focus(); if (J.bot && o.rapido) setTimeout(() => fundo.isConnected && seguir.click(), 3200); }
    }
    /* recuperação: com a explicação à vista, a mesma pergunta, alternativas em outra ordem. Ninguém fica de fora da partida. */
    function recuperar(seguir){
      seguir.hidden = true;
      const r = document.createElement("div"); r.className = "carta-recup";
      r.innerHTML = `<p><b>Atividade de recuperação.</b> Leia a explicação acima e responda de novo. Assim você continua jogando na próxima rodada.</p><div class="carta-alts">${embaralhar(c.alt).map(a => `<button type="button" class="alt" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div>`;
      fim.appendChild(r); r.querySelector("button").focus();
      r.querySelectorAll(".alt").forEach(b => b.onclick = () => {
        const certo = b.dataset.v === c.certa; r.querySelectorAll(".alt").forEach(x => { x.disabled = true; if (x.dataset.v === c.certa) x.classList.add("certa"); });
        const p = document.createElement("p"); p.className = "carta-res " + (certo ? "ok" : "nao"); p.setAttribute("role", "status");
        p.innerHTML = certo ? "<b>Recuperação concluída.</b> Você segue na partida normalmente." : "<b>A resposta certa está marcada.</b> Você segue na partida do mesmo jeito: a recuperação é para aprender, não para punir.";
        r.appendChild(p); seguir.hidden = false; seguir.onclick = () => fechar({ ok: false, recuperou: true, recuperacaoCerta: certo }); seguir.focus();
      });
    }

    if (J.bot) {                                                     // o adversário do sistema responde (com chance pelo nível)
      const acerta = Math.random() < (J.nivel === "facil" ? 0.5 : 0.8), esc2 = acerta ? c.certa : alts.find(a => a !== c.certa);
      corpo.innerHTML = `<div class="carta-alts">${alts.map(a => `<button type="button" class="alt" data-v="${esc(a)}" disabled>${esc(a)}</button>`).join("")}</div><p class="mini">${esc(J.nome)} (computador) está pensando…</p>`;
      setTimeout(() => { if (fundo.isConnected) { corpo.querySelector(".mini").textContent = `${J.nome} escolheu: ${esc2}`; explicar(acerta, esc2); } }, o.rapido ? 900 : 1600);
      return;
    }
    if (o.modo === "auto") {
      corpo.innerHTML = `<p class="mini">Escolha a resposta. Não há tempo marcado.</p><div class="carta-alts">${alts.map(a => `<button type="button" class="alt" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div>`;
      /* na sala ao vivo, o.julgar manda a resposta ao servidor e devolve se acertou (null: não chegou, e a janela fecha) */
      corpo.querySelectorAll(".alt").forEach(b => b.onclick = async () => {
        if (!o.julgar) return explicar(b.dataset.v === c.certa, b.dataset.v);
        corpo.querySelectorAll(".alt").forEach(x => { x.disabled = true; }); const ok = await o.julgar(b.dataset.v);
        if (ok === null) fechar({ ok: false, recuperou: false, falhou: true }); else explicar(ok, b.dataset.v);
      });
      corpo.querySelector(".alt").focus();
    } else {
      corpo.innerHTML = `<p>${esc(J.nome)} responde em voz alta (ou escreve abaixo). Depois, ${esc(L.nome)} confere a resposta e diz se está certa.</p>
        <label class="campo">Resposta de ${esc(J.nome)} (opcional)<textarea rows="2" maxlength="300"></textarea></label>
        <div class="carta-bts"><button type="button" class="bt sec" data-a="ver">👑 Sou ${esc(L.nome)}: ver a resposta</button></div><div class="carta-gab" hidden></div>`;
      const gab = corpo.querySelector(".carta-gab");
      corpo.querySelector("[data-a=ver]").onclick = e => {
        e.target.hidden = true; gab.hidden = false;
        gab.innerHTML = `<p class="aviso-mediador">Só o Rei da Base olha esta parte.</p><p><b>Resposta esperada:</b> ${esc(c.r)}</p><div class="carta-bts"><button type="button" class="bt ok" data-j="1">✔ Acertou</button><button type="button" class="bt nao" data-j="0">✘ Errou</button></div>`;
        gab.querySelectorAll("[data-j]").forEach(b => b.onclick = () => { gab.hidden = true; explicar(b.dataset.j === "1", null); });
        gab.querySelector("[data-j]").focus();
      };
      corpo.querySelector("textarea").focus();
    }
  });
}
