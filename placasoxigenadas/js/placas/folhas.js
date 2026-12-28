/* PlacasLab 3D · folhas para imprimir: pôster 3:4, kit de placas, estruturas, grupos e tabela de respostas.
   Cada folha é um SVG em milímetros { nome, w, h, svg }. O PDF leva a imagem de cada folha a 220 dpi. */
import { PLACAS, placaPorId, miolo, mioloGrupo, GRUPOS_JOGO, texto, TINTA, COR } from "./desenho.js";
import { svg2D } from "../../../organica/js/desenho2d.js";

const folha = (nome, w, h, corpo) => ({ nome, w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${nome}"><rect width="${w}" height="${h}" fill="#fff"/>${corpo}</svg>` });
const em = (m, x, y, r) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(r / 100).toFixed(4)})">${m}</g>`;
const lotes = (L, n) => Array.from({ length: Math.ceil(L.length / n) }, (_, i) => L.slice(i * n, i * n + n));
const CREDITO = "Jogo de Placas: Funções Oxigenadas · PlacasLab 3D · GEPTEC, IFAL Campus Batalha";
const rodape = (w, h) => `<text x="${w / 2}" y="${h - 3}" text-anchor="middle" font-family="Arial,sans-serif" font-size="2.4" fill="#555">${CREDITO}</text>`;

/* kit: 48 placas (45 com conteúdo e 3 em branco), 6 por folha A4, lado de 4,7 cm */
export function kit(){
  const R = 47, L = 2 * R * Math.sin(Math.PI / 3);
  return lotes(PLACAS, 6).map((g, k) => folha(`Kit de placas, folha ${k + 1} de 8`, 210, 297, g.map((p, i) => em(miolo(p), 105 + (i % 2 ? 1 : -1) * (L / 2 + 2), 50 + Math.floor(i / 2) * 97, R)).join("") + rodape(210, 297)));
}
/* pôster vertical 3:4 com as cinco linhas pedidas; aqui a placa 10C é amarela */
const LINHAS = [["f-eter", "f-sal", "f-enol", "c-1", "c-2", "c-3"], ["c-4", "c-5", "c-6", "c-7", "c-8", "c-9"], ["c-10", "p-met", "p-et", "p-prop", "p-but", "p-pent"], ["p-hex", "p-hept", "p-oct", "i-an", "i-en", "i-in"], ["t-ol", "t-al", "t-ona", "t-oico", "t-oato", "t-oxi"]];
export function poster(){
  const R = 18.8, dx = 33.6;
  return [folha("Pôster do jogo de placas", 210, 280, texto("JOGO DE PLACAS:", 105, 9, 11.5, { larg: 190, peso: 0.18 }) + texto("FUNÇÕES OXIGENADAS", 105, 32, 15, { larg: 190, peso: 0.18 })
    + LINHAS.map((l, j) => l.map((id, i) => em(miolo(placaPorId(id), id === "c-10" ? { cor: COR.infixo } : {}), 105 + (i - 2.5) * dx, 77 + j * 44.5, R)).join("")).join(""))];
}
/* as 18 estruturas do jogo, sem o nome (é o que os grupos descobrem), 6 por folha */
export function estruturas(D){
  const L = D.moleculas.filter(m => m.est).sort((a, b) => a.est - b.est);
  return lotes(L, 6).map((g, k) => folha(`Estruturas do jogo, folha ${k + 1} de 3`, 210, 297, g.map((m, i) => {
    const x = 7 + (i % 2) * 99, y = 7 + Math.floor(i / 2) * 94, d = svg2D(m.d2, { rotulo: `Estrutura ${m.est}` }).replace(/ style="[^"]*"/, "").replace("<svg ", `<svg x="${x + 7}" y="${y + 20}" width="83" height="64" `);
    return `<rect x="${x}" y="${y}" width="97" height="91" rx="4" fill="#fff" stroke="${TINTA}" stroke-width=".8"/><rect x="${x}" y="${y}" width="97" height="15" rx="4" fill="${COR.eter}"/><rect x="${x}" y="${y + 9}" width="97" height="6" fill="${COR.eter}"/>${texto(`ESTRUTURA ${m.est}`, x + 48.5, y + 4, 7.4, { cor: "#FFFFFF" })}${d}`;
  }).join("") + rodape(210, 297)));
}
/* identificação dos grupos A a J, duas por folha */
export const grupos = () => lotes(GRUPOS_JOGO, 2).map((g, k) => folha(`Placas dos grupos, folha ${k + 1} de 5`, 210, 297, g.map((x, i) => em(mioloGrupo(x), 105, 74 + i * 146, 71)).join("") + rodape(210, 297)));
/* tabela de respostas: a mesma do arquivo TABELA do jogo (seis colunas, 18 linhas) */
export function tabela(){
  const C = [["PREFIXO", 34], ["INFIXO", 30], ["SUFIXO", 34], ["RADICAL", 42], ["NOMENCLATURA", 78], ["FUNÇÃO ORGÂNICA", 50]], x0 = 9, w = 279, y0 = 32, h = 9; let x = x0 + 11, s = "";
  s += texto("TABELA DE RESPOSTAS", 148.5, 7, 7.5) + texto("NOME:", x0, 21, 4.4, { anc: "inicio" }) + `<path d="M28 26H190M222 26H288" stroke="${TINTA}" stroke-width=".3"/>` + texto("SÉRIE:", 202, 21, 4.4, { anc: "inicio" });
  s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#E9D5E1"/>` + texto("Nº", x0 + 5.5, y0 + 2.7, 3.6);
  C.forEach(([t, l]) => { s += texto(t, x + l / 2, y0 + 2.7, 3.6, { larg: l - 3 }) + `<path d="M${x} ${y0}V${y0 + h * 18.7}" stroke="${TINTA}" stroke-width=".3"/>`; x += l; });
  for (let i = 0; i < 18; i++) { const y = y0 + h + i * h * 17.7 / 18; s += `<path d="M${x0} ${y}H${x0 + w}" stroke="${TINTA}" stroke-width=".3"/>` + texto(String(i + 1), x0 + 5.5, y + 2.7, 3.4); }
  return [folha("Tabela de respostas", 297, 210, s + `<rect x="${x0}" y="${y0}" width="${w}" height="${h * 18.7}" fill="none" stroke="${TINTA}" stroke-width=".5"/>` + rodape(297, 210))];
}

