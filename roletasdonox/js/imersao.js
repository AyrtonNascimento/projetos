/* Roletas do NOX · Realidade Aumentada e Realidade Virtual de Onde está o NOX?
   RA: na mesa (WebXR no Android), no iPhone (Quick Look) ou com a câmera de fundo. RV: óculos de celular, visor ou tela inteira.
   Cada modo só fica liberado onde funciona de verdade. A imagem da câmera não sai do aparelho. */
import * as THREE from "three";
import { $, $$, esc, toast } from "../../geometriamolecular/js/util.js";
import { barraCaptura } from "../../captura.js?v=6";
import { Modelo, luzes } from "./mundo3d.js";
import { criarObjeto } from "./objetos3d.js";
import { limpar } from "./cena3d.js";
import { LUGARES, COISAS } from "./nox/mundo.js";
import { calmo } from "./festa.js";
import { falar, calar, temVoz } from "./voz.js";

const MARCA = "Roletas do NOX · GEPTEC/IFAL", FT = "Archivo,'Segoe UI',system-ui,sans-serif", lugarDe = c => LUGARES.find(l => l.id === c.lugar), limpo = t => String(t).replace(/<[^>]+>/g, "");
const prazo = p => Promise.race([p, new Promise(r => setTimeout(() => r(false), 2500))]).catch(() => false), TEM = {}, xrTem = m => TEM[m] = TEM[m] || (navigator.xr ? prazo(navigator.xr.isSessionSupported(m)) : Promise.resolve(false));
export const fraseCompleta = (c, nox) => `${c.nome}. ${c.texto} ${c.aviso ? "Atenção. " + c.aviso : ""} ${nox ? c.frases.join(" ") : ""}`;

/* a escolha do modo: diz o que cada um pede e por que não funciona aqui */
export async function escolher(tipo, c, { nox, vista, aoVoltar }){
  const foco = document.activeElement, d = document.createElement("dialog"); d.className = "im-d"; d.setAttribute("aria-labelledby", "imT"); d.innerHTML = `<h2 id="imT">${tipo === "ra" ? "Ver em Realidade Aumentada" : "Ver em Realidade Virtual"}</h2><p>Verificando o aparelho…</p>`; document.body.appendChild(d); d.showModal();
  let viva = null, aberta = true; const fechar = () => { aberta = false; if (d.open) d.close(); d.remove(); }; d.addEventListener("cancel", () => { fechar(); aoVoltar(c); }); d.addEventListener("click", e => { if (e.target === d) { fechar(); aoVoltar(c); } });
  const modo = (k, t, ok, sim, nao) => `<button type="button" class="modo" data-m="${k}" ${ok ? "" : "disabled"}><b>${t}</b><small>${ok ? sim : "Não funciona aqui. " + nao}</small></button>`; let html;
  if (tipo === "ra") {
    const cam = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), ql = (() => { try { return document.createElement("a").relList.supports("ar"); } catch (e) { return false; } })(), xr = await xrTem("immersive-ar");
    html = `<p>Coloque <b>${c.nome}</b> no lugar onde você está.</p><div class="modos">${modo("xr", "Na mesa ou no chão", xr, "Toque no lugar e ande em volta. A reação também funciona.", "Pede um celular Android com o Chrome e o Google Play Services para RA.")}${modo("ql", "Na mesa, no iPhone ou iPad", ql, "Abre no visualizador do próprio aparelho. A cena vai parada.", "Pede iPhone ou iPad com o Safari.")}${modo("cam", "Com a câmera de fundo", cam, "A câmera aparece atrás. O objeto não fica preso ao lugar.", isSecureContext ? "Este navegador não dá acesso à câmera." : "A câmera só abre em página HTTPS.")}</div><p class="dica">A imagem da câmera é usada só no seu aparelho. Nada é gravado nem enviado.</p>`;
  } else {
    const xr = await xrTem("immersive-vr"), giro = "DeviceOrientationEvent" in window && matchMedia("(pointer:coarse)").matches;
    html = `<p>Entre em uma sala com <b>${c.nome}</b> e as outras situações.</p><div class="modos">${modo("tela", "Tela inteira, sem óculos", true, "Arraste para girar e toque nos botões.")}${modo("caixa", "Óculos para celular", true, `Tipo Cardboard ou VR Box: uma imagem para cada olho. ${giro ? "Vire a cabeça para olhar em volta." : "Este aparelho não tem sensor de movimento."}`)}${modo("xr", "Visor de RV", xr, "Quest, Pico e outros. Mire com o olhar ou use o gatilho.", "Abra esta página no navegador de um visor de RV.")}</div>
      <details><summary>Como usar com os óculos</summary><ol><li>Encaixe o celular deitado, com a linha do meio alinhada às lentes.</li><li>Olhe para baixo para achar o menu. Mire o ponto em um botão e espere o anel fechar.</li><li>Olhe em volta: mire outra situação para abri-la.</li><li>Use por poucos minutos, com a pessoa sentada. Tire os óculos se sentir tontura.</li></ol></details><details><summary>Teclas</summary><p>← e → trocam a situação; O, objeto ou reação; T, tocar; R, resposta; G, girar; F, ficha; L, ler em voz alta; C, centralizar; Esc, sair.</p></details>`;
  }
  if (aberta) { d.innerHTML = `<h2 id="imT">${tipo === "ra" ? "Ver em Realidade Aumentada" : "Ver em Realidade Virtual"}</h2>${html}<p class="linha"><button type="button" class="btn" data-m="fechar">Voltar</button></p>`; (d.querySelector(".modo:not(:disabled)") || d.querySelector(".btn")).focus(); }
  const volta = u => { viva = null; if (foco && foco.isConnected) foco.focus(); aoVoltar(u || c); };
  $$("[data-m]", d).forEach(b => b.onclick = async () => {
    const k = b.dataset.m; if (k === "fechar") { fechar(); return aoVoltar(c); }
    try {
      if (k === "ql") { b.disabled = true; await quickLook(c, vista, nox); b.disabled = false; return; }
      fechar(); viva = tipo === "rv" ? abrirRV(c, k, { nox, vista }, volta) : k === "cam" ? await abrirCamera(c, { nox, vista }, volta) : await abrirMesa(c, { nox, vista }, volta);
    } catch (e) { b.disabled = false; fechar(); toast(`Não foi possível abrir: ${esc(e.name === "NotAllowedError" ? "a permissão foi negada." : e.name === "NotFoundError" ? "nenhuma câmera encontrada." : e.message || e)}`, "erro"); volta(); }
  });
  return { fechar(){ fechar(); if (viva) viva.sair(); } };
}

