/* =========================================================
   Dominó Inorgânico · ferramentas da mesa (versão 5.0)
   · ⛶ Tela cheia: a partida ocupa a tela inteira (a página continua a mesma, então nada se perde entre as jogadas)
   · A− / A+: tamanho das peças da mesa (fica guardado no aparelho)
   · 🧊 Mesa em 3D: a mesma corrente, em 3D, com RA, RV, foto e gravação. As jogadas continuam pelos botões
     da mesa 2D (teclado, toque, leitor de tela); o 3D acompanha. A corrente segue em zigue-zague.
   · 📸 Foto e ⏺️ Gravar da mesa 2D (só administrador): a mesa é desenhada num canvas a partir dos dados da rodada.
     A barra é criada uma vez por partida e mudada de lugar a cada redesenho, para a gravação não parar.
   ========================================================= */
import { FUNCOES } from "./dados.js?v=20261226m";
import { layoutMesa } from "./lab.js?v=20261226m";
import { barraCaptura } from "../../captura.js?v=5";

const B = f => f.replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
const CHAVE = "domino_mesa_zoom";
const COR = { acido: "#b71c1c", base: "#1d4ed8", sal: "#166534", oxido: "#c2410c" };
let P3 = null, estado = null, cadeiaAtual = [], novaAtual = null;
const carregar3D = () => P3 ? Promise.resolve(P3) : import("./palco3d.js?v=20261226m").then(m => (P3 = m));
const temWebGL = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };
let em3D = false;
let capBarra = null, capDados = null;
const capCanvas = document.createElement("canvas");

