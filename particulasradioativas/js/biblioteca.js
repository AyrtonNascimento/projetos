/* RadioLab 3D · Biblioteca (V4.0, seções 8 e 9): as leis das emissões em forma interativa, A = Z + N, os três níveis
   de representação, o glossário completo (reunido das 60 unidades) e as referências. #/biblioteca */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { PROCESSOS, emitir } from "./motor.js";
import { nota } from "./partida.js";
import { simbolo, nomeElemento } from "./elementos.js";
import { esquema, marcar } from "./blocos.js";
import { MUNDOS, UNIDADES, REFS } from "./jornada/indice.js";

const EMISSOES = ["alfa", "betaMenos", "betaMais", "captura", "gama"];
const PART = { alfa: "⁴₂α", betaMenos: "⁰₋₁β", betaMais: "⁰₊₁β", captura: "", gama: "⁰₀γ" };
const LEI = {
  alfa: "Sai um núcleo de hélio (2 prótons e 2 nêutrons): A diminui 4 e Z diminui 2. O elemento recua duas casas na tabela.",
  betaMenos: "Um nêutron vira próton e sai um elétron (e um antineutrino): A não muda e Z aumenta 1. O elemento avança uma casa.",
  betaMais: "Um próton vira nêutron e sai um pósitron (e um neutrino): A não muda e Z diminui 1. O elemento recua uma casa.",
  captura: "O núcleo captura um elétron do átomo; um próton vira nêutron e sai um neutrino: A não muda e Z diminui 1.",
  gama: "O núcleo excitado libera energia como um fóton: A e Z não mudam. O elemento é o mesmo."
};
const NIVEIS = [
  ["Macroscópico", "o que se vê e se mede", ["Um contador Geiger clica perto de um minério.", "A atividade de uma fonte cai à metade em 30 anos.", "Uma chapa fotográfica fica manchada."]],
  ["Submicroscópico", "o que acontece com as partículas", ["Um núcleo de urânio-238 emite uma partícula α.", "Metade dos núcleos de césio-137 decai.", "Partículas ionizam os grãos da chapa."]],
  ["Simbólico", "como se escreve", ["²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂α", "N = N₀ · (1/2)ⁿ", "A = Z + N"]]
];
const tirar = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* o glossário: junta os termos das 60 unidades, sem repetir, com as unidades onde aparecem */
export async function glossario(){
  const mods = await Promise.all(MUNDOS.map(m => import(`./jornada/m${m.n}.js`).then(x => x.default)));
  const mapa = new Map();
  mods.forEach(mod => Object.entries(mod).forEach(([id, U]) => (U.g || []).forEach(([t, d]) => {
    const k = tirar(t); if (!mapa.has(k)) mapa.set(k, { t, d, u: [] }); mapa.get(k).u.push(id);
  })));
  return [...mapa.values()].sort((a, b) => a.t.localeCompare(b.t, "pt-BR"));
}

