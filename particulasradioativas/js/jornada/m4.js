/* RadioLab 3D · Jornada Nuclear · Mundo 4: As emissões. */
export default {
  alfa: {
    d: { x: "O polônio-210 emite partículas que param numa folha de papel. Mesmo assim, ele é muito perigoso se for engolido ou inalado. Como as duas coisas podem ser verdade?",
      q: "Qual é o seu palpite?", op: ["A α penetra pouco, mas, dentro do corpo, deposita toda a energia em poucas células", "O papel é especial", "A α só é perigosa fora do corpo"],
      r: "A partícula α penetra pouco, mas é muito ionizante: dentro do corpo, toda a sua energia fica concentrada num trecho minúsculo de tecido. Por isso, fora do corpo ela é barrada facilmente; dentro, é muito danosa." },
    o: ["Descrever a partícula α", "Aplicar a lei da emissão α (A − 4, Z − 2)", "Relacionar poder de penetração e de ionização"],
    e: [
      { b: "txt", t: "<p>A <b>partícula alfa (α)</b> é um núcleo de hélio-4: <b>2 prótons e 2 nêutrons</b>, carga +2, símbolo ⁴₂α ou ⁴₂He. É emitida principalmente por núcleos pesados.</p>" },
      { b: "eq", h: "Lei da emissão α", l: ["X (A, Z) → Y (A − 4, Z − 2) + ⁴₂α", "[[n:po-210]] → [[n:pb-206]] + ⁴₂α", "[[n:am-241]] → [[n:np-237]] + ⁴₂α"], nota: "O número de massa cai 4; o número atômico cai 2: o elemento recua duas casas na tabela." },
      { b: "tab", cab: ["Propriedade", "Partícula α"], l: [["Massa", "cerca de 4 u (a maior das emissões)"], ["Carga", "+2"], ["Poder de ionização", "muito alto"], ["Poder de penetração", "baixo: alguns centímetros de ar; barrada por papel ou pela pele"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "po-210,am-241", h: "A emissão α em 3D" }],
    i: [{ b: "ex", p: "O que se forma quando o [[n:ra-226]] emite α?", l: ["A: 226 − 4 = 222.", "Z: 88 − 2 = 86, que é o radônio.", "Produto: [[n:rn-222]]."] }],
    x: [{ b: "emitir", id: "u-238", em: "alfa" }, { b: "emitir", id: "th-230", em: "alfa" }],
    a: [{ b: "cards", l: [["Detector de fumaça", "O amerício-241 emite α, que ioniza o ar dentro da câmara; a fumaça atrapalha essa corrente e dispara o alarme.", "🔥"], ["Sondas espaciais", "Fontes de plutônio-238, que emite α, geram calor e eletricidade em sondas distantes do Sol.", "🛰️"]] }],
    c: "Rutherford usou partículas α como projéteis para descobrir o núcleo atômico, em 1911.",
    q: [
      { p: "Na emissão α, o número de massa:", op: ["Diminui 4", "Diminui 2", "Não muda"], c: 0, ex: "A α leva 4 núcleons (2 prótons e 2 nêutrons)." },
      { p: "O [[n:po-218]] emite α. O produto é:", op: ["[[n:pb-214]]", "[[n:bi-214]]", "[[n:po-214]]"], c: 0, ex: "218 − 4 = 214; 84 − 2 = 82, o chumbo." },
      { p: "Por que a α é perigosa se inalada?", op: ["Deposita muita energia em poucas células", "Atravessa paredes", "Fica magnética no pulmão"], c: 0, ex: "Alto poder de ionização, concentrado num trecho curto." }
    ],
    k: ["α = núcleo de hélio: 2 prótons e 2 nêutrons.", "Emissão α: A − 4 e Z − 2.", "Penetra pouco, ioniza muito."],
    g: [["Partícula α", "Núcleo de hélio-4 emitido por um núcleo instável."], ["Poder de penetração", "Capacidade de atravessar a matéria."], ["Poder de ionização", "Capacidade de arrancar elétrons ao longo do caminho."]],
    ref: ["atkins", "brown", "okuno"]
  },
  "beta-menos": {
    d: { x: "O carbono-14 tem 6 prótons. Depois de emitir uma partícula β⁻, o núcleo tem 7 prótons. De onde veio o próton a mais, se nada entrou no núcleo?",
      q: "Qual é o seu palpite?", op: ["Um nêutron se transformou em próton", "Um elétron entrou no núcleo", "O próton veio do ar"],
      r: "Um nêutron se transformou em próton, criando e expulsando um elétron (a partícula β⁻) e um antineutrino. O número de massa não muda, e o carbono vira nitrogênio-14." },
    o: ["Descrever a partícula β⁻", "Aplicar a lei da emissão β⁻ (A igual, Z + 1)", "Explicar a transformação do nêutron"],
    e: [
      { b: "txt", t: "<p>A <b>partícula beta menos (β⁻)</b> é um <b>elétron</b> criado no núcleo, no momento do decaimento. Símbolo: ⁰₋₁β ou ⁰₋₁e. Junto com ela sai um <b>antineutrino</b>, partícula sem carga e de massa quase nula.</p>" },
      { b: "eq", h: "Lei da emissão β⁻", l: ["n → p + e⁻ + ν̄", "X (A, Z) → Y (A, Z + 1) + ⁰₋₁β", "[[n:c-14]] → ¹⁴₇N + ⁰₋₁β", "[[n:pb-210]] → [[n:bi-210]] + ⁰₋₁β"], nota: "A não muda; Z aumenta 1: o elemento avança uma casa na tabela." },
      { b: "tab", cab: ["Propriedade", "Partícula β⁻"], l: [["Massa", "a de um elétron (cerca de 1/1836 u)"], ["Carga", "−1"], ["Poder de ionização", "médio"], ["Poder de penetração", "médio: alguns metros de ar; barrada por alguns milímetros de alumínio"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "c-14,sr-90", h: "A emissão β⁻ em 3D" }],
    i: [{ b: "ex", p: "O que se forma quando o [[n:th-234]] emite β⁻?", l: ["A não muda: 234.", "Z: 90 + 1 = 91, o protactínio.", "Produto: Pa-234 (na série, o estado metaestável [[n:pa-234m]])."] }],
    x: [{ b: "emitir", id: "pb-214", em: "betaMenos" }, { b: "emitir", id: "cs-137", em: "betaMenos" }],
    a: [{ b: "cards", l: [["Controle de espessura", "Indústrias medem a espessura de papel ou plástico pela quantidade de β⁻ que atravessa a folha.", "📄"], ["Datação por carbono-14", "O decaimento β⁻ do carbono-14, com meia-vida de [[mv:c-14]], permite datar restos de seres vivos.", "🦴"]] }],
    c: "O neutrino foi proposto por Wolfgang Pauli em 1930 para explicar a energia que parecia sumir no decaimento β; só foi detectado em 1956.",
    q: [
      { p: "Na emissão β⁻, o número atômico:", op: ["Aumenta 1", "Diminui 1", "Diminui 2"], c: 0, ex: "Um nêutron vira próton: Z + 1." },
      { p: "Na emissão β⁻, o que acontece com A?", op: ["Não muda", "Diminui 4", "Aumenta 1"], c: 0, ex: "Um nêutron vira próton: o total de núcleons é o mesmo." },
      { p: "O [[n:bi-214]] emite β⁻. O produto é:", op: ["[[n:po-214]]", "[[n:pb-214]]", "[[n:tl-210]]"], c: 0, ex: "214 igual; 83 + 1 = 84, o polônio." }
    ],
    k: ["β⁻ = elétron criado no núcleo.", "Emissão β⁻: A igual, Z + 1.", "Um nêutron vira próton."],
    g: [["Partícula β⁻", "Elétron emitido pelo núcleo quando um nêutron vira próton."], ["Antineutrino", "Partícula neutra, quase sem massa, emitida com a β⁻."]],
    ref: ["atkins", "krane", "okuno"]
  },
  "beta-mais": {
    d: { x: "No exame PET, o paciente recebe uma glicose marcada com flúor-18. O aparelho não detecta o flúor, mas dois raios γ que saem em sentidos opostos. De onde vêm esses raios?",
      q: "Qual é o seu palpite?", op: ["Da aniquilação de um pósitron com um elétron", "Do próprio aparelho", "Da glicose queimando"],
      r: "O flúor-18 emite um pósitron (β⁺), a antipartícula do elétron. O pósitron encontra um elétron do corpo, os dois se aniquilam e viram dois fótons γ de 511 keV, em sentidos opostos. O aparelho localiza a origem." },
    o: ["Descrever a partícula β⁺ (pósitron)", "Aplicar a lei da emissão β⁺ (A igual, Z − 1)", "Explicar a aniquilação usada no PET"],
    e: [
      { b: "txt", t: "<p>A <b>partícula beta mais (β⁺)</b> é um <b>pósitron</b>: tem a massa do elétron e carga +1. Símbolo: ⁰₊₁β ou ⁰₊₁e. Ocorre em núcleos com <b>prótons demais</b>: um próton vira nêutron, emitindo um pósitron e um neutrino.</p>" },
      { b: "eq", h: "Lei da emissão β⁺", l: ["p → n + e⁺ + ν", "X (A, Z) → Y (A, Z − 1) + ⁰₊₁β", "[[n:f-18]] → ¹⁸₈O + ⁰₊₁β", "e⁺ + e⁻ → 2 γ (511 keV cada)"], nota: "A não muda; Z diminui 1: o elemento recua uma casa." },
      { b: "alerta", h: "Na base do RadioLab", t: "A fonte de dados registra o flúor-18 como CE/β⁺, somando a emissão de pósitron e a captura eletrônica, que levam ao mesmo produto.", min: 2 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "f-18", h: "O flúor-18 e a emissão β⁺" }],
    i: [{ b: "tab", h: "Na base", cab: ["Nuclídeo", "Modos", "Meia-vida"], l: [["[[nome:f-18]]", "[[modos:f-18]]", "[[mv:f-18]]"], ["[[nome:k-40]]", "[[modos:k-40]]", "[[mv:k-40]]"]], nota: "O potássio-40 é raro: decai por β⁻ na maioria das vezes e por CE/β⁺ nas demais." }],
    x: [{ b: "emitir", id: "f-18", em: "betaMais" }],
    a: [{ b: "cards", l: [["PET-CT", "Mostra regiões do corpo que consomem mais glicose, como alguns tumores.", "🩻"], ["Antimatéria no hospital", "O pósitron é antimatéria, e o PET a usa todos os dias.", "✨"]] }],
    c: "O pósitron foi previsto por Paul Dirac e observado por Carl Anderson em 1932, nos raios cósmicos.",
    q: [
      { p: "Na emissão β⁺, o número atômico:", op: ["Diminui 1", "Aumenta 1", "Não muda"], c: 0, ex: "Um próton vira nêutron: Z − 1." },
      { p: "O pósitron é:", op: ["A antipartícula do elétron", "Um núcleo de hélio", "Um fóton"], c: 0, ex: "Mesma massa do elétron, carga +1." },
      { p: "Qual tipo de núcleo tende a emitir β⁺?", op: ["Com prótons demais", "Com nêutrons demais", "Muito pesado"], c: 0, ex: "A β⁺ diminui Z e aumenta N." }
    ],
    k: ["β⁺ = pósitron, antipartícula do elétron.", "Emissão β⁺: A igual, Z − 1.", "Pósitron + elétron → 2 fótons γ (PET)."],
    g: [["Pósitron", "Antipartícula do elétron, com carga +1."], ["Aniquilação", "Encontro de partícula e antipartícula, que viram energia (fótons)."], ["Neutrino", "Partícula neutra, quase sem massa, emitida com a β⁺."]],
    ref: ["krane", "okuno", "cnenAplic"]
  },
  gama: {
    d: { x: "Depois de emitir α ou β, muitos núcleos ainda emitem raios γ, e nem A nem Z mudam. Para que serve, então, essa emissão?",
      q: "Qual é o seu palpite?", op: ["O núcleo libera o excesso de energia", "O núcleo troca de elemento", "Nada: não acontece nada"],
      r: "O núcleo-filho muitas vezes nasce excitado, com energia a mais. Ele libera esse excesso como um fóton γ, sem mudar A nem Z, como um elétron que desce de nível no átomo, mas com muito mais energia." },
    o: ["Descrever a radiação γ", "Reconhecer que γ não muda A nem Z", "Comparar a penetração de γ com α e β"],
    e: [
      { b: "txt", t: "<p>A <b>radiação gama (γ)</b> é uma onda eletromagnética, como a luz, mas com energia muito maior. Não tem massa nem carga. Símbolo: ⁰₀γ.</p>" },
      { b: "eq", h: "Emissão γ", l: ["X* (A, Z) → X (A, Z) + ⁰₀γ", "⁶⁰₂₈Ni* → ⁶⁰₂₈Ni + γ (depois do β⁻ do [[n:co-60]])"], nota: "O asterisco indica núcleo excitado. A e Z não mudam." },
      { b: "tab", cab: ["Propriedade", "Radiação γ"], l: [["Massa", "nenhuma"], ["Carga", "nenhuma"], ["Poder de ionização", "baixo (ioniza de forma indireta)"], ["Poder de penetração", "alto: precisa de centímetros de chumbo ou concreto para ser atenuada"]] },
      { b: "txt", t: "<p>Quando o estado excitado dura um tempo mensurável, o núcleo é um <b>isômero</b>, e a emissão é uma <b>transição isomérica</b> (TI). Exemplo da base: [[n:pa-234m]], [[modos:pa-234m]].</p>", min: 2 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "co-60,cs-137", h: "Núcleos que emitem γ" }],
    i: [{ b: "lista", h: "Exemplos conhecidos", l: ["[[n:co-60]]: β⁻ para níquel-60 excitado, que emite dois γ de cerca de 1,17 e 1,33 MeV.", "[[n:cs-137]]: β⁻ para bário-137m, que emite γ de cerca de 662 keV."] }],
    x: [{ b: "emitir", id: "pa-234m", em: "gama", h: "Na emissão γ, o que muda?" }],
    a: [{ b: "cards", l: [["Radioterapia", "Feixes γ do cobalto-60 já foram muito usados para tratar tumores.", "🎯"], ["Esterilização", "Raios γ esterilizam seringas e luvas já embaladas.", "🧤"]] }],
    c: "Os raios γ mais energéticos do Universo vêm de explosões de estrelas e de buracos negros, e são observados por telescópios no espaço.",
    q: [
      { p: "Na emissão γ:", op: ["A e Z não mudam", "A diminui 4", "Z aumenta 1"], c: 0, ex: "O fóton γ não tem massa nem carga." },
      { p: "Qual emissão é mais penetrante?", op: ["γ", "α", "β⁻"], c: 0, ex: "γ precisa de centímetros de chumbo; α para no papel." },
      { p: "A radiação γ é:", op: ["Onda eletromagnética de alta energia", "Um núcleo de hélio", "Um elétron"], c: 0, ex: "É um fóton, como a luz, só que muito mais energético." }
    ],
    k: ["γ = fóton de alta energia, sem massa e sem carga.", "Emissão γ: A e Z não mudam.", "γ é a mais penetrante das três."],
    g: [["Radiação γ", "Onda eletromagnética de alta energia emitida pelo núcleo."], ["Núcleo excitado", "Núcleo com energia acima do seu estado fundamental."], ["Transição isomérica", "Emissão de γ por um isômero, sem mudar A nem Z."]],
    ref: ["atkins", "krane", "okuno"]
  },
  captura: {
    d: { x: "Alguns núcleos com prótons demais não emitem nada para fora do átomo no começo: eles puxam um elétron da própria eletrosfera. O que acontece com esse elétron?",
      q: "Qual é o seu palpite?", op: ["Ele se junta a um próton e forma um nêutron", "Ele fica girando dentro do núcleo", "Ele é destruído sem efeito"],
      r: "O elétron se junta a um próton, formando um nêutron e um neutrino. Z diminui 1 e A não muda, como na β⁺. Depois, outro elétron ocupa o lugar vago e o átomo emite raios X." },
    o: ["Descrever a captura eletrônica", "Aplicar a lei da captura (A igual, Z − 1)", "Comparar captura e β⁺"],
    e: [
      { b: "txt", t: "<p>Na <b>captura eletrônica</b> (CE ou ε), o núcleo absorve um elétron das camadas mais internas. Um próton vira nêutron e sai um neutrino.</p>" },
      { b: "eq", h: "Lei da captura eletrônica", l: ["p + e⁻ → n + ν", "X (A, Z) + ⁰₋₁e → Y (A, Z − 1) + ν", "⁴⁰₁₉K + ⁰₋₁e → ⁴⁰₁₈Ar + ν (parte dos decaimentos do [[n:k-40]])"], nota: "O mesmo resultado da β⁺, sem emitir pósitron." },
      { b: "tab", h: "Captura e β⁺ lado a lado", cab: ["", "β⁺", "Captura eletrônica"], l: [["O que entra ou sai", "sai um pósitron", "entra um elétron"], ["A", "igual", "igual"], ["Z", "− 1", "− 1"], ["Depois", "aniquilação: 2 γ", "rearranjo dos elétrons: raios X"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "k-40", h: "O potássio-40, que também faz captura" }],
    i: [{ b: "txt", t: "<p>O argônio do ar, cerca de 1 % da atmosfera, vem quase todo do decaimento do potássio-40 das rochas ao longo de bilhões de anos. É a base da datação potássio-argônio.</p>" }],
    x: [{ b: "emitir", id: "f-18", em: "captura", h: "Se o flúor-18 capturar um elétron, o que se forma?" }],
    a: [{ b: "cards", l: [["Datação K-Ar", "Mede a idade de rochas vulcânicas pelo argônio-40 acumulado.", "🌋"]] }],
    c: "A captura eletrônica pode ser um pouco afetada pela química, porque depende dos elétrons perto do núcleo; é uma das raras exceções à regra de que o decaimento independe do ambiente.",
    q: [
      { p: "Na captura eletrônica:", op: ["A igual, Z − 1", "A − 4, Z − 2", "A igual, Z + 1"], c: 0, ex: "Um próton vira nêutron." },
      { p: "A captura eletrônica e a β⁺ dão o mesmo produto porque:", op: ["Nas duas, um próton vira nêutron", "Nas duas sai um elétron", "Nas duas sai uma α"], c: 0, ex: "As duas mudam Z em −1 sem mudar A." },
      { p: "Depois da captura, o átomo emite:", op: ["Raios X, quando os elétrons se rearranjam", "Uma partícula α", "Nada"], c: 0, ex: "Um elétron de fora ocupa o lugar vago e libera energia como raio X." }
    ],
    k: ["Captura: o núcleo absorve um elétron interno.", "A igual, Z − 1, como na β⁺.", "Depois, o átomo emite raios X."],
    g: [["Captura eletrônica", "Absorção de um elétron do átomo pelo núcleo; um próton vira nêutron."]],
    ref: ["krane", "atkins"]
  },
  comparacao: {
    d: { x: "Três fontes, uma α, uma β⁻ e uma γ, estão atrás de uma folha de papel, uma placa de alumínio e um bloco de chumbo. Qual radiação chega a cada barreira?",
      q: "Qual é o seu palpite?", op: ["α para no papel; β⁻ no alumínio; γ é atenuada pelo chumbo", "Todas param no papel", "Todas atravessam tudo"],
      r: "α para no papel; β⁻ atravessa o papel e para em alguns milímetros de alumínio; γ atravessa os dois e é atenuada pelo chumbo, sem ser barrada por completo." },
    o: ["Comparar as emissões em massa, carga, penetração e ionização", "Escolher a blindagem adequada", "Revisar as leis das emissões"],
    e: [
      { b: "tab", h: "Quadro-resumo", cab: ["Emissão", "O que é", "Carga", "ΔA", "ΔZ", "Penetração", "Ionização"], l: [["α", "núcleo de hélio", "+2", "−4", "−2", "baixa (papel)", "alta"], ["β⁻", "elétron", "−1", "0", "+1", "média (alumínio)", "média"], ["β⁺", "pósitron", "+1", "0", "−1", "média", "média"], ["CE", "captura de elétron", "—", "0", "−1", "(emite raios X)", "—"], ["γ", "fóton", "0", "0", "0", "alta (chumbo, concreto)", "baixa"]] },
      { b: "mapa", h: "A regra de ouro", c: "Quanto mais ioniza, menos penetra", l: [["α", "ioniza muito e para logo"], ["β", "intermediária"], ["γ", "ioniza pouco e vai longe"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "po-210,sr-90,co-60", h: "Uma fonte α, uma β⁻ e uma β⁻ com γ" }],
    i: [{ b: "classif", h: "Qual barreira basta?", cats: ["Papel", "Alguns milímetros de alumínio", "Chumbo ou concreto"], l: [["Fonte α", 0], ["Fonte β⁻", 1], ["Fonte γ", 2]], ok: "Isso." }],
    x: [{ b: "classif", h: "Qual emissão?", cats: ["α", "β⁻", "β⁺", "γ"], l: [["A − 4, Z − 2", 0], ["A igual, Z + 1", 1], ["A igual, Z − 1, sai um pósitron", 2], ["A e Z iguais", 3]], ok: "Ótimo: você domina as leis." }, { b: "balanco", de: "th-232", para: "pb-208" }],
    a: [{ b: "link", t: "Jogar o Balanço Nuclear", href: "#/jogar", d: "Use as leis das emissões para ganhar as partidas." }],
    c: "Os nomes α, β e γ são só as três primeiras letras do alfabeto grego, dados por Rutherford conforme o poder de penetração crescia; a γ foi observada por Paul Villard em 1900.",
    q: [
      { p: "Qual é a ordem crescente de penetração?", op: ["α < β < γ", "γ < β < α", "β < α < γ"], c: 0, ex: "α para no papel, β no alumínio, γ precisa de chumbo." },
      { p: "Qual emissão diminui Z em 2?", op: ["α", "β⁻", "γ"], c: 0, ex: "A α leva 2 prótons." },
      { p: "Qual é a mais ionizante?", op: ["α", "γ", "β⁻"], c: 0, ex: "A α tem carga +2 e é lenta: ioniza muito no caminho." }
    ],
    k: ["α: A − 4, Z − 2; β⁻: Z + 1; β⁺ e CE: Z − 1; γ: nada muda.", "Penetração: α < β < γ.", "Ionização: α > β > γ."],
    g: [["Blindagem", "Material colocado entre a fonte e as pessoas para reduzir a radiação."]],
    ref: ["atkins", "brown", "okuno", "cnen"]
  }
};
