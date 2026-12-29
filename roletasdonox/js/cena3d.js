/* Roletas do NOX · cena 3D: a roda (com a face desenhada em roletas.js), a seta que bate nos pinos e Reducery, o mago da química.
   A roda não sorteia nada: recebe a divisão já sorteada e para nela. */
import * as THREE from "three";
import { roletaSVG } from "./nox/roletas.js";
import { calmo } from "./festa.js";

export const mat = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.05, ...x }), bola = (r, m, s = 26) => new THREE.Mesh(new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), m);
export const malha = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
export function limpar(o){ o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) [].concat(x.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); }
function etiqueta(t, cor, fs = 88){ const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.font = `900 ${fs}px Arial,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = cor; x.fillText(t, 64, 70); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m; }

/* Reducery: túnica azul com barra amarela, barba branca, óculos de proteção, chapéu roxo com e⁻ e um cajado com um átomo na ponta */
export function criarReducery(){
  const g = new THREE.Group(), corpo = new THREE.Group(), azul = mat(0x0062b8), claro = mat(0x0099f0), roxo = mat(0x5f00a5), amarelo = mat(0xffd21c, { roughness: 0.3 }), pele = mat(0xd9a07a), branco = mat(0xf7f9ff, { roughness: 0.7 }), preto = mat(0x10161a, { roughness: 0.2 }), madeira = mat(0x7a4a22);
  corpo.add(malha(new THREE.CylinderGeometry(0.42, 1.02, 1.75, 32), azul, 0, -0.62), malha(new THREE.TorusGeometry(1.0, 0.08, 10, 44).rotateX(Math.PI / 2), amarelo, 0, -1.46), malha(new THREE.TorusGeometry(0.6, 0.06, 10, 36).rotateX(Math.PI / 2), amarelo, 0, -0.42));
  corpo.add(malha(new THREE.SphereGeometry(0.6, 30, 22), pele, 0, 0.62)); // cabeça
  const barba = malha(new THREE.ConeGeometry(0.5, 1.15, 26), branco, 0, -0.08, 0.3); barba.rotation.x = Math.PI + 0.16; barba.scale.z = 0.55; corpo.add(barba);
  [[-0.34, 0.33, 0.36, 0.23], [0.34, 0.33, 0.36, 0.23], [0, 0.25, 0.45, 0.24]].forEach(([x, y, z, r]) => { const b = bola(r, branco, 18); b.position.set(x, y, z); corpo.add(b); });
  const bigode = [-1, 1].map(s => { const b = bola(0.15, branco, 16); b.scale.set(1.5, 0.62, 0.8); b.position.set(0.17 * s, 0.46, 0.57); b.rotation.z = -0.3 * s; corpo.add(b); return b; });
  const nariz = bola(0.11, mat(0xc98760), 16); nariz.position.set(0, 0.58, 0.64); corpo.add(nariz);
  const boca = malha(new THREE.TorusGeometry(0.1, 0.03, 8, 20, Math.PI), preto, 0, 0.36, 0.67); boca.rotation.z = Math.PI; corpo.add(boca);
  const olhos = [-1, 1].map(s => { const o = new THREE.Group(), b = bola(0.13, mat(0xffffff, { roughness: 0.2 }), 18), p = bola(0.07, preto, 14); p.position.z = 0.085; o.add(b, p); o.position.set(0.21 * s, 0.76, 0.48); corpo.add(o); corpo.add(malha(new THREE.TorusGeometry(0.19, 0.035, 10, 30), amarelo, 0.21 * s, 0.76, 0.58)); const sb = bola(0.12, branco, 14); sb.scale.set(1.4, 0.4, 0.6); sb.position.set(0.22 * s, 0.99, 0.5); sb.rotation.z = -0.18 * s; corpo.add(sb); return o; });
  const chapeu = new THREE.Group(); chapeu.add(malha(new THREE.CylinderGeometry(0.98, 1.02, 0.08, 40), roxo), malha(new THREE.ConeGeometry(0.6, 1.35, 32), roxo, 0, 0.7), malha(new THREE.CylinderGeometry(0.565, 0.6, 0.16, 32), amarelo, 0, 0.11));
  const sel = malha(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: etiqueta("e⁻", "#ffe100"), transparent: true }), 0, 0.5, 0.42); sel.rotation.x = -0.42; chapeu.add(sel); chapeu.position.set(0, 1.12, -0.02); chapeu.rotation.x = -0.1; corpo.add(chapeu);
  const braco = s => { const j = new THREE.Group(), m = malha(new THREE.CylinderGeometry(0.13, 0.27, 0.78, 18), claro, 0, -0.36), mao = bola(0.15, pele, 18); mao.position.y = -0.8; j.add(m, malha(new THREE.TorusGeometry(0.25, 0.045, 8, 26).rotateX(Math.PI / 2), amarelo, 0, -0.72), mao); j.position.set(0.44 * s, 0.05, 0.05); corpo.add(j); return j; };
  const bE = braco(-1), bD = braco(1), cajado = new THREE.Group(), atomo = new THREE.Group(); cajado.add(malha(new THREE.CylinderGeometry(0.05, 0.06, 2.5, 12), madeira, 0, 0.1));
  [0, 1, 2].forEach(k => { const o = malha(new THREE.TorusGeometry(0.32, 0.018, 8, 40), claro); o.rotation.set(1.2, k * Math.PI / 3, k * Math.PI / 3); atomo.add(o); const e = bola(0.055, amarelo, 12); e.userData.k = k; atomo.add(e); }); atomo.add(bola(0.13, new THREE.MeshStandardMaterial({ color: 0xff4a3d, emissive: 0x8a1208, roughness: 0.3 }), 18)); atomo.position.y = 1.62; cajado.add(atomo); cajado.position.set(0, -0.8, 0.12); bD.add(cajado);
  g.add(corpo); return { g, corpo, olhos, boca, bE, bD, cajado, atomo };
}

export function criarRoda(R){
  const g = new THREE.Group(), disco = new THREE.Group(), N = R.setores.length, dourado = mat(0xffd21c, { metalness: 0.55, roughness: 0.28 }), azul = mat(0x0b2a66);
  const face = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }); disco.add(malha(new THREE.CylinderGeometry(2.05, 2.05, 0.26, 72).rotateX(Math.PI / 2), mat(0x123a8c)), malha(new THREE.CircleGeometry(2.0, 90), face, 0, 0, 0.135), malha(new THREE.TorusGeometry(2.06, 0.1, 16, 90), dourado, 0, 0, 0.06));
  for (let i = 0; i < N; i++) { const a = (i + 0.5) * 2 * Math.PI / N, p = malha(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 12).rotateX(Math.PI / 2), mat(0xffffff, { roughness: 0.2 }), Math.sin(a) * 1.96, Math.cos(a) * 1.96, 0.22); disco.add(p); }
  disco.add(malha(new THREE.CylinderGeometry(0.24, 0.3, 0.2, 32).rotateX(Math.PI / 2), dourado, 0, 0, 0.22)); g.add(disco);
  const seta = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-0.24, 0.3); s.quadraticCurveTo(0, 0.5, 0.24, 0.3); s.lineTo(0, -0.42); s.closePath(); seta.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), mat(0xe8130c, { roughness: 0.3 }))); seta.position.set(0, 2.2, 0.26); g.add(seta);
  g.add(malha(new THREE.BoxGeometry(0.34, 3.1, 0.2), azul, 0, -1.55, -0.28), malha(new THREE.BoxGeometry(0.3, 0.55, 0.5), azul, 0, 2.3, -0.05), malha(new THREE.BoxGeometry(0.2, 2.6, 0.14), azul, 0, 1.1, -0.3), malha(new THREE.CylinderGeometry(1.35, 1.55, 0.2, 48), azul, 0, -2.75, -0.1), malha(new THREE.TorusGeometry(1.4, 0.05, 10, 60).rotateX(Math.PI / 2), dourado, 0, -2.64, -0.1));
  return { g, disco, seta, face };
}
/* a face da roda: o mesmo SVG da versão 2D vira textura */
function pintar(roda, R, pronto){
  const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d"); x.drawImage(im, 0, 0, 1024, 1024); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (roda.face.map) roda.face.map.dispose(); roda.face.map = t; roda.face.needsUpdate = true; pronto(); };
  im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(roletaSVG(R, { eixo: false, attrs: 'width="1024" height="1024"' }).replace("-206 -206 412 412", "-200 -200 400 400"));
}

export class Cena {
  /* quem: "mago", "roda" ou "tudo" (página inicial: mago ao lado da roda, que gira devagar) */
  constructor(el, { quem = "mago", R = null, rotulo = "" } = {}){
    Object.assign(this, { el, quem, t: 0, acao: null, vivo: true, visivel: true, ang: 0, giro: null, bate: 0 });
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; el.appendChild(r.domElement); r.domElement.setAttribute("role", "img"); r.domElement.setAttribute("aria-label", rotulo);
    this.cena = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const a = new THREE.HemisphereLight(0xffffff, 0x24408a, 2.1), k = new THREE.DirectionalLight(0xffffff, 2.1), b = new THREE.DirectionalLight(0x5cc8ff, 1.8); k.position.set(3, 5, 9); b.position.set(-6, 3, -4); this.cena.add(a, k, b);
    if (quem !== "roda") { this.mago = criarReducery(); this.cena.add(this.mago.g); if (quem === "tudo") { this.mago.g.position.set(-2.55, -0.9, 0.9); this.mago.g.rotation.y = 0.3; } }
    if (quem !== "mago") { this.R = R; this.roda = criarRoda(R); this.cena.add(this.roda.g); this.roda.g.rotation.set(-0.06, quem === "tudo" ? -0.32 : -0.2, 0); if (quem === "tudo") this.roda.g.position.x = 1.15; pintar(this.roda, R, () => this.desenhar()); }
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(el); this.medir();
    this.io = new IntersectionObserver(e => { this.visivel = e[0].isIntersecting; if (this.visivel) this.andar(); }); this.io.observe(el);
    this.mov = () => this.andar(); document.addEventListener("nox:movimento", this.mov); document.addEventListener("visibilitychange", this.mov); this.andar();
  }
  medir(){ const w = this.el.clientWidth || 300, h = this.el.clientHeight || 260, [larg, alt, y] = { mago: [3.6, 4.7, 0.42], roda: [4.9, 5.75, -0.12], tudo: [7.9, 5.9, -0.12] }[this.quem], m = Math.tan(this.camera.fov * Math.PI / 360); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.position.set(0, y + 0.3, Math.max(alt / 2 / m, larg / 2 / m / this.camera.aspect) + 0.6); this.camera.lookAt(0, y, 0); this.camera.updateProjectionMatrix(); this.desenhar(); }
  /* leva a divisão i até a seta. ang em graus, no sentido horário. Devolve uma promessa. */
  girar(i, aoTique = () => {}){
    const N = this.R.setores.length, a = 360 / N, alvo = ((-i * a + (Math.random() - 0.5) * a * 0.62) % 360 + 360) % 360, atual = (this.ang % 360 + 360) % 360, falta = (alvo - atual + 360) % 360;
    if (calmo()) { this.ang += falta; this.pose(0); this.desenhar(); return Promise.resolve(); }
    if (this.giro) this.giro.fim(); return new Promise(fim => { this.giro = { de: this.ang, soma: falta + 360 * 6, t: 0, dur: 5.2, fim, aoTique, ult: null }; this.andar(); });
  }
  reagir(tipo){ if (!this.mago) return; this.boca(tipo === "errada"); if (calmo()) this.desenhar(); else { this.acao = { tipo, t: 0 }; this.andar(); } }
  boca(triste){ this.mago.boca.rotation.z = triste ? 0 : Math.PI; }
  andar(){ if (this.raf || !this.vivo) return; if (calmo()) { if (this.giro) { this.ang = this.giro.de + this.giro.soma; const f = this.giro.fim; this.giro = null; f(); } this.pose(0); this.desenhar(); return; }
    let u = performance.now(); const p = n => { this.raf = 0; if (!this.vivo) return; if (calmo()) return this.andar(); if ((!this.visivel || document.hidden) && !this.giro) return; const dt = Math.min(this.giro ? 0.25 : 0.05, (n - u) / 1000); u = n; this.t += dt; this.pose(dt); this.desenhar(); this.raf = requestAnimationFrame(p); }; this.raf = requestAnimationFrame(p); }
  pose(dt){
    if (this.roda) { const G = this.giro;
      if (G) { G.t += dt; const f = Math.min(1, G.t / G.dur), s = 1 - Math.pow(1 - f, 3.4); this.ang = G.de + G.soma * s; const a = 360 / this.R.setores.length, q = Math.floor((this.ang + a / 2) / a); if (G.ult !== null && q !== G.ult) { this.bate = 1; G.aoTique(); } G.ult = q; if (f >= 1) { this.giro = null; G.fim(); } }
      else if (this.quem === "tudo" && dt) this.ang += dt * 16;
      this.bate = Math.max(0, this.bate - dt * 9); this.roda.disco.rotation.z = -this.ang * Math.PI / 180; this.roda.seta.rotation.z = this.bate * 0.34; }
    if (!this.mago) return;
    const M = this.mago, t = this.t, c = M.corpo; let y = Math.sin(t * 1.6) * 0.04, ry = Math.sin(t * 0.6) * 0.16, rz = 0, bE = -0.55 + Math.sin(t * 1.6) * 0.07, bD = 0.55 - Math.sin(t * 1.6) * 0.05;
    if (!this.acao && t % 8 < 1.8 && dt) bE = -2.4 + Math.sin(t * 9) * 0.3; // de tempos em tempos, acena
    if (this.acao) { const A = this.acao; A.t += dt; const f = A.t;
      if (A.tipo === "certa") { y += Math.abs(Math.sin(f * 6)) * 0.45 * Math.max(0, 1 - f / 1.6); bE = -2.5; bD = 1.1; ry = f < 0.8 ? f / 0.8 * Math.PI * 2 : 0; if (f > 1.7) this.acao = null; }
      else if (A.tipo === "errada") { rz = Math.sin(f * 5) * 0.09 * Math.max(0, 1 - f / 1.8); bE = -1.2; if (f > 2) { this.acao = null; this.boca(false); } }
      else { bE = -2.4 + Math.sin(f * 11) * 0.35; if (f > 1.6) this.acao = null; } }
    c.position.y = y; c.rotation.set(0, ry, rz); M.bE.rotation.z = bE; M.bD.rotation.z = bD; M.cajado.rotation.z = -bD; const pis = t % 4.3 < 0.13 && dt ? 0.1 : 1; M.olhos.forEach(o => { o.scale.y = pis; });
    M.atomo.children.forEach(o => { if (o.userData.k !== undefined) { const w = t * 2.4 + o.userData.k * 2.1; o.position.set(Math.cos(w) * 0.32, Math.sin(w) * 0.2, Math.sin(w + o.userData.k) * 0.24); } });
  }
  desenhar(){ if (this.vivo) this.renderer.render(this.cena, this.camera); }
  destruir(){ this.vivo = false; cancelAnimationFrame(this.raf); if (this.giro) this.giro.fim(); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("nox:movimento", this.mov); document.removeEventListener("visibilitychange", this.mov); limpar(this.cena); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}