/* iPhone e iPad: o próprio aparelho mostra o arquivo USDZ, feito na hora */
export async function arquivoUSDZ(c, vista, nox){
  const { USDZExporter } = await import("../../geometriamolecular/vendor/three/addons/exporters/USDZExporter.js"), M = new Modelo(c, { nox }), cena = new THREE.Scene(); M.ver(vista); M.grupo.position.y = M.baixo() * 0.1; M.grupo.scale.setScalar(0.1);
  M.grupo.traverse(x => { if (x.material && x.material.side === THREE.DoubleSide) x.material.side = THREE.FrontSide; }); cena.add(M.grupo); cena.updateMatrixWorld(true); const dados = await new USDZExporter().parseAsync(cena); M.soltar(); return new Blob([dados], { type: "model/vnd.usdz+zip" });
}
async function quickLook(c, vista, nox){ const u = URL.createObjectURL(await arquivoUSDZ(c, vista, nox)), a = document.createElement("a"); a.rel = "ar"; a.href = u + "#allowsContentScaling=1"; a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }

/* botões comuns das duas RA */
const botoes = mover => `<div class="xr-bot"><button type="button" data-x="vista"></button><button type="button" data-x="tocar"></button><button type="button" data-x="girar">Girar</button><button type="button" data-x="menor" aria-label="Diminuir">−</button><button type="button" data-x="maior" aria-label="Aumentar">+</button>${mover ? '<button type="button" data-x="mover">Mover</button>' : ""}<button type="button" data-x="sair" class="sair">Sair</button></div>`;
const pintar = (ov, M) => { const v = $("[data-x=vista]", ov), t = $("[data-x=tocar]", ov), a = M.vista === "objeto" ? "Ver a reação" : "Ver o objeto", b = M.tocando ? "Pausar" : calmo() ? (M.f < 0.5 ? "Ver depois" : "Ver antes") : "Tocar"; if (v.textContent !== a) v.textContent = a; if (t.textContent !== b) t.textContent = b; t.hidden = M.vista === "objeto"; };

