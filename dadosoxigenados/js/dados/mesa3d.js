/* =========================================================
   OxigenoDados 3D · a mesa onde o dado rola (Three.js)
   A física é de verdade (gravidade, quiques, atrito, bordas da mesa), calculada inteira antes de aparecer.
   O resultado NÃO sai da física: ele já veio do sorteio (dado.js). Quando a simulação acaba, vemos que lado
   do cubo ficou para cima e giramos as faces do dado, antes de mostrar, para a face sorteada ser esse lado.
   Um só renderizador serve à mesa e às fotos dos cartões: o navegador limita quantos podem existir.
   ========================================================= */
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* faces na ordem de DADOS: frente, direita, trás, esquerda, cima, baixo → normal, "para cima" do texto e material da caixa */
const NORMAL = [V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0)];
const CIMA = [V(0, 1, 0), V(0, 1, 0), V(0, 1, 0), V(0, 1, 0), V(0, 0, -1), V(0, 0, 1)];
const MATERIAL = [4, 0, 5, 1, 2, 3];
const RAIO = 0.26, CANTO = 1 - RAIO;                      // o dado tem aresta 2 e cantos arredondados

function caixaRedonda(seg = 24) {
  const g = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg), p = g.attributes.position, nn = g.attributes.normal, v = V(0, 0, 0), c = V(0, 0, 0), lim = x => Math.max(-CANTO, Math.min(CANTO, x));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(lim(v.x), lim(v.y), lim(v.z)); v.sub(c).normalize();
    nn.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * RAIO, c.y + v.y * RAIO, c.z + v.z * RAIO);
  }
  return g;
}
function pinturaFace(face, D) {   // cada face pode ter cor própria (Dado 02 do Dados Pauling); D.tinta e D.fonte mudam a letra
  const cor = face.cor || D.cor, fam = D.fonte || "Archivo";
  const T = 512, c = document.createElement("canvas"); c.width = c.height = T; const x = c.getContext("2d"), esc = !!face.escolha;
  x.fillStyle = esc ? "#1b1b1b" : cor; x.fillRect(0, 0, T, T);
  x.strokeStyle = esc ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.6)"; x.lineWidth = 9; x.beginPath(); x.roundRect(62, 62, T - 124, T - 124, 52); x.stroke();
  if (D.desenhar) { D.desenhar(x, T, face); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; }   // face com desenho próprio (NitrogenoDados 3D)
  let t = face.r.length > 3 ? 120 : 230; const fonte = () => { x.font = `800 ${t}px ${fam}, system-ui, sans-serif`; }; fonte();
  while (x.measureText(face.r).width > T - 168 && t > 40) { t -= 4; fonte(); }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = esc ? "#fff" : D.tinta || "#111"; x.fillText(face.r, T / 2, T / 2 + t * 0.05);
  if (/^[pd69]$/.test(face.r)) x.fillRect(T / 2 - 62, T / 2 + t * 0.62, 124, 16);   // de cabeça para baixo, p vira d e 6 vira 9: o traço mostra o lado de baixo
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}
/* orientação que mostra a face k de frente para a câmera (olhando para −z), com o texto em pé */
function deFrente(k) {
  const n = NORMAL[k], u = CIMA[k], d = V(0, 0, 0).crossVectors(u, n);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, u, n)).invert();
}
const inclinar = (x, y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0, "XYZ"));

