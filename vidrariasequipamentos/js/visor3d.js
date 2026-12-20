/* =========================================================
   LABQUIM · visor 3D (Three.js + OrbitControls)
   Mostra o modelo de um material, girando, com sombra e reflexos de estúdio fotográfico (base3d.js).
   Usado na ficha do material (index.html), em ra.html e para gerar imagens.
   ========================================================= */
import * as THREE from "three";
import { OrbitControls } from "../lib/three/addons/controls/OrbitControls.js";
import { ambienteEstudio, sombrear, paraExportar } from "./base3d.js?v=20261220a";
import { construir, medidaTxt } from "./modelos3d.js?v=20261220a";

export function suporta3D(){
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
  catch (e) { return false; }
}
export const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function luzes(cena, renderer){
  renderer.toneMapping = THREE.NeutralToneMapping;   // mantém as cores reais das peças
  cena.environment = ambienteEstudio(renderer); cena.environmentIntensity = 0.62;
  cena.add(new THREE.HemisphereLight(0xffffff, 0xc9ced3, 0.5));
  const d = new THREE.DirectionalLight(0xfffaf2, 1.35); d.position.set(0.6, 1.2, 0.8); cena.add(d, d.target);
  return d;
}
/* sombra projetada pela luz principal, ajustada ao tamanho do objeto */
export function sombraReal(renderer, luz, tam, centro = new THREE.Vector3(0, tam.y / 2, 0), dir = new THREE.Vector3(-0.55, 1.25, 0.75)){
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const r = Math.hypot(tam.x, tam.y, tam.z) * 0.62, c = luz.shadow.camera;
  luz.castShadow = true; luz.target.position.copy(centro); luz.position.copy(centro).add(dir.clone().normalize().multiplyScalar(r * 3));
  c.left = c.bottom = -r; c.right = c.top = r; c.near = r; c.far = r * 5; c.updateProjectionMatrix();
  luz.shadow.mapSize.set(2048, 2048); luz.shadow.bias = -0.0004; luz.shadow.normalBias = r * 0.004; luz.shadow.radius = 5; luz.target.updateMatrixWorld();
}
/* sombra de contato (disco escuro com borda suave) */
export function sombra(raio){
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const c = cv.getContext("2d"), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(raio * 2, raio * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.0005; m.userData.sombra = true;
  return m;
}

/* placa com a logo do GEPTEC (fundo branco arredondado), "largura" em unidades da cena.
   A imagem carrega depois; até lá a placa aparece só branca. */
const LOGO_URL = new URL("../geptec-horizontal.png", import.meta.url).href;
export function placaLogo(largura){
  const W = 1024, H = 480, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const fundo = () => {
    c.clearRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 48); c.fill();
    c.lineWidth = 10; c.strokeStyle = "#0e9f8e"; c.stroke();
  };
  fundo();
  const img = new Image(); img.onload = () => { fundo(); const w = W - 120, h = w * img.height / img.width; c.drawImage(img, 60, (H - h) / 2, w, h); tex.needsUpdate = true; }; img.src = LOGO_URL;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largura, largura * H / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  m.name = "logoGEPTEC";
  return m;
}

/* USDZ para o AR Quick Look (iPhone/iPad): metros, tamanho real × escala */
export async function usdzDe(id, escala = 1){
  const { USDZExporter } = await import("../lib/three/addons/exporters/USDZExporter.js");
  const cena = new THREE.Scene(), g = construir(id);
  if (g.userData.pronto) await g.userData.pronto;
  paraExportar(g); g.scale.setScalar(escala); cena.add(g); cena.updateMatrixWorld(true);
  const arr = await new USDZExporter().parseAsync(cena, { quickLookCompatible: true });
  return new Blob([arr], { type: "model/vnd.usdz+zip" });
}

export class Visor {
  constructor(el, { autoGirar = true, fundo = null, foto = false } = {}){
    this.el = el;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: foto });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (fundo !== null) this.renderer.setClearColor(fundo, 1); else this.renderer.setClearColor(0x000000, 0);
    el.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
    this.cena = new THREE.Scene();
    this.luz = luzes(this.cena, this.renderer);
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.005, 50);
    this.controles = new OrbitControls(this.camera, this.renderer.domElement);
    this.controles.enableDamping = true; this.controles.autoRotate = autoGirar && !semMovimento(); this.controles.autoRotateSpeed = 1.6;
    this.controles.enablePan = false;
    this.ro = new ResizeObserver(() => this.redimensionar()); this.ro.observe(el);
    this.redimensionar();
    this.quadro = () => { this.controles.update(); this.renderer.render(this.cena, this.camera); };
    this.renderer.setAnimationLoop(this.quadro);
  }
  redimensionar(){
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  /* obj: outro modelo no lugar do que está em uso (prévia do administrador) */
  mostrar(id, obj = null){
    if (this.obj) { this.cena.remove(this.obj); this.cena.remove(this.sombraM); }
    this.id = id;
    this.obj = obj || construir(id);
    if (!this.obj) return false;
    this.cena.add(this.obj);
    const atual = this.obj, vestir = () => {
      const t = atual.userData.tamanho; if (this.sombraM) this.cena.remove(this.sombraM);
      this.sombraM = sombra(Math.max(t.x, t.z) * 0.75 + 0.01); this.cena.add(this.sombraM);
      sombrear(atual); sombraReal(this.renderer, this.luz, t); this.enquadrar();
    };
    vestir();
    this.pronto = Promise.resolve(atual.userData.pronto).then(() => { if (this.obj === atual && atual.userData.pronto) { vestir(); this.aoMedir && this.aoMedir(); } });
    return true;
  }
  medida(){ return this.obj ? medidaTxt(this.obj) : ""; }
  enquadrar(){
    if (!this.obj) return;
    const t = this.obj.userData.tamanho, alvo = new THREE.Vector3(0, t.y / 2, 0);
    const r = Math.hypot(t.x, t.y, t.z) / 2;
    const dist = r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) * (this.camera.aspect < 1 ? 1.25 / this.camera.aspect * 0.8 : 1.05);
    this.camera.near = dist / 100; this.camera.far = dist * 20; this.camera.updateProjectionMatrix();
    const deitado = t.y < 0.2 * Math.max(t.x, t.z), [dx, dy, dz] = deitado ? [0.3, 0.72, 0.62] : [0.55, 0.35, 0.76];   // peça deitada na mesa: olha mais de cima
    this.camera.position.set(alvo.x + dist * dx, alvo.y + dist * dy, alvo.z + dist * dz);
    this.controles.target.copy(alvo);
    this.controles.minDistance = dist * 0.3; this.controles.maxDistance = dist * 3;
    this.controles.update();
  }
  exportarUSDZ(escala = 1){ return usdzDe(this.id, escala); }
  destruir(){ this.renderer.setAnimationLoop(null); this.ro.disconnect(); this.controles.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}
