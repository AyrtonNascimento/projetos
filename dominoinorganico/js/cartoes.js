/* =========================================================
   Dominó Inorgânico · cartões impressos com QR Code e RA por marcador (versão 5.0)
   Cada uma das 28 substâncias das peças tem um cartão (10,5 × 14,8 cm, 4 por folha A4):
   · QR Code → abre a molécula da substância em 3D, RA e RV no site
   · marcador quadrado (ArUco MIP 36h12, biblioteca js-aruco2, MIT) → no leitor, a molécula aparece em pé sobre o cartão
   O leitor usa só a câmera do aparelho, no navegador (HTTPS); nada é gravado nem enviado.
   A foto e a gravação do leitor (só administrador) usam o captura.js do GEPTEC.
   ========================================================= */
import { COMPOSTOS, FUNCOES } from "./dados.js?v=20261227a";
import { CARTOES, marcadorDe, formulaDoMarcador } from "./lab.js?v=20261227a";
import { barraCaptura } from "../../captura.js?v=6";

const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const B = f => f.replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
const MM = 300 / 25.4, LARG = 105, ALT = 148;
const COR = { tinta: "#0b2545", tinta2: "#3a4c66", pri: "#0b3d91", papel: "#f6f8fc", acido: "#b71c1c", base: "#1d4ed8", sal: "#166534", oxido: "#c2410c" };
const FT = "'Segoe UI',system-ui,sans-serif";

let promAruco = null;
export function carregarAruco() {
  if (window.AR && window.POS) return Promise.resolve();
  return promAruco || (promAruco = new Promise((ok, erro) => {
    const s = document.createElement("script");
    s.src = new URL("../lib/aruco/aruco.js?v=1", import.meta.url).href;
    s.onload = () => ok(); s.onerror = () => { promAruco = null; erro(new Error("não foi possível carregar o leitor de cartões.")); };
    document.head.appendChild(s);
  }));
}
const base = () => new URL(location.pathname, location.origin).href;
export const enderecoMolecula = f => base() + "#/aprender/moleculas/" + encodeURIComponent(f);
export const enderecoLeitor = () => base() + "#/cartoes/ler";

