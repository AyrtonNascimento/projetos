/* =========================================================
   Especificação das moléculas e íons (dados científicos de origem).
   O script gerar-dados.mjs transforma isto em dados/moleculas.json
   (coordenadas 3D, pares isolados, Lewis, cargas formais) e confere cada item.

   Campos:
     central, ligantes [[elemento, ordem]], E (pares isolados no central), radical (1 = elétron desemparelhado)
     exp: valores experimentais usados para distorcer o modelo 3D (ver vsepr.direcoesComAngulos)
     angulos: [rotulo, ideal do arranjo, experimental|null, fonte|null]
     dipolo: momento de dipolo em debye (null = íon ou sem dado)
     pdf: onde aparece no material de referência (Atkins & Jones, cap. 3)
   Fontes (chaves em REFERENCIAS):
     AJ   – Atkins & Jones, Princípios de Química, cap. 3 (material de referência da plataforma)
     CRC  – CRC Handbook of Chemistry and Physics (estrutura de moléculas livres; momentos de dipolo)
     NIST – NIST CCCBDB (geometrias experimentais)
     HS   – Housecroft & Sharpe, Química Inorgânica
   Valores experimentais devem ser conferidos pelo professor responsável antes de cada publicação
   (requisito científico 12). Ângulos ideais NÃO são valores medidos.
   ========================================================= */

export const REFERENCIAS = {
  AJ: "ATKINS, P.; JONES, L. Princípios de Química: questionando a vida moderna e o meio ambiente. Porto Alegre: Bookman. Cap. 3 – Forma e Estrutura das Moléculas, seções 3.1 a 3.3, p. 197–207.",
  CRC: "HAYNES, W. M. (ed.). CRC Handbook of Chemistry and Physics. Boca Raton: CRC Press. Seções: Structure of Free Molecules in the Gas Phase; Dipole Moments.",
  NIST: "NIST Computational Chemistry Comparison and Benchmark Database (CCCBDB), Release 22. Geometrias experimentais. https://cccbdb.nist.gov/",
  HS: "HOUSECROFT, C. E.; SHARPE, A. G. Química Inorgânica. 4. ed. Rio de Janeiro: LTC.",
  GH: "GILLESPIE, R. J.; HARGITTAI, I. The VSEPR Model of Molecular Geometry. Boston: Allyn and Bacon, 1991."
};

