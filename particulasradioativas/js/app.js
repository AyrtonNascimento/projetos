/* RadioLab 3D · rotas, menu agrupado, base de nuclídeos e progresso. V1.0 (fundação): Início, Radionuclídeos, ficha de cada
   nuclídeo, Mapa das séries, Sobre e Auditoria (só administrador). V2.0: Jogar, As cartas e Regras. V3.0: Construtor Nuclear e o modo Detetive nuclear. V4.0: Jornada Nuclear (10 mundos, 60 unidades), Biblioteca e Cientistas. V5.0: Modelos 3D (quatro estilos, comparação e o Nuclídeo em 3D) e Divulgação (só administrador). V6.0: RadioLab RA (cartões com marcador, duas cartas, Quick Look), Cartões de RA e o Universo Nuclear VR (oito salas). V7.0: Laboratório Virtual (10 experimentos), Simulador de meia-vida, Investigar (8 investigações), Mundo Real (15 módulos) e Caderno científico. O resto do menu aparece como "em desenvolvimento", sem link. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { vestir } from "./mascote.js";
import * as OFF from "./offline.js";
import * as XP from "./xp.js";

export const ID = "radiolab", NOME = "RadioLab 3D";
const ROTAS = { inicio: "inicio", progresso: "progresso", certificado: "certificado", questoes: "questoes", nuclideos: "nuclideos", nuclideo: "nuclideo", series: "series", universo: "universo", jogar: "jogar", cartas: "cartas", regras: "regras", construtor: "construtor", jornada: "jornada", unidade: "unidade", biblioteca: "biblioteca", cientistas: "cientistas", modelos: "modelos", ra: "ra", cartoesra: "cartoesra", laboratorio: "laboratorio", meiavida: "meiavida", investigar: "investigar", mundoreal: "mundoreal", caderno: "caderno", divulgar: "divulgar", sobre: "sobre", auditoria: "auditoria", turmas: "turmas", aovivo: "aovivo", painel: "painel", professor: "professor" };
const TITULOS = { inicio: "Início", progresso: "Meu progresso", certificado: "Certificado de participação", questoes: "Exercícios e avaliação", nuclideos: "Radionuclídeos", nuclideo: "Nuclídeo", series: "Mapa das séries", universo: "Universo Nuclear", jogar: "Jogar", cartas: "As cartas", regras: "Regras do jogo", construtor: "Construtor Nuclear", jornada: "Jornada Nuclear", unidade: "Unidade", biblioteca: "Biblioteca", cientistas: "Cientistas", modelos: "Modelos 3D", ra: "RadioLab RA", cartoesra: "Cartões de RA", laboratorio: "Laboratório Virtual", meiavida: "Simulador de meia-vida", investigar: "Investigar", mundoreal: "Mundo Real", caderno: "Caderno científico", divulgar: "Divulgação", sobre: "Sobre", auditoria: "Auditoria do Produto Educacional", turmas: "Turmas", aovivo: "Aula ao vivo", painel: "Painel pedagógico", professor: "Caderno do professor" };

/* o menu da seção 5, em grupos. Item com "r" tem página; item com "v" mostra a versão em que entra. */
export const MENU = [
  { t: "Início", r: "inicio" },
  { t: "Aprender", itens: [{ t: "Jornada Nuclear", r: "jornada", rs: "jornada unidade" }, { t: "Meu progresso (XP e medalhas)", r: "progresso", rs: "progresso certificado" }, { t: "Biblioteca", r: "biblioteca" }, { t: "Cientistas", r: "cientistas" }, { t: "Exercícios e avaliação", r: "questoes/praticar", rs: "questoes" }, { t: "ENEM e Vestibulares", r: "questoes/enem" }] },
  { t: "Jogar", itens: [{ t: "Séries Radioativas (jogo)", r: "jogar" }, { t: "As cartas", r: "cartas" }, { t: "Regras do jogo", r: "regras" }, { t: "Construtor Nuclear", r: "construtor" }] },
  { t: "Explorar", itens: [{ t: "Radionuclídeos", r: "nuclideos", rs: "nuclideos nuclideo" }, { t: "Mapa das séries", r: "series" }, { t: "Comparar núcleos", r: "modelos/comparar", rs: "modelos" }, { t: "Laboratório Virtual", r: "laboratorio" }, { t: "Simulador de meia-vida", r: "meiavida" }, { t: "Investigar", r: "investigar" }, { t: "Mundo Real", r: "mundoreal" }, { t: "Caderno científico", r: "caderno" }] },
  { t: "RA e RV", itens: [{ t: "Universo Nuclear VR (3D, RA e RV)", r: "universo" }, { t: "Modelos 3D", r: "modelos" }, { t: "RadioLab RA (câmera)", r: "ra" }, { t: "Cartões com marcador", r: "cartoesra" }] },
  { t: "Turmas", itens: [{ t: "Turmas", r: "turmas" }, { t: "Aula ao Vivo", r: "aovivo" }, { t: "Painel pedagógico", r: "painel" }, { t: "Caderno do professor", r: "professor" }] },
  { t: "Sobre", itens: [{ t: "Sobre o RadioLab", r: "sobre" }, { t: "Validação", href: "validacao.html" }, { t: "Contato", href: "contato.html" }, { t: "Divulgação", r: "divulgar", admin: true }, { t: "Auditoria do Produto", r: "auditoria", admin: true }] }
];

