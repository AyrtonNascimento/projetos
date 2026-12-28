/* Roletas do NOX · as 84 cartas originais (pastas Perguntas e Respostas do jogo): 24 verdes, 24 vermelhas, 12 azuis e 24 roxas.
   Cada linha: [fórmula, posição do elemento perguntado, carga, resposta impressa na carta, fórmula impressa quando foi corrigida].
   A resposta que vale no jogo vem da conta (quimica.js); a impressa fica guardada para mostrar o que mudou. Sem DOM. */
import { calcular, formulaHTML, formulaFala, nomeDe, sinal } from "./quimica.js";

/* verde e vermelho trazem as mesmas 24 espécies, na mesma ordem */
const SIMPLES = [
  ["O2", 0, 0, 0], ["H2", 0, 0, 0], ["H", 0, 1, 1, "H2+"], ["O", 0, -2, -2, "O2 2-"], ["F2", 0, 0, 0], ["N", 0, -3, -3, "N2 3-"], ["Al", 0, 0, 0], ["F", 0, -1, -1, "F2 1-"],
  ["N2", 0, 0, 0], ["Al", 0, 3, 3], ["Cu", 0, 0, 0], ["Cu", 0, 2, 2], ["Fe", 0, 0, 0], ["Na", 0, 0, 0], ["S", 0, 0, 0], ["Fe", 0, 3, 3],
  ["Na", 0, 1, 1], ["S", 0, -2, -2], ["He", 0, 0, 0], ["Br", 0, -1, -1], ["Kr", 0, 0, 0], ["Mg", 0, 2, 2], ["Cs", 0, 0, 0], ["B", 0, 3, 3]
];
const AZUL = [["H2O2", 1, 0, -1], ["CO2", 0, 0, 4], ["ZnO2", 0, 0, 2], ["K2S", 0, 0, 1], ["CaO", 0, 0, 2], ["LiF", 0, 0, 1], ["CaS", 0, 0, 2], ["H2SO4", 1, 0, 6], ["NaClO", 1, 0, -1], ["H3PO4", 1, 0, 5], ["NaH", 0, 0, 1], ["HNO3", 1, 0, 5]];
const ROXO = [["NaCl", 0, 0, 1], ["MgCl2", 1, 0, -2], ["CsF", 0, 0, 1], ["K2S", 0, 0, 1], ["CaO", 0, 0, 2], ["LiF", 0, 0, 1], ["MgS", 0, 0, 2], ["SrCl2", 0, 0, 2], ["AgCl", 1, 0, 1], ["Al2S3", 0, 0, 6], ["Al2O3", 0, 0, 3], ["H2O", 0, 0, 1],
  ["H2O2", 0, 0, 1], ["CO2", 1, 0, -4], ["ZnO2", 0, 0, -2], ["H3BO3", 2, 0, -6], ["H4SiO4", 1, 0, 4], ["H2CO3", 1, 0, 4], ["CaS", 0, 0, 2], ["H2SO4", 1, 0, 6], ["NaClO", 1, 0, 1], ["H3PO4", 1, 0, 5], ["NaH", 0, 0, 1], ["HNO3", 0, 0, 1]];
