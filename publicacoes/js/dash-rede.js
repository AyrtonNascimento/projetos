/* GEPTEC Publicações · dashboard: rede de conexões (SVG) e fundo animado do topo (canvas). */
import { $, $$, esc, LINHAS, PORTAL } from "./base.js";

const corta = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
function quebra(t, n, mx){
  const l = [""]; for (const w of t.split(" ")) { const j = (l.at(-1) + " " + w).trim(); if (j.length > n && l.at(-1)) l.push(w); else l[l.length - 1] = j; }
  if (l.length > mx) { l.length = mx; l[mx - 1] = l[mx - 1].replace(/[\s,;:.–-]+$/, "").slice(0, n - 1) + "…"; }
  return l.map(x => corta(x, n + 3));
}
/* par = publicações parecidas (dash-dados.js) */
export function rede(el, i, par, mexe, dica){
  const W = Math.max(280, el.clientWidth), est = W < 620;
  const meio = [...i.linhas.map(l => ({ t: "linha", k: "l" + l, n: "Linha " + l, c: LINHAS[l], p: "Linha de Pesquisa" })),
    ...i.palavras.slice(0, est ? 4 : 6).map(p => ({ t: "palavra", k: "p" + p, n: p, c: p, p: "Palavra-chave", u: `${PORTAL}?q=${encodeURIComponent(p)}#explorar` })),
    ...i.autores.slice(0, 3).map(a => ({ t: "autor", k: "a" + a.id, n: a.vinculo === "coletivo" ? a.nome.split(" – ")[0] : a.nome.split(" ").filter((_, k, l) => !k || k === l.length - 1).join(" "), c: a.nome, p: "Autoria" }))];
  const fora = par.slice(0, est ? 4 : 6).map(r => ({ t: "pub", k: "i" + r.x.id, n: r.x.titulo, c: r.x.titulo, u: PORTAL + "p/" + r.x.slug, de: [...r.palavras.map(p => "p" + p), ...r.autores.map(a => "a" + a.id), ...r.linhas.map(l => "l" + l)].find(k => meio.some(m => m.k === k)) || "",
    p: [r.livro && "mesmo livro", r.palavras.length && "palavras-chave em comum: " + r.palavras.join(", "), r.autores.length && "mesma autoria", r.linhas.length && "Linha " + r.linhas.join(" e ")].filter(Boolean).join("; ") }));
  const H = est ? Math.max(meio.length, fora.length) * 78 + 30 : 500, C = { x: est ? 46 : W / 2, y: H / 2 }, rc = est ? 38 : 46;
  if (est) {                                       // celular: três colunas, para o texto caber
    meio.forEach((m, k) => Object.assign(m, { x: W * (fora.length ? .45 : .62), y: (k + .5) * (H - 24) / meio.length })); fora.forEach((m, k) => Object.assign(m, { x: W - 54, y: (k + .5) * (H - 24) / fora.length }));
  } else {                                         // tela larga: o centro, um anel e as publicações nas laterais
    meio.forEach((m, k) => { const a = -Math.PI / 2 + (k + .5) / meio.length * 2 * Math.PI; Object.assign(m, { x: C.x + Math.cos(a) * Math.min(W * .25, 270), y: C.y + Math.sin(a) * H * .36 - 10 }); });
    const ladoDe = f => (meio.find(m => m.k === f.de)?.x ?? C.x) >= C.x, dir = fora.filter(ladoDe), esq = fora.filter(f => !ladoDe(f)), q = Math.ceil(fora.length / 2);
    while (dir.length > q) esq.push(dir.pop()); while (esq.length > q) dir.push(esq.pop());
    for (const [l, x] of [[dir, W - 84], [esq, 84]]) l.forEach((m, k) => Object.assign(m, { x, y: (k + .5) * (H - 30) / l.length }));
  }
  const lig = [...meio.map(m => [C, m, m.k, ""]), ...fora.map(m => [meio.find(x => x.k === m.de) || C, m, m.k, m.de])];
  const forma = m => ({ linha: `<rect x="${m.x - 12}" y="${m.y - 12}" width="24" height="24" rx="6"/>`, pub: `<path d="M${m.x - 9} ${m.y - 12}h12l6 6v18h-18z"/>`, autor: `<path d="M${m.x} ${m.y - 14}l14 14-14 14-14-14z"/>`, palavra: `<circle cx="${m.x}" cy="${m.y}" r="11"/>` })[m.t];
  const no = (m, k) => `<g class="db-no n-${m.t}" data-no="${esc(m.k)}" style="--i:${k + 2}" ${dica(m.c, m.p)}><rect class="alvo" x="${m.x - 46}" y="${m.y - 18}" width="92" height="62"/>${forma(m)}${quebra(m.n, est ? 13 : 20, est ? 2 : 3).map((l, q) => `<text x="${m.x}" y="${m.y + 28 + q * 14}">${esc(l)}</text>`).join("")}</g>`;
  const arcos = lig.map(([a, b, k, o], q) => {
    const d = `M${a.x} ${a.y}Q${(a.x + b.x) / 2 + (b.y - a.y) * .12} ${(a.y + b.y) / 2 - (b.x - a.x) * .12} ${b.x} ${b.y}`;
    return `<path class="liga" pathLength="1" data-a="${esc(k)}" data-b="${esc(o)}" style="--i:${q}" d="${d}"/>${mexe && q % 2 === 0 ? `<circle class="pulso" r="3.5" opacity="0"><set attributeName="opacity" to="1" begin="${1.6 + q * .35}s"/><animateMotion dur="${4 + q % 5}s" begin="${1.6 + q * .35}s" repeatCount="indefinite" path="${d}"/></circle>` : ""}`;
  }).join("");
  el.innerHTML = `<svg class="db-rede" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Rede de conexões desta publicação">${arcos}<g class="db-centro"><circle cx="${C.x}" cy="${C.y}" r="${rc}"/><text x="${C.x}" y="${C.y - 3}">Esta</text><text x="${C.x}" y="${C.y + 12}">publicação</text></g>${[...meio, ...fora].map((m, k) => m.u ? `<a href="${esc(m.u)}" aria-label="${esc((m.t === "palavra" ? "Palavra-chave: " : "Publicação: ") + m.c)}">${no(m, k)}</a>` : no(m, k)).join("")}</svg>`;
  const sv = el.firstChild, acende = k => {
    sv.classList.toggle("foco", !!k); if (!k) return; const viz = new Set([k]);
    $$(".liga", sv).forEach(l => { const s = l.dataset.a === k || l.dataset.b === k; l.classList.toggle("on", s); if (s) { viz.add(l.dataset.a); viz.add(l.dataset.b); } });
    $$(".db-no", sv).forEach(n => n.classList.toggle("on", viz.has(n.dataset.no)));
  };
  sv.addEventListener("pointerover", e => acende(e.target.closest("[data-no]")?.dataset.no)); sv.addEventListener("pointerleave", () => acende());
  sv.addEventListener("focusin", e => acende($("[data-no]", e.target)?.dataset.no)); sv.addEventListener("focusout", () => acende());
}