let aqui = "", atual = null, despir = () => {}, pedido = 0, jaAbriu = false;
const P = { vistas: [], jogos: [], unidades: {}, trilha: "medio", cq: XP.limparConq({}), min: 0, uso: { d3: 0, ra: 0, rv: 0 }, aval: [], bqe: [], salas: {} };
/* V9.0: o que o painel pedagógico lê além das conquistas. Só números e identificadores: nada de texto escrito. */
const inteiro = (v, max) => Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0;
function extras(d){
  d = d || {}; const u = d.uso || {};
  P.min = inteiro(d.min, 100000); P.uso = { d3: inteiro(u.d3, 100000), ra: inteiro(u.ra, 100000), rv: inteiro(u.rv, 100000) };
  P.aval = (Array.isArray(d.aval) ? d.aval : []).filter(a => a && (a.t === "diag" || a.t === "sim") && Number.isInteger(a.pc)).slice(-20)
    .map(a => ({ t: a.t, pc: inteiro(a.pc, 100), d: /^\d{4}-\d{2}-\d{2}$/.test(a.d) ? a.d : "", tm: Object.fromEntries(Object.entries(a.tm || {}).filter(([k, v]) => /^[a-z0-9-]{1,20}$/.test(k) && Number.isInteger(v)).slice(0, 12).map(([k, v]) => [k, inteiro(v, 100)])) }));
  P.bqe = lista(d.bqe).filter(x => /^[a-z0-9-]{3,40}$/.test(x)).slice(-300);
  P.salas = {}; for (const [k, v] of Object.entries(d.salas || {}).slice(0, 80)) if (/^[A-Z0-9]{6}$/.test(k) && v) P.salas[k] = { r: inteiro(v.r, 999), c: inteiro(v.c, 999) };
}
const TRILHAS_OK = ["fund", "medio", "tecnico", "enem", "superior", "prof"];
/* o registro das unidades vem de fora (conta ou aparelho): só passa o que tem a forma certa */
function unidades(u){
  const r = {}; if (!u || typeof u !== "object") return r;
  for (const [k, v] of Object.entries(u)) {
    if (!/^[a-z0-9-]{1,30}$/.test(k) || !v || typeof v !== "object") continue;
    const p = Array.isArray(v.p) ? [...new Set(v.p.filter(x => Number.isInteger(x) && x >= 1 && x <= 8))] : [];
    const q = {}; if (v.q && typeof v.q === "object") for (const [i, x] of Object.entries(v.q)) if (/^\d{1,2}$/.test(i) && (x === 0 || x === 1)) q[i] = x;
    const o = { p, q, at: lista(v.at).slice(0, 40) };
    if (Number.isInteger(v.h) && v.h >= 0 && v.h < 6) o.h = v.h; if (Number.isInteger(v.n) && v.n > 0 && v.n < 30) o.n = v.n;
    if (Number.isInteger(v.auto) && v.auto >= 0 && v.auto < 3) o.auto = v.auto; if (typeof v.t === "string") o.t = v.t.slice(0, 600);
    r[k] = o;
  }
  return r;
}
const lista = x => Array.isArray(x) ? x.filter(v => typeof v === "string").slice(0, 500) : [];
export const ehAdmin = () => !!(window.GEPTEC_AUTH && GEPTEC_AUTH.usuario && GEPTEC_AUTH.usuario.admin);
const ctx = { D: null, admin: ehAdmin,
  progresso: { dados: P, salvar(){ if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso(ID); }, marcar(id){ if (P.vistas.includes(id)) return; P.vistas.push(id); this.salvar(); },
    registrar(r){ P.jogos = [...P.jogos, { m: r.modo, n: r.nivel, a: r.acertos, t: r.total, p: r.pontos }].slice(-50); this.salvar();
      /* desafio concluído: a partida terminou com pelo menos 60 % de acertos (uma vez por modo e nível) */
      if (r.total > 0 && r.acertos / r.total >= 0.6) this.conquistar("des", `${r.modo}:${r.nivel}`); },
    /* conquista nova → guarda, avisa o XP ganho e, se for o caso, o nível novo. Repetir não soma de novo (V8.0). */
    conquistar(tipo, id){
      const def = XP.CONQ[tipo], l = P.cq[tipo]; if (!def || !l || !def.re.test(id) || l.includes(id) || l.length >= def.max) return false;
      const antes = XP.nivel(XP.xp(P).total).n; l.push(id); this.salvar();
      const depois = XP.nivel(XP.xp(P).total); avisarXP(`+${XP.PONTOS[{ exp: "ativ", bq: "certa" }[tipo] || tipo]} XP · ${XP.ROTULO[{ exp: "ativ", bq: "certa" }[tipo] || tipo]}`, depois.n > antes ? `Novo nível: ${depois.nome}!` : "");
      return true;
    },
    /* V9.0: erros do banco (para "questões com mais dificuldade"), avaliações e uso de 3D/RA/RV */
    errou(id){ if (!/^[a-z0-9-]{3,40}$/.test(id) || P.bqe.includes(id) || (P.cq.bq || []).includes(id)) return; P.bqe = [...P.bqe, id].slice(-300); this.salvar(); },
    avaliacao(t, pc, tm){ const d = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); P.aval = [...P.aval, { t, pc: Math.round(pc), d, tm }].slice(-20); this.salvar(); },
    usar(k){ if (k in P.uso) { P.uso[k]++; clearTimeout(this._u); this._u = setTimeout(() => this.salvar(), 4000); } } }
};
/* tempo de atividade: um minuto a cada minuto com a página aberta e visível (guarda a cada cinco) */
setInterval(() => { if (document.hidden) return; P.min++; if (P.min % 5 === 0) ctx.progresso.salvar(); }, 60000);
document.addEventListener("radiolab:uso", e => ctx.progresso.usar(e.detail));

