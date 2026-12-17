/* Cena 3D da área Aprender: Tetra (um metano com braços e pernas) e uma molécula que gira sobre a base. */
import * as THREE from "three";
import { construirGrupo, limpar } from "./visor.js";
import { calmo } from "./festa.js";

const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.05, ...x }), bola = (r, m, s = 28) => new THREE.Mesh(new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), m);
/* mascote: carbono no centro e quatro hidrogênios nas pontas, dois como mãos e dois como pés */
export function criarTetra(){
  const g = new THREE.Group(), corpo = new THREE.Group(), cinza = mat(0x56636d), h = mat(0xf2f5f7), preto = mat(0x10161a, { roughness: 0.2 }), branco = mat(0xffffff, { roughness: 0.25 }), haste = mat(0xaab6be);
  corpo.add(bola(1, cinza, 40));
  const olhos = [-1, 1].map(s => { const o = new THREE.Group(), b = bola(0.27, branco), p = bola(0.145, preto), l = bola(0.045, branco, 12); p.position.z = 0.17; l.position.set(0.05, 0.06, 0.3); o.add(b, p, l); o.position.set(0.33 * s, 0.2, 0.86); corpo.add(o); return o; });
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 10, 26, Math.PI), preto); boca.rotation.z = Math.PI; boca.position.set(0, -0.2, 0.97); boca.rotation.x = 0.18; corpo.add(boca);
  [-1, 1].forEach(s => { const b = bola(0.12, mat(0xe9776f, { transparent: true, opacity: 0.7 })); b.scale.z = 0.35; b.position.set(0.6 * s, -0.1, 0.78); corpo.add(b); });
  const membro = (x, y, ang, comp, r) => { const j = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, comp, 14), haste), m = bola(r, h); c.position.y = -comp / 2; m.position.y = -comp - r * 0.6; j.add(c, m); j.position.set(x, y, 0); j.rotation.z = ang; corpo.add(j); return j; };
  const bE = membro(-0.82, 0.22, -0.95, 0.62, 0.3), bD = membro(0.82, 0.22, 0.95, 0.62, 0.3), pE = membro(-0.42, -0.82, -0.2, 0.42, 0.34), pD = membro(0.42, -0.82, 0.2, 0.42, 0.34);
  g.add(corpo); return { g, corpo, olhos, boca, bE, bD, pE, pD };
}

