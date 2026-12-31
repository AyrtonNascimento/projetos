/* Ludo das Ligações Químicas · leitor dos cartões de RA impressos.
   A câmera procura os marcadores próprios do Ludo (codigos.js) com o js-aruco2 do GeoMol Quest e põe a molécula em 3D
   em pé sobre cada cartão. Mais de um cartão na mesa: aparecem todas. A imagem da câmera não sai do aparelho. */
import { $, esc } from "./util.js";
import { barraCaptura } from "../../captura.js?v=6";
import { NOME, BITS, CODIGOS, ORDEM } from "./codigos.js";

let promAruco = null;
export function carregarAruco(){
  const nosso = () => { AR.DICTIONARIES[NOME] = { nBits: BITS, tau: 11, codeList: CODIGOS }; };
  if (window.AR && window.POS) { nosso(); return Promise.resolve(); }
  return promAruco || (promAruco = new Promise((ok, erro) => {
    const s = document.createElement("script"); s.src = new URL("../../geometriamolecular/vendor/aruco/aruco.js?v=1", import.meta.url).href;
    s.onload = () => { nosso(); ok(); }; s.onerror = () => { promAruco = null; erro(new Error("o leitor de cartões não carregou.")); }; document.head.appendChild(s);
  }));
}
/* desenha o marcador n num canvas (em milímetros), com a borda branca que a leitura exige */
export function desenharMarcador(c, n, x, y, lado){
  const dic = new AR.Dictionary(NOME), bits = dic.codeList[n], k = dic.markSize - 2, cel = lado / (k + 2);
  c.fillStyle = "#fff"; c.fillRect(x - cel * 0.8, y - cel * 0.8, lado + cel * 1.6, lado + cel * 1.6);
  c.fillStyle = "#000"; c.fillRect(x, y, lado, lado); c.fillStyle = "#fff";
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) if (bits[j * k + i] === "1") c.fillRect(x + (i + 1) * cel - 0.05, y + (j + 1) * cel - 0.05, cel + 0.1, cel + 0.1);
}
/* o modelo 3D de uma substância do catálogo (o NaCl vira um pedaço do retículo) */
export function modelo3D(THREE, construirGrupo, mol, estilo = "bolas"){
  if (!mol.cristal) return construirGrupo(mol, { pares: true, paresTerminais: !!mol.simples || mol.id === "hcl", angulos: false, rotulos: true, dipolo: false, poliedro: "nenhum", estilo });
  const g = new THREE.Group(), na = new THREE.MeshPhongMaterial({ color: 0xab5cf2, shininess: 60 }), cl = new THREE.MeshPhongMaterial({ color: 0x1ff01f, shininess: 60 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
    const e = (i + j + k) % 2 === 0, m = new THREE.Mesh(new THREE.SphereGeometry(e ? 0.42 : 0.62, 24, 16), e ? na : cl); m.position.set((i - 1) * 1.4, (j - 1) * 1.4, (k - 1) * 1.4); g.add(m);
  }
  return g;
}
const raioDe = mol => mol.cristal ? 2.6 : Math.max(1.4, ...mol.atomos.map(a => Math.hypot(...a.pos))) + 0.7;

export async function abrirLeitor({ catalogo }){
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw new Error("este navegador não dá acesso à câmera" + (isSecureContext ? "." : ". A página precisa estar em HTTPS."));
  const ov = document.createElement("div"); ov.className = "mk-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Leitor de cartões de Realidade Aumentada");
  ov.innerHTML = `<video playsinline muted autoplay></video><canvas class="mk-3d"></canvas><p class="mk-status" role="status">Abrindo a câmera…</p>
    <div class="mk-baixo"><div class="mk-info" hidden></div><div class="mk-bts"><button type="button" class="bt" data-x="girar" aria-pressed="true">⟳ Girar</button><button type="button" class="bt" data-x="menor" aria-label="Diminuir">−</button><button type="button" class="bt" data-x="maior" aria-label="Aumentar">+</button><button type="button" class="bt" data-x="estilo">⚪ Bolas e varetas</button><button type="button" class="bt c3d-sair" data-x="sair">✕ Sair</button></div></div>`;
  document.body.appendChild(ov); document.body.classList.add("c3d-aberto"); $("[data-x=sair]", ov).focus();
  const status = t => { $(".mk-status", ov).textContent = t; }, APONTE = "Aponte a câmera para o quadrado preto do cartão.";
  let stream = null, fechado = false, renderer = null, ajustar = null, naVista = [];
  const cap = barraCaptura($(".mk-bts", ov), () => renderer ? { canvas: $(".mk-3d", ov), video: $("video", ov) } : null, () => "ludo-cartao-ra",
    { classe: "cap-mk", marca: "Ludo das Ligações Químicas · GEPTEC/IFAL", legenda: () => naVista.length ? { titulo: naVista.map(m => m.formula).join(" · "), sub: naVista.map(m => m.nome).join(", ") } : null });
  const tecla = e => { if (e.key === "Escape") fechar(); };
  function fechar(){
    if (fechado) return; fechado = true; if (stream) stream.getTracks().forEach(t => t.stop()); if (cap) cap.remover();
    if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    removeEventListener("hashchange", fechar); if (ajustar) removeEventListener("resize", ajustar); document.removeEventListener("keydown", tecla); ov.remove(); document.body.classList.remove("c3d-aberto");
  }
  addEventListener("hashchange", fechar); document.addEventListener("keydown", tecla);
  let girar = true, tam = 1, estilo = "bolas"; const ancoras = new Map(); let montarMol = () => {};
  const EST = { bolas: "⚪ Bolas e varetas", espaco: "🔴 Preenchimento", palitos: "╱ Varetas" };
  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-x]"); if (!b) return; const x = b.dataset.x;
    if (x === "sair") return fechar();
    if (x === "girar") { girar = !girar; b.setAttribute("aria-pressed", String(girar)); return; }
    if (x === "maior" || x === "menor") tam = Math.min(3, Math.max(0.4, tam * (x === "maior" ? 1.25 : 0.8)));
    if (x === "estilo") { estilo = { bolas: "espaco", espaco: "palitos", palitos: "bolas" }[estilo]; b.textContent = EST[estilo]; }
    ancoras.forEach(a => montarMol(a));
  });
  try {
    const [THREE, { construirGrupo }, { rotulo }, cat] = await Promise.all([import("three"), import("../../geometriamolecular/js/visor3d.js"), import("./palco3d.js"), catalogo(), carregarAruco()]);
    if (fechado) return { fechar };
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (fechado) { stream.getTracks().forEach(t => t.stop()); return { fechar }; }
    const video = $("video", ov); video.srcObject = stream; await video.play();
    renderer = new THREE.WebGLRenderer({ canvas: $(".mk-3d", ov), antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0);
    const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 200), luz = new THREE.DirectionalLight(0xffffff, 1.7);
    cena.add(new THREE.HemisphereLight(0xffffff, 0x53606a, 1.6)); luz.position.set(1, 2, 3); camera.add(luz); cena.add(camera);
    const detector = new AR.Detector({ dictionaryName: NOME, maxHammingDistance: 4 }), proc = document.createElement("canvas"), pc = proc.getContext("2d", { willReadFrequently: true });
    let pw = 0, ph = 0, vw = 0, vh = 0, posit = null;
    ajustar = () => { const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); if (!pw) return; const s = Math.max(W / pw, H / ph), fw = pw * s, fh = ph * s; camera.aspect = pw / ph; camera.setViewOffset(fw, fh, (fw - W) / 2, (fh - H) / 2, W, H); camera.updateProjectionMatrix(); };
    addEventListener("resize", ajustar);
    const prepararCamera = () => {
      if (!video.videoWidth) return false;
      if (vw !== video.videoWidth || vh !== video.videoHeight) {
        vw = video.videoWidth; vh = video.videoHeight; pw = proc.width = Math.min(640, vw); ph = proc.height = Math.round(pw * vh / vw);
        const foco = 0.82 * Math.max(pw, ph); posit = new POS.Posit(1, foco); camera.fov = 2 * Math.atan(ph / 2 / foco) * 180 / Math.PI; ajustar();
      }
      return true;
    };
    montarMol = a => { a.giro.clear(); const g = modelo3D(THREE, construirGrupo, a.mol, estilo); g.scale.setScalar(0.85 * tam / raioDe(a.mol)); a.giro.add(g); a.pe.position.z = 0.85 * tam + 0.1; };
    const ancora = n => {
      if (ancoras.has(n)) return ancoras.get(n);
      const mol = cat.todas[ORDEM[n]]; if (!mol) return null;
      const raiz = new THREE.Group(), pe = new THREE.Group(), giro = new THREE.Group(); raiz.matrixAutoUpdate = false; raiz.visible = false; pe.rotation.x = Math.PI / 2; pe.add(giro); raiz.add(pe);
      const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false })); sombra.position.z = 0.01; raiz.add(sombra);
      const placa = rotulo(mol.formula + " · " + mol.nome, { h: 0.16, cor: "#fff", fundo: "rgba(10,16,40,.85)" }); placa.position.set(0, -0.68, 0.12); raiz.add(placa); cena.add(raiz);
      const a = { raiz, pe, giro, mol, visto: -1e9, pos: new THREE.Vector3(), quat: new THREE.Quaternion() }; montarMol(a); ancoras.set(n, a); return a;
    };
    const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1), base = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(); let ultimo = "";
    status(APONTE);
    renderer.setAnimationLoop(t => {
      if (!prepararCamera()) return;
      pc.drawImage(video, 0, 0, pw, ph); let achados = [];
      try { achados = detector.detect(pc.getImageData(0, 0, pw, ph)); } catch (e) { console.error(e); }
      for (const mk of achados) {
        const a = ancora(mk.id); if (!a) continue;
        let pose; try { pose = posit.pose(mk.corners.map(k => ({ x: k.x - pw / 2, y: -(k.y - ph / 2) }))); } catch (e) { continue; }
        const R = pose.bestRotation, T = pose.bestTranslation; if (!(T[2] > 0)) continue;
        X.set(R[0][0], R[1][0], -R[2][0]).normalize(); Y.set(R[0][1], R[1][1], -R[2][1]).normalize(); Z.crossVectors(X, Y).normalize(); p.set(T[0], T[1], -T[2]); // POSIT olha para +z; o three.js, para −z
        if (Z.dot(p) > 0) { Y.negate(); Z.negate(); }
        base.makeBasis(X, Y, Z); q.setFromRotationMatrix(base);
        if (t - a.visto > 500) { a.pos.copy(p); a.quat.copy(q); } else { a.pos.lerp(p, 0.45); a.quat.slerp(q, 0.4); }
        a.visto = t; a.raiz.matrix.compose(a.pos, a.quat, um); a.raiz.visible = true;
      }
      const vistas = []; ancoras.forEach(a => { if (t - a.visto > 450) a.raiz.visible = false; else { vistas.push(a.mol); if (girar) a.giro.rotation.y += 0.012; } });
      const chave = vistas.map(m => m.id).join();
      if (chave !== ultimo) {
        ultimo = chave; naVista = vistas; const i = $(".mk-info", ov); i.hidden = !vistas.length;
        i.innerHTML = vistas.slice(0, 3).map(m => `<span><b>${esc(m.formula)}</b> · ${esc(m.nome)}${m.geo_molecular ? `: ${esc(m.geo_molecular.nome.toLowerCase())}` : m.cristal ? ": retículo cristalino" : ""}</span>`).join("");
        status(vistas.length ? "Gire e incline o cartão para ver a molécula de todos os lados." : APONTE);
      }
      renderer.render(cena, camera);
    });
  } catch (e) {
    fechar();
    throw new Error(e && e.name === "NotAllowedError" ? "a permissão da câmera foi negada. Libere a câmera nas configurações do navegador." : e && e.name === "NotFoundError" ? "nenhuma câmera foi encontrada neste aparelho." : (e.message || String(e)));
  }
  return { fechar };
}