function ret(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function cortar(c, t, larg) { t = String(t); while (c.measureText(t).width > larg && t.length > 4) t = t.slice(0, -2) + "…"; return t; }
export const carregarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function desenharCartao(f, { logo, qrcode } = {}) {
  await carregarAruco();
  const dic = new AR.Dictionary("ARUCO_MIP_36h12"), bits = dic.codeList[marcadorDe(f)], n = dic.markSize - 2;
  const comp = COMPOSTOS[f], fn = FUNCOES[comp.funcao], corF = COR[comp.funcao];
  const cv = document.createElement("canvas"); cv.width = Math.round(LARG * MM); cv.height = Math.round(ALT * MM);
  const c = cv.getContext("2d"); c.scale(MM, MM);
  c.fillStyle = "#fff"; c.fillRect(0, 0, LARG, ALT);
  const x0 = 4, y0 = 4, w = LARG - 8, h = ALT - 8;
  ret(c, x0, y0, w, h, 5); c.fillStyle = COR.papel; c.fill(); c.lineWidth = 0.7; c.strokeStyle = COR.tinta; c.stroke();
  c.save(); ret(c, x0, y0, w, 15, 5); c.clip(); c.fillStyle = COR.pri; c.fillRect(x0, y0, w, 15); c.restore();
  c.fillStyle = "#fff"; c.font = `800 5.4px ${FT}`; c.fillText("Dominó Inorgânico", x0 + 5, y0 + 7.6);
  c.font = `700 2.5px ${FT}`; c.fillText("CARTÃO DE REALIDADE AUMENTADA · GEPTEC/IFAL", x0 + 5, y0 + 11.8);
  if (logo) { c.save(); c.beginPath(); c.arc(x0 + w - 8.5, y0 + 7.5, 5.6, 0, 2 * Math.PI); c.fillStyle = "#fff"; c.fill(); c.clip(); c.drawImage(logo, x0 + w - 13.8, y0 + 2.2, 10.6, 10.6); c.restore(); }
  // função: cor + símbolo + nome (nunca só a cor)
  c.textAlign = "center"; c.fillStyle = corF; ret(c, LARG / 2 - 16, y0 + 18, 32, 6.4, 3); c.fill();
  c.fillStyle = "#fff"; c.font = `800 3.6px ${FT}`; c.fillText(`${fn.simbolo} ${fn.nome.toUpperCase()}`, LARG / 2, y0 + 22.4);
  c.fillStyle = COR.tinta; c.font = `800 11px Cambria,'Times New Roman',serif`; c.fillText(B(f), LARG / 2, y0 + 34.5);
  c.font = `700 3.8px ${FT}`; c.fillText(cortar(c, comp.nome, w - 10), LARG / 2, y0 + 40);
  // marcador
  const lado = 54, mx = (LARG - lado) / 2, my = y0 + 49, cel = lado / (n + 2);
  ret(c, mx - 5, my - 5, lado + 10, lado + 10, 3); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 0.3; c.strokeStyle = "#c5cedd"; c.stroke();
  c.fillStyle = "#000"; c.fillRect(mx, my, lado, lado); c.fillStyle = "#fff";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (bits[y * n + x] === "1") c.fillRect(mx + (x + 1) * cel - 0.02, my + (y + 1) * cel - 0.02, cel + 0.04, cel + 0.04);
  // QR + instruções
  const ry = my + lado + 7;
  if (qrcode) { const q = qrcode(0, "M"); q.addData(enderecoMolecula(f)); q.make(); const qs = 23, nq = q.getModuleCount(), cq = qs / (nq + 4);
    c.fillStyle = "#fff"; c.fillRect(x0 + 5, ry, qs, qs); c.fillStyle = "#000";
    for (let r = 0; r < nq; r++) for (let k = 0; k < nq; k++) if (q.isDark(r, k)) c.fillRect(x0 + 5 + (k + 2) * cq, ry + (r + 2) * cq, cq + 0.02, cq + 0.02); }
  c.textAlign = "left"; const tx = x0 + 31;
  c.fillStyle = COR.tinta; c.font = `800 3px ${FT}`; c.fillText("COMO USAR", tx, ry + 3.2);
  c.font = `600 2.6px ${FT}`; c.fillStyle = COR.tinta2;
  ["1. Leia o QR Code: abre a molécula", "   em 3D, RA e RV no celular.", "2. No site, toque em Cartões › Ler", "   cartão e aponte para o quadrado:", "   a molécula aparece sobre ele.", `Cartão ${marcadorDe(f) + 1} de ${CARTOES.length} · peça ${marcadorDe(f) + 1}`]
    .forEach((l, i) => c.fillText(l, tx, ry + 7.2 + i * 3.1));
  c.strokeStyle = "#9aa1b5"; c.lineWidth = 0.2; c.setLineDash([1.2, 1.2]); c.strokeRect(0.3, 0.3, LARG - 0.6, ALT - 0.6);
  return cv;
}

/* todos os cartões em PNG (URLs de objeto) */
export async function gerarTodos(lista = CARTOES) {
  const [logo, qr] = await Promise.all([carregarImg("geptec-circulo.png"), import("../lib/qrcode/qrcode.js")]);
  await document.fonts.ready;
  const out = [];
  for (const f of lista) { const cv = await desenharCartao(f, { logo, qrcode: qr.default }); const b = await new Promise(r => cv.toBlob(r, "image/png")); out.push({ f, url: URL.createObjectURL(b) }); }
  return out;
}
export function imprimirImagens(urls) {
  const j = window.open("", "_blank");
  if (!j) { alert("O navegador bloqueou a janela de impressão. Baixe os PNG e imprima pela galeria."); return; }
  j.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><title>Cartões de RA · Dominó Inorgânico</title><style>@page{size:A4;margin:8mm}body{margin:0;display:grid;grid-template-columns:repeat(2,105mm);justify-content:center}img{width:105mm;height:148mm;display:block;break-inside:avoid}</style></head><body>
    ${urls.map(u => `<img src="${u}" alt="">`).join("")}<script>Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>i.onload=r))).then(()=>print())<\/script></body></html>`);
  j.document.close();
}

/* ---------- leitor: câmera + marcador + molécula ---------- */
export async function abrirLeitor({ construtor, P3, aoVer } = {}) {
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw new Error("este navegador não dá acesso à câmera" + (isSecureContext ? "." : " (a página precisa estar em HTTPS)."));
  const ov = document.createElement("div");
  ov.className = "mk-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Leitor de cartões de Realidade Aumentada");
  ov.innerHTML = `<video playsinline muted autoplay></video><canvas class="mk-3d"></canvas>
    <div class="mk-topo"><p class="mk-status" role="status">Abrindo a câmera…</p><div class="mk-info" hidden aria-live="polite"></div></div>
    <div class="mk-bot"><button type="button" data-x="girar" aria-pressed="true">⟳ Girar</button><button type="button" data-x="sair" class="sair">✕ Sair</button></div>`;
  document.body.appendChild(ov);
  const status = t => { ov.querySelector(".mk-status").textContent = t; };
  let stream = null, fechado = false, renderer = null, ajustar = null;
  const cap = barraCaptura(ov, () => renderer ? { canvas: ov.querySelector(".mk-3d"), video: ov.querySelector("video") } : null, () => "domino-inorganico-cartao-ra", { classe: "cap-mk", marca: "Dominó Inorgânico · GEPTEC/IFAL" });
  const fechar = () => {
    if (fechado) return; fechado = true;
    if (stream) stream.getTracks().forEach(t => t.stop());
    cap.remover(); if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    window.removeEventListener("hashchange", fechar); if (ajustar) window.removeEventListener("resize", ajustar); document.removeEventListener("keydown", tecla); ov.remove();
  };
  const tecla = e => { if (e.key === "Escape") fechar(); };
  window.addEventListener("hashchange", fechar); document.addEventListener("keydown", tecla);
  ov.querySelector('[data-x="sair"]').addEventListener("click", fechar);
  ov.querySelector('[data-x="sair"]').focus();
  try {
    const THREE = P3.THREE; await carregarAruco();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (fechado) { stream.getTracks().forEach(t => t.stop()); return; }
    const video = ov.querySelector("video"); video.srcObject = stream; await video.play();
    renderer = new THREE.WebGLRenderer({ canvas: ov.querySelector(".mk-3d"), antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
    const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 200);
    cena.add(new THREE.HemisphereLight(0xeaf2ff, 0x30384f, 1.6)); const luz = new THREE.DirectionalLight(0xffffff, 1.8); luz.position.set(1, 2, 3); camera.add(luz); cena.add(camera);
    const detector = new AR.Detector({ dictionaryName: "ARUCO_MIP_36h12", maxHammingDistance: 4 });
    const proc = document.createElement("canvas"), pc = proc.getContext("2d", { willReadFrequently: true });
    let pw = 0, ph = 0, foco = 1, posit = null, girar = true;
    const ancoras = new Map();
    function ajustarCamera() {
      const vw = video.videoWidth, vh = video.videoHeight; if (!vw || !vh) return false;
      if (vw !== ajustarCamera.vw || vh !== ajustarCamera.vh) { ajustarCamera.vw = vw; ajustarCamera.vh = vh; pw = Math.min(640, vw); ph = Math.round(pw * vh / vw); proc.width = pw; proc.height = ph;
        foco = 0.82 * pw; posit = new POS.Posit(1, foco); camera.fov = 2 * Math.atan(ph / 2 / foco) * 180 / Math.PI; ajustar(); }
      return true;
    }
    ajustar = () => { const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); if (!pw) return; const s = Math.max(W / pw, H / ph), fw = pw * s, fh = ph * s;
      camera.aspect = pw / ph; camera.setViewOffset(fw, fh, (fw - W) / 2, (fh - H) / 2, W, H); camera.updateProjectionMatrix(); };
    window.addEventListener("resize", ajustar);
    function ancora(n) {
      if (ancoras.has(n)) return ancoras.get(n);
      const f = formulaDoMarcador(n); if (!f) return null;
      const raiz = new THREE.Group(); raiz.matrixAutoUpdate = false; raiz.visible = false;
      const pe = new THREE.Group(); pe.rotation.x = Math.PI / 2; pe.position.z = 0.7; const giro = new THREE.Group(); pe.add(giro); raiz.add(pe);
      const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false })); sombra.position.z = 0.01; raiz.add(sombra);
      const c = construtor(f)({ estatico: true }); c.grupo.scale.setScalar(0.6 / Math.max(1, c.raio || 1)); giro.add(c.grupo);
      cena.add(raiz);
      const a = { f, raiz, giro, visto: 0, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), novo: true }; ancoras.set(n, a); return a;
    }
    const mx = new THREE.Vector3(), my = new THREE.Vector3(), mz = new THREE.Vector3(), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1);
    let ultimo = "", visto1 = false;
    status("Aponte a câmera para o quadrado preto do cartão.");
    ov.querySelector('[data-x="girar"]').addEventListener("click", e => { girar = !girar; e.currentTarget.setAttribute("aria-pressed", String(girar)); });
    renderer.setAnimationLoop(t => {
      if (!ajustarCamera()) return;
      pc.drawImage(video, 0, 0, pw, ph);
      let mks = []; try { mks = detector.detect(pc.getImageData(0, 0, pw, ph)); } catch (e) { /* quadro ruim */ }
      for (const mk of mks) {
        const a = ancora(mk.id); if (!a) continue;
        let pose; try { pose = posit.pose(mk.corners.map(k => ({ x: k.x - pw / 2, y: -(k.y - ph / 2) }))); } catch (e) { continue; }
        const R = pose.bestRotation, T = pose.bestTranslation; if (!(T[2] > 0)) continue;
        mx.set(R[0][0], R[1][0], -R[2][0]).normalize(); my.set(R[0][1], R[1][1], -R[2][1]).normalize(); mz.crossVectors(mx, my).normalize(); p.set(T[0], T[1], -T[2]);
        if (mz.dot(p) > 0) { my.negate(); mz.negate(); }
        mat.makeBasis(mx, my, mz); q.setFromRotationMatrix(mat);
        if (a.novo || t - a.visto > 500) { a.pos.copy(p); a.quat.copy(q); a.novo = false; } else { a.pos.lerp(p, 0.45); a.quat.slerp(q, 0.4); }
        a.visto = t; a.raiz.matrix.compose(a.pos, a.quat, um); a.raiz.visible = true;
      }
      const vistas = [];
      ancoras.forEach(a => { if (t - a.visto > 450) a.raiz.visible = false; else { vistas.push(a.f); if (girar) a.giro.rotation.y += 0.012; } });
      const txt = vistas.join();
      if (txt !== ultimo) {
        ultimo = txt; const info = ov.querySelector(".mk-info");
        if (vistas.length) { info.innerHTML = vistas.slice(0, 3).map(f => `<span><b>${B(f)}</b> ${escH(COMPOSTOS[f].nome)} · ${escH(FUNCOES[COMPOSTOS[f].funcao].nome)}</span>`).join(""); info.hidden = false;
          status("Gire e incline o cartão para ver a molécula de todos os lados."); if (!visto1) { visto1 = true; aoVer && aoVer(vistas[0]); } }
        else { info.hidden = true; status("Aponte a câmera para o quadrado preto do cartão."); }
      }
      renderer.render(cena, camera);
    });
  } catch (e) { fechar(); throw new Error(e && e.name === "NotAllowedError" ? "a permissão da câmera foi negada. Libere a câmera nas configurações do navegador." : (e.message || String(e))); }
  return { fechar };
}
