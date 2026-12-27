/* =========================================================
   RoletasLab 3D · a roleta (vem das Roletas dos Hidrocarbonetos)
   O sorteio vem primeiro (crypto.getRandomValues, sem viés) e só depois a animação leva o setor
   sorteado até a seta: girar mais rápido, mais devagar ou sem movimento não muda o resultado.
   As quatro roletas reproduzem os Apêndices A a D do Capítulo 13 (cores, ordem e textos); as três
   primeiras são iguais às do Capítulo 10.
   ========================================================= */

/* número inteiro sem viés entre 0 e n-1 (rejeita o resto da divisão) */
export function sortear(n) {
  const c = globalThis.crypto;
  if (!c || !c.getRandomValues) return Math.floor(Math.random() * n);
  const lim = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1);
  do c.getRandomValues(b); while (b[0] >= lim);
  return b[0] % n;
}

/* Setores no sentido horário, a partir do topo (12 horas), como nos apêndices do capítulo.
   "escuro" diz se o texto vai branco (fundo escuro) ou quase preto (fundo claro): contraste AA. */
export const ROLETAS = {
  prefixos: {
    id: "prefixos", n: 1, titulo: "Roleta 01 · Prefixos", pergunta: "Quantos carbonos tem a cadeia?",
    setores: [
      { v: 8, rotulo: "8C", fala: "8 carbonos, prefixo oct", cor: "#0b84c6", escuro: true },
      { v: 1, rotulo: "1C", fala: "1 carbono, prefixo met", cor: "#ffe600", escuro: false },
      { v: 2, rotulo: "2C", fala: "2 carbonos, prefixo et", cor: "#00913f", escuro: true },
      { v: 3, rotulo: "3C", fala: "3 carbonos, prefixo prop", cor: "#ec5a6e", escuro: false },
      { v: 4, rotulo: "4C", fala: "4 carbonos, prefixo but", cor: "#f08a24", escuro: false },
      { v: 5, rotulo: "5C", fala: "5 carbonos, prefixo pent", cor: "#3d2b7c", escuro: true },
      { v: 6, rotulo: "6C", fala: "6 carbonos, prefixo hex", cor: "#e3302f", escuro: true },
      { v: 7, rotulo: "7C", fala: "7 carbonos, prefixo hept", cor: "#874b7d", escuro: true }
    ]
  },
  // 2ª etapa: a cadeia principal precisa de pelo menos 3 carbonos para ter onde prender um ramo
  cadeia2: {
    id: "prefixos", n: 1, titulo: "Roleta 01 · Cadeia principal (2ª etapa)", pergunta: "Quantos carbonos tem a cadeia principal?",
    setores: [3, 4, 5, 6, 7, 8].map(v => ({ v, rotulo: v + "C", fala: `${v} carbonos, prefixo ${["", "met", "et", "prop", "but", "pent", "hex", "hept", "oct"][v]}`,
      cor: { 3: "#ec5a6e", 4: "#f08a24", 5: "#3d2b7c", 6: "#e3302f", 7: "#874b7d", 8: "#0b84c6" }[v], escuro: v >= 5 }))
  },
  infixos: {
    id: "infixos", n: 2, titulo: "Roleta 02 · Infixos", pergunta: "Que ligação há entre os carbonos?",
    setores: [
      { v: "in", rotulo: "in", fala: "in, ligação tripla", cor: "#5f9ea0", escuro: false },
      { v: "gire", rotulo: "GIRE NOVAMENTE", fala: "gire novamente", cor: "#1a1a1a", escuro: true },
      { v: "an", rotulo: "an", fala: "an, ligação simples", cor: "#f08378", escuro: false },
      { v: "en", rotulo: "en", fala: "en, ligação dupla", cor: "#a4c639", escuro: false },
      { v: "in", rotulo: "in", fala: "in, ligação tripla", cor: "#9b2a7f", escuro: true },
      { v: "gire", rotulo: "GIRE NOVAMENTE", fala: "gire novamente", cor: "#1a1a1a", escuro: true },
      { v: "an", rotulo: "an", fala: "an, ligação simples", cor: "#ffea00", escuro: false },
      { v: "en", rotulo: "en", fala: "en, ligação dupla", cor: "#9fd0ea", escuro: false }
    ]
  },
  // roleta 04 (Apêndice D do Capítulo 13): no sentido horário a partir do topo
  funcao: {
    id: "funcao", n: 4, titulo: "Roleta 04 · Grupo funcional", pergunta: "Que função nitrogenada entra na cadeia?",
    setores: ["nitro", "amida", "nitrila", "amina", "nitro", "amida", "nitrila", "amina"].map(v => ({ v,
      rotulo: { nitro: "Nitrocompostos", amida: "Amidas", nitrila: "Nitrilas", amina: "Aminas" }[v],
      fala: { nitro: "nitrocompostos, grupo NO2", amida: "amidas, grupo CONH2", nitrila: "nitrilas, grupo C triplo N", amina: "aminas, grupo NH2" }[v],
      cor: { nitro: "#e3302f", amida: "#00913f", nitrila: "#0b84c6", amina: "#ffe600" }[v], escuro: v !== "amina" }))
  },
  ramos: {
    id: "ramos", n: 3, titulo: "Roleta 03 · Ramificações", pergunta: "Quantos ramos (radicais) entram na cadeia?",
    setores: Array.from({ length: 8 }, (_, i) => i % 2 === 0
      ? { v: 1, rotulo: "01 Radical", fala: "uma ramificação", cor: "#f0802d", escuro: false }
      : { v: 2, rotulo: "02 Radicais", fala: "duas ramificações", cor: "#3d2a75", escuro: true })
  }
};

