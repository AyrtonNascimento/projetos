/* SeparaLab 360° · Laboratórios temáticos (seção 45). Valores numéricos são didáticos e aproximados; cada laboratório diz o que foi simplificado. */
import { $, $$, esc, fmt, embaralhar, pontuar, registrar, aviso, questao, ordenar, reduzMov, ler } from "./util.js?v=20261225w";

export const LABS = [
  ["sangue", "🩸", "Sangue e centrifugação", "Plasma, camada leucocitária e hemácias.", "risco biológico"],
  ["refinaria", "🛢️", "Refinaria de petróleo", "Torre de destilação fracionada e suas frações.", "inflamável e altas temperaturas"],
  ["cachaca", "🍶", "Alambique (cachaça)", "Destilação no contexto agroindustrial e histórico.", "vapor de etanol inflamável; produção exige registro"],
  ["ar", "🌬️", "Separação do ar", "Compressão, resfriamento, liquefação e destilação criogênica.", "temperaturas criogênicas e alta pressão"],
  ["salina", "🧂", "Salina virtual", "Evaporação, concentração e cristalização do sal.", false],
  ["mineral", "⛏️", "Beneficiamento mineral", "Levigação, ímã, peneiras e flotação por espuma.", false],
  ["cromatografia", "🌈", "Cromatografia", "Fase móvel, fase estacionária e fator de retenção (Rf).", false],
  ["eta", "🚰", "Estação de tratamento de água", "Etapas físicas e químicas até a água potável.", false],
  ["agro", "🌾", "Agroindústria", "Separação de grãos, alimentos, resíduos e extratos.", false]
];
const titulo = id => LABS.find(l => l[0] === id);
const cab = id => { const l = titulo(id); return `<p><a href="#/laboratorios">← Laboratórios</a></p><h2>${l[1]} ${esc(l[2])}</h2>${l[4] ? `<p class="etiqueta virtual">só virtual: ${esc(l[4])}</p>` : ""}`; };
const fecha = (el, id, q) => { const box = document.createElement("div"); el.appendChild(box);
  questao(box, q, { cat: q.cat || "resultados", ref: "lab:" + id, aoResponder: ok => { const a = pontuar("lab:" + id, ok ? 100 : 40, 100); box.insertAdjacentHTML("beforeend", `<p class="nota">Laboratório: ${a.p}/100 (melhor resultado).</p>`); } }); };

/* ---------- 1. sangue ---------- */
function sangue(el){
  el.innerHTML = cab("sangue") + `<p>O sangue com anticoagulante é uma mistura heterogênea: células suspensas no plasma. A centrífuga acelera a sedimentação, e as células mais densas vão para o fundo.</p>
    <div class="duas"><svg id="tb" viewBox="0 0 120 260" width="140" height="300" role="img" aria-label="Tubo de ensaio na centrífuga"></svg>
    <div><label class="campo">Rotação: <b id="rpmV"></b> rpm<input type="range" id="rpm" min="0" max="4000" step="250" value="3000"></label>
    <label class="campo">Tempo: <b id="tV"></b> min<input type="range" id="tm" min="0" max="15" step="1" value="0"></label>
    <p id="tbTx" aria-live="polite"></p><p class="nota">Simplificação: separação proporcional a rotação × tempo; hematócrito de 44% (faixa normal aprox. 36–50%). Valores de referência variam com idade e sexo.</p></div></div><div id="q"></div>`;
  const svg = $("#tb", el), up = () => {
    const rpm = +$("#rpm", el).value, t = +$("#tm", el).value, g = Math.min(1, (rpm / 3000) ** 2 * t / 10);
    $("#rpmV", el).textContent = rpm; $("#tV", el).textContent = t;
    const H = 200, y0 = 40, hem = 0.44 * H, leu = 0.01 * H * 2;
    const fundoH = hem * g + (1 - g) * H, misto = H - fundoH;
    svg.innerHTML = `<path d="M30 30 V230 a30 30 0 0 0 60 0 V30" fill="#fff" stroke="#999" stroke-width="3"/>
      <rect x="32" y="${y0}" width="56" height="${H}" fill="#e9c86a"/>
      <rect x="32" y="${y0 + H - fundoH}" width="56" height="${fundoH}" fill="#9b1c1c" opacity="${0.55 + 0.45 * g}"/>
      ${g > 0.6 ? `<rect x="32" y="${y0 + H - hem - leu}" width="56" height="${leu}" fill="#f4f0e6"/>` : ""}
      <text x="60" y="22" text-anchor="middle" font-size="12" fill="currentColor">${g > 0.95 ? "separado" : g > 0 ? "separando…" : "misturado"}</text>`;
    $("#tbTx", el).textContent = g >= 0.95 ? "Três camadas: plasma amarelado (≈55%), camada leucocitária fina com leucócitos e plaquetas (<1%) e hemácias no fundo (≈44%)." : g > 0 ? "As hemácias estão sedimentando; aumente o tempo ou a rotação." : "Sem centrifugar, as células ficam suspensas e o sangue parece uniforme.";
  };
  $("#rpm", el).oninput = $("#tm", el).oninput = up; up();
  fecha(el, "sangue", { q: "Por que o soro ou o plasma é separado por centrifugação, e não por filtração em papel?", ops: ["As células são pequenas e frágeis; a centrífuga separa pela densidade sem rompê-las", "Porque o sangue é homogêneo", "Porque o plasma é magnético", "Porque a filtração é proibida"], c: 0, exp: "As hemácias (~7 µm) atravessariam ou entupiriam o papel e poderiam se romper (hemólise). Amostra de sangue é risco biológico: só em laboratório clínico, com EPI." });
}

