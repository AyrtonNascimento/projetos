/* =========================================================
   NÚCLEO LAB · motor 3D (Three.js r170), o mesmo do Farm Atômico com as cores do NÚCLEO LAB
   Palco 3D com iluminação física (PBR + ambiente refletido), brilhos, rótulos e
   modos imersivos, sempre identificados na tela:
     RA  · WebXR com rastreamento (Android/Chrome) · AR Quick Look (iPhone/iPad) · câmera sobreposta (qualquer celular)
     RV  · óculos de celular (VR Box/Cardboard, tela dividida + giroscópio) · visor WebXR (Quest, Pico) · tela inteira
   Cada cena é criada por uma função construir(opções) → { grupo, atualizar(dt, t), cam, raio, dispose }.
   ========================================================= */
import * as THREE from "three";
import { OrbitControls } from "../lib/three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "../lib/three/addons/environments/RoomEnvironment.js";
import { $, esc, toast, msgErro, semMovimento } from "./util.js?v=20261220b";
import { barraCaptura } from "../../captura.js?v=6";

/* 📸 Foto e ⏺️ Gravar (horizontal ou vertical) no 3D, na RA e na RV: só administrador, arquivo salvo no aparelho */
const MARCA_CAP = "NÚCLEO LAB · GEPTEC/IFAL";
const arquivoCap = (titulo, modo) => `nucleolab-${titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${modo}`;

export { THREE };
export const suporta3D = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };

/* ---------- texturas e peças reutilizáveis ---------- */
let _texBrilho = null, _texPonto = null;
export function texBrilho(){
  if (_texBrilho) return _texBrilho;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.18, "rgba(255,255,255,.75)"); r.addColorStop(0.45, "rgba(255,255,255,.18)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  _texBrilho = new THREE.CanvasTexture(c); _texBrilho.colorSpace = THREE.SRGBColorSpace;
  return _texBrilho;
}
export function texPonto(){
  if (_texPonto) return _texPonto;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.4, "rgba(255,255,255,.6)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  _texPonto = new THREE.CanvasTexture(c); _texPonto.colorSpace = THREE.SRGBColorSpace;
  return _texPonto;
}
/* halo luminoso (sprite aditivo) */
export function brilho(cor = 0xffffff, tam = 1, opacidade = 1){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho(), color: cor, transparent: true, opacity: opacidade, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(tam); s.userData.brilho = true;
  return s;
}
/* rótulo com fundo arredondado (sprite) */
export function rotulo(texto, { cor = "#ffffff", fundo = "rgba(7,19,38,.85)", borda = "rgba(56,213,240,.9)", tamanho = 0.34 } = {}){
  const c = document.createElement("canvas"), g = c.getContext("2d");
  const fonte = "800 54px Roboto, 'Segoe UI', system-ui, sans-serif";
  g.font = fonte;
  const w = Math.ceil(g.measureText(texto).width) + 40, h = 84;
  c.width = w; c.height = h; g.font = fonte;
  const r = 24; g.beginPath(); g.moveTo(r, 2); g.arcTo(w - 2, 2, w - 2, h - 2, r); g.arcTo(w - 2, h - 2, 2, h - 2, r); g.arcTo(2, h - 2, 2, 2, r); g.arcTo(2, 2, w - 2, 2, r); g.closePath();
  g.fillStyle = fundo; g.fill(); if (borda) { g.lineWidth = 4; g.strokeStyle = borda; g.stroke(); }
  g.fillStyle = cor; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(tamanho * w / h, tamanho, 1); s.renderOrder = 20; s.userData.rotulo = texto;
  return s;
}
/* materiais físicos */
export const matBola = (cor, extra = {}) => new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.22, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.08, ...extra });
export const matMetal = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.28, metalness: 1, ...extra });
export const matVidro = (cor = 0xbfe9ff, opac = 0.16) => new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.04, metalness: 0, transparent: true, opacity: opac, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
export const matBrilhante = (cor, intens = 1.6) => new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: intens, roughness: 0.4 });
const _geo = {};
export const esfera = (r = 1, seg = 32) => (_geo[`e${r}_${seg}`] ||= new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0)));

