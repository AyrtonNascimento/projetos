/* =========================================================
   Dominó Inorgânico Digital · dados científicos
   Baseado no Capítulo 04 de "Elaboração de Jogos Didáticos no Ensino de Química: Desafios e Perspectivas"
   (Nascimento & Viana, DOI 10.31692/978-85-85074-05-0.51-59).
   As 28 peças são as dos Apêndices A, B e C. Em cada peça, a função escrita numa ponta
   NÃO é a função da fórmula da outra ponta: essa é a mecânica do jogo.
   ========================================================= */

export const FUNCOES = {
  acido: { nome: "Ácido",  plural: "Ácidos", simbolo: "▲", marca: "H⁺",  cor: "#c62828", padrao: "listras" },
  base:  { nome: "Base",   plural: "Bases",  simbolo: "●", marca: "OH⁻", cor: "#1d4ed8", padrao: "bolinhas" },
  sal:   { nome: "Sal",    plural: "Sais",   simbolo: "◆", marca: "M⁺X⁻", cor: "#15803d", padrao: "xadrez" },
  oxido: { nome: "Óxido",  plural: "Óxidos", simbolo: "■", marca: "O²⁻", cor: "#c2410c", padrao: "ondas" }
};
export const ORDEM_FUNCOES = ["acido", "base", "sal", "oxido"];

/* Número atômico (Z), massa atômica (g/mol, IUPAC, arredondada) e nome dos elementos das peças */
export const ELEMENTOS = {
  H:  { z: 1,  massa: 1.008,   nome: "hidrogênio" },
  Be: { z: 4,  massa: 9.012,   nome: "berílio" },
  C:  { z: 6,  massa: 12.011,  nome: "carbono" },
  N:  { z: 7,  massa: 14.007,  nome: "nitrogênio" },
  O:  { z: 8,  massa: 15.999,  nome: "oxigênio" },
  F:  { z: 9,  massa: 18.998,  nome: "flúor" },
  Na: { z: 11, massa: 22.990,  nome: "sódio" },
  Mg: { z: 12, massa: 24.305,  nome: "magnésio" },
  Al: { z: 13, massa: 26.982,  nome: "alumínio" },
  P:  { z: 15, massa: 30.974,  nome: "fósforo" },
  S:  { z: 16, massa: 32.06,   nome: "enxofre" },
  Cl: { z: 17, massa: 35.45,   nome: "cloro" },
  K:  { z: 19, massa: 39.098,  nome: "potássio" },
  Ca: { z: 20, massa: 40.078,  nome: "cálcio" },
  Fe: { z: 26, massa: 55.845,  nome: "ferro" },
  Zn: { z: 30, massa: 65.38,   nome: "zinco" },
  I:  { z: 53, massa: 126.904, nome: "iodo" },
  Ba: { z: 56, massa: 137.327, nome: "bário" },
  Pb: { z: 82, massa: 207.2,   nome: "chumbo" }
};

