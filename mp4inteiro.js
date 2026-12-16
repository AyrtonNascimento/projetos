/* =========================================================
   GEPTEC · MP4 em pedaços → MP4 comum
   O navegador grava o vídeo em vários trechos (moof), um a cada 3 s mais ou menos. A galeria de muitos
   celulares, o WhatsApp e alguns editores só leem o primeiro trecho. Aqui o índice é refeito para o vídeo
   inteiro, sem recomprimir: a imagem e o som não mudam. Se algo não for reconhecido, devolve o original.
   ========================================================= */
const juntar = l => { const r = new Uint8Array(l.reduce((s, a) => s + a.length, 0)); let p = 0; for (const a of l) { r.set(a, p); p += a.length; } return r; };
const u32 = (...n) => { const r = new Uint8Array(n.length * 4), d = new DataView(r.buffer); n.forEach((x, i) => d.setUint32(i * 4, x >>> 0)); return r; };
const caixa = (nome, ...partes) => { const c = juntar(partes); return juntar([u32(c.length + 8), Uint8Array.from(nome, x => x.charCodeAt(0)), c]); };
const dv = a => new DataView(a.buffer, a.byteOffset, a.byteLength);
const nome4 = (d, p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
/* caixas filhas: [{ k, c: conteúdo, t: caixa inteira }] */
function filhas(a){
  const d = dv(a), r = []; let p = 0;
  while (p + 8 <= a.length) { let n = d.getUint32(p), h = 8; if (n === 1) { n = Number(d.getBigUint64(p + 8)); h = 16; } else if (!n) n = a.length - p; if (n < h || p + n > a.length) throw new Error("caixa inválida"); r.push({ k: nome4(d, p + 4), c: a.subarray(p + h, p + n), t: a.subarray(p, p + n) }); p += n; }
  return r;
}
const uma = (l, k) => l.find(x => x.k === k);
/* troca a duração em mvhd, mdhd (pos 16/24) e tkhd (pos 20/28) */
function comDuracao(cx, pos, dur){ const c = cx.c.slice(), d = dv(c); if (c[0]) d.setBigUint64(pos + 8, BigInt(dur)); else d.setUint32(pos, dur); return caixa(cx.k, c); }
const emSequencia = l => { const r = []; for (const v of l) { const u = r[r.length - 1]; if (u && u[1] === v) u[0]++; else r.push([1, v]); } return r; };

async function montar(blob){
  const ler = async (p, n) => new Uint8Array(await blob.slice(p, p + n).arrayBuffer());
  let moov = null; const moofs = [];
  for (let p = 0; p + 8 <= blob.size;) {
    const h = await ler(p, 16), d = dv(h); let n = d.getUint32(0), cab = 8; const k = nome4(d, 4); if (n === 1) { n = Number(d.getBigUint64(8)); cab = 16; } else if (!n) n = blob.size - p;
    if (n < cab) break;
    if (p + n > blob.size && k !== "mdat") break;   // último trecho incompleto
    if (k === "moov") moov = filhas((await ler(p, n)).subarray(cab)); else if (k === "moof") moofs.push({ p, f: filhas((await ler(p, n)).subarray(cab)) });
    p += n;
  }
  if (!moov || !moofs.length) return null;   // já é um MP4 comum
  const mvhd = uma(moov, "mvhd"), base = dv(mvhd.c).getUint32(mvhd.c[0] ? 20 : 12), padroes = new Map();
  for (const x of filhas(uma(moov, "mvex").c)) if (x.k === "trex") { const d = dv(x.c); padroes.set(d.getUint32(4), { dur: d.getUint32(12), tam: d.getUint32(16), fl: d.getUint32(20) }); }
  const trilhas = moov.filter(x => x.k === "trak").map(x => {
    const f = filhas(x.c), tkhd = uma(f, "tkhd"), mdia = filhas(uma(f, "mdia").c), mdhd = uma(mdia, "mdhd"), minf = filhas(uma(mdia, "minf").c), stbl = filhas(uma(minf, "stbl").c), sz = uma(stbl, "stsz");
    if (sz && dv(sz.c).getUint32(8)) throw new Error("índice misto");
    let media = 0; const ed = uma(f, "edts"), el = ed && uma(filhas(ed.c), "elst");
    if (el) { const d = dv(el.c), v = el.c[0], q = d.getUint32(4); for (let i = 0; i < q; i++) { const m = v ? Number(d.getBigInt64(8 + i * 20 + 8)) : d.getInt32(8 + i * 12 + 4); if (m >= 0) { media = m; break; } } }
    return { id: dv(tkhd.c).getUint32(tkhd.c[0] ? 20 : 12), tkhd, mdhd, esc: dv(mdhd.c).getUint32(mdhd.c[0] ? 20 : 12), hdlr: uma(mdia, "hdlr"), minf, stsd: uma(stbl, "stsd"), media, am: [] };
  });
  for (const { p, f } of moofs) for (const tr of f.filter(x => x.k === "traf")) {
    const l = filhas(tr.c), h = uma(l, "tfhd"), d = dv(h.c), fl = d.getUint32(0) & 0xffffff, T = trilhas.find(t => t.id === d.getUint32(4)), pd = { ...padroes.get(d.getUint32(4)) }; if (!T) continue;
    let q = 8, ini = p; if (fl & 1) { ini = Number(d.getBigUint64(q)); q += 8; } if (fl & 2) q += 4; if (fl & 8) { pd.dur = d.getUint32(q); q += 4; } if (fl & 16) { pd.tam = d.getUint32(q); q += 4; } if (fl & 32) pd.fl = d.getUint32(q);
    const td = uma(l, "tfdt"), u = T.am[T.am.length - 1]; let t = td ? (td.c[0] ? Number(dv(td.c).getBigUint64(4)) : dv(td.c).getUint32(4)) : u ? u.t + u.dur : 0, pos = ini;
    for (const r of l.filter(x => x.k === "trun")) {
      const e = dv(r.c), g = e.getUint32(0) & 0xffffff, n = e.getUint32(4); let s = 8, pri = null; if (g & 1) { pos = ini + e.getInt32(s); s += 4; } if (g & 4) { pri = e.getUint32(s); s += 4; }
      for (let i = 0; i < n; i++) {
        const a = { p: pos, t, dur: pd.dur, tam: pd.tam, fl: pd.fl, cts: 0 };
        if (g & 0x100) { a.dur = e.getUint32(s); s += 4; } if (g & 0x200) { a.tam = e.getUint32(s); s += 4; } if (g & 0x400) { a.fl = e.getUint32(s); s += 4; } else if (!i && pri !== null) a.fl = pri; if (g & 0x800) { a.cts = e.getInt32(s); s += 4; }
        pos += a.tam; t += a.dur; if (pos <= blob.size) T.am.push(a);
      }
    }
  }
  const vivas = trilhas.filter(t => t.am.length); if (!vivas.length) return null;
  const t0 = Math.min(...vivas.map(t => t.am[0].t / t.esc)); let durTotal = 0;
  for (const T of vivas) {
    T.am.forEach((a, i) => { const z = T.am[i + 1]; if (z) a.dur = Math.max(0, z.t - a.t); });
    T.atraso = Math.round((T.am[0].t / T.esc - t0) * base); T.dur = T.am.reduce((s, a) => s + a.dur, 0); T.durF = Math.round(Math.max(0, T.dur - T.media) / T.esc * base); durTotal = Math.max(durTotal, T.atraso + T.durF);
    T.blocos = []; for (const a of T.am) { const b = T.blocos[T.blocos.length - 1]; if (b && b.p + b.tam === a.p) { b.tam += a.tam; b.n++; } else T.blocos.push({ p: a.p, tam: a.tam, n: 1 }); }
  }
  const ordem = vivas.flatMap(t => t.blocos).sort((a, b) => a.p - b.p); let soma = 0; for (const b of ordem) { b.novo = soma; soma += b.tam; }
  if (soma > 4e9) return null;
  const indice = inicio => caixa("moov", comDuracao(mvhd, 16, durTotal), ...vivas.map(T => {
    const st = emSequencia(T.am.map(a => a.dur)), ct = emSequencia(T.am.map(a => a.cts)), chave = T.am.map((a, i) => a.fl & 0x10000 ? 0 : i + 1).filter(Boolean), sc = []; T.blocos.forEach((b, i) => { if (!sc.length || sc[sc.length - 1][1] !== b.n) sc.push([i + 1, b.n, 1]); });
    const stbl = caixa("stbl", T.stsd.t, caixa("stts", u32(0, st.length, ...st.flat())), ...(ct.some(x => x[1]) ? [caixa("ctts", u32(0x1000000, ct.length, ...ct.flat()))] : []), ...(chave.length < T.am.length ? [caixa("stss", u32(0, chave.length, ...chave))] : []),
      caixa("stsc", u32(0, sc.length, ...sc.flat())), caixa("stsz", u32(0, 0, T.am.length, ...T.am.map(a => a.tam))), caixa("stco", u32(0, T.blocos.length, ...T.blocos.map(b => inicio + b.novo))));
    const cortes = [...(T.atraso ? [[T.atraso, -1, 0x10000]] : []), [T.durF, T.media, 0x10000]];
    return caixa("trak", comDuracao(T.tkhd, 20, T.atraso + T.durF), caixa("edts", caixa("elst", u32(0, cortes.length, ...cortes.flat()))), caixa("mdia", comDuracao(T.mdhd, 16, T.dur), T.hdlr.t, caixa("minf", ...T.minf.filter(x => x.k !== "stbl").map(x => x.t), stbl)));
  }));
  const ftyp = caixa("ftyp", new TextEncoder().encode("isom"), u32(512), new TextEncoder().encode("isomiso2avc1mp41")), tam = ftyp.length + indice(0).length + 8;
  return new Blob([ftyp, indice(tam), u32(soma + 8), new TextEncoder().encode("mdat"), ...ordem.map(b => blob.slice(b.p, b.p + b.tam))], { type: "video/mp4" });
}
export async function mp4Inteiro(blob){
  if (!/mp4/.test(blob.type)) return blob;
  try { return await montar(blob) || blob; } catch (e) { console.warn("MP4 mantido como foi gravado:", e); return blob; }
}
