/* =========================================================
   Roletas dos Hidrocarbonetos · Unidade 05 (propriedades) em infográficos interativos
   Tudo em SVG/HTML (funciona sem internet), com texto alternativo, teclado e movimento reduzido.
   Dados: eletronegatividade de Pauling; densidade a 20 °C; TF e TE a 1 atm (CRC Handbook / PubChem).
   ========================================================= */

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const num = v => String(v).replace(".", ",");

/* ---------- 1. polaridade e solubilidade ---------- */
function tubo(id, titulo, a, b, separa, legenda){
  // a = camada de cima, b = camada de baixo (quando separa); cada uma { nome, cor }
  return `<figure class="pr-tubo${separa ? " separa" : " mistura"}" data-tubo="${id}">
    <svg viewBox="0 0 120 220" role="img" aria-label="${esc(titulo)}: ${esc(legenda)}">
      <defs><clipPath id="clip-${id}"><path d="M30 20 V180 a30 30 0 0 0 60 0 V20 Z"/></clipPath></defs>
      <g clip-path="url(#clip-${id})">
        ${separa
          ? `<rect class="pr-c-cima" x="0" y="70" width="120" height="55" fill="${a.cor}"/><rect class="pr-c-baixo" x="0" y="125" width="120" height="100" fill="${b.cor}"/>
             <g class="pr-gotas">${[...Array(14)].map((_, k) => `<circle cx="${38 + (k * 37) % 46}" cy="${80 + (k * 53) % 120}" r="${3 + k % 3}" fill="${k % 2 ? a.cor : b.cor}" stroke="#fff" stroke-width=".6"/>`).join("")}</g>`
          : `<rect x="0" y="70" width="120" height="155" fill="url(#mist-${id})"/><defs><linearGradient id="mist-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.cor}"/><stop offset="1" stop-color="${b.cor}"/></linearGradient></defs>`}
      </g>
      <path d="M30 20 V180 a30 30 0 0 0 60 0 V20" fill="none" stroke="currentColor" stroke-width="3"/>
      <path d="M24 20 H96" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
      ${separa ? `<line x1="30" y1="125" x2="90" y2="125" stroke="#fff" stroke-dasharray="3 3"/>` : ""}
    </svg>
    <figcaption><b>${esc(titulo)}</b><span>${legenda}</span></figcaption>
  </figure>`;
}
export function solubilidade(){
  const agua = { cor: "#4f8ef7" }, hex = { cor: "#f5c542" }, oct = { cor: "#f0a93b" };
  const barra = (rot, en1, en2, dif, cor, txt) => `<div class="pr-en"><span class="pr-en-rot">${rot}</span>
    <span class="pr-en-trilho" aria-hidden="true"><i style="width:${Math.round(dif / 1.4 * 100)}%;background:${cor}"></i></span>
    <span class="pr-en-val">Δ = ${num(dif.toFixed(2))}</span><small>${txt} (${num(en1)} e ${num(en2)})</small></div>`;
  return `<div class="pr-info">
    <div class="pr-bloco">
      <h3 class="pr-h">1. Por que são apolares?</h3>
      <p>A <b>eletronegatividade</b> mede quanto um átomo puxa os elétrons da ligação. Entre C e H a diferença é pequena, e os elétrons ficam quase no meio: a ligação é <b>quase apolar</b>. Na água, o O puxa muito mais que o H: a molécula é <b>polar</b>.</p>
      ${barra("C–H", 2.55, 2.20, 0.35, "#2fb35a", "quase apolar")}
      ${barra("O–H", 3.44, 2.20, 1.24, "#e5534b", "polar")}
      <p class="pr-nota">Escala de Pauling. Quanto maior a barra, mais polar a ligação.</p>
    </div>
    <div class="pr-bloco">
      <h3 class="pr-h">2. Teste no tubo de ensaio</h3>
      <div class="pr-tubos">
        ${tubo("t1", "Água + hexano", hex, agua, true, "duas fases: o hexano (amarelo) fica por cima")}
        ${tubo("t2", "Hexano + octano", hex, oct, false, "uma fase só: os dois são apolares")}
      </div>
      <p><button type="button" class="bt" data-pr="agitar">🧪 Agitar os tubos</button> <span class="pr-res" aria-live="polite"></span></p>
      <p class="pr-regra">🔑 <b>Semelhante dissolve semelhante:</b> apolar com apolar, polar com polar.</p>
    </div>
  </div>`;
}

