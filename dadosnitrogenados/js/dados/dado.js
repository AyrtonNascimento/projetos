/* =========================================================
   NitrogenoDados 3D · os seis dados (vem do OxigenoDados 3D)
   O sorteio vem primeiro (crypto.getRandomValues, sem viés) e só depois a animação mostra a face sorteada:
   rolar mais rápido, mais devagar ou sem movimento não muda o resultado.
   O dado rola na tela inteira, numa mesa em 3D com física e som de cada quique (dadosoxigenados/js/dados/mesa3d.js).
   Sem WebGL, vale o cubo de CSS com seis faces, que também guarda a face sorteada para a foto (cap2d.js).
   As faces, com as cores e a posição do material original, estão em faces.js.
   ========================================================= */

import { suporta3D } from "../molecula.js";
import { faceSVG } from "./faces.js";

/* número inteiro sem viés entre 0 e n-1 (rejeita o resto da divisão) */
export function sortear(n) {
  const c = globalThis.crypto;
  if (!c || !c.getRandomValues) return Math.floor(Math.random() * n);
  const lim = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1);
  do c.getRandomValues(b); while (b[0] >= lim);
  return b[0] % n;
}

export { DADOS, ORDEM } from "./faces.js";

/* animação do dado: ligada para todos, porque rolar é o jogo (decisão da coordenação, 28/12/2026). Muitos computadores vêm com as
   animações do sistema desligadas, e o dado aparecia parado. Quem precisa de menos movimento usa o botão 🎬 ou o ♿ */
