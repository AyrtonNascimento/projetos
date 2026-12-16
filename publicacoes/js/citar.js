/* GEPTEC Publicações · referências ABNT, APA, Vancouver, BibTeX e RIS a partir dos metadados cadastrados.
   Campo que não foi cadastrado não aparece: nada é completado por suposição. */
const PART = new Set(["da", "de", "do", "das", "dos", "e", "di", "del", "la", "van", "von"]);
const SUF = new Set(["filho", "neto", "júnior", "junior", "sobrinho", "segundo"]);
const MES = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

export function nome(a){                       // { sob, pre[] } ou { coletivo }
  const n = a.nome.trim();
  if (a.vinculo === "coletivo") return { coletivo: n };
  if (n.includes(",")) { const [s, p] = n.split(",").map(x => x.trim()); return { sob: s, pre: p.split(/\s+/).filter(Boolean) }; }
  const p = n.split(/\s+/); if (p.length === 1) return { coletivo: n };
  const k = SUF.has(p.at(-1).toLowerCase()) && p.length > 2 ? 2 : 1;
  return { sob: p.slice(-k).join(" "), pre: p.slice(0, -k) };
}
const iniciais = pre => pre.filter(x => !PART.has(x.toLowerCase())).flatMap(x => { const l = x.replace(/\./g, ""); return l.length <= 3 && l === l.toUpperCase() ? l.split("") : [l[0].toUpperCase()]; });
const ponto = s => /[.?!]$/.test(s) ? s : s + ".";
const sai = (...x) => x.filter(Boolean);

