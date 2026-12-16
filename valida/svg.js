/* =========================================================
   GEPTEC Valida · gráficos em SVG (sem biblioteca externa)
   Cada função recebe (dados, W) e devolve o texto do SVG com fundo branco e cores embutidas:
   o que aparece na tela é igual ao que sai no PNG, no PDF e no relatório.
   Nada depende só da cor: há valor escrito, forma ou rótulo. data-t = texto da dica (mouse ou teclado).
   ========================================================= */
(function (raiz) {
  "use strict";
  const C = { tinta: "#1b2735", suave: "#55616f", grade: "#e3e8ef", fundo: "#ffffff", azul: "#1d5fb0", verde: "#1f8a3b", roxo: "#7c3aed", navy: "#0d3b66",
    series: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"], likert: ["#c2410c", "#f0a77c", "#d5dbe3", "#7fb2ea", "#1d5fb0"], meta: "#0d3b66" };
  const FONTE = "'Segoe UI',Arial,'Helvetica Neue',sans-serif";
  const esc = v => String(v ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const n1 = v => Math.round(v * 10) / 10;
  const pct = v => v === null || v === undefined ? "–" : (v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
  const dec = (v, d = 2) => v === null || v === undefined ? "–" : v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const T = (x, y, t, o = {}) => `<text x="${n1(x)}" y="${n1(y)}" font-size="${o.tam || 13}" font-weight="${o.peso || 400}" fill="${o.cor || C.tinta}" text-anchor="${o.anc || "start"}">${esc(t)}</text>`;
  function quebra(t, n) { const l = []; let a = ""; String(t ?? "").split(/\s+/).forEach(p => { if (a && (a + " " + p).length > n) { l.push(a); a = p; } else a = a ? a + " " + p : p; }); if (a) l.push(a); return l; }
  const cabe = (W, tam = 13) => Math.max(14, Math.floor(W / (tam * 0.53)));
  const linhas = (x, y, t, W, o = {}) => { const tam = o.tam || 13, l = quebra(t, cabe(W, tam)); return { h: l.length * (tam + 4), s: l.map((z, i) => T(x, y + tam + i * (tam + 4), z, o)).join("") }; };
  const svg = (W, H, corpo, rot) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n1(W)} ${n1(H)}" width="${n1(W)}" height="${n1(H)}" font-family="${FONTE}" role="img" aria-label="${esc(rot)}"><rect width="100%" height="100%" fill="${C.fundo}"/>${corpo}</svg>`;
  const dica = t => ` data-t="${esc(t)}"`;
  /* barra com ponta arredondada só no fim do valor */
  const barra = (x, y, w, h, cor, t) => { const r = Math.min(4, w); return `<path d="M${n1(x)} ${n1(y)}h${n1(w - r)}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${n1(-(w - r))}z" fill="${cor}"${dica(t)}/>`; };
  function legenda(itens, x, y, W) { let cx = x, cy = y, s = ""; itens.forEach(i => { const w = i.r.length * 6.9 + 26; if (cx + w > W - 4 && cx > x) { cx = x; cy += 20; } s += `<rect x="${cx}" y="${cy}" width="12" height="12" rx="3" fill="${i.cor}"${i.trac ? ` stroke="${C.tinta}" stroke-dasharray="3 2"` : ""}/>` + T(cx + 17, cy + 11, i.r, { tam: 12, cor: C.suave }); cx += w; }); return { s, h: cy - y + 20 }; }

  /* barras horizontais, com o texto do item em cima da barra (cabe no celular) e linha de referência */
  function barras(d, W) {
    const mx = d.max || 1, mn = d.min || 0, val = 64, L = W - val - 8, f = d.fmt || pct, px = v => (v - mn) / (mx - mn) * L; let y = 6, s = ""; const topo = d.ref ? 20 : 0; y += topo; const ys = [];
    d.itens.forEach(i => { const r = linhas(4, y, i.r, W - 8); y += r.h + 5; ys.push(y); s += r.s + `<rect x="4" y="${y}" width="${L}" height="13" rx="4" fill="#f1f4f8"/>`;
      if (i.v !== null && i.v !== undefined) { const a = px(Math.min(i.v, 0)), b = px(Math.max(i.v, mn < 0 ? 0 : mn)); s += mn < 0 ? `<rect x="${n1(4 + a)}" y="${y}" width="${n1(Math.max(1.5, b - a))}" height="13" rx="3" fill="${i.cor || C.azul}"${dica(i.t || i.r + ": " + f(i.v))}/>` : b <= 0 ? "" : barra(4, y, Math.max(2, b), 13, i.cor || C.azul, i.t || i.r + ": " + f(i.v)); }
      s += T(W - 2, y + 11.5, (i.marca ? i.marca + " " : "") + (i.v === null || i.v === undefined ? "sem dados" : f(i.v)), { peso: 700, anc: "end" }); y += 13 + 11; });
    if (d.ref) { const x = 4 + px(d.ref.v); /* a meta é marcada só sobre as barras, para não riscar o texto */ s += ys.map(q => `<path d="M${n1(x)} ${q - 2}v17" stroke="#fff" stroke-width="5"/><path d="M${n1(x)} ${q - 3}v19" stroke="${C.meta}" stroke-width="2"/>`).join("") + T(Math.min(x, W - 70), 15, d.ref.t, { tam: 12, peso: 700, anc: x > W / 2 ? "end" : "start", cor: C.meta }); }
    return svg(W, y + 2, s, d.rot);
  }
  /* Likert divergente: discordância à esquerda, concordância à direita, "3" dividido no centro */
  function likert(d, W) {
    const nomes = d.nomes || ["1 Discordo totalmente", "2 Discordo", "3 Neutro", "4 Concordo", "5 Concordo totalmente"], lg = legenda(nomes.map((r, i) => ({ r, cor: C.likert[i] })), 4, 4, W); let y = lg.h + 8, s = lg.s; const m = 46, L = W - 2 * m, meio = W / 2, ini = y;
    const mxE = Math.max(.15, ...d.itens.filter(i => i.n).map(i => (i.f[0] + i.f[1] + i.f[2] / 2) / i.n)), mxD = Math.max(.15, ...d.itens.filter(i => i.n).map(i => (i.f[3] + i.f[4] + i.f[2] / 2) / i.n)), k = L / (mxE + mxD), zero = m + mxE * k;
    d.itens.forEach(i => { const r = linhas(4, y, i.r, W - 8); y += r.h + 5; s += r.s;
      if (!i.n) s += T(meio, y + 12, "sem respostas", { anc: "middle", cor: C.suave });
      else { let x = zero - (i.f[0] + i.f[1] + i.f[2] / 2) / i.n * k; i.f.forEach((q, j) => { const w = q / i.n * k; if (w > 0) { s += `<rect x="${n1(x)}" y="${y}" width="${n1(Math.max(.5, w - 1.5))}" height="15" rx="2" fill="${C.likert[j]}"${dica(`${i.r} · ${nomes[j]}: ${q} de ${i.n} (${pct(q / i.n)})`)}/>`; x += w; } });
        s += T(2, y + 12, pct((i.f[0] + i.f[1]) / i.n), { tam: 12, cor: C.suave }) + T(W - 2, y + 12, pct((i.f[3] + i.f[4]) / i.n), { tam: 13, peso: 700, anc: "end" }); }
      y += 15 + 11; });
    return svg(W, y + 2, `<line x1="${n1(zero)}" x2="${n1(zero)}" y1="${ini}" y2="${y - 8}" stroke="${C.grade}"/>` + s, d.rot);
  }
  /* raio de um polígono de radar no ângulo th (para achar a interseção das áreas) */
  function raioEm(v, th) { const n = v.length, p = 2 * Math.PI / n, i = Math.floor(th / p) % n, a = th - i * p, r1 = v[i], r2 = v[(i + 1) % n]; const den = r1 * Math.sin(a) + r2 * Math.sin(p - a); return den < 1e-12 ? 0 : r1 * r2 * Math.sin(p) / den; }
  function intersecao(series) {   // área comum dos polígonos, como fração da menor e da união
    const N = 1440, st = 2 * Math.PI / N; let ai = 0, au = 0; const pts = [];
    for (let k = 0; k < N; k++) { const r = series.map(s => raioEm(s.v, k * st)), a = Math.min(...r), b = Math.max(...r); ai += a * a * st / 2; au += b * b * st / 2; if (k % 4 === 0) pts.push([k * st, a]); }
    return { area: ai, uniao: au, razao: au ? ai / au : null, pts };
  }
  function radar(d, W) {
    const S = Math.min(W, d.tam || 520), curto = W < 420, mar = d.mini ? 30 : curto ? 68 : 96, R = (S - 2 * mar) / 2, cx = W / 2, cy = mar * .72 + R + 6, n = d.eixos.length, mx = d.max || 1, ang = i => -Math.PI / 2 + 2 * Math.PI * i / n, P = (i, v) => [cx + Math.cos(ang(i)) * R * v / mx, cy + Math.sin(ang(i)) * R * v / mx], pol = v => v.map((z, i) => P(i, z ?? 0).map(n1).join(",")).join(" "); let s = "";
    const aneis = d.aneis || [.2, .4, .6, .8, 1]; aneis.forEach(a => { s += `<polygon points="${pol(Array(n).fill(a * mx))}" fill="none" stroke="${d.anel === a ? C.meta : C.grade}" stroke-width="${d.anel === a ? 1.6 : 1}"${d.anel === a ? ' stroke-dasharray="5 3"' : ""}/>`; if (!d.mini) s += T(cx + 3, cy - R * a - 2, d.fmtAnel ? d.fmtAnel(a * mx) : Math.round(a * mx * 100) + "%", { tam: 10.5, cor: C.suave }); });
    d.eixos.forEach((e, i) => { const [x, y] = P(i, mx), [tx, ty] = P(i, mx * (d.mini ? 1.2 : 1.09)), c = Math.cos(ang(i)), l = d.mini ? [e] : quebra(e, curto ? 11 : 15); s += `<line x1="${n1(cx)}" y1="${n1(cy)}" x2="${n1(x)}" y2="${n1(y)}" stroke="${C.grade}"/>` + l.map((z, k) => T(tx, ty + 4 + (k - (l.length - 1) / 2) * 13, z, { tam: curto ? 11 : 12, peso: 600, anc: Math.abs(c) < .25 ? "middle" : c > 0 ? "start" : "end" })).join(""); });
    if (d.inter && d.series.length > 1) { const I = intersecao(d.series.map(z => ({ v: z.v.map(q => (q ?? 0) / mx) }))); s += d.series.map(z => `<polygon points="${pol(z.v)}" fill="${z.cor}" fill-opacity=".05" stroke="${z.cor}" stroke-width="1.6"${z.trac ? ' stroke-dasharray="6 3"' : ""}/>`).join("") + `<polygon points="${I.pts.map(([t, r]) => [n1(cx + Math.cos(t - Math.PI / 2) * R * r), n1(cy + Math.sin(t - Math.PI / 2) * R * r)].join(",")).join(" ")}" fill="${C.verde}" fill-opacity=".45" stroke="${C.verde}" stroke-width="2"${dica("Área comum a todos os gráficos: " + pct(I.razao) + " da área total coberta")}/>`; }
    else d.series.forEach(z => { s += `<polygon points="${pol(z.v)}" fill="${z.cor}" fill-opacity=".16" stroke="${z.cor}" stroke-width="2"${z.trac ? ' stroke-dasharray="6 3"' : ""}/>` + z.v.map((q, i) => { if (q === null) return ""; const [x, y] = P(i, q), t = `${z.nome ? z.nome + " · " : ""}${d.rotEixo ? d.rotEixo[i] : d.eixos[i]}: ${(d.fmt || pct)(q)}`; return (z.formas && z.formas[i] === "q") ? `<rect x="${n1(x - 5)}" y="${n1(y - 5)}" width="10" height="10" fill="${z.cores ? z.cores[i] : z.cor}" stroke="#fff" stroke-width="2"${dica(t)}/>` : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${d.mini ? 3 : 5}" fill="${z.cores ? z.cores[i] : z.cor}" stroke="#fff" stroke-width="${d.mini ? 1 : 2}"${dica(t)}/>`; }).join(""); });
    let h = cy + R + mar * .72 + 4; const lg = d.legenda || (d.series.length > 1 ? d.series.map(z => ({ r: z.nome, cor: z.cor })) : null); if (lg) { const l = legenda(lg, 6, h, W); s += l.s; h += l.h; }
    return svg(W, h + 2, s, d.rot);
  }
  function mapa(d, W) {   // mapa de calor: número sempre escrito na célula
    const c = d.cols.length, rotL = W < 520 ? 0 : Math.min(300, W * .42), cw = (W - rotL - 4) / c; let y = 4, s = ""; const tomar = v => { const k = Math.max(0, Math.min(1, v)), a = [239, 245, 252], b = [20, 78, 150]; return { f: `rgb(${a.map((z, i) => Math.round(z + (b[i] - z) * k)).join(",")})`, t: k > .52 ? "#ffffff" : C.tinta }; };
    const cl = d.cols.map(z => quebra(z, Math.max(3, Math.floor(cw / 6.6)))), ch = Math.max(...cl.map(z => z.length)) * 13 + 6; cl.forEach((l, i) => l.forEach((z, k) => { s += T(rotL + cw * (i + .5), y + 11 + k * 13, z, { tam: 11, anc: "middle", cor: C.suave, peso: 600 }); })); y += ch;
    d.linhas.forEach(r => { let h = 24; if (rotL) { const l = linhas(2, y + 2, r.r, rotL - 10, { tam: 12 }); h = Math.max(24, l.h + 6); s += l.s; } else { const l = linhas(2, y, r.r, W - 4, { tam: 12 }); s += l.s; y += l.h + 3; }
      r.v.forEach((v, i) => { const x = rotL + cw * i, vz = v === null || v === undefined, k = vz ? null : tomar((v - (d.min || 0)) / ((d.max ?? 1) - (d.min || 0))); s += `<rect x="${n1(x + 1)}" y="${y + 1}" width="${n1(cw - 2)}" height="${h - 2}" rx="3" fill="${vz ? "#fff" : k.f}"${vz ? ` stroke="${C.grade}"` : ""}${dica(`${r.r} · ${d.cols[i]}: ${vz ? "sem resposta" : (d.fmt || pct)(v)}`)}/>` + T(x + cw / 2, y + h / 2 + 4, vz ? "–" : (d.fmt || pct)(v), { tam: cw < 34 ? 10 : 12, anc: "middle", cor: vz ? C.suave : k.t, peso: 600 }); }); y += h + (rotL ? 0 : 5); });
    return svg(W, y + 4, s, d.rot);
  }
  function rosca(d, W) {
    const tot = d.partes.reduce((s, p) => s + p.v, 0), lado = W < 460, R = 84, cx = lado ? W / 2 : 110, cy = 100; let a = -Math.PI / 2, s = "";
    d.partes.filter(p => p.v > 0).forEach(p => { const b = a + Math.min(2 * Math.PI - 1e-4, 2 * Math.PI * p.v / tot), q = (r, t) => n1(cx + Math.cos(t) * r) + " " + n1(cy + Math.sin(t) * r), g = b - a > Math.PI ? 1 : 0; s += p.v === tot ? `<circle cx="${cx}" cy="${cy}" r="${(R + 52) / 2}" fill="none" stroke="${p.cor}" stroke-width="${R - 52}"${dica(`${p.r}: ${p.v} (100%)`)}/>` : `<path d="M${q(R, a)}A${R} ${R} 0 ${g} 1 ${q(R, b)}L${q(52, b)}A52 52 0 ${g} 0 ${q(52, a)}Z" fill="${p.cor}" stroke="#fff" stroke-width="2"${dica(`${p.r}: ${p.v} (${pct(p.v / tot)})`)}/>`; a = b; });
    s += T(cx, cy + 2, d.centro || tot, { tam: 28, peso: 700, anc: "middle" }) + T(cx, cy + 20, d.sub || "", { tam: 12, anc: "middle", cor: C.suave }); let y = lado ? 206 : Math.max(16, 100 - d.partes.length * 15), x = lado ? 8 : 226;
    d.partes.forEach(p => { const l = linhas(x + 20, y - 2, `${p.marca ? p.marca + " " : ""}${p.r}: ${p.v}${tot ? ` (${pct(p.v / tot)})` : ""}`, W - x - 24); s += `<rect x="${x}" y="${y}" width="13" height="13" rx="3" fill="${p.cor}"/>` + l.s; y += l.h + 10; });
    return svg(W, Math.max(y + 4, 196), s, d.rot);
  }
  const eixoX = (mn, mx, L, x0, y, f, n = 5) => { let s = ""; for (let i = 0; i <= n; i++) { const v = mn + (mx - mn) * i / n, x = x0 + L * i / n; s += `<line x1="${n1(x)}" x2="${n1(x)}" y1="${y}" y2="${y + 4}" stroke="${C.suave}"/>` + T(x, y + 17, f(v), { tam: 11, anc: "middle", cor: C.suave }); } return s; };
  function histograma(d, W) {   // classes de largura fixa; a última inclui o valor máximo
    const mn = d.min, mx = d.max, k = Math.round((mx - mn) / d.passo), q = Array(k).fill(0); d.valores.forEach(v => { q[Math.min(k - 1, Math.max(0, Math.floor((v - mn) / d.passo + 1e-9)))]++; });
    const H = 190, m = Math.max(...q, 1), x0 = 30, L = W - x0 - 14, bw = L / k, f = d.fmt || (v => Math.round(v)); let s = ""; for (let i = 0; i <= Math.min(4, m); i++) { const v = Math.round(m * i / Math.min(4, m)), y = 24 + H - H * v / m; s += `<line x1="${x0}" x2="${W - 14}" y1="${n1(y)}" y2="${n1(y)}" stroke="${C.grade}"/>` + T(x0 - 6, y + 4, v, { tam: 11, anc: "end", cor: C.suave }); }
    q.forEach((v, i) => { if (v) { const h = H * v / m, x = x0 + bw * i + 1, w = bw - 2, r = Math.min(4, h); s += `<path d="M${n1(x)} ${24 + H}v${n1(-(h - r))}a${r} ${r} 0 0 1 ${r} ${-r}h${n1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n1(h - r)}z" fill="${C.azul}"${dica(`De ${f(mn + i * d.passo)} a ${f(mn + (i + 1) * d.passo)}: ${v} participante(s)`)}/>`; } });
    s += eixoX(mn, mx, L, x0, 24 + H, f, Math.min(k, W < 460 ? 5 : 10)); if (d.ref) { const x = x0 + L * (d.ref.v - mn) / (mx - mn); s += `<line x1="${n1(x)}" x2="${n1(x)}" y1="16" y2="${24 + H}" stroke="${C.meta}" stroke-width="1.6" stroke-dasharray="4 3"/>` + T(x - 4, 14, d.ref.t, { tam: 12, peso: 700, anc: "end", cor: C.meta }); }
    return svg(W, H + 66, s + T(x0 + L / 2, H + 60, d.eixo || "", { tam: 12, anc: "middle", cor: C.suave }), d.rot);
  }
  function caixa(d, W) {   // boxplot com todos os pontos visíveis; losango = média
    const E = raiz.GV_EST, x0 = 10, L = W - 30, px = v => x0 + 5 + (L - 5) * (v - d.min) / (d.max - d.min); let y = 8, s = "";
    d.grupos.forEach((g, gi) => { const a = g.v, cor = g.cor || C.series[gi]; s += T(x0, y + 13, `${g.nome} (n = ${a.length})`, { peso: 700 }); y += 22; const m = y + 18; if (a.length) { const q1 = E.quantil(a, .25), q2 = E.mediana(a), q3 = E.quantil(a, .75), iq = q3 - q1, w1 = Math.min(...a.filter(v => v >= q1 - 1.5 * iq)), w2 = Math.max(...a.filter(v => v <= q3 + 1.5 * iq)), me = E.media(a), t = `${g.nome}: mediana ${dec(q2, 1)}; quartis ${dec(q1, 1)} e ${dec(q3, 1)}; média ${dec(me, 1)}`;
      s += `<g${dica(t)}><line x1="${n1(px(w1))}" x2="${n1(px(w2))}" y1="${m}" y2="${m}" stroke="${C.tinta}" stroke-width="1.5"/><rect x="${n1(px(q1))}" y="${m - 13}" width="${n1(Math.max(2, px(q3) - px(q1)))}" height="26" rx="4" fill="${cor}" fill-opacity=".28" stroke="${cor}" stroke-width="2"/><line x1="${n1(px(q2))}" x2="${n1(px(q2))}" y1="${m - 13}" y2="${m + 13}" stroke="${C.tinta}" stroke-width="3"/></g>` + a.map((v, i) => `<circle cx="${n1(px(v))}" cy="${n1(m + ((i * 7) % 17) - 8)}" r="3" fill="${cor}" fill-opacity=".75"/>`).join("") + `<path d="M${n1(px(me))} ${m - 7}l7 7l-7 7l-7 -7z" fill="#fff" stroke="${C.tinta}" stroke-width="1.8"/>`; } y += 44; });
    s += eixoX(d.min, d.max, L - 5, x0 + 5, y, d.fmt || (v => Math.round(v))); return svg(W, y + 46, s + T(W / 2, y + 40, (d.eixo || "") + "  ◇ média  ▏mediana", { tam: 12, anc: "middle", cor: C.suave }), d.rot);
  }
  function linha(d, W) {   // comparação entre momentos (versões, pré e pós)
    const H = 210, x0 = 44, L = W - x0 - 24, mn = d.min || 0, mx = d.max || 1, f = d.fmt || pct, n = d.x.length, px = i => n === 1 ? x0 + L / 2 : x0 + 14 + (L - 28) * i / (n - 1), py = v => 30 + H - H * (v - mn) / (mx - mn); let s = "";
    for (let i = 0; i <= 4; i++) { const v = mn + (mx - mn) * i / 4; s += `<line x1="${x0}" x2="${W - 10}" y1="${n1(py(v))}" y2="${n1(py(v))}" stroke="${C.grade}"/>` + T(x0 - 6, py(v) + 4, f(v), { tam: 11, anc: "end", cor: C.suave }); }
    d.x.forEach((t, i) => quebra(t, Math.max(6, Math.floor(L / n / 7))).forEach((z, k) => { s += T(px(i), H + 48 + k * 13, z, { tam: 12, anc: "middle", cor: C.suave }); }));
    d.series.forEach((z, k) => { const cor = z.cor || C.series[k], p = z.v.map((v, i) => v === null ? null : [px(i), py(v)]); let pd = ""; p.forEach((q, i) => { if (q) pd += (i && p[i - 1] ? "L" : "M") + n1(q[0]) + " " + n1(q[1]); }); s += `<path d="${pd}" fill="none" stroke="${cor}" stroke-width="2"/>` + p.map((q, i) => q ? `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="5" fill="${cor}" stroke="#fff" stroke-width="2"${dica(`${z.nome} · ${d.x[i]}: ${f(z.v[i])}`)}/>` + (d.series.length <= 2 ? T(q[0], q[1] - 10, f(z.v[i]), { tam: 12, peso: 700, anc: "middle" }) : "") : "").join(""); });
    let h = H + 82; if (d.series.length > 1) { const l = legenda(d.series.map((z, k) => ({ r: z.nome, cor: z.cor || C.series[k] })), 6, h, W); s += l.s; h += l.h; } return svg(W, h + 2, s, d.rot);
  }
  function fluxo(d, W) {   // sequência de etapas, com situação escrita
    const col = W < 560 ? 1 : W < 800 ? 2 : Math.min(4, d.passos.length), gx = 26, w = (W - 8 - gx * (col - 1)) / col, cx = cabe(w - 24, 12); const hs = []; d.passos.forEach((p, i) => { const r = Math.floor(i / col), h = 44 + quebra(p.r, cx).length * 16 + quebra(p.sub || "", cx).length * 15; hs[r] = Math.max(hs[r] || 0, h); }); let y = 4, s = "";
    d.passos.forEach((p, i) => { const c = i % col, r = Math.floor(i / col); if (i && !c) y += hs[r - 1] + gx; const x = 4 + c * (w + gx); s += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${hs[r]}" rx="12" fill="${p.ok ? "#e8f5ec" : p.vez ? "#e6eefb" : "#f6f8fb"}" stroke="${p.ok ? C.verde : p.vez ? C.azul : "#c3ccd8"}" stroke-width="${p.vez ? 2.4 : 1.5}"/>` + T(x + 12, y + 24, `${p.n}  ${p.ok ? "✔" : p.vez ? "▶" : "○"} ${p.sit || ""}`, { tam: 12, peso: 700, cor: p.ok ? "#166b2d" : p.vez ? C.azul : C.suave }); const a = linhas(x + 12, y + 30, p.r, w - 24, { tam: 13, peso: 700 }), b = linhas(x + 12, y + 30 + a.h, p.sub || "", w - 24, { tam: 12, cor: C.suave }); s += a.s + b.s;
      if (i < d.passos.length - 1) s += c < col - 1 ? `<path d="M${n1(x + w + 5)} ${n1(y + hs[r] / 2)}h${gx - 14}m-5 -5l5 5l-5 5" fill="none" stroke="${C.suave}" stroke-width="2"/>` : `<path d="M${n1(x + w / 2)} ${n1(y + hs[r] + 5)}v${gx - 13}m-5 -5l5 5l5 -5" fill="none" stroke="${C.suave}" stroke-width="2"/>`; });
    return svg(W, y + hs[hs.length - 1] + 4, s, d.rot);
  }
  raiz.GV_SVG = { C, esc, pct, dec, quebra, linhas, T, svg, barras, likert, radar, intersecao, mapa, rosca, histograma, caixa, linha, fluxo, FONTE };
})(typeof window !== "undefined" ? window : globalThis);