/* ---------- 2. densidade ---------- */
const DENS = [["pentano", 0.626], ["hexano", 0.659], ["octano", 0.703], ["gasolina*", 0.74], ["benzeno", 0.877], ["água", 0.998]];
export function densidade(){
  const W = 320, x0 = 92, esc_ = v => x0 + (v - 0.5) / 0.55 * (W - x0 - 46), y = k => 18 + k * 30;
  const barras = DENS.map(([n, d], k) => {
    const agua = n === "água";
    return `<text x="${x0 - 8}" y="${y(k) + 15}" text-anchor="end" class="pr-eixo">${n}</text>
      <rect x="${esc_(0.5)}" y="${y(k) + 4}" width="${esc_(d) - esc_(0.5)}" height="18" rx="4" fill="${agua ? "#4f8ef7" : "#f0a93b"}"/>
      <text x="${esc_(d) + 5}" y="${y(k) + 17}" class="pr-val">${num(d.toFixed(3).replace(/0$/, ""))}</text>`;
  }).join("");
  const xa = esc_(0.998);
  return `<div class="pr-info">
    <div class="pr-bloco pr-proveta-bloco">
      <figure class="pr-proveta">
        <svg viewBox="0 0 150 230" role="img" aria-label="Proveta com água embaixo e hexano por cima; uma rolha de cortiça boia no hexano.">
          <rect x="45" y="60" width="60" height="58" fill="#f5c542"/><rect x="45" y="118" width="60" height="92" fill="#4f8ef7"/>
          <rect x="62" y="48" width="26" height="14" rx="3" fill="#b07a45"/>
          <path d="M45 20 V210 H105 V20" fill="none" stroke="currentColor" stroke-width="3"/><path d="M35 210 H115" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
          ${[40, 80, 120, 160, 200].map(v => `<line x1="45" y1="${v}" x2="55" y2="${v}" stroke="currentColor"/>`).join("")}
          <text x="112" y="92" class="pr-eixo">hexano</text><text x="112" y="104" class="pr-eixo">0,66</text>
          <text x="112" y="160" class="pr-eixo">água</text><text x="112" y="172" class="pr-eixo">1,00</text>
        </svg>
        <figcaption>O menos denso fica <b>por cima</b>.</figcaption>
      </figure>
      <div>
        <h3 class="pr-h">Boia ou afunda?</h3>
        <p>Os hidrocarbonetos líquidos são <b>menos densos que a água</b>: ficam por cima dela. É por isso que o petróleo derramado no mar forma uma <b>mancha na superfície</b>, e que não se apaga fogo de gasolina com água: a gasolina boia e continua queimando.</p>
      </div>
    </div>
    <div class="pr-bloco">
      <figure class="pr-graf">
        <svg viewBox="0 0 ${W} ${y(DENS.length) + 26}" role="img" aria-label="Densidade a 20 graus, em gramas por mililitro: ${DENS.map(([n, d]) => n.replace("*", "") + " " + num(d)).join("; ")}. Todos os hidrocarbonetos ficam abaixo da água.">
          <line x1="${xa}" y1="10" x2="${xa}" y2="${y(DENS.length)}" stroke="#4f8ef7" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="${xa}" y="${y(DENS.length) + 16}" text-anchor="middle" class="pr-eixo">linha da água</text>
          ${barras}
        </svg>
        <figcaption>Densidade a 20 °C (g/mL). Todas as barras laranja ficam antes da linha da água: tudo isso <b>boia</b>. <small>* A gasolina é uma mistura: o valor é aproximado.</small></figcaption>
      </figure>
      <details class="pr-tab"><summary>Ver como tabela</summary><table><thead><tr><th scope="col">Substância</th><th scope="col">Densidade (g/mL)</th></tr></thead><tbody>${DENS.map(([n, d]) => `<tr><td>${n}</td><td>${num(d)}</td></tr>`).join("")}</tbody></table></details>
    </div>
  </div>`;
}

