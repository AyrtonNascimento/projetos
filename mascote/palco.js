/* Mascotes do GEPTEC · a cena: respira, pisca, acena, comemora o acerto e consola no erro. Para fora da tela, para de desenhar. */
import { THREE, QUEM } from "./personagens.js";
export class Palco {
  constructor(el, quem, parado){
    this.el = el; this.parado = parado; this.t = Math.random() * 3; this.vivo = this.visivel = true; const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; el.append(r.domElement); r.domElement.setAttribute("role", "img"); r.domElement.setAttribute("aria-label", QUEM[quem].rotulo);
    this.cena = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100); const h = new THREE.HemisphereLight(0xffffff, 0x4a5560, 2.1), k = new THREE.DirectionalLight(0xffffff, 2.2), b = new THREE.DirectionalLight(0xbfe0ff, 1.3); k.position.set(3, 6, 8); b.position.set(-6, 3, -4); this.cena.add(h, k, b);
    this.T = QUEM[quem].monta(); this.cena.add(this.T.g); const cx = new THREE.Box3().setFromObject(this.T.g); this.alto = cx.max.y - cx.min.y + 0.55; this.meio = (cx.max.y + cx.min.y) / 2 + 0.12;
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(el); this.medir(); this.io = new IntersectionObserver(e => { this.visivel = e[e.length - 1].isIntersecting; if (this.visivel) this.andar(); }); this.io.observe(el);
    this.mo = new MutationObserver(() => this.andar()); this.mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); this.vis = () => this.andar(); document.addEventListener("visibilitychange", this.vis); this.andar();
  }
  medir(){ const w = this.el.clientWidth || 136, h = this.el.clientHeight || 136, m = Math.tan(this.camera.fov * Math.PI / 360); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.position.set(0, this.meio + 0.35, Math.max(this.alto / 2 / m, 3.7 / 2 / m / this.camera.aspect) + 0.9); this.camera.lookAt(0, this.meio, 0); this.camera.updateProjectionMatrix(); this.desenhar(); }
  reagir(tipo){ if (!this.vivo) return; this.humor(tipo === "errada"); clearTimeout(this.volta); if (this.parado()) { this.acao = null; this.desenhar(); this.volta = setTimeout(() => { if (this.vivo) { this.humor(false); this.desenhar(); } }, 2500); return; } this.acao = { tipo, t: 0 }; this.andar(); }
  humor(triste){ const b = this.T.boca; b.scale.y = triste ? 0.3 : 1; b.position.y = this.T.bocaY - (triste ? 0.06 : 0); }
  andar(){ if (this.raf || !this.vivo) return; if (this.parado()) { this.acao = null; this.pose(0); this.desenhar(); return; } let u = performance.now(); const p = n => { this.raf = 0; if (!this.vivo || !this.visivel || document.hidden) return; if (this.parado()) return this.andar(); const dt = Math.min(0.05, (n - u) / 1000); u = n; this.t += dt; this.pose(dt); this.desenhar(); this.raf = requestAnimationFrame(p); }; this.raf = requestAnimationFrame(p); }
  pose(dt){
    const T = this.T, t = dt ? this.t : 0; let y = Math.sin(t * 1.7) * 0.06, ry = dt ? Math.sin(t * 0.6) * 0.24 : -0.18, rz = 0, bE = -0.95 + Math.sin(t * 1.7) * 0.1, bD = 0.95 - Math.sin(t * 1.7) * 0.1;
    if (!this.acao && dt && t % 9 < 1.8) bD = 2.45 + Math.sin(t * 9) * 0.32;
    if (this.acao) { const A = this.acao; A.t += dt; const f = A.t; if (A.tipo === "certa") { y += Math.abs(Math.sin(f * 6)) * 0.4 * Math.max(0, 1 - f / 1.6); bE = -2.45; bD = 2.45; ry = f < 0.8 ? f / 0.8 * Math.PI * 2 : 0; if (f > 1.7) this.acao = null; } else if (A.tipo === "errada") { rz = Math.sin(f * 5) * 0.12 * Math.max(0, 1 - f / 1.8); bE = -0.5; bD = 2.2; ry = 0; if (f > 2) { this.acao = null; this.humor(false); } } else { bD = 2.45 + Math.sin(f * 11) * 0.38; if (f > 1.6) this.acao = null; } }
    T.corpo.position.y = y; T.corpo.rotation.set(0, ry, rz); T.bE.rotation.z = bE; T.bD.rotation.z = bD; [T.sE, T.sD].forEach((s, i) => { if (s) s.rotation.z = -(i ? bD : bE); }); const pis = dt && t % 4.3 < 0.13 ? 0.1 : 1; T.olhos.forEach(o => { o.scale.y = pis; });
    if (T.gira && dt) T.gira.rotation[T.eixo || "z"] += dt * 0.7; if (T.pulsa) T.pulsa.scale.setScalar(1 + Math.sin(t * 2.4) * 0.04); if (T.balanca) T.balanca.rotation.z = Math.sin(t * 1.9) * 0.1;
  }
  desenhar(){ if (this.vivo) this.renderer.render(this.cena, this.camera); }
  destruir(){ this.vivo = false; clearTimeout(this.volta); cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.mo.disconnect(); document.removeEventListener("visibilitychange", this.vis); this.cena.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}