/* ---------- 2. refinaria ---------- */
const FRAC = [ // [nome, faixa °C, carbonos, uso, cor]
  ["Gases (GLP)", "abaixo de 30", "C1–C4", "gás de cozinha, petroquímica", "#cfe8ff"], ["Gasolina e nafta", "30–180", "C5–C10", "combustível de automóveis, matéria-prima de plásticos", "#ffe9a8"],
  ["Querosene", "180–250", "C10–C16", "combustível de aviação", "#ffd27a"], ["Diesel (gasóleo)", "250–350", "C14–C20", "caminhões, ônibus, máquinas agrícolas", "#f3a95b"],
  ["Lubrificantes e parafinas", "350–400 (sob vácuo)", "C20–C40", "óleos lubrificantes, velas", "#c9783a"], ["Resíduo (asfalto)", "acima de 400", "acima de C40", "asfalto, piche, coque", "#4b3320"]
];
function refinaria(el){
  el.innerHTML = cab("refinaria") + `<p>O petróleo (sem água e sal, já retirados por decantação e dessalgação) é aquecido a cerca de 400 °C. O vapor sobe pela torre e esfria: cada fração condensa no prato em que a temperatura fica abaixo da sua faixa de ebulição.</p>
    <div class="duas"><svg id="tr" viewBox="0 0 220 340" width="100%" style="max-width:320px" role="img" aria-label="Torre de destilação fracionada"></svg>
    <div><div id="frInfo" class="painel" aria-live="polite"><p>Toque em um prato da torre (ou use os botões) para ver a fração.</p></div>
    <div class="chips">${FRAC.map((f, i) => `<button type="button" class="chip" data-i="${i}">${esc(f[0])}</button>`).join("")}</div>
    <p class="nota">As frações são misturas de muitos hidrocarbonetos, com faixas de ebulição, e não substâncias puras. Faixas aproximadas; variam com o petróleo e a refinaria. A modelagem 3D da torre ainda não foi feita; o esquema é 2D.</p></div></div><div id="q"></div>`;
  const svg = $("#tr", el);
  svg.innerHTML = `<defs><linearGradient id="gT" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c0392b"/><stop offset="1" stop-color="#2e86de"/></linearGradient></defs>
    <rect x="70" y="20" width="80" height="290" rx="14" fill="url(#gT)" opacity=".35" stroke="#888" stroke-width="2"/>
    ${FRAC.map((f, i) => { const y = 40 + i * 46; return `<g class="prato" data-i="${i}" tabindex="0" role="button" aria-label="${esc(f[0])}, ${esc(f[1])} graus" style="cursor:pointer"><line x1="70" y1="${y + 20}" x2="150" y2="${y + 20}" stroke="#666" stroke-width="2"/><line x1="150" y1="${y + 12}" x2="205" y2="${y + 12}" stroke="${f[4]}" stroke-width="7"/><text x="64" y="${y + 16}" text-anchor="end" font-size="10" fill="currentColor">${f[1].split(" ")[0]}</text></g>`; }).join("")}
    <path d="M10 320 H70" stroke="#c0392b" stroke-width="6"/><text x="12" y="314" font-size="10" fill="currentColor">vapor a ~400 °C</text>
    ${reduzMov() ? "" : `<circle r="4" fill="#fff" opacity=".8"><animateMotion dur="4s" repeatCount="indefinite" path="M110 300 V30"/></circle><circle r="3" fill="#fff" opacity=".6"><animateMotion dur="5s" begin="1.5s" repeatCount="indefinite" path="M95 300 V60"/></circle>`}`;
  const info = i => { const f = FRAC[i]; $("#frInfo", el).innerHTML = `<h3 style="margin-top:0">${esc(f[0])}</h3><p>Faixa de ebulição: <b>${esc(f[1])} °C</b><br>Cadeias: ${esc(f[2])}<br>Usos: ${esc(f[3])}</p>`; ler(`${f[0]}: faixa de ${f[1]} graus; ${f[3]}`); };
  $$(".prato", svg).forEach(g => { g.onclick = () => info(+g.dataset.i); g.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); info(+g.dataset.i); } }; });
  $$(".chips .chip", el).forEach(b => b.onclick = () => info(+b.dataset.i));
  fecha(el, "refinaria", { q: "Onde a gasolina é recolhida na torre?", ops: ["Perto do topo, onde a temperatura é mais baixa, porque tem faixa de ebulição baixa", "No fundo, porque é mais pesada", "No meio, porque é pura", "Não é recolhida: sai como gás"], c: 0, exp: "Quanto menor a faixa de ebulição, mais alto a fração sobe antes de condensar. O fundo fica com o resíduo." });
}

