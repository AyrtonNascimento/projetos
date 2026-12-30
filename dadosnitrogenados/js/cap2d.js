/* =========================================================
   NitrogenoDados 3D · foto e gravação dos dados (2D), só administrador
   A cada décimo de segundo, os dados (a face de cima, com a cor do dado) e as estruturas em SVG são
   copiados para um quadro (canvas). A barra de captura do GEPTEC (captura.js) tira a foto ou grava esse
   quadro. Aparece na tela Dados (jogo, desafios, dados soltos e planificações).
   Veio do OxigenoDados 3D. As moléculas em 3D têm a própria barra, dentro do visor (visor.js).
   ========================================================= */
import { barraCaptura } from "../../captura.js?v=6";
/* mesma marca e mesmo nome de arquivo do palco 3D, sem carregar o Three.js aqui */
const MARCA_CAP = "NitrogenoDados 3D · GEPTEC/IFAL";
const arquivoCap = (t, modo) => `nitrogenodados-${t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${modo}`;

const ROTAS_JOGO = { dados: "Dados das Funções Nitrogenadas" };
const LARG = 1280, MARG = 40;
const PROPS = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity",
  "font-size", "font-weight", "font-family", "text-anchor", "dominant-baseline", "paint-order"];
let caixa = null, cap = null, titulo = "", laco = 0, ocupado = false;
const cv = document.createElement("canvas"); cv.width = LARG; cv.height = 720;

/* copia um SVG da tela com os estilos calculados (o CSS da página não vai junto para a imagem) */
function copiaSVG(svg) {
  const c = svg.cloneNode(true), orig = svg.querySelectorAll("*"), novos = c.querySelectorAll("*");
  const cor = getComputedStyle(svg).color;
  orig.forEach((o, i) => {
    const s = getComputedStyle(o), n = novos[i];
    PROPS.forEach(p => { const v = s.getPropertyValue(p); if (v) n.style.setProperty(p, v.replace(/currentcolor/gi, cor)); });
    const tr = s.transform; if (tr && tr !== "none") { n.style.transform = ""; n.style.transition = "none"; n.setAttribute("transform", tr.replace(/matrix\(([^)]+)\)/, (m, a) => `matrix(${a.split(",").map(Number).join(" ")})`)); }
  });
  const r = svg.getBoundingClientRect();
  c.setAttribute("width", Math.round(r.width)); c.setAttribute("height", Math.round(r.height));
  c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.style.color = cor;
  return { url: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)), w: r.width, h: r.height };
}
const imagem = url => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
function linhas(ctx, texto, x, y, larg, alt) {
  const ps = String(texto).split(/\s+/); let l = "", n = 0;
  for (const p of ps) { const t = l ? l + " " + p : p; if (ctx.measureText(t).width > larg && l) { ctx.fillText(l, x, y + n * alt); n++; l = p; } else l = t; }
  if (l) { ctx.fillText(l, x, y + n * alt); n++; }
  return n * alt;
}

/* a mesa em 3D (dado rolando na tela inteira), com o nome do dado e o resultado. É desenhada na hora de cada quadro do vídeo,
   para o dado sair rolando sem trancos, e já no formato escolhido: deitado ou em pé */
