/* =========================================================
   GEPTEC · kit dos jogos de dados em 3D
   O formato do OxigenoDados 3D (aprovado em 28/12/2026) para qualquer jogo de dados do portal:
   - nos cartões, cada dado aparece em 3D e vira de face em face até ser jogado; depois mostra a face que caiu;
   - ao jogar, o dado rola na tela inteira, na mesa com física (dadosoxigenados/js/dados/mesa3d.js), com som;
   - foto e gravação (captura.js, só administrador) no jogo e dentro da tela cheia.
   O sorteio é do jogo: o kit só mostra a face que recebeu. O dado gira para todos, mesmo com as animações do
   sistema desligadas; quem precisa de menos movimento usa o botão 🎬 ou o ♿.
   A página precisa do importmap com "three". Uso: veja dadospauling/js/dados3d.js.
   ========================================================= */
import { barraCaptura } from "./captura.js?v=7";

const CSS = `
.d3-lugar{display:flex;flex-direction:column;align-items:center;gap:6px;flex-shrink:0}
.d3-foto{width:var(--d3,132px);height:var(--d3,132px);display:block}
.d3-barra{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;align-items:center}
.d3-barra>button{border:1.5px solid #CBD5E1;border-radius:12px;background:#fff;color:#0F172A;font-family:inherit;font-weight:700;font-size:.85rem;min-height:44px;padding:6px 14px;cursor:pointer}
.d3-barra>button:disabled{opacity:.6;cursor:not-allowed}
@media (max-width:480px){.d3-barra>button{padding-inline:11px}.d3-barra>button span{display:none}}
.d3-cap:not(:has(.cap-barra:not([hidden]))){display:none}.d3-cap .cap-barra{display:flex;flex-wrap:wrap;gap:6px}.cap-barra[hidden]{display:none!important}
.cap-barra button{border:1.5px solid #CBD5E1;border-radius:12px;background:#fff;color:#1b2126;min-height:44px;padding:4px 12px;font-weight:700;font-size:.85rem;cursor:pointer}
.cap-barra button.on{background:#b91c1c;color:#fff;border-color:#b91c1c}
body.dado-cheio{overflow:hidden}body.dado-cheio .ga-user,body.modo-jogo .ga-user{display:none!important}
body.modo-jogo .d3-barra{position:sticky;top:0;z-index:30;padding:8px 0;pointer-events:none}body.modo-jogo .d3-barra button{pointer-events:auto;box-shadow:0 3px 12px rgba(0,0,0,.3)}
.dado-ov{position:fixed;inset:0;z-index:180;background:#041f1c;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:clamp(8px,2vh,20px);padding:max(18px,env(safe-area-inset-top)) 16px max(22px,env(safe-area-inset-bottom))}
.dado-ov-3d{position:absolute;inset:0;width:100%;height:100%;display:block}.dado-ov>:not(canvas){position:relative;z-index:1}
.dado-ov :is(p,small){text-shadow:0 2px 10px #000,0 0 3px #000}
.dado-ov-tit{margin:0;text-align:center;display:flex;flex-direction:column;gap:2px;font-size:clamp(1.1rem,4.5vw,1.6rem)}.dado-ov-tit small{font-size:.75em;font-weight:600}
.dado-ov-vao{flex:1;pointer-events:none}
.dado-ov-res{margin:0;font-size:clamp(1.3rem,6vw,2.2rem);line-height:1.3;font-weight:800;text-align:center}.dado-ov.parou .dado-ov-res{color:#fde047}
.dado-ov-nota{margin:0;max-width:44rem;text-align:center;font-weight:700;font-size:1.05rem}.dado-ov-nota:empty{display:none}
.dado-ov-esc{text-align:center}.dado-ov-esc p{margin:0 0 8px;font-weight:700;font-size:1.15rem}.dado-ov-esc div{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:46rem}
.dado-ov-bt{border:2px solid #fff;border-radius:12px;background:#fff;color:#14060a;min-width:56px;min-height:48px;padding:6px 16px;font-family:inherit;font-weight:800;font-size:1.05rem;cursor:pointer}.dado-ov-bt[hidden]{display:none}
:is(.dado-ov,.d3-barra) button:focus-visible{outline:3px solid #f59e0b;outline-offset:3px}
.dado-ov>.cap-barra{position:absolute;z-index:3;top:max(14px,env(safe-area-inset-top));right:14px;display:flex;flex-wrap:wrap;gap:6px}
@media (max-width:760px){.dado-ov>.cap-barra{top:calc(max(18px,env(safe-area-inset-top)) + 68px);left:10px;right:10px;justify-content:center}}
@media print{.d3-barra,.dado-ov{display:none!important}}`;

