/* Ludo das Ligações Químicas · rotas e progresso (Etapa 1: tabuleiro, regras, Casas de Questão e cartas revisadas; Etapa 2: Aprender e LabLigações). */
import { $, $$, esc, aviso, confete, tocar, pref, mudar, telaCheia } from "./util.js";
import { NOVO, xp, nivel, medalhas, LAB_PARTES } from "./xp.js";
import { CARTAS } from "./cartas.js";
import * as OFF from "./offline.js";
export const ID = "ludo_ligacoes", NOME = "Ludo das Ligações Químicas";
const ROTAS = { inicio: ["inicio", "Início"], jogar: ["jogar", "Jogar"], sala: ["sala", "Ao vivo"], desafio: ["desafio", "Desafios"], aventura: ["aventura", "Aventura"], banco: ["banco", "Banco de questões"], aprender: ["aprender", "Aprender Ligações Químicas"], lab: ["lab", "LabLigações"], moleculas: ["moleculas", "Moléculas em 3D"], cartoesra: ["cartoesra", "Cartões de RA"], ra: ["ra", "Leitor de RA"], universo: ["universo", "Universo das Ligações Químicas"], manual: ["manual", "Manual do jogo"], material: ["material", "Material de Apoio Educacional"], cartas: ["cartastela", "As cartas"], desempenho: ["desempenho", "Meu desempenho"], sobre: ["sobre", "Sobre o projeto"], turmas: ["turmas", "Turmas"], aula: ["aula", "Aula ao vivo do professor"] };
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, num = x => Math.max(0, Math.floor(+x) || 0);
/* progresso vindo da conta: só o formato esperado (exercício: 1 certo de primeira, 0 errado, null sem resposta) */
const mods = d => Object.fromEntries(Object.entries(obj(d)).map(([k, v]) => [k, { fim: num(obj(v).fim) ? 1 : 0, ex: Array.isArray(obj(v).ex) ? obj(v).ex.slice(0, 10).map(x => x === 1 ? 1 : x === 0 ? 0 : null) : [] }]));
const marcas = (d, re) => Object.fromEntries(Object.keys(obj(d)).filter(k => re.test(k)).slice(0, 2000).map(k => [k, 1]));
const contagens = d => Object.fromEntries(Object.entries(obj(d)).filter(([k]) => /^[a-z]{3,20}$/.test(k)).map(([k, v]) => [k, num(v)]));
/* avaliação (ref do professor) e aulas ao vivo (código da sala): só números e identificadores */
const aval = d => Object.fromEntries(Object.entries(obj(d)).filter(([k]) => /^[a-z]{3,20}-[0-5]-\d{1,2}-\d{1,2}$/.test(k)).slice(0, 300).map(([k, v]) => { v = obj(v); return [k, { pc: Math.min(100, num(v.pc)), c: num(v.c), n: num(v.n), d: /^\d{4}-\d{2}-\d{2}$/.test(v.d) ? v.d : "" }]; }));
const aulas = d => Object.fromEntries(Object.entries(obj(d)).filter(([k]) => /^[A-Z0-9]{6}$/.test(k)).slice(0, 500).map(([k, v]) => [k, { r: num(obj(v).r), c: num(obj(v).c) }]));
const lab = d => Object.fromEntries(LAB_PARTES.filter(k => obj(d)[k]).map(k => [k, 1]));
const P = NOVO(); let atual = null, pedido = 0, aqui = "", abriu = false;
const foto = () => ({ x: xp(P), n: nivel(xp(P)).n, d: new Set(medalhas(P).filter(m => m.ok).map(m => m.t)) }); let antes = foto();
function chip(){ const t = xp(P), e = $("#xpChip"); e.hidden = false; e.innerHTML = `<b>${esc(nivel(t).nome)}</b><span>${t} XP</span>`; }
export const ctx = { P,
  /* uma carta respondida por uma pessoa neste aparelho. Só o acerto e a recuperação somam XP; o erro fica no histórico, para revisar. */
  carta(c, r){ const a = P.cartas[c.id] = P.cartas[c.id] || [0, 0], t = P.temas[c.tema] = P.temas[c.tema] || [0, 0]; a[1]++; t[1]++;
    if (r.ok) { a[0]++; t[0]++; P.pts["cat" + c.cat] = (P.pts["cat" + c.cat] || 0) + 1; }
    if (r.recuperacaoCerta) P.pts.recuperacao = (P.pts.recuperacao || 0) + 1;
    P.pts.revisar = (P.pts.revisar || 0) + 1; ctx.salvar(); },
  /* uma questão do banco, na primeira tentativa. XP só na primeira vez que acerta cada questão; as do professor não somam. */
  questao(q, ok){ if (!ok || q.o === "p" || P.qs[q.id]) return; P.qs[q.id] = 1; P.qt[q.t] = (P.qt[q.t] || 0) + 1; const k = q.n <= 2 ? "qbas" : q.n === 3 ? "qint" : "qava"; P.pts[k] = (P.pts[k] || 0) + 1; ctx.salvar(); },
  /* desafio científico vencido: 60 XP uma vez por tema e nível ("novo" na primeira vez) */
  desafio(cfg){ const k = (cfg.tema || "todos") + "|" + (cfg.nivel || 0); if (P.des[k]) return true; P.des[k] = 1; P.pts.desafio = (P.pts.desafio || 0) + 1; ctx.salvar(); return "novo"; },
  /* atividade cooperativa vencida: 30 XP uma vez por tema e nível */
  coop(cfg){ const k = (cfg.tema || "todos") + "|" + (cfg.nivel || 0); if (P.coop[k]) return true; P.coop[k] = 1; P.pts.coop = (P.pts.coop || 0) + 1; ctx.salvar(); return "novo"; },
  /* fase da Aventura: guarda a melhor marca (1 a 3 estrelas) */
  aventura(k, e){ if ((P.av[k] || 0) >= e) return; P.av[k] = e; ctx.salvar(); },
  /* avaliação passada pelo professor: vale a primeira tentativa */
  avaliacao(ref, r){ P.aval = P.aval || {}; if (P.aval[ref]) return; const h = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); P.aval[ref] = { pc: r.pc, c: r.c, n: r.n, d: h }; ctx.salvar(); },
  salvar(){ const d = foto(), a = antes; antes = d; chip(); if (d.x > a.x) aviso(`<b>+${d.x - a.x} XP</b>`, 2200);
    medalhas(P).filter(m => m.ok && !a.d.has(m.t)).forEach(m => { aviso(`<b>Conquista: ${esc(m.t)}</b> ${esc(m.d)}.`, 6000); confete(); tocar("festa"); });
    if (d.n > a.n) aviso(`<b>Você agora é ${esc(nivel(d.x).nome)}!</b>`, 6000); if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso(ID); }
};
async function rota(){
  const [nome, ...par] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = aqui = ROTAS[nome] ? nome : "inicio", k = ++pedido, el = $("#conteudo"); atual?.desmontar?.(); atual = null; telaCheia(false);
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false"); $$("#abas a").forEach(a => a.dataset.r === r ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); document.title = `${ROTAS[r][1]} · ${NOME}`;
  try { const m = await import(`./${ROTAS[r][0]}.js`); if (k !== pedido) return; el.innerHTML = ""; scrollTo(0, 0); const t = await m.montar(el, ctx, par, r); if (k !== pedido) { t?.desmontar?.(); return; } atual = t || null; if (abriu && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); abriu = true; }
  catch (e) { console.error(e); if (k === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}. <a href="#/inicio">Voltar ao início</a></p>`; }
}
$("#menuBt").onclick = () => $("#menuBt").setAttribute("aria-expanded", String($("#abas").classList.toggle("aberto")));
const pp = $("#aparencia"), pintarPref = () => { $("[name=tema]", pp).value = pref.tema; ["som", "anima", "calma", "cheia"].forEach(k => { $(`[name=${k}]`, pp).checked = pref[k]; }); }; pintarPref();
pp.addEventListener("change", e => { const t = e.target; mudar(t.name, t.type === "checkbox" ? t.checked : t.value); if (t.name === "som" && t.checked) tocar("certa"); }); document.addEventListener("lq:pref", pintarPref);
document.addEventListener("click", e => { if (pp.open && !pp.contains(e.target)) pp.open = false; }); pp.addEventListener("keydown", e => { if (e.key === "Escape") { pp.open = false; $("summary", pp).focus(); } });
window.LQ_STATS = () => { const t = xp(P), v = Object.values(P.cartas); return [["Nível", nivel(t).nome], ["XP", String(t)], ["Partidas terminadas", String(P.jogos.fim)], ["Cartas certas", `${v.reduce((a, x) => a + x[0], 0)} de ${v.reduce((a, x) => a + x[1], 0)} respostas`], ["Cartas diferentes acertadas", `${v.filter(x => x[0] > 0).length} de ${CARTAS.length}`], ["Módulos do Aprender concluídos", `${Object.values(P.mods).filter(m => m && m.fim).length} de 11`], ["Partes do LabLigações concluídas", `${LAB_PARTES.filter(k => P.lab[k]).length} de ${LAB_PARTES.length}`], ["Questões do banco acertadas de primeira", String(Object.keys(P.qs).length)], ["Desafios científicos vencidos", String(Object.keys(P.des).length)], ["Atividades cooperativas concluídas", String(Object.keys(P.coop).length)], ["Estrelas da Aventura", `${Object.values(P.av).reduce((s, x) => s + x, 0)} de 72`], ["Conquistas", `${medalhas(P).filter(m => m.ok).length} de ${medalhas(P).length}`]]; };
OFF.iniciar($("#offAviso")); chip();
window.GEPTEC_AUTH?.progresso(ID, { obter: () => P, aplicar: d => { d = obj(d); const g = obj(d.jogos); Object.assign(P, { pts: obj(d.pts), cartas: obj(d.cartas), temas: obj(d.temas), mods: mods(d.mods), lab: lab(d.lab), qs: marcas(d.qs, /^[a-z0-9-]{3,40}$/), qt: contagens(d.qt), des: marcas(d.des, /^[a-z]{3,20}\|[0-5]$/), coop: marcas(d.coop, /^[a-z]{3,20}\|[0-5]$/), av: Object.fromEntries(Object.entries(obj(d.av)).filter(([k, v]) => /^[1-8]-[1-3]$/.test(k) && [1, 2, 3].includes(+v)).map(([k, v]) => [k, +v])), jogos: { fim: num(g.fim), capturas: num(g.capturas), concluidas: num(g.concluidas), torres: num(g.torres), iniciadas: num(g.iniciadas) }, aval: aval(d.aval), aulas: aulas(d.aulas) }); antes = foto(); chip(); if (["inicio", "desempenho", "aprender", "lab", "desafio", "aventura", "turmas"].includes(aqui)) rota(); } });
addEventListener("hashchange", rota); rota();