let querAnim = null;
try { querAnim = localStorage.getItem("dados_nitrogenadas_rolar"); } catch (e) {}
const semMovimento = () => document.documentElement.classList.contains("a11y-movimento") || querAnim === "0";
export const animacao = { get ligada() { return !semMovimento(); }, get presa() { return document.documentElement.classList.contains("a11y-movimento"); }, alternar() { querAnim = semMovimento() ? "1" : "0"; try { localStorage.setItem("dados_nitrogenadas_rolar", querAnim); } catch (e) {} return !semMovimento(); } };
/* a mesa 3D é a mesma do OxigenoDados 3D (Three.js), com o feltro roxo. Só é baixada quando aparece o primeiro dado */
const FELTRO = ["#7c5cd6", "#4c2a9e", "#120a2e"];
let pedida = null;
const pegarMesa = () => { if (!suporta3D()) return Promise.resolve(null); return (pedida || (pedida = import("../../../dadosoxigenados/js/dados/mesa3d.js"))).then(m => m.mesa(FELTRO)).catch(e => { console.error(e); pedida = null; return null; }); };
let somLigado = false;   // começa desligado (padrão do GEPTEC); o botão 🔊 liga
try { somLigado = localStorage.getItem("dados_nitrogenadas_som_dado") === "1"; } catch (e) {}
export const som = { get ligado() { return somLigado; }, alternar() { somLigado = !somLigado; try { localStorage.setItem("dados_nitrogenadas_som_dado", somLigado ? "1" : "0"); } catch (e) {} return somLigado; } };
let ctxAudio = null;
const audio = () => { ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)(); if (ctxAudio.state === "suspended") ctxAudio.resume(); return ctxAudio; };
/* uma batida do dado: ruído curto filtrado, como plástico na mesa */
function batida(vol = 0.25) {
  if (!somLigado) return;
  try {
    const A = audio(), t0 = A.currentTime, n = Math.floor(A.sampleRate * 0.05), buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
    s.buffer = buf; fl.type = "bandpass"; fl.frequency.value = 1800 + Math.random() * 1600; fl.Q.value = 1.4; g.gain.value = vol;
    s.connect(fl); fl.connect(g); g.connect(A.destination); s.start(t0);
  } catch (e) {}
}
function tom(freq, dur, vol = 0.1) {
  if (!somLigado) return;
  try { const A = audio(), o = A.createOscillator(), g = A.createGain(), t0 = A.currentTime; o.frequency.value = freq; g.gain.setValueAtTime(vol, t0); o.connect(g); g.connect(A.destination); o.start(t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.stop(t0 + dur + 0.02); } catch (e) {}
}
/* chacoalhar: batidas cada vez mais espaçadas, como o dado perdendo força */
function chacoalhar(dur) {
  let t = 0, k = 0; const ids = [];
  while (t < dur - 60) { const v = 0.3 - 0.2 * (t / dur); ids.push(setTimeout(() => batida(v), t)); k++; t += 45 + k * k * 4 + Math.random() * 40; }
  return () => ids.forEach(clearTimeout);
}
const final = () => { tom(660, 0.14); setTimeout(() => tom(990, 0.3), 130); };

/* rotação que põe a face i de frente */
const FRENTE = [[0, 0], [0, -90], [0, -180], [0, 90], [-90, 0], [90, 0]];
const POSE = ["rotateY(0deg)", "rotateY(90deg)", "rotateY(180deg)", "rotateY(-90deg)", "rotateX(90deg)", "rotateX(-90deg)"];
const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cuboHTML = D => `<div class="dado-cena" aria-hidden="true"><div class="dado-cubo" style="--cor:${D.cor}">${D.faces.map((x, i) => `<div class="dado-face desenhada" style="transform:${POSE[i]} translateZ(calc(var(--l) / 2))"><span class="sr">${escH(x.r)}</span><svg viewBox="0 0 100 100">${faceSVG(x)}</svg></div>`).join("")}</div></div>`;

/* cria um dado na tela. Devolve { rolar, el, desabilitar, rotulo }. aoSortear recebe { r, v, fala, escolhida? } */
export function criarDado(el, D, { aoSortear = () => {}, anunciar = () => {}, rotuloBotao = "🎲 Jogar o dado", forcar = null, girar = false } = {}) {
  el.classList.add("dado");
  el.innerHTML = `<div class="dado-titulo"><b>${D.titulo}</b><small>${D.pergunta}</small></div>
    <div class="dado-lugar">${cuboHTML(D)}<canvas class="dado-foto" aria-hidden="true" hidden></canvas></div>
    <button type="button" class="btn pri dado-bt">${rotuloBotao}</button>
    <p class="dado-res" aria-live="polite"></p><div class="dado-esc"></div>`;
  const cubo = () => el.querySelector(".dado-cubo"), bt = el.querySelector(".dado-bt"), res = el.querySelector(".dado-res"), escBox = el.querySelector(".dado-esc");
  // a inclinação fixa (para ver três faces) vem antes; a rotação que traz a face sorteada para a frente vem depois
  const INCL = "rotateX(-20deg) rotateY(26deg)", pose = () => `${INCL} rotateX(${rx}deg) rotateY(${ry}deg)`;
  let rx = 0, ry = 0, rolando = false;
  cubo().style.transform = pose();
  let face3d = 0;
  const foto = () => pegarMesa().then(async M => { if (!M || !el.isConnected) return; if (document.fonts && document.fonts.load) await document.fonts.load("800 40px Archivo").catch(() => {}); const c = el.querySelector(".dado-foto"); c.hidden = false; if (M.foto(D, face3d, c)) el.classList.add("tem-3d"); else if (!el.classList.contains("tem-3d")) c.hidden = true; });
  foto().then(() => { if (girar) esperar(); });
  /* enquanto espera ser jogado, o dado gira devagar no cartão */
  async function esperar() {
    const M = await pegarMesa(), c = el.querySelector(".dado-foto"); let antes = 0, ang = 0;
    const passo = t => {
      if (!M || M.perdido || !el.isConnected || rolando || bt.hidden) return;
      if (t - antes > 30) { const dt = Math.min(60, t - antes); antes = t; if (!semMovimento()) M.foto(D, face3d, c, ang += dt * 0.0011); }
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }
  async function rolar() {
    if (rolando) return null;
    rolando = true; bt.disabled = true; res.textContent = "Rolando…"; escBox.innerHTML = "";
    el.dispatchEvent(new CustomEvent("dado:jogar", { bubbles: true }));   // ainda dentro do clique: o navegador só aceita a tela cheia assim
    const k = forcar != null ? forcar : sortear(6);                    // 1) sorteio
    const [fx, fy] = FRENTE[k], mov = !semMovimento();
    const giroX = mov ? 2 + sortear(2) : 0, giroY = mov ? 2 + sortear(2) : 0;
    const alvo = (atual, base, voltas) => { const r = ((base - atual) % 360 + 360) % 360; return atual + voltas * 360 + r; };
    rx = alvo(rx, fx, giroX); ry = alvo(ry, fy, giroY);
    const M = await pegarMesa(), c = cubo(), dur = mov && !M ? 1900 : 0, tela = M || dur ? telaCheia(M) : null;   // pega o cubo antes: sem WebGL, a tela cheia o leva para outra camada
    if (M) { if (mov) await tela.rolar(k); else tela.parado(k); face3d = k; }
    c.style.transition = dur ? `transform ${dur}ms cubic-bezier(.15,.75,.2,1)` : "none";
    c.style.transform = pose();
    if (dur) { const parar = chacoalhar(dur); await new Promise(r => setTimeout(r, dur)); parar(); }
    const face = D.faces[k];
    final();
    res.innerHTML = `Caiu: <b>${escH(face.r)}</b>`;
    const naTela = tela ? await tela.mostrar(face) : null;
    foto(); el.querySelectorAll(".dado-face").forEach((x, i) => x.classList.toggle("sorteada", i === k));
    anunciar(`${D.titulo}: ${face.fala}.`);
    let saida = face;
    if (face.escolha) saida = naTela ? escolhida(naTela) : await escolher();
    rolando = false; bt.disabled = false;
    aoSortear(saida, k);
    return saida;
  }
  /* face "Escolha": o jogador decide o valor entre as faces de verdade desse dado (na tela cheia ou, se ela foi fechada, no cartão) */
  const opcoesHTML = () => `<div class="opcoes">${D.opcoes.map((o, i) => `<button type="button" class="btn" data-o="${i}">${escH(o.r)}</button>`).join("")}</div>`;
  function escolhida(o) {
    escBox.innerHTML = `<p>Você escolheu: <b>${escH(o.r)}</b></p>`;
    res.innerHTML = `Escolha → <b>${escH(o.r)}</b>`; anunciar(`Você escolheu ${o.fala}.`);
    return { ...o, escolhida: true };
  }
  function escolher() {
    return new Promise(r => {
      escBox.innerHTML = `<p><b>Caiu ESCOLHA:</b> você decide.</p>${opcoesHTML()}`;
      escBox.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => r(escolhida(D.opcoes[+b.dataset.o]))));
      escBox.querySelector("button").focus();
    });
  }
  /* tela cheia: a mesa 3D numa camada por cima de tudo (sem WebGL, leva o cubo de CSS e o devolve depois do resultado) */
  function telaCheia(M) {
    const lugar = el.querySelector(".dado-cena"), marca = document.createComment("dado");
    const ov = document.createElement("div"); ov.className = "dado-ov" + (M ? " com-3d" : ""); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `${D.titulo} rolando`);
    ov.style.setProperty("--cor", D.cor);
    ov.innerHTML = `<p class="dado-ov-tit"><b>${D.titulo} · ${escH(D.nome)}</b><small>${escH(D.pergunta)}</small></p><div class="dado-ov-lugar"></div><p class="dado-ov-res" aria-live="polite">Rolando…</p><button type="button" class="btn dado-ov-sair">✕ Fechar</button>`;
    if (!M) { lugar.replaceWith(marca); ov.querySelector(".dado-ov-lugar").appendChild(lugar); }
    document.body.appendChild(ov); lugar.getBoundingClientRect(); document.body.classList.add("dado-cheio");
    if (M) M.abrir(ov, D);
    ov.classList.add("rolando");
    let fechado = false, soltar = null;
    const fechar = () => { if (fechado) return; fechado = true; if (M) M.fechar(); else marca.replaceWith(lugar); ov.remove(); document.body.classList.remove("dado-cheio"); document.removeEventListener("keydown", tecla); if (soltar) soltar(); if (!bt.hidden) bt.focus(); };
    const tecla = e => { if (e.key === "Escape") fechar(); };
    document.addEventListener("keydown", tecla);
    const sair = ov.querySelector(".dado-ov-sair"); sair.addEventListener("click", fechar); sair.focus();
    ov.fechar = fechar;   // a troca de página fecha a mesa por aqui
    return { rolar: k => M.rolar(k, f => batida(0.08 + 0.3 * f)), parado: k => { if (!fechado) M.mostrarParado(k); }, mostrar(face) {
      if (fechado) return Promise.resolve(null);
      ov.classList.remove("rolando");
      ov.querySelector(".dado-ov-res").innerHTML = `Caiu: <b>${escH(face.r)}</b>`; ov.classList.add("parou"); sair.textContent = "Continuar ▶";
      return new Promise(r => {
        let o = null; soltar = () => r(o);
        if (!face.escolha) {   // tempo para ler, ou toque em Continuar. Com os botões de foto e gravação à vista, espera mais; se forem usados, só fecha no Continuar
          const cap = ov.querySelector(".cap-barra:not([hidden])"), gravando = cap && cap.querySelector('[data-c="gravar"].on'), id = setTimeout(fechar, cap && !gravando ? 6000 : M ? 2200 : 1800);
          if (cap && !gravando) ["pointerenter", "focusin", "click"].forEach(n => cap.addEventListener(n, () => clearTimeout(id), { once: true })); return;
        }
        const cx = document.createElement("div"); cx.className = "dado-ov-esc"; cx.innerHTML = `<p>Você decide:</p>${opcoesHTML()}`; sair.before(cx); sair.hidden = true;
        cx.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => { o = D.opcoes[+b.dataset.o]; fechar(); })); cx.querySelector("button").focus();
      });
    } };
  }
  bt.addEventListener("click", rolar);
  return { rolar, el, desabilitar(v) { bt.disabled = !!v || rolando; bt.hidden = !!v; }, rotulo(t) { bt.textContent = t; } };
}

