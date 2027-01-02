/* Ludo das Ligações Químicas · Moléculas em 3D (visualizador).
   As moléculas e o desenho 3D vêm do GeoMol (../geometriamolecular): geometria pela teoria da repulsão dos pares (VSEPR),
   ângulos medidos, polaridade e cargas formais. As substâncias simples diatômicas e o NH₄⁺ são montados aqui, no mesmo formato.
   Cada molécula abre no palco 3D comum (girar, aproximar, RA, RV e desenho 2D). Tocar num átomo mostra a ficha dele. */
import { $, esc } from "./util.js";
import { montarCena, THREE, rotulo } from "./palco3d.js";
import { construirGrupo, descricao, Visor } from "../../geometriamolecular/js/visor3d.js";
import { moleculas, EXTRA, NOTA, cCristal } from "./cenas3d.js";
import { el as elem } from "./conteudo/elementos.js";
import { MOLS, avaliar, lewisSVG } from "./labmol.js";

const d3 = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
/* direções dos pares isolados de um átomo terminal, para fora da ligação (k = 1, 2 ou 3 pares) */
const paresFora = (lado, k) => k === 0 ? [] : k === 1 ? [[lado, 0, 0]] : (k === 2 ? [90, 270] : [0, 120, 240]).map(g => {
  const th = (k === 2 ? 120 : 109.5) * Math.PI / 180, ph = g * Math.PI / 180, s = Math.sin(th);
  return [-lado * Math.cos(th), s * Math.cos(ph), s * Math.sin(ph)];
});
/* diatômica no formato do GeoMol: distância d (Å), ordem da ligação e pares isolados de cada átomo */
function diat(id, formula, nome, A, B, d, ordem, pA, pB, polar = false, mu = 0){
  const atomos = [{ el: A, pos: [-d / 2, 0, 0], central: false, pares: pA, fc: 0 }, { el: B, pos: [d / 2, 0, 0], central: false, pares: pB, fc: 0 }];
  const pares_isolados = [...paresFora(-1, pA).map(dir => ({ atomo: 0, dir, eletrons: 2 })), ...paresFora(1, pB).map(dir => ({ atomo: 1, dir, eletrons: 2 }))];
  return { id, formula, nome, carga: 0, atomos, ligacoes: [{ a: 0, b: 1, ordem }], pares_isolados, angulos: [], centros: [], dominios: 0,
    geo_molecular: { nome: "Linear" }, geo_eletronica: { nome: "—" }, polaridade: { polar, dipolo_D: mu }, simples: A === B };
}
const PROPRIAS = {
  h2: diat("h2", "H₂", "hidrogênio", "H", "H", 0.74, 1, 0, 0),
  n2: diat("n2", "N₂", "nitrogênio", "N", "N", 1.10, 3, 1, 1),
  f2: diat("f2", "F₂", "flúor", "F", "F", 1.42, 1, 3, 3),
  cl2: diat("cl2", "Cl₂", "cloro", "Cl", "Cl", 1.99, 1, 3, 3),
  hcl: diat("hcl", "HCl", "cloreto de hidrogênio", "H", "Cl", 1.27, 1, 0, 3, true, 1.08)
};
const NOTA2 = {
  h2: "A ligação mais simples: um par compartilhado. Cada H fica com 2 elétrons (dueto).",
  n2: "Ligação tripla: três pares compartilhados. É uma das ligações mais fortes que existem (945 kJ/mol).",
  f2: "Ligação simples entre átomos iguais: covalente apolar. Cada F fica com 3 pares isolados.",
  cl2: "Ligação simples entre átomos iguais: covalente apolar, como no F₂, mas mais longa.",
  hcl: "Covalente polar: o cloro atrai mais o par, e a molécula tem um polo negativo no Cl.",
  nh4: "Íon amônio: a quarta ligação N–H nasce do par isolado do nitrogênio (ligação coordenada). Depois, as quatro são iguais."
};
const LEWIS_ID = { "co3-2": "co3" };
const HIB = { 2: "sp", 3: "sp²", 4: "sp³", 5: "sp³d", 6: "sp³d²", 7: "sp³d³" };
/* raio de van der Waals (Å), para a nuvem de elétrons */
const VDW = { H: 1.2, B: 1.92, Be: 1.53, C: 1.7, N: 1.55, O: 1.52, F: 1.47, P: 1.8, S: 1.8, Cl: 1.75, As: 1.85, Br: 1.85, I: 1.98, Xe: 2.16 };
const ENEG = s => (elem(s) && elem(s).en) || (s === "Xe" ? 2.6 : 2.5);
const sem = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const fmt = x => String(x).replace(".", ",");

