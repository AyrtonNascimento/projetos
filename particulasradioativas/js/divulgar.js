/* RadioLab 3D · Divulgação (V5.0, seção 44 do prompt) · só o administrador
   Gera, no próprio navegador, imagens PNG para divulgação científica: cartão de um radionuclídeo (com o núcleo em 3D),
   infográfico das emissões e carrossel de uma série (um PNG por passo, num .zip). Formatos da seção 44:
   horizontal 1920 × 1080, vertical 1080 × 1920 e quadrado 1080 × 1080. Cada imagem leva a identificação
   institucional, os créditos e a referência dos dados. Vídeos: a gravação de até 3 minutos fica no alto de cada cena 3D. */
import { esc } from "../../geometriamolecular/js/util.js";
import { meiaVida, caminhos } from "./motor.js";
import { montarZip, baixar } from "../../zip.js?v=1";
import { opcoesNuclideos } from "./modelos.js";

export const FORMATOS = { horizontal: [1920, 1080, "Horizontal 1920 × 1080 (apresentação, YouTube)"], vertical: [1080, 1920, "Vertical 1080 × 1920 (Stories, Reels)"], quadrado: [1080, 1080, "Quadrado 1080 × 1080 (feed, carrossel)"] };
export const CREDITOS = "RadioLab 3D · GEPTEC/IFAL Campus Batalha · jogo Partículas Radioativas, de Ayrton Matheus da Silva Nascimento (2025)";
export const FONTE = "Dados: IAEA Nuclear Data Section, LiveChart of Nuclides (ENSDF), consulta em 31/12/2026";
export const AVISO = "Modelo didático: fora de escala; não é imagem real do núcleo.";
const COR = { fundo: "#10253B", fundo2: "#17385a", texto: "#ffffff", suave: "#c9d6e6", p: "#EF4444", n: "#00A9E0", am: "#FACC15", verde: "#10B981" };
const LETRA = "Nunito, 'Segoe UI', system-ui, sans-serif";
const EMISSOES = [
  ["α", "alfa", "A − 4 · Z − 2", "Saem juntos 2 prótons e 2 nêutrons (um núcleo de hélio-4).", COR.p],
  ["β⁻", "beta menos", "A igual · Z + 1", "Um nêutron vira próton; nascem um elétron e um antineutrino.", COR.n],
  ["β⁺", "beta mais", "A igual · Z − 1", "Um próton vira nêutron; nascem um pósitron e um neutrino.", "#F472B6"],
  ["CE", "captura eletrônica", "A igual · Z − 1", "O núcleo captura um elétron; um próton vira nêutron e sai um neutrino.", "#A78BFA"],
  ["γ", "gama", "A igual · Z igual", "Só energia (radiação eletromagnética): o núcleo passa a um estado de energia menor.", COR.am]
];