export const MOLECULAS = [
  // ---------------- lista principal do projeto ----------------
  { id: "co2", formula: "CO₂", nome: "Dióxido de carbono", carga: 0, medio: true,
    central: "C", ligantes: [["O", 2], ["O", 2]], E: 0,
    angulos: [["O–C–O", 180, 180, "AJ"]], dipolo: 0, polar: false, pdf: "p. 199–200 (estrutura 9) e p. 205 (26, 27)",
    cotidiano: "É o gás que expiramos, que dá as bolhas dos refrigerantes e que participa do efeito estufa.",
    detalhe: "As duas ligações duplas contam como duas regiões de elétrons (regra 2 do VSEPR). As ligações C=O são polares, mas os dois dipolos apontam em sentidos opostos e se anulam: a molécula é apolar." },

  { id: "h2o", formula: "H₂O", nome: "Água", carga: 0, medio: true,
    central: "O", ligantes: [["H", 1], ["H", 1]], E: 2, exp: { angulo: 104.5 },
    angulos: [["H–O–H", 109.5, 104.5, "AJ"]], dipolo: 1.85, polar: true, pdf: "p. 199 e p. 205 (28; Tabela 3.1)",
    cotidiano: "A forma angular faz a água ser polar: por isso ela dissolve o sal de cozinha e o açúcar.",
    detalhe: "Quatro regiões em arranjo tetraédrico, mas só dois átomos ligados: a forma é angular. Os dois pares isolados repelem mais que os pares ligantes e fecham o ângulo de 109,5° para 104,5°." },

  { id: "nh3", formula: "NH₃", nome: "Amônia", carga: 0, medio: true,
    central: "N", ligantes: [["H", 1], ["H", 1], ["H", 1]], E: 1, exp: { angulo: 107 },
    angulos: [["H–N–H", 109.5, 107, "AJ"]], dipolo: 1.47, polar: true, pdf: "p. 199 e p. 203 (22; Teste 3.3A)",
    cotidiano: "Presente em produtos de limpeza e na fabricação de fertilizantes nitrogenados.",
    detalhe: "Arranjo eletrônico tetraédrico com um par isolado no topo: os três H formam a base de uma pirâmide. O par isolado comprime os ângulos H–N–H para cerca de 107°." },

  { id: "ch4", formula: "CH₄", nome: "Metano", carga: 0, medio: true,
    central: "C", ligantes: [["H", 1], ["H", 1], ["H", 1], ["H", 1]], E: 0,
    angulos: [["H–C–H", 109.5, 109.5, "AJ"]], dipolo: 0, polar: false, pdf: "p. 198–200 (estrutura 1)",
    cotidiano: "Principal componente do gás natural e do biogás.",
    detalhe: "Quatro pares ligantes e nenhum par isolado: as regiões se afastam ao máximo nos vértices de um tetraedro, com ângulos de 109,5° fixados pela simetria." },

  { id: "bf3", formula: "BF₃", nome: "Trifluoreto de boro", carga: 0, medio: true,
    central: "B", ligantes: [["F", 1], ["F", 1], ["F", 1]], E: 0,
    angulos: [["F–B–F", 120, 120, "AJ"]], dipolo: 0, polar: false, pdf: "p. 199–200 (5, 6) e Exemplo 3.4",
    cotidiano: "Usado como catalisador em reações da indústria química.",
    detalhe: "O boro fica com apenas 6 elétrons (octeto incompleto). Três regiões nos vértices de um triângulo equilátero: forma trigonal plana, e os três dipolos B–F se cancelam." },

  { id: "pf5", formula: "PF₅", nome: "Pentafluoreto de fósforo", carga: 0,
    central: "P", ligantes: [["F", 1], ["F", 1], ["F", 1], ["F", 1], ["F", 1]], E: 0,
    angulos: [["F(eq)–P–F(eq)", 120, 120, "CRC"], ["F(ax)–P–F(eq)", 90, 90, "CRC"], ["F(ax)–P–F(ax)", 180, 180, "CRC"]],
    dipolo: 0, polar: false, pdf: "análogo ao PCl₅ (p. 198–200, estruturas 3 e 7)",
    cotidiano: "Reagente da indústria de fluorados.",
    detalhe: "Cinco pares ligantes (camada expandida, possível porque o P está no 3º período). Três átomos no equador (120°) e dois nos eixos (90° com o equador)." },

  { id: "sf6", formula: "SF₆", nome: "Hexafluoreto de enxofre", carga: 0,
    central: "S", ligantes: Array(6).fill(["F", 1]), E: 0,
    angulos: [["F–S–F (vizinhos)", 90, 90, "AJ"], ["F–S–F (opostos)", 180, 180, "AJ"]], dipolo: 0, polar: false,
    pdf: "p. 198–200 (estruturas 2 e 8)",
    cotidiano: "Gás isolante usado em disjuntores e subestações de energia elétrica.",
    detalhe: "Seis regiões nos vértices de um octaedro; todos os F são equivalentes e os dipolos se anulam." },

  { id: "sf4", formula: "SF₄", nome: "Tetrafluoreto de enxofre", carga: 0,
    central: "S", ligantes: Array(4).fill(["F", 1]), E: 1, exp: { axax: 173.1, eqeq: 101.6 },
    angulos: [["F(ax)–S–F(ax)", 180, 173.1, "CRC"], ["F(eq)–S–F(eq)", 120, 101.6, "CRC"]], dipolo: 0.63, polar: true,
    pdf: "p. 204–205 (Exemplo 3.3) e Teste 3.5A",
    cotidiano: "Reagente usado para introduzir flúor em moléculas orgânicas.",
    detalhe: "Cinco regiões (bipirâmide trigonal). O par isolado fica no equador, onde repele só dois pares a 90° (Fig. 3.4). Os átomos se afastam um pouco do par isolado: forma de gangorra (balanço) e molécula polar." },

  { id: "xef4", formula: "XeF₄", nome: "Tetrafluoreto de xenônio", carga: 0,
    central: "Xe", ligantes: Array(4).fill(["F", 1]), E: 2,
    angulos: [["F–Xe–F (vizinhos)", 90, 90, "HS"], ["F–Xe–F (opostos)", 180, 180, "HS"]], dipolo: 0, polar: false,
    pdf: "p. 204 (Fig. 3.6), Teste 3.4B e Fig. 3.7",
    cotidiano: "Mostrou que gases nobres também podem formar compostos.",
    detalhe: "Seis regiões (octaedro) com dois pares isolados em posições opostas, o mais longe possível um do outro: os quatro F ficam num quadrado. Os pares opostos se anulam e a molécula é apolar." },

  { id: "clf3", formula: "ClF₃", nome: "Trifluoreto de cloro", carga: 0,
    central: "Cl", ligantes: Array(3).fill(["F", 1]), E: 2, exp: { axeq: 87.5 },
    angulos: [["F(ax)–Cl–F(eq)", 90, 87.5, "CRC"]], dipolo: 0.6, polar: true, pdf: "p. 203 (Fig. 3.5) e Fig. 3.7",
    cotidiano: "Agente fluorante muito reativo, usado na indústria de semicondutores.",
    detalhe: "Cinco regiões; os dois pares isolados ocupam posições equatoriais. Os três F formam um T, levemente dobrado para longe dos pares isolados (ângulo de cerca de 87,5°)." },

  { id: "so2", formula: "SO₂", nome: "Dióxido de enxofre", carga: 0, medio: true,
    central: "S", ligantes: [["O", 1], ["O", 2]], E: 1, exp: { angulo: 119.3 }, ressonancia: true,
    angulos: [["O–S–O", 120, 119.3, "NIST"]], dipolo: 1.63, polar: true, pdf: "p. 204 (25), Teste 3.2B e Fig. 3.7",
    cotidiano: "Liberado na queima de combustíveis com enxofre, contribui para a chuva ácida; também é conservante de vinhos.",
    detalhe: "Três regiões (duas ligações e um par isolado): arranjo trigonal plano e forma angular. As duas ligações S–O são equivalentes (ressonância)." },

  { id: "so3", formula: "SO₃", nome: "Trióxido de enxofre", carga: 0, medio: true,
    central: "S", ligantes: [["O", 2], ["O", 2], ["O", 2]], E: 0, ressonancia: true,
    angulos: [["O–S–O", 120, 120, "NIST"]], dipolo: 0, polar: false, pdf: "não ilustrado no capítulo; segue a regra das ligações múltiplas (p. 200)",
    cotidiano: "Reage com a água e forma o ácido sulfúrico; participa da chuva ácida.",
    detalhe: "Três regiões sem par isolado: trigonal plana. Qualquer estrutura de Lewis escolhida (com cargas formais ou com camada expandida) dá AX₃, porque cada ligação múltipla conta como uma região.",
    obsLewis: "Mostrada a estrutura com cargas formais nulas (camada expandida do S). A estrutura com uma S=O e duas S–O (cargas formais) também leva a AX₃." },

  { id: "no2-", formula: "NO₂⁻", nome: "Íon nitrito", carga: -1, medio: true,
    central: "N", ligantes: [["O", 1], ["O", 2]], E: 1, exp: { angulo: 115 }, ressonancia: true,
    angulos: [["O–N–O", 120, 115, "HS"]], dipolo: null, polar: null, pdf: "p. 204 (24)",
    cotidiano: "O nitrito de sódio é usado como conservante em embutidos (salsicha, presunto).",
    detalhe: "Mesma fórmula VSEPR do O₃ e do SO₂ (AX₂E): arranjo trigonal plano e forma angular." },

  { id: "no3-", formula: "NO₃⁻", nome: "Íon nitrato", carga: -1, medio: true,
    central: "N", ligantes: [["O", 2], ["O", 1], ["O", 1]], E: 0, ressonancia: true,
    angulos: [["O–N–O", 120, 120, "AJ"]], dipolo: null, polar: null, pdf: "p. 201 (15, 16)",
    cotidiano: "Os nitratos estão em fertilizantes e na pólvora.",
    detalhe: "Há várias estruturas de Lewis (ressonância), mas todas têm 3 regiões no N: trigonal plana. As três ligações N–O são iguais em comprimento e os ângulos são todos de 120°." },

  { id: "i3-", formula: "I₃⁻", nome: "Íon tri-iodeto", carga: -1,
    central: "I", ligantes: [["I", 1], ["I", 1]], E: 3,
    angulos: [["I–I–I", 180, 180, "HS"]], dipolo: null, polar: null, pdf: "p. 205 (Teste 3.4A) e Fig. 3.7",
    cotidiano: "Está na solução de iodo que fica azul-escura com o amido (teste do amido).",
    detalhe: "Cinco regiões: três pares isolados ocupam as posições equatoriais e os dois átomos ficam nos eixos. Resultado: forma linear (AX₂E₃)." },

  { id: "o3", formula: "O₃", nome: "Ozônio", carga: 0, medio: true,
    central: "O", ligantes: [["O", 1], ["O", 2]], E: 1, exp: { angulo: 116.8 }, ressonancia: true,
    angulos: [["O–O–O", 120, 116.8, "CRC"]], dipolo: 0.53, polar: true, pdf: "p. 204 (23), Exemplo 3.4 e Tabela 3.1",
    cotidiano: "Forma a camada de ozônio, que filtra parte da radiação ultravioleta do Sol.",
    detalhe: "Molécula formada por um só elemento e, mesmo assim, polar: a forma é angular (AX₂E) e o átomo central tem carga diferente dos terminais." },

  { id: "co3-2", formula: "CO₃²⁻", nome: "Íon carbonato", carga: -2, medio: true,
    central: "C", ligantes: [["O", 2], ["O", 1], ["O", 1]], E: 0, ressonancia: true,
    angulos: [["O–C–O", 120, 120, "AJ"]], dipolo: null, polar: null, pdf: "p. 200 (10, 11)",
    cotidiano: "Presente no calcário, no mármore, nas conchas e em antiácidos.",
    detalhe: "Os dois pares da ligação dupla são tratados como uma unidade: 3 regiões em torno do C, forma trigonal plana." },

  { id: "c2h4", formula: "C₂H₄", nome: "Eteno (etileno)", carga: 0, medio: true, custom: "eteno",
    angulos: [["H–C–H", 120, 117.4, "CRC"], ["H–C=C", 120, 121.3, "CRC"]], dipolo: 0, polar: false,
    pdf: "p. 200 (12, 13; terceira regra do VSEPR)",
    cotidiano: "Gás que faz as frutas amadurecerem e matéria-prima do polietileno (sacolas plásticas).",
    detalhe: "Dois átomos centrais: cada C é tratado separadamente (regra 3). Cada C tem 3 regiões (duas simples e uma dupla), então o arranjo em volta de cada carbono é trigonal plano e a molécula toda é plana." },

  // ---------------- demais estruturas do material de referência ----------------
  { id: "becl2", formula: "BeCl₂", nome: "Cloreto de berílio (gás)", carga: 0, medio: true,
    central: "Be", ligantes: [["Cl", 1], ["Cl", 1]], E: 0,
    angulos: [["Cl–Be–Cl", 180, 180, "AJ"]], dipolo: 0, polar: false, pdf: "p. 199 (estrutura 4)",
    cotidiano: "Exemplo clássico de molécula linear (na fase gasosa).",
    detalhe: "Só dois pares ligantes e nenhum par isolado: os átomos de Cl ficam em lados opostos do Be (180°). O berílio fica com 4 elétrons (octeto incompleto)." },

  { id: "pcl5", formula: "PCl₅", nome: "Pentacloreto de fósforo", carga: 0,
    central: "P", ligantes: Array(5).fill(["Cl", 1]), E: 0,
    angulos: [["Cl(eq)–P–Cl(eq)", 120, 120, "AJ"], ["Cl(ax)–P–Cl(eq)", 90, 90, "AJ"], ["Cl(ax)–P–Cl(ax)", 180, 180, "AJ"]],
    dipolo: 0, polar: false, pdf: "p. 198–200 (3, 7) e Fig. 3.7",
    cotidiano: "Usado para preparar outros compostos de fósforo e cloro.",
    detalhe: "Exemplo do livro para a bipirâmide trigonal: três ângulos de ligação diferentes (120°, 90° e 180°)." },

  { id: "c2h2", formula: "C₂H₂", nome: "Etino (acetileno)", carga: 0, medio: true, custom: "etino",
    angulos: [["H–C≡C", 180, 180, "AJ"]], dipolo: 0, polar: false, pdf: "p. 201 (Exemplo 3.1, estrutura 14)",
    cotidiano: "Combustível do maçarico oxiacetilênico, usado em solda.",
    detalhe: "Cada carbono tem 2 regiões (uma ligação simples com H e a tripla com o outro C): arranjo linear em volta de cada C." },

  { id: "ch2o", formula: "CH₂O", nome: "Formaldeído (metanal)", carga: 0, medio: true,
    central: "C", ligantes: [["O", 2], ["H", 1], ["H", 1]], E: 0, exp: { angulo: 116.5 },
    angulos: [["H–C–H", 120, 116.5, "CRC"]], dipolo: 2.33, polar: true, pdf: "p. 201 (Teste 3.1B)",
    cotidiano: "Em solução aquosa é o formol, usado para conservar peças anatômicas.",
    detalhe: "Três regiões no C (a dupla C=O conta uma vez): trigonal plana. Os ligantes são diferentes (O e H), então os dipolos não se anulam: polar." },

  { id: "so3-2", formula: "SO₃²⁻", nome: "Íon sulfito", carga: -2,
    central: "S", ligantes: Array(3).fill(["O", 1]), E: 1, exp: { angulo: 106 },
    angulos: [["O–S–O", 109.5, 106, "AJ"]], dipolo: null, polar: null, pdf: "p. 201–203 (17, 18, 21)",
    cotidiano: "Sulfitos são conservantes de alimentos e bebidas.",
    detalhe: "Exemplo do livro para AX₃E: arranjo tetraédrico e forma de pirâmide trigonal. O ângulo medido (106°) é menor que 109,5° por causa do par isolado." },

  { id: "no2", formula: "NO₂", nome: "Dióxido de nitrogênio (radical)", carga: 0,
    central: "N", ligantes: [["O", 1], ["O", 2]], E: 0, radical: 1, exp: { angulo: 134.1 }, ressonancia: true,
    angulos: [["O–N–O", 120, 134.1, "CRC"]], dipolo: 0.32, polar: true, pdf: "p. 202 (19, 20)",
    cotidiano: "Gás castanho da poluição urbana, formado nos motores a combustão.",
    detalhe: "Um elétron desemparelhado também é uma região de elétrons: o arranjo é trigonal plano e a forma é angular. Como um elétron sozinho repele menos que um par, o ângulo (≈134°) fica MAIOR que 120°." },

  { id: "nf3", formula: "NF₃", nome: "Trifluoreto de nitrogênio", carga: 0,
    central: "N", ligantes: Array(3).fill(["F", 1]), E: 1, exp: { angulo: 102.2 },
    angulos: [["F–N–F", 109.5, 102.2, "CRC"]], dipolo: 0.23, polar: true, pdf: "p. 202 (Exemplo 3.2)",
    cotidiano: "Usado na limpeza de equipamentos da fabricação de chips.",
    detalhe: "Mesma fórmula VSEPR da amônia (AX₃E): pirâmide trigonal. O momento de dipolo é pequeno porque o par isolado e as ligações N–F puxam a densidade eletrônica em sentidos opostos." },

  { id: "if5", formula: "IF₅", nome: "Pentafluoreto de iodo", carga: 0,
    central: "I", ligantes: Array(5).fill(["F", 1]), E: 1, exp: { axbase: 81.9 },
    angulos: [["F(ax)–I–F(base)", 90, 81.9, "CRC"]], dipolo: 2.18, polar: true, pdf: "p. 202 (Teste 3.2A) e Fig. 3.7",
    cotidiano: "Composto inter-halogênio usado como agente fluorante.",
    detalhe: "Seis regiões (octaedro) e um par isolado: os cinco F formam uma pirâmide de base quadrada. Os F da base se inclinam para longe do par isolado (ângulo menor que 90°)." },

  { id: "clo2-", formula: "ClO₂⁻", nome: "Íon clorito", carga: -1,
    central: "Cl", ligantes: [["O", 1], ["O", 1]], E: 2,
    angulos: [["O–Cl–O", 109.5, null, null]], dipolo: null, polar: null, pdf: "p. 203 (Teste 3.3B)",
    cotidiano: "O clorito de sódio é usado no tratamento de água e no branqueamento.",
    detalhe: "AX₂E₂, como a água: arranjo tetraédrico e forma angular.",
    obsLewis: "Estrutura com octeto (cargas formais). Estruturas com camada expandida também levam a AX₂E₂." },

  { id: "if4+", formula: "IF₄⁺", nome: "Cátion tetrafluoroiodo(V)", carga: 1,
    central: "I", ligantes: Array(4).fill(["F", 1]), E: 1,
    angulos: [["F(ax)–I–F(ax)", 180, null, null], ["F(eq)–I–F(eq)", 120, null, null]], dipolo: null, polar: null,
    pdf: "p. 203 (exemplo de AX₄E)", cotidiano: "Espécie estudada em química dos halogênios.",
    detalhe: "Mesmo caso do SF₄: o par isolado fica no equador e a forma é de gangorra." },

  { id: "asf5", formula: "AsF₅", nome: "Pentafluoreto de arsênio", carga: 0,
    central: "As", ligantes: Array(5).fill(["F", 1]), E: 0,
    angulos: [["F(eq)–As–F(eq)", 120, 120, "HS"], ["F(ax)–As–F(eq)", 90, 90, "HS"]], dipolo: 0, polar: false,
    pdf: "p. 201 (Teste 3.1A)", cotidiano: "Ácido de Lewis forte usado em síntese.",
    detalhe: "AX₅: bipirâmide trigonal, como PCl₅." },

  { id: "ccl4", formula: "CCl₄", nome: "Tetracloreto de carbono (tetraclorometano)", carga: 0, medio: true,
    central: "C", ligantes: Array(4).fill(["Cl", 1]), E: 0,
    angulos: [["Cl–C–Cl", 109.5, 109.5, "CRC"]], dipolo: 0, polar: false, pdf: "p. 206 (31)",
    cotidiano: "Já foi solvente e extintor de incêndio; hoje é proibido por ser tóxico e danificar a camada de ozônio.",
    detalhe: "Quatro ligações C–Cl polares, arranjadas de forma simétrica: a soma vetorial dos dipolos é zero e a molécula é apolar." },

  { id: "chcl3", formula: "CHCl₃", nome: "Clorofórmio (triclorometano)", carga: 0, medio: true,
    central: "C", ligantes: [["H", 1], ["Cl", 1], ["Cl", 1], ["Cl", 1]], E: 0, exp: { angulo: 111.3 },
    angulos: [["Cl–C–Cl", 109.5, 111.3, "CRC"]], dipolo: 1.04, polar: true, pdf: "p. 206 (32)",
    cotidiano: "Foi usado como anestésico no século XIX; hoje é solvente de laboratório.",
    detalhe: "Também é tetraédrico, mas um dos átomos ligados é diferente (H): os dipolos não se cancelam e a molécula é polar." },

  { id: "ch3cl", formula: "CH₃Cl", nome: "Clorometano", carga: 0,
    central: "C", ligantes: [["Cl", 1], ["H", 1], ["H", 1], ["H", 1]], E: 0,
    angulos: [["H–C–Cl", 109.5, null, null]], dipolo: 1.89, polar: true, pdf: "Fig. 3.7 (AX₄ polar)",
    cotidiano: "Usado na produção de silicones.", detalhe: "Tetraédrico com um ligante diferente: polar." },

  { id: "cis-c2h2cl2", formula: "cis-C₂H₂Cl₂", nome: "cis-1,2-Dicloroeteno", carga: 0, custom: "dicloro_cis",
    angulos: [["Cl–C=C", 120, null, null]], dipolo: 1.90, polar: true, pdf: "p. 205–206 (29; Tabela 3.1)",
    cotidiano: "Solvente industrial.", detalhe: "Os dois Cl estão do mesmo lado da ligação dupla: os dipolos C–Cl não se anulam e a molécula é polar." },

  { id: "trans-c2h2cl2", formula: "trans-C₂H₂Cl₂", nome: "trans-1,2-Dicloroeteno", carga: 0, custom: "dicloro_trans",
    angulos: [["Cl–C=C", 120, null, null]], dipolo: 0, polar: false, pdf: "p. 205–206 (30; Tabela 3.1)",
    cotidiano: "Solvente industrial.", detalhe: "Mesmos átomos e ligações do isômero cis, mas os Cl estão em lados opostos: os dipolos se cancelam e a molécula é apolar. A forma define a polaridade." },

  { id: "xef2", formula: "XeF₂", nome: "Difluoreto de xenônio", carga: 0,
    central: "Xe", ligantes: [["F", 1], ["F", 1]], E: 3,
    angulos: [["F–Xe–F", 180, 180, "HS"]], dipolo: 0, polar: false, pdf: "Fig. 3.7 (AX₂E₃)",
    cotidiano: "Agente fluorante usado em laboratório.", detalhe: "Como o I₃⁻: três pares isolados no equador e forma linear, apolar." },

  { id: "n2o", formula: "N₂O", nome: "Óxido nitroso", carga: 0,
    central: "N", ligantes: [["N", 2], ["O", 2]], E: 0,
    angulos: [["N–N–O", 180, 180, "CRC"]], dipolo: 0.16, polar: true, pdf: "Fig. 3.7 (AX₂ polar)",
    cotidiano: "O \"gás hilariante\", usado como anestésico leve em odontologia.",
    detalhe: "Linear como o CO₂, mas os átomos terminais são diferentes (N e O): os dipolos não se anulam totalmente e a molécula é (pouco) polar." },

  { id: "cocl2", formula: "COCl₂", nome: "Fosgênio (dicloreto de carbonila)", carga: 0,
    central: "C", ligantes: [["O", 2], ["Cl", 1], ["Cl", 1]], E: 0, exp: { angulo: 111.8 },
    angulos: [["Cl–C–Cl", 120, 111.8, "CRC"]], dipolo: 1.17, polar: true, pdf: "Fig. 3.7 (AX₃ polar)",
    cotidiano: "Gás tóxico usado como arma na 1ª Guerra Mundial; hoje é matéria-prima de plásticos (policarbonatos).",
    detalhe: "Trigonal plano como o BF₃, mas com ligantes diferentes: polar." },

  { id: "if3", formula: "IF₃", nome: "Trifluoreto de iodo", carga: 0,
    central: "I", ligantes: Array(3).fill(["F", 1]), E: 2,
    angulos: [["F(ax)–I–F(eq)", 90, null, null]], dipolo: null, polar: true, pdf: "p. 206 (Teste 3.5B)",
    cotidiano: "Inter-halogênio instável, estudado em laboratório.", detalhe: "AX₃E₂, como o ClF₃: forma em T e molécula polar." },

  { id: "if7", formula: "IF₇", nome: "Heptafluoreto de iodo", carga: 0,
    central: "I", ligantes: Array(7).fill(["F", 1]), E: 0,
    angulos: [["F(eq)–I–F(eq)", 72, null, null], ["F(ax)–I–F(eq)", 90, null, null], ["F(ax)–I–F(ax)", 180, null, null]],
    dipolo: 0, polar: false, pdf: "a forma aparece na Fig. 3.1 (bipirâmide pentagonal); o exemplo IF₇ vem de HS",
    cotidiano: "Um dos poucos compostos com sete átomos ligados a um átomo central.",
    detalhe: "Sete regiões: cinco átomos num pentágono (72°) e dois nos eixos (90°). A estrutura real é levemente distorcida e flexível; os ângulos mostrados são os ideais.",
    fonteExtra: "HS" }
];