export class Palco {
  /* op: { mol: modelo 3D ou null, so: true = só o mascote } */
  constructor(el, { mol = null, so = false, rotulo = "" } = {}){
    this.el = el; this.so = so; this.t = 0; this.acao = null; this.vivo = true; this.visivel = true;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; el.appendChild(r.domElement);
    r.domElement.setAttribute("role", "img"); r.domElement.setAttribute("aria-label", rotulo);
    this.cena = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    const a = new THREE.HemisphereLight(0xffffff, 0x1f3b35, 1.9), k = new THREE.DirectionalLight(0xffffff, 2.2), b = new THREE.DirectionalLight(0x4ecca3, 2.4); k.position.set(4, 7, 8); b.position.set(-6, 3, -5); this.cena.add(a, k, b);
    this.tetra = criarTetra(); this.cena.add(this.tetra.g); this.pivo = new THREE.Group();
    if (!so) {
      this.cena.add(this.pivo); this.tetra.g.position.set(-2.7, -0.15, 0.4); this.tetra.g.scale.setScalar(0.82); this.pivo.position.set(1.6, 0.35, 0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.22, 60), mat(0x24453d)); base.position.set(1.6, -2.15, 0);
      const anel = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.045, 12, 80), new THREE.MeshBasicMaterial({ color: 0x4ecca3 })); anel.rotation.x = Math.PI / 2; anel.position.set(1.6, -2.03, 0); this.cena.add(base, anel); this.anel = anel;
      this.arrastar();
    }
    if (mol) this.mostrar(mol);
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(el); this.medir();
    this.io = new IntersectionObserver(e => { this.visivel = e[0].isIntersecting; if (this.visivel) this.andar(); }); this.io.observe(el);
    this.mov = () => this.andar(); document.addEventListener("qo:movimento", this.mov); document.addEventListener("visibilitychange", this.mov);
    this.andar();
  }
  medir(){ const w = this.el.clientWidth || 300, h = this.el.clientHeight || 260; this.renderer.setSize(w, h); this.camera.aspect = w / h; const larg = this.so ? 4.6 : 8.6, alt = this.so ? 4.6 : 5.9, m = Math.tan(this.camera.fov * Math.PI / 360), d = Math.max(alt / 2 / m, larg / 2 / m / this.camera.aspect); this.camera.position.set(0, 0.5, d); this.camera.lookAt(0, this.so ? -0.15 : -0.3, 0); this.camera.updateProjectionMatrix(); this.desenhar(); }
  mostrar(mol, grupos = false){ limpar(this.pivo); const g = construirGrupo(mol, { rotulos: "nenhum", estilo: "bolas", grupos }, { extras: false }), R = Math.max(1, ...mol.atomos.map(a => Math.hypot(...a.pos) + 0.5)); g.scale.setScalar(1.95 / R); this.pivo.add(g); this.pivo.rotation.set(0.25, 0, 0); this.giro = 0; this.desenhar(); }
  arrastar(){ const c = this.renderer.domElement; let x = null; c.style.touchAction = "pan-y"; c.addEventListener("pointerdown", e => { x = e.clientX; c.setPointerCapture(e.pointerId); }); c.addEventListener("pointermove", e => { if (x === null) return; this.pivo.rotation.y += (e.clientX - x) * 0.012; x = e.clientX; if (calmo()) this.desenhar(); }); const s = () => { x = null; }; c.addEventListener("pointerup", s); c.addEventListener("pointercancel", s); }
  girar(a){ this.pivo.rotation.y += a; this.desenhar(); }
  reagir(tipo){ this.acao = { tipo, t: 0 }; this.boca(tipo === "errada"); if (calmo()) { this.acao = null; this.desenhar(); } else this.andar(); }
  boca(triste){ const b = this.tetra.boca; b.scale.y = triste ? 0.3 : 1; b.position.y = triste ? -0.28 : -0.2; }
  andar(){ if (this.raf || !this.vivo) return; if (calmo()) { this.pose(0); this.desenhar(); return; } let u = performance.now(); const p = n => { this.raf = 0; if (!this.vivo || !this.visivel || document.hidden || calmo()) return; const dt = Math.min(0.05, (n - u) / 1000); u = n; this.t += dt; this.pivo.rotation.y += dt * 0.5; this.pose(dt); this.desenhar(); this.raf = requestAnimationFrame(p); }; this.raf = requestAnimationFrame(p); }
  pose(dt){
    const T = this.tetra, t = this.t, c = T.corpo; let y = Math.sin(t * 1.7) * 0.07, ry = Math.sin(t * 0.6) * 0.22, rz = 0, bE = -0.95 + Math.sin(t * 1.7) * 0.1, bD = 0.95 - Math.sin(t * 1.7) * 0.1;
    if (!this.acao && t % 7 < 2 && dt) bD = 2.5 + Math.sin(t * 9) * 0.35; // de tempos em tempos, acena
    if (this.acao) { const A = this.acao; A.t += dt; const f = A.t;
      if (A.tipo === "certa") { y += Math.abs(Math.sin(f * 6)) * 0.55 * Math.max(0, 1 - f / 1.6); bE = -2.5; bD = 2.5; ry = f < 0.8 ? f / 0.8 * Math.PI * 2 : 0; if (f > 1.7) this.acao = null; }
      else if (A.tipo === "errada") { rz = Math.sin(f * 5) * 0.12 * Math.max(0, 1 - f / 1.8); bE = -0.5; bD = 2.3; ry = 0; if (f > 2) { this.acao = null; this.boca(false); } }
      else { bD = 2.5 + Math.sin(f * 11) * 0.4; if (f > 1.6) this.acao = null; } }
    c.position.y = y; c.rotation.set(0, ry, rz); T.bE.rotation.z = bE; T.bD.rotation.z = bD; const pis = t % 4.3 < 0.13 && dt ? 0.1 : 1; T.olhos.forEach(o => { o.scale.y = pis; });
  }
  desenhar(){ if (this.vivo) this.renderer.render(this.cena, this.camera); }
  destruir(){ this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("qo:movimento", this.mov); document.removeEventListener("visibilitychange", this.mov); limpar(this.cena); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}
