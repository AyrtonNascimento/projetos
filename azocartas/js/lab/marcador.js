/* =========================================================
   RA com cartão impresso: marcadores próprios dos dois Azo (codigos.js) e leitor pela câmera (js-aruco2, cópia do GeoMol Quest).
   Cada molécula tem um número fixo em dados/moleculas.json. Os outros jogos usam outro conjunto de quadros: cada plataforma só
   reconhece os próprios cartões. A imagem da câmera não sai do aparelho.
   ========================================================= */
import { $, esc } from "../../../geometriamolecular/js/util.js";
import { barraCaptura } from "../../../captura.js?v=6";
import { FUNCOES } from "./funcoes.js"; import { NOME, BITS, CODIGOS } from "./codigos.js";

let promAruco = null;
export function carregarAruco(){
  const nosso = () => { AR.DICTIONARIES[NOME] = { nBits: BITS, tau: 11, codeList: CODIGOS }; }; if (window.AR && window.POS) { nosso(); return Promise.resolve(); }
  return promAruco || (promAruco = new Promise((ok, erro) => {
    const s = document.createElement("script"); s.src = new URL("../../../geometriamolecular/vendor/aruco/aruco.js?v=1", import.meta.url).href;
    s.onload = () => { nosso(); ok(); }; s.onerror = () => { promAruco = null; erro(new Error("o leitor de cartões não carregou.")); }; document.head.appendChild(s);
  }));
}
/* desenha o marcador n num canvas, com a borda branca que a leitura exige */
export function desenharMarcador(c, n, x, y, lado){
  const dic = new AR.Dictionary(NOME), bits = dic.codeList[n], k = dic.markSize - 2, cel = lado / (k + 2);
  c.fillStyle = "#fff"; c.fillRect(x - cel * 0.8, y - cel * 0.8, lado + cel * 1.6, lado + cel * 1.6);
  c.fillStyle = "#000"; c.fillRect(x, y, lado, lado); c.fillStyle = "#fff";
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) if (bits[j * k + i] === "1") c.fillRect(x + (i + 1) * cel - 0.05, y + (j + 1) * cel - 0.05, cel + 0.1, cel + 0.1);
}

/* Botões que mudam o modelo, iguais no cartão e na RA com rastreamento */
const EST = ["bolas", "palitos", "espaco", "superficie"], EST_TXT = ["Esferas", "Bastões", "Espacial", "Superfície"];
export const opcoesRA = (op = {}) => ({ estilo: "bolas", hidrogenios: true, rotulos: "hetero", angulos: false, grupos: false, ...op });
export const botoesModelo = op => `<button type="button" data-x="menor" aria-label="Diminuir">−</button><button type="button" data-x="maior" aria-label="Aumentar">+</button>
  <button type="button" data-x="estilo">${EST_TXT[EST.indexOf(op.estilo)]}</button><button type="button" data-x="grupos" aria-pressed="${op.grupos}">Funções</button>
  <button type="button" data-x="rotulos" aria-pressed="${op.rotulos === "todos"}">Símbolos</button><button type="button" data-x="hidrogenios" aria-pressed="${op.hidrogenios}">H</button>`;
export function mudarModelo(b, op){ // true quando o modelo precisa ser refeito
  const x = b.dataset.x;
  if (x === "estilo") { op.estilo = EST[(EST.indexOf(op.estilo) + 1) % 4]; b.textContent = EST_TXT[EST.indexOf(op.estilo)]; return true; }
  if (x === "rotulos") { op.rotulos = op.rotulos === "todos" ? "hetero" : "todos"; b.setAttribute("aria-pressed", String(op.rotulos === "todos")); return true; }
  if (x === "grupos" || x === "hidrogenios") { op[x] = !op[x]; b.setAttribute("aria-pressed", String(op[x])); return true; }
  return false;
}