/* ---------- física: um cubo com oito cantos em forma de esfera ---------- */
const RITMO = 0.8;   // a rolagem passa um pouco mais devagar que a conta, para a turma acompanhar
const PASSO = 1 / 240, G = 34, INERCIA = 4 / 6;           // massa 1, aresta 2: m·a²/6, igual em todos os eixos
function lancar(lx, lz) {
  const al = (a, b) => a + Math.random() * (b - a), lado = Math.random() < 0.5 ? -1 : 1;
  const p = V(lado * lx * 0.75, al(5, 6.5), lz * 0.5), v = V(-lado * al(5, 8) * Math.min(1, lx / 3), al(-4, 0), al(-6, -2)), w = V(al(-13, -5), al(-6, 6), lado * al(5, 13));
  const q = new THREE.Quaternion(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  const planos = [[V(0, 1, 0), 0], [V(1, 0, 0), -lx], [V(-1, 0, 0), -lx], [V(0, 0, 1), -lz], [V(0, 0, -1), -lz]];
  const cantos = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) cantos.push(V(x, y, z).multiplyScalar(CANTO));
  const quadros = [], batidas = [], rc = V(0, 0, 0), b = V(0, 0, 0), u = V(0, 0, 0), t = V(0, 0, 0), dq = new THREE.Quaternion(); let quieto = 0, ultima = -1;
  const impulso = (dir, j) => { v.addScaledVector(dir, j); w.addScaledVector(t.crossVectors(b, dir), j / INERCIA); };
  const massa = dir => 1 / (1 + t.crossVectors(b, dir).lengthSq() / INERCIA);
  const tang = V(0, 0, 0);
  for (let i = 0; i < 240 * 5; i++) {
    v.y -= G * PASSO; let forte = 0;
    for (let volta = 0; volta < 4; volta++) for (const [n, d] of planos) for (const c of cantos) {
      rc.copy(c).applyQuaternion(q); const fundo = RAIO - (rc.dot(n) + p.dot(n) - d); if (fundo <= 0) continue;
      b.copy(rc).addScaledVector(n, -RAIO); u.crossVectors(w, b).add(v); const vn = u.dot(n);
      if (vn < 0) {
        const e = vn < -1.6 && volta === 0 ? 0.36 : 0, j = -(1 + e) * vn * massa(n); impulso(n, j); if (volta === 0) forte = Math.max(forte, -vn);
        u.crossVectors(w, b).add(v); tang.copy(u).addScaledVector(n, -u.dot(n)); const s = tang.length();
        if (s > 1e-4) { tang.divideScalar(s); impulso(tang, -Math.min(s * massa(tang), 0.42 * j)); }
      }
      if (volta === 3) p.addScaledVector(n, fundo * 0.25);
    }
    if (forte > 1.2 && i - ultima > 10) { batidas.push([i * PASSO * 1000, Math.min(1, forte / 12)]); ultima = i; }
    v.multiplyScalar(0.9995); w.multiplyScalar(0.998); p.addScaledVector(v, PASSO);
    const g = w.length(); if (g > 1e-6) q.premultiply(dq.setFromAxisAngle(t.copy(w).divideScalar(g), g * PASSO)).normalize();
    if (i % 4 === 0) quadros.push([p.clone(), q.clone()]);
    quieto = v.lengthSq() < 0.05 && w.lengthSq() < 0.08 ? quieto + 1 : 0; if (quieto > 24) break;
  }
  const alto = NORMAL.map(n => n.clone().applyQuaternion(q).y), j = alto.indexOf(Math.max(...alto));
  // endireita o último resto de inclinação, para o dado ficar bem deitado na mesa
  const reto = new THREE.Quaternion().setFromUnitVectors(NORMAL[j].clone().applyQuaternion(q), V(0, 1, 0)).multiply(q), pf = p.clone(); pf.y = 1;
  return { quadros, batidas, j, ok: quieto > 24 && alto[j] > 0.995, dur: quadros.length * 4 * PASSO * 1000, reto, pf };
}

