/* RadioLab 3D · leitor dos cartões de RA impressos (V6.0).
   A câmera procura os marcadores próprios do RadioLab (codigos.js) com o js-aruco2 do GeoMol Quest e põe, em pé sobre cada
   cartão, o núcleo (cartão de núcleo) ou a emissão (cartão de emissão). Com um cartão de núcleo e um de emissão na mesa,
   o núcleo se transforma no produto, se aquela emissão for um modo de decaimento dele na base (modo experimental).
   A imagem da câmera é processada só no aparelho: nada é gravado nem enviado. */
import { esc } from "../../geometriamolecular/js/util.js";
import { barraCaptura } from "../../captura.js?v=7";
import { NOME, BITS, CODIGOS, ORDEM } from "./codigos.js";

const $ = (q, r = document) => r.querySelector(q);
export const EMISSAO = {
  alfa: { s: "α", nome: "Partícula alfa", txt: "2 prótons e 2 nêutrons (núcleo de hélio-4). A − 4 e Z − 2." },
  betaMenos: { s: "β⁻", nome: "Beta menos", txt: "um nêutron vira próton; o elétron e o antineutrino são criados nesse momento. A igual, Z + 1." },
  gama: { s: "γ", nome: "Radiação gama", txt: "só energia (onda eletromagnética). A e Z não mudam." },
  betaMais: { s: "β⁺", nome: "Beta mais", txt: "um próton vira nêutron; o pósitron e o neutrino são criados nesse momento. A igual, Z − 1." },
  captura: { s: "CE", nome: "Captura eletrônica", txt: "o núcleo captura um elétron da eletrosfera; um próton vira nêutron e sai um neutrino. A igual, Z − 1." },
  ti: { s: "γ (TI)", nome: "Transição isomérica", txt: "o núcleo metaestável libera energia como radiação γ. A e Z não mudam." }
};

let promAruco = null;
export function carregarAruco(){
  const nosso = () => { AR.DICTIONARIES[NOME] = { nBits: BITS, tau: 10, codeList: CODIGOS }; };
  if (window.AR && window.POS) { nosso(); return Promise.resolve(); }
  return promAruco || (promAruco = new Promise((ok, erro) => {
    const s = document.createElement("script"); s.src = new URL("../../geometriamolecular/vendor/aruco/aruco.js?v=1", import.meta.url).href;
    s.onload = () => { nosso(); ok(); }; s.onerror = () => { promAruco = null; erro(new Error("o leitor de cartões não carregou.")); }; document.head.appendChild(s);
  }));
}
/* desenha o marcador n num canvas 2D (em milímetros), com a borda branca que a leitura exige */
export function desenharMarcador(c, n, x, y, lado){
  const dic = new AR.Dictionary(NOME), bits = dic.codeList[n], k = dic.markSize - 2, cel = lado / (k + 2);
  c.fillStyle = "#fff"; c.fillRect(x - cel * 0.8, y - cel * 0.8, lado + cel * 1.6, lado + cel * 1.6);
  c.fillStyle = "#000"; c.fillRect(x, y, lado, lado); c.fillStyle = "#fff";
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) if (bits[j * k + i] === "1") c.fillRect(x + (i + 1) * cel - 0.05, y + (j + 1) * cel - 0.05, cel + 0.1, cel + 0.1);
}
/* o mesmo marcador em SVG (quadradinhos), para o cartão vetorial */
export function marcadorSVG(n, x, y, lado){
  const dic = new AR.Dictionary(NOME), bits = dic.codeList[n], k = dic.markSize - 2, cel = lado / (k + 2), f = v => +v.toFixed(3);
  let s = `<rect x="${f(x - cel * 0.8)}" y="${f(y - cel * 0.8)}" width="${f(lado + cel * 1.6)}" height="${f(lado + cel * 1.6)}" fill="#fff"/><rect x="${f(x)}" y="${f(y)}" width="${f(lado)}" height="${f(lado)}" fill="#000"/>`;
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) if (bits[j * k + i] === "1") s += `<rect x="${f(x + (i + 1) * cel - 0.05)}" y="${f(y + (j + 1) * cel - 0.05)}" width="${f(cel + 0.1)}" height="${f(cel + 0.1)}" fill="#fff"/>`;
  return s;
}

