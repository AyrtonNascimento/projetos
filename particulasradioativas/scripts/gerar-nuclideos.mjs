/* RadioLab 3D · gera dados/nuclideos.json a partir da fonte dados/fontes/iaea-livechart-20261231.csv.
   Uso: node scripts/gerar-nuclideos.mjs
   A fonte é a API do IAEA LiveChart of Nuclides (nds.iaea.org/relnsd/v1), que serve os dados avaliados do ENSDF,
   consultada em 31/12/2026: meia-vida, incerteza, modos de decaimento e porcentagens de cada ramificação.
   Nada é inventado aqui: o script só traduz os códigos, calcula o produto de cada modo pela lei da emissão
   e marca de que série cada nuclídeo faz parte (os que se alcançam a partir do início da série). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { simbolo, nomeElemento } from "../js/elementos.js";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FONTE = "dados/fontes/iaea-livechart-20261231.csv";
const linhas = fs.readFileSync(path.join(RAIZ, FONTE), "utf8").trim().split(/\r?\n/);
const cab = linhas.shift().split(",");
const reg = linhas.map(l => { const v = l.split(","); return Object.fromEntries(cab.map((c, i) => [c, v[i] ?? ""])); });

const UNIDADE = { Y: "a", d: "d", h: "h", m: "min", s: "s", ms: "ms", us: "µs", ns: "ns" };
/* modos que levam a outro nuclídeo; os demais (fissão espontânea, emissão de aglomerados, β⁻ com nêutron) ficam em "outros" */
const MODO = { A: ["alfa", -4, -2, "α"], "B-": ["betaMenos", 0, 1, "β⁻"], "EC+B+": ["captura", 0, -1, "CE/β⁺"], IT: ["ti", 0, 0, "TI"] };
const OUTROS = { SF: "fissão espontânea", "B-N": "β⁻ seguido de emissão de nêutron", "14C": "emissão de carbono-14", "24NE": "emissão de neônio-24", "28MG": "emissão de magnésio-28" };

const base = reg.map(r => {
  const Z = +r.z, N = +r.n, A = Z + N, isomero = r.estado === "isômero", estavel = r.half_life === "STABLE";
  const modos = [], outros = [];
  for (const k of [1, 2, 3]) {
    const t = r[`decay_${k}`], pct = r[`decay_${k}_%`]; if (!t) continue;
    if (MODO[t]) modos.push({ tipo: MODO[t][0], rotulo: MODO[t][3], pct: +pct, dA: MODO[t][1], dZ: MODO[t][2], ...(t === "EC+B+" ? { nota: "a fonte soma captura eletrônica e emissão β⁺" } : {}) });
    else outros.push({ tipo: t, nome: OUTROS[t] || t, pct: +pct });
  }
  return {
    id: r.id, nome: `${nomeElemento(Z)}-${A}${isomero ? "m" : ""}`, simbolo: simbolo(Z), A, Z, N,
    estado: isomero ? `isômero (${r.energia_kev.replace(".", ",")} keV)` : "fundamental", energiaKeV: +r.energia_kev,
    estavel, meiaVida: estavel ? null : { valor: r.half_life, operador: r.operator_hl || "", incerteza: r.unc_hl || "", unidade: UNIDADE[r.unit_hl] || r.unit_hl, segundos: +r.half_life_sec },
    modos, outros, abundancia: r.abundance ? +r.abundance : null, niveis: isomero ? [{ energiaKeV: +r.energia_kev, nota: "estado isomérico" }] : [],
    fonte: { nome: "IAEA LiveChart of Nuclides (dados avaliados do ENSDF)", url: `https://www-nds.iaea.org/relnsd/vcharthtml/VChartHTML.html#${r.id.replace("-", "").replace("m", "")}`, api: "https://nds.iaea.org/relnsd/v1/data?fields=" + (isomero ? "levels" : "ground_states") + "&nuclides=" + A + r.symbol.toLowerCase(), corteEnsdf: r.ensdf_corte, autoresEnsdf: r.ensdf_autores, consultadoEm: "2026-12-31" },
    revisao: { status: "a revisar", nota: "Valores copiados da fonte; aguardam a conferência da revisão científica." }
  };
});
const por = new Map(base.map(n => [n.id, n]));
const achar = (A, Z) => base.find(n => n.A === A && n.Z === Z && n.estado === "fundamental") || null;

