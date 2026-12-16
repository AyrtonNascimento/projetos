/* =========================================================
   LABQUIM · cartões com QR Code e RA sobre o cartão impresso
   Cada cartão tem:
     • um QR Code que abre ra.html?m=<id> (o material em 3D, RA e RV);
     • um marcador quadrado ArUco (dicionário MIP 36h12, js-aruco2): no modo “Cartão impresso”,
       a câmera reconhece o cartão e o material 3D aparece em pé sobre ele.
   O número do marcador é a POSIÇÃO do material no ACERVO (acervo.js). Por isso o acervo só
   cresce no fim: não reordene, ou os cartões já impressos passam a mostrar outro material.
   ========================================================= */
import * as THREE from "three";
import { construir, medidaTxt } from "./modelos3d.js?v=20261216e";
import { luzes, placaLogo } from "./visor3d.js?v=20261216e";
import qrcode from "../lib/qrcode/qrcode.js";
import { barraCaptura } from "./captura.js?v=20261216e";

const ACERVO = () => window.LABQUIM_ACERVO;
export const marcadorDe = id => { const L = ACERVO(), k = L.findIndex(m => m.id === id); return k < 0 ? -1 : (L[k].marcador ?? k); };
const doMarcador = n => ACERVO().find((m, k) => (m.marcador ?? k) === n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const MM = 300 / 25.4, LARG = 105, ALT = 148, LADO_MM = 62;
const COR = { tinta: "#14213D", tinta2: "#3A4766", pri: "#0E9F8E", papel: "#F6F3EC", coral: "#FF6B4A" };
const FT = "'Bricolage Grotesque','Segoe UI',system-ui,sans-serif", FC = "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif";

let promAruco = null;
export function carregarAruco(){
  if (window.AR && window.POS) return Promise.resolve();
  return promAruco || (promAruco = new Promise((ok, erro) => {
    const s = document.createElement("script");
    s.src = new URL("../lib/aruco/aruco.js?v=1", import.meta.url).href;
    s.onload = () => ok(); s.onerror = () => { promAruco = null; erro(new Error("não foi possível carregar o leitor de cartões.")); };
    document.head.appendChild(s);
  }));
}
export const enderecoMaterial = id => new URL("ra.html?m=" + encodeURIComponent(id), location.href).href;
export const carregarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/* QR em SVG (cartão compacto, feito em HTML) */
export function qrSvg(texto, px = 120){
  const q = qrcode(0, "M"); q.addData(texto); q.make();
  const n = q.getModuleCount(), m = 2, t = n + m * 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/* ---------- cartão grande (10,5 × 14,8 cm): QR + marcador ---------- */
export async function desenharCartaoRA(m, { logo } = {}){
  await carregarAruco();
  const dic = new AR.Dictionary("ARUCO_MIP_36h12");
  const bits = dic.codeList[marcadorDe(m.id)], n = dic.markSize - 2;
  const cv = document.createElement("canvas");
  cv.width = Math.round(LARG * MM); cv.height = Math.round(ALT * MM);
  const c = cv.getContext("2d");
  c.scale(MM, MM);
  c.fillStyle = "#fff"; c.fillRect(0, 0, LARG, ALT);
  const x0 = 4, y0 = 4, w = LARG - 8, h = ALT - 8;
  ret(c, x0, y0, w, h, 5); c.fillStyle = COR.papel; c.fill(); c.lineWidth = 0.7; c.strokeStyle = COR.tinta; c.stroke();
  c.save(); ret(c, x0, y0, w, 15, 5); c.clip(); c.fillStyle = COR.pri; c.fillRect(x0, y0, w, 15); c.restore();
  c.beginPath(); c.moveTo(x0, y0 + 15); c.lineTo(x0 + w, y0 + 15); c.stroke();
  c.fillStyle = "#fff"; c.font = `800 5.4px ${FT}`; c.fillText("LABQUIM", x0 + 5, y0 + 7.6);
  c.font = `700 2.6px ${FC}`; c.fillText("CARTÃO DE RA E RV · GEPTEC/IFAL", x0 + 5, y0 + 11.8);
  if (logo) { c.save(); c.beginPath(); c.arc(x0 + w - 8.5, y0 + 7.5, 5.6, 0, 2 * Math.PI); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 0.5; c.stroke(); c.clip(); c.drawImage(logo, x0 + w - 13.8, y0 + 2.2, 10.6, 10.6); c.restore(); }

  c.fillStyle = COR.tinta; c.textAlign = "center";
  c.font = `800 7px ${FT}`; c.fillText(cortar(c, m.nome, w - 8), LARG / 2, y0 + 25);
  c.font = `700 3.2px ${FC}`; c.fillStyle = COR.tinta2; c.fillText(cortar(c, m.categoria.toUpperCase() + " · " + m.resumo, w - 10), LARG / 2, y0 + 30.5);

  const lado = LADO_MM, mx = (LARG - lado) / 2, my = y0 + 36, cel = lado / (n + 2);
  ret(c, mx - 5, my - 5, lado + 10, lado + 10, 3); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 0.3; c.strokeStyle = "#c9c2b2"; c.stroke();
  c.fillStyle = "#000"; c.fillRect(mx, my, lado, lado); c.fillStyle = "#fff";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (bits[y * n + x] === "1") c.fillRect(mx + (x + 1) * cel - 0.02, my + (y + 1) * cel - 0.02, cel + 0.04, cel + 0.04);

  const ry = my + lado + 8;
  const q = qrcode(0, "M"); q.addData(enderecoMaterial(m.id)); q.make();
  const qs = 24, nq = q.getModuleCount(), cq = qs / (nq + 4);
  c.fillStyle = "#fff"; c.fillRect(x0 + 4, ry - 1, qs, qs); c.fillStyle = "#000";
  for (let r = 0; r < nq; r++) for (let k = 0; k < nq; k++) if (q.isDark(r, k)) c.fillRect(x0 + 4 + (k + 2) * cq, ry - 1 + (r + 2) * cq, cq + 0.02, cq + 0.02);
  c.textAlign = "left"; c.fillStyle = COR.tinta;
  const tx = x0 + 31;
  c.font = `800 3px ${FC}`; c.fillText("COMO VER EM 3D, RA E RV", tx, ry + 2.2);
  c.font = `600 2.35px ${FC}`; c.fillStyle = COR.tinta2;
  ["1. Leia o QR Code e, na página, toque em", "   “Câmera sobreposta”, “RA com rastreamento”", "   ou “Óculos VR Box” (realidade virtual).", "2. Para ver EM CIMA deste cartão: toque em", "   “Cartão impresso” e aponte para o quadrado.", "3. Gire e incline o cartão."].forEach((l, i) => c.fillText(l, tx, ry + 6.2 + i * 3));
  c.fillStyle = COR.coral; c.fillRect(tx, ry + 24, 1, 3.2);
  c.fillStyle = COR.tinta; c.font = `800 2.7px ${FC}`; c.fillText(`Cartão nº ${marcadorDe(m.id) + 1} · aquece: ${m.aquece}`, tx + 2.2, ry + 26.6);
  c.strokeStyle = "#9aa1b5"; c.lineWidth = 0.2; c.setLineDash([1.2, 1.2]); c.strokeRect(0.3, 0.3, LARG - 0.6, ALT - 0.6);
  return cv;
}

/* ---------- cartão compacto (9,5 × 12,6 cm, 4 por A4) em imagem, para baixar ---------- */
function quebrar(c, t, larg){
  const out = []; let l = "";
  for (const p of String(t).split(" ")) { const tt = l ? l + " " + p : p; if (c.measureText(tt).width > larg && l) { out.push(l); l = p; } else l = tt; }
  if (l) out.push(l); return out;
}
function pilula(c, x, y, txt, { fundo = "#fff", borda = COR.tinta, tam = 2.9 } = {}){
  c.font = `800 ${tam}px ${FC}`;
  const w = c.measureText(txt).width + 2.4, h = tam + 1.6;
  ret(c, x, y - h + 1.1, w, h, 1.2); c.fillStyle = fundo; c.fill(); c.lineWidth = 0.3; c.strokeStyle = borda; c.stroke();
  c.fillStyle = COR.tinta; c.fillText(txt, x + 1.2, y); return w;
}
export async function desenharCartaoQR(m, { cor = COR.pri, foto } = {}){
  const L = 95, A = 126, cv = document.createElement("canvas");
  cv.width = Math.round(L * MM); cv.height = Math.round(A * MM);
  const c = cv.getContext("2d"); c.scale(MM, MM);
  c.fillStyle = "#fff"; c.fillRect(0, 0, L, A);
  const x0 = 1.5, y0 = 1.5, w = L - 3, h = A - 3;
  c.save(); ret(c, x0, y0, w, h, 4); c.clip(); c.fillStyle = cor; c.fillRect(x0, y0, w, 4.2); c.restore();
  ret(c, x0, y0, w, h, 4); c.lineWidth = 0.5; c.strokeStyle = COR.tinta; c.stroke();
  // foto
  const fx = 5, fy = 9, fl = 28;
  ret(c, fx, fy, fl, fl, 2.5); c.fillStyle = COR.papel; c.fill();
  if (foto) { const k = Math.min(fl / foto.width, fl / foto.height), dw = foto.width * k, dh = foto.height * k;
    c.save(); ret(c, fx, fy, fl, fl, 2.5); c.clip(); c.drawImage(foto, fx + (fl - dw) / 2, fy + (fl - dh) / 2, dw, dh); c.restore(); }
  // nome, categoria, número
  const tx = fx + fl + 4, tl = L - tx - 4;
  c.fillStyle = COR.tinta; c.font = `800 5.6px ${FT}`;
  let ln = quebrar(c, m.nome, tl).slice(0, 2), y = fy + 7;
  ln.forEach(t => { c.fillText(cortar(c, t, tl), tx, y); y += 6; });
  c.font = `700 3.2px ${FC}`; c.fillStyle = COR.tinta2; c.fillText(cortar(c, m.categoria, tl), tx, y - 1); y += 4.5;
  c.font = `800 3px ${FC}`; const num = `Cartão nº ${marcadorDe(m.id) + 1}`, nw = c.measureText(num).width + 3;
  ret(c, tx, y - 3.2, nw, 4.4, 2.2); c.fillStyle = cor; c.fill(); c.fillStyle = "#fff"; c.fillText(num, tx + 1.5, y);
  // QR + passos
  const qy = 37, qs = 40, q = qrcode(0, "M"); q.addData(enderecoMaterial(m.id)); q.make();
  const nq = q.getModuleCount(), cq = qs / (nq + 4);
  c.fillStyle = "#fff"; c.fillRect(fx, qy, qs, qs); c.fillStyle = "#000";
  for (let r = 0; r < nq; r++) for (let k = 0; k < nq; k++) if (q.isDark(r, k)) c.fillRect(fx + (k + 2) * cq, qy + (r + 2) * cq, cq + 0.02, cq + 0.02);
  const px = fx + qs + 3, pl = L - px - 4; y = qy + 5;
  c.fillStyle = COR.tinta; c.font = `800 3.3px ${FC}`; c.fillText("1. Leia o QR Code", px, y); y += 4;
  c.font = `600 3px ${FC}`; c.fillStyle = COR.tinta2; quebrar(c, "com a câmera do celular.", pl).forEach(t => { c.fillText(t, px, y); y += 3.8; }); y += 2;
  c.fillStyle = COR.tinta; c.font = `800 3.3px ${FC}`; c.fillText("2. Na página, toque em:", px, y); y += 6;
  pilula(c, px, y, "📷 Câmera sobreposta", { fundo: "#fff3c4", borda: "#d79b00", tam: 3.3 }); y += 5.5;
  c.font = `600 3px ${FC}`; c.fillStyle = COR.tinta2; quebrar(c, "O material aparece sobre a imagem da câmera.", pl).forEach(t => { c.fillText(t, px, y); y += 3.8; });
  // outros botões
  y = qy + qs + 5;
  c.strokeStyle = "#b8bfcc"; c.lineWidth = 0.25; c.setLineDash([1, 1]); c.beginPath(); c.moveTo(fx, y); c.lineTo(L - 5, y); c.stroke(); c.setLineDash([]);
  y += 5; c.fillStyle = COR.tinta; c.font = `800 3.3px ${FC}`; c.fillText("Outros botões da mesma página", fx, y); y += 6;
  [["📱 RA com rastreamento", "fica parado na mesa (Android)"], ["🍎 RA no iPhone/iPad", "realidade aumentada no iPhone"],
   ["🥽 Óculos VR Box / Cardboard", "realidade virtual com óculos"], ["🧊 3D na tela", "girar e aproximar com o dedo"]].forEach(([b, d]) => {
    const bw = pilula(c, fx, y, b, { tam: 2.9 });
    c.font = `600 2.7px ${FC}`; c.fillStyle = COR.tinta2; c.fillText(cortar(c, d, L - fx - bw - 7), fx + bw + 1.5, y); y += 5.3;
  });
  y += 1; c.font = `700 2.7px ${FC}`; c.fillStyle = "#8a4b00";
  quebrar(c, "⚠️ “🃏 Cartão impresso” não funciona com este cartão: ele precisa do quadrado preto do cartão Grande.", L - fx - 5).forEach(t => { c.fillText(t, fx, y); y += 3.5; });
  c.strokeStyle = "#9aa1b5"; c.lineWidth = 0.2; c.setLineDash([1.2, 1.2]); c.strokeRect(0.3, 0.3, L - 0.6, A - 0.6);
  return cv;
}

/* ---------- ZIP simples (sem compressão: PNG já é comprimido) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let k = n; for (let j = 0; j < 8; j++) k = k & 1 ? 0xEDB88320 ^ (k >>> 1) : k >>> 1; t[n] = k >>> 0; } return t; })();
const crc32 = b => { let x = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) x = CRC[(x ^ b[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; };
export async function montarZip(arquivos){   // [{ nome, blob }]
  const enc = new TextEncoder(), partes = [], central = []; let pos = 0;
  const d = new Date(), hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const a of arquivos) {
    const dados = new Uint8Array(await a.blob.arrayBuffer()), nome = enc.encode(a.nome), crc = crc32(dados);
    const loc = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, hora, 2], [12, dia, 2], [14, crc, 4], [18, dados.length, 4], [22, dados.length, 4], [26, nome.length, 2], [28, 0, 2]]
      .forEach(([o, v, t]) => t === 4 ? loc.setUint32(o, v, true) : loc.setUint16(o, v, true));
    const cen = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, hora, 2], [14, dia, 2], [16, crc, 4], [20, dados.length, 4], [24, dados.length, 4], [28, nome.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, pos, 4]]
      .forEach(([o, v, t]) => t === 4 ? cen.setUint32(o, v, true) : cen.setUint16(o, v, true));
    partes.push(loc, nome, dados); central.push(cen, nome); pos += 30 + nome.length + dados.length;
  }
  const tam = central.reduce((s, p) => s + p.byteLength, 0), fim = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, arquivos.length, 2], [10, arquivos.length, 2], [12, tam, 4], [16, pos, 4]].forEach(([o, v, t]) => t === 4 ? fim.setUint32(o, v, true) : fim.setUint16(o, v, true));
  return new Blob([...partes, ...central, fim], { type: "application/zip" });
}
export function baixar(blob, nome){
  const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

/* ---------- leitor: câmera + detecção + material sobre o cartão ---------- */
export async function abrirLeitor({ aoVer } = {}){
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw new Error("este navegador não dá acesso à câmera" + (isSecureContext ? "." : " (a página precisa estar em HTTPS)."));
  const ov = document.createElement("div");
  ov.className = "mk-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Leitor de cartões de Realidade Aumentada");
  ov.innerHTML = `<video playsinline muted autoplay></video><canvas class="mk-3d"></canvas>
    <p class="xr-status mk-status" role="status">Abrindo a câmera…</p>
    <div class="mk-info" hidden></div>
    <div class="xr-bot">
      <button type="button" data-x="girar" aria-pressed="true">⟳ Girar</button>
      <button type="button" data-x="real" aria-pressed="false">📏 Tamanho real</button>
      <button type="button" data-x="sair" class="sair">Sair</button>
    </div>`;
  document.body.appendChild(ov);
  const status = t => { ov.querySelector(".mk-status").textContent = t; };
  let stream = null, fechado = false, renderer = null, ajustar = null;
  const tecla = e => { if (e.key === "Escape") fechar(); };
  function fechar(){
    if (fechado) return; fechado = true;
    if (stream) stream.getTracks().forEach(t => t.stop());
    cap.remover();
    if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    if (ajustar) window.removeEventListener("resize", ajustar); document.removeEventListener("keydown", tecla);
    ov.remove();
  }
  document.addEventListener("keydown", tecla);
  // foto e vídeo do cartão com o material (só administrador)
  const cap = barraCaptura(ov, () => renderer ? { canvas: ov.querySelector(".mk-3d"), video: ov.querySelector("video") } : null, () => "labquim-cartao-impresso", { classe: "cap-mk" });

  try {
    await carregarAruco();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (fechado) { stream.getTracks().forEach(t => t.stop()); return { fechar }; }
    const video = ov.querySelector("video"); video.srcObject = stream; await video.play();
    renderer = new THREE.WebGLRenderer({ canvas: ov.querySelector(".mk-3d"), antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0, 0);
    const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 400);
    luzes(cena, renderer); cena.add(camera);
    const detector = new AR.Detector({ dictionaryName: "ARUCO_MIP_36h12", maxHammingDistance: 4 });
    const proc = document.createElement("canvas"), pc = proc.getContext("2d", { willReadFrequently: true });
    let pw = 0, ph = 0, foco = 1, posit = null, girar = true, real = false;
    const ancoras = new Map();
    function ajustarCamera(){
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return false;
      if (vw !== ajustarCamera.vw || vh !== ajustarCamera.vh) {
        ajustarCamera.vw = vw; ajustarCamera.vh = vh;
        pw = Math.min(640, vw); ph = Math.round(pw * vh / vw); proc.width = pw; proc.height = ph;
        foco = 0.82 * pw; posit = new POS.Posit(1, foco);
        camera.fov = 2 * Math.atan(ph / 2 / foco) * 180 / Math.PI; ajustar();
      }
      return true;
    }
    ajustar = function(){
      const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false);
      if (!pw) return;
      const s = Math.max(W / pw, H / ph), fw = pw * s, fh = ph * s;
      camera.aspect = pw / ph; camera.setViewOffset(fw, fh, (fw - W) / 2, (fh - H) / 2, W, H); camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", ajustar);

    // 1 unidade = lado do marcador (62 mm). Tamanho real: 1 m = 1000/62 unidades.
    const REAL = 1000 / LADO_MM;
    function escalar(a){
      const t = a.obj.userData.tamanho, cabe = 1.5 / t.max;
      a.escala = real ? REAL : Math.min(REAL, cabe);
      a.giro.scale.setScalar(a.escala);
    }
    function ancora(n){
      if (ancoras.has(n)) return ancoras.get(n);
      const mat = doMarcador(n); if (!mat) return null;
      const raiz = new THREE.Group(); raiz.matrixAutoUpdate = false; raiz.visible = false;
      const pe = new THREE.Group(); pe.rotation.x = Math.PI / 2; // y do modelo → para fora do cartão
      const giro = new THREE.Group(); pe.add(giro); raiz.add(pe);
      const obj = construir(mat.id); giro.add(obj);
      const lg = placaLogo(1.3); lg.position.set(0, 0.32, -0.8); pe.add(lg); // logo do GEPTEC em pé, atrás do material
      const sombraM = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.18, depthWrite: false }));
      sombraM.position.z = 0.005; raiz.add(sombraM);
      cena.add(raiz);
      const a = { raiz, giro, obj, mat, visto: 0, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), novo: true };
      escalar(a); ancoras.set(n, a);
      return a;
    }
    const mx = new THREE.Vector3(), my = new THREE.Vector3(), mz = new THREE.Vector3(), base = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1);
    let ultimo = "";
    status("Aponte a câmera para o quadrado preto do cartão.");
    renderer.setAnimationLoop(t => {
      if (!ajustarCamera()) return;
      pc.drawImage(video, 0, 0, pw, ph);
      let marcadores = [];
      try { marcadores = detector.detect(pc.getImageData(0, 0, pw, ph)); } catch (e) { /* quadro ruim */ }
      for (const mk of marcadores) {
        const a = ancora(mk.id); if (!a) continue;
        let pose; try { pose = posit.pose(mk.corners.map(k => ({ x: k.x - pw / 2, y: -(k.y - ph / 2) }))); } catch (e) { continue; }
        const R = pose.bestRotation, T = pose.bestTranslation;
        if (!(T[2] > 0)) continue;
        mx.set(R[0][0], R[1][0], -R[2][0]).normalize(); my.set(R[0][1], R[1][1], -R[2][1]).normalize(); mz.crossVectors(mx, my).normalize();
        p.set(T[0], T[1], -T[2]);
        if (mz.dot(p) > 0) { my.negate(); mz.negate(); }
        base.makeBasis(mx, my, mz); q.setFromRotationMatrix(base);
        if (a.novo || t - a.visto > 500) { a.pos.copy(p); a.quat.copy(q); a.novo = false; } else { a.pos.lerp(p, 0.45); a.quat.slerp(q, 0.4); }
        a.visto = t; a.raiz.matrix.compose(a.pos, a.quat, um); a.raiz.visible = true;
      }
      const vistos = [];
      ancoras.forEach(a => { if (t - a.visto > 450) a.raiz.visible = false; else { vistos.push(a); if (girar) a.giro.rotation.y += 0.012; } });
      const txt = vistos.map(a => a.mat.id + a.escala).join();
      if (txt !== ultimo) {
        ultimo = txt;
        const info = ov.querySelector(".mk-info");
        if (vistos.length) {
          info.innerHTML = vistos.slice(0, 3).map(a => `<span><b>${esc(a.mat.nome)}</b> · ${esc(medidaTxt(a.obj))} · ${Math.abs(a.escala - REAL) < 0.01 ? "tamanho real" : "reduzido para caber no cartão"}</span>`).join("");
          info.hidden = false; status("Gire e incline o cartão para ver de todos os lados.");
          if (aoVer) vistos.forEach(a => aoVer(a.mat.id));
        } else { info.hidden = true; status("Aponte a câmera para o quadrado preto do cartão."); }
      }
      renderer.render(cena, camera);
    });
    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-x]"); if (!b) return;
      const x = b.dataset.x;
      if (x === "sair") return fechar();
      if (x === "girar") { girar = !girar; b.setAttribute("aria-pressed", String(girar)); }
      if (x === "real") { real = !real; b.setAttribute("aria-pressed", String(real)); ancoras.forEach(escalar); ultimo = ""; }
    });
  } catch (e) {
    fechar();
    throw new Error(e && e.name === "NotAllowedError" ? "a permissão da câmera foi negada. Libere a câmera nas configurações do navegador." : (e.message || String(e)));
  }
  return { fechar };
}

/* imprime imagens de cartão em tamanho real (4 por A4) */
export function imprimirImagens(urls){
  const j = window.open("", "_blank");
  if (!j) { alert("O navegador bloqueou a janela de impressão. Baixe o PNG e imprima pela galeria."); return; }
  j.document.write(`<!DOCTYPE html><html><head><title>Cartões de RA · LABQUIM</title><style>
    @page{size:A4;margin:8mm}body{margin:0;display:grid;grid-template-columns:repeat(2,105mm);justify-content:center}
    img{width:105mm;height:148mm;display:block;break-inside:avoid}</style></head><body>
    ${urls.map(u => `<img src="${u}">`).join("")}
    <script>Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>i.onload=r))).then(()=>{print();})<\/script></body></html>`);
  j.document.close();
}

function ret(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function cortar(c, t, larg){ t = String(t); while (c.measureText(t).width > larg && t.length > 4) t = t.slice(0, -2) + "…"; return t; }
