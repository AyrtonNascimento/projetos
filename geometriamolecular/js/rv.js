/* =========================================================
   GeoMol Quest · Realidade Virtual (RV)
   Três modos, sempre identificados na tela:
   • Óculos VR Box / Cardboard: tela dividida (uma imagem por olho, THREE.StereoCamera) e
     rastreamento da cabeça pelo giroscópio do celular (DeviceOrientation). Sem sensor, a molécula gira sozinha.
   • Visor de RV (WebXR immersive-vr): Quest, Pico e outros visores com navegador compatível.
   • Tela inteira sem óculos: uma imagem só, com giroscópio ou arrastando o dedo.
   Toque na tela (ou o botão da caixa / o gatilho do controle) troca o que aparece;
   dois toques rápidos recentralizam a molécula na frente do estudante.
   ========================================================= */
import * as THREE from "three";
import { Visor, construirGrupo, descricao } from "./visor3d.js";
import { $, esc, toast, semMovimento } from "./util.js";
import { suporta3D } from "./lab.js";

/* o que cada toque mostra */
const VISTAS = [
  { nome: "Átomos e pares isolados", op: { pares: true, rotulos: true, angulos: false, poliedro: "nenhum" } },
  { nome: "Poliedro da geometria eletrônica", op: { pares: true, rotulos: true, angulos: false, poliedro: "eletronico" } },
  { nome: "Poliedro da geometria molecular", op: { pares: true, rotulos: true, angulos: false, poliedro: "molecular" } },
  { nome: "Ângulos de ligação (ideal)", op: { pares: true, rotulos: true, angulos: "ideal", poliedro: "nenhum" } },
  { nome: "Só os átomos (sem pares isolados)", op: { pares: false, rotulos: true, angulos: false, poliedro: "nenhum" } }
];

async function suportaXRVR(){
  if (!navigator.xr || !window.isSecureContext) return false;
  try { return await Promise.race([navigator.xr.isSessionSupported("immersive-vr"), new Promise(r => setTimeout(() => r(false), 2500))]); }
  catch (e) { return false; }
}