/* ---------- desenho em canvas ---------- */
function quebrar(g, texto, larg){
  const palavras = String(texto).split(" "), linhas = []; let l = "";
  palavras.forEach(p => { const t = l ? l + " " + p : p; if (g.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; });
  if (l) linhas.push(l); return linhas;
}
function texto(g, t, x, y, { px = 40, peso = 700, cor = COR.texto, larg = 9999, alinha = "left", entre = 1.25 } = {}){
  g.font = `${peso} ${px}px ${LETRA}`; g.fillStyle = cor; g.textAlign = alinha; g.textBaseline = "top";
  const ls = quebrar(g, t, larg); ls.forEach((l, i) => g.fillText(l, x, y + i * px * entre)); return y + ls.length * px * entre;
}
const carregadas = new Map();
function imagem(src){
  if (!carregadas.has(src)) carregadas.set(src, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
  return carregadas.get(src);
}
async function fundo(g, W, H){
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, COR.fundo); gr.addColorStop(1, COR.fundo2); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
/* faixa de baixo: logos, créditos e referência */
async function rodape(g, W, H){
  const h = Math.round(Math.min(W, H) * (W > H ? 0.15 : 0.19)), y = H - h;
  g.fillStyle = "#ffffff"; g.fillRect(0, y, W, h);
  const [ge, ifal, ic] = await Promise.all([imagem("geptec-horizontal.png"), imagem("ifal-horizontal.png"), imagem("icone-192.png")]);
  let x = 36; const lh = h * 0.5;
  for (const im of [ic, ge, ifal]) if (im) { const w = im.width * lh / im.height; g.drawImage(im, x, y + (h - lh) / 2, w, lh); x += w + 28; }
  /* a letra diminui até os créditos e a fonte caberem na faixa */
  const larg = W - x - 36; let px = Math.max(18, Math.round(h * 0.13));
  const altura = q => { g.font = `700 ${q}px ${LETRA}`; const a = quebrar(g, CREDITOS, larg).length * q * 1.25; g.font = `500 ${q * 0.9}px ${LETRA}`; return a + 4 + quebrar(g, FONTE + ". " + AVISO, larg).length * q * 0.9 * 1.25; };
  while (px > 12 && altura(px) > h * 0.86) px -= 1;
  let yy = texto(g, CREDITOS, x, y + (h - altura(px)) / 2, { px, peso: 700, cor: "#10253B", larg });
  texto(g, FONTE + ". " + AVISO, x, yy + 4, { px: px * 0.9, peso: 500, cor: "#334155", larg });
  return y;
}
/* o núcleo em 3D, desenhado num canvas WebGL fora da tela (sem WebGL: um desenho plano) */
let R3 = null;
async function foto3d(n, px){
  try {
    const { THREE } = await import("./palco3d.js"), C = await import("./cenas3d.js");
    if (!R3) {
      const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.outputColorSpace = THREE.SRGBColorSpace;
      const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight(0xeaf2ff, 0x202a44, 1.3));
      const l1 = new THREE.DirectionalLight(0xffffff, 1.5); l1.position.set(4, 6, 8); cena.add(l1); const l2 = new THREE.DirectionalLight(0x9fc4ff, 0.6); l2.position.set(-6, -2, -4); cena.add(l2);
      R3 = { ren, cena, cam: new THREE.PerspectiveCamera(35, 1, 0.1, 400) };
    }
    const { ren, cena, cam } = R3; ren.setSize(px, px, false);
    const gN = C.nucleoGrupo(n); gN.rotation.set(0.35, 0.6, 0); cena.add(gN);
    cam.position.set(0, 0, (gN.userData.R + 0.7) / Math.sin(35 * Math.PI / 360) * 1.12); cam.lookAt(0, 0, 0); ren.render(cena, cam); cena.remove(gN);
    return ren.domElement;
  } catch (e) { return null; }
}
function plano(g, n, cx, cy, R){
  const k = Math.max(4, Math.round(R / Math.cbrt(n.A) / 1.1)); let s = n.A * 7 + 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n.A; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (R - k); g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, k, 0, 6.283); g.fillStyle = i < n.Z ? COR.p : COR.n; g.fill(); }
}
async function nucleoEm(g, n, cx, cy, lado){
  const c = await foto3d(n, Math.round(lado));
  if (c) g.drawImage(c, cx - lado / 2, cy - lado / 2, lado, lado); else plano(g, n, cx, cy, lado / 2);
}
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }, SUB = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉" };
const nota = n => `${String(n.A).replace(/\d/g, c => SUP[c])}${String(n.Z).replace(/\d/g, c => SUB[c])}${n.simbolo}${n.estado && n.estado !== "fundamental" ? "ᵐ" : ""}`;
const modosTxt = (D, n) => (n.modos || []).filter(m => m.tipo !== "gama").map(m => `${m.rotulo} ${String(m.pct).replace(".", ",")} % → ${D.porId.get(m.produto) ? D.porId.get(m.produto).nome : m.produto}`);
const seriesDe = (D, n) => D.series.filter(s => s.membros.includes(n.id)).map(s => s.nome);

