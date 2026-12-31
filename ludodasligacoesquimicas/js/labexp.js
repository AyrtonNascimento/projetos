/* Ludo das Ligações Químicas · LabLigações, parte 2: cristal iônico, mar de elétrons, moléculas de água e os experimentos virtuais.
   São representações didáticas (esquemas em 2D), não simulações em escala. Os resultados dos testes são os observados em laboratório
   escolar; as temperaturas vêm do CRC Handbook (via Brown et al., 2016). Sem animação quando o aparelho pede menos movimento. */
import { esc, semAnimar } from "./util.js";
import { DEFS } from "./figuras.js";

const fala = (box, t) => { const p = box.querySelector("[role=status].lab-narr"); if (p) p.textContent = t; };

/* ---------------- montar o cristal (formação de estruturas cristalinas + por que é quebradiço) ---------------- */
export function cristal(box, fim){
  const C = 6, L = 4, g = Array(C * L).fill(null); let ion = "na", batido = false;
  box.innerHTML = `<p>Monte uma camada do cristal de cloreto de sódio. Escolha o íon e toque nas casas. Íons de mesma carga lado a lado se repelem: o laboratório avisa.</p>
  <fieldset class="lab-lin"><legend>Íon para colocar</legend><label class="ck"><input type="radio" name="ion" value="na" checked> Na⁺ (pequeno)</label><label class="ck"><input type="radio" name="ion" value="cl"> Cl⁻ (grande)</label></fieldset>
  <div class="cr" id="cr" style="--cols:${C}" role="grid" aria-label="Camada do cristal, ${C} por ${L} casas"></div><p class="lab-narr" role="status"></p>
  <p class="lab-bts"><button type="button" class="bt sec" id="crAuto">Completar o resto para mim</button> <button type="button" class="bt sec" id="crLimpa">Limpar</button> <button type="button" class="bt" id="crBate" hidden>💥 Dar uma pancada no cristal</button></p><div id="crFim"></div>`;
  const cr = box.querySelector("#cr"), viz = i => [i - C, i + C, i % C ? i - 1 : -1, (i + 1) % C ? i + 1 : -1].filter(j => j >= 0 && j < g.length);
  const pintar = () => {
    const ruim = new Set(); g.forEach((v, i) => v && viz(i).forEach(j => { if (g[j] === v) { ruim.add(i); ruim.add(j); } }));
    cr.innerHTML = g.map((v, i) => `<button type="button" class="cr-c${v ? " " + v : ""}${ruim.has(i) ? " ruim" : ""}${batido && Math.floor(i / C) === 1 ? " desl" : ""}" data-i="${i}" aria-label="Linha ${Math.floor(i / C) + 1}, coluna ${i % C + 1}: ${v === "na" ? "Na mais" : v === "cl" ? "Cl menos" : "vazia"}${ruim.has(i) ? ", repulsão" : ""}">${v === "na" ? "Na⁺" : v === "cl" ? "Cl⁻" : ""}</button>`).join("");
    const cheio = g.every(Boolean);
    if (ruim.size) fala(box, "Repulsão: há íons de mesma carga lado a lado (marcados). Troque um deles.");
    else if (cheio && !batido) { fala(box, "Camada completa: cada íon está cercado por íons de carga oposta."); box.querySelector("#crBate").hidden = false;
      box.querySelector("#crFim").innerHTML = `<div class="lab-res ok"><p><b>Retículo montado.</b> ${g.filter(v => v === "na").length} Na⁺ e ${g.filter(v => v === "cl").length} Cl⁻: proporção 1 : 1, por isso a fórmula é NaCl. No cristal de verdade, em 3D, cada íon tem 6 vizinhos de carga oposta (4 na camada, 1 em cima e 1 embaixo).</p></div>`; fim("cristal"); }
  };
  cr.addEventListener("click", e => { const b = e.target.closest(".cr-c"); if (!b || batido) return; const i = +b.dataset.i; g[i] = g[i] === ion ? null : ion; pintar(); cr.querySelector(`[data-i="${i}"]`).focus(); });
  box.querySelectorAll("[name=ion]").forEach(r => r.onchange = () => { ion = r.value; });
  box.querySelector("#crAuto").onclick = () => { const ref = g.findIndex(Boolean), par = ref < 0 ? 0 : ((Math.floor(ref / C) + ref % C) % 2 === 0) === (g[ref] === "na") ? 0 : 1;
    g.forEach((v, i) => { g[i] = ((Math.floor(i / C) + i % C) % 2 === par) ? "na" : "cl"; }); pintar(); };
  box.querySelector("#crLimpa").onclick = () => { g.fill(null); batido = false; box.querySelector("#crBate").hidden = true; box.querySelector("#crFim").innerHTML = ""; pintar(); };
  box.querySelector("#crBate").onclick = e => { batido = true; e.target.hidden = true; pintar();
    box.querySelector("#crFim").innerHTML = `<div class="lab-res nao"><p><b>O cristal se partiu.</b> A pancada deslocou a segunda linha em meia casa: agora Na⁺ fica diante de Na⁺ e Cl⁻ diante de Cl⁻. A repulsão separa as camadas. Por isso o sal é duro, mas quebradiço. Compare com o <a href="#/lab/metal">mar de elétrons</a>, que amassa sem quebrar.</p></div>`;
    fala(box, "Pancada: a segunda linha deslizou e o cristal se partiu."); };
  pintar();
}