/* ---------- foto e gravação da mesa 2D ---------- */
function fonteCaptura() {
  // a partida saiu da tela (Sair, fim): a gravação para sozinha e o vídeo é salvo
  if (!capBarra || !document.body.contains(capBarra.barra)) { if (capBarra) setTimeout(() => capBarra && !document.body.contains(capBarra.barra) && capBarra.parar(), 0); return null; }
  const d = capDados && capDados(); if (!d) return null;
  return { canvas: desenharMesaCanvas(capCanvas, d), fundo: "#0b3d2a" };
}
const ladoTxt = l => l.tipo === "formula" ? B(l.valor) : `${FUNCOES[l.valor].simbolo} ${FUNCOES[l.valor].nome}`;
function caixa(x, c, px, py, w, h, raio, fundo, borda) {
  x.beginPath(); x.roundRect(px, py, w, h, raio); x.fillStyle = fundo; x.fill(); if (borda) { x.lineWidth = 3; x.strokeStyle = borda; x.stroke(); }
}
function pecaCanvas(x, lados, px, py, w, h, destaque) {
  caixa(x, null, px, py, w, h, 14, "#fffdf7", destaque ? "#ffd54a" : "#1f2937");
  lados.forEach((l, i) => {
    const lx = px + (i ? w / 2 : 0);
    if (l.tipo === "funcao") { x.save(); x.beginPath(); x.roundRect(lx + 4, py + 4, w / 2 - 8, h - 8, 10); x.fillStyle = COR[l.valor] + "22"; x.fill(); x.restore(); }
    x.fillStyle = l.tipo === "funcao" ? COR[l.valor] : "#111827";
    x.font = `${l.tipo === "funcao" ? 800 : 700} ${l.tipo === "funcao" ? Math.round(h * 0.27) : Math.round(h * 0.34)}px ${l.tipo === "funcao" ? "system-ui,sans-serif" : "'Cambria Math',Cambria,'Segoe UI',serif"}`;
    x.textAlign = "center"; x.textBaseline = "middle";
    const txt = ladoTxt(l); let tam = parseInt(x.font.match(/(\d+)px/)[1]);
    while (x.measureText(txt).width > w / 2 - 14 && tam > 10) { tam--; x.font = x.font.replace(/\d+px/, tam + "px"); }
    x.fillText(txt, lx + w / 4, py + h / 2);
  });
  x.fillStyle = "#111827"; x.fillRect(px + w / 2 - 1.5, py + 8, 3, h - 16);
}
export function desenharMesaCanvas(cv, d) {
  const W = 1600, M = 40, pw = 230, ph = 84, gap = 14, porLinha = Math.max(1, Math.floor((W - 2 * M + gap) / (pw + gap)));
  const linhas = Math.max(1, Math.ceil(d.mesa.length / porLinha)), mao = d.mao || [], mw = 250, mh = 96, maoLinha = Math.max(1, Math.floor((W - 2 * M + gap) / (mw + gap)));
  const maoLinhas = mao.length ? Math.ceil(mao.length / maoLinha) : 0;
  const H = Math.round(130 + 96 + linhas * (ph + gap) + 40 + (mao.length ? 56 + maoLinhas * (mh + gap) : 0) + 70);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const x = cv.getContext("2d");
  x.fillStyle = "#f4f7fb"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#14213d"; x.textAlign = "left"; x.textBaseline = "alphabetic"; x.font = "900 44px system-ui,sans-serif"; x.fillText(d.titulo || "Dominó Inorgânico", M, 70);
  x.font = "700 24px system-ui,sans-serif"; x.fillStyle = "#334155"; x.fillText(d.placar || "", M, 108);
  // a mesa verde
  const my = 130, mhT = 96 + linhas * (ph + gap) + 20;
  const g = x.createRadialGradient(W / 2, my + mhT / 2, 40, W / 2, my + mhT / 2, W * 0.6); g.addColorStop(0, "#1f7a4d"); g.addColorStop(1, "#0f4d31");
  x.beginPath(); x.roundRect(M - 16, my, W - 2 * M + 32, mhT, 24); x.fillStyle = g; x.fill();
  const [pe, pd] = d.pontas || [null, null];
  x.font = "800 24px system-ui,sans-serif"; x.fillStyle = "#d1fae5"; x.textAlign = "center";
  if (d.mesa.length) { x.fillText(`◀ ponta esquerda: ${pe ? ladoTxt(pe) : "—"}`, W * 0.27, my + 50); x.fillText(`ponta direita: ${pd ? ladoTxt(pd) : "—"} ▶`, W * 0.73, my + 50); }
  else x.fillText("Mesa vazia", W / 2, my + 56);
  const larg = n => n * pw + (n - 1) * gap;
  for (let k = 0; k < d.mesa.length; k++) {
    const lin = Math.floor(k / porLinha), col = k % porLinha, nl = Math.min(porLinha, d.mesa.length - lin * porLinha);
    pecaCanvas(x, d.mesa[k].lados, (W - larg(nl)) / 2 + col * (pw + gap), my + 86 + lin * (ph + gap), pw, ph, d.nova != null && d.mesa[k].id === d.nova);
  }
  let y = my + mhT + 50;
  if (d.msg) { x.textAlign = "left"; x.font = "600 24px system-ui,sans-serif"; x.fillStyle = "#1f2937"; x.fillText(d.msg.length > 110 ? d.msg.slice(0, 108) + "…" : d.msg, M, y); }
  if (mao.length) {
    y += 46; x.textAlign = "left"; x.font = "900 28px system-ui,sans-serif"; x.fillStyle = "#14213d"; x.fillText(d.rotuloMao || "Suas peças", M, y); y += 18;
    mao.forEach((p, k) => { const lin = Math.floor(k / maoLinha), col = k % maoLinha, nl = Math.min(maoLinha, mao.length - lin * maoLinha);
      pecaCanvas(x, [{ tipo: "funcao", valor: p.rotulo }, { tipo: "formula", valor: p.formula }], (W - (nl * mw + (nl - 1) * gap)) / 2 + col * (mw + gap), y + lin * (mh + gap), mw, mh, false); });
  }
  return cv;
}

export const zoomAtual = () => { const v = +(localStorage.getItem(CHAVE) || 1); return v >= 0.7 && v <= 1.8 ? v : 1; };
function aplicarZoom() { document.documentElement.style.setProperty("--zp", zoomAtual()); }
aplicarZoom();

