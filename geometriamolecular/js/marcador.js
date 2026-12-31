/* =========================================================
   GeoMol Quest · RA com cartão impresso (marcador)
   Cada molécula tem um marcador quadrado (dicionário ArUco MIP 36h12, biblioteca js-aruco2).
   O estudante aponta a câmera para o cartão e a molécula 3D aparece em pé sobre ele,
   acompanhando o cartão quando ele é girado ou inclinado. Funciona no navegador do celular
   (Android e iPhone), sem aplicativo: só precisa de câmera e HTTPS.
   ========================================================= */
import { $, esc, msgErro, dialogo, toast, formulaNoCanvas } from "./util.js";
import { barraCaptura } from "../../captura.js?v=7";

/* Número do marcador de cada molécula. NÃO reordenar: os cartões já impressos usam estes números.
   Molécula nova entra no fim da lista. */
const ORDEM = ["co2", "h2o", "nh3", "ch4", "bf3", "pf5", "sf6", "sf4", "xef4", "clf3", "so2", "so3", "no2-", "no3-", "i3-", "o3",
  "co3-2", "c2h4", "becl2", "pcl5", "c2h2", "ch2o", "so3-2", "no2", "nf3", "if5", "clo2-", "if4+", "asf5", "ccl4", "chcl3", "ch3cl",
  "cis-c2h2cl2", "trans-c2h2cl2", "xef2", "n2o", "cocl2", "if3", "if7"];
export const marcadorDe = id => ORDEM.indexOf(id);
const molDoMarcador = n => ORDEM[n];

const MM = 300 / 25.4, LARG = 105, ALT = 148;
const COR = { tinta: "#14213D", tinta2: "#3A4766", pri: "#0E9F8E", papel: "#F6F3EC", rosa: "#F2559A" };
const FT = "'Bricolage Grotesque','Segoe UI',system-ui,sans-serif", FC = "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif";

let promAruco = null;
export function carregarAruco(){
  if (window.AR && window.POS) return Promise.resolve();
  return promAruco || (promAruco = new Promise((ok, erro) => {
    const s = document.createElement("script");
    s.src = new URL("../vendor/aruco/aruco.js?v=1", import.meta.url).href;
    s.onload = () => ok(); s.onerror = () => { promAruco = null; erro(new Error("não foi possível carregar o leitor de cartões.")); };
    document.head.appendChild(s);
  }));
}

/* ---------- cartão para imprimir ---------- */
export const enderecoLeitor = () => new URL(location.pathname, location.origin).href + "#/cartoes-ra/ler";

