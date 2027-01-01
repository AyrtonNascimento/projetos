/* RadioLab 3D · gerador de cartões de RA para imprimir (V6.0, #/cartoesra), 105 × 148 mm.
   Frente: identidade do RadioLab, notação, nome, o modelo em 3D, dados, o marcador de RA e o QR Code da página conceitual.
   Verso: dados científicos, um desafio, os QR Codes da RA e da RV, créditos e identificação institucional.
   Cada cartão nasce em SVG (vetorial); PNG e PDF saem dele. Versões: normal, econômica, alto contraste e letras ampliadas.
   Não são as cartas do jogo: essas ficam em As cartas. */
import { esc } from "../../geometriamolecular/js/util.js";
import { montarZip, baixar } from "../../zip.js?v=1";
import { carregarAruco, marcadorSVG, emissaoGrupo, EMISSAO } from "./leitorra.js";
import { ORDEM, marcadorDe, codigoDe } from "./codigos.js";
import { ORIGINAIS, tintaSobre } from "./baralho.js";
import { meiaVida } from "./motor.js";

const $ = (q, r) => r.querySelector(q);
export const L = 105, A = 148, MM = 300 / 25.4, FONTE = "Arial, Helvetica, sans-serif";
const COR_SERIE = { u238: "#3E4095", u235: "#A9518B", th232: "#EC3237", np237: "#00A85A" };
const COR_EM = { alfa: "#EC3237", betaMenos: "#00AFF0", gama: "#FFF112", betaMais: "#F58634", captura: "#7A75B5", ti: "#B79D00" };
const TINTA = "#141a33", T2 = "#4a5170";
export const VERSOES = [["normal", "Normal"], ["economica", "Econômica (pouca tinta)"], ["contraste", "Alto contraste"], ["ampliada", "Letras ampliadas"]];
export const CREDITO = "Jogo Partículas Radioativas, de Ayrton Matheus da Silva Nascimento (2025). Dados: IAEA LiveChart of Nuclides.";
const base = () => new URL(location.pathname, location.origin).href;
const x = v => esc(String(v));
const f = v => +(+v).toFixed(2);

/* medida de texto (a mesma família de letra que o SVG usa) */
let MED = null;   /* criado no primeiro uso: os testes no Node carregam este arquivo sem document */
const largura = (t, tam, peso = 400) => { MED = MED || document.createElement("canvas").getContext("2d"); MED.font = `${peso} ${tam}px ${FONTE}`; return MED.measureText(t).width; };
function quebrar(t, larg, tam, peso){ const ps = String(t).split(/\s+/), ls = []; let l = ""; for (const p of ps) { const n = l ? l + " " + p : p; if (largura(n, tam, peso) > larg && l) { ls.push(l); l = p; } else l = n; } if (l) ls.push(l); return ls; }
function caber(t, larg, tam, peso, min = 2.2){ while (largura(t, tam, peso) > larg && tam > min) tam -= 0.2; return tam; }
const texto = (t, X, Y, tam, { peso = 400, cor = TINTA, ancora = "start" } = {}) => `<text x="${f(X)}" y="${f(Y)}" font-size="${f(tam)}" font-weight="${peso}" fill="${cor}" text-anchor="${ancora}">${x(t)}</text>`;

/* a lista de cartões: as seis emissões e os núcleos, na ordem dos marcadores */
export function cartoes(D){
  const corOrig = new Map(ORIGINAIS.filter(c => c.tipo === "nuclideo").map(c => [c.id, c.cor]));
  return ORDEM.map(id => {
    if (id.startsWith("em:")) { const em = id.slice(3); return { id, arq: "emissao-" + em, em, cor: COR_EM[em], nome: EMISSAO[em].nome, grupo: "emissoes" }; }
    const n = D.porId.get(id); if (!n) return null;
    const s = n.series && n.series[0];
    return { id, arq: id, n, cor: corOrig.get(id) || COR_SERIE[s] || "#4B5563", nome: n.nome, grupo: s || "outros" };
  }).filter(Boolean);
}
export const GRUPOS = D => [["emissoes", "Emissões"], ...D.series.map(s => [s.id, s.nome.replace("Série do ", "Série: ")]), ["outros", "Outros exemplos"]];

