/* =========================================================
   GeoMol Quest · Realidade Aumentada
   Modos (sempre identificados na tela):
     1. RA com rastreamento (WebXR immersive-ar + hit-test) — Android/Chrome com ARCore.
     2. RA no iPhone/iPad (AR Quick Look, arquivo USDZ gerado na hora).
     3. Câmera sobreposta — a imagem da câmera fica atrás do modelo, SEM rastreamento do ambiente.
     4. 3D convencional — qualquer navegador com WebGL.
   ========================================================= */
import { $, $$, esc, msgErro, toast } from "./util.js";
import { controlesHtml, ligarControles, suporta3D } from "./lab.js";
import { capturarVisor } from "./captura-gm.js?v=3";

const ESCALA_RA = 0.04; // 1 Å = 4 cm na mesa

async function detectar(){
  const c = { webgl: suporta3D(), webxr: false, quicklook: false, camera: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), https: isSecureContext };
  try { if (navigator.xr && navigator.xr.isSessionSupported) c.webxr = await Promise.race([navigator.xr.isSessionSupported("immersive-ar"), new Promise(res => setTimeout(() => res(false), 2500))]); } catch (e) {}
  try { c.quicklook = document.createElement("a").relList.supports("ar"); } catch (e) {}
  c.ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return c;
}

