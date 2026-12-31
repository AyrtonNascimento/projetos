/* RadioLab 3D · o baralho digital (V2.0). Sem DOM: serve à galeria, ao jogo e aos testes.
   As 80 cartas do jogo físico "Partículas Radioativas" (Ayrton Matheus da Silva Nascimento, 2025), na ordem das pranchas:
   P1, P2 e P3 têm 20 cartas cada (a P3 tem 8 de núcleo e 12 de emissão) e a prancha geral tem 20 de emissão.
   As cores foram medidas nas imagens das pranchas originais. Cada carta guarda o que estava impresso (para o registro
   histórico) e o nuclídeo digital a que ela corresponde, já com as correções C1 a C8 aplicadas. */
import { caminhos } from "./motor.js";

/* cartas de emissão: as cores da moldura original e um padrão próprio, para nada depender só da cor */
export const EMISSOES = {
  alfa: { tipo: "alfa", simbolo: "α", nome: "Partícula alfa", A: 4, Z: 2, carga: "+2", dA: -4, dZ: -2, cor: "#EC3237", padrao: "listras",
    explica: "Um núcleo de hélio-4 (2 prótons e 2 nêutrons) sai do núcleo. O número de massa cai 4 e o número atômico cai 2: o elemento muda.",
    exemplo: ["u-238", "th-234"] },
  betaMenos: { tipo: "betaMenos", simbolo: "β⁻", nome: "Partícula beta menos", A: 0, Z: -1, carga: "−1", dA: 0, dZ: +1, cor: "#00AFF0", padrao: "pontos",
    explica: "Um nêutron vira próton. O elétron (β⁻) e um antineutrino são criados nesse momento e saem: o elétron não estava guardado no núcleo. A fica igual e Z sobe 1.",
    exemplo: ["th-234", "pa-234m"] },
  gama: { tipo: "gama", simbolo: "γ", nome: "Radiação gama", A: 0, Z: 0, carga: "0", dA: 0, dZ: 0, cor: "#FFF112", padrao: "ondas",
    explica: "Energia que o núcleo excitado libera como onda eletromagnética. Não muda A nem Z: o elemento continua o mesmo. Por isso a gama nunca se descobre só pela conta de A e Z.",
    exemplo: ["pa-234m", "pa-234"] }
};
export const ROT = { alfa: "α", betaMenos: "β⁻", gama: "γ", ti: "γ (TI)", captura: "CE", betaMais: "β⁺" };

