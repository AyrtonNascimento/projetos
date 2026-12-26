/* SeparaLab 360° · Propriedades físicas aplicadas à separação (seção 41), com simuladores */
import { $, $$, esc, t, fmt, embaralhar, pontuar, registrar, aviso, questao } from "./util.js?v=20261226r";
import { PROPRIEDADES, METODOS } from "./metodos.js?v=20261226r";
import { SUBST, tEbulicao, pVapor, solubilidade } from "./materiais.js?v=20261226r";
import { classificar, stokes, tempo } from "./motor.js?v=20261226r";
import { temCena } from "./cenasids.js?v=20261226r";
const cena3D = async (...a) => (await import("./processo3d.js?v=20261226r")).cena3D(...a);

const DEF = {
  densidade: ["Massa por unidade de volume (d = m/V). Um sólido insolúvel flutua num líquido mais denso que ele e afunda num menos denso.", "Água 1,00 g/mL; óleo 0,92; etanol 0,79; areia 2,65; ferro 7,87; ouro 19,3 g/cm³."],
  massa: ["Quantidade de matéria de cada partícula. Na ventilação, a corrente de ar arrasta as partículas de menor massa (e maior área).", "Casca de arroz (leve) × grão (pesado)."],
  volume: ["Espaço ocupado. Junto com a massa, define a densidade.", "1 mL = 1 cm³."],
  tamanho: ["Dimensão das partículas: separa por peneiras, filtros e membranas, e influi na velocidade de sedimentação.", "Brita 10–30 mm; areia 0,06–2 mm; argila < 0,002 mm; íons ~0,0000002 mm."],
  forma: ["Formato e aspecto visual: permite a catação.", "Grão de feijão × pedrinha."],
  solubilidade: ["Quantidade máxima de soluto que se dissolve em 100 g de solvente a uma temperatura. Base da dissolução fracionada, da cristalização e da extração.", "NaCl 36 g/100 g de água (20 °C); KNO₃ 32 g (20 °C) e 169 g (80 °C)."],
  miscibilidade: ["Capacidade de dois líquidos formarem uma só fase. Semelhante dissolve semelhante: polar com polar, apolar com apolar.", "Água + etanol: miscíveis. Água + óleo: imiscíveis."],
  volatilidade: ["Facilidade de passar a vapor. Quanto maior a pressão de vapor a uma temperatura, mais volátil.", "Acetona > etanol > água, a 25 °C."],
  tfusao: ["Temperatura em que o sólido passa a líquido (a 1 atm). Base da fusão fracionada.", "Gelo 0 °C; enxofre 115 °C; NaCl 801 °C; ferro 1538 °C."],
  tebulicao: ["Temperatura em que a pressão de vapor do líquido iguala a pressão externa. Muda com a altitude. Base das destilações e da liquefação fracionada.", "Água 100 °C ao nível do mar; ~88 °C em La Paz (≈ 0,65 atm)."],
  magnetismo: ["Atração por um ímã. Ferro, níquel, cobalto e magnetita são ferromagnéticos; alumínio, cobre e ouro, não.", "Limalha de ferro × areia."],
  viscosidade: ["Resistência ao escoamento. Líquidos viscosos atrasam a sedimentação e a filtração.", "Água 1 mPa·s; óleo de soja ~50 mPa·s; mel ~5000 mPa·s (25 °C)."],
  pvapor: ["Pressão exercida pelo vapor em equilíbrio com o líquido. Determina a temperatura de ebulição e o enriquecimento na destilação fracionada.", "Água 23,8 mmHg a 25 °C; 760 mmHg a 100 °C."],
  afinidade: ["Tendência de um componente de interagir com uma fase (estacionária ou móvel). Base das cromatografias.", "Um corante polar fica mais preso ao papel."],
  adsorcao: ["Retenção de partículas na superfície de um sólido poroso.", "Carvão ativado: ~1000 m² por grama."],
  polaridade: ["Distribuição desigual de cargas na molécula. Define solubilidade, miscibilidade e afinidade nas cromatografias.", "Água: polar. Hexano: apolar."],
  superficie: ["Propriedades da superfície (molhabilidade, hidrofobicidade). Base da flotação por espuma.", "Minério com coletor: hidrofóbico, adere à bolha."],
  permeabilidade: ["Capacidade de um meio (filtro, membrana) deixar passar certas partículas.", "Papel de filtro: deixa passar a água e o sal dissolvido; osmose reversa: só a água."],
  carga: ["Carga elétrica das partículas. Base da eletroforese e da troca iônica.", "DNA tem carga negativa e migra para o polo positivo."]
};
const SIM = { densidade: simDens, solubilidade: simSol, tebulicao: simTeb, tfusao: simTf, magnetismo: simMag, tamanho: simTam, miscibilidade: simMisc, volatilidade: simVol, pvapor: simVol, viscosidade: simStokes };