export async function montar(el, ctx, params){
  const { D, G } = ctx;
  let mol = ctx.molecula(params[0]) || ctx.molecula("sf4") || D.moleculas[0];
  if (!suporta3D()) {
    el.innerHTML = `<section class="painel"><h1>🥽 Realidade Virtual</h1><p>Este aparelho ou navegador não exibe gráficos 3D (WebGL). Use o <a href="#/laboratorio/${esc(mol.id)}">Laboratório</a>, que tem a descrição em texto de cada molécula.</p></section>`;
    return;
  }
  const temGiro = "DeviceOrientationEvent" in window;
  el.innerHTML = `
  <div class="tit-linha"><h1>🥽 Realidade Virtual</h1>
    <p class="sub">Veja a molécula ao seu redor com óculos de RV para celular (VR Box, Cardboard) ou num visor de RV.</p></div>
  <div class="rv">
    <section class="painel">
      <label class="sel bloco">Molécula
        <select id="rvMol">${D.moleculas.map(m => `<option value="${esc(m.id)}" ${m.id === mol.id ? "selected" : ""}>${esc(m.formula)} · ${esc(m.nome)}</option>`).join("")}</select></label>
      <h2 style="margin-top:14px">Escolha o modo</h2>
      <div class="modos">
        <button type="button" class="modo" id="rvBox"><b>🥽 Óculos VR Box / Cardboard</b>
          <small>Tela dividida, uma imagem para cada olho. Gire a cabeça para olhar em volta.${temGiro ? "" : " (Sem giroscópio neste aparelho: a molécula gira sozinha.)"}</small></button>
        <button type="button" class="modo" id="rvXR" disabled><b>🕶️ Visor de RV (WebXR)</b><small id="rvXRtxt">Verificando…</small></button>
        <button type="button" class="modo" id="rvTela"><b>📱 Tela inteira, sem óculos</b><small>Uma imagem só. Mova o celular ou arraste o dedo para girar.</small></button>
      </div>
      <details class="req" open><summary>Como usar com a VR Box</summary>
        <ol>
          <li>Toque em <b>Óculos VR Box</b>. A tela fica cheia e deitada (horizontal).</li>
          <li>Encaixe o celular na caixa com a linha do meio da tela alinhada à divisória das lentes.</li>
          <li>Gire a cabeça para olhar em volta. <b>Um toque</b> na tela (ou no botão da caixa) troca a vista: pares isolados → poliedros → ângulos.</li>
          <li><b>Dois toques</b> rápidos trazem a molécula para a sua frente. Para sair, toque no <b>✕</b> no alto ou use o botão voltar.</li>
        </ol>
        <p class="dica">Precisa de celular com giroscópio e de página em HTTPS. No iPhone, o Safari pede permissão para usar o movimento do aparelho: toque em <b>Permitir</b>.
          Use a RV por poucos minutos de cada vez; se sentir enjoo ou tontura, tire os óculos.</p>
      </details>
      <p><a class="btn peq" id="rvRA" href="#/ra/${esc(mol.id)}">🕶️ Ver em RA</a> <a class="btn peq" href="#/cartoes">🔳 Cartões com QR Code</a></p>
    </section>
    <section class="painel rv-prev">
      <div class="visor" id="rvPrev"></div>
      <p class="dica" id="rvDesc"></p>
    </section>
  </div>`;

  const prev = new Visor($("#rvPrev"), { autoGirar: true });
  const mostrarPrev = () => { prev.mostrar(mol, { angulos: false }); prev.enquadrar(); $("#rvDesc").textContent = descricao(mol); $("#rvRA").href = "#/ra/" + mol.id; };
  mostrarPrev();
  $("#rvMol").onchange = e => { mol = ctx.molecula(e.target.value); history.replaceState(null, "", "#/rv/" + mol.id); mostrarPrev(); };

  suportaXRVR().then(ok => {
    const b = $("#rvXR"); if (!b) return;
    b.disabled = !ok;
    $("#rvXRtxt").textContent = ok ? "Para visores com navegador (Quest, Pico…). Use o gatilho do controle para trocar a vista."
                                   : "Este navegador não oferece RV imersiva (WebXR). Use o modo VR Box.";
  });

  let sessao = null;
  const abrir = modo => {
    if (sessao) return;
    prev.renderer.setAnimationLoop(null); // libera a GPU enquanto a RV está aberta
    sessao = iniciarRV(mol, modo, () => { sessao = null; prev.renderer.setAnimationLoop(() => prev.quadro()); });
    G.registrar("ra", { real: true });
  };
  $("#rvBox").onclick = () => abrir("caixa");
  $("#rvTela").onclick = () => abrir("tela");
  $("#rvXR").onclick = () => abrir("xr");

  return { desmontar(){ if (sessao) sessao.sair(); prev.destruir(); } };
}