/* o modelo de uma emissão (escala: cabe numa esfera de raio ~1) */
export function emissaoGrupo(THREE, tipo){
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.05 }), esf = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), m);
  if (tipo === "alfa") [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].forEach(([x, y, z], i) => { const b = esf(0.42, M(i % 2 ? 0x00a9e0 : 0xef4444)); b.position.set(x * 0.27, y * 0.27, z * 0.27); b.userData.tipo = i % 2 ? "n" : "p"; g.add(b); });
  else if (tipo === "betaMenos" || tipo === "betaMais" || tipo === "captura") {
    const e = esf(0.32, M(tipo === "betaMais" ? 0xf59e0b : 0x22c55e)); g.add(e);
    const nu = esf(0.14, M(0xcbd5e1)); nu.position.set(0.75, 0.35, 0); g.add(nu);
    if (tipo === "captura") { const an = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.025, 8, 64), M(0x94a3b8)); an.rotation.x = Math.PI / 2; g.add(an); e.position.set(0.85, 0, 0); }
  } else {
    const pts = []; for (let i = 0; i <= 80; i++) { const x = -1.1 + i * 2.2 / 80; pts.push(new THREE.Vector3(x, Math.sin(x * 7) * 0.28, 0)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.05, 8), M(0xfacc15)));
  }
  return g;
}

export async function abrirLeitor({ D }){
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw new Error("este navegador não dá acesso à câmera" + (isSecureContext ? "." : ". A página precisa estar em HTTPS."));
  const ov = document.createElement("div"); ov.className = "mk-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Leitor de cartões de Realidade Aumentada");
  ov.innerHTML = `<video playsinline muted autoplay></video><canvas class="mk-3d"></canvas><p class="mk-status" role="status">Abrindo a câmera…</p>
    <div class="mk-baixo"><div class="mk-info" hidden></div><div class="mk-bts"><button type="button" class="btn" data-x="girar" aria-pressed="true">⟳ Girar</button><button type="button" class="btn" data-x="menor" aria-label="Diminuir">−</button><button type="button" class="btn" data-x="maior" aria-label="Aumentar">+</button><button type="button" class="btn" data-x="estilo">🧱 Esquemático</button><button type="button" class="btn mk-sair" data-x="sair">✕ Sair</button></div></div>`;
  document.body.appendChild(ov); document.body.classList.add("c3d-aberto"); $("[data-x=sair]", ov).focus();
  const status = t => { $(".mk-status", ov).textContent = t; }, APONTE = "Aponte a câmera para o quadrado preto do cartão.";
  let stream = null, fechado = false, renderer = null, ajustar = null, naVista = [];
  const cap = barraCaptura($(".mk-bts", ov), () => renderer ? { canvas: $(".mk-3d", ov), video: $("video", ov) } : null, () => "radiolab-cartao-ra",
    { classe: "cap-mk", marca: "RadioLab 3D · GEPTEC/IFAL", legenda: () => naVista.length ? { titulo: naVista.join(" · "), sub: "Cartões de RA" } : null });
  const tecla = e => { if (e.key === "Escape") fechar(); };
  function fechar(){
    if (fechado) return; fechado = true; if (stream) stream.getTracks().forEach(t => t.stop()); if (cap) cap.remover();
    if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); }
    removeEventListener("hashchange", fechar); if (ajustar) removeEventListener("resize", ajustar); document.removeEventListener("keydown", tecla); ov.remove(); document.body.classList.remove("c3d-aberto");
  }
  addEventListener("hashchange", fechar); document.addEventListener("keydown", tecla);
  let girar = true, tam = 1, estilo = "bolas"; const ancoras = new Map(); let remontar = () => {};
  ov.addEventListener("click", e => {
    const b = e.target.closest("[data-x]"); if (!b) return; const x = b.dataset.x;
    if (x === "sair") return fechar();
    if (x === "girar") { girar = !girar; b.setAttribute("aria-pressed", String(girar)); return; }
    if (x === "maior" || x === "menor") tam = Math.min(3, Math.max(0.4, tam * (x === "maior" ? 1.25 : 0.8)));
    if (x === "estilo") { estilo = estilo === "bolas" ? "blocos" : "bolas"; b.textContent = estilo === "bolas" ? "🧱 Esquemático" : "⚛ Esferas"; }
    ancoras.forEach(a => { a.mostra = null; remontar(a); });
  });
  try {
    const [THREE, C, { rotulo }] = await Promise.all([import("three"), import("./cenas3d.js"), import("./palco3d.js"), carregarAruco()]);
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
    /* o que a âncora mostra: o núcleo, a emissão ou, no modo de duas cartas, o produto */
    remontar = (a, produto = null) => {
      const chave = (produto ? produto.id : a.id) + estilo + tam; if (a.mostra === chave) return; a.mostra = chave;
      a.giro.clear(); a.placa.visible = !produto; if (a.placaP) { a.raiz.remove(a.placaP); a.placaP = null; }
      let g, R;
      if (a.em) { g = emissaoGrupo(THREE, a.em); R = 1.1; }
      else { const n = produto || a.n; g = C.nucleoGrupo(n, estilo); R = estilo === "bolas" ? g.userData.R : 7; }
      g.scale.setScalar(0.85 * tam / R); a.giro.add(g); a.pe.position.z = 0.85 * tam + 0.1;
      if (produto) { a.placaP = rotulo(`→ ${produto.nome}`, { h: 0.18, cor: "#fff", fundo: "rgba(179,33,28,.9)" }); a.placaP.position.set(0, -0.68, 0.12); a.raiz.add(a.placaP); }
    };
    const ancora = k => {
      if (ancoras.has(k)) return ancoras.get(k);
      const id = ORDEM[k]; if (!id) return null;
      const em = id.startsWith("em:") ? id.slice(3) : null, n = em ? null : D.porId.get(id); if (!em && !n) return null;
      const raiz = new THREE.Group(), pe = new THREE.Group(), giro = new THREE.Group(); raiz.matrixAutoUpdate = false; raiz.visible = false; pe.rotation.x = Math.PI / 2; pe.add(giro); raiz.add(pe);
      const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false })); sombra.position.z = 0.01; raiz.add(sombra);
      const nome = em ? `${EMISSAO[em].s} · ${EMISSAO[em].nome}` : `${n.nome} · Z ${n.Z} · N ${n.N}`;
      const placa = rotulo(nome, { h: 0.16, cor: "#fff", fundo: "rgba(10,16,40,.85)" }); placa.position.set(0, -0.68, 0.12); raiz.add(placa); cena.add(raiz);
      const a = { id, em, n, nome, raiz, pe, giro, placa, placaP: null, mostra: null, visto: -1e9, pos: new THREE.Vector3(), quat: new THREE.Quaternion() }; remontar(a); ancoras.set(k, a); return a;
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
      const vistas = []; ancoras.forEach(a => { if (t - a.visto > 450) a.raiz.visible = false; else { vistas.push(a); if (girar) a.giro.rotation.y += 0.012; } });
      /* duas cartas: um núcleo e uma emissão */
      const nucs = vistas.filter(a => a.n), ems = vistas.filter(a => a.em), par = nucs.length === 1 && ems.length === 1 ? [nucs[0], ems[0]] : null;
      let texto = "";
      if (par) { const r = transformar(D, C, par[0].n, par[1].em); remontar(par[0], r.produto); texto = r.texto; }
      nucs.forEach(a => { if (!par || a !== par[0]) remontar(a); });
      const chave = vistas.map(a => a.id).join() + "|" + texto;
      if (chave !== ultimo) {
        ultimo = chave; naVista = vistas.map(a => a.nome); const i = $(".mk-info", ov); i.hidden = !vistas.length;
        i.innerHTML = texto ? `<span>${esc(texto)}</span>` : vistas.slice(0, 3).map(a => `<span><b>${esc(a.nome)}</b>${a.em ? `: ${esc(EMISSAO[a.em].txt)}` : ` · A = ${a.n.A}${a.n.estavel ? " · estável" : ""}`}</span>`).join("");
        status(!vistas.length ? APONTE : par ? "Duas cartas: o núcleo e a emissão. Tire a carta da emissão para voltar ao núcleo." : nucs.length === 1 && !ems.length ? "Ponha uma carta de emissão ao lado para ver a transformação." : "Gire e incline o cartão para ver o modelo de todos os lados.");
      }
      renderer.render(cena, camera);
    });
  } catch (e) {
    fechar();
    throw new Error(e && e.name === "NotAllowedError" ? "a permissão da câmera foi negada. Libere a câmera nas configurações do navegador." : e && e.name === "NotFoundError" ? "nenhuma câmera foi encontrada neste aparelho." : (e.message || String(e)));
  }
  return { fechar };
}