/* pontos ligados que se movem devagar; para quando sai da tela ou quando anda() diz não. Devolve a função que religa. */
export function fundo(cv, anda){
  const g = cv.getContext("2d"); let W = 0, H = 0, ps = [], id = 0, vis = true;
  const mede = () => { const r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); ps = Array.from({ length: Math.min(46, Math.round(W / 22)) }, () => ({ x: Math.random() * W, y: Math.random() * H, a: (Math.random() - .5) * .35, b: (Math.random() - .5) * .35, r: 2 + Math.random() * 4 })); };
  const pinta = () => {
    g.clearRect(0, 0, W, H);
    ps.forEach((p, k) => {
      for (const q of ps.slice(k + 1)) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 110) { g.strokeStyle = `rgba(255,255,255,${.22 * (1 - d / 110)})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } }
      g.fillStyle = "rgba(255,255,255,.26)"; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
    });
  };
  const passo = () => { id = 0; if (!cv.isConnected || !W || !vis || document.hidden || !anda()) return; for (const p of ps) { p.x = (p.x + p.a + W) % W; p.y = (p.y + p.b + H) % H; } pinta(); id = requestAnimationFrame(passo); };
  const vai = () => { if (!id) id = requestAnimationFrame(passo); };
  new IntersectionObserver(e => { vis = e.at(-1).isIntersecting; if (vis) vai(); }).observe(cv); document.addEventListener("visibilitychange", vai);
  new ResizeObserver(() => { if (cv.clientWidth && cv.clientWidth !== W) { mede(); pinta(); vai(); } }).observe(cv); return vai;
}