/* as rotas dos QR Codes (todas existem no app) */
export function rotas(D, c){
  if (c.n) return { conceito: `nuclideo/${c.id}`, ra: `ra/${c.id}`, rv: `modelos/${c.id}/esferas` };
  const t = c.em === "betaMais" ? "captura" : c.em, ex = c.em === "gama" ? null : D.nuclideos.find(n => n.modos && n.modos[0] && n.modos[0].tipo === t);
  return { conceito: ex ? `modelos/${ex.id}/transf` : "universo/sala/emissoes", ra: "ra", rv: "universo/sala/emissoes" };
}

/* o desafio do verso */
export function desafio(D, c){
  if (c.em) return { alfa: "Um núcleo emite uma partícula α. De quanto mudam A e Z? Que elemento se forma a partir do urânio-238?", betaMenos: "Na emissão β⁻, de onde vem o elétron, se ele não estava no núcleo? O que acontece com Z?", gama: "A radiação γ muda o elemento? Por que a gama não aparece na conta de A e Z?", betaMais: "Na emissão β⁺, um próton vira nêutron. O que acontece com A e com Z?", captura: "Na captura eletrônica, de onde vem o elétron capturado? Qual é o efeito em Z?", ti: "Na transição isomérica, o que muda no núcleo, se A e Z ficam iguais?" }[c.em];
  const n = c.n, m = (n.modos || [])[0], nm = n.nome[0].toLowerCase() + n.nome.slice(1);
  if (n.estavel || !m) return `O ${nm} é estável. Em que série ele é o fim da cadeia, e por que ele não decai mais?`;
  return `Se o ${nm} emitir ${EMISSAO[m.tipo] ? EMISSAO[m.tipo].s : m.rotulo}, que núcleo se forma? Escreva A, Z e o símbolo.`;
}

/* a cor da versão */
function paleta(c, v){
  if (v === "contraste") return { banda: "#000", tbanda: "#fff", borda: "#000", tinta: "#000", t2: "#000", bw: 1.1 };
  if (v === "economica") return { banda: "none", tbanda: TINTA, borda: c.cor === "#FFF112" ? "#B79D00" : c.cor, tinta: TINTA, t2: T2, bw: 0.5 };
  return { banda: c.cor, tbanda: tintaSobre(c.cor), borda: c.cor, tinta: TINTA, t2: T2, bw: 0.7 };
}
const moldura = (p, alt) => `<rect width="${L}" height="${A}" fill="#fff"/>` +
  (p.banda === "none" ? `<rect x="4" y="4" width="${L - 8}" height="${alt}" fill="none" stroke="${p.borda}" stroke-width="0.4"/>` : `<rect x="4" y="4" width="${L - 8}" height="${alt}" fill="${p.banda}"/>`) +
  `<rect x="4" y="4" width="${L - 8}" height="${A - 8}" fill="none" stroke="${p.borda}" stroke-width="${p.bw}"/><rect x="0.15" y="0.15" width="${L - 0.3}" height="${A - 0.3}" fill="none" stroke="#9aa4ab" stroke-width="0.15" stroke-dasharray="1.2 1.2"/>`;
function qrSVG(lib, txt, X, Y, lado){
  const q = lib(0, "M"); q.addData(txt); q.make(); const n = q.getModuleCount(), k = lado / n; let d = "";
  for (let r = 0; r < n; r++) for (let j = 0; j < n; j++) if (q.isDark(r, j)) d += `M${f(X + j * k)} ${f(Y + r * k)}h${f(k + 0.02)}v${f(k + 0.02)}h-${f(k + 0.02)}z`;
  return `<rect x="${f(X - 1.5)}" y="${f(Y - 1.5)}" width="${f(lado + 3)}" height="${f(lado + 3)}" fill="#fff"/><path d="${d}" fill="#000"/>`;
}
const svg = corpo => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${L}mm" height="${A}mm" viewBox="0 0 ${L} ${A}" font-family="${FONTE}">${corpo}</svg>`;