/* fundo de estrelas (profundidade e "laboratório no espaço") */
export function estrelas(n = 700, raio = 60){
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = raio * (0.6 + Math.random() * 0.4), s = Math.sqrt(1 - u * u);
    p.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.28, map: texPonto(), color: 0x9fd8ff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
}

/* ambiente refletido compartilhado (reflexos realistas em metal, vidro e bolas) */
function ambiente(renderer){
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  return t;
}
function luzes(cena){
  cena.add(new THREE.HemisphereLight(0xe8f4ff, 0x0b1f3a, 0.9));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(5, 8, 6); cena.add(d);
  const d2 = new THREE.DirectionalLight(0x7fe6f8, 0.6); d2.position.set(-6, -3, -4); cena.add(d2);
}
export function liberar(obj){
  obj.traverse(o => {
    if (o.geometry && !Object.values(_geo).includes(o.geometry)) o.geometry.dispose();
    const m = o.material; if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map && x.map !== _texBrilho && x.map !== _texPonto) x.map.dispose(); x.dispose(); });
  });
}

/* =========================================================
   Palco: um visor 3D dentro da página
   ========================================================= */
export class Palco {
  constructor(el, { estrelas: comEstrelas = true, autoGirar = false, rotuloAria = "Cena 3D" } = {}){
    this.el = el; el.classList.add("palco3d");
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    const cv = this.renderer.domElement; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", rotuloAria); cv.tabIndex = 0;
    el.appendChild(cv);
    this.cena = new THREE.Scene();
    this.cena.environment = ambiente(this.renderer);
    luzes(this.cena);
    if (comEstrelas) this.cena.add(estrelas());
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.05, 400);
    this.camera.position.set(0, 2, 11);
    this.controles = new OrbitControls(this.camera, cv);
    Object.assign(this.controles, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 2, maxDistance: 40, autoRotate: autoGirar && !semMovimento(), autoRotateSpeed: 0.8 });
    // teclado na cena (com o foco nela): setas giram, + e − aproximam. O OrbitControls ignora as setas quando enablePan é false.
    cv.addEventListener("keydown", e => {
      const k = e.key, acao = { ArrowLeft: () => this.girar(-Math.PI / 12), ArrowRight: () => this.girar(Math.PI / 12), ArrowUp: () => this.zoom(0.88), ArrowDown: () => this.zoom(1.14), "+": () => this.zoom(0.88), "=": () => this.zoom(0.88), "-": () => this.zoom(1.14) }[k];
      if (acao) { e.preventDefault(); acao(); }
    });
    this.relogio = new THREE.Clock(); this.t = 0; this.pausado = false; this.velocidade = 1;
    this.atual = null;
    this.ro = new ResizeObserver(() => this.redim()); this.ro.observe(el); this.redim();
    this.visivel = true;
    this.io = new IntersectionObserver(es => { this.visivel = es[0].isIntersecting; }, { threshold: 0.01 }); this.io.observe(el);
    this.renderer.setAnimationLoop(() => this.quadro());
  }
  redim(){
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  /* troca o conteúdo; cena = construir() */
  mostrar(cena, { manterCamera = false } = {}){
    if (this.atual) { this.cena.remove(this.atual.grupo); if (this.atual.dispose) this.atual.dispose(); liberar(this.atual.grupo); }
    this.atual = cena; this.cena.add(cena.grupo);
    if (!manterCamera) {
      const c = cena.cam || [0, 2, 11];
      this.camera.position.set(c[0], c[1], c[2]); this.controles.target.set(...(cena.alvo || [0, 0, 0]));
      const asp = this.camera.aspect || 1; // tela estreita (celular em pé): afasta a câmera para caber tudo
      if (asp < 1.3) this.camera.position.sub(this.controles.target).multiplyScalar(Math.pow(1.3 / asp, 0.75)).add(this.controles.target);
      this.controles.update();
    }
    if (cena.descricao) this.renderer.domElement.setAttribute("aria-label", cena.descricao);
    return cena;
  }
  quadro(){
    const dt = Math.min(0.05, this.relogio.getDelta());
    if (!this.visivel) return;
    if (!this.pausado && this.atual && this.atual.atualizar) { this.t += dt * this.velocidade; this.atual.atualizar(dt * this.velocidade, this.t); }
    this.controles.update();
    this.renderer.render(this.cena, this.camera);
  }
  zoom(f){ const v = this.camera.position.clone().sub(this.controles.target).multiplyScalar(f); const L = THREE.MathUtils.clamp(v.length(), this.controles.minDistance, this.controles.maxDistance); this.camera.position.copy(this.controles.target).add(v.setLength(L)); }
  girar(a){ const v = this.camera.position.clone().sub(this.controles.target); v.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); this.camera.position.copy(this.controles.target).add(v); }
  telaCheia(){ const f = this.el.requestFullscreen || this.el.webkitRequestFullscreen; if (f) f.call(this.el); }
  destruir(){
    if (this.cap) this.cap.remover();
    this.renderer.setAnimationLoop(null); this.ro.disconnect(); this.io.disconnect(); this.controles.dispose();
    if (this.atual) { if (this.atual.dispose) this.atual.dispose(); liberar(this.atual.grupo); }
    this.renderer.dispose(); this.renderer.domElement.remove();
  }
}