/* [código, nuclídeo digital, cor medida, impresso {s, A, Z} quando difere do digital, correções] */
const P = (cod, id, cor, impresso = null, corr = []) => ({ cod, tipo: "nuclideo", id, cor, impresso, corr });
const E = (cod, em) => ({ cod, tipo: "emissao", em, cor: EMISSOES[em].cor });
const PRETO = "#363435";
export const ORIGINAIS = [
  /* P1: série do urânio-238 (14 núcleos, 2 Pb-206 pretos) e o começo da série do tório */
  P("P1-01", "u-238", "#3E4095"), P("P1-02", "th-234", "#5BC6D0"), P("P1-03", "pa-234m", "#A9518B", { s: "Pa", A: 234, Z: 91 }, ["C8"]), P("P1-04", "u-234", "#F58634"),
  P("P1-05", "th-230", "#00A85A"), P("P1-06", "ra-226", "#D2E28A"), P("P1-07", "rn-222", "#51A8B1"), P("P1-08", "po-218", "#B79D00"),
  P("P1-09", "pb-214", "#A36081"), P("P1-10", "bi-214", "#5A4B14"), P("P1-11", "po-214", "#CE8F64"), P("P1-12", "pb-210", "#EE2F5A"),
  P("P1-13", "bi-210", "#7A75B5"), P("P1-14", "po-210", "#CB7371"), P("P1-15", "pb-206", PRETO), P("P1-16", "pb-206", PRETO),
  P("P1-17", "th-232", "#EC3237"), P("P1-18", "ra-228", "#8C9B7A"), P("P1-19", "ac-228", "#00AFF0"), P("P1-20", "th-228", "#F6874F"),
  /* P2: série do urânio-235, com o trecho Fr-223 … Po-211 repetido (as duas cartas pretas viram Pb-207, C3) */
  P("P2-01", "u-235", "#3E4095"), P("P2-02", "th-231", "#5BC6D0"), P("P2-03", "pa-231", "#A9518B"), P("P2-04", "ac-227", "#F58634"),
  P("P2-05", "th-227", "#00A85A"), P("P2-06", "ra-223", "#D2E28A"), P("P2-07", "rn-219", "#51A8B1"), P("P2-08", "po-215", "#B79D00"),
  P("P2-09", "pb-211", "#A36081"), P("P2-10", "bi-211", "#5A4B14"), P("P2-11", "po-211", "#CE8F64"), P("P2-12", "pb-207", PRETO, { s: "Po", A: 211, Z: 84 }, ["C3"]),
  P("P2-13", "fr-223", "#00A85A"), P("P2-14", "ra-223", "#D2E28A"), P("P2-15", "rn-219", "#51A8B1"), P("P2-16", "po-215", "#B79D00"),
  P("P2-17", "pb-211", "#A36081"), P("P2-18", "bi-211", "#5A4B14"), P("P2-19", "po-211", "#CE8F64"), P("P2-20", "pb-207", PRETO, { s: "Po", A: 211, Z: 84 }, ["C3"]),
  /* P3: fim da série do tório (Pb-212 com Z = 84, C1; a carta preta vira Pb-208, C2), mais Rn-219 e Po-215, e 12 emissões */
  P("P3-01", "ra-224", "#3E4095"), P("P3-02", "rn-220", "#CD9296"), P("P3-03", "po-216", "#A9518B"), P("P3-04", "bi-212", "#F58634"),
  P("P3-05", "pb-212", "#00A85A", { s: "Pb", A: 212, Z: 84 }, ["C1"]), P("P3-06", "pb-208", PRETO, { s: "Pb", A: 212, Z: 84 }, ["C1", "C2"]),
  P("P3-07", "rn-219", "#51A8B1"), P("P3-08", "po-215", "#B79D00"),
  E("P3-09", "gama"), E("P3-10", "gama"), E("P3-11", "gama"), E("P3-12", "gama"),
  E("P3-13", "alfa"), E("P3-14", "alfa"), E("P3-15", "alfa"), E("P3-16", "alfa"),
  E("P3-17", "betaMenos"), E("P3-18", "betaMenos"), E("P3-19", "betaMenos"), E("P3-20", "betaMenos"),
  /* prancha geral: só emissões */
  ...["alfa", "betaMenos", "gama", "alfa", "betaMenos"].flatMap((em, l) => [1, 2, 3, 4].map(c => E(`G-${String(l * 4 + c).padStart(2, "0")}`, em)))
];
export const PRANCHAS = [
  { id: "P1", nome: "Prancha 1", sobre: "Série do urânio-238 e começo da série do tório-232" },
  { id: "P2", nome: "Prancha 2", sobre: "Série do urânio-235" },
  { id: "P3", nome: "Prancha 3", sobre: "Fim da série do tório-232 e 12 cartas de emissão" },
  { id: "G", nome: "Prancha geral", sobre: "20 cartas de emissão" },
  { id: "C", nome: "Complementares (digitais)", sobre: "Núcleos que faltavam nas séries (C4) e a série do neptúnio-237 (C5)" }
];
/* C8 aprovada em 31/12/2026; o texto oficial fica em sobre.js (CORRECOES) */
export const C8 = ["C8", "A carta Pa-234 de P1 ocupa o lugar do protactínio da série do U-238.", "Na série, o Th-234 decai (β⁻) quase sempre para o estado metaestável Pa-234m, que dá o U-234. A carta digital é a do Pa-234m; o Pa-234 (estado fundamental) aparece como ramificação (0,16 %, por TI)."];
export const COR_COMPLEMENTAR = "#4B5563";

/* o caminho mais provável de cada série (o "esqueleto" que o jogo usa) */
export function cadeia(D, sid){
  const s = D.series.find(x => x.id === sid); if (!s) return null;
  const c = caminhos(D.nuclideos, s.inicio, s.fim)[0];
  return c ? { serie: s, ids: c.ids, passos: c.passos, prob: c.prob } : null;
}

/* baralho completo: as 80 originais + complementares, um para cada membro de série sem carta física.
   "ramo: true" marca os que ficam fora do caminho mais provável (ramificações), usados no nível Especialista */
export function baralho(D){
  const temCarta = new Set(ORIGINAIS.filter(c => c.tipo === "nuclideo").map(c => c.id)), extra = [];
  for (const s of D.series) {
    const principal = new Set((cadeia(D, s.id) || { ids: [] }).ids);
    if (s.id === "np237") (caminhos(D.nuclideos, "np-237", "tl-205")[0] || { ids: [] }).ids.forEach(id => principal.add(id));
    s.membros.forEach(id => { if (!temCarta.has(id) && !extra.some(e => e.id === id)) extra.push({ cod: `C-${String(extra.length + 1).padStart(2, "0")}`, tipo: "nuclideo", id, cor: COR_COMPLEMENTAR, impresso: null, corr: [s.id === "np237" ? "C5" : "C4"], complementar: true, ramo: !principal.has(id) }); });
  }
  return [...ORIGINAIS, ...extra];
}

/* a série de uma carta de núcleo (a primeira da base) */
export const serieDe = (D, id) => { const n = D.porId.get(id); return n && n.series && n.series[0] ? D.series.find(s => s.id === n.series[0]) : null; };

/* texto branco ou escuro sobre a cor da carta (contraste) */
export function tintaSobre(hex){
  const v = hex.replace("#", ""), [r, g, b] = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.066 ? "#ffffff" : "#16212c";
}