/* notação A/Z + símbolo, centrada */
function notacao(n, M, Y, tam, cor){
  const s = n.simbolo + (n.estado && n.estado !== "fundamental" ? "ᵐ" : ""), w = largura(s, tam, 800), xe = M - w / 2 - 0.8, ts = tam * 0.36;
  return texto(s, M, Y, tam, { peso: 800, cor, ancora: "middle" }) + texto(String(n.A), xe, Y - tam * 0.52, ts, { peso: 700, cor, ancora: "end" }) + texto(String(n.Z), xe, Y, ts, { peso: 700, cor, ancora: "end" });
}

export function frente(D, c, { lib, logo, foto, v, turma }){
  const p = paleta(c, v), k = v === "ampliada" ? 1.25 : 1, M = L / 2, R = rotas(D, c);
  let s = moldura(p, 18);
  s += texto(c.em ? "Emissão" : c.n.estavel ? "Núcleo estável" : "Núcleo radioativo", 9, 12.4, caber(c.em ? "Emissão" : "Núcleo radioativo", 60, 5.2 * k, 800), { peso: 800, cor: p.tbanda });
  s += texto("RadioLab 3D · Partículas Radioativas", 9, 18.4, 2.8, { peso: 600, cor: p.tbanda });
  if (logo) s += `<circle cx="${L - 13}" cy="13" r="6.6" fill="#fff"/><image href="${logo}" x="${L - 18.5}" y="7.5" width="11" height="11"/>`;
  if (c.n) { s += notacao(c.n, M, 37, 13 * k, p.tinta); s += texto(c.n.nome, M, 44.5, caber(c.n.nome, L - 18, 4.6 * k, 700), { peso: 700, cor: p.t2, ancora: "middle" }); }
  else { s += texto(EMISSAO[c.em].s, M, 38, 14 * k, { peso: 800, cor: p.tinta, ancora: "middle" }); s += texto(c.nome, M, 44.5, caber(c.nome, L - 18, 4.6 * k, 700), { peso: 700, cor: p.t2, ancora: "middle" }); }
  const lf = v === "ampliada" ? 34 : 40;
  if (foto) s += `<image href="${foto}" x="${f(M - lf / 2)}" y="${f(47 + (40 - lf) / 2)}" width="${lf}" height="${lf}"/>`;
  else s += texto("(o modelo 3D aparece no leitor)", M, 68, 3, { cor: p.t2, ancora: "middle" });
  const d1 = c.n ? `Z = ${c.n.Z} · N = ${c.n.N} · A = ${c.n.A}` : { alfa: "A = 4 · Z = 2 · carga +2", betaMenos: "elétron · carga −1", gama: "sem massa · sem carga", betaMais: "pósitron · carga +1", captura: "o núcleo capta 1 elétron", ti: "sem massa · sem carga" }[c.em];
  const d2 = c.n ? (c.n.estavel ? "Estável" : `Meia-vida: ${meiaVida(c.n.meiaVida)}`) : { alfa: "ΔA = −4 · ΔZ = −2", betaMenos: "ΔA = 0 · ΔZ = +1", gama: "ΔA = 0 · ΔZ = 0", betaMais: "ΔA = 0 · ΔZ = −1", captura: "ΔA = 0 · ΔZ = −1", ti: "ΔA = 0 · ΔZ = 0" }[c.em];
  s += texto(d1, M, 92, caber(d1, L - 16, 3.5 * k, 700), { peso: 700, cor: p.tinta, ancora: "middle" });
  s += texto(d2, M, 96.8, caber(d2, L - 16, 3.1 * k, 500), { peso: 500, cor: p.t2, ancora: "middle" });
  s += marcadorSVG(marcadorDe(c.id), 11, 102, 32);
  s += qrSVG(lib, `${base()}#/${R.conceito}`, 66, 102, 27);
  s += texto("Página conceitual", 79.5, 134.2, 2.9 * Math.min(k, 1.1), { peso: 700, cor: p.tinta, ancora: "middle" });
  s += texto(codigoDe(c.id), 9, 141.3, 2.7, { peso: 700, cor: p.t2 }) + texto(turma || "GEPTEC, IFAL Campus Batalha", L - 9, 141.3, caber(turma || "GEPTEC, IFAL Campus Batalha", 62, 2.7, 600), { peso: 600, cor: p.t2, ancora: "end" });
  return svg(s);
}

