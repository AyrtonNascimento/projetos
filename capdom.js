/* =========================================================
   GEPTEC · foto e gravação de uma parte da página feita em HTML (cartas, mesa, placar), só administrador.
   A parte é copiada para um quadro (canvas) por uma imagem SVG com <foreignObject>: as folhas de estilo da
   página vão junto (as regras @media são decididas pela tela de agora), as fontes do Google e as imagens
   viram dados dentro da imagem, e cada <canvas> da parte (um 3D, por exemplo) vira uma foto do momento.
   A barra de captura do GEPTEC (captura.js) tira a foto ou grava esse quadro.
   O quadro só é refeito quando a parte muda (ou a cada segundo) e só para quem vê a barra.

   Uso:  const cap = capturaHTML(onde, () => elemento, { nome: () => "oxinomes-mesa", marca: "OxiNomes · GEPTEC/IFAL" });
         cap.remover() ao sair da tela.
   ========================================================= */
import { barraCaptura } from "./captura.js?v=7";

const dados = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = await r.blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); };
const cacheImg = new Map(), img = u => { if (/^data:/.test(u)) return Promise.resolve(u); if (!cacheImg.has(u)) cacheImg.set(u, dados(u).catch(() => "")); return cacheImg.get(u); };

/* fontes do Google usadas pela página, com os arquivos dentro (uma vez só) */
let fontesP = null;
function fontes(){
  if (fontesP) return fontesP;
  return (fontesP = (async () => {
    const links = [...document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis.com"]')].map(l => l.href);
    let css = "";
    for (const h of links) {
      try {
        const t = await (await fetch(h)).text();
        const blocos = [...t.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*{[^}]*})/g)].filter(m => /^latin(-ext)?$/.test(m[1])).map(m => m[2]);
        for (let b of blocos) { const u = (b.match(/url\(([^)]+)\)/) || [])[1]; if (u) { const d = await img(u); if (d) b = b.replace(u, d); } css += b + "\n"; }
      } catch (e) { /* sem a fonte, sai com a do sistema */ }
    }
    return css;
  })());
}

