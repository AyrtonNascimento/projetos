/* SeparaLab 360° · Central Matéria e suas transformações (seção 33) */
import { $, $$, esc, t, fmt, embaralhar, pontuar, registrar, aviso, botaoOuvir, reduzMov } from "./util.js?v=20261225w";
import { miniaturas, abrirGrande } from "./materia3d.js?v=20261225w";
import { FQ, CENAS_FQ, quadroParticulas } from "./fenomenos3d.js?v=20261225w";

const CONCEITOS = [
  ["🌍", "Matéria", { fund: "Tudo o que tem massa e ocupa lugar no espaço: ar, água, você.", medio: "Tudo o que tem massa e ocupa espaço (tem volume). Luz, calor e som não são matéria: são formas de energia." }, "O ar de um balão de festa é matéria: tem massa e ocupa espaço."],
  ["🪨", "Corpo", { fund: "Um pedaço limitado de matéria.", medio: "Porção limitada de matéria, sem uso definido." }, "Um bloco de madeira, uma pedra."],
  ["🪑", "Objeto", { fund: "Um corpo que tem uma utilidade.", medio: "Corpo com forma e uso definidos." }, "A madeira (matéria) → a tábua (corpo) → a cadeira (objeto)."],
  ["⚖️", "Massa", { fund: "Quantidade de matéria. Medida na balança, em gramas ou quilogramas.", medio: "Medida da quantidade de matéria (e da inércia) de um corpo; unidade SI: kg. Não confunda com peso, que é uma força (N).", superior: "Massa inercial; o peso P = m·g depende do campo gravitacional, a massa não." }, "Na Lua você pesa cerca de 1/6, mas sua massa é a mesma."],
  ["📦", "Volume", { fund: "O espaço que a matéria ocupa: litros, mililitros, cm³.", medio: "Espaço ocupado pela matéria; SI: m³. 1 mL = 1 cm³; 1 L = 1 dm³." }, "Uma garrafa de 2 L; uma seringa de 5 mL."],
  ["🧊", "Estados físicos", { fund: "Sólido (forma fixa), líquido (toma a forma do recipiente) e gasoso (ocupa todo o espaço).", medio: "Sólido: forma e volume próprios. Líquido: volume próprio, forma do recipiente. Gasoso: forma e volume do recipiente. Plasma é um quarto estado (gás ionizado), presente nas estrelas.", superior: "Os estados são fases de agregação definidas por T e P (diagrama de fases); há ainda cristais líquidos, condensado de Bose-Einstein etc." }, "Gelo, água líquida e vapor: mesma substância, estados diferentes."],
  ["⚛️", "Organização das partículas", { fund: "No sólido as partículas estão juntinhas e só tremem; no líquido escorregam umas sobre as outras; no gás ficam longe e se movem rápido.", medio: "Sólido: partículas organizadas, vibrando em posições fixas. Líquido: próximas, mas se deslocam. Gás: afastadas, movimento rápido e desordenado. Aquecer aumenta a agitação das partículas." }, "Veja a animação abaixo."],
  ["📏", "Propriedades gerais", { fund: "Valem para toda matéria: massa, volume, impenetrabilidade, inércia…", medio: "Comuns a toda matéria: massa, extensão (volume), impenetrabilidade, inércia, divisibilidade, compressibilidade, elasticidade. Não servem para identificar substâncias." }, "Todo material tem massa: isso não diz qual é."],
  ["🔎", "Propriedades específicas", { fund: "Ajudam a saber qual é a substância: cor, cheiro, densidade, ponto de fusão…", medio: "Permitem identificar uma substância: físicas (densidade, TF, TE, solubilidade), químicas (reatividade, combustibilidade) e organolépticas (cor, odor, sabor, brilho, textura)." }, "Água pura: d = 1,00 g/mL, TF = 0 °C e TE = 100 °C (1 atm)."],
  ["🌡️", "Propriedades físicas", { fund: "Medidas sem transformar a substância.", medio: "Observadas ou medidas sem alterar a composição: densidade, pontos de fusão e ebulição, solubilidade, condutividade, dureza, magnetismo. São as que os processos de separação exploram." }, "Medir a temperatura de ebulição do álcool não o transforma em outra substância."],
  ["🔥", "Propriedades químicas", { fund: "Mostram como a substância se transforma em outra.", medio: "Descrevem a capacidade de se transformar em outras substâncias: combustibilidade, oxidação, reatividade com ácidos." }, "O ferro enferruja; o etanol queima."],
  ["👃", "Propriedades organolépticas", { fund: "Percebidas pelos sentidos: cor, cheiro, sabor, brilho, textura.", medio: "Percebidas pelos sentidos (cor, odor, sabor, brilho, tato). No laboratório, nunca prove nem cheire diretamente." }, "O enxofre é amarelo; o sal é salgado (não prove no laboratório!)."],
  ["💧", "Fenômeno físico", { fund: "A matéria muda de forma ou de estado, mas continua sendo a mesma substância.", medio: "Não altera a composição das substâncias: mudanças de estado, dissolução, moagem, separação de misturas." }, "Gelo derretendo; açúcar dissolvendo; papel rasgado."],
  ["⚗️", "Fenômeno químico", { fund: "Formam-se substâncias novas (reação química).", medio: "Altera a composição: formam-se novas substâncias. Pistas: mudança de cor, gás, calor ou luz, precipitado, odor. Nenhuma pista sozinha prova a reação.", superior: "Rearranjo de ligações; as pistas são evidências, não provas: a ebulição também libera gás e é física." }, "Queima do papel; ferrugem; bolo assando."],
  ["🔄", "Mudanças de estado", { fund: "Fusão, solidificação, vaporização, condensação (liquefação) e sublimação.", medio: "Fusão (s→l), solidificação (l→s), vaporização (l→g: evaporação, ebulição ou calefação), condensação ou liquefação (g→l), sublimação (s→g) e deposição ou ressublimação (g→s)." }, "Naftalina sublima; a água do ar condensa no copo gelado."],
  ["↩️", "Reversível × irreversível", { fund: "Algumas mudanças podem ser desfeitas (gelo ↔ água); outras não (ovo frito).", medio: "Muitas transformações físicas são facilmente revertidas; muitas químicas, não. Mas há exceções: a eletrólise reverte a formação da água; o vidro quebrado não volta sozinho." }, "Derreter manteiga (reversível) × assar pão (irreversível)."],
  ["⚖️", "Conservação da massa", { fund: "Num recipiente fechado, a massa total não muda numa transformação.", medio: "Lei de Lavoisier (1785): num sistema fechado, a massa dos reagentes é igual à dos produtos. Em sistema aberto, gases escapam e a balança “engana”." }, "Teste com vinagre e bicarbonato abaixo."]
];