/* o catálogo: as substâncias montadas aqui e as do GeoMol, em quatro grupos (também usado pelos cartões de RA) */
export const GRUPOS_NOME = ["Substâncias simples", "Substâncias compostas", "Íons", "Sólido iônico"];
export async function catalogo(){
  let D = {}, falhou = false;
  try { D = await moleculas(); } catch (e) { falhou = true; }
  const todas = { ...PROPRIAS, o2: EXTRA.o2, nh4: EXTRA.nh4, ...D, nacl: { id: "nacl", formula: "NaCl", nome: "cloreto de sódio", cristal: true, atomos: [] } };
  const base = ["h2o", "nh3", "co2", "ch4", "bf3", "pcl5", "sf6", "o3"];
  const grupos = [["h2", "n2", "o2", "f2", "cl2", "o3"], ["h2o", "nh3", "co2", "ch4", "hcl", "bf3", "pcl5", "sf6", ...Object.keys(D).filter(k => !D[k].carga && !base.includes(k))], ["nh4", ...Object.keys(D).filter(k => D[k].carga)], ["nacl"]]
    .map((ids, i) => [GRUPOS_NOME[i], ids.filter(k => todas[k])]);
  return { todas, grupos, falhou, grupoDe: id => grupos.findIndex(g => g[1].includes(id)) };
}
/* resumo curto para o verso do cartão: [rótulo, texto] */
export function resumo(mol){
  if (mol.cristal) return [["Ligação", "Iônica: não há moléculas, só íons Na⁺ e Cl⁻ alternados."], ["Arranjo", "Cúbico: cada íon fica cercado por 6 do sinal oposto."], ["Propriedades", "Funde a 801 °C. Conduz corrente fundido ou dissolvido em água. Duro, mas quebradiço."]];
  const c = mol.centros && mol.centros[0], D = c ? c.D : 0, lig = { 1: "simples", 2: "dupla", 3: "tripla" };
  const pol = !mol.polaridade ? "" : mol.polaridade.polar === null ? "íon (a polaridade de molécula não se aplica)" : mol.polaridade.polar ? `polar${mol.polaridade.dipolo_D ? ` (μ = ${fmt(mol.polaridade.dipolo_D)} D)` : ""}` : "apolar";
  return [["Geometria", (mol.geo_molecular ? mol.geo_molecular.nome : "—") + (c ? ` (${c.axe || ""}, geometria eletrônica ${mol.geo_eletronica ? mol.geo_eletronica.nome.toLowerCase() : ""})` : "")],
    c ? ["Átomo central", `${mol.elemento_central || mol.atomos[c.atomo].el}: ${c.n} ${c.n === 1 ? "par ligante" : "pares ligantes"} e ${c.E} ${c.E === 1 ? "par isolado" : "pares isolados"}${HIB[D] ? `; hibridização ${HIB[D]}${D >= 5 ? " (modelo simplificado)" : ""}` : ""}.`] : ["Ligação", `${lig[mol.ligacoes[0].ordem]}: ${mol.ligacoes[0].ordem} ${mol.ligacoes[0].ordem === 1 ? "par compartilhado" : "pares compartilhados"}.`],
    ...((mol.angulos || []).length ? [["Ângulos", mol.angulos.map(a => `${a.rotulo} ${a.experimental != null ? fmt(a.experimental) : fmt(a.ideal)}°`).join("; ")]] : []),
    ["Polaridade", pol], ["Saiba mais", NOTA2[mol.id] || NOTA[mol.id] || ""]].filter(x => x[1]);
}
export const notaDe = id => NOTA2[id] || NOTA[id] || "";

