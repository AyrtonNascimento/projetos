/* RadioLab 3D · Jornada Nuclear · Mundo 3: Radioatividade. */
export default {
  conceito: {
    d: { x: "Um pedaço de minério de urânio, guardado numa gaveta escura, continua emitindo radiação dia e noite, sem pilha, sem luz e sem aquecimento. De onde vem essa energia?",
      q: "Qual é o seu palpite?", op: ["Do próprio núcleo, que se transforma", "Da luz que o minério absorveu antes", "De uma reação química com o ar"],
      r: "Do próprio núcleo. A radioatividade é a transformação espontânea de núcleos instáveis, que liberam energia na forma de partículas e radiação. Ela não depende de luz, de temperatura ou de ligações químicas." },
    o: ["Definir radioatividade", "Diferenciar fenômeno nuclear de fenômeno químico", "Reconhecer que o decaimento é espontâneo"],
    e: [
      { b: "txt", t: "<p><b>Radioatividade</b> é a emissão espontânea de partículas ou de radiação eletromagnética por núcleos instáveis. Ao emitir, o núcleo se transforma: muda de energia e, muitas vezes, vira outro elemento.</p>" },
      { b: "tab", h: "Química ou nuclear?", cab: ["", "Transformação química", "Transformação nuclear"], l: [["O que muda", "as ligações entre átomos (elétrons)", "o núcleo (prótons e nêutrons)"], ["O elemento muda?", "não", "pode mudar"], ["Energia típica por evento", "alguns elétron-volts (eV)", "milhares a milhões de eV (keV a MeV)"], ["Temperatura e pressão afetam?", "sim", "praticamente não"]] },
      { b: "alerta", h: "Radioatividade não é contágio", t: "Um objeto que recebeu radiação não fica radioativo por isso, na grande maioria dos casos. Fica radioativo o que contém radionuclídeos." }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "ra-226", h: "Um núcleo instável e suas emissões" }],
    i: [{ b: "tab", h: "Na base: o que a base registra", cab: ["Nuclídeo", "Decai por", "Meia-vida"], l: [["[[nome:ra-226]]", "[[modos:ra-226]]", "[[mv:ra-226]]"], ["[[nome:c-14]]", "[[modos:c-14]]", "[[mv:c-14]]"], ["[[nome:pb-206]]", "não decai (estável)", "—"]] }],
    x: [{ b: "classif", h: "Química ou nuclear?", cats: ["Transformação química", "Transformação nuclear"], l: [["Ferro enferrujando", 0], ["[[n:ra-226]] virando radônio-222", 1], ["Queima de gás de cozinha", 0], ["[[n:c-14]] virando nitrogênio-14", 1]], ok: "Isso: se o núcleo muda, é nuclear." }],
    a: [{ b: "cards", l: [["Detector de fumaça", "Muitos detectores usam uma fonte minúscula de amerício-241.", "🔥"], ["Calor da Terra", "Parte do calor interno do planeta vem do decaimento de urânio, tório e potássio-40.", "🌍"]] }],
    c: "Marie Curie criou a palavra radioatividade para descrever essa propriedade dos átomos, e não de uma substância em particular.",
    q: [
      { p: "Radioatividade é:", op: ["A emissão espontânea de radiação por núcleos instáveis", "Uma reação química com o oxigênio", "A luz emitida por materiais aquecidos"], c: 0, ex: "É um fenômeno do núcleo, espontâneo." },
      { p: "Aquecer uma amostra de [[n:ra-226]] muda a sua meia-vida?", op: ["Sim, acelera muito", "Praticamente não", "Sim, faz parar"], c: 1, ex: "O decaimento depende do núcleo, não da temperatura." },
      { p: "Numa transformação nuclear, o que muda?", op: ["Só as ligações entre átomos", "O núcleo, e o elemento pode mudar", "Nada"], c: 1, ex: "O núcleo se transforma; se Z muda, o elemento muda." }
    ],
    k: ["Radioatividade é a emissão espontânea de núcleos instáveis.", "É um fenômeno nuclear, não químico.", "O núcleo se transforma ao emitir."],
    g: [["Radioatividade", "Emissão espontânea de partículas ou radiação por núcleos instáveis."], ["Decaimento radioativo", "A transformação de um núcleo instável."]],
    ref: ["cnen", "atkins", "okuno"]
  },
  natural: {
    d: { x: "Você está exposto à radiação agora mesmo, sem nenhuma usina ou hospital por perto. De onde ela vem?",
      q: "Qual é o seu palpite?", op: ["Do solo, do ar, dos alimentos e do espaço", "Só do celular", "De lugar nenhum: não há radiação sem usina"],
      r: "Do solo, do ar (radônio), dos alimentos (potássio-40) e do espaço (raios cósmicos). É a radiação natural de fundo, presente desde a formação da Terra." },
    o: ["Identificar as fontes naturais de radioatividade", "Relacionar as séries naturais ao urânio e ao tório da crosta", "Reconhecer o radônio como fonte natural importante"],
    e: [
      { b: "txt", t: "<p>A <b>radioatividade natural</b> vem de radionuclídeos que existem na natureza: os que sobram da formação da Terra (com meias-vidas de bilhões de anos), os que esses geram nas séries de decaimento e os que se formam o tempo todo na atmosfera.</p>" },
      { b: "tab", h: "Fontes naturais", cab: ["Origem", "Exemplos da base", "Meia-vida"], l: [["Primordiais", "[[nome:u-238]], [[nome:th-232]], [[nome:k-40]]", "[[mv:u-238]], [[mv:th-232]], [[mv:k-40]]"], ["Filhos das séries", "[[nome:ra-226]], [[nome:rn-222]], [[nome:po-210]]", "[[mv:ra-226]], [[mv:rn-222]], [[mv:po-210]]"], ["Cosmogênicos", "[[nome:c-14]], [[nome:h-3]]", "[[mv:c-14]], [[mv:h-3]]"]] }
    ],
    v: [{ b: "serie", sid: "u238", h: "A série do urânio-238: radioatividade natural do solo" }],
    i: [{ b: "eq", h: "O radônio nasce do rádio", l: ["[[n:ra-226]] → [[n:rn-222]] + ⁴₂α"], nota: "O radônio é um gás: sai do solo e pode se acumular em ambientes fechados." }],
    x: [{ b: "emitir", id: "ra-226", em: "alfa", h: "Qual é o produto do rádio-226?" }],
    a: [{ b: "cards", l: [["Banana e potássio", "O potássio dos alimentos tem uma pequena fração de potássio-40, radioativo e natural.", "🍌"], ["Areias monazíticas", "Algumas praias brasileiras, como em Guarapari (ES), têm areia rica em tório, com radiação de fundo mais alta.", "🏖️"]] }],
    c: "O urânio-238 da crosta tem meia-vida parecida com a idade da Terra: cerca de metade do que existia na formação do planeta ainda está aqui.",
    q: [
      { p: "Qual é uma fonte natural de radiação?", op: ["O radônio do ar", "O forno de micro-ondas", "A rede Wi-Fi"], c: 0, ex: "O radônio-222 vem da série do urânio no solo. Micro-ondas e Wi-Fi são radiação não ionizante." },
      { p: "Por que ainda existe urânio-238 na Terra?", op: ["Porque ele não decai", "Porque sua meia-vida é de bilhões de anos", "Porque é fabricado nas usinas"], c: 1, ex: "Meia-vida de [[mv:u-238]]: ele decai muito devagar." },
      { p: "O carbono-14 se forma:", op: ["Na atmosfera, por ação dos raios cósmicos", "Só em laboratório", "No núcleo da Terra"], c: 0, ex: "Nêutrons dos raios cósmicos transformam nitrogênio-14 em carbono-14." }
    ],
    k: ["Há radioatividade natural no solo, no ar, nos alimentos e no espaço.", "Urânio, tório e potássio-40 são primordiais.", "O radônio é um gás natural da série do urânio."],
    g: [["Radiação de fundo", "Radiação natural a que todos estão expostos."], ["Primordial", "Radionuclídeo presente desde a formação da Terra."], ["Cosmogênico", "Formado pela ação dos raios cósmicos."]],
    ref: ["unscear", "cnen", "okuno"]
  },
  artificial: {
    d: { x: "Em 1934, um casal de cientistas bombardeou alumínio com partículas α. Quando pararam o bombardeio, o alumínio continuou emitindo radiação. O que aconteceu?",
      q: "Qual é o seu palpite?", op: ["Formaram um núcleo radioativo que não existia na amostra", "O alumínio guardou a radiação como uma esponja", "O aparelho estava com defeito"],
      r: "Formaram um núcleo radioativo novo, o fósforo-30. Irène e Frédéric Joliot-Curie descobriram assim a radioatividade artificial, e ganharam o Nobel de Química de 1935." },
    o: ["Definir radioatividade artificial", "Escrever uma reação nuclear induzida simples", "Citar radionuclídeos produzidos artificialmente"],
    e: [
      { b: "txt", t: "<p>Na <b>radioatividade artificial</b>, um núcleo estável é transformado em núcleo radioativo por uma reação nuclear provocada: bombardeio com partículas α, prótons ou nêutrons, em aceleradores ou reatores.</p>" },
      { b: "eq", h: "A reação dos Joliot-Curie", l: ["²⁷₁₃Al + ⁴₂α → ³⁰₁₅P + ¹₀n", "³⁰₁₅P → ³⁰₁₄Si + ⁰₊₁β"], nota: "O fósforo-30 não existe na natureza: decai por β⁺ em poucos minutos. Ele não está na base do RadioLab." },
      { b: "tab", h: "Radionuclídeos artificiais da base", cab: ["Nuclídeo", "Uso conhecido", "Meia-vida"], l: [["[[nome:co-60]]", "radioterapia, irradiação de alimentos", "[[mv:co-60]]"], ["[[nome:i-131]]", "tratamento da tireoide", "[[mv:i-131]]"], ["[[nome:f-18]]", "exame PET", "[[mv:f-18]]"], ["[[nome:am-241]]", "detector de fumaça", "[[mv:am-241]]"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "co-60,f-18", h: "Dois radionuclídeos artificiais" }],
    i: [{ b: "ex", h: "Exemplo resolvido: conferir a reação", p: "²⁷₁₃Al + ⁴₂α → ³⁰₁₅P + ¹₀n está balanceada?", l: ["Massa: 27 + 4 = 31 e 30 + 1 = 31.", "Carga: 13 + 2 = 15 e 15 + 0 = 15.", "Sim: A e Z se conservam."] }],
    x: [{ b: "calc", h: "Complete a reação", p: "Na reação ¹⁴₇N + ¹₀n → ¹⁴₆C + ¹₁p, que forma o carbono-14 na atmosfera, confira: qual é a soma dos números de massa de cada lado?", r: 15, rot: "Soma de A", ex: "14 + 1 = 15 e 14 + 1 = 15: a massa se conserva.", dica: "Some os números de cima: 14 + 1." }],
    a: [{ b: "cards", l: [["Medicina nuclear", "Quase todos os radionuclídeos usados em hospitais são artificiais, produzidos em reatores ou cíclotrons.", "🏥"], ["IPEN", "No Brasil, o Instituto de Pesquisas Energéticas e Nucleares (CNEN) produz radiofármacos.", "🇧🇷"]] }],
    c: "Irène Joliot-Curie era filha de Marie e Pierre Curie: a família reuniu cinco prêmios Nobel.",
    q: [
      { p: "Radioatividade artificial é:", op: ["Radioatividade de núcleos produzidos por reações provocadas", "Radioatividade falsa", "Radiação de aparelhos elétricos"], c: 0, ex: "O núcleo radioativo é criado por bombardeio, e então decai como qualquer outro." },
      { p: "Quem descobriu a radioatividade artificial?", op: ["Irène e Frédéric Joliot-Curie", "Wilhelm Röntgen", "Henri Becquerel"], c: 0, ex: "Em 1934, bombardeando alumínio com α." },
      { p: "Qual destes é usado em exames PET?", op: ["[[n:f-18]]", "[[n:pb-208]]", "[[n:u-238]]"], c: 0, ex: "O flúor-18 emite pósitrons e tem meia-vida de [[mv:f-18]]." }
    ],
    k: ["Núcleos radioativos podem ser produzidos por reações provocadas.", "Nas reações nucleares, A e Z se conservam.", "A medicina usa muitos radionuclídeos artificiais."],
    g: [["Radioatividade artificial", "Radioatividade de núcleos criados por reações nucleares provocadas."], ["Reação nuclear", "Transformação de núcleos por colisão com partículas."]],
    ref: ["nobel", "cnenAplic", "atkins"]
  },
  ionizante: {
    d: { x: "A luz do Sol aquece a pele; os raios X atravessam o corpo; o micro-ondas esquenta comida. Todas são radiação. Por que só algumas exigem cuidados especiais?",
      q: "Qual é o seu palpite?", op: ["Algumas têm energia para arrancar elétrons dos átomos", "Todas são igualmente perigosas", "Depende só da cor"],
      r: "Algumas têm energia suficiente para arrancar elétrons de átomos e moléculas: são as radiações ionizantes (α, β, γ, raios X, nêutrons). Podem danificar moléculas como o DNA." },
    o: ["Diferenciar radiação ionizante e não ionizante", "Classificar exemplos do cotidiano", "Relacionar ionização e efeito biológico"],
    e: [
      { b: "txt", t: "<p><b>Ionizar</b> é arrancar um elétron de um átomo, formando um íon. A radiação é <b>ionizante</b> quando cada partícula ou fóton tem energia para isso, a partir de cerca de 10 eV.</p>" },
      { b: "tab", cab: ["Ionizante", "Não ionizante"], l: [["α, β⁻, β⁺", "ondas de rádio, Wi-Fi, celular"], ["raios γ e raios X", "micro-ondas"], ["nêutrons", "infravermelho, luz visível"], ["ultravioleta mais energético (parte)", "ultravioleta menos energético"]], nota: "O ultravioleta fica na fronteira: as faixas mais energéticas já ionizam." },
      { b: "alerta", h: "Celular e Wi-Fi", t: "São radiações não ionizantes: não têm energia para arrancar elétrons nem tornam objetos radioativos." }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "co-60", h: "O cobalto-60 emite β⁻ e raios γ, ionizantes" }],
    i: [{ b: "lista", h: "O que a ionização faz no corpo", l: ["Quebra moléculas, inclusive o DNA, de forma direta.", "Forma radicais livres a partir da água, que atacam outras moléculas.", "As células reparam boa parte dos danos; o risco cresce com a dose."] }],
    x: [{ b: "classif", h: "Ionizante ou não?", cats: ["Ionizante", "Não ionizante"], l: [["Raios X do dentista", 0], ["Sinal de rádio FM", 1], ["Partícula α do [[n:po-210]]", 0], ["Micro-ondas do forno", 1], ["Raios γ do [[n:co-60]]", 0]], ok: "Isso: ionizante tem energia para arrancar elétrons." }],
    a: [{ b: "cards", l: [["Raios X", "Ionizantes, usados em doses baixas e controladas no diagnóstico.", "🦷"], ["Protetor solar", "Protege do ultravioleta, cuja faixa mais energética pode danificar o DNA da pele.", "🧴"]] }],
    c: "Os raios X foram descobertos por Wilhelm Röntgen em 1895, um ano antes da radioatividade.",
    q: [
      { p: "Radiação ionizante é a que:", op: ["Arranca elétrons de átomos", "Esquenta a comida", "Só existe em usinas"], c: 0, ex: "Ionizar é arrancar elétrons." },
      { p: "Qual é não ionizante?", op: ["Raios γ", "Ondas do Wi-Fi", "Partículas β⁻"], c: 1, ex: "Wi-Fi é onda de rádio: energia baixa demais para ionizar." },
      { p: "Por que a radiação ionizante pode causar dano biológico?", op: ["Porque quebra moléculas como o DNA", "Porque deixa o corpo magnético", "Porque esfria as células"], c: 0, ex: "A ionização quebra ligações e forma radicais livres." }
    ],
    k: ["Ionizante: energia para arrancar elétrons (α, β, γ, X, nêutrons).", "Não ionizante: rádio, micro-ondas, luz visível.", "O dano depende da dose."],
    g: [["Radiação ionizante", "Radiação com energia para arrancar elétrons de átomos."], ["Íon", "Átomo ou molécula com carga elétrica."]],
    ref: ["okuno", "cnen", "icrp103"]
  },
  historia: {
    d: { x: "Em 1896, um cientista guardou sais de urânio numa gaveta, sobre uma chapa fotográfica embrulhada em papel preto. Dias depois, a chapa estava manchada. O que ele descobriu?",
      q: "Qual é o seu palpite?", op: ["Que o urânio emite uma radiação própria, que atravessa o papel", "Que a chapa estava estragada", "Que o urânio brilha no escuro"],
      r: "Henri Becquerel descobriu que o urânio emite, por conta própria, uma radiação penetrante. Foi o início do estudo da radioatividade." },
    o: ["Descrever as principais descobertas da história da radioatividade", "Relacionar cientistas e descobertas", "Perceber a ciência como construção coletiva"],
    e: [
      { b: "linha", h: "Linha do tempo", l: [["1895", "Röntgen descobre os raios X."], ["1896", "Becquerel descobre a radiação do urânio."], ["1898", "Marie e Pierre Curie descobrem o polônio e o rádio."], ["1899", "Rutherford distingue as radiações α e β."], ["1902", "Rutherford e Soddy explicam o decaimento como transmutação de elementos."], ["1911", "Rutherford propõe o núcleo atômico."], ["1913", "Soddy e Fajans formulam as leis do deslocamento radioativo."], ["1932", "Chadwick descobre o nêutron."], ["1934", "Irène e Frédéric Joliot-Curie descobrem a radioatividade artificial."], ["1938–1939", "Hahn e Strassmann observam a fissão; Meitner e Frisch a explicam."]] },
      { b: "link", t: "Conhecer os cientistas", href: "#/cientistas", d: "Biografias, contribuições e o jogo Quem fez essa descoberta?" }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "u-238,ra-226,po-210", h: "Urânio, rádio e polônio: os primeiros estudados" }],
    i: [{ b: "ordenar", h: "Coloque em ordem cronológica", l: ["Raios X (Röntgen)", "Radiação do urânio (Becquerel)", "Polônio e rádio (Curie)", "Núcleo atômico (Rutherford)", "Nêutron (Chadwick)", "Fissão nuclear (Hahn, Strassmann, Meitner e Frisch)"], ok: "Ordem certa: 1895, 1896, 1898, 1911, 1932, 1938.", dica: "Os raios X vieram primeiro; a fissão, por último." }],
    x: [{ b: "classif", h: "Quem descobriu?", cats: ["Becquerel", "Marie e Pierre Curie", "Chadwick"], l: [["A radiação do urânio", 0], ["O polônio", 1], ["O nêutron", 2], ["O rádio", 1]], ok: "Isso." }],
    a: [{ b: "cards", l: [["Unidades com nomes", "O becquerel (Bq) mede atividade; o curie (Ci) é a unidade antiga.", "📏"], ["Elementos com nomes", "Cúrio, rutherfórdio, meitnério e férmio homenageiam cientistas da radioatividade.", "🧪"]] }],
    c: "O polônio recebeu esse nome em homenagem à Polônia, país natal de Marie Curie, que na época não existia como Estado independente.",
    q: [
      { p: "Quem descobriu a radiação do urânio, em 1896?", op: ["Henri Becquerel", "Marie Curie", "Ernest Rutherford"], c: 0, ex: "Becquerel, com as chapas fotográficas." },
      { p: "Quais elementos o casal Curie descobriu em 1898?", op: ["Polônio e rádio", "Urânio e tório", "Hélio e neônio"], c: 0, ex: "Polônio e rádio, separados de minério de urânio." },
      { p: "Quem descobriu o nêutron?", op: ["James Chadwick, em 1932", "Röntgen, em 1895", "Soddy, em 1913"], c: 0, ex: "Chadwick, em 1932; Nobel de Física de 1935." }
    ],
    k: ["Becquerel (1896) descobriu a radiação do urânio.", "Os Curie descobriram o polônio e o rádio.", "Rutherford, Soddy, Chadwick e os Joliot-Curie explicaram o núcleo e suas transformações."],
    g: [["Transmutação", "Transformação de um elemento em outro."]],
    ref: ["nobel", "soddy", "atkins"]
  },
  transformacoes: {
    d: { x: "O urânio-238 decai e vira tório-234. O tório também decai, e assim por diante. Quando isso para?",
      q: "Qual é o seu palpite?", op: ["Quando se chega a um núcleo estável", "Nunca para", "Quando acaba o urânio do planeta"],
      r: "Para quando se chega a um núcleo estável. Na série do urânio-238, o fim é o chumbo-206, depois de 8 emissões α e 6 β⁻." },
    o: ["Descrever o decaimento como transformação de um núcleo em outro", "Identificar núcleo-pai e núcleo-filho", "Reconhecer o fim estável de uma cadeia"],
    e: [
      { b: "txt", t: "<p>No decaimento, o núcleo que decai é o <b>núcleo-pai</b>; o que se forma é o <b>núcleo-filho</b>. Se o filho também for instável, ele decai, formando uma <b>cadeia</b> ou <b>série radioativa</b>, até um núcleo estável.</p>" },
      { b: "eq", h: "Os primeiros passos da série do urânio", l: ["[[n:u-238]] → [[n:th-234]] + ⁴₂α", "[[n:th-234]] → [[n:pa-234m]] + ⁰₋₁β", "[[n:pa-234m]] → [[n:u-234]] + ⁰₋₁β"] },
      { b: "tab", h: "Fins estáveis das séries", cab: ["Série", "Começa em", "Termina em"], l: [["Urânio (4n + 2)", "[[nome:u-238]]", "[[nome:pb-206]]"], ["Actínio (4n + 3)", "[[nome:u-235]]", "[[nome:pb-207]]"], ["Tório (4n)", "[[nome:th-232]]", "[[nome:pb-208]]"], ["Netúnio (4n + 1)", "[[nome:np-237]]", "[[nome:bi-209]] (quase estável) → [[nome:tl-205]]"]] }
    ],
    v: [{ b: "serie", sid: "u238" }, { b: "3d", cena: "serie", sid: "u238", h: "A série do urânio em 3D" }],
    i: [{ b: "balanco", de: "u-238", para: "pb-206" }],
    x: [{ b: "emitir", id: "th-234", em: "betaMenos" }],
    a: [{ b: "link", t: "Montar uma cadeia no Construtor", href: "#/construtor", d: "Escolha as emissões passo a passo e compare com a série documentada." }],
    c: "Num minério de urânio antigo, todos os membros da série existem ao mesmo tempo, cada um na quantidade que corresponde à sua meia-vida.",
    q: [
      { p: "Num decaimento, o núcleo que se forma é o:", op: ["Núcleo-filho", "Núcleo-pai", "Núcleo-avô"], c: 0, ex: "Pai decai, filho se forma." },
      { p: "Uma série radioativa termina:", op: ["Num núcleo estável", "Num núcleo de hidrogênio", "Nunca"], c: 0, ex: "Termina quando o núcleo formado é estável." },
      { p: "Qual é o fim estável da série do [[n:th-232]]?", op: ["[[n:pb-208]]", "[[n:pb-206]]", "[[n:u-238]]"], c: 0, ex: "A série do tório termina no chumbo-208." }
    ],
    k: ["O núcleo-pai decai e forma o núcleo-filho.", "Filhos instáveis decaem de novo: é uma série.", "A série termina num núcleo estável."],
    g: [["Núcleo-pai", "O núcleo que decai."], ["Núcleo-filho", "O núcleo que se forma no decaimento."], ["Série radioativa", "Sequência de decaimentos até um núcleo estável."]],
    ref: ["soddy", "iaea", "atkins"]
  }
};