/* o produto de cada modo pela lei da emissão. Exceções documentadas:
   - o β⁻ do Th-234 alimenta quase todo o isômero Pa-234m (ENSDF), que é o elo da série do U-238;
   - a TI do Pa-234m leva ao estado fundamental do Pa-234. */
for (const n of base) for (const m of n.modos) {
  let alvo = m.tipo === "ti" ? achar(n.A, n.Z) : achar(n.A + m.dA, n.Z + m.dZ);
  if (n.id === "th-234" && m.tipo === "betaMenos") { alvo = por.get("pa-234m"); m.nota = "alimenta principalmente o isômero Pa-234m (ENSDF)"; }
  m.produto = alvo ? alvo.id : null;
  m.produtoNotacao = `${n.A + m.dA}${simbolo(n.Z + m.dZ)}`;
  delete m.dA; delete m.dZ;
}

export const SERIES = [
  { id: "u238", nome: "Série do urânio-238", familia: "4n + 2", inicio: "u-238", fim: "pb-206", natural: true, texto: "Também chamada série do urânio (ou do rádio). Termina no chumbo-206, estável." },
  { id: "u235", nome: "Série do urânio-235", familia: "4n + 3", inicio: "u-235", fim: "pb-207", natural: true, texto: "Também chamada série do actínio. Termina no chumbo-207, estável." },
  { id: "th232", nome: "Série do tório-232", familia: "4n", inicio: "th-232", fim: "pb-208", natural: true, texto: "Termina no chumbo-208, estável." },
  { id: "np237", nome: "Série do neptúnio-237", familia: "4n + 1", inicio: "np-237", fim: "bi-209", fimEstendido: "tl-205", natural: false, texto: "Os nuclídeos desta série têm meias-vidas curtas perto da idade da Terra, por isso ela não se encontra mais na natureza. Termina no bismuto-209, de meia-vida tão longa (2,01 × 10¹⁹ anos) que na prática é estável; o caminho estendido segue até o tálio-205." }
];
for (const n of base) n.series = [];
for (const s of SERIES) {
  const vistos = new Set(), fila = [s.inicio];
  while (fila.length) { const id = fila.shift(); if (vistos.has(id)) continue; vistos.add(id); for (const m of por.get(id).modos) if (m.produto) fila.push(m.produto); }
  for (const id of vistos) por.get(id).series.push(s.id);
  s.membros = [...vistos];
}
for (const n of base) n.grupo = n.series.length ? "serie" : "complementar";
/* família de massa: A mod 4 diz a que série um nuclídeo pertenceria (α muda A de 4 em 4; β não muda A) */
for (const n of base) n.familia = ["4n", "4n + 1", "4n + 2", "4n + 3"][n.A % 4];

base.sort((a, b) => (a.grupo === b.grupo ? 0 : a.grupo === "serie" ? -1 : 1) || b.Z - a.Z || b.A - a.A || a.id.localeCompare(b.id));
const saida = { versao: 1, geradoEm: "2026-12-31", fonte: { nome: "IAEA Nuclear Data Section, LiveChart of Nuclides (API relnsd v1), com dados avaliados do ENSDF", url: "https://www-nds.iaea.org/relnsd/vcharthtml/VChartHTML.html", arquivo: FONTE, consultadoEm: "2026-12-31", reuso: "Os termos de uso do IAEA (iaea.org/about/terms-of-use, conferidos em 31/12/2026) permitem copiar e adaptar os dados para estudo, pesquisa e ensino, com o IAEA citado como fonte e sem sugerir que o IAEA endossa este produto. O RadioLab cita a fonte em cada ficha e não é endossado pelo IAEA." }, series: SERIES, nuclideos: base };
fs.writeFileSync(path.join(RAIZ, "dados/nuclideos.json"), JSON.stringify(saida, null, 1) + "\n");
console.log(`${base.length} nuclídeos (${base.filter(n => n.grupo === "serie").length} nas séries, ${base.filter(n => n.grupo !== "serie").length} complementares).`);
for (const s of SERIES) console.log(`${s.nome}: ${s.membros.length} nuclídeos`);
const soltos = base.flatMap(n => n.modos.filter(m => !m.produto).map(m => `${n.id} ${m.tipo} → ${m.produtoNotacao} (${m.pct} %)`));
console.log("produtos fora da base:", soltos.join("; "));