export async function montar(el, ctx, params){
  const { D, G } = ctx;
  const cap = await detectar();
  const ini = params[0] && ctx.molecula(params[0]) ? params[0] : "ch4";
  const principais = ["h2o", "co2", "nh3", "ch4", "bf3", "sf4", "xef4", "sf6", "pf5", "clf3", "i3-", "if7"];
  el.innerHTML = `
  <div class="tit-linha"><h1>🕶️ Realidade Aumentada</h1>
    <p class="sub">Coloque a molécula no seu espaço, ande em volta dela e observe os pares isolados e os ângulos.</p></div>
  <div class="ra">
    <section class="painel ra-lado">
      <label class="sel bloco">Molécula <select id="raMol">${D.moleculas.map(m => `<option value="${esc(m.id)}" ${m.id === ini ? "selected" : ""}>${esc(m.formula)} – ${esc(m.nome)}</option>`).join("")}</select></label>
      <div class="chips-rapidos">${principais.filter(id => ctx.molecula(id)).map(id => `<button type="button" class="chip" data-mol="${id}">${esc(ctx.molecula(id).formula)}</button>`).join("")}</div>
      <h2 class="h3">Escolha o modo</h2>
      <div class="modos">
        <button type="button" class="modo" id="raXR" ${cap.webxr ? "" : "disabled"}>
          <b>📱 RA com rastreamento</b><small>${cap.webxr ? "Disponível neste aparelho: a molécula fica presa à mesa." : "Indisponível aqui. Requer Android com ARCore e Chrome" + (cap.https ? "" : ", em página HTTPS") + "."}</small></button>
        <button type="button" class="modo" id="raQL" ${cap.quicklook ? "" : "disabled"}>
          <b>🍎 RA no iPhone/iPad</b><small>${cap.quicklook ? "Abre no AR Quick Look (Safari)." : cap.ios ? "Atualize o iOS e use o Safari." : "Só em iPhone/iPad com Safari."}</small></button>
        <button type="button" class="modo" id="raCam" ${cap.camera && cap.webgl ? "" : "disabled"}>
          <b>📷 Câmera sobreposta</b><small>${!cap.camera ? "Sem acesso à câmera neste navegador." : !cap.webgl ? "Sem gráficos 3D (WebGL) neste navegador." : "O modelo aparece sobre a câmera, mas <u>não</u> fica preso ao ambiente."}</small></button>
        <button type="button" class="modo" id="raCartao" ${cap.camera && cap.webgl ? "" : "disabled"}>
          <b>🃏 Cartão impresso</b><small>${!cap.camera ? "Sem acesso à câmera neste navegador." : !cap.webgl ? "Sem gráficos 3D (WebGL) neste navegador." : "Aponte a câmera para o cartão: a molécula aparece em pé sobre ele."}</small></button>
        <button type="button" class="btn peq" id="raImpCartao">🖨️ Imprimir o cartão desta molécula</button>
        <a class="modo" id="raRV" href="#/rv/${esc(ini)}"><b>🥽 Óculos de RV (VR Box)</b><small>Abre o modo Realidade Virtual: tela dividida para óculos de celular.</small></a>
        <button type="button" class="modo" id="ra3D" ${cap.webgl ? "" : "disabled"}>
          <b>🧊 3D na tela</b><small>${cap.webgl ? "Funciona em qualquer aparelho com WebGL." : "WebGL indisponível: use a descrição em texto."}</small></button>
      </div>
      <details class="req"><summary>Requisitos e privacidade</summary>
        <ul class="lst"><li>WebXR: Chrome no Android 8+ com “Google Play Services para RA”.</li><li>Quick Look: iOS 12+ no Safari.</li>
        <li>A imagem da câmera é processada só no seu aparelho; nada é gravado nem enviado.</li>
        <li>Administrador: <b>📸 Foto</b> e <b>⏺️ Gravar</b> salvam a vista (3D, câmera sobreposta, cartão impresso e RV) no próprio aparelho; em Gravar, escolha vídeo <b>horizontal</b> ou <b>vertical</b>. Na RA com rastreamento, no Quick Look e no visor WebXR o navegador não permite: use o gravador de tela do celular.</li></ul></details>
      <div class="cartao missao-ra"><h3>🧭 Explore</h3><ul class="lst">
        <li>Gire até ver o par isolado de frente. Ele “empurra” quais átomos?</li>
        <li>Ligue o poliedro da <b>geometria eletrônica</b> e depois o da <b>molecular</b>: o que muda?</li>
        <li>Compare o ângulo real com o ideal.</li></ul></div>
    </section>
    <section class="ra-palco-col">
      <p class="modo-atual" id="raModo" role="status">Modo atual: <b>3D na tela</b></p>
      <div class="ra-palco" id="raPalco">
        <video id="raVideo" playsinline muted hidden></video>
        ${cap.webgl ? `<div class="visor" id="raVisor"></div>` : `<div class="visor sem3d"><p id="raDescSem"></p></div>`}
        <span class="selo-cam" id="raSelo" hidden>CÂMERA SOBREPOSTA · sem rastreamento</span>
      </div>
      <div id="raCtrl">${cap.webgl ? controlesHtml({ ra: false }) : ""}</div>
      <details class="desc-txt"><summary>📝 Descrição em texto</summary><p id="raDesc"></p></details>
    </section>
  </div>`;

  const { Visor, descricao } = await import("./visor3d.js");
  let visor = null, stream = null, sessaoXR = null, leitor = null;
  if (cap.webgl) { visor = new Visor($("#raVisor"), { autoGirar: true }); ligarControles($("#raCtrl"), visor, { G }); }
  const modo = (txt, cls = "") => { $("#raModo").innerHTML = `Modo atual: <b>${txt}</b>`; $("#raModo").className = "modo-atual " + cls; };
  const mol = () => ctx.molecula($("#raMol").value);
  const carregar = () => {
    const m = mol();
    $("#raDesc").textContent = descricao(m);
    if ($("#raDescSem")) $("#raDescSem").textContent = descricao(m);
    if (visor) { visor.mostrar(m); visor.enquadrar(); }
    history.replaceState(null, "", "#/ra/" + m.id);
  };
  $("#raMol").addEventListener("change", carregar);
  $("#raMol").addEventListener("change", () => { const a = $("#raRV"); if (a) a.href = "#/rv/" + $("#raMol").value; });
  $$(".chips-rapidos [data-mol]", el).forEach(b => b.addEventListener("click", () => { $("#raMol").value = b.dataset.mol; carregar(); const a = $("#raRV"); if (a) a.href = "#/rv/" + b.dataset.mol; }));
  carregar();
  // foto e vídeo da vista (só administrador): 3D na tela ou câmera sobreposta
  const captura = visor && capturarVisor($("#raPalco"), visor, () => `geomol-${$("#raMol").value}-${stream ? "ra-camera" : "3d"}`, () => stream && $("#raVideo"));

  const pararCamera = () => {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; $("#raVideo").hidden = true; $("#raSelo").hidden = true; $("#raPalco").classList.remove("com-camera");
  };
  $("#ra3D").addEventListener("click", () => { pararCamera(); modo("3D na tela"); G.registrar("ra", { real: false }); });
  $("#raCam").addEventListener("click", async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      const v = $("#raVideo"); v.srcObject = stream; v.hidden = false; await v.play();
      $("#raSelo").hidden = false; $("#raPalco").classList.add("com-camera");
      if (visor) visor.controles.autoRotate = false;
      modo("Câmera sobreposta (sem rastreamento: o modelo não fica preso ao ambiente)", "aviso");
      G.registrar("ra", { real: false });
    } catch (e) { msgErro(new Error("Não foi possível abrir a câmera: " + (e.name === "NotAllowedError" ? "permissão negada." : e.message))); }
  });
  $("#raCartao").addEventListener("click", async () => {
    try {
      const { abrirLeitor } = await import("./marcador.js?v=20261220a");
      pararCamera();
      leitor = await abrirLeitor(ctx, { G });
    } catch (e) { msgErro(new Error("Não foi possível abrir o leitor de cartões: " + e.message)); }
  });
  $("#raImpCartao").addEventListener("click", async () => {
    const { mostrarCartao } = await import("./marcador.js?v=20261220a");
    mostrarCartao(mol());
  });
  $("#raQL").addEventListener("click", async () => {
    if (!visor) return;
    try {
      const b = $("#raQL"); b.disabled = true; b.querySelector("small").textContent = "Gerando o modelo USDZ…";
      const blob = await visor.exportarUSDZ(ESCALA_RA);
      const a = document.createElement("a");
      a.rel = "ar"; a.href = URL.createObjectURL(blob) + "#allowsContentScaling=1";
      a.appendChild(document.createElement("img"));
      document.body.appendChild(a); a.click(); a.remove();
      b.disabled = false; b.querySelector("small").textContent = "Abre no AR Quick Look (Safari).";
      modo("RA no iPhone/iPad (AR Quick Look)", "ok");
      G.registrar("ra", { real: true });
    } catch (e) { msgErro(e); }
  });
  $("#raXR").addEventListener("click", async () => {
    try {
      sessaoXR = await iniciarWebXR(mol(), visor ? visor.opcoes : {}, () => { sessaoXR = null; modo("3D na tela"); });
      pararCamera();
      modo("RA com rastreamento (WebXR)", "ok");
      G.registrar("ra", { real: true });
    } catch (e) { msgErro(new Error("Não foi possível iniciar a RA: " + (e.message || e))); }
  });
  return { desmontar(){ if (captura) captura.remover(); pararCamera(); if (leitor) leitor.fechar(); if (sessaoXR) sessaoXR.end().catch(() => {}); if (visor) visor.destruir(); } };
}