const cvM = document.createElement("canvas"); let forma = "";
const mesaAberta = () => { const m = document.querySelector(".dado-ov canvas.dado-ov-3d"); return m && m.width && m.height ? m : null; };
function comporMesa(m) {
  const ov = m.closest(".dado-ov"), gravando = cap.barra.querySelector('[data-c="gravar"]').classList.contains("on"), pe = gravando && forma ? forma === "vertical" : m.height > m.width;
  const W = pe ? 1080 : 1920, H = pe ? 1920 : 1080; if (cvM.width !== W || cvM.height !== H) { cvM.width = W; cvM.height = H; }
  // em pé com a tela deitada: o meio da mesa ocupa a largura toda, e o nome e o resultado ficam acima e abaixo
  const x = cvM.getContext("2d"), e = pe ? W / Math.min(m.width, m.height * 1.1) : Math.max(W / m.width, H / m.height), w = m.width * e, h = m.height * e, tx = s => ((ov.querySelector(s) || {}).textContent || "").trim();
  x.fillStyle = "#120a2e"; x.fillRect(0, 0, W, H); x.drawImage(m, (W - w) / 2, (H - h) / 2, w, h);
  const escreve = (t, y, tam, cor) => { x.font = `800 ${tam}px Archivo, system-ui, sans-serif`; x.lineJoin = "round"; x.lineWidth = tam / 6; x.strokeStyle = "rgba(0,0,0,.6)"; x.fillStyle = cor; x.strokeText(t, W / 2, y, W - 80); x.fillText(t, W / 2, y, W - 80); };
  x.textAlign = "center"; x.textBaseline = "middle";
  escreve(tx(".dado-ov-tit b"), pe ? 230 : 70, pe ? 56 : 54, "#fff"); escreve(tx(".dado-ov-tit small"), pe ? 300 : 130, 36, "#e9e3ff"); escreve(tx(".dado-ov-res"), H - (pe ? 270 : 120), pe ? 90 : 76, "#fde047");
  return cvM;
}
/* os botões acompanham o jogo: vão para dentro da tela cheia do dado e voltam depois, sem parar a gravação */
function acompanhar() { const onde = document.querySelector(".dado-ov") || caixa; if (cap.barra.parentNode !== onde) onde.appendChild(cap.barra); }

