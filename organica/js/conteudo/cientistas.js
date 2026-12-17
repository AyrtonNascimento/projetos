/* Cientistas que guiam os mundos. fala: texto escrito para a plataforma, com base na história; não é citação.
   u: unidades em que aparecem; f: frases do jogo "Quem fez isso?" */
const PD = "Domínio público, via Wikimedia Commons.";
export const CIENTISTAS = [
  { id: "wohler", nome: "Friedrich Wöhler", vida: "1800–1882 · Alemanha", mundo: "fund", u: ["carbono", "formulas", "nomes"], tom: [0.9, 0.95],
    fala: "Olá! Em 1828 eu aquecia um sal de laboratório, o cianato de amônio, e obtive cristais de ureia, a mesma da urina. Muita gente achava que só um ser vivo podia fabricar uma substância assim. Os cristais mostraram que não. Vamos começar pelo carbono?",
    f: ["Obtive ureia a partir de um sal, sem precisar de um ser vivo."], cr: "Litografia de Rudolph Hoffmann, 1856. " + PD },
  { id: "kekule", nome: "August Kekulé", vida: "1829–1896 · Alemanha", u: ["cadeias", "aromaticos", "fenol"], tom: [0.85, 0.95],
    fala: "Em 1858 propus que o carbono faz quatro ligações e se prende a outros carbonos, formando cadeias. Em 1865 cheguei ao anel do benzeno. Anos depois, contei que a ideia veio de um sonho com uma cobra mordendo o próprio rabo. Desenhe as cadeias com calma: quatro ligações, nem mais, nem menos.",
    f: ["Propus que o carbono faz quatro ligações e forma cadeias.", "Imaginei o benzeno como um anel de seis carbonos."], cr: "Fotografia, cerca de 1890. " + PD },
  { id: "vanthoff", nome: "Jacobus van ’t Hoff", vida: "1852–1911 · Países Baixos", u: ["ligacoes", "estereo", "isomeria"], tom: [1, 1],
    fala: "Eu tinha 22 anos quando sugeri que as quatro ligações do carbono apontam para os cantos de um tetraedro. Um químico famoso zombou de mim. Mais tarde, recebi o primeiro Prêmio Nobel de Química, em 1901. Gire as moléculas: no papel elas são planas, no espaço não.",
    f: ["Aos 22 anos, sugeri que o carbono tem forma de tetraedro.", "Recebi o primeiro Prêmio Nobel de Química."], cr: "Fotografia de Nicola Perscheid, 1904. " + PD },
  { id: "ball", nome: "Alice Ball", vida: "1892–1916 · Estados Unidos", mundo: "ox", u: ["alcool", "acido", "ester", "acila", "acidez"], tom: [1.25, 1],
    fala: "Sou Alice Ball. Fui a primeira mulher e a primeira pessoa negra a obter o mestrado em Química na Universidade do Havaí. Transformei os ácidos graxos de um óleo em ésteres que podiam ser injetados. Foi o melhor tratamento da hanseníase por cerca de vinte anos. Morri aos 24, e outro publicou o trabalho sem citar o meu nome. Hoje ele se chama método Ball.",
    f: ["Transformei ácidos de um óleo em ésteres para tratar a hanseníase.", "Meu trabalho foi publicado por outro, sem o meu nome."], cr: "Fotografia, 1915. " + PD },
  { id: "williamson", nome: "Alexander Williamson", vida: "1824–1904 · Reino Unido", u: ["eter", "aldeido", "cetona", "enol", "substituicao"], tom: [0.95, 1],
    fala: "Por volta de 1850, eu queria fazer um álcool maior e obtive um éter. O erro valeu mais que o acerto: mostrou que no éter o oxigênio fica entre dois grupos de carbono. Até hoje os químicos usam a síntese de Williamson. Se algo der errado, pergunte o que o resultado está dizendo.",
    f: ["Tentei fazer um álcool maior e acabei mostrando como é um éter."], cr: "Litografia, cerca de 1862. " + PD },
  { id: "hofmann", nome: "August von Hofmann", vida: "1818–1892 · Alemanha", mundo: "n", u: ["amina", "nitro", "nitrila", "imina"], tom: [0.8, 0.95],
    fala: "Comparei as aminas com a amônia: troque um, dois ou três hidrogênios por cadeias de carbono e terá aminas primárias, secundárias e terciárias. Em 1865, dei uma aula com modelos feitos de bolas de croqué. O carbono preto, o oxigênio vermelho e o nitrogênio azul vêm daí. Reconhece as cores?",
    f: ["Montei moléculas com bolas de croqué: carbono preto, oxigênio vermelho, nitrogênio azul.", "Separei as aminas em primárias, secundárias e terciárias."], cr: "Pintura de Heinrich von Angeli, 1890. " + PD },
  { id: "fischer", nome: "Emil Fischer", vida: "1852–1919 · Alemanha", u: ["amida", "outros-n", "aminoacidos", "principal", "nome-misto"], tom: [0.9, 1],
    fala: "Estudei açúcares, cafeína e proteínas. Percebi que os aminoácidos se ligam uns aos outros por uma amida, a ligação peptídica, e montei cadeias curtas no laboratório. Recebi o Nobel em 1902. Procure sempre quais grupos se encontram: é ali que a molécula cresce.",
    f: ["Mostrei que os aminoácidos se unem pela ligação peptídica.", "Estudei os açúcares e fabriquei cafeína no laboratório."], cr: "Fotografia do Atelier Victoria, 1895 (recorte). Wellcome Collection, CC BY 4.0, via Wikimedia Commons." },
  { id: "zeise", nome: "William Zeise", vida: "1789–1847 · Dinamarca", mundo: "s", u: ["tiol", "sulfeto", "dissulfeto", "sulfoxido", "sulfona", "sulfonico", "outros-s"], tom: [0.8, 0.92],
    fala: "Em 1834 preparei um líquido de cheiro terrível: o primeiro tiol. Ele se prendia ao mercúrio, por isso o chamei de mercaptan, do latim, captura o mercúrio. O enxofre fica abaixo do oxigênio na tabela periódica e se parece com ele. Prepare o nariz!",
    f: ["Preparei o primeiro tiol, de cheiro terrível, e vi que ele captura o mercúrio."], cr: "Retrato do início do século XIX. " + PD },
  { id: "julian", nome: "Percy Julian", vida: "1899–1975 · Estados Unidos", mundo: "mix", u: ["achar", "remedios"], tom: [0.85, 1],
    fala: "Sou neto de pessoas que foram escravizadas. Estudei mesmo quando as portas das universidades se fechavam para mim. Em 1935, sintetizei a fisostigmina, usada contra o glaucoma, e depois usei a soja para produzir hormônios em grande quantidade. Uma molécula com várias funções parece difícil, mas se lê um grupo de cada vez.",
    f: ["Sintetizei a fisostigmina, contra o glaucoma, e fiz hormônios a partir da soja."], cr: "Fotografia, cerca de 1950. " + PD },
  { id: "pasteur", nome: "Louis Pasteur", vida: "1822–1895 · França", mundo: "apr", u: ["efeitos", "espectro", "sintese"], tom: [0.85, 0.95],
    fala: "Antes das vacinas, fui químico. Em 1848, com uma pinça e uma lupa, separei cristais que eram imagens no espelho um do outro. As soluções giravam a luz para lados opostos. A mesma fórmula, duas formas. Neste mundo, os detalhes mudam tudo.",
    f: ["Separei com uma pinça cristais que eram imagens no espelho."], cr: "Fotografia de Paul Nadar, antes de 1895. " + PD }
];
export const doMundo = m => CIENTISTAS.find(c => c.mundo === m), daUnidade = u => CIENTISTAS.find(c => c.u.includes(u));
/* retratos que aparecem só na linha do tempo da primeira unidade (sem fala nem jogo) */
export const OUTROS_RETRATOS = [
  { id: "berzelius", nome: "Jöns Jacob Berzelius", vida: "1779–1848 · Suécia", cr: "Gravura publicada em Familj-Journalen, 1873. " + PD },
  { id: "couper", nome: "Archibald Scott Couper", vida: "1831–1892 · Escócia", cr: "Fotografia reproduzida por J. C. Irvine no Journal of Chemical Education, 1930. " + PD },
  { id: "lebel", nome: "Joseph Achille Le Bel", vida: "1847–1930 · França", cr: PD }
];