/* ---------------- textos das 12 geometrias (Biblioteca) ---------------- */
export const GEOMETRIAS = [
  { id: "linear", nome: "Linear", tipos: [[2, 0], [2, 3]], exemplos: ["co2", "becl2", "c2h2", "n2o", "i3-", "xef2"],
    texto: "Os átomos ligados ficam em lados opostos do átomo central (180°). Aparece com 2 regiões (AX₂) e também com 5 regiões quando três pares isolados ocupam o equador da bipirâmide (AX₂E₃)." },
  { id: "angular", nome: "Angular", tipos: [[2, 1], [2, 2]], exemplos: ["h2o", "so2", "o3", "no2-", "no2", "clo2-"],
    texto: "Dois átomos ligados e um ou dois pares isolados. Com 1 par (AX₂E) o arranjo é trigonal plano e o ângulo fica abaixo de 120°; com 2 pares (AX₂E₂) o arranjo é tetraédrico e o ângulo fica abaixo de 109,5°." },
  { id: "trigonal_plana", nome: "Trigonal plana", tipos: [[3, 0]], exemplos: ["bf3", "so3", "no3-", "co3-2", "ch2o", "cocl2"],
    texto: "Três regiões nos vértices de um triângulo equilátero, todas no mesmo plano do átomo central (120°)." },
  { id: "piramidal_trigonal", nome: "Piramidal trigonal", tipos: [[3, 1]], exemplos: ["nh3", "nf3", "so3-2"],
    texto: "Arranjo tetraédrico em que um vértice é ocupado por um par isolado: os três átomos formam a base de uma pirâmide e o ângulo fica abaixo de 109,5°." },
  { id: "tetraedrica", nome: "Tetraédrica", tipos: [[4, 0]], exemplos: ["ch4", "ccl4", "chcl3", "ch3cl"],
    texto: "Quatro regiões nos vértices de um tetraedro regular, com ângulos de 109,5° (o \"ângulo do tetraedro\")." },
  { id: "gangorra", nome: "Gangorra", tipos: [[4, 1]], exemplos: ["sf4", "if4+"],
    texto: "Bipirâmide trigonal com um par isolado no equador. O par equatorial repele só dois pares a 90° (no eixo repeliria três), por isso é a posição de menor energia." },
  { id: "em_t", nome: "Em T", tipos: [[3, 2]], exemplos: ["clf3", "if3"],
    texto: "Bipirâmide trigonal com dois pares isolados no equador. Sobram dois átomos nos eixos e um no equador: forma de T, levemente dobrada." },
  { id: "bipiramidal_trigonal", nome: "Bipiramidal trigonal", tipos: [[5, 0]], exemplos: ["pcl5", "pf5", "asf5"],
    texto: "Três átomos no equador (120° entre si) e dois nos eixos (90° com o equador e 180° entre eles). As posições axiais e equatoriais não são equivalentes." },
  { id: "quadrado_planar", nome: "Quadrado planar", tipos: [[4, 2]], exemplos: ["xef4"],
    texto: "Octaedro com dois pares isolados em posições opostas (o mais longe possível um do outro): os quatro átomos ficam num quadrado, a 90°." },
  { id: "piramidal_quadrada", nome: "Piramidal quadrada", tipos: [[5, 1]], exemplos: ["if5"],
    texto: "Octaedro com um par isolado: cinco átomos formam uma pirâmide de base quadrada. Os átomos da base se inclinam para longe do par isolado." },
  { id: "octaedrica", nome: "Octaédrica", tipos: [[6, 0]], exemplos: ["sf6"],
    texto: "Seis regiões: quatro num quadrado e duas acima e abaixo do plano. Todas as posições são equivalentes (90° e 180°)." },
  { id: "bipiramidal_pentagonal", nome: "Bipiramidal pentagonal", tipos: [[7, 0]], exemplos: ["if7"],
    texto: "Sete regiões: cinco num pentágono (72° entre vizinhos) e duas nos eixos (90° com o pentágono)." }
];