/* ---------- sessão WebXR (immersive-ar + hit-test + dom-overlay) ---------- */
async function iniciarWebXR(mol, opcoes, aoSair){
  const THREE = await import("three");
  const { construirGrupo } = await import("./visor3d.js");
  const ov = document.createElement("div");
  ov.className = "xr-ov";
  ov.innerHTML = `<p class="xr-status" role="status">Aponte a câmera para a mesa ou o chão e mova o aparelho devagar. Quando o anel aparecer, toque na tela para colocar ${esc(mol.formula)}.</p>
    <div class="xr-bot">
      <button type="button" data-x="girarE" aria-label="Girar para a esquerda">⟲</button>
      <button type="button" data-x="girarD" aria-label="Girar para a direita">⟳</button>
      <button type="button" data-x="menor" aria-label="Diminuir">−</button>
      <button type="button" data-x="maior" aria-label="Aumentar">+</button>
      <button type="button" data-x="pares">Pares</button>
      <button type="button" data-x="angulos">Ângulos</button>
      <button type="button" data-x="poli">Poliedro</button>
      <button type="button" data-x="mover">Mover</button>
      <button type="button" data-x="sair" class="sair">Sair</button>
    </div>
    <p class="xr-selo">RA com rastreamento · ${esc(mol.formula)} · 1 Å ≈ 4 cm</p>`;
  document.body.appendChild(ov);
  ov.addEventListener("beforexrselect", e => e.preventDefault()); // toques nos botões não posicionam a molécula

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  renderer.xr.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 40);
  cena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.4));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(0.5, 1, 0.3); cena.add(dl);

  const op = { ...opcoes, rotulos: true };
  const suporte = new THREE.Group(); suporte.visible = false; cena.add(suporte);
  const montar = () => { suporte.clear(); const g = construirGrupo(mol, op); g.position.y = 0; suporte.add(g); };
  montar();
  let escala = ESCALA_RA; suporte.scale.setScalar(escala);
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.065, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x37d5ff }));
  anel.matrixAutoUpdate = false; anel.visible = false; cena.add(anel);

  const sessao = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: ov } });
  renderer.xr.setReferenceSpaceType("local");
  await renderer.xr.setSession(sessao);
  const espacoViewer = await sessao.requestReferenceSpace("viewer");
  const fonteHit = await sessao.requestHitTestSource({ space: espacoViewer });
  let posicionar = true;
  const ctrl = renderer.xr.getController(0);
  ctrl.addEventListener("select", () => {
    if (!anel.visible || !posicionar) return;
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    anel.matrix.decompose(p, q, s);
    suporte.position.copy(p).add(new THREE.Vector3(0, 0.12, 0));
    suporte.visible = true; posicionar = false; anel.visible = false;
    ov.querySelector(".xr-status").textContent = "Ande em volta da molécula. Use os botões para girar, mudar o tamanho ou mostrar pares e ângulos. “Mover” coloca em outro lugar.";
  });
  cena.add(ctrl);
  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-x]"); if (!b) return;
    const x = b.dataset.x;
    if (x === "girarE") suporte.rotation.y -= Math.PI / 12;
    if (x === "girarD") suporte.rotation.y += Math.PI / 12;
    if (x === "maior") { escala = Math.min(0.2, escala * 1.25); suporte.scale.setScalar(escala); }
    if (x === "menor") { escala = Math.max(0.01, escala / 1.25); suporte.scale.setScalar(escala); }
    if (x === "pares") { op.pares = !op.pares; montar(); }
    if (x === "angulos") { op.angulos = op.angulos ? false : "ambos"; montar(); }
    if (x === "poli") { op.poliedro = op.poliedro === "eletronico" ? "molecular" : op.poliedro === "molecular" ? "nenhum" : "eletronico"; montar(); toast("Poliedro: " + ({ eletronico: "geometria eletrônica", molecular: "geometria molecular", nenhum: "oculto" }[op.poliedro]), "info", 2000); }
    if (x === "mover") { posicionar = true; ov.querySelector(".xr-status").textContent = "Aponte para outro lugar e toque para colocar."; }
    if (x === "sair") sessao.end();
  });
  renderer.setAnimationLoop((t, frame) => {
    if (frame && posicionar) {
      const hits = frame.getHitTestResults(fonteHit);
      if (hits.length) { const pose = hits[0].getPose(renderer.xr.getReferenceSpace()); anel.visible = true; anel.matrix.fromArray(pose.transform.matrix); }
      else anel.visible = false;
    }
    renderer.render(cena, camera);
  });
  sessao.addEventListener("end", () => {
    renderer.setAnimationLoop(null);
    try { fonteHit.cancel(); } catch (e) {}
    renderer.dispose(); ov.remove();
    aoSair();
  });
  return sessao;
}
