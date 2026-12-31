/* Ludo das Ligações Químicas · geometria do Tabuleiro Atômico (sem tela: serve ao motor, aos testes e ao desenho).
   Desenho próprio do GEPTEC: um átomo. O núcleo, no centro, é a Zona Final (ZF). Cada base tem um orbital (um braço
   em forma de lóbulo) por onde passa o percurso; no eixo do orbital fica a Área de Segurança (AS) da base.
   As regras são as do jogo de papel do Prof. Ayrton Nascimento (JODEQ): 13 casas por base no percurso, 5 casas de AS,
   4 Casas de Questão por orbital. O tabuleiro pode ter 4, 5 ou 6 bases (52, 65 ou 78 casas).

   Os valores exportados com "let" mudam com usarTabuleiro(n): quem importa recebe sempre o tabuleiro em uso. */

export const TODAS = ["azul", "roxo", "vermelho", "laranja", "verde", "amarelo"];
export const ORDEM = { 4: ["azul", "roxo", "vermelho", "verde"], 5: ["azul", "roxo", "vermelho", "laranja", "verde"], 6: ["azul", "roxo", "vermelho", "laranja", "verde", "amarelo"] };
export const TAMANHOS = [4, 5, 6];
export const INFO = {
  azul:     { nome: "Azul",     cor: "#1f9fd6", clara: "#bfe9fa", escura: "#0b5f86", simbolo: "circulo",   forma: "círculo",   textura: "listras inclinadas" },
  roxo:     { nome: "Roxo",     cor: "#5b2bd9", clara: "#dcd0fb", escura: "#3a1592", simbolo: "hexagono",  forma: "hexágono",  textura: "pontos" },
  vermelho: { nome: "Vermelho", cor: "#c4161c", clara: "#f8c9cb", escura: "#7f0c10", simbolo: "quadrado",  forma: "quadrado",  textura: "quadriculado" },
  laranja:  { nome: "Laranja",  cor: "#e46a00", clara: "#ffdcbf", escura: "#8a3d00", simbolo: "losango",   forma: "losango",   textura: "listras inclinadas ao contrário" },
  verde:    { nome: "Verde",    cor: "#3f9e12", clara: "#d3f3bd", escura: "#245f08", simbolo: "triangulo", forma: "triângulo", textura: "listras deitadas" },
  amarelo:  { nome: "Amarelo",  cor: "#d9a300", clara: "#fff0b3", escura: "#6e5200", simbolo: "estrela",   forma: "estrela",   textura: "zigue-zague" }
};

export const POR_BASE = 13, TAM_AS = 5;
/* medidas em casas: raio da casa mais interna do orbital, distância da base ao centro e raio do círculo da base */
const MEDIDAS = { 4: { rin: 2, rb: 6.35, RB: 2.5, giro: 225 }, 5: { rin: 2.6, rb: 7.05, RB: 2.3, giro: 198 }, 6: { rin: 3.1, rb: 7.85, RB: 2.1, giro: 180 } };

export let NB, BASES, N, ULTIMA, ZF, PERCURSO, SAIDA, SAIDAS, AS_CASAS, CQ, TAM, GEO;