/* ---------- 3. cachaça ---------- */
function cachaca(el){
  el.innerHTML = cab("cachaca") + `<p>A cachaça é obtida pela destilação do caldo de cana fermentado (o "vinho", com cerca de 8–10% de etanol). No alambique de cobre, o vinho é aquecido, o vapor rico em etanol sobe pelo capelo e pela alonga e condensa na serpentina. O destilado é dividido em frações.</p>
    <label class="campo">Andamento da destilação: <b id="avV"></b>% do volume destilado<input type="range" id="av" min="0" max="100" value="0"></label>
    <div id="caTx" class="painel" aria-live="polite"></div>
    <p class="nota">Valores aproximados e didáticos. Esta página tem caráter histórico, científico e educacional: produção de bebida destilada exige registro, equipamentos adequados e controle de qualidade (a "cabeça" concentra metanol e outros compostos tóxicos). Não faça destilação de álcool em casa: o vapor de etanol é inflamável.</p>
    <details><summary>Um pouco de história</summary><p>A cachaça é produzida no Brasil desde o período colonial, nos engenhos de açúcar. O alambique (do árabe <i>al-anbiq</i>) é um destilador simples; a separação em cabeça, coração e cauda é feita pelo controle do tempo e do teor alcoólico, não por uma coluna de fracionamento.</p></details><div id="q"></div>`;
  const up = () => { const v = +$("#av", el).value; $("#avV", el).textContent = v;
    const [fr, teor, txt] = v < 2 ? ["Início", "—", "Aquecendo o vinho; ainda não há destilado."] : v <= 12 ? ["Cabeça (≈ os primeiros 10% do destilado)", "acima de 60% de etanol", "Sai primeiro, com os compostos mais voláteis (acetaldeído, acetato de etila, metanol). É descartada ou reaproveitada, nunca consumida."]
      : v <= 80 ? ["Coração", "≈ 40–55% de etanol, caindo aos poucos", "É a fração recolhida como cachaça, depois padronizada (38–48% v/v pela legislação brasileira)."] : ["Cauda (água fraca)", "abaixo de ≈ 38%", "Sai por último, com mais água e compostos menos voláteis (ácidos, álcoois superiores). É separada."];
    $("#caTx", el).innerHTML = `<b>${fr}</b><br>Teor no destilado: ${teor}<br>${txt}`; };
  $("#av", el).oninput = up; up();
  fecha(el, "cachaca", { q: "Por que o alambique produz frações com teores diferentes de etanol ao longo do tempo?", ops: ["O etanol é mais volátil que a água: no começo o vapor é rico em etanol e, com o tempo, fica mais rico em água", "Porque o cobre reage com a água", "Porque o etanol é imiscível com a água", "Porque o vinho é uma substância pura"], c: 0, exp: "Como o líquido do alambique vai perdendo etanol, o vapor que sai também vai ficando mais pobre em etanol." });
}

