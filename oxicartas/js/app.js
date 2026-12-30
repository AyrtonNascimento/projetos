/* OxiCartas · rotas e progresso. */
import { $, $$, esc, aviso, confete, tocar, pref, mudar, guardado, guardar, telaCheia } from "./util.js";
import { NOVO, PONTOS, xp, nivel, missoes, medalhas } from "./xp.js";
import { FUNCOES7 } from "./cartas.js"; import { MOL } from "./moleculas.js";
import * as OFF from "./offline.js"; import { vestir, despir } from "./mascote.js";
export const ID = "oxicartas", NOME = "OxiCartas";
const ROTAS = { inicio: ["inicio", "Início"], jogar: ["jogar", "Jogar"], aprender: ["aprender", "Aprender"], desafios: ["desafios", "Desafios"], cartas: ["cartastela", "As cartas"], auditoria: ["auditoria", "Auditoria das cartas"], desempenho: ["desempenho", "Meu desempenho"], sobre: ["sobre", "Sobre o projeto"] };
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, lista = x => Array.isArray(x) ? x : [], num = x => Math.max(0, Math.floor(+x) || 0);
const nums = x => Object.fromEntries(Object.entries(obj(x)).map(([k, v]) => [k, num(v)]).filter(([, v]) => v)); const P = NOVO(); let atual = null, pedido = 0, aqui = "", abriu = false;
const foto = () => ({ x: xp(P), n: nivel(xp(P)).n, m: new Set(missoes(P).filter(m => m.ok).map(m => m.id)), d: new Set(medalhas(P).filter(m => m.ok).map(m => m.t)) }); let antes = foto();
function chip(){ const t = xp(P), e = $("#xpChip"); e.hidden = false; e.innerHTML = `<b>${nivel(t).nome}</b><span>${t} XP</span>`; }
export const ctx = { P, forma: () => guardado("forma", "atomos"), guardarForma: f => guardar("forma", f),
  /* uma pergunta sobre a função f. Só acerto soma XP; o erro entra no histórico do estudante, e a estrutura errada (mol) fica em P.rever até ele acertar. */
  resposta(f, ok, q, mol){ if (MOL[mol]) { const i = P.rever.indexOf(mol); if (ok && i >= 0) P.rever.splice(i, 1); else if (!ok && i < 0) P.rever.push(mol); } const t = P.top[f] = P.top[f] || [0, 0]; t[1]++; if (ok) { t[0]++; if (q) P.pts[q] = (P.pts[q] || 0) + 1; } ctx.salvar(); },
  ponto(q, n = 1){ P.pts[q] = (P.pts[q] || 0) + n; ctx.salvar(); },
  salvar(){ const d = foto(), a = antes; antes = d; chip(); if (d.x > a.x) aviso(`<b>+${d.x - a.x} XP</b>`, 2200); missoes(P).filter(m => m.ok && !a.m.has(m.id)).forEach(m => { aviso(`<b>Missão concluída: ${m.t}</b> +${PONTOS.missao} XP`, 6000); confete(); tocar("festa"); }); medalhas(P).filter(m => m.ok && !a.d.has(m.t)).forEach(m => aviso(`<b>Medalha: ${m.t}</b> ${m.d}.`, 6000)); if (d.n > a.n) aviso(`<b>Você agora é ${nivel(d.x).nome}!</b>`, 6000); if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso(ID); }
};
async function rota(){
  const [nome, ...par] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = aqui = ROTAS[nome] ? nome : "inicio", k = ++pedido, el = $("#conteudo"); atual?.desmontar?.(); atual = null; despir(); telaCheia(false);
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false"); $$("#abas a").forEach(a => a.dataset.r.split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); document.title = `${ROTAS[r][1]} · ${NOME}`;
  try { const m = await import(`./${ROTAS[r][0]}.js`); if (k !== pedido) return; el.innerHTML = ""; scrollTo(0, 0); const t = await m.montar(el, ctx, par); if (k !== pedido) { t?.desmontar?.(); return; } atual = t || null; vestir(el, r); if (abriu && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); abriu = true; }
  catch (e) { console.error(e); if (k === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}. <a href="#/inicio">Voltar ao início</a></p>`; }
}
$("#menuBt").onclick = () => $("#menuBt").setAttribute("aria-expanded", String($("#abas").classList.toggle("aberto")));
const pp = $("#aparencia"), pintarPref = () => { $("[name=tema]", pp).value = pref.tema; ["som", "anima", "calma", "cheia"].forEach(k => { $(`[name=${k}]`, pp).checked = pref[k]; }); }; pintarPref();
pp.addEventListener("change", e => { const t = e.target; mudar(t.name, t.type === "checkbox" ? t.checked : t.value); if (t.name === "som" && t.checked) tocar("certa"); }); document.addEventListener("ox:pref", pintarPref);
document.addEventListener("click", e => { if (pp.open && !pp.contains(e.target)) pp.open = false; }); pp.addEventListener("keydown", e => { if (e.key === "Escape") { pp.open = false; $("summary", pp).focus(); } });
window.OX_STATS = () => { const t = xp(P), v = Object.values(P.top); return [["Nível", nivel(t).nome], ["XP", String(t)], ["Rodadas terminadas", String(P.jogos.fim)], ["Ligações entre função e estrutura", String(P.pts.associa || 0)], ["Perguntas certas", `${v.reduce((a, x) => a + x[0], 0)} de ${v.reduce((a, x) => a + x[1], 0)}`], ["Grupos funcionais achados", `${P.grupos.length} de ${Object.keys(MOL).length}`], ["Vezes que abriu os sete selos", String(Object.values(P.selos).reduce((a, x) => a + x, 0))], ["Missões concluídas", String(missoes(P).filter(m => m.ok).length)]]; };
OFF.iniciar($("#offAviso")); chip();
window.GEPTEC_AUTH?.progresso(ID, { obter: () => P, aplicar: d => { d = obj(d); const g = obj(d.jogos); Object.assign(P, { pts: obj(d.pts), unid: obj(d.unid), top: Object.fromEntries(Object.entries(obj(d.top)).filter(([k, v]) => FUNCOES7[k] && Array.isArray(v))), grupos: lista(d.grupos).filter(k => MOL[k]), usadas: lista(d.usadas).filter(k => MOL[k]), rever: [...new Set(lista(d.rever).filter(k => MOL[k]))], selos: nums(d.selos), treino: nums(d.treino), jogos: { fim: num(g.fim), pc: num(g.pc), grupos: num(g.grupos), venceu: num(g.venceu) } }); antes = foto(); chip(); if (["inicio", "desempenho"].includes(aqui)) rota(); } });
addEventListener("hashchange", rota); rota();