/* barra de controles padrão de um palco (todos os botões funcionam pelo teclado) */
export function barraPalco({ ra = true, rv = true, falar = true } = {}){
  return `<div class="palco-barra" role="toolbar" aria-label="Controles da cena 3D">
    <button type="button" class="btn peq" data-p="girarE" aria-label="Girar para a esquerda">⟲</button>
    <button type="button" class="btn peq" data-p="girarD" aria-label="Girar para a direita">⟳</button>
    <button type="button" class="btn peq" data-p="mais" aria-label="Aproximar">＋</button>
    <button type="button" class="btn peq" data-p="menos" aria-label="Afastar">－</button>
    <button type="button" class="btn peq" data-p="pausa" aria-pressed="false">⏸ Pausar</button>
    <button type="button" class="btn peq" data-p="cheia" aria-label="Tela cheia">⛶</button>
    ${falar ? `<button type="button" class="btn peq" data-p="falar">🔊 Descrever</button>` : ""}
    ${ra ? `<button type="button" class="btn peq pri" data-p="ra">🕶️ RA</button>` : ""}
    ${rv ? `<button type="button" class="btn peq pri" data-p="rv">🥽 RV</button>` : ""}
  </div>`;
}
export function ligarBarra(barra, palco, { construir, titulo, descrever }){
  if (palco.cap) palco.cap.remover();
  palco.cap = barraCaptura(palco.el, () => ({ canvas: palco.renderer.domElement, renderer: palco.renderer, camera: palco.camera, fundo: ["#123a6b", "#020814"] }), () => arquivoCap(titulo, "3d"), { marca: MARCA_CAP });
  barra.addEventListener("click", e => {
    const b = e.target.closest("[data-p]"); if (!b) return;
    const p = b.dataset.p;
    if (p === "girarE") palco.girar(-Math.PI / 10);
    if (p === "girarD") palco.girar(Math.PI / 10);
    if (p === "mais") palco.zoom(0.82);
    if (p === "menos") palco.zoom(1.22);
    if (p === "pausa") { palco.pausado = !palco.pausado; b.setAttribute("aria-pressed", String(palco.pausado)); b.textContent = palco.pausado ? "▶ Continuar" : "⏸ Pausar"; }
    if (p === "cheia") palco.telaCheia();
    if (p === "falar" && descrever) descrever();
    if (p === "ra") abrirRA(construir, titulo);
    if (p === "rv") abrirRV(construir, titulo);
  });
  if (semMovimento()) { palco.pausado = true; const b = barra.querySelector('[data-p="pausa"]'); if (b) { b.setAttribute("aria-pressed", "true"); b.textContent = "▶ Continuar"; } }
}

