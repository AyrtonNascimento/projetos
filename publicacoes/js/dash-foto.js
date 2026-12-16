/* GEPTEC Publicações · salva em PNG cada parte do dashboard (só administrador). Tudo é feito no navegador; nada vai para o servidor.
   Como: copia a parte já no estado final, junta o CSS e a fonte da página e desenha num canvas por dentro de um SVG.
   A cópia recebe título, fonte e a marca do GEPTEC, para a imagem continuar identificada fora do site. */
import { $, $$, esc, norm, autoresTxt, linkDe } from "./base.js";
import { montarZip, baixar } from "../../zip.js";

const nomeArq = (s, n) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, n).replace(/-+$/, "") || "parte";
const dados = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = await r.blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); };

/* CSS das folhas do site. As regras de tela são resolvidas agora, com a largura real: dentro da imagem a "tela" teria outro tamanho. */
function estilos(){
  const ler = rs => [...rs].map(r => r instanceof CSSMediaRule ? (matchMedia(r.conditionText).matches ? ler(r.cssRules) : "") : r instanceof CSSFontFaceRule || r instanceof CSSImportRule || r instanceof CSSKeyframesRule ? "" : r.cssText).join("\n");
  return [...document.styleSheets].map(f => { try { return ler(f.cssRules); } catch { return ""; } }).join("\n");   // folha de outro site (a da fonte) não abre: ver fonte()
}
let _fonte, _logo;
const fonte = () => _fonte ??= (async () => {
  const l = $('link[rel=stylesheet][href*="fonts.googleapis.com"]'); if (!l) return "";
  const css = await (await fetch(l.href)).text(), urls = new Map(), bl = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*{[^}]*})/g)].filter(m => /^latin(-ext)?$/.test(m[1])).map(m => m[2]);
  for (const b of bl) { const u = b.match(/url\(([^)]+)\)/)[1]; if (!urls.has(u)) urls.set(u, dados(u)); }
  let r = bl.join("\n"); for (const [u, d] of urls) r = r.replaceAll(u, await d); return r;
})().catch(() => { _fonte = null; return ""; });               // sem a fonte, sai com a do aparelho
const logo = () => _logo ??= dados(new URL("../../geptec/geptec-horizontal.png", import.meta.url)).catch(() => { _logo = null; return ""; });