/* Os 28 compostos das peças. f = fórmula em texto simples (chave), funcao = classificação de Arrhenius usada no Ensino Médio. */
export const COMPOSTOS = {
  KOH:      { nome: "Hidróxido de potássio", usual: "potassa cáustica", funcao: "base", tipo: "Base forte, solúvel, monobase",
              porque: "Tem o grupo OH ligado a um metal (K): em água, libera OH⁻ como único ânion.",
              cotidiano: "Fabricação de sabões moles e de baterias alcalinas.", seguranca: "Corrosivo para a pele e os olhos." },
  FeI3:     { nome: "Iodeto de ferro(III)", funcao: "sal", tipo: "Sal (hidrácido + base)",
              porque: "É formado por um cátion metálico (Fe³⁺) e um ânion que não é OH⁻ nem O²⁻ (I⁻): é um sal.",
              cotidiano: "Pouco usado: serve aqui para treinar a nomenclatura dos iodetos.", seguranca: "Irritante.",
              nota: "Composto pouco estável: o Fe³⁺ oxida o iodeto, e a forma estável é o FeI₂. Mantido como no original; a classificação como sal está correta." },
  FeO:      { nome: "Óxido de ferro(II)", usual: "óxido ferroso", funcao: "oxido", tipo: "Óxido básico",
              porque: "Composto binário de um elemento (Fe) com o oxigênio, sendo o oxigênio o mais eletronegativo: é um óxido.",
              cotidiano: "Aparece em minérios de ferro e em pigmentos pretos.", seguranca: "Pó irritante." },
  HF:       { nome: "Ácido fluorídrico", funcao: "acido", tipo: "Hidrácido, fraco",
              porque: "Começa com H e, em água, ioniza liberando H⁺ como único cátion. Não tem oxigênio: é um hidrácido.",
              cotidiano: "Gravação e fosqueamento de vidros.", seguranca: "Muito tóxico e corrosivo; atravessa a pele." },
  NaCl:     { nome: "Cloreto de sódio", usual: "sal de cozinha", funcao: "sal", tipo: "Sal neutro (normal)",
              porque: "Cátion metálico (Na⁺) com ânion de um ácido (Cl⁻, do HCl): é um sal.",
              cotidiano: "Tempero, conservação de alimentos, soro fisiológico.", seguranca: "Seguro em pequenas quantidades." },
  MgO:      { nome: "Óxido de magnésio", usual: "magnésia calcinada", funcao: "oxido", tipo: "Óxido básico",
              porque: "Binário: magnésio e oxigênio, com o oxigênio como elemento mais eletronegativo.",
              cotidiano: "Produtos de higiene, antiácidos e tijolos refratários.", seguranca: "Pó irritante." },
  HCl:      { nome: "Ácido clorídrico", usual: "ácido muriático (impuro)", funcao: "acido", tipo: "Hidrácido, forte",
              porque: "Começa com H e, em água, ioniza liberando H⁺ (H₃O⁺) e Cl⁻. Sem oxigênio: hidrácido.",
              cotidiano: "Suco gástrico; limpeza de pisos e metais.", seguranca: "Corrosivo; vapores irritantes." },
  NaOH:     { nome: "Hidróxido de sódio", usual: "soda cáustica", funcao: "base", tipo: "Base forte, solúvel, monobase",
              porque: "Metal (Na) ligado ao grupo OH: em água, dissocia liberando OH⁻.",
              cotidiano: "Desentupidores, fabricação de sabão e de papel.", seguranca: "Muito corrosivo." },
  CaO:      { nome: "Óxido de cálcio", usual: "cal viva", funcao: "oxido", tipo: "Óxido básico",
              porque: "Binário: cálcio e oxigênio. Com água, forma a base Ca(OH)₂, por isso é um óxido básico.",
              cotidiano: "Construção civil e correção da acidez do solo.", seguranca: "Reage com água liberando calor; irritante." },
  HI:       { nome: "Ácido iodídrico", funcao: "acido", tipo: "Hidrácido, forte",
              porque: "Começa com H e, em água, libera H⁺ como único cátion. Sem oxigênio: hidrácido.",
              cotidiano: "Reagente de laboratório e da indústria química.", seguranca: "Corrosivo." },
  "Ba(OH)2":{ nome: "Hidróxido de bário", funcao: "base", tipo: "Base forte, dibase",
              porque: "Metal (Ba) com dois grupos OH: em água, libera OH⁻.",
              cotidiano: "Análises químicas e fabricação de outros compostos de bário.", seguranca: "Tóxico se ingerido; corrosivo." },
  KCl:      { nome: "Cloreto de potássio", funcao: "sal", tipo: "Sal neutro (normal)",
              porque: "Cátion metálico (K⁺) com o ânion cloreto (Cl⁻): é um sal.",
              cotidiano: "Fertilizantes e sal com menos sódio.", seguranca: "Seguro em pequenas quantidades." },
  HCN:      { nome: "Ácido cianídrico", funcao: "acido", tipo: "Hidrácido, fraco",
              porque: "Começa com H e libera H⁺ em água; não tem oxigênio: é um hidrácido (do ânion cianeto, CN⁻).",
              cotidiano: "Indústria de plásticos e de mineração (cianetos).", seguranca: "Extremamente tóxico." },
  "Be(OH)2":{ nome: "Hidróxido de berílio", funcao: "base", tipo: "Base fraca, pouco solúvel (anfótera)",
              porque: "Metal (Be) com grupos OH. Na abordagem de Arrhenius do Ensino Médio, é uma base.",
              cotidiano: "Obtenção do berílio metálico.", seguranca: "Compostos de berílio são tóxicos.",
              nota: "É anfótero: reage com ácidos e com bases fortes. No jogo, vale como base (Arrhenius)." },
  CaCO3:    { nome: "Carbonato de cálcio", usual: "calcário, mármore", funcao: "sal", tipo: "Sal neutro (normal)",
              porque: "Cátion metálico (Ca²⁺) com o ânion carbonato (CO₃²⁻), do ácido carbônico: é um sal.",
              cotidiano: "Giz, casca de ovo, mármore, antiácidos e cimento.", seguranca: "Seguro." },
  SO3:      { nome: "Trióxido de enxofre", usual: "anidrido sulfúrico", funcao: "oxido", tipo: "Óxido ácido",
              porque: "Binário: enxofre e oxigênio, com o oxigênio mais eletronegativo. Com água, forma H₂SO₄: óxido ácido.",
              cotidiano: "Fabricação do ácido sulfúrico; contribui para a chuva ácida.", seguranca: "Muito corrosivo." },
  "Al(OH)3":{ nome: "Hidróxido de alumínio", funcao: "base", tipo: "Base fraca, pouco solúvel (anfótera)",
              porque: "Metal (Al) com três grupos OH. Na abordagem de Arrhenius do Ensino Médio, é uma base.",
              cotidiano: "Antiácidos estomacais e tratamento de água.", seguranca: "Seguro nas doses de medicamento.",
              nota: "É anfótero. No jogo, vale como base (Arrhenius)." },
  Na2CO3:   { nome: "Carbonato de sódio", usual: "barrilha", funcao: "sal", tipo: "Sal neutro (normal)",
              porque: "Cátion metálico (Na⁺) com o ânion carbonato (CO₃²⁻): é um sal.",
              cotidiano: "Fabricação de vidro e de sabões.", seguranca: "Irritante para os olhos.",
              nota: "No material impresso aparece NaCO₃. Como o carbonato tem carga 2− e o sódio 1+, a fórmula correta é Na₂CO₃ (correção científica aprovada pelo autor em 26/12/2026)." },
  ZnO:      { nome: "Óxido de zinco", funcao: "oxido", tipo: "Óxido anfótero",
              porque: "Binário: zinco e oxigênio, com o oxigênio mais eletronegativo: é um óxido.",
              cotidiano: "Pomadas, protetor solar e borracha.", seguranca: "Pó irritante." },
  H2SO4:    { nome: "Ácido sulfúrico", funcao: "acido", tipo: "Oxiácido, forte, diácido",
              porque: "Começa com H e libera H⁺ em água; tem oxigênio: é um oxiácido.",
              cotidiano: "Baterias de automóveis e fabricação de fertilizantes.", seguranca: "Muito corrosivo; desidrata a pele." },
  NaNO3:    { nome: "Nitrato de sódio", usual: "salitre do chile", funcao: "sal", tipo: "Sal neutro (normal)",
              porque: "Cátion metálico (Na⁺) com o ânion nitrato (NO₃⁻), do ácido nítrico: é um sal.",
              cotidiano: "Fertilizantes e conservação de carnes.", seguranca: "Oxidante; nocivo se ingerido em excesso." },
  Na2O:     { nome: "Óxido de sódio", funcao: "oxido", tipo: "Óxido básico",
              porque: "Binário: sódio e oxigênio, com o oxigênio mais eletronegativo. Com água, forma NaOH.",
              cotidiano: "Fundente na fabricação de vidro.", seguranca: "Reage violentamente com água; corrosivo." },
  H3PO4:    { nome: "Ácido fosfórico", funcao: "acido", tipo: "Oxiácido, moderado, triácido",
              porque: "Começa com H e libera H⁺ em água; tem oxigênio: é um oxiácido.",
              cotidiano: "Refrigerantes de cola e fertilizantes.", seguranca: "Corrosivo quando concentrado." },
  NH4OH:    { nome: "Hidróxido de amônio", usual: "amoníaco (solução)", funcao: "base", tipo: "Base fraca",
              porque: "O cátion amônio (NH₄⁺) faz o papel do metal, ligado ao OH: em água há liberação de OH⁻.",
              cotidiano: "Produtos de limpeza.", seguranca: "Vapores irritantes.",
              nota: "Não é isolado como substância: é a solução aquosa de amônia (NH₃ + H₂O). No Ensino Médio, representa-se como NH₄OH." },
  CO2:      { nome: "Dióxido de carbono", usual: "gás carbônico", funcao: "oxido", tipo: "Óxido ácido",
              porque: "Binário: carbono e oxigênio. Com água, forma o ácido carbônico: óxido ácido.",
              cotidiano: "Bebidas gaseificadas, extintores e efeito estufa.", seguranca: "Asfixiante em ambiente fechado." },
  HNO3:     { nome: "Ácido nítrico", funcao: "acido", tipo: "Oxiácido, forte",
              porque: "Começa com H e libera H⁺ em água; tem oxigênio: é um oxiácido.",
              cotidiano: "Fertilizantes e explosivos; um dos componentes da água-régia.", seguranca: "Muito corrosivo e oxidante." },
  "Pb(OH)4":{ nome: "Hidróxido de chumbo(IV)", usual: "hidróxido plúmbico", funcao: "base", tipo: "Base, pouco solúvel",
              porque: "Metal (Pb) com quatro grupos OH: na abordagem de Arrhenius, é uma base.",
              cotidiano: "Sem uso comum: serve para treinar a nomenclatura com número de oxidação.", seguranca: "Compostos de chumbo são tóxicos.",
              nota: "Pouco estável: na prática, aparece como PbO₂ hidratado. Mantido como no original; a classificação como base segue Arrhenius." },
  MgSO4:    { nome: "Sulfato de magnésio", usual: "sal amargo, sal de Epsom", funcao: "sal", tipo: "Sal neutro (normal)",
              porque: "Cátion metálico (Mg²⁺) com o ânion sulfato (SO₄²⁻), do ácido sulfúrico: é um sal.",
              cotidiano: "Laxante, sais de banho e fertilizantes.", seguranca: "Seguro em pequenas quantidades." }
};