export async function desenharCartaoRA(m, { logo, qrcode } = {}){
  await carregarAruco();
  const dic = new AR.Dictionary("ARUCO_MIP_36h12");
  const bits = dic.codeList[marcadorDe(m.id)], n = dic.markSize - 2;
  const cv = document.createElement("canvas");
  cv.width = Math.round(LARG * MM); cv.height = Math.round(ALT * MM);
  const c = cv.getContext("2d");
  c.scale(MM, MM);
  c.fillStyle = "#fff"; c.fillRect(0, 0, LARG, ALT);

  const x0 = 4, y0 = 4, w = LARG - 8, h = ALT - 8;
  ret(c, x0, y0, w, h, 5); c.fillStyle = COR.papel; c.fill();
  c.lineWidth = 0.7; c.strokeStyle = COR.tinta; c.stroke();

  // faixa do título
  c.save(); ret(c, x0, y0, w, 15, 5); c.clip(); c.fillStyle = COR.pri; c.fillRect(x0, y0, w, 15); c.restore();
  c.beginPath(); c.moveTo(x0, y0 + 15); c.lineTo(x0 + w, y0 + 15); c.stroke();
  c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; c.font = `800 5.4px ${FT}`; c.fillText("GeoMol Quest", x0 + 5, y0 + 7.6);
  c.font = `700 2.6px ${FC}`; c.fillText("CARTÃO DE REALIDADE AUMENTADA · GEPTEC/IFAL", x0 + 5, y0 + 11.8);
  if (logo) { c.save(); c.beginPath(); c.arc(x0 + w - 8.5, y0 + 7.5, 5.6, 0, 2 * Math.PI); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 0.5; c.stroke(); c.clip();
    c.drawImage(logo, x0 + w - 13.8, y0 + 2.2, 10.6, 10.6); c.restore(); }

  // fórmula e nome
  c.fillStyle = COR.tinta; c.textAlign = "center";
  formulaNoCanvas(c, m.formula, LARG / 2, y0 + 26.5, 10, 800, FT);
  c.font = `700 3.8px ${FC}`; c.fillText(cortar(c, m.nome, w - 10), LARG / 2, y0 + 32);

  // marcador: área branca (zona de silêncio) + borda preta + 6×6 bits
  const lado = 62, mx = (LARG - lado) / 2, my = y0 + 37.5, cel = lado / (n + 2);
  ret(c, mx - 5, my - 5, lado + 10, lado + 10, 3); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 0.3; c.strokeStyle = "#c9c2b2"; c.stroke();
  c.fillStyle = "#000"; c.fillRect(mx, my, lado, lado);
  c.fillStyle = "#fff";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
    if (bits[y * n + x] === "1") c.fillRect(mx + (x + 1) * cel - 0.02, my + (y + 1) * cel - 0.02, cel + 0.04, cel + 0.04);

  // rodapé: QR para abrir o leitor + instruções
  const ry = my + lado + 8;
  if (qrcode) {
    const q = qrcode(0, "M"); q.addData(enderecoLeitor()); q.make();
    const qs = 22, nq = q.getModuleCount(), cq = qs / (nq + 4);
    c.fillStyle = "#fff"; c.fillRect(x0 + 5, ry, qs, qs); c.fillStyle = "#000";
    for (let r = 0; r < nq; r++) for (let k = 0; k < nq; k++) if (q.isDark(r, k)) c.fillRect(x0 + 5 + (k + 2) * cq, ry + (r + 2) * cq, cq + 0.02, cq + 0.02);
  }
  c.textAlign = "left"; c.fillStyle = COR.tinta;
  const tx = x0 + 31;
  c.font = `800 3px ${FC}`; c.fillText("COMO VER EM 3D", tx, ry + 3.2);
  c.font = `600 2.7px ${FC}`; c.fillStyle = COR.tinta2;
  ["1. Leia o QR Code com o celular", "   (ou abra GeoMol Quest › Cartões).", "2. Aponte a câmera para o quadrado", "   preto: a molécula aparece em cima.", "3. Gire e incline o cartão para ver", "   a molécula de todos os lados."]
    .forEach((l, i) => c.fillText(l, tx, ry + 7.4 + i * 3.1));
  c.fillStyle = COR.rosa; c.fillRect(tx, ry + 26.2, 1, 3.4);
  c.fillStyle = COR.tinta; c.font = `800 2.9px ${FC}`; c.fillText(cortar(c, "Geometria: " + m.geo_molecular.nome, w - 33), tx + 2.2, ry + 28.9);

  // linhas de corte
  c.strokeStyle = "#9aa1b5"; c.lineWidth = 0.2; c.setLineDash([1.2, 1.2]); c.strokeRect(0.3, 0.3, LARG - 0.6, ALT - 0.6);
  return cv;
}

