/* GEPTEC Publicações · dashboard: tira números, proporções, etapas e períodos dos campos da publicação.
   Regra: só vale o que está escrito. Cada dado leva a frase de onde saiu, e uma proporção só aparece quando a soma das partes fecha.
   (Sem "lookbehind" nas expressões: celulares antigos não abririam a página.) */
const SECOES = { texto: { resultados: "Resultados", metodologia: "Metodologia", conclusoes: "Conclusões", objetivos: "Objetivos", fundamentacao: "Fundamentação" }, jogo: { tempo: "Tempo", jogadores: "Jogadores", conteudos: "Conteúdos", regras: "Regras", faixa: "Faixa etária", materiais: "Materiais" },
  experimento: { materiais: "Materiais", procedimento: "Procedimento", esperado: "Resultados esperados", explicacao: "Explicação", seguranca: "Segurança" }, plataforma: { funcionalidades: "Funcionalidades" }, pedagogico: { sugestoes: "Sugestões de uso", publico: "Público" }, entenda: { resultados: "Resultados em linguagem simples", como: "Como foi feita" } };
const ANTES = /(?:^|[\s(])(?:pp?|v|n|vol|art|cap|figs?|ed|nº|n\.º|figuras?|quadros?|tabelas?|gr[áa]ficos?|fases?|etapa|cap[íi]tulos?|linhas?|vers[ãa]o|item|se[çc][ãa]o|lei|nbr|iso)\.?\s*$/i;
const PARA = new Set("e ou que em no na nos nas com para por pelo pela pelos pelas foi foram era eram são é ser tem têm teve tiveram sendo se como até entre desde quando onde mas cujo cuja a o as os ao aos à às sob sem pode podem deve devem estão está totalizando segundo conforme".split(" "));
const UNID = /^(min|minutos?|h|horas?|s|segundos?|ml|l|g|kg|mg|cm|mm|m|km|°c)$/i;
const PREP = /^(de|do|da|dos|das|um|uma|uns|umas|sobre)$/i;

export function frases(i){
  const D = i.dados || {}, r = [], por = (t, onde) => String(t || "").split(/\n+/).forEach(l => {
    const pg = (l.match(/\(p\.\s*([\d–-]+)\)/) || [])[1] || "";
    l.replace(/\(p\.\s*[\d–-]+\)/g, "").replace(/^[“"\s]+|[”"\s.]+$/g, "").replace(/([.!?])\s+(?=[“"A-ZÀ-Ú])/g, "$1\u0001").split("\u0001").forEach(f => { f = f.trim(); if (f) r.push({ f, pg, onde }); });
  });
  for (const [g, cs] of Object.entries(SECOES)) for (const [c, rot] of Object.entries(cs)) por(D[g]?.[c], rot);
  por(i.resumo, "Resumo"); por(i.descricao, "Descrição"); return r;
}
/* números de uma frase: [{ v, txt, pct, rot, k }] */
export function numeros(f){
  const re = /(\d{1,3}(?:\.\d{3})+|\d+)(,\d+)?(?:\s+a\s+(\d+)(?![\d.,/]))?(\s*%|\s+por cento)?/g, r = []; let m;
  while ((m = re.exec(f))) {
    const ant = f[m.index - 1] || " ", dep = f[re.lastIndex] || " ", depois = f.slice(re.lastIndex), v = Number(m[1].replace(/\./g, "") + (m[2] || "").replace(",", ".")), pct = !!m[4];
    if (/[\wÀ-ú,.\/:\-–+º°]/.test(ant) || /[\wÀ-ú:\/ªº°\-]/.test(dep) || /^[.,]\d/.test(depois) || ANTES.test(f.slice(0, m.index))) continue;
    if (!pct && !m[2] && !m[1].includes(".") && v >= 1900 && v < 2100) continue;             // ano
    const ws = ((depois.match(/^\s+([^,.;:()“”"!?–\n]+)/) || [])[1] || "").trim().split(/\s+/), rot = [];
    for (const [k, w] of ws.entries()) {
      if (!w || /^\d/.test(w) || rot.length >= (pct ? 8 : 5)) break;
      if (w.toLowerCase() === "e" && !pct) { const n = ws[k + 1]; if (rot.length && n && /s$/i.test(n) && !/^\d/.test(n) && !PARA.has(n.toLowerCase()) && !PREP.test(n)) { rot.push(w); continue; } break; }
      if (!pct && (PARA.has(w.toLowerCase()) || (rot.length && /(?:em|am)$/i.test(w)))) break;   // palavra de ligação ou verbo
      rot.push(w);
      if (!pct && rot.length === 1 && UNID.test(w) && !/^de$/i.test(ws[k + 1] || "")) break;
    }
    while (rot.length && (PREP.test(rot.at(-1)) || PARA.has(rot.at(-1).toLowerCase()))) rot.pop();
    if (!rot.length || /^\W+$/.test(rot[0])) continue;
    r.push({ v, txt: m[1] + (m[2] || "") + (m[3] ? " a " + m[3] : "") + (pct ? "%" : ""), faixa: !!m[3], pct, dec: m[2] ? m[2].length - 1 : 0, rot: rot.join(" ") });
  }
  return r;
}
/* etapas e listas: "(i) …; (ii) …", "1) …" ou uma por linha */
export function etapas(t){
  t = String(t || ""); const pg = (t.match(/\(p\.\s*([\d–-]+)\)/) || [])[1] || "", l = t.split(/\n+/).map(x => x.replace(/^\s*(?:[-•*]|\d+[.)ºª]?|[a-z]\))\s*/i, "").trim()).filter(Boolean);
  for (const [achar, marca] of [[/\((i|ii|iii|iv|v|vi|vii|viii|ix|x)\)\s*/g, ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"]], [/(?:^|\s)(\d{1,2})\)\s+/g, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]]]) {
    const ms = [...t.matchAll(achar)]; if (ms.length < 3 || ms.some((m, k) => m[1] !== marca[k])) continue;
    return { pg, itens: ms.map((m, k) => t.slice(m.index + m[0].length, ms[k + 1]?.index).replace(/\(p\.[^)]*\)/g, "").replace(/[;,.”"\s]+(?:e\s*)?$/, "").replace(/\s*\n[\s\S]*$/, "").replace(/[;.,”"\s]+$/, "")).filter(Boolean) };
  }
  // uma por linha, só quando não são citações soltas
  if (l.length >= 3 && !l.some(x => /^[“"]/.test(x))) return { pg, itens: l };
  const pv = t.replace(/\.\s*$/, "").split(/;\s+/); return l.length === 1 && pv.length >= 3 && pv.every(x => x.length < 140) ? { pg, itens: pv.map(x => x.trim()) } : null;
}
const maiusc = s => s.charAt(0).toUpperCase() + s.slice(1);

export function analisar(i){
  const D = i.dados || {}, fs = frases(i), num = [], partes = [], pcts = [], vistos = new Set(), soma = new Set();
  for (const x of fs) {
    const ns = numeros(x.f), uso = new Set();
    for (let a = 0; a < ns.length; a++) for (let q = Math.min(8, ns.length - a); q >= 2; q--) {
      const p = ns.slice(a, a + q), s = p.reduce((t, n) => t + n.v, 0), pct = p.every(n => n.pct); if (p.some(n => n.faixa || n.v <= 0 || n.pct !== pct) || p.some((_, k) => uso.has(a + k))) continue;
      const tot = pct ? (Math.abs(s - 100) <= .6 ? { v: 100, rot: "do total", txt: "100%" } : null) : [ns[a - 1], ns[a + q]].find(n => n && !n.pct && !n.faixa && Math.abs(n.v - s) < 1e-6);
      const ch = p.map(n => n.v).join("+"); if (!tot || p[0].rot === p[1].rot) continue;
      p.forEach((_, k) => uso.add(a + k)); if (soma.has(ch)) continue; soma.add(ch);
      partes.push({ chave: "partes/" + ch, total: tot, itens: p, pct, ...x });
    }
    for (const n of ns) {
      const ch = n.pct || n.v > 10 ? n.txt : n.txt + n.rot.slice(0, 5).toLowerCase(); if (vistos.has(ch)) continue; vistos.add(ch);
      (n.pct && n.v <= 100 ? pcts : num).push({ ...n, chave: (n.pct ? "pct/" : "num/") + ch, f: x.f, pg: x.pg, onde: x.onde });
    }
  }
  let periodo = null;
  for (const x of fs) { const m = x.f.match(/(?:^|[^\d\/.])((?:19|20)\d{2})\s*(?:a|até|e|[-–])\s*((?:19|20)\d{2})(?![\d\/])/); if (m && +m[2] > +m[1] && +m[2] - +m[1] < 120) { periodo = { de: +m[1], ate: +m[2], ...x }; break; } }
  const passos = [], et = (g, c, t, fluxo) => { const r = etapas(D[g]?.[c]); if (r?.itens.length >= 3) passos.push({ chave: `passos/${g}-${c}`, titulo: t, fluxo, pg: r.pg, itens: r.itens.slice(0, 14).map(maiusc), mais: Math.max(0, r.itens.length - 14) }); };
  et("texto", "metodologia", "Como a pesquisa foi feita", 1); et("experimento", "procedimento", "Passo a passo do experimento", 1); et("jogo", "regras", "Como se joga", 1);
  et("jogo", "conteudos", "Conteúdos que o jogo trabalha"); et("plataforma", "funcionalidades", "O que a plataforma faz"); et("pedagogico", "objetivos", "O que se aprende"); et("texto", "objetivos", "Objetivos"); et("experimento", "materiais", "Materiais e reagentes"); et("experimento", "cotidiano", "No cotidiano"); et("pedagogico", "sugestoes", "Como usar na aula"); et("texto", "sumario", "Como o livro se organiza");
  const tempos = String(D.jogo?.tempo || "").split(/;|\n/).map(x => {
    const m = x.match(/^(.*?)(\d+)(?:\s*(?:a|até|-|–)\s*(\d+))?\s*(min|h\b|hora)/i); if (!m) return null;
    const k = /^h/i.test(m[4]) ? 60 : 1, rot = m[1].replace(/\(.*?\)/g, "").trim().replace(/[\s:,–-]*(?:\b(?:de|com|dura|em|cerca|até))*[\s:,–-]*$/i, "");
    return { rot: rot ? maiusc(rot) : "Duração", de: m[2] * k, ate: (m[3] || m[2]) * k };
  }).filter(Boolean);
  const nas = new Set(partes.flatMap(p => [p.total, ...p.itens].map(n => n.v + (p.pct ? "%" : ""))));
  const livres = num.filter(n => !/^(de|do|da|dos|das|sobre)\s/i.test(n.rot) && !(tempos.length && n.onde === "Tempo" && UNID.test(n.rot.split(" ")[0])) && !nas.has(String(n.v))), soltos = pcts.filter(n => !nas.has(n.v + "%"));
  const cita = ["conclusoes", "resultados"].map(c => fs.find(x => x.onde === SECOES.texto[c] && x.f.length > 40 && x.f.length < 320 && !/\d/.test(x.f))).find(Boolean) || null;
  return { num: livres.slice(0, 8), partes: partes.slice(0, 4), pcts: soltos.slice(0, 8), periodo, passos, cita, tempos };
}
/* publicações parecidas, da mais próxima para a mais distante */
export function parecidas(i, cat, max = 6){
  return cat.filter(x => x.id !== i.id).map(x => {
    const linhas = x.linhas.filter(l => i.linhas.includes(l)), palavras = x.palavras.filter(p => i.palavras.includes(p)), autores = x.autores.filter(a => a.vinculo !== "coletivo" && i.autores.some(b => b.id === a.id)), livro = x.pai === i.id || i.pai === x.id;
    return { x, linhas, palavras, autores, livro, peso: linhas.length + 3 * palavras.length + 4 * autores.length + (x.categoria === i.categoria ? 1 : 0) + (x.area && x.area === (i.dados?.biblio?.area ?? i.area) ? 1 : 0) + (livro ? 20 : 0) };
  }).filter(r => r.peso > 0).sort((a, b) => b.peso - a.peso).slice(0, max);
}
