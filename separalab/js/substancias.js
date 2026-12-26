/* SeparaLab 360° · Substâncias puras e misturas (seção 34), com construtor de modelos de partículas */
import { $, $$, esc, t, embaralhar, pontuar, registrar, aviso, botaoOuvir } from "./util.js?v=20261226r";
import { miniaturas, abrirGrande } from "./materia3d.js?v=20261226r";
import { CENAS_SUB } from "./conceitos3d.js?v=20261226r";

const ATOMO = { H: ["#f4f4f4", 7], O: ["#e0533d", 10], N: ["#3d7be0", 10], C: ["#444", 10], Cl: ["#3fbf5a", 11], Na: ["#9b5de5", 12], He: ["#f2c94c", 8], Fe: ["#d9822b", 11] };
/* espécie: [fórmula, nome, átomos com deslocamento (px)] */
const ESP = {
  H2: ["H₂", "gás hidrogênio", [["H", -5, 0], ["H", 5, 0]]], O2: ["O₂", "gás oxigênio", [["O", -7, 0], ["O", 7, 0]]], N2: ["N₂", "gás nitrogênio", [["N", -7, 0], ["N", 7, 0]]],
  O3: ["O₃", "ozônio", [["O", -11, 4], ["O", 0, -4], ["O", 11, 4]]], He: ["He", "hélio", [["He", 0, 0]]], Fe: ["Fe", "ferro", [["Fe", 0, 0]]],
  H2O: ["H₂O", "água", [["O", 0, 0], ["H", -10, 7], ["H", 10, 7]]], CO2: ["CO₂", "gás carbônico", [["O", -15, 0], ["C", 0, 0], ["O", 15, 0]]],
  NH3: ["NH₃", "amônia", [["N", 0, 0], ["H", -10, 7], ["H", 10, 7], ["H", 0, -11]]], CH4: ["CH₄", "metano", [["C", 0, 0], ["H", -10, -8], ["H", 10, -8], ["H", -10, 8], ["H", 10, 8]]],
  HCl: ["HCl", "cloreto de hidrogênio", [["Cl", 3, 0], ["H", -11, 0]]], NaCl: ["NaCl", "cloreto de sódio (par de íons)", [["Na", -9, 0], ["Cl", 10, 0]]]
};
const elementos = id => [...new Set(ESP[id][2].map(a => a[0]))];
const tipoSist = ids => ids.length > 1 ? "mistura" : elementos(ids[0]).length === 1 ? "simples" : "composta";
const NOME_T = { simples: "Substância simples", composta: "Substância composta", mistura: "Mistura" };