/* ---------- barra ---------- */
export function barraMesaHTML() {
  const cheia = document.body.classList.contains("jogo-cheio");
  return `<div class="mesa-ferr nao-imprime" role="toolbar" aria-label="Ferramentas da mesa">
    <button type="button" class="bt mini" data-mf="cheia" aria-pressed="${cheia}">${cheia ? "🗗 Sair da tela cheia" : "⛶ Tela cheia"}</button>
    <button type="button" class="bt mini" data-mf="menor" aria-label="Diminuir as peças da mesa">A−</button>
    <button type="button" class="bt mini" data-mf="maior" aria-label="Aumentar as peças da mesa">A+</button>
    ${temWebGL() ? `<button type="button" class="bt mini pri" data-mf="3d" aria-pressed="${em3D}">${em3D ? "🖼 Só a mesa 2D" : "🧊 Mesa em 3D"}</button>` : ""}
  </div>${em3D ? `<div class="mesa3d-lugar"></div>` : ""}`;
}

/* liga a barra depois de cada desenho da mesa. mesa = itens { id, lados }; nova = id da peça que acabou de entrar */
export function ligarMesa(root, { mesa = [], nova = null, redesenhar, captura } = {}) {
  cadeiaAtual = mesa; novaAtual = nova;
  const sec = root.querySelector("section.mesa");
  if (captura && sec) {
    capDados = captura;
    if (!capBarra) capBarra = barraCaptura(sec, fonteCaptura, () => "domino-inorganico-mesa-2d", { classe: "cap-mesa", marca: "Dominó Inorgânico · GEPTEC/IFAL" });
    sec.prepend(capBarra.barra);   // a mesma barra passa para a mesa nova: a gravação continua
  }
  root.querySelectorAll("[data-mf]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.mf;
    if (k === "cheia") alternarCheia();
    if (k === "menor" || k === "maior") { const z = Math.round(Math.min(1.8, Math.max(0.7, zoomAtual() + (k === "maior" ? 0.15 : -0.15))) * 100) / 100; localStorage.setItem(CHAVE, z); aplicarZoom(); }
    if (k === "3d") { em3D = !em3D; if (!em3D) pararMesa3D(); redesenhar && redesenhar(); }
    if (k === "cheia" || k === "3d") { const nb = document.querySelector(`[data-mf="${k}"]`); nb && nb.focus(); }
  }));
  const lugar = root.querySelector(".mesa3d-lugar");
  if (em3D && lugar) montar3D(lugar);
}