/* o aviso de XP: discreto, some sozinho e é lido pelo leitor de tela */
let avisoT = 0;
function avisarXP(txt, extra){
  let a = document.getElementById("xpAviso"); if (!a) { a = document.createElement("div"); a.id = "xpAviso"; a.className = "xp-aviso"; a.setAttribute("role", "status"); document.body.appendChild(a); }
  a.innerHTML = `<b>${esc(txt)}</b>${extra ? `<span>${esc(extra)}</span>` : ""}<a href="#/progresso">Meu progresso</a>`; a.classList.add("vis");
  clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove("vis"), extra ? 6000 : 3500);
}

function montarMenu(){
  const ul = $("#menu"); let n = 0;
  ul.innerHTML = MENU.map(g => {
    if (g.r) return `<li><a href="#/${g.r}" data-r="${g.r}">${esc(g.t)}</a></li>`;
    const id = `sub${n++}`;
    return `<li class="g" data-rs="${g.itens.map(i => i.rs || i.r || "").join(" ")}"><button type="button" class="grupo" aria-expanded="false" aria-controls="${id}">${esc(g.t)}</button><ul class="sub" id="${id}" hidden>${g.itens.map(i =>
      i.r ? `<li${i.admin ? ' data-admin hidden' : ""}><a href="#/${i.r}" data-r="${i.rs || i.r}">${esc(i.t)}</a></li>`
      : i.href ? `<li><a href="${i.href}">${esc(i.t)}</a></li>`
      : `<li class="breve">${esc(i.t)}<span class="sr"> (em desenvolvimento, entra na ${i.v})</span> <small aria-hidden="true">${i.v}</small></li>`).join("")}</ul></li>`;
  }).join("");
  const fechar = (exceto) => $$(".grupo", ul).forEach(b => { if (b !== exceto) { b.setAttribute("aria-expanded", "false"); $("#" + b.getAttribute("aria-controls")).hidden = true; } });
  $$(".grupo", ul).forEach(b => b.addEventListener("click", () => { const abrir = b.getAttribute("aria-expanded") !== "true"; fechar(b); b.setAttribute("aria-expanded", String(abrir)); $("#" + b.getAttribute("aria-controls")).hidden = !abrir; }));
  document.addEventListener("click", e => { if (!e.target.closest("#menu") && !e.target.closest("#menuBt")) fechar(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { const b = $(".grupo[aria-expanded=true]", ul); fechar(); if (b) b.focus(); } });
  ctx.fecharMenu = () => { fechar(); ul.classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false"); };
}
function marcarMenu(r){
  $$("#menu a[data-r]").forEach(a => a.dataset.r.split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  $$("#menu li.g").forEach(li => li.classList.toggle("atual", li.dataset.rs.split(" ").includes(r)));
  $$("#menu [data-admin]").forEach(li => { li.hidden = !ehAdmin(); });
}

async function rota(){
  const [nome, ...params] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = aqui = ROTAS[nome] ? nome : "inicio", n = ++pedido, el = $("#conteudo");
  if (atual && atual.desmontar) atual.desmontar();
  atual = null; despir(); despir = () => {};
  if (ctx.fecharMenu) ctx.fecharMenu();
  marcarMenu(r);
  document.title = `${TITULOS[r]} · ${NOME}`;
  try {
    const mod = await import(`./${ROTAS[r]}.js`); if (n !== pedido) return;
    el.innerHTML = ""; scrollTo(0, 0);
    const t = await mod.montar(el, ctx, params);
    if (n !== pedido) { if (t && t.desmontar) t.desmontar(); return; }
    atual = t || null; despir = vestir(el, r);
    if (jaAbriu) el.focus({ preventScroll: true }); jaAbriu = true;
  } catch (e) { console.error(e); if (n === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}<br><a href="#/inicio">Voltar ao início</a></p>`; }
}

$("#menuBt").onclick = () => { const a = $("#menu").classList.toggle("aberto"); $("#menuBt").setAttribute("aria-expanded", String(a)); };
window.RL_STATS = () => [["Nuclídeos explorados", `${P.vistas.length} de ${ctx.D ? ctx.D.nuclideos.length : "—"}`], ["Partidas jogadas", String(P.jogos.length)], ["Rodadas certas", `${P.jogos.reduce((s, j) => s + j.a, 0)} de ${P.jogos.reduce((s, j) => s + j.t, 0)}`], ["Unidades da Jornada vistas", `${Object.values(P.unidades).filter(u => u.p.length >= 8).length} de 60`]];
montarMenu();
OFF.iniciar($("#offAviso"));
(async () => {
  try {
    const r = await fetch("dados/nuclideos.json"); if (!r.ok) throw new Error("A base de nuclídeos não carregou.");
    ctx.D = await r.json(); ctx.D.porId = new Map(ctx.D.nuclideos.map(n => [n.id, n]));
  } catch (e) { $("#conteudo").innerHTML = `<p class="vazio">${esc(e.message)} Recarregue a página.</p>`; return; }
  if (window.GEPTEC_AUTH) GEPTEC_AUTH.progresso(ID, { obter: () => P, aplicar: d => { P.vistas = lista(d && d.vistas); P.jogos = Array.isArray(d && d.jogos) ? d.jogos.filter(j => j && typeof j.m === "string" && Number.isFinite(j.a) && Number.isFinite(j.t)).slice(-50) : []; P.unidades = unidades(d && d.unidades); P.trilha = TRILHAS_OK.includes(d && d.trilha) ? d.trilha : "medio"; P.cq = XP.limparConq(d && d.cq); extras(d); if (["inicio", "nuclideos", "jornada", "unidade", "progresso", "certificado"].includes(aqui)) rota(); } });
  /* o login chega depois da página: a aba da auditoria aparece e, se a pessoa já estava nela, a página se redesenha */
  document.addEventListener("geptec:login", () => { marcarMenu(aqui); if (aqui === "auditoria" || aqui === "nuclideo" || aqui === "divulgar") rota(); });
  window.addEventListener("hashchange", rota); rota();
})();
