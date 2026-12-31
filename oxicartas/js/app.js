/* OxiCartas · rotas e progresso. */
import { $, $$, esc, aviso, confete, tocar, guardado, guardar, telaCheia } from "./util.js";
import { PONTOS, xp, nivel, missoes, medalhas } from "./xp.js";
import { MOL } from "./moleculas.js";
import { P, ligar, salvar } from "./progresso.js"; import { ligarAparencia, estatisticas } from "./aparencia.js"; import "./ver3d.js";
import { capturaHTML } from "../../capdom.js?v=1";
import * as OFF from "./offline.js"; import { vestir, despir } from "./mascote.js";
const NOME = "OxiCartas";
const ROTAS = { inicio: ["inicio", "Início"], jogar: ["jogar", "Jogar"], aprender: ["aprender", "Unidades curtas"], desafios: ["desafios", "Desafios"], sala: ["sala", "Sala ao vivo"], turmas: ["turmas", "Turmas"], cartas: ["cartastela", "O baralho"], auditoria: ["auditoria", "Auditoria das cartas"], desempenho: ["desempenho", "Meu desempenho"], sobre: ["sobre", "Sobre o projeto"] };
/* áreas que ficam em lab.html */
const LAB = ["unidade", "moleculas", "molecula", "comparar", "ra", "rv", "cartoes"]; let atual = null, pedido = 0, aqui = "", abriu = false;
const foto = () => ({ x: xp(P), n: nivel(xp(P)).n, m: new Set(missoes(P).filter(m => m.ok).map(m => m.id)), d: new Set(medalhas(P).filter(m => m.ok).map(m => m.t)) }); let antes = foto();
function chip(){ const t = xp(P), e = $("#xpChip"); e.hidden = false; e.innerHTML = `<b>${nivel(t).nome}</b><span>${t} XP</span>`; }
export const ctx = { P, forma: () => guardado("forma", "atomos"), guardarForma: f => guardar("forma", f),
  /* uma pergunta sobre a função f. Só acerto soma XP; o erro entra no histórico do estudante, e a estrutura errada (mol) fica em P.rever até ele acertar. */
  resposta(f, ok, q, mol){ if (MOL[mol]) { const i = P.rever.indexOf(mol); if (ok && i >= 0) P.rever.splice(i, 1); else if (!ok && i < 0) P.rever.push(mol); } const t = P.top[f] = P.top[f] || [0, 0]; t[1]++; if (ok) { t[0]++; if (q) P.pts[q] = (P.pts[q] || 0) + 1; } ctx.salvar(); },
  ponto(q, n = 1){ P.pts[q] = (P.pts[q] || 0) + n; ctx.salvar(); },
  salvar(){ const d = foto(), a = antes; antes = d; chip(); if (d.x > a.x) aviso(`<b>+${d.x - a.x} XP</b>`, 2200); missoes(P).filter(m => m.ok && !a.m.has(m.id)).forEach(m => { aviso(`<b>Missão concluída: ${m.t}</b> +${PONTOS.missao} XP`, 6000); confete(); tocar("festa"); }); medalhas(P).filter(m => m.ok && !a.d.has(m.t)).forEach(m => aviso(`<b>Medalha: ${m.t}</b> ${m.d}.`, 6000)); if (d.n > a.n) aviso(`<b>Você agora é ${nivel(d.x).nome}!</b>`, 6000); salvar(); }
};
async function rota(){
  const [nome, ...par] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  if (LAB.includes(nome)) return location.replace("lab.html" + location.hash);
  const r = aqui = ROTAS[nome] ? nome : "inicio", k = ++pedido, el = $("#conteudo"); atual?.desmontar?.(); atual = null; despir(); telaCheia(false); capRota(r);
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false"); $$("#abas a").forEach(a => a.dataset.r.split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); document.title = `${ROTAS[r][1]} · ${NOME}`;
  try { const m = await import(`./${ROTAS[r][0]}.js`); if (k !== pedido) return; el.innerHTML = ""; scrollTo(0, 0); const t = await m.montar(el, ctx, par); if (k !== pedido) { t?.desmontar?.(); return; } atual = t || null; vestir(el, r); if (abriu && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); abriu = true; }
  catch (e) { console.error(e); if (k === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}. <a href="#/inicio">Voltar ao início</a></p>`; }
}
ligarAparencia(); window.OX_STATS = estatisticas;
OFF.iniciar($("#offAviso")); chip();
ligar(() => { antes = foto(); chip(); if (["inicio", "desempenho"].includes(aqui)) rota(); }); antes = foto(); chip();
addEventListener("hashchange", rota); rota();

/* foto e gravação da mesa (só administrador): a barra fica acima do conteúdo nas telas do jogo */
var capJ; // var e sem valor: rota() roda antes desta linha
function capRota(r){
  const quer = ["jogar", "desafios", "sala"].includes(r);
  if (quer && !capJ) { const caixa = document.createElement("div"); caixa.className = "cap-jogo"; $("#conteudo").before(caixa); capJ = { caixa, c: capturaHTML(caixa, () => capJ.caixa.hidden ? null : $("#conteudo .mesa") || $("#conteudo"), { nome: () => "oxicartas-" + aqui, marca: "OxiCartas · GEPTEC/IFAL" }) }; }
  if (capJ) { if (!quer && !capJ.caixa.hidden) capJ.c.parar(); capJ.caixa.hidden = !quer; }
}