export function verso(D, c, { lib, v, pergunta }){
  const p = paleta(c, v), k = v === "ampliada" ? 1.25 : 1, R = rotas(D, c);
  let s = moldura(p, 14);
  s += texto(c.nome, 9, 11.4, caber(c.nome, 66, 5 * k, 800), { peso: 800, cor: p.tbanda });
  s += texto(c.n ? `${c.n.simbolo}-${c.n.A} · ${codigoDe(c.id)}` : `${EMISSAO[c.em].s} · ${codigoDe(c.id)}`, L - 9, 11.4, 3, { peso: 700, cor: p.tbanda, ancora: "end" });
  const n = c.n, serie = n && n.series && n.series[0] ? D.series.find(x => x.id === n.series[0]) : null;
  const blocos = n ? [
    ["Dados científicos", `${n.Z} prótons e ${n.N} nêutrons (A = ${n.A}). ${n.estavel ? "Núcleo estável." : `Meia-vida: ${meiaVida(n.meiaVida)}.`}${n.estado && n.estado !== "fundamental" ? " Estado metaestável." : ""}`],
    ...(n.modos && n.modos.length ? [["Decaimento", n.modos.map(m => `${EMISSAO[m.tipo] ? EMISSAO[m.tipo].s : m.rotulo}${m.pct != null ? ` (${String(m.pct).replace(".", ",")}%)` : ""}${m.produto && D.porId.has(m.produto) ? ` → ${D.porId.get(m.produto).nome}` : ""}`).join("; ") + "."]] : []),
    ...(serie ? [["Série", serie.nome + "."]] : [])
  ] : [["O que acontece", EMISSAO[c.em].txt]];
  blocos.push(["Desafio", pergunta || desafio(D, c)]);
  let tam = 3.4 * k, ls;
  for (;; tam -= 0.1) { ls = blocos.map(b => quebrar(b[1], L - 18, tam, 500)); if (tam < 2.3 || ls.reduce((h, l) => h + (l.length + 1) * tam * 1.27 + 1.6, 0) <= 80) break; }
  let y = 23.5; const cT = p.banda === "#000" || p.banda === "none" ? p.tinta : c.cor === "#FFF112" ? "#8a6d00" : c.cor;
  blocos.forEach((b, i) => { s += texto(b[0], 9, y, tam * 0.95, { peso: 800, cor: cT }); ls[i].forEach(l => { y += tam * 1.27; s += texto(l, 9, y, tam, { peso: 500, cor: p.tinta }); }); y += tam * 1.27 + 1.6; });
  s += `<line x1="9" y1="104" x2="${L - 9}" y2="104" stroke="#d3d9dd" stroke-width="0.3"/>`;
  [[10, "Aumentada", "Abra o leitor e aponte para o marcador.", R.ra], [56, "Virtual", "Abra o modelo e toque em RV.", R.rv]].forEach(([X, a, b, u]) => {
    s += qrSVG(lib, `${base()}#/${u}`, X, 108, 20);
    s += texto("Realidade", X + 22.5, 110.6, 3 * Math.min(k, 1.1), { peso: 800, cor: p.tinta }) + texto(a, X + 22.5, 114.4, 3 * Math.min(k, 1.1), { peso: 800, cor: p.tinta });
    quebrar(b, 18, 2.6, 500).forEach((l, i) => { s += texto(l, X + 22.5, 118.4 + i * 3.1, 2.6, { peso: 500, cor: p.t2 }); });
  });
  quebrar(CREDITO, L - 18, 2.4, 500).forEach((l, i) => { s += texto(l, 9, 134.6 + i * 2.9, 2.4, { peso: 500, cor: p.t2 }); });
  s += texto("RadioLab 3D · GEPTEC, IFAL Campus Batalha", 9, 141.6, 2.5, { peso: 700, cor: p.t2 });
  return svg(s);
}

