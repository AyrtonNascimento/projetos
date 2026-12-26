/* =========================================================
   GeoMol Quest · Realidade Virtual (RV)
   Três modos, sempre identificados na tela:
   • Óculos VR Box / Cardboard: tela dividida (uma imagem por olho, THREE.StereoCamera) e
     rastreamento da cabeça pelo giroscópio do celular (DeviceOrientation). Sem sensor, a molécula gira sozinha.
   • Visor de RV (WebXR immersive-vr): Quest, Pico e outros visores com navegador compatível.
   • Tela inteira sem óculos: uma imagem só, com giroscópio ou arrastando o dedo.
   Menu pelo OLHAR (para quem está com o celular dentro dos óculos): olhe para baixo e mire o ponto
   (a "mira") num botão; segurando o olhar ~1,2 s o botão é acionado. Troca a molécula, liga/desliga pares
   isolados, ângulos, poliedros, rótulos, giro e a ficha (AXE, geometrias, ângulos, polaridade). O botão
   da caixa (toque na tela) ou o gatilho do controle acionam na hora o botão mirado; dois toques recentralizam.
   ========================================================= */
import * as THREE from "three";
import { Visor, construirGrupo, descricao } from "./visor3d.js";
import { $, esc, toast, semMovimento } from "./util.js";
import { suporta3D } from "./lab.js";
import { capturarVisor, MARCA_CAP } from "./captura-gm.js?v=3";
import { barraCaptura } from "../../captura.js?v=6";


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
          <li>Gire a cabeça para olhar em volta. <b>Olhe para baixo</b>: lá está o <b>menu</b>. Mire o <b>ponto branco</b> do centro da visão num botão e <b>segure o olhar</b> até o círculo amarelo fechar: o botão é acionado, sem tirar o celular dos óculos.</li>
          <li>No menu: <b>◀ ▶</b> troca a molécula; <b>Pares isolados</b>, <b>Ângulos</b>, <b>Poliedro</b>, <b>Rótulos</b> e <b>Girar</b> mudam o que aparece; <b>Ficha</b> mostra, à sua direita, AXE, geometrias, ângulos e polaridade.</li>
          <li>O botão da caixa (toque na tela) aciona na hora o botão mirado. <b>Dois toques</b> rápidos trazem a molécula para a sua frente. Para sair, mire <b>Sair da RV</b>, toque no <b>✕</b> no alto ou use o botão voltar.</li>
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
  const capPrev = capturarVisor($("#rvPrev"), prev, () => `geomol-${mol.id}-3d`);
  $("#rvMol").onchange = e => { mol = ctx.molecula(e.target.value); history.replaceState(null, "", "#/rv/" + mol.id); mostrarPrev(); };

  suportaXRVR().then(ok => {
    const b = $("#rvXR"); if (!b) return;
    b.disabled = !ok;
    $("#rvXRtxt").textContent = ok ? "Para visores com navegador (Quest, Pico…). Mire com o olhar e segure, ou use o gatilho."
                                   : "Este navegador não oferece RV imersiva (WebXR). Use o modo VR Box.";
  });

  let sessao = null;
  const abrir = modo => {
    if (sessao) return;
    capPrev.parar();
    prev.renderer.setAnimationLoop(null); // libera a GPU enquanto a RV está aberta
    sessao = iniciarRV(D.moleculas, mol, modo, ultima => {
      sessao = null; prev.renderer.setAnimationLoop(() => prev.quadro());
      if (ultima && ultima.id !== mol.id) { mol = ultima; $("#rvMol").value = mol.id; history.replaceState(null, "", "#/rv/" + mol.id); mostrarPrev(); }
    });
    G.registrar("ra", { real: true });
  };
  $("#rvBox").onclick = () => abrir("caixa");
  $("#rvTela").onclick = () => abrir("tela");
  $("#rvXR").onclick = () => abrir("xr");

  return { desmontar(){ if (sessao) sessao.sair(); capPrev.remover(); prev.destruir(); } };
}

