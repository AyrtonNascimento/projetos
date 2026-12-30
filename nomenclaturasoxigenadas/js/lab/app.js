/* OxiNomes · a página das moléculas (lab.html): Moléculas, Comparar, RA, RV e Cartões, no mesmo formato do OxiCartas.
   As outras áreas estão em index.html; o endereço de uma área que não é daqui vai para lá. */
import { $, $$, esc } from "../../../geometriamolecular/js/util.js"; import { funcoes } from "./funcoes.js"; import { conferir, zerar } from "./festa.js"; import { vestir } from "./mascote.js"; import { P, ligar, salvar } from "../progresso.js"; import * as OFF from "../offline.js"; import { ligarAparencia, estatisticas } from "../aparencia.js";
const ROTAS = { moleculas: ["biblioteca", "Moléculas"], molecula: ["molecula", "Molécula"], comparar: ["comparar", "Comparar moléculas"], ra: ["ra", "Realidade Aumentada"], rv: ["rv", "Realidade Virtual"], cartoes: ["cartoes", "Cartões de RA"] };
let aqui = "", atual = null, despir = () => {}, pedido = 0, abriu = false;
const ctx = { D: null, minha: null,
  progresso: { dados: P, salvar(){ conferir(P); salvar(); }, marcar(tipo, id){ if (P[tipo].includes(id)) return; P[tipo].push(id); this.salvar(); } },
  molecula(id){ return this.D.porId.get(id); }, mol3d(id){ const m = this.molecula(id); return m && m.d3 ? m : null; },
  modelo(m){ if (!m._3d) { m._3d = { ...m.d3, id: m.id, nome: m.nome, iupac: m.iupac, formula: m.formula, cadeia: m.cadeia }; m._3d.funcoes = funcoes(m._3d); } return m._3d; }
};
async function rota(){
  const [nome = "moleculas", ...par] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  if (!ROTAS[nome]) return location.replace("index.html" + location.hash);
  const r = aqui = nome, n = ++pedido, el = $("#conteudo"); atual?.desmontar?.(); atual = null; despir(); despir = () => {};
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false"); $$("#abas a").forEach(a => (a.dataset.r || "").split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); document.title = `${ROTAS[r][1]} · OxiNomes`;
  try {
    const mod = await import(`./${ROTAS[r][0]}.js`); if (n !== pedido) return;
    el.innerHTML = ""; scrollTo(0, 0); const t = await mod.montar(el, ctx, par); if (n !== pedido) { t?.desmontar?.(); return; }
    atual = t || null; despir = vestir(el, r, ctx); if (abriu) el.focus({ preventScroll: true }); abriu = true;
  } catch (e) { console.error(e); if (n === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)}. <a href="index.html#/inicio">Voltar ao início</a></p>`; }
}
ligarAparencia(); OFF.iniciar($("#offAviso")); window.OX_STATS = estatisticas; zerar(P);
(async () => {
  try { ctx.D = await fetch("dados/moleculas.json").then(r => { if (!r.ok) throw new Error("os dados das moléculas não carregaram"); return r.json(); }); ctx.D.porId = new Map(ctx.D.moleculas.map(m => [m.id, m])); ctx.D.porMarcador = new Map(ctx.D.moleculas.map(m => [m.marcador, m])); }
  catch (e) { $("#conteudo").innerHTML = `<p class="vazio">Não foi possível abrir: ${esc(e.message)}. Recarregue a página.</p>`; return; }
  ligar(() => { zerar(P); if (aqui === "moleculas") rota(); }); zerar(P); addEventListener("hashchange", rota); rota();
})();