/* o modelo em 3D, num desenhista só (um contexto WebGL para todos os cartões), recortado pelo contorno */
let R3 = null;
export async function foto3D(c, estilo = "bolas"){
  const [THREE, C] = await Promise.all([import("three"), import("./cenas3d.js")]);
  if (!R3) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 800;
    const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.setSize(800, 800, false); ren.setClearColor(0, 0); ren.outputColorSpace = THREE.SRGBColorSpace;
    const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 300), grupo = new THREE.Group();
    cena.add(new THREE.HemisphereLight(0xffffff, 0x5a6480, 1.5)); const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(3, 5, 8); cena.add(l); cena.add(grupo);
    R3 = { THREE, ren, cena, cam, grupo };
  }
  const { ren, cena, cam, grupo } = R3; grupo.clear();
  const g = c.em ? emissaoGrupo(THREE, c.em) : C.nucleoGrupo(c.n, estilo); g.traverse(o => { if (o.isSprite) o.visible = false; }); grupo.add(g); grupo.rotation.set(0.25, -0.4, 0);
  const r = new THREE.Box3().setFromObject(grupo).getBoundingSphere(new THREE.Sphere()).radius || 2;
  cam.position.set(0, 0, r / Math.sin(cam.fov * Math.PI / 360) * 1.04); cam.lookAt(0, 0, 0); ren.render(cena, cam);
  const N = 800, cv = document.createElement("canvas"); cv.width = cv.height = N; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(ren.domElement, 0, 0);
  const d = cx.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y += 2) for (let xx = 0; xx < N; xx += 2) if (d[(y * N + xx) * 4 + 3] > 10) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const out = document.createElement("canvas"); out.width = out.height = 600;
  if (x1 >= 0) { const lado = Math.max(x1 - x0, y1 - y0) * 1.06 + 8, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; out.getContext("2d").drawImage(cv, mx - lado / 2, my - lado / 2, lado, lado, 0, 0, 600, 600); }
  return out.toDataURL("image/png");
}

/* SVG → canvas (300 dpi) → blob */
export function rasterizar(s, tipo = "image/png"){
  return new Promise((ok, erro) => {
    const im = new Image(), u = URL.createObjectURL(new Blob([s], { type: "image/svg+xml" }));
    im.onload = () => { const cv = document.createElement("canvas"); cv.width = Math.round(L * MM); cv.height = Math.round(A * MM); const c = cv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); cv.toBlob(b => b ? ok(b) : erro(new Error("o navegador não gerou a imagem")), tipo, 0.92); };
    im.onerror = () => { URL.revokeObjectURL(u); erro(new Error("o desenho do cartão não carregou")); }; im.src = u;
  });
}

