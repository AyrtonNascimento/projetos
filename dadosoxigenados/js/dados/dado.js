/* =========================================================
   OxigenoDados 3D · os sete dados do Capítulo 11
   Cada dado é um cubo 3D feito em CSS (seis faces de verdade). O sorteio vem primeiro
   (crypto.getRandomValues, sem viés) e só depois a animação leva a face sorteada para a frente:
   rolar mais rápido, mais devagar ou sem movimento não muda o resultado.
   Enquanto rola, o dado vem para a tela inteira e faz o som de dado chacoalhando.
   As faces e as cores seguem as planificações do capítulo (dados 01 a 07); a face Escolha é preta.
   ========================================================= */

/* número inteiro sem viés entre 0 e n-1 (rejeita o resto da divisão) */
export function sortear(n) {
  const c = globalThis.crypto;
  if (!c || !c.getRandomValues) return Math.floor(Math.random() * n);
  const lim = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1);
  do c.getRandomValues(b); while (b[0] >= lim);
  return b[0] % n;
}

const ESC = { r: "Escolha", escolha: true, fala: "Escolha: você decide" };
const f = (r, v, fala) => ({ r, v, fala: fala || r });
/* faces na ordem: frente, direita, trás, esquerda, cima, baixo */
export const DADOS = {
  d01: { id: "d01", titulo: "Dado 01", nome: "Dado indicador", pergunta: "Qual dado você joga depois?", cor: "#5fb7b8", faces: [f("1", 1, "face 1"), f("2", 2, "face 2"), f("1", 1, "face 1"), f("2", 2, "face 2"), f("1", 1, "face 1"), f("2", 2, "face 2")] },
  d02: { id: "d02", titulo: "Dado 02", nome: "Carbonos de 1 a 4", pergunta: "Quantos carbonos?", cor: "#9bc54f", faces: [f("1C", 1, "1 carbono"), f("2C", 2, "2 carbonos"), ESC, f("3C", 3, "3 carbonos"), f("4C", 4, "4 carbonos"), ESC], opcoes: [f("1C", 1, "1 carbono"), f("2C", 2, "2 carbonos"), f("3C", 3, "3 carbonos"), f("4C", 4, "4 carbonos")] },
  d03: { id: "d03", titulo: "Dado 03", nome: "Carbonos de 5 a 8", pergunta: "Quantos carbonos?", cor: "#9bc54f", faces: [f("5C", 5, "5 carbonos"), f("6C", 6, "6 carbonos"), ESC, f("7C", 7, "7 carbonos"), f("8C", 8, "8 carbonos"), ESC], opcoes: [f("5C", 5, "5 carbonos"), f("6C", 6, "6 carbonos"), f("7C", 7, "7 carbonos"), f("8C", 8, "8 carbonos")] },
  d04: { id: "d04", titulo: "Dado 04", nome: "Tipo de ligação", pergunta: "Que ligação entre os carbonos?", cor: "#f08a3c", faces: [f("an", "an", "an, ligação simples"), f("en", "en", "en, ligação dupla"), f("in", "in", "in, ligação tripla"), f("an", "an", "an, ligação simples"), f("en", "en", "en, ligação dupla"), f("in", "in", "in, ligação tripla")] },
  d05: { id: "d05", titulo: "Dado 05", nome: "Número de radicais", pergunta: "Quantos radicais?", cor: "#e0453c", faces: [f("1", 1, "1 radical"), f("2", 2, "2 radicais"), f("3", 3, "3 radicais"), f("1", 1, "1 radical"), f("2", 2, "2 radicais"), f("3", 3, "3 radicais")] },
  d06: { id: "d06", titulo: "Dado 06", nome: "Funções (F)", pergunta: "Qual função oxigenada?", cor: "#e0453c", faces: [f("Fenóis", "fenol"), f("Aldeídos", "aldeido"), ESC, f("Ácidos", "acido", "Ácidos carboxílicos"), f("Cetonas", "cetona"), ESC], opcoes: [f("Fenóis", "fenol"), f("Aldeídos", "aldeido"), f("Ácidos", "acido", "Ácidos carboxílicos"), f("Cetonas", "cetona")] },
  d07: { id: "d07", titulo: "Dado 07", nome: "Funções (G)", pergunta: "Qual função oxigenada?", cor: "#e0453c", faces: [f("Álcool", "alcool", "Álcoois"), f("Ésteres", "ester"), ESC, f("Éteres", "eter"), f("Sais", "sal", "Sais de ácido carboxílico"), ESC], opcoes: [f("Álcool", "alcool", "Álcoois"), f("Ésteres", "ester"), f("Éteres", "eter"), f("Sais", "sal", "Sais de ácido carboxílico")] }
};
export const ORDEM = ["d01", "d02", "d03", "d04", "d05", "d06", "d07"];