const espera = ms => new Promise(r => setTimeout(r, ms));
function suporta3D() { try { const c = document.createElement("canvas"), g = c.getContext("webgl2"), x = g && g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return !!g; } catch (e) { return false; } }

/* id: prefixo do que fica guardado no aparelho e do nome dos arquivos; marca: "Plataforma · Instituição"; titulo: nome do jogo na foto;
   barra: elemento que recebe os botões; dados: { chave: { D, lugar, valor } }, com D = { id, titulo, nome, pergunta, cor, tinta, faces: [{ r, escolha?, cor? }] },
   lugar = o quadradinho antigo do dado (o 3D entra acima dele) e valor = elemento com o resultado ("?" = ainda não jogado);
   legenda(): texto do andamento, para a foto. Devolve { rolar } ou null (sem WebGL: o jogo continua com os dados planos) */
export async function kitDados({ id, marca, titulo, barra, dados, legenda = () => "" }) {
  if (!suporta3D()) return null;
  const { mesa } = await import("./dadosoxigenados/js/dados/mesa3d.js"); mesa();
  if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load("800 40px Inter").catch(() => {}), espera(1500)]);
  const est = document.createElement("style"); est.textContent = CSS; document.head.appendChild(est);
  const ler = k => { try { return localStorage.getItem(id + "_" + k); } catch (e) { return null; } }, guardar = (k, v) => { try { localStorage.setItem(id + "_" + k, v ? "1" : "0"); } catch (e) {} };

  /* ---------- preferências, som e botões ---------- */
  let anim = ler("rolar") !== "0", som = ler("som") !== "0", recusou = false, A = null;
  const presa = () => document.documentElement.classList.contains("a11y-movimento"), mexe = () => anim && !presa();
  const audio = () => { A = A || new (window.AudioContext || window.webkitAudioContext)(); if (A.state === "suspended") A.resume(); return A; };
  function batida(vol) {
    if (!som) return;
    try {
      const a = audio(), n = Math.floor(a.sampleRate * 0.05), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; f.type = "bandpass"; f.frequency.value = 1800 + Math.random() * 1600; f.Q.value = 1.4; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(a.destination); s.start();
    } catch (e) {}
  }
  function tom(freq, dur) { if (!som) return; try { const a = audio(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.frequency.value = freq; g.gain.setValueAtTime(0.1, t); o.connect(g); g.connect(a.destination); o.start(t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.stop(t + dur + 0.02); } catch (e) {} }

  barra.classList.add("d3-barra"); barra.setAttribute("role", "group"); barra.setAttribute("aria-label", "Tela cheia, som e animação dos dados"); barra.innerHTML = `<div class="d3-cap"></div><button type="button"></button><button type="button"></button><button type="button"></button>`;
  const [bT, bS, bA] = barra.querySelectorAll("button"), caixa = barra.querySelector(".d3-cap"), cheia = () => document.body.classList.contains("modo-jogo");
  function pintar() {
    bT.innerHTML = cheia() ? "✕ Sair<span> da tela cheia</span>" : "⛶ Tela cheia"; bT.setAttribute("aria-label", cheia() ? "Sair da tela cheia" : "Tela cheia"); bT.setAttribute("aria-pressed", String(cheia()));
    bS.innerHTML = som ? "🔊 Som<span> ligado</span>" : "🔇 Som<span> desligado</span>"; bS.setAttribute("aria-label", "Som dos dados"); bS.setAttribute("aria-pressed", String(som));
    bA.innerHTML = mexe() ? "🎬 Animação<span> ligada</span>" : "⏸️ Animação<span> desligada</span>"; bA.setAttribute("aria-label", "Animação dos dados"); bA.setAttribute("aria-pressed", String(mexe())); bA.disabled = presa(); bA.title = presa() ? "O botão ♿ está com menos movimento" : "";
  }
  /* tela cheia: no iPhone, que não libera a do navegador, o jogo ocupa a janela */
  function entrar() { document.body.classList.add("modo-jogo"); recusou = false; const h = document.documentElement, f = h.requestFullscreen || h.webkitRequestFullscreen; if (f && !document.fullscreenElement) Promise.resolve(f.call(h)).catch(() => {}); pintar(); barra.scrollIntoView({ block: "start" }); }
  function sair() { document.body.classList.remove("modo-jogo"); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); pintar(); barra.scrollIntoView({ block: "center" }); }
  bT.onclick = () => { if (cheia()) { recusou = true; sair(); } else entrar(); };
  bS.onclick = () => { som = !som; guardar("som", som); pintar(); }; bA.onclick = () => { anim = !anim; guardar("rolar", anim); pintar(); };
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && cheia()) { recusou = true; sair(); } });
  new MutationObserver(pintar).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); pintar();

  /* ---------- os dados nos cartões ---------- */
  const naTela = new Set(), io = new IntersectionObserver(l => l.forEach(e => e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target)), { rootMargin: "80px" });
  const cartoes = Object.values(dados); cartoes.forEach(c => {
    const l = document.createElement("div"); l.className = "d3-lugar"; c.foto = document.createElement("canvas"); c.foto.className = "d3-foto"; c.foto.setAttribute("aria-hidden", "true"); c.k = 0; c.feito = "";
    c.lugar.replaceWith(l); l.append(c.foto, c.lugar); io.observe(c.foto);
  });
  document.body.classList.add("tem-dados-3d");
  const PARADA = 1700, VIRADA = 900, CICLO = PARADA + VIRADA, t0 = performance.now(); let vez = 0;
  requestAnimationFrame(function passo(t) {
    requestAnimationFrame(passo); if (t < vez || document.body.classList.contains("dado-cheio")) return;
    const M = mesa(), ini = performance.now(); let girou = false;
    cartoes.forEach((c, i) => {
      if (!naTela.has(c.foto)) { if (!c.pintado && c.foto.clientWidth) c.pintado = M.foto(c.D, c.k, c.foto); return; }   // fora da tela: um retrato só, para a foto do jogo sair com todos
      if (c.valor.textContent.trim() === "?" && mexe()) {
        const x = Math.max(0, ini - t0 - i * 260), k = Math.floor(x / CICLO), f = Math.max(0, (x % CICLO - PARADA) / VIRADA); M.foto(c.D, k % 6, c.foto, Math.sin(x / 900) * 0.16, (k + 1) % 6, f * f * (3 - 2 * f)); c.feito = ""; girou = true;
      } else { const quer = c.k + "|" + c.foto.clientWidth; if (c.feito !== quer && M.foto(c.D, c.k, c.foto)) c.feito = quer; }
    });
    vez = t + (girou ? Math.min(400, Math.max(gravando() ? 100 : 30, (performance.now() - ini) * 3)) : 120);   // em aparelho lento, menos quadros
  });

  /* ---------- a jogada em tela cheia ---------- */
  /* mostra a face k do dado. opcoes: [{ v, r }] quando quem joga decide; nota: explicação curta do resultado.
     Devolve o v escolhido, ou null (sem escolha, ou tela fechada antes de escolher) */
  async function rolar(chave, k, { opcoes = null, nota = "" } = {}) {
    const c = dados[chave], D = c.D, face = D.faces[k], M = mesa(), volta = document.activeElement;
    if (!recusou && !cheia()) entrar();                                   // ainda dentro do clique: o navegador só aceita assim
    const ov = document.createElement("div"); ov.className = "dado-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", D.titulo + " rolando");
    ov.innerHTML = `<p class="dado-ov-tit"><b></b><small></small></p><div class="dado-ov-vao"></div><p class="dado-ov-res" aria-live="polite">Rolando…</p><p class="dado-ov-nota" aria-live="polite"></p><button type="button" class="dado-ov-bt">✕ Fechar</button>`;
    const q = s => ov.querySelector(s), bt = q(".dado-ov-bt"); q(".dado-ov-tit b").textContent = `${D.titulo} · ${D.nome}`; q(".dado-ov-tit small").textContent = D.pergunta;
    document.body.appendChild(ov); document.body.classList.add("dado-cheio"); acompanhar(); M.abrir(ov, D);
    let fechado = false, escolha = null, soltar = () => {}; const fim = new Promise(r => { soltar = r; });
    const tecla = e => { if (e.key === "Escape") fechar(); else if (e.key === "Tab") { const f = [...ov.querySelectorAll("button")].filter(b => b.getClientRects().length), i = f.indexOf(document.activeElement); if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
    function fechar() { if (fechado) return; fechado = true; M.fechar(); acompanhar(true); ov.remove(); document.body.classList.remove("dado-cheio"); document.removeEventListener("keydown", tecla); soltar(); }
    document.addEventListener("keydown", tecla); bt.onclick = fechar; bt.focus();
    if (mexe()) await M.rolar(k, f => batida(0.08 + 0.3 * f)); else M.mostrarParado(k);
    c.k = k; c.feito = ""; tom(660, 0.14); setTimeout(() => tom(990, 0.3), 130);
    if (!fechado) {
      ov.classList.add("parou"); q(".dado-ov-res").textContent = "Caiu: " + face.r; q(".dado-ov-nota").textContent = nota; bt.textContent = "Continuar ▶";
      if (opcoes) {
        const cx = document.createElement("div"); cx.className = "dado-ov-esc"; cx.innerHTML = "<p>Você decide:</p><div></div>"; bt.before(cx); bt.hidden = true;
        opcoes.forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "dado-ov-bt"; b.textContent = o.r; b.onclick = () => { escolha = o.v; fechar(); }; cx.lastChild.appendChild(b); }); cx.querySelector("button").focus();
      } else {
        // tempo para ler, ou toque em Continuar. Com foto e gravação à vista espera mais; se forem usadas, só fecha no Continuar
        const b = q(".cap-barra:not([hidden])"), gravando = b && b.querySelector('[data-c="gravar"].on'), t = setTimeout(fechar, b && !gravando ? 6000 : nota ? 5000 : 2200);
        if (b && !gravando) ["pointerenter", "focusin", "click"].forEach(n => b.addEventListener(n, () => clearTimeout(t), { once: true }));
      }
      await fim;
    }
    if (volta && volta.isConnected) setTimeout(() => { if (!document.querySelector(".dado-ov") && !volta.disabled) volta.focus({ preventScroll: true }); }, 0);
    return escolha;
  }

  /* ---------- foto e gravação ---------- */
  const cv = document.createElement("canvas"), fundo = document.createElement("canvas"); let forma = "", feitoEm = 0;
  const gravando = () => cap.barra.querySelector('[data-c="gravar"]').classList.contains("on");
  function quadro() {
    const ov = document.querySelector(".dado-ov"), m = ov && ov.querySelector("canvas.dado-ov-3d"), pe = gravando() && forma ? forma === "vertical" : innerHeight > innerWidth;
    const W = pe ? 1080 : 1920, H = pe ? 1920 : 1080; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; feitoEm = 0; }
    const x = cv.getContext("2d"), escreve = (t, px, y, tam, cor, larg) => { x.font = `800 ${tam}px Inter, system-ui, sans-serif`; x.lineJoin = "round"; x.lineWidth = tam / 6; x.strokeStyle = "rgba(0,0,0,.6)"; x.fillStyle = cor; x.strokeText(t, px, y, larg); x.fillText(t, px, y, larg); };
    x.textAlign = "center"; x.textBaseline = "middle";
    if (m && m.width && m.height) {
      feitoEm = 0; x.fillStyle = "#041f1c"; x.fillRect(0, 0, W, H);
      // em pé com a tela deitada: o meio da mesa ocupa a largura toda, e o nome e o resultado ficam acima e abaixo
      const e = pe ? W / Math.min(m.width, m.height * 1.1) : Math.max(W / m.width, H / m.height), w = m.width * e, h = m.height * e, tx = s => (ov.querySelector(s) || {}).textContent || "";
      x.drawImage(m, (W - w) / 2, (H - h) / 2, w, h);
      escreve(tx(".dado-ov-tit b"), W / 2, pe ? 230 : 70, pe ? 56 : 54, "#fff", W - 80); escreve(tx(".dado-ov-tit small"), W / 2, pe ? 300 : 130, 36, "#e6f4f1", W - 80); escreve(tx(".dado-ov-res"), W / 2, H - (pe ? 270 : 120), pe ? 90 : 76, "#fde047", W - 80);
      return cv;
    }
    // os cartões mudam devagar: 8 quadros por segundo bastam, e sobra máquina para o vídeo (sem isso, computador fraco gravava vazio)
    const agora = performance.now(); if (agora - feitoEm < 125) return cv; feitoEm = agora;
    if (fundo.width !== W) { fundo.width = W; fundo.height = H; const f = fundo.getContext("2d"), g = f.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, Math.max(W, H) * 0.6); g.addColorStop(0, "#1a8576"); g.addColorStop(1, "#041f1c"); f.fillStyle = g; f.fillRect(0, 0, W, H); }
    x.drawImage(fundo, 0, 0);
    escreve(titulo, W / 2, pe ? 170 : 80, 60, "#fff", W - 80); escreve(legenda(), W / 2, pe ? 260 : 160, 44, "#fde047", W - 80);
    const col = pe ? 2 : Math.ceil(cartoes.length / 2), lin = Math.ceil(cartoes.length / col), cw = (W - 80) / col, ch = (H - (pe ? 480 : 300)) / lin, L = Math.min(cw * 0.8, ch - 100);
    cartoes.forEach((c, i) => { const px = 40 + cw * (i % col + 0.5), y = (pe ? 330 : 210) + ch * Math.floor(i / col), v = c.valor.textContent.trim(); if (c.foto.width) x.drawImage(c.foto, px - L / 2, y, L, L); escreve(c.D.titulo + (v === "?" ? "" : ": " + v), px, y + L + 34, 38, "#fff", cw - 20); });
    return cv;
  }
  const nome = () => `${id}-${titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  const cap = barraCaptura(caixa, () => ({ canvas: quadro(), fundo: "#041f1c" }), nome, { marca });
  cap.barra.addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b && /^(horizontal|vertical)$/.test(b.dataset.c)) forma = b.dataset.c; }, true);
  /* os botões vão para dentro da tela cheia do dado e voltam depois, sem parar a gravação */
  function acompanhar(voltar) { const onde = (!voltar && document.querySelector(".dado-ov")) || caixa; if (cap.barra.parentNode !== onde) onde.appendChild(cap.barra); }

  return { rolar };
}
