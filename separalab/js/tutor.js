/* SeparaLab 360° · QuimiTutor: conversa com IA sobre matéria, misturas e processos de separação.
   Fica num botão flutuante em todas as páginas. Precisa de login e do servidor do GEPTEC; pausa durante as
   avaliações (Quiz diagnóstico e final) e a aula ao vivo. A conversa fica só nesta aba (sessionStorage). */
import { esc, P, NIVEIS, ler } from "./util.js?v=20261225w";
import { api } from "./rede.js?v=20261225w";

const CHAVE = "sl_tutor";
const SUGESTOES = {
  inicio: ["Qual a diferença entre fase e componente?", "Por onde eu começo a estudar misturas?"],
  materia: ["Por que o ar é matéria?", "Derreter gelo é fenômeno físico ou químico?"],
  substancias: ["O ar é substância ou mistura?", "O2 e O3 são a mesma substância?"],
  fases: ["Água com gelo tem quantas fases e componentes?", "O leite é homogêneo ou heterogêneo?"],
  mixbuilder: ["Por que o sal some na água?", "Como sei se uma mistura tem duas fases?"],
  processo: ["Quando eu uso este processo no dia a dia?", "Qual propriedade este processo explora?"],
  processos: ["Como escolho o processo certo para uma mistura?", "Decantação e sedimentação são a mesma coisa?"],
  destilacao: ["Por que a água entra por baixo no condensador?", "Destilação simples serve para água e álcool?"],
  curvas: ["Por que a temperatura fica parada no patamar?", "Como a curva de uma mistura é diferente?"],
  separaflow: ["Em que ordem separo água, areia e sal?", "Por que filtrar antes de evaporar?"],
  laboratorios: ["Como funciona a torre de destilação do petróleo?", "Como separam o oxigênio do ar?"],
  propriedades: ["O que é densidade?", "Como a solubilidade muda com a temperatura?"]
};
const PAUSA = r => r[0] === "aovivo" || (r[0] === "quiz" && ["diagnostico", "final"].includes(r[1]));
const rotaAgora = () => location.hash.replace(/^#\/?/, "").split("/");
const formatar = t => esc(t).split(/\n{2,}/).map(p => {
  const l = p.split("\n");
  if (l.every(x => /^\s*[-•*]\s+/.test(x))) return `<ul>${l.map(x => `<li>${x.replace(/^\s*[-•*]\s+/, "")}</li>`).join("")}</ul>`;
  return `<p>${l.join("<br>")}</p>`;
}).join("").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");

let C = [], aberto = false, ligado = null, enviando = false, motivo = "";
try { C = JSON.parse(sessionStorage.getItem(CHAVE) || "[]").slice(-20); } catch (e) { C = []; }
const guardar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify(C.slice(-20))); } catch (e) {} };

export function ligarTutor(){
  if (document.getElementById("qtBt")) return;
  document.body.insertAdjacentHTML("beforeend", `
    <button type="button" id="qtBt" class="qt-bt" aria-expanded="false" aria-controls="qtPainel" title="QuimiTutor: tire dúvidas com a IA"><span aria-hidden="true">🤖</span><b>QuimiTutor</b></button>
    <section id="qtPainel" class="qt-painel" role="dialog" aria-modal="false" aria-labelledby="qtTit" hidden>
      <header class="qt-cab"><div><b id="qtTit">🤖 QuimiTutor</b><span>tutor com IA sobre misturas e separação</span></div>
        <div><button type="button" class="bt mini" id="qtLimpa" title="Começar outra conversa">🧹 Nova</button>
        <button type="button" class="bt mini" id="qtFecha" aria-label="Fechar o QuimiTutor">✕</button></div></header>
      <div class="qt-log" id="qtLog" role="log" aria-live="polite" tabindex="0"></div>
      <div class="qt-sug" id="qtSug"></div>
      <form class="qt-form" id="qtForm"><label class="sr" for="qtTxt">Sua pergunta</label>
        <textarea id="qtTxt" rows="2" maxlength="1500" placeholder="Pergunte sobre misturas, fases, processos…"></textarea>
        <button class="bt pri" id="qtEnv">Enviar</button></form>
      <p class="qt-nota">A IA pode errar: confira com o professor e com o material. Não escreva dados pessoais. A conversa não fica guardada no servidor.</p>
    </section>`);
  const bt = document.getElementById("qtBt"), painel = document.getElementById("qtPainel"), txt = document.getElementById("qtTxt");
  bt.onclick = () => abrir(!aberto);
  document.getElementById("qtFecha").onclick = () => abrir(false);
  document.getElementById("qtLimpa").onclick = () => { C = []; guardar(); desenhar(); txt.focus(); };
  painel.addEventListener("keydown", e => { if (e.key === "Escape") { abrir(false); bt.focus(); } });
  txt.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); document.getElementById("qtForm").requestSubmit(); } });
  document.getElementById("qtForm").onsubmit = e => { e.preventDefault(); enviar(txt.value); };
  document.getElementById("qtSug").onclick = e => { const b = e.target.closest("[data-sug]"); if (b) enviar(b.dataset.sug); };
  document.getElementById("qtLog").onclick = e => { const b = e.target.closest("[data-ouvir]"); if (b) ler(C[+b.dataset.ouvir].texto); };
  addEventListener("hashchange", () => { if (aberto) desenhar(); bt.hidden = PAUSA(rotaAgora()); if (PAUSA(rotaAgora())) abrir(false); });
  bt.hidden = PAUSA(rotaAgora());
}