/* SVG → imagem → blob */
export async function rasterizar(f, dpi = 220, tipo = "image/jpeg"){
  const W = Math.round(f.w * dpi / 25.4), H = Math.round(f.h * dpi / 25.4), i = new Image();
  await new Promise((ok, erro) => { i.onload = ok; i.onerror = () => erro(new Error("não foi possível desenhar a folha.")); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(f.svg.replace("<svg ", `<svg width="${W}" height="${H}" `)); });
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.drawImage(i, 0, 0, W, H);
  return { blob: await new Promise(r => cv.toBlob(r, tipo, 0.93)), W, H };
}
/* PDF com uma imagem JPEG por página; a folha fica centrada em A4 (o pôster 3:4 tem 21 × 28 cm) */
export async function pdf(folhas, aviso = () => {}){
  const enc = new TextEncoder(), partes = [], pos = []; let n = 0; const pt = v => (v * 72 / 25.4).toFixed(2);
  const add = x => { const b = typeof x === "string" ? enc.encode(x) : x; partes.push(b); n += b.length; }, obj = (i, ...x) => { pos[i] = n; add(`${i} 0 obj\n`); x.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n%"); add(new Uint8Array([226, 227, 207, 211, 10])); obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, `<</Type/Pages/Count ${folhas.length}/Kids[${folhas.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")}]>>`);
  for (let i = 0; i < folhas.length; i++) {
    aviso(i + 1, folhas.length); const f = folhas[i], { blob, W, H } = await rasterizar(f), d = new Uint8Array(await blob.arrayBuffer()), p = 3 + 3 * i, [pw, ph] = f.w > f.h ? [297, 210] : [210, 297];
    const s = `q ${pt(f.w)} 0 0 ${pt(f.h)} ${pt((pw - f.w) / 2)} ${pt((ph - f.h) / 2)} cm /I Do Q`;
    obj(p, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt(pw)} ${pt(ph)}]/Resources<</XObject<</I ${p + 2} 0 R>>>>/Contents ${p + 1} 0 R>>`); obj(p + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
    obj(p + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n`, d, "\nendstream");
  }
  const xref = n, tot = 3 + 3 * folhas.length; add(`xref\n0 ${tot}\n0000000000 65535 f \n`); for (let i = 1; i < tot; i++) add(String(pos[i]).padStart(10, "0") + " 00000 n \n");
  add(`trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`); return new Blob(partes, { type: "application/pdf" });
}
