/* RadioLab 3D · Jornada Nuclear · Mundo 2: O universo nuclear. Dados de nuclídeos pelos marcadores [[...]]. */
export default {
  nucleo: {
    d: { x: "No núcleo do urânio, 92 prótons, todos positivos, estão espremidos num espaço minúsculo. Cargas iguais se repelem. Por que o núcleo não explode?",
      q: "Qual é o seu palpite?", op: ["Os elétrons seguram os prótons", "Existe uma força de atração mais forte que a repulsão, entre núcleons muito próximos", "Os prótons ficam parados e não se repelem"],
      r: "Existe a força nuclear forte: ela atrai prótons e nêutrons quando estão muito próximos (cerca de 10⁻¹⁵ m) e, nessa distância, vence a repulsão elétrica. Mas ela tem alcance curto; em núcleos muito grandes, a repulsão acumulada pesa, e muitos desses núcleos são instáveis." },
    o: ["Descrever a composição do núcleo", "Comparar a força nuclear forte com a repulsão elétrica", "Relacionar o tamanho do núcleo com o número de núcleons"],
    e: [
      { b: "txt", t: "<p>O núcleo reúne os <b>núcleons</b>: prótons e nêutrons. Duas forças agem ali:</p>" },
      { b: "tab", cab: ["Força", "Entre quem", "Efeito", "Alcance"], l: [["Elétrica (coulombiana)", "prótons", "repulsão", "longo: age entre todos os prótons do núcleo"], ["Nuclear forte", "prótons e nêutrons", "atração", "curtíssimo: só entre vizinhos, cerca de 10⁻¹⁵ m"]] },
      { b: "txt", t: "<p>Num núcleo pequeno, a atração nuclear ganha com folga. Num núcleo grande, cada próton é repelido por todos os outros, mas só é atraído pelos vizinhos: por isso os núcleos mais pesados precisam de muitos nêutrons, e acima do bismuto nenhum é estável.</p>" },
      { b: "txt", t: "<p>O raio do núcleo cresce com a raiz cúbica do número de massa: R ≈ 1,2 × 10⁻¹⁵ m × A^(1/3). A densidade do núcleo é quase a mesma em todos os núcleos, cerca de 2 × 10¹⁷ kg/m³.</p>", min: 3 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "c-14,u-238", h: "Um núcleo pequeno e um grande" }, { b: "txt", t: "<p class=\"dica\">Compare o carbono-14 (14 núcleons) com o urânio-238 (238 núcleons). Use os botões de exemplo acima do 3D.</p>" }],
    i: [{ b: "tab", h: "Núcleons e estabilidade na base", cab: ["Nuclídeo", "Z", "N", "Estável?"], l: [["[[nome:pb-208]]", "[[Z:pb-208]]", "[[N:pb-208]]", "sim"], ["[[nome:bi-209]]", "[[Z:bi-209]]", "[[N:bi-209]]", "não: meia-vida [[mv:bi-209]]"], ["[[nome:po-210]]", "[[Z:po-210]]", "[[N:po-210]]", "não: [[mv:po-210]]"], ["[[nome:u-238]]", "[[Z:u-238]]", "[[N:u-238]]", "não: [[mv:u-238]]"]], nota: "Acima do chumbo, todos decaem, alguns muito devagar." }],
    x: [{ b: "classif", h: "Atração ou repulsão?", cats: ["Atração nuclear forte", "Repulsão elétrica"], l: [["Dois prótons vizinhos no núcleo, pela força nuclear", 0], ["Dois prótons em lados opostos de um núcleo grande", 1], ["Um próton e um nêutron vizinhos", 0], ["Dois nêutrons vizinhos", 0]], ok: "Isso: a força nuclear atrai todos os núcleons vizinhos; a elétrica só repele prótons." }],
    a: [{ b: "cards", l: [["Estrelas de nêutrons", "Restos de estrelas com a densidade de um núcleo atômico: uma colher de chá pesaria bilhões de toneladas.", "✨"], ["Por que há poucos elementos pesados", "Núcleos muito grandes são instáveis, e quase todos os acima do chumbo decaem.", "⚖️"]] }],
    c: "Toda a matéria de um corpo humano, se os núcleos fossem espremidos sem espaço vazio, caberia num grão de poeira.",
    q: [
      { p: "O que mantém os prótons juntos no núcleo?", op: ["A força nuclear forte", "A atração dos elétrons", "A gravidade"], c: 0, ex: "A força nuclear forte atrai núcleons muito próximos e vence a repulsão elétrica nessa distância." },
      { p: "Por que núcleos pesados precisam de mais nêutrons?", op: ["Porque os nêutrons têm carga negativa", "Porque os nêutrons somam atração nuclear sem somar repulsão elétrica", "Porque os nêutrons pesam menos"], c: 1, ex: "O nêutron é atraído pela força nuclear, mas não tem carga: ajuda a segurar sem aumentar a repulsão." },
      { p: "A força nuclear forte tem alcance:", op: ["Muito curto, cerca de 10⁻¹⁵ m", "Infinito, como a gravidade", "Do tamanho do átomo"], c: 0, ex: "Ela só age entre núcleons vizinhos." }
    ],
    k: ["O núcleo tem prótons e nêutrons (núcleons).", "A força nuclear forte atrai núcleons próximos e vence a repulsão elétrica.", "Núcleos muito grandes tendem a ser instáveis."],
    g: [["Força nuclear forte", "Atração entre núcleons, de alcance muito curto."], ["Repulsão coulombiana", "Repulsão elétrica entre cargas iguais."]],
    ref: ["krane", "okuno", "atkins"]
  },
  isotopos: {
    d: { x: "O urânio-235 é usado em usinas nucleares e o urânio-238 é o mais abundante na natureza. Os dois são urânio?",
      q: "Qual é o seu palpite?", op: ["Sim: mesmo número de prótons", "Não: números de massa diferentes são elementos diferentes", "Só um deles é urânio de verdade"],
      r: "Sim. Os dois têm 92 prótons: são isótopos do urânio. Diferem nos nêutrons (143 e 146) e, por isso, no número de massa e nas propriedades nucleares." },
    o: ["Definir isótopos", "Reconhecer isótopos pela notação", "Explicar por que isótopos têm a mesma química"],
    e: [
      { b: "txt", t: "<p><b>Isótopos</b> são átomos do <b>mesmo elemento</b> (mesmo Z) com <b>números de massa diferentes</b> (N diferente). Têm praticamente a mesma química, porque a química depende dos elétrons, e os elétrons dependem de Z.</p>" },
      { b: "tab", h: "Isótopos do urânio na base", cab: ["Nuclídeo", "Z", "N", "A", "Meia-vida"], l: [["[[nome:u-238]]", "[[Z:u-238]]", "[[N:u-238]]", "[[A:u-238]]", "[[mv:u-238]]"], ["[[nome:u-235]]", "[[Z:u-235]]", "[[N:u-235]]", "[[A:u-235]]", "[[mv:u-235]]"], ["[[nome:u-234]]", "[[Z:u-234]]", "[[N:u-234]]", "[[A:u-234]]", "[[mv:u-234]]"]] },
      { b: "txt", t: "<p>O hidrogênio tem três isótopos com nome próprio: prótio (¹H), deutério (²H) e trítio ([[n:h-3]], radioativo).</p>" }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "u-238,u-235", h: "Dois isótopos do urânio" }],
    i: [{ b: "classif", h: "São isótopos entre si?", cats: ["São isótopos", "Não são isótopos"], l: [["[[n:u-238]] e [[n:u-235]]", 0], ["[[n:pb-214]] e [[n:bi-214]]", 1, "mesmo A, Z diferente"], ["[[n:pb-210]] e [[n:pb-206]]", 0], ["[[n:c-14]] e Nitrogênio-14", 1, "Z diferente"]], ok: "Isso: isótopos têm o mesmo Z." }],
    x: [{ b: "anz", h: "Isótopos do chumbo", ids: ["pb-206", "pb-210", "pb-214"] }],
    a: [{ b: "cards", l: [["Enriquecimento de urânio", "Usinas usam urânio com mais U-235 que o natural. Como a química é igual, a separação usa a pequena diferença de massa.", "🏭"], ["Água pesada", "Água com deutério no lugar do hidrogênio comum: mesma química, mas um pouco mais densa.", "💧"]] }],
    c: "A palavra isótopo foi criada por Frederick Soddy em 1913: em grego, quer dizer \"mesmo lugar\", porque os isótopos ocupam a mesma casa na tabela periódica.",
    q: [
      { p: "Isótopos têm o mesmo:", op: ["Número de massa", "Número atômico", "Número de nêutrons"], c: 1, ex: "Isótopos: mesmo Z, A e N diferentes." },
      { p: "Por que isótopos têm a mesma química?", op: ["Porque têm a mesma massa", "Porque têm o mesmo número de elétrons no átomo neutro", "Porque têm o mesmo número de nêutrons"], c: 1, ex: "Mesmo Z, mesmos elétrons no átomo neutro, mesma química." },
      { p: "Qual par é de isótopos?", op: ["[[n:pb-210]] e [[n:bi-210]]", "[[n:pb-210]] e [[n:pb-206]]", "[[n:bi-214]] e [[n:po-214]]"], c: 1, ex: "Os dois são chumbo (Z = 82); os outros pares têm o mesmo A." }
    ],
    k: ["Isótopos: mesmo Z, A diferente.", "Isótopos têm a mesma química.", "As propriedades nucleares (estabilidade, meia-vida) mudam de um isótopo para outro."],
    g: [["Isótopos", "Átomos do mesmo elemento com números de massa diferentes."]],
    ref: ["atkins", "brown", "soddy", "iaea"]
  },
  isobaros: {
    d: { x: "Na série do urânio, aparecem o chumbo-214, o bismuto-214 e o polônio-214. O que eles têm em comum?",
      q: "Qual é o seu palpite?", op: ["O mesmo número de prótons", "O mesmo número de massa", "O mesmo número de nêutrons"],
      r: "O mesmo número de massa, 214. São isóbaros. Um vira o outro por emissão β⁻, que muda Z sem mudar A." },
    o: ["Definir isóbaros", "Relacionar isóbaros e emissão β", "Reconhecer isóbaros nas séries"],
    e: [
      { b: "txt", t: "<p><b>Isóbaros</b> são nuclídeos de elementos diferentes com o <b>mesmo número de massa</b> (A). Têm Z diferente e N diferente, mas a soma Z + N é igual.</p>" },
      { b: "eq", h: "Isóbaros ligados por β⁻", l: ["[[n:pb-214]] → [[n:bi-214]] + ⁰₋₁β", "[[n:bi-214]] → [[n:po-214]] + ⁰₋₁β"], nota: "Na β⁻, A não muda: o produto é sempre isóbaro do núcleo de origem." }
    ],
    v: [{ b: "serie", sid: "u238", h: "Procure os isóbaros de A = 214 e A = 210 no diagrama" }],
    i: [{ b: "tab", h: "Isóbaros na base", cab: ["A", "Nuclídeos"], l: [["214", "[[nome:pb-214]], [[nome:bi-214]], [[nome:po-214]]"], ["210", "[[nome:tl-210]], [[nome:pb-210]], [[nome:bi-210]], [[nome:po-210]]"], ["212", "[[nome:pb-212]], [[nome:bi-212]], [[nome:po-212]]"]] }],
    x: [{ b: "classif", h: "Isótopos ou isóbaros?", cats: ["Isótopos", "Isóbaros", "Nenhum dos dois"], l: [["[[n:pb-210]] e [[n:bi-210]]", 1], ["[[n:pb-210]] e [[n:pb-214]]", 0], ["[[n:u-238]] e [[n:th-234]]", 2, "A e Z diferentes"], ["[[n:bi-212]] e [[n:po-212]]", 1]], ok: "Isso: mesmo Z, isótopos; mesmo A, isóbaros." }],
    a: [{ b: "cards", l: [["Radônio e seus filhos", "O radônio-222 do ar dá origem a isóbaros de A = 214 e 210, importantes na exposição em casas mal ventiladas.", "🏠"], ["Medicina", "O tecnécio-99m (usado em exames) vem do decaimento β⁻ do molibdênio-99: são isóbaros.", "🩺"]] }],
    c: "Isóbaro vem do grego: \"mesmo peso\".",
    q: [
      { p: "Isóbaros têm o mesmo:", op: ["Z", "A", "N"], c: 1, ex: "Isóbaros: mesmo A, Z diferente." },
      { p: "Qual emissão liga dois isóbaros?", op: ["α", "β⁻", "Nenhuma"], c: 1, ex: "A β⁻ (e também a β⁺ e a captura) muda Z sem mudar A." },
      { p: "[[n:pb-212]] e [[n:bi-212]] são:", op: ["Isótopos", "Isóbaros", "Isótonos"], c: 1, ex: "Mesmo A (212), Z diferente (82 e 83)." }
    ],
    k: ["Isóbaros: mesmo A, Z diferente.", "β⁻, β⁺ e captura eletrônica ligam isóbaros."],
    g: [["Isóbaros", "Nuclídeos com o mesmo número de massa e Z diferente."]],
    ref: ["atkins", "brown", "iaea"]
  },
  isotonos: {
    d: { x: "O [[n:pb-208]] e o [[n:bi-209]] têm Z e A diferentes. Ainda assim, algo no núcleo deles é igual. O quê?",
      q: "Qual é o seu palpite?", op: ["O número de nêutrons", "O número de prótons", "Nada"],
      r: "O número de nêutrons: os dois têm 126. São isótonos." },
    o: ["Definir isótonos", "Calcular N para comparar nuclídeos", "Diferenciar isótopos, isóbaros e isótonos"],
    e: [
      { b: "txt", t: "<p><b>Isótonos</b> são nuclídeos com o <b>mesmo número de nêutrons</b> (N) e Z diferente.</p>" },
      { b: "tab", h: "Isótonos com N = 126 na base", cab: ["Nuclídeo", "Z", "N", "A"], l: [["[[nome:hg-206]]", "[[Z:hg-206]]", "[[N:hg-206]]", "[[A:hg-206]]"], ["[[nome:tl-207]]", "[[Z:tl-207]]", "[[N:tl-207]]", "[[A:tl-207]]"], ["[[nome:pb-208]]", "[[Z:pb-208]]", "[[N:pb-208]]", "[[A:pb-208]]"], ["[[nome:bi-209]]", "[[Z:bi-209]]", "[[N:bi-209]]", "[[A:bi-209]]"], ["[[nome:po-210]]", "[[Z:po-210]]", "[[N:po-210]]", "[[A:po-210]]"]] },
      { b: "mapa", h: "Para não confundir", c: "Comparando dois nuclídeos", l: [["Isótopos", "mesmo Z (P de prótons)"], ["Isóbaros", "mesmo A (A de massa)"], ["Isótonos", "mesmo N (N de nêutrons)"]] },
      { b: "prof", t: "Um truque usado em sala: isóto<b>P</b>os, mesmo número de <b>P</b>rótons; isóto<b>N</b>os, mesmo número de <b>N</b>êutrons; isó<b>B</b>aros, mesma massa (barys, \"pesado\").", min: 3 }
    ],
    v: [{ b: "nuc", id: "pb-208" }, { b: "nuc", id: "bi-209" }],
    i: [{ b: "txt", t: "<p>126 é um dos <b>números mágicos</b> de nêutrons (2, 8, 20, 28, 50, 82 e 126): núcleos com esses números são especialmente estáveis. O [[n:pb-208]] tem 82 prótons e 126 nêutrons, dois números mágicos.</p>", min: 2 }],
    x: [{ b: "classif", h: "Isótopos, isóbaros ou isótonos?", cats: ["Isótopos", "Isóbaros", "Isótonos"], l: [["[[n:pb-208]] e [[n:bi-209]]", 2], ["[[n:u-235]] e [[n:u-238]]", 0], ["[[n:po-210]] e [[n:pb-210]]", 1], ["[[n:hg-206]] e [[n:tl-207]]", 2]], ok: "Ótimo: mesmo Z, A ou N." }],
    a: [{ b: "cards", l: [["Números mágicos", "Explicam por que o chumbo-208 é o fim estável da série do tório.", "🎩"]] }],
    c: "O modelo de camadas do núcleo, que explica os números mágicos, deu o Nobel de Física de 1963 a Maria Goeppert Mayer e J. Hans D. Jensen.",
    q: [
      { p: "Isótonos têm o mesmo:", op: ["Z", "A", "N"], c: 2, ex: "Isótonos: mesmo número de nêutrons." },
      { p: "[[n:po-210]] e [[n:pb-208]] são isótonos porque:", op: ["Os dois têm 126 nêutrons", "Os dois têm A = 210", "Os dois são chumbo"], c: 0, ex: "210 − 84 = 126 e 208 − 82 = 126." },
      { p: "[[n:po-210]] e [[n:pb-210]] são:", op: ["Isótopos", "Isóbaros", "Isótonos"], c: 1, ex: "Mesmo A = 210, Z diferente." }
    ],
    k: ["Isótonos: mesmo N, Z diferente.", "Isótopos (Z), isóbaros (A), isótonos (N)."],
    g: [["Isótonos", "Nuclídeos com o mesmo número de nêutrons."], ["Números mágicos", "Números de prótons ou nêutrons que dão estabilidade extra: 2, 8, 20, 28, 50, 82, 126."]],
    ref: ["krane", "nobel", "iaea"]
  },
  nuclideos: {
    d: { x: "Existem cerca de 118 elementos conhecidos, mas mais de 3 mil nuclídeos já foram identificados. Como pode haver tantos?",
      q: "Qual é o seu palpite?", op: ["Cada elemento tem vários isótopos", "Os números foram inventados", "Cada nuclídeo é um elemento novo"],
      r: "Cada elemento tem vários isótopos, com números diferentes de nêutrons. Cada combinação de Z e N é um nuclídeo; a maioria é instável, ou seja, radionuclídeo." },
    o: ["Definir nuclídeo e radionuclídeo", "Diferenciar elemento, isótopo, nuclídeo e radionuclídeo", "Ler a ficha de um nuclídeo na base"],
    e: [
      { b: "tab", h: "Quatro palavras", cab: ["Termo", "O que é", "Exemplo"], l: [["Elemento", "todos os átomos com o mesmo Z", "o carbono (Z = 6)"], ["Isótopo", "uma das variedades de um elemento, pelo A", "carbono-14 é um isótopo do carbono"], ["Nuclídeo", "um núcleo definido por Z, N (e o estado de energia)", "[[n:c-14]]"], ["Radionuclídeo", "nuclídeo instável, que decai", "[[n:c-14]], meia-vida [[mv:c-14]]"]] },
      { b: "txt", t: "<p>Há também os <b>isômeros nucleares</b>: o mesmo núcleo num estado de energia mais alto, que dura um tempo mensurável. O [[n:pa-234m]] é um deles, com meia-vida de [[mv:pa-234m]].</p>", min: 1 }
    ],
    v: [{ b: "3d", cena: "carta", h: "A carta dos nuclídeos da base em 3D" }, { b: "link", t: "Abrir a lista de radionuclídeos", href: "#/nuclideos", d: "A base do RadioLab tem 76 nuclídeos, com a fonte em cada um." }],
    i: [{ b: "tab", h: "Estáveis e instáveis do chumbo", cab: ["Nuclídeo", "Estável?", "Meia-vida"], l: [["[[nome:pb-206]]", "sim", "—"], ["[[nome:pb-207]]", "sim", "—"], ["[[nome:pb-208]]", "sim", "—"], ["[[nome:pb-210]]", "não", "[[mv:pb-210]]"], ["[[nome:pb-214]]", "não", "[[mv:pb-214]]"]] }],
    x: [{ b: "classif", h: "Qual palavra cabe?", cats: ["Elemento", "Nuclídeo", "Radionuclídeo"], l: [["O ferro, de modo geral", 0], ["[[n:pb-208]] (estável)", 1], ["[[n:i-131]] (decai em dias)", 2], ["O urânio, de modo geral", 0], ["[[n:co-60]]", 2]], ok: "Isso: radionuclídeo é um nuclídeo que decai." }],
    a: [{ b: "cards", l: [["Radiofármacos", "Cada exame usa um radionuclídeo escolhido pela meia-vida e pela radiação.", "💉"], ["Carta dos nuclídeos", "Os físicos organizam todos os nuclídeos num gráfico de N por Z, a carta dos nuclídeos.", "🗺️"]] }],
    c: "O bismuto-209 foi considerado estável até 2003, quando se mediu sua meia-vida: cerca de um bilhão de vezes a idade do Universo.",
    q: [
      { p: "Radionuclídeo é:", op: ["Qualquer elemento químico", "Um nuclídeo instável, que decai", "Um isótopo estável"], c: 1, ex: "Radionuclídeo é um nuclídeo que sofre decaimento radioativo." },
      { p: "Qual é um radionuclídeo?", op: ["[[n:pb-206]]", "[[n:pb-208]]", "[[n:co-60]]"], c: 2, ex: "O cobalto-60 decai por β⁻ com meia-vida de [[mv:co-60]]; os dois chumbos são estáveis." },
      { p: "Qual destas palavras quer dizer \"todos os átomos com o mesmo número de prótons\"?", op: ["Elemento", "Radionuclídeo", "Isômero"], c: 0, ex: "Elemento é o conjunto dos átomos com o mesmo Z, como o carbono." },
      { p: "O [[n:pa-234m]] e o [[n:pa-234]] têm o mesmo Z e o mesmo A. O que os diferencia?", op: ["O estado de energia do núcleo", "O número de prótons", "Nada"], c: 0, ex: "O Pa-234m é um isômero: o mesmo núcleo num estado excitado de vida longa.", min: 2 }
    ],
    k: ["Nuclídeo: um núcleo definido por Z e N.", "Radionuclídeo: nuclídeo instável.", "Elemento, isótopo, nuclídeo e radionuclídeo são ideias diferentes."],
    g: [["Nuclídeo", "Núcleo definido pelo número de prótons e de nêutrons (e pelo estado de energia)."], ["Radionuclídeo", "Nuclídeo instável."], ["Isômero nuclear", "Estado excitado de um núcleo com vida mensurável."]],
    ref: ["iaea", "krane", "cnen"]
  },
  estabilidade: {
    d: { x: "Por que o carbono-12 dura para sempre e o carbono-14 decai, se os dois são carbono?",
      q: "Qual é o seu palpite?", op: ["O carbono-14 tem nêutrons demais para seus prótons", "O carbono-14 é mais quente", "O carbono-12 tem mais elétrons"],
      r: "O carbono-14 tem nêutrons demais: 8 para 6 prótons. Ele corrige isso por β⁻, transformando um nêutron em próton e virando nitrogênio-14, estável." },
    o: ["Descrever a faixa de estabilidade", "Prever o tipo de decaimento pela razão N/Z", "Relacionar estabilidade e tamanho do núcleo"],
    e: [
      { b: "txt", t: "<p>Num gráfico de N por Z, os núcleos estáveis formam uma faixa, a <b>faixa (ou vale) de estabilidade</b>. Nos núcleos leves, a faixa fica perto de N = Z; nos pesados, sobe para N ≈ 1,5 Z.</p>" },
      { b: "tab", h: "Onde o núcleo está e o que ele faz", cab: ["Posição", "Problema", "Decaimento típico"], l: [["Acima da faixa", "nêutrons demais", "β⁻ (nêutron → próton)"], ["Abaixo da faixa", "prótons demais", "β⁺ ou captura eletrônica"], ["Muito pesado (Z > 83)", "núcleo grande demais", "α (perde 2 prótons e 2 nêutrons)"]] },
      { b: "alerta", h: "Tendência, não regra", t: "A tabela mostra o caso típico. O que um núcleo de fato faz está na base: muitos pesados também fazem β⁻, como o [[n:pb-214]]." }
    ],
    v: [{ b: "3d", cena: "carta", h: "Os nuclídeos da base num gráfico N × Z em 3D" }],
    i: [{ b: "tab", h: "Confira na base", cab: ["Nuclídeo", "N ÷ Z", "O que faz"], l: [["[[nome:c-14]]", "1,33 (nêutrons demais)", "[[modos:c-14]]"], ["[[nome:f-18]]", "1,00 (prótons demais para o flúor)", "[[modos:f-18]]"], ["[[nome:u-238]]", "1,59 (muito pesado)", "[[modos:u-238]]"]], nota: "O flúor estável, ¹⁹F, tem 10 nêutrons; o ¹⁸F tem só 9." }],
    x: [{ b: "classif", h: "Qual decaimento é o típico?", cats: ["β⁻", "β⁺ ou captura", "α"], l: [["Núcleo leve com nêutrons demais", 0], ["Núcleo leve com prótons demais", 1], ["Núcleo muito pesado, Z = 92", 2], ["[[n:h-3]] (1 próton, 2 nêutrons)", 0]], ok: "Isso: o decaimento leva o núcleo de volta para a faixa de estabilidade." }],
    a: [{ b: "cards", l: [["PET-CT", "O flúor-18, com prótons demais, emite pósitrons: é a base do exame PET.", "🩻"], ["Trítio", "O hidrogênio-3 tem nêutrons demais e faz β⁻; é usado em placas luminosas de saída de emergência.", "🚪"]] }],
    c: "Dos cerca de 3 mil nuclídeos conhecidos, só uns 250 são estáveis.",
    q: [
      { p: "Um núcleo leve com nêutrons demais tende a:", op: ["Emitir β⁻", "Emitir β⁺", "Emitir α"], c: 0, ex: "Na β⁻, um nêutron vira próton, o que diminui N/Z." },
      { p: "Por que o [[n:u-238]] emite α?", op: ["É muito pesado; a α diminui A e Z", "Tem prótons demais para um núcleo leve", "Não decai"], c: 0, ex: "Núcleos muito grandes perdem tamanho pela emissão α." },
      { p: "A razão N/Z dos núcleos estáveis:", op: ["É sempre 1", "Cresce com Z, chegando a cerca de 1,5 nos pesados", "Diminui com Z"], c: 1, ex: "Leves ficam perto de N = Z; pesados, perto de N ≈ 1,5 Z." }
    ],
    k: ["Núcleos estáveis ficam numa faixa do gráfico N × Z.", "Nêutrons demais: β⁻. Prótons demais: β⁺ ou captura. Pesado demais: α.", "O que cada núcleo faz de fato está na base."],
    g: [["Faixa de estabilidade", "Região do gráfico N × Z onde ficam os núcleos estáveis."], ["Razão N/Z", "Nêutrons divididos por prótons."]],
    ref: ["krane", "atkins", "iaea"]
  }
};