function desenharCaixa(cv, cont){
  const c = cv.getContext("2d"), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
  c.strokeStyle = "#7fb3cf"; c.lineWidth = 2; c.strokeRect(4, 4, W - 8, H - 8);
  const ocupado = []; let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  Object.entries(cont).forEach(([id, n]) => { for (let i = 0; i < n; i++) {
    let x, y, tent = 0; do { x = 26 + rnd() * (W - 52); y = 26 + rnd() * (H - 52); tent++; } while (tent < 60 && ocupado.some(([a, b]) => Math.hypot(a - x, b - y) < 34));
    ocupado.push([x, y]); const ang = rnd() * Math.PI * 2, co = Math.cos(ang), si = Math.sin(ang);
    ESP[id][2].forEach(([el, dx, dy]) => { const [cor, r] = ATOMO[el]; c.fillStyle = cor; c.strokeStyle = "#0008"; c.lineWidth = 1; c.beginPath(); c.arc(x + dx * co - dy * si, y + dx * si + dy * co, r, 0, 7); c.fill(); c.stroke(); });
  } });
  const ids = Object.keys(cont).filter(k => cont[k] > 0);
  cv.setAttribute("aria-label", ids.length ? "Modelo de partículas com " + ids.map(k => `${cont[k]} partículas de ${ESP[k][1]} (${ESP[k][0]})`).join(", ") : "Caixa vazia");
}
const TEORIA = [
  ["Substância pura", { fund: "Tem um tipo só de partícula. Tem propriedades fixas: a água pura sempre ferve a 100 °C (ao nível do mar).", medio: "Composição química definida e constante (uma única espécie química). Propriedades características fixas: TF, TE e densidade. Na mudança de estado, a temperatura fica constante (patamar).", superior: "Fase de composição fixa; pela regra das fases, a transição líquido-vapor a P fixa tem F = 0 (temperatura invariante)." }],
  ["Substância simples", { medio: "Formada por um único elemento químico: H₂, O₂, O₃, N₂, He, Fe. O₂ e O₃ são formas alotrópicas do oxigênio." }],
  ["Substância composta", { medio: "Formada por dois ou mais elementos combinados em proporção fixa: H₂O, CO₂, NaCl, CH₄. Só se decompõe por transformação química." }],
  ["Mistura", { fund: "Tem dois ou mais tipos de partícula juntos, sem reagir.", medio: "Duas ou mais substâncias, com composição variável. As propriedades variam com a proporção; na mudança de estado a temperatura geralmente varia (faixa), exceto em eutéticas e azeotrópicas." }],
  ["Homogênea × heterogênea", { medio: "Homogênea: uma fase (soluções: água + sal; ar seco; latão). Heterogênea: duas ou mais fases (água + óleo; granito). Nem toda heterogeneidade é visível: leite e sangue são heterogêneos ao microscópio." }],
  ["Misturas sólidas, líquidas e gasosas", { medio: "Sólidas: ligas (latão = solução sólida, homogênea; solda Sn-Pb = heterogênea ao microscópio), granito. Líquidas: água + álcool, água + óleo. Gasosas: o ar seco é sempre homogêneo, pois gases sempre se misturam." }],
  ["Solução, coloide e suspensão", { medio: "Classificadas pelo tamanho das partículas dispersas: solução < 1 nm (não sedimenta, não é filtrada, atravessa a luz); coloide 1 a 1000 nm (não sedimenta sozinho, espalha a luz: efeito Tyndall; ex.: leite, gelatina, neblina); suspensão > 1000 nm (sedimenta e é filtrada: água + areia)." }],
  ["Mistura eutética", { medio: "Funde a uma temperatura constante, como se fosse pura, mas ferve numa faixa. Ex.: solda Sn-Pb 63/37 (funde a 183 °C).", superior: "Ponto eutético: invariante no diagrama sólido-líquido binário (F = 0 a P fixa), com dois sólidos e um líquido em equilíbrio." }],
  ["Mistura azeotrópica", { medio: "Ferve a uma temperatura constante, como se fosse pura, mas funde numa faixa. Ex.: álcool 95,6% + água 4,4% (ferve a 78,15 °C). Não se separa por destilação comum.", superior: "Azeótropo de mínimo (desvio positivo da lei de Raoult): x = y no ponto azeotrópico." }],
  ["Elementos ≠ substâncias", { medio: "A quantidade de elementos não é a quantidade de substâncias. Ex.: H₂O + H₂O₂ têm 2 elementos (H e O) e 2 substâncias; O₂ + O₃ têm 1 elemento e 2 substâncias (mistura!)." }]
];
/* desafios de classificação */
const DESAFIOS = [{ H2O: 8 }, { O2: 6 }, { O2: 5, O3: 4 }, { H2O: 6, NaCl: 3 }, { N2: 7, O2: 3 }, { CO2: 7 }, { He: 9 }, { CH4: 4, H2O: 4 }, { Fe: 10 }, { NH3: 6 }, { H2: 5, O2: 4 }];

