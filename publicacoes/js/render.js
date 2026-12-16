/* GEPTEC Studio · desenha as páginas dos materiais (carrosséis, pôster, slides, infográficos…) em canvas.
   Cada página vira uma lista de elementos { t, x, y, w, h, … } calculada aqui a partir do modelo visual e do formato.
   Se a pessoa editou a página à mão, vale a lista salva em pagina.els.
   Tipos: txt (texto) · cx (caixa) · ln (linha ou seta) · img (imagem) · qr · graf (gráfico) · tab (tabela) */
import { RAIZ, qrMatriz, arquivo } from "./base.js";
export const FORMATOS = { "1:1": [1080, 1080], "4:5": [1080, 1350], "9:16": [1080, 1920], "16:9": [1920, 1080], A4: [1240, 1754] };
export const NOMES_FMT = { "1:1": "Quadrado 1:1", "4:5": "Retrato 4:5", "9:16": "Vertical 9:16 (stories)", "16:9": "Horizontal 16:9", A4: "Página A4" };
export const TPL0 = { fundo: "#ffffff", faixa: "#0d3b66", cor: "#1f8a3b", texto: "#191919", titulo: "#0d3b66", fonte: "Nunito", estilo: "faixa" };

/* ---------- cor ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const v = rgb(h).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const sobre = f => contraste("#ffffff", f) >= 4.5 ? "#ffffff" : "#111111";
export const mistura = (a, b, k) => { const A = rgb(a), B = rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };

/* ---------- texto ---------- */
const med = document.createElement("canvas").getContext("2d");
const fonte = (e, tam) => `${e.peso || 700} ${tam}px "${e.fonte || "Nunito"}", "Segoe UI", sans-serif`;
function quebra(e, tam){
  med.font = fonte(e, tam); const r = [];
  for (const par of String(e.txt ?? "").split("\n")) {
    let l = "";
    for (let p of par.split(/\s+/)) {
      while (med.measureText(p).width > e.w && p.length > 1) { let k = p.length - 1; while (k > 1 && med.measureText(p.slice(0, k)).width > e.w) k--; if (l) { r.push(l); l = ""; } r.push(p.slice(0, k)); p = p.slice(k); }   // link ou palavra maior que a caixa
      const n = l ? l + " " + p : p; if (med.measureText(n).width > e.w && l) { r.push(l); l = p; } else l = n;
    }
    r.push(l);
  }
  return r;
}
const alto = (e, tam) => quebra(e, tam).length * tam * (e.lh || 1.28);
/* maior letra que cabe na caixa (entre min e tam) */
export function cabe(e){ let t = e.tam; const min = e.min || 14; while (t > min && alto(e, t) > e.h + 1) t -= Math.max(1, t * .03); return Math.max(min, t); }
export const transborda = e => e.t === "txt" && alto(e, cabe(e)) > e.h + e.tam * .3;

