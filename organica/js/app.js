/* Química Orgânica Interativa · rotas, dados e progresso */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { funcoes } from "./estrutura.js";

const ROTAS = { inicio: "inicio", moleculas: "biblioteca", molecula: "molecula", comparar: "comparar", construtor: "construtor", ra: "ra", rv: "rv", cartoes: "cartoes", sobre: "sobre" };
const TITULOS = { inicio: "Início", moleculas: "Moléculas", molecula: "Molécula", comparar: "Comparar moléculas", construtor: "Construtor", ra: "Realidade Aumentada", rv: "Realidade Virtual", cartoes: "Cartões", sobre: "Fontes e requisitos" };
let atual = null, pedido = 0, jaAbriu = false;

/* progresso do estudante, salvo na conta como nos outros projetos */
const P = { desafios: [], vistas: [] };
const ctx = { D: null, minha: null,
  progresso: { dados: P, marcar(tipo, id){ if (P[tipo].includes(id)) return; P[tipo].push(id); if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso("organica"); } },
  molecula(id){ return id === "minha" ? this.minha : this.D.porId.get(id); },
  /* modelo pronto para o visor 3D */
  modelo(m){ if (!m._3d) { m._3d = { ...m.d3, id: m.id, nome: m.nome, iupac: m.iupac, formula: m.formula, cadeia: m.cadeia }; m._3d.funcoes = funcoes(m._3d); } return m._3d; }
};

async function rota(){
  const [nome, ...params] = location.hash.replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s) || undefined; } catch (e) { return undefined; } });
  const r = ROTAS[nome] ? nome : "inicio", n = ++pedido, el = $("#conteudo");
  if (atual && atual.desmontar) atual.desmontar();
  atual = null;
  $("#abas").classList.remove("aberto"); $("#menuBt").setAttribute("aria-expanded", "false");
  $$("#abas a").forEach(a => a.dataset.r.split(" ").includes(r) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.title = `${TITULOS[r]} · Química Orgânica Interativa`;
  try {
    const mod = await import(`./${ROTAS[r]}.js`); if (n !== pedido) return;
    el.innerHTML = ""; scrollTo(0, 0);
    const t = await mod.montar(el, ctx, params);
    if (n !== pedido) { if (t && t.desmontar) t.desmontar(); return; }
    atual = t || null;
    if (jaAbriu) el.focus({ preventScroll: true }); jaAbriu = true;
  } catch (e) { console.error(e); if (n === pedido) el.innerHTML = `<p class="vazio">Não foi possível abrir esta página: ${esc(e.message)} <br><a href="#/inicio">Voltar ao início</a></p>`; }
}

$("#menuBt").onclick = () => { const a = $("#abas").classList.toggle("aberto"); $("#menuBt").setAttribute("aria-expanded", String(a)); };
window.QO_STATS = () => [["Desafios do construtor concluídos", `${P.desafios.length} de 8`], ["Moléculas exploradas", `${P.vistas.length} de ${ctx.D ? ctx.D.moleculas.length : "—"}`]];
(async () => {
  try {
    const r = await fetch("dados/moleculas.json"); if (!r.ok) throw new Error("Os dados das moléculas não carregaram.");
    ctx.D = await r.json(); ctx.D.porId = new Map(ctx.D.moleculas.map(m => [m.id, m])); ctx.D.porMarcador = new Map(ctx.D.moleculas.map(m => [m.marcador, m]));
  } catch (e) { $("#conteudo").innerHTML = `<p class="vazio">${esc(e.message)} Recarregue a página.</p>`; return; }
  if (window.GEPTEC_AUTH) GEPTEC_AUTH.progresso("organica", { obter: () => P, aplicar: d => { P.desafios = (d && d.desafios) || []; P.vistas = (d && d.vistas) || []; document.dispatchEvent(new Event("qo:progresso")); } });
  window.addEventListener("hashchange", rota); rota();
})();