/* -------- sessão de RV -------- */
const NUM = (v, d = 1) => v == null ? "–" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: d });
const OLHAR_S = 1.2;           // segundos mirando um botão para acioná-lo
const ANG = [false, "ideal", "ambos"], ANG_TXT = ["não", "ideal", "ideal e real"];
const POL = ["nenhum", "eletronico", "molecular"], POL_TXT = ["nenhum", "eletrônico", "molecular"];

/* textura de canvas para um painel 3D */
function painelCanvas(w, h){
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { cv, g: cv.getContext("2d"), tex };
}
function retRedondo(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const FONTE = "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif";

function iniciarRV(lista, molInicial, modo, aoSair){
  const estereo = modo === "caixa", xr = modo === "xr";
  let idx = Math.max(0, lista.findIndex(m => m.id === molInicial.id));
  let mol = lista[idx];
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

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !xr });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = "rv-canvas";
  ov.prepend(renderer.domElement);
  // foto e vídeo da RV (só administrador; no visor WebXR o navegador não deixa copiar a imagem)
  const cap = xr ? null : barraCaptura(ov, () => ({ canvas: renderer.domElement, ...(estereo ? {} : { renderer, camera, imersiva: true }), fundo: "#14213D" }), () => `geomol-${mol.id}-rv-${estereo ? "vrbox" : "tela"}`, { classe: "cap-rv", marca: MARCA_CAP });

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x14213D);
  cena.add(new THREE.HemisphereLight(0xeaf2ff, 0x202a44, 1.25));
  const luz = new THREE.DirectionalLight(0xffffff, 1.6); luz.position.set(4, 6, 8); cena.add(luz);
  const luz2 = new THREE.DirectionalLight(0x9fc4ff, 0.6); luz2.position.set(-6, -2, -4); cena.add(luz2);
  // chão quadriculado (referência de profundidade, alivia o enjoo)
  const chao = new THREE.GridHelper(40, 40, 0x3a5aa0, 0x243866); chao.position.y = xr ? 0 : -4; cena.add(chao);

  /* "mundo" em unidades da cena (estudante na origem, olhando para -z). No visor WebXR ele é
     reduzido e posto na altura dos olhos: 1 unidade ≈ 16 cm. */
  const mundo = new THREE.Group(); cena.add(mundo);
  if (xr) { mundo.position.set(0, 1.5, 0); mundo.scale.setScalar(0.16); }
  const suporte = new THREE.Group(), pivo = new THREE.Group();
  suporte.add(pivo); suporte.position.set(0, 0, -9); mundo.add(suporte);

  /* estado do que aparece */
  const est = { pares: true, rotulos: true, ang: 0, pol: 0, ficha: true, giro: !semMovimento() };
  const montarMol = () => {
    pivo.clear();
    pivo.add(construirGrupo(mol, { pares: est.pares, rotulos: est.rotulos, angulos: ANG[est.ang], poliedro: POL[est.pol], dipolo: false, estilo: "bolas" }));
  };

  const camera = new THREE.PerspectiveCamera(estereo ? 80 : 65, 1, 0.05, 300);
  cena.add(camera);
  const stereo = new THREE.StereoCamera(); stereo.eyeSep = 0.28;

  const msgs = [...ov.querySelectorAll(".rv-msg")];
  let tMsg = 0;
  const aviso = t => { msgs.forEach(m => { m.textContent = t; m.classList.add("vis"); }); clearTimeout(tMsg); tMsg = setTimeout(() => msgs.forEach(m => m.classList.remove("vis")), 3200); };

  /* ---------- menu pelo olhar (abaixo da molécula) ---------- */
  const menu = new THREE.Group(); menu.position.set(0, -3.1, -5.3); mundo.add(menu);
  menu.rotation.x = -Math.atan2(3.1, 5.3); // virado para o estudante
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(4.65, 2.62), new THREE.MeshBasicMaterial({ color: 0x0b1530, transparent: true, opacity: 0.82 }));
  fundo.position.z = -0.02; menu.add(fundo);
  const botoes = [];
  const BW = 1.42, BH = 0.5, GX = 0.1, GY = 0.1;
  function botao(col, lin, larg, rotulo, valor, cor, acao){
    const w = BW * larg + GX * (larg - 1);
    const p = painelCanvas(Math.round(380 * larg), 134);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, BH), new THREE.MeshBasicMaterial({ map: p.tex, transparent: true }));
    const x0 = -(3 * BW + 2 * GX) / 2;
    mesh.position.set(x0 + col * (BW + GX) + w / 2, 0.9 - lin * (BH + GY), 0);
    menu.add(mesh);
    const b = { mesh, p, rotulo, valor, cor, acao, hover: false };
    b.desenhar = () => {
      const { g, cv } = p, W = cv.width, H = cv.height;
      g.clearRect(0, 0, W, H);
      retRedondo(g, 4, 4, W - 8, H - 8, 26);
      g.fillStyle = b.hover ? "#ffffff" : (acao ? cor : "rgba(255,255,255,.08)"); g.fill();
      g.lineWidth = 6; g.strokeStyle = b.hover ? cor : "rgba(255,255,255,.55)"; g.stroke();
      const txt = b.hover ? "#14213D" : "#ffffff";
      const v = typeof valor === "function" ? valor() : valor;
      g.fillStyle = txt; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `800 ${v ? 40 : 46}px ${FONTE}`;
      g.fillText(typeof rotulo === "function" ? rotulo() : rotulo, W / 2, v ? H * 0.36 : H / 2, W - 30);
      if (v) { g.font = `700 32px ${FONTE}`; g.globalAlpha = 0.92; g.fillText(v, W / 2, H * 0.72, W - 30); g.globalAlpha = 1; }
      p.tex.needsUpdate = true;
    };
    b.desenhar(); mesh.userData.botao = b; if (acao) botoes.push(b);
    return b;
  }
  const trocarMol = passo => {
    idx = (idx + passo + lista.length) % lista.length; mol = lista[idx];
    montarMol(); desenharFicha(); tudo(); aviso(`${mol.formula} · ${mol.nome}`);
  };
  const B = [
    botao(0, 0, 1, "◀ Anterior", "molécula", "#6C5CE7", () => trocarMol(-1)),
    botao(1, 0, 1, () => mol.formula, () => `${idx + 1} de ${lista.length}`, "#14213D", null),
    botao(2, 0, 1, "Próxima ▶", "molécula", "#6C5CE7", () => trocarMol(1)),
    botao(0, 1, 1, "Pares isolados", () => est.pares ? "sim" : "não", "#0E9F8E", () => { est.pares = !est.pares; montarMol(); }),
    botao(1, 1, 1, "Ângulos", () => ANG_TXT[est.ang], "#FF6B4A", () => { est.ang = (est.ang + 1) % ANG.length; montarMol(); }),
    botao(2, 1, 1, "Poliedro", () => POL_TXT[est.pol], "#F2559A", () => { est.pol = (est.pol + 1) % POL.length; montarMol(); }),
    botao(0, 2, 1, "Rótulos", () => est.rotulos ? "sim" : "não", "#2F9BF0", () => { est.rotulos = !est.rotulos; montarMol(); }),
    botao(1, 2, 1, "Girar", () => est.giro ? "sim" : "não", "#D98E04", () => { est.giro = !est.giro; }),
    botao(2, 2, 1, "Ficha ℹ", () => est.ficha ? "à direita →" : "escondida", "#8338EC", () => { est.ficha = !est.ficha; ficha.visible = est.ficha; }),
    botao(0, 3, 1, "🎯 Centralizar", "", "#14A44D", () => { recentrar(); pivo.rotation.set(0, 0, 0); }),
    botao(1, 3, 2, "✕ Sair da RV", "", "#E5484D", () => sair())
  ];
  function tudo(){ B.forEach(b => b.desenhar()); }
  B.forEach(b => { const a = b.acao; if (a) b.acao = () => { a(); tudo(); }; });

  /* dica sob a molécula */
  const dica = (() => {
    const p = painelCanvas(640, 90), g = p.g;
    g.fillStyle = "rgba(255,255,255,.85)"; g.font = `800 40px ${FONTE}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("⬇ olhe para baixo: menu", 320, 45); p.tex.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.34), new THREE.MeshBasicMaterial({ map: p.tex, transparent: true }));
    m.position.set(0, -1.75, -6); mundo.add(m); return m;
  })();

  /* ---------- logo do GEPTEC ao fundo, acima e atrás da molécula ---------- */
  const logo = (() => {
    const p = painelCanvas(1024, 480), g = p.g;
    const fundo = () => { g.clearRect(0, 0, 1024, 480); retRedondo(g, 6, 6, 1012, 468, 48); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 10; g.strokeStyle = "#8338EC"; g.stroke(); p.tex.needsUpdate = true; };
    fundo();
    const img = new Image();
    img.onload = () => { fundo(); const w = 904, h = w * img.height / img.width; g.drawImage(img, 60, (480 - h) / 2, w, h); p.tex.needsUpdate = true; };
    img.src = new URL("../geptec-horizontal.png", import.meta.url).href;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6 * 480 / 1024), new THREE.MeshBasicMaterial({ map: p.tex, transparent: true }));
    m.position.set(0, 5.3, -15); m.lookAt(0, 0, 0); mundo.add(m);
    return { p };
  })();

  /* ---------- ficha da molécula (à direita) ---------- */
  const fp = painelCanvas(1024, 900);
  const ficha = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.87), new THREE.MeshBasicMaterial({ map: fp.tex, transparent: true }));
  ficha.position.set(6.3, 0.2, -6.6); ficha.rotation.y = Math.atan2(-6.3, 6.6); mundo.add(ficha);
  function desenharFicha(){
    const g = fp.g, W = 1024, H = 900;
    g.clearRect(0, 0, W, H);
    retRedondo(g, 6, 6, W - 12, H - 12, 40); g.fillStyle = "rgba(11,21,48,.9)"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#8338EC"; g.stroke();
    g.textAlign = "left"; g.textBaseline = "top"; g.fillStyle = "#fff";
    g.font = `800 64px ${FONTE}`; g.fillText(mol.formula, 48, 40, W - 96);
    g.font = `700 38px ${FONTE}`; g.fillStyle = "#cfd8ff"; g.fillText(mol.nome, 48, 116, W - 96);
    const c = mol.centros && mol.centros[0];
    const L = [];
    if (c && !mol.multicentro) {
      L.push(["AXE", `${mol.axe || "–"} · central ${mol.atomos[c.atomo].el}`]);
      L.push(["Ligantes · pares isolados", `${c.n} · ${c.E || 0}${c.radical ? " · 1 e⁻ desemparelhado" : ""}`]);
      if (mol.geo_eletronica) L.push(["Geometria eletrônica", mol.geo_eletronica.nome]);
      if (mol.geo_molecular) L.push(["Geometria molecular", mol.geo_molecular.nome]);
    } else if (mol.centros) mol.centros.filter(cc => cc.geo_molecular).slice(0, 3).forEach(cc => L.push([`Em torno do ${mol.atomos[cc.atomo].el} (${cc.axe})`, cc.geo_molecular.nome]));
    (mol.angulos || []).slice(0, 3).forEach(a => L.push([`Ângulo ${a.rotulo}`, `${NUM(a.ideal)}° ideal${a.experimental != null ? ` · ${NUM(a.experimental)}° real` : ""}`]));
    if (mol.polaridade) L.push(["Polaridade", mol.polaridade.polar === null ? "íon (não se aplica)" : mol.polaridade.polar ? `polar${mol.polaridade.dipolo_D != null ? ` · ${NUM(mol.polaridade.dipolo_D, 2)} D` : ""}` : "apolar"]);
    let y = 196;
    L.slice(0, 8).forEach(([k, v], i) => {
      g.fillStyle = ["#0E9F8E", "#FF6B4A", "#2F9BF0", "#F2559A", "#FFC845", "#7CB518", "#00B4D8", "#FF8A00"][i];
      retRedondo(g, 48, y + 8, 14, 64, 7); g.fill();
      g.fillStyle = "#9fb0e0"; g.font = `700 30px ${FONTE}`; g.fillText(k, 80, y, W - 130);
      g.fillStyle = "#fff"; g.font = `800 38px ${FONTE}`; g.fillText(v, 80, y + 36, W - 130);
      y += 86;
    });
    fp.tex.needsUpdate = true;
  }
  montarMol(); desenharFicha();

  /* ---------- mira (ponto no centro da visão) com anel de progresso ---------- */
  const mira = new THREE.Group();
  const matMira = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false });
  const ponto = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), matMira(0xffffff));
  const aro = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.075, 40), matMira(0xffffff)); aro.material.opacity = 0.55;
  const SEG = 40, progGeo = new THREE.RingGeometry(0.055, 0.085, SEG, 1, Math.PI / 2, Math.PI * 2);
  const prog = new THREE.Mesh(progGeo, matMira(0xFFC845));
  [ponto, aro, prog].forEach(m => { m.renderOrder = 999; mira.add(m); });
  prog.geometry.setDrawRange(0, 0);
  cena.add(mira);

  const ray = new THREE.Raycaster(), camPos = new THREE.Vector3(), camDir = new THREE.Vector3(), camQ = new THREE.Quaternion();
  let mirado = null, tMira = 0, travado = null; // travado: botão recém-acionado (só volta a valer depois de sair dele)
  const alvos = () => B.filter(b => b.acao).map(b => b.mesh);
  function acionar(b){ if (!b) return; b.acao(); travado = b; tMira = 0; prog.geometry.setDrawRange(0, 0); aviso(`${(typeof b.rotulo === "function" ? b.rotulo() : b.rotulo).replace(/[◀▶]/g, "").trim()}${b.valor ? ": " + (typeof b.valor === "function" ? b.valor() : b.valor) : ""}`); }
  function olhar(dt){
    const cam = xr ? renderer.xr.getCamera() : camera;
    cam.getWorldPosition(camPos); cam.getWorldDirection(camDir); cam.getWorldQuaternion(camQ);
    ray.set(camPos, camDir);
    const hit = ray.intersectObjects(alvos(), false)[0];
    const b = hit ? hit.object.userData.botao : null;
    const escala = xr ? 0.16 : 1;
    const dist = hit ? hit.distance - 0.02 * escala : 6 * escala;
    mira.position.copy(camPos).addScaledVector(camDir, dist);
    mira.quaternion.copy(camQ); mira.scale.setScalar(dist / 5);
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
    ponto.material.color.set(b ? 0xFFC845 : 0xffffff);
  }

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

  /* toques: 1 toque aciona o botão mirado (ou o tocado, sem óculos) · 2 toques recentralizam · arrastar gira */
  let tToque = 0, toques = 0, arrasto = null, ultimoToque = null;
  const el = renderer.domElement;
  const botaoNoPonto = (x, y) => { // sem óculos: o dedo pode tocar o botão direto
    if (estereo) return null;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
    const h = ray.intersectObjects(alvos(), false)[0];
    return h ? h.object.userData.botao : null;
  };
  el.addEventListener("pointerdown", e => { arrasto = { x: e.clientX, y: e.clientY, rx: pivo.rotation.x, ry: pivo.rotation.y, mov: false }; });
  el.addEventListener("pointermove", e => {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) arrasto.mov = true;
    if (arrasto.mov) { pivo.rotation.y = arrasto.ry + dx * 0.01; pivo.rotation.x = arrasto.rx + dy * 0.01; }
  });
  el.addEventListener("pointerup", e => {
    const mov = arrasto && arrasto.mov; arrasto = null;
    if (mov) return;
    const direto = botaoNoPonto(e.clientX, e.clientY);
    if (direto) { acionar(direto); return; }
    if (mirado && mirado !== travado) { acionar(mirado); return; }
    toques++; clearTimeout(tToque);
    tToque = setTimeout(() => { if (toques >= 2) { recentrar(); aviso("Molécula centralizada"); } else aviso("Olhe para baixo e mire um botão do menu"); toques = 0; }, 320);
  });
  const tecla = e => {
    const k = e.key.toLowerCase(), acha = r => B.find(b => typeof b.rotulo === "string" && b.rotulo.includes(r));
    if (e.key === "Escape") sair();
    else if (e.key === "ArrowRight") acionar(B[2]);
    else if (e.key === "ArrowLeft") acionar(B[0]);
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (mirado) acionar(mirado); }
    else if (k === "r") recentrar();
    else if (k === "p") acionar(acha("Pares"));
    else if (k === "a") acionar(acha("Ângulos"));
    else if (k === "l") acionar(acha("Poliedro"));
    else if (k === "i") acionar(acha("Ficha"));
    else if (k === "g") acionar(acha("Girar"));
  };
  document.addEventListener("keydown", tecla);

  const redim = () => {
    const w = ov.clientWidth || innerWidth, h = ov.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = estereo ? (w / 2) / h : w / h;
    // sem óculos, com o celular em pé: abre o campo de visão para o menu inteiro caber na largura (≈54° na horizontal)
    if (!estereo) camera.fov = Math.min(100, Math.max(65, 2 * Math.atan(Math.tan(27 * Math.PI / 180) / camera.aspect) * 180 / Math.PI));
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", redim); redim();

  const relogio = new THREE.Clock();
  const quadro = () => {
    const dt = Math.min(0.1, relogio.getDelta());
    if (est.giro) pivo.rotation.y += 0.004;
    if (!xr) {
      if (ori) { calcBruto(); if (!centrado) recentrar(); camera.quaternion.copy(qCentro).multiply(qBruto); }
      else camera.rotation.set(-0.3, 0, 0); // sem giroscópio: inclina um pouco para o menu caber na tela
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

  let sessaoXR = null, saiu = false;
  if (xr) {
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType("local-floor");
    navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }).then(s => {
      sessaoXR = s;
      renderer.xr.setSession(s);
      s.addEventListener("end", () => sair());
      [0, 1].forEach(i => renderer.xr.getController(i).addEventListener("select", () => { if (mirado) acionar(mirado); }));
      cena.add(renderer.xr.getController(0), renderer.xr.getController(1));
      aviso("Mire um botão com o olhar e segure (ou aperte o gatilho).");
    }).catch(e => { toast("Não foi possível abrir a RV no visor: " + esc(e.message || e), "erro"); sair(); });
  }
  renderer.setAnimationLoop(quadro);

  const aoSairTela = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && estereo && !xr) sair(); };
  document.addEventListener("fullscreenchange", aoSairTela);
  document.addEventListener("webkitfullscreenchange", aoSairTela);
  ov.querySelector(".rv-sair").onclick = () => sair();
  aviso(`${mol.formula} · olhe para baixo para o menu e mire um botão`);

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
    if (cap) cap.remover();
    renderer.setAnimationLoop(null);
    B.forEach(b => b.p.tex.dispose()); fp.tex.dispose(); logo.p.tex.dispose();
    renderer.dispose();
    ov.remove();
    aoSair(mol);
  }
  return { sair };
}