/* As 28 peças (Apêndices A, B e C). rotulo = a função escrita numa ponta; formula = a fórmula da outra ponta. */
export const PECAS = [
  [1, "acido", "KOH"], [2, "base", "FeI3"], [3, "sal", "FeO"], [4, "oxido", "HF"],
  [5, "acido", "NaCl"], [6, "base", "MgO"], [7, "sal", "HCl"], [8, "oxido", "NaOH"],
  [9, "acido", "CaO"], [10, "base", "HI"], [11, "sal", "Ba(OH)2"], [12, "oxido", "KCl"],
  [13, "acido", "HCN"], [14, "base", "Be(OH)2"], [15, "sal", "CaCO3"], [16, "oxido", "SO3"],
  [17, "acido", "Al(OH)3"], [18, "base", "Na2CO3"], [19, "sal", "ZnO"], [20, "oxido", "H2SO4"],
  [21, "acido", "NaNO3"], [22, "base", "Na2O"], [23, "sal", "H3PO4"], [24, "oxido", "NH4OH"],
  [25, "acido", "CO2"], [26, "base", "HNO3"], [27, "sal", "Pb(OH)4"], [28, "oxido", "MgSO4"]
].map(([id, rotulo, formula]) => ({ id, rotulo, formula }));

/* Registro das correções e adaptações em relação ao jogo analógico */
export const AUDITORIA = [
  { peca: 18, tipo: "Correção (aprovada)", texto: "NaCO₃ → Na₂CO₃. O ânion carbonato tem carga 2− e o sódio 1+: são dois sódios para cada carbonato. Aprovada pelo autor Ayrton Matheus da Silva Nascimento em 26/12/2026." },
  { peca: 16, tipo: "Correção de grafia", texto: "So₃ → SO₃ (o símbolo do enxofre é S, maiúsculo)." },
  { peca: 2, tipo: "Nota científica", texto: "FeI₃ é pouco estável (o Fe³⁺ oxida o I⁻). A classificação como sal está correta; mantido." },
  { peca: 27, tipo: "Nota científica", texto: "Pb(OH)₄ é pouco estável (na prática, PbO₂ hidratado). Classificado como base, segundo Arrhenius; mantido." },
  { peca: 24, tipo: "Nota científica", texto: "NH₄OH representa a solução aquosa de amônia; não é isolado. Classificado como base fraca, como no Ensino Médio; mantido." },
  { peca: 14, tipo: "Nota científica", texto: "Be(OH)₂ e Al(OH)₃ (peça 17) são anfóteros; no jogo valem como bases de Arrhenius." },
  { peca: 19, tipo: "Nota científica", texto: "ZnO é um óxido anfótero; no jogo vale como óxido." },
  { peca: null, tipo: "Adaptação de regra", texto: "O capítulo descreve 6 peças por jogador e 4 no dorme para 4 jogadores. Com 2 ou 3 jogadores, as peças que sobram também ficam no dorme, ocultas até o fim da rodada; ninguém compra do dorme." },
  { peca: null, tipo: "Adaptação de regra", texto: "Fechamento forçado: o sistema considera forçado o fechamento feito por quem tinha outra jogada que manteria o jogo aberto. Os demais fechamentos são naturais." },
  { peca: null, tipo: "Adaptação de regra", texto: "Empates não descritos no capítulo (no fechamento natural) seguem a opção escolhida antes da partida: rodada sem vencedor ou vence quem tem menos peças." }
];

