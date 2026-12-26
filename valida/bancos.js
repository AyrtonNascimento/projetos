/* =========================================================
   GEPTEC Valida · bancos próprios de cada produto (só dados, sem tela)
   Quando um produto tem banco para um instrumento, montar() usa o banco no lugar do modelo.
   As questões são autorais e passam pelos juízes na Etapa 2 antes da aplicação.
   Adaptação de texto original (ex.: lista de conteúdos da tese) vem com a redação original
   e uma justificativa sugerida, que o pesquisador revisa ao criar a coleta.
   ========================================================= */
(function (raiz) {
  "use strict";
  const q = (c, t, ops, correta, tema) => ({ c, tipo: "questao", t, ops, correta, dim: tema, bloco: "Questão autoral (GEPTEC)" });

  /* Dominó Inorgânico: 12 questões sobre funções inorgânicas (Arrhenius), fórmulas, nomenclatura e cotidiano */
  const TESTE_DOMINO = [
    q("T1", "Qual destas substâncias é um ácido de Arrhenius?", ["HCl", "NaOH", "NaCl", "CaO"], 0, "Ácidos"),
    q("T2", "Em água, o hidróxido de sódio (NaOH) libera um íon característico das bases. Qual?", ["H⁺", "OH⁻", "Cl⁻", "O²⁻"], 1, "Bases"),
    q("T3", "O carbonato de cálcio (CaCO₃), presente no calcário e no mármore, é classificado como:", ["ácido", "base", "sal", "óxido"], 2, "Sais"),
    q("T4", "Qual destas substâncias é um óxido?", ["H₂SO₄", "KOH", "NaNO₃", "CO₂"], 3, "Óxidos"),
    q("T5", "Qual é o nome do H₂SO₄?", ["Ácido sulfídrico", "Ácido sulfúrico", "Ácido sulfuroso", "Hidróxido de enxofre"], 1, "Nomenclatura"),
    q("T6", "Na reação de neutralização entre HCl e NaOH, formam-se:", ["NaCl e H₂O", "NaOH e H₂", "Na₂O e HCl", "Cl₂ e NaH"], 0, "Neutralização"),
    q("T7", "Quantos elementos químicos diferentes há na fórmula H₂SO₄?", ["2", "3", "4", "7"], 1, "Leitura de fórmulas"),
    q("T8", "Os números atômicos do sódio e do cloro são Z = 11 e Z = 17. Qual é a soma dos números atômicos dos elementos do NaCl?", ["17", "28", "11", "6"], 1, "Tabela periódica"),
    q("T9", "Qual par “função — fórmula” está correto?", ["Base — NaOH", "Ácido — KOH", "Sal — CO₂", "Óxido — HCl"], 0, "Classificação"),
    q("T10", "A cal virgem (CaO), usada na construção civil e para corrigir a acidez do solo, é:", ["um ácido", "uma base", "um sal", "um óxido"], 3, "Cotidiano"),
    q("T11", "Ao se dissolver em água, o HCl se ioniza e forma:", ["H⁺ (H₃O⁺) e Cl⁻", "Na⁺ e Cl⁻", "OH⁻ e H⁺", "H₂ e Cl₂"], 0, "Ácidos"),
    q("T12", "Qual destas substâncias NÃO é um sal?", ["NaCl", "KCl", "NaNO₃", "NaOH"], 3, "Sais")
  ];
  const ORIGINAL_DIF = "Nível de compreensão nos conteúdos de Físico-Química (lista do Apêndice B da tese: soluções, termoquímica, cinética, equilíbrio, eletroquímica, radioatividade e gases)";

  raiz.GV_BANCOS = Object.assign(raiz.GV_BANCOS || {}, {
    domino: {
      preteste: TESTE_DOMINO,
      posteste: TESTE_DOMINO,
      dificuldades: [
        { c: "CONT", tipo: "matriz", t: "Nível de compreensão nos conteúdos de funções inorgânicas", ops: ["Fácil", "Médio", "Difícil", "NA"],
          linhas: ["Ácidos (Arrhenius)", "Bases (Arrhenius)", "Sais", "Óxidos", "Ionização e dissociação em água", "Reação de neutralização", "Nomenclatura dos ácidos", "Nomenclatura das bases", "Nomenclatura dos sais", "Nomenclatura dos óxidos", "Leitura de fórmulas e índices", "Tabela periódica e número atômico", "Escala de pH e indicadores"],
          original: ORIGINAL_DIF,
          justificativa: "Sugestão do portal: os conteúdos do Dominó Inorgânico (funções inorgânicas) entram no lugar da lista de Físico-Química da tese, como a nota do instrumento orienta. Revise antes de aplicar." },
        { c: "CONTo", tipo: "texto", t: "Outros conteúdos difíceis", ajuda: "curta" }
      ]
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