export function montar(el){
  let cont = {};
  el.innerHTML = `<h1>⚛️ Substâncias puras e misturas</h1>
  <div class="grade" id="sbT"></div>
  <section class="painel"><h2 style="margin-top:0">🧱 Construtor de modelos de partículas</h2>
    <p class="dica">Adicione partículas à caixa, depois classifique o sistema que você montou. Cada cor é um elemento: ${Object.entries(ATOMO).map(([e, [c]]) => `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${c};border:1px solid #0006"></span> ${e}`).join(" · ")}</p>
    <div class="duas"><div><canvas id="sbCv" width="420" height="280" style="width:100%;max-width:420px;background:#0e2230;border-radius:12px" role="img"></canvas>
      <p id="sbConta" class="dica" aria-live="polite"></p><div class="linha"><button type="button" class="bt mini" id="sbLimpa">🗑️ Esvaziar</button></div></div>
      <div><div class="chips" id="sbEsp" role="group" aria-label="Adicionar partículas"></div>
      <details><summary>Montar uma molécula nova</summary><p class="dica">Escolha quantos átomos de cada elemento. O construtor não verifica se a molécula existe: prefira fórmulas reais.</p>
        <div class="cond">${["H", "O", "N", "C", "Cl"].map(e => `<label class="campo">${e}<input type="number" min="0" max="4" value="0" data-at="${e}"></label>`).join("")}</div><button type="button" class="bt mini" id="sbNova">Criar e adicionar</button></details>
      <div id="sbClass"></div></div></div></section>
  <section class="painel"><h2 style="margin-top:0">🎯 Classifique o modelo</h2><div class="duas"><canvas id="sbCv2" width="360" height="220" style="width:100%;max-width:360px;background:#0e2230;border-radius:12px" role="img"></canvas><div id="sbQ"></div></div></section>`;
  $("#sbT", el).innerHTML = TEORIA.map(([n, d]) => `<div class="cartao cartao-3d"><span class="emoji" aria-hidden="true" data-m3d="${esc(n)}">⚗️</span><b>${n}</b><span>${esc(t(d))}</span><span class="linha">${botaoOuvir(n + ". " + t(d))}<button type="button" class="bt mini" data-g3d="${esc(n)}">🔍 Girar em 3D · RA · RV</button></span></div>`).join("");
  { const abre = n => { const c = TEORIA.find(k => k[0] === n); abrirGrande(n, n, t(c[1]), CENAS_SUB); };
    miniaturas($$("[data-m3d]", $("#sbT", el)).map(x => ({ nome: x.dataset.m3d, el: x })), { mapa: CENAS_SUB }).then(r => { if (!r) $$("[data-g3d]", el).forEach(b => b.hidden = true); else r.lista.forEach(x => { x.cv.style.cursor = "zoom-in"; x.cv.onclick = () => abre(x.nome); }); });
    $$("[data-g3d]", $("#sbT", el)).forEach(b => b.onclick = () => abre(b.dataset.g3d)); }
  const chips = () => $("#sbEsp", el).innerHTML = Object.entries(ESP).map(([id, [f, n]]) => `<button type="button" class="chip" data-e="${id}" title="${esc(n)}">+ ${f}</button>`).join("");
  const atualizar = () => {
    const ids = Object.keys(cont).filter(k => cont[k] > 0); desenharCaixa($("#sbCv", el), cont);
    $("#sbConta", el).textContent = ids.length ? ids.map(k => `${cont[k]} × ${ESP[k][0]}`).join(" + ") : "Caixa vazia: adicione partículas.";
    const box = $("#sbClass", el);
    if (!ids.length) { box.innerHTML = ""; return; }
    const els = [...new Set(ids.flatMap(elementos))];
    box.innerHTML = `<fieldset class="questao"><legend>Como se classifica este sistema?</legend><div class="ops">${Object.entries(NOME_T).map(([k, n]) => `<button type="button" class="op" data-t="${k}">${n}</button>`).join("")}</div>
      <div class="cond"><label class="campo">Nº de substâncias<input type="number" min="0" id="sbNs"></label><label class="campo">Nº de elementos<input type="number" min="0" id="sbNe"></label></div>
      <button type="button" class="bt pri" id="sbOk">Conferir</button><div class="fb" aria-live="polite"></div></fieldset>`;
    let esc_ = null; $$("[data-t]", box).forEach(b => b.onclick = () => { esc_ = b.dataset.t; $$("[data-t]", box).forEach(x => { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", String(x === b)); }); });
    $("#sbOk", box).onclick = () => { const cert = tipoSist(ids), okT = esc_ === cert, okS = +$("#sbNs", box).value === ids.length, okE = +$("#sbNe", box).value === els.length, ok = okT && okS && okE;
      registrar("substancias", ok, "pratica", "construtor");
      aviso($(".fb", box), ok ? "ok" : "erro", `${ok ? "✅ Tudo certo." : "❌ Confira:"} ${NOME_T[cert]} · ${ids.length} substância(s): ${ids.map(k => ESP[k][0] + " (" + ESP[k][1] + ")").join(", ")} · ${els.length} elemento(s): ${els.join(", ")}.${els.length !== ids.length ? " Repare: o número de elementos é diferente do número de substâncias." : ""}`); };
  };
  $("#sbEsp", el).onclick = e => { const b = e.target.closest("[data-e]"); if (!b) return; const tot = Object.values(cont).reduce((a, x) => a + x, 0); if (tot >= 24) { aviso($("#sbClass", el), "info", "A caixa comporta até 24 partículas."); return; } cont[b.dataset.e] = (cont[b.dataset.e] || 0) + 1; atualizar(); };
  $("#sbLimpa", el).onclick = () => { cont = {}; atualizar(); };
  $("#sbNova", el).onclick = () => { const at = $$("[data-at]", el).map(i => [i.dataset.at, Math.max(0, Math.min(4, +i.value || 0))]).filter(([, n]) => n > 0); if (!at.length) return;
    const sub = n => n > 1 ? String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) : "", f = at.map(([e, n]) => e + sub(n)).join(""), id = "x" + at.map(([e, n]) => e + n).join("");
    const lista = at.flatMap(([e, n]) => Array(n).fill(e)), R = lista.length > 1 ? 11 : 0;
    ESP[id] = [f, "molécula montada por você", lista.map((e, i) => [e, Math.round(R * Math.cos(i * 2 * Math.PI / lista.length)), Math.round(R * Math.sin(i * 2 * Math.PI / lista.length))])];
    chips(); cont[id] = (cont[id] || 0) + 1; atualizar(); };
  chips(); atualizar();
  // desafios
  const ds = embaralhar(DESAFIOS).slice(0, 8); let k = 0, ac = 0;
  const prox = () => { const box = $("#sbQ", el);
    if (k >= ds.length) { aviso(box, "ok", `Você acertou ${ac} de ${ds.length}. <button type="button" class="bt mini" id="sbDe">De novo</button>`); pontuar("substancias", ac * 4, ds.length * 4); $("#sbDe", el).onclick = () => { k = 0; ac = 0; prox(); }; return; }
    const d = ds[k], ids = Object.keys(d), cert = tipoSist(ids); desenharCaixa($("#sbCv2", el), d);
    box.innerHTML = `<p><b>${k + 1}/${ds.length}.</b> O modelo ao lado representa:</p><div class="ops">${Object.entries(NOME_T).map(([kk, n]) => `<button type="button" class="op" data-r="${kk}">${n}</button>`).join("")}</div><div class="fb" aria-live="polite"></div>`;
    $$("[data-r]", box).forEach(b => b.onclick = () => { const ok = b.dataset.r === cert; ac += ok; registrar("substancias", ok, "pratica", "modelo"); $$("[data-r]", box).forEach(x => { x.disabled = true; if (x.dataset.r === cert) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); });
      aviso($(".fb", box), ok ? "ok" : "erro", `${NOME_T[cert]}: ${ids.map(x => ESP[x][0]).join(" + ")}. <button type="button" class="bt mini" id="sbPx">Próximo</button>`); $("#sbPx", el).onclick = () => { k++; prox(); }; }); };
  prox();
}