/* Diálogo com o cartão de uma molécula (página de RA). */
export async function mostrarCartao(m){
  try {
    const [logo, qr] = await Promise.all([carregarImg("geptec-circulo.png"), import("../vendor/qrcode/qrcode.js")]);
    await document.fonts.ready;
    const cv = await desenharCartaoRA(m, { logo, qrcode: qr.default });
    const blob = await new Promise(r => cv.toBlob(r, "image/png")), url = URL.createObjectURL(blob), nome = `geomol-quest-cartao-ra-${m.id}.png`;
    const p = dialogo({ titulo: `🃏 Cartão de RA · ${esc(m.formula)}`, html: `
      <p class="dica">Imprima em tamanho real (10,5 × 14,8 cm), sem “ajustar à página” se possível. Depois toque em <b>Cartão impresso</b> e aponte a câmera para o quadrado.</p>
      <img src="${url}" alt="Cartão de RA de ${esc(m.nome)}" style="display:block;width:100%;max-width:320px;margin:8px auto;border:1px solid #ccc;border-radius:8px">
      <p style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><a class="btn pri" href="${url}" download="${nome}">⬇️ Baixar PNG</a>
      <button type="button" class="btn" id="mkImp">🖨️ Imprimir</button></p>` });
    const b = $("#mkImp"); if (b) b.onclick = () => imprimirImagens([url]);
    await p;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { msgErro(e); }
}

/* Imprime imagens de cartão em tamanho real numa janela à parte (4 por A4). */
export function imprimirImagens(urls){
  const j = window.open("", "_blank");
  if (!j) { toast("O navegador bloqueou a janela de impressão. Baixe o PNG e imprima pela galeria.", "erro"); return; }
  j.document.write(`<!DOCTYPE html><html><head><title>Cartões de RA · GeoMol Quest</title><style>
    @page{size:A4;margin:8mm}body{margin:0;display:grid;grid-template-columns:repeat(2,105mm);justify-content:center}
    img{width:105mm;height:148mm;display:block;break-inside:avoid}</style></head><body>
    ${urls.map(u => `<img src="${u}">`).join("")}
    <script>Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>i.onload=r))).then(()=>{print();})<\/script></body></html>`);
  j.document.close();
}

/* ---------- leitor: câmera + detecção + molécula sobre o cartão ---------- */
export async function abrirLeitor(ctx, { G } = {}){
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw new Error("este navegador não dá acesso à câmera" + (isSecureContext ? "." : " (a página precisa estar em HTTPS)."));
  const ov = document.createElement("div");
  ov.className = "mk-ov";
  ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Leitor de cartões de Realidade Aumentada");
  ov.innerHTML = `<video playsinline muted autoplay></video><canvas class="mk-3d"></canvas>
    <p class="xr-status mk-status" role="status">Abrindo a câmera…</p>
    <div class="mk-info" id="mkInfo" hidden></div>
    <div class="xr-bot">
      <button type="button" data-x="girar" aria-pressed="true">⟳ Girar</button>
      <button type="button" data-x="pares" aria-pressed="true">Pares</button>
      <button type="button" data-x="angulos" aria-pressed="false">Ângulos</button>
      <button type="button" data-x="rotulos" aria-pressed="true">Rótulos</button>
      <button type="button" data-x="sair" class="sair">Sair</button>
    </div>`;
  document.body.appendChild(ov);
  document.body.classList.add("mk-aberto");
  const status = t => { ov.querySelector(".mk-status").textContent = t; };
  let stream = null, fechado = false, renderer = null, ajustar = null;

  const fechar = () => {
    if (fechado) return; fechado = true;
    if (stream) stream.getTracks().forEach(t => t.stop());
    cap.remover();
    if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    window.removeEventListener("hashchange", fechar); if (ajustar) window.removeEventListener("resize", ajustar); document.removeEventListener("keydown", tecla);
    ov.remove(); document.body.classList.remove("mk-aberto");
  };
  const tecla = e => { if (e.key === "Escape") fechar(); };
  // foto e vídeo do cartão com a molécula (só administrador)
  const cap = barraCaptura(ov, () => renderer ? { canvas: ov.querySelector(".mk-3d"), video: ov.querySelector("video") } : null, () => "geomol-cartao-impresso", { classe: "cap-mk", marca: "GeoMol Quest · GEPTEC/IFAL" });
  window.addEventListener("hashchange", fechar); document.addEventListener("keydown", tecla);

  try {
    const [THREE, { construirGrupo }] = await Promise.all([import("three"), import("./visor3d.js"), carregarAruco()]);
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (fechado) { stream.getTracks().forEach(t => t.stop()); return; }
    const video = ov.querySelector("video");
    video.srcObject = stream; await video.play();

    renderer = new THREE.WebGLRenderer({ canvas: ov.querySelector(".mk-3d"), antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 200);
    cena.add(new THREE.HemisphereLight(0xeaf2ff, 0x30384f, 1.5));
    const luz = new THREE.DirectionalLight(0xffffff, 1.6); luz.position.set(1, 2, 3); camera.add(luz); cena.add(camera);

    const detector = new AR.Detector({ dictionaryName: "ARUCO_MIP_36h12", maxHammingDistance: 4 });
    const proc = document.createElement("canvas"), pc = proc.getContext("2d", { willReadFrequently: true });
    let pw = 0, ph = 0, foco = 1, posit = null;
    const op = { pares: true, angulos: false, rotulos: true, poliedro: "nenhum", dipolo: false };
    let girar = true;
    const ancoras = new Map(); // marcador -> { raiz, giro, mol, visto }

    function ajustarCamera(){
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return false;
      if (vw !== ajustarCamera.vw || vh !== ajustarCamera.vh) {
        ajustarCamera.vw = vw; ajustarCamera.vh = vh;
        pw = Math.min(640, vw); ph = Math.round(pw * vh / vw);
        proc.width = pw; proc.height = ph;
        foco = 0.82 * pw; // câmera traseira típica: ~63° de campo horizontal
        posit = new POS.Posit(1, foco);
        camera.fov = 2 * Math.atan(ph / 2 / foco) * 180 / Math.PI;
        ajustar();
      }
      return true;
    }
    // a imagem da câmera cobre a tela (object-fit: cover); a câmera 3D recorta igual
    ajustar = function (){
      const W = innerWidth, H = innerHeight;
      renderer.setSize(W, H, false);
      if (!pw) return;
      const s = Math.max(W / pw, H / ph), fw = pw * s, fh = ph * s;
      camera.aspect = pw / ph;
      camera.setViewOffset(fw, fh, (fw - W) / 2, (fh - H) / 2, W, H);
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", ajustar);

    function montarMol(a){
      a.giro.clear();
      const g = construirGrupo(a.mol, op);
      const r = Math.max(1.2, ...a.mol.atomos.map(at => Math.hypot(...at.pos))) + 0.45;
      g.scale.setScalar(0.62 / r);
      a.giro.add(g);
    }
    function ancora(n){
      if (ancoras.has(n)) return ancoras.get(n);
      const mol = ctx.molecula(molDoMarcador(n));
      if (!mol) return null;
      const raiz = new THREE.Group(); raiz.matrixAutoUpdate = false; raiz.visible = false;
      const pe = new THREE.Group(); pe.rotation.x = Math.PI / 2; pe.position.z = 0.72; // em pé, flutuando acima do cartão
      const giro = new THREE.Group(); pe.add(giro); raiz.add(pe);
      // sombra suave no cartão
      const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
      sombra.position.z = 0.01; raiz.add(sombra);
      cena.add(raiz);
      const a = { raiz, giro, mol, visto: 0, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), novo: true };
      montarMol(a);
      ancoras.set(n, a);
      return a;
    }

    const mx = new THREE.Vector3(), my = new THREE.Vector3(), mz = new THREE.Vector3(), base = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3();
    let registrado = false, ultimoTexto = "";
    status("Aponte a câmera para o quadrado preto do cartão.");

    renderer.setAnimationLoop(t => {
      if (!ajustarCamera()) return;
      pc.drawImage(video, 0, 0, pw, ph);
      let marcadores = [];
      try { marcadores = detector.detect(pc.getImageData(0, 0, pw, ph)); } catch (e) { console.error(e); }
      for (const mk of marcadores) {
        const a = ancora(mk.id); if (!a) continue;
        const pts = mk.corners.map(k => ({ x: k.x - pw / 2, y: -(k.y - ph / 2) }));
        let pose; try { pose = posit.pose(pts); } catch (e) { continue; }
        const R = pose.bestRotation, T = pose.bestTranslation;
        if (!(T[2] > 0)) continue;
        // POSIT usa z para frente; o three.js usa z para trás: inverte z
        mx.set(R[0][0], R[1][0], -R[2][0]).normalize();
        my.set(R[0][1], R[1][1], -R[2][1]).normalize();
        mz.crossVectors(mx, my).normalize();
        p.set(T[0], T[1], -T[2]);
        if (mz.dot(p) > 0) { my.negate(); mz.negate(); } // a face do cartão aponta para a câmera
        base.makeBasis(mx, my, mz); q.setFromRotationMatrix(base);
        if (a.novo || t - a.visto > 500) { a.pos.copy(p); a.quat.copy(q); a.novo = false; }
        else { a.pos.lerp(p, 0.45); a.quat.slerp(q, 0.4); }
        a.visto = t;
        a.raiz.matrix.compose(a.pos, a.quat, new THREE.Vector3(1, 1, 1));
        a.raiz.visible = true;
      }
      const vistas = [];
      ancoras.forEach(a => {
        if (t - a.visto > 450) a.raiz.visible = false;
        else { vistas.push(a.mol); if (girar) a.giro.rotation.y += 0.012; }
      });
      const txt = vistas.map(m => m.id).join();
      if (txt !== ultimoTexto) {
        ultimoTexto = txt;
        const info = $("#mkInfo", ov);
        if (vistas.length) {
          info.innerHTML = vistas.slice(0, 3).map(m => `<span><b>${esc(m.formula)}</b> ${esc(m.nome)} · ${esc(m.geo_molecular.nome)}${m.axe ? " · " + esc(m.axe) : ""}</span>`).join("");
          info.hidden = false;
          status("Gire e incline o cartão para ver a molécula de todos os lados.");
          if (!registrado && G) { registrado = true; try { G.registrar("ra", { real: true }); } catch (e) {} }
        } else { info.hidden = true; status("Aponte a câmera para o quadrado preto do cartão."); }
      }
      renderer.render(cena, camera);
    });

    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-x]"); if (!b) return;
      const x = b.dataset.x;
      if (x === "sair") return fechar();
      if (x === "girar") girar = !girar;
      if (x === "pares") op.pares = !op.pares;
      if (x === "rotulos") op.rotulos = !op.rotulos;
      if (x === "angulos") op.angulos = op.angulos ? false : "ambos";
      b.setAttribute("aria-pressed", String(x === "girar" ? girar : !!op[x]));
      if (x !== "girar") ancoras.forEach(montarMol);
    });
  } catch (e) {
    fechar();
    throw new Error(e && e.name === "NotAllowedError" ? "a permissão da câmera foi negada. Libere a câmera nas configurações do navegador." : (e.message || String(e)));
  }
  return { fechar };
}

/* ---------- utilitários ---------- */
function ret(c, x, y, w, h, r){
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function cortar(c, t, larg){ t = String(t); while (c.measureText(t).width > larg && t.length > 4) t = t.slice(0, -2) + "…"; return t; }
export const carregarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