const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-movimento");
let somLigado = true;
try { somLigado = localStorage.getItem("dados_oxigenadas_som") !== "0"; } catch (e) {}
export const som = { get ligado() { return somLigado; }, alternar() { somLigado = !somLigado; try { localStorage.setItem("dados_oxigenadas_som", somLigado ? "1" : "0"); } catch (e) {} return somLigado; } };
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
const cuboHTML = D => `<div class="dado-cena" aria-hidden="true"><div class="dado-cubo" style="--cor:${D.cor}">${D.faces.map((x, i) => `<div class="dado-face${x.escolha ? " esc" : ""}${x.r.length > 3 ? " longa" : ""}" style="transform:${POSE[i]} translateZ(calc(var(--l) / 2))"><span>${escH(x.r)}</span></div>`).join("")}</div></div>`;

/* cria um dado na tela. Devolve { rolar, el, desabilitar, rotulo }. aoSortear recebe { r, v, fala, escolhida? } */
export function criarDado(el, D, { aoSortear = () => {}, anunciar = () => {}, rotuloBotao = "🎲 Jogar o dado", forcar = null } = {}) {
  el.classList.add("dado");
  el.innerHTML = `<div class="dado-titulo"><b>${D.titulo}</b><small>${D.pergunta}</small></div>
    <div class="dado-lugar">${cuboHTML(D)}</div>
    <button type="button" class="btn pri dado-bt">${rotuloBotao}</button>
    <p class="dado-res" aria-live="polite"></p><div class="dado-esc"></div>`;
  const cubo = () => el.querySelector(".dado-cubo"), bt = el.querySelector(".dado-bt"), res = el.querySelector(".dado-res"), escBox = el.querySelector(".dado-esc");
  // a inclinação fixa (para ver três faces) vem antes; a rotação que traz a face sorteada para a frente vem depois
  const INCL = "rotateX(-20deg) rotateY(26deg)", pose = () => `${INCL} rotateX(${rx}deg) rotateY(${ry}deg)`;
  let rx = 0, ry = 0, rolando = false;
  cubo().style.transform = pose();
  async function rolar() {
    if (rolando) return null;
    rolando = true; bt.disabled = true; res.textContent = "Rolando…"; escBox.innerHTML = "";
    const k = forcar != null ? forcar : sortear(6);                    // 1) sorteio
    const [fx, fy] = FRENTE[k], mov = !semMovimento();
    const giroX = mov ? 2 + sortear(2) : 0, giroY = mov ? 2 + sortear(2) : 0;
    const alvo = (atual, base, voltas) => { const r = ((base - atual) % 360 + 360) % 360; return atual + voltas * 360 + r; };
    rx = alvo(rx, fx, giroX); ry = alvo(ry, fy, giroY);
    const c = cubo(), dur = mov ? 1900 : 0, tela = dur ? telaCheia() : null;   // pega o cubo antes: a tela cheia o leva para outra camada
    c.style.transition = dur ? `transform ${dur}ms cubic-bezier(.15,.75,.2,1)` : "none";
    c.style.transform = pose();
    if (dur) { const parar = chacoalhar(dur); await new Promise(r => setTimeout(r, dur)); parar(); }
    const face = D.faces[k];
    final();
    res.innerHTML = `Caiu: <b>${escH(face.r)}</b>`;
    if (tela) await tela.mostrar(face);
    el.querySelectorAll(".dado-face").forEach((x, i) => x.classList.toggle("sorteada", i === k));
    anunciar(`${D.titulo}: ${face.fala}.`);
    let saida = face;
    if (face.escolha) saida = await escolher();
    rolando = false; bt.disabled = false;
    aoSortear(saida, k);
    return saida;
  }
  /* face "Escolha": o jogador decide o valor entre as faces de verdade desse dado */
  function escolher() {
    return new Promise(r => {
      escBox.innerHTML = `<p><b>Caiu ESCOLHA:</b> você decide.</p><div class="opcoes">${D.opcoes.map((o, i) => `<button type="button" class="btn" data-o="${i}">${escH(o.r)}</button>`).join("")}</div>`;
      escBox.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => {
        const o = D.opcoes[+b.dataset.o]; escBox.innerHTML = `<p>Você escolheu: <b>${escH(o.r)}</b></p>`;
        res.innerHTML = `Escolha → <b>${escH(o.r)}</b>`; anunciar(`Você escolheu ${o.fala}.`);
        r({ ...o, escolhida: true });
      }));
      escBox.querySelector("button").focus();
    });
  }
  /* tela cheia: leva o dado para uma camada por cima de tudo e o devolve depois do resultado */
  function telaCheia() {
    const lugar = el.querySelector(".dado-cena"), marca = document.createComment("dado");
    const ov = document.createElement("div"); ov.className = "dado-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `${D.titulo} rolando`);
    ov.style.setProperty("--cor", D.cor);
    ov.innerHTML = `<p class="dado-ov-tit"><b>${D.titulo} · ${escH(D.nome)}</b><small>${escH(D.pergunta)}</small></p><div class="dado-ov-lugar"></div><p class="dado-ov-res" aria-live="polite">Rolando…</p><button type="button" class="btn dado-ov-sair">✕ Fechar</button>`;
    lugar.replaceWith(marca); ov.querySelector(".dado-ov-lugar").appendChild(lugar); document.body.appendChild(ov); lugar.getBoundingClientRect(); document.body.classList.add("dado-cheio");
    ov.classList.add("rolando");
    let fechado = false, soltar = null;
    const fechar = () => { if (fechado) return; fechado = true; marca.replaceWith(lugar); ov.remove(); document.body.classList.remove("dado-cheio"); document.removeEventListener("keydown", tecla); if (soltar) soltar(); if (!bt.hidden) bt.focus(); };
    const tecla = e => { if (e.key === "Escape") fechar(); };
    document.addEventListener("keydown", tecla);
    const sair = ov.querySelector(".dado-ov-sair"); sair.addEventListener("click", fechar); sair.focus();
    return { mostrar(face) {
      if (fechado) return Promise.resolve();
      ov.classList.remove("rolando");
      ov.querySelector(".dado-ov-res").innerHTML = `Caiu: <b>${escH(face.r)}</b>`; ov.classList.add("parou"); sair.textContent = "Continuar ▶";
      return new Promise(r => { soltar = r; setTimeout(fechar, 1800); });   // 1,8 s para ler, ou toque em Continuar
    } };
  }
  bt.addEventListener("click", rolar);
  return { rolar, el, desabilitar(v) { bt.disabled = !!v || rolando; bt.hidden = !!v; }, rotulo(t) { bt.textContent = t; } };
}