/* Exercícios complementares do Capítulo 04 (questões de vestibulares, com a fonte citada no capítulo) */
export const QUESTOES_CAPITULO = [
  { fonte: "UPM-SP", enunciado: "A água-régia, que é uma mistura capaz de atacar o <b>ouro</b>, consiste numa solução formada de três partes de <b>ácido clorídrico</b> e uma parte de <b>ácido nítrico</b>. As fórmulas das substâncias destacadas são, respectivamente:",
    alternativas: ["Au, HClO₃ e HNO₃", "O₂, HClO e HCN", "Au, HCl e HNO₃", "Hg, HCl e HNO₂", "Au, HClO₂ e NH₃"], correta: 2,
    comentario: "Ouro é Au (do latim aurum). Ácido clorídrico é o hidrácido HCl, e ácido nítrico é o oxiácido HNO₃ (o HNO₂ é o ácido nitroso)." },
  { fonte: "Cefet-PR", enunciado: "Algumas substâncias químicas são conhecidas por nomes populares. Assim, temos, por exemplo, sublimado corrosivo, HgCl₂; cal viva, CaO; potassa cáustica, KOH; e espírito de sal, HCl. O sublimado corrosivo, a cal viva, a potassa cáustica e o espírito de sal pertencem, respectivamente, às funções:",
    alternativas: ["ácido, base, óxido, ácido", "sal, sal, base, ácido", "ácido, base, base, sal", "sal, óxido, base, ácido", "ácido, base, sal, óxido"], correta: 3,
    comentario: "HgCl₂: cátion metálico e ânion cloreto, sal. CaO: binário com oxigênio, óxido. KOH: metal com OH, base. HCl: libera H⁺ em água, ácido." },
  { fonte: "Cesgranrio-RJ", enunciado: "O consumidor brasileiro já está informado de que os alimentos industrializados que ingere contêm substâncias cuja função básica é a de preservá-los da deterioração. Alguns exemplos dessas substâncias são: conservantes – ácido bórico (P. II) e anidrido sulfuroso (P. V); antioxidante – ácido fosfórico (A. III); antiumectantes – carbonato de cálcio (Au. I) e dióxido de silício (Au. VIII). Marque a opção que indica a fórmula de cada substância na ordem apresentada no texto.",
    alternativas: ["H₂BO₄; SO₃; H₃PO₃; K₂CO₃; Si₂O", "H₃BO₃; SO₂; H₃PO₃; K₂CO₃; SiO₂", "H₃BO₃; SO₂; H₃PO₄; CaCO₃; SiO₂", "H₃BO₃; SO₃; H₃PO₄; CaCO₃; Si₂O", "H₃BO₄; SO₂; H₃PO₃; CaCO₃; SiO₂"], correta: 2,
    comentario: "Ácido bórico: H₃BO₃. Anidrido sulfuroso: SO₂ (o SO₃ é o sulfúrico). Ácido fosfórico: H₃PO₄. Carbonato de cálcio: CaCO₃. Dióxido de silício: SiO₂." },
  { fonte: "UCS-RS", enunciado: "Vários óxidos fazem parte do nosso dia a dia e são de grande importância econômica. Por exemplo, o óxido de alumínio e o óxido de cromo III são matérias-primas para a extração do alumínio e do cromo, respectivamente. O óxido de zinco é utilizado em pomadas, e o óxido de magnésio, em produtos de higiene. O óxido de ferro III é utilizado como pigmento em tintas para a obtenção da cor vermelha. Assinale a alternativa que contém, respectivamente, as fórmulas de todos os óxidos citados no texto acima.",
    alternativas: ["AlO – Cr₂O₃ – ZnO – Mg₂O – FeO", "Al₂O₃ – Cr₃O₃ – Zn₂O – Mg₂O – Fe₂O₃", "Al₂O₃ – Cr₂O₃ – ZnO – MgO – Fe₂O₃", "Al₂O₃ – Cr₂O₃ – ZnO – Mg₂O – FeO", "Al₂O₃ – CrO – Zn₂O – MgO – Fe₂O₃"], correta: 2,
    comentario: "Cruzando as cargas: Al³⁺ e O²⁻ dão Al₂O₃; Cr³⁺ dá Cr₂O₃; Zn²⁺ dá ZnO; Mg²⁺ dá MgO; Fe³⁺ dá Fe₂O₃." },
  { fonte: "Cesgranrio-RJ", enunciado: "As indústrias de produção de vidro utilizam a areia como principal fonte de sílica, SiO₂, para conferir o estado vítreo. Utilizam, ainda, com a finalidade de reduzir a temperatura de fusão da sílica, os fundentes Na₂O, K₂O e Li₂O. A escolha dos óxidos de sódio, potássio e lítio para reagir com a sílica e dar origem a um produto vítreo de menor ponto de fusão deve-se ao fato de esses óxidos manifestarem caráter:",
    alternativas: ["básico", "neutro", "ácido", "misto", "anfótero"], correta: 0,
    comentario: "Óxidos de metais alcalinos (Na₂O, K₂O, Li₂O) formam bases com a água: são óxidos básicos e reagem com a sílica, que é um óxido ácido." }
];

