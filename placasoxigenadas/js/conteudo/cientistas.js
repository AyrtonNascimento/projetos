/* PlacasLab 3D · cientistas. fala: texto escrito para a plataforma, com base na história; não é citação.
   O material do jogo não cita cientistas: estes sete vêm do OxigenoDados 3D (retratos com licença livre conferida no
   Wikimedia Commons em 27/12/2026). A lista para este projeto aguarda a confirmação da coordenação. */
const PD = "Domínio público, via Wikimedia Commons.";
export const CIENTISTAS = [
  { id: "chevreul", nome: "Michel Eugène Chevreul", vida: "1786–1889 · França", tom: [0.9, 0.95],
    fala: "Passei anos estudando gorduras de animais. Mostrei que, quando se faz sabão, a gordura se divide em ácidos graxos e glicerina, nome que eu mesmo dei a ela. O sabão é um sal desses ácidos. Procure a placa do sal e o glicerol entre as moléculas.",
    f: ["Mostrei que o sabão é feito de sais de ácidos graxos.", "Dei nome à glicerina e a ácidos como o butírico."], cr: "Fotografia de Nadar, 1886. " + PD },
  { id: "dumas", nome: "Jean-Baptiste Dumas", vida: "1800–1884 · França", tom: [0.85, 0.95],
    fala: "Em 1834, com Eugène Péligot, descobri a composição do espírito de madeira, o líquido que sai quando se aquece madeira sem ar. Era o metanol, o álcool de um só carbono. A placa MET guarda esse carbono só. Troque por ET e você tem o etanol: a hidroxila é a mesma.",
    f: ["Com Péligot, identifiquei o metanol, o álcool de um carbono."], cr: "Gravura publicada em 1905. " + PD },
  { id: "liebig", nome: "Justus von Liebig", vida: "1803–1873 · Alemanha", tom: [0.85, 0.95],
    fala: "Em 1835 dei nome aos aldeídos: a palavra vem de alcohol dehydrogenatus, o álcool que perdeu hidrogênio. Do etanol se tira o etanal. Também montei um dos primeiros laboratórios de ensino, onde os estudantes aprendiam fazendo.",
    f: ["Dei o nome aos aldeídos: álcool sem hidrogênio.", "Criei um laboratório onde os estudantes aprendiam fazendo."], cr: "Fotografia de Franz Hanfstaengl, cerca de 1867. " + PD },
  { id: "williamson", nome: "Alexander Williamson", vida: "1824–1904 · Reino Unido", tom: [0.85, 0.95],
    fala: "Por volta de 1850 mostrei como se monta um éter: um oxigênio preso a duas cadeias de carbono. Fiz isso juntando partes de moléculas conhecidas, e a reação ainda leva o meu nome. Compare o éter dietílico com o etanol: mesma família de átomos, propriedades bem diferentes.",
    f: ["Expliquei a estrutura dos éteres: R–O–R.", "A síntese de éteres que criei leva o meu nome."], cr: "Fotografia de Herbert Rose Barraud, antes de 1904. " + PD },
  { id: "lister", nome: "Joseph Lister", vida: "1827–1912 · Reino Unido", tom: [0.85, 0.95],
    fala: "Em 1867 passei a lavar ferimentos, instrumentos e as mãos com ácido fênico, que hoje se chama fenol. As infecções depois das cirurgias caíram muito. O fenol é forte demais para a pele: hoje usamos antissépticos mais suaves.",
    f: ["Usei o fenol como antisséptico em cirurgias."], cr: "Fotografia de Herbert Rose Barraud, cerca de 1875. " + PD },
  { id: "butlerov", nome: "Aleksandr Butlerov", vida: "1828–1886 · Rússia", tom: [0.85, 0.95],
    fala: "Defendi que a ordem em que os átomos se ligam, a estrutura, decide como a substância se comporta. Em 1864 preparei o primeiro álcool terciário, o terc-butanol. Compare com o isobutanol, a estrutura 3 do jogo: os mesmos átomos, outra substância. É a estrutura.",
    f: ["Defendi a teoria da estrutura química.", "Preparei o primeiro álcool terciário."], cr: "Retrato de Antonina Rzhevskaya, 1887. " + PD },
  { id: "hofmann", nome: "August von Hofmann", vida: "1818–1892 · Alemanha", tom: [0.8, 0.95],
    fala: "Em 1867 passei vapor de metanol sobre platina quente e obtive o metanal, o formaldeído. Também levei modelos de bolas para as aulas: carbono preto, oxigênio vermelho, hidrogênio branco. As cores dos modelos desta plataforma vêm daí.",
    f: ["Obtive o metanal a partir do metanol.", "Levei modelos de bolas coloridas para as aulas."], cr: "Pintura de Heinrich von Angeli, 1890. " + PD }
];
export const OUTROS_RETRATOS = [];
