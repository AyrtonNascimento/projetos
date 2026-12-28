/* OxigenoDados 3D · cientistas. fala: texto escrito para a plataforma, com base na história; não é citação.
   O Capítulo 11 não cita cientistas: os 10 nomes abaixo são marcos da química das funções oxigenadas, escolhidos para a
   plataforma e confirmados pela coordenação em 27/12/2026. Retratos só com licença livre conferida no Wikimedia Commons (27/12/2026).
   u: unidades da Jornada em que o cientista aparece; mundo: guia de um dos seis mundos. */
const PD = "Domínio público, via Wikimedia Commons.";
export const CIENTISTAS = [
  { id: "chevreul", nome: "Michel Eugène Chevreul", vida: "1786–1889 · França", mundo: "acidos", u: ["ester", "acido"], tom: [0.9, 0.95],
    fala: "Passei anos estudando gorduras de animais. Mostrei que, quando se faz sabão, a gordura se divide em ácidos graxos e glicerina, nome que eu mesmo dei a ela. O sabão é um sal desses ácidos: procure o estearato de sódio entre as moléculas.",
    f: ["Mostrei que o sabão é feito de sais de ácidos graxos.", "Dei nome à glicerina e a ácidos como o butírico."], cr: "Fotografia de Nadar, 1886. " + PD },
  { id: "dumas", nome: "Jean-Baptiste Dumas", vida: "1800–1884 · França", mundo: "hidroxilas", u: ["alcool"], tom: [0.85, 0.95],
    fala: "Em 1834, com Eugène Péligot, descobri a composição do espírito de madeira, o líquido que sai quando se aquece madeira sem ar. Era o metanol, o álcool de um só carbono. Compare o metanol com o etanol: a hidroxila é a mesma.",
    f: ["Com Péligot, identifiquei o metanol, o álcool de um carbono."], cr: "Gravura publicada em 1905. " + PD },
  { id: "wohler", nome: "Friedrich Wöhler", vida: "1800–1882 · Alemanha", u: ["formulas"], tom: [0.9, 0.95],
    fala: "Em 1832, com meu amigo Liebig, estudei o óleo de amêndoas amargas, o benzaldeído. Vimos que um mesmo grupo de átomos passava inteiro de uma substância para outra: do aldeído ao ácido benzoico. Abra os dois e compare o grupo ligado ao anel.",
    f: ["Com Liebig, segui o grupo benzoíla do benzaldeído ao ácido benzoico."], cr: "Litografia de Rudolph Hoffmann, 1856. " + PD },
  { id: "liebig", nome: "Justus von Liebig", vida: "1803–1873 · Alemanha", mundo: "carbonilas", u: ["aldeido", "cetona"], tom: [0.85, 0.95],
    fala: "Em 1835 dei nome aos aldeídos: a palavra vem de alcohol dehydrogenatus, o álcool que perdeu hidrogênio. Do etanol se tira o etanal. Também montei um dos primeiros laboratórios de ensino, onde os estudantes aprendiam fazendo.",
    f: ["Dei o nome aos aldeídos: álcool sem hidrogênio.", "Criei um laboratório onde os estudantes aprendiam fazendo."], cr: "Fotografia de Franz Hanfstaengl, cerca de 1867. " + PD },
  { id: "williamson", nome: "Alexander Williamson", vida: "1824–1904 · Reino Unido", u: ["eter"], tom: [0.85, 0.95],
    fala: "Por volta de 1850 mostrei como se monta um éter: um oxigênio preso a duas cadeias de carbono. Fiz isso juntando partes de moléculas conhecidas, e a reação ainda leva o meu nome. Compare o éter dietílico com o etanol: mesma família de átomos, propriedades bem diferentes.",
    f: ["Expliquei a estrutura dos éteres: R–O–R.", "A síntese de éteres que criei leva o meu nome."], cr: "Fotografia de Herbert Rose Barraud, antes de 1904. " + PD },
  { id: "wurtz", nome: "Charles Adolphe Wurtz", vida: "1817–1884 · França", u: ["alcool"], tom: [0.85, 0.95],
    fala: "Em 1856 preparei o etilenoglicol, um álcool com duas hidroxilas, uma em cada carbono. Foi o primeiro diol. Hoje ele está no fluido do radiador dos carros e no plástico PET. Repare como as duas hidroxilas fazem o ponto de ebulição subir.",
    f: ["Preparei o primeiro diol, o etilenoglicol."], cr: "Fotografia de Antoine Meyer, 1883. " + PD },
  { id: "pasteur", nome: "Louis Pasteur", vida: "1822–1895 · França", mundo: "sintese", u: ["principal", "achar"], tom: [0.85, 0.95],
    fala: "Em 1857 mostrei que a fermentação que azeda o leite é feita por seres vivos minúsculos. Eles produzem ácido lático. Outros transformam o açúcar em etanol. O ácido lático tem duas funções numa molécula só: procure a hidroxila e a carboxila.",
    f: ["Mostrei que a fermentação é feita por micro-organismos."], cr: "Fotografia de Paul Nadar, antes de 1895. " + PD },
  { id: "lister", nome: "Joseph Lister", vida: "1827–1912 · Reino Unido", u: ["fenol", "remedios"], tom: [0.85, 0.95],
    fala: "Em 1867 passei a lavar ferimentos, instrumentos e as mãos com ácido fênico, que hoje se chama fenol. As infecções depois das cirurgias caíram muito. O fenol é forte demais para a pele: hoje usamos antissépticos mais suaves.",
    f: ["Usei o fenol como antisséptico em cirurgias."], cr: "Fotografia de Herbert Rose Barraud, cerca de 1875. " + PD },
  { id: "butlerov", nome: "Aleksandr Butlerov", vida: "1828–1886 · Rússia", mundo: "cadeias", u: ["cadeias"], tom: [0.85, 0.95],
    fala: "Defendi que a ordem em que os átomos se ligam, a estrutura, decide como a substância se comporta. Em 1864 preparei o primeiro álcool terciário, o terc-butanol. O propan-1-ol e o propan-2-ol têm os mesmos átomos e são substâncias diferentes: é a estrutura.",
    f: ["Defendi a teoria da estrutura química.", "Preparei o primeiro álcool terciário."], cr: "Retrato de Antonina Rzhevskaya, 1887. " + PD },
  { id: "hofmann", nome: "August von Hofmann", vida: "1818–1892 · Alemanha", mundo: "ligacoes", u: ["ligacoes", "nomes"], tom: [0.8, 0.95],
    fala: "Em 1867 passei vapor de metanol sobre platina quente e obtive o metanal, o formaldeído. Também levei modelos de bolas para as aulas: carbono preto, oxigênio vermelho, hidrogênio branco. As cores dos modelos desta plataforma vêm daí.",
    f: ["Obtive o metanal a partir do metanol.", "Levei modelos de bolas coloridas para as aulas."], cr: "Pintura de Heinrich von Angeli, 1890. " + PD }
];
export const doMundo = m => CIENTISTAS.find(c => c.mundo === m), daUnidade = u => CIENTISTAS.find(c => c.u.includes(u));
export const OUTROS_RETRATOS = [];
