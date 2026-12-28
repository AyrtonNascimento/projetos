/* Roletas do NOX · as regras e a tabela periódica com os NOX mais comuns. #/tabela ou #/tabela/Fe */
import { $, $$ } from "../../geometriamolecular/js/util.js";
import { sinal } from "./nox/quimica.js";
import { CARTAS, htmlDe } from "./nox/cartas.js";

/* período: símbolo, grupo, nome, NOX mais comuns em compostos (vazio: gás nobre sem compostos usuais) */
const T = {
  1: [["H", 1, "Hidrogênio", [1, -1]], ["He", 18, "Hélio", []]],
  2: [["Li", 1, "Lítio", [1]], ["Be", 2, "Berílio", [2]], ["B", 13, "Boro", [3]], ["C", 14, "Carbono", [4, 2, -4]], ["N", 15, "Nitrogênio", [-3, 3, 5]], ["O", 16, "Oxigênio", [-2, -1]], ["F", 17, "Flúor", [-1]], ["Ne", 18, "Neônio", []]],
  3: [["Na", 1, "Sódio", [1]], ["Mg", 2, "Magnésio", [2]], ["Al", 13, "Alumínio", [3]], ["Si", 14, "Silício", [4, -4]], ["P", 15, "Fósforo", [5, 3, -3]], ["S", 16, "Enxofre", [-2, 4, 6]], ["Cl", 17, "Cloro", [-1, 1, 3, 5, 7]], ["Ar", 18, "Argônio", []]],
  4: [["K", 1, "Potássio", [1]], ["Ca", 2, "Cálcio", [2]], ["Sc", 3, "Escândio", [3]], ["Ti", 4, "Titânio", [4, 3, 2]], ["V", 5, "Vanádio", [5, 4, 3, 2]], ["Cr", 6, "Cromo", [3, 6, 2]], ["Mn", 7, "Manganês", [2, 4, 7]], ["Fe", 8, "Ferro", [3, 2]], ["Co", 9, "Cobalto", [2, 3]], ["Ni", 10, "Níquel", [2]], ["Cu", 11, "Cobre", [2, 1]], ["Zn", 12, "Zinco", [2]], ["Ga", 13, "Gálio", [3]], ["Ge", 14, "Germânio", [4, 2]], ["As", 15, "Arsênio", [3, 5, -3]], ["Se", 16, "Selênio", [-2, 4, 6]], ["Br", 17, "Bromo", [-1, 1, 5]], ["Kr", 18, "Criptônio", []]],
  5: [["Rb", 1, "Rubídio", [1]], ["Sr", 2, "Estrôncio", [2]], ["Y", 3, "Ítrio", [3]], ["Zr", 4, "Zircônio", [4]], ["Nb", 5, "Nióbio", [5]], ["Mo", 6, "Molibdênio", [6, 4]], ["Tc", 7, "Tecnécio", [7, 4]], ["Ru", 8, "Rutênio", [3, 4]], ["Rh", 9, "Ródio", [3]], ["Pd", 10, "Paládio", [2, 4]], ["Ag", 11, "Prata", [1]], ["Cd", 12, "Cádmio", [2]], ["In", 13, "Índio", [3]], ["Sn", 14, "Estanho", [4, 2]], ["Sb", 15, "Antimônio", [3, 5]], ["Te", 16, "Telúrio", [4, 6, -2]], ["I", 17, "Iodo", [-1, 1, 5, 7]], ["Xe", 18, "Xenônio", [2, 4, 6]]],
  6: [["Cs", 1, "Césio", [1]], ["Ba", 2, "Bário", [2]], ["La", 3, "Lantânio", [3]], ["Hf", 4, "Háfnio", [4]], ["Ta", 5, "Tântalo", [5]], ["W", 6, "Tungstênio", [6, 4]], ["Re", 7, "Rênio", [7, 4]], ["Os", 8, "Ósmio", [4, 8]], ["Ir", 9, "Irídio", [3, 4]], ["Pt", 10, "Platina", [2, 4]], ["Au", 11, "Ouro", [3, 1]], ["Hg", 12, "Mercúrio", [2, 1]], ["Tl", 13, "Tálio", [1, 3]], ["Pb", 14, "Chumbo", [2, 4]], ["Bi", 15, "Bismuto", [3, 5]], ["Po", 16, "Polônio", [4, 2]], ["At", 17, "Astato", [-1, 1]], ["Rn", 18, "Radônio", []]]
};
const REGRAS = [["Substância simples", "Cada átomo tem NOX zero.", "O₂, Fe, N₂"], ["Íon de um átomo só", "O NOX é igual à carga.", "Na⁺: +1; S²⁻: −2"], ["Grupo 1 e prata", "+1 nos compostos.", "NaCl, AgCl"], ["Grupo 2 e zinco", "+2 nos compostos.", "CaO, ZnO"], ["Alumínio", "+3 nos compostos.", "Al₂O₃"], ["Flúor", "−1 nos compostos, sempre.", "LiF"], ["Hidrogênio", "+1 com ametais; −1 com metais (hidretos).", "H₂O; NaH"], ["Oxigênio", "−2 na maioria; −1 nos peróxidos; +2 no OF₂.", "CO₂; H₂O₂"], ["Halogênios (Cl, Br, I)", "−1 quando são o elemento mais eletronegativo.", "MgCl₂"], ["Soma dos NOX", "Zero na substância neutra; igual à carga no íon.", "H₂SO₄: +2 + 6 − 8 = 0"]];
const tipo = L => !L.length ? "g" : L.every(n => n > 0) ? "p" : L.every(n => n < 0) ? "n" : "m";
export function montar(el, ctx, [e0]){
  const TODOS = Object.entries(T).flatMap(([p, L]) => L.map(x => [...x, +p]));
  el.innerHTML = `<div class="cab"><h1>Tabela do NOX</h1><p>As regras primeiro, depois os elementos. Quando a regra não basta, a soma resolve.</p></div>
    <section class="painel"><h2>As regras</h2><dl class="rg">${REGRAS.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b} <small>${c}</small></dd></div>`).join("")}</dl></section>
    <section class="mundo tp-s" aria-labelledby="tpH"><header><h2 id="tpH">Os elementos</h2><p>NOX mais comuns nos compostos. Nas substâncias simples, o NOX é sempre zero.</p></header>
    <ul class="tp-l"><li class="t-p">Só positivo</li><li class="t-m">Positivo e negativo</li><li class="t-n">Negativo</li><li class="t-g">Gás nobre: quase não forma compostos</li></ul>
    <div class="tp-r" tabindex="0" role="region" aria-label="Tabela periódica com os NOX mais comuns. Role para os lados."><div class="tp">${TODOS.map(([s, g, n, L, p]) => `<button type="button" class="t-${tipo(L)}" style="grid-area:${p}/${g}" data-e="${s}" aria-label="${n}, ${s}: ${L.length ? L.map(sinal).join(", ") : "sem NOX comum em compostos"}"><b>${s}</b><small>${L.length ? L.slice(0, 3).map(sinal).join(" ") : "0"}</small></button>`).join("")}</div></div>
    <div id="tpD" aria-live="polite"></div></section>`;
  function abre(s){
    const [, , n, L] = TODOS.find(x => x[0] === s), ex = [...new Map(CARTAS.filter(c => c.el === s && c.cor !== "vermelho").map(c => [c.chave, c])).values()].slice(0, 5); $$("[data-e]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.e === s)));
    $("#tpD").innerHTML = `<div class="painel tp-d"><h3>${n} (${s})</h3><p>${L.length ? `NOX mais comuns em compostos: <b>${L.map(sinal).join(", ")}</b>.` : "Não forma compostos no dia a dia: aparece como átomo isolado, com NOX zero."}</p>${ex.length ? `<p>Nas cartas do jogo:</p><ul class="rev">${ex.map(c => `<li>${htmlDe(c)}<small>${sinal(c.certa)}</small></li>`).join("")}</ul>` : ""}</div>`;
  }
  $$("[data-e]", el).forEach(b => b.onclick = () => abre(b.dataset.e)); abre(TODOS.some(x => x[0] === e0) ? e0 : "Fe");
}
