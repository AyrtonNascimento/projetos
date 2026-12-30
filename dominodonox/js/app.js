/* DOMINOX Digital · rotas e progresso. Etapa 1: as 28 peças, a auditoria, a partida, a calculadora, os conceitos e o treino. */
import { $, $$, esc, aviso, confete, tocar, pref, mudar, guardado, guardar, telaCheia } from "./util.js";
import { NOVO, PONTOS, xp, nivel, missoes, medalhas } from "./xp.js";
import { ESPECIES } from "./pecas.js";
import * as OFF from "./offline.js";
import { vestir, despir, reagir } from "./mascote.js";
import { lerRn, guardarRn } from "../../roletasdonox/js/ponte.js";
import { ler, aprovada } from "./revisao.js";
export const ID = "dominox", NOME = "DOMINOX Digital";
const ROTAS = { inicio: ["inicio", "Início"], jogar: ["jogar", "Jogar"], pecas: ["pecastela", "As 28 peças"], auditoria: ["auditoria", "Auditoria das peças"], calculadora: ["calculadora", "DOMINOX Calc"], aprender: ["aprender", "Aprenda com DOMINOX"], treinar: ["treinar", "Treinar"], laboratorio: ["areas", "Laboratório"], cotidiano: ["areas", "Onde está o NOX?"], tabela: ["areas", "Tabela do NOX"], professor: ["areas", "Professor"], simulado: ["areas", "Simulado"], enem: ["areas", "Questões do ENEM"], diario: ["areas", "Diário de bordo"], desempenho: ["desempenho", "Meu desempenho"], sobre: ["sobre", "Sobre o projeto"] };
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, lista = x => Array.isArray(x) ? x : [], num = x => Math.max(0, Math.floor(+x) || 0);
const P = NOVO(); P.rn = lerRn(); let atual = null, pedido = 0, aqui = "", abriu = false;
const foto = () => ({ x: xp(P), n: nivel(xp(P)).n, m: new Set(missoes(P).filter(m => m.ok).map(m => m.id)), d: new Set(medalhas(P).filter(m => m.ok).map(m => m.t)) }); let antes = foto();
function chip(){ const t = xp(P), e = $("#xpChip"); e.hidden = false; e.innerHTML = `<b>${nivel(t).nome}</b><span>${t} XP</span>`; }
export const ctx = { P, revisao: true, conj: () => { const c = guardado("pecas", null); return c === "revisado" || c === "original" ? c : ctx.revisao ? "revisado" : "original"; }, guardarConj: c => guardar("pecas", c),
  /* uma resposta de NOX. Só acerto soma XP; o erro entra no histórico do estudante, para a revisão. */
  resposta(k, ok){ const t = P.top[k] = P.top[k] || [0, 0]; t[1]++; if (ok) { t[0]++; P.pts[ESPECIES[k].exc ? "excecao" : "nox"] = (P.pts[ESPECIES[k].exc ? "excecao" : "nox"] || 0) + 1; if (!P.esp.includes(k)) P.esp.push(k); } reagir(ok); ctx.salvar(); },
  ponto(q, n = 1){ P.pts[q] = (P.pts[q] || 0) + n; ctx.salvar(); },
  salvar(){ const d = foto(), a = antes; antes = d; chip(); if (d.x > a.x) aviso(`<b>+${d.x - a.x} XP</b>`, 2200); missoes(P).filter(m => m.ok && !a.m.has(m.id)).forEach(m => { aviso(`<b>Missão concluída: ${m.t}</b> +${PONTOS.missao} XP`, 6000); confete(); tocar("festa"); }); medalhas(P).filter(m => m.ok && !a.d.has(m.t)).forEach(m => aviso(`<b>Medalha: ${m.t}</b> ${m.d}.`, 6000)); if (d.n > a.n) aviso(`<b>Você agora é ${nivel(d.x).nome}!</b>`, 6000); if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso(ID); }
};
async function rota(){
  const [nome, ...par] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = aqui = ROTAS[nome] ? nome : "inicio", k = ++pedido, el = $("#conteudo"); atual?.desmontar?.(); atual = null; despir(); telaCheia(false);
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false"); $$("#abas a").forEach(a => a.dataset.r.split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); document.title = `${ROTAS[r][1]} · ${NOME}`;
  try { const m = await import(`./${ROTAS[r][0]}.js`); if (k !== pedido) return; el.innerHTML = ""; scrollTo(0, 0); const t = await m.montar(el, ctx, par, r); if (k !== pedido) { t?.desmontar?.(); return; } atual = t || null; vestir(el, r); if (abriu && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); abriu = true; }
  catch (e) { console.error(e); if (k === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}. <a href="#/inicio">Voltar ao início</a></p>`; }
}
$("#menuBt").onclick = () => $("#menuBt").setAttribute("aria-expanded", String($("#abas").classList.toggle("aberto")));
const pp = $("#aparencia"), pintarPref = () => { $("[name=tema]", pp).value = pref.tema; ["som", "anima", "calma", "cheia"].forEach(k => { $(`[name=${k}]`, pp).checked = pref[k]; }); }; pintarPref();
pp.addEventListener("change", e => { const t = e.target; mudar(t.name, t.type === "checkbox" ? t.checked : t.value); if (t.name === "som" && t.checked) tocar("certa"); }); document.addEventListener("dx:pref", pintarPref);
document.addEventListener("click", e => { if (pp.open && !pp.contains(e.target)) pp.open = false; }); pp.addEventListener("keydown", e => { if (e.key === "Escape") { pp.open = false; $("summary", pp).focus(); } });
window.DX_STATS = () => { const t = xp(P), v = Object.values(P.top); return [["Nível", nivel(t).nome], ["XP", String(t)], ["Partidas terminadas", String(P.jogos.fim)], ["NOX certos", `${v.reduce((a, x) => a + x[0], 0)} de ${v.reduce((a, x) => a + x[1], 0)}`], ["Espécies acertadas", `${P.esp.length} de 28`], ["Missões concluídas", String(missoes(P).filter(m => m.ok).length)]]; };
OFF.iniciar($("#offAviso")); chip(); ler().then(d => { ctx.revisao = aprovada(d); }).catch(() => { /* sem servidor: vale a revisão aprovada pelo autor */ });
window.GEPTEC_AUTH?.progresso(ID, { obter: () => ({ ...P, rn: guardarRn(P.rn) }), aplicar: d => { d = obj(d); const g = obj(d.jogos); Object.assign(P, { pts: obj(d.pts), rn: lerRn(d.rn), unid: obj(d.unid), esp: lista(d.esp).filter(k => ESPECIES[k]), top: obj(d.top), jogos: { fim: num(g.fim), bateu: num(g.bateu), pc: num(g.pc), grupos: num(g.grupos) }, completa: num(d.completa), melhor: num(d.melhor), formulas: lista(d.formulas), quiz: lista(d.quiz) }); antes = foto(); chip(); if (["inicio", "desempenho", "professor", "diario"].includes(aqui) || location.hash === "#/aprender") rota(); } });
addEventListener("hashchange", rota); rota();