/* =========================================================
   Realidade Aumentada
   ========================================================= */
async function capacidades(){
  const c = { webgl: suporta3D(), arXR: false, vrXR: false, quicklook: false, camera: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), https: window.isSecureContext };
  const teste = modo => navigator.xr && navigator.xr.isSessionSupported ? Promise.race([navigator.xr.isSessionSupported(modo), new Promise(r => setTimeout(() => r(false), 2000))]).catch(() => false) : false;
  [c.arXR, c.vrXR] = await Promise.all([teste("immersive-ar"), teste("immersive-vr")]);
  try { c.quicklook = document.createElement("a").relList.supports("ar"); } catch (e) { /* nada */ }
  c.ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return c;
}
let quemAbriu = null;   // o botão RA/RV que abriu a escolha: o foco volta para ele no fim
const devolverFoco = () => { if (quemAbriu && quemAbriu.isConnected) quemAbriu.focus(); quemAbriu = null; };
function escolher(titulo, opcoes){
  quemAbriu = document.activeElement;
  return new Promise(res => {
    const d = document.createElement("div");
    d.className = "imv-escolha"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", titulo);
    d.innerHTML = `<div class="imv-caixa"><h2>${esc(titulo)}</h2><div class="modos">${opcoes.map((o, i) => `<button type="button" class="modo" data-i="${i}" ${o.ok ? "" : "disabled"}><b>${o.rotulo}</b><small>${o.txt}</small></button>`).join("")}</div>
      <p class="dica">A imagem da câmera é usada só no seu aparelho: nada é gravado nem enviado. Use por poucos minutos; se sentir tontura, pare.</p>
      <p class="btns"><button type="button" class="btn" data-i="-1">Cancelar</button></p></div>`;
    document.body.appendChild(d);
    const fechar = v => { d.remove(); document.removeEventListener("keydown", esc_); if (v === null) devolverFoco(); res(v); };
    const esc_ = e => { if (e.key === "Escape") fechar(null); };
    document.addEventListener("keydown", esc_);
    d.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) fechar(+b.dataset.i < 0 ? null : opcoes[+b.dataset.i].id); else if (e.target === d) fechar(null); });
    const p = d.querySelector(".modo:not([disabled])") || d.querySelector("[data-i='-1']"); p.focus();
  });
}

export async function abrirRA(construir, titulo){
  const c = await capacidades();
  const id = await escolher("🕶️ Realidade Aumentada · " + titulo, [
    { id: "xr", ok: c.arXR, rotulo: "📱 RA com rastreamento", txt: c.arXR ? "O modelo fica preso à mesa ou ao chão. Ande em volta dele." : "Indisponível aqui. Precisa de Android com ARCore e Chrome" + (c.https ? "" : ", em página HTTPS") + "." },
    { id: "ql", ok: c.quicklook, rotulo: "🍎 RA no iPhone/iPad", txt: c.quicklook ? "Abre no AR Quick Look do Safari (modelo parado, sem animação)." : c.ios ? "Atualize o iOS e use o Safari." : "Só em iPhone/iPad com Safari." },
    { id: "cam", ok: c.camera && c.webgl, rotulo: "📷 Câmera sobreposta", txt: c.camera ? "Funciona em quase todo celular: o modelo animado aparece sobre a câmera, mas <u>não</u> fica preso ao ambiente." : "Sem acesso à câmera neste navegador." }
  ]);
  if (!id) return;
  try {
    if (id === "ql") { await quickLook(construir); devolverFoco(); return; }
    return sessao(id === "xr" ? "ar-xr" : "camera", construir, titulo);
  } catch (e) { msgErro(e); }
}
export async function abrirRV(construir, titulo){
  const c = await capacidades();
  const temGiro = "DeviceOrientationEvent" in window;
  const id = await escolher("🥽 Realidade Virtual · " + titulo, [
    { id: "caixa", ok: c.webgl, rotulo: "🥽 Óculos de celular (VR Box / Cardboard)", txt: "Tela dividida, uma imagem por olho. Gire a cabeça para olhar em volta." + (temGiro ? "" : " Sem giroscópio: arraste para girar.") },
    { id: "vr-xr", ok: c.vrXR, rotulo: "🕶️ Visor de RV (WebXR)", txt: c.vrXR ? "Quest, Pico e outros visores com navegador." : "Este navegador não oferece RV imersiva." },
    { id: "tela", ok: c.webgl, rotulo: "📱 Tela inteira, sem óculos", txt: "Uma imagem só. Mova o celular ou arraste o dedo." }
  ]);
  if (!id) return;
  try { return sessao(id, construir, titulo); } catch (e) { msgErro(e); }
}

