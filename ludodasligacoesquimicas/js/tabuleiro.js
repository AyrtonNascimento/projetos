/* Ludo das Ligações Químicas · geometria do tabuleiro (sem tela: serve ao motor, aos testes e ao desenho).
   Grade de 15 × 15, igual ao tabuleiro de papel do Prof. Ayrton Nascimento (JODEQ).
   Percurso de 52 casas no sentido horário. A casa colorida na ponta de cada braço é a entrada da base;
   dali a peça entra nas 5 casas da sua Área de Segurança (AS) e chega à Zona Final (ZF), no centro. */

export const BASES = ["azul", "roxo", "vermelho", "verde"];          // ordem das jogadas (sentido horário)
export const INFO = {
  azul:     { nome: "Azul",     cor: "#1f9fd6", clara: "#bfe9fa", escura: "#0b5f86", simbolo: "circulo",  forma: "círculo",  textura: "listras inclinadas" },
  roxo:     { nome: "Roxo",     cor: "#5b2bd9", clara: "#dcd0fb", escura: "#3a1592", simbolo: "hexagono", forma: "hexágono", textura: "pontos" },
  vermelho: { nome: "Vermelho", cor: "#c4161c", clara: "#f8c9cb", escura: "#7f0c10", simbolo: "quadrado", forma: "quadrado", textura: "quadriculado" },
  verde:    { nome: "Verde",    cor: "#3f9e12", clara: "#d3f3bd", escura: "#245f08", simbolo: "triangulo", forma: "triângulo", textura: "listras deitadas" }
};

/* as 52 casas do percurso, a partir da saída azul: [linha, coluna] */
const seg = (l0, c0, dl, dc, n) => Array.from({ length: n }, (_, i) => [l0 + dl * i, c0 + dc * i]);
export const PERCURSO = [
  ...seg(6, 0, 0, 1, 6), ...seg(5, 6, -1, 0, 6), [0, 7],            // braço esquerdo (cima) e braço de cima (esquerda), entrada roxa
  ...seg(0, 8, 1, 0, 6), ...seg(6, 9, 0, 1, 6), [7, 14],            // braço de cima (direita) e braço direito (cima), entrada vermelha
  ...seg(8, 14, 0, -1, 6), ...seg(9, 8, 1, 0, 6), [14, 7],          // braço direito (baixo) e braço de baixo (direita), entrada verde
  ...seg(14, 6, -1, 0, 6), ...seg(8, 5, 0, -1, 6), [7, 0]           // braço de baixo (esquerda) e braço esquerdo (baixo), entrada azul
];
export const N = PERCURSO.length;                                   // 52
export const SAIDA = { azul: 0, roxo: 13, vermelho: 26, verde: 39 }; // casas com coroa (pontos de partida)
export const AS_CASAS = {
  azul: seg(7, 1, 0, 1, 5), roxo: seg(1, 7, 1, 0, 5), vermelho: seg(7, 13, 0, -1, 5), verde: seg(13, 7, -1, 0, 5)
};
export const ULTIMA = N - 1;                                        // 51: a entrada da própria base (posição relativa)
export const TAM_AS = 5, ZF = ULTIMA + TAM_AS + 1;                  // 57: a Zona Final
/* Casas de Questão: 4 em cada braço. Quem lê a carta é o Rei da Base dono do braço. */
export const CQ = { 1: "azul", 4: "azul", 46: "azul", 49: "azul", 7: "roxo", 10: "roxo", 15: "roxo", 18: "roxo", 21: "vermelho", 24: "vermelho", 27: "vermelho", 30: "vermelho", 33: "verde", 36: "verde", 41: "verde", 44: "verde" };
export const DONO_BRACO = i => i < 13 ? (i <= 5 || i >= 45 ? "azul" : "roxo") : i < 26 ? (i <= 18 ? "roxo" : "vermelho") : i < 39 ? (i <= 31 ? "vermelho" : "verde") : (i <= 44 ? "verde" : "azul");
export const SAIDAS = new Set(Object.values(SAIDA));

/* posição relativa de uma base (0 = saída … 51 = entrada; 52–56 = AS; 57 = ZF) → índice absoluto do percurso, ou null fora dele */
export const absoluta = (base, rel) => rel >= 0 && rel <= ULTIMA ? (SAIDA[base] + rel) % N : null;
/* casa da grade de uma posição relativa (para desenhar) */
export function casaDe(base, rel){
  if (rel <= ULTIMA) return PERCURSO[absoluta(base, rel)];
  if (rel < ZF) return AS_CASAS[base][rel - ULTIMA - 1];
  return [7, 7];
}
/* as quatro vagas da Base Química (BQ) de cada cor, nos braços da cruz desenhada no quadrante */
const QUAD = { azul: [0, 0], roxo: [0, 9], vermelho: [9, 9], verde: [9, 0] };
export const vagaBase = (base, k) => { const [l, c] = QUAD[base], d = [[1.25, 2.5], [2.5, 1.25], [2.5, 3.75], [3.75, 2.5]][k]; return [l + d[0], c + d[1]]; };
/* onde ficam as peças que terminaram: no triângulo da sua cor, no centro (ZIQ) */
export const vagaZF = (base, k) => { const o = { azul: [7, 6.35], roxo: [6.35, 7], vermelho: [7, 7.65], verde: [7.65, 7] }[base], d = [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]][k]; return [o[0] + d[0] * (base === "azul" || base === "vermelho" ? 1 : 1), o[1] + d[1]]; };