/* planificação para imprimir (cruz com abas de cola), em milímetros */
export function planificacaoSVG(D, lado = 45) {
  const L = lado, aba = 8, pos = [[1, 1], [2, 1], [3, 1], [0, 1], [1, 0], [1, 2]];   // frente, direita, trás, esquerda, cima, baixo
  const W = 4 * L + 2 * aba, H = 3 * L + 2 * aba, ox = 2, oy = aba;
  // abas de cola: em cima e embaixo das faces esquerda, direita e trás, e à direita da trás
  const abaC = (c, l) => { const x = ox + c * L, y = oy + l * L; return `M${x} ${y}L${x + 6} ${y - aba}L${x + L - 6} ${y - aba}L${x + L} ${y}Z`; };
  const abaB = (c, l) => { const x = ox + c * L, y = oy + (l + 1) * L; return `M${x} ${y}L${x + 6} ${y + aba}L${x + L - 6} ${y + aba}L${x + L} ${y}Z`; };
  const abaD = (c, l) => { const x = ox + (c + 1) * L, y = oy + l * L; return `M${x} ${y}L${x + aba} ${y + 6}L${x + aba} ${y + L - 6}L${x} ${y + L}Z`; };
  const abas = [abaC(0, 1), abaC(2, 1), abaC(3, 1), abaB(0, 1), abaB(2, 1), abaB(3, 1), abaD(3, 1)];
  const tam = r => r.length > 6 ? L * 0.16 : r.length > 3 ? L * 0.22 : L * 0.38;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" role="img" aria-label="Planificação do ${D.titulo}">
    ${abas.map(d => `<path d="${d}" fill="#e5e7eb" stroke="#475569" stroke-width=".3" stroke-dasharray="1.5 1"/>`).join("")}
    ${D.faces.map((x, i) => { const [c, l] = pos[i], X = ox + c * L, Y = oy + l * L; return `<rect x="${X}" y="${Y}" width="${L}" height="${L}" fill="${x.escolha ? "#1b1b1b" : D.cor}" stroke="#111" stroke-width=".4"/><text x="${X + L / 2}" y="${Y + L / 2}" text-anchor="middle" dominant-baseline="central" font-family="Archivo,Arial,sans-serif" font-weight="800" font-size="${tam(x.r).toFixed(1)}" fill="${x.escolha ? "#fff" : "#111"}">${escH(x.r)}</text>`; }).join("")}
    <text x="${ox + 2.5 * L}" y="${oy + 2.6 * L}" text-anchor="middle" font-family="Arial" font-size="3.4" fill="#475569">${D.titulo} · dobre nas linhas</text>
  </svg>`;
}