export function montar(el, [fq] = []){
  el.innerHTML = `<h1>🌍 Matéria e suas transformações</h1>
  <p class="lead">${t({ fund: "Comece aqui: o que é matéria, como as partículas se organizam e como saber se uma transformação é física ou química.", medio: "Base conceitual para os processos de separação: matéria, propriedades, estados físicos, fenômenos físicos e químicos e conservação da massa." })}</p>
  <div class="grade" id="mtC"></div>
  <section class="painel"><h2 style="margin-top:0">⚛️ As partículas nos três estados</h2>
    <p class="dica">Mude a temperatura da água e observe a organização e a agitação das partículas (modelo de partículas, fora de escala).</p>
    <label class="campo">Temperatura: <b id="mtTv">25 °C</b><input type="range" id="mtT" min="-30" max="130" value="25"></label>
    <div class="duas"><canvas id="mtCv" width="420" height="260" style="width:100%;max-width:420px;background:#0e2230;border-radius:12px" role="img"></canvas><div id="mtDesc" aria-live="polite"></div></div></section>
  <section class="painel"><h2 style="margin-top:0">🔬 Físico ou químico?</h2><p class="dica">Observe o material na cena 3D (antes → depois) e classifique. Depois da resposta, veja as partículas. Conta para o painel.</p><div id="mtQ"></div></section>
  <section class="painel"><h2 style="margin-top:0">⚖️ Conservação da massa (Lavoisier)</h2>
    <p>Vinagre (50,00 g) + bicarbonato de sódio (2,00 g) reagem e liberam gás carbônico. Escolha o sistema e misture:</p>
    <div class="linha"><button type="button" class="bt" data-sis="aberto">Frasco aberto</button><button type="button" class="bt" data-sis="fechado">Frasco fechado com balão</button></div>
    <div id="mtM" aria-live="polite"></div></section>`;
  $("#mtC", el).innerHTML = CONCEITOS.map(([e, n, d, ex]) => `<div class="cartao cartao-3d"><span class="emoji" aria-hidden="true" data-m3d="${esc(n)}">${e}</span><b>${n}</b><span>${esc(t(d))}</span><span class="dica">Exemplo: ${esc(ex)}</span><span class="linha">${botaoOuvir(n + ". " + t(d) + " Exemplo: " + ex)}<button type="button" class="bt mini" data-g3d="${esc(n)}">🔍 Girar em 3D</button></span></div>`).join("");
  let m3 = null; const ph = $$("[data-m3d]", el).map(x => ({ nome: x.dataset.m3d, el: x }));
  const abre = n => { const c = CONCEITOS.find(k => k[1] === n); abrirGrande(n, n, t(c[2]) + " Exemplo: " + c[3]); };
  miniaturas(ph).then(r => { m3 = r; if (!r) $$("[data-g3d]", el).forEach(b => b.hidden = true); else r.lista.forEach(x => { x.cv.style.cursor = "zoom-in"; x.cv.onclick = () => abre(x.nome); }); });
  $$("[data-g3d]", el).forEach(b => b.onclick = () => abre(b.dataset.g3d));
  // partículas
  const cv = $("#mtCv", el), c = cv.getContext("2d"), N = 36, ps = [];
  for (let i = 0; i < N; i++) { const gx = i % 6, gy = Math.floor(i / 6); ps.push({ hx: 130 + gx * 28, hy: 110 + gy * 24, x: 130 + gx * 28, y: 110 + gy * 24, vx: Math.random() - 0.5, vy: Math.random() - 0.5 }); }
  let T = 25, raf = 0;
  const estado = () => T < 0 ? "s" : T === 0 ? "s/l" : T < 100 ? "l" : T === 100 ? "l/g" : "g";
  const desc = () => { const e = estado(); $("#mtTv", el).textContent = T + " °C";
    $("#mtDesc", el).innerHTML = `<p><b>${{ s: "Sólido (gelo)", "s/l": "Fusão: gelo e água coexistem a 0 °C", l: "Líquido", "l/g": "Ebulição: líquido e vapor coexistem a 100 °C", g: "Gasoso (vapor)" }[e]}</b></p><p>${{ s: "Partículas organizadas num retículo, só vibrando.", "s/l": "A temperatura fica constante enquanto o gelo derrete: a energia rompe a organização.", l: "Partículas próximas que deslizam umas sobre as outras.", "l/g": "A temperatura fica constante na ebulição (1 atm).", g: "Partículas afastadas, rápidas, ocupando todo o recipiente." }[e]}</p>`;
    cv.setAttribute("aria-label", "Partículas de água a " + T + " °C: " + $("#mtDesc b", el).textContent); };
  const desenhar = () => {
    const e = estado(), ag = 0.4 + Math.max(0, T + 30) / 60;
    c.clearRect(0, 0, cv.width, cv.height); c.strokeStyle = "#7fb3cf"; c.lineWidth = 2; c.strokeRect(10, 10, cv.width - 20, cv.height - 20);
    ps.forEach((p, i) => {
      const meta = e === "s" || (e === "s/l" && i < N / 2);
      if (meta) { p.x = p.hx + (Math.random() - 0.5) * ag * 2; p.y = p.hy + (Math.random() - 0.5) * ag * 2; }
      else { const v = e === "g" || (e === "l/g" && i < N / 2) ? ag * 1.8 : ag * 0.6; p.x += p.vx * v * 2; p.y += p.vy * v * 2;
        const liq = !(e === "g" || (e === "l/g" && i < N / 2)), topo = liq ? 120 : 20;
        if (p.x < 22 || p.x > cv.width - 22) p.vx *= -1; if (p.y < topo || p.y > cv.height - 22) p.vy *= -1;
        p.x = Math.max(22, Math.min(cv.width - 22, p.x)); p.y = Math.max(topo, Math.min(cv.height - 22, p.y));
        if (liq && Math.random() < 0.05) { p.vx += (Math.random() - 0.5) * 0.5; p.vy += (Math.random() - 0.5) * 0.5; const n = Math.hypot(p.vx, p.vy) || 1; p.vx /= n; p.vy /= n; } }
      c.fillStyle = "#5aa9e6"; c.beginPath(); c.arc(p.x, p.y, 9, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(p.x - 4, p.y - 5, 3, 0, 7); c.arc(p.x + 4, p.y - 5, 3, 0, 7); c.fill();
    });
    if (!reduzMov()) raf = requestAnimationFrame(desenhar);
  };
  $("#mtT", el).oninput = e => { T = +e.target.value; if (Math.abs(T) <= 1) T = 0; if (Math.abs(T - 100) <= 1) T = 100; desc(); if (reduzMov()) desenhar(); };
  desc(); desenhar();
  // físico ou químico
  const primeira = FQ.find(x => x.id === fq), lista = (primeira ? [primeira, ...embaralhar(FQ.filter(x => x !== primeira))] : embaralhar(FQ)).slice(0, 10);
  let k = 0, ac = 0, mq = null, vez = 0;
  const pararQ = () => { if (mq) { mq.parar(); mq = null; } };
  const prox = () => { const box = $("#mtQ", el), minha = ++vez; pararQ();
    if (k >= lista.length) { aviso(box, "ok", `Você acertou ${ac} de ${lista.length}. <button type="button" class="bt mini" id="mtDe">Jogar de novo</button>`); pontuar("fenomenos", ac * 3, lista.length * 3); $("#mtDe", el).onclick = () => { k = 0; ac = 0; prox(); }; return; }
    const it = lista[k];
    box.innerHTML = `<div class="fq-card"><div class="fq-cena"><div class="fq-ph">⏳ Montando a cena 3D…</div><button type="button" class="bt mini fq-zoom" hidden>🔍 Girar em 3D</button></div>
      <div class="fq-info"><p class="fq-n"><b>${k + 1}/${lista.length}.</b> ${esc(it.n)}</p><p class="fq-ve">👀 ${esc(it.ve)}</p>
        <p class="dica">Pista: veja se aparece alguma <b>substância nova</b> (gás, cor, cheiro, luz) ou se só muda a forma ou o estado físico.</p>
        <div class="linha"><button type="button" class="bt" data-r="f">💧 Físico</button><button type="button" class="bt" data-r="q">⚗️ Químico</button>${botaoOuvir(it.n + ". " + it.ve)}</div>
        <div class="fb" aria-live="polite"></div></div></div>`;
    miniaturas([{ nome: it.cena, el: $(".fq-ph", box), texto: `${it.n}. ${it.ve}` }], { mapa: CENAS_FQ, w: 440, h: 300, classe: "fq-cv", rotulo: "Cena 3D animada: " }).then(m => {
      if (minha !== vez) { m && m.parar(); return; }
      if (!m) { const ph = $(".fq-ph", box); if (ph) ph.textContent = "Este aparelho não mostra 3D. Leia a descrição ao lado."; return; }
      mq = m; const z = $(".fq-zoom", box); z.hidden = false; const abre = () => abrirGrande(it.cena, it.n, it.ve, CENAS_FQ); z.onclick = abre; m.lista[0].cv.style.cursor = "zoom-in"; m.lista[0].cv.onclick = abre; });
    $$("[data-r]", box).forEach(b => b.onclick = () => { const ok = b.dataset.r === it.r; ac += ok; registrar("reconstrucao", ok, "pratica", "fenomeno"); $$("[data-r]", box).forEach(x => { x.disabled = true; x.classList.toggle("certa", x.dataset.r === it.r); });
      aviso($(".fb", box), ok ? "ok" : "erro", `${ok ? "✅" : "❌"} <b>${it.r === "f" ? "Físico" : "Químico"}.</b> ${esc(it.exp)}
        <ul class="fq-ev">${it.ev.map(e => `<li>${esc(e)}</li>`).join("")}</ul>${it.discutir ? `<p class="dica">💬 Para discutir: ${esc(it.discutir)}</p>` : ""}
        ${quadroParticulas(it)}<button type="button" class="bt mini" id="mtPx">Próximo</button>`); $("#mtPx", el).onclick = () => { k++; prox(); }; }); };
  prox();
  if (primeira) setTimeout(() => $("#mtQ", el).closest("section").scrollIntoView({ block: "start" }), 300);
  // Lavoisier: NaHCO3 + CH3COOH → CH3COONa + H2O + CO2 ; 2,00 g de NaHCO3 → 1,05 g de CO2
  $$("[data-sis]", el).forEach(b => b.onclick = () => { const ab = b.dataset.sis === "aberto", m0 = 52.00 + (ab ? 0 : 3.50), co2 = 2.00 * 44.01 / 84.01;
    const fim = ab ? m0 - co2 : m0;
    $("#mtM", el).innerHTML = `<div class="tabela"><table><tbody><tr><td>Massa antes</td><td><b>${fmt(m0, 2)} g</b></td></tr><tr><td>Massa depois</td><td><b>${fmt(fim, 2)} g</b></td></tr></tbody></table></div>
      <p class="feedback ${ab ? "info" : "ok"}">${ab ? `A balança marcou ${fmt(co2, 2)} g a menos: o CO₂ escapou para o ar. A massa <b>não</b> desapareceu, só saiu do sistema aberto.` : "Com o balão preso à boca do frasco, o CO₂ fica no sistema e a massa total se conserva (Lavoisier). O balão enche."}</p>
      <p class="dica">NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂ · 2,00 g de bicarbonato liberam ${fmt(co2, 2)} g de CO₂. Pequeno empuxo do balão cheio desprezado.</p>`;
    registrar("reconstrucao", true, "pratica", "lavoisier"); });
  return { desmontar(){ cancelAnimationFrame(raf); if (m3) m3.parar(); vez++; pararQ(); } };
}
