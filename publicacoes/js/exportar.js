/* GEPTEC Studio · exporta materiais: PNG, JPG, PDF com texto selecionável, vídeo sem som, Word, texto e ZIP. Tudo é feito no navegador. */
import { norm } from "./base.js";
import { citar, semMarcas } from "./citar.js";
import { desenhar, FORMATOS, NOMES_FMT } from "./render.js";
import { montarZip, baixar } from "../../zip.js";

export const limpo = (s, max = 60) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "") || "material";
const blobDe = (cv, tipo = "image/png", q = .92) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error("O navegador não conseguiu gerar a imagem.")), tipo, q));
const citacao = item => { const c = citar(item, item.link); return `ABNT\n${semMarcas(c.ABNT)}\n\nAPA\n${semMarcas(c.APA)}\n\nVancouver\n${semMarcas(c.Vancouver)}`; };
export const troca = (t, item) => String(t ?? "").replaceAll("{CITACOES}", () => citacao(item)).replaceAll("{LINK}", item.link);
const NAT = { original: "Dado original da publicação", sintese: "Síntese", interpretacao: "Interpretação", sugestao: "Sugestão pedagógica", ilustracao: "Ilustração complementar" };
const fonte = x => [NAT[x.natureza], x.pagina && `p. ${x.pagina}`].filter(Boolean).join(", ");

/* o material inteiro em texto: [{ t: título, p: [parágrafos] }] */
export function secoes(m, item){
  const d = m.dados, par = s => troca(s, item).split("\n").filter(x => x.trim()), L = "ABCDEFGH";
  const graf = g => g ? g.rotulos.map((r, i) => `${r}: ${Number(g.valores[i]).toLocaleString("pt-BR")}${g.unidade === "%" ? "%" : g.unidade ? " " + g.unidade : ""}`) : [];
  if (d.paginas) return d.paginas.map((p, k) => ({ t: `${k + 1}. ${p.titulo}`, p: [...par(p.texto), ...(p.itens || []), ...graf(p.grafico), ...(p.alt ? [`Descrição da imagem: ${p.alt}`] : []), fonte(p) ? `Fonte: ${fonte(p)}` : ""].filter(Boolean) }));
  if (d.questoes) return [...d.questoes.map((q, k) => ({ t: `${k + 1}. ${q.enunciado}`, p: q.alternativas.map((a, n) => `${L[n]}) ${a}`) })), { t: "Gabarito", p: d.questoes.map((q, k) => `${k + 1}. ${L[q.correta]}. ${q.explicacao || ""}`) }];
  if (d.cartas) return d.cartas.map(c => ({ t: c.frente, p: par(c.verso) }));
  if (d.componentes) return d.componentes.map(c => ({ t: c.titulo, p: [c.valor, ...par(c.texto), ...(c.itens || []), ...graf(c.grafico), fonte(c) && `Fonte: ${fonte(c)}`].filter(Boolean) }));
  return (d.blocos || []).map(b => ({ t: b.titulo, p: par(b.texto) }));
}
const rodape = (m, item) => [`Publicação original: ${item.titulo}`, item.link, m.origem === "ia" ? "Material feito com ajuda de inteligência artificial a partir da publicação." : "Material feito a partir dos dados da publicação.", { aprovado: "Revisado e aprovado pela equipe.", publicado: "Revisado e publicado pela equipe." }[m.status] || "RASCUNHO: ainda não passou pela revisão humana."];
export const emTexto = (m, item) => [m.titulo, "", ...secoes(m, item).flatMap(s => [s.t, ...s.p, ""]), "---", ...rodape(m, item)].join("\r\n");