/* opções do visor: valem para todas as moléculas da visita */
const OP = { estilo: "bolas", angulos: false, term: false, dipolo: false, poliedro: false, cargas: false, nuvem: false };
const ESTILO = { bolas: "⚪ Bolas e varetas", espaco: "🔴 Preenchimento", palitos: "╱ Varetas" };

function cVisor(P, { mol, aoAtomo }){
  const pivo = new THREE.Group(); P.add(pivo);
  let sel = null;
  const montar = () => {
    pivo.clear();
    const term = OP.term || mol.simples || mol.id === "hcl";
    pivo.add(construirGrupo(mol, { pares: true, paresTerminais: term, angulos: OP.angulos ? "medido" : false, rotulos: true, dipolo: OP.dipolo, poliedro: OP.poliedro ? "molecular" : "nenhum", estilo: OP.estilo }));
    const media = mol.atomos.reduce((s, a) => s + ENEG(a.el), 0) / mol.atomos.length;
    mol.atomos.forEach((a, i) => {
      const p = new THREE.Vector3(...a.pos);
      if (OP.cargas) { const fc = a.fc || 0, s = rotulo(fc ? (fc > 0 ? "+" : "−") + Math.abs(fc) : "0", { h: 0.24, cor: fc > 0 ? "#bfe0ff" : fc < 0 ? "#ffc2c2" : "#e9edf5", fundo: "rgba(10,16,40,.85)" }); s.position.copy(p).add(new THREE.Vector3(0, -0.42, 0.25)); s.userData.decorativo = true; pivo.add(s); }
      if (OP.nuvem) {
        const dif = ENEG(a.el) - media, c = new THREE.Color(dif > 0.15 ? 0xff5470 : dif < -0.15 ? 0x4d9cff : 0xd8dce8);
        const n = new THREE.Mesh(new THREE.SphereGeometry((VDW[a.el] || 1.7) * 0.78, 32, 20), new THREE.MeshPhongMaterial({ color: c, transparent: true, opacity: 0.2, depthWrite: false }));
        n.position.copy(p); n.userData.decorativo = true; pivo.add(n);
      }
      if (sel === i) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd166, wireframe: true, transparent: true, opacity: 0.8 })); m.position.copy(p); m.userData.decorativo = true; pivo.add(m); }
    });
  };
  const escolherAtomo = i => { sel = i; montar(); aoAtomo(i); };
  montar();
  const alterna = (rot, k) => { const b = P.botao(rot, b => { OP[k] = b.getAttribute("aria-pressed") === "true"; montar(); }, { alterna: true }); b.setAttribute("aria-pressed", String(!!OP[k])); };
  P.botao(ESTILO[OP.estilo], b => { OP.estilo = { bolas: "espaco", espaco: "palitos", palitos: "bolas" }[OP.estilo]; b.textContent = ESTILO[OP.estilo]; montar(); });
  if (mol.atomos.length > 2) alterna("📐 Ângulos", "angulos");
  if (!mol.simples && mol.id !== "hcl") alterna("•• Pares dos átomos de fora", "term");
  alterna("± Cargas formais", "cargas");
  alterna("➜ Polaridade", "dipolo");
  if (mol.atomos.length > 3) alterna("◇ Poliedro", "poliedro");
  alterna("☁ Nuvem de elétrons", "nuvem");
  const fake = { mol, pivo, anim: null, pararAnimacao(){ this.anim = null; }, reconstruir: montar };
  if (mol.centros && mol.centros.length) P.botao("🧲 Repulsão dos pares", () => { Visor.prototype.animarRepulsao.call(fake, { aoLegenda: x => P.legenda(x), aoFim(){} }); });
  P.aoTocar(o => { let x = o; while (x && x.userData.atomo === undefined) x = x.parent; if (x) escolherAtomo(x.userData.atomo); });
  const lm = MOLS.find(m => m.id === (LEWIS_ID[mol.id] || mol.id));
  return { legenda: `${mol.formula} · ${mol.nome}. ${NOTA2[mol.id] || NOTA[mol.id] || ""} Toque num átomo para ver a ficha dele.`, alt: descricao(mol) + " " + (NOTA2[mol.id] || NOTA[mol.id] || ""),
    d2: lm ? `<div class="c3d-lewis">${lewisSVG(lm, lm.resp[0], lm.resp[1], avaliar(lm, lm.resp[0], lm.resp[1]))}</div><p>Estrutura de Lewis de ${esc(mol.formula)}.</p>` : `<p>${esc(descricao(mol))}</p>`,
    raio: Math.max(1.6, ...mol.atomos.map(a => Math.hypot(...a.pos) + 0.9)),
    passo(dt){ if (fake.anim) fake.anim.passo(); pivo.rotation.y += dt * 0.3; },
    escolherAtomo, desmontar(){ fake.anim = null; } };
}

