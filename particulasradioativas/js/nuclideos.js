/* RadioLab 3D · Radionuclídeos: a base inteira, com busca, filtro por série e por modo de decaimento. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { meiaVida } from "./motor.js";

export const simb = (n, grande = false) => `<span class="simb${n.estavel ? " est" : ""}${grande ? " grande" : ""}" aria-hidden="true"><sup>${n.A}${n.estado !== "fundamental" ? "m" : ""}</sup><sub>${n.Z}</sub><span>${n.simbolo}</span></span>`;
export const emissao = m => `<span class="em em-${m.tipo}"><i>${esc(m.rotulo)}</i>${esc({ alfa: "alfa", betaMenos: "beta menos", captura: "captura eletrônica ou β⁺", ti: "transição isomérica" }[m.tipo] || m.tipo)}</span>`;
const sem = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function montar(el, ctx){
  const D = ctx.D, vistos = new Set(ctx.progresso.dados.vistas);
  el.innerHTML = `
  <div class="cab"><h1>Radionuclídeos</h1><p>${D.nuclideos.length} nuclídeos das quatro séries e de exemplos do cotidiano. Os valores vêm do IAEA LiveChart of Nuclides (dados do ENSDF), consultado em 31/12/2026, e todos aguardam a revisão científica.</p></div>
  <div class="filtros">
    <label class="campo">Buscar<input type="search" id="busca" placeholder="Nome, símbolo ou A (ex.: urânio, Po, 210)" autocomplete="off"></label>
    <label class="campo">Modo de decaimento<select id="modo"><option value="">Todos</option><option value="alfa">α (alfa)</option><option value="betaMenos">β⁻ (beta menos)</option><option value="captura">CE/β⁺</option><option value="ti">Transição isomérica</option><option value="estavel">Estáveis</option><option value="ramo">Com ramificação</option></select></label>
    <label class="campo">Ordem<select id="ordem"><option value="z">Z, do maior para o menor</option><option value="mv">Meia-vida, da mais longa</option><option value="nome">Nome</option></select></label>
  </div>
  <div class="series-bt" role="group" aria-label="Série">${[["", "Todas"], ...D.series.map(s => [s.id, s.nome.replace("Série do ", "")]), ["complementar", "Exemplos do cotidiano"]].map(([v, t], i) => `<button type="button" data-s="${v}" aria-pressed="${i === 0}">${esc(t)}</button>`).join("")}</div>
  <details class="painel" id="carta3dBox"><summary><b>Ver todos em 3D</b> (carta dos nuclídeos, com RA e RV)</summary><div class="c3d-slot" id="carta3d"></div><p id="abrir3d" role="status"></p></details>
  <p class="dica" id="quantos" role="status"></p>
  <ul class="nucs" id="lista"></ul>`;
  let serie = "";
  const desenhar = () => {
    const q = sem($("#busca", el).value.trim()), modo = $("#modo", el).value, ord = $("#ordem", el).value;
    let l = D.nuclideos.filter(n => {
      if (serie === "complementar" ? n.grupo !== "complementar" : serie && !n.series.includes(serie)) return false;
      if (modo === "estavel" ? !n.estavel : modo === "ramo" ? n.modos.length < 2 : modo && !n.modos.some(m => m.tipo === modo)) return false;
      return !q || sem(`${n.nome} ${n.simbolo} ${n.A} ${n.simbolo}-${n.A} ${n.id}`).includes(q);
    });
    l = [...l].sort(ord === "nome" ? (a, b) => a.nome.localeCompare(b.nome, "pt-BR") : ord === "mv" ? (a, b) => (b.estavel ? Infinity : b.meiaVida.segundos) - (a.estavel ? Infinity : a.meiaVida.segundos) : (a, b) => b.Z - a.Z || b.A - a.A);
    $("#quantos", el).textContent = `${l.length} de ${D.nuclideos.length} nuclídeos.`;
    $("#lista", el).innerHTML = l.length ? l.map(n => `<li><a class="nucl" href="#/nuclideo/${n.id}">${simb(n)}<span><b>${esc(n.nome)}${vistos.has(n.id) ? ' <span class="sr">(já explorado)</span><span aria-hidden="true" title="já explorado">✓</span>' : ""}</b><small>${n.estavel ? "estável" : esc(meiaVida(n.meiaVida))}</small><small>${n.modos.map(m => esc(m.rotulo)).join(" e ") || "não decai"}${n.series.length ? " · " + n.series.map(s => esc(D.series.find(x => x.id === s).nome.replace("Série do ", ""))).join(", ") : ""}</small></span></a></li>`).join("") : `<li class="vazio">Nenhum nuclídeo com esses filtros.</li>`;
  };
  $$(".series-bt button", el).forEach(b => b.addEventListener("click", () => { serie = b.dataset.s; $$(".series-bt button", el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); desenhar(); }));
  ["#busca", "#modo", "#ordem"].forEach(s => $(s, el).addEventListener("input", desenhar));
  desenhar();
  /* a carta em 3D só monta quando o painel é aberto */
  let palco = null, vivo = true;
  $("#carta3dBox", el).addEventListener("toggle", e => {
    if (!e.target.open || palco) return;
    Promise.all([import("./palco3d.js"), import("./cenas3d.js")]).then(([Pc, C]) => {
      if (!vivo) return;
      const abrir = id => { const n = D.porId.get(id); $("#abrir3d", el).innerHTML = `<a class="btn peq" href="#/nuclideo/${n.id}">Abrir a ficha de ${esc(n.nome)}</a>`; };
      palco = Pc.montarCena($("#carta3d", el), { titulo: "A carta dos nuclídeos em 3D", itens: [{ rot: "Todos", f: C.cCarta, a: { D, abrir } }] });
    }).catch(err => { $("#carta3d", el).innerHTML = `<p class="vazio">O 3D não carregou neste aparelho (${esc(err.message)}).</p>`; });
  });
  return { desmontar(){ vivo = false; if (palco) palco.destruir(); } };
}
