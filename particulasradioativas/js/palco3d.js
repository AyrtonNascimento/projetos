/* RadioLab 3D · palco 3D (V1.1), adaptado do palco do Ludo das Ligações Químicas (Etapa 3)
   Uma cena 3D animada que cabe em qualquer página: escolha de exemplos, legenda, pausar/animar,
   desenho 2D equivalente e dois modos imersivos na própria cena:
   · RA: a câmera do aparelho por trás do modelo; com WebXR, o modelo vai para a mesa (toque para colocar).
   · RV: tela cheia no espaço; óculos de papelão (tela dividida), mover com o celular (giroscópio) e óculos VR (WebXR).
   Sem WebGL, mostra o desenho 2D. Com "menos movimento", começa parada no estado final. */
import * as THREE from "three";
import { barraCaptura } from "../../captura.js?v=7";
import { OrbitControls } from "../../geometriamolecular/vendor/three/addons/controls/OrbitControls.js";
import { esc } from "../../geometriamolecular/js/util.js";
/* menos movimento: a preferência do sistema ou o ajuste do ♿ */
export const semAnimar = () => (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || document.documentElement.classList.contains("a11y-movimento");

export { THREE };

/* ---------- peças comuns ---------- */
const COR = { H: 0xf4f6fb, He: 0x7fe0e0, Li: 0xb57cf0, Be: 0x5fd19a, B: 0xf2a3a3, C: 0x505667, N: 0x3f74e6, O: 0xe5463d, F: 0x9ae06a, Ne: 0x7fd0e8,
  Na: 0x7b5cf0, Mg: 0x3fb5a3, Al: 0xaab6c6, Si: 0xd2ad72, P: 0xf28c28, S: 0xead14a, Cl: 0x36b85c, Ar: 0x6fc7e0, K: 0x9d5fd4, Ca: 0x58b072,
  Fe: 0xa36b4f, Cu: 0xc8763c, Zn: 0x8fa0b8, Br: 0xa8432c, I: 0x8e44b8, Xe: 0x4aa8ca };
export const cor = s => COR[s] ?? 0xb8c2d6;
export const RAIO = s => ({ H: 0.34, He: 0.34, Li: 0.5, Be: 0.45, B: 0.46, C: 0.48, N: 0.46, O: 0.45, F: 0.42, Na: 0.56, Mg: 0.52, Al: 0.52, Si: 0.55, P: 0.54, S: 0.54, Cl: 0.55, K: 0.62, Ca: 0.58, Br: 0.6, I: 0.66, Xe: 0.64 }[s] ?? 0.52);
const MC = {};
export function mat(c, op = 1, brilho = 0){
  const k = c + "|" + op + "|" + brilho;
  return MC[k] || (MC[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.06, transparent: op < 1, opacity: op, depthWrite: op >= 0.6,
    emissive: brilho ? c : 0x000000, emissiveIntensity: brilho }));
}
export const matNovo = (c, op = 1, brilho = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.06, transparent: true, opacity: op, depthWrite: op >= 0.6, emissive: brilho ? c : 0x000000, emissiveIntensity: brilho });
export const E_VAL = mat(0xff2f8e, 1, 0.55), E_INT = mat(0x9098b4, 1, 0.15);
const GS = {};
export const geoS = r => GS[r] || (GS[r] = new THREE.SphereGeometry(r, 24, 16));
export const bola = (r, m) => new THREE.Mesh(geoS(r), m);
const GC = new THREE.CylinderGeometry(1, 1, 1, 12);
export function cil(r, m){ const c = new THREE.Mesh(GC, m); c.scale.set(r, 1, r); c.userData.r = r; return c; }
const EIXO_Y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function ligar(c, a, b){
  _d.subVectors(b, a); const L = _d.length();
  c.position.copy(a).addScaledVector(_d, 0.5); c.scale.set(c.userData.r, Math.max(L, 1e-4), c.userData.r);
  if (L > 1e-6) c.quaternion.setFromUnitVectors(EIXO_Y, _d.normalize());
}
/* fileira de pontinhos entre dois pontos (ligação de hidrogênio, atração) */
export function pontilhado(n = 7, r = 0.05, m = mat(0x37d5ff, 1, 0.5)){
  const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(bola(r, m));
  g.userData.ligar = (a, b) => g.children.forEach((s, i) => s.position.lerpVectors(a, b, (i + 0.5) / n));
  return g;
}
export function rotulo(texto, { h = 0.42, cor: c = "#ffffff", fundo = "rgba(10,16,36,.8)" } = {}){
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), f = "800 64px Nunito, 'Segoe UI', system-ui, sans-serif";
  g.font = f; const w = Math.ceil(g.measureText(texto).width) + 44, hh = 92; cv.width = w; cv.height = hh;
  g.font = f; g.fillStyle = fundo; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, hh, 30); else g.rect(0, 0, w, hh); g.fill();
  g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, w / 2, hh / 2 + 3);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(h * w / hh, h, 1); s.renderOrder = 20; return s;
}
export const suave = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
export const faixa = (t, a, b) => suave((t - a) / (b - a));
export function semente(s){ return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const temXR = m => !!(navigator.xr && navigator.xr.isSessionSupported) && navigator.xr.isSessionSupported(m).catch(() => false);

/* ---------- o palco ---------- */
let contador = 0;
export function montarCena(raiz, spec){
  const id = "c3d" + (++contador), itens = spec.itens, muitos = itens.length > 8;
  raiz.innerHTML = `<figure class="c3d" aria-labelledby="${id}t">
    <figcaption class="c3d-cab"><b id="${id}t">${esc(spec.titulo)}</b><span class="c3d-selo">3D · RA · RV</span></figcaption>
    <div class="c3d-esc-w"></div>
    <div class="c3d-tela"><p class="c3d-msg">Carregando o 3D…</p></div>
    <p class="c3d-leg" aria-live="polite"></p>
    <div class="c3d-bts"><span class="c3d-extra"></span><button type="button" class="btn peq c3d-b" data-c="play"></button><button type="button" class="btn peq c3d-b" data-c="ini" title="Recomeçar a animação">⏮ Reiniciar</button><button type="button" class="btn peq c3d-b" data-c="quadro" title="Pausar e avançar um quadro">⏭ Quadro</button><button type="button" class="btn peq c3d-b" data-c="centro" title="Voltar a câmera ao centro (depois de girar, aproximar ou arrastar)">🎯 Centralizar</button><label class="c3d-vel">Velocidade <select data-c="vel"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><button type="button" class="btn peq c3d-b" data-c="ra" title="Realidade Aumentada">📷 RA</button><button type="button" class="btn peq c3d-b" data-c="tela" title="Tela cheia">⛶ Tela cheia</button><button type="button" class="btn peq c3d-b" data-c="rv" title="Realidade Virtual">🥽 RV</button><button type="button" class="btn peq c3d-b" data-c="d2" aria-expanded="false">🖼 Desenho 2D</button></div>
    <div class="c3d-2d" hidden></div><p class="c3d-alt sr-only"></p></figure>`;
  const $ = q => raiz.querySelector(q), tela = $(".c3d-tela"), leg = $(".c3d-leg"), extra = $(".c3d-extra"), bPlay = $("[data-c=play]"), caixa2d = $(".c3d-2d");
  let ren, cena, cam, ctl, conteudo, item, idx = spec.inicial || 0, t = 0, tocando = !semAnimar(), visivel = false, ro, io, raio = 3, im = null, estereo = null, giro = null, xrS = null, hit = null, retic, estrelas, ok = true, vivo = true, aoToque = null, cap = null;
  const relogio = new THREE.Clock(); let vel = 1;
  const pintarPlay = () => { bPlay.textContent = tocando ? "⏸ Pausar" : "▶ Animar"; bPlay.setAttribute("aria-pressed", String(!tocando)); };
  pintarPlay();
  const P = {
    THREE, get t(){ return t; }, set t(v){ t = v; }, get calmo(){ return semAnimar(); }, get tocando(){ return tocando; },
    add: o => conteudo.add(o), get conteudo(){ return conteudo; },
    /* a câmera e o modo imersivo (as salas do Universo VR usam a mira no centro da vista) */
    get camera(){ return cam; }, get modo(){ return im ? im.modo : null; }, get estereo(){ return !!estereo; },
    legenda(x){ if (leg.textContent !== x) { leg.textContent = x; if (im) im.leg.textContent = x; } },
    tocar(v){ tocando = v; pintarPlay(); },
    botao(rot, fn, { alterna = false } = {}){
      const b = document.createElement("button"); b.type = "button"; b.className = "btn peq c3d-b c3d-ac"; b.textContent = rot;
      if (alterna) b.setAttribute("aria-pressed", "false");
      b.onclick = () => { if (alterna) b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); if (!tocando && !semAnimar()) P.tocar(true); fn(b); };
      extra.appendChild(b); return b;
    },
    /* toque (ou clique sem arrastar) num objeto da cena: fn(objeto ou null) */
    aoTocar(fn){ aoToque = fn; },
    /* ação com início marcado: no modo calmo, já começa no fim */
    marca: () => semAnimar() ? t - 999 : t
  };
  const MARCA_CAP = "RadioLab 3D · GEPTEC/IFAL";
  const fonteCap = () => ren ? { canvas: ren.domElement, renderer: ren, camera: cam, imersiva: !!im, video: im && im.stream ? im.ov.querySelector("video") : null, fundo: im && !im.stream && im.ov.classList.contains("ra") ? "#e9edf5" : ["#26346b", "#0b1430"] } : null;
  const nomeCap = () => "radiolab-" + (spec.titulo + "-" + ((itens[idx] || {}).rot || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) + (im ? (im.ov.classList.contains("ra") ? "-ra" : "-rv") : "-3d");
  const legendaCap = () => ({ titulo: spec.titulo, sub: (itens[idx] || {}).rot || "" });
  function limpar(){
    if (item && item.desmontar) item.desmontar();
    conteudo.traverse(o => { if (o.isSprite && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });
    conteudo.clear(); extra.innerHTML = ""; item = null; aoToque = null;
  }
  async function escolher(i){
    idx = i; raiz.querySelectorAll(".c3d-it").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.i === i)));
    const sel = $(".c3d-esc select"); if (sel) sel.value = i;
    if (!ok) { mostrar2d(true); return; }
    if (!ren) return;
    limpar(); conteudo.rotation.set(0, 0, 0);
    const x = itens[i];
    try { item = await x.f(P, x.a); } catch (e) { leg.textContent = "Não foi possível montar este exemplo: " + e.message; return; }
    if (!vivo || idx !== i) return;
    t = semAnimar() ? (item.fim || 0) : 0;
    if (item.passo) item.passo(0, t);
    raio = item.raio || new THREE.Box3().setFromObject(conteudo).getBoundingSphere(new THREE.Sphere()).radius || 3;
    enquadrar();
    if (item.legenda) P.legenda(typeof item.legenda === "function" ? item.legenda() : item.legenda);
    $(".c3d-alt").textContent = item.alt || leg.textContent;
    if (!caixa2d.hidden) mostrar2d(true);
  }
  function enquadrar(){
    /* item.largo: enquadra também pela largura (cenas largas, como o tabuleiro, no celular em pé) */
    const v = cam.fov * Math.PI / 360, h = Math.atan(Math.tan(v) * cam.aspect);
    /* item.meia = [meia-largura, meia-altura]: cenas chatas e largas (séries, carta) enquadradas pelo tamanho real, sem a esfera */
    if (item && item.meia) { const [W, H] = item.meia, d = Math.max(W / Math.tan(h), H / Math.tan(v)) * 1.08 + (item.prof || 0); cam.position.set(0, H * 0.12, d); ctl.target.set(0, 0, 0); ctl.update(); return; }
    const d = raio / Math.sin(item && item.largo ? Math.min(v, h) : v) * 1.02;
    cam.position.set(0, raio * 0.2, d); ctl.target.set(0, 0, 0); ctl.update();
  }
  function mostrar2d(v){
    caixa2d.hidden = !v; $("[data-c=d2]").setAttribute("aria-expanded", String(v)); $("[data-c=d2]").textContent = v ? "✕ Fechar 2D" : "🖼 Desenho 2D";
    if (v) { const x = itens[idx]; caixa2d.innerHTML = (item && item.d2) || x.d2 || spec.d2 || `<p>${esc((item && item.alt) || leg.textContent || "")}</p>`; }
  }
  function tamanho(){
    const alvo = im ? im.palco : tela, w = alvo.clientWidth || 320, h = alvo.clientHeight || 300;
    ren.setSize(w, h, false); cam.aspect = (estereo ? w / 2 : w) / h; cam.updateProjectionMatrix(); if (item && item.largo && !im && w !== largAnt) { largAnt = w; enquadrar(); }
  }
  let largAnt = 0;
  function quadro(time, frame){
    const dt = Math.min(relogio.getDelta(), 0.05);
    if (tocando) t += dt * vel;
    if (item && item.passo) item.passo(tocando ? dt : 0, t);
    if (frame && hit) { const r = frame.getHitTestResults(hit); if (r.length) { const pose = r[0].getPose(ren.xr.getReferenceSpace()); retic.visible = true; retic.matrix.fromArray(pose.transform.matrix); } else retic.visible = false; }
    if (giro && giro.ok) { const s = new THREE.Spherical(cam.position.length(), giro.fi, giro.teta); cam.position.setFromSpherical(s); cam.lookAt(0, 0, 0); }
    else if (!xrS) ctl.update();
    if (estereo && !xrS) {
      const w = ren.domElement.width / ren.getPixelRatio(), h = ren.domElement.height / ren.getPixelRatio();
      cam.updateMatrixWorld(); estereo.update(cam); ren.setScissorTest(true);
      ren.setScissor(0, 0, w / 2, h); ren.setViewport(0, 0, w / 2, h); ren.render(cena, estereo.cameraL);
      ren.setScissor(w / 2, 0, w / 2, h); ren.setViewport(w / 2, 0, w / 2, h); ren.render(cena, estereo.cameraR);
      ren.setScissorTest(false); ren.setViewport(0, 0, w, h);
    } else ren.render(cena, cam);
  }
  const ligarLaco = () => { if (!ren) return; ren.setAnimationLoop(visivel || im || xrS ? quadro : null); };
  function iniciar(){
    try {
      ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); document.dispatchEvent(new CustomEvent("radiolab:uso", { detail: "d3" }));
      ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.outputColorSpace = THREE.SRGBColorSpace; ren.xr.enabled = true;
    } catch (e) { ok = false; tela.innerHTML = `<p class="c3d-msg">Este aparelho não mostra 3D. Veja o desenho 2D abaixo.</p>`; ["ra", "rv"].forEach(k => $(`[data-c=${k}]`).hidden = true); escolher(idx); return; }
    ren.domElement.className = "c3d-cv"; ren.domElement.tabIndex = 0; ren.domElement.setAttribute("role", "img"); ren.domElement.setAttribute("aria-label", spec.titulo + ". Arraste para girar; use dois dedos ou a roda do mouse para aproximar; arraste com o botão direito (ou dois dedos) para mover; setas do teclado também giram.");
    tela.innerHTML = ""; tela.appendChild(ren.domElement);
    cena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, 0.05, 400);
    cena.add(new THREE.HemisphereLight(0xeaf2ff, 0x202a44, 1.3));
    const l1 = new THREE.DirectionalLight(0xffffff, 1.5); l1.position.set(4, 6, 8); cena.add(l1);
    const l2 = new THREE.DirectionalLight(0x9fc4ff, 0.6); l2.position.set(-6, -2, -4); cena.add(l2);
    conteudo = new THREE.Group(); cena.add(conteudo);
    ctl = new OrbitControls(cam, ren.domElement); ctl.enableDamping = !semAnimar(); ctl.enablePan = true; ctl.screenSpacePanning = true; ctl.minDistance = 1.5; ctl.maxDistance = 80;
    retic = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.07, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166 })); retic.matrixAutoUpdate = false; retic.visible = false; cena.add(retic);
    ro = new ResizeObserver(tamanho); ro.observe(tela); tamanho();
    /* foto e gravação da cena (a barra só aparece para o administrador) */
    cap = barraCaptura($(".c3d-cab"), fonteCap, nomeCap, { classe: "cap-c3d", marca: MARCA_CAP, legenda: legendaCap });
    let pd = null; const rc = new THREE.Raycaster(), nd = new THREE.Vector2();
    ren.domElement.addEventListener("pointerdown", e => { pd = [e.clientX, e.clientY]; });
    ren.domElement.addEventListener("pointerup", e => {
      if (!pd || !aoToque || estereo || Math.hypot(e.clientX - pd[0], e.clientY - pd[1]) > 6) return;
      const r = ren.domElement.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      rc.setFromCamera(nd, cam); const h = rc.intersectObject(conteudo, true).find(x => x.object.isMesh && !x.object.userData.decorativo && !x.object.userData.par);
      aoToque(h ? h.object : null);
    });
    ren.domElement.addEventListener("keydown", e => {
      const k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key];
      if (k) { e.preventDefault(); const s = new THREE.Spherical().setFromVector3(cam.position); s.theta += k[0]; s.phi = Math.min(3, Math.max(0.15, s.phi - k[1])); cam.position.setFromSpherical(s); cam.lookAt(0, 0, 0); }
      else if (e.key === "+" || e.key === "=") cam.position.multiplyScalar(0.9); else if (e.key === "-") cam.position.multiplyScalar(1.1);
    });
    escolher(idx); ligarLaco();
  }
  /* ---------- modos imersivos ---------- */
  async function abrir(modo){
    if (!ren || im) return;
    const ov = document.createElement("div"); ov.className = "c3d-imersivo " + modo; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", spec.titulo + (modo === "ra" ? " em Realidade Aumentada" : " em Realidade Virtual"));
    ov.innerHTML = `<video class="c3d-video" playsinline muted autoplay hidden></video><div class="c3d-im-palco"></div>
      <div class="c3d-im-barra"><b>${modo === "ra" ? "📷 Realidade Aumentada" : "🥽 Realidade Virtual"}</b><span class="c3d-im-opc"></span><button type="button" class="btn c3d-sair">✕ Sair</button></div>
      <div class="c3d-im-pe"><p class="c3d-im-aviso"></p><p class="c3d-im-leg" aria-live="polite"></p></div>`;
    document.body.appendChild(ov);
    document.dispatchEvent(new CustomEvent("radiolab:uso", { detail: modo === "ra" ? "ra" : "rv" })); /* V9.0: o painel conta o uso de RA e RV */
    im = { ov, modo, palco: ov.querySelector(".c3d-im-palco"), leg: ov.querySelector(".c3d-im-leg"), aviso: ov.querySelector(".c3d-im-aviso"), opc: ov.querySelector(".c3d-im-opc"), stream: null };
    im.cap = barraCaptura(ov.querySelector(".c3d-im-barra"), fonteCap, nomeCap, { classe: "cap-c3d-im", marca: MARCA_CAP, legenda: legendaCap });
    im.leg.textContent = leg.textContent; im.palco.appendChild(ren.domElement); document.body.classList.add("c3d-aberto");
    ov.querySelector(".c3d-sair").onclick = fechar; im.tecla = e => { if (e.key === "Escape") fechar(); }; document.addEventListener("keydown", im.tecla);
    const op = (rot, fn, alterna) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn peq"; b.textContent = rot; if (alterna) b.setAttribute("aria-pressed", "false"); b.onclick = () => fn(b); im.opc.appendChild(b); return b; };
    ov.querySelector(".c3d-sair").focus();
    if (modo === "ra") {
      cena.background = null;
      try {
        const meu = im, st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (im !== meu) { st.getTracks().forEach(k => k.stop()); return; } /* fechou antes de a câmera responder */
        im.stream = st; const v = ov.querySelector(".c3d-video"); v.srcObject = im.stream; v.hidden = false;
        im.aviso.textContent = "Aponte a câmera para a mesa. Arraste para girar o modelo e use dois dedos para aproximar.";
      } catch (e) { if (!im) return; im.aviso.textContent = "A câmera não abriu (permissão negada ou aparelho sem câmera). O modelo aparece sobre fundo neutro."; ov.classList.add("sem-camera"); }
      if (await temXR("immersive-ar") && im) op("📍 Colocar na mesa (WebXR)", () => xr("immersive-ar"));
    } else {
      cena.background = new THREE.Color(0x070b1d);
      if (!estrelas) { const n = 700, p = new Float32Array(n * 3), r = semente(7); for (let i = 0; i < n; i++) { const th = r() * 6.283, ph = Math.acos(2 * r() - 1), R = 70 + r() * 40; p.set([R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph), R * Math.sin(ph) * Math.sin(th)], i * 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); estrelas = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.5, sizeAttenuation: true })); }
      cena.add(estrelas);
      im.aviso.textContent = "Arraste para olhar em volta. Para os óculos de papelão, deite o celular e encaixe nos óculos.";
      op("👓 Óculos de papelão", b => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); estereo = on ? Object.assign(new THREE.StereoCamera(), { eyeSep: raio * 0.06 }) : null; ov.classList.toggle("estereo", on); tamanho(); }, true);
      op("📱 Mover com o celular", async b => {
        if (giro) { removeEventListener("deviceorientation", giro.fn); giro = null; b.setAttribute("aria-pressed", "false"); ctl.enabled = true; return; }
        try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") throw 0; } } catch (e) { im.aviso.textContent = "Sem permissão para usar o giroscópio."; return; }
        giro = { ok: false, a0: null, fi: Math.PI / 2, teta: 0 };
        giro.fn = e => { if (e.alpha == null) return; if (giro.a0 == null) giro.a0 = e.alpha; giro.ok = true; giro.teta = -(e.alpha - giro.a0) * Math.PI / 180; giro.fi = Math.min(2.9, Math.max(0.25, (180 - (e.beta || 90)) * Math.PI / 180)); };
        addEventListener("deviceorientation", giro.fn); ctl.enabled = false; b.setAttribute("aria-pressed", "true");
        setTimeout(() => { if (giro && !giro.ok && im) im.aviso.textContent = "Este aparelho não informou o giroscópio. Use o dedo para girar."; }, 1500);
      }, true);
      if (await temXR("immersive-vr") && im) op("🥽 Óculos VR (WebXR)", () => xr("immersive-vr"));
    }
    /* botões da própria cena na tela imersiva (as salas: anterior, próxima, mira, sem deslocamento) */
    if (im && item && item.imOpcoes) item.imOpcoes.forEach(([r, fn, alt]) => { const b = op(r, fn, alt); if (alt && alt.ligado) b.setAttribute("aria-pressed", "true"); });
    if (im) { ov.classList.toggle("com-mira", !!(item && item.mira)); tamanho(); ligarLaco(); }
  }
  async function xr(tipo){
    try {
      const ar = tipo === "immersive-ar";
      const s = await navigator.xr.requestSession(tipo, ar ? { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: im.ov } } : { optionalFeatures: ["local-floor"] });
      ren.xr.setReferenceSpaceType(ar ? "local" : "local-floor"); await ren.xr.setSession(s); xrS = s;
      const k = (ar ? 0.22 : 0.8) / Math.max(raio, 0.5); conteudo.scale.setScalar(k);
      if (ar) { conteudo.visible = false; im.aviso.textContent = "Mova o celular devagar até aparecer o anel amarelo na mesa e toque na tela para colocar o modelo.";
        const vs = await s.requestReferenceSpace("viewer"); hit = await s.requestHitTestSource({ space: vs });
        s.addEventListener("select", () => { if (retic.visible) { conteudo.position.setFromMatrixPosition(retic.matrix).add(V(0, raio * k, 0)); conteudo.visible = true; } });
      } else conteudo.position.set(0, 1.4, -1.6);
      s.addEventListener("end", () => { xrS = null; hit = null; retic.visible = false; conteudo.scale.setScalar(1); conteudo.position.set(0, 0, 0); conteudo.visible = true; if (im) tamanho(); ligarLaco(); });
      ligarLaco();
    } catch (e) { if (im) im.aviso.textContent = "Não foi possível abrir o modo WebXR neste aparelho: " + (e.message || e); }
  }
  function fechar(){
    if (!im) return;
    if (im.cap) im.cap.remover();
    if (xrS) xrS.end().catch(() => {});
    if (im.stream) im.stream.getTracks().forEach(k => k.stop());
    if (giro) { removeEventListener("deviceorientation", giro.fn); giro = null; ctl.enabled = true; }
    estereo = null; document.removeEventListener("keydown", im.tecla);
    cena.background = null; if (estrelas) cena.remove(estrelas);
    tela.appendChild(ren.domElement); im.ov.remove(); im = null; document.body.classList.remove("c3d-aberto");
    tamanho(); enquadrar(); ligarLaco(); $(`[data-c=${"rv"}]`).focus();
  }
  /* ---------- botões ---------- */
  /* a escolha de exemplos é redesenhada quando os itens mudam (trocar) */
  function desenharItens(){
    const w = $(".c3d-esc-w"), muitos = itens.length > 8;
    w.innerHTML = itens.length < 2 ? "" : muitos ? `<label class="c3d-esc">Exemplo <select>${itens.map((x, i) => `<option value="${i}">${esc(x.rot)}</option>`).join("")}</select></label>`
      : `<div class="c3d-itens" role="group" aria-label="Exemplos">${itens.map((x, i) => `<button type="button" class="c3d-it" data-i="${i}" aria-pressed="${i === idx}">${esc(x.rot)}</button>`).join("")}</div>`;
    raiz.querySelectorAll(".c3d-it").forEach(b => b.onclick = () => escolher(+b.dataset.i));
    const sel = $(".c3d-esc select"); if (sel) { sel.value = idx; sel.onchange = () => escolher(+sel.value); }
  }
  desenharItens();
  bPlay.onclick = () => P.tocar(!tocando);
  $("[data-c=ini]").onclick = () => { t = 0; if (item && item.reiniciar) item.reiniciar(); if (item && item.passo) item.passo(0, t); };
  $("[data-c=quadro]").onclick = () => { P.tocar(false); t += 1 / 8; if (item && item.passo) item.passo(1 / 8, t); };
  $("[data-c=centro]").onclick = () => { if (ren) enquadrar(); };
  $("[data-c=tela]").onclick = () => { const f = raiz.querySelector(".c3d"); if (document.fullscreenElement) document.exitFullscreen(); else if (f.requestFullscreen) f.requestFullscreen().catch(() => {}); };
  if (!document.fullscreenEnabled) $("[data-c=tela]").hidden = true;
  $("[data-c=vel]").onchange = e => { vel = +e.target.value || 1; };
  $("[data-c=d2]").onclick = () => mostrar2d(caixa2d.hidden);
  $("[data-c=ra]").onclick = () => abrir("ra");
  $("[data-c=rv]").onclick = () => abrir("rv");
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(es => { visivel = es[0].isIntersecting; if (visivel && !ren && ok) iniciar(); ligarLaco(); }, { rootMargin: "250px" });
    io.observe(tela);
  } else { visivel = true; iniciar(); }
  return {
    escolher: i => escolher(i),
    trocar(novos, i = 0){ itens.splice(0, itens.length, ...novos); idx = i; desenharItens(); return escolher(i); },
    destruir(){
      vivo = false; fechar(); if (cap) cap.remover(); if (io) io.disconnect(); if (ro) ro.disconnect();
      if (ren) { if (item && item.desmontar) item.desmontar(); ren.setAnimationLoop(null); ctl.dispose(); ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); }
    }
  };
}