/* dados em 3D só para mostrar (página inicial): cada um vira de face em face, com o texto em pé. itens: [[canvas, dado]].
   Só desenha os que estão na tela e, em aparelho lento, espaça os quadros. Devolve a função que desliga */
export function vitrine(itens, aoFalhar = () => {}) {
  let vivo = true, raf = 0; const naTela = new Set(), io = new IntersectionObserver(l => l.forEach(e => e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target)), { rootMargin: "80px" });
  const PARADA = 1700, VIRADA = 900, CICLO = PARADA + VIRADA;
  (async () => {
    const M = await pegarMesa(); if (!vivo) return; if (!M) { aoFalhar(); return; }
    if (document.fonts && document.fonts.load) await document.fonts.load("800 40px Archivo").catch(() => {}); if (!vivo) return;
    itens.forEach(([c, D]) => { M.foto(D, 0, c); io.observe(c); });
    let vez = 0; const t0 = performance.now();
    const passo = t => {
      if (!vivo || M.perdido) return; raf = requestAnimationFrame(passo);
      if (t < vez || semMovimento()) return; const ini = performance.now();
      itens.forEach(([c, D], i) => { if (!naTela.has(c)) return;
        const x = Math.max(0, ini - t0 - i * 260), k = Math.floor(x / CICLO), f = Math.max(0, (x % CICLO - PARADA) / VIRADA); M.foto(D, k % 6, c, Math.sin(x / 900) * 0.16, (k + 1) % 6, f * f * (3 - 2 * f)); });
      vez = t + Math.min(400, Math.max(30, (performance.now() - ini) * 3));
    };
    raf = requestAnimationFrame(passo);
  })();
  return () => { vivo = false; cancelAnimationFrame(raf); io.disconnect(); };
}

