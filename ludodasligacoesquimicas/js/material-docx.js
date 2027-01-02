/* Ludo das Ligações Químicas · Material de Apoio em Word (.docx), feito no navegador.
   Títulos de verdade (Título 1 e 2, para o sumário do Word e o leitor de tela), tabelas, quadros sombreados,
   fórmulas em Cambria Math e as figuras e os modelos 3D como imagens PNG.
   gerarDocx(doc, { imagens: { chave: { png: Uint8Array, w, h, alt } }, quadros, jogoTexto }) → Blob. */
import { montarZip } from "../../zip.js?v=1";

const X = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/* **negrito** e _itálico_ em pedaços */
export function pedacos(s){
  const out = []; let b = false, i = false, buf = "";
  const solta = () => { if (buf) out.push({ x: buf, b, i }); buf = ""; };
  const t = String(s ?? "");
  for (let k = 0; k < t.length; k++) {
    if (t[k] === "*" && t[k + 1] === "*") { solta(); b = !b; k++; continue; }
    if (t[k] === "_" && (i ? !/\w/.test(t[k + 1] || "") : !/\w/.test(t[k - 1] || ""))) { solta(); i = !i; continue; }
    buf += t[k];
  }
  solta(); return out;
}
const run = (p, extra = "") => `<w:r><w:rPr>${p.b ? "<w:b/>" : ""}${p.i ? "<w:i/>" : ""}${extra}</w:rPr><w:t xml:space="preserve">${X(p.x)}</w:t></w:r>`;
const runs = (s, extra = "") => pedacos(s).map(p => run(p, extra)).join("");
const par = (conteudo, { est, jc, shd, borda, ind, antes, depois, manter } = {}) => `<w:p><w:pPr>${est ? `<w:pStyle w:val="${est}"/>` : ""}${manter ? "<w:keepNext/>" : ""}` +
  `${borda ? `<w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="${borda}"/></w:pBdr>` : ""}${shd ? `<w:shd w:val="clear" w:color="auto" w:fill="${shd}"/>` : ""}` +
  `${antes != null || depois != null ? `<w:spacing w:before="${antes ?? 0}" w:after="${depois ?? 120}"/>` : ""}${ind ? `<w:ind w:left="${ind[0]}" w:hanging="${ind[1]}"/>` : ""}${jc ? `<w:jc w:val="${jc}"/>` : ""}</w:pPr>${conteudo}</w:p>`;
const COR_Q = { conceito: ["EAE6FA", "5B4BC4"], limite: ["FDEBEC", "C0392B"], atencao: ["FFF4DD", "C98A00"], dialogo: ["E3F4EA", "23874A"], bncc: ["E6F0FA", "2268B0"], jogo: ["E8F6FB", "1B84A8"] };
const LARG = 9638, EMU_MAX = 6120000, ALT_MAX = 3600000;   // altura máxima de 10 cm   // A4 com margens de 2 cm: 9.638 twips ≈ 6,69 polegadas

function tabela(cab, lin){
  const n = Math.max(cab.length, ...lin.map(l => l.length)), w = Math.floor(LARG / n), B = `w:val="single" w:sz="4" w:space="0" w:color="9A9AB0"`;
  const cel = (t, topo) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${topo ? `<w:shd w:val="clear" w:color="auto" w:fill="E8E6F7"/>` : ""}</w:tcPr>${par(runs(t, topo ? "<w:b/>" : ""), { antes: 40, depois: 40 })}</w:tc>`;
  const linha = (l, topo) => `<w:tr>${topo ? `<w:trPr><w:tblHeader/></w:trPr>` : ""}${Array.from({ length: n }, (_, k) => cel(l[k] ?? "", topo)).join("")}</w:tr>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${LARG}" w:type="dxa"/><w:tblBorders><w:top ${B}/><w:left ${B}/><w:bottom ${B}/><w:right ${B}/><w:insideH ${B}/><w:insideV ${B}/></w:tblBorders>` +
    `<w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${Array.from({ length: n }, () => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>` +
    linha(cab, true) + lin.map(l => linha(l, false)).join("") + `</w:tbl>`;
}
function imagem(rid, n, img){
  let cx = Math.round(img.w * 9525), cy = Math.round(img.h * 9525);
  if (cx > EMU_MAX) { cy = Math.round(cy * EMU_MAX / cx); cx = EMU_MAX; }
  if (cy > ALT_MAX) { cx = Math.round(cx * ALT_MAX / cy); cy = ALT_MAX; }
  return par(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Imagem ${n}" descr="${X(img.alt)}"/>` +
    `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="imagem${n}.${img.ext || "png"}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`,
    { jc: "center", antes: 120, depois: 60, manter: true });
}

