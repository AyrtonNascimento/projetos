/* OxigenoDados 3D · biblioteca de moléculas com filtros. #/moleculas/<grupo>/<função> */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { FUNCOES } from "./funcoes.js";
import { svg2D } from "../../organica/js/desenho2d.js";

/* as oito funções dos dados 06 e 07 do Capítulo 11, as moléculas com mais de uma função e os hidrocarbonetos de referência */
export const GRUPOS = { alcool: { nome: "Álcoois", grupo: "R–OH", cor: "alcool" }, fenol: { nome: "Fenóis", grupo: "Ar–OH", cor: "fenol" }, eter: { nome: "Éteres", grupo: "R–O–R′", cor: "eter" },
  aldeido: { nome: "Aldeídos", grupo: "R–CHO", cor: "aldeido" }, cetona: { nome: "Cetonas", grupo: "R–CO–R′", cor: "cetona" }, acido: { nome: "Ácidos carboxílicos", grupo: "R–COOH", cor: "acido" },
  ester: { nome: "Ésteres", grupo: "R–COO–R′", cor: "ester" }, sal: { nome: "Sais de ácido carboxílico", grupo: "R–COO⁻ M⁺", cor: "sal" }, mista: { nome: "Funções mistas", grupo: "duas ou mais funções", cor: "mista" },
  ref: { nome: "Hidrocarbonetos de referência", grupo: "só C e H (exemplos do capítulo)", cor: "ref" } };
export const NIVEL = { medio: "Ensino Médio", vestibular: "Revisão e vestibulares" }, DIF = { 1: "Básica", 2: "Intermediária", 3: "Avançada" };
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[₀-₉]/g, d => "₀₁₂₃₄₅₆₇₈₉".indexOf(d));

export function montar(el, ctx, [cat = "", fn = ""]){
  const vi = new Set(ctx.progresso.dados.vistas), D = ctx.D, usadas = [...new Set(D.moleculas.flatMap(m => m.funcoes))].sort((a, b) => FUNCOES[a].nome.localeCompare(FUNCOES[b].nome, "pt"));
  if (!GRUPOS[cat]) cat = "";
  const op = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(t)}</option>`).join("");
  el.innerHTML = `<div class="cab"><h1>Moléculas oxigenadas</h1><p>Toque em uma molécula para abrir o modelo 3D, a estrutura e a ficha. Os oito primeiros grupos são os dos dados 06 e 07 do capítulo. Os sais aparecem com um aviso: são compostos iônicos.</p></div>
  <div class="cats" role="group" aria-label="Categoria"><button type="button" class="fn" data-c="">Todas</button>${Object.entries(GRUPOS).map(([k, c]) => `<button type="button" class="fn cat-${c.cor}" data-c="${k}">${c.nome}</button>`).join("")}</div>
  <div class="filtros">
    <label class="campo">Nome, fórmula ou uso<input type="search" id="fQ" placeholder="etanol, C3H6O, banana…" autocomplete="off"></label>
    <label class="campo">Função<select id="fF"><option value="">Todas</option>${op(Object.fromEntries(usadas.map(f => [f, FUNCOES[f].nome])), fn)}</select></label>
    <label class="campo">Nível<select id="fN"><option value="">Todos</option>${op(NIVEL)}</select></label>
    <label class="campo">Dificuldade<select id="fD"><option value="">Todas</option>${op(DIF)}</select></label>
    <label class="campo">Aplicação<select id="fA"><option value="">Todas</option>${op(D.aplicacoes)}</select></label>
  </div>
  <p class="dica" id="fT" role="status"></p><ul class="grade" id="fG"></ul>
  <div class="vazio" id="fV" hidden><p>Nenhuma molécula com esses filtros.</p><button type="button" class="btn" id="fL">Limpar filtros</button></div>`;
  const filtrar = () => {
    const q = norm($("#fQ").value.trim()), f = $("#fF").value, n = $("#fN").value, d = $("#fD").value, a = $("#fA").value;
    const L = D.moleculas.filter(m => (!cat || m.grupo === cat) && (!f || m.funcoes.includes(f)) && (!n || m.nivel === n) && (!d || m.dif === +d) && (!a || m.apl.includes(a))
      && (!q || norm([m.nome, m.iupac, m.formula, ...m.outros, m.usos].join(" ")).includes(q)));
    $$(".cats button", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === cat)));
    $("#fT").textContent = L.length === 1 ? "1 molécula" : `${L.length} moléculas`;
    $("#fG").innerHTML = L.map(m => `<li><a class="mol cat-${GRUPOS[m.grupo].cor}${vi.has(m.id) ? " vista" : ""}" href="#/molecula/${m.id}"><span class="des">${svg2D(m.d2, { maxEsc: 1.1 })}</span><span class="inf"><b>${esc(m.nome)}</b><small>${m.formula}</small><small class="fs">${m.funcoes.map(x => FUNCOES[x].nome).join(", ")}</small>${vi.has(m.id) ? `<small class="ex-ok">Explorada</small>` : ""}</span></a></li>`).join("");
    $("#fG").hidden = !L.length; $("#fV").hidden = !!L.length;
  };
  $$(".cats button", el).forEach(b => b.onclick = () => { cat = b.dataset.c; filtrar(); });
  $("#fQ").oninput = filtrar; ["#fF", "#fN", "#fD", "#fA"].forEach(s => { $(s).onchange = filtrar; });
  $("#fL").onclick = () => { cat = ""; ["#fQ", "#fF", "#fN", "#fD", "#fA"].forEach(s => { $(s).value = ""; }); filtrar(); $("#fQ").focus(); };
  filtrar();
}
