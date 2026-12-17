/* =========================================================
   GEPTEC Estúdio 3D · palco: câmera, luz de estúdio, sombra, fundo, bancada, foto e vídeo.
   ========================================================= */
import * as THREE from "three";
import { OrbitControls } from "../../vidrariasequipamentos/lib/three/addons/controls/OrbitControls.js";
import { M, std, caixa, tela2d, textura, sorteio, texGranulado, sombrear } from "../../vidrariasequipamentos/js/base3d.js?v=20261217d";
import { luzes, sombraReal, placaLogo, semMovimento } from "../../vidrariasequipamentos/js/visor3d.js?v=20261217d";
import { baixar, carimbo, formato, mp4Inteiro } from "../../captura.js?v=4";
export { baixar, carimbo, semMovimento };

export const AMBIENTE = { fundo: { tipo: "degrade", cor: "#ffffff", cor2: "#cfd9e2" }, piso: "nenhum", luz: { forca: 1, ang: -35 }, girar: false };
export const PISOS = { nenhum: "Sem bancada", branca: "Bancada branca", escura: "Bancada escura", madeira: "Madeira", granito: "Granito", azulejo: "Azulejo" };
const texAzulejo = () => { const c = tela2d(512, 512), g = c.getContext("2d"), r = sorteio(3); g.fillStyle = "#aeb9c0"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 238 + Math.round(r() * 12); g.fillStyle = `rgb(${v},${v + 2},${v + 3})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } return textura(c, 3); };
const matPiso = {
  branca: () => std({ color: 0xf1f3f4, roughness: 0.35 }), escura: () => std({ color: 0x2b323b, roughness: 0.4 }), madeira: () => { const m = M.madeira().clone(); m.map = m.map.clone(); m.map.repeat.set(2, 1); return m; },
  granito: () => std({ map: texGranulado("#6f7478", ["#3f4347", "#a9aeb2", "#54595d", "#8d9296"], 4, 5000), roughness: 0.22 }), azulejo: () => std({ map: texAzulejo(), roughness: 0.15 })
};
/* dimensões: sempre pares (exigência dos codificadores de vídeo) */
const par = n => Math.max(2, Math.round(n / 2) * 2);

export class Palco {
  constructor(el){
    this.el = el; this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.setClearColor(0, 0);
    this.renderer.domElement.style.cssText = "display:block;width:100%;height:100%;object-fit:contain;touch-action:none"; el.appendChild(this.renderer.domElement);
    this.cena = new THREE.Scene(); this.luz = luzes(this.cena, this.renderer); this.hemi = this.cena.children.find(o => o.isHemisphereLight);
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.005, 60); this.camera.position.set(0.4, 0.35, 0.6);
    this.controles = new OrbitControls(this.camera, this.renderer.domElement); this.controles.enableDamping = true; this.controles.autoRotateSpeed = 1.6; this.controles.target.set(0, 0.1, 0);
    this.conteudo = new THREE.Group(); this.entorno = new THREE.Group(); this.cena.add(this.conteudo, this.entorno);
    this.d = AMBIENTE; this.soTela = [];            // itens que aparecem na tela, mas não na foto (ex.: setas de mover)
    this.ro = new ResizeObserver(() => this.redimensionar()); this.ro.observe(el); this.redimensionar();
    this.quadro = () => { if (this.gravando?.volta) this.gravando.volta(); else this.controles.update(); this.renderer.render(this.cena, this.camera); this.aoQuadro && this.aoQuadro(); };
    this.renderer.setAnimationLoop(this.quadro);
  }
  redimensionar(){
    if (this.gravando) return;
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = 35; this.camera.updateProjectionMatrix();
  }
  caixa(){ const b = new THREE.Box3(); this.conteudo.children.forEach(o => o.visible && b.expandByObject(o)); return b.isEmpty() ? new THREE.Box3(new THREE.Vector3(-0.1, 0, -0.1), new THREE.Vector3(0.1, 0.2, 0.1)) : b; }
  /* fundo, bancada, luz e sombra conforme a cena e o tamanho do conteúdo */
  ambientar(d = this.d){
    this.d = d; const f = { ...AMBIENTE.fundo, ...d.fundo }, lz = { ...AMBIENTE.luz, ...d.luz }, b = this.caixa(), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.max(1, Math.max(t.x, t.z) / 0.55, t.y / 0.8);
    this.entorno.children.forEach(o => o.traverse(x => { x.geometry?.dispose(); })); this.entorno.clear();
    // o laboratório tem parede; os outros fundos são lisos
    let bg = null;
    if (f.tipo === "cor" || f.tipo === "lab") bg = new THREE.Color(f.tipo === "lab" ? "#e7eef2" : f.cor);
    if (f.tipo === "degrade") { const cv = tela2d(16, 512), g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, f.cor); gr.addColorStop(1, f.cor2); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); bg = textura(cv); }
    this.cena.background = bg;
    if (matPiso[d.piso]) { const e = 0.04 * k, p = caixa(1.6 * k, e, 0.85 * k, matPiso[d.piso](), c.x, -e, c.z, 0.004 * k); p.receiveShadow = true; this.entorno.add(p); }
    else { const s = new THREE.Mesh(new THREE.PlaneGeometry(12 * k, 12 * k), new THREE.ShadowMaterial({ opacity: 0.24 })); s.rotation.x = -Math.PI / 2; s.position.set(c.x, -0.0002 * k, c.z); s.receiveShadow = true; this.entorno.add(s); }
    if (f.tipo === "lab") {
      const z = c.z - 0.62 * k, p = new THREE.Mesh(new THREE.PlaneGeometry(7 * k, 3.4 * k), std({ color: 0xf2f5f7, roughness: 0.92 })); p.position.set(c.x, 0.7 * k, z); p.receiveShadow = true;
      const fx = new THREE.Mesh(new THREE.PlaneGeometry(7 * k, 0.035 * k), new THREE.MeshBasicMaterial({ color: 0x0e9f8e })); fx.position.set(c.x, 0.16 * k, z + 0.002); const lg = placaLogo(0.42 * k); lg.position.set(c.x - 0.42 * k, 0.5 * k, z + 0.004); this.entorno.add(p, fx, lg);
    }
    const a = lz.ang * Math.PI / 180, dir = new THREE.Vector3(Math.sin(a) * 0.95, 1.25, Math.cos(a) * 0.95);
    const ts = t.clone().multiplyScalar(1.15); sombraReal(this.renderer, this.luz, ts, c, dir); this.luz.intensity = 1.35 * lz.forca; this.hemi.intensity = 0.5 * lz.forca; this.cena.environmentIntensity = 0.62 * lz.forca;
    this.controles.autoRotate = !!d.girar && !semMovimento();
    sombrear(this.conteudo);
  }
  enquadrar(az = 0.5, el = 0.36){
    const b = this.caixa(), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), r = t.length() / 2, cam = this.camera;
    const dist = r / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * (cam.aspect < 1 ? 1 / cam.aspect : 1.04);
    this.controles.target.copy(c); cam.position.set(c.x + dist * Math.sin(az) * Math.cos(el), c.y + dist * Math.sin(el), c.z + dist * Math.cos(az) * Math.cos(el)); this.limites(dist); this.controles.update();
  }
  limites(dist){ this.camera.near = Math.max(0.001, dist / 200); this.camera.far = Math.max(30, dist * 30); this.camera.updateProjectionMatrix(); this.controles.minDistance = dist * 0.08; this.controles.maxDistance = dist * 8; }
  lerCamera(){ const r = v => v.toArray().map(x => +x.toFixed(4)); return { p: r(this.camera.position), a: r(this.controles.target) }; }
  porCamera(c){ if (!c?.p || !c?.a) return this.enquadrar(); this.camera.position.fromArray(c.p); this.controles.target.fromArray(c.a); this.limites(this.camera.position.distanceTo(this.controles.target)); this.controles.update(); }
  /* muda o tamanho da imagem mantendo tudo o que aparece na tela dentro do quadro */
  #medida(w, h){
    const a = this.el.clientWidth / Math.max(1, this.el.clientHeight), b = w / h; this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.camera.aspect = b;
    this.camera.fov = b < a ? 2 * Math.atan(Math.tan(35 * Math.PI / 360) * a / b) * 180 / Math.PI : 35; if (this.camera.fov > 70) this.camera.fov = 70; this.camera.updateProjectionMatrix();
  }
  #volta(){ this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.redimensionar(); }
  /* foto em PNG: { w, h, transp, marca } */
  async foto({ w = 0, h = 0, transp = false, marca = "", tipo = "image/png", qualidade } = {}){
    if (!w) { const k = Math.min(devicePixelRatio, 2); w = Math.round(this.el.clientWidth * k); h = Math.round(this.el.clientHeight * k); }
    const max = this.renderer.capabilities.maxTextureSize, f = Math.min(1, max / Math.max(w, h)); w = Math.round(w * f); h = Math.round(h * f);
    const bg = this.cena.background, vis = this.soTela.map(o => o.visible), piso = this.entorno.visible; this.soTela.forEach(o => { o.visible = false; });
    if (transp) { this.cena.background = null; this.entorno.visible = this.d.piso === "nenhum" && this.d.fundo?.tipo !== "lab"; }
    this.#medida(w, h); this.renderer.render(this.cena, this.camera);
    const cv = tela2d(w, h), c = cv.getContext("2d"); c.drawImage(this.renderer.domElement, 0, 0); if (marca) escreverMarca(c, marca);
    this.cena.background = bg; this.entorno.visible = piso; this.soTela.forEach((o, i) => { o.visible = vis[i]; }); this.#volta();
    return new Promise((ok, falha) => cv.toBlob(b => b ? ok(b) : falha(new Error("O aparelho não conseguiu gerar a imagem. Escolha um tamanho menor.")), tipo, qualidade));
  }
  /* vídeo: { w, h, volta (segundos de uma volta completa, ou 0 = livre), voz, marca, aoTempo } → { parar, fim: Promise<{blob, ext}> } */
  async gravar({ w = 1920, h = 1080, volta = 0, voz = false, marca = "", aoTempo } = {}){
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error("Este navegador não grava vídeo. Use o gravador de tela do aparelho.");
    const mic = voz ? await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => { throw new Error("Sem acesso ao microfone. Permita o microfone ou desmarque a narração."); }) : null;
    w = par(w); h = par(h); const vis = this.soTela.map(o => o.visible); this.soTela.forEach(o => { o.visible = false; });
    const g = this.gravando = {}, cv = tela2d(w, h), c = cv.getContext("2d"), antes = this.aoQuadro, t0 = performance.now(), girava = this.controles.autoRotate; this.#medida(w, h);
    const alvo = this.controles.target.clone(), ini = this.camera.position.clone().sub(alvo), eixo = new THREE.Vector3(0, 1, 0);
    if (volta) { this.controles.enabled = false; g.volta = () => { const k = Math.min(1, (performance.now() - t0) / 1000 / volta); this.camera.position.copy(ini).applyAxisAngle(eixo, k * Math.PI * 2).add(alvo); this.camera.lookAt(alvo); if (k >= 1) g.parar(); }; }
    this.aoQuadro = () => { antes && antes(); if (!this.cena.background) { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); } c.drawImage(this.renderer.domElement, 0, 0, w, h); if (marca) escreverMarca(c, marca); aoTempo && aoTempo((performance.now() - t0) / 1000); if (performance.now() - t0 > 180000) g.parar(); };
    this.quadro();
    const st = cv.captureStream(30); mic && mic.getAudioTracks().forEach(t => st.addTrack(t));
    const tipo = formato(!!mic), rec = new MediaRecorder(st, { ...(tipo ? { mimeType: tipo } : {}), videoBitsPerSecond: w * h > 1.5e6 ? 12e6 : 7e6 }), ped = [];
    rec.ondataavailable = e => e.data.size && ped.push(e.data);
    g.fim = new Promise(ok => { rec.onstop = async () => { const interrompida = !!this.gravando, s = Math.round((performance.now() - t0) / 1000); g.parar(); const t = (rec.mimeType || tipo || "video/webm").split(";")[0]; st.getTracks().forEach(x => x.stop()); ok({ blob: await mp4Inteiro(new Blob(ped, { type: t })), ext: t.includes("mp4") ? "mp4" : "webm", interrompida, s }); }; });
    g.parar = () => { if (!this.gravando) return; this.gravando = null; this.aoQuadro = antes; this.controles.enabled = true; this.controles.autoRotate = girava; this.soTela.forEach((o, i) => { o.visible = vis[i]; }); if (volta) { this.camera.position.copy(ini).add(alvo); this.controles.update(); } this.#volta(); if (rec.state !== "inactive") rec.stop(); };
    rec.start(1000); return { parar: g.parar, fim: g.fim };
  }
  destruir(){ this.gravando?.parar?.(); this.renderer.setAnimationLoop(null); this.ro.disconnect(); this.controles.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}
function escreverMarca(c, txt){
  const W = c.canvas.width, H = c.canvas.height, t = Math.max(12, Math.round(Math.min(W, H) / 30)); c.font = `800 ${t}px 'Plus Jakarta Sans','Segoe UI',sans-serif`; c.textAlign = "right"; c.textBaseline = "bottom"; c.lineWidth = Math.max(2, t / 6); c.strokeStyle = "rgba(255,255,255,.75)"; c.fillStyle = "#14213d"; c.strokeText(txt, W - t, H - t * 0.8); c.fillText(txt, W - t, H - t * 0.8);
}