/* PDF A4 com as imagens em JPEG. paginas = [[{jpg,x,y,w,h}]], em milímetros a partir do alto. */
export async function montarPDF(paginas){
  const enc = new TextEncoder(), partes = [], pos = []; let n = 0;
  const add = v => { const b = typeof v === "string" ? enc.encode(v) : v; partes.push(b); n += b.length; }, obj = (i, ...v) => { pos[i] = n; add(`${i} 0 obj\n`); v.forEach(add); add("\nendobj\n"); }, pt = v => (v * 72 / 25.4).toFixed(3);
  const unicas = [...new Set(paginas.flat().map(i => i.jpg))], im = new Map(unicas.map((b, i) => [b, 3 + i])), p0 = 3 + unicas.length;
  add("%PDF-1.4\n%"); add(new Uint8Array([226, 227, 207, 211, 10]));
  obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, `<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_, i) => `${p0 + 2 * i} 0 R`).join(" ")}]>>`);
  for (const b of unicas) { const d = new Uint8Array(await b.arrayBuffer()); obj(im.get(b), `<</Type/XObject/Subtype/Image/Width ${Math.round(L * MM)}/Height ${Math.round(A * MM)}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n`, d, "\nendstream"); }
  paginas.forEach((p, i) => {
    const s = p.map(k => `q ${pt(k.w)} 0 0 ${pt(k.h)} ${pt(k.x)} ${pt(297 - k.y - k.h)} cm /I${im.get(k.jpg)} Do Q`).join("\n"), res = [...new Set(p.map(k => im.get(k.jpg)))].map(k => `/I${k} ${k} 0 R`).join("");
    obj(p0 + 2 * i, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt(210)} ${pt(297)}]/Resources<</XObject<<${res}>>>>/Contents ${p0 + 2 * i + 1} 0 R>>`); obj(p0 + 2 * i + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
  });
  const xref = n, tot = p0 + 2 * paginas.length; add(`xref\n0 ${tot}\n0000000000 65535 f \n`); for (let i = 1; i < tot; i++) add(String(pos[i]).padStart(10, "0") + " 00000 n \n");
  add(`trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`); return new Blob(partes, { type: "application/pdf" });
}
/* distribui os cartões nas folhas; o verso vem espelhado para casar na impressão frente e verso */
export function paginar(cs, porFolha, comVerso){
  const col = { 1: 1, 4: 2, 9: 3 }[porFolha], w = Math.min(210 / col, 297 / col * L / A), h = w * A / L, x0 = (210 - col * w) / 2, y0 = (297 - col * h) / 2, out = [];
  for (let i = 0; i < cs.length; i += porFolha) {
    const g = cs.slice(i, i + porFolha);
    for (const lado of comVerso ? ["f", "v"] : ["f"]) out.push(g.map((c, k) => { const q = k % col; return { jpg: c[lado], x: x0 + (lado === "v" ? col - 1 - q : q) * w, y: y0 + Math.floor(k / col) * h, w, h }; }));
  }
  return out;
}
const dataURL = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(b); });

export async function montar(el, ctx, [g0]){
  const D = ctx.D, todos = cartoes(D), grupos = GRUPOS(D), local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const sel = new Set(todos.filter(c => grupos.some(g => g[0] === g0) ? c.grupo === g0 : c.grupo === "u238" || ["em:alfa", "em:betaMenos", "em:gama"].includes(c.id)).map(c => c.id));
  el.innerHTML = `
  <div class="cab"><h1>Cartões de RA</h1><p>Cada núcleo e cada emissão tem um cartão para imprimir (105 × 148 mm), com o modelo em 3D, um marcador de RA e QR Codes.
  Aponte o <a href="#/ra">RadioLab RA</a> para o marcador e o modelo aparece sobre o cartão. Estes não são as cartas do jogo: essas estão em <a href="#/cartas">As cartas</a>.</p></div>
  ${local ? `<p class="dica">Você está na versão de teste: os QR Codes gerados aqui só abrem neste computador. Imprima para a turma pela versão publicada.</p>` : ""}
  <section class="painel cr-painel">
    <div class="series-bt cr-grupos" role="group" aria-label="Escolher um grupo">${grupos.map(([k, t]) => `<button type="button" data-g="${k}" aria-pressed="false">${esc(t)} (${todos.filter(c => c.grupo === k).length})</button>`).join("")}<button type="button" data-g="todas">Todas (${todos.length})</button><button type="button" data-g="nada">Nenhuma</button></div>
    <details><summary>Escolher um a um</summary><div class="cr-escolha">${todos.map(c => `<label class="cr-tg"><input type="checkbox" value="${esc(c.id)}"> ${esc(c.n ? `${c.n.simbolo}-${c.n.A}` : EMISSAO[c.em].s)}</label>`).join("")}</div></details>
    <div class="cr-ops"><label>Versão <select id="cVer">${VERSOES.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join("")}</select></label>
      <label>Cartões por folha A4 <select id="cN"><option value="1">1 (grande)</option><option value="4" selected>4</option><option value="9">9 (pequenos)</option></select></label>
      <label>Turma, escola ou professor (frente) <input id="cT" maxlength="50" autocomplete="off"></label>
      <label>Desafio próprio para o verso (opcional) <input id="cP" maxlength="160" autocomplete="off"></label></div>
    <p class="cr-linha"><label><input type="checkbox" id="cV" checked> Imprimir o verso</label></p>
    <p class="cr-linha"><button type="button" class="btn" id="cPdf">⬇ Baixar PDF</button> <button type="button" class="btn sec" id="cImp">🖨 Imprimir</button> <button type="button" class="btn sec" id="cZip">🗂 Baixar tudo (ZIP: PNG e SVG)</button> <a class="btn sec" href="#/ra">📷 Abrir o RadioLab RA</a></p>
    <p class="dica" id="cM" role="status"></p></section>
  <div class="cr-grade" id="cG"></div>`;
  const G = $("#cG", el), msg = t => { if (!saiu) $("#cM", el).textContent = t; }, urls = new Set(); let cs = new Map(), rodada = 0, saiu = false, pronto = Promise.resolve();
  const [logo, lib] = await Promise.all([fetch("icone-192.png").then(r => r.ok ? r.blob() : null).then(b => b && dataURL(b)).catch(() => null), import("../../geometriamolecular/vendor/qrcode/qrcode.js").then(m => m.default), carregarAruco()]);
  if (saiu) return { desmontar(){} };
  const url = b => { const u = URL.createObjectURL(b); urls.add(u); return u; }, fotos = new Map();
  const ops = () => ({ lib, logo, v: $("#cVer", el).value, turma: $("#cT", el).value.trim(), pergunta: $("#cP", el).value.trim() });
  const pinta = () => {
    el.querySelectorAll(".cr-escolha input").forEach(i => { i.checked = sel.has(i.value); });
    el.querySelectorAll("[data-g]").forEach(b => { const k = b.dataset.g, g = todos.filter(c => c.grupo === k); if (g.length) b.setAttribute("aria-pressed", String(g.every(c => sel.has(c.id)))); });
    ["#cPdf", "#cImp", "#cZip"].forEach(s => { $(s, el).disabled = !sel.size; });
  };
  async function gerar(tudoNovo){
    const r = ++rodada; pinta(); if (tudoNovo) { cs = new Map(); G.innerHTML = ""; urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); }
    const lista = todos.filter(c => sel.has(c.id)), o = ops();
    G.querySelectorAll("figure").forEach(fg => { if (!sel.has(fg.dataset.id)) fg.remove(); });
    for (let i = 0; i < lista.length; i++) {
      const c = lista[i];
      if (!cs.has(c.id)) {
        msg(`Desenhando ${i + 1} de ${lista.length}…`);
        if (!fotos.has(c.id)) { try { fotos.set(c.id, await foto3D(c)); } catch (e) { fotos.set(c.id, null); } }
        const fs = frente(D, c, { ...o, foto: fotos.get(c.id) }), vs = verso(D, c, o);
        const item = { c, fs, vs, f: await rasterizar(fs, "image/jpeg"), v: await rasterizar(vs, "image/jpeg") };
        if (r !== rodada || saiu) return; cs.set(c.id, item);
      }
      if (!G.querySelector(`[data-id="${CSS.escape(c.id)}"]`)) mostrar(cs.get(c.id));
    }
    msg(lista.length ? `${lista.length > 1 ? lista.length + " cartões prontos" : "1 cartão pronto"}. Imprima em tamanho real (100%). Para o verso casar com a frente, vire pela borda longa.` : "Escolha pelo menos um cartão.");
  }
  function mostrar(it){
    const c = it.c, fg = document.createElement("figure"); fg.className = "cr-cartao"; fg.dataset.id = c.id;
    fg.innerHTML = `<div class="cr-par"><img src="${url(it.f)}" alt="Frente do cartão de ${esc(c.nome)}: notação, modelo em 3D, marcador de RA e QR Code"><img src="${url(it.v)}" alt="Verso do cartão de ${esc(c.nome)}: dados, desafio e QR Codes de RA e RV"></div>
      <figcaption><b>${esc(c.nome)}</b> · ${esc(codigoDe(c.id))} <button type="button" class="btn peq sec" data-b="png">⬇ PNG</button> <button type="button" class="btn peq sec" data-b="svg">⬇ SVG</button></figcaption>`;
    const ordem = todos.map(t => t.id); G.insertBefore(fg, [...G.querySelectorAll("figure")].find(y => ordem.indexOf(y.dataset.id) > ordem.indexOf(c.id)) || null);
    fg.querySelector("[data-b=png]").onclick = async () => { baixar(await rasterizar(it.fs), `radiolab-cartao-${c.arq}-frente.png`); if ($("#cV", el).checked) { const b = await rasterizar(it.vs); setTimeout(() => baixar(b, `radiolab-cartao-${c.arq}-verso.png`), 400); } };
    fg.querySelector("[data-b=svg]").onclick = () => { baixar(new Blob([it.fs], { type: "image/svg+xml" }), `radiolab-cartao-${c.arq}-frente.svg`); if ($("#cV", el).checked) setTimeout(() => baixar(new Blob([it.vs], { type: "image/svg+xml" }), `radiolab-cartao-${c.arq}-verso.svg`), 400); };
  }
  const roda = novo => { pronto = gerar(novo).catch(e => msg("Não foi possível desenhar os cartões: " + e.message)); };
  const prontos = () => todos.filter(c => sel.has(c.id)).map(c => cs.get(c.id)).filter(Boolean);
  const pdf = async () => { await pronto; return montarPDF(paginar(prontos(), +$("#cN", el).value, $("#cV", el).checked)); };
  el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
    const k = b.dataset.g, g = k === "todas" ? todos : todos.filter(c => c.grupo === k);
    if (k === "nada") sel.clear(); else if (k !== "todas" && g.every(c => sel.has(c.id))) g.forEach(c => sel.delete(c.id)); else g.forEach(c => sel.add(c.id)); roda();
  });
  el.querySelectorAll(".cr-escolha input").forEach(i => i.onchange = () => { i.checked ? sel.add(i.value) : sel.delete(i.value); roda(); });
  ["#cT", "#cP", "#cVer"].forEach(s => { $(s, el).onchange = () => roda(true); });
  const acao = (s, fn) => { $(s, el).onclick = async () => { const b = $(s, el), t = b.textContent; b.disabled = true; b.textContent = "Preparando…"; try { await fn(); } catch (e) { msg("Não foi possível: " + e.message); } b.disabled = !sel.size; b.textContent = t; }; };
  acao("#cPdf", async () => baixar(await pdf(), `radiolab-cartoes-${$("#cVer", el).value}-${$("#cN", el).value}-por-folha.pdf`));
  acao("#cImp", async () => {
    const j = window.open("", "_blank"); if (!j) { msg("O navegador bloqueou a janela de impressão. Baixe o PDF e imprima por ele."); return; }
    j.document.write("<p>Preparando a impressão…</p>"); try { j.location.href = URL.createObjectURL(await pdf()); } catch (e) { j.close(); throw e; }
  });
  acao("#cZip", async () => {
    await pronto; const v = $("#cV", el).checked, arqs = [];
    for (const it of prontos()) { arqs.push({ nome: `png/${it.c.arq}-frente.png`, blob: await rasterizar(it.fs) }, { nome: `svg/${it.c.arq}-frente.svg`, blob: new Blob([it.fs], { type: "image/svg+xml" }) }); if (v) arqs.push({ nome: `png/${it.c.arq}-verso.png`, blob: await rasterizar(it.vs) }, { nome: `svg/${it.c.arq}-verso.svg`, blob: new Blob([it.vs], { type: "image/svg+xml" }) }); }
    baixar(await montarZip(arqs), `radiolab-cartoes-${$("#cVer", el).value}.zip`);
  });
  roda();
  return { desmontar(){ saiu = true; rodada++; urls.forEach(u => URL.revokeObjectURL(u)); } };
}