async function quickLook(construir){
  const { USDZExporter } = await import("../lib/three/addons/exporters/USDZExporter.js");
  toast("Gerando o modelo para o AR Quick Look…", "info", 2500);
  const c = construir({ estatico: true });
  const raiz = new THREE.Group(); raiz.add(c.grupo);
  raiz.scale.setScalar(0.035 * 4 / (c.raio || 4)); // ~14 cm de raio na mesa
  raiz.position.y = 0.12;
  raiz.updateMatrixWorld(true);
  const dados = await new USDZExporter().parseAsync(raiz, { quickLookCompatible: true });
  liberar(raiz);
  const a = document.createElement("a");
  a.rel = "ar"; a.href = URL.createObjectURL(new Blob([dados], { type: "model/vnd.usdz+zip" })) + "#allowsContentScaling=1";
  a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove();
}

/* ---------- sessão imersiva genérica ---------- */
function sessao(modo, construir, titulo){
  const xrAR = modo === "ar-xr", xrVR = modo === "vr-xr", camera = modo === "camera", estereo = modo === "caixa";
  const usaGiro = camera || estereo || modo === "tela";
  // permissões que precisam nascer do toque (sem await antes)
  const DOE = window.DeviceOrientationEvent;
  const pPerm = usaGiro && DOE && typeof DOE.requestPermission === "function" ? DOE.requestPermission().catch(() => "denied") : Promise.resolve("granted");
  const pCam = camera ? navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }) : null;
  const conteudo = construir({});
  const etapas = typeof conteudo.irEtapa === "function";

  const ov = document.createElement("div");
  ov.className = "imv" + (estereo ? " estereo" : "") + (camera ? " com-camera" : "");
  ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", titulo);
  const nomeModo = { "ar-xr": "RA com rastreamento", camera: "Câmera sobreposta · sem rastreamento", caixa: "RV · óculos de celular", "vr-xr": "RV · visor WebXR", tela: "Tela inteira" }[modo];
  ov.innerHTML = `${camera ? `<video class="imv-video" playsinline muted autoplay></video>` : ""}
    <button type="button" class="imv-sair" aria-label="Sair">✕</button>
    ${estereo ? `<div class="imv-div" aria-hidden="true"></div>` : ""}
    <p class="imv-selo">${esc(nomeModo)} · ${esc(titulo)}</p>
    <p class="imv-msg" role="status"></p>
    ${xrAR || camera || (etapas && modo === "tela") ? `<div class="imv-bot">
      <button type="button" data-x="girarE" aria-label="Girar para a esquerda">⟲</button><button type="button" data-x="girarD" aria-label="Girar para a direita">⟳</button>
      <button type="button" data-x="menor" aria-label="Diminuir">−</button><button type="button" data-x="maior" aria-label="Aumentar">+</button>
      ${xrAR ? `<button type="button" data-x="mover">Mover</button>` : ""}<button type="button" data-x="pausa" aria-label="Pausar a animação" aria-pressed="false">⏸</button>${etapas ? `<button type="button" data-x="prox" aria-label="Próxima parte">⏭ Próxima</button>` : ""}</div>` : ""}`;
  document.body.appendChild(ov);
  ov.addEventListener("beforexrselect", e => e.preventDefault());
  const msg = (t, ms = 3500) => { const m = ov.querySelector(".imv-msg"); m.textContent = t; m.classList.add("vis"); clearTimeout(msg.t); if (ms) msg.t = setTimeout(() => m.classList.remove("vis"), ms); };

  if (!xrAR && !xrVR) { const fs = ov.requestFullscreen || ov.webkitRequestFullscreen; if (fs) Promise.resolve(fs.call(ov)).then(() => estereo && screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {}); }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !xrAR && !xrVR });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "imv-canvas";
  ov.insertBefore(renderer.domElement, ov.querySelector(".imv-sair"));
  const cena = new THREE.Scene();
  cena.environment = ambiente(renderer); luzes(cena);
  if (!xrAR && !camera) { cena.background = new THREE.Color(0x071326); cena.add(estrelas(900, 80)); const grade = new THREE.GridHelper(60, 60, 0x1f4675, 0x0f2240); grade.position.y = xrVR ? 0 : -5; cena.add(grade); }

  if (etapas) conteudo.aoMudar = (i, e) => { if (!estereo) msg(`${e.titulo}: ${e.texto}`, 7000); };
  const r = conteudo.raio || 4;
  const suporte = new THREE.Group(), pivo = new THREE.Group(); suporte.add(pivo); pivo.add(conteudo.grupo); cena.add(suporte);
  let escala = 1;
  if (xrAR) { escala = 0.15 / r; suporte.visible = false; }
  else if (xrVR) { escala = 0.45 / r; suporte.position.set(0, 1.4, -1.3); }
  else { suporte.position.set(0, 0, -(r * 2.6)); }
  suporte.scale.setScalar(escala);

  const cam = new THREE.PerspectiveCamera(estereo ? 80 : 62, 1, 0.01, 300);
  const stereo = new THREE.StereoCamera(); stereo.eyeSep = 0.06 * r;
  let pausa = false;
  const marcarPausa = v => { pausa = v; const b = ov.querySelector('[data-x="pausa"]'); if (b) { b.textContent = pausa ? "▶" : "⏸"; b.setAttribute("aria-pressed", String(pausa)); b.setAttribute("aria-label", pausa ? "Continuar a animação" : "Pausar a animação"); } };
  marcarPausa(semMovimento());   // "menos movimento": a sessão abre pausada, como o visor
  // nas sessões WebXR o navegador não deixa copiar a imagem
  const cap = xrAR || xrVR ? null : barraCaptura(ov, () => ({ canvas: renderer.domElement, video: camera && ov.querySelector("video"), fundo: "#071326", ...(estereo ? {} : { renderer, camera: cam, imersiva: true }) }), () => arquivoCap(titulo, camera ? "ra-camera" : estereo ? "rv-vrbox" : "rv-tela"), { classe: "cap-rv", marca: MARCA_CAP });

  /* giroscópio → câmera (matemática do antigo DeviceOrientationControls) */
  const zee = new THREE.Vector3(0, 0, 1), eul = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
  const qBruto = new THREE.Quaternion(), qCentro = new THREE.Quaternion();
  let ori = null, centrado = false;
  const aoGiro = e => { if (e.alpha !== null || e.beta !== null) ori = e; };
  const angTela = () => ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;
  const calc = () => { const g = Math.PI / 180; eul.set((ori.beta || 0) * g, (ori.alpha || 0) * g, -(ori.gamma || 0) * g, "YXZ"); qBruto.setFromEuler(eul).multiply(q1).multiply(q0.setFromAxisAngle(zee, -angTela())); };
  const recentrar = () => { if (!ori) { pivo.rotation.set(0, 0, 0); return; } calc(); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(qBruto); qCentro.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(-f.x, -f.z)); centrado = true; };
  if (usaGiro) pPerm.then(p => { if (p === "granted") window.addEventListener("deviceorientation", aoGiro); else msg("Sem permissão para o movimento do aparelho: arraste para girar."); });

  /* arrastar gira · dois toques recentralizam */
  let arr = null, ultimoToque = 0;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", e => { arr = { x: e.clientX, y: e.clientY, rx: pivo.rotation.x, ry: pivo.rotation.y }; });
  cv.addEventListener("pointermove", e => { if (!arr) return; pivo.rotation.y = arr.ry + (e.clientX - arr.x) * 0.01; pivo.rotation.x = arr.rx + (e.clientY - arr.y) * 0.01; });
  let toqueSimples = 0;
  cv.addEventListener("pointerup", e => {
    const parado = arr && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 10; arr = null; const ag = performance.now();
    clearTimeout(toqueSimples);
    if (ag - ultimoToque < 320) { recentrar(); msg("Modelo centralizado"); ultimoToque = 0; return; }
    ultimoToque = ag;
    // óculos de celular: um toque (ou o botão do Cardboard) avança a parte do passeio
    if (etapas && estereo && parado) toqueSimples = setTimeout(() => conteudo.irEtapa(conteudo.etapaAtual + 1), 340);
  });
  const tecla = e => { if (e.key === "Escape") sair(); if (e.key === "r" || e.key === "R") recentrar(); if (e.key === " ") { e.preventDefault(); marcarPausa(!pausa); } };
  document.addEventListener("keydown", tecla);

  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-x]"); if (!b) return;
    const x = b.dataset.x;
    if (x === "girarE") pivo.rotation.y -= Math.PI / 10;
    if (x === "girarD") pivo.rotation.y += Math.PI / 10;
    if (x === "maior") { escala *= 1.25; suporte.scale.setScalar(escala); }
    if (x === "menor") { escala /= 1.25; suporte.scale.setScalar(escala); }
    if (x === "pausa") marcarPausa(!pausa);
    if (x === "prox") conteudo.irEtapa(conteudo.etapaAtual + 1);
    if (x === "mover") { posicionar = true; msg("Aponte para outro lugar e toque para colocar.", 0); }
  });

  const redim = () => { const w = ov.clientWidth || innerWidth, h = ov.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = estereo ? (w / 2) / h : w / h;
    // sem óculos, com o celular em pé: abre o campo de visão para a cena caber na largura (≈58° na horizontal)
    if (!estereo && !xrAR && !xrVR) cam.fov = Math.min(104, Math.max(62, 2 * Math.atan(Math.tan(29 * Math.PI / 180) / cam.aspect) * 180 / Math.PI));
    cam.updateProjectionMatrix(); };
  window.addEventListener("resize", redim); redim();

  const relogio = new THREE.Clock(); let t = 0;
  const avancar = () => { const dt = Math.min(0.05, relogio.getDelta()); if (!pausa && conteudo.atualizar) { t += dt; conteudo.atualizar(dt, t); } };
  let posicionar = xrAR, fonteHit = null, anel = null;
  const quadro = (_, frame) => {
    avancar();
    if (xrAR) {
      if (frame && posicionar && fonteHit) {
        const hits = frame.getHitTestResults(fonteHit);
        if (hits.length) { anel.visible = true; anel.matrix.fromArray(hits[0].getPose(renderer.xr.getReferenceSpace()).transform.matrix); } else anel.visible = false;
      }
      renderer.render(cena, cam); return;
    }
    if (xrVR) { renderer.render(cena, cam); return; }
    if (ori) { calc(); if (!centrado) recentrar(); cam.quaternion.copy(qCentro).multiply(qBruto); }
    if (!estereo) { renderer.render(cena, cam); return; }
    cam.updateMatrixWorld(); stereo.update(cam);
    const s = renderer.getSize(new THREE.Vector2()), w2 = s.x / 2;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w2, s.y); renderer.setViewport(0, 0, w2, s.y); renderer.render(cena, stereo.cameraL);
    renderer.setScissor(w2, 0, w2, s.y); renderer.setViewport(w2, 0, w2, s.y); renderer.render(cena, stereo.cameraR);
    renderer.setScissorTest(false);
  };

  let sessaoXR = null, stream = null, saiu = false;
  if (camera) {
    pCam.then(s => { stream = s; const v = ov.querySelector("video"); v.srcObject = s; v.play().catch(() => {}); msg("O modelo aparece sobre a câmera, mas não fica preso ao ambiente. Mova o celular ou arraste.", 5000); })
      .catch(e => { msg("Não foi possível abrir a câmera: " + (e.name === "NotAllowedError" ? "permissão negada." : e.message), 0); });
  }
  if (xrAR || xrVR) {
    renderer.xr.enabled = true;
    const opc = xrAR ? { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: ov } } : { optionalFeatures: ["local-floor"] };
    navigator.xr.requestSession(xrAR ? "immersive-ar" : "immersive-vr", opc).then(async s => {
      sessaoXR = s;
      renderer.xr.setReferenceSpaceType(xrAR ? "local" : "local-floor");
      await renderer.xr.setSession(s);
      s.addEventListener("end", () => sair());
      if (xrAR) {
        fonteHit = await s.requestHitTestSource({ space: await s.requestReferenceSpace("viewer") });
        anel = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38d5f0 }));
        anel.matrixAutoUpdate = false; anel.visible = false; cena.add(anel);
        const ctrl = renderer.xr.getController(0);
        ctrl.addEventListener("select", () => {
          if (!posicionar) { if (etapas) conteudo.irEtapa(conteudo.etapaAtual + 1); return; }
          if (!anel.visible) return;
          const p = new THREE.Vector3(); anel.matrix.decompose(p, new THREE.Quaternion(), new THREE.Vector3());
          suporte.position.copy(p).add(new THREE.Vector3(0, 0.16, 0)); suporte.visible = true; posicionar = false; anel.visible = false;
          msg("Ande em volta do modelo. Use os botões para girar ou mudar o tamanho.");
        });
        cena.add(ctrl);
        msg("Aponte para a mesa ou o chão e mova o celular devagar. Quando o anel verde aparecer, toque para colocar o modelo.", 0);
      } else {
        msg(etapas ? "Olhe em volta. Aperte o gatilho do controle para ir à próxima parte." : "Olhe em volta. O modelo está na sua frente.");
        if (etapas) { const c0 = renderer.xr.getController(0); c0.addEventListener("select", () => conteudo.irEtapa(conteudo.etapaAtual + 1)); cena.add(c0); }
      }
    }).catch(e => { toast("Não foi possível abrir o modo imersivo: " + esc(e.message || e), "erro"); sair(); });
  } else msg(estereo ? "Encaixe o celular na caixa. Dois toques recentralizam." : "Mova o celular ou arraste. Dois toques recentralizam." + (etapas ? " ⏭ mostra a próxima parte." : ""));
  renderer.setAnimationLoop(quadro);

  const aoSairTela = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && estereo) sair(); };
  document.addEventListener("fullscreenchange", aoSairTela); document.addEventListener("webkitfullscreenchange", aoSairTela);
  ov.querySelector(".imv-sair").onclick = () => sair();
  ov.querySelector(".imv-sair").focus();

  function sair(){
    if (saiu) return; saiu = true;
    if (cap) cap.remover();
    window.removeEventListener("deviceorientation", aoGiro); window.removeEventListener("resize", redim); document.removeEventListener("keydown", tecla);
    document.removeEventListener("fullscreenchange", aoSairTela); document.removeEventListener("webkitfullscreenchange", aoSairTela);
    clearTimeout(toqueSimples); if (etapas) conteudo.aoMudar = null;
    if (sessaoXR) sessaoXR.end().catch(() => {});
    try { if (fonteHit) fonteHit.cancel(); } catch (e) { /* nada */ }
    if (stream) stream.getTracks().forEach(tr => tr.stop());
    try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) { /* nada */ }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    renderer.setAnimationLoop(null);
    if (conteudo.dispose) conteudo.dispose(); liberar(cena); renderer.dispose(); ov.remove();
    devolverFoco();
  }
  return { sair };
}