/* ---------------- mar de elétrons ---------------- */
export function metal(box, fim){
  const feito = new Set(); let pilha = false, martelo = false, calor = false, raf = 0, ultimo = 0;
  box.innerHTML = `<p>No metal, os cátions ficam em camadas e os elétrons de valência andam livres entre eles. Faça os três testes.</p>
  <div class="mt-palco"><svg viewBox="0 0 520 250" class="fg mt" id="mt" role="img" aria-label="Cátions de cobre em três camadas, com elétrons livres entre eles"></svg></div><p class="lab-narr" role="status"></p>
  <p class="lab-bts"><button type="button" class="bt" data-a="pilha">🔋 Ligar a pilha</button> <button type="button" class="bt" data-a="martelo">🔨 Martelar</button> <button type="button" class="bt" data-a="calor">🔥 Aquecer</button></p><div id="mtFim"></div>`;
  const svg = box.querySelector("#mt"), E = Array.from({ length: 26 }, (_, k) => ({ x: 30 + (k * 97) % 460, y: 35 + (k * 53) % 180, vx: 0, vy: 0 }));
  const textos = { pilha: "A pilha empurra os elétrons livres num sentido: corrente elétrica no sólido. Só os elétrons andam; os cátions ficam no lugar.", martelo: "A pancada fez a camada de cima deslizar. O mar de elétrons acompanhou e continua unindo os cátions: o metal amassa, não quebra (maleabilidade). É o que permite fazer lâminas e fios.", calor: "Com calor, os cátions vibram mais e os elétrons ficam mais rápidos e levam a energia de um lado ao outro: o metal conduz calor. Vibrando mais, os cátions também atrapalham a corrente (a resistência aumenta)." };
  const desenhar = t => {
    let s = DEFS + `<rect x="4" y="4" width="512" height="222" rx="12" class="mt-fundo"/>`;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const dx = martelo && j === 0 ? 34 : 0, vib = calor && !semAnimar() ? Math.sin(t / 60 + i + j) * 3 : 0;
      s += `<circle cx="${50 + i * 70 + dx + vib}" cy="${50 + j * 65}" r="22" class="fg-cu"/><text x="${50 + i * 70 + dx + vib}" y="${55 + j * 65}" text-anchor="middle" class="fg-p">Cu⁺</text>`; }
    E.forEach(e => { s += `<circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="5" class="fg-v"/>`; });
    if (pilha) s += `<path d="M150 240 H370" class="fg-seta fg-forte"/><text x="260" y="246" text-anchor="middle" class="mini-t">sentido dos elétrons</text>`;
    svg.innerHTML = s;
  };
  const passo = t => { const v = calor ? 2.6 : 1.1, dt = Math.min(50, t - (ultimo || t)) / 16; ultimo = t;
    E.forEach(e => { e.vx += (Math.random() - 0.5) * v * 0.6 + (pilha ? 0.12 : 0); e.vy += (Math.random() - 0.5) * v * 0.6; e.vx *= 0.9; e.vy *= 0.9; e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.x > 505) e.x = 15; if (e.x < 15) e.x = pilha ? 15 : 505; if (e.y < 18) e.y = 18; if (e.y > 212) e.y = 212; });
    desenhar(t); raf = requestAnimationFrame(passo); };
  box.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === "pilha") pilha = !pilha; if (a === "martelo") martelo = !martelo; if (a === "calor") calor = !calor;
    b.setAttribute("aria-pressed", String(a === "pilha" ? pilha : a === "martelo" ? martelo : calor)); fala(box, textos[a]); feito.add(a); desenhar(performance.now());
    if (feito.size === 3) { box.querySelector("#mtFim").innerHTML = `<div class="lab-res ok"><p><b>Você testou as três propriedades.</b> Condução de corrente, maleabilidade e condução de calor vêm dos elétrons deslocalizados. O mesmo modelo explica o brilho: os elétrons livres absorvem e reemitem a luz.</p></div>`; fim("metal"); } });
  desenhar(0); if (!semAnimar()) raf = requestAnimationFrame(passo);
  return () => cancelAnimationFrame(raf);
}

