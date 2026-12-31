/* =========================================================
   LABQUIM · Realidade Aumentada (WebXR) e Realidade Virtual
   RA com rastreamento: WebXR immersive-ar + hit-test (Android/Chrome com ARCore).
     O material é colocado na mesa EM TAMANHO REAL (dá para ampliar/reduzir).
   RV, três modos (sempre identificados na tela):
     • Óculos VR Box / Cardboard: tela dividida (THREE.StereoCamera) + giroscópio.
     • Visor de RV (WebXR immersive-vr): Quest, Pico e outros.
     • Tela inteira, sem óculos.
   Na RV o estudante fica diante de uma bancada, com a parede do laboratório e a logo do GEPTEC ao fundo.
   Menu PELO OLHAR na frente da bancada: mira no centro da visão; segurar o olhar 1,2 s aciona o botão
   (trocar material ou categoria, girar, tamanho real, centralizar, sair), sem tirar o celular dos óculos.
   O botão da caixa (toque) / o gatilho do controle aciona na hora o botão mirado.
   ========================================================= */
import * as THREE from "three";
import { construir, medidaTxt } from "./modelos3d.js?v=20261231a";
import { luzes, sombra, semMovimento, placaLogo } from "./visor3d.js?v=20261231a";
import { barraCaptura } from "./captura.js?v=20261231a";

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nomeDe = id => (window.LABQUIM_ACERVO.find(m => m.id === id) || { nome: id }).nome;

export async function suportaXR(modo){
  if (!navigator.xr || !window.isSecureContext) return false;
  try { return await Promise.race([navigator.xr.isSessionSupported(modo), new Promise(r => setTimeout(() => r(false), 2500))]); }
  catch (e) { return false; }
}