export async function montar(el, ctx){
  const D = ctx.D;
  const lista = D.nuclideos.filter(n => !n.estavel).sort((a, b) => b.Z - a.Z || b.A - a.A);
  const nomeU = id => (UNIDADES.find(u => u.id === id) || {}).t || id;
  el.innerHTML = `<div class="cab"><h1>Biblioteca</h1><p>As leis das emissões para experimentar, a relação A = Z + N, os três níveis de representação, o glossário de todas as unidades e as referências.</p></div>
    <nav class="bib-nav" aria-label="Seções da Biblioteca">${[["bLeis", "Leis das emissões"], ["bAzn", "A = Z + N"], ["bNiv", "Três níveis"], ["bGlo", "Glossário"], ["bRef", "Referências"]].map(([i, t]) => `<button type="button" class="btn peq" data-ir="${i}">${t}</button>`).join("")}</nav>
    <section class="painel bib-sec" id="bLeis" aria-labelledby="bLeisT"><h2 id="bLeisT">As leis das emissões</h2>
      <p>Escolha um núcleo e uma emissão. A Biblioteca aplica a lei e diz se a base de dados registra esse decaimento para o núcleo escolhido.</p>
      <div class="bib-esc"><label class="campo">Núcleo<select id="bN">${lista.map(n => `<option value="${n.id}">${esc(n.nome)} (${nota(n)})</option>`).join("")}</select></label>
        <div class="ops" role="group" aria-label="Emissão">${EMISSOES.map(e => `<button type="button" class="op" data-em="${e}" aria-pressed="false">${PROCESSOS[e].rotulo} <small>${esc(PROCESSOS[e].nome)}</small></button>`).join("")}</div></div>
      <div id="bLeiR" aria-live="polite"></div></section>
    <section class="painel bib-sec" id="bAzn" aria-labelledby="bAznT"><h2 id="bAznT">A = Z + N</h2>
      <p>O número de massa (A) é a soma dos prótons (Z) com os nêutrons (N). Preencha dois campos e calcule o terceiro.</p>
      <div class="resp-nuc"><label class="campo">Z (prótons)<input inputmode="numeric" id="bZ"></label><label class="campo">N (nêutrons)<input inputmode="numeric" id="bNn"></label><label class="campo">A (massa)<input inputmode="numeric" id="bA"></label></div>
      <p class="linha"><button type="button" class="btn pri peq" id="bCalc">Calcular</button><button type="button" class="btn peq" id="bLimpa">Limpar</button></p><div id="bAznR" aria-live="polite"></div></section>
    <section class="painel bib-sec" id="bNiv" aria-labelledby="bNivT"><h2 id="bNivT">Os três níveis de representação</h2>
      <p>A mesma ideia pode ser vista em três níveis. Aprender radioatividade é passar de um para o outro.</p>
      <div class="bl-tabw"><table class="bl-tab larga"><thead><tr><th scope="col">Nível</th><th scope="col">Exemplo 1</th><th scope="col">Exemplo 2</th><th scope="col">Exemplo 3</th></tr></thead>
        <tbody>${NIVEIS.map(([t, d, l]) => `<tr><th scope="row">${t}<br><small>${d}</small></th>${l.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>
    <section class="painel bib-sec" id="bGlo" aria-labelledby="bGloT"><h2 id="bGloT">Glossário</h2>
      <label class="campo">Procurar um termo<input type="search" id="bBusca" autocomplete="off"></label><p class="dica" id="bGloS" role="status">Carregando os termos das unidades…</p><dl class="glo bib-glo" id="bGloL"></dl></section>
    <section class="painel bib-sec" id="bRef" aria-labelledby="bRefT"><h2 id="bRefT">Referências</h2><ul class="refs">${Object.values(REFS).map(r => `<li>${esc(r)}</li>`).join("")}</ul>
      <p class="dica">Os dados de cada nuclídeo vêm do IAEA LiveChart of Nuclides; a ficha de cada um mostra a fonte e a data da consulta.</p></section>`;

  $$("[data-ir]", el).forEach(b => b.onclick = () => { const s = $("#" + b.dataset.ir, el); s.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); s.querySelector("h2").setAttribute("tabindex", "-1"); s.querySelector("h2").focus({ preventScroll: true }); });

  /* as leis */
  let em = "alfa";
  const lei = () => {
    const n = D.porId.get($("#bN", el).value), r = emitir(n, em), p = PROCESSOS[em];
    $$("[data-em]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.em === em)));
    if (r.erro) { $("#bLeiR", el).innerHTML = `<div class="ret erro"><p>${esc(r.erro)}</p></div>`; return; }
    const f = { A: r.A, Z: r.Z, simbolo: r.simbolo }, fb = D.nuclideos.find(x => x.A === r.A && x.Z === r.Z);
    const registra = (n.modos || []).some(m => m.tipo === em || (em === "gama" && m.tipo === "ti") || (["betaMais", "captura"].includes(em) && /CE|β⁺/.test(m.rotulo)));
    const eq = em === "captura" ? `${nota(n)} + ⁰₋₁e → ${nota(f)} + ν` : `${nota(n)} → ${nota(f)} + ${PART[em]}`;
    $("#bLeiR", el).innerHTML = `<div class="lousa bl-eq"><h3>${esc(p.nome[0].toUpperCase() + p.nome.slice(1))}</h3><ol><li>${eq}</li><li>A: ${n.A} ${p.dA ? `− ${-p.dA}` : "+ 0"} = ${r.A} · Z: ${n.Z} ${p.dZ > 0 ? `+ ${p.dZ}` : p.dZ < 0 ? `− ${-p.dZ}` : "+ 0"} = ${r.Z} (${esc(nomeElemento(r.Z) || "?")})</li></ol><p class="dica">${LEI[em]}</p></div>
      <div class="bib-par"><figure class="bl-nuc">${esquema(n.A, n.Z)}<figcaption>Antes: ${esc(n.nome)}, ${n.Z} prótons e ${n.N} nêutrons.</figcaption></figure>
        <figure class="bl-nuc">${esquema(r.A, r.Z)}<figcaption>Depois: ${esc(fb ? fb.nome : `${nomeElemento(r.Z)}-${r.A}`)}, ${r.Z} prótons e ${r.N} nêutrons.</figcaption></figure></div>
      <div class="ret ${registra ? "ok" : "erro"}"><p>${registra ? `✔ A base registra este decaimento: ${esc(n.nome)} decai por ${marcar(D, `[[modos:${n.id}]]`)}.` : `A lei funciona, mas a base não registra este decaimento para o ${esc(n.nome)}. Na base, ele decai por ${marcar(D, `[[modos:${n.id}]]`)}.`}</p></div>
      <p><a href="#/nuclideo/${n.id}">Abrir a ficha do ${esc(n.nome)}, com o 3D</a></p>`;
  };
  $$("[data-em]", el).forEach(b => b.onclick = () => { em = b.dataset.em; lei(); });
  $("#bN", el).onchange = lei; $("#bN", el).value = "u-238"; lei();

  /* A = Z + N */
  const v = id => { const s = $(id, el).value.trim(); return s === "" ? null : Number(s); };
  $("#bCalc", el).onclick = () => {
    let Z = v("#bZ"), N = v("#bNn"), A = v("#bA"); const dados = [Z, N, A].filter(x => x !== null);
    const R = (ok, t) => { $("#bAznR", el).innerHTML = `<div class="ret ${ok ? "ok" : "erro"}"><p>${t}</p></div>`; };
    if ([Z, N, A].some(x => x !== null && (!Number.isInteger(x) || x < 0))) return R(false, "Use números inteiros, de zero para cima.");
    if (dados.length < 2) return R(false, "Preencha pelo menos dois dos três campos.");
    if (dados.length === 3) return R(A === Z + N, A === Z + N ? `Certo: ${Z} + ${N} = ${A}.` : `Não fecha: ${Z} + ${N} = ${Z + N}, não ${A}.`);
    if (A === null) A = Z + N; else if (N === null) N = A - Z; else Z = A - N;
    if (Z < 0 || N < 0 || Z === 0 && N === 0) return R(false, "Com esses valores, um dos números ficaria negativo. Confira.");
    $("#bZ", el).value = Z; $("#bNn", el).value = N; $("#bA", el).value = A;
    const b = D.nuclideos.find(x => x.A === A && x.Z === Z);
    R(true, `Z = ${Z}, N = ${N}, A = ${A}. ${Z > 0 ? `Z = ${Z} é o ${esc(String(nomeElemento(Z) || "?").toLowerCase())} (${esc(simbolo(Z) || "?")}). ` : ""}${b ? `Este nuclídeo está na base: <a href="#/nuclideo/${b.id}">${esc(b.nome)}</a>.` : "Este nuclídeo não está na base do RadioLab."}`);
  };
  $("#bLimpa", el).onclick = () => { ["#bZ", "#bNn", "#bA"].forEach(i => { $(i, el).value = ""; }); $("#bAznR", el).innerHTML = ""; };

  /* glossário */
  let termos = [];
  const pintar = () => {
    const q = tirar($("#bBusca", el).value.trim()), vis = termos.filter(t => !q || tirar(t.t).includes(q) || tirar(t.d).includes(q));
    $("#bGloS", el).textContent = q ? `${vis.length} de ${termos.length} termos.` : `${termos.length} termos das 60 unidades.`;
    $("#bGloL", el).innerHTML = vis.map(t => `<dt>${esc(t.t)}</dt><dd>${marcar(D, t.d)} <small>Em: ${t.u.map(id => `<a href="#/unidade/${id}">${esc(nomeU(id))}</a>`).join(", ")}</small></dd>`).join("") || `<p class="vazio">Nenhum termo com essa busca.</p>`;
  };
  $("#bBusca", el).oninput = pintar;
  try { termos = await glossario(); pintar(); } catch (e) { $("#bGloS", el).textContent = `O glossário não carregou (${e.message}).`; }
}
