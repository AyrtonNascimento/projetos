/* =========================================================
   Roletas dos Hidrocarbonetos · foto e gravação do jogo (2D), só administrador
   As roletas e as estruturas são SVG: a cada décimo de segundo elas são copiadas, com os estilos da
   tela, para um quadro (canvas). A barra de captura do GEPTEC (captura.js) tira a foto ou grava esse
   quadro, com o giro das roletas. Aparece nas telas Roletas, Treino e Modo clássico.
   As moléculas em 3D têm a própria barra, dentro do visor (mol3d.js → palco3d.js).
   ========================================================= */
import { barraCaptura } from "../../captura.js?v=7";
/* mesma marca e mesmo nome de arquivo do palco 3D, sem carregar o Three.js aqui */
const MARCA_CAP = "Roletas dos Hidrocarbonetos · GEPTEC/IFAL";
const arquivoCap = (t, modo) => `roletas-hidrocarbonetos-${t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${modo}`;

const ROTAS_JOGO = { roletas: "As três roletas", treino: "Treino guiado", classico: "Modo clássico" };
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

/* redesenha o quadro com o que está visível agora */
async function compor() {
  const main = document.getElementById("conteudo"); if (!main || ocupado) return; ocupado = true;
  try {
    const escuro = document.documentElement.classList.contains("escuro");
    // a roleta que gira em tela cheia vem primeiro
    const rodas = [...document.querySelectorAll(".roleta-ov .roleta-roda svg, #conteudo .roleta-roda svg")];
    const estr = [...main.querySelectorAll(".previa svg")].filter(s => s.getBoundingClientRect().width > 0);
    const [imR, imE] = await Promise.all([Promise.all(rodas.map(s => imagem(copiaSVG(s).url))), Promise.all(estr.map(s => imagem(copiaSVG(s).url)))]);
    const res = [...main.querySelectorAll(".roleta-res")].map(e => e.textContent.trim());
    const avatar = main.querySelector(".cb-avatar svg"), imA = avatar ? await imagem(copiaSVG(avatar).url) : null;
    const fala = (main.querySelector(".carbonito-fala, .cb-fala, [data-fala]") || {}).textContent || "";
    const resultado = (main.querySelector(".res-tit") || {}).textContent || "";
    // altura do quadro conforme o conteúdo
    const ladoR = rodas.length ? Math.min(360, (LARG - MARG * 2 - 30 * (rodas.length - 1)) / rodas.length) : 0;
    const altE = estr.map((s, i) => imE[i] ? Math.min(300, (LARG - MARG * 2) * imE[i].height / Math.max(1, imE[i].width)) : 0);
    const H = Math.max(720, Math.ceil(MARG + 60 + (fala ? 70 : 0) + (ladoR ? ladoR + 60 : 0) + altE.reduce((a, b) => a + b + 20, 0) + (resultado ? 60 : 0) + MARG));
    if (cv.height !== H) cv.height = H;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = escuro ? "#0b1626" : "#f7f9fc"; ctx.fillRect(0, 0, LARG, H);
    ctx.fillStyle = escuro ? "#f5b301" : "#0b2447"; ctx.font = "800 34px system-ui, sans-serif"; ctx.textBaseline = "top";
    ctx.fillText("🌀 Roletas dos Hidrocarbonetos · " + titulo, MARG, MARG);
    let y = MARG + 60;
    ctx.fillStyle = escuro ? "#dbe6f5" : "#1f2a3a"; ctx.font = "500 24px system-ui, sans-serif";
    if (fala) { if (imA) ctx.drawImage(imA, MARG, y - 6, 76, 76); const x = MARG + (imA ? 92 : 0); y += Math.max(imA ? 80 : 0, linhas(ctx, "Carbonito: " + fala.trim(), x, y, LARG - MARG - x, 32) + 14); }
    if (ladoR) {
      imR.forEach((im, i) => {
        const x = MARG + i * (ladoR + 30);
        if (im) ctx.drawImage(im, x, y, ladoR, ladoR);
        ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.moveTo(x + ladoR / 2 - 14, y - 4); ctx.lineTo(x + ladoR / 2 + 14, y - 4); ctx.lineTo(x + ladoR / 2, y + 22); ctx.fill();   // a seta
        ctx.fillStyle = escuro ? "#dbe6f5" : "#1f2a3a"; ctx.font = "700 22px system-ui, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(res[i] || "", x + ladoR / 2, y + ladoR + 12, ladoR); ctx.textAlign = "left";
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
    cap = barraCaptura(caixa, () => caixa.hidden ? null : { canvas: cv, fundo: ["#0b2447", "#020a16"] }, () => arquivoCap(titulo || "jogo", "jogo"), { marca: MARCA_CAP });
  }
  const jogo = ROTAS_JOGO[r];
  if (!jogo) { if (!caixa.hidden) cap.parar(); caixa.hidden = true; clearInterval(laco); laco = 0; return; }
  titulo = jogo; caixa.hidden = false;
  if (!laco) laco = setInterval(() => { if (!cap.barra.hidden) compor(); }, 100);
}