/* redesenha o quadro com o que está visível agora */
async function compor() {
  const main = document.getElementById("conteudo"); if (!main || ocupado) return; ocupado = true;
  try {
    const escuro = document.documentElement.classList.contains("escuro");
    // os dados: o que rola em tela cheia vem primeiro; de cada um vai a face da frente
    const ov = document.querySelector(".dado-ov");
    if (mesaAberta()) { ocupado = false; return; }   // a mesa em 3D tem o próprio quadro (comporMesa)
    const dados = [...(ov ? [{ el: ov, tit: (ov.querySelector(".dado-ov-tit b") || {}).textContent || "", cor: getComputedStyle(ov).getPropertyValue("--cor").trim() }] : []),
      ...[...main.querySelectorAll(".dado")].filter(d => d.getBoundingClientRect().width > 0).map(d => ({ el: d, tit: (d.querySelector(".dado-titulo b") || {}).textContent || "", cor: (d.querySelector(".dado-cubo") || d).style.getPropertyValue("--cor") }))];
    const rodas = dados.slice(0, 6);
    const estr = [...main.querySelectorAll(".previa svg")].filter(s => s.getBoundingClientRect().width > 0);
    const imE = await Promise.all(estr.map(s => imagem(copiaSVG(s).url)));
    const res = rodas.map(d => ((d.el.querySelector(".dado-ov-res, .dado-res") || {}).textContent || "").trim());
    const face = d => { const f = d.el.querySelector(".dado-face.sorteada span"); return f ? f.textContent : "?"; };
    const avatar = main.querySelector(".tetra-c svg"), imA = avatar ? await imagem(copiaSVG(avatar).url) : null;
    const fala = (main.querySelector(".tetra .balao") || {}).textContent || "";
    const resultado = (main.querySelector(".res-tit") || {}).textContent || "";
    // altura do quadro conforme o conteúdo
    const ladoR = rodas.length ? Math.min(220, (LARG - MARG * 2 - 30 * (rodas.length - 1)) / rodas.length) : 0;
    const altE = estr.map((s, i) => imE[i] ? Math.min(300, (LARG - MARG * 2) * imE[i].height / Math.max(1, imE[i].width)) : 0);
    const H = Math.max(720, Math.ceil(MARG + 60 + (fala ? 70 : 0) + (ladoR ? ladoR + 60 : 0) + altE.reduce((a, b) => a + b + 20, 0) + (resultado ? 60 : 0) + MARG));
    if (cv.height !== H) cv.height = H;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = escuro ? "#0b1626" : "#f7f9fc"; ctx.fillRect(0, 0, LARG, H);
    ctx.fillStyle = escuro ? "#f5b301" : "#0b2447"; ctx.font = "800 34px system-ui, sans-serif"; ctx.textBaseline = "top";
    ctx.fillText("🎲 NitrogenoDados 3D · " + titulo, MARG, MARG);
    let y = MARG + 60;
    ctx.fillStyle = escuro ? "#dbe6f5" : "#1f2a3a"; ctx.font = "500 24px system-ui, sans-serif";
    if (fala) { if (imA) ctx.drawImage(imA, MARG, y - 6, 76, 76); const x = MARG + (imA ? 92 : 0); y += Math.max(imA ? 80 : 0, linhas(ctx, "Nitrogeninho: " + fala.trim(), x, y, LARG - MARG - x, 32) + 14); }
    if (ladoR) {
      rodas.forEach((d, i) => {
        const x = MARG + i * (ladoR + 30), rolando = /Rolando/.test(res[i]), txt = rolando ? "…" : face(d), r = ladoR * 0.16;
        const f3 = d.el.classList.contains("tem-3d") && d.el.querySelector("canvas.dado-foto");
        if (f3 && f3.width) ctx.drawImage(f3, x, y, ladoR, ladoR); else {
        ctx.save(); ctx.translate(x + ladoR / 2, y + ladoR / 2); if (rolando) ctx.rotate(((Date.now() / 90) % 12) * Math.PI / 12);
        ctx.fillStyle = txt === "Escolha" ? "#1b1b1b" : (d.cor || "#9bc54f"); ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(-ladoR / 2, -ladoR / 2, ladoR, ladoR, r); ctx.fill(); ctx.stroke();
        ctx.fillStyle = txt === "Escolha" ? "#fff" : "#111"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `800 ${Math.round(ladoR * (txt.length > 3 ? 0.18 : 0.38))}px system-ui, sans-serif`; ctx.fillText(txt, 0, 4, ladoR * 0.9); ctx.restore(); }
        ctx.fillStyle = escuro ? "#dbe6f5" : "#1f2a3a"; ctx.font = "700 20px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.fillText(d.tit, x + ladoR / 2, y + ladoR + 8, ladoR); ctx.font = "600 18px system-ui, sans-serif"; ctx.fillText(res[i] || "", x + ladoR / 2, y + ladoR + 34, ladoR); ctx.textAlign = "left";
      });
      y += ladoR + 60;
    }
    imE.forEach((im, i) => { if (!im) return; const h = altE[i], w = h * im.width / Math.max(1, im.height); ctx.drawImage(im, (LARG - w) / 2, y, w, h); y += h + 20; });
    if (resultado) { ctx.font = "800 28px system-ui, sans-serif"; ctx.fillStyle = escuro ? "#7ee2a8" : "#166534"; ctx.fillText(resultado.trim(), MARG, y, LARG - MARG * 2); }
  } catch (e) { /* um quadro perdido não para a gravação */ }
  ocupado = false;
}

/* chamada a cada troca de tela */
export function rota(r) {
  if (!caixa) {
    caixa = document.createElement("div"); caixa.className = "cap-jogo"; caixa.hidden = true;
    const main = document.getElementById("conteudo"); main.parentNode.insertBefore(caixa, main);
    cap = barraCaptura(caixa, () => { if (caixa.hidden) return null; const m = mesaAberta(); return { canvas: m ? comporMesa(m) : cv, fundo: ["#4c2a9e", "#120a2e"] }; }, () => arquivoCap(titulo || "jogo", "jogo"), { marca: MARCA_CAP });
    cap.barra.addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b && /^(horizontal|vertical)$/.test(b.dataset.c)) forma = b.dataset.c; }, true);
    new MutationObserver(() => { if (!caixa.hidden) acompanhar(); }).observe(document.body, { childList: true });
  }
  const jogo = ROTAS_JOGO[r];
  if (!jogo) { if (!caixa.hidden) cap.parar(); caixa.hidden = true; if (cap.barra.parentNode !== caixa) caixa.appendChild(cap.barra); clearInterval(laco); laco = 0; return; }
  titulo = jogo; caixa.hidden = false;
  if (!laco) laco = setInterval(() => { if (!cap.barra.hidden) compor(); }, 100);
}