/* -------- sessão de RV -------- */
function iniciarRV(mol, modo, aoSair){
  const estereo = modo === "caixa", xr = modo === "xr";
  // pedidos que precisam acontecer dentro do toque do usuário (sem await antes)
  const DOE = window.DeviceOrientationEvent;
  const pPerm = !xr && DOE && typeof DOE.requestPermission === "function" ? DOE.requestPermission().catch(() => "denied") : Promise.resolve("granted");

  const ov = document.createElement("div");
  ov.className = "rv-ov" + (estereo ? " estereo" : "");
  ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Realidade Virtual: " + mol.nome);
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
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = "rv-canvas";
  ov.prepend(renderer.domElement);

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x14213D);
  cena.add(new THREE.HemisphereLight(0xeaf2ff, 0x202a44, 1.25));
  const luz = new THREE.DirectionalLight(0xffffff, 1.6); luz.position.set(4, 6, 8); cena.add(luz);
  const luz2 = new THREE.DirectionalLight(0x9fc4ff, 0.6); luz2.position.set(-6, -2, -4); cena.add(luz2);
  // chão quadriculado (referência de profundidade, alivia o enjoo)
  const chao = new THREE.GridHelper(40, 40, 0x3a5aa0, 0x243866); chao.position.y = xr ? 0 : -4; cena.add(chao);

  // a molécula fica num "suporte" na frente do estudante
  const suporte = new THREE.Group(), pivo = new THREE.Group();
  suporte.add(pivo); cena.add(suporte);
  if (xr) { suporte.position.set(0, 1.35, -1.1); suporte.scale.setScalar(0.11); } // 1 Å ≈ 11 cm
  else suporte.position.set(0, 0, -9);

  let vista = 0, giro = !semMovimento();
  const montarMol = () => { pivo.clear(); pivo.add(construirGrupo(mol, { ...VISTAS[vista].op, dipolo: false, estilo: "bolas" })); };
  montarMol();

  const camera = new THREE.PerspectiveCamera(estereo ? 80 : 65, 1, 0.05, 300);
  const stereo = new THREE.StereoCamera(); stereo.eyeSep = 0.28;

  const msgs = [...ov.querySelectorAll(".rv-msg")];
  let tMsg = 0;
  const aviso = t => { msgs.forEach(m => { m.textContent = t; m.classList.add("vis"); }); clearTimeout(tMsg); tMsg = setTimeout(() => msgs.forEach(m => m.classList.remove("vis")), 3200); };

  /* giroscópio → orientação da câmera (mesma matemática do antigo DeviceOrientationControls do Three.js) */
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
    if (!ori) { pivo.rotation.set(0, 0, 0); return; }
    calcBruto();
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(qBruto);
    qCentro.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(-f.x, -f.z));
    centrado = true;
  };
  if (!xr) pPerm.then(r => {
    if (r === "granted") window.addEventListener("deviceorientation", aoGiro);
    else aviso("Sem permissão para o movimento do aparelho: arraste para girar.");
  });

  /* toques: 1 toque troca a vista · 2 toques recentralizam · arrastar gira (sem giroscópio) */
  let tToque = 0, toques = 0, arrasto = null;
  const trocarVista = () => { vista = (vista + 1) % VISTAS.length; montarMol(); aviso(VISTAS[vista].nome); };
  const el = renderer.domElement;
  el.addEventListener("pointerdown", e => { arrasto = { x: e.clientX, y: e.clientY, rx: pivo.rotation.x, ry: pivo.rotation.y, mov: false }; });
  el.addEventListener("pointermove", e => {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) arrasto.mov = true;
    if (arrasto.mov) { pivo.rotation.y = arrasto.ry + dx * 0.01; pivo.rotation.x = arrasto.rx + dy * 0.01; }
  });
  el.addEventListener("pointerup", () => {
    const mov = arrasto && arrasto.mov; arrasto = null;
    if (mov) return;
    toques++; clearTimeout(tToque);
    tToque = setTimeout(() => { if (toques >= 2) { recentrar(); aviso("Molécula centralizada"); } else trocarVista(); toques = 0; }, 320);
  });
  const tecla = e => {
    if (e.key === "Escape") sair();
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); trocarVista(); }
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
    camera.updateMatrixWorld();
    stereo.update(camera);
    const s = renderer.getSize(new THREE.Vector2()), w2 = s.x / 2;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w2, s.y); renderer.setViewport(0, 0, w2, s.y); renderer.render(cena, stereo.cameraL);
    renderer.setScissor(w2, 0, w2, s.y); renderer.setViewport(w2, 0, w2, s.y); renderer.render(cena, stereo.cameraR);
    renderer.setScissorTest(false);
  };

  let sessaoXR = null, saiu = false;
  if (xr) {
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType("local-floor");
    navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }).then(s => {
      sessaoXR = s;
      renderer.xr.setSession(s);
      s.addEventListener("end", () => sair());
      [0, 1].forEach(i => renderer.xr.getController(i).addEventListener("select", trocarVista));
      cena.add(renderer.xr.getController(0), renderer.xr.getController(1));
      aviso("Use o gatilho do controle para trocar a vista.");
    }).catch(e => { toast("Não foi possível abrir a RV no visor: " + esc(e.message || e), "erro"); sair(); });
  }
  renderer.setAnimationLoop(quadro);

  const aoSairTela = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && estereo && !xr) sair(); };
  document.addEventListener("fullscreenchange", aoSairTela);
  document.addEventListener("webkitfullscreenchange", aoSairTela);
  ov.querySelector(".rv-sair").onclick = () => sair();
  aviso(estereo ? `${mol.formula} · ${VISTAS[0].nome} · toque para trocar a vista` : `${mol.formula} · toque para trocar a vista`);

  function sair(){
    if (saiu) return; saiu = true;
    window.removeEventListener("deviceorientation", aoGiro);
    window.removeEventListener("resize", redim);
    document.removeEventListener("keydown", tecla);
    document.removeEventListener("fullscreenchange", aoSairTela);
    document.removeEventListener("webkitfullscreenchange", aoSairTela);
    if (sessaoXR) sessaoXR.end().catch(() => {});
    try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) { /* nada */ }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    renderer.setAnimationLoop(null);
    renderer.dispose();
    ov.remove();
    aoSair();
  }
  return { sair };
}
