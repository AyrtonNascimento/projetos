/* Roletas do NOX · o 3D de Onde está o NOX?: a vitrine dos cartões, o modelo (objeto ou reação, usado também na RA e na RV) e o visor da página.
   O caminho dos átomos e dos elétrons chega pronto de nox/formas.js; aqui só se desenha. */
import * as THREE from "three";
import { mat, malha, limpar } from "./cena3d.js";
import { criarObjeto, DESCRICAO } from "./objetos3d.js";
import { montarReacao, RAIO } from "./nox/formas.js";
import { sinal } from "./nox/quimica.js";
import { calmo } from "./festa.js";

export { DESCRICAO };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const COR = { H: ["#f4f7fb", "#10161a"], C: ["#3b4048", "#fff"], N: ["#2f6bff", "#fff"], O: ["#e0201b", "#fff"], Na: ["#9a5cf0", "#fff"], Al: ["#c9a6a6", "#10161a"], S: ["#ffd82e", "#10161a"], Cl: ["#2fbf4a", "#10161a"], Ca: ["#7fd08a", "#10161a"], Mn: ["#a36ac0", "#fff"], Fe: ["#d9702a", "#10161a"], Zn: ["#8593b5", "#10161a"], Ag: ["#cfd6e0", "#10161a"], Pb: ["#5a6270", "#fff"] };
export function luzes(cena, forca = 1){ const k = new THREE.DirectionalLight(0xffffff, 2.1 * forca), b = new THREE.DirectionalLight(0x9fd4ff, 0.9 * forca); k.position.set(3, 6, 8); b.position.set(-5, 2, -5); cena.add(new THREE.HemisphereLight(0xffffff, 0x3a5490, 2.1 * forca), k, b); }
function tela(t, { w = 256, h = 96, fs = 66, cor = "#fff", fundo = "" } = {}){ const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); if (fundo) { x.fillStyle = fundo; x.beginPath(); x.roundRect(3, 3, w - 6, h - 6, h * 0.3); x.fill(); } x.font = `800 ${fs}px Archivo,Arial,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; if (!fundo) { x.lineWidth = 9; x.strokeStyle = "#071231"; x.lineJoin = "round"; x.strokeText(t, w / 2, h / 2 + 3, w - 12); } x.fillStyle = cor; x.fillText(t, w / 2, h / 2 + 3, w - 12); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m; }
const placa = (t, alto, op = {}) => { const o = { w: 256, h: 96, ...op }, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tela(t, o), transparent: true, depthTest: false })); s.scale.set(alto * o.w / o.h, alto, 1); s.renderOrder = 9; return s; };
/* o símbolo se repete em volta da bola: dá para ler de qualquer lado, sem depender só da cor */
function peleDe(el){ const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d"), [f, t] = COR[el]; x.fillStyle = f; x.fillRect(0, 0, 1024, 512); x.fillStyle = t; x.font = `800 ${el.length > 1 ? 148 : 180}px Arial,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; (el.length > 1 ? [-85, 256, 597, 939] : [0, 256, 512, 768, 1024]).forEach(k => x.fillText(el, k, 262)); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return mat(0xffffff, { map: m, roughness: 0.35 }); }
const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/* a reação: f vai de 0 (antes) a 1 (depois). Os elétrons passam no meio do caminho */
function criarReacao(R){
  const X = montarReacao(R), raiz = new THREE.Group(), g = new THREE.Group(), e = 1.65 / X.raio, pele = {}; g.scale.setScalar(e); raiz.add(g);
  const A = X.atomos.map((x, i) => { const o = malha(new THREE.SphereGeometry(RAIO[x.el], 28, 20), pele[x.el] = pele[x.el] || peleDe(x.el)); g.add(o); const w = i * 2.4; return { ...x, o, a: V(...x.a), b: V(...x.b), meio: V(Math.cos(w) * X.raio * 0.12, Math.sin(w) * X.raio * 0.12, Math.sin(w * 1.7) * X.raio * 0.3) }; });
  const ligar = (L, k) => { const G = new THREE.Group(), m = mat(0xdfe6ee); L.forEach(([i, j, n]) => { const p = A[i][k], q = A[j][k], d = q.clone().sub(p), lado = V(-d.y, d.x, 0); if (lado.length() < 0.01) lado.set(1, 0, 0); lado.normalize(); for (let c = 0; c < n; c++) { const o = malha(new THREE.CylinderGeometry(n > 1 ? 0.055 : 0.09, n > 1 ? 0.055 : 0.09, d.length(), 10), m); o.position.copy(p).addScaledVector(d, 0.5).addScaledVector(lado, (c - (n - 1) / 2) * 0.2); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); G.add(o); } }); g.add(G); return G; }, LA = ligar(X.ligA, "a"), LB = ligar(X.ligB, "b");
  const letra = Math.min(1.1, 0.2 / e + 0.25), rot = L => { const G = new THREE.Group(); L.forEach(r => { const s = placa(r.t, letra, { w: r.t.length > 5 ? 420 : 256 }); s.position.set(...r.p); G.add(s); }); g.add(G); return G; }, RA = rot(X.rotA), RB = rot(X.rotB);
  const muda = A.filter(x => x.de !== x.para), NX = muda.map(x => { const up = x.para > x.de, op = { w: 128, h: 84, fs: 62, cor: "#10161a" }, p = placa(sinal(x.de), letra * 0.72, { ...op, fundo: "#ffffff" }), q = placa(sinal(x.para), letra * 0.72, { ...op, fundo: up ? "#ffe100" : "#9fe0ff" }); g.add(p, q); return { x, p, q }; });
  const me = new THREE.MeshStandardMaterial({ color: 0xffe100, emissive: 0xb89600, roughness: 0.3 }), E = X.eletrons.map(([i, j], k) => { const o = malha(new THREE.SphereGeometry(Math.max(0.17, 0.05 / e), 16, 12), me), s = placa("−", Math.max(0.36, 0.1 / e), { w: 96, h: 96, fs: 90, cor: "#10161a", fundo: "#ffe100" }); o.add(s); g.add(o); return { o, i, j, k }; });
  raiz.userData = { X, baixo: 1.5, pose(f, nox){
    const m = suave((f - 0.18) / 0.64), arco = Math.sin(m * Math.PI); A.forEach(x => { x.o.position.lerpVectors(x.a, x.b, m).addScaledVector(x.meio, arco); });
    LA.visible = f < 0.18; LB.visible = f > 0.82; RA.visible = f < 0.3; RB.visible = f > 0.7;
    NX.forEach(({ x, p, q }) => { const s = m < 0.5 ? p : q, r = RAIO[x.el] + 0.12; p.visible = nox && m < 0.5; q.visible = nox && m >= 0.5; s.position.copy(x.o.position).add(V(r * 0.75, r * 0.95, 0.2)); });
    E.forEach(({ o, i, j, k }) => { const h = (f - 0.24 - (k % 6) * 0.03) / 0.36; o.visible = nox && h > 0 && h < 1; if (o.visible) { o.position.lerpVectors(A[i].o.position, A[j].o.position, suave(h)); o.position.z += Math.sin(h * Math.PI) * (0.8 + (k % 3) * 0.4); o.position.y += Math.sin(h * Math.PI) * ((k % 4) - 1.5) * 0.25; } });
  } }; raiz.userData.pose(0, false); return raiz;
}