export function citar(i, url){
  const b = i.dados?.biblio || {}, A = i.autores.map(nome), ano = i.data.slice(0, 4), mes = i.data.endsWith("-01-01") ? "" : MES[+i.data.slice(5, 7) - 1], n = i.natureza;
  const tit = i.titulo + (i.subtitulo ? ": " + i.subtitulo : ""), doi = i.doi ? "https://doi.org/" + i.doi : "", link = doi || b.url || url;
  const hoje = new Date(), acesso = `${hoje.getDate()} ${MES[hoje.getMonth()]} ${hoje.getFullYear()}`, digital = ["jogo", "plataforma", "rarv"].includes(n);
  const pgs = (b.paginas || "").replace("-", "–"), casa = b.veiculo || b.instituicao;
  /* ABNT NBR 6023 */
  const abA = A.map(a => a.coletivo ? a.coletivo.toUpperCase() : `${a.sob.toUpperCase()}, ${a.pre.join(" ")}`).join("; ");
  let ab = abA ? ponto(abA) + " " : "";
  if (n === "artigo") ab += `${ponto(tit)} ${sai(b.veiculo && `**${b.veiculo}**`, b.local, b.volume && "v. " + b.volume, b.numero && "n. " + b.numero, b.paginas && "p. " + b.paginas, sai(mes, ano).join(" ")).join(", ")}.`;
  else if (n === "anais") ab += `${ponto(tit)} ${b.veiculo ? `In: ${b.veiculo.toUpperCase()}, ${ano}${b.local ? ", " + b.local : ""}. **Anais** [...].` : ano + "."}${b.paginas ? ` p. ${b.paginas}.` : ""}`;
  else if (n === "capitulo") ab += `${ponto(tit)} ${b.livro ? `In: ${b.organizadores ? b.organizadores.toUpperCase() + " (org.). " : ""}**${b.livro}**. ` : ""}${sai(sai(b.local, b.veiculo).join(": "), ano).join(", ")}.${b.paginas ? ` p. ${b.paginas}.` : ""}`;
  else if (n === "academico") ab += `**${tit}**. ${ano}. ${sai(sai(b.programa || i.categoria_nome, b.instituicao).join(" – "), b.local, ano).join(", ")}.`;
  else ab += `**${tit}**. ${b.edicao ? b.edicao + " ed. " : ""}${sai(sai(b.local, casa).join(": "), ano).join(", ")}.${digital ? ` ${i.categoria_nome}.` : ""}`;
  if (i.isbn) ab += ` ISBN ${i.isbn}.`;
  if (i.doi) ab += ` DOI: ${doi}.`;
  ab += ` Disponível em: ${link}. Acesso em: ${acesso}.`;
  /* APA 7 */
  const ap1 = a => a.coletivo || `${a.sob}, ${iniciais(a.pre).map(x => x + ".").join(" ")}`;
  const apA = A.length > 20 ? A.slice(0, 19).map(ap1).join(", ") + ", … " + ap1(A.at(-1)) : A.length > 1 ? A.slice(0, -1).map(ap1).join(", ") + ", & " + ap1(A.at(-1)) : A.map(ap1).join("");
  let ap = `${apA ? ponto(apA) + " " : ""}(${ano}). `;
  if (n === "artigo") ap += `${ponto(tit)} ${b.veiculo ? `*${b.veiculo}${b.volume ? `, ${b.volume}` : ""}*${b.numero ? `(${b.numero})` : ""}${pgs ? `, ${pgs}` : ""}. ` : ""}`;
  else if (n === "capitulo") ap += `${ponto(tit)} ${b.livro ? `Em ${b.organizadores ? b.organizadores + " (Org.), " : ""}*${b.livro}*${pgs ? ` (pp. ${pgs})` : ""}. ` : ""}${b.veiculo ? ponto(b.veiculo) + " " : ""}`;
  else ap += `*${tit}*${n === "academico" ? ` [${sai(i.categoria_nome, b.instituicao).join(", ")}]` : digital ? ` [${i.categoria_nome}]` : ""}. ${n !== "academico" && casa ? ponto(casa) + " " : ""}`;
  ap += link;
  /* Vancouver */
  const va1 = a => a.coletivo || `${a.sob} ${iniciais(a.pre).join("")}`;
  let va = A.length ? ponto(A.slice(0, 6).map(va1).join(", ") + (A.length > 6 ? ", et al" : "")) + " " : "";
  va += ponto(tit) + " ";
  if (n === "artigo" && b.veiculo) va += `${ponto(b.veiculo)} ${ano}${b.volume ? ";" + b.volume : ""}${b.numero ? `(${b.numero})` : ""}${b.paginas ? ":" + b.paginas : ""}.`;
  else if (n === "capitulo" && b.livro) va += `In: ${b.organizadores ? b.organizadores + ", organizadores. " : ""}${ponto(b.livro)} ${sai(sai(b.local, b.veiculo).join(": "), ano).join("; ")}.${b.paginas ? ` p. ${b.paginas}.` : ""}`;
  else va += `${sai(sai(b.local, casa).join(": "), ano).join("; ")}.`;
  va += i.doi ? ` doi:${i.doi}` : ` Disponível em: ${link}`;
  /* BibTeX */
  const t = { artigo: "article", livro: "book", capitulo: "incollection", anais: "inproceedings", academico: /tese/i.test(i.categoria_nome) ? "phdthesis" : "mastersthesis", relatorio: "techreport" }[n] || "misc";
  const chave = (A[0] ? (A[0].sob || A[0].coletivo).split(/\s+/)[0] : "geptec").normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase() + ano + "n" + i.id;
  const lim = s => String(s || "").replace(/[{}\\]/g, "").replace(/([%&$#_])/g, "\\$1"), [ini, ate] = (b.paginas || "").split(/[-–]/).map(x => x.trim());
  const onde = { article: ["journal", b.veiculo], inproceedings: ["booktitle", b.veiculo], incollection: ["booktitle", b.livro], phdthesis: ["school", b.instituicao], mastersthesis: ["school", b.instituicao], techreport: ["institution", b.instituicao], book: ["publisher", b.veiculo] }[t] || ["howpublished", casa];
  const cam = { author: A.map(a => a.coletivo ? `{${lim(a.coletivo)}}` : `${lim(a.sob)}, ${lim(a.pre.join(" "))}`).join(" and "), title: `{${lim(tit)}}`, year: ano, [onde[0]]: lim(onde[1]), volume: b.volume, number: b.numero, pages: ini && ate ? `${ini}--${ate}` : b.paginas, address: lim(b.local), doi: i.doi, isbn: i.isbn, issn: i.issn, url: link };
  const bib = `@${t}{${chave},\n` + Object.entries(cam).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n") + "\n}\n";
  /* RIS */
  const ty = { artigo: "JOUR", livro: "BOOK", capitulo: "CHAP", anais: "CONF", academico: "THES", relatorio: "RPRT", plataforma: "COMP", jogo: "COMP", rarv: "COMP" }[n] || "GEN";
  const ris = [["TY", ty], ...A.map(a => ["AU", a.coletivo || `${a.sob}, ${a.pre.join(" ")}`]), ["TI", tit], ["T2", n === "capitulo" ? b.livro : b.veiculo], ["PY", ano], ["DA", mes && i.data.replace(/-/g, "/")], ["VL", b.volume], ["IS", b.numero], ["SP", ini], ["EP", ate], ["CY", b.local], ["PB", n === "capitulo" ? b.veiculo : b.instituicao], ["DO", i.doi], ["SN", i.issn || i.isbn], ["UR", link], ...i.palavras.map(k => ["KW", k]), ["AB", (i.resumo || "").replace(/\s+/g, " ")], ["LA", b.idioma]]
    .filter(([, v]) => v).map(([k, v]) => `${k}  - ${v}`).join("\r\n") + "\r\nER  - \r\n";
  const um = s => s.replace(/\s+/g, " ").trim();
  return { ABNT: um(ab), APA: um(ap), Vancouver: um(va), bib, ris };
}
/* **negrito** e *itálico* das referências, já com o texto escapado */
export const marcas = s => s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
export const semMarcas = s => s.replace(/\*+/g, "");

/* ---------- importar BibTeX e RIS (devolve uma lista para a pessoa conferir) ---------- */
const ACENTO = { "`": "̀", "'": "́", "^": "̂", '"': "̈", "~": "̃", c: "̧" };
const limpa = s => s.replace(/\\([`'^"~]|c(?=[\s{]))\s*\{?\\?([a-zA-Z])\}?/g, (m, a, l) => (l + ACENTO[a]).normalize("NFC")).replace(/\\([%&$#_])/g, "$1").replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
const ordem = n => n.includes(",") ? n.split(",").map(x => x.trim()).reverse().join(" ") : n;
export function lerBib(txt){
  const r = [];
  for (const m of txt.matchAll(/@(\w+)\s*\{\s*([^,]*),/g)) {
    if (/comment|string|preamble/i.test(m[1])) continue;
    const c = {}; let p = m.index + m[0].length;
    while (p < txt.length) {
      const k = /^\s*,?\s*(\w+)\s*=\s*/.exec(txt.slice(p, p + 400)); if (!k) break; p += k[0].length;
      let v;
      if (txt[p] === "{") { let n = 0, q = p; do { if (txt[q] === "{") n++; if (txt[q] === "}") n--; q++; } while (n && q < txt.length); v = txt.slice(p + 1, q - 1); p = q; }
      else if (txt[p] === '"') { let q = txt.indexOf('"', p + 1); if (q < 0) q = txt.length; v = txt.slice(p + 1, q); p = q + 1; }
      else { v = /^[^,}\n]*/.exec(txt.slice(p))[0]; p += v.length; }
      c[k[1].toLowerCase()] = limpa(v);
    }
    const t = m[1].toLowerCase(), cap = t === "incollection" || t === "inbook";
    r.push({ natureza: { article: "artigo", book: "livro", incollection: "capitulo", inbook: "capitulo", inproceedings: "anais", conference: "anais", phdthesis: "academico", mastersthesis: "academico", techreport: "relatorio" }[t] || "artigo",
      titulo: c.title, autores: (c.author || "").split(/\s+and\s+/).filter(Boolean).map(ordem), ano: c.year, veiculo: c.journal || (cap ? "" : c.booktitle) || c.publisher || c.howpublished, livro: cap ? c.booktitle : "", volume: c.volume, numero: c.number,
      paginas: (c.pages || "").replace(/-+|–/g, "-"), local: c.address, doi: c.doi, isbn: c.isbn, issn: c.issn, url: c.url, resumo: c.abstract, palavras: (c.keywords || "").split(/[;,]/).map(x => x.trim()).filter(Boolean), instituicao: c.school || c.institution });
  }
  return r.filter(x => x.titulo);
}
export function lerRis(txt){
  return txt.split(/^ER\s+-.*$/m).map(b => {
    const c = {}; for (const m of b.matchAll(/^([A-Z][A-Z0-9])\s{1,2}-\s?(.*)$/gm)) (c[m[1]] ??= []).push(m[2].trim());
    const u = (...k) => k.map(x => c[x]?.[0]).find(Boolean) || ""; if (!u("TI", "T1")) return null;
    const t = u("TY"), sn = u("SN"), cap = t === "CHAP";
    return { natureza: { JOUR: "artigo", BOOK: "livro", CHAP: "capitulo", CONF: "anais", CPAPER: "anais", THES: "academico", RPRT: "relatorio", COMP: "plataforma" }[t] || "artigo", titulo: u("TI", "T1"), autores: (c.AU || c.A1 || []).map(ordem),
      ano: (u("PY", "Y1", "DA").match(/\d{4}/) || [""])[0], data: (u("DA").match(/^(\d{4})\/(\d{2})\/(\d{2})/) || []).slice(1).join("-"), veiculo: cap ? u("PB") : u("JO", "T2", "JF"), livro: cap ? u("T2", "BT") : "", volume: u("VL"), numero: u("IS"),
      paginas: [u("SP"), u("EP")].filter(Boolean).join("-"), local: u("CY"), doi: u("DO"), issn: t === "JOUR" ? sn : "", isbn: t !== "JOUR" ? sn : "", url: u("UR"), resumo: u("AB", "N2"), palavras: c.KW || [], instituicao: t === "THES" ? u("PB") : "" };
  }).filter(Boolean);
}
