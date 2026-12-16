/* GEPTEC Publicações · lê arquivos no próprio navegador e devolve o texto por página. Nada é enviado a outro serviço:
   as bibliotecas (pdf.js e Tesseract) são baixadas, mas o documento não sai do computador até a pessoa salvar. */
const PDF = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/";
/* ---------- ZIP (Word, PowerPoint e Excel são ZIPs de XML) ---------- */
export async function abrirZip(buf){
  const v = new DataView(buf), n = v.byteLength, r = new Map(); let f = n - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--; if (f < 0) throw new Error("O arquivo está danificado ou não é um documento do Office.");
  let p = v.getUint32(f + 16, true); const q = v.getUint16(f + 10, true), d = new TextDecoder();
  for (let i = 0; i < q; i++) { const ln = v.getUint16(p + 28, true); r.set(d.decode(new Uint8Array(buf, p + 46, ln)), { m: v.getUint16(p + 10, true), t: v.getUint32(p + 20, true), o: v.getUint32(p + 42, true), cheio: v.getUint32(p + 24, true) }); p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  return { nomes: [...r.keys()], async texto(nome, dec = "utf-8"){
    const e = r.get(nome); if (!e) return ""; if (e.cheio > 80e6) throw new Error("O documento é grande demais para ler aqui.");
    const i = e.o + 30 + v.getUint16(e.o + 26, true) + v.getUint16(e.o + 28, true), b = new Uint8Array(buf, i, e.t);
    const s = e.m === 8 ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer() : b; return new TextDecoder(dec).decode(s);
  } };
}
const xml = s => new DOMParser().parseFromString(s, "application/xml"), tags = (x, n) => [...x.getElementsByTagName("*")].filter(e => e.localName === n);
const pag = (n, texto, rotulo = String(n), ocr = 0) => ({ pagina: n, rotulo, texto: texto.trim(), ocr });
const ordem = (a, b) => +a.match(/(\d+)\.xml$/)[1] - +b.match(/(\d+)\.xml$/)[1];
/* blocos de até ~3.500 caracteres, sem cortar parágrafo, para documentos que não têm páginas */
function partes(ps, nome = "trecho"){ const r = []; let t = ""; for (const p of ps) { if (t && t.length + p.length > 3500) { r.push(t); t = ""; } t += p + "\n"; } if (t.trim()) r.push(t); return r.map((x, i) => pag(i + 1, x, `${nome} ${i + 1}`)); }

let tess;
async function ocr(img, diz){
  if (!tess) { diz("Baixando o leitor de imagens (só na primeira vez)…"); await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; s.onload = ok; s.onerror = () => no(new Error("O leitor de imagens não carregou. Confira a internet.")); document.head.append(s); }); tess = await Tesseract.createWorker("por"); }
  return (await tess.recognize(img)).data.text;
}
/* primeira = número impresso na 1ª página (artigo que começa na p. 62, por exemplo) */
export async function extrair(arq, { diz = () => {}, comOcr = false, primeira = 0, parar = () => false } = {}){
  const ext = arq.name.split(".").pop().toLowerCase(), r = { paginas: [], vazias: 0, ocr: 0, meta: {}, porPagina: true };
  if (ext === "pdf" || arq.type === "application/pdf") {
    diz("Abrindo o PDF…"); const lib = await import(PDF + "pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc = PDF + "pdf.worker.min.mjs";
    const doc = await lib.getDocument({ data: await arq.arrayBuffer(), isEvalSupported: false }).promise.catch(e => { throw new Error(e.name === "PasswordException" ? "O PDF tem senha. Envie uma cópia sem senha." : "Não deu para abrir o PDF."); });
    const rot = primeira ? null : await doc.getPageLabels().catch(() => null), inf = await doc.getMetadata().catch(() => null); r.meta = { titulo: inf?.info?.Title || "", autores: inf?.info?.Author || "" };
    for (let i = 1; i <= doc.numPages; i++) {
      if (parar()) break; diz(`Lendo a página ${i} de ${doc.numPages}…`);
      const p = await doc.getPage(i), c = await p.getTextContent(); let t = c.items.map(x => x.str + (x.hasEOL ? "\n" : "")).join("").replace(/[ \t]+/g, " ").replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2").trim(), o = 0;
      if (t.length < 25) { r.vazias++; if (comOcr) { diz(`Reconhecendo a imagem da página ${i} de ${doc.numPages}…`); const vp = p.getViewport({ scale: 2 }), cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height; await p.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise; t = await ocr(cv, diz); o = 1; r.ocr++; } }
      r.paginas.push(pag(i, t, primeira ? String(primeira + i - 1) : rot?.[i - 1] || String(i), o)); p.cleanup();
    }
    r.doi = r.paginas.slice(0, 3).map(p => p.texto.match(/10\.\d{4,9}\/[^\s"<>]+/)?.[0]).find(Boolean)?.replace(/[.,;)]+$/, "") || ""; doc.destroy();
  } else if (/^(png|jpe?g|webp)$/.test(ext)) {
    if (!comOcr) { r.vazias = 1; r.paginas = [pag(1, "")]; } else { r.paginas = [pag(1, await ocr(arq, diz), "1", 1)]; r.ocr = 1; }
  } else if (["docx", "pptx", "xlsx"].includes(ext)) {
    diz("Abrindo o documento…"); const z = await abrirZip(await arq.arrayBuffer());
    if (ext === "docx") {
      const ps = [[]]; for (const p of tags(xml(await z.texto("word/document.xml")), "p")) { let t = ""; for (const e of p.getElementsByTagName("*")) { if (e.localName === "t") t += e.textContent; else if (e.localName === "tab") t += " "; else if (e.localName === "lastRenderedPageBreak" || e.localName === "br" && /page/.test(e.getAttribute("w:type") || "")) { if (t) ps.at(-1).push(t); t = ""; ps.push([]); } } if (t.trim()) ps.at(-1).push(t); }
      r.porPagina = ps.length > 1; r.paginas = r.porPagina ? ps.map((p, i) => pag(i + 1, p.join("\n"), String((primeira || 1) + i))).filter(p => p.texto) : partes(ps[0]);
      const cx = xml(await z.texto("docProps/core.xml")); r.meta = { titulo: tags(cx, "title")[0]?.textContent || "", autores: tags(cx, "creator")[0]?.textContent || "" };
    } else if (ext === "pptx") {
      for (const n of z.nomes.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort(ordem)) r.paginas.push(pag(r.paginas.length + 1, tags(xml(await z.texto(n)), "p").map(p => tags(p, "t").map(t => t.textContent).join("")).filter(Boolean).join("\n"), "slide " + (r.paginas.length + 1)));
    } else {
      const ss = tags(xml(await z.texto("xl/sharedStrings.xml") || "<a/>"), "si").map(s => tags(s, "t").map(t => t.textContent).join(""));
      for (const n of z.nomes.filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort(ordem)) { const l = tags(xml(await z.texto(n)), "row").map(w => tags(w, "c").map(c => { const v = tags(c, "v")[0]?.textContent ?? tags(c, "t")[0]?.textContent ?? ""; return c.getAttribute("t") === "s" ? ss[+v] ?? "" : v; }).join("\t")); r.paginas.push(pag(r.paginas.length + 1, l.join("\n").slice(0, 59000), "planilha " + (r.paginas.length + 1))); }
    }
  } else if (/^(txt|csv|md)$/.test(ext)) { r.porPagina = false; r.paginas = partes((await arq.text()).split(/\r?\n/)); }
  else throw new Error("Deste tipo de arquivo não dá para ler texto. Use PDF, Word, PowerPoint, Excel, TXT, CSV ou imagem.");
  r.total = r.paginas.reduce((s, p) => s + p.texto.length, 0); return r;
}
/* procura seções usuais do artigo no texto, para sugerir preenchimento (a pessoa confere) */
export function sugerir(paginas){
  const t = paginas.map(p => p.texto).join("\n"), r = {}, pega = (re, max) => { const m = re.exec(t); return m ? m[1].replace(/\s+/g, " ").trim().slice(0, max) : ""; };
  r.resumo = pega(/\bRESUMO\b[:.\s]*([\s\S]{80,4000}?)(?=\n?\s*(?:palavras?[- ]chave|ABSTRACT|RESUMEN|INTRODUÇÃO)\b)/i, 6000);
  r.palavras = pega(/palavras?[- ]chaves?\s*[:.]\s*([\s\S]{3,400}?)(?:\n\s*\n|\n(?=[A-ZÀ-Ú]{4,})|ABSTRACT|RESUMEN|INTRODUÇÃO|$)/i, 300).split(/[;,.]/).map(x => x.trim()).filter(x => x && x.length < 80).slice(0, 8); return r;
}
