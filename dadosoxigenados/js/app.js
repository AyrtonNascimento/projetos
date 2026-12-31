/* OxigenoDados 3D · rotas, dados e progresso. Etapa 1: Início, Moléculas, Comparar, RA, RV, Cartões e Sobre. Etapa 3: Aprender (Jornada do Oxigênio, seis mundos e 16 unidades). Etapa 2: Dados (jogo dos sete dados, desafios, dados soltos e planificações), com foto e gravação da tela (cap2d.js, só administrador). */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { funcoes } from "./funcoes.js";
import { resumoUnidade } from "./conteudo/indice.js";
import { xp, nivel, invFeita, temaFeito } from "./xp.js";
import { conferir, zerar } from "./festa.js";
import * as CAP from "./cap2d.js";
import { vestir } from "./mascote.js";
import * as OFF from "./offline.js";

export const ID = "dados_oxigenadas", NOME = "OxigenoDados 3D";
const ROTAS = { inicio: "inicio", aprender: "aprender", unidade: "unidade", dados: "dados", investigar: "investigar", mundo: "mundo", moleculas: "biblioteca", molecula: "molecula", comparar: "comparar", ra: "ra", rv: "rv", cartoes: "cartoes", turmas: "turmas", aovivo: "aovivo", sobre: "sobre" };
const TITULOS = { inicio: "Início", aprender: "Aprender", unidade: "Unidade", dados: "Dados", investigar: "Investigar", mundo: "Mundo Real", moleculas: "Moléculas", molecula: "Molécula", comparar: "Comparar moléculas", ra: "Realidade Aumentada", rv: "Realidade Virtual", cartoes: "Cartões", turmas: "Turmas", aovivo: "Aula ao vivo", sobre: "Fontes e requisitos" };
let aqui = "", atual = null, despir = () => {}, pedido = 0, jaAbriu = false;

/* progresso do estudante, salvo na conta como nos outros projetos */
const P = { trilha: "medio", desafios: [], rodadas: { j: 0, c: 0, e: 1, m: {} }, vistas: [], unidades: {}, investigacoes: {}, mundo: {}, quem: 0, sab: [], salas: {} };
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, lista = x => Array.isArray(x) ? x : [];
/* estruturas das unidades (do OrganiLab 3D): baixadas só quando alguém abre a Jornada */
let baixando = null;
const ctx = { D: null, minha: null, E: null,
  estruturas(){ return baixando || (baixando = Promise.all(["../organica/dados/estruturas.json", "../organica/dados/moleculas.json"].map(u => fetch(u).then(r => { if (!r.ok) throw new Error("as estruturas não carregaram"); return r.json(); })))
    .then(([E, O]) => { E.porId = new Map([...O.moleculas, ...E.estruturas].map(m => [m.id, m])); ctx.E = E; return E; }).catch(e => { baixando = null; throw e; })); },
  est(id){ const m = this.D.porId.get(id) || this.E.porId.get(id); if (!m) throw new Error(`estrutura desconhecida: ${id}`); return m; },
  cond(m){ return m.cond || this.E.condensadas[m.id] || ""; },
  progresso: { dados: P, salvar(){ conferir(P); if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso(ID); }, marcar(tipo, id){ if (P[tipo].includes(id)) return; P[tipo].push(id); this.salvar(); } },
  molecula(id){ return id === "minha" ? this.minha : this.D.porId.get(id); },
  /* qualquer molécula com 3D: do catálogo, do construtor ou das unidades (para RA e RV) */
  mol3d(id){ const m = this.molecula(id) || (this.E && this.E.porId.get(id)); return m && m.d3 ? m : null; },
  /* modelo pronto para o visor 3D */
  modelo(m){ if (!m._3d) { m._3d = { ...m.d3, id: m.id, nome: m.nome, iupac: m.iupac, formula: m.formula, cadeia: m.cadeia }; m._3d.funcoes = funcoes(m._3d); } return m._3d; }
};

async function rota(){
  const [nome, ...params] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = aqui = ROTAS[nome] ? nome : "inicio", n = ++pedido, el = $("#conteudo");
  if (atual && atual.desmontar) atual.desmontar();
  atual = null; despir(); despir = () => {}; CAP.rota(r);
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false");
  $$("#abas a").forEach(a => a.dataset.r.split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.title = `${TITULOS[r]} · ${NOME}`;
  if (OFF.barrar(el, r)) return;
  try {
    const mod = await import(`./${ROTAS[r]}.js`); if (n !== pedido) return;
    el.innerHTML = ""; scrollTo(0, 0);
    const t = await mod.montar(el, ctx, params);
    if (n !== pedido) { if (t && t.desmontar) t.desmontar(); return; }
    atual = t || null; despir = vestir(el, r, ctx, (r === "investigar" || r === "mundo") && !!params[0]);
    if (jaAbriu) el.focus({ preventScroll: true }); jaAbriu = true;
  } catch (e) { console.error(e); if (n === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)} <br><a href="#/inicio">Voltar ao início</a></p>`; }
}

$("#menuBt").onclick = () => { const a = $("#abas").classList.toggle("aberto"); $("#menuBt").setAttribute("aria-expanded", String(a)); };
window.QO_STATS = () => [["Nível", (n => `${n.n} (${n.nome})`)(nivel(xp(P).total))], ["XP", String(xp(P).total)], ["Unidades concluídas", String(Object.values(P.unidades).filter(u => resumoUnidade(u).feita).length)], ["Investigações concluídas", String(Object.values(P.investigacoes).filter(invFeita).length)], ["Temas do Mundo Real concluídos", String(Object.values(P.mundo).filter(temaFeito).length)], ["Aulas ao vivo", String(Object.values(P.salas).filter(r => r && r.r).length)], ["Moléculas exploradas", `${P.vistas.length} de ${ctx.D ? ctx.D.moleculas.length : "—"}`], ["Cientistas ouvidos ou lidos", String(P.sab.length)], ["Rodadas dos dados", `${+(P.rodadas || {}).c || 0} certas de ${+(P.rodadas || {}).j || 0}`], ["Desafios dos dados", `${P.desafios.length} de 8`]];
zerar(P);
OFF.iniciar($("#offAviso"));
(async () => {
  try {
    const r = await fetch("dados/moleculas.json"); if (!r.ok) throw new Error("Os dados das moléculas não carregaram.");
    ctx.D = await r.json(); ctx.D.porId = new Map(ctx.D.moleculas.map(m => [m.id, m])); ctx.D.porMarcador = new Map(ctx.D.moleculas.map(m => [m.marcador, m]));
  } catch (e) { $("#conteudo").innerHTML = `<p class="vazio">${esc(e.message)} Recarregue a página.</p>`; return; }
  if (window.GEPTEC_AUTH) GEPTEC_AUTH.progresso(ID, { obter: () => P, aplicar: d => { d = obj(d); P.trilha = d.trilha === "vestibular" ? "vestibular" : "medio"; P.desafios = lista(d.desafios); P.rodadas = obj(d.rodadas); P.vistas = lista(d.vistas); P.unidades = obj(d.unidades); P.investigacoes = obj(d.investigacoes); P.mundo = obj(d.mundo); P.quem = +d.quem || 0; P.sab = lista(d.sab); P.salas = obj(d.salas); zerar(P);
    document.dispatchEvent(new Event("qo:progresso")); if (["inicio", "moleculas", "aprender", "unidade", "investigar", "mundo", "turmas"].includes(aqui)) rota(); } }); // a conta chegou depois da página: desenha de novo com o progresso certo
  window.addEventListener("hashchange", rota); rota();
})();