/* ---------- montagem automática da página ---------- */
const parte = s => { const k = s.indexOf(": "); return k > 0 && k < 60 ? [s.slice(0, k), s.slice(k + 2)] : ["", s]; };
export function layout(mat, k, tpl, item){
  const T = { ...TPL0, ...tpl }, p = mat.paginas[k], N = mat.paginas.length, [W, H] = FORMATOS[mat.formato] || FORMATOS["1:1"], u = Math.min(W, H) / 1080, m = 76 * u, E = [], f = T.fonte;
  const txt = (x, y, w, h, s, o = {}) => { const e = { t: "txt", x, y, w, h, txt: s, tam: 40 * u, peso: 700, cor: T.texto, fonte: f, min: 18 * u, ...o }; E.push(e); return e; };
  const cx = (x, y, w, h, cor, r = 0) => E.push({ t: "cx", x, y, w, h, cor, r: r * u });
  const logos = (y, h = 74 * u) => { E.push({ t: "img", x: m, y, w: h * 2.15, h, src: "logo:geptec", placa: 1 }, { t: "img", x: m + h * 2.15 + 14 * u, y, w: h * 2.5, h, src: "logo:ifal", placa: 1 }); };
  const capa = p.papel === "capa" || (N === 1 && !(p.itens || []).length), fim = p.papel === "fim" && k === N - 1;
  if (capa) {
    const c = sobre(T.faixa); cx(0, 0, W, H, T.faixa);
    let y = m; const foto = item?.capa && H >= W * .9;
    if (foto) { E.push({ t: "img", x: 0, y: 0, w: W, h: H * .42, src: "arq:" + item.capa, cobre: 1 }); y = H * .42 + m * .6; }
    else if (T.estilo === "blocos") { cx(W - 210 * u, 0, 210 * u, 210 * u, T.cor); cx(W - 320 * u, 0, 92 * u, 92 * u, mistura(T.cor, T.faixa, .45)); }
    else if (T.estilo === "lateral") cx(0, 0, 26 * u, H, T.cor); else cx(0, H - 26 * u, W, 26 * u, T.cor);
    txt(m, y, W - 2 * m - (foto || T.estilo !== "blocos" ? 0 : 330 * u), 50 * u, (item?.categoria_nome || "GEPTEC Publicações").toUpperCase(), { tam: 30 * u, peso: 900, cor: c });
    if (!foto && T.estilo === "blocos") y = 176 * u;                                  // o título começa abaixo dos blocos
    const base = H - m - 90 * u, t = txt(m, y + 66 * u, W - 2 * m, (base - y - 66 * u) * (p.texto ? .6 : .95), p.titulo, { tam: (W > H ? 92 : 84) * u, peso: 900, cor: c, min: 30 * u, lh: 1.14 });
    const at = Math.min(t.h, alto(t, cabe(t))); t.h = at + 4;
    if (p.texto) { cx(m, t.y + at + 26 * u, 120 * u, 9 * u, contraste(T.cor, T.faixa) >= 3 ? T.cor : c, 4); txt(m, t.y + at + 60 * u, W - 2 * m, Math.max(60 * u, base - (t.y + at + 60 * u) - 20 * u), p.texto, { tam: 40 * u, cor: c }); }
    logos(H - m - 74 * u); if (N > 1 && W <= H && mat.formato !== "A4") txt(W - m - 330 * u, H - m - 60 * u, 330 * u, 46 * u, "Arraste para o lado →", { tam: 30 * u, cor: c, al: "right" });
    return E;
  }
  /* páginas internas */
  cx(0, 0, W, H, p.fundo || T.fundo);
  let x = m, y = m, w = W - 2 * m; const pe = H - m * .7 - 62 * u, cor2 = contraste(T.cor, T.fundo) >= 4.5 ? T.cor : T.titulo;
  if (T.estilo === "lateral") { cx(0, 0, 26 * u, H, T.cor); x += 14 * u; w -= 14 * u; }
  else if (T.estilo === "blocos") { cx(W - 150 * u, 0, 150 * u, 60 * u, T.cor); cx(W - 226 * u, 0, 60 * u, 60 * u, mistura(T.cor, T.fundo, .5)); y += 14 * u; }
  else { cx(0, 0, W, 64 * u, T.faixa); txt(x, 14 * u, w, 40 * u, "GEPTEC Publicações", { tam: 27 * u, peso: 900, cor: sobre(T.faixa) }); y = 64 * u + m * .62; }
  const t = txt(x, y, w, 190 * u, p.titulo, { tam: (mat.formato === "A4" ? 62 : 64) * u, peso: 900, cor: T.titulo, min: 30 * u, lh: 1.14 }); t.h = Math.min(190 * u, alto(t, cabe(t))) + 4; y += t.h + 22 * u;
  cx(x, y, 110 * u, 9 * u, T.cor, 4); y += 36 * u;
  logos(pe, 62 * u); if (N > 1) txt(W - m - 160 * u, pe + 14 * u, 160 * u, 40 * u, `${k + 1}/${N}`, { tam: 28 * u, peso: 800, al: "right", cor: T.texto });
  const fimY = pe - 26 * u; let h = fimY - y;
  if (fim && item?.link) {
    const q = Math.min(330 * u, h * .5, w * .42), emb = W > H; E.push({ t: "qr", x: emb ? W - m - q : x, y: emb ? y : fimY - q, w: q, h: q, url: item.link });
    txt(x, y, emb ? w - q - 40 * u : w, emb ? h - 90 * u : h - q - 30 * u, p.texto, { tam: 42 * u });
    if (emb) txt(x, fimY - 76 * u, w - q - 40 * u, 76 * u, item.link.replace(/^https?:\/\//, ""), { tam: 28 * u, peso: 800, cor: cor2 }); else txt(x + q + 28 * u, fimY - q, w - q - 28 * u, q, "Aponte a câmera ou acesse:\n" + item.link.replace(/^https?:\/\//, ""), { tam: 31 * u, peso: 800, cor: cor2 });
    return E;
  }
  const its = p.itens || [];
  if (p.grafico) {
    if (p.texto) { const e = txt(x, y, w, h * .26, p.texto, { tam: 34 * u }); e.h = Math.min(e.h, alto(e, cabe(e))) + 4; y += e.h + 18 * u; h = fimY - y; }
    E.push({ t: "graf", x, y, w, h, g: p.grafico, cor: T.cor, txtCor: T.texto, fonte: f, tam: 28 * u }); return E;
  }
  if (!its.length) { txt(x, y, w, h, p.texto, { tam: (H > W * 1.6 ? 66 : 52) * u, lh: 1.36, min: 20 * u }); return E; }
  if (p.texto) { const e = txt(x, y, w, h * .22, p.texto, { tam: 36 * u }); e.h = Math.min(e.h, alto(e, cabe(e))) + 4; y += e.h + 22 * u; h = fimY - y; }
  const cxf = mistura(T.fundo, T.cor, lum(T.fundo) < .2 ? .22 : .12), n = its.length;
  if (p.desenho === "mapa") {
    const cw = w * (W > H ? .26 : .4), ch = Math.min(h * .2, 170 * u), mx = x + w / 2, my = y + h / 2, bw = w * (W > H ? .24 : .34), bh = Math.min(h / (n > 6 ? 5.2 : 4.4), 170 * u), nos = [];
    its.forEach((s, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, X = mx + Math.cos(a) * (w - bw) / 2, Y = my + Math.sin(a) * (h - bh) / 2; nos.push([X, Y, s]); E.push({ t: "ln", x: mx, y: my, w: X - mx, h: Y - my, cor: T.cor, e: 5 * u }); });
    cx(mx - cw / 2, my - ch / 2, cw, ch, T.faixa === T.fundo ? T.cor : T.faixa, 22); txt(mx - cw / 2 + 12 * u, my - ch / 2 + 10 * u, cw - 24 * u, ch - 20 * u, p.titulo, { tam: 34 * u, peso: 900, al: "center", va: 1, cor: sobre(T.faixa === T.fundo ? T.cor : T.faixa) });
    nos.forEach(([X, Y, s]) => { cx(X - bw / 2, Y - bh / 2, bw, bh, cxf, 16); txt(X - bw / 2 + 12 * u, Y - bh / 2 + 8 * u, bw - 24 * u, bh - 16 * u, s, { tam: 29 * u, al: "center", va: 1, min: 14 * u }); });
    return E;
  }
  if (p.desenho === "tempo" && W > H) {
    const cw = w / n, ly = y + h * .16; E.push({ t: "ln", x, y: ly, w, h: 0, cor: T.cor, e: 8 * u });
    its.forEach((s, i) => { const [a, b] = parte(s); cx(x + cw * i + cw / 2 - 17 * u, ly - 17 * u, 34 * u, 34 * u, T.cor, 17); if (a) txt(x + cw * i + 8 * u, y, cw - 16 * u, h * .11, a, { tam: 36 * u, peso: 900, al: "center", cor: T.titulo, min: 15 * u }); txt(x + cw * i + 8 * u, ly + 34 * u, cw - 16 * u, h * .8, b, { tam: 30 * u, al: "center", min: 15 * u }); });
    return E;
  }
  if (p.desenho === "fluxo") {
    const cols = W > H ? Math.min(4, Math.ceil(n / 2)) : 1, lin = Math.ceil(n / cols), gx = 54 * u, gy = 46 * u, bw = (w - gx * (cols - 1)) / cols, bh = Math.min((h - gy * (lin - 1)) / lin, 300 * u);
    its.forEach((s, i) => {
      const l = Math.floor(i / cols), c = l % 2 ? cols - 1 - i % cols : i % cols, X = x + c * (bw + gx), Y = y + l * (bh + gy);
      cx(X, Y, bw, bh, cxf, 16); txt(X + 18 * u, Y + 10 * u, bw - 36 * u, bh - 20 * u, s, { tam: 34 * u, al: "center", va: 1, min: 15 * u });
      if (i < n - 1) E.push((i + 1) % cols === 0 ? { t: "ln", x: X + bw / 2, y: Y + bh + 4 * u, w: 0, h: gy - 8 * u, cor: cor2, e: 6 * u, seta: 1 } : l % 2 ? { t: "ln", x: X - 4 * u, y: Y + bh / 2, w: -(gx - 8 * u), h: 0, cor: cor2, e: 6 * u, seta: 1 } : { t: "ln", x: X + bw + 4 * u, y: Y + bh / 2, w: gx - 8 * u, h: 0, cor: cor2, e: 6 * u, seta: 1 });
    });
    return E;
  }
  /* lista (e linha do tempo em pé): a mesma letra para todos os itens, a maior que couber */
  const tempo = p.desenho === "tempo", cols = W > H && n > 3 && !tempo ? 2 : 1, cw = (w - 40 * u * (cols - 1)) / cols, por = Math.ceil(n / cols), ix = 66 * u, gap = 20 * u, A = its.map(parte); let tam = 42 * u;
  const alt = (i, tm) => (A[i][0] ? alto({ txt: A[i][0], w: cw - ix - 30 * u, peso: 900, fonte: f, lh: 1.2 }, tm * 1.06) : 0) + alto({ txt: A[i][1], w: cw - ix - 30 * u, peso: 700, fonte: f, lh: 1.26 }, tm) + 30 * u;
  const total = tm => Math.max(...Array.from({ length: cols }, (_, c) => A.slice(c * por, (c + 1) * por).reduce((s, _, j) => s + Math.max(60 * u, alt(c * por + j, tm)) + gap, -gap)));
  while (tam > 14 * u && total(tam) > h) tam -= u;
  const sobra = Math.min(34 * u, Math.max(0, (h - total(tam)) / por));
  if (tempo) E.push({ t: "ln", x: x + 24 * u, y: y + 20 * u, w: 0, h: Math.min(h, total(tam)) - 30 * u, cor: T.cor, e: 6 * u });
  for (let c = 0; c < cols; c++) { let Y = y; for (let i = c * por; i < Math.min(n, (c + 1) * por); i++) {
    const X = x + c * (cw + 40 * u), hh = Math.max(60 * u, alt(i, tam)); if (!tempo) cx(X, Y, cw, hh, cxf, 14);
    cx(X + (tempo ? 5 : 12) * u, Y + 11 * u, 38 * u, 38 * u, T.cor, 19); if (!tempo) txt(X + 12 * u, Y + 13 * u, 38 * u, 34 * u, String(i + 1), { tam: 25 * u, peso: 900, al: "center", va: 1, cor: sobre(T.cor), min: 10 * u });
    let ty = Y + 13 * u; if (A[i][0]) { const a = alto({ txt: A[i][0], w: cw - ix - 30 * u, peso: 900, fonte: f, lh: 1.2 }, tam * 1.06); txt(X + ix, ty, cw - ix - 30 * u, a + 2, A[i][0], { tam: tam * 1.06, peso: 900, cor: T.titulo, lh: 1.2, min: 10 * u }); ty += a; }
    txt(X + ix, ty, cw - ix - 30 * u, Y + hh - ty - 8 * u, A[i][1], { tam, lh: 1.26, min: 10 * u }); Y += hh + gap + sobra;
  } }
  return E;
}

/* ---------- desenho ---------- */
const imgs = new Map();
function imagem(src){
  const u = src === "logo:geptec" ? RAIZ + "geptec/geptec-horizontal.png" : src === "logo:ifal" ? RAIZ + "geptec/ifal-horizontal.png" : /^arq:\d+$/.test(src) ? arquivo(src.slice(4)) : /^data:image\/(png|jpeg|webp);/.test(src) ? src : "";
  if (!u) return Promise.resolve(null);
  if (!imgs.has(u)) imgs.set(u, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { imgs.delete(u); ok(null); }; i.src = u; }));
  return imgs.get(u);
}
const cores = c => [c, mistura(c, "#000000", .42), mistura(c, "#ffffff", .42), "#f2a600", "#257de0", "#7a5cc0", "#dc3c3d", "#5f6b7a"];
export function grafico(g, e){                 // barras deitadas, linhas ou setores, com o valor escrito
  const { x, y, w, h, tam } = e, G = e.g, V = G.valores.map(Number), n = V.length, C = cores(e.cor), un = G.unidade ? (G.unidade === "%" ? "%" : " " + G.unidade) : "", fmt = v => v.toLocaleString("pt-BR") + un, escreve = (s, X, Y, o = {}) => { g.font = fonte({ fonte: e.fonte, peso: o.peso || 700 }, o.tam || tam); g.textAlign = o.al || "left"; g.textBaseline = "middle"; g.fillStyle = e.txtCor; g.fillText(s, X, Y, o.max); };
  const mx = Math.max(...V, 0) || 1, mn = Math.min(...V, 0);
  if (G.tipo === "setores" && mn >= 0) {
    const s = V.reduce((a, b) => a + b, 0) || 1, r = Math.min(h / 2, w * .24), X = x + r, Y = y + h / 2; let a = -Math.PI / 2;
    V.forEach((v, i) => { const b = a + v / s * 2 * Math.PI; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r, a, b); g.closePath(); g.fillStyle = C[i % C.length]; g.fill(); g.strokeStyle = e.bg || "#fff"; g.lineWidth = tam * .12; g.stroke(); a = b; });
    const lh = Math.min(tam * 1.7, h / n); V.forEach((v, i) => { const Y0 = y + h / 2 + (i - (n - 1) / 2) * lh; g.fillStyle = C[i % C.length]; g.fillRect(x + 2 * r + tam, Y0 - lh * .3, lh * .6, lh * .6); escreve(`${G.rotulos[i]}: ${fmt(v)}`, x + 2 * r + tam + lh * .85, Y0, { tam: Math.min(tam, lh * .62), max: w - 2 * r - tam - lh }); });
  } else if (G.tipo === "linhas") {
    const T = tam * .85, l = x + tam * 2.6, b = y + h - T * 2, t = y + T * 1.8, X = i => l + T + (n > 1 ? i * (x + w - l - 2 * T) / (n - 1) : 0), Y = v => b - (v - mn) / (mx - mn || 1) * (b - t), passo = Math.ceil(n / 12);
    g.strokeStyle = e.txtCor; g.globalAlpha = .25; g.lineWidth = 2; for (let k = 0; k < 5; k++) { const v = mn + (mx - mn) * k / 4; g.beginPath(); g.moveTo(l, Y(v)); g.lineTo(x + w, Y(v)); g.stroke(); } g.globalAlpha = 1;
    for (let k = 0; k < 5; k += 2) escreve((+(mn + (mx - mn) * k / 4).toPrecision(3)).toLocaleString("pt-BR"), l - T * .5, Y(mn + (mx - mn) * k / 4), { al: "right", tam: T });
    g.strokeStyle = C[0]; g.lineWidth = tam * .2; g.beginPath(); V.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))); g.stroke();
    V.forEach((v, i) => { g.beginPath(); g.arc(X(i), Y(v), tam * .28, 0, 7); g.fillStyle = C[0]; g.fill(); if (i % passo) return; escreve(G.rotulos[i], X(i), b + T, { al: "center", tam: T, max: (w / n) * passo }); escreve(v.toLocaleString("pt-BR"), X(i), Y(v) - T * .95, { al: "center", tam: T, peso: 900 }); });
    if (G.unidade) escreve(G.unidade, x, y + T * .5, { tam: T });
  } else {
    const lh = Math.min(h / n, tam * 2.9), T = Math.min(tam, lh * .4), lw = w * .34, bw = w - lw - T * 5; const z = mn < 0 ? -mn / (mx - mn) * bw : 0;
    V.forEach((v, i) => { const Y = y + i * lh + lh / 2, L = Math.abs(v) / (mx - mn) * bw, X = x + lw + T * .6 + z - (v < 0 ? L : 0); escreve(G.rotulos[i], x + lw, Y, { al: "right", tam: T, max: lw }); g.fillStyle = C[0]; g.fillRect(X, Y - lh * .3, Math.max(2, L), lh * .6); escreve(fmt(v), X + L + T * .4, Y, { tam: T, peso: 900, max: T * 4.6 }); });
  }
}
async function elemento(g, e){
  if (e.oculto) return;
  g.save(); g.globalAlpha = e.op ?? 1;
  if (e.t === "cx") { g.fillStyle = e.cor; g.beginPath(); g.roundRect(e.x, e.y, e.w, e.h, Math.min(e.r || 0, e.w / 2, e.h / 2)); g.fill(); }
  else if (e.t === "ln") {
    const X = e.x + e.w, Y = e.y + e.h, a = Math.atan2(e.h, e.w), s = e.e * 3; g.strokeStyle = g.fillStyle = e.cor; g.lineWidth = e.e; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.seta ? X - Math.cos(a) * s * .8 : X, e.seta ? Y - Math.sin(a) * s * .8 : Y); g.stroke();
    if (e.seta) { g.beginPath(); g.moveTo(X, Y); g.lineTo(X - s * Math.cos(a - .5), Y - s * Math.sin(a - .5)); g.lineTo(X - s * Math.cos(a + .5), Y - s * Math.sin(a + .5)); g.fill(); }
  } else if (e.t === "txt") {
    const t = cabe(e), l = quebra(e, t), lh = t * (e.lh || 1.28); g.font = fonte(e, t); g.fillStyle = e.cor; g.textBaseline = "middle"; g.textAlign = e.al || "left";
    const X = e.al === "center" ? e.x + e.w / 2 : e.al === "right" ? e.x + e.w : e.x, y0 = e.va ? e.y + (e.h - l.length * lh) / 2 : e.y; l.forEach((s, i) => g.fillText(s, X, y0 + lh * (i + .5)));
  } else if (e.t === "img") {
    const i = await imagem(e.src || ""); if (e.placa) { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(e.x, e.y, e.w, e.h, e.h * .14); g.fill(); }
    if (i) { const pd = e.placa ? e.h * .1 : 0, w = e.w - 2 * pd, h = e.h - 2 * pd, k = e.cobre ? Math.max(w / i.width, h / i.height) : Math.min(w / i.width, h / i.height); if (e.cobre) { g.beginPath(); g.rect(e.x, e.y, e.w, e.h); g.clip(); } g.drawImage(i, e.x + pd + (w - i.width * k) / 2, e.y + pd + (h - i.height * k) / 2, i.width * k, i.height * k); }
    else if (!e.placa) { g.fillStyle = "#d5dce4"; g.fillRect(e.x, e.y, e.w, e.h); }
  } else if (e.t === "qr") {
    const m = await qrMatriz(e.url || "https://institutoidv.org/geptec/"), q = Math.min(e.w, e.h), c = q / (m.length + 8); g.fillStyle = "#fff"; g.fillRect(e.x, e.y, q, q); g.fillStyle = "#000";
    m.forEach((l, y) => l.forEach((b, x) => b && g.fillRect(e.x + (x + 4) * c, e.y + (y + 4) * c, c + .5, c + .5)));
  } else if (e.t === "graf") { grafico(g, e); }
  else if (e.t === "tab") {
    const L = e.linhas, lh = e.h / L.length, cw = e.w / Math.max(...L.map(l => l.length));
    L.forEach((l, i) => { if (!i) { g.fillStyle = e.cor; g.fillRect(e.x, e.y, e.w, lh); } l.forEach((v, j) => { const c = { txt: v, w: cw - 16, h: lh - 6, tam: e.tam, peso: i ? 700 : 900, fonte: e.fonte, min: 10 }, t = cabe(c), q = quebra(c, t); g.font = fonte(c, t); g.fillStyle = i ? e.txtCor : sobre(e.cor); g.textBaseline = "middle"; q.forEach((s, k) => g.fillText(s, e.x + j * cw + 8, e.y + i * lh + lh / 2 + (k - (q.length - 1) / 2) * t * 1.28)); }); g.strokeStyle = e.txtCor; g.globalAlpha = .3; g.strokeRect(e.x, e.y + i * lh, e.w, lh); g.globalAlpha = 1; });
  }
  g.restore();
}
export const elementos = (mat, k, tpl, item) => mat.paginas[k].els || layout(mat, k, tpl, item);
/* as fontes precisam estar carregadas antes de medir o texto */
export const fontes = () => Promise.all([700, 800, 900].map(p => document.fonts.load(`${p} 40px Nunito`))).catch(() => {});
export async function desenhar(cv, mat, k, tpl, item, escala = 1){
  await fontes(); const [W, H] = FORMATOS[mat.formato] || FORMATOS["1:1"]; const tela = document.createElement("canvas"); tela.width = W * escala; tela.height = H * escala; const g = tela.getContext("2d"); g.scale(escala, escala); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  for (const e of elementos(mat, k, tpl, item)) await elemento(g, e);
  cv.width = tela.width; cv.height = tela.height; cv.getContext("2d").drawImage(tela, 0, 0);      // de uma vez: duas chamadas seguidas não se misturam
  cv.setAttribute("role", "img"); cv.setAttribute("aria-label", mat.paginas[k].alt || mat.paginas[k].titulo); return cv;
}