/* ---------- 4. ar ---------- */
const GAS = [["Nitrogênio (N₂)", -196, "78%"], ["Argônio (Ar)", -186, "0,93%"], ["Oxigênio (O₂)", -183, "21%"]];
function ar(el){
  const passos = [["Filtração", "Retira poeira e partículas do ar aspirado."], ["Compressão", "O ar é comprimido a cerca de 5–6 atm; o calor gerado é retirado em trocadores."], ["Purificação", "Peneiras moleculares (adsorção) retiram vapor d'água e CO₂, que congelariam e entupiriam os tubos."],
    ["Resfriamento", "Trocadores de calor com os gases frios que saem esfriam o ar até perto de −170 °C."], ["Expansão", "A expansão em turbina resfria ainda mais e parte do ar se liquefaz (abaixo de cerca de −190 °C)."], ["Destilação criogênica", "Na coluna, o nitrogênio (mais volátil) sobe e sai pelo topo; o oxigênio líquido fica embaixo; o argônio é retirado de uma região intermediária."]];
  el.innerHTML = cab("ar") + `<p>O ar seco é uma mistura homogênea: cerca de 78% de N₂, 21% de O₂ e 0,93% de argônio (em volume), mais CO₂ e traços de outros gases.</p>
    <div id="arO"></div><h3>Temperatura na coluna</h3><label class="campo">Temperatura: <b id="arV"></b> °C<input type="range" id="arT" min="-200" max="-170" value="-180"></label>
    <div id="arTx" class="chips" aria-live="polite"></div>
    <p class="nota">Liquefação e destilação são etapas diferentes: primeiro o ar inteiro é liquefeito; depois, a destilação fracionada separa os componentes pelas temperaturas de ebulição (a 1 atm). Na coluna real, a pressão é maior e as temperaturas são um pouco diferentes.</p><div id="q"></div>`;
  let arPts = 0;
  ordenar($("#arO", el), passos.map(p => `<b>${p[0]}</b>: ${p[1]}`), { titulo: "Coloque as etapas da unidade de separação do ar na ordem", aoConferir: fr => { registrar("montagem", fr === 1, "pratica", "lab:ar"); arPts = Math.round(fr * 40); } });
  const up = () => { const T = +$("#arT", el).value; $("#arV", el).textContent = T; $("#arTx", el).innerHTML = GAS.map(([n, te, p]) => `<span class="chip" style="cursor:default">${T < te ? "💧 líquido" : "💨 gás"} · ${n} (eb. ${te} °C, ${p})</span>`).join(""); };
  $("#arT", el).oninput = up; up();
  const box = document.createElement("div"); el.appendChild(box);
  questao(box, { q: "A −190 °C e 1 atm, quais gases do ar estão líquidos?", ops: ["Oxigênio e argônio; o nitrogênio ainda é gás", "Só o nitrogênio", "Todos", "Nenhum"], c: 0, exp: "O nitrogênio ferve a −196 °C; acima disso ele é gás. Argônio (−186 °C) e oxigênio (−183 °C) já estão líquidos a −190 °C." },
    { cat: "propriedades", ref: "lab:ar", aoResponder: ok => { const a = pontuar("lab:ar", arPts + (ok ? 60 : 0), 100); box.insertAdjacentHTML("beforeend", `<p class="nota">Laboratório: ${a.p}/100 (ordem das etapas 40 + questão 60). Confira a ordem antes de responder para somar os dois.</p>`); } });
}

/* ---------- 5. salina ---------- */
function salina(el){
  el.innerHTML = cab("salina") + `<p>A água do mar tem cerca de 3,5% de sais (a maior parte NaCl). Nos tanques rasos da salina, o sol e o vento evaporam a água; quando a salmoura fica saturada, o sal cristaliza.</p>
    <label class="campo">Dias de sol: <b id="sdV"></b><input type="range" id="sd" min="0" max="60" value="0"></label>
    <label class="campo">Evaporação diária (sol e vento): <b id="seV"></b> mm/dia<input type="range" id="se" min="2" max="10" value="6"></label>
    <div class="duas"><svg id="sv" viewBox="0 0 300 120" width="100%" style="max-width:360px" role="img" aria-label="Tanque de evaporação"></svg><div id="sTx" aria-live="polite"></div></div>
    <p class="nota">Modelo simplificado: tanque com 30 cm de água do mar, só NaCl (3,5%), saturação a ≈ 26,4% em massa (36 g/100 g de água). Na salina real, primeiro precipitam carbonato e sulfato de cálcio (gesso); no fim, sais de magnésio ficam na "água-mãe".</p><div id="q"></div>`;
  const svg = $("#sv", el);
  const up = () => { const dias = +$("#sd", el).value, ev = +$("#se", el).value; $("#sdV", el).textContent = dias; $("#seV", el).textContent = ev;
    const h0 = 300, sal = h0 * 0.035, agua0 = h0 * 0.965, aguaRest = Math.max(0, agua0 - dias * ev), satAgua = sal / 0.36;
    const crist = aguaRest < satAgua ? sal - aguaRest * 0.36 : 0, conc = aguaRest > 0 ? (sal - crist) / (sal - crist + aguaRest) : 1;
    const hAgua = aguaRest / h0 * 90;
    svg.innerHTML = `<rect x="10" y="10" width="280" height="100" fill="none" stroke="#888" stroke-width="2"/><rect x="12" y="${108 - hAgua}" width="276" height="${hAgua}" fill="#5aa9e6" opacity=".7"/>
      ${crist > 0 ? `<rect x="12" y="${108 - Math.min(20, crist / sal * 20)}" width="276" height="${Math.min(20, crist / sal * 20)}" fill="#f5f5f5" stroke="#ccc"/>` : ""}<text x="150" y="8" text-anchor="middle" font-size="9" fill="currentColor">${dias ? "☀️".repeat(Math.min(5, 1 + Math.floor(dias / 12))) : ""}</text>`;
    $("#sTx", el).innerHTML = `<p>Água restante: <b>${fmt(aguaRest, 0)} mm</b> de ${fmt(agua0, 0)}<br>Concentração da salmoura: <b>${fmt(conc * 100, 1)}%</b><br>${crist > 0 ? `Sal cristalizado: <b>${fmt(crist / sal * 100, 0)}%</b> do sal total` : conc >= 0.2 ? "Quase saturada…" : "Ainda não saturou: nenhum cristal."}</p>`; };
  $("#sd", el).oninput = $("#se", el).oninput = up; up();
  fecha(el, "salina", { q: "Por que os cristais só aparecem depois de muitos dias?", ops: ["A salmoura precisa ficar saturada (cerca de 26% de sal) antes de o sal cristalizar", "Porque o sal precisa ferver", "Porque o sol produz sal", "Porque a água do mar é uma substância pura"], c: 0, exp: "Enquanto a solução não está saturada, o sal continua dissolvido; a evaporação vai concentrando até a saturação." });
}

