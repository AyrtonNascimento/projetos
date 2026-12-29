/* Roletas do NOX · a bancada em 3D: a pilha (duas placas, ponte salina, fio, lâmpada e voltímetro) e a eletrólise da água.
   A cena só mostra: quem é o ânodo, a ddp e os volumes chegam prontos de nox/bancada.js. */
import * as THREE from "three";
import { mat, malha, limpar } from "./cena3d.js";
import { calmo } from "./festa.js";

const COR = { Mg: 0xc3c9d4, Al: 0xdfe5ee, Zn: 0x9fb0c4, Fe: 0x74777f, Pb: 0x545c69, Cu: 0xd0763a, Ag: 0xf4f7fb }, SOL = { Cu: 0x2f8fff, Fe: 0xa9dba0 }, IAO = { Mg: 0xc3c9d4, Al: 0xdfe5ee, Zn: 0x9fb0c4, Fe: 0x8fd486, Pb: 0x8d96a5, Cu: 0x4aa3ff, Ag: 0xf4f7fb };
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), vidro = () => new THREE.MeshStandardMaterial({ color: 0xdcefff, transparent: true, opacity: 0.22, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }), liquido = (c, o = 0.5) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.2, depthWrite: false });
function texto(t, { w = 256, h = 96, fs = 62, cor = "#ffffff", fundo = "" } = {}){
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); if (fundo) { x.fillStyle = fundo; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 18); x.fill(); } x.font = `800 ${fs}px Archivo,Arial,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = cor; x.fillText(t, w / 2, h / 2 + 3);
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m;
}
const placa = (t, x, y, esc = 1, op = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texto(t, op), transparent: true, depthTest: false })); s.scale.set(esc * (op.w || 256) / (op.h || 96) * 0.42, esc * 0.42, 1); s.position.set(x, y, 1.1); s.renderOrder = 9; return s; };
const tubo = (P, r, m, seg = 60) => { const c = new THREE.CurvePath(); P.slice(1).forEach((p, i) => c.add(new THREE.LineCurve3(P[i], p))); c.r = r; const g = new THREE.Group(); P.slice(1).forEach((p, i) => { const d = p.clone().sub(P[i]), o = malha(new THREE.CylinderGeometry(r, r, d.length(), 14), m); o.position.copy(P[i]).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1), d.normalize()); g.add(o, (() => { const b = malha(new THREE.SphereGeometry(r, 14, 10), m); b.position.copy(p); return b; })()); }); return { g, c }; };
const dentro = f => Math.min(0.999, Math.max(0.001, f)); // na ponta exata, o arredondamento deixa o ponto fora do caminho
const eletron = () => { const g = new THREE.Group(); g.add(malha(new THREE.SphereGeometry(0.115, 18, 14), new THREE.MeshStandardMaterial({ color: 0xffe100, emissive: 0x8a7400, roughness: 0.3 }))); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texto("−", { w: 64, h: 64, fs: 62, cor: "#10161a" }), depthTest: false, transparent: true })); s.scale.set(0.2, 0.2, 1); s.renderOrder = 8; g.add(s); return g; };

export class Bancada {
  constructor(el, { modo = "pilha", rotulo = "" } = {}){
    Object.assign(this, { el, modo, t: 0, vivo: true, visivel: true, gasto: 0, giroY: 0, grupo: null, E: null });
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; el.appendChild(r.domElement); r.domElement.setAttribute("role", "img"); this.dizer(rotulo);
    this.cena = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100); const a = new THREE.HemisphereLight(0xffffff, 0x24408a, 2.3), k = new THREE.DirectionalLight(0xffffff, 2.2); k.position.set(3, 6, 9); this.cena.add(a, k);
    const c = r.domElement; c.style.touchAction = "pan-y"; let x0 = null; c.onpointerdown = e => { x0 = e.clientX; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (x0 === null) return; this.giroY = Math.max(-0.7, Math.min(0.7, this.giroY + (e.clientX - x0) * 0.006)); x0 = e.clientX; this.desenhar(); }; c.onpointerup = c.onpointercancel = () => { x0 = null; };
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(el);
    this.io = new IntersectionObserver(e => { this.visivel = e[0].isIntersecting; if (this.visivel) this.andar(); }); this.io.observe(el);
    this.mov = () => this.andar(); document.addEventListener("nox:movimento", this.mov); document.addEventListener("visibilitychange", this.mov); this.medir();
  }
  dizer(t){ this.renderer.domElement.setAttribute("aria-label", t); }
  trocar(){ if (this.grupo) { this.cena.remove(this.grupo); limpar(this.grupo); } this.grupo = new THREE.Group(); this.cena.add(this.grupo); return this.grupo; }
  /* E: { esq, dir, ponte, fechado, P (de montarPilha ou null), volts: texto do mostrador } */
  pilha(E){
    const antes = this.E, g = this.trocar(), corre = !!(E.P && E.fechado && E.ponte), fio = mat(0x2b3140, { roughness: 0.35 }); if (!antes || antes.esq !== E.esq || antes.dir !== E.dir) this.gasto = 0; this.E = E; this.corre = corre;
    this.placas = {}; [["esq", -1], ["dir", 1]].forEach(([lado, s]) => { const m = E[lado], x = s * 1.7;
      g.add(malha(new THREE.CylinderGeometry(0.92, 0.92, 1.2, 44), liquido(SOL[m] || 0xd4ecff, SOL[m] ? 0.36 : 0.2), x, -0.98), malha(new THREE.CylinderGeometry(0.98, 0.98, 1.75, 44, 1, true), vidro(), x, -0.72), malha(new THREE.CylinderGeometry(0.98, 0.98, 0.06, 44), vidro(), x, -1.6), malha(new THREE.TorusGeometry(0.98, 0.028, 10, 56).rotateX(Math.PI / 2), mat(0xeaf6ff), x, 0.16));
      const p = malha(new THREE.BoxGeometry(0.5, 1.95, 0.12), mat(COR[m], { metalness: 0.55, roughness: 0.35 }), s * 2.05, -0.42); g.add(p); this.placas[lado] = { p, m };
      g.add(placa(m, s * 2.72, 0.62, 1.15), malha(new THREE.BoxGeometry(0.2, 0.16, 0.24), mat(0xe8130c), s * 2.05, 0.6));
      if (E.P) g.add(placa(E.revelar ? (E.P.anodo === m ? "ânodo" : "cátodo") : "", x, -1.95, 1, { w: 300, cor: E.P.anodo === m ? "#ffe100" : "#9fe0ff" })); });
    const F = [V(-2.05, 0.6), V(-2.05, 2.1), V(-0.3, 2.1)], G = [V(0.3, 2.1), V(2.05, 2.1), V(2.05, 0.6)]; g.add(tubo(F, 0.04, fio).g); 
    if (E.fechado) g.add(tubo(G, 0.04, fio).g); else { g.add(tubo([V(2.05, 0.6), V(2.05, 2.1), V(1.35, 2.1)], 0.04, fio).g, tubo([V(0.3, 2.1), V(0.72, 2.1), V(1.22, 2.5)], 0.04, fio).g); [[0.72, 2.1], [1.35, 2.1]].forEach(([x, y]) => g.add(malha(new THREE.SphereGeometry(0.09, 16, 12), mat(0xffd21c), x, y))); }
    this.caminho = tubo([V(-2.05, 0.6), V(-2.05, 2.1), V(2.05, 2.1), V(2.05, 0.6)], 0.01, fio).c;
    const luz = this.lampada = malha(new THREE.SphereGeometry(0.34, 28, 20), new THREE.MeshStandardMaterial({ color: corre ? 0xfff3a0 : 0xb9c6d8, emissive: corre ? 0xffc400 : 0, emissiveIntensity: 1, transparent: true, opacity: corre ? 0.95 : 0.5, roughness: 0.15 }), 0, 2.34); g.add(luz, malha(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 20), mat(0x8d99a1, { metalness: 0.6 }), 0, 2.06)); if (corre) { const pl = new THREE.PointLight(0xffd35c, 5, 6); pl.position.set(0, 2.4, 0.8); g.add(pl); }
    [[-1], [1]].forEach(([s]) => g.add(tubo([V(s * 2.05, 1.32), V(s * 0.6, 1.32)], 0.022, mat(0xe8130c)).g)); g.add(malha(new THREE.BoxGeometry(1.5, 0.72, 0.3), mat(0xffd21c, { roughness: 0.5 }), 0, 1.32)); const tela = malha(new THREE.PlaneGeometry(1.28, 0.5), new THREE.MeshBasicMaterial({ map: texto(E.volts, { w: 320, h: 125, fs: 78, cor: "#0a1a44", fundo: "#dff5d8" }), transparent: true }), 0, 1.32, 0.16); g.add(tela);
    if (E.ponte) { const m = new THREE.MeshStandardMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.6, roughness: 0.3, depthWrite: false }), Q = [V(-1.15, -1.05), V(-1.15, 0.62), V(1.15, 0.62), V(1.15, -1.05)], b = tubo(Q, 0.13, m); g.add(b.g); this.ponte = b.c; } else this.ponte = null;
    this.e = []; this.i = []; if (corre) { const inv = E.P.anodo === E.dir; for (let n = 0; n < 9; n++) { const o = eletron(); g.add(o); this.e.push({ o, f: n / 9, inv }); }
      const sa = inv ? 1 : -1, bola = c => malha(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.4 })); for (let n = 0; n < 5; n++) { const a = bola(IAO[E.P.anodo]), c = bola(IAO[E.P.catodo]); g.add(a, c); this.i.push({ o: a, s: sa, sai: true, f: n / 5, k: n }, { o: c, s: -sa, sai: false, f: n / 5 + 0.1, k: n }); }
      for (let n = 0; n < 3; n++) { const a = bola(0x7be0a0), b = bola(0xd79bff); g.add(a, b); this.i.push({ o: a, ponte: true, inv, f: n / 6 }, { o: b, ponte: true, inv: !inv, f: n / 6 }); } }
    this.andar(true);
  }
  /* E: { h2, o2 (mL), ligada } ; o tubo cheio tem 20 mL */
  agua(E){
    if (!this.grupo) { const g = this.trocar(), metal = mat(0x5a6270, { metalness: 0.6, roughness: 0.35 }), fio = mat(0x2b3140); this.gas = []; this.b = []; this.e = [];
      g.add(malha(new THREE.CylinderGeometry(1.85, 1.85, 1.15, 56), liquido(0xbfe4ff, 0.42), 0, -0.85), malha(new THREE.CylinderGeometry(1.95, 1.95, 1.6, 56, 1, true), vidro(), 0, -0.65), malha(new THREE.TorusGeometry(1.95, 0.03, 10, 70).rotateX(Math.PI / 2), mat(0xeaf6ff), 0, 0.16), malha(new THREE.CylinderGeometry(1.95, 1.95, 0.07, 56), vidro(), 0, -1.45));
      [[-0.8, "H₂"], [0.8, "O₂"]].forEach(([x, t]) => { g.add(malha(new THREE.CylinderGeometry(0.36, 0.36, 3, 36, 1, true), vidro(), x, 0.75), malha(new THREE.SphereGeometry(0.36, 32, 12, 0, 7, 0, Math.PI / 2), vidro(), x, 2.25), malha(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 14), metal, x, -0.95)); const agua = malha(new THREE.CylinderGeometry(0.33, 0.33, 1, 30), liquido(0x8fd0ff, 0.55), x); g.add(agua); this.gas.push({ agua, x }); for (let n = 1; n <= 4; n++) g.add(malha(new THREE.TorusGeometry(0.365, 0.012, 6, 36).rotateX(Math.PI / 2), mat(0xffffff), x, 2.25 - n * 0.6)); g.add(placa(t, x, 2.85, 1.15));
        for (let n = 0; n < (x < 0 ? 12 : 6); n++) { const o = malha(new THREE.SphereGeometry(0.05 + (n % 3) * 0.015, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); g.add(o); this.b.push({ o, x, f: n / (x < 0 ? 12 : 6), k: n }); }
        g.add(tubo([V(x, -1.45), V(x, -2.05), V(x * 0.8, -2.05)], 0.04, fio).g); });
      g.add(malha(new THREE.BoxGeometry(1.3, 0.62, 0.5), mat(0x3f86ff), 0, -2.2), placa("−", -0.42, -2.15, 0.9, { w: 96 }), placa("+", 0.42, -2.15, 0.9, { w: 96 }), placa("cátodo", -2.2, -1.85, 0.95, { w: 300, cor: "#9fe0ff" }), placa("ânodo", 2.2, -1.85, 0.95, { w: 300, cor: "#ffe100" }));
      for (let n = 0; n < 4; n++) { const o = eletron(); g.add(o); this.e.push({ o, f: (n % 2) / 2, lado: n < 2 ? -1 : 1 }); } }
    this.E = E; this.corre = E.ligada; const topo = 2.45, base = -1.35; this.gas.forEach((q, i) => { const h = (i ? E.o2 : E.h2) / 20 * 2.4, y = topo - 0.06 - h; q.agua.scale.y = y - base; q.agua.position.y = (y + base) / 2; q.nivel = y; }); this.andar(true);
  }
  medir(){ const w = this.el.clientWidth || 300, h = this.el.clientHeight || 260, [larg, alt, y] = this.modo === "pilha" ? [6.7, 5.4, 0.28] : [5.6, 6.1, 0.35], m = Math.tan(this.camera.fov * Math.PI / 360); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.dist = Math.max(alt / 2 / m, larg / 2 / m / this.camera.aspect) + 0.8; this.alto = y; this.camera.updateProjectionMatrix(); this.desenhar(); }
  andar(uma){ if (calmo() || !this.corre) { this.pose(0); this.desenhar(); if (calmo() || !this.corre) return; } if (this.raf || !this.vivo) return;
    let u = performance.now(); const p = n => { this.raf = 0; if (!this.vivo) return; if (calmo() || !this.corre) { this.pose(0); this.desenhar(); return; } if (!this.visivel || document.hidden) return; const dt = Math.min(0.05, (n - u) / 1000); u = n; this.t += dt; this.pose(dt); this.desenhar(); this.raf = requestAnimationFrame(p); }; this.raf = requestAnimationFrame(p); }
  pose(dt){
    const t = this.t; if (!this.E) return;
    if (this.modo === "pilha") {
      if (!this.placas) return; if (this.corre) this.gasto = calmo() ? 1 : Math.min(1, this.gasto + dt / 25);
      Object.values(this.placas).forEach(({ p, m }) => { p.scale.x = !this.E.P ? 1 : 1 + this.gasto * (m === this.E.P.anodo ? -0.55 : 0.5); p.scale.z = p.scale.x; });
      this.e.forEach(q => { const f = (q.f + t * 0.09) % 1; q.o.position.copy(this.caminho.getPointAt(dentro(q.inv ? 1 - f : f))); q.o.position.z = 0.06; });
      this.i.forEach(q => { const f = (q.f + t * 0.11) % 1; if (q.ponte) { const c = 0.5 + f * 0.5; q.o.position.copy(this.ponte.getPointAt(dentro(q.inv ? 1 - c : c))); q.o.position.z = 0.12; return; }
        const longe = q.sai ? f : 1 - f; q.o.position.set(q.s * (1.78 - longe * 0.75), -0.72 - (q.k % 5) * 0.17 + Math.sin(t + q.k) * 0.03, 0.12 + longe * 0.45); q.o.scale.setScalar(Math.max(0.01, Math.min(1, longe * 6))); });
    } else {
      this.b.forEach(q => { q.o.visible = this.corre; const g = this.gas[q.x < 0 ? 0 : 1], f = (q.f + t * 0.45) % 1; q.o.position.set(q.x + Math.sin(q.k * 2.3 + t * 2) * 0.13, -0.9 + f * (g.nivel + 0.9), 0.14); });
      this.e.forEach(q => { q.o.visible = this.corre; const f = (q.f + t * 0.4) % 1; q.o.position.set(q.lado * 0.8, q.lado < 0 ? -2.05 + f * 0.6 : -1.45 - f * 0.6, 0.08); });
    }
  }
  desenhar(){ if (!this.vivo || !this.dist) return; const a = this.giroY; this.camera.position.set(Math.sin(a) * this.dist, this.alto + 0.9, Math.cos(a) * this.dist); this.camera.lookAt(0, this.alto, 0); this.renderer.render(this.cena, this.camera); }
  destruir(){ this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("nox:movimento", this.mov); document.removeEventListener("visibilitychange", this.mov); limpar(this.cena); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}