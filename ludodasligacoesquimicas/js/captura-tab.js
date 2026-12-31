/* Ludo das Ligações Químicas · foto e gravação da partida (só administrador).
   O tabuleiro e as peças são SVG: a cada décimo de segundo eles são copiados para um quadro (canvas) de 1280 × 760,
   com a vez, o dado, o que aconteceu e, se estiver aberta, a carta da Casa de Questão. A barra de captura do GEPTEC
   (captura.js) tira a foto ou grava esse quadro; ela só aparece para o administrador. */
import { barraCaptura } from "../../captura.js?v=7";

const MARCA = "Ludo das Ligações Químicas · GEPTEC/IFAL";
const LARG = 1280, ALT = 760, M = 36;
const imagem = url => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
const svgURL = svg => { const c = svg.cloneNode(true); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); };
function linhas(g, texto, x, y, larg, alt, max = 6, so = false){
  const ps = String(texto || "").trim().split(/\s+/); let l = "", n = 0;
  for (const p of ps) { const t = l ? l + " " + p : p; if (g.measureText(t).width > larg && l) { if (n < max && !so) g.fillText(l, x, y + n * alt); n++; l = p; } else l = t; }
  if (l) { if (n < max && !so) g.fillText(l, x, y + n * alt); n++; }
  return Math.min(n, max) * alt;
}

/* liga a captura à tela da partida. Devolve { parar } para chamar ao sair da tela. */
export function ligarCaptura(area, { nome = () => "partida" } = {}){
  const cv = document.createElement("canvas"); cv.width = LARG; cv.height = ALT;
  let fundoTab = null, chaveTab = "", ocupado = false;
  const tabEl = area.querySelector("#tab");
  async function compor(){
    if (ocupado) return; ocupado = true;
    try {
      const g = cv.getContext("2d"), escuro = document.documentElement.classList.contains("escuro");
      const svg = tabEl.querySelector(".tab-svg");
      const k = svg.getAttribute("viewBox"); if (k !== chaveTab) { chaveTab = k; fundoTab = await imagem(svgURL(svg)); }
      g.fillStyle = escuro ? "#0d1430" : "#f3f6fd"; g.fillRect(0, 0, LARG, ALT);
      const lado = ALT - M * 2, x0 = M, y0 = M;
      if (fundoTab) g.drawImage(fundoTab, x0, y0, lado, lado);
      /* as peças, nos lugares em que estão na tela */
      const rt = tabEl.getBoundingClientRect(), esc = lado / Math.max(1, rt.width);
      const pecas = [...tabEl.querySelectorAll(".peca")];
      const ims = await Promise.all(pecas.map(p => imagem(svgURL(p.querySelector("svg")))));
      pecas.forEach((p, i) => {
        const r = p.getBoundingClientRect(); if (!ims[i] || !r.width) return;
        const x = x0 + (r.left - rt.left) * esc, y = y0 + (r.top - rt.top) * esc, w = r.width * esc, h = r.height * esc;
        if (p.classList.contains("pode")) { g.strokeStyle = "#ffd400"; g.lineWidth = 4; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.66, 0, Math.PI * 2); g.stroke(); }
        g.drawImage(ims[i], x, y, w, h);
      });
      /* o painel ao lado */
      const px = x0 + lado + 34, pl = LARG - px - M; let y = M;
      g.textBaseline = "top"; g.fillStyle = escuro ? "#ffd166" : "#3a1592"; g.font = "800 30px system-ui, sans-serif";
      y += linhas(g, "🎯 Ludo das Ligações Químicas", px, y, pl, 36, 2) + 8;
      const vez = area.querySelector("#vez")?.textContent.trim(), dado = area.querySelector("#dadoTxt")?.textContent.trim(), msg = area.querySelector("#msg")?.textContent.trim();
      g.fillStyle = escuro ? "#e8edff" : "#1d2440"; g.font = "700 24px system-ui, sans-serif";
      if (vez) y += linhas(g, vez, px, y, pl, 30, 3) + 10;
      g.font = "600 22px system-ui, sans-serif";
      if (dado) y += linhas(g, "🎲 " + dado, px, y, pl, 28, 2) + 10;
      if (msg) y += linhas(g, msg, px, y, pl, 28, 4) + 14;
      const carta = document.querySelector(".carta");
      if (carta) {
        const tag = carta.querySelector(".carta-tag")?.textContent.trim() || "Casa de Questão", p = carta.querySelector(".carta-p")?.textContent.trim(), fim = carta.querySelector(".carta-fim:not([hidden])")?.textContent.trim();
        const texto = so => { let yy = y + 16;
          g.fillStyle = "#e5157a"; g.font = "800 20px system-ui, sans-serif"; yy += linhas(g, tag, px + 16, yy, pl - 32, 26, 2, so) + 6;
          g.fillStyle = "#1d2440"; g.font = "700 24px system-ui, sans-serif"; yy += linhas(g, p, px + 16, yy, pl - 32, 30, 7, so) + 6;
          if (fim) { g.font = "600 20px system-ui, sans-serif"; g.fillStyle = "#166534"; yy += linhas(g, fim, px + 16, yy, pl - 32, 26, 4, so); }
          return yy + 14; };
        const fimY = Math.min(ALT - M, texto(true));
        g.fillStyle = "#fff"; g.strokeStyle = "#e5157a"; g.lineWidth = 3; g.beginPath(); g.roundRect(px, y, pl, fimY - y, 16); g.fill(); g.stroke();
        texto(false);
      }
    } catch (e) { /* um quadro perdido não para a gravação */ }
    ocupado = false;
  }
  const onde = area.querySelector(".jogo-bts");
  const cap = barraCaptura(onde, () => ({ canvas: cv, fundo: ["#1b1050", "#05081a"] }), () => "ludo-ligacoes-" + nome(), { classe: "cap-ludo", marca: MARCA });
  const laco = setInterval(() => { if (!cap.barra?.hidden) compor(); }, 100);
  compor();
  return { parar(){ clearInterval(laco); try { cap.parar(); } catch (e) {} } };
}
