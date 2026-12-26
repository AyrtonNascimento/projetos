/* SeparaLab 360° · captura em qualquer tela
   Põe 📷 Foto e ⏺ Gravar em todo canvas (3D, animações, RV com óculos, RA com câmera) e Foto em toda figura SVG grande.
   Telas que já têm seus próprios botões (cena dos processos, simulador) ficam de fora.
   Na RA com câmera, a foto e o vídeo juntam a imagem da câmera com o 3D por cima. */
const MIN_L = 160, MIN_A = 110, feitos = new WeakSet();
/* foto e vídeo do 3D (canvas do three.js, marcado com data-engine) só para administrador; 2D e figuras seguem livres */
const ehAdmin = () => !!(window.GEPTEC_AUTH && window.GEPTEC_AUTH.usuario && window.GEPTEC_AUTH.usuario.admin);
const temPropria = el => { let p = el.parentElement; for (let i = 0; i < 4 && p; i++, p = p.parentElement) if (p.querySelector('[data-a="foto"],[data-v="foto"],.cap-barra')) return true; return false; };
const nomeTela = el => { const s = el.closest("section, .cartao, .ov, main, body"), h = s && s.querySelector("h1, h2, h3, .titulo, summary"); return ((h && h.textContent) || document.title || "SeparaLab 360°").trim().replace(/\s+/g, " ").slice(0, 90); };
const arquivo = (ext, t) => `separalab-${(t || "tela").normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 40)}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ext}`;
const baixar = (blob, nome) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const aviso = (bar, txt) => { const s = bar.querySelector(".cap-msg"); s.textContent = txt; clearTimeout(s._t); s._t = setTimeout(() => s.textContent = "", 3500); };

/* desenha a câmera (se houver, na RA), o canvas e uma faixa com o nome da tela */
function pintar(comp, cv, titulo){
  const W = cv.width || cv.clientWidth, H = cv.height || cv.clientHeight; if (comp.width !== W || comp.height !== H) { comp.width = W; comp.height = H; }
  const g = comp.getContext("2d"); g.clearRect(0, 0, W, H);
  const vid = cv.parentElement && [...cv.parentElement.querySelectorAll("video")].find(v => v.readyState >= 2 && v.videoWidth);
  if (vid) { const r = Math.max(W / vid.videoWidth, H / vid.videoHeight), w = vid.videoWidth * r, h = vid.videoHeight * r; g.drawImage(vid, (W - w) / 2, (H - h) / 2, w, h); }
  else { g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); }
  g.drawImage(cv, 0, 0, W, H);
  const s = Math.max(12, W / 48); g.fillStyle = "rgba(10,20,30,.7)"; g.fillRect(0, H - s * 2, W, s * 2);
  g.font = `600 ${s}px system-ui, sans-serif`; g.fillStyle = "#fff"; g.fillText(titulo, s * .6, H - s * .7, W * .72);
  g.font = `700 ${s * .8}px system-ui, sans-serif`; g.textAlign = "right"; g.fillStyle = "#7fe0cf"; g.fillText("SeparaLab 360°", W - s * .6, H - s * .7); g.textAlign = "left";
}
const vazio = comp => { try { const d = comp.getContext("2d").getImageData(0, 0, comp.width, comp.height - Math.max(12, comp.width / 48) * 2).data; for (let i = 3; i < d.length; i += 4 * 97) if (d[i - 3] < 250 || d[i - 2] < 250 || d[i - 1] < 250) return false; return true; } catch (e) { return false; } };

function barra(alvo, comVideo){
  const pai = alvo.parentElement; if (getComputedStyle(pai).position === "static") pai.style.position = "relative";
  const bar = document.createElement("div"); bar.className = "cap-bar"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Capturar esta tela");
  bar.innerHTML = `<button type="button" class="cap-bt" data-c="foto" title="Tirar foto desta tela" aria-label="Tirar foto desta tela">📷</button>${comVideo ? `<button type="button" class="cap-bt" data-c="rec" title="Gravar vídeo desta tela" aria-label="Gravar vídeo desta tela" aria-pressed="false">⏺</button>` : ""}<span class="cap-msg" role="status" aria-live="polite"></span>`;
  if (alvo.getBoundingClientRect().width < 320) bar.classList.add("cap-mini");
  pai.appendChild(bar); return bar;
}