export async function abrirLeitor(ctx){
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw new Error("este navegador não dá acesso à câmera" + (isSecureContext ? "." : ". A página precisa estar em HTTPS."));
  const op = opcoesRA(), ov = document.createElement("div"); ov.className = "mk-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Leitor de cartões de Realidade Aumentada");
  ov.innerHTML = `<video playsinline muted autoplay></video><canvas class="mk-3d"></canvas><p class="xr-status" role="status">Abrindo a câmera…</p>
    <div class="xr-baixo"><div class="mk-info" hidden></div><div class="xr-bot"><button type="button" data-x="girar" aria-pressed="true">Girar</button>${botoesModelo(op)}<button type="button" data-x="sair" class="sair">Sair</button></div></div>`;
  document.body.appendChild(ov); document.body.classList.add("mk-aberto"); $("[data-x=sair]", ov).focus();
  const status = t => { $(".xr-status", ov).textContent = t; }, APONTE = "Aponte a câmera para o quadrado preto do cartão.";
  let stream = null, fechado = false, renderer = null, ajustar = null, naVista = [], legendaDe = () => ({});
  const cap = barraCaptura(ov, () => renderer ? { canvas: $(".mk-3d", ov), video: $("video", ov) } : null, () => "azocartas-cartao", { classe: "cap-mk", marca: "AzoCartas · GEPTEC/IFAL", legenda: () => legendaDe(naVista) });
  const fechar = () => {
    if (fechado) return; fechado = true; if (stream) stream.getTracks().forEach(t => t.stop()); if (cap) cap.remover();
    if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    removeEventListener("hashchange", fechar); if (ajustar) removeEventListener("resize", ajustar); document.removeEventListener("keydown", tecla); ov.remove(); document.body.classList.remove("mk-aberto");
  };
  const tecla = e => { if (e.key === "Escape") fechar(); }; addEventListener("hashchange", fechar); document.addEventListener("keydown", tecla);
  let girar = true, tam = 1; const ancoras = new Map(); let montarMol = () => {};
  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-x]"); if (!b) return; const x = b.dataset.x;
    if (x === "sair") return fechar();
    if (x === "girar") { girar = !girar; b.setAttribute("aria-pressed", String(girar)); return; }
    if (x === "maior" || x === "menor") tam = Math.min(3, Math.max(0.4, tam * (x === "maior" ? 1.25 : 0.8)));
    if (mudarModelo(b, op) || x === "maior" || x === "menor") ancoras.forEach(a => montarMol(a));
  });
  try {
    const [THREE, { construirGrupo, limpar, placaNome, legendaDe: ld }] = await Promise.all([import("three"), import("./visor.js"), carregarAruco()]);
    legendaDe = ld; stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (fechado) { stream.getTracks().forEach(t => t.stop()); return { fechar }; }
    const video = $("video", ov); video.srcObject = stream; await video.play();
    renderer = new THREE.WebGLRenderer({ canvas: $(".mk-3d", ov), antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0);
    const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 200), luz = new THREE.DirectionalLight(0xffffff, 1.7);
    cena.add(new THREE.HemisphereLight(0xffffff, 0x53606a, 1.6)); luz.position.set(1, 2, 3); camera.add(luz); cena.add(camera);
    const detector = new AR.Detector({ dictionaryName: NOME, maxHammingDistance: 4 }), proc = document.createElement("canvas"), pc = proc.getContext("2d", { willReadFrequently: true });
    let pw = 0, ph = 0, vw = 0, vh = 0, posit = null;
    const prepararCamera = () => {
      if (!video.videoWidth) return false;
      if (vw !== video.videoWidth || vh !== video.videoHeight) {
        vw = video.videoWidth; vh = video.videoHeight; pw = proc.width = Math.min(640, vw); ph = proc.height = Math.round(pw * vh / vw);
        const foco = 0.82 * Math.max(pw, ph); posit = new POS.Posit(1, foco); camera.fov = 2 * Math.atan(ph / 2 / foco) * 180 / Math.PI; ajustar(); // câmera traseira típica: uns 63° no lado maior
      }
      return true;
    };
    ajustar = () => { const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); if (!pw) return; const s = Math.max(W / pw, H / ph), fw = pw * s, fh = ph * s; camera.aspect = pw / ph; camera.setViewOffset(fw, fh, (fw - W) / 2, (fh - H) / 2, W, H); camera.updateProjectionMatrix(); };
    addEventListener("resize", ajustar);
    montarMol = a => {
      limpar(a.giro); const g = construirGrupo(a.modelo, op), r = Math.max(2, ...a.modelo.atomos.map(x => Math.hypot(...x.pos))) + 0.6; // 1 unidade = lado do marcador
      g.scale.setScalar(0.85 * tam / r); a.giro.add(g); a.pe.position.z = 0.85 * tam + 0.1;
    };
    const ancora = n => {
      if (ancoras.has(n)) return ancoras.get(n);
      const m = ctx.D.porMarcador.get(n); if (!m) return null;
      const raiz = new THREE.Group(), pe = new THREE.Group(), giro = new THREE.Group(); raiz.matrixAutoUpdate = false; raiz.visible = false; pe.rotation.x = Math.PI / 2; pe.add(giro); raiz.add(pe);
      const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false })); sombra.position.z = 0.01; raiz.add(sombra);
      // na borda de baixo do marcador, perto de quem olha
      const placa = placaNome(m, 0.3, 1.9); placa.position.set(0, -0.66, 0.12); raiz.add(placa); cena.add(raiz);
      const a = { raiz, pe, giro, m, modelo: ctx.modelo(m), visto: -1e9, pos: new THREE.Vector3(), quat: new THREE.Quaternion() }; montarMol(a); ancoras.set(n, a); return a;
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
      const vistas = []; ancoras.forEach(a => { if (t - a.visto > 450) a.raiz.visible = false; else { vistas.push(a.m); if (girar) a.giro.rotation.y += 0.012; } });
      const chave = vistas.map(m => m.id).join();
      if (chave !== ultimo) {
        ultimo = chave; naVista = vistas; const i = $(".mk-info", ov); i.hidden = !vistas.length;
        i.innerHTML = vistas.slice(0, 3).map(m => `<span><b>${esc(m.nome)}</b>, ${m.formula}. ${m.funcoes.map(f => FUNCOES[f].nome).join(", ")}</span>`).join("");
        status(vistas.length ? "Gire e incline o cartão para ver a molécula de todos os lados." : APONTE); vistas.forEach(m => ctx.progresso.marcar("vistas", m.id));
      }
      renderer.render(cena, camera);
    });
  } catch (e) { fechar(); throw new Error(e && e.name === "NotAllowedError" ? "a permissão da câmera foi negada. Libere a câmera nas configurações do navegador." : e && e.name === "NotFoundError" ? "nenhuma câmera foi encontrada neste aparelho." : (e.message || String(e))); }
  return { fechar };
}
