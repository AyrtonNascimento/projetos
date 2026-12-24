/* SeparaLab 360° · Erlen, o mascote: um erlenmeyer com olhos, braços e pernas, rolha de cortiça como chapéu
   e duas fases dentro (água embaixo, óleo em cima) que balançam quando ele se mexe. Reage às respostas
   (pula no acerto, balança a cabeça no erro) e acena de vez em quando. Sem WebGL, aparece um desenho. */
import * as THREE from "three";
import { calmo } from "./festa.js?v=1";

const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .38, metalness: .05, ...x });
const bola = (r, m, s = 28) => new THREE.Mesh(new THREE.SphereGeometry(r, s, Math.round(s * .7)), m);
export const DESENHO = `<svg viewBox="0 0 80 90" aria-hidden="true"><path d="M31 6h18v24l20 44a6 6 0 0 1-5 9H16a6 6 0 0 1-5-9l20-44z" fill="#e8f6ff" stroke="#8fb3c7" stroke-width="3"/><path d="M19 58h42l7 16a5 5 0 0 1-4 8H16a5 5 0 0 1-4-8z" fill="#5fb6ef"/><path d="M23 50h34l4 8H19z" fill="#f2c23a"/><rect x="29" y="1" width="22" height="8" rx="3" fill="#b98550"/><circle cx="33" cy="40" r="5" fill="#fff" stroke="#123"/><circle cx="47" cy="40" r="5" fill="#fff" stroke="#123"/><circle cx="34" cy="41" r="2.4" fill="#123"/><circle cx="48" cy="41" r="2.4" fill="#123"/><path d="M34 48q6 5 12 0" stroke="#123" stroke-width="2.4" fill="none"/></svg>`;

export function criarErlen(){
  const g = new THREE.Group(), corpo = new THREE.Group();
  const perfil = [[0, -1.3], [1.08, -1.3], [1.18, -1.2], [1.2, -1.05], [.46, .7], [.42, 1.15], [.46, 1.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const vidro = new THREE.MeshPhysicalMaterial({ color: 0xe9f7ff, transparent: true, opacity: .32, roughness: .04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const casca = new THREE.Mesh(new THREE.LatheGeometry(perfil, 48), vidro); casca.renderOrder = 3; corpo.add(casca);
  // fases: dois discos de líquido que inclinam como num copo sacudido
  const fase = (y0, y1, cor, op) => { const r0 = 1.17 - (y0 + 1.05) * .41, r1 = 1.17 - (y1 + 1.05) * .41, m = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(.2, r1 - .03), Math.max(.2, r0 - .03), y1 - y0, 40), new THREE.MeshPhysicalMaterial({ color: cor, transparent: true, opacity: op, roughness: .1, clearcoat: .6, depthWrite: false })); m.position.y = (y0 + y1) / 2; return m; };
  const liq = new THREE.Group(); liq.add(fase(-1.26, -.45, 0x3d9be9, .82), fase(-.45, -.15, 0xf2c23a, .85)); liq.children[0].renderOrder = 1; liq.children[1].renderOrder = 2; corpo.add(liq);
  const bolhas = []; for (let i = 0; i < 5; i++) { const b = bola(.06, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .6, clearcoat: 1 }), 10); b.userData.f = i / 5; b.userData.x = (Math.random() - .5) * 1.1; liq.add(b); bolhas.push(b); }
  // rolha (chapéu)
  const rolha = new THREE.Mesh(new THREE.CylinderGeometry(.5, .44, .38, 32), mat(0xb98550, { roughness: .9 })); rolha.position.y = 1.32; corpo.add(rolha);
  // rosto pintado no vidro
  const branco = mat(0xffffff, { roughness: .25 }), preto = mat(0x10161a, { roughness: .2 });
  const olhos = [-1, 1].map(s => { const o = new THREE.Group(), b = bola(.2, branco), p = bola(.11, preto), l = bola(.035, branco, 12); p.position.z = .12; l.position.set(.04, .05, .22); o.add(b, p, l); o.position.set(.27 * s, .05, .62); o.rotation.x = -.38; corpo.add(o); return o; });
  const boca = new THREE.Mesh(new THREE.TorusGeometry(.17, .035, 10, 26, Math.PI), preto); boca.rotation.z = Math.PI; boca.position.set(0, -.28, .78); boca.rotation.x = -.35; corpo.add(boca);
  [-1, 1].forEach(s => { const b = bola(.1, mat(0xe9776f, { transparent: true, opacity: .7 })); b.scale.z = .35; b.position.set(.52 * s, -.22, .66); b.rotation.y = s * .5; corpo.add(b); });
  // braços (luvas azuis, como no laboratório) e pernas
  const haste = mat(0x7d93a3), luva = mat(0x4a7bd6, { roughness: .55 }), tenis = mat(0xf2f4f6);
  const membro = (x, y, ang, comp, r, m) => { const j = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, comp, 14), haste), p = bola(r, m); c.position.y = -comp / 2; p.position.y = -comp - r * .55; j.add(c, p); j.position.set(x, y, 0); j.rotation.z = ang; corpo.add(j); return j; };
  const bE = membro(-.78, -.25, -1.05, .62, .2, luva), bD = membro(.78, -.25, 1.05, .62, .2, luva), pE = membro(-.45, -1.25, -.12, .38, .26, tenis), pD = membro(.45, -1.25, .12, .38, .26, tenis);
  [pE, pD].forEach(p => p.children[1].scale.set(1, .6, 1.35));
  g.add(corpo); return { g, corpo, olhos, boca, bE, bD, liq, bolhas };
}