/* planificação para imprimir (cruz com abas de cola), em milímetros */
export function planificacaoSVG(D, lado = 45) {
  const L = lado, aba = 7, pos = [[1, 1], [2, 1], [3, 1], [0, 1], [1, 0], [2, 2]];   // frente, direita, trás, esquerda, cima, baixo: a mesma cruz do material
  const ox = aba + 1, oy = 1, W = 4 * L + 2 * aba, H = 3 * L + aba + 2;
  // sete abas de cola, nos mesmos lugares do material. d: para que lado a aba sai
  const abas = [[0, 1, "e"], [1, 0, "e"], [1, 0, "d"], [3, 1, "c"], [1, 1, "b"], [3, 1, "b"], [2, 2, "b"]].map(([c, l, d]) => {
    const x = ox + c * L, y = oy + l * L, k = 5;
    return d === "e" ? `M${x} ${y}L${x - aba} ${y + k}V${y + L - k}L${x} ${y + L}Z` : d === "d" ? `M${x + L} ${y}L${x + L + aba} ${y + k}V${y + L - k}L${x + L} ${y + L}Z`
      : d === "c" ? `M${x} ${y}L${x + k} ${y - aba}H${x + L - k}L${x + L} ${y}Z` : `M${x} ${y + L}L${x + k} ${y + L + aba}H${x + L - k}L${x + L} ${y + L}Z`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" role="img" aria-label="Planificação do ${D.titulo}: faces ${D.faces.map(x => x.r).join(", ")}">
    ${abas.map(d => `<path d="${d}" fill="#fff" stroke="#111" stroke-width=".5" stroke-dasharray="2 1.5"/>`).join("")}
    ${D.faces.map((x, i) => faceSVG(x, ox + pos[i][0] * L, oy + pos[i][1] * L, L)).join("")}
    <g font-family="Arial" font-size="4.4" font-weight="700" fill="#111"><path d="M${ox} ${oy + 2.45 * L}h22" stroke="#111" stroke-width=".7" stroke-dasharray="2 1.5"/><text x="${ox + 25}" y="${oy + 2.45 * L + 1.5}">Recortar</text><path d="M${ox} ${oy + 2.65 * L}h22" stroke="#111" stroke-width=".7"/><text x="${ox + 25}" y="${oy + 2.65 * L + 1.5}">Dobrar</text><text x="${ox}" y="${oy + 2.88 * L}" font-size="3.6">${D.titulo} · ${escH(D.nome)}</text></g>
  </svg>`;
}