/* ---------- 6. mineral ---------- */
function mineral(el){
  const casos = [["Pepitas de ouro em areia de rio", "levigacao", "A água arrasta a areia (≈ 2,65 g/cm³) e o ouro (≈ 19,3 g/cm³) fica."], ["Magnetita misturada com areia", "magnetica", "A magnetita (Fe₃O₄) é atraída pelo ímã."], ["Brita de vários tamanhos", "peneiracao", "As peneiras separam pela granulometria."], ["Minério de cobre moído (sulfetos) com ganga", "flotacao", "Com reagentes coletores, as partículas de sulfeto aderem às bolhas e sobem na espuma."]];
  const OPS = [["levigacao", "Levigação"], ["magnetica", "Separação magnética"], ["peneiracao", "Peneiração"], ["flotacao", "Flotação por espuma (bolhas)"]];
  el.innerHTML = cab("mineral") + `<p>No beneficiamento, o minério é britado, moído e concentrado por processos físicos antes de ir para a metalurgia. Escolha o processo para cada material.</p>
    <div id="mn"></div><button type="button" class="bt pri" id="mnOk">Conferir</button><div id="mnFb" aria-live="polite"></div>
    <details><summary>Flotação por densidade × flotação por bolhas</summary><p>Na flotação por densidade, um líquido de densidade intermediária faz um sólido flutuar e o outro afundar. Na flotação por bolhas (espuma), o que importa é a superfície: reagentes tornam um mineral hidrofóbico e ele se prende às bolhas de ar, mesmo sendo mais denso que a água.</p></details>
    <details><summary>Ambiente e segurança</summary><ul><li>Rejeitos ficam em barragens que precisam de monitoramento (rompimentos em Mariana, 2015, e Brumadinho, 2019).</li><li>O mercúrio usado em garimpos contamina rios, peixes e pessoas; a levigação e a gravimetria evitam o mercúrio.</li><li>Poeira de sílica causa silicose: uso de máscara e umidificação.</li><li>Reaproveitar água e recuperar áreas mineradas faz parte da mineração sustentável.</li></ul></details><div id="q"></div>`;
  $("#mn", el).innerHTML = casos.map(([n], i) => `<label class="campo">${esc(n)}<select data-i="${i}"><option value="">Escolha…</option>${OPS.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>`).join("");
  $("#mnOk", el).onclick = () => { let ac = 0; const out = casos.map(([n, c, exp], i) => { const v = $(`select[data-i="${i}"]`, el).value, ok = v === c; if (ok) ac++; registrar("metodos", ok, "pratica", "lab:mineral"); return `<li>${ok ? "✅" : "❌"} ${esc(n)}: ${esc(OPS.find(o => o[0] === c)[1])}. ${esc(exp)}</li>`; });
    const a = pontuar("lab:mineral", ac * 25, 100); aviso($("#mnFb", el), ac === 4 ? "certo" : "info", `<ul>${out.join("")}</ul>Laboratório: ${a.p}/100.`); };
}