function paraCanvas(cv){
  const bar = barra(cv, typeof MediaRecorder !== "undefined"), comp = document.createElement("canvas"); let rec = null, raf = 0, partes = [];
  if (cv.hasAttribute("data-engine")) { const adm = () => { bar.hidden = !ehAdmin(); }; adm(); document.addEventListener("geptec:login", adm); }
  const titulo = () => nomeTela(cv);
  bar.addEventListener("click", e => {
    const b = e.target.closest("[data-c]"); if (!b) return; e.stopPropagation(); if (bar.hidden) return;
    if (b.dataset.c === "foto") { pintar(comp, cv, titulo()); if (vazio(comp)) { aviso(bar, "Mexa a tela um pouco e tente de novo."); return; } comp.toBlob(bl => bl && baixar(bl, arquivo("png", titulo())), "image/png"); aviso(bar, "Foto salva"); return; }
    if (rec) { rec.stop(); return; }
    if (!comp.captureStream) { aviso(bar, "Este navegador não grava vídeo."); return; }
    pintar(comp, cv, titulo()); const tipo = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "";
    rec = new MediaRecorder(comp.captureStream(30), tipo ? { mimeType: tipo, videoBitsPerSecond: 4e6 } : {}); partes = [];
    rec.ondataavailable = ev => ev.data.size && partes.push(ev.data);
    rec.onstop = () => { cancelAnimationFrame(raf); baixar(new Blob(partes, { type: rec.mimeType }), arquivo(rec.mimeType.includes("mp4") ? "mp4" : "webm", titulo())); rec = null; b.textContent = "⏺"; b.setAttribute("aria-pressed", "false"); b.classList.remove("gravando"); aviso(bar, "Vídeo salvo"); };
    const loop = () => { if (!cv.isConnected) { rec && rec.stop(); return; } pintar(comp, cv, titulo()); raf = requestAnimationFrame(loop); }; loop(); rec.start(500);
    b.textContent = "⏹"; b.setAttribute("aria-pressed", "true"); b.classList.add("gravando"); aviso(bar, "Gravando… toque em ⏹ para parar");
  });
}

function paraSvg(svg){
  const bar = barra(svg, false);
  bar.addEventListener("click", e => {
    if (!e.target.closest("[data-c=foto]")) return; e.stopPropagation();
    const r = svg.getBoundingClientRect(), k = Math.min(3, Math.max(2, devicePixelRatio || 1)), c = svg.cloneNode(true);
    c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", r.width); c.setAttribute("height", r.height);
    const cor = getComputedStyle(svg).color; c.style.color = cor;
    const img = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: "image/svg+xml" }));
    img.onload = () => { const cv = document.createElement("canvas"); cv.width = r.width * k; cv.height = r.height * k; const g = cv.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      const comp = document.createElement("canvas"); pintar(comp, cv, nomeTela(svg)); comp.toBlob(bl => bl && baixar(bl, arquivo("png", nomeTela(svg))), "image/png"); aviso(bar, "Foto salva"); };
    img.onerror = () => { URL.revokeObjectURL(url); aviso(bar, "Não deu para salvar esta figura."); }; img.src = url;
  });
}

function varrer(raiz){
  raiz.querySelectorAll("canvas, svg").forEach(el => {
    if (feitos.has(el) || el.closest("[data-sem-captura], .cap-bar, .erlen, .mascote, button, a")) return;
    if (el.tagName.toLowerCase() === "svg" && el.parentElement && el.parentElement.closest("svg")) return;
    const r = el.getBoundingClientRect(); if (r.width < MIN_L || r.height < MIN_A) return;
    feitos.add(el); if (temPropria(el)) return;
    el.tagName.toLowerCase() === "canvas" ? paraCanvas(el) : paraSvg(el);
  });
}

export function capturaAuto(){
  let t = 0; const agenda = () => { clearTimeout(t); t = setTimeout(() => varrer(document.body), 400); };
  new MutationObserver(agenda).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "open", "class"] }); addEventListener("resize", agenda); agenda();
}