/* texto alternativo: a descrição do próprio gráfico ou, sem ela, o que está escrito na parte */
function textoDe(parte, copia){
  const l = $$("[role=img]", parte).map(x => x.getAttribute("aria-label")).filter(Boolean); if (l.length) return l.join(" ");
  if (parte.dataset.card === "rede") return "Ligada a: " + $$("[data-no]", parte).map(x => x.dataset.dica).join("; ") + ".";
  const t = copia.cloneNode(true); $$("header,[aria-hidden=true],.db-leg", t).forEach(x => x.remove());
  return $$("li,p,blockquote,small", t).filter(x => !x.parentElement.closest("li,p,blockquote")).map(x => x.innerHTML.replace(/<[^>]+>/g, " ")).map(h => { const d = document.createElement("textarea"); d.innerHTML = h; return d.value.replace(/\s+/g, " ").trim(); }).filter(Boolean).join("; ");
}
/* parte do dashboard -> { blob, texto }. tema: "claro" | "escuro" */
export async function foto(parte, i, tema = "claro"){
  const [ft, lg] = await Promise.all([fonte(), logo()]), topo = parte.classList.contains("db-topo"), L = Math.ceil(parte.getBoundingClientRect().width), c = parte.cloneNode(true);
  const tela = $$("canvas", parte); $$("canvas", c).forEach((v, k) => { const m = document.createElement("img"); m.alt = ""; m.src = tela[k].toDataURL(); m.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; v.replaceWith(m); });
  c.classList.remove("espera", "anima", "oculto", "on"); $$(".oculto", c).forEach(x => x.remove());
  $$("button,.bts,.pulso,.regua,details:not([open])", c).forEach(x => x.remove()); $$("details summary", c).forEach(x => x.remove()); $$(".foco,.on", c).forEach(x => x.classList.remove("foco", "on"));
  $$("[data-conta]", c).forEach(x => { x.textContent = x.dataset.txt; });
  $$("a", c).forEach(x => x.removeAttribute("href")); $$("[id]", c).forEach(x => x.removeAttribute("id"));
  if (c.dataset.card === "rede") $(".db-sub", c)?.remove();   // "passe o ponteiro" não vale para imagem
  if (topo) $(".db-kp", c)?.style.setProperty("margin", "0");
  c.style.cssText += ";margin:0;box-shadow:none;width:100%;box-sizing:border-box";
  const cx = document.createElement("div"); cx.className = "db db-foto"; cx.style.width = L + 40 + "px"; cx.append(c);
  cx.insertAdjacentHTML("beforeend", `<footer><div><b>${esc(i.titulo)}</b><span>${esc([autoresTxt(i, 3), i.ano || String(i.data || "").slice(0, 4)].filter(Boolean).join(", "))}</span><span>${esc(linkDe(i).replace(/^https?:\/\//, ""))}</span></div>${lg ? `<img src="${lg}" alt="">` : ""}</footer>`);
  // mede fora da tela, com as mesmas regras da página
  const fora = document.createElement("div"); fora.style.cssText = "position:absolute;left:-99999px;top:0;width:max-content"; fora.setAttribute("aria-hidden", "true"); fora.append(cx); document.body.append(fora);
  await Promise.all($$("img", cx).map(m => m.decode().catch(() => {})));
  const W = L + 40, H = Math.ceil(cx.getBoundingClientRect().height) + 2, texto = textoDe(parte, c); fora.remove();

  const raiz = document.documentElement, attrs = `lang="pt-BR" data-tema="${tema}" class="${esc(raiz.className)}"`, base = `font-size:${getComputedStyle(raiz).fontSize}`;
  const corpo = new XMLSerializer().serializeToString(cx), css = (ft + "\n" + estilos() + "\nhtml,body{margin:0!important;padding:0!important;min-height:0!important;background:none!important;overflow:hidden!important}*{animation:none!important;transition:none!important}").replace(/]]>/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" ${attrs} style="${base}"><foreignObject width="${W}" height="${H}"><html xmlns="http://www.w3.org/1999/xhtml" ${attrs} style="${base}"><head><style><![CDATA[${css}]]></style></head><body>${corpo}</body></html></foreignObject></svg>`;
  const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  try { await im.decode(); } catch { throw new Error("Este navegador não conseguiu montar a imagem. Tente no Chrome ou no Edge."); }
  // no mínimo 2 px por ponto e perto de 2400 px de largura, sem passar do que um canvas aguenta
  const k = Math.min(Math.max(2, 2400 / W), 8000 / H, Math.sqrt(3e7 / (W * H))), cv = document.createElement("canvas"); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
  const g = cv.getContext("2d"), pinta = () => { g.fillStyle = tema === "escuro" ? "#0c1722" : "#f4f6f9"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); };
  pinta(); await new Promise(ok => setTimeout(ok, 60)); pinta();   // há navegador que só aplica fonte e imagens internas no segundo desenho
  return { blob: await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error("O navegador não conseguiu gerar a imagem.")), "image/png")), texto };
}
const tituloDe = p => p.classList.contains("db-topo") ? "Resumo" : $("h3", p)?.textContent || "Parte";
const nome = (p, i, n) => `${nomeArq(i.slug || i.titulo, 40)}-${n ? String(n).padStart(2, "0") + "-" : ""}${nomeArq(tituloDe(p), 40)}.png`;

export async function salvarUma(p, i, tema){ baixar((await foto(p, i, tema)).blob, nome(p, i)); }
export async function salvarTodas(partes, i, tema, diz = () => {}){
  const l = [], d = [`Imagens do dashboard: ${i.titulo}`, linkDe(i), "", "Use o texto de cada imagem como texto alternativo ao publicar.", ""];
  for (const [k, p] of partes.entries()) { diz(`Gerando ${k + 1} de ${partes.length}…`); const f = await foto(p, i, tema), n = nome(p, i, k + 1); l.push({ nome: n, blob: f.blob }); d.push(n, `${tituloDe(p)}. ${f.texto}`, ""); }
  l.push({ nome: "textos-alternativos.txt", blob: new Blob(["\ufeff" + d.join("\r\n")], { type: "text/plain" }) });
  baixar(await montarZip(l), `${nomeArq(i.slug || i.titulo, 40)}-dashboard.zip`); return partes.length;
}