async function abrirCamera(c, { nox, vista }, volta){
  const fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }), ov = document.createElement("div"); ov.className = "xr-ov cam"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `Realidade Aumentada: ${c.nome}`);
  ov.innerHTML = `<video playsinline muted></video><p class="xr-status" role="status"><b>${c.nome}</b>. Arraste para girar. A câmera fica só no seu aparelho.</p><div class="xr-baixo">${botoes(false)}</div>`; document.body.appendChild(ov); const video = $("video", ov); video.srcObject = fluxo; video.play().catch(() => {});
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60), M = new Modelo(c, { nox }); R.setPixelRatio(Math.min(2, devicePixelRatio)); R.domElement.className = "xr-canvas"; video.after(R.domElement); luzes(cena); cena.add(M.grupo); M.ver(vista);
  let ry = vista === "objeto" ? -0.45 : 0, rx = 0.1, z = 1, p = null, saiu = false; const med = () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; med(); addEventListener("resize", med);
  R.domElement.onpointerdown = e => { p = [e.clientX, e.clientY]; }; R.domElement.onpointermove = e => { if (!p) return; ry += (e.clientX - p[0]) * 0.01; rx = Math.max(-1, Math.min(1.2, rx + (e.clientY - p[1]) * 0.008)); p = [e.clientX, e.clientY]; }; R.domElement.onpointerup = R.domElement.onpointercancel = () => { p = null; };
  const cap = barraCaptura(ov, () => ({ canvas: R.domElement, video }), () => `roletas-do-nox-${c.id}-ra`, { marca: MARCA });
  const acao = x => { if (x === "sair") return sair(); if (x === "vista") { M.ver(M.vista === "objeto" ? "reacao" : "objeto"); ry = M.vista === "objeto" ? -0.45 : 0; } if (x === "tocar") M.tocar(); if (x === "girar") ry += Math.PI / 6; if (x === "maior" || x === "menor") z = Math.max(0.4, Math.min(2.5, z * (x === "maior" ? 1.2 : 1 / 1.2))); pintar(ov, M); };
  ov.addEventListener("click", e => { const b = e.target.closest("[data-x]"); if (b) acao(b.dataset.x); }); const tecla = e => { if (e.key === "Escape") { e.preventDefault(); sair(); } else if (e.key === "Tab") prender(e, ov); }; document.addEventListener("keydown", tecla); let u = performance.now();
  R.setAnimationLoop(n => { const dt = Math.min(0.05, Math.max(0, (n - u) / 1000)); u = n; if (!calmo()) M.quadro(dt); pintar(ov, M); const m = Math.tan(cam.fov * Math.PI / 360); cam.position.z = 2.3 / m / Math.min(1, cam.aspect) / z; M.grupo.rotation.set(rx, ry, 0); R.render(cena, cam); });
  function sair(){ if (saiu) return; saiu = true; fluxo.getTracks().forEach(t => t.stop()); R.setAnimationLoop(null); removeEventListener("resize", med); document.removeEventListener("keydown", tecla); if (cap) cap.remover(); M.soltar(); R.dispose(); R.forceContextLoss(); ov.remove(); volta(); }
  pintar(ov, M); $("[data-x=vista]", ov).focus(); return { sair };
}
/* o foco do teclado não sai da cena */
function prender(e, ov){ const L = $$("button", ov).filter(b => b.offsetParent && !b.disabled), i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); (e.shiftKey ? L.at(-1) : L[0]).focus(); } }

