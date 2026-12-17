/* =========================================================
   GEPTEC · captura de foto e vídeo do 3D, da RA e da RV (só administrador)
   Junta numa imagem só a câmera (quando houver) e o canvas 3D, com uma marca discreta
   (ex.: “LABQUIM · GEPTEC/IFAL”). Usado pelo LABQUIM e pelo GeoMol Quest. A foto sai em PNG; o vídeo, em MP4 (ou WebM, se o navegador
   não gravar MP4). Nada é enviado ao servidor: o arquivo é baixado no aparelho.
   O canvas 3D precisa de preserveDrawingBuffer: true para poder ser copiado.
   Nas sessões imersivas WebXR (RA com rastreamento, visor de RV) o navegador não deixa
   copiar a imagem: ali vale o gravador de tela do próprio celular.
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
/* fundo: uma cor ou [centro, borda] (degradê radial) */
export function compor(c, { canvas, video, fundo }, marca, legenda){
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = Array.isArray(fundo) ? fundo[1] : fundo || "#F6F3EC"; c.fillRect(0, 0, W, H);
  // se a tela girar durante a gravação, a vista entra inteira, sem esticar
  const k = Math.min(W / canvas.width, H / canvas.height), w = canvas.width * k, h = canvas.height * k;
  c.save(); c.translate((W - w) / 2, (H - h) / 2); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  if (Array.isArray(fundo)) { const g = c.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, Math.max(w, h) * 0.6); g.addColorStop(0, fundo[0]); g.addColorStop(1, fundo[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  if (video && !video.hidden && video.readyState >= 2) desenharCover(c, video, w, h);
  c.drawImage(canvas, 0, 0, w, h);
  c.restore();
  legenda ? faixa(c, W, H, marca, legenda) : carimbar(c, W, H, marca);
}
const FM = "'Archivo','Plus Jakarta Sans','Segoe UI',sans-serif";
/* nome da plataforma no canto, legível também no vídeo visto no celular */
function carimbar(c, W, H, marca){
  let t = Math.max(14, Math.round(Math.min(W, H) / 28)); c.font = `800 ${t}px ${FM}`;
  const larg = c.measureText(marca).width; if (larg > W * 0.8) { t *= W * 0.8 / larg; c.font = `800 ${t}px ${FM}`; }
  c.textAlign = "right"; c.textBaseline = "bottom"; c.lineJoin = "round"; c.lineWidth = Math.max(3, t / 5); c.strokeStyle = "rgba(0,0,0,.55)"; c.fillStyle = "#fff";
  c.strokeText(marca, W - t * 0.8, H - t * 0.6); c.fillText(marca, W - t * 0.8, H - t * 0.6);
}
/* faixa embaixo: o que está na vista (legenda = { titulo, sub }) à esquerda e a plataforma à direita */
function faixa(c, W, H, marca, { titulo = "", sub = "" }){
  const u = Math.max(14, Math.min(W, H) / 24), h = u * 2.7, m = u * 0.8, [plat, ...inst] = marca.split(" · ");
  const texto = (s, x, y, peso, tam, alin, max) => { c.font = `${peso} ${tam}px ${FM}`; const l = c.measureText(s).width; if (l > max) c.font = `${peso} ${Math.max(tam * 0.6, tam * max / l)}px ${FM}`; c.textAlign = alin; c.fillText(s, x, y, max); };
  c.fillStyle = "rgba(20,25,29,.86)"; c.fillRect(0, H - h, W, h); c.fillStyle = "#fff"; c.textBaseline = "middle";
  const max = titulo ? W * 0.4 : W - 2 * m; c.font = `800 ${u}px ${FM}`; const dir = Math.min(max, c.measureText(plat).width);
  texto(plat, W - m, H - h * 0.64, 800, u, "right", max); texto(inst.join(" · "), W - m, H - h * 0.27, 500, u * 0.66, "right", max);
  if (titulo) { const r = W - dir - 3 * m; texto(titulo, m, H - h * (sub ? 0.64 : 0.5), 700, u, "left", r); if (sub) texto(sub, m, H - h * 0.27, 500, u * 0.7, "left", r); }
}export function novoCanvas(canvas){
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

/* Põe os botões 📸 Foto e ⏺️ Gravar em `onde`. fonte() devolve { canvas, video?, fundo? };
   nome() devolve o começo do nome do arquivo (ex.: "labquim-bequer-3d"). Devolve { parar } para o
   dono chamar ao fechar a tela (o vídeo em andamento é salvo). marca = "Plataforma · Instituição", sempre escrita;
   legenda(), opcional, devolve { titulo, sub } do que está na vista. */
export function barraCaptura(onde, fonte, nome, { classe = "", marca = "LABQUIM · GEPTEC/IFAL", legenda = () => null } = {}){
  const barra = document.createElement("div");
  barra.className = "cap-barra " + classe; barra.hidden = !ehAdmin();
  barra.innerHTML = `<button type="button" data-c="foto" title="Salvar uma foto desta vista (PNG) · só administrador">📸 Foto</button>
    <button type="button" data-c="gravar" title="Gravar um vídeo desta vista (até 3 min) · só administrador">⏺️ Gravar</button>`;
  onde.appendChild(barra);
  const mostrar = () => { barra.hidden = !ehAdmin(); };
  document.addEventListener("geptec:login", mostrar);
  ["pointerdown", "pointerup", "click", "touchstart", "touchend"].forEach(ev => barra.addEventListener(ev, e => e.stopPropagation()));

  const bFoto = barra.querySelector('[data-c="foto"]'), bGrav = barra.querySelector('[data-c="gravar"]');
  let pedido = false, rec = null, laco = 0, t0 = 0, relogio = 0, pedacos = [], tipo = "";

  bFoto.addEventListener("click", () => {
    const f = fonte(); if (!f || !f.canvas) return;
    const cv = novoCanvas(f.canvas); compor(cv.getContext("2d"), f, marca, legenda());
    cv.toBlob(b => { if (b) { baixar(b, `${nome()}-${carimbo()}.png`); piscar(); } }, "image/png");
  });
  function piscar(){ bFoto.textContent = "✅ Salva"; setTimeout(() => { bFoto.textContent = "📸 Foto"; }, 1400); }

  function parar(){
    if (!rec) return;
    pedido = true; clearInterval(laco); clearInterval(relogio);
    if (rec.state !== "inactive") rec.stop();
  }
  bGrav.addEventListener("click", () => {
    if (rec) return parar();
    const f = fonte(); if (!f || !f.canvas) return;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { alert("Este navegador não grava vídeo. Use o gravador de tela do aparelho."); return; }
    const cv = novoCanvas(f.canvas), c = cv.getContext("2d");
    compor(c, f, marca, legenda());
    const arquivo = `${nome()}-${carimbo()}`; // agora: ao parar, a tela pode já ter fechado
    tipo = formato(); pedacos = []; pedido = false;
    const stream = cv.captureStream(30);
    try { rec = new MediaRecorder(stream, tipo ? { mimeType: tipo, videoBitsPerSecond: 6e6 } : {}); }
    catch (e) { rec = null; alert("Não foi possível gravar: " + e.message); return; }
    // 30 quadros por segundo; setInterval (e não requestAnimationFrame) para não parar quando o navegador economiza quadros
    laco = setInterval(() => { const g = fonte(); if (g && g.canvas) compor(c, g, marca, legenda()); }, 33);
    rec.ondataavailable = e => { if (e.data && e.data.size) pedacos.push(e.data); };
    rec.onerror = e => console.warn("Gravação:", e.error || e);
    rec.onstop = async () => {
      clearInterval(laco); clearInterval(relogio); const s = Math.round((Date.now() - t0) / 1000); stream.getTracks().forEach(t => t.stop());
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
  });
  return { parar, barra, remover(){ parar(); document.removeEventListener("geptec:login", mostrar); barra.remove(); } };
}
