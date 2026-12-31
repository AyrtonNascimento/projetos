/* Ludo das Ligações Químicas · LabLigações, parte 1: tabela periódica, formação de íons e construtor de Lewis.
   As regras de geometria e polaridade vêm do motor do GeoMol Quest (geometriamolecular/js), sem cópia.
   Representações didáticas: os pontos são elétrons de valência contados, não a posição real deles. */
import { esc } from "./util.js";
import { ELEMENTOS, el, CAMADAS, TIPOS, textoSub, lewisAtomoSVG } from "./conteudo/elementos.js";
import { EL, cargaFormal, paresTerminal, polaridade } from "../../geometriamolecular/js/quimica.js";
import { classificar } from "../../geometriamolecular/js/vsepr.js";
import { embaralhar } from "../../geometriamolecular/js/util.js";

const IDX = n => n > 1 ? String(n).split("").map(d => "₀₁₂₃₄₅₆₇₈₉"[+d]).join("") : "";
const SUPC = q => q === 0 ? "" : (Math.abs(q) > 1 ? String(Math.abs(q)).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("") : "") + (q > 0 ? "⁺" : "⁻");

/* ---------------- tabela periódica ---------------- */
export function tabela(box, fim){
  const vistos = new Set();
  box.innerHTML = `<p>Toque num elemento para ver a distribuição eletrônica, a camada de valência e o íon que ele costuma formar. Veja 5 elementos diferentes para concluir esta parte.</p>
  <label class="campo">Ou escolha pelo nome<select id="tpSel"><option value="">Escolha um elemento</option>${ELEMENTOS.map(e => `<option value="${e.s}">${e.z} · ${esc(e.nome)} (${e.s})</option>`).join("")}</select></label>
  <div class="tp-rol"><div class="tp" role="group" aria-label="Tabela periódica, períodos 1 a 5">${ELEMENTOS.map(e => `<button type="button" class="tp-el t-${e.tipo}" style="grid-column:${e.grupo};grid-row:${e.periodo}" data-s="${e.s}" aria-label="${esc(e.nome)}, número atômico ${e.z}"><small>${e.z}</small><b>${e.s}</b></button>`).join("")}</div></div>
  <p class="tp-leg mini">${Object.entries(TIPOS).map(([k, v]) => `<span class="t-${k}">■</span> ${v}`).join(" · ")} · Períodos 1 a 5 (os elementos de Z = 55 em diante ficam para depois).</p>
  <div class="tp-info" id="tpInfo" aria-live="polite"></div>`;
  const info = box.querySelector("#tpInfo"), sel = box.querySelector("#tpSel");
  const mostrar = s => { const e = el(s); if (!e) return; vistos.add(s); sel.value = s; box.querySelectorAll(".tp-el").forEach(b => b.classList.toggle("sel", b.dataset.s === s));
    const tipoLig = e.tipo === "nobre" ? "Quase não forma ligações: a camada de valência já está completa." : e.tipo === "metal" ? "Com ametais, costuma formar ligação iônica (perde elétrons). Com outros metais, ligação metálica." : e.s === "H" ? "Com ametais, ligação covalente (H₂O, HCl). Com metais muito ativos, forma hidretos iônicos (NaH)." : "Com ametais, ligação covalente (compartilha). Com metais, ligação iônica (ganha elétrons).";
    info.innerHTML = `<div class="tp-card t-${e.tipo}"><div class="tp-graf">${bohr(e)}</div><div><h3>${esc(e.nome)} · ${e.s}</h3>
      <p><b>Z = ${e.z}</b>: ${e.z} prótons e, no átomo neutro, ${e.z} elétrons. Grupo ${e.grupo}, ${e.periodo}º período. ${esc(TIPOS[e.tipo])}${e.en ? `. Eletronegatividade (Pauling): ${String(e.en).replace(".", ",")}` : ""}.</p>
      <p><b>Distribuição (ordem de energia):</b> ${textoSub(e.sub)}</p>
      <p><b>Por camadas:</b> ${e.cam.map((n, i) => `${CAMADAS[i]} = ${n}`).join(" · ")}</p>
      <p><b>Camada de valência:</b> ${CAMADAS[e.cam.length - 1]} (n = ${e.cam.length})${e.val != null ? ` · <b>${e.val} ${e.val === 1 ? "elétron" : "elétrons"} de valência</b>` : " · metal de transição: os elétrons d da camada anterior também contam, e a regra do octeto não descreve bem as ligações"}.</p>
      ${e.repr ? `<div class="tp-lewis"><span class="mini">Símbolo de Lewis:</span> ${lewisAtomoSVG(e.s, e.val, { tam: 70 })}</div>` : ""}
      <p><b>Íon mais comum:</b> ${esc(e.ion)}</p><p><b>Ligações:</b> ${esc(tipoLig)}</p></div></div>`;
    if (vistos.size >= 5) fim("tabela");
  };
  box.querySelector(".tp").addEventListener("click", e => { const b = e.target.closest(".tp-el"); if (b) mostrar(b.dataset.s); });
  sel.addEventListener("change", () => mostrar(sel.value));
  mostrar("Na");
}
function bohr(e){
  const c = 80, n = e.cam.length, r0 = n > 3 ? 14 : 18, dr = n > 3 ? 12.5 : 16;
  let s = `<circle cx="${c}" cy="${c}" r="${r0 - 4}" class="fg-nuc"/><text x="${c}" y="${c + 5}" text-anchor="middle" class="fg-b fg-nt">${e.s}</text>`;
  e.cam.forEach((k, i) => { const r = r0 + dr * (i + 1), val = i === n - 1; s += `<circle cx="${c}" cy="${c}" r="${r}" class="fg-orb"/>`;
    for (let j = 0; j < k; j++) { const a = -Math.PI / 2 + j * 2 * Math.PI / k; s += `<circle cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="${k > 12 ? 2.6 : 3.6}" class="${val ? "fg-v" : "fg-e"}"/>`; } });
  return `<svg viewBox="0 0 160 160" class="fg" width="150" role="img" aria-label="${esc(e.nome)} por camadas: ${e.cam.join(", ")}">${s}</svg>`;
}