/* o que se vê: o objeto ou a reação. Serve para a página, a RA e a RV */
export class Modelo {
  constructor(coisa, { nox = false } = {}){ Object.assign(this, { grupo: new THREE.Group(), nox, vista: "objeto", f: 0, tocando: false, t: 0 }); this.trocar(coisa); }
  trocar(coisa, vista = this.vista){ this.coisa = coisa; if (this.obj) { this.grupo.remove(this.obj, this.rea); limpar(this.obj); limpar(this.rea); } this.obj = criarObjeto(coisa.id); this.rea = criarReacao(coisa.R); this.grupo.add(this.obj, this.rea); this.f = 0; this.tocando = false; this.ver(vista); }
  ver(v){ this.vista = v; this.obj.visible = v === "objeto"; this.rea.visible = v === "reacao"; this.pose(); }
  tocar(){ this.ver("reacao"); if (calmo()) { this.f = this.f < 0.5 ? 1 : 0; this.pose(); return; } if (this.f >= 1) this.f = 0; this.tocando = !this.tocando; }
  ir(f){ this.f = f; this.tocando = false; this.pose(); }
  pose(){ this.rea.userData.pose(this.f, this.nox); }
  baixo(){ return (this.vista === "objeto" ? this.obj : this.rea).userData.baixo; }
  quadro(dt){ this.t += dt; if (this.vista === "objeto") this.obj.userData.anima(this.t); else if (this.tocando) { this.f = Math.min(1, this.f + dt / 7); if (this.f >= 1) this.tocando = false; this.pose(); } }
  soltar(){ limpar(this.obj); limpar(this.rea); }
}