/* cartão de um radionuclídeo; extra = { passo: "Passo 3 de 15", prox: "α → Ra-226" } no carrossel */
export async function cartao(cv, D, n, fmt, extra = {}){
  const [W, H] = FORMATOS[fmt]; cv.width = W; cv.height = H; const g = cv.getContext("2d");
  await fundo(g, W, H); const base = await rodape(g, W, H), deitado = W > H, m = 64;
  const lado = deitado ? Math.min(base - 2 * m, W * 0.44) : Math.min(W - 2 * m, base * (fmt === "quadrado" ? 0.4 : 0.5));
  const cx = deitado ? m + lado / 2 : W / 2, cy = deitado ? base / 2 : m + lado / 2 + (extra.passo ? 50 : 0);
  if (extra.passo) texto(g, extra.passo, deitado ? m : W / 2, m * 0.7, { px: 34, cor: COR.am, alinha: deitado ? "left" : "center" });
  await nucleoEm(g, n, cx, cy, lado);
  let x = deitado ? m * 2 + lado : m, y = deitado ? m * 1.4 + (extra.passo ? 40 : 0) : cy + lado / 2 + 24; const larg = W - x - m, esc1 = fmt === "quadrado" ? 0.72 : 1;
  y = texto(g, nota(n), x, y, { px: 120 * esc1, peso: 800, larg });
  y = texto(g, n.nome, x, y, { px: 64 * esc1, peso: 800, larg }) + 10;
  y = texto(g, `${n.Z} prótons · ${n.N} nêutrons · A = ${n.A}`, x, y, { px: 40 * esc1, peso: 700, cor: COR.suave, larg }) + 14;
  y = texto(g, n.estavel ? "Estável: não decai." : `Meia-vida: ${meiaVida(n.meiaVida)}`, x, y, { px: 44 * esc1, peso: 800, cor: n.estavel ? COR.verde : COR.am, larg }) + 8;
  /* as linhas de baixo só entram se couberem acima da faixa dos créditos */
  const cabe = px => y + px * 1.25 < base - 60;
  for (const t of modosTxt(D, n).slice(0, 3)) if (cabe(36 * esc1)) y = texto(g, t, x, y, { px: 36 * esc1, peso: 600, larg });
  if (extra.prox && cabe(38 * esc1)) y = texto(g, extra.prox, x, y + 12, { px: 38 * esc1, peso: 800, cor: COR.am, larg });
  const s = seriesDe(D, n); if (s.length && cabe(32 * esc1 + 8)) texto(g, s.join(" · "), x, y + 8, { px: 32 * esc1, peso: 600, cor: COR.suave, larg });
  g.font = `600 22px ${LETRA}`; g.fillStyle = COR.suave; g.textAlign = "right"; g.fillText("prótons em vermelho · nêutrons em azul", W - m / 2, base - 34);
  return cv;
}
export async function infografico(cv, fmt){
  const [W, H] = FORMATOS[fmt]; cv.width = W; cv.height = H; const g = cv.getContext("2d");
  await fundo(g, W, H); const base = await rodape(g, W, H), m = 64;
  let y = texto(g, "As emissões radioativas", m, m * 0.8, { px: fmt === "horizontal" ? 70 : 64, peso: 800, larg: W - 2 * m });
  y = texto(g, "O que muda no número de massa (A) e no número atômico (Z)", m, y + 4, { px: 34, peso: 600, cor: COR.suave, larg: W - 2 * m }) + 20;
  const col = fmt === "horizontal" ? 2 : 1, lw = (W - 2 * m - (col - 1) * 40) / col, lh = (base - y - 30) / Math.ceil(EMISSOES.length / col) - 18;
  EMISSOES.forEach(([s, nome, muda, txt, c], i) => {
    const cx = m + (i % col) * (lw + 40), cy = y + Math.floor(i / col) * (lh + 18);
    g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.roundRect(cx, cy, lw, lh, 22); g.fill();
    const r = Math.min(lh * 0.36, 64); g.beginPath(); g.arc(cx + 24 + r, cy + lh / 2, r, 0, 6.283); g.fillStyle = c; g.fill();
    g.font = `800 ${Math.round(r * 0.95)}px ${LETRA}`; g.fillStyle = "#10253B"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, cx + 24 + r, cy + lh / 2 + 2);
    const tx = cx + 48 + 2 * r, tl = lw - (tx - cx) - 20, px = Math.min(36, lh * 0.2);
    let yy = texto(g, `${nome} · ${muda}`, tx, cy + lh * 0.14, { px: px * 1.05, peso: 800, larg: tl });
    texto(g, txt, tx, yy + 4, { px: px * 0.85, peso: 500, cor: COR.suave, larg: tl });
  });
  return cv;
}
/* o caminho mais provável da série, em cartões */
export function passosDaSerie(D, sid){
  const s = D.series.find(x => x.id === sid), c = caminhos(D.nuclideos, s.inicio, s.fim)[0];
  return { s, ids: c ? c.ids : [s.inicio] };
}
export async function carrossel(D, sid, fmt, aoAndar = () => {}){
  const { s, ids } = passosDaSerie(D, sid), arqs = [], dois = x => String(x).padStart(2, "0");
  const capa = document.createElement("canvas"), [W, H] = FORMATOS[fmt]; capa.width = W; capa.height = H; const g = capa.getContext("2d");
  await fundo(g, W, H); const base = await rodape(g, W, H), a = D.porId.get(s.inicio), b = D.porId.get(s.fim);
  let y = texto(g, s.nome, 64, base * 0.18, { px: 84, peso: 800, larg: W - 128 });
  y = texto(g, s.familia || "", 64, y + 8, { px: 44, peso: 700, cor: COR.am, larg: W - 128 });
  y = texto(g, `De ${a.nome} até ${b.nome}, em ${ids.length - 1} decaimentos pelo caminho mais provável. Arraste para o lado →`, 64, y + 30, { px: 44, peso: 600, cor: COR.suave, larg: W - 128 });
  arqs.push({ nome: "00-capa.png", blob: await new Promise(ok => capa.toBlob(ok, "image/png")) });
  for (let i = 0; i < ids.length; i++) {
    aoAndar(i + 1, ids.length);
    const n = D.porId.get(ids[i]), m = (n.modos || []).find(x => x.produto === ids[i + 1]), cv = document.createElement("canvas");
    await cartao(cv, D, n, fmt, { passo: `Passo ${i + 1} de ${ids.length}`, prox: m ? `${m.rotulo} → ${D.porId.get(m.produto).nome}` : n.estavel ? "Fim da série: estável." : "" });
    arqs.push({ nome: `${dois(i + 1)}-${n.id}.png`, blob: await new Promise(ok => cv.toBlob(ok, "image/png")) });
  }
  return { zip: await montarZip(arqs), n: arqs.length, s };
}

