/* =========================================================
   GEPTEC · captura de foto e vídeo do 3D, da RA e da RV (só administrador)
   Junta numa imagem só a câmera (quando houver) e o canvas 3D, com uma marca discreta
   (ex.: “LABQUIM · GEPTEC/IFAL”). Usado pelo LABQUIM e pelo GeoMol Quest. A foto sai em PNG; o vídeo, em MP4 (ou WebM, se o navegador
   não gravar MP4). Nada é enviado ao servidor: o arquivo é baixado no aparelho.
   O canvas 3D precisa de preserveDrawingBuffer: true para poder ser copiado.
   Nas sessões imersivas WebXR (RA com rastreamento, visor de RV) o navegador não deixa
   copiar a imagem: ali vale o gravador de tela do próprio celular.
   Vídeo: a cada gravação o administrador escolhe Horizontal (1920 × 1080) ou Vertical (1080 × 1920).
   Quando fonte() informa { renderer, camera }, a própria cena é desenhada nesse formato enquanto grava
   (o que aparece claro na tela é o que entra no vídeo); sem eles, a vista entra inteira, sem esticar.
   ========================================================= */
import { mp4Inteiro } from "./mp4inteiro.js?v=1";
export { mp4Inteiro };
const ehAdmin = () => !!(window.GEPTEC_AUTH && window.GEPTEC_AUTH.usuario && window.GEPTEC_AUTH.usuario.admin);
const LIMITE_S = 180;