const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-movimento");
const NS = "http://www.w3.org/2000/svg";
let somLigado = true;   // ligado por padrão; o botão 🔊 do topo desliga (e o jogo lembra)
try { somLigado = localStorage.getItem("nitrogenadas_roletas_som") !== "0"; } catch (e) {}
export const som = { get ligado() { return somLigado; }, alternar() { somLigado = !somLigado; try { localStorage.setItem("nitrogenadas_roletas_som", somLigado ? "1" : "0"); } catch (e) {} return somLigado; } };
let ctxAudio = null;
function tique(freq = 660, dur = 0.06, vol = 0.08, forma = "sine") {
  if (!somLigado) return;
  try {
    ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
    if (ctxAudio.state === "suspended") ctxAudio.resume();
    const o = ctxAudio.createOscillator(), g = ctxAudio.createGain(), t0 = ctxAudio.currentTime;
    o.type = forma; o.frequency.value = freq; g.gain.setValueAtTime(vol, t0); o.connect(g); g.connect(ctxAudio.destination);
    o.start(t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.stop(t0 + dur + 0.02);
  } catch (e) {}
}
/* catraca: um clique cada vez que uma divisa entre fatias passa pela seta (desacelera junto com a roleta) */
const clique = () => tique(1500 + Math.random() * 300, 0.03, 0.14, "triangle");
const final = () => { tique(660, 0.16, 0.12); setTimeout(() => tique(990, 0.32, 0.12), 140); };
const anguloDe = el => { const m = getComputedStyle(el).transform; if (!m || m === "none") return 0; const v = m.match(/matrix\(([^)]+)\)/)[1].split(",").map(Number); return Math.atan2(v[1], v[0]) * 180 / Math.PI; };

/* desenha o disco da roleta (SVG) com textos ao longo do raio, como no jogo impresso */
export function discoSVG(R, tam = 280) {
  const N = R.setores.length, a = 360 / N, r = 100;
  const ponto = (ang, raio) => { const t = (ang - 90) * Math.PI / 180; return [raio * Math.cos(t), raio * Math.sin(t)]; };
  let s = "";
  R.setores.forEach((x, i) => {
    const [x1, y1] = ponto(i * a, r), [x2, y2] = ponto((i + 1) * a, r);
    s += `<path d="M0 0L${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z" fill="${x.cor}" stroke="#111" stroke-width="1.6"/>`;
    const meio = (i + 0.5) * a, longo = x.rotulo.length > 4, fs = longo ? (x.rotulo.length > 10 ? 7.4 : 9.5) : 24;
    const [tx, ty] = ponto(meio, longo ? 62 : 66);
    const rot = meio > 180 ? meio + 90 : meio - 90;   // o texto fica de pé na metade de baixo
    const partes = x.rotulo === "GIRE NOVAMENTE" ? ["GIRE", "NOVAMENTE"] : [x.rotulo];
    s += `<text x="${tx.toFixed(2)}" y="${ty.toFixed(2)}" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(2)} ${ty.toFixed(2)})" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="900" font-family="Segoe UI,system-ui,sans-serif" fill="${x.escuro ? "#fff" : "#111"}">${partes.map((p, k) => `<tspan x="${tx.toFixed(2)}" dy="${k ? fs * 1.05 : partes.length > 1 ? -fs * 0.5 : 0}">${p}</tspan>`).join("")}</text>`;
  });
  // o átomo do centro, como no desenho original
  s += `<g fill="none" stroke="#fff" stroke-width="1.4" opacity=".9"><ellipse rx="38" ry="12"/><ellipse rx="38" ry="12" transform="rotate(60)"/><ellipse rx="38" ry="12" transform="rotate(120)"/></g><circle r="9" fill="#fff"/>`;
  return `<svg viewBox="-104 -104 208 208" width="${tam}" height="${tam}" aria-hidden="true" focusable="false"><g class="disco">${s}</g></svg>`;
}