/* ---------- 7. cromatografia ---------- */
const AMOSTRAS = {
  folhas: { nome: "Extrato de folhas", comps: [["Carotenos", "#f39c12", { hexano: .95, etanol: .95, acetona: .97, agua: 0 }], ["Xantofilas", "#f1c40f", { hexano: .35, etanol: .75, acetona: .9, agua: 0 }], ["Clorofila a", "#1e8449", { hexano: .15, etanol: .6, acetona: .85, agua: 0 }], ["Clorofila b", "#7dcea0", { hexano: .1, etanol: .5, acetona: .8, agua: 0 }]] },
  caneta: { nome: "Tinta de caneta hidrográfica preta", comps: [["Corante amarelo", "#f4d03f", { agua: .85, etanol: .6, acetona: .3, hexano: 0 }], ["Corante azul", "#2e86de", { agua: .6, etanol: .4, acetona: .2, hexano: 0 }], ["Corante magenta", "#c0398b", { agua: .35, etanol: .25, acetona: .15, hexano: 0 }]] },
  alimento: { nome: "Corante alimentício verde", comps: [["Tartrazina (amarelo)", "#f7dc6f", { agua: .8, etanol: .5, acetona: .2, hexano: 0 }], ["Azul brilhante", "#3498db", { agua: .55, etanol: .35, acetona: .1, hexano: 0 }]] }
};
const MOVEIS = { agua: "Água (com um pouco de sal)", etanol: "Etanol", acetona: "Acetona (só virtual)", hexano: "Hexano (só virtual)" };
function cromatografia(el){
  el.innerHTML = cab("cromatografia") + `<p>A amostra é aplicada em uma linha perto da base. A fase móvel (solvente) sobe pela fase estacionária por capilaridade e arrasta cada componente com velocidade diferente, conforme a afinidade por cada fase.</p>
    <div class="cond"><label class="campo">Amostra<select id="crA">${Object.entries(AMOSTRAS).map(([k, a]) => `<option value="${k}">${a.nome}</option>`).join("")}</select></label>
    <label class="campo">Fase móvel<select id="crM">${Object.entries(MOVEIS).map(([k, n]) => `<option value="${k}" ${k === "etanol" ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="campo">Fase estacionária<select id="crE"><option value="papel">Papel (celulose)</option><option value="silica">Placa de sílica (CCD)</option></select></label></div>
    <div class="duas"><svg id="crS" viewBox="0 0 140 260" width="160" height="300" role="img" aria-label="Papel de cromatografia"></svg>
    <div><button type="button" class="bt pri" id="crGo">▶ Correr o cromatograma</button><div id="crTx" aria-live="polite"></div><div id="crRf"></div></div></div>
    <p class="nota">Valores de Rf ilustrativos (dependem do papel, do solvente, da temperatura e da saturação da cuba). Rf = distância percorrida pela mancha ÷ distância percorrida pelo solvente, as duas medidas a partir da linha de aplicação.</p><div id="q"></div>`;
  const svg = $("#crS", el); let raf = 0;
  const base = 230, topo = 30, dist = base - topo;
  const desenhar = (k, frente) => { const A = AMOSTRAS[$("#crA", el).value], M = $("#crM", el).value, sil = $("#crE", el).value === "silica";
    svg.innerHTML = `<rect x="30" y="10" width="80" height="240" fill="${sil ? "#eef2f5" : "#fffdf5"}" stroke="#aaa"/><rect x="20" y="238" width="100" height="18" fill="#9cc9ef" opacity=".6"/>
      <line x1="30" y1="${base}" x2="110" y2="${base}" stroke="#555" stroke-dasharray="3 2"/><line x1="30" y1="${base - frente}" x2="110" y2="${base - frente}" stroke="#2e86de" stroke-width="${k ? 1.5 : 0}"/>
      ${A.comps.map(([n, cor, rf]) => { const y = base - frente * rf[M] * (sil ? 0.92 : 1); return `<ellipse cx="70" cy="${y}" rx="${sil ? 9 : 12}" ry="${sil ? 3 : 5}" fill="${cor}" opacity=".85"/>`; }).join("")}`; };
  const correr = () => { cancelAnimationFrame(raf); const t0 = performance.now(), dur = reduzMov() ? 1 : 2500;
    const passo = t => { const f = Math.min(1, (t - t0) / dur); desenhar(1, dist * f); if (f < 1) raf = requestAnimationFrame(passo); else fim(); }; raf = requestAnimationFrame(passo); };
  const fim = () => { const A = AMOSTRAS[$("#crA", el).value], M = $("#crM", el).value, sil = $("#crE", el).value === "silica";
    const rfs = A.comps.map(([n, , rf]) => [n, rf[M] * (sil ? 0.92 : 1)]), mexe = rfs.filter(x => x[1] > 0.02);
    $("#crTx", el).innerHTML = mexe.length ? `<p>${mexe.length} mancha(s) separadas.${["acetona", "hexano"].includes(M) ? " ⚠️ Solvente inflamável: só no virtual." : ""}</p><div class="tabela"><table><tr><th>Componente</th><th>Rf</th></tr>${rfs.map(([n, r]) => `<tr><td>${esc(n)}</td><td>${fmt(r, 2)}</td></tr>`).join("")}</table></div>`
      : `<p>Nenhum componente saiu da linha de aplicação: eles não se dissolvem nesta fase móvel (Rf ≈ 0). Escolha um solvente com polaridade parecida com a dos componentes.</p>`;
    if (!mexe.length) { $("#crRf", el).innerHTML = ""; return; }
    const alvo = mexe[Math.floor(Math.random() * mexe.length)], dS = 10, dM = +(alvo[1] * dS).toFixed(1);
    $("#crRf", el).innerHTML = `<p><b>Calcule:</b> o solvente subiu <b>${fmt(dS, 1)} cm</b> e a mancha de <b>${esc(alvo[0])}</b> subiu <b>${fmt(dM, 1)} cm</b>. Qual é o Rf?</p><label class="campo">Rf<input type="number" id="rfIn" step="0.01" min="0" max="1" inputmode="decimal"></label><button type="button" class="bt" id="rfOk">Conferir</button><div id="rfFb" aria-live="polite"></div>`;
    $("#rfOk", el).onclick = () => { const v = parseFloat(String($("#rfIn", el).value).replace(",", ".")), ok = Math.abs(v - dM / dS) <= 0.02;
      registrar("resultados", ok, "pratica", "lab:cromatografia"); const a = pontuar("lab:cromatografia", ok ? 100 : 40, 100);
      aviso($("#rfFb", el), ok ? "certo" : "erro", `${ok ? "✅" : "❌"} Rf = ${fmt(dM, 1)} ÷ ${fmt(dS, 1)} = <b>${fmt(dM / dS, 2)}</b>. O Rf não tem unidade e fica entre 0 e 1. Laboratório: ${a.p}/100.`); };
  };
  ["#crA", "#crM", "#crE"].forEach(s => $(s, el).onchange = () => { cancelAnimationFrame(raf); desenhar(0, 0); $("#crTx", el).innerHTML = $("#crRf", el).innerHTML = ""; });
  $("#crGo", el).onclick = correr; desenhar(0, 0);
  return { parar(){ cancelAnimationFrame(raf); } };
}

/* ---------- 8. ETA ---------- */
function eta(el){
  const E = [["Captação e gradeamento", "físico", "Grades retêm galhos, folhas e lixo."], ["Coagulação", "químico", "Sulfato de alumínio (ou cloreto férrico) neutraliza as cargas das partículas finas."], ["Floculação", "físico", "Agitação lenta junta as partículas em flocos maiores."],
    ["Decantação", "físico", "Os flocos, mais densos, depositam no fundo do decantador."], ["Filtração", "físico", "Camadas de areia, cascalho e carvão retêm os flocos que restaram."], ["Desinfecção", "químico", "Cloro (ou ozônio, UV) elimina microrganismos."], ["Fluoretação e correção de pH", "químico", "Flúor previne cáries; cal ajusta o pH."]];
  el.innerHTML = cab("eta") + `<p>A estação de tratamento combina operações físicas de separação com tratamentos químicos.</p><div id="etO"></div>
    <h3>Física ou química?</h3><div id="etC"></div><button type="button" class="bt pri" id="etOk">Conferir</button><div id="etFb" aria-live="polite"></div>
    <p class="nota">Separar partículas não garante, sozinho, que a água seja potável: a potabilidade depende também da desinfecção e do atendimento aos padrões do Ministério da Saúde (Portaria GM/MS nº 888/2021), com análises de laboratório.</p>`;
  let ordPts = 0;
  ordenar($("#etO", el), E.map(e => `<b>${e[0]}</b>: ${e[2]}`), { titulo: "Coloque as etapas da ETA na ordem", aoConferir: fr => { ordPts = Math.round(fr * 50); registrar("montagem", fr === 1, "pratica", "lab:eta"); } });
  $("#etC", el).innerHTML = E.map(([n], i) => `<label class="campo">${esc(n)}<select data-i="${i}"><option value="">Escolha…</option><option value="físico">Operação física</option><option value="químico">Tratamento químico</option></select></label>`).join("");
  $("#etOk", el).onclick = () => { let ac = 0; const out = E.map(([n, t, x], i) => { const ok = $(`select[data-i="${i}"]`, el).value === t; if (ok) ac++; return `<li>${ok ? "✅" : "❌"} ${esc(n)}: ${t}. ${esc(x)}</li>`; });
    registrar("metodos", ac === E.length, "pratica", "lab:eta"); const a = pontuar("lab:eta", ordPts + Math.round(ac / E.length * 50), 100);
    aviso($("#etFb", el), ac === E.length ? "certo" : "info", `<ul>${out.join("")}</ul>Laboratório: ${a.p}/100 (ordem 50 + classificação 50; confira a ordem antes para somar).`); };
}

/* ---------- 9. agroindústria ---------- */
function agro(el){
  const C = [["Limpar grãos de feijão (cascas e pedras)", "Ventilação e catação"], ["Desnatar o leite", "Centrifugação"], ["Obter açúcar do caldo de cana", "Evaporação e cristalização"], ["Produzir etanol combustível do mosto fermentado", "Destilação fracionada"],
    ["Extrair óleo de soja em escala industrial", "Prensagem e extração com solvente"], ["Separar a polpa do suco de laranja", "Filtração ou centrifugação"], ["Classificar grãos de café por tamanho", "Peneiração"], ["Obter óleo essencial de capim-santo", "Destilação por arraste de vapor"]];
  const ops = [...new Set(C.map(c => c[1]))];
  el.innerHTML = cab("agro") + `<p>Na agroindústria, separar misturas aparece da colheita ao controle de qualidade. Associe cada situação ao processo mais usado.</p><div id="agC"></div><button type="button" class="bt pri" id="agOk">Conferir</button><div id="agFb" aria-live="polite"></div>
    <p class="nota">Alguns processos industriais (extração com hexano, destilação de etanol) usam solventes inflamáveis e ficam só no virtual. Resíduos como bagaço, vinhaça e cascas podem virar energia, adubo ou ração.</p>`;
  $("#agC", el).innerHTML = C.map(([s], i) => `<label class="campo">${esc(s)}<select data-i="${i}"><option value="">Escolha…</option>${embaralhar(ops).map(o => `<option>${esc(o)}</option>`).join("")}</select></label>`).join("");
  $("#agOk", el).onclick = () => { let ac = 0; const out = C.map(([s, c], i) => { const ok = $(`select[data-i="${i}"]`, el).value === c; if (ok) ac++; return `<li>${ok ? "✅" : "❌"} ${esc(s)}: <b>${esc(c)}</b></li>`; });
    registrar("metodos", ac >= 6, "pratica", "lab:agro"); const a = pontuar("lab:agro", Math.round(ac / C.length * 100), 100); aviso($("#agFb", el), ac === C.length ? "certo" : "info", `<ul>${out.join("")}</ul>Laboratório: ${a.p}/100.`); };
}

const FN = { sangue, refinaria, cachaca, ar, salina, mineral, cromatografia, eta, agro };
/* cena 3D animada de cada laboratório (as mesmas cenas da página de cada processo) */
const CENAS = {
  sangue: [["centrifugacao-sangue", "Centrífuga com tubos de sangue"]], refinaria: [["destilacao-petroleo", "Torre de refinaria"]],
  cachaca: [["destilacao-cachaca", "Alambique"]], ar: [["liquefacao-fracionada", "Separação criogênica do ar"]],
  salina: [["evaporacao-solvente", "Salina"]], cromatografia: [["cromatografia-papel", "Cromatografia em papel"]], eta: [["eta", "Estação de tratamento"]],
  mineral: [["levigacao-garimpo", "Bateia"], ["separacao-magnetica", "Ímã"], ["flotacao-bolhas", "Flotação por espuma"]],
  agro: [["catacao", "Catação de grãos"], ["ventilacao", "Ventilação"], ["peneiracao", "Peneiração"]]
};
function palco3D(box, id){
  const l = CENAS[id]; if (!l) return null;
  const sec = document.createElement("section"); sec.className = "painel lab-cena";
  sec.innerHTML = `<h3>🎬 Veja acontecer em 3D</h3>${l.length > 1 ? `<div class="lab-cena-esc" role="group" aria-label="Escolha a cena">${l.map(([c, n], i) => `<button type="button" class="bt mini" data-c="${c}" aria-pressed="${i === 0}">${esc(n)}</button>`).join("")}</div>` : ""}<div class="lab-cena-palco"></div>`;
  const h2 = box.querySelector("h2"), et = h2 && h2.nextElementSibling, ap = et && et.matches(".etiqueta") ? et : h2;
  if (ap) ap.after(sec); else box.prepend(sec);
  let atual = null, vez = 0; const palco = sec.querySelector(".lab-cena-palco");
  const abrir = async c => { const v = ++vez; if (atual) { atual.parar(); atual = null; } palco.innerHTML = "";
    const { cena3D } = await import("./processo3d.js?v=20261225w"); if (v !== vez) return;
    const c3 = await cena3D(palco, c, { altura: 400 }); if (v !== vez) { if (c3) c3.parar(); return; } atual = c3; };
  $$("[data-c]", sec).forEach(b => b.onclick = () => { $$("[data-c]", sec).forEach(x => x.setAttribute("aria-pressed", String(x === b))); abrir(b.dataset.c); });
  abrir(l[0][0]);
  return { parar(){ vez++; if (atual) atual.parar(); } };
}
export function montar(el, params = []){
  const id = params[0];
  if (FN[id]) { const box = document.createElement("div"); el.appendChild(box); const t = FN[id](box); const c3 = palco3D(box, id);
    return { desmontar(){ if (t && t.parar) t.parar(); if (c3) c3.parar(); } }; }
  el.innerHTML = `<h1>🏭 Laboratórios temáticos</h1><p class="lead">A separação de misturas na saúde, na indústria, no campo e no ambiente.</p>
    <div class="grade">${LABS.map(([k, e, n, t, v]) => `<a class="cartao" href="#/laboratorios/${k}"><span class="emoji" aria-hidden="true">${e}</span><b>${esc(n)}</b><span>${esc(t)}</span>${v ? `<span class="etiqueta virtual">só virtual</span>` : ""}</a>`).join("")}</div>`;
}