function desenharCover(c, v, W, H){
  const vw = v.videoWidth, vh = v.videoHeight; if (!vw || !vh) return;
  const k = Math.max(W / vw, H / vh), w = vw * k, h = vh * k;
  c.drawImage(v, (W - w) / 2, (H - h) / 2, w, h);
}
/* vista de formato diferente do vídeo: atrás dela entra a própria câmera, desfocada, em vez de faixas lisas */
let mini = null;                                  // criado no primeiro uso: o arquivo também é carregado pelos testes no Node, sem document
function desfocado(c, video, W, H){
  mini = mini || document.createElement("canvas"); mini.width = 32; mini.height = Math.max(2, Math.round(32 * H / W)); desenharCover(mini.getContext("2d"), video, mini.width, mini.height);
  c.imageSmoothingEnabled = true; c.drawImage(mini, 0, 0, W, H); c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, 0, W, H);
}
/* fundo: uma cor ou [centro, borda] (degradê radial) */
export function compor(c, { canvas, video, fundo }, marca, legenda){
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = Array.isArray(fundo) ? fundo[1] : fundo || "#F6F3EC"; c.fillRect(0, 0, W, H);
  // se a tela girar durante a gravação, a vista entra inteira, sem esticar
  const kw = W / canvas.width, kh = H / canvas.height, cam = video && !video.hidden && video.readyState >= 2;
  // com câmera e formatos parecidos (celular em pé × vídeo vertical), preenche o quadro; senão, cabe inteira
  const k = cam && Math.max(kw, kh) / Math.min(kw, kh) < 1.3 ? Math.max(kw, kh) : Math.min(kw, kh), w = canvas.width * k, h = canvas.height * k;
  if (Array.isArray(fundo)) { const g = c.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, Math.max(W, H) * 0.6); g.addColorStop(0, fundo[0]); g.addColorStop(1, fundo[1]); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (cam && (w < W - 2 || h < H - 2)) desfocado(c, video, W, H);
  c.save(); c.translate((W - w) / 2, (H - h) / 2); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  if (cam) desenharCover(c, video, w, h);
  c.drawImage(canvas, 0, 0, w, h);
  c.restore();
  legenda ? faixa(c, W, H, marca, legenda) : carimbar(c, W, H, marca);
}
const FM = "'Archivo','Plus Jakarta Sans','Segoe UI',sans-serif";
/* nome da plataforma no canto, legível também no vídeo visto no celular */
/* o ícone do app (icone-192.png da pasta do jogo, o mesmo do painel de logos), desenhado ao lado do nome */
const ICONE = (() => { try { const l = document.querySelector('link[href*="icone-192"]'); if (!l) return null; const im = new Image(); im.src = l.href; return im; } catch (e) { return null; } })();
const icone = () => ICONE && ICONE.complete && ICONE.naturalWidth ? ICONE : null;
function carimbar(c, W, H, marca){
  let t = Math.max(14, Math.round(Math.min(W, H) / 28)); c.font = `800 ${t}px ${FM}`;
  const larg = c.measureText(marca).width; if (larg > W * 0.8) { t *= W * 0.8 / larg; c.font = `800 ${t}px ${FM}`; }
  c.textAlign = "right"; c.textBaseline = "bottom"; c.lineJoin = "round"; c.lineWidth = Math.max(3, t / 5); c.strokeStyle = "rgba(0,0,0,.55)"; c.fillStyle = "#fff";
  const ic = icone(), s = t * 1.7, x = W - t * 0.8 - (ic ? s + t * 0.45 : 0);
  if (ic) { c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = t / 3; c.drawImage(ic, W - t * 0.8 - s, H - t * 0.6 - s * 0.92, s, s); c.restore(); }
  c.strokeText(marca, x, H - t * 0.6); c.fillText(marca, x, H - t * 0.6);
}
/* faixa embaixo: o que está na vista (legenda = { titulo, sub }) à esquerda e a plataforma à direita */
function faixa(c, W, H, marca, { titulo = "", sub = "" }){
  const u = Math.max(14, Math.min(W, H) / 24), h = u * 2.7, m = u * 0.8, [plat, ...inst] = marca.split(" · ");
  const texto = (s, x, y, peso, tam, alin, max) => { c.font = `${peso} ${tam}px ${FM}`; const l = c.measureText(s).width; if (l > max) c.font = `${peso} ${Math.max(tam * 0.6, tam * max / l)}px ${FM}`; c.textAlign = alin; c.fillText(s, x, y, max); };
  c.fillStyle = "rgba(20,25,29,.86)"; c.fillRect(0, H - h, W, h); c.fillStyle = "#fff"; c.textBaseline = "middle";
  const ic = icone(), s = h * 0.72, d = ic ? s + m * 0.6 : 0; if (ic) c.drawImage(ic, W - m - s, H - h + (h - s) / 2, s, s);
  const max = titulo ? W * 0.4 : W - 2 * m - d; c.font = `800 ${u}px ${FM}`; const dir = Math.min(max, c.measureText(plat).width);
  texto(plat, W - m - d, H - h * 0.64, 800, u, "right", max); texto(inst.join(" · "), W - m - d, H - h * 0.27, 500, u * 0.66, "right", max);
  if (titulo) { const r = W - dir - d - 3 * m; texto(titulo, m, H - h * (sub ? 0.64 : 0.5), 700, u, "left", r); if (sub) texto(sub, m, H - h * 0.27, 500, u * 0.7, "left", r); }
}
export function novoCanvas(canvas){
  const cv = document.createElement("canvas");
  // tamanho par (exigência de vários codificadores de vídeo), no máximo 1920 px no lado maior (tela de celular em pé passava disso)
  const k = Math.min(1, 1920 / (Math.max(canvas.width, canvas.height) || 1));
  cv.width = Math.max(2, Math.round(canvas.width * k / 2) * 2); cv.height = Math.max(2, Math.round(canvas.height * k / 2) * 2);
  return cv;
}
export function baixar(blob, nome){
  const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000);
}
export const carimbo = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };
/* H.264 nível 4.0 (Full HD a 30 quadros); o nível 3.0 só cobre vídeo pequeno e alguns celulares paravam de gravar */
export const formato = (voz = false) => (voz ? ["video/mp4;codecs=avc1.42E028,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1.42E028,opus", "video/webm;codecs=vp8,opus", "video/webm"]
  : ["video/mp4;codecs=avc1.42E028", "video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"])
  .find(t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";

/* formatos do vídeo */
export const FORMATOS = { horizontal: [1920, 1080], vertical: [1080, 1920] };
/* desenha a cena 3D no formato do vídeo enquanto grava. aplicar() devolve true se precisou mudar o tamanho
   (ex.: a tela girou e o visor voltou ao tamanho dele); desfazer() devolve o visor ao tamanho da tela. */
function enquadramento({ canvas, renderer, camera, imersiva }, W, H){
  const casa = canvas.parentElement, css = canvas.style.cssText, pr = renderer.getPixelRatio(), fov = camera.fov;
  const a = casa.clientWidth / Math.max(1, casa.clientHeight), b = W / H, t = Math.tan(fov * Math.PI / 360);
  // o que cabia no menor lado da vista continua cabendo no menor lado do vídeo, com folga;
  // na RA e na RV (imersiva) vale o campo de visão do próprio modo
  const t2 = imersiva ? t : Math.min(b < a ? t * a / b : t, 1.3 * t * Math.min(1, a) / Math.min(1, b));
  const fov2 = Math.min(100, Math.atan(t2) * 360 / Math.PI);
  let feito = false, cw = 0, ch = 0;
  return {
    aplicar(){
      const lw = casa.clientWidth, lh = casa.clientHeight, mudou = canvas.width !== W || canvas.height !== H;
      if (!mudou && lw === cw && lh === ch) return false;
      cw = lw; ch = lh; feito = true;
      if (mudou) { renderer.setPixelRatio(1); renderer.setSize(W, H, false); }
      camera.aspect = b; camera.fov = fov2; camera.updateProjectionMatrix();
      // na tela, só o quadro que está sendo gravado fica claro
      canvas.style.cssText = css;
      const k = Math.min(lw / W, lh / H), w = W * k, h = H * k, e = (p, v) => canvas.style.setProperty(p, v, "important");
      if (getComputedStyle(canvas).position === "static") e("position", "relative");
      e("width", w + "px"); e("height", h + "px"); e("max-width", "none"); e("max-height", "none"); e("right", "auto"); e("bottom", "auto"); e("margin", "0");
      e("left", (lw - w) / 2 + "px"); e("top", (lh - h) / 2 + "px"); e("box-shadow", "0 0 0 9999px rgba(0,0,0,.45)");
      return mudou;
    },
    desfazer(){
      if (!feito) return; feito = false;
      const lw = casa.clientWidth || 300, lh = casa.clientHeight || 300;
      canvas.style.cssText = css; renderer.setPixelRatio(pr); renderer.setSize(lw, lh, false);
      camera.fov = fov; camera.aspect = lw / lh; camera.updateProjectionMatrix();
    }
  };
}
// espera o navegador redesenhar com o novo enquadramento; se os quadros atrasarem (aparelho ocupado), segue em 200 ms
const doisQuadros = () => new Promise(ok => { let foi = false; const fim = () => { if (!foi) { foi = true; ok(); } }; requestAnimationFrame(() => requestAnimationFrame(fim)); setTimeout(fim, 200); });

/* Põe os botões 📸 Foto e ⏺️ Gravar em `onde`. fonte() devolve { canvas, video?, fundo?, renderer?, camera?, imersiva? };
   nome() devolve o começo do nome do arquivo (ex.: "labquim-bequer-3d"). Devolve { parar } para o
   dono chamar ao fechar a tela (o vídeo em andamento é salvo). marca = "Plataforma · Instituição", sempre escrita;
   legenda(), opcional, devolve { titulo, sub } do que está na vista. */
export function barraCaptura(onde, fonte, nome, { classe = "", marca = "LABQUIM · GEPTEC/IFAL", legenda = () => null } = {}){
  const barra = document.createElement("div");
  barra.className = "cap-barra " + classe; barra.hidden = !ehAdmin();
  barra.innerHTML = `<button type="button" data-c="foto" title="Salvar uma foto desta vista (PNG) · só administrador">📸 Foto</button>
    <button type="button" data-c="gravar" title="Gravar um vídeo desta vista (até 3 min) · só administrador">⏺️ Gravar</button>
    <button type="button" data-c="horizontal" aria-label="Gravar vídeo na horizontal" title="Vídeo deitado, 1920 × 1080 (lousa, YouTube)">▭ Horizontal</button>
    <button type="button" data-c="vertical" aria-label="Gravar vídeo na vertical" title="Vídeo em pé, 1080 × 1920 (Reels, Stories, celular)">▯ Vertical</button>
    <button type="button" data-c="cancelar" aria-label="Não gravar">✕</button>`;
  onde.appendChild(barra);
  const mostrar = () => { barra.hidden = !ehAdmin(); };
  document.addEventListener("geptec:login", mostrar);
  ["pointerdown", "pointerup", "click", "touchstart", "touchend"].forEach(ev => barra.addEventListener(ev, e => e.stopPropagation()));

  const bFoto = barra.querySelector('[data-c="foto"]'), bGrav = barra.querySelector('[data-c="gravar"]');
  /* Gravar abre a escolha do formato; a escolha começa a gravação */
  const b = n => barra.querySelector(`[data-c="${n}"]`);
  const escolha = aberta => { ["foto", "gravar"].forEach(n => { b(n).style.display = aberta ? "none" : ""; }); ["horizontal", "vertical", "cancelar"].forEach(n => { b(n).style.display = aberta ? "" : "none"; }); };
  escolha(false);
  let quadro = null, preparo = 0; // preparo: muda quando a tela fecha antes de a gravação começar
  let pedido = false, rec = null, laco = 0, t0 = 0, relogio = 0, pedacos = [], tipo = "";

  bFoto.addEventListener("click", () => {
    const f = fonte(); if (!f || !f.canvas) return;
    const cv = novoCanvas(f.canvas); compor(cv.getContext("2d"), f, marca, legenda());
    cv.toBlob(b => { if (b) { baixar(b, `${nome()}-${carimbo()}.png`); piscar(); } }, "image/png");
  });
  function piscar(){ bFoto.textContent = "✅ Salva"; setTimeout(() => { bFoto.textContent = "📸 Foto"; }, 1400); }

  const soltar = () => { if (quadro) { quadro.desfazer(); quadro = null; } };
  function parar(){
    preparo++; escolha(false); clearInterval(laco); soltar();
    if (!rec) return;
    pedido = true; clearInterval(laco); clearInterval(relogio);
    if (rec.state !== "inactive") rec.stop();
  }
  bGrav.addEventListener("click", () => {
    if (rec) return parar();
    const f = fonte(); if (!f || !f.canvas) return;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { alert("Este navegador não grava vídeo. Use o gravador de tela do aparelho."); return; }
    escolha(true); b("horizontal").focus();
  });
  b("cancelar").addEventListener("click", () => { escolha(false); bGrav.focus(); });
  ["horizontal", "vertical"].forEach(n => b(n).addEventListener("click", () => gravar(n)));
  async function gravar(forma){
    escolha(false); bGrav.focus(); if (rec || quadro) return;
    const f = fonte(); if (!f || !f.canvas) return;
    const [W, H] = FORMATOS[forma], cv = document.createElement("canvas"), c = cv.getContext("2d"), vez = ++preparo; cv.width = W; cv.height = H;
    if (f.renderer && f.camera) { quadro = enquadramento(f, W, H); quadro.aplicar(); await doisQuadros(); if (vez !== preparo) { soltar(); return; } }
    compor(c, f, marca, legenda());
    const arquivo = `${nome()}-${forma}-${carimbo()}`; // agora: ao parar, a tela pode já ter fechado
    tipo = formato(); pedacos = []; pedido = false;
    const stream = cv.captureStream(30);
    try { rec = new MediaRecorder(stream, tipo ? { mimeType: tipo, videoBitsPerSecond: 8e6 } : {}); }
    catch (e) { rec = null; soltar(); alert("Não foi possível gravar: " + e.message); return; }
    // 30 quadros por segundo; setInterval (e não requestAnimationFrame) para não parar quando o navegador economiza quadros
    laco = setInterval(() => { if (quadro && quadro.aplicar()) return; const g = fonte(); if (g && g.canvas) compor(c, g, marca, legenda()); }, 33);
    rec.ondataavailable = e => { if (e.data && e.data.size) pedacos.push(e.data); };
    rec.onerror = e => console.warn("Gravação:", e.error || e);
    rec.onstop = async () => {
      clearInterval(laco); clearInterval(relogio); soltar(); const s = Math.round((Date.now() - t0) / 1000); stream.getTracks().forEach(t => t.stop());
      const ext = (rec.mimeType || tipo).includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(pedacos, { type: (rec.mimeType || tipo || "video/webm").split(";")[0] });
      bGrav.disabled = true; bGrav.classList.remove("on"); bGrav.textContent = "Salvando…";
      if (blob.size) baixar(await mp4Inteiro(blob), `${arquivo}.${ext}`);
      rec = null; bGrav.disabled = false; bGrav.textContent = "⏺️ Gravar";
      if (!pedido) alert(`O aparelho interrompeu a gravação aos ${s} s. O que foi gravado está salvo. Feche outros aplicativos e tente de novo, ou use o gravador de tela do aparelho.`);
    };
    rec.start(1000); t0 = Date.now(); bGrav.classList.add("on");
    const mostrarTempo = () => {
      const s = Math.floor((Date.now() - t0) / 1000);
      bGrav.textContent = `⏹️ Parar ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      if (s >= LIMITE_S) parar();
    };
    mostrarTempo(); relogio = setInterval(mostrarTempo, 500);
  }
  return { parar, barra, remover(){ parar(); document.removeEventListener("geptec:login", mostrar); barra.remove(); } };
}