/* ---------- tela cheia (a classe no body funciona mesmo onde a API de tela cheia não existe, como no iPhone) ---------- */
function alternarCheia() {
  const ligar = !document.body.classList.contains("jogo-cheio");
  document.body.classList.toggle("jogo-cheio", ligar);
  const de = document.documentElement;
  try {
    if (ligar && de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen().catch(() => {});
    if (!ligar && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  } catch (e) { /* segue só com a classe */ }
  atualizarBotaoCheia();
  window.dispatchEvent(new Event("resize"));
}
function atualizarBotaoCheia() {
  const cheia = document.body.classList.contains("jogo-cheio");
  document.querySelectorAll('[data-mf="cheia"]').forEach(b => { b.setAttribute("aria-pressed", String(cheia)); b.textContent = cheia ? "🗗 Sair da tela cheia" : "⛶ Tela cheia"; });
}
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && document.body.classList.contains("jogo-cheio")) { document.body.classList.remove("jogo-cheio"); atualizarBotaoCheia(); } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("jogo-cheio") && !document.fullscreenElement) { document.body.classList.remove("jogo-cheio"); atualizarBotaoCheia(); } });
/* ao sair da partida (troca de tela) */
export function pararCapturaMesa() { if (capBarra) { capBarra.remover(); capBarra = null; } capDados = null; }
export function sairMesa() {
  pararCapturaMesa();
  if (document.body.classList.contains("jogo-cheio")) { document.body.classList.remove("jogo-cheio"); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
  pararMesa3D();
}

/* ---------- 3D ---------- */
export function pararMesa3D() { if (estado) { estado.palco.destruir(); estado.el.remove(); estado = null; } }
const texCache = new Map();
function texturaPeca(lados) {
  const chave = lados.map(l => l.tipo + l.valor).join("|");
  if (texCache.has(chave)) return texCache.get(chave);
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#fffdf7"; g.fillRect(0, 0, 512, 256);
  lados.forEach((l, i) => {
    const x0 = i * 256;
    if (l.tipo === "funcao") {
      const cor = COR[l.valor];
      g.save(); g.beginPath(); g.rect(x0, 0, 256, 256); g.clip(); g.globalAlpha = 0.16; g.strokeStyle = cor; g.fillStyle = cor; g.lineWidth = 8;
      if (l.valor === "acido") for (let k = -256; k < 512; k += 26) { g.beginPath(); g.moveTo(x0 + k, 256); g.lineTo(x0 + k + 256, 0); g.stroke(); }     // listras
      if (l.valor === "base") for (let y = 12; y < 256; y += 24) for (let x = 12; x < 256; x += 24) { g.beginPath(); g.arc(x0 + x, y, 4, 0, 7); g.fill(); }  // pontos
      if (l.valor === "sal") for (let y = 0; y < 256; y += 32) for (let x = (y / 32 % 2) * 32; x < 256; x += 64) g.fillRect(x0 + x, y, 32, 32);         // xadrez
      if (l.valor === "oxido") for (let r = 20; r < 380; r += 30) { g.beginPath(); g.arc(x0, 256, r, 0, 7); g.stroke(); }                                 // ondas
      g.restore();
      g.fillStyle = cor; g.textAlign = "center"; g.font = "900 64px 'Segoe UI',system-ui,sans-serif"; g.fillText(FUNCOES[l.valor].simbolo, x0 + 128, 100);
      g.font = "900 54px 'Segoe UI',system-ui,sans-serif"; g.fillText(FUNCOES[l.valor].nome, x0 + 128, 176);
    } else {
      const txt = B(l.valor); g.fillStyle = "#111827"; g.textAlign = "center"; let tam = 96; g.font = `800 ${tam}px Cambria,'Times New Roman',serif`;
      while (g.measureText(txt).width > 230 && tam > 40) { tam -= 6; g.font = `800 ${tam}px Cambria,'Times New Roman',serif`; }
      g.fillText(txt, x0 + 128, 128 + tam * 0.34);
    }
  });
  g.fillStyle = "#1f2937"; g.fillRect(254, 14, 4, 228); g.beginPath(); g.arc(256, 128, 14, 0, 7); g.fill();
  g.lineWidth = 8; g.strokeStyle = "#1f2937"; g.strokeRect(4, 4, 504, 248);
  const t = new P3.THREE.CanvasTexture(c); t.colorSpace = P3.THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(chave, t); return t;
}
export const descreverMesa = mesa => mesa.length ? `Mesa em 3D com ${mesa.length} peça${mesa.length > 1 ? "s" : ""}, em zigue-zague: ` + mesa.map(m => m.lados.map(l => l.tipo === "formula" ? B(l.valor) : FUNCOES[l.valor].nome).join(" | ")).join("; ") + "." : "Mesa em 3D, ainda vazia.";

export function construirMesa(mesa, nova, { porLinha } = {}) {
  return ({ estatico = false } = {}) => {
    const { THREE } = P3, grupo = new THREE.Group(), largo = porLinha || (innerWidth < 700 ? 4 : 7), pos = layoutMesa(mesa.length, largo);
    const linhas = Math.ceil(mesa.length / largo) || 1;
    // feltro verde da mesa
    const W = Math.max(5, Math.min(mesa.length, largo) * 2.12 + 2), D = linhas * 1.5 + 2;
    const feltro = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, D), new THREE.MeshStandardMaterial({ color: 0x14653f, roughness: 0.95 }));
    feltro.position.y = -0.2; grupo.add(feltro);
    const borda = new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.6 });
    [[0, D / 2 + 0.15, W + 0.6, 0.3], [0, -D / 2 - 0.15, W + 0.6, 0.3]].forEach(([x, z, w, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), borda); b.position.set(x, -0.1, z); grupo.add(b); });
    [[W / 2 + 0.15, 0], [-W / 2 - 0.15, 0]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, D), borda); b.position.set(x, -0.1, z); grupo.add(b); });
    const lado = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.5 }), base = new THREE.MeshStandardMaterial({ color: 0x9ca3af });
    let queda = null;
    mesa.forEach((m, i) => {
      // fileira de volta: a peça é a mesma, lida da direita para a esquerda (os lados trocam, o texto continua de pé)
      const volta = pos[i].giro !== 0, topo = new THREE.MeshStandardMaterial({ map: texturaPeca(volta ? [m.lados[1], m.lados[0]] : m.lados), roughness: 0.4 });
      const p = new THREE.Mesh(new THREE.BoxGeometry(2, 0.26, 1), [lado, lado, topo, base, lado, lado]);
      p.position.set(pos[i].x, 0.13, pos[i].z); grupo.add(p);
      if (m.id === nova && !estatico) queda = p;
    });
    if (queda) queda.position.y = 2.6;
    const R = Math.max(W, D) * 0.62;
    return { grupo, raio: R, cam: innerWidth < 700 ? [0, R * 1.5, R * 0.75] : [0, R * 1.15, R * 1.05], descricao: descreverMesa(mesa),
      atualizar: queda ? (dt) => { if (queda.position.y > 0.13) queda.position.y = Math.max(0.13, queda.position.y - dt * 7); } : null };
  };
}

