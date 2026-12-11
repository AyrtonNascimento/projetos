/* =========================================================
   LABQUIM · Realidade Aumentada (WebXR) e Realidade Virtual
   RA com rastreamento: WebXR immersive-ar + hit-test (Android/Chrome com ARCore).
     O material é colocado na mesa EM TAMANHO REAL (dá para ampliar/reduzir).
   RV, três modos (sempre identificados na tela):
     • Óculos VR Box / Cardboard: tela dividida (THREE.StereoCamera) + giroscópio.
     • Visor de RV (WebXR immersive-vr): Quest, Pico e outros.
     • Tela inteira, sem óculos.
   Na RV o estudante fica diante de uma bancada; 1 toque passa para o próximo material,
   2 toques rápidos recentralizam. Mesma técnica do GeoMol Quest.
   ========================================================= */
import * as THREE from "three";
import { construir, medidaTxt } from "./modelos3d.js?v=20261211";
import { luzes, sombra, semMovimento } from "./visor3d.js?v=20261211";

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
  const obj = construir(id); suporte.add(obj, sombra(Math.max(obj.userData.tamanho.x, obj.userData.tamanho.z) * 0.75 + 0.01));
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

export function iniciarRV(lista, idInicial, modo, aoSair){
  const estereo = modo === "caixa", xr = modo === "xr";
  const DOE = window.DeviceOrientationEvent;
  const pPerm = !xr && DOE && typeof DOE.requestPermission === "function" ? DOE.requestPermission().catch(() => "denied") : Promise.resolve("granted");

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

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "rv-canvas";
  ov.prepend(renderer.domElement);

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xdfe9ef);
  luzes(cena, renderer);
  const piso = xr ? 0 : -1.5;
  const grade = new THREE.GridHelper(30, 30, 0x0e9f8e, 0xa9c4cf); grade.position.y = piso; cena.add(grade);
  // a bancada fica na frente do estudante; o material fica sobre ela
  const suporte = new THREE.Group(); cena.add(suporte);
  const alturaBancada = xr ? 0.9 : -0.35;
  suporte.position.set(0, alturaBancada, -0.75);
  const banc = bancada(); suporte.add(banc);
  if (!xr) banc.scale.y = 1; // corpo da bancada até o "chão"
  const pivo = new THREE.Group(); suporte.add(pivo);

  let i = Math.max(0, lista.indexOf(idInicial)), giro = !semMovimento(), rot = null;
  const montar = () => {
    pivo.clear(); if (rot) suporte.remove(rot);
    const id = lista[i], obj = construir(id), t = obj.userData.tamanho;
    // cabe num espaço de ~35 cm: amplia o que é pequeno, reduz o que é grande
    const s = THREE.MathUtils.clamp(0.35 / t.max, 0.15, 8), tx = Math.abs(s - 1) < 0.05 ? "tamanho real" : (s > 1 ? `ampliado ${s.toFixed(1).replace(".", ",")}×` : `reduzido ${s.toFixed(2).replace(".", ",")}×`);
    obj.scale.setScalar(Math.abs(s - 1) < 0.05 ? 1 : s);
    pivo.add(obj, sombra(Math.max(t.x, t.z) * s * 0.75 + 0.02));
    rot = rotulo(nomeDe(id), `${tx} · ${medidaTxt(obj)}`);
    rot.position.set(0, Math.min(t.y * s, 0.6) + 0.12, 0); suporte.add(rot);
    aviso(`${nomeDe(id)} · ${i + 1}/${lista.length} · toque para o próximo`);
  };

  const camera = new THREE.PerspectiveCamera(estereo ? 80 : 65, 1, 0.02, 100);
  const stereo = new THREE.StereoCamera(); stereo.eyeSep = 0.064;
  const msgs = [...ov.querySelectorAll(".rv-msg")];
  let tMsg = 0;
  function aviso(t){ msgs.forEach(m => { m.textContent = t; m.classList.add("vis"); }); clearTimeout(tMsg); tMsg = setTimeout(() => msgs.forEach(m => m.classList.remove("vis")), 3200); }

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
  const recentrar = () => {
    if (!ori) { pivo.rotation.set(0, 0, 0); camera.rotation.set(-0.35, 0, 0); return; }
    calcBruto();
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(qBruto);
    qCentro.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(-f.x, -f.z));
    centrado = true;
  };
  camera.rotation.set(-0.35, 0, 0); // sem giroscópio: olhando um pouco para baixo, para a bancada
  if (!xr) pPerm.then(r => {
    if (r === "granted") window.addEventListener("deviceorientation", aoGiro);
    else aviso("Sem permissão para o movimento do aparelho: arraste para girar.");
  });

  let tToque = 0, toques = 0, arrasto = null;
  const proximo = d => { i = (i + (d || 1) + lista.length) % lista.length; montar(); };
  const el = renderer.domElement;
  el.addEventListener("pointerdown", e => { arrasto = { x: e.clientX, y: e.clientY, ry: pivo.rotation.y, mov: false }; });
  el.addEventListener("pointermove", e => {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) arrasto.mov = true;
    if (arrasto.mov) pivo.rotation.y = arrasto.ry + dx * 0.01;
  });
  el.addEventListener("pointerup", () => {
    const mov = arrasto && arrasto.mov; arrasto = null;
    if (mov) return;
    toques++; clearTimeout(tToque);
    tToque = setTimeout(() => { if (toques >= 2) { recentrar(); aviso("Bancada centralizada"); } else proximo(1); toques = 0; }, 320);
  });
  const tecla = e => {
    if (e.key === "Escape") sair();
    else if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); proximo(1); }
    else if (e.key === "ArrowLeft") proximo(-1);
    else if (e.key === "r" || e.key === "R") recentrar();
    else if (e.key === "p" || e.key === "P") giro = !giro;
  };
  document.addEventListener("keydown", tecla);

  const redim = () => {
    const w = ov.clientWidth || innerWidth, h = ov.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = estereo ? (w / 2) / h : w / h; camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", redim); redim();

  const quadro = () => {
    if (giro) pivo.rotation.y += 0.004;
    if (xr) { renderer.render(cena, camera); return; }
    if (ori) { calcBruto(); if (!centrado) recentrar(); camera.quaternion.copy(qCentro).multiply(qBruto); }
    if (!estereo) { renderer.setScissorTest(false); renderer.render(cena, camera); return; }
    camera.updateMatrixWorld(); stereo.update(camera);
    const s = renderer.getSize(new THREE.Vector2()), w2 = s.x / 2;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w2, s.y); renderer.setViewport(0, 0, w2, s.y); renderer.render(cena, stereo.cameraL);
    renderer.setScissor(w2, 0, w2, s.y); renderer.setViewport(w2, 0, w2, s.y); renderer.render(cena, stereo.cameraR);
    renderer.setScissorTest(false);
  };

  let sessaoXR = null, saiu = false;
  if (xr) {
    renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType("local-floor");
    navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }).then(s => {
      sessaoXR = s; renderer.xr.setSession(s);
      s.addEventListener("end", () => sair());
      [0, 1].forEach(k => renderer.xr.getController(k).addEventListener("select", () => proximo(1)));
      cena.add(renderer.xr.getController(0), renderer.xr.getController(1));
    }).catch(e => { alert("Não foi possível abrir a RV no visor: " + (e.message || e)); sair(); });
  }
  montar();
  renderer.setAnimationLoop(quadro);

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
    renderer.setAnimationLoop(null); renderer.dispose(); ov.remove();
    aoSair && aoSair(lista[i]);
  }
  return { sair };
}