async function abrir(sim){
  aberto = sim; const painel = document.getElementById("qtPainel"), bt = document.getElementById("qtBt");
  painel.hidden = !sim; bt.setAttribute("aria-expanded", String(sim)); bt.classList.toggle("ativo", sim);
  if (!sim) return;
  desenhar(); document.getElementById("qtTxt").focus();
  if (ligado === null) {
    try { const r = await api("separalab-tutor", "estado"); ligado = !!r.ligado; motivo = r.motivo || ""; }
    catch (e) { ligado = false; motivo = e.status === 404 || e.status === 0 ? "O QuimiTutor precisa do servidor do GEPTEC (não funciona com a página aberta direto do computador)." : e.message; }
    desenhar();
  }
}

function desenhar(){
  const log = document.getElementById("qtLog"), sug = document.getElementById("qtSug"), r = rotaAgora(), form = document.getElementById("qtForm");
  const ola = `<div class="qt-msg tutor"><p>Olá! Eu sou o <b>QuimiTutor</b>. Posso explicar fases e componentes, ajudar a escolher um processo de separação ou sugerir um experimento seguro. Estou ajustado para o <b>${esc(NIVEIS[P.nivel] || "Ensino Médio")}</b> (troque o nível no topo da página).</p></div>`;
  log.innerHTML = ola + C.map((m, i) => `<div class="qt-msg ${m.papel === "tutor" ? "tutor" : "eu"}${m.erro ? " erro" : ""}">${m.papel === "tutor" ? formatar(m.texto) : `<p>${esc(m.texto).replace(/\n/g, "<br>")}</p>`}
      ${m.papel === "tutor" && !m.erro ? `<button type="button" class="qt-ouvir" data-ouvir="${i}" aria-label="Ouvir esta resposta">🔊</button>` : ""}</div>`).join("")
    + (enviando ? `<div class="qt-msg tutor"><p class="qt-pensa" aria-label="O QuimiTutor está escrevendo">●●●</p></div>` : "")
    + (ligado === false ? `<div class="feedback info">${esc(motivo || "O QuimiTutor está indisponível agora.")}</div>` : "");
  log.scrollTop = log.scrollHeight;
  const pausa = PAUSA(r);
  form.hidden = pausa || ligado === false;
  sug.innerHTML = pausa ? `<div class="feedback info">⏸ O QuimiTutor fica pausado durante avaliações e aulas ao vivo.</div>`
    : C.length || ligado === false ? "" : (SUGESTOES[r[0]] || SUGESTOES.inicio).map(s => `<button type="button" class="qt-chip" data-sug="${esc(s)}">${esc(s)}</button>`).join("");
}

async function enviar(t){
  t = String(t || "").trim(); if (!t || enviando || ligado === false || PAUSA(rotaAgora())) return;
  if (!window.GEPTEC_AUTH || !GEPTEC_AUTH.usuario) { C.push({ papel: "tutor", texto: "Entre com a sua conta GEPTEC para conversar com o QuimiTutor.", erro: true }); desenhar(); if (window.GEPTEC_AUTH && GEPTEC_AUTH.mostrarLogin) GEPTEC_AUTH.mostrarLogin(); return; }
  C.push({ papel: "eu", texto: t }); document.getElementById("qtTxt").value = ""; enviando = true; desenhar();
  const pagina = document.title.split(" · ")[0];
  try {
    const r = await api("separalab-tutor", "perguntar", { mensagens: C.filter(m => !m.erro).slice(-12).map(m => ({ papel: m.papel, texto: m.texto })), contexto: { pagina, nivel: P.nivel } });
    C.push({ papel: "tutor", texto: r.resposta + (r.aviso === "cortada" ? "\n\n(A resposta ficou longa e foi cortada. Peça para eu continuar.)" : "") });
  } catch (e) { C.push({ papel: "tutor", texto: "⚠️ " + e.message, erro: true }); }
  enviando = false; guardar(); desenhar(); document.getElementById("qtTxt").focus();
}
