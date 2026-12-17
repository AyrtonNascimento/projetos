/* Peças que deixam os blocos das unidades mais vivos: estrutura que vira 3D, galeria de moléculas, leitura em voz alta
   e ilustrações de química (reações e moléculas reais, nada inventado). Usado por js/blocos.js. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { svg2D } from "./desenho2d.js";
import { calmo } from "./festa.js";

/* compostos de carbono estudados na Química Inorgânica, só para comparação (não entram no banco de moléculas) */
const EXTRA = {
  co2: { id: "co2", nome: "Dióxido de carbono", iupac: "dióxido de carbono", formula: "CO₂", cadeia: [], funcoes: [],
    d2: { atomos: [{ el: "O", x: -1, y: 0 }, { el: "C", x: 0, y: 0 }, { el: "O", x: 1, y: 0 }], ligacoes: [{ a: 0, b: 1, ordem: 2 }, { a: 1, b: 2, ordem: 2 }] },
    d3: { atomos: [{ el: "O", pos: [-1.16, 0, 0] }, { el: "C", pos: [0, 0, 0] }, { el: "O", pos: [1.16, 0, 0] }], ligacoes: [{ a: 0, b: 1, ordem: 2 }, { a: 1, b: 2, ordem: 2 }] } }
};
export const pegar = (C, id) => EXTRA[id] || C.ctx.est(id);

/* moléculas pequenas mostram os H: em bastão, o etano seria só um traço */
const pesados = m => m.d2.atomos.filter(a => a.el !== "H").length;
export const desV = (m, op = {}, C = null) => { const pl = pesados(m) <= 4 && C && C.ctx.E && C.ctx.E.planas && C.ctx.E.planas[m.id]; // pequenas: fórmula estrutural plana, com todos os H
  return svg2D(pl || m.d2, { maxEsc: 1.3, rotulo: `Estrutura de ${m.nome}, ${m.formula}${pl ? ", com todas as ligações" : ""}`, comH: pesados(m) <= 4, ...op }); };

/* leitura em voz alta (pt-BR). Sem voz no aparelho, o botão some: o texto continua na tela */
let falando = null;
export function botaoOuvir(texto, rot = "Ouvir"){
  if (!("speechSynthesis" in window)) return "";
  return `<button type="button" class="btn peq ouvir" data-ouvir-t="${esc(texto)}" aria-pressed="false"><span aria-hidden="true">🔊</span> ${rot}</button>`;
}
export function ligarOuvir(el){
  $$("[data-ouvir-t]", el).forEach(b => b.onclick = () => {
    const ja = b.getAttribute("aria-pressed") === "true"; speechSynthesis.cancel(); if (falando) falando.setAttribute("aria-pressed", "false"); falando = null; if (ja) return;
    const u = new SpeechSynthesisUtterance(b.dataset.ouvirT.replace(/<[^>]+>/g, "")), vs = speechSynthesis.getVoices(), v = vs.find(x => /pt[-_]BR/i.test(x.lang)) || vs.find(x => /^pt/i.test(x.lang));
    u.lang = "pt-BR"; if (v) u.voice = v; u.rate = 0.95; u.onend = u.onerror = () => { b.setAttribute("aria-pressed", "false"); if (falando === b) falando = null; };
    b.setAttribute("aria-pressed", "true"); falando = b; speechSynthesis.speak(u);
  });
}
export const calarTudo = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); falando = null; };

/* uma molécula que alterna entre 2D e 3D no mesmo lugar */
export function figura(m, leg = "", op = {}, C = null){
  return `<figure class="mfig" data-mid="${esc(m.id)}"><div class="mfig-v">${desV(m, op, C)}</div><figcaption><b>${esc(m.nome)}</b> <span class="formula">${m.formula}</span>${leg ? `<small>${leg}</small>` : ""}</figcaption>${m.d3 ? `<button type="button" class="btn peq gira" data-gira aria-pressed="false"><span aria-hidden="true">⟳</span> Girar em 3D</button>` : ""}</figure>`;
}
/* liga os botões "Girar em 3D": só um visor aberto por vez dentro de el */
export function ligarFiguras(el, C, aoGirar = () => {}){
  $$(".mfig", el).forEach(f => {
    const b = $("[data-gira]", f); if (!b || b.dataset.ok) return; b.dataset.ok = 1;
    const m = pegar(C, f.dataset.mid), v2 = $(".mfig-v", f).innerHTML; let vis = null;
    const fechar = () => { if (vis) { try { vis.destruir(); } catch (e) { /* já fechado */ } vis = null; } $(".mfig-v", f).innerHTML = v2; $(".mfig-v", f).classList.remove("d3"); b.setAttribute("aria-pressed", "false"); b.innerHTML = `<span aria-hidden="true">⟳</span> Girar em 3D`; };
    f._fechar = fechar;
    b.onclick = async () => {
      if (vis || b.getAttribute("aria-pressed") === "true") { fechar(); return; }
      $$(".mfig", el).forEach(o => { if (o !== f && o._fechar) o._fechar(); });
      const cx = $(".mfig-v", f); cx.classList.add("d3"); b.setAttribute("aria-pressed", "true"); b.innerHTML = `<span aria-hidden="true">▣</span> Voltar ao 2D`;
      const { visor3D } = await import("./atividades.js");
      vis = await visor3D(cx, m, C, { explica: false, comControles: false });
      if (vis) { C.fim.push(() => { try { vis && vis.destruir(); } catch (e) { /* já fechado */ } }); aoGirar(m); }
    };
  });
}

/* ilustrações de química usadas na linha do tempo e nas questões */
export const ILUS = {
  /* Wöhler, 1828: o sal inorgânico vira ureia. NH4OCN → CO(NH2)2 */
  wohler: C => `<div class="reac" role="img" aria-label="Reação de Wöhler: cianato de amônio, um sal inorgânico, aquecido, vira ureia, uma substância orgânica. As duas têm a mesma fórmula, CH4N2O.">
    <div class="reac-a"><p class="formula grande">NH₄<sup>+</sup> OCN<sup>−</sup></p><small>cianato de amônio<br><b>sal inorgânico</b></small></div>
    <div class="reac-s" aria-hidden="true"><span>calor</span><i></i></div>
    <div class="reac-a">${desV(C.ctx.est("ureia"), { maxEsc: 1.2 }, C)}<small>ureia<br><b>composto orgânico</b></small></div>
    <p class="reac-n">Mesmos átomos, CH₄N₂O, arrumados de outro jeito.</p></div>`
};

/* galeria: itens são id ou [id, legenda] */
export function galeria(C, itens, tit = ""){
  const L = itens.map(x => Array.isArray(x) ? x : [x, ""]);
  return `<div class="galeria">${tit ? `<p class="gal-t">${tit}</p>` : ""}<div class="gal-l">${L.map(([id, leg]) => figura(pegar(C, id), leg, {}, C)).join("")}</div></div>`;
}

/* entrada suave dos itens, uma vez, quando aparecem na tela */
export function surgir(el){
  if (calmo() || !("IntersectionObserver" in window)) return;
  const its = $$("[data-surge]", el); its.forEach((x, i) => { x.classList.add("surge"); x.style.setProperty("--d", (i % 6) * 70 + "ms"); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vis"); io.unobserve(e.target); } }), { threshold: 0.15 });
  its.forEach(x => io.observe(x));
}