/* núcleo + emissão → o produto, se a emissão for um modo do núcleo na base; senão, explica por quê */
/* na base, a captura e a β⁺ vêm somadas num modo só (CE/β⁺), e a γ só aparece como transição isomérica */
export const modoDa = (n, em) => (n.modos || []).find(x => x.tipo === em || (em === "betaMais" && x.tipo === "captura"));
export function transformar(D, C, n, em){
  const modos = n.modos || [], m = modoDa(n, em), s = EMISSAO[em].s;
  if (n.estavel || !modos.length) return { produto: null, texto: `${n.nome} é estável: não emite ${s}.` };
  if (!m && em === "gama") return { produto: null, texto: `A γ não muda A nem Z: o ${n.nome} continua ${n.nome}. Ela costuma sair quando o núcleo fica excitado depois de um α ou β⁻; na base, aparece como modo só na transição isomérica.` };
  if (!m) return { produto: null, texto: `${n.nome} não decai por ${s} na base. Modos: ${modos.map(x => x.rotulo || (EMISSAO[x.tipo] ? EMISSAO[x.tipo].s : x.tipo)).join(", ")}.` };
  const prod = em === "gama" ? null : C.produtoDe(D, n, m);
  if (!prod) return { produto: null, texto: `${n.nome} emite ${s}: ${EMISSAO[em].txt}` };
  return { produto: prod, texto: `${n.nome} → ${prod.nome} + ${s} (${m.rotulo || s}${m.pct != null ? ", " + String(m.pct).replace(".", ",") + "%" : ""}${m.nota ? "; " + m.nota : ""}). ${EMISSAO[em].txt}` };
}
