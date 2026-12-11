/* =========================================================
   Farm Atômico · gráficos (Chart.js 4, em lib/chartjs) — adaptado da GeoMol Quest
   Cada gráfico é descrito por uma função tema => configuração. Na tela ele é desenhado com o tema
   escuro da plataforma; ao salvar, é redesenhado fora da tela em fundo branco e alta resolução (3×),
   com título, descrição, filtros e o rodapé IFAL · GEPTEC, como na análise da Aura Orgânica.
   Paleta: slots categóricos validados (scripts de dataviz) contra o fundo dos cartões (#16214f) e o branco.
   ========================================================= */
import { toast } from "./util.js";

const URL_CHART = new URL("../lib/chartjs/chart.umd.min.js", import.meta.url).href;
let carregando = null;
export function carregarChart(){
  if (window.Chart) return Promise.resolve(window.Chart);
  if (!carregando) carregando = new Promise((ok, falha) => {
    const s = document.createElement("script");
    s.src = URL_CHART; s.onload = () => ok(window.Chart); s.onerror = () => { carregando = null; falha(new Error("Não foi possível carregar a biblioteca de gráficos.")); };
    document.head.appendChild(s);
  });
  return carregando;
}

/* paleta Petróleo (segura para daltonismo; ver ../graficos.js): tons claros na tela escura, tons originais na imagem branca. Slot 6 = acerto, slot 8 = erro. */
export const TEMAS = {
  escuro: { serie: ["#6BA3BE", "#0C969C", "#9FE3D8", "#F2C46B", "#C7D8E0", "#4ECCA3", "#E3B6B1", "#FDA481"],
            txt: "#eafff7", txt2: "#b4dccd", linha: "#1c4a3b", fundo: "#06201a", dica: "#03130e" },
  claro:  { serie: ["#032F30", "#6BA3BE", "#0A7075", "#0C969C", "#274D60", "#1F8A6E", "#031716", "#B4182D"],
            txt: "#14213D", txt2: "#3A4766", linha: "#e3e8ef", fundo: "#ffffff", dica: "#14213D" }
};
const TELA = TEMAS.escuro; // na tela: cartões escuros do Farm Atômico
const FONTE = "'Roboto','Segoe UI',system-ui,sans-serif";

/* aplica as cores-base do tema (texto, grade, dica) antes de montar um gráfico */
function aplicarTema(Chart, T){
  Chart.defaults.font.family = FONTE;
  Chart.defaults.font.weight = 700;
  Chart.defaults.color = T.txt2;
  Chart.defaults.borderColor = T.linha;
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.elements.bar.borderRadius = 4;
  Chart.defaults.elements.line.borderWidth = 2;
  Chart.defaults.elements.point.radius = 4;
  Chart.defaults.elements.point.hoverRadius = 6;
  const tt = Chart.defaults.plugins.tooltip;
  tt.backgroundColor = T.dica; tt.titleColor = "#fff"; tt.bodyColor = "#fff"; tt.padding = 10; tt.cornerRadius = 8;
  tt.borderColor = T.linha; tt.borderWidth = 1;
}