export const BARALHOS = {
  verde: { nome: "Verde", tipo: "Pergunta simples", mult: 1, L: SIMPLES }, vermelho: { nome: "Vermelha", tipo: "Pergunta simples", mult: 1, L: SIMPLES },
  azul: { nome: "Azul", tipo: "Pergunta 2x", mult: 2, L: AZUL }, roxo: { nome: "Roxa", tipo: "Pergunta 3x", mult: 3, L: ROXO }
};
const partir = f => [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(m => [m[1], +m[2] || 1]);
const criar = (cor, [f, alvo, carga, impressa, fImpressa], i) => {
  const partes = partir(f), el = partes[alvo][0], C = calcular(partes, carga, [], f), certa = C.nox.get(el);
  // a mesma espécie com o mesmo elemento perguntado conta uma vez só no progresso
  return { id: `${cor}-${i + 1}`, cor, n: i + 1, chave: `${f}|${carga}|${el}`, partes, alvo, carga, el, certa, impressa, fImpressa, corrigida: certa !== impressa ? "resposta" : fImpressa ? "formula" : "", mult: BARALHOS[cor].mult, conta: partes.length > 1 && C.incognita !== el ? { ...C, passos: [...C.passos, `A pergunta é sobre o ${nomeDe(el)}: o NOX dele é ${sinal(certa)}.`] } : C };
};
export const CARTAS = Object.entries(BARALHOS).flatMap(([cor, b]) => b.L.map((x, i) => criar(cor, x, i)));
export const porId = new Map(CARTAS.map(c => [c.id, c]));
export const DISTINTAS = [...new Set(CARTAS.map(c => c.chave))];
export const chavesDe = f => [...new Set(CARTAS.filter(f).map(c => c.chave))];
export const htmlDe = c => formulaHTML(c.partes, c.carga, c.partes.length > 1 ? c.alvo : -1);
export const pergunta = c => c.partes.length > 1 ? `Qual é o NOX do ${nomeDe(c.el)} (${c.el})?` : c.carga ? `Qual é o NOX do íon?` : `Qual é o NOX?`;
export const falaDe = c => `${pergunta(c)} Fórmula: ${formulaFala(c.partes, c.carga)}.`;
/* H2+ → H₂⁺, como está impresso na carta */
export const impressaHTML = s => { const [a, b] = s.includes(" ") ? s.split(" ") : [s.replace(/[+-]$/, ""), s.slice(-1)]; return a.replace(/\d/, d => `<sub>${d}</sub>`) + `<sup>${b.replace("-", "−")}</sup>`; };
/* o que mudou em relação à carta impressa */
export const correcao = c => c.corrigida === "resposta" ? `A carta impressa traz ${sinal(c.impressa)}. ${Math.abs(c.impressa) === Math.abs(c.certa * c.partes[c.alvo][1]) && c.partes[c.alvo][1] > 1 ? "Esse é o total dos átomos juntos; o NOX é o valor de cada átomo" : "A conta pelas regras"} ${c.partes[c.alvo][1] > 1 ? "" : "dá "}${c.partes[c.alvo][1] > 1 ? `(${sinal(c.certa)})` : sinal(c.certa)}.` : c.corrigida === "formula" ? `A carta impressa mostra ${impressaHTML(c.fImpressa)}. A resposta ${sinal(c.certa)} é a do íon ${formulaHTML(c.partes, c.carga)}.` : "";

/* três dicas, da mais aberta à mais direta, sem dizer a resposta */
export function dicas(c){
  const { conta, regras, incognita } = c.conta;
  if (c.partes.length === 1) return c.carga ? ["Olhe para o canto de cima da fórmula: há uma carga.", "Este íon tem um átomo só.", "No íon de um átomo só, o NOX é igual à carga. Repita o número e o sinal."] : ["Quantos elementos diferentes há na fórmula?", "Se só há um elemento e não há carga, é uma substância simples.", "Em uma substância simples, nenhum átomo puxa elétrons do outro. Que número representa “nem ganhou, nem perdeu”?"];
  const outras = regras.filter(r => r[0] !== c.el).map(r => r[1]);
  if (incognita !== c.el) return ["Este elemento tem regra própria. Você lembra em que grupo da tabela ele está, ou com quem ele costuma se ligar?", outras[0] ? `Comece pelo outro elemento, se ajudar: ${outras[0]}` : "A soma de todos os NOX da substância neutra é zero.", c.partes[c.alvo][1] > 1 ? "Atenção: o NOX é o de cada átomo, não o total do índice." : `Teste: a soma de todos os NOX precisa dar ${sinal(c.carga)}.`];
  return [`Anote o NOX dos elementos que têm regra: ${c.partes.filter((_, i) => i !== c.alvo).map(p => p[0]).join(" e ")}.`, outras.join(" "), `Monte a conta: ${conta}. Quanto vale x?`];
}