/* ---------------- formação de íons ---------------- */
const METAIS = [["Li", "lítio", 1], ["Na", "sódio", 1], ["K", "potássio", 1], ["Mg", "magnésio", 2], ["Ca", "cálcio", 2], ["Al", "alumínio", 3]];
const AMET = [["F", "fluoreto", 1], ["Cl", "cloreto", 1], ["Br", "brometo", 1], ["O", "óxido", 2], ["S", "sulfeto", 2], ["N", "nitreto", 3]];
const mdc = (a, b) => b ? mdc(b, a % b) : a;
export function ions(box, fim){
  const feitos = new Set();
  box.innerHTML = `<p>Escolha um metal e um ametal. O laboratório põe os átomos na proporção certa; você passa os elétrons, um por um, até todos ficarem com a camada de valência completa. Forme 3 compostos diferentes para concluir.</p>
  <div class="lab-lin"><label class="campo">Metal<select id="iM">${METAIS.map(([s, n, q]) => `<option value="${s}">${s} · ${n} (grupo ${q === 3 ? 13 : q})</option>`).join("")}</select></label>
  <label class="campo">Ametal<select id="iX">${AMET.map(([s, n, q]) => `<option value="${s}" ${s === "Cl" ? "selected" : ""}>${s} (grupo ${18 - q})</option>`).join("")}</select></label></div>
  <div class="ion-palco" id="iPalco"></div><p class="ion-narr" id="iNarr" role="status"></p>
  <p class="lab-bts"><button type="button" class="bt" id="iUm">Passar um elétron</button> <button type="button" class="bt sec" id="iTodos">Passar todos</button> <button type="button" class="bt sec" id="iRe">Recomeçar</button></p><div id="iFim"></div>`;
  const $ = q => box.querySelector(q); let st;
  const novo = () => { const [ms, mn, m] = METAIS.find(x => x[0] === $("#iM").value), [xs, xn, a] = AMET.find(x => x[0] === $("#iX").value), g = mdc(m, a);
    st = { ms, mn, m, xs, xn, a, nM: a / g, nX: m / g, M: Array(a / g).fill(m), X: Array(m / g).fill(0) }; $("#iNarr").textContent = ""; $("#iFim").innerHTML = ""; pintar(); };
  const pintar = () => {
    const vX = el(st.xs).val, fez = st.M.every(k => k === 0);
    $("#iPalco").innerHTML = `<div class="ion-g">${st.M.map(k => `<div class="ion-at">${lewisAtomoSVG(st.ms, k, { tam: 74, carga: k < st.m ? (st.m - k > 1 ? st.m - k : "") + "+" : "" })}</div>`).join("")}</div>
      <div class="ion-seta" aria-hidden="true">→ e⁻ →</div><div class="ion-g">${st.X.map(k => `<div class="ion-at">${lewisAtomoSVG(st.xs, vX + k, { tam: 74, carga: k ? (k > 1 ? k : "") + "−" : "", colchete: k === st.a })}</div>`).join("")}</div>`;
    $("#iUm").disabled = $("#iTodos").disabled = fez;
    if (fez && !$("#iFim").innerHTML) concluir();
  };
  const passar = () => { const i = st.M.findIndex(k => k > 0), j = st.X.findIndex(k => k < st.a); if (i < 0 || j < 0) return; st.M[i]--; st.X[j]++; pintar();
    $("#iNarr").textContent = `Um elétron passou do ${st.ms} ${i + 1} para o ${st.xs} ${j + 1}.` + (st.M[i] === 0 ? ` O ${st.ms} ${i + 1} virou ${st.ms}${SUPC(st.m)}.` : "") + (st.X[j] === st.a ? ` O ${st.xs} ${j + 1} virou ${st.xs}${SUPC(-st.a)}.` : ""); };
  const concluir = () => { const f = st.ms + IDX(st.nM) + st.xs + IDX(st.nX), nome = `${st.xn} de ${st.mn}`;
    const erradas = [...new Set([st.ms + st.xs, st.ms + IDX(st.nX) + st.xs + IDX(st.nM), st.ms + st.xs + IDX(st.m + st.a), st.ms + IDX(2) + st.xs].filter(x => x !== f))].slice(0, 3);
    $("#iFim").innerHTML = `<div class="lab-res"><p><b>Todos os elétrons passaram.</b> Agora há ${st.nM} ${st.ms}${SUPC(st.m)} e ${st.nX} ${st.xs}${SUPC(-st.a)}. Cargas: ${st.nM} × (+${st.m}) = +${st.nM * st.m} e ${st.nX} × (−${st.a}) = −${st.nX * st.a}. A soma é zero: o composto é neutro.</p>
      <p>Qual é a fórmula deste composto?</p><div class="carta-alts">${embaralhar([f, ...erradas]).map(x => `<button type="button" class="alt" data-v="${x}">${x}</button>`).join("")}</div><p class="ion-r" role="status"></p></div>`;
    box.querySelectorAll("#iFim .alt").forEach(b => b.onclick = () => { const ok = b.dataset.v === f; box.querySelectorAll("#iFim .alt").forEach(y => { y.disabled = true; if (y.dataset.v === f) y.classList.add("certa"); else if (y === b) y.classList.add("errada"); });
      $(".ion-r").innerHTML = `<b>${ok ? "Certo!" : "A fórmula é " + f + "."}</b> ${esc(nome[0].toUpperCase() + nome.slice(1))}: a carga de um íon vira o índice do outro (simplificando quando dá). É um retículo de íons, não uma molécula.`;
      feitos.add(f); if (feitos.size >= 3) fim("ions"); else $(".ion-r").innerHTML += ` <span class="mini">Compostos formados: ${feitos.size} de 3.</span>`; });
  };
  $("#iUm").onclick = passar; $("#iTodos").onclick = () => { while (st.M.some(k => k > 0)) passar(); }; $("#iRe").onclick = novo;
  $("#iM").onchange = $("#iX").onchange = novo; novo();
}