/* Word (.docx) com títulos de verdade, para o leitor de tela navegar */
export async function docx(m, item){
  const x = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""), B = t => new Blob(['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + t]);
  const P = "http://schemas.openxmlformats.org/", W = `xmlns:w="${P}wordprocessingml/2006/main"`, p = (t, est) => `<w:p>${est ? `<w:pPr><w:pStyle w:val="${est}"/></w:pPr>` : ""}<w:r><w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p>`;
  const est = (id, nome, tam, cor, niv) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nome}"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${niv}"/></w:pPr><w:rPr><w:b/><w:color w:val="${cor}"/><w:sz w:val="${tam}"/></w:rPr></w:style>`;
  const corpo = p(m.titulo, "Heading1") + secoes(m, item).map(s => p(s.t, "Heading2") + s.p.map(t => p(t)).join("")).join("") + p("Sobre este material", "Heading2") + rodape(m, item).map(t => p(t)).join("");
  return montarZip([
    { nome: "[Content_Types].xml", blob: B(`<Types xmlns="${P}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`) },
    { nome: "_rels/.rels", blob: B(`<Relationships xmlns="${P}package/2006/relationships"><Relationship Id="rId1" Type="${P}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`) },
    { nome: "word/_rels/document.xml.rels", blob: B(`<Relationships xmlns="${P}package/2006/relationships"><Relationship Id="rId1" Type="${P}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) },
    { nome: "word/styles.xml", blob: B(`<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="24"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${est("Heading1", "heading 1", 36, "0D3B66", 0)}${est("Heading2", "heading 2", 28, "0D3B66", 1)}</w:styles>`) },
    { nome: "word/document.xml", blob: B(`<w:document ${W}><w:body>${corpo}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`) }
  ]);
}

/* ---------- materiais com páginas ---------- */
export async function imagens(m, tpl, item, tipo = "image/png", diz = () => {}){
  const r = [], n = m.dados.paginas.length;
  for (let k = 0; k < n; k++) { diz(`Desenhando ${k + 1} de ${n}…`); const cv = document.createElement("canvas"); await desenhar(cv, m.dados, k, tpl, item, 1); r.push({ nome: `${limpo(m.titulo)}-${String(k + 1).padStart(2, "0")}.${tipo === "image/png" ? "png" : "jpg"}`, blob: await blobDe(cv, tipo) }); }
  return r;
}
let lib; const jspdf = () => lib ??= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js"; s.onload = () => ok(window.jspdf.jsPDF); s.onerror = () => { lib = null; no(new Error("Não deu para carregar o gerador de PDF. Confira a internet.")); }; document.head.append(s); });
export async function pdf(m, tpl, item, diz = () => {}){
  const J = await jspdf(), [W, H] = FORMATOS[m.dados.formato] || FORMATOS["1:1"], k = m.dados.formato === "A4" ? 595.28 / W : .5, w = W * k, h = H * k, or = W > H ? "l" : "p", doc = new J({ unit: "pt", format: [w, h], orientation: or, compress: true }), secs = secoes(m, item);
  doc.setProperties({ title: m.titulo, subject: item.titulo, author: item.autores.map(a => a.nome).join("; "), creator: "GEPTEC Publicações" }); doc.setLanguage?.("pt-BR");
  for (let n = 0; n < m.dados.paginas.length; n++) {
    diz(`Montando a página ${n + 1} de ${m.dados.paginas.length}…`); if (n) doc.addPage([w, h], or);
    const cv = document.createElement("canvas"); await desenhar(cv, m.dados, n, tpl, item, 1.5);
    /* o texto vai atrás da imagem: dá para buscar, copiar e ouvir com leitor de tela */
    doc.setFontSize(8); const l = doc.splitTextToSize([secs[n].t, ...secs[n].p].join("\n").replace(/[^\x09\x0a\x20-\xff–—‘’“”•…]/g, " "), w - 20); doc.text(l.slice(0, Math.floor((h - 20) / 9.2)), 10, 16);
    doc.addImage(cv.toDataURL("image/jpeg", .93), "JPEG", 0, 0, w, h);
  }
  return doc.output("blob");
}
/* sequência das páginas em vídeo sem som (WebM): o tempo de cada uma acompanha a quantidade de texto */
export const temVideo = () => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("video/webm");
export async function video(m, tpl, item, diz = () => {}){
  const ps = m.dados.paginas, telas = []; for (let k = 0; k < ps.length; k++) { const cv = document.createElement("canvas"); await desenhar(cv, m.dados, k, tpl, item, 1); telas.push(cv); }
  const cv = document.createElement("canvas"); cv.width = telas[0].width; cv.height = telas[0].height; const g = cv.getContext("2d"); g.drawImage(telas[0], 0, 0);
  const rec = new MediaRecorder(cv.captureStream(25), { mimeType: "video/webm", videoBitsPerSecond: 5e6 }), partes = []; rec.ondataavailable = e => e.data.size && partes.push(e.data); const fim = new Promise(ok => rec.onstop = ok); rec.start(500);
  for (let k = 0; k < telas.length; k++) {
    const letras = [ps[k].titulo, ps[k].texto, ...(ps[k].itens || [])].join(" ").length, dura = Math.min(14000, Math.max(3500, letras * 60)), t0 = performance.now(); diz(`Gravando ${k + 1} de ${telas.length}… deixe esta aba aberta.`);
    while (performance.now() - t0 < dura) { const q = Math.min(1, (performance.now() - t0) / 450); g.globalAlpha = 1; if (k && q < 1) { g.drawImage(telas[k - 1], 0, 0); g.globalAlpha = q; } g.drawImage(telas[k], 0, 0); await new Promise(r => setTimeout(r, 40)); }
  }
  rec.stop(); await fim; return new Blob(partes, { type: "video/webm" });
}

/* ---------- pacote com vários materiais ---------- */
export async function pacote(mats, tplDe, item, diz = () => {}){
  const arq = [], usados = new Set();
  for (const [n, m] of mats.entries()) {
    let dir = limpo(m.titulo, 50); while (usados.has(dir)) dir += "-2"; usados.add(dir); const av = t => diz(`${n + 1} de ${mats.length}: ${m.titulo}. ${t}`); av("");
    if (m.dados.paginas) { (await imagens(m, tplDe(m), item, "image/png", av)).forEach(a => arq.push({ nome: `${dir}/${a.nome}`, blob: a.blob })); arq.push({ nome: `${dir}/${dir}.pdf`, blob: await pdf(m, tplDe(m), item, av) }); }
    else arq.push({ nome: `${dir}/${dir}.docx`, blob: await docx(m, item) });
    arq.push({ nome: `${dir}/texto-e-descricoes.txt`, blob: new Blob(["﻿" + emTexto(m, item)]) });
  }
  arq.push({ nome: "leia-me.txt", blob: new Blob(["﻿" + [`Materiais de: ${item.titulo}`, item.link, "", ...mats.map(m => `- ${m.titulo} (${{ revisao: "em revisão", aprovado: "aprovado", publicado: "publicado", recusado: "recusado" }[m.status]}${m.dados.formato ? ", " + NOMES_FMT[m.dados.formato] : ""})`), "", "Como citar a publicação", citacao(item)].join("\r\n")]) });
  return montarZip(arq);
}
export { baixar, montarZip };
