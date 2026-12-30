/* NitrogenoDados 3D · cena 3D com o Nitrogeninho, o mediador, e uma molécula que gira sobre a base. */
import * as THREE from "three";
import { construirGrupo, limpar } from "./visor.js";
import { calmo } from "./festa.js";

const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.05, ...x }), bola = (r, m, s = 28) => new THREE.Mesh(new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), m);
/* Nitrogeninho: um nitrogênio (azul, a cor de Hofmann) com dois hidrogênios nas mãos, como numa amina primária (R–NH₂),
   e o par de elétrons livre em cima da cabeça. Jaleco e óculos de proteção: no laboratório, sempre. */
export function criarTetra(){
  const g = new THREE.Group(), corpo = new THREE.Group(), azul = mat(0x2f5bd8), h = mat(0xf2f5f7), preto = mat(0x10161a, { roughness: 0.2 }), branco = mat(0xffffff, { roughness: 0.25 }), haste = mat(0xaab6be);
  const jalecoM = mat(0xf7f9fc, { roughness: 0.75, side: THREE.DoubleSide }), vidro = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.38, side: THREE.DoubleSide }), aro = mat(0x1d4ed8, { roughness: 0.4 });
  corpo.add(bola(1, azul, 40));
  const olhos = [-1, 1].map(s => { const o = new THREE.Group(), b = bola(0.25, branco), p = bola(0.135, preto), l = bola(0.042, branco, 12); p.position.z = 0.16; l.position.set(0.05, 0.06, 0.28); o.add(b, p, l); o.position.set(0.33 * s, 0.24, 0.82); corpo.add(o); return o; });
  // óculos de proteção: viseira curva, aro e elástico
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.13, 0.46, 48, 1, true, -1.15, 2.3), vidro); visor.position.y = 0.24; visor.rotation.y = Math.PI; corpo.add(visor);
  [0.47, 0.01].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.035, 8, 48, 2.3), aro); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 2 - 1.15 + Math.PI; r.position.y = y; corpo.add(r); });
  const elastico = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.045, 8, 48), mat(0x0b1b44)); elastico.rotation.x = Math.PI / 2; elastico.position.y = 0.24; corpo.add(elastico);
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 26, Math.PI), preto); boca.rotation.z = Math.PI; boca.position.set(0, -0.2, 0.97); boca.rotation.x = 0.18; corpo.add(boca);
  [-1, 1].forEach(s => { const b = bola(0.11, mat(0xe9776f, { transparent: true, opacity: 0.7 })); b.scale.z = 0.35; b.position.set(0.62 * s, -0.12, 0.76); corpo.add(b); });
  // jaleco: saia aberta na frente, gola em V e três botões
  const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 1.16, 0.95, 48, 1, true, 0.32, Math.PI * 2 - 0.64), jalecoM); saia.position.y = -0.5; saia.rotation.y = Math.PI / 2 + Math.PI; corpo.add(saia);
  [-1, 1].forEach(s => { const gola = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.05), jalecoM); gola.position.set(0.2 * s, -0.12, 0.93); gola.rotation.set(-0.35, 0, -0.5 * s); corpo.add(gola); });
  [-0.4, -0.62, -0.84].forEach(y => { const bt = bola(0.045, mat(0x1d4ed8), 12); bt.position.set(0, y, 1.02 + y * 0.1); corpo.add(bt); });
  // par de elétrons livre: a nuvem que faz das aminas uma base
  const par = new THREE.Group(), nuvem = bola(0.32, new THREE.MeshPhysicalMaterial({ color: 0xffd166, roughness: 0.2, transparent: true, opacity: 0.5 }));
  nuvem.scale.set(0.8, 1.35, 0.8); par.add(nuvem); [-1, 1].forEach(s => { const e = bola(0.07, mat(0xffb703, { emissive: 0x7a4b00 }), 14); e.position.set(0.1 * s, 0.05, 0.18); par.add(e); });
  par.position.y = 1.22; corpo.add(par);
  const membro = (x, y, ang, comp, r, ponta) => { const j = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, comp, 14), haste), m = bola(r, ponta); c.position.y = -comp / 2; m.position.y = -comp - r * 0.6; j.add(c, m); j.position.set(x, y, 0); j.rotation.z = ang; corpo.add(j); return j; };
  const sapato = mat(0x1b2340), bE = membro(-0.84, 0.0, -0.95, 0.62, 0.3, h), bD = membro(0.84, 0.0, 0.95, 0.62, 0.3, h), pE = membro(-0.4, -0.9, -0.12, 0.36, 0.26, sapato), pD = membro(0.4, -0.9, 0.12, 0.36, 0.26, sapato);
  [pE, pD].forEach(p => { p.children[1].scale.set(1.1, 0.6, 1.5); p.children[1].position.z = 0.1; });
  g.add(corpo); return { g, corpo, olhos, boca, bE, bD, pE, pD, par };
}

export class Palco {
  /* op: { mol: modelo 3D ou null, so: true = só o mascote } */
  constructor(el, { mol = null, so = false, rotulo = "" } = {}){
    this.el = el; this.so = so; this.t = 0; this.acao = null; this.vivo = true; this.visivel = true;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; el.appendChild(r.domElement);
    r.domElement.setAttribute("role", "img"); r.domElement.setAttribute("aria-label", rotulo);
    this.cena = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    const a = new THREE.HemisphereLight(0xffffff, 0x1a2b55, 1.9), k = new THREE.DirectionalLight(0xffffff, 2.2), b = new THREE.DirectionalLight(0x6ea8ff, 2.4); k.position.set(4, 7, 8); b.position.set(-6, 3, -5); this.cena.add(a, k, b);
    this.tetra = criarTetra(); this.cena.add(this.tetra.g); this.pivo = new THREE.Group();
    if (!so) {
      this.cena.add(this.pivo); this.tetra.g.position.set(-2.7, -0.15, 0.4); this.tetra.g.scale.setScalar(0.82); this.pivo.position.set(1.6, 0.35, 0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.22, 60), mat(0x1a2f5e)); base.position.set(1.6, -2.15, 0);
      const anel = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.045, 12, 80), new THREE.MeshBasicMaterial({ color: 0x60a5fa })); anel.rotation.x = Math.PI / 2; anel.position.set(1.6, -2.03, 0); this.cena.add(base, anel); this.anel = anel;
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
    c.position.y = y; c.rotation.set(0, ry, rz); T.bE.rotation.z = bE; T.bD.rotation.z = bD; const pis = t % 4.3 < 0.13 && dt ? 0.1 : 1; if (T.par) T.par.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06); T.olhos.forEach(o => { o.scale.y = pis; });
  }
  desenhar(){ if (this.vivo) this.renderer.render(this.cena, this.camera); }
  destruir(){ this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("qo:movimento", this.mov); document.removeEventListener("visibilitychange", this.mov); limpar(this.cena); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}