/* ---------- simuladores ---------- */
function simDens(c){
  const sol = ["serragem", "plastico_pp", "feijao", "plastico_pet", "areia", "aluminio", "ferro", "ouro"], liq = [["agua", "Água", 1.00], ["oleo", "Óleo de soja", 0.92], ["etanol", "Etanol", 0.789], ["salmoura", "Salmoura saturada", 1.20]];
  c.innerHTML = `<div class="cond"><label class="campo">Sólido<select id="dS">${sol.map(s => `<option value="${s}">${SUBST[s].nome}</option>`).join("")}</select></label>
    <label class="campo">Líquido<select id="dL">${liq.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label></div><div id="dR" aria-live="polite"></div>
    <h4>Calcule</h4><div id="dC"></div>`;
  const r = () => { const s = SUBST[$("#dS", c).value], l = liq.find(x => x[0] === $("#dL", c).value), ds = s.rho.s, fl = ds < l[2];
    $("#dR", c).innerHTML = `<p>${esc(s.nome)}: <b>${fmt(ds, 2)} g/cm³</b> · ${l[1]}: <b>${fmt(l[2], 2)} g/mL</b> → <b>${fl ? "🛟 flutua" : "⬇️ afunda"}</b></p><div style="height:90px;background:linear-gradient(#0000 25%,#5aa9e633 25%);border:2px solid #7fb3cf;border-top:0;border-radius:0 0 10px 10px;position:relative;max-width:240px"><span style="position:absolute;left:45%;top:${fl ? 12 : 62}px;font-size:22px">${fl ? "🟫" : "⬛"}</span></div>`; };
  $("#dS", c).onchange = $("#dL", c).onchange = r; r();
  const m = 10 + Math.round(Math.random() * 40), V = 5 + Math.round(Math.random() * 15), cert = m / V;
  c.querySelector("#dC").innerHTML = `<p>Um objeto tem massa ${m} g e volume ${V} cm³. Qual é a densidade (g/cm³)?</p><div class="linha"><input type="number" step="0.01" id="dIn" inputmode="decimal"><button type="button" class="bt pri" id="dOk">Conferir</button></div><div id="dFb"></div>`;
  $("#dOk", c).onclick = () => { const v = parseFloat(String($("#dIn", c).value).replace(",", ".")), ok = Math.abs(v - cert) < 0.02; registrar("propriedades", ok, "pratica", "densidade");
    aviso($("#dFb", c), ok ? "ok" : "erro", `${ok ? "✅" : "❌"} d = ${m} ÷ ${V} = ${fmt(cert, 2)} g/cm³. Na água, ele ${cert < 1 ? "flutua" : "afunda"}.`); };
}
function simSol(c){
  const ss = ["nacl", "sacarose", "kno3", "cuso4"];
  c.innerHTML = `<div class="cond"><label class="campo">Soluto<select id="sS">${ss.map(s => `<option value="${s}">${SUBST[s].nome}</option>`).join("")}</select></label>
    <label class="campo">Massa adicionada a 100 g de água (g)<input type="number" id="sM" value="40" min="0" max="500"></label><label class="campo">Temperatura: <b id="sTv"></b><input type="range" id="sT" min="0" max="100" value="20"></label></div>
    <canvas id="sCv" width="440" height="220" style="width:100%;max-width:440px" role="img"></canvas><div id="sR" aria-live="polite"></div>`;
  const r = () => { const id = $("#sS", c).value, T = +$("#sT", c).value, m = +$("#sM", c).value || 0, S = solubilidade(id, T); $("#sTv", c).textContent = T + " °C";
    const cv = $("#sCv", c), g = cv.getContext("2d"), W = cv.width, H = cv.height, max = Math.max(...[0, 20, 40, 60, 80, 100].map(x => solubilidade(id, x)), m) * 1.1;
    const X = x => 40 + (W - 50) * x / 100, Y = y => H - 22 - (H - 32) * y / max;
    g.clearRect(0, 0, W, H); g.strokeStyle = "#7d93a3"; g.fillStyle = "#7d93a3"; g.font = "11px system-ui"; g.beginPath(); g.moveTo(40, 6); g.lineTo(40, H - 22); g.lineTo(W - 8, H - 22); g.stroke();
    [0, 25, 50, 75, 100].forEach(x => g.fillText(x + " °C", X(x) - 10, H - 6)); g.fillText(fmt(max, 0) + " g", 2, 14);
    g.strokeStyle = "#12a37a"; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 100; x += 2) { const y = Y(solubilidade(id, x)); x ? g.lineTo(X(x), y) : g.moveTo(X(x), y); } g.stroke();
    g.fillStyle = m > S ? "#e0533d" : "#1c8fd6"; g.beginPath(); g.arc(X(T), Y(m), 6, 0, 7); g.fill();
    cv.setAttribute("aria-label", `Curva de solubilidade de ${SUBST[id].nome}; a ${T} °C dissolvem ${fmt(S, 1)} g`);
    $("#sR", c).innerHTML = `<p>A ${T} °C dissolvem no máximo <b>${fmt(S, 1)} g</b> em 100 g de água. ${m <= S ? `Os ${m} g dissolvem totalmente: <b>solução ${m === S ? "saturada" : "insaturada"}</b> (1 fase).` : `Dissolvem ${fmt(S, 1)} g e sobram <b>${fmt(m - S, 1)} g</b> no fundo: solução saturada com corpo de fundo (2 fases).`}</p>`; };
  ["#sS", "#sT", "#sM"].forEach(s => $(s, c).oninput = r); r();
}
function simTeb(c){
  const ls = ["agua", "etanol", "acetona", "hexano"], lugares = [[1, "nível do mar (Maceió, Santos)"], [0.92, "~700 m (São Paulo)"], [0.83, "~1.600 m (Brasília é 1.170 m: ≈ 0,87)"], [0.65, "~3.600 m (La Paz)"], [0.33, "Everest (~8.800 m)"], [2, "panela de pressão (~2 atm)"]];
  c.innerHTML = `<div class="cond"><label class="campo">Líquido<select id="tL">${ls.map(s => `<option value="${s}">${SUBST[s].nome}</option>`).join("")}</select></label>
    <label class="campo">Pressão externa<select id="tP">${lugares.map(([p, n]) => `<option value="${p}">${String(p).replace(".", ",")} atm · ${n}</option>`).join("")}</select></label></div><div id="tR" aria-live="polite"></div>
    <p class="dica">Cálculo pela equação de Antoine (dados tabelados).</p>`;
  const r = () => { const id = $("#tL", c).value, P = +$("#tP", c).value, Te = tEbulicao(id, P);
    $("#tR", c).innerHTML = `<p class="lead">${esc(SUBST[id].nome)} ferve a <b>${fmt(Te, 1)} °C</b> a ${String(P).replace(".", ",")} atm.</p><p>${P < 1 ? "Com menos pressão, a ebulição começa mais cedo: é o princípio da destilação a vácuo." : P > 1 ? "Com mais pressão, ferve mais tarde: a panela de pressão cozinha a ~120 °C." : "Valor de referência ao nível do mar."}</p>`; };
  $("#tL", c).onchange = $("#tP", c).onchange = r; r();
}
function simTf(c){
  const ss = ["agua", "etanol", "oleo", "enxofre", "naftaleno", "nacl", "aluminio", "ferro", "ouro", "iodo"].filter(s => SUBST[s] && SUBST[s].tf !== undefined);
  c.innerHTML = `<label class="campo">Temperatura: <b id="fTv"></b><input type="range" id="fT" min="-120" max="1600" value="25" step="5"></label><div class="tabela"><table><thead><tr><th>Substância</th><th>TF (°C)</th><th>TE (°C)</th><th>Estado</th></tr></thead><tbody id="fB"></tbody></table></div>`;
  const r = () => { const T = +$("#fT", c).value; $("#fTv", c).textContent = T + " °C";
    $("#fB", c).innerHTML = ss.map(s => { const x = SUBST[s], e = T < x.tf ? "sólido" : (x.te !== null && x.te !== undefined && T >= x.te) ? "gasoso" : "líquido"; return `<tr><td>${esc(x.nome)}</td><td>${fmt(x.tf, 1)}</td><td>${x.te === null || x.te === undefined ? "—" : fmt(x.te, 1)}</td><td>${e}</td></tr>`; }).join(""); };
  $("#fT", c).oninput = r; r();
}
function simMag(c){
  const ms = [["Limalha de ferro", true], ["Prego de aço", true], ["Moeda de níquel", true], ["Magnetita (Fe₃O₄)", true], ["Lata de alumínio", false], ["Fio de cobre", false], ["Anel de ouro", false], ["Areia", false], ["Enxofre", false], ["Sal", false]];
  c.innerHTML = `<p>Toque no material para aproximar o ímã:</p><div class="chips">${ms.map(([n], i) => `<button type="button" class="chip" data-m="${i}">${n}</button>`).join("")}</div><div id="mR" aria-live="polite"></div>`;
  $$("[data-m]", c).forEach(b => b.onclick = () => { const [n, a] = ms[+b.dataset.m]; aviso($("#mR", c), a ? "ok" : "info", `🧲 ${esc(n)}: ${a ? "<b>atraído</b> (ferromagnético)" : "<b>não é atraído</b>"}.${n.includes("alumínio") ? " Nem todo metal é atraído pelo ímã!" : ""}`); });
}
function simTam(c){
  const gs = [["Pedras (brita)", 15], ["Grãos de feijão", 8], ["Areia grossa", 1], ["Sal grosso", 0.6], ["Areia fina", 0.15], ["Argila", 0.001]];
  c.innerHTML = `<label class="campo">Abertura da malha: <b id="pTv"></b><input type="range" id="pT" min="0" max="5" value="2"></label><div id="pR" aria-live="polite"></div>`;
  const mal = [0.075, 0.5, 2, 4.75, 12.5, 25];
  const r = () => { const a = mal[+$("#pT", c).value]; $("#pTv", c).textContent = fmt(a, 3) + " mm";
    $("#pR", c).innerHTML = `<div class="tabela"><table><tbody>${gs.map(([n, d]) => `<tr><td>${n} (~${fmt(d, 3)} mm)</td><td>${d < a ? "⬇️ passa" : "🛑 fica retido"}</td></tr>`).join("")}</tbody></table></div><p class="dica">Peneiras com aberturas padronizadas (ex.: 0,075 mm = peneira nº 200).</p>`; };
  $("#pT", c).oninput = r; r();
}
function simMisc(c){
  const ls = [["agua", "Água"], ["etanol", "Etanol"], ["oleo", "Óleo de soja"], ["hexano", "Hexano"], ["acetona", "Acetona"]];
  c.innerHTML = `<div class="cond"><label class="campo">Líquido A<select id="mA">${ls.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label><label class="campo">Líquido B<select id="mB">${ls.map(([k, n], i) => `<option value="${k}" ${i === 2 ? "selected" : ""}>${n}</option>`).join("")}</select></label></div><div id="mR" aria-live="polite"></div>`;
  const r = () => { const a = $("#mA", c).value, b = $("#mB", c).value; if (a === b) { $("#mR", c).innerHTML = "<p>Escolha dois líquidos diferentes.</p>"; return; }
    const res = classificar({ itens: [{ mat: a, massa: 50 }, { mat: b, massa: 50 }], T: 25 }), n = res.nFases;
    $("#mR", c).innerHTML = `<p class="lead">${n === 1 ? "🟦 Miscíveis: uma fase" : "🟦🟨 Imiscíveis: " + n + " fases"}</p><p>${n === 1 ? "Separação por destilação (pontos de ebulição diferentes)." : "Separação pelo funil de separação (densidades diferentes)."}</p>`; };
  $("#mA", c).onchange = $("#mB", c).onchange = r; r();
}
function simVol(c){
  const ls = ["acetona", "hexano", "etanol", "agua"];
  c.innerHTML = `<label class="campo">Temperatura: <b id="vTv"></b><input type="range" id="vT" min="0" max="100" value="25"></label><div id="vR" aria-live="polite"></div>`;
  const r = () => { const T = +$("#vT", c).value; $("#vTv", c).textContent = T + " °C"; const vs = ls.map(id => [id, pVapor(id, T) * 760]), mx = Math.max(...vs.map(x => x[1]), 760);
    $("#vR", c).innerHTML = vs.map(([id, p]) => `<p>${esc(SUBST[id].nome)}: <b>${fmt(p, 0)} mmHg</b>${p >= 760 ? " (ferve a 1 atm)" : ""}<span class="barra" style="display:block"><span style="width:${Math.min(100, p / mx * 100)}%"></span></span></p>`).join("") + `<p class="dica">Linha de referência: 760 mmHg = 1 atm. Pressões de vapor pela equação de Antoine.</p>`; };
  $("#vT", c).oninput = r; r();
}
function simStokes(c){
  c.innerHTML = `<div class="cond"><label class="campo">Partícula<select id="kP"><option value="2.65">Areia (2,65 g/cm³)</option><option value="2.6">Argila (2,6 g/cm³)</option><option value="1.1">Hemácia (1,10 g/cm³)</option></select></label>
    <label class="campo">Diâmetro<select id="kD"><option value="0.5">0,5 mm</option><option value="0.05">0,05 mm</option><option value="0.002">0,002 mm (argila)</option><option value="0.008">0,008 mm (hemácia)</option></select></label>
    <label class="campo">Líquido<select id="kL"><option value="1|1">Água (1 mPa·s)</option><option value="0.92|50">Óleo (50 mPa·s)</option></select></label>
    <label class="campo">Aceleração<select id="kG"><option value="1">gravidade (1 g)</option><option value="1000">centrífuga (1.000 g)</option><option value="3000">centrífuga (3.000 g)</option></select></label></div><div id="kR" aria-live="polite"></div>`;
  const r = () => { const rp = +$("#kP", c).value * 1000, [rf, mu] = $("#kL", c).value.split("|").map(Number), d = +$("#kD", c).value / 1000, g = +$("#kG", c).value * 9.81;
    const v = stokes(rp, rf * 1000, d / 2, mu / 1000, g), tt = 0.10 / v;
    $("#kR", c).innerHTML = `<p>Velocidade de sedimentação: <b>${v > 0.01 ? fmt(v * 100, 2) + " cm/s" : fmt(v * 1000 * 3600, 2) + " mm/h"}</b>. Para descer 10 cm: <b>${tt < 10 ? fmt(tt, 1) + " s" : tempo(tt)}</b>.</p><p class="dica">Lei de Stokes: v = 2(ρp − ρf)·g·r² / (9μ). Viscosidade maior ou partícula menor → mais lento; a centrífuga multiplica g. Vale para partículas pequenas (escoamento lento); para grãos de 0,5 mm ela superestima a velocidade real.</p>`; };
  ["#kP", "#kD", "#kL", "#kG"].forEach(s => $(s, c).onchange = r); r();
}