/* ---------------- RA com rastreamento ---------------- */
export async function iniciarWebXR(id, aoSair){
  const ov = document.createElement("div");
  ov.className = "xr-ov";
  ov.innerHTML = `<p class="xr-status" role="status">Aponte a câmera para a mesa ou o chão e mova o aparelho devagar. Quando o anel aparecer, toque na tela para colocar: ${esc(nomeDe(id))}.</p>
    <div class="xr-bot">
      <button type="button" data-x="girarE" aria-label="Girar para a esquerda">⟲</button>
      <button type="button" data-x="girarD" aria-label="Girar para a direita">⟳</button>
      <button type="button" data-x="menor" aria-label="Diminuir">−</button>
      <button type="button" data-x="maior" aria-label="Aumentar">+</button>
      <button type="button" data-x="real">1:1</button>
      <button type="button" data-x="mover">Mover</button>
      <button type="button" data-x="sair" class="sair">Sair</button>
    </div>
    <p class="xr-selo" id="xrSelo">RA com rastreamento · ${esc(nomeDe(id))} · tamanho real</p>`;
  document.body.appendChild(ov);
  ov.addEventListener("beforexrselect", e => e.preventDefault());

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(devicePixelRatio); renderer.setSize(innerWidth, innerHeight);
  renderer.xr.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 40);
  luzes(cena, renderer);
  const suporte = new THREE.Group(); suporte.visible = false; cena.add(suporte);
  const obj = construir(id); if (obj.userData.pronto) await Promise.race([obj.userData.pronto, new Promise(r => setTimeout(r, 400))]); suporte.add(obj, sombra(Math.max(obj.userData.tamanho.x, obj.userData.tamanho.z) * 0.75 + 0.01));
  { // placa do GEPTEC em pé, atrás do material (acompanha giro e tamanho)
    const t = obj.userData.tamanho, w = THREE.MathUtils.clamp(t.x * 1.3, 0.16, 0.5), lg = placaLogo(w);
    lg.position.set(0, w * 0.235 + Math.min(0.02, t.y * 0.1), -(t.z / 2 + 0.06)); suporte.add(lg);
  }
  let escala = 1;
  const selo = () => { ov.querySelector("#xrSelo").textContent = `RA com rastreamento · ${nomeDe(id)} · ${Math.abs(escala - 1) < 0.01 ? "tamanho real" : (escala > 1 ? "ampliado " : "reduzido ") + escala.toFixed(1).replace(".", ",") + "×"}`; };
  const anelM = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.065, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0e9f8e }));
  anelM.matrixAutoUpdate = false; anelM.visible = false; cena.add(anelM);

  const sessao = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: ov } });
  renderer.xr.setReferenceSpaceType("local");
  await renderer.xr.setSession(sessao);
  const fonteHit = await sessao.requestHitTestSource({ space: await sessao.requestReferenceSpace("viewer") });
  let posicionar = true;
  const ctrl = renderer.xr.getController(0);
  ctrl.addEventListener("select", () => {
    if (!anelM.visible || !posicionar) return;
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    anelM.matrix.decompose(p, q, s);
    suporte.position.copy(p); suporte.visible = true; posicionar = false; anelM.visible = false;
    ov.querySelector(".xr-status").textContent = "Ande em volta. Use os botões para girar ou mudar o tamanho (1:1 volta ao tamanho real). “Mover” coloca em outro lugar.";
  });
  cena.add(ctrl);
  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-x]"); if (!b) return;
    const x = b.dataset.x;
    if (x === "girarE") suporte.rotation.y -= Math.PI / 12;
    if (x === "girarD") suporte.rotation.y += Math.PI / 12;
    if (x === "maior") escala = Math.min(10, escala * 1.25);
    if (x === "menor") escala = Math.max(0.05, escala / 1.25);
    if (x === "real") escala = 1;
    suporte.scale.setScalar(escala); selo();
    if (x === "mover") { posicionar = true; ov.querySelector(".xr-status").textContent = "Aponte para outro lugar e toque para colocar."; }
    if (x === "sair") sessao.end();
  });
  renderer.setAnimationLoop((t, frame) => {
    if (frame && posicionar) {
      const hits = frame.getHitTestResults(fonteHit);
      if (hits.length) { anelM.visible = true; anelM.matrix.fromArray(hits[0].getPose(renderer.xr.getReferenceSpace()).transform.matrix); }
      else anelM.visible = false;
    }
    renderer.render(cena, camera);
  });
  sessao.addEventListener("end", () => { renderer.setAnimationLoop(null); try { fonteHit.cancel(); } catch (e) {} renderer.dispose(); ov.remove(); aoSair && aoSair(); });
  return sessao;
}

/* ---------------- RV ---------------- */
function rotulo(texto, sub){
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256;
  const c = cv.getContext("2d");
  c.fillStyle = "rgba(20,33,61,.88)"; c.beginPath(); c.roundRect(8, 8, 1008, 240, 40); c.fill();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "800 84px 'Bricolage Grotesque',system-ui,sans-serif"; c.fillText(texto, 512, 118, 960);
  c.fillStyle = "#9ff0e4"; c.font = "600 50px 'Plus Jakarta Sans',system-ui,sans-serif"; c.fillText(sub, 512, 200, 960);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false }));
  sp.scale.set(0.4, 0.1, 1); sp.renderOrder = 10;
  return sp;
}
function bancada(){
  const g = new THREE.Group();
  const tampo = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.7), new THREE.MeshStandardMaterial({ color: 0x2c3646, roughness: 0.6 }));
  tampo.position.y = -0.02; g.add(tampo);
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.86, 0.66), new THREE.MeshStandardMaterial({ color: 0xe9e1cf, roughness: 0.8 }));
  corpo.position.y = -0.47; g.add(corpo);
  return g;
}
/* parede do laboratório com a logo do GEPTEC, atrás da bancada */
function parede(){
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshStandardMaterial({ color: 0xf3f6f8, roughness: 0.9 }));
  p.position.y = 0.6; g.add(p);
  const faixa = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.06), new THREE.MeshBasicMaterial({ color: 0x0e9f8e }));
  faixa.position.set(0, -0.35, 0.002); g.add(faixa);
  const logo = placaLogo(0.95); logo.position.set(0, 1.08, 0.01); g.add(logo);
  return g;
}