/* ---------------- construtor de Lewis ---------------- */
/* c: átomo central (nas diatômicas, o da esquerda). L: átomos ligados. resp: ordens e pares isolados no central.
   ang: ângulo real (medido). nota: o que a molécula ensina. */
export const MOLS = [
  { id: "h2", f: "H₂", nome: "hidrogênio", c: "H", L: ["H"], resp: [[1], 0], nota: "A ligação mais simples: um par compartilhado. Cada H fica com 2 elétrons (dueto)." },
  { id: "cl2", f: "Cl₂", nome: "cloro", c: "Cl", L: ["Cl"], resp: [[1], 3], nota: "Ligação simples entre átomos iguais: covalente apolar." },
  { id: "o2", f: "O₂", nome: "oxigênio", c: "O", L: ["O"], resp: [[2], 2], nota: "Ligação dupla (1 σ e 1 π). A teoria dos orbitais moleculares (módulo 11) mostra que o O₂ tem 2 elétrons desemparelhados, o que o Lewis não mostra." },
  { id: "n2", f: "N₂", nome: "nitrogênio", c: "N", L: ["N"], resp: [[3], 1], nota: "Ligação tripla (1 σ e 2 π), uma das mais fortes: 941 kJ/mol. Por isso o N₂ do ar quase não reage." },
  { id: "hcl", f: "HCl", nome: "cloreto de hidrogênio", c: "Cl", L: ["H"], resp: [[1], 3], nota: "Ligação polar: o cloro (3,16) puxa o par mais que o hidrogênio (2,20)." },
  { id: "h2o", f: "H₂O", nome: "água", c: "O", L: ["H", "H"], resp: [[1, 1], 2], ang: "104,5°", nota: "Os dois pares isolados fecham o ângulo e deixam a molécula polar." },
  { id: "nh3", f: "NH₃", nome: "amônia", c: "N", L: ["H", "H", "H"], resp: [[1, 1, 1], 1], ang: "107°", nota: "O par isolado no topo da pirâmide é o que a amônia doa ao H⁺ para formar o NH₄⁺." },
  { id: "ch4", f: "CH₄", nome: "metano", c: "C", L: ["H", "H", "H", "H"], resp: [[1, 1, 1, 1], 0], ang: "109,5°", nota: "Ligações C–H pouco polares e simetria perfeita: apolar." },
  { id: "co2", f: "CO₂", nome: "dióxido de carbono", c: "C", L: ["O", "O"], resp: [[2, 2], 0], ang: "180°", nota: "Ligações polares, molécula apolar: as duas setas se anulam." },
  { id: "hcn", f: "HCN", nome: "cianeto de hidrogênio", c: "C", L: ["H", "N"], resp: [[1, 3], 0], ang: "180°", nota: "Linear, mas polar: os dois lados são diferentes." },
  { id: "bf3", f: "BF₃", nome: "trifluoreto de boro", c: "B", L: ["F", "F", "F"], resp: [[1, 1, 1], 0], ang: "120°", nota: "Octeto incompleto: o boro fica com 6 elétrons. Fazer dupla daria carga formal + ao flúor, o mais eletronegativo." },
  { id: "ccl4", f: "CCl₄", nome: "tetracloreto de carbono", c: "C", L: ["Cl", "Cl", "Cl", "Cl"], resp: [[1, 1, 1, 1], 0], ang: "109,5°", nota: "Quatro ligações polares iguais em tetraedro: apolar." },
  { id: "nh4", f: "NH₄⁺", nome: "íon amônio", c: "N", L: ["H", "H", "H", "H"], q: 1, resp: [[1, 1, 1, 1], 0], ang: "109,5°", nota: "Uma das ligações N–H é coordenada: os dois elétrons vieram do par isolado do N. Depois de formada, ela é igual às outras." },
  { id: "co3", f: "CO₃²⁻", nome: "íon carbonato", c: "C", L: ["O", "O", "O"], q: -2, resp: [[2, 1, 1], 0], ang: "120°", nota: "Ressonância: a dupla pode estar em qualquer um dos três oxigênios. Na realidade, as três ligações são iguais (híbrido de ressonância)." },
  { id: "pcl5", f: "PCl₅", nome: "pentacloreto de fósforo", c: "P", L: ["Cl", "Cl", "Cl", "Cl", "Cl"], resp: [[1, 1, 1, 1, 1], 0], ang: "90° e 120°", nota: "Hipervalente: 10 elétrons ao redor do fósforo, possível a partir do 3º período." },
  { id: "sf6", f: "SF₆", nome: "hexafluoreto de enxofre", c: "S", L: ["F", "F", "F", "F", "F", "F"], resp: [[1, 1, 1, 1, 1, 1], 0], ang: "90°", nota: "Hipervalente: 12 elétrons ao redor do enxofre. Gás muito estável, usado como isolante elétrico." }
];
const SLOTS = { 1: [0], 2: [180, 0], 3: [90, 210, 330], 4: [180, 0, 270, 90], 5: [90, 270, 0, 150, 210], 6: [90, 270, 0, 180, 135, 315] };
const ORD = ["", "simples", "dupla", "tripla"];
export const valencia = s => EL[s] ? EL[s].V : el(s).val;