const novaDe = (mesa, ids = []) => { const m = mesa.find(x => !ids.includes(x.id)); return m ? m.id : null; };
async function montar3D(lugar) {
  try {
    await carregar3D();
    if (!estado) {
      const el = document.createElement("div"); el.className = "mesa3d";
      el.innerHTML = `<div class="mesa3d-palco"></div><div class="mesa3d-barra"></div><p class="dica">A mesa 3D acompanha a partida: jogue pelos botões e pelas peças da mesa 2D. Arraste para girar; pinça ou rodinha para aproximar.</p>`;
      const palco = new P3.Palco(el.querySelector(".mesa3d-palco"), { estrelas: false, rotuloAria: descreverMesa(cadeiaAtual) });
      el.querySelector(".mesa3d-barra").innerHTML = P3.barraPalco({ ra: true, rv: true, falar: false });
      P3.ligarBarra(el.querySelector(".mesa3d-barra").firstElementChild, palco, { construir: o => construirMesa(cadeiaAtual, null)(o), titulo: "Mesa do Dominó Inorgânico" });
      estado = { el, palco, n: -1 };
    }
    lugar.appendChild(estado.el);
    const sig = cadeiaAtual.map(m => m.id + (m.lados[0].tipo[0])).join(",") + "|" + (innerWidth < 700);
    if (sig === estado.sig) return;                      // a partida online redesenha a cada atualização: só refaz o 3D quando a mesa muda
    const linhas = Math.ceil(cadeiaAtual.length / (innerWidth < 700 ? 4 : 7));
    estado.palco.mostrar(construirMesa(cadeiaAtual, novaAtual || (estado.n >= 0 && cadeiaAtual.length > estado.n ? novaDe(cadeiaAtual, estado.ids) : null))(), { manterCamera: estado.n >= 0 && linhas === estado.linhas });
    estado.n = cadeiaAtual.length; estado.sig = sig; estado.linhas = linhas; estado.ids = cadeiaAtual.map(m => m.id);
  } catch (x) { lugar.innerHTML = `<p class="msg">⚠️ A mesa 3D não abriu (${String(x.message || x)}). A mesa 2D continua funcionando.</p>`; }
}
export const carregarP3 = carregar3D;