/* ---------- 3. temperatura × estado físico ---------- */
export const ALC = [["metano", 1, -182.5, -161.5], ["etano", 2, -182.8, -88.6], ["propano", 3, -187.7, -42.1], ["butano", 4, -138.3, -0.5],
             ["pentano", 5, -129.7, 36.1], ["hexano", 6, -95.3, 68.7], ["heptano", 7, -90.6, 98.4], ["octano", 8, -56.8, 125.7]];
const ESTADO = { s: ["🧊", "sólido"], l: ["💧", "líquido"], g: ["💨", "gás"] };
const sub = n => String(n).replace(/./g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
const formulaAlc = c => `C${c > 1 ? sub(c) : ""}H${sub(2 * c + 2)}`;
export const estadoEm = (t, tf, te) => t < tf ? "s" : t < te ? "l" : "g";
function cartoesEstado(t){
  return ALC.map(([n, c, tf, te]) => { const e = estadoEm(t, tf, te);
    return `<li class="pr-est ${e}"><span class="pr-est-ic" aria-hidden="true">${ESTADO[e][0]}</span><b>${n}</b><small>${formulaAlc(c)}</small><span class="pr-est-tx">${ESTADO[e][1]}</span></li>`; }).join("");
}
function eixoTE(t){
  const W = 340, a = -200, b = 140, x = v => 14 + (v - a) / (b - a) * (W - 28);
  const pts = ALC.map(([n, , , te], k) => { const cima = k % 2 === 0;
    return `<circle cx="${x(te)}" cy="40" r="4.5" fill="#e77b2e" stroke="var(--cartao)" stroke-width="2"/><text x="${x(te)}" y="${cima ? 26 : 62}" text-anchor="middle" class="pr-val">${n.slice(0, 4)}.</text>`; }).join("");
  return `<svg viewBox="0 0 ${W} 92" class="pr-eixo-te" role="img" aria-label="Temperaturas de ebulição numa linha de menos 200 a 140 graus. A linha azul marca a temperatura escolhida, ${num(t)} graus.">
    <line x1="14" y1="40" x2="${W - 14}" y2="40" stroke="var(--borda)" stroke-width="3"/>
    ${[-200, -150, -100, -50, 0, 50, 100].map(v => `<line x1="${x(v)}" y1="36" x2="${x(v)}" y2="44" stroke="var(--suave)"/><text x="${x(v)}" y="84" text-anchor="middle" class="pr-eixo">${num(v)}</text>`).join("")}
    ${pts}
    <line class="pr-cursor" x1="${x(t)}" y1="8" x2="${x(t)}" y2="70" stroke="#4f8ef7" stroke-width="2.5"/>
  </svg>`;
}
export function estadoFisico(){
  const t = 25;
  return `<div class="pr-info pr-termo" data-termo>
    <div class="pr-bloco">
      <h3 class="pr-h">🌡️ Mude a temperatura e veja o estado de cada alcano</h3>
      <label class="pr-slider">Temperatura: <output data-t>${t} °C</output>
        <input type="range" min="-200" max="140" step="1" value="${t}" data-pr="temp" aria-valuetext="${t} graus Celsius"></label>
      <p class="pr-pre">${[["❄️ −190 °C", -190], ["🧊 −100 °C", -100], ["🏔️ −40 °C", -40], ["🏠 25 °C", 25], ["♨️ 100 °C", 100]].map(([r, v]) => `<button type="button" class="bt mini" data-pr="tpre" data-v="${v}">${r}</button>`).join(" ")}</p>
      <ul class="pr-ests" data-ests aria-live="polite">${cartoesEstado(t)}</ul>
      <div data-eixo>${eixoTE(t)}</div>
      <p class="pr-nota">Pontos laranja: temperatura de ebulição (TE) a 1 atm. À esquerda da linha azul, o alcano já ferveu e virou gás.</p>
      <p class="pr-res" data-frase aria-live="polite">${frase(t)}</p>
    </div>
  </div>`;
}
function frase(t){
  const g = ALC.filter(([, , tf, te]) => estadoEm(t, tf, te) === "g").map(a => a[0]), s = ALC.filter(([, , tf, te]) => estadoEm(t, tf, te) === "s").map(a => a[0]);
  if (t === 25) return "A 25 °C (temperatura ambiente), do metano ao butano tudo é gás, como no botijão de GLP. Do pentano em diante, líquido, como na gasolina.";
  if (!g.length) return `A ${num(t)} °C nenhum desses alcanos ferve${s.length ? `, e ${s.join(", ")} já ${s.length > 1 ? "estão" : "está"} sólido${s.length > 1 ? "s" : ""}` : ""}.`;
  if (g.length === ALC.length) return `A ${num(t)} °C todos já ferveram: são gases.`;
  return `A ${num(t)} °C são gases: ${g.join(", ")}. ${s.length ? `Sólidos: ${s.join(", ")}.` : ""} Quanto maior a cadeia, mais alta a temperatura de ebulição.`;
}

/* faixa do número de carbonos (petróleo) */
export function faixasPetroleo(){
  const F = [["GNV", "1–2", "g", "gás natural veicular"], ["GLP", "3–4", "g", "gás de cozinha"], ["Gasolina", "5–12", "l", "carros"], ["Querosene", "10–16", "l", "aviões"], ["Diesel", "14–20", "l", "caminhões e ônibus"], ["Parafina", "20 ou mais", "s", "velas"]];
  return `<figure class="pr-faixas">
    <ol class="pr-faixa">${F.map(([n, c, e, u]) => `<li class="${e}"><span class="pr-est-ic" aria-hidden="true">${ESTADO[e][0]}</span><b>${n}</b><span>C${c}</span><small>${u}</small><em>${ESTADO[e][1]}</em></li>`).join("")}</ol>
    <figcaption>Do petróleo, pelo número de carbonos, a 25 °C. Quanto mais carbonos, mais pesado e menos volátil. <small>Faixas aproximadas: elas se sobrepõem.</small></figcaption>
  </figure>`;
}

/* ---------- 4. forças de London ---------- */
export function london(){
  const zig = (x, y) => { let d = `M${x} ${y}`; for (let k = 1; k <= 5; k++) d += ` L${x + k * 22} ${y + (k % 2 ? -10 : 0)}`; return d; };
  const contatos = [...Array(6)].map((_, k) => `<line x1="${20 + k * 22}" y1="${k % 2 ? 46 : 56}" x2="${20 + k * 22}" y2="${k % 2 ? 74 : 84}" stroke="#e77b2e" stroke-width="2" stroke-dasharray="2 3"/>`).join("");
  return `<div class="pr-info"><div class="pr-bloco pr-london">
    <figure><svg viewBox="0 0 160 120" role="img" aria-label="Duas cadeias de pentano lado a lado, com muitos pontos de contato entre elas.">
      <path d="${zig(20, 56)}" fill="none" stroke="#6b7a8c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${zig(20, 94)}" fill="none" stroke="#6b7a8c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>${contatos}
    </svg><figcaption><b>Pentano</b> (comprido): muito contato → forças maiores → ferve a <b>36,1 °C</b>.</figcaption></figure>
    <figure><svg viewBox="0 0 160 120" role="img" aria-label="Duas moléculas quase esféricas de dimetilpropano encostadas em um só ponto.">
      <circle cx="52" cy="60" r="34" fill="#6b7a8c"/><circle cx="120" cy="60" r="34" fill="#6b7a8c" opacity=".85"/>
      <line x1="84" y1="56" x2="88" y2="56" stroke="#e77b2e" stroke-width="3"/><line x1="84" y1="64" x2="88" y2="64" stroke="#e77b2e" stroke-width="3"/>
    </svg><figcaption><b>2,2-dimetilpropano</b> (quase uma bola): pouco contato → forças menores → ferve a <b>9,5 °C</b>.</figcaption></figure>
    <p class="pr-regra">🔑 Mesma fórmula (C₅H₁₂), mais contato = <b>maior TE</b>. Cadeia maior = <b>maior TE</b>. Mais ramos = <b>menor TE</b>.</p>
  </div></div>`;
}

/* ---------- 5. combustão ---------- */
export const COMB = {
  completa: { rot: "🔵 Muito oxigênio", reac: [[1, "CH₄"], [2, "O₂"]], prod: [[1, "CO₂"], [2, "H₂O"]], at: { C: 1, H: 4, O: 4 }, chama: "azul",
    txt: "<b>Combustão completa:</b> chama azul, que aquece mais. Forma gás carbônico (CO₂) e água. É o que se quer no fogão e no motor." },
  incompleta: { rot: "🟡 Pouco oxigênio", reac: [[2, "CH₄"], [3, "O₂"]], prod: [[2, "CO"], [4, "H₂O"]], at: { C: 2, H: 8, O: 6 }, chama: "amarela",
    txt: "<b>Combustão incompleta:</b> chama amarelada. Forma <b>monóxido de carbono (CO)</b>, um gás sem cor e sem cheiro que é <b>tóxico</b>. Por isso aquecedor a gás nunca fica em banheiro fechado." },
  fuligem: { rot: "⚫ Quase sem oxigênio", reac: [[1, "CH₄"], [1, "O₂"]], prod: [[1, "C"], [2, "H₂O"]], at: { C: 1, H: 4, O: 2 }, chama: "fuligem",
    txt: "<b>Muito pouco oxigênio:</b> chama alaranjada que solta <b>fuligem</b> (carbono, C). É a fumaça preta e a panela que fica preta no fundo." }
};
function chama(tipo){
  const cor = { azul: ["#4f8ef7", "#9cc3ff"], amarela: ["#f5a524", "#ffe08a"], fuligem: ["#e8692c", "#f7b548"] }[tipo];
  return `<svg viewBox="0 0 120 150" class="pr-chama ${tipo}" role="img" aria-label="Chama ${tipo === "fuligem" ? "alaranjada soltando fumaça preta" : tipo}">
    ${tipo === "fuligem" ? `<g class="pr-fumaca">${[0, 1, 2, 3].map(k => `<circle cx="${52 + k * 6}" cy="${30 - k * 6}" r="${7 + k * 2}" fill="#333" opacity=".55"/>`).join("")}</g>` : ""}
    <path class="pr-fogo" d="M60 30 C80 60 88 80 84 100 C80 122 40 122 36 100 C32 82 46 66 60 30 Z" fill="${cor[0]}"/>
    <path class="pr-fogo2" d="M60 62 C70 78 72 90 70 102 C68 114 52 114 50 102 C48 92 54 82 60 62 Z" fill="${cor[1]}"/>
    <rect x="30" y="122" width="60" height="10" rx="3" fill="#6b7a8c"/><rect x="54" y="132" width="12" height="16" fill="#6b7a8c"/>
  </svg>`;
}
function combustaoCorpo(k){
  const c = COMB[k], lado = l => l.map(([n, f]) => `${n > 1 ? n + " " : ""}${f}`).join(" + ");
  return `${chama(c.chama)}<div class="pr-comb-tx">
    <p class="pr-eq" aria-label="Equação: ${lado(c.reac)} produz ${lado(c.prod)}">${lado(c.reac)} → ${lado(c.prod)}</p>
    <p>${c.txt}</p>
    <table class="pr-atomos"><caption>Conferindo os átomos (nada se perde)</caption><thead><tr><th scope="col">Átomo</th><th scope="col">Antes</th><th scope="col">Depois</th></tr></thead>
    <tbody>${Object.entries(c.at).map(([a, n]) => `<tr><td>${a}</td><td>${n}</td><td>${n} ✅</td></tr>`).join("")}</tbody></table></div>`;
}
export function combustao(){
  return `<div class="pr-info"><div class="pr-bloco" data-comb>
    <h3 class="pr-h">🔥 Regule o oxigênio e veja a chama do metano (gás natural)</h3>
    <p class="pr-pre" role="group" aria-label="Quantidade de oxigênio">${Object.entries(COMB).map(([k, c], i) => `<button type="button" class="bt mini" data-pr="comb" data-k="${k}" aria-pressed="${i === 0}">${c.rot}</button>`).join(" ")}</p>
    <div class="pr-comb" data-comb-corpo aria-live="polite">${combustaoCorpo("completa")}</div>
  </div></div>`;
}

/* ---------- 6. ambiente ---------- */
export function ambiente(){
  const C = [
    ["🌍", "Efeito estufa", "Queimar gasolina, diesel e gás lança CO₂, que segura o calor na atmosfera e aquece o planeta.", "combustível → queima → CO₂ → mais calor retido"],
    ["🫁", "Saúde", "A queima incompleta solta CO (tóxico) e fuligem, que irritam os pulmões nas cidades com muito trânsito.", "pouco O₂ → CO + fuligem → ar poluído"],
    ["🌊", "Manchas de petróleo", "O petróleo boia (é menos denso) e cobre a água: tira a luz e o oxigênio dos peixes e gruda nas penas das aves.", "vazamento → mancha na superfície → vida marinha em risco"],
    ["🐄", "Metano", "O metano também é gás de efeito estufa. Sai de aterros de lixo, da pecuária e de vazamentos de gás natural.", "aterros, pecuária, vazamentos → CH₄ → estufa"],
    ["♻️", "O que dá para fazer", "Regular fogões e motores, usar transporte coletivo, aproveitar o biogás dos aterros e trocar parte dos fósseis por fontes renováveis.", "menos queima → menos CO₂ e CO"]
  ];
  return `<ul class="pr-amb">${C.map(([ic, t, tx, fl]) => `<li><span class="pr-amb-ic" aria-hidden="true">${ic}</span><b>${t}</b><p>${tx}</p><small>${fl}</small></li>`).join("")}</ul>`;
}

/* ---------- resumo visual ---------- */
export function resumo(){
  const R = [["⚖️", "Apolares", "não se misturam com a água"], ["🛟", "Boiam", "menos densos que a água"], ["📏", "Cadeia maior", "TE maior"], ["🌿", "Mais ramos", "TE menor"], ["💨", "Até 4 C", "gases a 25 °C"], ["🔥", "Queimam", "CO₂ + H₂O (ou CO e fuligem)"]];
  return `<ul class="pr-resumo">${R.map(([i, a, b]) => `<li><span aria-hidden="true">${i}</span><b>${a}</b><small>${b}</small></li>`).join("")}</ul>`;
}

/* ---------- interações (uma vez, por delegação) ---------- */
const semMov = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-movimento");
function porTemp(box, t){
  t = Math.max(-200, Math.min(140, Math.round(t)));
  const r = box.querySelector('[data-pr="temp"]'); r.value = t; r.setAttribute("aria-valuetext", `${t} graus Celsius`);
  box.querySelector("[data-t]").textContent = `${num(t)} °C`;
  box.querySelector("[data-ests]").innerHTML = cartoesEstado(t);
  box.querySelector("[data-eixo]").innerHTML = eixoTE(t);
  box.querySelector("[data-frase]").textContent = frase(t);
}
if (typeof document !== "undefined" && !window.__prLigado) {
  window.__prLigado = true;
  document.addEventListener("input", e => { const r = e.target.closest?.('[data-pr="temp"]'); if (r) porTemp(r.closest("[data-termo]"), Number(r.value)); });
  document.addEventListener("click", e => {
    const b = e.target.closest?.("[data-pr]"); if (!b) return;
    if (b.dataset.pr === "tpre") porTemp(b.closest("[data-termo]"), Number(b.dataset.v));
    if (b.dataset.pr === "comb") {
      const box = b.closest("[data-comb]");
      box.querySelectorAll('[data-pr="comb"]').forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      box.querySelector("[data-comb-corpo]").innerHTML = combustaoCorpo(b.dataset.k);
    }
    if (b.dataset.pr === "agitar") {
      const box = b.closest(".pr-bloco"), res = box.querySelector(".pr-res"), tubos = box.querySelectorAll(".pr-tubo");
      tubos.forEach(t => t.classList.add("agitado"));
      res.textContent = "Agitando…";
      setTimeout(() => { tubos.forEach(t => t.classList.remove("agitado")); res.textContent = "Pronto: água e hexano se separaram de novo em duas fases (o hexano por cima). Hexano e octano continuam numa fase só."; }, semMov() ? 0 : 1800);
    }
  });
}