export function avaliar(mol, ord, E){
  const q = mol.q || 0, n = mol.L.length, so = ord.reduce((a, b) => a + b, 0);
  const term = mol.L.map((s, i) => ({ s, o: ord[i], p: paresTerminal(s, ord[i]) }));
  const total = valencia(mol.c) + mol.L.reduce((a, s) => a + valencia(s), 0) - q;
  const usados = 2 * so + 2 * E + term.reduce((a, t) => a + 2 * t.p, 0), redor = 2 * so + 2 * E;
  const fcC = cargaFormal(mol.c, E, so), fcs = term.map(t => cargaFormal(t.s, t.p, t.o));
  const per = EL[mol.c]?.per || 1, msgs = [];
  if (term.some(t => t.s === "H" && t.o > 1)) msgs.push("O hidrogênio faz só ligação simples (fica com 2 elétrons).");
  if (term.some(t => t.s === "F" && t.o > 1)) msgs.push("O flúor faz só ligação simples.");
  if (term.some(t => (8 - 2 * t.o) < 0)) msgs.push("Um átomo de fora ficou com mais de 8 elétrons.");
  if (usados !== total) msgs.push(`Você usou ${usados} elétrons, mas ${mol.f} tem ${total} elétrons de valência${q ? ` (já contando a carga ${q > 0 ? "+" : "−"}${Math.abs(q) > 1 ? Math.abs(q) : ""})` : ""}. ${usados > total ? "Sobram elétrons: tire pares isolados do central ou diminua as ligações." : "Faltam elétrons: ponha pares isolados no central ou aumente as ligações."}`);
  if (mol.c === "H" ? redor !== 2 : per <= 2 && redor > 8) msgs.push(mol.c === "H" ? "O hidrogênio fica com 2 elétrons, nem mais nem menos." : `${mol.c} é do 2º período: não passa de 8 elétrons ao redor.`);
  if (per <= 2 && mol.c !== "H" && redor < 8 && !["B", "Be"].includes(mol.c) && usados === total) msgs.push(`${mol.c} ficou com ${redor} elétrons ao redor: falta completar o octeto. Transforme pares isolados dos átomos de fora em ligações duplas ou triplas.`);
  const certo = !msgs.length && [...ord].sort().join() === [...mol.resp[0]].sort().join() && E === mol.resp[1];
  if (!msgs.length && !certo) msgs.push(`Os elétrons e os octetos fecham, mas as cargas formais ficaram ${[fcC, ...fcs].filter(x => x).map(x => (x > 0 ? "+" : "−") + Math.abs(x)).join(", ") || "estranhas"}. A melhor estrutura de Lewis deixa as cargas formais o mais perto de zero possível.`);
  return { certo, msgs, total, usados, redor, fcC, fcs, term, so, n };
}
export function lewisSVG(mol, ord, E, a){
  const c = 140, R = 78, S = SLOTS[mol.L.length + (mol.L.length > 1 ? E : 0)] || SLOTS[4], sl = mol.L.length === 1 ? [0] : S.slice(0, mol.L.length), livres = (mol.L.length === 1 ? [180, 90, 270] : S.slice(mol.L.length)).concat([45, 135, 225, 315, 60, 300]);
  const P = a => [Math.cos(a * Math.PI / 180), -Math.sin(a * Math.PI / 180)];
  const par = (x, y, ang) => { const [ux, uy] = P(ang), nx = -uy, ny = ux, d = 19; return [-4.2, 4.2].map(o => `<circle cx="${(x + ux * d + nx * o).toFixed(1)}" cy="${(y + uy * d + ny * o).toFixed(1)}" r="3.3"/>`).join(""); };
  let s = "", g = "";
  mol.L.forEach((at, i) => { const [ux, uy] = P(sl[i]), x = c + ux * R, y = c + uy * R, o = ord[i], nx = -uy, ny = ux, off = o === 3 ? [-6, 0, 6] : o === 2 ? [-3.8, 3.8] : [0];
    off.forEach(k => s += `<line x1="${(c + ux * 17 + nx * k).toFixed(1)}" y1="${(c + uy * 17 + ny * k).toFixed(1)}" x2="${(x - ux * 17 + nx * k).toFixed(1)}" y2="${(y - uy * 17 + ny * k).toFixed(1)}"/>`);
    const p = a.term[i].p, back = sl[i] + 180, angs = p === 3 ? [back + 90, back + 180, back + 270] : p === 2 ? [back + 90, back + 270] : p === 1 ? [back + 180] : [];
    angs.forEach(an => g += par(x, y, an)); s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${at}</text>`;
    if (a.fcs[i]) s += `<text class="fc" x="${(x + 15).toFixed(1)}" y="${(y - 15).toFixed(1)}">${a.fcs[i] > 0 ? "+" : "−"}</text>`; });
  livres.slice(0, E).forEach(an => g += par(c, c, an));
  s += `<text x="${c}" y="${c}" class="c">${mol.c}</text>` + (a.fcC ? `<text class="fc" x="${c + 15}" y="${c - 15}">${a.fcC > 0 ? "+" : "−"}</text>` : "");
  const q = mol.q ? `<path d="M22 22 H12 V258 H22 M258 22 H268 V258 H258" class="colch"/><text class="fc" x="272" y="26">${Math.abs(mol.q) > 1 ? Math.abs(mol.q) : ""}${mol.q > 0 ? "+" : "−"}</text>` : "";
  return `<svg viewBox="0 0 290 280" class="lewis-mol" width="260" role="img" aria-label="Estrutura de Lewis montada para ${esc(mol.f)}">${q}<g class="lw-lig">${s}</g><g class="lw-el">${g}</g></svg>`;
}
export function lewis(box, fim){
  const certas = new Set();
  box.innerHTML = `<p>Escolha uma molécula, ajuste as ligações e os pares isolados do átomo central e confira. Os pares isolados dos átomos de fora o laboratório completa sozinho. Monte 5 moléculas certas para concluir.</p>
  <label class="campo">Molécula<select id="lMol">${MOLS.map(m => `<option value="${m.id}">${m.f} · ${esc(m.nome)}</option>`).join("")}</select></label>
  <div class="lw"><div class="lw-ctl" id="lCtl"></div><div class="lw-fig" id="lFig"></div></div><div id="lRes" role="status"></div>`;
  const $ = q => box.querySelector(q); let mol, ord, E;
  const carregar = () => { mol = MOLS.find(m => m.id === $("#lMol").value); ord = mol.L.map(() => 1); E = 0; $("#lRes").innerHTML = ""; controles(); desenhar(); };
  const controles = () => { const dia = mol.L.length === 1;
    $("#lCtl").innerHTML = `<p class="mini">Elétrons de valência: ${[mol.c, ...mol.L].map(s => `${s} = ${valencia(s)}`).join(", ")}${mol.q ? `; carga ${mol.q > 0 ? "+" : "−"}${Math.abs(mol.q)}` : ""}.</p>
      ${mol.L.map((s, i) => `<label class="campo">Ligação ${mol.c}–${s}${mol.L.length > 1 ? " " + (i + 1) : ""}<select data-i="${i}">${[1, 2, 3].map(o => `<option value="${o}" ${ord[i] === o ? "selected" : ""}>${ORD[o]}</option>`).join("")}</select></label>`).join("")}
      <label class="campo">Pares isolados no ${dia ? "átomo da esquerda" : "átomo central"} (${mol.c})<select id="lE">${[0, 1, 2, 3].map(k => `<option ${E === k ? "selected" : ""}>${k}</option>`).join("")}</select></label>
      <p class="lab-bts"><button type="button" class="bt" id="lConf">Conferir</button></p>`;
    $("#lCtl").querySelectorAll("[data-i]").forEach(s => s.onchange = () => { ord[+s.dataset.i] = +s.value; desenhar(); });
    $("#lE").onchange = e => { E = +e.target.value; desenhar(); }; $("#lConf").onclick = conferir; };
  const desenhar = () => { const a = avaliar(mol, ord, E); $("#lFig").innerHTML = lewisSVG(mol, ord, E, a) + `<p class="mini">Elétrons no desenho: ${a.usados} de ${a.total} · ao redor de ${mol.c}: ${a.redor}</p>`; };
  const conferir = () => {
    const a = avaliar(mol, ord, E);
    if (!a.certo) { $("#lRes").innerHTML = `<div class="lab-res nao"><p><b>Ainda não.</b></p><ul>${a.msgs.map(m => `<li>${esc(m)}</li>`).join("")}</ul></div>`; return; }
    const dia = mol.L.length === 1, cls = dia ? null : classificar(mol.L.length, E), pi = ord.reduce((t, o) => t + o - 1, 0);
    const d = dia ? Math.abs((EL[mol.c]?.en || 0) - (EL[mol.L[0]]?.en || 0)) : 0, pol = mol.q ? null : dia ? d >= 0.05 : polaridade({ central: mol.c, ligantes: mol.L.map((s, i) => ({ el: s, ordem: ord[i] })), E }).polar;
    $("#lRes").innerHTML = `<div class="lab-res ok"><p><b>Certo! Esta é a estrutura de Lewis de ${esc(mol.f)} (${esc(mol.nome)}).</b></p><ul>
      <li><b>Geometria:</b> ${dia ? "linear (molécula diatômica)" : `${esc(cls.molecular.nome.toLowerCase())} (${esc(cls.axe)})`}${mol.ang ? `, ângulo de ${mol.ang}` : ""}.</li>
      <li><b>Ligações:</b> ${ord.length} σ${pi ? ` e ${pi} π` : ""}.</li>
      <li><b>Polaridade:</b> ${pol === null ? "é um íon: tem carga total, e a ideia de molécula polar ou apolar não se aplica do mesmo jeito" : pol ? "polar" : "apolar"}.</li>
      ${a.fcC || a.fcs.some(x => x) ? `<li><b>Cargas formais:</b> ${[[mol.c, a.fcC], ...mol.L.map((s, i) => [s, a.fcs[i]])].filter(x => x[1]).map(([s, f]) => `${s} ${f > 0 ? "+" : "−"}${Math.abs(f)}`).join(", ")}.</li>` : ""}</ul><p>${esc(mol.nota)}</p></div>`;
    certas.add(mol.id); if (certas.size >= 5) fim("lewis"); else $("#lRes").firstElementChild.insertAdjacentHTML("beforeend", `<p class="mini">Moléculas montadas: ${certas.size} de 5.</p>`);
  };
  $("#lMol").onchange = carregar; carregar();
}