/* a ficha da molécula, ao lado do visor */
function ficha(mol){
  if (mol.cristal) return `<h2>NaCl · cloreto de sódio</h2><p>Sólido iônico: não há moléculas. Cada Na⁺ fica cercado por 6 Cl⁻ e cada Cl⁻ por 6 Na⁺, num cubo que se repete em todas as direções (retículo cristalino).</p>
    <dl class="mv-dl"><dt>Ligação</dt><dd>Iônica</dd><dt>Arranjo</dt><dd>Cúbico, número de coordenação 6</dd><dt>Funde a</dt><dd>801 °C</dd><dt>Conduz corrente</dt><dd>Fundido ou dissolvido em água</dd></dl>`;
  const pol = !mol.polaridade ? "—" : mol.polaridade.polar === null ? "Íon: a polaridade de molécula não se aplica" : mol.polaridade.polar ? `Polar${mol.polaridade.dipolo_D ? ` (μ = ${fmt(mol.polaridade.dipolo_D)} D)` : ""}` : "Apolar";
  const c = mol.centros && mol.centros[0], D = c ? c.D : 0;
  const ang = (mol.angulos || []).map(a => `${esc(a.rotulo)}: ${a.experimental != null ? fmt(a.experimental) + "°" : "—"}${a.ideal != null && a.ideal !== a.experimental ? ` (ideal ${fmt(a.ideal)}°)` : ""}`).join("<br>");
  const lig = { 1: "simples", 2: "dupla", 3: "tripla" };
  return `<h2>${esc(mol.formula)} · ${esc(mol.nome)}</h2>
    <dl class="mv-dl">
      ${mol.carga ? `<dt>Carga</dt><dd>${mol.carga > 0 ? "+" : "−"}${Math.abs(mol.carga)}</dd>` : ""}
      <dt>Geometria</dt><dd>${esc(mol.geo_molecular ? mol.geo_molecular.nome : "—")}</dd>
      ${c ? `<dt>Arranjo dos pares</dt><dd>${esc(mol.geo_eletronica ? mol.geo_eletronica.nome : "—")} · ${mol.axeHtml || esc(c.axe || "")}</dd>
      <dt>Átomo central</dt><dd>${esc(mol.elemento_central || mol.atomos[c.atomo].el)}: ${mol.pares_ligantes ?? c.n} ${(mol.pares_ligantes ?? c.n) === 1 ? "par ligante" : "pares ligantes"} e ${mol.pares_isolados_central ?? c.E} ${(mol.pares_isolados_central ?? c.E) === 1 ? "par isolado" : "pares isolados"}</dd>
      ${HIB[D] ? `<dt>Hibridização</dt><dd>${HIB[D]}${D >= 5 ? " (modelo simplificado: em camada expandida, a descrição por orbitais d é discutida)" : ""}</dd>` : ""}` : `<dt>Ligação</dt><dd>${lig[mol.ligacoes[0].ordem]} (${mol.ligacoes[0].ordem} ${mol.ligacoes[0].ordem === 1 ? "par compartilhado" : "pares compartilhados"})</dd>`}
      ${ang ? `<dt>Ângulos</dt><dd>${ang}</dd>` : ""}
      <dt>Polaridade</dt><dd>${pol}</dd>
      ${mol.ressonancia ? `<dt>Ressonância</dt><dd>Sim: as ligações se repartem entre posições equivalentes.</dd>` : ""}
      ${mol.eletron_desemparelhado ? `<dt>Elétron desemparelhado</dt><dd>Sim (radical)</dd>` : ""}
    </dl>
    ${typeof mol.cotidiano === "string" ? `<p class="mini"><b>No dia a dia:</b> ${esc(mol.cotidiano)}</p>` : ""}
    <h3>Os átomos</h3><p class="mini">Toque num átomo no 3D ou escolha aqui.</p>
    <div class="mv-atomos">${mol.atomos.map((a, i) => `<button type="button" class="bt sec mv-at" data-i="${i}" aria-pressed="false">${esc(a.el)}${mol.atomos.filter(b => b.el === a.el).length > 1 ? `<sub>${mol.atomos.slice(0, i + 1).filter(b => b.el === a.el).length}</sub>` : ""}${a.central ? " · central" : ""}</button>`).join("")}</div>
    <div class="mv-atomo" aria-live="polite"></div>`;
}
function fichaAtomo(mol, i){
  const a = mol.atomos[i], e = elem(a.el), lig = mol.ligacoes.filter(l => l.a === i || l.b === i);
  const nomes = { 1: "simples", 2: "dupla", 3: "tripla" }, viz = lig.map(l => `${mol.atomos[l.a === i ? l.b : l.a].el} (${nomes[l.ordem] || l.ordem})`);
  const pares = a.pares ?? mol.pares_isolados.filter(p => p.atomo === i).length;
  return `<p><b>${esc(e ? e.nome : a.el)} (${esc(a.el)})</b>${a.central ? ", átomo central" : ""}.</p>
    <ul><li>Elétrons de valência do átomo isolado: ${e && e.val != null ? e.val : "—"}</li><li>Ligações: ${viz.join(", ") || "nenhuma"}</li><li>Pares isolados: ${pares}</li>
    <li>Carga formal: ${a.fc ? (a.fc > 0 ? "+" : "−") + Math.abs(a.fc) : "0"}</li>${e && e.en ? `<li>Eletronegatividade (Pauling): ${fmt(e.en)}</li>` : ""}</ul>`;
}