/* texturas nas barras/fatias, traço e marcador nas linhas (../graficos.js): legível sem cor e para daltônicos */
function estilizar(cfg){
  const g = window.GEPTEC_GRAF; if (!g || !cfg || !cfg.data) return cfg;
  const ordem = new Map();
  const tex = c => {
    if (typeof c !== "string" || !/^#[0-9a-f]{6}$/i.test(c)) return c;
    if (!ordem.has(c)) ordem.set(c, ordem.size);
    return g.textura(c, g.TEXTURAS[ordem.get(c) % g.TEXTURAS.length]);
  };
  let temLinha = false;
  (cfg.data.datasets || []).forEach((ds, i) => {
    const t = ds.type || cfg.type;
    if (t === "line" || t === "radar") {
      temLinha = true;
      if (ds.borderDash === undefined) ds.borderDash = g.TRACOS[i % g.TRACOS.length];
      if (!ds.pointStyle) ds.pointStyle = g.MARCADORES[i % g.MARCADORES.length];
    } else if (Array.isArray(ds.backgroundColor)) ds.backgroundColor = ds.backgroundColor.map(tex);
    else ds.backgroundColor = tex(ds.backgroundColor);
  });
  if (temLinha) {
    const o = cfg.options = cfg.options || {}, p = o.plugins = o.plugins || {}, l = p.legend = p.legend || {};
    l.labels = { usePointStyle: true, pointStyleWidth: 28, ...(l.labels || {}) };
  }
  return cfg;
}

/* Conjunto de gráficos de uma tela: registra, desenha, salva um ou todos. */
export function criarConjunto({ filtros = () => [], prefixo = "farm-atomico" } = {}){
  const graf = {}, fab = {};

  function desenhar(id, fabrica, vazio){
    const cv = document.getElementById(id);
    if (!cv) return;
    if (graf[id]) { graf[id].destroy(); delete graf[id]; }
    fab[id] = vazio ? null : fabrica;
    const box = cv.parentElement;
    box.querySelectorAll(".graf-vazio").forEach(e => e.remove());
    if (vazio) { cv.hidden = true; box.insertAdjacentHTML("beforeend", `<p class="graf-vazio">Sem dados suficientes para este filtro.</p>`); return; }
    cv.hidden = false;
    aplicarTema(window.Chart, TELA);
    graf[id] = new window.Chart(cv, estilizar(fabrica(TELA)));
  }

  async function imagem(id){
    const orig = graf[id], fabrica = fab[id];
    if (!orig || !fabrica) return null;
    const cv0 = document.getElementById(id), card = cv0.closest(".graf");
    const titulo = card.querySelector("h3").textContent.trim();
    const desc = (card.querySelector(".graf-d") || {}).textContent || "";
    const w = Math.max(360, Math.min(900, Math.round(orig.width))), h = Math.max(240, Math.round(orig.height));
    const ESC = 3, T = TEMAS.claro;

    const box = document.createElement("div");
    box.style.cssText = `position:fixed;left:-10000px;top:0;width:${w}px;height:${h}px`;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.style.width = w + "px"; cv.style.height = h + "px";
    box.appendChild(cv); document.body.appendChild(box);
    aplicarTema(window.Chart, T);
    const cfg = estilizar(fabrica(T));
    const off = new window.Chart(cv, { ...cfg, options: { ...cfg.options, responsive: false, animation: false, devicePixelRatio: ESC, onClick: undefined, onHover: undefined } });
    // o que foi escondido na legenda continua escondido na imagem
    orig.data.datasets.forEach((_, i) => { if (!orig.isDatasetVisible(i)) off.hide(i); });
    if (["pie", "doughnut", "polarArea"].includes(cfg.type)) (orig.data.labels || []).forEach((_, i) => { if (!orig.getDataVisibility(i)) off.toggleDataVisibility(i); });
    off.update("none");
    aplicarTema(window.Chart, TELA); // só depois de desenhar: a legenda da imagem usa as cores do tema claro

    await document.fonts.ready;
    const pad = 24, med = document.createElement("canvas").getContext("2d");
    med.font = `700 13px ${FONTE}`; const lDesc = desc ? quebrar(med, desc, w) : [];
    const f = filtros(); med.font = `700 11.5px ${FONTE}`;
    const lFilt = quebrar(med, f.length ? "Filtros: " + f.join(" · ") : "Todos os dados", w);
    const topo = pad + 24 + lDesc.length * 18 + 4 + lFilt.length * 16 + 12, rodape = 54;
    const W = w + pad * 2, H = topo + h + rodape;
    const out = document.createElement("canvas"); out.width = W * ESC; out.height = H * ESC;
    const c = out.getContext("2d"); c.scale(ESC, ESC);
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#4ecca3"; c.fillRect(0, 0, W, 6);
    let y = pad + 16;
    c.fillStyle = "#0f5f48"; c.font = `900 19px ${FONTE}`; c.fillText(titulo, pad, y); y += 8;
    c.fillStyle = T.txt2; c.font = `700 13px ${FONTE}`; lDesc.forEach(l => { y += 18; c.fillText(l, pad, y); });
    y += 4; c.fillStyle = "#1f8a3b"; c.font = `700 11.5px ${FONTE}`; lFilt.forEach(l => { y += 16; c.fillText(l, pad, y); });
    c.drawImage(cv, pad, topo, w, h);
    off.destroy(); box.remove();

    const yR = topo + h + 10;
    c.strokeStyle = T.linha; c.lineWidth = 1; c.beginPath(); c.moveTo(pad, yR); c.lineTo(W - pad, yR); c.stroke();
    const logos = await Promise.all(["img/ifal-horizontal.png", "img/geptec-horizontal.png"].map(carregarImg));
    let x = pad;
    for (const im of logos) if (im) { const ih = 30, iw = im.width * ih / im.height; c.drawImage(im, x, yR + 8, iw, ih); x += iw + 12; }
    c.fillStyle = T.txt2; c.textAlign = "right";
    const credito = "Farm Atômico — O Caminho da Aura · GEPTEC · IFAL Campus Batalha", livre = W - pad - x - 8, gerado = "Gerado em " + new Date().toLocaleDateString("pt-BR");
    c.font = `800 11px ${FONTE}`;
    if (c.measureText(credito).width <= livre) { c.fillText(credito, W - pad, yR + 20); c.font = `700 10.5px ${FONTE}`; c.fillText(gerado, W - pad, yR + 35); }
    else { // gráfico estreito: crédito em duas linhas menores, sem cobrir os logos
      c.font = `800 9.5px ${FONTE}`; const [a, ...b] = credito.split(" · ");
      c.fillText(a, W - pad, yR + 16); c.fillText(b.join(" · "), W - pad, yR + 28); c.font = `700 9px ${FONTE}`; c.fillText(gerado, W - pad, yR + 40);
    }
    return { canvas: out, nome: `${prefixo}-${slug(titulo)}-${new Date().toISOString().slice(0, 10)}.png` };
  }

  async function salvar(id, btn){
    if (btn) btn.disabled = true;
    try {
      const r = await imagem(id);
      if (!r) toast("Este gráfico não tem dados para salvar com o filtro atual.");
      else if (await baixarCanvas(r.canvas, r.nome)) toast("🖼️ Imagem salva: " + r.nome, "ok");
      else toast("⚠️ O navegador não deixou gerar a imagem.", "erro");
    } catch (e) { toast("⚠️ Não foi possível gerar a imagem.", "erro"); }
    if (btn) btn.disabled = false;
  }

  async function salvarTodos(btn){
    const ids = Object.keys(fab).filter(id => fab[id] && graf[id]);
    if (!ids.length) return toast("Nenhum gráfico com dados neste filtro.");
    const txt = btn.textContent; btn.disabled = true; let n = 0;
    for (const id of ids) {
      btn.textContent = `🖼️ Salvando ${++n}/${ids.length}…`;
      const r = await imagem(id).catch(() => null);
      if (r) await baixarCanvas(r.canvas, r.nome);
      await new Promise(ok => setTimeout(ok, 350)); // espaço entre downloads (o navegador pode pedir permissão uma vez)
    }
    btn.disabled = false; btn.textContent = txt;
    toast(`🖼️ ${ids.length} imagens salvas na pasta de downloads.`, "ok");
  }

  /* um botão “⬇️ PNG” em cada cartão de gráfico dentro de raiz */
  function botoes(raiz){
    raiz.querySelectorAll(".graf canvas").forEach(cv => {
      const card = cv.closest(".graf"), nome = card.querySelector("h3").textContent.trim();
      if (card.querySelector(".graf-png")) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn peq graf-png"; b.textContent = "⬇️ PNG";
      b.title = "Salvar este gráfico como imagem";
      b.setAttribute("aria-label", `Salvar o gráfico “${nome}” como imagem PNG`);
      b.onclick = () => salvar(cv.id, b);
      card.appendChild(b);
    });
  }

  function destruir(){ Object.values(graf).forEach(g => g.destroy()); Object.keys(graf).forEach(k => delete graf[k]); }

  /* redesenha tudo num tema (o PDF usa o claro: texto escuro no papel branco) */
  function tema(nome){
    const T = TEMAS[nome] || TELA;
    for (const id of Object.keys(fab)) {
      if (!fab[id] || !graf[id]) continue;
      graf[id].destroy();
      aplicarTema(window.Chart, T);
      const cfg = estilizar(fab[id](T));
      graf[id] = new window.Chart(document.getElementById(id), nome === "claro" ? { ...cfg, options: { ...cfg.options, animation: false } } : cfg);
    }
    aplicarTema(window.Chart, TELA);
  }

  return { desenhar, salvar, salvarTodos, botoes, destruir, imagem, tema };
}

function quebrar(ctx, texto, larg){
  const linhas = []; let atual = "";
  String(texto).split(/\s+/).forEach(p => {
    const tent = atual ? atual + " " + p : p;
    if (ctx.measureText(tent).width > larg && atual) { linhas.push(atual); atual = p; } else atual = tent;
  });
  if (atual) linhas.push(atual);
  return linhas;
}
const carregarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
function baixarCanvas(canvas, nome){
  return new Promise(ok => {
    try {
      canvas.toBlob(b => {
        if (!b) return ok(false);
        const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ok(true);
      }, "image/png");
    } catch (e) { ok(false); }
  });
}

/* cartão de gráfico (HTML) */
export const cartaoGrafico = (id, titulo, desc, classe = "") =>
  `<section class="painel graf ${classe}"><h3>${titulo}</h3><p class="graf-d">${desc}</p><div class="cv"><canvas id="${id}" role="img" aria-label="${titulo}"></canvas></div></section>`;