/* Android: o objeto fica preso ao lugar tocado */
async function abrirMesa(c, { nox, vista }, volta){
  const PROCURE = "Aponte para a mesa ou o chão e mova o aparelho devagar. Quando o anel aparecer, toque na tela.", ov = document.createElement("div"); ov.className = "xr-ov"; ov.innerHTML = `<p class="xr-status" role="status">${PROCURE}</p><div class="xr-baixo">${botoes(true)}</div>`; document.body.appendChild(ov); ov.addEventListener("beforexrselect", e => { if (e.target.closest("button")) e.preventDefault(); });
  let S; try { S = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: ov } }); } catch (e) { ov.remove(); throw e; }
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true }), cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 40), M = new Modelo(c, { nox }), sup = new THREE.Group(); R.setPixelRatio(devicePixelRatio); R.setSize(innerWidth, innerHeight); R.xr.enabled = true; luzes(cena); sup.add(M.grupo); sup.visible = false; cena.add(sup); M.ver(vista);
  let e0 = 0.1, por = true, fonte = null, u = 0, saiu = false; const arrumar = () => { sup.scale.setScalar(e0); M.grupo.position.y = M.baixo(); pintar(ov, M); }; arrumar(); // 1 unidade = 10 cm: o objeto fica com uns 26 cm
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.09, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe100 })); anel.matrixAutoUpdate = false; anel.visible = false; cena.add(anel);
  const fim = () => { if (saiu) return; saiu = true; R.setAnimationLoop(null); try { if (fonte) fonte.cancel(); } catch (e) { /* já encerrada */ } M.soltar(); limpar(anel); R.dispose(); ov.remove(); volta(); }; S.addEventListener("end", fim);
  try { R.xr.setReferenceSpaceType("local"); await R.xr.setSession(S); fonte = await S.requestHitTestSource({ space: await S.requestReferenceSpace("viewer") }); } catch (e) { S.removeEventListener("end", fim); S.end().catch(() => {}); M.soltar(); R.dispose(); ov.remove(); throw e; }
  const mao = R.xr.getController(0), pe = new THREE.Vector3(); cena.add(mao); mao.addEventListener("select", () => { if (!anel.visible || !por) return; sup.position.setFromMatrixPosition(anel.matrix); R.xr.getCamera().getWorldPosition(pe); sup.rotation.y = Math.atan2(pe.x - sup.position.x, pe.z - sup.position.z); sup.visible = true; por = anel.visible = false; $(".xr-status", ov).textContent = `${c.nome}. Ande em volta. Use Mover para trocar de lugar.`; });
  ov.addEventListener("click", ev => { const b = ev.target.closest("[data-x]"); if (!b) return; const x = b.dataset.x; if (x === "sair") return S.end(); if (x === "vista") M.ver(M.vista === "objeto" ? "reacao" : "objeto"); if (x === "tocar") M.tocar(); if (x === "girar") M.grupo.rotation.y += Math.PI / 8; if (x === "maior" || x === "menor") e0 = Math.min(0.5, Math.max(0.03, e0 * (x === "maior" ? 1.25 : 0.8))); if (x === "mover") { por = true; $(".xr-status", ov).textContent = PROCURE; } arrumar(); });
  R.setAnimationLoop((t, q) => { const dt = Math.min(0.05, Math.max(0, (t - u) / 1000)); u = t; if (!calmo()) M.quadro(dt); pintar(ov, M); if (q && por && fonte) { const h = q.getHitTestResults(fonte)[0], pose = h && h.getPose(R.xr.getReferenceSpace()); anel.visible = !!pose; if (pose) anel.matrix.fromArray(pose.transform.matrix); } R.render(cena, cam); });
  return { sair: () => S.end().catch(() => {}) };
}

