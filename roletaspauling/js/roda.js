/* Roletas Pauling Digital · a roda na tela. O mesmo desenho (canvas) serve à roda 2D, à textura da roda 3D e à folha de impressão.
   A roda não sorteia: recebe o ângulo sorteado em roletas.js e para com ele embaixo da seta. */
import { semAnimar, tocar } from "./util.js";
import { GIRE } from "./roletas.js";
export const COR = { s: "#0094d4", p: "#e2322b", d: "#4ba635", f: "#f07c22", x: "#161616" };
const RAD = Math.PI / 180, FONTE = "900 %px Bitter, Rockwell, Georgia, serif";
let fonte = null;
const comFonte = () => fonte || (fonte = Promise.race([document.fonts ? document.fonts.load("900 40px Bitter") : 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {}));

export function pintar(c, l, tam, { eixo = true } = {}){
  c.width = c.height = tam; const x = c.getContext("2d"), R = tam / 2, r = R * 0.965, u = tam / 400; x.translate(R, R);
  const pizza = (a, b, cor) => { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, (a - 90) * RAD, (b - 90) * RAD); x.closePath(); x.fillStyle = cor; x.fill(); };
  for (const s of l) { const k = s.v === GIRE && s.cores === "x" ? "x" : s.cores, w = s.ang / k.length; [...k].forEach((t, i) => pizza(s.de + i * w, s.de + (i + 1) * w + (i < k.length - 1 ? 0.4 : 0), COR[t])); }
  x.strokeStyle = "#161616"; x.lineWidth = 4 * u; if (l.length > 1) for (const s of l) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(s.de * RAD) * r, -Math.cos(s.de * RAD) * r); x.stroke(); }
  x.lineWidth = 6 * u; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  const escrever = (t, tm, y, fam, borda = 0.16) => { x.font = (fam || FONTE).replace("%", tm); x.lineWidth = tm * borda; x.strokeStyle = "#161616"; x.strokeText(t, 0, y); x.fillStyle = "#fff"; x.fillText(t, 0, y); };
  for (const s of l) { x.save(); x.rotate((s.de + s.ate) / 2 * RAD);
    if (s.v === GIRE) { const e = s.ang < 30; if (e) { x.translate(0, -r * 0.62); x.rotate(-Math.PI / 2); escrever("GIRE NOVAMENTE", 14 * u, 0, "800 %px 'Atkinson Hyperlegible', Arial, sans-serif", 0.3); } else { const f = "800 %px 'Atkinson Hyperlegible', Arial, sans-serif"; escrever("GIRE", 20 * u, -r * 0.8, f); escrever("NOVAMENTE", 15.5 * u, -r * 0.68, f); } }
    else escrever(String(s.v), Math.min(76, Math.max(20, s.ang * 1.75)) * u, -r * (s.ang < 30 ? 0.8 : 0.69));
    x.restore();
    /* letra do subnível em cada faixa da roleta 01: a cor nunca informa sozinha */
    if (s.v !== GIRE && s.cores.length && typeof s.v === "number" && l.some(q => q.cores.length > 1)) { const w = s.ang / s.cores.length; [...s.cores].forEach((t, i) => { x.save(); x.rotate((s.de + (i + 0.5) * w) * RAD); escrever(t, 17 * u, -r * 0.93); x.restore(); }); }
  }
  if (eixo) { x.strokeStyle = "#fff"; x.lineWidth = 3.2 * u; x.fillStyle = "#161616"; x.beginPath(); x.arc(0, 0, 40 * u, 0, 7); x.fill(); x.stroke(); [0, 60, 120].forEach(g => { x.save(); x.rotate(g * RAD); x.beginPath(); x.ellipse(0, 0, 32 * u, 12 * u, 0, 0, 7); x.stroke(); x.fillStyle = "#fff"; x.beginPath(); x.arc(32 * u, 0, 4 * u, 0, 7); x.fill(); x.restore(); }); x.beginPath(); x.arc(0, 0, 7 * u, 0, 7); x.fill(); }
  x.setTransform(1, 0, 0, 1, 0, 0); return c;
}
export async function imagem(l, tam = 1400){ await comFonte(); return pintar(document.createElement("canvas"), l, tam).toDataURL("image/png"); }

let tres = null;
const tem3D = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };

export class Roda {
  constructor(el, l, { d3 = false, rotulo = "Roleta" } = {}){ Object.assign(this, { el, l, ang: 0, vivo: true, rotulo }); el.classList.add("roda"); el.setAttribute("role", "img"); el.setAttribute("aria-label", rotulo); this.pronta = this.montar(d3); }
  async montar(d3){
    if (d3 && tem3D()) try { const T = tres || (tres = await import("three")); await comFonte(); if (!this.vivo) return; this.montar3D(T); return; } catch (e) { console.warn("sem 3D:", e.message); this.T = null; }
    if (!this.vivo) return; this.el.innerHTML = `<canvas class="disco"></canvas><svg class="seta" viewBox="0 0 60 70" aria-hidden="true"><path d="M20 3h20v30h14L30 67 6 33h14Z" fill="#ffdd00" stroke="#161616" stroke-width="5" stroke-linejoin="round"/></svg>`; this.disco = this.el.firstChild; this.seta = this.el.lastChild; pintar(this.disco, this.l, 640); this.pose(); comFonte().then(() => this.vivo && this.disco && pintar(this.disco, this.l, 640));
  }
  montar3D(T){
    this.T = T; const r = this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); this.el.innerHTML = ""; this.el.appendChild(r.domElement); r.domElement.setAttribute("aria-hidden", "true");
    const C = this.cena = new T.Scene(), M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.4, ...o }), malha = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
    this.camera = new T.PerspectiveCamera(30, 1, 0.1, 50); this.camera.position.set(0.9, 0.35, 10.9); this.camera.lookAt(0, 0.03, 0);
    C.add(new T.HemisphereLight(0xffffff, 0x9a9a9a, 2.3)); const luz = new T.DirectionalLight(0xffffff, 1.7); luz.position.set(-3, 5, 8); C.add(luz);
    const cv = this.cv = document.createElement("canvas"); pintar(cv, this.l, 1024); const tx = this.tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const d = this.disco3 = new T.Group(); d.add(malha(new T.CylinderGeometry(2.06, 2.06, 0.34, 96).rotateX(Math.PI / 2), M(0x161616)), malha(new T.CircleGeometry(2.02, 96), new T.MeshStandardMaterial({ map: tx, roughness: 0.55 }), 0, 0, 0.176), malha(new T.CylinderGeometry(0.2, 0.26, 0.2, 32).rotateX(Math.PI / 2), M(0xf4f4f4, { metalness: 0.4, roughness: 0.25 }), 0, 0, 0.26));
    this.pinos = new T.Group(); d.add(this.pinos); C.add(d); this.porPinos();
    const f = new T.Shape(); [[-0.13, 0.62], [0.13, 0.62], [0.13, 0.18], [0.3, 0.18], [0, -0.34], [-0.3, 0.18], [-0.13, 0.18]].forEach(([x, y], i) => i ? f.lineTo(x, y) : f.moveTo(x, y)); f.closePath();
    const st = this.seta3 = new T.Group(), g = new T.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); st.add(new T.Mesh(g, M(0xffdd00)), new T.LineSegments(new T.EdgesGeometry(g, 40), new T.LineBasicMaterial({ color: 0x161616 }))); st.position.set(0, 2.14, 0.24); C.add(st);
    C.add(malha(new T.BoxGeometry(0.34, 4.9, 0.18), M(0x3a3a3a), 0, -0.22, -0.32), malha(new T.CylinderGeometry(1.15, 1.35, 0.18, 48), M(0x3a3a3a), 0, -2.68, -0.1));
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(this.el); this.medir();
  }
  porPinos(){ const T = this.T; this.pinos.children.forEach(p => { p.geometry.dispose(); p.material.dispose(); }); this.pinos.clear(); for (const s of this.l) { const p = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.2, 12).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })); p.position.set(Math.sin(s.de * RAD) * 1.96, Math.cos(s.de * RAD) * 1.96, 0.24); this.pinos.add(p); } }
  medir(){ const w = this.el.clientWidth || 300, h = this.el.clientHeight || w; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.position.z = w / h < 0.88 ? 10.9 * 0.88 / (w / h) : 10.9; this.camera.updateProjectionMatrix(); this.pose(); }
  trocar(l, rotulo){ this.l = l; this.ang = 0; if (rotulo) this.el.setAttribute("aria-label", rotulo); if (this.T) { pintar(this.cv, l, 1024); this.tx.needsUpdate = true; this.porPinos(); } else if (this.disco) pintar(this.disco, l, 640); this.pose(); }
  pose(bate = 0){ if (!this.vivo) return; if (this.T) { this.disco3.rotation.z = -this.ang * RAD; this.seta3.rotation.z = bate * 0.3; this.renderer.render(this.cena, this.camera); } else if (this.disco) { this.disco.style.transform = `rotate(${this.ang}deg)`; this.seta.style.transform = `translateX(-50%) rotate(${bate * 14}deg)`; } }
  /* leva o ângulo x (medido na roda, a partir do topo) até a seta */
  async girar(x, dur = 4600){
    await this.pronta; if (!this.vivo) return; const de = this.ang % 360, soma = ((-x - de) % 360 + 360) % 360 + 360 * 5; this.el.dataset.girando = "1";
    const fim = () => { this.ang = (de + soma) % 360; this.pose(); delete this.el.dataset.girando; };
    if (semAnimar()) { fim(); return; }
    await new Promise(ok => { let t0 = null, ult = null, bate = 0, feito = false; const acabar = () => { if (feito) return; feito = true; clearTimeout(rede); fim(); ok(); };
      const rede = setTimeout(acabar, dur + 1500); // aba escondida: o navegador para os quadros, e o resultado sai mesmo assim
      const p = t => { if (feito) return; if (!this.vivo || semAnimar()) return acabar(); t0 ??= t; const f = Math.min(1, (t - t0) / dur); this.ang = de + soma * (1 - Math.pow(1 - f, 3.3)); const cima = ((-this.ang) % 360 + 360) % 360, s = this.l.find(q => cima >= q.de && cima < q.ate); if (s && ult !== null && s.i !== ult) { bate = 1; tocar("tique"); } if (s) ult = s.i; bate = Math.max(0, bate - 0.12); this.pose(bate); f < 1 ? requestAnimationFrame(p) : acabar(); }; requestAnimationFrame(p); });
  }
  destruir(){ this.vivo = false; if (this.T) { this.ro.disconnect(); this.cena.traverse(o => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); }); this.renderer.dispose(); this.renderer.forceContextLoss(); } this.el.innerHTML = ""; }
}