/* ---------- o renderizador ---------- */
class Mesa {
  constructor(feltro) {   // feltro: três cores, do meio para a borda
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); // preserve: foto e gravação (cap2d.js)
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0, 0);
    r.domElement.addEventListener("webglcontextlost", () => { this.perdido = true; });
    this.cena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(34, 1, 0.1, 120); this.cena.add(this.cam);
    // sala de luzes para os reflexos do plástico
    const sala = new THREE.Scene(), painel = (cor, x, y, z, a, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(5), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sala.add(m); };
    sala.background = new THREE.Color(0x3a4a4a); painel(0xffffff, 0, 8, 2, 7, 4); painel(0xfff1d6, -8, 4, 4, 3, 5); painel(0xd6fff8, 8, 3, -3, 3, 5);
    const pm = new THREE.PMREMGenerator(r); this.cena.environment = pm.fromScene(sala, 0.03).texture; this.cena.environmentIntensity = 0.55; pm.dispose();
    const sol = this.sol = new THREE.DirectionalLight(0xfff4e2, 2); sol.position.set(-5, 13, 6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 6; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
    Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 }); this.cena.add(sol, new THREE.HemisphereLight(0xffffff, 0x0a3a34, 0.7));
    this.frente = new THREE.DirectionalLight(0xffffff, 0); this.frente.position.set(-1.5, 2, 9); this.cena.add(this.frente);   // só para as fotos dos cartões
    this.geo = caixaRedonda(); this.dado = new THREE.Mesh(this.geo, []); this.dado.castShadow = this.dado.receiveShadow = true; this.cena.add(this.dado);
    this.mesa = this.fazerMesa(feltro); this.cena.add(this.mesa); this.mats = new Map();
  }
  /* feltro verde-petróleo com fibras e um anel claro no meio */
  fazerMesa([meio, corpo, borda] = ["#1a8576", "#0f5c52", "#041f1c"]) {
    const T = 1024, c = document.createElement("canvas"); c.width = c.height = T; const x = c.getContext("2d"), g = x.createRadialGradient(T / 2, T / 2, 40, T / 2, T / 2, T / 2);
    g.addColorStop(0, meio); g.addColorStop(0.45, corpo); g.addColorStop(1, borda); x.fillStyle = g; x.fillRect(0, 0, T, T);
    for (let i = 0; i < 26000; i++) { x.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.06)"; x.fillRect(Math.random() * T, Math.random() * T, 1 + Math.random() * 2, 1); }
    x.strokeStyle = "rgba(233,196,106,.5)"; x.lineWidth = 3; x.beginPath(); x.arc(T / 2, T / 2, 172, 0, 7); x.stroke();
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95, envMapIntensity: 0.25 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
  }
  vestir(D) {
    if (!this.mats.has(D.id)) { const l = []; D.faces.forEach((f, i) => { l[MATERIAL[i]] = new THREE.MeshPhysicalMaterial({ map: pinturaFace(f, D), roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 }); }); this.mats.set(D.id, l); }
    this.dado.material = this.mats.get(D.id);
  }
  /* foto do dado parado, para o cartão: a face k de frente, inclinada para mostrar três lados */
  foto(D, k, tela, giro = 0, k2 = k, u = 0) {   // com k2 e u (0 a 1): a meio caminho entre duas faces
    if (this.perdido || this.aberta) return false;
    const L = Math.round((tela.clientWidth || 150) * Math.min(2, devicePixelRatio || 1)); if (tela.width !== L) tela.width = tela.height = L;
    this.vestir(D); this.mesa.visible = false; if (this.r.domElement.width !== L || this.r.domElement.height !== L) { this.r.setPixelRatio(1); this.r.setSize(L, L, false); } this.cam.aspect = 1; this.cam.position.set(0, 0, 6.7); this.cam.rotation.set(0, 0, 0); this.cam.updateProjectionMatrix();
    this.dado.position.set(0, 0, 0); this.dado.scale.setScalar(1); this.dado.quaternion.copy(inclinar(0.38, -0.5 + giro)).multiply(u ? deFrente(k).slerp(deFrente(k2), u) : deFrente(k));
    this.frente.intensity = 2.2; this.sol.intensity = 0.9; this.r.render(this.cena, this.cam); this.frente.intensity = 0; this.sol.intensity = 2; const x = tela.getContext("2d"); x.clearRect(0, 0, L, L); x.drawImage(this.r.domElement, 0, 0); return true;
  }
  abrir(caixa, D) {
    this.aberta = true; this.vestir(D); this.mesa.visible = true; this.caixa = caixa; const c = this.r.domElement; c.removeAttribute("style"); c.className = "dado-ov-3d"; c.setAttribute("aria-hidden", "true"); caixa.prepend(c);
    this.dado.visible = false; this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(caixa); this.medir();
  }
  medir() {
    const w = this.caixa.clientWidth || innerWidth, h = this.caixa.clientHeight || innerHeight, a = w / h; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(w, h, false);
    // a mesa cabe na tela: em pé (celular), as bordas ficam mais perto e a câmera, mais alta
    this.lx = Math.max(1.9, Math.min(4.6, 3.3 * a)); this.lz = 2.6; const alt = Math.max(13, 9.2 / Math.min(1, a) * 1.05);
    this.cam.aspect = a; this.cam.position.set(0, alt * 0.9, alt * 0.62); this.cam.lookAt(0, 0.4, 0); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); if (this.fim) this.fim(); this.r.render(this.cena, this.cam);
  }
  /* pose final: o dado na frente da câmera, com a face k virada para quem joga */
  destaque(k) {
    const f = V(0, 0, 0), a = this.cam.aspect; this.cam.getWorldDirection(f); const dist = 7.4 / Math.min(1, a * 1.15);
    return { p: this.cam.position.clone().addScaledVector(f, dist), q: this.cam.quaternion.clone().multiply(inclinar(0.3, -0.36)).multiply(deFrente(k)) };
  }
  mostrarParado(k) { this.dado.visible = true; this.fim = () => { const d = this.destaque(k); this.dado.position.copy(d.p); this.dado.quaternion.copy(d.q); }; this.fim(); this.r.render(this.cena, this.cam); }
  /* rola até a face k. Devolve uma promessa; cancelar() acaba na hora */
  rolar(k, aoBater = () => {}) {
    // de vários lances possíveis, fica o que rola por mais tempo
    let s = null; for (let i = 0, bons = 0; i < 60 && bons < 7; i++) { const l = lancar(this.lx, this.lz); if (!l.ok || l.dur > 3200) continue; bons++; if (!s || l.dur > s.dur) s = l; }
    if (!s) { this.mostrarParado(k); return Promise.resolve(); }   // quase nunca: sem lance limpo, mostra o resultado
    const troca = new THREE.Quaternion().setFromUnitVectors(NORMAL[k], NORMAL[s.j]), Q = s.quadros, som = [...s.batidas], qf = s.reto.clone().multiply(troca), qa = new THREE.Quaternion();
    const SUBIR = 750, PAUSA = 380; this.dado.visible = true; this.fim = null;
    return new Promise(res => {
      const t0 = performance.now(); let raf = 0, vivo = true;
      const acabar = () => { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); clearTimeout(guarda); this.cancelar = null; if (this.aberta) this.mostrarParado(k); res(); };
      const guarda = setTimeout(acabar, s.dur / RITMO + PAUSA + SUBIR + 1500);   // aba escondida: não fica preso
      const passo = () => {
        if (!vivo) return; const real = performance.now() - t0, t = Math.min(s.dur, real * RITMO) + Math.max(0, real - s.dur / RITMO), d = this.dado;
        while (som.length && som[0][0] <= t) aoBater(som.shift()[1]);
        if (t < s.dur) { const x = Math.min(Q.length - 1.001, t / (4 * PASSO * 1000)), i = Math.max(0, Math.floor(x)), f = x - i, B = Q[Math.min(i + 1, Q.length - 1)]; d.position.lerpVectors(Q[i][0], B[0], f); d.quaternion.copy(qa.slerpQuaternions(Q[i][1], B[1], f)).multiply(troca); }
        else { const u = Math.max(0, Math.min(1, (t - s.dur - PAUSA) / SUBIR)), e = u * u * (3 - 2 * u), D = this.destaque(k), ass = Math.min(1, (t - s.dur) / 120), base = qa.copy(Q[Q.length - 1][1]).multiply(troca).slerp(qf, ass);
          d.position.lerpVectors(Q[Q.length - 1][0], s.pf, ass).lerp(D.p, e); d.quaternion.slerpQuaternions(base, D.q, e); if (u >= 1) return acabar(); }
        this.r.render(this.cena, this.cam); raf = requestAnimationFrame(passo);
      };
      this.cancelar = acabar; passo();
    });
  }
  fechar() { this.aberta = false; if (this.cancelar) this.cancelar(); if (this.ro) this.ro.disconnect(); this.ro = this.fim = null; this.dado.visible = true; this.r.domElement.remove(); }
}

let unica = null;
/* a mesa, criada na primeira vez. Se o vídeo cair (contexto perdido), cria outra */
export function mesa(feltro) { if (!unica || unica.perdido) unica = new Mesa(feltro); return unica; }
export { lancar };
