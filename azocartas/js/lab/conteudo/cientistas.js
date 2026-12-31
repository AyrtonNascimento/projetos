/* AzoCartas · cientistas, os mesmos do NitrogenoDados 3D. fala: texto escrito para a plataforma, com base na história; não é citação.
   Retratos só com licença livre conferida no Wikimedia Commons (27/12/2026). Sem retrato livre (Rocha e Silva e Ferreira; a foto de Ferreira na Wikipédia é da Folha de S.Paulo, de uso restrito),
   o cartão mostra as iniciais (semFoto). Liebig e Werner entram com a linha do tempo da Etapa 3. */
const PD = "Domínio público, via Wikimedia Commons.";
export const CIENTISTAS = [
  { id: "wohler", nome: "Friedrich Wöhler", vida: "1800–1882 · Alemanha", mundo: "cadeias", u: ["cadeias", "formulas"], tom: [0.9, 0.95],
    fala: "Em 1828 eu aquecia um sal de laboratório, o cianato de amônio, e obtive cristais de ureia, a mesma da urina. Muita gente achava que só um ser vivo podia fabricar uma substância assim. A ureia tem dois grupos NH₂ presos ao mesmo carbono: é uma diamida. Procure por ela entre as moléculas.",
    f: ["Obtive ureia a partir de um sal, sem precisar de um ser vivo."], cr: "Litografia de Rudolph Hoffmann, 1856. " + PD },
  { id: "hofmann", nome: "August von Hofmann", vida: "1818–1892 · Alemanha", mundo: "aminas", u: ["amina", "nitro", "nitrila"], tom: [0.8, 0.95],
    fala: "Comparei as aminas com a amônia: troque um, dois ou três hidrogênios por cadeias de carbono e terá aminas primárias, secundárias e terciárias. Em 1865, dei uma aula com modelos feitos de bolas de croqué. O carbono preto, o oxigênio vermelho e o nitrogênio azul vêm daí. Reconhece as cores?",
    f: ["Montei moléculas com bolas de croqué: carbono preto, oxigênio vermelho, nitrogênio azul.", "Separei as aminas em primárias, secundárias e terciárias."], cr: "Pintura de Heinrich von Angeli, 1890. " + PD },
  { id: "pasteur", nome: "Louis Pasteur", vida: "1822–1895 · França", mundo: "ramos", u: ["nomes"], tom: [0.85, 0.95],
    fala: "Antes das vacinas, fui químico. Em 1848, com uma pinça e uma lupa, separei cristais que eram imagens no espelho um do outro. Muitos remédios nitrogenados também têm duas formas assim, como a fenilefrina e a nicotina, e o corpo reconhece só uma delas. Compare com atenção: a mesma fórmula pode ser outra molécula.",
    f: ["Separei com uma pinça cristais que eram imagens no espelho."], cr: "Fotografia de Paul Nadar, antes de 1895. " + PD },
  { id: "staudinger", nome: "Hermann Staudinger", vida: "1881–1965 · Alemanha · Nobel de Química de 1953", mundo: "amidas", u: ["amida"], tom: [0.8, 0.95],
    fala: "Por volta de 1920 eu disse que existiam moléculas gigantes, feitas de milhares de unidades presas por ligações comuns. Muitos colegas duvidaram. Hoje chamamos essas moléculas de polímeros. No náilon, as unidades se prendem por grupos amida, os mesmos da propanamida. Também descobri uma reação que transforma azidas em aminas, e ela leva o meu nome.",
    f: ["Defendi que existem moléculas gigantes, os polímeros.", "Uma reação que transforma azidas em aminas leva o meu nome."], cr: "Fotografia da Fundação Nobel, 1953 (Les Prix Nobel). " + PD },
  { id: "pauling", nome: "Linus Pauling", vida: "1901–1994 · Estados Unidos · Nobel de Química (1954) e da Paz (1962)", mundo: "ligacoes", u: ["ligacoes", "amida"], tom: [0.85, 1],
    fala: "Estudei a natureza da ligação química. Na amida, a ligação entre o carbono e o nitrogênio é meio simples e meio dupla, e por isso os átomos em volta ficam todos num mesmo plano. Usei essa ideia para propor, em 1951, a hélice alfa das proteínas, que são cadeias enormes de amidas. Também criei a escala de eletronegatividade.",
    f: ["Mostrei que a ligação C–N da amida deixa os átomos num mesmo plano.", "Propus a hélice alfa das proteínas e a escala de eletronegatividade."], cr: "Fotografia da Fundação Nobel, 1962. " + PD },
  { id: "hodgkin", nome: "Dorothy Hodgkin", vida: "1910–1994 · Reino Unido · Nobel de Química de 1964", u: ["imina", "achar"], tom: [1.05, 0.95],
    fala: "Eu descobria a forma das moléculas apontando raios X para os cristais delas. Assim mostrei, em 1945, como é a penicilina, que tem um anel pequeno com uma amida. Depois veio a vitamina B12, cheia de nitrogênios, e, depois de mais de trinta anos de trabalho, a insulina. Uma molécula nitrogenada pode ser enorme e mesmo assim ter uma forma exata.",
    f: ["Mostrei com raios X a estrutura da penicilina e da vitamina B12.", "Levei mais de trinta anos para resolver a estrutura da insulina."], cr: "Fotografia da Universidade de Bristol. CC BY-SA 2.5, via Wikimedia Commons." },
  { id: "franklin", nome: "Rosalind Franklin", vida: "1920–1958 · Reino Unido", u: ["outros-n"], tom: [1.05, 0.95],
    fala: "Fotografei o DNA com raios X. A minha Foto 51, de 1952, mostrou que ele tem a forma de uma hélice. Dentro do DNA ficam as bases nitrogenadas, anéis com vários nitrogênios. A adenina e a guanina são parentes próximas da cafeína: a mesma família de anéis, a das purinas. Compare a cafeína entre as moléculas.",
    f: ["Minha Foto 51, de raios X, mostrou a hélice do DNA."], cr: "Fotografia de Henry Grant, 1955, da coleção de Jenifer Glynn. CC BY-SA 4.0, via Wikimedia Commons." },
  { id: "dobereiner", nome: "Johanna Döbereiner", vida: "1924–2000 · nasceu na Tchecoslováquia e se naturalizou brasileira", u: ["amina"], tom: [1.05, 0.95],
    fala: "Na Embrapa, estudei bactérias que vivem nas raízes das plantas e transformam o gás nitrogênio do ar em amônia. É a fixação biológica do nitrogênio. Graças a ela, a soja brasileira cresce quase sem adubo nitrogenado. Da amônia, NH₃, saem as aminas: troque um hidrogênio por um grupo de carbonos e você terá uma.",
    f: ["Estudei bactérias que transformam o nitrogênio do ar em amônia para as plantas."], cr: "Fotografia da Pontifícia Academia das Ciências. CC BY-SA 4.0, via Wikimedia Commons." },
  { id: "rochaesilva", nome: "Maurício Rocha e Silva", vida: "1910–1983 · Brasil", u: ["aminoacidos"], tom: [0.85, 0.95], semFoto: true,
    fala: "Em 1949, com Wilson Beraldo e Gastão Rosenfeld, misturei o veneno da jararaca ao sangue e descobri uma substância que relaxa os vasos e baixa a pressão: a bradicinina. Ela é um peptídeo, uma cadeia de nove aminoácidos presos uns aos outros por ligações amida, as ligações peptídicas.",
    f: ["Descobri a bradicinina, um peptídeo, com o veneno da jararaca."], cr: "Sem retrato com licença livre confirmada: cartão com as iniciais." },
  { id: "ferreira", nome: "Sérgio Henrique Ferreira", vida: "1934–2016 · Brasil", mundo: "mistas", u: ["remedios", "principal"], tom: [0.85, 0.95], semFoto: true,
    fala: "Nos anos 1960, achei no veneno da jararaca um fator que aumentava o efeito da bradicinina. Ele bloqueava uma enzima que controla a pressão do sangue. Esse achado levou ao captopril, o primeiro remédio da família dos inibidores da ECA. O perindopril, que está entre as moléculas, é da mesma família: procure nele as amidas e a amina.",
    f: ["Achei no veneno da jararaca o fator que levou ao captopril, remédio para a pressão."], cr: "Sem retrato com licença livre confirmada: cartão com as iniciais." }
];
export const doMundo = m => CIENTISTAS.find(c => c.mundo === m), daUnidade = u => CIENTISTAS.find(c => c.u.includes(u));
export const OUTROS_RETRATOS = [];