export function montar(el, ctx){
  const D = ctx.D, admin = !!(ctx.admin && ctx.admin());
  if (!admin) { el.innerHTML = `<div class="cab"><h1>Divulgação</h1></div><p class="vazio">Esta página é só para o administrador. Entre com a conta de administrador para gerar cartões, infográficos e carrosséis.</p>`; return; }
  const opF = sel => Object.entries(FORMATOS).map(([k, v]) => `<option value="${k}"${k === sel ? " selected" : ""}>${esc(v[2])}</option>`).join("");
  el.innerHTML = `
  <div class="cab"><h1>Divulgação</h1><p>Imagens para redes sociais e apresentações, feitas aqui no navegador, com a identificação do GEPTEC e do IFAL, os créditos e a fonte dos dados. Os vídeos (até 3 minutos, horizontal ou vertical) são gravados no alto de cada cena 3D, em <a href="#/modelos">Modelos 3D</a> e no <a href="#/universo">Universo Nuclear</a>.</p></div>
  <section class="painel dv"><h2>Cartão de um radionuclídeo</h2>
    <div class="dv-l"><label>Núcleo <select id="dv-n">${opcoesNuclideos(D, "u-238")}</select></label><label>Formato <select id="dv-f">${opF("quadrado")}</select></label></div>
    <div class="dv-bts"><button type="button" class="btn" id="dv-ver">Gerar a prévia</button><button type="button" class="btn sec" id="dv-png" disabled>⬇ Baixar PNG</button></div>
    <canvas class="dv-cv" id="dv-c" role="img" aria-label="Prévia do cartão"></canvas></section>
  <section class="painel dv"><h2>Infográfico das emissões</h2>
    <div class="dv-l"><label>Formato <select id="dv-if">${opF("horizontal")}</select></label></div>
    <div class="dv-bts"><button type="button" class="btn" id="dv-iver">Gerar a prévia</button><button type="button" class="btn sec" id="dv-ipng" disabled>⬇ Baixar PNG</button></div>
    <canvas class="dv-cv" id="dv-ic" role="img" aria-label="Prévia do infográfico das emissões"></canvas></section>
  <section class="painel dv"><h2>Carrossel de uma série</h2>
    <p class="mini">Uma capa e um cartão por nuclídeo do caminho mais provável, numerados, num arquivo .zip.</p>
    <div class="dv-l"><label>Série <select id="dv-s">${D.series.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join("")}</select></label><label>Formato <select id="dv-sf">${opF("quadrado")}</select></label></div>
    <div class="dv-bts"><button type="button" class="btn" id="dv-zip">⬇ Gerar e baixar o carrossel</button></div><p class="mini" id="dv-st" aria-live="polite"></p></section>`;
  const $ = q => el.querySelector(q), nome = t => "radiolab-" + t + ".png";
  const ocupado = async (b, fn) => { b.disabled = true; try { await fn(); } catch (e) { alert("Não foi possível gerar: " + e.message); } b.disabled = false; };
  $("#dv-ver").onclick = e => ocupado(e.currentTarget, async () => { await cartao($("#dv-c"), D, D.porId.get($("#dv-n").value), $("#dv-f").value); $("#dv-c").setAttribute("aria-label", `Prévia do cartão de ${D.porId.get($("#dv-n").value).nome}`); $("#dv-png").disabled = false; });
  $("#dv-png").onclick = () => $("#dv-c").toBlob(b => baixar(b, nome(`${$("#dv-n").value}-${$("#dv-f").value}`)), "image/png");
  $("#dv-iver").onclick = e => ocupado(e.currentTarget, async () => { await infografico($("#dv-ic"), $("#dv-if").value); $("#dv-ipng").disabled = false; });
  $("#dv-ipng").onclick = () => $("#dv-ic").toBlob(b => baixar(b, nome(`emissoes-${$("#dv-if").value}`)), "image/png");
  $("#dv-zip").onclick = e => ocupado(e.currentTarget, async () => {
    const r = await carrossel(D, $("#dv-s").value, $("#dv-sf").value, (i, n) => { $("#dv-st").textContent = `Desenhando o cartão ${i} de ${n}…`; });
    baixar(r.zip, `radiolab-carrossel-${r.s.id}-${$("#dv-sf").value}.zip`); $("#dv-st").textContent = `Pronto: ${r.n} imagens no arquivo .zip.`;
  });
}