/* as folhas de estilo da página; @media decidido pela janela de agora */
let cssP = null, cssChave = "";
function lerRegras(rs){ return [...rs].map(r => r instanceof CSSMediaRule ? (matchMedia(r.conditionText).matches ? lerRegras(r.cssRules) : "") : r instanceof CSSImportRule ? (r.styleSheet ? lerRegras(r.styleSheet.cssRules) : "") : r.cssText).join("\n"); }
async function estilos(){
  const chave = innerWidth + "x" + innerHeight + ":" + document.documentElement.dataset.tema + ":" + document.styleSheets.length;
  if (cssP && chave === cssChave) return cssP;
  cssChave = chave;
  return (cssP = (async () => {
    let css = "";
    for (const f of document.styleSheets) { try { css += lerRegras(f.cssRules) + "\n"; } catch (e) { /* folha de outro site (as fontes vêm à parte) */ } }
    // imagens de fundo viram dados
    const urls = [...new Set([...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m => m[1]).filter(u => !/^data:|^#/.test(u)))];
    for (const u of urls) { const d = await img(new URL(u, location.href).href); if (d) css = css.split(u).join(d); }
    return (await fontes()) + css + "\n*{animation:none!important;transition:none!important;caret-color:transparent!important}";
  })());
}

const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
/* a parte vai dentro de cópias vazias dos elementos acima dela, para os seletores do CSS continuarem valendo */
function casca(el, miolo){
  let h = miolo;
  for (let p = el.parentElement; p; p = p.parentElement) {
    const tag = p.tagName.toLowerCase(), at = [...p.attributes].filter(a => /^(id|class|data-[\w-]+|lang|dir)$/.test(a.name)).map(a => ` ${a.name}="${esc(a.value)}"`).join("");
    const st = tag === "html" ? "" : ` style="margin:0;padding:0;border:0;background:none;box-shadow:none;display:block;width:auto;min-height:0;height:auto;overflow:visible;position:static;transform:none"`;
    h = tag === "html" ? `<html xmlns="http://www.w3.org/1999/xhtml"${at}>${h}</html>` : tag === "body" ? `<body${at}${st}>${h}</body>` : `<${tag}${at}${st}>${h}</${tag}>`;
  }
  return h;
}

async function copiar(el){
  const c = el.cloneNode(true), orig = el.querySelectorAll("canvas"), novos = c.querySelectorAll("canvas");
  novos.forEach((cv, i) => { const im = document.createElement("img"); try { im.src = orig[i].toDataURL("image/png"); } catch (e) { /* 3D protegido */ } im.className = cv.className; im.style.cssText = cv.style.cssText; im.width = orig[i].clientWidth; im.height = orig[i].clientHeight; cv.replaceWith(im); });
  c.querySelectorAll("[hidden],script,.cap-barra,[data-semfoto]").forEach(x => x.remove());
  c.querySelectorAll("input,textarea,select").forEach((x, i) => { const o = el.querySelectorAll("input,textarea,select")[i]; if (o && "value" in o) x.setAttribute("value", o.value); });
  await Promise.all([...c.querySelectorAll("img")].map(async m => { m.removeAttribute("loading"); m.removeAttribute("srcset"); const s = m.getAttribute("src"); if (s && !/^data:/.test(s)) m.setAttribute("src", await img(new URL(s, location.href).href)); }));
  return new XMLSerializer().serializeToString(c);
}

export function capturaHTML(onde, alvo, { nome = () => "geptec-tela", marca = "GEPTEC/IFAL", fundo = null, legenda } = {}){
  const cv = document.createElement("canvas"); cv.width = 1280; cv.height = 720;
  let sujo = true, ocupado = false, ultimo = 0, vivo = true, obs = null, atual = null;
  const pronto = () => cap && !cap.barra.hidden && vivo;
  async function desenhar(){
    const el = alvo(); if (!el || !el.isConnected || ocupado) return;
    if (el !== atual) { atual = el; if (obs) obs.disconnect(); obs = new MutationObserver(() => { sujo = true; }); obs.observe(el, { subtree: true, childList: true, attributes: true, characterData: true }); sujo = true; }
    if (!sujo && performance.now() - ultimo < 1000) return;
    ocupado = true; sujo = false; ultimo = performance.now();
    try {
      const r = el.getBoundingClientRect(), M = 16, w = Math.max(1, Math.ceil(r.width)), W = w + 2 * M, H = Math.max(1, Math.ceil(el.scrollHeight || r.height)) + 2 * M;
      const [css, html] = await Promise.all([estilos(), copiar(el)]);
      const fundoPg = getComputedStyle(document.body).backgroundColor, cor = fundoPg && fundoPg !== "rgba(0, 0, 0, 0)" ? fundoPg : "#ffffff";
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="${W}" height="${H}">${casca(el, `<div style="width:${w}px;padding:${M}px;box-sizing:content-box">${html}</div>`).replace(/(<html[^>]*>)/, `$1<head><style><![CDATA[${css.replace(/]]>/g, "")}]]></style></head>`)}</foreignObject></svg>`;
      const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await im.decode();
      const k = Math.min(2, 2400 / W, 2400 / H);
      if (cv.width !== Math.round(W * k)) cv.width = Math.round(W * k);
      if (cv.height !== Math.round(H * k)) cv.height = Math.round(H * k);
      const g = cv.getContext("2d"); g.fillStyle = cor; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
    } catch (e) { sujo = true; /* um quadro perdido não para a gravação */ }
    ocupado = false;
  }
  const cap = barraCaptura(onde, () => { const el = alvo(); return el && el.isConnected ? { canvas: cv, fundo: fundo || getComputedStyle(document.body).backgroundColor } : null; }, nome, { marca, legenda });
  const laco = setInterval(() => { if (pronto()) desenhar(); }, 120);
  return { barra: cap.barra, parar: cap.parar, agora: desenhar, remover(){ vivo = false; clearInterval(laco); if (obs) obs.disconnect(); cap.remover(); } };
}