/* ---------------- moléculas de água em três estados ---------------- */
function agua(x, y, rot){ const r = a => a * Math.PI / 180, h = [rot - 52, rot + 52].map(a => [x + 24 * Math.cos(r(a)), y + 24 * Math.sin(r(a))]);
  return { o: [x, y], h, svg: h.map(([a, b]) => `<line x1="${x}" y1="${y}" x2="${a.toFixed(1)}" y2="${b.toFixed(1)}" class="fg-lig"/>`).join("") + `<circle cx="${x}" cy="${y}" r="12" class="fg-o"/>` + h.map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="7" class="fg-h"/>`).join("") }; }
function ligacoesH(M){ let s = "", n = 0; M.forEach((a, i) => a.h.forEach(([hx, hy]) => M.forEach((b, j) => { if (i !== j && Math.hypot(hx - b.o[0], hy - b.o[1]) < 40) { s += `<line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${b.o[0]}" y2="${b.o[1]}" class="fg-hb"/>`; n++; } }))); return [s, n]; }
const ESTADOS = {
  gelo: { t: "Gelo (0 °C)", d: "As ligações de hidrogênio prendem cada molécula às vizinhas num arranjo hexagonal aberto, com espaços vazios. Por isso o gelo (0,92 g/cm³) é menos denso que a água líquida e boia.",
    m: () => { const M = []; [[130, 125], [330, 125]].forEach(([cx, cy]) => { for (let k = 0; k < 6; k++) { const a = k * 60, x = cx + 62 * Math.cos(a * Math.PI / 180), y = cy + 62 * Math.sin(a * Math.PI / 180); M.push(agua(x, y, a + 68)); } }); return M; } },
  liquida: { t: "Água líquida (25 °C)", d: "As moléculas ficam mais juntas e se movem; as ligações de hidrogênio se formam e se desfazem o tempo todo. A 4 °C a água chega à densidade máxima, 1,00 g/cm³.",
    m: () => [[70, 70, 10], [120, 135, 200], [175, 70, 140], [230, 140, -20], [290, 75, 190], [340, 150, 60], [400, 85, 250], [450, 160, 180], [90, 200, 300], [200, 205, 40], [310, 215, 230], [420, 220, 120]].map(([x, y, r]) => agua(x, y, r)) },
  vapor: { t: "Vapor (acima de 100 °C)", d: "As moléculas ficam longe umas das outras: quase não há ligações de hidrogênio. Cada molécula continua sendo H₂O, com as suas ligações O–H inteiras. Ferver separa moléculas, não átomos.",
    m: () => [[70, 60, 30], [260, 90, 200], [430, 60, 120], [150, 190, 300], [370, 200, 10]].map(([x, y, r]) => agua(x, y, r)) }
};
export function aguaLab(box, fim){
  const vistos = new Set();
  box.innerHTML = `<p>Veja as moléculas de água em três estados. As linhas cheias são ligações químicas (dentro da molécula); as tracejadas, ligações de hidrogênio (entre moléculas).</p>
  <div class="lab-lin" role="group" aria-label="Estado da água">${Object.entries(ESTADOS).map(([k, v]) => `<button type="button" class="bt sec" data-e="${k}" aria-pressed="false">${esc(v.t)}</button>`).join("")}</div>
  <svg viewBox="0 0 500 250" class="fg" id="ag" role="img" aria-label="Moléculas de água"></svg><p class="lab-narr" role="status"></p><div id="agFim"></div>`;
  const mostrar = k => { const E = ESTADOS[k], M = E.m(), [hb, n] = ligacoesH(M); vistos.add(k);
    box.querySelector("#ag").innerHTML = hb + M.map(m => m.svg).join(""); box.querySelector("#ag").setAttribute("aria-label", `${E.t}: ${M.length} moléculas e ${n} ligações de hidrogênio no desenho`);
    box.querySelectorAll("[data-e]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.e === k))); fala(box, `${E.t}. ${n} ligações de hidrogênio no desenho. ${E.d}`);
    if (vistos.size === 3) { box.querySelector("#agFim").innerHTML = `<div class="lab-res ok"><p><b>Os três estados vistos.</b> As ligações de hidrogênio explicam por que a água ferve a 100 °C (o H₂S, parecido e mais pesado, ferve a −60 °C), por que o gelo boia e a tensão superficial que deixa insetos andarem na água.</p></div>`; fim("agua"); } };
  box.querySelectorAll("[data-e]").forEach(b => b.onclick = () => mostrar(b.dataset.e)); mostrar("gelo");
}

/* ---------------- condutividade: materiais e soluções aquosas ---------------- */
const COND = {
  condutividade: { tit: "Materiais sólidos e fundidos", it: [
    ["Fio de cobre", 1, "Metal: elétrons livres conduzem no sólido."], ["Grafite (ponta de lápis)", 1, "Rede covalente com elétrons deslocalizados entre as camadas: conduz, mesmo sendo um ametal."],
    ["Sal (NaCl) sólido", 0, "Tem íons, mas eles estão presos no retículo: não conduz."], ["Sal (NaCl) fundido, a 801 °C", 1, "Fundido, os íons ficam livres para se mover: conduz."],
    ["Açúcar sólido", 0, "Substância molecular: não tem íons nem elétrons livres."], ["Enxofre", 0, "Ametal molecular (S₈): não conduz."], ["Parafina (vela)", 0, "Moléculas apolares de C e H: isolante."], ["Diamante", 0, "Rede covalente sem elétrons livres: isolante, ao contrário da grafite."]] },
  solucoes: { tit: "Soluções em água", it: [
    ["Água destilada", 0.08, "Quase não conduz: tem pouquíssimos íons (só os da autoionização da água)."], ["Água com sal (NaCl)", 1, "O sal se dissocia em Na⁺ e Cl⁻ livres: conduz bem."],
    ["Água com açúcar", 0, "O açúcar se dissolve, mas as moléculas continuam inteiras e sem carga: não conduz."], ["Ácido clorídrico (HCl em água)", 1, "O HCl é molecular, mas na água ioniza: H₃O⁺ e Cl⁻. Conduz bem."],
    ["Vinagre (ácido acético)", 0.35, "Ácido fraco: só uma pequena parte ioniza, a lâmpada acende fraca."], ["Álcool (etanol em água)", 0, "O etanol não ioniza na água: não conduz."],
    ["Soda cáustica (NaOH em água)", 1, "Composto iônico: Na⁺ e OH⁻ livres na água conduzem bem."], ["Água da torneira", 0.2, "Tem um pouco de sais dissolvidos: conduz pouco, mais que a destilada."]] }
};
export function condutividade(box, fim, qual){
  const D = COND[qual], vistos = new Set();
  box.innerHTML = `<p>${qual === "solucoes" ? "Mergulhe os eletrodos em cada solução e veja a lâmpada. Teste 6 soluções para concluir." : "Encoste os dois fios do circuito em cada material e veja a lâmpada. Teste 6 materiais para concluir."}</p>
  <div class="cd"><svg viewBox="0 0 300 220" class="fg cd-svg" id="cdSvg" role="img" aria-label="Circuito com pilha, lâmpada e amostra"></svg><div class="cd-l" role="group" aria-label="${esc(D.tit)}">${D.it.map(([n], i) => `<button type="button" class="alt" data-i="${i}">${esc(n)}</button>`).join("")}</div></div>
  <p class="lab-narr" role="status"></p><div id="cdFim"></div>`;
  const svg = box.querySelector("#cdSvg");
  const desenhar = (b, nome) => { const cor = b >= 0.9 ? "#ffd23f" : b > 0 ? "#ffe9a6" : "none";
    svg.innerHTML = `<rect x="30" y="20" width="60" height="30" rx="5" class="cd-pilha"/><text x="60" y="41" text-anchor="middle" class="fg-p">pilha</text>
      <path d="M90 35 H200 M30 35 H15 V150 H95 M200 35 V60 M215 35 H230 V150 H165" class="cd-fio"/>
      <circle cx="207" cy="35" r="16" fill="${cor}" class="cd-lamp"/>${b > 0 ? `<g class="cd-raios">${[0, 45, 90, 135, 180].map(a => `<line x1="${207 + 20 * Math.cos(-a * Math.PI / 180)}" y1="${35 - 20 * Math.sin(a * Math.PI / 180)}" x2="${207 + (22 + 10 * b) * Math.cos(-a * Math.PI / 180)}" y2="${35 - (22 + 10 * b) * Math.sin(a * Math.PI / 180)}"/>`).join("")}</g>` : ""}
      <rect x="85" y="120" width="90" height="80" rx="${qual === "solucoes" ? 8 : 4}" class="${qual === "solucoes" ? "cd-bequer" : "cd-amostra"}"/><line x1="95" y1="150" x2="95" y2="185" class="cd-ele"/><line x1="165" y1="150" x2="165" y2="185" class="cd-ele"/>
      <text x="130" y="214" text-anchor="middle" class="mini-t">${esc(nome || "escolha uma amostra")}</text>`;
    svg.setAttribute("aria-label", nome ? `${nome}: lâmpada ${b >= 0.9 ? "acesa forte" : b > 0 ? "acesa fraca" : "apagada"}` : "Circuito sem amostra"); };
  box.querySelector(".cd-l").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (!b) return; const [n, br, x] = D.it[+b.dataset.i]; vistos.add(n);
    box.querySelectorAll(".cd-l .alt").forEach(y => y.classList.toggle("sel", y === b)); b.classList.add("visto"); desenhar(br, n);
    fala(box, `${n}: lâmpada ${br >= 0.9 ? "acesa forte" : br > 0 ? "acesa fraca" : "apagada"}. ${x}`);
    if (vistos.size >= 6) { box.querySelector("#cdFim").innerHTML = `<div class="lab-res ok"><p><b>Conclusão:</b> para haver corrente é preciso carga que se mova: <b>elétrons livres</b> (metais e grafite) ou <b>íons livres</b> (compostos iônicos fundidos ou dissolvidos e ácidos ionizados na água). Substâncias moleculares que não ionizam não conduzem.</p></div>`; fim(qual); } });
  desenhar(0, "");
}

/* ---------------- dissolução do sal ---------------- */
const PASSOS = [
  ["O cristal na água", "Um cristal de NaCl acaba de cair na água. As moléculas de água estão em volta, em todas as direções."],
  ["A água se orienta", "As moléculas de água são polares. O lado do oxigênio (δ−) se vira para os Na⁺; o lado dos hidrogênios (δ+), para os Cl⁻. É a interação íon-dipolo."],
  ["Um íon se solta", "A atração de várias moléculas de água vence a atração do retículo, e um íon se solta, já envolvido por uma camada de água (íon hidratado)."],
  ["Íons hidratados na solução", "Os íons se espalham, cada um cercado de água: NaCl(s) → Na⁺(aq) + Cl⁻(aq). Com íons livres, a solução conduz corrente."]
];
export function dissolucao(box, fim){
  let k = 0;
  box.innerHTML = `<p>Veja, passo a passo, o que acontece quando o sal se dissolve na água.</p><svg viewBox="0 0 520 240" class="fg" id="dsSvg" role="img"></svg>
  <h3 id="dsT"></h3><p class="lab-narr" role="status"></p><p class="lab-bts"><button type="button" class="bt sec" id="dsA">← Passo anterior</button> <button type="button" class="bt" id="dsP">Próximo passo →</button></p><div id="dsFim"></div>`;
  const ion = (x, y, na) => `<circle cx="${x}" cy="${y}" r="${na ? 13 : 19}" class="${na ? "fg-na" : "fg-cl"}"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="fg-p">${na ? "Na⁺" : "Cl⁻"}</text>`;
  const ag = (x, y, rot) => { const r = a => a * Math.PI / 180, h = [rot - 52, rot + 52].map(a => [x + 16 * Math.cos(r(a)), y + 16 * Math.sin(r(a))]); return h.map(([a, b]) => `<line x1="${x}" y1="${y}" x2="${a.toFixed(1)}" y2="${b.toFixed(1)}" class="fg-lig"/>`).join("") + `<circle cx="${x}" cy="${y}" r="8" class="fg-o"/>` + h.map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="5" class="fg-h"/>`).join(""); };
  /* casca de hidratação: no Na⁺ o O aponta para o íon (H para fora); no Cl⁻ um H aponta para o íon */
  const casca = (x, y, na, n = 5, d = 36) => Array.from({ length: n }, (_, i) => { const a = i * 360 / n, px = x + d * Math.cos(a * Math.PI / 180), py = y + d * Math.sin(a * Math.PI / 180); return ag(px, py, na ? a : a + 180 - 52); }).join("");
  /* passo 2: uma molécula de água do lado de fora de cada íon da borda, virada pela carga dele */
  const orient = (x, y, ix, iy, na) => { const t = Math.atan2(iy - y, ix - x) * 180 / Math.PI; return ag(x, y, na ? t + 180 : t - 52); };
  const borda = () => { const L = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = 180 + 40 * i, y = 80 + 40 * j, na = (i + j) % 2 === 0;
    if (i === 0) L.push(orient(x - 36, y, x, y, na)); if (i === 3) L.push(orient(x + 36, y, x, y, na)); if (j === 0 && (i === 1 || i === 2)) L.push(orient(x, y - 36, x, y, na)); if (j === 2 && (i === 1 || i === 2)) L.push(orient(x, y + 36, x, y, na)); } return L; };
  const rede = (x0, y0, nx, ny, tira = -1) => { let s = ""; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (i * ny + j === tira) continue; s += ion(x0 + i * 40, y0 + j * 40, (i + j) % 2 === 0); } return s; };
  const soltas = [[40, 40, 30], [480, 50, 200], [60, 200, 300], [470, 210, 100], [260, 25, 160], [250, 225, 20], [130, 30, 80], [390, 225, 250]];
  const quadros = [
    () => rede(180, 80, 4, 3) + soltas.map(([x, y, r]) => ag(x, y, r)).join(""),
    () => rede(180, 80, 4, 3) + borda().join("") + soltas.slice(0, 4).map(([x, y, r]) => ag(x, y, r)).join(""),
    () => rede(220, 80, 3, 3, 0) + ion(110, 70, true) + casca(110, 70, true) + soltas.slice(1, 5).map(([x, y, r]) => ag(x, y, r)).join(""),
    () => [[90, 70, true], [250, 60, false], [420, 80, true], [150, 180, false], [340, 180, true], [470, 195, false]].map(([x, y, na]) => ion(x, y, na) + casca(x, y, na, na ? 5 : 6, na ? 34 : 40)).join("")
  ];
  const pintar = () => { box.querySelector("#dsSvg").innerHTML = quadros[k](); box.querySelector("#dsSvg").setAttribute("aria-label", `Passo ${k + 1} de 4: ${PASSOS[k][0]}`);
    box.querySelector("#dsT").textContent = `Passo ${k + 1} de 4 · ${PASSOS[k][0]}`; fala(box, PASSOS[k][1]); box.querySelector("#dsA").disabled = k === 0; box.querySelector("#dsP").disabled = k === 3;
    if (k === 3) { box.querySelector("#dsFim").innerHTML = `<div class="lab-res ok"><p><b>Dissolução completa.</b> Os íons não somem: ficam hidratados e espalhados. Se a água evaporar, eles voltam a formar o cristal. Teste a condutividade dessa solução em <a href="#/lab/solucoes">Soluções em água</a>.</p></div>`; fim("dissolucao"); } };
  box.querySelector("#dsA").onclick = () => { if (k > 0) { k--; pintar(); } }; box.querySelector("#dsP").onclick = () => { if (k < 3) { k++; pintar(); } };
  pintar();
}

/* ---------------- solubilidade: semelhante dissolve semelhante ---------------- */
const SOLUTOS = { sal: ["Sal (NaCl)", "iônico"], acucar: ["Açúcar (sacarose)", "polar, faz ligações de hidrogênio"], iodo: ["Iodo (I₂)", "apolar"], oleo: ["Óleo de cozinha", "apolar"], parafina: ["Parafina", "apolar"], etanol: ["Etanol", "polar, com uma parte apolar"] };
const SOLV = { agua: ["Água", "polar"], hexano: ["Hexano (solvente de tinta, apolar)", "apolar"] };
const RES = {
  "sal|agua": [1, "#e8f4ff", "Dissolve: a água envolve os íons (íon-dipolo)."], "sal|hexano": [0, "#ffffff", "Não dissolve: o hexano, apolar, não consegue separar os íons. O sal fica no fundo."],
  "acucar|agua": [1, "#e8f4ff", "Dissolve: os grupos O–H do açúcar fazem ligações de hidrogênio com a água."], "acucar|hexano": [0, "#ffffff", "Não dissolve: o açúcar é polar e o hexano é apolar."],
  "iodo|agua": [0.2, "#f3d9a4", "Dissolve muito pouco (a água fica amarelada): o I₂ é apolar."], "iodo|hexano": [1, "#b27cc9", "Dissolve bem, com cor violeta: apolar com apolar, por forças de London."],
  "oleo|agua": [0, "#f2d36b", "Não se misturam: formam duas fases, com o óleo, menos denso, em cima."], "oleo|hexano": [1, "#fbefc2", "Misturam-se numa fase só: os dois são apolares."],
  "parafina|agua": [0, "#ffffff", "Não dissolve: a parafina é apolar e boia na água."], "parafina|hexano": [1, "#fafafa", "Dissolve (mais rápido se estiver morno): apolar com apolar."],
  "etanol|agua": [1, "#eef7ff", "Mistura-se em qualquer proporção: ligações de hidrogênio entre o O–H do etanol e a água."]
};
export function solubilidade(box, fim){
  const vistos = new Set();
  box.innerHTML = `<p>Escolha uma substância e um solvente e observe o tubo de ensaio. Faça 6 testes diferentes para concluir.</p>
  <div class="lab-lin"><label class="campo">Substância<select id="soA">${Object.entries(SOLUTOS).map(([k, [n]]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select></label>
  <label class="campo">Solvente<select id="soB">${Object.entries(SOLV).map(([k, [n]]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select></label>
  <p class="lab-bts"><button type="button" class="bt" id="soOk">Misturar e agitar</button></p></div>
  <div class="so"><svg viewBox="0 0 160 260" class="fg so-tubo" id="soSvg" role="img" aria-label="Tubo de ensaio"></svg><div id="soTxt" class="lab-narr" role="status"></div></div><div id="soFim"></div>`;
  const tubo = (r, cor, duas, solA) => { const base = `<path d="M50 20 V210 a30 30 0 0 0 60 0 V20" class="so-vidro"/>`;
    if (!r) return base;
    if (r[0] === 0 && duas) return base + `<path d="M52 130 V210 a28 28 0 0 0 56 0 V130 Z" fill="#dbeeff"/><rect x="52" y="90" width="56" height="40" fill="${cor}"/><text x="80" y="116" text-anchor="middle" class="mini-t">${esc(solA)}</text>`;
    const fundo = r[0] === 0 ? `<ellipse cx="80" cy="228" rx="18" ry="6" fill="#d0d0d0" stroke="#888"/>` : "";
    return base + `<path d="M52 100 V210 a28 28 0 0 0 56 0 V100 Z" fill="${cor}" opacity=".92"/>${fundo}`; };
  box.querySelector("#soSvg").innerHTML = tubo(null);
  box.querySelector("#soOk").onclick = () => { const a = box.querySelector("#soA").value, b = box.querySelector("#soB").value, r = RES[a + "|" + b];
    if (!r) { box.querySelector("#soSvg").innerHTML = tubo(null); box.querySelector("#soTxt").innerHTML = `<p><b>Este teste não está no laboratório.</b> A mistura de etanol com hexano depende da temperatura e da proporção, e o resultado não seria uma boa regra.</p>`; return; }
    vistos.add(a + b); const duas = ["oleo", "parafina"].includes(a) && b === "agua";
    box.querySelector("#soSvg").innerHTML = tubo(r, r[1], duas, SOLUTOS[a][0].split(" ")[0].toLowerCase());
    box.querySelector("#soSvg").setAttribute("aria-label", `${SOLUTOS[a][0]} em ${SOLV[b][0]}: ${r[0] === 1 ? "dissolveu" : r[0] > 0 ? "dissolveu muito pouco" : duas ? "duas fases" : "não dissolveu"}`);
    box.querySelector("#soTxt").innerHTML = `<p><b>${esc(SOLUTOS[a][0])} (${esc(SOLUTOS[a][1])}) em ${esc(SOLV[b][0].split(" (")[0].toLowerCase())} (${esc(SOLV[b][1])}).</b> ${esc(r[2])}</p>`;
    if (vistos.size >= 6) { box.querySelector("#soFim").innerHTML = `<div class="lab-res ok"><p><b>Regra:</b> semelhante dissolve semelhante. Substâncias iônicas e polares se dissolvem em solventes polares, como a água; as apolares, em solventes apolares. É por isso que só água não tira gordura, e o detergente, com uma ponta polar e uma cauda apolar, tira.</p></div>`; fim("solubilidade"); } };
}

/* ---------------- comparar materiais: classificar pelo tipo de ligação ---------------- */
const MAT = [
  ["NaCl (sal de cozinha)", "ionica", "801 °C", "não", "sim", "sim", "duro e quebradiço"], ["MgO (óxido de magnésio)", "ionica", "2 852 °C", "não", "sim (fundido)", "muito pouco", "duro e quebradiço"],
  ["Sacarose (açúcar)", "molecular", "se decompõe perto de 186 °C", "não", "não", "sim", "cristal quebradiço"], ["Água", "molecular", "0 °C", "não", "quase nada", "—", "líquido"],
  ["CO₂ (gelo seco)", "molecular", "sublima a −78 °C", "não", "não", "pouco", "sólido macio"],
  ["Diamante", "rede", "acima de 3 500 °C", "não", "não", "não", "o mais duro"], ["Quartzo (SiO₂)", "rede", "cerca de 1 710 °C", "não", "não", "não", "muito duro"],
  ["Cobre", "metalica", "1 085 °C", "sim", "sim", "não", "maleável e dúctil"], ["Ferro", "metalica", "1 538 °C", "sim", "sim", "não", "maleável"]
];
const TIPOS = { ionica: "Iônica", molecular: "Covalente (moléculas)", rede: "Covalente (rede)", metalica: "Metálica" };
export function propriedades(box, fim){
  box.innerHTML = `<p>Classifique cada material pelo tipo de ligação. Depois de conferir, a tabela mostra as propriedades que denunciam cada tipo.</p>
  <div class="pr">${MAT.map(([n], i) => `<label class="campo">${esc(n)}<select data-i="${i}"><option value="">Escolha</option>${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>`).join("")}</div>
  <p class="lab-bts"><button type="button" class="bt" id="prOk">Conferir</button></p><div id="prRes" role="status"></div>`;
  box.querySelector("#prOk").onclick = () => {
    const sel = [...box.querySelectorAll(".pr select")], certos = sel.filter(s => s.value === MAT[+s.dataset.i][1]).length;
    sel.forEach(s => { s.closest(".campo").classList.toggle("ok", s.value === MAT[+s.dataset.i][1]); s.closest(".campo").classList.toggle("nao", !!s.value && s.value !== MAT[+s.dataset.i][1]); });
    const tudo = certos === MAT.length;
    box.querySelector("#prRes").innerHTML = `<div class="lab-res ${tudo ? "ok" : "nao"}"><p><b>${certos} de ${MAT.length} certos.</b> ${tudo ? "Todos classificados." : "Os errados estão marcados. Pistas: conduz no sólido → metálica; conduz só fundido ou em água → iônica; fusão baixíssima → moléculas; duríssimo e com fusão altíssima, sem conduzir → rede covalente."}</p></div>
      ${tudo ? `<div class="tabela-rol"><table class="tabela"><caption>Propriedades e tipo de ligação</caption><thead><tr><th scope="col">Material</th><th scope="col">Ligação</th><th scope="col">Fusão</th><th scope="col">Conduz sólido</th><th scope="col">Conduz fundido ou em água</th><th scope="col">Dissolve em água</th><th scope="col">Mecânica</th></tr></thead>
      <tbody>${MAT.map(([n, t, f, s, l, a, m]) => `<tr><th scope="row">${esc(n)}</th><td>${TIPOS[t]}</td><td>${esc(f)}</td><td>${s}</td><td>${esc(l)}</td><td>${esc(a)}</td><td>${esc(m)}</td></tr>`).join("")}</tbody></table></div>
      <p class="mini">A água pura e o CO₂ “não conduzem” porque são moleculares; a água da torneira conduz um pouco por causa dos sais dissolvidos.</p>` : ""}`;
    if (tudo) fim("propriedades");
  };
}