/* ---------- RV: uma sala com a situação à frente e as outras do mesmo lugar em volta. Mirar um botão por 1,2 s aciona ---------- */
const OLHAR = 1.2;
function tela(w, h){ const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return { cv, g: cv.getContext("2d"), tex }; }
const plano = (w, h, tex) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
function quebra(g, t, larg){ const L = []; let l = ""; t.split(" ").forEach(p => { const n = l ? l + " " + p : p; if (g.measureText(n).width > larg && l) { L.push(l); l = p; } else l = n; }); if (l) L.push(l); return L; }
function abrirRV(c, modo, { nox, vista }, volta){
  const estereo = modo === "caixa", xr = modo === "xr", olho = estereo || xr, DOE = window.DeviceOrientationEvent, sabe = new Set(nox ? [c.id] : []); let saiu = false, sXR = null, idx = COISAS.indexOf(c);
  const perm = estereo && DOE && typeof DOE.requestPermission === "function" ? DOE.requestPermission().catch(() => "denied") : Promise.resolve("granted"); // dentro do toque, sem await antes
  const ov = document.createElement("div"); ov.className = "rv-ov" + (estereo ? " estereo" : ""); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Realidade Virtual"); ov.innerHTML = `<button type="button" class="rv-sair" aria-label="Sair da Realidade Virtual">×</button>${estereo ? '<div class="rv-div" aria-hidden="true"></div>' : ""}<div class="rv-msg e" role="status"></div>${estereo ? '<div class="rv-msg d" aria-hidden="true"></div>' : ""}`; document.body.appendChild(ov);
  if (!xr) { const fs = ov.requestFullscreen || ov.webkitRequestFullscreen; if (fs) Promise.resolve(fs.call(ov)).then(() => estereo && screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {}); }
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !xr }), cv = R.domElement; R.setPixelRatio(Math.min(devicePixelRatio, 2)); cv.className = "rv-canvas"; ov.prepend(cv);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65, 1, 0.05, 300), par = new THREE.StereoCamera(); par.eyeSep = 0.28; cena.background = new THREE.Color(0x16356f); cena.fog = new THREE.Fog(0x16356f, 20, 48); luzes(cena); cena.add(cam);
  const chao = new THREE.GridHelper(80, 80, 0x7fb2ff, 0x3b62ad); chao.position.y = xr ? 0 : -4.6; cena.add(chao); // o chão dá a noção de distância e diminui o enjoo
  const cap = xr ? null : barraCaptura(ov, () => ({ canvas: cv, ...(estereo ? {} : { renderer: R, camera: cam, imersiva: true }), fundo: "#071231" }), () => `roletas-do-nox-${c.id}-rv`, { classe: "cap-rv", marca: MARCA });
  const mundo = new THREE.Group(); cena.add(mundo); if (xr) { mundo.position.set(0, 1.5, 0); mundo.scale.setScalar(0.16); }
  const pivo = new THREE.Group(), M = new Modelo(c, { nox }); pivo.add(M.grupo); pivo.scale.setScalar(1.75); mundo.add(pivo); M.ver(vista);
  const base = new THREE.Group(), topo = new THREE.MeshStandardMaterial({ roughness: 0.5 }); { const a = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.18, 56), topo), b = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 3.1, 0.14, 56), new THREE.MeshStandardMaterial({ color: 0xf4f8ff })); b.position.y = -0.16; base.add(a, b); } mundo.add(base);
  const est = { giro: !calmo(), ficha: true }, estreita = () => !olho && cam.aspect < 1.2, msgs = $$(".rv-msg", ov); let tMsg = 0; const aviso = t => { msgs.forEach(x => { x.textContent = t; x.classList.add("vis"); }); clearTimeout(tMsg); tMsg = setTimeout(() => msgs.forEach(x => x.classList.remove("vis")), 3200); };

  /* menu */
  const menu = new THREE.Group(); mundo.add(menu); const fundo = new THREE.Mesh(new THREE.PlaneGeometry(4.65, 2.62), new THREE.MeshBasicMaterial({ color: 0x071231, fog: false })); fundo.position.z = -0.02; menu.add(fundo); const BW = 1.42, BH = 0.5, G = 0.1;
  const botao = (col, lin, larg, rot, val, acao) => { const w = BW * larg + G * (larg - 1), p = tela(Math.round(380 * larg), 134), mesh = plano(w, BH, p.tex), b = { mesh, p, rot, val, acao, sobre: false }; mesh.position.set(-(3 * BW + 2 * G) / 2 + col * (BW + G) + w / 2, 0.9 - lin * (BH + G), 0); mesh.userData.b = b; menu.add(mesh);
    b.desenhar = () => { const { g, cv: k } = p, W = k.width, H = k.height, v = val && val(); g.clearRect(0, 0, W, H); g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, 20); g.fillStyle = !acao ? "#071231" : b.sobre ? "#ffe100" : "#f4f8ff"; g.fill(); const cor = acao ? "#10161a" : "#ffffff"; g.fillStyle = cor; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${v ? 40 : 44}px ${FT}`; g.fillText(rot, W / 2, v ? H * 0.36 : H / 2, W - 30); if (v) { g.font = `600 32px ${FT}`; g.fillText(v, W / 2, H * 0.72, W - 30); } p.tex.needsUpdate = true; }; return b; };
  const ir = i => { idx = (i + COISAS.length) % COISAS.length; c = COISAS[idx]; M.nox = sabe.has(c.id); M.trocar(c); girar0(); vizinhos(); desenharFicha(); porFicha(); }, girar0 = () => { pivo.rotation.set(0, M.vista === "objeto" ? -0.45 : 0, 0); };
  const B = [botao(0, 0, 1, "Anterior", null, () => ir(idx - 1)), botao(1, 0, 1, "Situação", () => `${idx + 1} de ${COISAS.length}`, null), botao(2, 0, 1, "Próxima", null, () => ir(idx + 1)),
    botao(0, 1, 1, "Mostrar", () => M.vista === "objeto" ? "objeto" : "reação", () => { M.ver(M.vista === "objeto" ? "reacao" : "objeto"); girar0(); }), botao(1, 1, 1, "Tocar", () => "a reação", () => { if (M.vista === "objeto") { M.ver("reacao"); girar0(); } M.tocar(); }), botao(2, 1, 1, "Resposta", () => M.nox ? "à mostra" : "escondida", () => { M.nox = !M.nox; sabe[M.nox ? "add" : "delete"](c.id); M.pose(); desenharFicha(); }),
    botao(0, 2, 1, "Girar", () => est.giro ? "sim" : "não", () => { est.giro = !est.giro; }), botao(1, 2, 1, "Ficha", () => est.ficha ? "à mostra" : "escondida", () => { est.ficha = !est.ficha; porFicha(); }), botao(2, 2, 1, "Centralizar", null, () => { recentrar(); girar0(); }),
    botao(0, 3, 1, "Ouvir", null, () => { if (temVoz()) falar(fraseCompleta(c, M.nox)); }), botao(1, 3, 2, "Sair da RV", null, () => sair())], tudo = () => B.forEach(b => b.desenhar());

  /* as outras situações do mesmo lugar ficam em volta: mirar uma delas abre */
  const roda = new THREE.Group(); mundo.add(roda); let lugar = "", alvos = []; const fixos = B.filter(b => b.acao).map(b => b.mesh);
  function vizinhos(){
    const l = lugarDe(c); topo.color.set(l.cor); if (!olho) { alvos = fixos; return; } limpar(roda); roda.clear(); lugar = l.id; const V = COISAS.filter(x => x.lugar === lugar && x !== c), ang = [-62, -105, 105, 150];
    alvos = [...fixos, ...V.map((x, i) => { const g = new THREE.Group(), w = ang[i] * Math.PI / 180, o = criarObjeto(x.id), p = tela(640, 110), n = plano(3.4, 0.585, p.tex), a = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })), t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.14, 40), new THREE.MeshStandardMaterial({ color: l.cor }));
      p.g.fillStyle = "#071231"; p.g.beginPath(); p.g.roundRect(2, 2, 636, 106, 30); p.g.fill(); p.g.fillStyle = "#fff"; p.g.font = `800 44px ${FT}`; p.g.textAlign = "center"; p.g.textBaseline = "middle"; p.g.fillText(x.nome, 320, 57, 600); n.position.y = 2; t.position.y = -o.userData.baixo - 0.08; g.add(o, n, a, t); g.position.set(Math.sin(w) * 8.5, 0, -Math.cos(w) * 8.5); g.rotation.y = -w; roda.add(g); a.userData.b = { mesh: a, rot: x.nome, desenhar(){ n.scale.setScalar(this.sobre ? 1.2 : 1); }, acao: () => ir(COISAS.indexOf(x)) }; return a; })];
  }

  /* ficha: à direita; em tela estreita, em cima */
  const fp = tela(1024, 900), ficha = plano(4.4, 3.87, fp.tex); mundo.add(ficha);
  function porFicha(){
    ficha.visible = est.ficha; if (estreita()) { ficha.position.set(0, 5.3, -10); ficha.rotation.set(0.3, 0, 0); pivo.position.set(0, est.ficha ? -0.2 : 1, -9); menu.position.set(0, -4.4, -6.6); } else if (olho) { ficha.position.set(6.3, 0.2, -6.6); ficha.rotation.set(0, Math.atan2(-6.3, 6.6), 0); pivo.position.set(0, 0.6, -9); menu.position.set(0, -3.1, -5.3); } else { ficha.position.set(5.1, 0.7, -8.2); ficha.rotation.set(0, Math.atan2(-5.1, 8.2), 0); pivo.position.set(-0.6, 0.9, -9); menu.position.set(0, -3.1, -5.3); }
    menu.rotation.x = -Math.atan2(-menu.position.y, -menu.position.z); const k = olho ? 1.75 : 1.5; pivo.scale.setScalar(k); base.visible = M.vista === "objeto"; base.position.set(pivo.position.x, pivo.position.y - M.baixo() * k - 0.1, pivo.position.z); if (!xr) chao.position.y = estreita() ? -7 : -4.6;
  }
  function desenharFicha(){
    const g = fp.g; g.clearRect(0, 0, 1024, 900); g.beginPath(); g.roundRect(0, 0, 1024, 900, 34); g.fillStyle = "#f4f8ff"; g.fill(); g.fillStyle = lugarDe(c).cor; g.beginPath(); g.roundRect(0, 0, 1024, 26, [34, 34, 0, 0]); g.fill(); g.textAlign = "left"; g.textBaseline = "top"; let y = 56;
    const bloco = (t, tam, peso, cor = "#10161a", max = 6) => { g.fillStyle = cor; g.font = `${peso} ${tam}px ${FT}`; quebra(g, limpo(t), 924).slice(0, max).forEach(l => { g.fillText(l, 50, y, 924); y += tam * 1.26; }); y += 20; };
    bloco(c.nome, 60, 800, "#10161a", 2); bloco(c.eq, 42, 700, "#0c429c", 2); bloco(c.aviso ? "Atenção. " + c.aviso : c.texto, 36, 500); if (M.nox) c.frases.forEach(f => { if (y < 820) bloco(f, 36, 650, "#10161a", Math.floor((880 - y) / 45)); }); else bloco("Quem se oxida? Pense e depois mostre a resposta.", 36, 700, "#7a1510", 2); fp.tex.needsUpdate = true;
  }

  /* mira com anel de progresso */
  const mira = new THREE.Group(), mk = k => new THREE.MeshBasicMaterial({ color: k, transparent: true, depthTest: false, fog: false }), prog = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.09, 40, 1, Math.PI / 2, Math.PI * 2), mk(0xffe100)); [new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), mk(0xffffff)), new THREE.Mesh(new THREE.RingGeometry(0.03, 0.042, 30), mk(0x10161a)), prog].forEach((x, i) => { x.renderOrder = 998 + i; mira.add(x); }); prog.geometry.setDrawRange(0, 0); cena.add(mira); mira.visible = olho;
  const raio = new THREE.Raycaster(), cp = new THREE.Vector3(), cd = new THREE.Vector3(); let mirado = null, tM = 0, travado = null;
  const acionar = b => { if (!b) return; travado = b; tM = 0; prog.geometry.setDrawRange(0, 0); const antes = c; b.acao(); if (saiu) return; porFicha(); tudo(); aviso(c !== antes ? c.nome : `${b.rot}${b.val ? ": " + b.val() : ""}`); if (!alvos.includes(b.mesh)) mirado = travado = null; };
  function olhar(dt){ if (!olho) return; const k = xr ? R.xr.getCamera() : cam, e = xr ? 0.16 : 1; k.getWorldPosition(cp); k.getWorldDirection(cd); raio.set(cp, cd); const h = raio.intersectObjects(alvos, false)[0], b = h ? h.object.userData.b : null, d = h ? h.distance - 0.02 * e : 6 * e; mira.position.copy(cp).addScaledVector(cd, d); k.getWorldQuaternion(mira.quaternion); mira.scale.setScalar(d / 5); if (b !== mirado) { if (mirado) { mirado.sobre = false; mirado.desenhar(); } mirado = b; tM = 0; if (b) { b.sobre = true; b.desenhar(); } if (travado !== b) travado = null; } if (b && b !== travado) { tM += dt; const f = Math.min(1, tM / OLHAR); prog.geometry.setDrawRange(0, Math.round(f * 40) * 6); if (f >= 1) acionar(b); } else prog.geometry.setDrawRange(0, 0); }

  /* sensor de movimento → câmera */
  const eul = new THREE.Euler(), eixo = new THREE.Vector3(0, 0, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(); let ori = null, centrado = false; const aoGiro = e => { if (e.alpha !== null || e.beta !== null) ori = e; };
  const bruto = () => { const g = Math.PI / 180, t = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * g; qB.setFromEuler(eul.set((ori.beta || 0) * g, (ori.alpha || 0) * g, -(ori.gamma || 0) * g, "YXZ")).multiply(q1).multiply(q0.setFromAxisAngle(eixo, -t)); };
  function recentrar(){ if (!ori) return; bruto(); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(qB); qC.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(-f.x, -f.z)); centrado = true; }
  if (estereo) perm.then(r => { if (saiu) return; if (r === "granted") addEventListener("deviceorientation", aoGiro); else aviso("Sem permissão para o movimento do aparelho. Use as teclas ou toque na tela."); });

  let arr = null; const noPonto = e => { if (estereo) return null; const r = cv.getBoundingClientRect(); raio.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = raio.intersectObjects(alvos, false)[0]; return h ? h.object.userData.b : null; };
  cv.onpointerdown = e => { arr = { x: e.clientX, y: e.clientY, rx: pivo.rotation.x, ry: pivo.rotation.y, mov: false }; }; cv.onpointermove = e => { if (!arr) { if (!olho) cv.style.cursor = noPonto(e) ? "pointer" : "grab"; return; } const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (Math.abs(dx) + Math.abs(dy) > 8) arr.mov = true; if (arr.mov) pivo.rotation.set(Math.max(-1, Math.min(1.2, arr.rx + dy * 0.01)), arr.ry + dx * 0.01, 0); }; cv.onpointercancel = () => { arr = null; };
  cv.onpointerup = e => { const mov = arr && arr.mov; arr = null; if (!mov) acionar(noPonto(e) || (mirado !== travado ? mirado : null)); };
  const tecla = e => { if (e.key === "Tab") return prender(e, ov); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = { Escape: 10, ArrowLeft: 0, ArrowRight: 2, o: 3, t: 4, r: 5, g: 6, f: 7, c: 8, l: 9 }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k !== undefined) { e.preventDefault(); acionar(B[k]); } }; document.addEventListener("keydown", tecla);
  const redim = () => { const w = ov.clientWidth || innerWidth, h = ov.clientHeight || innerHeight; R.setSize(w, h, false); cam.aspect = (estereo ? w / 2 : w) / h; cam.fov = estereo ? 80 : cam.aspect < 0.8 ? 84 : cam.aspect < 1.2 ? 74 : 65; cam.updateProjectionMatrix(); porFicha(); tudo(); }; addEventListener("resize", redim);
  girar0(); vizinhos(); desenharFicha(); redim(); const relogio = new THREE.Clock(), sz = new THREE.Vector2();
  R.setAnimationLoop(() => {
    const dt = Math.min(0.1, relogio.getDelta()); if (est.giro && !arr && M.vista === "objeto") pivo.rotation.y += dt * 0.3; if (!calmo()) M.quadro(dt);
    if (!xr) { if (ori) { bruto(); if (!centrado) recentrar(); cam.quaternion.copy(qC).multiply(qB); } else cam.rotation.set(estereo ? -0.1 : estreita() ? 0 : -0.2, 0, 0); }
    cam.updateMatrixWorld(); olhar(dt); if (saiu) return; if (!estereo) return R.render(cena, cam);
    par.update(cam); R.getSize(sz); const w = sz.x / 2; R.setScissorTest(true); [par.cameraL, par.cameraR].forEach((k, i) => { R.setScissor(i * w, 0, w, sz.y); R.setViewport(i * w, 0, w, sz.y); R.render(cena, k); }); R.setScissorTest(false);
  });
  if (xr) { R.xr.enabled = true; navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }).then(s => { sXR = s; if (saiu) return s.end(); R.xr.setSession(s); s.addEventListener("end", () => sair()); [0, 1].forEach(i => { const k = R.xr.getController(i); k.addEventListener("select", () => { if (mirado) acionar(mirado); }); cena.add(k); }); }).catch(e => { toast("Não foi possível abrir a RV no visor: " + esc(e.message || e), "erro"); sair(); }); }
  const fsFim = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && !xr) sair(); }; document.addEventListener("fullscreenchange", fsFim); document.addEventListener("webkitfullscreenchange", fsFim); $(".rv-sair", ov).onclick = () => sair(); $(".rv-sair", ov).focus(); aviso(c.nome);
  function sair(){
    if (saiu) return; saiu = true; calar(); clearTimeout(tMsg); removeEventListener("deviceorientation", aoGiro); removeEventListener("resize", redim); document.removeEventListener("keydown", tecla); document.removeEventListener("fullscreenchange", fsFim); document.removeEventListener("webkitfullscreenchange", fsFim); if (sXR) sXR.end().catch(() => {});
    try { screen.orientation.unlock(); } catch (e) { /* sem trava */ } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.webkitFullscreenElement) document.webkitExitFullscreen(); if (cap) cap.remover(); R.setAnimationLoop(null); M.soltar(); limpar(cena); R.dispose(); if (!xr) R.forceContextLoss(); ov.remove(); volta(c);
  }
  return { sair };
}