const QUIZ = [
  ["Que propriedade a peneiração explora?", "tamanho", "peneiracao"], ["Que propriedade, além da imiscibilidade, permite separar água e óleo no funil?", "densidade", "decantacao-ll"], ["Que propriedade a destilação simples explora?", "tebulicao", "destilacao-simples"],
  ["Que propriedade a separação magnética explora?", "magnetismo", "separacao-magnetica"], ["Que propriedade a cristalização fracionada explora?", "solubilidade", "cristalizacao-fracionada"], ["Que propriedade a cromatografia em papel explora?", "afinidade", "cromatografia-papel"],
  ["Que propriedade a fusão fracionada explora?", "tfusao", "fusao-fracionada"], ["Que propriedade a osmose reversa explora?", "permeabilidade", "osmose-reversa"]
];
export function montar(el, [ini]){
  const ks = Object.keys(DEF);
  let atual = DEF[ini] ? ini : "densidade";
  el.innerHTML = `<h1>📏 Propriedades físicas aplicadas à separação</h1><p class="lead">Cada processo de separação explora uma diferença de propriedade entre os componentes. Escolha uma propriedade.</p>
    <div class="chips" role="group" aria-label="Propriedades" id="prC">${ks.map(k => `<button type="button" class="chip" data-p="${k}">${SIM[k] ? "🧪 " : ""}${PROPRIEDADES[k]}</button>`).join("")}</div>
    <p class="dica">🧪 = tem simulador.</p><section class="painel" id="prP"></section>
    <section class="painel"><h2 style="margin-top:0">🎯 Qual propriedade?</h2><div id="prQ"></div></section>`;
  /* ao lado da explicação, a cena 3D de um processo que explora a propriedade (os principais primeiro) */
  let c3 = null, pedido = 0;
  const pararCena = () => { pedido++; if (c3) { c3.parar(); c3 = null; } };
  const verCena = async id => {
    pararCena(); const n = pedido, box = $("#prCena", el); if (!box) return;
    $$("[data-c]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === id)));
    $("#prAbre", el).innerHTML = `<a class="bt mini" href="#/processo/${id}">Abrir a ficha completa de ${esc(METODOS[id].nome)} →</a>`;
    const r = await cena3D(box, id, { altura: matchMedia("(max-width:700px)").matches ? 300 : 360 });
    if (n !== pedido) { if (r) r.parar(); return; }
    c3 = r;
  };
  const abrir = k => { atual = k; $$("[data-p]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.p === k)));
    pararCena();
    const ordem = { principal: 0, variacao: 1, aplicacao: 2 };
    const ms = Object.values(METODOS).filter(m => m.props.includes(k)), [def, ex] = DEF[k];
    const comCena = ms.filter(m => temCena(m.id)).sort((a, b) => ordem[a.papel] - ordem[b.papel]);
    $("#prP", el).innerHTML = `<div class="pr-dupla"><div><h2 style="margin-top:0">${PROPRIEDADES[k]}</h2><p class="lead">${esc(def)}</p><p class="dica">Valores: ${esc(ex)}</p>
      <p><b>Processos que exploram esta propriedade:</b> ${ms.length ? ms.map(m => `<a href="#/processo/${m.id}">${esc(m.nome)}</a>`).join(" · ") : "—"}</p></div>
      ${comCena.length ? `<div class="pr-cena"><h3 style="margin-top:0">🎬 Veja a propriedade em ação</h3>
        ${comCena.length > 1 ? `<div class="chips" role="group" aria-label="Escolha o processo">${comCena.map(m => `<button type="button" class="chip" data-c="${m.id}">${esc(m.nome)}</button>`).join("")}</div>` : ""}
        <div id="prCena"></div><p id="prAbre"></p></div>` : ""}</div>
      ${SIM[k] ? `<h3>🧪 Simulador</h3><div id="prS"></div>` : ""}`;
    $$("[data-c]", el).forEach(b => b.onclick = () => verCena(b.dataset.c));
    if (comCena.length) verCena(comCena[0].id);
    if (SIM[k]) SIM[k]($("#prS", el)); };
  $("#prC", el).onclick = e => { const b = e.target.closest("[data-p]"); if (b) abrir(b.dataset.p); };
  abrir(atual);
  const qs = embaralhar(QUIZ).slice(0, 6); let i = 0, ac = 0;
  const prox = () => { const box = $("#prQ", el);
    if (i >= qs.length) { aviso(box, "ok", `Você acertou ${ac} de ${qs.length}.`); pontuar("propriedades", ac * 5, qs.length * 5); return; }
    const [q, cert, met] = qs[i], tambem = [...(METODOS[met]?.props || []), "volume", "massa"], ops = embaralhar([cert, ...embaralhar(ks.filter(x => x !== cert && !tambem.includes(x))).slice(0, 3)]);
    questao(box, { q: `${i + 1}/${qs.length}. ${q}`, ops: ops.map(x => PROPRIEDADES[x]), c: ops.indexOf(cert), exp: DEF[cert][0] }, { cat: "propriedades", aoResponder: ok => { ac += ok; setTimeout(() => { i++; prox(); }, 1800); } }); };
  prox();
  return { desmontar: pararCena };
}