/* uma molécula só, num palco dentro de outra página (as questões de modelo 3D do banco) */
export async function molecula3D(box, id){
  const { todas } = await catalogo(), m = todas[id]; if (!m || m.cristal) return null;
  return montarCena(box, { titulo: "Modelo 3D de " + m.formula, itens: [{ rot: m.formula, f: (P, a) => cVisor(P, a), a: { mol: m, aoAtomo: () => {} } }] });
}
export async function montar(el, ctx, par){
  el.innerHTML = `<section class="pagina mv-pag"><h1>Moléculas em 3D</h1>
    <p class="lead">Escolha uma substância e gire, aproxime, veja em Realidade Aumentada ou Virtual. Os botões mostram ângulos, pares de elétrons, cargas formais, setas de polaridade e a nuvem de elétrons. Os dados das moléculas vêm do GeoMol Quest, do GEPTEC. Para a sala de aula, imprima os <a href="#/cartoesra">cartões de RA</a> e use o <a href="#/ra">leitor</a>. Visite também o <a href="#/universo">Universo das Ligações Químicas</a>.</p>
    <div class="mv"><div class="mv-lista"><label class="campo">Procurar<input type="search" id="mvBusca" placeholder="Fórmula ou nome, como H₂O ou amônia" autocomplete="off"></label><div id="mvGrupos"><p class="mini">Carregando as moléculas…</p></div></div>
    <div class="mv-meio"><div class="c3d-slot" id="mvPalco"></div><aside class="mv-ficha cartao" id="mvFicha" aria-live="polite"></aside></div></div></section>`;
  const { todas, grupos, falhou } = await catalogo();
  $("#mvGrupos", el).innerHTML = (falhou ? `<p class="mini">Sem internet, só aparecem as moléculas montadas aqui. As do GeoMol voltam quando a conexão voltar.</p>` : "") +
    grupos.map(([t, ids]) => `<h2 class="mv-g">${t}</h2><div class="mv-chips">${ids.map(k => { const m = todas[k]; const f = k === "nacl" ? "NaCl (retículo)" : m.formula;
      return `<button type="button" class="bt sec mv-ch" data-id="${k}" data-busca="${esc(sem(f + " " + (k === "nacl" ? "cloreto de sodio sal" : m.nome)))}" aria-pressed="false">${esc(f)}</button>`; }).join("")}</div>`).join("");
  const fichaEl = $("#mvFicha", el); let atual = null;
  const item = id => id === "nacl" ? { rot: "NaCl", f: P => cCristal(P, {}), a: null } : { rot: todas[id].formula, f: (P, a) => (atual = cVisor(P, a)), a: { mol: todas[id], aoAtomo: i => mostrarAtomo(i) } };
  const mostrarAtomo = i => { const m = todas[ativo]; if (!m) return; fichaEl.querySelectorAll(".mv-at").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.i === i))); $(".mv-atomo", fichaEl).innerHTML = fichaAtomo(m, i); };
  let ativo = todas[par[0]] ? par[0] : "h2o";
  const cena = montarCena($("#mvPalco", el), { titulo: "Visualizador de moléculas", itens: [item(ativo)] });
  const abrir = id => {
    ativo = id; atual = null;
    el.querySelectorAll(".mv-ch").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
    fichaEl.innerHTML = ficha(id === "nacl" ? { cristal: true } : todas[id]);
    fichaEl.querySelectorAll(".mv-at").forEach(b => b.onclick = () => { const i = +b.dataset.i; if (atual && atual.escolherAtomo) atual.escolherAtomo(i); else mostrarAtomo(i); });
    if (location.hash !== "#/moleculas/" + id) history.replaceState(null, "", "#/moleculas/" + id);
  };
  el.querySelector("#mvGrupos").addEventListener("click", e => { const b = e.target.closest(".mv-ch"); if (!b || b.dataset.id === ativo) return; abrir(b.dataset.id); cena.trocar([item(b.dataset.id)]); $("#mvPalco", el).scrollIntoView({ block: "nearest", behavior: "smooth" }); });
  $("#mvBusca", el).addEventListener("input", e => { const q = sem(e.target.value.trim()).replace(/[₀-₉]/g, d => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(d)]);
    el.querySelectorAll(".mv-ch").forEach(b => { const t = b.dataset.busca.replace(/[₀-₉]/g, d => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(d)]); b.hidden = !!q && !t.includes(q); });
    el.querySelectorAll(".mv-chips").forEach(g => { g.previousElementSibling.hidden = g.hidden = ![...g.children].some(b => !b.hidden); }); });
  abrir(ativo);
  return { desmontar(){ cena.destruir(); } };
}
