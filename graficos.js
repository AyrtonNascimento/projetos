/* =========================================================
   GEPTEC · gráficos acessíveis para Chart.js (todos os projetos)
   • Paletas seguras para daltonismo (cada projeto usa uma).
   • As séries também se distinguem por TEXTURA (barras/fatias), TRAÇO e MARCADOR (linhas) e ordem,
     então o gráfico continua legível sem cor, impresso em preto e branco ou com daltonismo.
   • "Salvar imagem": PNG com fundo, título, legenda de fonte e boa resolução.
   Uso:  <script src="../graficos.js"></script>  (depois do Chart.js)
         const G = GEPTEC_GRAF.tema("petroleo");
         new Chart(cv, { type: "bar", data: { labels, datasets: [G.serie(0, { label, data }), G.serie(1, {...})] }, options: G.opcoes() });
         GEPTEC_GRAF.salvar(grafico, "nome-do-arquivo", { titulo: "Título", fonte: "Fonte: ..." });
   ========================================================= */
(() => {
  "use strict";
  const PALETAS = {
    coral:    { nome: "Noite e coral",  cores: ["#181A2F", "#FDA481", "#37415C", "#B4182D", "#54162B", "#242E49"], escala: ["#37415C", "#f4f4f4", "#B4182D"] },
    ameixa:   { nome: "Ameixa",         cores: ["#29104A", "#E3B6B1", "#522C5D", "#845162", "#150016", "#C9A0A6"], escala: ["#29104A", "#f6eef0", "#845162"] },
    petroleo: { nome: "Petróleo",       cores: ["#032F30", "#6BA3BE", "#0A7075", "#0C969C", "#274D60", "#031716"], escala: ["#274D60", "#f2f6f7", "#0C969C"] },
    lavanda:  { nome: "Lavanda",        cores: ["#0D1E4C", "#C48CB3", "#26415E", "#E5C9D7", "#83A6CE", "#0D1B32"], escala: ["#26415E", "#f5f0f4", "#C48CB3"] }
  };
  /* para fundos escuros: mesmas famílias, tons mais claros (contraste ≥ 3:1 sobre #0b1d17 / #14213d) */
  const CLARAS = {
    coral:    ["#FDA481", "#8EA0C9", "#F05A6E", "#FFD6C4", "#C0A3D9", "#5FC1B3"],
    ameixa:   ["#E3B6B1", "#B793D6", "#FFE3D8", "#D67F95", "#9FD3C7", "#F2C46B"],
    petroleo: ["#6BA3BE", "#0C969C", "#9FE3D8", "#F2C46B", "#C7D8E0", "#4ECCA3"],
    lavanda:  ["#C48CB3", "#83A6CE", "#E5C9D7", "#9FD3C7", "#F2C46B", "#B9C7FF"]
  };
  const TEXTURAS = ["solido", "listras", "pontos", "xadrez", "horizontal", "diagonal2"];
  const TRACOS = [[], [7, 4], [2, 4], [10, 4, 2, 4], [1, 3], [14, 5]];
  const MARCADORES = ["circle", "rect", "triangle", "rectRot", "rectRounded", "star"];

  const luz = hex => { const n = parseInt(hex.slice(1), 16); const r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const cache = {};
  /* textura desenhada sobre a cor da série (traço claro em cor escura e vice-versa) */
  function textura(cor, tipo){
    if (tipo === "solido") return cor;
    const k = cor + tipo; if (cache[k]) return cache[k];
    const s = 10 * (window.devicePixelRatio > 1 ? 2 : 1), c = document.createElement("canvas"); c.width = c.height = s;
    const g = c.getContext("2d"); g.fillStyle = cor; g.fillRect(0, 0, s, s);
    g.strokeStyle = g.fillStyle = luz(cor) > 0.55 ? "rgba(0,0,0,.55)" : "rgba(255,255,255,.75)"; g.lineWidth = s / 8;
    const u = s / 10;
    if (tipo === "listras") { g.beginPath(); g.moveTo(0, s); g.lineTo(s, 0); g.moveTo(-s / 2, s / 2); g.lineTo(s / 2, -s / 2); g.moveTo(s / 2, s * 1.5); g.lineTo(s * 1.5, s / 2); g.stroke(); }
    if (tipo === "diagonal2") { g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.moveTo(-s / 2, s / 2); g.lineTo(s / 2, s * 1.5); g.moveTo(s / 2, -s / 2); g.lineTo(s * 1.5, s / 2); g.stroke(); }
    if (tipo === "pontos") { [[2.5, 2.5], [7.5, 7.5]].forEach(([x, y]) => { g.beginPath(); g.arc(x * u, y * u, 1.3 * u, 0, Math.PI * 2); g.fill(); }); }
    if (tipo === "xadrez") { g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.stroke(); }
    if (tipo === "horizontal") { g.beginPath(); g.moveTo(0, s * .25); g.lineTo(s, s * .25); g.moveTo(0, s * .75); g.lineTo(s, s * .75); g.stroke(); }
    const p = g.createPattern(c, "repeat");
    if (p && p.setTransform && window.DOMMatrix && s > 10) p.setTransform(new DOMMatrix().scale(0.5));
    return cache[k] = p || cor;
  }

  function tema(nome = "petroleo", { escuro = false, fonte = "'Nunito','Segoe UI',system-ui,sans-serif", texto, grade } = {}){
    const P = PALETAS[nome] || PALETAS.petroleo;
    const cores = escuro ? CLARAS[nome] || CLARAS.petroleo : P.cores;
    const corTexto = texto || (escuro ? "#d8eee6" : "#2b3440"), corGrade = grade || (escuro ? "rgba(255,255,255,.12)" : "rgba(20,30,50,.10)");
    const cor = i => cores[i % cores.length];
    return {
      nome, paleta: P, cores, cor,
      textura: (i, c = cor(i)) => textura(c, TEXTURAS[i % TEXTURAS.length]),
      /* série pronta para barras, linhas, pizza/rosca ou radar */
      serie(i, ds = {}, tipo = "bar"){
        const c = cor(i);
        if (tipo === "line" || tipo === "radar") return { borderColor: c, backgroundColor: tipo === "radar" ? c + "33" : c, borderWidth: 2.5, borderDash: TRACOS[i % TRACOS.length],
          pointStyle: MARCADORES[i % MARCADORES.length], pointRadius: 4.5, pointHoverRadius: 7, pointBackgroundColor: c, pointBorderColor: escuro ? "#0b1d17" : "#fff", pointBorderWidth: 1.5, tension: 0.25, ...ds };
        return { backgroundColor: textura(c, TEXTURAS[i % TEXTURAS.length]), borderColor: escuro ? "#0b1d17" : "#ffffff", borderWidth: 1, borderRadius: 4, maxBarThickness: 46, ...ds };
      },
      /* fatias de pizza/rosca ou barras de uma só série com uma cor+textura por item */
      porItem(n){ return { backgroundColor: Array.from({ length: n }, (_, i) => textura(cor(i), TEXTURAS[i % TEXTURAS.length])), borderColor: escuro ? "#0b1d17" : "#fff", borderWidth: 2 }; },
      /* cor de mapa de calor (divergente: -1 … 0 … 1) */
      calor(t){ const [a, m, b] = P.escala; const mix = (x, y, k) => { const p = h => [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)); const X = p(x), Y = p(y); return `rgb(${X.map((v, j) => Math.round(v + (Y[j] - v) * k)).join(",")})`; };
        return t < 0 ? mix(m, a, Math.min(1, -t)) : mix(m, b, Math.min(1, t)); },
      opcoes(extra = {}){
        const base = { responsive: true, maintainAspectRatio: false, animation: { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600 },
          plugins: { legend: { position: "bottom", labels: { color: corTexto, usePointStyle: false, boxWidth: 18, boxHeight: 12, padding: 14, font: { family: fonte, weight: 700 } } },
            tooltip: { backgroundColor: "#191919", padding: 10, cornerRadius: 8, titleFont: { family: fonte }, bodyFont: { family: fonte } } },
          scales: { x: { ticks: { color: corTexto, font: { family: fonte, weight: 700 } }, grid: { color: corGrade }, border: { display: false } },
                    y: { ticks: { color: corTexto, font: { family: fonte, weight: 700 }, precision: 0 }, grid: { color: corGrade }, border: { display: false }, beginAtZero: true } } };
        return mesclar(base, extra);
      },
      /* legenda com amostra de traço para linhas (mostra o tracejado, não só a cor) */
      legendaLinhas(){ return { plugins: { legend: { labels: { usePointStyle: true, pointStyleWidth: 30 } } } }; }
    };
  }
  function mesclar(a, b){ const o = Array.isArray(a) ? [...a] : { ...a }; Object.keys(b || {}).forEach(k => { o[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && !(b[k] instanceof CanvasPattern) && a && typeof a[k] === "object" ? mesclar(a[k], b[k]) : b[k]; }); return o; }

  /* PNG com fundo, título e fonte (resolução 2×) */
  function salvar(grafico, nome = "grafico", { titulo = "", fonte = "", fundo = "#ffffff", corTexto = "#1f2937", escala = 2 } = {}){
    const cv = grafico && grafico.canvas ? grafico.canvas : grafico;
    if (!cv) return;
    const w = cv.width, h = cv.height, m = 24 * escala, th = titulo ? 34 * escala : 0, fh = fonte ? 26 * escala : 0;
    const out = document.createElement("canvas"); out.width = w + m * 2; out.height = h + m * 2 + th + fh;
    const g = out.getContext("2d"); g.fillStyle = fundo; g.fillRect(0, 0, out.width, out.height);
    g.fillStyle = corTexto;
    if (titulo) { g.font = `800 ${18 * escala}px Nunito, Roboto, system-ui, sans-serif`; g.textBaseline = "top"; g.fillText(titulo, m, m); }
    g.drawImage(cv, m, m + th);
    if (fonte) { g.font = `600 ${11 * escala}px Nunito, Roboto, system-ui, sans-serif`; g.globalAlpha = .75; g.textBaseline = "bottom"; g.fillText(fonte, m, out.height - m / 2); g.globalAlpha = 1; }
    out.toBlob(b => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = (nome || "grafico").replace(/[^\w-]+/g, "-") + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png");
  }
  window.GEPTEC_GRAF = { PALETAS, CLARAS, TEXTURAS, TRACOS, MARCADORES, tema, textura, salvar };
})();