/* Cria a roleta dentro de "el". aoSortear(setor, índice) roda depois que ela para.
   Devolve { girar, desabilitar, el } — girar() devolve uma Promise com o setor sorteado. */
export function criarRoleta(el, R, { aoSortear = () => {}, anunciar = () => {}, ler = () => {}, rotuloBotao = "🎯 Girar", tam = 260 } = {}) {
  el.classList.add("roleta");
  el.innerHTML = `<div class="roleta-titulo"><b>${R.titulo}</b><small>${R.pergunta}</small></div>
    <div class="roleta-roda" style="--tam:${tam}px"><div class="roleta-seta" aria-hidden="true"></div>${discoSVG(R, tam)}</div>
    <button type="button" class="btn pri roleta-bt">${rotuloBotao}</button>
    <p class="roleta-res" aria-live="polite"></p>`;
  const disco = el.querySelector(".disco"), bt = el.querySelector(".roleta-bt"), res = el.querySelector(".roleta-res");
  let angulo = 0, girando = false;
  disco.style.transformOrigin = "0 0";
  async function girar() {
    if (girando) return null;
    girando = true; bt.disabled = true; res.textContent = "Girando…";
    const N = R.setores.length, a = 360 / N, k = sortear(N);                 // 1) sorteio
    const folga = (sortear(1000) / 1000 - 0.5) * a * 0.6;                     // 2) a seta para em algum ponto do setor
    const alvo = (360 - (k + 0.5) * a + folga + 360) % 360, atual = ((angulo % 360) + 360) % 360;
    const voltas = semMovimento() ? 0 : 4 + sortear(3);
    angulo += voltas * 360 + ((alvo - atual + 360) % 360);
    const dur = semMovimento() ? 0 : 3200;
    const tela = dur ? telaCheia() : null;                                     // a roleta vem para a tela inteira enquanto gira
    disco.style.transition = dur ? `transform ${dur}ms cubic-bezier(.12,.72,.18,1)` : "none";
    disco.style.transform = `rotate(${angulo}deg)`;
    if (dur) {
      let ultimo = null, vivo = true;
      const passo = () => { if (!vivo) return; const f = Math.floor((((anguloDe(disco) % 360) + 360) % 360) / a); if (ultimo !== null && f !== ultimo) clique(); ultimo = f; requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
      await new Promise(r => setTimeout(r, dur)); vivo = false;
    }
    const setor = R.setores[k];
    final();
    res.innerHTML = `Resultado: <b>${setor.rotulo}</b>`;
    if (tela) await tela.mostrar(setor);
    el.querySelectorAll(".disco path").forEach((p, i) => p.classList.toggle("sorteado", i === k));
    anunciar(`${R.titulo}: ${setor.fala}.`); ler(`${setor.fala}`);
    girando = false; bt.disabled = false;
    aoSortear(setor, k);
    return setor;
  }
  /* tela cheia do giro: leva o disco para uma camada por cima de tudo e o devolve depois do resultado */
  function telaCheia() {
    const roda = el.querySelector(".roleta-roda"), marca = document.createComment("roleta");
    const ov = document.createElement("div"); ov.className = "roleta-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `${R.titulo} girando`);
    ov.innerHTML = `<p class="roleta-ov-tit"><b>${R.titulo}</b><small>${R.pergunta}</small></p><div class="roleta-ov-lugar"></div><p class="roleta-ov-res" aria-live="polite">Girando…</p><button type="button" class="btn roleta-ov-sair">✕ Fechar</button>`;
    roda.replaceWith(marca); ov.querySelector(".roleta-ov-lugar").appendChild(roda); document.body.appendChild(ov); roda.getBoundingClientRect(); document.body.classList.add("roleta-cheia");
    let fechado = false, soltar = null;
    const fechar = () => { if (fechado) return; fechado = true; marca.replaceWith(roda); ov.remove(); document.body.classList.remove("roleta-cheia"); document.removeEventListener("keydown", tecla); if (soltar) soltar(); if (!bt.hidden) bt.focus(); };
    const tecla = e => { if (e.key === "Escape") fechar(); };
    document.addEventListener("keydown", tecla);
    const sair = ov.querySelector(".roleta-ov-sair"); sair.addEventListener("click", fechar); sair.focus();
    return { mostrar(setor) {
      if (fechado) return Promise.resolve();
      ov.querySelector(".roleta-ov-res").innerHTML = `Resultado: <b>${setor.rotulo}</b>`; ov.classList.add("parou"); sair.textContent = "Continuar ▶";
      return new Promise(r => { soltar = r; setTimeout(fechar, 1800); });   // 1,8 s para ler o resultado, ou toque em Continuar
    } };
  }
  bt.addEventListener("click", girar);
  return { girar, el, desabilitar(v) { bt.disabled = !!v || girando; bt.hidden = !!v; }, rotulo(t) { bt.textContent = t; } };
}