/* um só desenhista 3D para todos os cartões: cada quadro é copiado para o canvas do cartão */
export class Vitrine {
  constructor(lista){
    this.vivo = true; this.pausa = false; const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace; const d = Math.min(2, devicePixelRatio); r.setSize(150 * d, 118 * d, false); this.cena = new THREE.Scene(); luzes(this.cena); this.cam = new THREE.PerspectiveCamera(26, 150 / 118, 0.1, 50); this.cam.position.set(0, 1.9, 7); this.cam.lookAt(0, 0, 0);
    this.L = lista.map(({ id, el }, k) => { const o = criarObjeto(id); o.visible = false; this.cena.add(o); el.width = 150 * d; el.height = 118 * d; return { o, el, x: el.getContext("2d"), k, perto: true }; });
    this.io = new IntersectionObserver(es => es.forEach(e => { const q = this.L.find(q => q.el === e.target); q.perto = e.isIntersecting; if (q.perto) this.andar(); })); this.L.forEach(q => this.io.observe(q.el)); this.mov = () => this.andar(); document.addEventListener("nox:movimento", this.mov); document.addEventListener("visibilitychange", this.mov); this.quadro(0); this.andar();
  }
  quadro(t){ this.L.forEach(q => { if (!q.perto) return; q.o.visible = true; q.o.rotation.y = calmo() ? -0.45 : -0.45 + Math.sin(t * 0.7 + q.k) * 0.55; q.o.userData.anima(calmo() ? 0 : t); this.r.render(this.cena, this.cam); q.o.visible = false; q.x.clearRect(0, 0, q.el.width, q.el.height); q.x.drawImage(this.r.domElement, 0, 0); }); }
  andar(){ if (this.raf || !this.vivo) return; if (calmo()) return this.quadro(0); let ult = 0; const p = n => { this.raf = 0; if (!this.vivo || this.pausa || document.hidden || !this.L.some(q => q.perto)) return; if (calmo()) return this.quadro(0); if (n - ult > 32) { ult = n; this.quadro(n / 1000); } this.raf = requestAnimationFrame(p); }; this.raf = requestAnimationFrame(p); }
  pausar(s){ this.pausa = s; if (!s) this.andar(); }
  destruir(){ this.vivo = false; cancelAnimationFrame(this.raf); this.io.disconnect(); document.removeEventListener("nox:movimento", this.mov); document.removeEventListener("visibilitychange", this.mov); limpar(this.cena); this.r.dispose(); this.r.forceContextLoss(); }
}

/* o visor da página: arraste ou use as setas para girar */
export class Visor {
  constructor(el, modelo, { aoMudar = () => {} } = {}){
    Object.assign(this, { el, M: modelo, aoMudar, vivo: true, visivel: true, pausa: false, ry: -0.45, rx: 0.12, zoom: 1, giro: true }); const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; el.prepend(r.domElement); const c = r.domElement; c.tabIndex = 0; c.setAttribute("role", "img"); c.style.touchAction = "pan-y";
    this.cena = new THREE.Scene(); luzes(this.cena); this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60); this.cena.add(this.M.grupo); let p = null; c.onpointerdown = e => { p = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); this.giro = false; }; c.onpointermove = e => { if (!p) return; this.girar((e.clientX - p[0]) * 0.01, (e.clientY - p[1]) * 0.008); p = [e.clientX, e.clientY]; }; c.onpointerup = c.onpointercancel = () => { p = null; };
    c.onkeydown = e => { const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key]; if (k) { e.preventDefault(); this.giro = false; this.girar(...k); } };
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(el); this.io = new IntersectionObserver(e => { this.visivel = e[0].isIntersecting; if (this.visivel) this.andar(); }); this.io.observe(el); this.mov = () => this.andar(); document.addEventListener("nox:movimento", this.mov); document.addEventListener("visibilitychange", this.mov); this.medir(); this.andar();
  }
  dizer(t){ this.renderer.domElement.setAttribute("aria-label", t); }
  girar(y, x){ this.ry += y; this.rx = Math.max(-0.9, Math.min(1.1, this.rx + x)); this.desenhar(); }
  aproximar(k){ this.zoom = Math.max(0.6, Math.min(2.2, this.zoom * k)); this.desenhar(); }
  /* a reação abre de frente, para ler os símbolos */
  frente(){ this.giro = this.M.vista === "objeto"; this.zoom = 1; this.ry = this.M.vista === "objeto" ? -0.45 : 0; this.rx = this.M.vista === "objeto" ? 0.12 : 0; this.desenhar(); this.andar(); }
  medir(){ const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.desenhar(); }
  desenhar(){ if (!this.vivo) return; const m = Math.tan(this.camera.fov * Math.PI / 360), d = 1.8 / m / Math.min(1, this.camera.aspect) / this.zoom + 0.4; this.camera.position.set(0, 0.12 * d, d); this.camera.lookAt(0, 0, 0); this.M.grupo.rotation.set(this.rx, this.ry, 0); this.renderer.render(this.cena, this.camera); }
  andar(){ if (this.raf || !this.vivo) return; if (calmo()) return this.desenhar(); let u = performance.now(); const p = n => { this.raf = 0; if (!this.vivo || this.pausa || !this.visivel || document.hidden) return; if (calmo()) return this.desenhar(); const dt = Math.min(0.05, (n - u) / 1000), antes = this.M.tocando, f = this.M.f; u = n; if (this.giro && this.M.vista === "objeto") this.ry += dt * 0.35; this.M.quadro(dt); this.desenhar(); if (antes || f !== this.M.f) this.aoMudar(); this.raf = requestAnimationFrame(p); }; this.raf = requestAnimationFrame(p); }
  pausar(s){ this.pausa = s; if (!s) this.andar(); }
  destruir(){ this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("nox:movimento", this.mov); document.removeEventListener("visibilitychange", this.mov); this.M.soltar(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}