export async function gerarDocx(doc, { imagens = {}, quadros = {}, jogoTexto = () => "", rodape = "" } = {}){
  const midia = [], corpo = [];
  const quadro = (k, tit, x) => { const [f, c] = COR_Q[k] || COR_Q.conceito; return par(run({ x: tit, b: true }, `<w:color w:val="${c}"/>`), { shd: f, borda: c, antes: 120, depois: 0, manter: true }) +
    String(x).split("\n").map(l => par(runs(l), { shd: f, borda: c, antes: 0, depois: 0 })).join("") + par("", { antes: 0, depois: 60 }); };
  const leg = t => t ? par(runs(t, `<w:i/><w:sz w:val="20"/><w:color w:val="555566"/>`), { jc: "center", antes: 0, depois: 160 }) : "";
  const figura = (chave, legenda, semImg) => {
    const img = imagens[chave];
    if (!img) return par(run({ x: semImg, i: true }), { jc: "center", shd: "F1F2F6", antes: 120, depois: 60 }) + leg(legenda);
    midia.push(img); const n = midia.length; return imagem("rIdImg" + n, n, img) + leg(legenda);
  };
  corpo.push(par(runs(doc.titulo), { est: "Title" }));
  if (doc.sub) corpo.push(par(runs(doc.sub), { est: "Subtitle" }));
  if (doc.info) corpo.push(par(run({ x: doc.info, i: true }, `<w:sz w:val="20"/><w:color w:val="555566"/>`), { depois: 240 }));
  const secoes = doc.blocos.filter(b => b.t === "h2");
  if (secoes.length > 2) {
    corpo.push(par(run({ x: "Sumário" }), { est: "Heading1" }));
    secoes.forEach(s => corpo.push(par(runs(s.x), { ind: [360, 0], antes: 0, depois: 40 })));
  }
  for (const b of doc.blocos) {
    if (b.t === "h2") corpo.push(par(runs(b.x), { est: "Heading1", manter: true }));
    else if (b.t === "h3") corpo.push(par(runs(b.x), { est: "Heading2", manter: true }));
    else if (b.t === "p") String(b.x).split("\n").forEach(l => corpo.push(par(runs(l), { jc: "both" })));
    else if (b.t === "lista") b.x.forEach(l => corpo.push(par(run({ x: "•\t" }) + runs(l), { ind: [567, 283], antes: 0, depois: 60 })));
    else if (b.t === "formula") corpo.push(par(runs(b.x, `<w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math" w:cs="Cambria Math"/><w:sz w:val="26"/>`), { jc: "center", shd: "F4F3FB", antes: 120, depois: b.leg ? 0 : 160, manter: !!b.leg }), leg(b.leg));
    else if (b.t === "quadro") corpo.push(quadro(b.k, quadros[b.k] || "Nota", b.x));
    else if (b.t === "jogo") corpo.push(quadro("jogo", "No jogo", jogoTexto(b)));
    else if (b.t === "tabela") { corpo.push(tabela(b.cab, b.lin)); corpo.push(leg(b.leg) || par("", { antes: 0, depois: 120 })); }
    else if (b.t === "figura") corpo.push(figura("fig:" + b.id, b.leg, "[Figura disponível na plataforma]"));
    else if (b.t === "cena") corpo.push(figura("cena:" + b.id, b.leg, "[Modelo 3D disponível na plataforma, com RA e RV]"));
  }
  if (rodape) corpo.push(par(run({ x: rodape, i: true }, `<w:sz w:val="18"/><w:color w:val="555566"/>`), { antes: 360 }));

  const P = "http://schemas.openxmlformats.org/", W = `xmlns:w="${P}wordprocessingml/2006/main"`;
  const NS = `${W} xmlns:r="${P}officeDocument/2006/relationships" xmlns:wp="${P}drawingml/2006/wordprocessingDrawing" xmlns:a="${P}drawingml/2006/main" xmlns:pic="${P}drawingml/2006/picture"`;
  const est = (id, nome, rpr, ppr = "", base = "Normal") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nome}"/><w:basedOn w:val="${base}"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const estilos = `<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="23"/><w:szCs w:val="23"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault>` +
    `<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>` +
    est("Title", "Title", `<w:b/><w:color w:val="3B2F8F"/><w:sz w:val="44"/>`, `<w:spacing w:after="80"/>`) +
    est("Subtitle", "Subtitle", `<w:color w:val="555566"/><w:sz w:val="26"/>`) +
    est("Heading1", "heading 1", `<w:b/><w:color w:val="3B2F8F"/><w:sz w:val="32"/>`, `<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/>`) +
    est("Heading2", "heading 2", `<w:b/><w:color w:val="1B84A8"/><w:sz w:val="26"/>`, `<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/>`) + `</w:styles>`;
  const rels = midia.map((_, k) => `<Relationship Id="rIdImg${k + 1}" Type="${P}officeDocument/2006/relationships/image" Target="media/imagem${k + 1}.${midia[k].ext || "png"}"/>`).join("");
  const B = s => new Blob([s], { type: "application/xml" });
  const arq = [
    { nome: "[Content_Types].xml", blob: B(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${P}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`) },
    { nome: "_rels/.rels", blob: B(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${P}package/2006/relationships"><Relationship Id="rId1" Type="${P}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${P}package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`) },
    { nome: "docProps/core.xml", blob: B(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="${P}package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(doc.titulo)}</dc:title><dc:creator>GEPTEC, IFAL Campus Batalha</dc:creator><dc:language>pt-BR</dc:language></cp:coreProperties>`) },
    { nome: "word/_rels/document.xml.rels", blob: B(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${P}package/2006/relationships"><Relationship Id="rId1" Type="${P}officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels}</Relationships>`) },
    { nome: "word/styles.xml", blob: B(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` + estilos) },
    { nome: "word/document.xml", blob: B(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${corpo.join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`) },
    ...midia.map((m, k) => ({ nome: `word/media/imagem${k + 1}.${m.ext || "png"}`, blob: new Blob([m.png], { type: m.ext === "jpg" ? "image/jpeg" : "image/png" }) }))
  ];
  const z = await montarZip(arq);
  return new Blob([z], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
