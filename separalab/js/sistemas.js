/* SeparaLab 360° · banco de sistemas para classificação (seção 38 da especificação)
   Cada sistema é uma receita que o motor resolve; "esperado" é a referência da tabela e serve de teste automático.
   Em todos: o ar acima da amostra não faz parte do sistema (salvo quando o próprio sistema é gasoso). */
export const SISTEMAS = [
  { id: "s01", nome: "Água destilada líquida", itens: [["agua", 100]], T: 25, esperado: [1, 1] },
  { id: "s02", nome: "Água líquida e gelo", itens: [["agua", 100], ["gelo", 30]], T: 0, esperado: [1 + 1, 1], cond: "a 0 °C e 1 atm, a temperatura em que gelo e água coexistem" },
  { id: "s03", nome: "Água líquida, gelo e vapor de água", itens: [["agua", 50], ["gelo", 20], ["vapor", 0.01]], T: 0.01, P: 0.006, fechado: true, esperado: [3, 1],
    cond: "no ponto triplo da água: 0,01 °C e 0,006 atm (611 Pa), em recipiente fechado só com água. A 1 atm os três estados não ficam em equilíbrio." },
  { id: "s04", nome: "Água e sal totalmente dissolvido", itens: [["agua", 100], ["sal", 10]], T: 25, esperado: [1, 2] },
  { id: "s05", nome: "Água e açúcar totalmente dissolvido", itens: [["agua", 100], ["acucar", 20]], T: 25, esperado: [1, 2] },
  { id: "s06", nome: "Água e etanol", itens: [["agua", 100], ["etanol", 40]], T: 25, esperado: [1, 2] },
  { id: "s07", nome: "Água e óleo", itens: [["agua", 100], ["oleo", 46]], T: 25, esperado: [2, 2] },
  { id: "s08", nome: "Água e areia insolúvel", itens: [["agua", 100], ["areia", 20]], T: 25, esperado: [2, 2] },
  { id: "s09", nome: "Água, óleo e areia", itens: [["agua", 100], ["oleo", 46], ["areia", 20]], T: 25, esperado: [3, 3] },
  { id: "s10", nome: "Água, sal dissolvido e óleo", itens: [["agua", 100], ["sal", 10], ["oleo", 46]], T: 25, esperado: [2, 3] },
  { id: "s11", nome: "Água, sal dissolvido e areia", itens: [["agua", 100], ["sal", 10], ["areia", 20]], T: 25, esperado: [2, 3] },
  { id: "s12", nome: "Água, óleo, sal dissolvido e areia", itens: [["agua", 100], ["oleo", 46], ["sal", 10], ["areia", 20]], T: 25, esperado: [3, 4] },
  { id: "s13", nome: "Água e sal com excesso de sólido não dissolvido", itens: [["agua", 100], ["sal", 50]], T: 25, esperado: [2, 2], cond: "50 g de sal em 100 g de água a 25 °C: só cerca de 36 g se dissolvem" },
  { id: "s14", nome: "Água, gelo e óleo", itens: [["agua", 100], ["gelo", 30], ["oleo", 46]], T: 0, esperado: [3, 2] },
  { id: "s15", nome: "Água, gelo, óleo e areia", itens: [["agua", 100], ["gelo", 30], ["oleo", 46], ["areia", 20]], T: 0, esperado: [4, 3] },
  { id: "s16", nome: "Nitrogênio e oxigênio gasosos", itens: [["n2", 1.17], ["o2", 0.35]], T: 25, fechado: true, esperado: [1, 2], cond: "num recipiente fechado; todo gás se mistura com qualquer gás" },
  { id: "s17", nome: "Ferro e enxofre em pó, sem reação", itens: [["ferro", 10], ["enxofre", 10]], T: 25, esperado: [2, 2], cond: "à temperatura ambiente; aquecidos fortemente, reagem e formam FeS (transformação química)" },
  { id: "s18", nome: "Água, sal e açúcar totalmente dissolvidos", itens: [["agua", 100], ["sal", 5], ["acucar", 10]], T: 25, esperado: [1, 3] }
];
/* receita → configuração do motor */
export const cfgDe = s => ({ itens: s.itens.map(([mat, massa]) => ({ mat, massa })), T: s.T ?? 25, P: s.P ?? 1, fechado: !!s.fechado, gas: !!s.gas, agitado: !!s.agitado, repouso: s.repouso ?? 600 });