/* XP pedagógico (independente da pontuação da partida). Não há perda de XP. */
export const XP = { encaixe: 10, sequencia3: 20, rodada: 30, partida: 50, questao: 10, questoesTodas: 40,
  identificacao: 5, nomenclatura: 10, justificativa: 15, desafio: 25, quiz: 40, missao: 100 };

/* Biblioteca (versão 2.0): estado e propriedades a 25 °C e 1 atm, usos industriais e impactos ambientais.
   Fontes: PERUZZO e CANTO (2006), FONSECA (2012) e HAYNES, CRC Handbook of Chemistry and Physics (dados físicos). */
export const BIBLIO = {
  KOH:       { estado: "Sólido branco, higroscópico, muito solúvel em água", prop: "Base forte: em água, dissocia-se totalmente; reage com ácidos e com o CO₂ do ar.", industria: "Sabões moles e líquidos, eletrólito de pilhas alcalinas e catalisador na produção de biodiesel.", ambiente: "Corrosivo; os efluentes precisam ser neutralizados antes do descarte." },
  FeI3:      { estado: "Não é isolado em condições comuns", prop: "O Fe³⁺ oxida o I⁻ a I₂; a forma estável é o FeI₂.", industria: "Sem uso industrial relevante; aparece aqui pelo valor didático da nomenclatura.", ambiente: "Sem dados relevantes, por não ser produzido." },
  FeO:       { estado: "Sólido preto", prop: "Óxido básico; ao ar, oxida-se a Fe₃O₄ e Fe₂O₃.", industria: "Presente em minérios e escórias da siderurgia; pigmentos.", ambiente: "Baixa toxicidade." },
  HF:        { estado: "Gás incolor (ferve a 19,5 °C); em água, forma o ácido fluorídrico", prop: "Ácido fraco, mas muito perigoso: corrói o vidro (reage com o SiO₂).", industria: "Gravação de vidro, produção de fluorocarbonetos, da criolita (alumínio) e do UF₆ (urânio).", ambiente: "Muito tóxico; as emissões são controladas por lei." },
  NaCl:      { estado: "Sólido cristalino branco, funde a 801 °C, solúvel em água", prop: "Sal neutro; conduz corrente elétrica fundido ou em solução.", industria: "Eletrólise na indústria cloro-soda (Cl₂ e NaOH) e conservação de alimentos.", ambiente: "Em excesso, saliniza solos e águas doces." },
  MgO:       { estado: "Sólido branco, funde a cerca de 2 800 °C", prop: "Óxido básico; com água, forma lentamente o Mg(OH)₂.", industria: "Revestimento refratário de fornos, cimentos especiais e suplementos de magnésio.", ambiente: "Baixo impacto." },
  HCl:       { estado: "Gás incolor; em água, forma o ácido clorídrico (ácido muriático)", prop: "Ácido forte: em água, ioniza-se totalmente.", industria: "Decapagem (limpeza) de metais, produção de cloretos e de PVC, ajuste de pH.", ambiente: "Vapores corrosivos; quando emitido, contribui para a acidez da chuva." },
  NaOH:      { estado: "Sólido branco, higroscópico, funde a 318 °C", prop: "Base forte; a dissolução em água libera muito calor.", industria: "Papel e celulose, sabões, produção de alumínio (processo Bayer) e desentupidores.", ambiente: "Altera o pH de rios quando descartado sem neutralizar." },
  CaO:       { estado: "Sólido branco (cal viva), funde a cerca de 2 600 °C", prop: "Óxido básico; com água forma Ca(OH)₂ (cal apagada) e libera calor.", industria: "Construção civil, cimento, correção da acidez do solo, tratamento de água e metalurgia.", ambiente: "É obtido pela calcinação do CaCO₃, que libera CO₂." },
  HI:        { estado: "Gás incolor; em água, forma o ácido iodídrico", prop: "Ácido forte, o mais forte dos hidrácidos dos halogênios.", industria: "Agente redutor em sínteses e produção de iodetos.", ambiente: "Corrosivo." },
  "Ba(OH)2": { estado: "Sólido branco (cristaliza com 8 H₂O), moderadamente solúvel", prop: "Base forte; reage com o CO₂ formando BaCO₃ insolúvel.", industria: "Análises químicas (titulação), produção de outros compostos de bário.", ambiente: "Compostos solúveis de bário são tóxicos." },
  KCl:       { estado: "Sólido branco, funde a 770 °C, solúvel em água", prop: "Sal neutro.", industria: "Principal fertilizante potássico, sal com menos sódio e produção de KOH.", ambiente: "Em excesso, saliniza o solo." },
  HCN:       { estado: "Líquido muito volátil (ferve a 26 °C)", prop: "Ácido fraco e extremamente tóxico.", industria: "Produção de nylon e de acrílicos; cianetos usados na extração de ouro.", ambiente: "O cianeto dos rejeitos de mineração contamina rios gravemente." },
  "Be(OH)2": { estado: "Sólido branco, pouco solúvel", prop: "Hidróxido anfótero: reage com ácidos e com bases fortes.", industria: "Intermediário na obtenção do berílio metálico e do BeO.", ambiente: "Compostos de berílio são tóxicos e cancerígenos quando inalados." },
  CaCO3:     { estado: "Sólido branco, muito pouco solúvel em água", prop: "Reage com ácidos liberando CO₂; a cerca de 825 °C, decompõe-se em CaO e CO₂.", industria: "Cimento e cal, giz, carga de papel e plásticos, calcário para corrigir o solo e antiácido.", ambiente: "A chuva ácida desgasta monumentos de mármore e calcário." },
  SO3:       { estado: "Sólido ou líquido incolor, muito volátil (ferve a 45 °C)", prop: "Óxido ácido; reage violentamente com a água formando H₂SO₄.", industria: "Etapa da produção do ácido sulfúrico (processo de contato).", ambiente: "Forma chuva ácida." },
  "Al(OH)3": { estado: "Sólido branco, insolúvel em água", prop: "Hidróxido anfótero.", industria: "Antiácido, retardante de chama, floculação no tratamento de água e obtenção da alumina.", ambiente: "Baixo impacto." },
  Na2CO3:    { estado: "Sólido branco (barrilha), solúvel em água", prop: "Sal de caráter básico: a solução tem pH acima de 7.", industria: "Fabricação de vidro, detergentes e tratamento de água.", ambiente: "Baixo impacto." },
  ZnO:       { estado: "Sólido branco, funde a cerca de 1 975 °C, insolúvel", prop: "Óxido anfótero.", industria: "Vulcanização da borracha, protetor solar, pomadas e pigmento branco.", ambiente: "Em excesso, é tóxico para organismos aquáticos." },
  H2SO4:     { estado: "Líquido oleoso incolor e denso (1,84 g/cm³)", prop: "Ácido forte e desidratante: carboniza o açúcar.", industria: "Fertilizantes, baterias de chumbo e refino de petróleo; é o produto químico mais produzido no mundo.", ambiente: "Formado na atmosfera a partir do SO₂ e do SO₃: chuva ácida." },
  NaNO3:     { estado: "Sólido branco (salitre do Chile), muito solúvel", prop: "Sal neutro e oxidante.", industria: "Fertilizante nitrogenado e conservante de carnes curadas.", ambiente: "Nitratos levados pela chuva causam a eutrofização de rios e lagos." },
  Na2O:      { estado: "Sólido branco", prop: "Óxido básico; com água forma NaOH.", industria: "Componente dos vidros comuns (vem da barrilha).", ambiente: "Corrosivo." },
  H3PO4:     { estado: "Sólido incolor; vendido como solução xaroposa a 85%", prop: "Ácido moderado, com três hidrogênios ionizáveis.", industria: "Fertilizantes fosfatados, acidulante de refrigerantes de cola e tratamento antiferrugem.", ambiente: "Fosfatos em excesso causam a eutrofização das águas." },
  NH4OH:     { estado: "Solução aquosa de amônia, de cheiro forte", prop: "Base fraca: a amônia reage pouco com a água.", industria: "Produtos de limpeza, fertilizantes e produção de nitratos.", ambiente: "A amônia é tóxica para os peixes." },
  CO2:       { estado: "Gás incolor; sólido a −78,5 °C (gelo-seco)", prop: "Óxido ácido: em água forma o H₂CO₃.", industria: "Refrigerantes, extintores de incêndio e gelo-seco.", ambiente: "Principal gás de efeito estufa emitido pelas atividades humanas; acidifica os oceanos." },
  HNO3:      { estado: "Líquido incolor, que amarela com a luz", prop: "Ácido forte e oxidante.", industria: "Fertilizantes (NH₄NO₃), explosivos e nylon.", ambiente: "Formado a partir dos óxidos de nitrogênio: chuva ácida." },
  "Pb(OH)4": { estado: "Não é isolado como composto definido", prop: "O chumbo(IV) aparece como PbO₂ hidratado.", industria: "O PbO₂ é usado nas placas das baterias de chumbo.", ambiente: "O chumbo é tóxico e acumula no organismo." },
  MgSO4:     { estado: "Sólido branco (sal amargo, com 7 H₂O), solúvel", prop: "Sal neutro.", industria: "Fertilizante de magnésio, sais de banho, uso médico e secante de laboratório.", ambiente: "Baixo impacto." }
};

export const CREDITOS = {
  produto: "Dominó Inorgânico",
  autores: "Ayrton Matheus da Silva Nascimento e Kilma da Silva Lima Viana",
  obra: "Elaboração de Jogos Didáticos no Ensino de Química: Desafios e Perspectivas",
  capitulo: "Capítulo 04: Dominó Inorgânico, p. 51–59",
  doi: "https://doi.org/10.31692/978-85-85074-05-0.51-59",
  instituicoes: "Instituto Internacional Despertando Vocações (IIDV) e Programa Internacional Despertando Vocações para Licenciaturas (PDVL)",
  digital: "GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência · IFAL Campus Batalha",
  slogan: "Conectando fórmulas, construindo conhecimentos."
};
