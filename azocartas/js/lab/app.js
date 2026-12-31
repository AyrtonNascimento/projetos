/* AzoCartas · a página das moléculas (lab.html): Jornada do Nitrogênio, unidades, Investigar, Mundo Real, Moléculas, Comparar, RA, RV e Cartões.
   Mesmo formato do OxiCartas e do AzoNomes; o conteúdo é o do NitrogenoDados 3D. A cor escolhida em Aparência vale nas duas páginas: no tema claro, a página fica clara (sem a classe "jogo"). As outras áreas estão em index.html; o endereço de uma área que não é daqui vai para lá. */
import { $, $$, esc } from "../../../geometriamolecular/js/util.js"; import { funcoes } from "./funcoes.js"; import { conferir, zerar } from "./festa.js"; import { vestir } from "./mascote.js"; import { P, ligar, salvar } from "../progresso.js"; import * as OFF from "../offline.js"; import { ligarAparencia, estatisticas } from "../aparencia.js";
const ROTAS = { aprender: ["aprender", "Jornada do Nitrogênio"], unidade: ["unidade", "Unidade"], investigar: ["investigar", "Investigar"], mundo: ["mundo", "Nitrogênio no Mundo Real"], moleculas: ["biblioteca", "Moléculas"], molecula: ["molecula", "Molécula"], comparar: ["comparar", "Comparar moléculas"], ra: ["ra", "Realidade Aumentada"], rv: ["rv", "Realidade Virtual"], cartoes: ["cartoes", "Cartões de RA"] };
let aqui = "", atual = null, despir = () => {}, pedido = 0, abriu = false, baixando = null;
const baixar = u => fetch(u).then(r => { if (!r.ok) throw new Error("os dados das moléculas não carregaram"); return r.json(); });
const ctx = { D: null, minha: null, E: null,
  /* estruturas das unidades (do OrganiLab 3D): baixadas só quando alguém abre a Jornada ou uma estrutura dela */
  estruturas(){ return baixando || (baixando = Promise.all(["../organica/dados/estruturas.json", "../organica/dados/moleculas.json"].map(baixar)).then(([E, O]) => { E.porId = new Map([...O.moleculas, ...E.estruturas].map(m => [m.id, m])); ctx.E = E; return E; }).catch(e => { baixando = null; throw e; })); },
  est(id){ const m = this.D.porId.get(id) || this.E.porId.get(id); if (!m) throw new Error(`estrutura desconhecida: ${id}`); return m; },
  cond(m){ return m.cond || this.E.condensadas[m.id] || ""; },
  progresso: { dados: P, salvar(){ conferir(P); salvar(); }, marcar(tipo, id){ if (P[tipo].includes(id)) return; P[tipo].push(id); this.salvar(); } },
  molecula(id){ return this.D.porId.get(id); }, mol3d(id){ const m = this.molecula(id) || (this.E && this.E.porId.get(id)); return m && m.d3 ? m : null; },
  modelo(m){ if (!m._3d) { m._3d = { ...m.d3, id: m.id, nome: m.nome, iupac: m.iupac, formula: m.formula, cadeia: m.cadeia }; m._3d.funcoes = funcoes(m._3d); } return m._3d; }
};
async function rota(){
  const [nome = "aprender", ...par] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  if (!ROTAS[nome] || (nome === "aprender" && /^\d+$/.test(par[0]))) return location.replace("index.html" + location.hash);
  const r = aqui = nome, n = ++pedido, el = $("#conteudo"); atual?.desmontar?.(); atual = null; despir(); despir = () => {};
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false"); $$("#abas a").forEach(a => (a.dataset.r || "").split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); document.title = `${ROTAS[r][1]} · AzoCartas`;
  try {
    const mod = await import(`./${ROTAS[r][0]}.js`); if (["ra", "rv"].includes(r) && par[0] && par[0] !== "ler" && !ctx.molecula(par[0])) await ctx.estruturas(); if (n !== pedido) return;
    el.innerHTML = ""; scrollTo(0, 0); const t = await mod.montar(el, ctx, par); if (n !== pedido) { t?.desmontar?.(); return; }
    atual = t || null; despir = vestir(el, r, ctx); if (abriu) el.focus({ preventScroll: true }); abriu = true;
  } catch (e) { console.error(e); if (n === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}. <a href="index.html#/inicio">Voltar ao início</a></p>`; }
}
const cor = () => document.body.classList.toggle("jogo", document.documentElement.dataset.tema !== "claro"); cor(); new MutationObserver(cor).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
ligarAparencia(); OFF.iniciar($("#offAviso")); window.OX_STATS = estatisticas; zerar(P);
(async () => {
  try { ctx.D = await baixar("dados/moleculas.json"); ctx.D.porId = new Map(ctx.D.moleculas.map(m => [m.id, m])); ctx.D.porMarcador = new Map(ctx.D.moleculas.map(m => [m.marcador, m])); }
  catch (e) { $("#conteudo").innerHTML = `<p class="vazio">Não foi possível abrir: ${esc(e.message)}. Recarregue a página.</p>`; return; }
  ligar(() => { zerar(P); if (["moleculas", "aprender", "unidade", "investigar", "mundo"].includes(aqui)) rota(); }); zerar(P); addEventListener("hashchange", rota); rota();
})();
