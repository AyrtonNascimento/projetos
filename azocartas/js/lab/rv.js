/* =========================================================
   Realidade Virtual (adaptada do GeoMol Quest): óculos de celular (tela dividida), visor com WebXR e tela inteira.
   O menu fica abaixo da molécula e funciona pelo olhar: mirar um botão por 1,2 s aciona.
   ========================================================= */
import * as THREE from "three";
import { Visor, construirGrupo, descricao, limpar, capturarVisor, placaNome, legendaDe, MARCA } from "./visor.js";
import { $, esc, toast, semMovimento } from "../../../geometriamolecular/js/util.js";
import { barraCaptura } from "../../../captura.js?v=6";
import { suporta3D } from "./molecula.js";
import { opcoesMoleculas } from "./ra.js";
import { quebrar } from "../../../organica/js/desenho2d.js";
import { FUNCOES } from "./funcoes.js";

async function temXR(){ try { return !!navigator.xr && await Promise.race([navigator.xr.isSessionSupported("immersive-vr"), new Promise(r => setTimeout(() => r(false), 2500))]); } catch (e) { return false; } }

export async function montar(el, ctx, [id]){
let m = ctx.mol3d(id) || ctx.molecula("propanonitrila");
  if (!suporta3D()) { el.innerHTML = `<div class="cab"><h1>Realidade Virtual</h1><p>Este navegador não mostra 3D. A <a href="#/molecula/${m.id === "minha" ? "propanonitrila" : m.id}">página da molécula</a> traz a estrutura 2D e a descrição em texto.</p></div>`; return; }
  const giro = "DeviceOrientationEvent" in window && matchMedia("(pointer:coarse)").matches;
  el.innerHTML = `<div class="cab"><h1>Realidade Virtual</h1><p>Veja a molécula em volta de você, com óculos para celular ou com um visor de RV.</p></div>
  <div class="lateral"><section class="painel"><label class="campo">Molécula<select id="rvS">${opcoesMoleculas(ctx, m.id)}</select></label>
    <div class="modos"><button type="button" class="modo" data-rv="caixa"><b>Óculos para celular</b><small>VR Box, Cardboard e parecidos: uma imagem para cada olho.${giro ? " Gire a cabeça para olhar em volta." : " Este aparelho não tem sensor de movimento: a molécula gira sozinha."}</small></button>
      <button type="button" class="modo" data-rv="xr" disabled><b>Visor de RV</b><small id="rvX">Verificando…</small></button>
      <button type="button" class="modo" data-rv="tela"><b>Tela inteira, sem óculos</b><small>Arraste para girar e toque nos botões do menu.</small></button></div>
    <details><summary>Como usar os óculos de celular</summary><ol style="margin:0;padding-left:1.2em"><li>Escolha Óculos para celular. A tela se divide em duas.</li><li>Encaixe o aparelho deitado, com a linha do meio alinhada à divisória das lentes.</li><li>Olhe para baixo para achar o menu. Mire o ponto branco em um botão e espere o anel fechar.</li><li>Para sair, mire Sair da RV ou toque no × no alto.</li></ol><p class="dica">Precisa de página em HTTPS. O iPhone pede permissão para usar o movimento do aparelho. Use por poucos minutos e tire os óculos se sentir tontura.</p></details>
    <p class="linha" style="margin:8px 0 0"><a class="btn peq" id="rvR" href="#">Ver em RA</a></p></section>
  <section><div class="palco" id="rvP"><div class="visor" id="rvV"></div></div><p class="dica" id="rvD" style="margin-top:10px"></p></section></div>`;
  const lista = [...(ctx.minha ? [ctx.minha] : []), ...(ctx.D.porId.has(m.id) || m.id === "minha" ? [] : [m]), ...ctx.D.moleculas], prev = new Visor($("#rvV")), cap = capturarVisor($("#rvP"), prev, () => `azocartas-${m.id}-3d`);
  const mostrar = () => { const M = ctx.modelo(m); prev.mostrar(M); prev.enquadrar(); $("#rvD").textContent = descricao(M); $("#rvR").href = "#/ra/" + m.id; $("#rvS").value = m.id; history.replaceState(null, "", "#/rv/" + m.id); };
  mostrar(); $("#rvS").onchange = e => { m = ctx.mol3d(e.target.value); mostrar(); };
  temXR().then(ok => { const t = $("#rvX"); if (!t) return; $("[data-rv=xr]", el).disabled = !ok; t.textContent = ok ? "Quest, Pico e outros. Mire com o olhar ou use o gatilho." : "Indisponível aqui. Abra esta página no navegador de um visor de RV."; });
  let sessao = null;
  el.querySelectorAll("[data-rv]").forEach(b => b.onclick = () => {
    if (sessao) return; if (cap) cap.parar(); prev.renderer.setAnimationLoop(null);
    sessao = iniciarRV(ctx, lista, m, b.dataset.rv, u => { sessao = null; if (!prev.renderer.domElement.isConnected) return; prev.renderer.setAnimationLoop(() => prev.quadro()); if (u.id !== m.id) { m = u; mostrar(); } b.focus(); });
  });
  return { desmontar(){ if (sessao) sessao.sair(); if (cap) cap.remover(); prev.destruir(); } };
}