export class PalcoErlen {
  constructor(el, { rotulo = "Erlen, o mascote do SeparaLab: um erlenmeyer com água e óleo dentro" } = {}){
    this.el = el; this.t = 0; this.acao = null; this.vivo = true; this.visivel = true;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; el.appendChild(r.domElement);
    r.domElement.setAttribute("role", "img"); r.domElement.setAttribute("aria-label", rotulo);
    this.cena = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
    const a = new THREE.HemisphereLight(0xffffff, 0x203a4a, 2), k = new THREE.DirectionalLight(0xffffff, 2.3), b = new THREE.DirectionalLight(0x5fd0ff, 1.8); k.position.set(4, 7, 8); b.position.set(-6, 3, -5); this.cena.add(a, k, b);
    this.e = criarErlen(); this.cena.add(this.e.g);
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(el); this.medir();
    this.io = new IntersectionObserver(x => { this.visivel = x[0].isIntersecting; if (this.visivel) this.andar(); }); this.io.observe(el);
    this.mov = () => this.andar(); document.addEventListener("sl:movimento", this.mov); document.addEventListener("visibilitychange", this.mov);
    r.domElement.addEventListener("click", () => this.reagir("certa"));
    this.andar();
  }
  medir(){ const w = this.el.clientWidth || 200, h = this.el.clientHeight || 200; this.renderer.setSize(w, h); this.camera.aspect = w / h; const m = Math.tan(this.camera.fov * Math.PI / 360), d = Math.max(4.3 / 2 / m, 3.8 / 2 / m / this.camera.aspect); this.camera.position.set(0, .3, d); this.camera.lookAt(0, -.05, 0); this.desenhar(); }
  reagir(tipo){ this.acao = { tipo, t: 0 }; this.triste(tipo === "errada"); if (calmo()) { this.acao = null; this.pose(0); this.desenhar(); } else this.andar(); }
  triste(v){ const b = this.e.boca; b.rotation.z = v ? 0 : Math.PI; b.position.y = v ? -.36 : -.28; }
  andar(){ if (this.raf || !this.vivo) return; if (calmo()) { this.pose(0); this.desenhar(); return; } let u = performance.now();
    const p = n => { this.raf = 0; if (!this.vivo || !this.visivel || document.hidden || calmo()) return; const dt = Math.min(.05, (n - u) / 1000); u = n; this.t += dt; this.pose(dt); this.desenhar(); this.raf = requestAnimationFrame(p); };
    this.raf = requestAnimationFrame(p); }
  pose(dt){
    const E = this.e, t = this.t, c = E.corpo; let y = Math.sin(t * 1.7) * .06, ry = Math.sin(t * .6) * .25, rz = 0, bE = -1.05 + Math.sin(t * 1.7) * .1, bD = 1.05 - Math.sin(t * 1.7) * .1;
    if (!this.acao && t % 8 < 1.8 && dt) bD = 2.6 + Math.sin(t * 9) * .35; // acena de tempos em tempos
    if (this.acao) { const A = this.acao; A.t += dt; const f = A.t;
      if (A.tipo === "certa") { y += Math.abs(Math.sin(f * 6)) * .5 * Math.max(0, 1 - f / 1.6); bE = -2.6; bD = 2.6; ry = f < .8 ? f / .8 * Math.PI * 2 : 0; if (f > 1.7) this.acao = null; }
      else if (A.tipo === "errada") { rz = Math.sin(f * 5) * .12 * Math.max(0, 1 - f / 1.8); bE = -.6; bD = 2.2; ry = 0; if (f > 2) { this.acao = null; this.triste(false); } }
      else { bD = 2.6 + Math.sin(f * 11) * .4; if (f > 1.6) this.acao = null; } }
    c.position.y = y; c.rotation.set(0, ry, rz); E.bE.rotation.z = bE; E.bD.rotation.z = bD;
    // o líquido fica de pé enquanto o vidro inclina: as fases "balançam" dentro
    E.liq.rotation.z = -rz * .8 + Math.sin(t * 3.1) * .03; E.liq.rotation.x = Math.sin(t * 2.3) * .03;
    E.bolhas.forEach(b => { const k = (b.userData.f + t * .25) % 1; b.position.set(b.userData.x * (1 - k * .4), -1.2 + k * .75, .2); b.visible = k < .97; });
    const pisca = t % 4.3 < .13 && dt ? .1 : 1; E.olhos.forEach(o => o.scale.y = pisca);
  }
  desenhar(){ if (this.vivo) this.renderer.render(this.cena, this.camera); }
  destruir(){ this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("sl:movimento", this.mov); document.removeEventListener("visibilitychange", this.mov); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}