const rad = g => g * Math.PI / 180;
function montar(n){
  const { rin, rb, RB, giro } = MEDIDAS[n], bases = ORDEM[n];
  /* ângulo do eixo de cada orbital, em graus, no sentido horário da tela (0° = direita, 90° = baixo) */
  const ang = bases.map((_, j) => (giro + 360 * j / n) % 360);
  const ponto = (a, r, lado = 0) => { const u = [Math.cos(rad(a)), Math.sin(rad(a))], w = [-u[1], u[0]]; return [u[0] * r + w[0] * lado, u[1] * r + w[1] * lado]; };
  const xy = [];                                                      // o percurso em coordenadas (x, y) a partir do centro
  for (let j = 0; j < n; j++) {
    const a = ang[j], b = ang[(j + 1) % n];
    for (let i = 0; i < 6; i++) xy.push(ponto(a, rin + 5 - i, +1));   // descendo o orbital j, do lado de quem gira
    for (let i = 0; i < 6; i++) xy.push(ponto(b, rin + i, -1));        // subindo o orbital seguinte
    xy.push(ponto(b, rin + 5));                                        // a ponta do orbital seguinte: entrada da próxima base
  }
  const as = Object.fromEntries(bases.map((c, j) => [c, Array.from({ length: TAM_AS }, (_, i) => ponto(ang[j], rin + 4 - i))]));
  const bq = Object.fromEntries(bases.map((c, j) => [c, ponto(ang[j] + 180 / n, rb)]));
  /* o tamanho da tela: o que estiver mais longe do centro, com folga */
  let ext = 0;
  xy.forEach(([x, y]) => { ext = Math.max(ext, Math.abs(x) + 0.6, Math.abs(y) + 0.6); });
  ang.forEach(a => { const [x, y] = ponto(a, rin + 5.8); ext = Math.max(ext, Math.abs(x) + 0.5, Math.abs(y) + 0.5); });
  Object.values(bq).forEach(([x, y]) => { ext = Math.max(ext, Math.abs(x) + RB + 0.35, Math.abs(y) + RB + 0.35); });
  const tam = Math.ceil(ext * 2 * 2) / 2, C = tam / 2;
  const grade = ([x, y]) => [+(C + y - 0.5).toFixed(4), +(C + x - 0.5).toFixed(4)];   // [linha, coluna] como numa grade
  const cq = {};
  bases.forEach((c, j) => { const s = POR_BASE * j, p = (s - POR_BASE + POR_BASE * n) % (POR_BASE * n); [s + 1, s + 4, p + 7, p + 10].forEach(i => { cq[i] = c; }); });
  return {
    n, bases, N: POR_BASE * n, tam, C, ang, rin, rb, RB, xy, bq,
    percurso: xy.map(grade), as: Object.fromEntries(Object.entries(as).map(([c, L]) => [c, L.map(grade)])),
    saida: Object.fromEntries(bases.map((c, j) => [c, POR_BASE * j])), cq, grade, ponto
  };
}

export function usarTabuleiro(n = 4){
  if (!MEDIDAS[n]) n = 4;
  if (GEO && GEO.n === n) return GEO;
  GEO = montar(n);
  NB = n; BASES = GEO.bases; N = GEO.N; ULTIMA = N - 1; ZF = ULTIMA + TAM_AS + 1;
  PERCURSO = GEO.percurso; SAIDA = GEO.saida; SAIDAS = new Set(Object.values(SAIDA)); AS_CASAS = GEO.as; CQ = GEO.cq; TAM = GEO.tam;
  return GEO;
}
usarTabuleiro(4);

/* o dono de cada casa do percurso: o orbital onde ela fica */
export const DONO_BRACO = i => { const s = Math.floor(i / POR_BASE), o = i % POR_BASE; return BASES[(o <= 5 ? s : s + 1) % NB]; };

/* posição relativa de uma base (0 = saída … ULTIMA = entrada; depois a AS; ZF no fim) → índice absoluto do percurso, ou null fora dele */
export const absoluta = (base, rel) => rel >= 0 && rel <= ULTIMA ? (SAIDA[base] + rel) % N : null;
/* casa da grade de uma posição relativa (para desenhar) */
export function casaDe(base, rel){
  if (rel <= ULTIMA) return PERCURSO[absoluta(base, rel)];
  if (rel < ZF) return AS_CASAS[base][rel - ULTIMA - 1];
  return GEO.grade([0, 0]);
}
/* as quatro vagas da Base Química (BQ), em losango dentro do círculo da base */
export const vagaBase = (base, k) => { const [x, y] = GEO.bq[base], d = GEO.RB * 0.42, o = [[0, -d], [-d, 0], [d, 0], [0, d]][k]; return GEO.grade([x + o[0], y + o[1]]); };
/* as peças que terminaram ficam no núcleo, no setor da sua cor */
export const vagaZF = (base, k) => {
  const j = BASES.indexOf(base), r = GEO.rin * 0.48, [x, y] = GEO.ponto(GEO.ang[j], r), d = 0.2, o = [[-d, -d], [d, -d], [-d, d], [d, d]][k];
  return GEO.grade([x + o[0], y + o[1]]);
};