const OLHAR = 1.2, F = "'Atkinson Hyperlegible','Segoe UI',system-ui,sans-serif", EST = ["bolas", "palitos", "espaco", "superficie"], EST_TXT = ["esferas", "bastões", "espacial", "superfície"];
function tela(w, h){ const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return { cv, g: cv.getContext("2d"), tex }; }
function caixa(g, x, y, w, h, r){ g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
const plano = (w, h, tex) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));

function iniciarRV(ctx, lista, m, modo, aoSair){
  const estereo = modo === "caixa", xr = modo === "xr", DOE = window.DeviceOrientationEvent;
  let idx = Math.max(0, lista.findIndex(x => x.id === m.id)), M = ctx.modelo(m), saiu = false, sXR = null;
  const perm = !xr && DOE && typeof DOE.requestPermission === "function" ? DOE.requestPermission().catch(() => "denied") : Promise.resolve("granted"); // dentro do toque, sem await antes
  const ov = document.createElement("div"); ov.className = "rv-ov" + (estereo ? " estereo" : ""); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Realidade Virtual");
  ov.innerHTML = `<button type="button" class="rv-sair" aria-label="Sair da Realidade Virtual">×</button>${estereo ? `<div class="rv-div" aria-hidden="true"></div>` : ""}<div class="rv-msg e" aria-live="polite"></div>${estereo ? `<div class="rv-msg d" aria-hidden="true"></div>` : ""}`;
  document.body.appendChild(ov);
  if (!xr) { const fs = ov.requestFullscreen || ov.webkitRequestFullscreen; if (fs) Promise.resolve(fs.call(ov)).then(() => estereo && screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {}); }
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !xr }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.domElement.className = "rv-canvas"; ov.prepend(renderer.domElement);
  const cap = xr ? null : barraCaptura(ov, () => ({ canvas: renderer.domElement, ...(estereo ? {} : { renderer, camera, imersiva: true }), fundo: "#0b2447" }), () => `azocartas-${m.id}-rv`, { classe: "cap-rv", marca: MARCA, legenda: () => legendaDe([m]) });
  const cena = new THREE.Scene(); cena.background = new THREE.Color(0xb4bec5); cena.fog = new THREE.Fog(0xb4bec5, 18, 42); cena.add(new THREE.HemisphereLight(0xffffff, 0x5b666e, 1.5));
  const luz = new THREE.DirectionalLight(0xffffff, 1.7); luz.position.set(4, 6, 8); cena.add(luz);
  const chao = new THREE.GridHelper(80, 80, 0x74808a, 0x94a0a8); chao.position.y = xr ? 0 : -4.6; cena.add(chao); // referência de profundidade: alivia o enjoo
  const mundo = new THREE.Group(); cena.add(mundo); if (xr) { mundo.position.set(0, 1.5, 0); mundo.scale.setScalar(0.16); } // no visor, 1 unidade = 16 cm
  const pivo = new THREE.Group(); pivo.position.set(0, 0.5, -9); mundo.add(pivo);
  const est = { estilo: 0, rotulos: true, grupos: false, h: true, giro: !semMovimento(), ficha: true };
  const refazer = () => {
    limpar(pivo); const g = construirGrupo(M, { estilo: EST[est.estilo], rotulos: est.rotulos ? "todos" : "nenhum", grupos: est.grupos, hidrogenios: est.h, angulos: false });
    const r = Math.max(2, ...M.atomos.map(a => Math.hypot(...a.pos))) + 1; g.scale.setScalar(Math.min(1.1, 3 / r)); pivo.add(g);
  };
  let placa = null; // nome da molécula e da plataforma dentro da cena
  const nomear = () => { if (placa) { mundo.remove(placa); placa.material.map.dispose(); placa.material.dispose(); } placa = placaNome(m, 0.85, estereo || xr ? 6 : 3.6); mundo.add(placa); };
  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 300), par = new THREE.StereoCamera(); par.eyeSep = 0.28; cena.add(camera);
  const msgs = [...ov.querySelectorAll(".rv-msg")]; let tMsg = 0;
  const aviso = t => { msgs.forEach(x => { x.textContent = t; x.classList.add("vis"); }); clearTimeout(tMsg); tMsg = setTimeout(() => msgs.forEach(x => x.classList.remove("vis")), 3200); };

  /* menu */
  const menu = new THREE.Group(); menu.position.set(0, -3.1, -5.3); menu.rotation.x = -Math.atan2(3.1, 5.3); mundo.add(menu);
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(4.65, 2.62), new THREE.MeshBasicMaterial({ color: 0x1b2126 })); fundo.position.z = -0.02; menu.add(fundo);
  const BW = 1.42, BH = 0.5, G = 0.1;
  const botao = (col, lin, larg, rot, val, acao) => {
    const w = BW * larg + G * (larg - 1), p = tela(Math.round(380 * larg), 134), mesh = plano(w, BH, p.tex), b = { mesh, p, rot, val, acao, sobre: false };
    mesh.position.set(-(3 * BW + 2 * G) / 2 + col * (BW + G) + w / 2, 0.9 - lin * (BH + G), 0); mesh.userData.b = b; menu.add(mesh);
    b.desenhar = () => {
      const { g, cv } = p, W = cv.width, H = cv.height, v = val && val(); g.clearRect(0, 0, W, H); caixa(g, 4, 4, W - 8, H - 8, 18);
      g.fillStyle = !acao ? "#1b2126" : b.sobre ? "#ffffff" : "#3d4851"; g.fill(); if (acao) { g.lineWidth = 5; g.strokeStyle = b.sobre ? "#e3b015" : "#8d99a1"; g.stroke(); }
      g.fillStyle = b.sobre ? "#1b2126" : "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${v ? 40 : 44}px ${F}`; g.fillText(typeof rot === "function" ? rot() : rot, W / 2, v ? H * 0.36 : H / 2, W - 30);
      if (v) { g.font = `500 32px ${F}`; g.fillText(v, W / 2, H * 0.72, W - 30); } p.tex.needsUpdate = true;
    };
    return b;
  };
  const sn = k => () => est[k] ? "sim" : "não", troca = k => () => { est[k] = !est[k]; refazer(); };
  const ir = d => { idx = (idx + d + lista.length) % lista.length; m = lista[idx]; M = ctx.modelo(m); pivo.rotation.set(0, 0, 0); refazer(); desenharFicha(); nomear(); porFicha(); };
  const B = [botao(0, 0, 1, "Anterior", null, () => ir(-1)), botao(1, 0, 1, () => m.formula, () => `${idx + 1} de ${lista.length}`, null), botao(2, 0, 1, "Próxima", null, () => ir(1)),
    botao(0, 1, 1, "Modelo", () => EST_TXT[est.estilo], () => { est.estilo = (est.estilo + 1) % 4; refazer(); }), botao(1, 1, 1, "Funções", sn("grupos"), troca("grupos")), botao(2, 1, 1, "Símbolos", sn("rotulos"), troca("rotulos")),
    botao(0, 2, 1, "Hidrogênios", sn("h"), troca("h")), botao(1, 2, 1, "Girar", sn("giro"), () => { est.giro = !est.giro; }), botao(2, 2, 1, "Ficha", () => est.ficha ? (estreita() ? "na frente" : "à direita") : "escondida", () => { est.ficha = !est.ficha; porFicha(); }),
    botao(0, 3, 1, "Centralizar", null, () => { recentrar(); pivo.rotation.set(0, 0, 0); }), botao(1, 3, 2, "Sair da RV", null, () => sair())];
  const tudo = () => B.forEach(b => b.desenhar());

  if (estereo || xr) {
    const p = tela(640, 90), d = plano(2.8, 0.39, p.tex); p.g.fillStyle = "#1b2126"; p.g.font = `600 40px ${F}`; p.g.textAlign = "center"; p.g.textBaseline = "middle"; p.g.fillText("Olhe para baixo para ver o menu", 320, 45, 630); d.position.set(0, -1.75, -6); mundo.add(d);
  }
  const lp = tela(1024, 400), logo = plano(4.2, 4.2 * 400 / 1024, lp.tex), img = new Image(); logo.position.set(0, 5.6, -15); logo.lookAt(0, 0, 0); logo.visible = false; mundo.add(logo);
  img.onload = () => { const h = Math.min(340, 900 * img.height / img.width), w = h * img.width / img.height; lp.g.fillStyle = "#fff"; caixa(lp.g, 0, 0, 1024, 400, 36); lp.g.fill(); lp.g.drawImage(img, (1024 - w) / 2, (400 - h) / 2, w, h); lp.tex.needsUpdate = true; logo.visible = true; };
  img.src = new URL("../../geptec-horizontal.png", import.meta.url).href;

  /* ficha à direita; em tela estreita sem óculos, acima da molécula */
  const fp = tela(1024, 900), ficha = plano(4.4, 3.87, fp.tex); mundo.add(ficha);
  const estreita = () => !estereo && !xr && camera.aspect < 1.5;
  function porFicha(){
    ficha.visible = est.ficha;
    if (estreita()) { ficha.position.set(0, 5.4, -10); ficha.rotation.set(0.35, 0, 0); ficha.scale.setScalar(1); pivo.position.y = est.ficha ? -0.1 : 0.5; logo.position.set(0, 12, -15); if (placa) { placa.position.set(0, 4.3, -9); placa.visible = !est.ficha; } } // a ficha já abre com o nome
    else if (estereo || xr) { ficha.position.set(6.3, 0.2, -6.6); ficha.rotation.set(0, Math.atan2(-6.3, 6.6), 0); pivo.position.y = 0.5; logo.position.set(0, 8.8, -15); logo.lookAt(0, 0, 0); if (placa) placa.position.set(0, 4.2, -9); }
    else { ficha.position.set(5.2, 0.3, -8.2); ficha.rotation.set(0, Math.atan2(-5.2, 8.2), 0); pivo.position.y = 0.3; logo.position.set(-8, 2, -13); logo.lookAt(0, 0, 0); if (placa) { placa.position.set(-5.1, -0.7, -8.2); placa.visible = true; } }
  }
  function desenharFicha(){
    const g = fp.g; g.clearRect(0, 0, 1024, 900); caixa(g, 0, 0, 1024, 900, 30); g.fillStyle = "#fff"; g.fill(); g.textAlign = "left"; g.textBaseline = "top"; let y = 44;
    const bloco = (t, v, tam, max = 3) => {
      if (!v) return; if (t) { g.fillStyle = "#4a545c"; g.font = `600 28px ${F}`; g.fillText(t, 50, y); y += 36; }
      g.fillStyle = "#1b2126"; g.font = `${tam > 45 ? 700 : 500} ${tam}px ${F}`; quebrar(g, v, 924).slice(0, max).forEach(l => { g.fillText(l, 50, y, 924); y += tam * 1.24; }); y += 20;
    };
    bloco("", m.nome, 60, 2); bloco("Nome sistemático (IUPAC)", m.iupac, 36, 2); bloco("Fórmula" + (m.massa ? " e massa molar" : ""), m.formula + (m.massa ? `, ${m.massa.toFixed(2).replace(".", ",")} g/mol` : ""), 36);
    bloco("Funções", m.funcoes.map(f => FUNCOES[f].nome).join(", ") || "nenhuma das estudadas", 36, 2); bloco("Cadeia", m.cadeia.join(", "), 34, 2); bloco("Onde aparece", m.usos, 32, 4); fp.tex.needsUpdate = true;
  }

  /* mira com anel de progresso */
  const mira = new THREE.Group(), mk = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, fog: false }), prog = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.09, 40, 1, Math.PI / 2, Math.PI * 2), mk(0xe3b015));
  [new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), mk(0xffffff)), new THREE.Mesh(new THREE.RingGeometry(0.03, 0.042, 30), mk(0x1b2126)), prog].forEach((x, i) => { x.renderOrder = 998 + i; mira.add(x); }); prog.geometry.setDrawRange(0, 0); cena.add(mira); mira.visible = estereo || xr;
  const ray = new THREE.Raycaster(), cp = new THREE.Vector3(), cd = new THREE.Vector3(), alvos = B.filter(b => b.acao).map(b => b.mesh); let mirado = null, tM = 0, travado = null;
  const acionar = b => { if (!b) return; travado = b; tM = 0; prog.geometry.setDrawRange(0, 0); b.acao(); if (saiu) return; tudo(); aviso(b === B[0] || b === B[2] ? `${m.nome}, ${m.formula}` : `${b.rot}${b.val ? ": " + b.val() : ""}`); };
  function olhar(dt){
    if (!mira.visible) return; // sem óculos, o dedo toca direto no botão
    const c = xr ? renderer.xr.getCamera() : camera, e = xr ? 0.16 : 1; c.getWorldPosition(cp); c.getWorldDirection(cd); ray.set(cp, cd);
    const h = ray.intersectObjects(alvos, false)[0], b = h ? h.object.userData.b : null, d = h ? h.distance - 0.02 * e : 6 * e;
    mira.position.copy(cp).addScaledVector(cd, d); c.getWorldQuaternion(mira.quaternion); mira.scale.setScalar(d / 5);
    if (b !== mirado) { if (mirado) { mirado.sobre = false; mirado.desenhar(); } mirado = b; tM = 0; if (b) { b.sobre = true; b.desenhar(); } if (travado !== b) travado = null; }
    if (b && b !== travado) { tM += dt; const f = Math.min(1, tM / OLHAR); prog.geometry.setDrawRange(0, Math.round(f * 40) * 6); if (f >= 1) acionar(b); } else prog.geometry.setDrawRange(0, 0);
  }

  /* giroscópio → câmera (conta do antigo DeviceOrientationControls) */
  const eul = new THREE.Euler(), zee = new THREE.Vector3(0, 0, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(); let ori = null, centrado = false;
  const aoGiro = e => { if (e.alpha !== null || e.beta !== null) ori = e; };
  const bruto = () => { const g = Math.PI / 180, t = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * g; qB.setFromEuler(eul.set((ori.beta || 0) * g, (ori.alpha || 0) * g, -(ori.gamma || 0) * g, "YXZ")).multiply(q1).multiply(q0.setFromAxisAngle(zee, -t)); };
  function recentrar(){ if (!ori) return; bruto(); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(qB); qC.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(-f.x, -f.z)); centrado = true; }
  if (estereo) perm.then(r => { if (saiu) return; if (r === "granted") addEventListener("deviceorientation", aoGiro); else aviso("Sem permissão para o movimento do aparelho: a molécula gira sozinha."); });

  let arrasto = null, toques = 0, tT = 0; const cv = renderer.domElement;
  const noPonto = e => { if (estereo) return null; const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const h = ray.intersectObjects(alvos, false)[0]; return h ? h.object.userData.b : null; };
  cv.addEventListener("pointerdown", e => { arrasto = { x: e.clientX, y: e.clientY, rx: pivo.rotation.x, ry: pivo.rotation.y, mov: false }; });
  cv.addEventListener("pointermove", e => { if (!arrasto) return; const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y; if (Math.abs(dx) + Math.abs(dy) > 8) arrasto.mov = true; if (arrasto.mov) { pivo.rotation.y = arrasto.ry + dx * 0.01; pivo.rotation.x = arrasto.rx + dy * 0.01; } });
  cv.addEventListener("pointercancel", () => { arrasto = null; });
  cv.addEventListener("pointerup", e => {
    const mov = arrasto && arrasto.mov; arrasto = null; if (mov) return; const b = noPonto(e) || (mirado !== travado ? mirado : null); if (b) return acionar(b);
    toques++; clearTimeout(tT); tT = setTimeout(() => { if (toques >= 2) { recentrar(); pivo.rotation.set(0, 0, 0); } toques = 0; }, 320);
  });
  const tecla = e => { const k = { Escape: 10, ArrowLeft: 0, ArrowRight: 2, m: 3, f: 4, s: 5, h: 6, g: 7, i: 8, r: 9 }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k !== undefined) { e.preventDefault(); acionar(B[k]); } };
  document.addEventListener("keydown", tecla);
  const redim = () => { const w = ov.clientWidth || innerWidth, h = ov.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = (estereo ? w / 2 : w) / h; camera.fov = estereo ? 80 : camera.aspect < 0.8 ? 84 : 65; camera.updateProjectionMatrix(); porFicha(); tudo(); };
  addEventListener("resize", redim); refazer(); desenharFicha(); nomear(); redim();
  const relogio = new THREE.Clock(), sz = new THREE.Vector2();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.1, relogio.getDelta()); if (est.giro && !arrasto) pivo.rotation.y += 0.004;
    if (!xr) { if (ori) { bruto(); if (!centrado) recentrar(); camera.quaternion.copy(qC).multiply(qB); } else camera.rotation.set(estereo ? -0.1 : estreita() ? 0 : -0.22, 0, 0); }
    camera.updateMatrixWorld(); olhar(dt); if (saiu) return;
    if (!estereo) return renderer.render(cena, camera);
    par.update(camera); renderer.getSize(sz); const w = sz.x / 2; renderer.setScissorTest(true);
    [par.cameraL, par.cameraR].forEach((c, i) => { renderer.setScissor(i * w, 0, w, sz.y); renderer.setViewport(i * w, 0, w, sz.y); renderer.render(cena, c); }); renderer.setScissorTest(false);
  });
  if (xr) {
    renderer.xr.enabled = true;
    navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }).then(s => {
      sXR = s; renderer.xr.setSession(s); s.addEventListener("end", () => sair());
      [0, 1].forEach(i => { const c = renderer.xr.getController(i); c.addEventListener("select", () => { if (mirado) acionar(mirado); }); cena.add(c); });
    }).catch(e => { toast("Não foi possível abrir a RV no visor: " + esc(e.message || e), "erro"); sair(); });
  }
  const fsFim = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && !xr) sair(); }; document.addEventListener("fullscreenchange", fsFim); document.addEventListener("webkitfullscreenchange", fsFim);
  ov.querySelector(".rv-sair").onclick = () => sair(); ov.querySelector(".rv-sair").focus(); aviso(`${m.nome}, ${m.formula}`);
  function sair(){
    if (saiu) return; saiu = true; clearTimeout(tMsg); removeEventListener("deviceorientation", aoGiro); removeEventListener("resize", redim); document.removeEventListener("keydown", tecla);
    document.removeEventListener("fullscreenchange", fsFim); document.removeEventListener("webkitfullscreenchange", fsFim); if (sXR) sXR.end().catch(() => {});
    try { screen.orientation.unlock(); } catch (e) { /* sem trava */ } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
    if (cap) cap.remover(); renderer.setAnimationLoop(null); limpar(pivo); placa.material.map.dispose(); [...B.map(b => b.p), fp, lp].forEach(p => p.tex.dispose()); renderer.dispose(); ov.remove(); aoSair(m);
  }
  return { sair };
}