/* textura de canvas para os botões do menu */
function painelCanvas(w, h){
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { cv, g: cv.getContext("2d"), tex };
}
const FONTE = "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif";
const OLHAR_S = 1.2; // segundos mirando um botão para acioná-lo

export function iniciarRV(lista, idInicial, modo, aoSair){
  const estereo = modo === "caixa", xr = modo === "xr";
  const DOE = window.DeviceOrientationEvent;
  const pPerm = !xr && DOE && typeof DOE.requestPermission === "function" ? DOE.requestPermission().catch(() => "denied") : Promise.resolve("granted");
  const ACERVO = window.LABQUIM_ACERVO;
  const matDe = id => ACERVO.find(m => m.id === id) || { id, nome: id, categoria: "" };
  // na RV os materiais ficam agrupados por categoria (na ordem das categorias do acervo) e, dentro dela, por nome
  const ordemCat = Object.keys(window.LABQUIM_CATS || {});
  const pos = c => { const k = ordemCat.indexOf(c); return k < 0 ? 99 : k; };
  lista = [...lista].sort((x, y) => pos(matDe(x).categoria) - pos(matDe(y).categoria) || matDe(x).nome.localeCompare(matDe(y).nome, 'pt'));
  const cats = [...new Set(lista.map(id => matDe(id).categoria))];

  const ov = document.createElement("div");
  ov.className = "rv-ov" + (estereo ? " estereo" : "");
  ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Realidade Virtual");
  ov.innerHTML = `<button type="button" class="rv-sair" aria-label="Sair da Realidade Virtual">✕</button>
    ${estereo ? `<div class="rv-div" aria-hidden="true"></div>` : ""}
    <div class="rv-msg e" aria-live="polite"></div>${estereo ? `<div class="rv-msg d" aria-hidden="true"></div>` : ""}`;
  document.body.appendChild(ov);
  if (!xr) {
    const fs = ov.requestFullscreen || ov.webkitRequestFullscreen;
    if (fs) Promise.resolve(fs.call(ov)).then(() => estereo && screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {});
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !xr });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = "rv-canvas";
  ov.prepend(renderer.domElement);
  // foto e vídeo da RV (só administrador; no visor WebXR o navegador não deixa copiar a imagem)
  const cap = xr ? null : barraCaptura(ov, () => ({ canvas: renderer.domElement, ...(estereo ? {} : { renderer, camera, imersiva: true }), fundo: "#dfe9ef" }), () => `labquim-${lista[i]}-rv-${estereo ? "vrbox" : "tela"}`, { classe: "cap-rv" });

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xdfe9ef);
  luzes(cena, renderer);
  const piso = xr ? 0 : -1.5;
  const grade = new THREE.GridHelper(30, 30, 0x0e9f8e, 0xa9c4cf); grade.position.y = piso; cena.add(grade);
  // a bancada fica na frente do estudante; o material fica sobre ela; a parede com a logo, atrás
  const suporte = new THREE.Group(); cena.add(suporte);
  const alturaBancada = xr ? 0.9 : -0.35;
  suporte.position.set(0, alturaBancada, -0.75);
  const banc = bancada(); suporte.add(banc);
  const muro = parede(); muro.position.set(0, 0, -0.9); suporte.add(muro);
  const pivo = new THREE.Group(); suporte.add(pivo);

  const B = [];
  let saiu = false, i = Math.max(0, lista.indexOf(idInicial)), giro = !semMovimento(), rot = null, real = false;
  const camera = new THREE.PerspectiveCamera(estereo ? 80 : 65, 1, 0.02, 100);
  cena.add(camera);
  const stereo = new THREE.StereoCamera(); stereo.eyeSep = 0.064;
  const msgs = [...ov.querySelectorAll(".rv-msg")];
  let tMsg = 0;
  function aviso(t){ msgs.forEach(m => { m.textContent = t; m.classList.add("vis"); }); clearTimeout(tMsg); tMsg = setTimeout(() => msgs.forEach(m => m.classList.remove("vis")), 3200); }

  const montar = () => {
    pivo.clear(); if (rot) suporte.remove(rot);
    const id = lista[i], obj = construir(id); ajustar(id, obj);
    if (obj.userData.pronto) obj.userData.pronto.then(() => { if (lista[i] === id && obj.parent === pivo && !saiu) { pivo.clear(); if (rot) suporte.remove(rot); ajustar(id, obj); } });
  };
  const ajustar = (id, obj) => {
    const t = obj.userData.tamanho;
    // ajustado: cabe num espaço de ~35 cm (amplia o que é pequeno, reduz o que é grande) · real: 1:1
    const s = real ? 1 : THREE.MathUtils.clamp(0.35 / t.max, 0.15, 8);
    const tx = Math.abs(s - 1) < 0.05 ? "tamanho real" : (s > 1 ? `ampliado ${s.toFixed(1).replace(".", ",")}×` : `reduzido ${s.toFixed(2).replace(".", ",")}×`);
    obj.scale.setScalar(Math.abs(s - 1) < 0.05 ? 1 : s);
    pivo.add(obj, sombra(Math.max(t.x, t.z) * s * 0.75 + 0.02));
    rot = rotulo(matDe(id).nome, `${tx} · ${medidaTxt(obj)}`);
    rot.position.set(0, Math.min(t.y * s, 0.6) + 0.12, 0); suporte.add(rot);
    B.forEach(b => b.desenhar());
  };

  /* ---------- menu pelo olhar: painel na frente da bancada ---------- */
  const menu = new THREE.Group();
  menu.position.set(0, xr ? 0.15 : 0.02, 0.45); suporte.add(menu);
  const BW = 0.17, BH = 0.062, GX = 0.012, GY = 0.014, LARG = 3 * BW + 2 * GX;
  const fundoMenu = new THREE.Mesh(new THREE.PlaneGeometry(LARG + 0.04, 3 * BH + 2 * GY + 0.04), new THREE.MeshBasicMaterial({ color: 0x14213d, transparent: true, opacity: 0.85 }));
  fundoMenu.position.z = -0.003; menu.add(fundoMenu);
  function botao(x, lin, w, rotulo, valor, cor, acao){
    const p = painelCanvas(Math.round(400 * w / BW), 146);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, BH), new THREE.MeshBasicMaterial({ map: p.tex, transparent: true, toneMapped: false }));
    mesh.position.set(-LARG / 2 + x + w / 2, (BH + GY) - lin * (BH + GY), 0);
    menu.add(mesh);
    const b = { mesh, p, rotulo, valor, cor, acao: null, hover: false };
    b.texto = v => typeof v === "function" ? v() : v;
    b.desenhar = () => {
      const { g, cv } = p, W = cv.width, H = cv.height, val = b.texto(valor);
      g.clearRect(0, 0, W, H);
      g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 28);
      g.fillStyle = b.hover ? "#ffffff" : (acao ? cor : "#22345c"); g.fill();
      g.lineWidth = 7; g.strokeStyle = b.hover ? cor : "rgba(255,255,255,.6)"; g.stroke();
      g.fillStyle = b.hover ? "#14213D" : "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `800 ${val ? 42 : 48}px ${FONTE}`; g.fillText(b.texto(rotulo), W / 2, val ? H * 0.36 : H / 2, W - 30);
      if (val) { g.font = `700 32px ${FONTE}`; g.fillText(val, W / 2, H * 0.72, W - 30); }
      p.tex.needsUpdate = true;
    };
    if (acao) b.acao = () => { acao(); B.forEach(x => x.desenhar()); };
    mesh.userData.botao = b; B.push(b); b.desenhar();
    return b;
  }
  const irPara = n => { i = (n + lista.length) % lista.length; montar(); aviso(`${matDe(lista[i]).nome} · ${i + 1}/${lista.length}`); };
  const pularCat = d => {
    if (cats.length < 2) return irPara(i + d);
    const c = cats[(cats.indexOf(matDe(lista[i]).categoria) + d + cats.length) % cats.length];
    irPara(lista.findIndex(id => matDe(id).categoria === c));
  };
  const nomeCat = () => matDe(lista[i]).categoria;
  const P = BW + GX;
  botao(0, 0, BW, "◀ Anterior", "material", "#6C5CE7", () => irPara(i - 1));
  botao(P, 0, BW, () => matDe(lista[i]).nome, () => `${i + 1} de ${lista.length}`, "#14213D", null);
  botao(2 * P, 0, BW, "Próximo ▶", "material", "#6C5CE7", () => irPara(i + 1));
  botao(0, 1, BW, "◀ Categoria", "anterior", "#0E9F8E", () => pularCat(-1));
  botao(P, 1, BW, "Categoria", nomeCat, "#14213D", null);
  botao(2 * P, 1, BW, "Categoria ▶", "seguinte", "#0E9F8E", () => pularCat(1));
  const W4 = (LARG - 3 * GX) / 4;
  botao(0, 2, W4, "Girar", () => giro ? "sim" : "não", "#D98E04", () => { giro = !giro; });
  botao(W4 + GX, 2, W4, "Tamanho", () => real ? "real 1:1" : "ajustado", "#2F9BF0", () => { real = !real; montar(); });
  botao(2 * (W4 + GX), 2, W4, "🎯 Centrar", "", "#14A44D", () => { recentrar(); pivo.rotation.set(0, 0, 0); });
  botao(3 * (W4 + GX), 2, W4, "✕ Sair", "", "#E5484D", () => sair());
  // vira o painel para os olhos do estudante
  suporte.updateMatrixWorld(true); menu.lookAt(0, xr ? 1.6 : 0, 0);

  /* ---------- mira com anel de progresso ---------- */
  const mira = new THREE.Group();
  const matMira = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const ponto = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), matMira(0xffffff));
  const aro = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.075, 40), matMira(0x14213d)); aro.material.opacity = 0.6;
  const SEG = 40, prog = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.085, SEG, 1, Math.PI / 2, Math.PI * 2), matMira(0xFF8A00));
  const contorno = new THREE.Mesh(new THREE.CircleGeometry(0.042, 20), matMira(0x14213d));
  contorno.position.z = -0.001;
  [contorno, ponto, aro, prog].forEach(m => { m.renderOrder = 999; mira.add(m); });
  prog.geometry.setDrawRange(0, 0); cena.add(mira);
  const ray = new THREE.Raycaster(), camPos = new THREE.Vector3(), camDir = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const alvos = B.filter(b => b.acao).map(b => b.mesh);
  let mirado = null, tMira = 0, travado = null;
  function acionar(b){
    if (!b || !b.acao) return;
    b.acao(); travado = b; tMira = 0; prog.geometry.setDrawRange(0, 0);
    const v = b.texto(b.valor);
    if (!/Anterior|Próximo|Categoria/.test(b.texto(b.rotulo))) aviso(`${b.texto(b.rotulo)}${v ? ": " + v : ""}`);
  }
  function olhar(dt){
    const cam = xr ? renderer.xr.getCamera() : camera;
    cam.getWorldPosition(camPos); cam.getWorldDirection(camDir); cam.getWorldQuaternion(camQ);
    ray.set(camPos, camDir);
    const hit = ray.intersectObjects(alvos, false)[0];
    const b = hit ? hit.object.userData.botao : null;
    const dist = hit ? hit.distance - 0.004 : 1.2;
    mira.position.copy(camPos).addScaledVector(camDir, dist); mira.quaternion.copy(camQ); mira.scale.setScalar(dist * 0.12);
    if (b !== mirado) {
      if (mirado) { mirado.hover = false; mirado.desenhar(); mirado.mesh.scale.setScalar(1); }
      mirado = b; tMira = 0;
      if (b) { b.hover = true; b.desenhar(); b.mesh.scale.setScalar(1.06); }
      if (travado && travado !== b) travado = null;
    }
    if (b && b !== travado) {
      tMira += dt;
      const f = Math.min(1, tMira / OLHAR_S);
      prog.geometry.setDrawRange(0, Math.round(f * SEG) * 6);
      if (f >= 1) acionar(b);
    } else prog.geometry.setDrawRange(0, 0);
    ponto.material.color.set(b ? 0xFF8A00 : 0xffffff);
  }

  /* giroscópio → orientação da câmera */
  const zee = new THREE.Vector3(0, 0, 1), eul = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
  const qBruto = new THREE.Quaternion(), qCentro = new THREE.Quaternion();
  let ori = null, centrado = false;
  const aoGiro = e => { if (e.alpha === null && e.beta === null) return; ori = e; };
  const anguloTela = () => ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;
  const calcBruto = () => {
    const g = Math.PI / 180;
    eul.set((ori.beta || 0) * g, (ori.alpha || 0) * g, -(ori.gamma || 0) * g, "YXZ");
    qBruto.setFromEuler(eul); qBruto.multiply(q1); qBruto.multiply(q0.setFromAxisAngle(zee, -anguloTela()));
  };
  function recentrar(){
    if (!ori) { pivo.rotation.set(0, 0, 0); return; }
    calcBruto();
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(qBruto);
    qCentro.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(-f.x, -f.z));
    centrado = true;
  }
  if (!xr) pPerm.then(r => {
    if (r === "granted") window.addEventListener("deviceorientation", aoGiro);
    else aviso("Sem permissão para o movimento do aparelho: arraste para girar e toque nos botões.");
  });

  /* toques: aciona o botão mirado (ou o tocado, sem óculos) · fora do menu, 1 toque = próximo, 2 toques = centralizar */
  let tToque = 0, toques = 0, arrasto = null;
  const el = renderer.domElement;
  const botaoNoPonto = (x, y) => {
    if (estereo) return null;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
    const h = ray.intersectObjects(alvos, false)[0];
    return h ? h.object.userData.botao : null;
  };
  el.addEventListener("pointerdown", e => { arrasto = { x: e.clientX, y: e.clientY, ry: pivo.rotation.y, mov: false }; });
  el.addEventListener("pointermove", e => {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) arrasto.mov = true;
    if (arrasto.mov) pivo.rotation.y = arrasto.ry + dx * 0.01;
  });
  el.addEventListener("pointerup", e => {
    const mov = arrasto && arrasto.mov; arrasto = null;
    if (mov) return;
    const direto = botaoNoPonto(e.clientX, e.clientY);
    if (direto) return acionar(direto);
    if (mirado && mirado !== travado) return acionar(mirado);
    toques++; clearTimeout(tToque);
    tToque = setTimeout(() => { if (toques >= 2) { recentrar(); aviso("Bancada centralizada"); } else irPara(i + 1); toques = 0; }, 320);
  });
  const tecla = e => {
    if (e.key === "Escape") sair();
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (mirado) acionar(mirado); else irPara(i + 1); }
    else if (e.key === "ArrowRight") irPara(i + 1);
    else if (e.key === "ArrowLeft") irPara(i - 1);
    else if (e.key === "ArrowDown") pularCat(1);
    else if (e.key === "ArrowUp") pularCat(-1);
    else if (e.key === "r" || e.key === "R") recentrar();
    else if (e.key === "p" || e.key === "P") giro = !giro;
    else if (e.key === "t" || e.key === "T") { real = !real; montar(); }
    B.forEach(b => b.desenhar());
  };
  document.addEventListener("keydown", tecla);

  const redim = () => {
    const w = ov.clientWidth || innerWidth, h = ov.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = estereo ? (w / 2) / h : w / h; camera.updateProjectionMatrix();
    // celular em pé (tela inteira, sem óculos): abre o ângulo para 85° e recua a câmera até o menu (≈ 0,6 m de largura, a 0,3 m) caber na largura.
    // Deitado ou nos óculos, fica como antes (0).
    if (!estereo && !xr) { camera.fov = camera.aspect < 1 ? 85 : 65; camera.updateProjectionMatrix(); const meiaH = Math.tan(camera.fov * Math.PI / 360) * camera.aspect; camera.position.z = Math.max(0, 0.31 / meiaH - 0.30); }
  };
  window.addEventListener("resize", redim); redim();

  const relogio = new THREE.Clock();
  const quadro = () => {
    const dt = Math.min(0.1, relogio.getDelta());
    if (giro) pivo.rotation.y += 0.004;
    if (!xr) {
      if (ori) { calcBruto(); if (!centrado) recentrar(); camera.quaternion.copy(qCentro).multiply(qBruto); }
      else camera.rotation.set(-0.6, 0, 0); // sem giroscópio: olhando para baixo, para a bancada e o menu
    }
    camera.updateMatrixWorld();
    olhar(dt);
    if (xr) { renderer.render(cena, camera); return; }
    if (!estereo) { renderer.setScissorTest(false); renderer.render(cena, camera); return; }
    stereo.update(camera);
    const s = renderer.getSize(new THREE.Vector2()), w2 = s.x / 2;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w2, s.y); renderer.setViewport(0, 0, w2, s.y); renderer.render(cena, stereo.cameraL);
    renderer.setScissor(w2, 0, w2, s.y); renderer.setViewport(w2, 0, w2, s.y); renderer.render(cena, stereo.cameraR);
    renderer.setScissorTest(false);
  };

  let sessaoXR = null;
  if (xr) {
    renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType("local-floor");
    navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }).then(s => {
      sessaoXR = s; renderer.xr.setSession(s);
      s.addEventListener("end", () => sair());
      [0, 1].forEach(k => renderer.xr.getController(k).addEventListener("select", () => { if (mirado) acionar(mirado); else irPara(i + 1); }));
      cena.add(renderer.xr.getController(0), renderer.xr.getController(1));
      aviso("Olhe para o painel da bancada e mire um botão (ou aperte o gatilho).");
    }).catch(e => { alert("Não foi possível abrir a RV no visor: " + (e.message || e)); sair(); });
  }
  montar();
  renderer.setAnimationLoop(quadro);
  aviso(`${matDe(lista[i]).nome} · olhe para o painel da bancada e mire um botão`);

  const aoSairTela = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && estereo && !xr) sair(); };
  document.addEventListener("fullscreenchange", aoSairTela); document.addEventListener("webkitfullscreenchange", aoSairTela);
  ov.querySelector(".rv-sair").onclick = () => sair();

  function sair(){
    if (saiu) return; saiu = true;
    window.removeEventListener("deviceorientation", aoGiro); window.removeEventListener("resize", redim);
    document.removeEventListener("keydown", tecla);
    document.removeEventListener("fullscreenchange", aoSairTela); document.removeEventListener("webkitfullscreenchange", aoSairTela);
    if (sessaoXR) sessaoXR.end().catch(() => {});
    try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    if (cap) cap.remover();
    renderer.setAnimationLoop(null); B.forEach(b => b.p.tex.dispose()); renderer.dispose(); ov.remove();
    aoSair && aoSair(lista[i]);
  }
  return { sair };
}
