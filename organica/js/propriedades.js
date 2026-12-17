/* OrganiLab 3D · propriedades deduzidas da estrutura (sem DOM). São tendências gerais, não medidas. */
import { preparar, funcoes, FUNCOES } from "./estrutura.js";

/* reações típicas de cada função, em uma frase */
export const REACOES = {
  alcool: "oxidação (a aldeído, cetona ou ácido), desidratação e esterificação", fenol: "reação com bases fortes e substituição no anel", enol: "passa a aldeído ou cetona (tautomeria)",
  eter: "pouco reativo; queima com facilidade e pode formar peróxidos ao ar", aldeido: "oxidação a ácido carboxílico e adição à carbonila", cetona: "adição à carbonila; resiste à oxidação branda",
  acido: "reação com bases, formando sais, e esterificação", ester: "hidrólise e transesterificação", amina: "reação com ácidos, formando sais de amônio", amida: "hidrólise lenta, com ácido ou base e aquecimento",
  nitrila: "hidrólise a amida e ácido; redução a amina", nitro: "redução a amina", imina: "hidrólise, que devolve a carbonila e a amina", tiol: "oxidação branda a dissulfeto; liga-se a metais pesados",
  sulfeto: "oxidação a sulfóxido e a sulfona", dissulfeto: "redução a dois tióis", sulfoxido: "oxidação a sulfona ou redução a sulfeto", sulfona: "pouco reativa", sulfonico: "ácido forte: reage com bases formando sais"
};
const FRACAS = new Set(["eter", "sulfeto", "dissulfeto", "tiol"]);

export function props(m){
  const d = m.d2 || m, G = preparar(d), fs = funcoes(d, G), ids = [...new Set(fs.map(f => f.f).filter(Boolean))];
  const doa = [], aceita = []; G.el.forEach((e, i) => { if ((e === "O" || e === "N") && G.h[i]) doa.push(i); if (e === "O" || e === "N") aceita.push(i); });
  const nC = G.el.filter(e => e === "C").length, temSH = ids.includes("tiol");
  const amAl = fs.some(f => f.f === "amina" && f.atomos.slice(1).every(c => !G.viz[c].some(v => v.ordem > 1))), zw = amAl && (ids.includes("acido") || ids.includes("sulfonico"));
  const soFracas = ids.length > 0 && ids.every(f => FRACAS.has(f));
  const polaridade = !ids.length && !aceita.length ? "apolar" : zw ? "muito polar (existe como íon dipolar)" : soFracas ? "pouco polar" : nC / Math.max(1, aceita.length) >= 5 ? "polar só na parte do grupo funcional; o restante é apolar" : "polar";
  const forcas = zw ? "atração entre cargas opostas, ligações de hidrogênio e dispersão" : doa.length ? "ligações de hidrogênio, dipolo-dipolo e dispersão" : polaridade === "apolar" ? "só dispersão (London)" : "dipolo-dipolo e dispersão (London)";
  const lh = doa.length ? `sim, entre as próprias moléculas (${doa.length} ${doa.length > 1 ? "átomos" : "átomo"} de O ou N com H)` : aceita.length ? "não entre si; só recebe a da água, pelo O ou N" : temSH ? "muito fraca (S–H)" : "não forma";
  return { ids, polaridade, forcas, lh, doa: doa.length, aceita: aceita.length, reacoes: ids.length ? ids.map(f => `${FUNCOES[f].nome.toLowerCase()}: ${REACOES[f]}`).join("; ") : "combustão; as ligações C–C e C–H simples são pouco reativas" };
}
/* estado físico a uma temperatura (°C), a 1 atm; null = sem dados */
export const estado = (pf, pe, t) => typeof pf !== "number" && typeof pe !== "number" ? null : typeof pf === "number" && t < pf ? "sólido" : typeof pe === "number" ? (t < pe ? "líquido" : "gasoso") : null;

/* Séries para os gráficos: temperatura de ebulição (°C, 1 atm) de cadeias normais com 1 a 6 carbonos e o grupo na ponta. Valores arredondados, conferidos no PubChem. */
export const SERIES = {
  alcano: { nome: "Alcanos", cor: "#6d7a83", pe: [-162, -89, -42, -1, 36, 69], ex: ["metano", "etano", "propano", "butano", "pentano", "hexano"] },
  alcool: { nome: "Álcoois", cor: "#c2312b", pe: [65, 78, 97, 118, 138, 157], ex: ["metanol", "etanol", "propan-1-ol", "butan-1-ol", "pentan-1-ol", "hexan-1-ol"] },
  aldeido: { nome: "Aldeídos", cor: "#7b4fb0", pe: [-19, 20, 48, 75, 103, 130], ex: ["metanal", "etanal", "propanal", "butanal", "pentanal", "hexanal"] },
  acido: { nome: "Ácidos", cor: "#0b9c72", pe: [101, 118, 141, 164], ex: ["ácido metanoico", "ácido etanoico", "ácido propanoico", "ácido butanoico"] },
  amina: { nome: "Aminas", cor: "#2553c4", pe: [-6, 17, 48, 78, 104, 131], ex: ["metanamina", "etanamina", "propan-1-amina", "butan-1-amina", "pentan-1-amina", "hexan-1-amina"] },
  tiol: { nome: "Tióis", cor: "#b58600", pe: [6, 35, 68, 98, 127], ex: ["metanotiol", "etanotiol", "propano-1-tiol", "butano-1-tiol", "pentano-1-tiol"] }
};
/* solubilidade dos álcoois normais em água, g por 100 mL, a 25 °C (PubChem); null = miscível em qualquer proporção */
export const SOLUB = [["metanol", null], ["etanol", null], ["propan-1-ol", null], ["butan-1-ol", 6.8], ["pentan-1-ol", 2.2], ["hexan-1-ol", 0.59], [null], ["octan-1-ol", 0.054]];
/* fusão e ebulição (°C) de estruturas fora do catálogo */
export const TEMP = { metano: [-182, -162], etano: [-183, -89], propano: [-188, -42], butano: [-138, -1], pentano: [-130, 36], hexano: [-95, 69], metilpropano: [-160, -12], metilbutano: [-160, 28], dimetilpropano: [-16, 10], benzeno: [6, 80], cicloexano: [7, 81],
  "propan-1-ol": [-126, 97], "propan-2-ol": [-89, 82], "butan-1-ol": [-90, 118], "butan-2-ol": [-115, 100], "metilpropan-1-ol": [-108, 108], "metilpropan-2-ol": [25, 82], "octan-1-ol": [-15, 195], metoximetano: [-141, -25], propanal: [-80, 48], butanona: [-87, 80], "acido-propanoico": [-21, 141], etilamina: [-81, 17], propilamina: [-83, 48], metanotiol: [-123, 6], "propano-1-tiol": [-113, 68] };
/* temperatura (°C) de uma estrutura: do catálogo ou da tabela acima; p = "pf" ou "pe"; null = sem dado */
export const tempDe = (m, p) => { const v = m[p] !== undefined ? m[p] : (TEMP[m.id] || [])[p === "pf" ? 0 : 1]; return typeof v === "number" ? v : null; };
