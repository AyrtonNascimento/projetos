/* RadioLab 3D · Jornada Nuclear · Mundo 1: Explorando o átomo. Números de nuclídeos sempre pelos marcadores [[...]] (vêm da base). */
export default {
  estrutura: {
    d: { x: "Se o núcleo de um átomo fosse do tamanho de uma bolinha de gude no centro de um estádio de futebol, onde estariam os elétrons?",
      q: "Qual é o seu palpite?", op: ["Grudados na bolinha", "Espalhados até as arquibancadas", "Do lado de fora do estádio, a quilômetros"],
      r: "Os elétrons ficam numa região enorme em volta do núcleo: o núcleo tem um diâmetro dezenas de milhares de vezes menor que o do átomo. Na comparação, eles estariam espalhados pelo estádio todo, até as arquibancadas. Quase todo o átomo é espaço vazio, mas quase toda a massa está no núcleo." },
    o: ["Descrever o átomo como núcleo e eletrosfera", "Comparar o tamanho do núcleo com o do átomo", "Reconhecer onde fica a massa do átomo"],
    e: [
      { b: "txt", t: "<p>O átomo tem duas regiões. No centro fica o <b>núcleo</b>, com <b>prótons</b> (carga positiva) e <b>nêutrons</b> (sem carga). Em volta fica a <b>eletrosfera</b>, onde estão os <b>elétrons</b> (carga negativa).</p><p>O núcleo é minúsculo: o diâmetro do átomo é da ordem de 10⁻¹⁰ m, e o do núcleo, de 10⁻¹⁵ a 10⁻¹⁴ m. Mesmo assim, mais de 99,9 % da massa do átomo está no núcleo.</p>" },
      { b: "tab", h: "As três partículas", cab: ["Partícula", "Onde fica", "Carga relativa", "Massa relativa"], l: [["Próton", "núcleo", "+1", "≈ 1"], ["Nêutron", "núcleo", "0", "≈ 1"], ["Elétron", "eletrosfera", "−1", "≈ 1/1836 do próton"]] },
      { b: "mapa", c: "Átomo", l: [["Núcleo", "prótons e nêutrons; quase toda a massa"], ["Eletrosfera", "elétrons; quase todo o volume"], ["Átomo neutro", "número de elétrons = número de prótons"]] },
      { b: "alerta", h: "Concepção comum", t: "O desenho de bolinhas girando em órbitas certinhas é só um modelo. Os elétrons não seguem trajetórias como planetas: a Química usa a ideia de regiões onde é mais provável encontrá-los.", min: 1 }
    ],
    v: [{ b: "nuc", id: "c-14" }, { b: "3d", cena: "nucleo", id: "c-14", h: "Um núcleo pequeno em 3D: carbono-14" }, { b: "txt", t: "<p class=\"dica\">No 3D, os núcleons aparecem como bolinhas encostadas. É um modelo didático: fora de escala, sem a forma real e sem as cores reais.</p>" }],
    i: [
      { b: "tab", h: "Escalas", cab: ["Objeto", "Tamanho aproximado"], l: [["Átomo", "10⁻¹⁰ m (0,1 nanômetro)"], ["Núcleo", "10⁻¹⁵ a 10⁻¹⁴ m"], ["Razão átomo ÷ núcleo", "de 10 mil a 100 mil vezes"]] },
      { b: "calc", h: "Quantas vezes maior?", p: "Se o átomo mede 1 × 10⁻¹⁰ m e o núcleo mede 1 × 10⁻¹⁴ m, quantas vezes o átomo é maior que o núcleo?", r: 10000, rot: "Vezes", ex: "10⁻¹⁰ ÷ 10⁻¹⁴ = 10⁴ = 10 000 vezes. Num estádio, a eletrosfera iria até as arquibancadas.", dica: "Divida as potências: 10⁻¹⁰ ÷ 10⁻¹⁴ = 10^(−10 + 14)." }
    ],
    x: [{ b: "classif", h: "Onde fica cada coisa?", cats: ["No núcleo", "Na eletrosfera"], l: [["Prótons", 0], ["Elétrons", 1], ["Nêutrons", 0], ["Quase toda a massa do átomo", 0], ["Quase todo o volume do átomo", 1]], ok: "Isso: o núcleo concentra a massa; a eletrosfera ocupa o volume." }],
    a: [{ b: "cards", l: [["Por que a matéria parece sólida?", "Os elétrons dos átomos vizinhos se repelem. É essa repulsão, e não o núcleo, que impede a mão de atravessar a mesa.", "✋"], ["Microscópios de tunelamento", "Desde os anos 1980, imagens mostram átomos individuais em superfícies. O núcleo continua pequeno demais para ser visto assim.", "🔬"]] }],
    c: "Rutherford descobriu o núcleo em 1911, ao ver que algumas partículas α ricocheteavam numa folha de ouro. Ele comparou a surpresa a uma bala de canhão que volta depois de bater num lenço de papel.",
    q: [
      { p: "Onde está quase toda a massa de um átomo?", op: ["No núcleo", "Na eletrosfera", "Dividida meio a meio"], c: 0, ex: "Prótons e nêutrons, que ficam no núcleo, são cerca de 1836 vezes mais pesados que os elétrons." },
      { p: "Quais partículas formam o núcleo?", op: ["Prótons e elétrons", "Prótons e nêutrons", "Nêutrons e elétrons"], c: 1, ex: "O núcleo tem prótons e nêutrons, chamados juntos de núcleons. Os elétrons ficam na eletrosfera." },
      { p: "Qual partícula do átomo não tem carga elétrica?", op: ["Nêutron", "Próton", "Elétron"], c: 0, ex: "O nêutron é neutro; o próton é positivo e o elétron, negativo." },
      { p: "O diâmetro do átomo é, aproximadamente, quantas vezes o do núcleo?", op: ["10 vezes", "De 10 mil a 100 mil vezes", "1 bilhão de vezes"], c: 1, ex: "Cerca de 10⁻¹⁰ m contra 10⁻¹⁵ a 10⁻¹⁴ m: de 10⁴ a 10⁵ vezes.", min: 1 }
    ],
    k: ["O átomo tem núcleo (prótons e nêutrons) e eletrosfera (elétrons).", "O núcleo é muito pequeno, mas tem quase toda a massa.", "Num átomo neutro, há tantos elétrons quanto prótons."],
    g: [["Núcleo", "Região central do átomo, com prótons e nêutrons."], ["Eletrosfera", "Região em volta do núcleo onde estão os elétrons."], ["Núcleon", "Nome comum para próton e nêutron."]],
    ref: ["atkins", "brown", "cnen"]
  },
  protons: {
    d: { x: "O hidrogênio, o carbono e o urânio são elementos diferentes. O que faz um átomo ser de um elemento e não de outro?",
      q: "Qual é o seu palpite?", op: ["O número de prótons", "O número de nêutrons", "O tamanho do átomo"],
      r: "É o número de prótons. Todo átomo com 6 prótons é carbono; com 92, é urânio. Os nêutrons podem variar sem mudar o elemento." },
    o: ["Descrever o próton e sua carga", "Relacionar o número de prótons com o elemento", "Explicar por que os prótons se repelem"],
    e: [
      { b: "txt", t: "<p>O <b>próton</b> tem carga elétrica positiva (+1, em unidades da carga do elétron) e massa de cerca de 1,67 × 10⁻²⁷ kg. Ele fica no núcleo.</p><p>O número de prótons dá a <b>identidade do elemento</b>: é o número atômico, Z. Na tabela periódica, os elementos estão em ordem crescente de Z.</p>" },
      { b: "tab", h: "Exemplos", cab: ["Elemento", "Prótons (Z)"], l: [["Hidrogênio", "1"], ["Carbono", "6"], ["Potássio", "19"], ["Chumbo", "82"], ["Urânio", "92"]] },
      { b: "txt", t: "<p>Como cargas iguais se repelem, os prótons do núcleo se empurram com força. O núcleo só fica inteiro porque existe a <b>força nuclear forte</b>, que atrai núcleons muito próximos (você vai vê-la no Mundo 2).</p>", min: 1 }
    ],
    v: [{ b: "nuc", id: "k-40" }, { b: "3d", cena: "nucleo", id: "k-40", h: "Potássio-40: 19 prótons" }],
    i: [{ b: "classif", h: "Mesmo elemento?", t: "Cada linha diz quantos prótons um átomo tem. Qual é o elemento?", cats: ["Carbono (Z = 6)", "Urânio (Z = 92)", "Chumbo (Z = 82)"], l: [["Átomo com 6 prótons e 8 nêutrons", 0], ["Átomo com 92 prótons e 146 nêutrons", 1], ["Átomo com 82 prótons e 124 nêutrons", 2], ["Átomo com 6 prótons e 6 nêutrons", 0], ["Átomo com 92 prótons e 143 nêutrons", 1]], ok: "Isso: os nêutrons mudaram, mas o elemento só depende dos prótons." }],
    x: [{ b: "anz", h: "Conte os prótons (e já os nêutrons)", ids: ["h-3", "c-14", "k-40"] }],
    a: [{ b: "cards", l: [["Tabela periódica", "A posição de cada elemento na tabela é o seu número de prótons.", "🧪"], ["Íons", "Um íon tem elétrons a mais ou a menos, mas o mesmo número de prótons: o Na⁺ continua sendo sódio.", "⚡"]] }],
    c: "Rutherford identificou o próton como partícula em 1919, ao bombardear nitrogênio com partículas α e ver sair núcleos de hidrogênio.",
    q: [
      { p: "O que define o elemento químico de um átomo?", op: ["O número de prótons", "O número de nêutrons", "O número de elétrons de um íon"], c: 0, ex: "O número de prótons (Z) define o elemento; nêutrons e elétrons podem variar." },
      { p: "Qual é a carga do próton?", op: ["Negativa", "Positiva", "Nula"], c: 1, ex: "O próton tem carga +1; o elétron, −1; o nêutron, 0." },
      { p: "Um átomo tem 82 prótons. Que elemento é?", op: ["Urânio", "Chumbo", "Polônio"], c: 1, ex: "Z = 82 é o chumbo. O polônio tem 84 e o urânio, 92." }
    ],
    k: ["O próton tem carga +1 e fica no núcleo.", "O número de prótons (Z) define o elemento.", "Os prótons se repelem; a força nuclear forte mantém o núcleo unido."],
    g: [["Próton", "Partícula do núcleo com carga +1."], ["Elemento químico", "Conjunto de átomos com o mesmo número de prótons."]],
    ref: ["atkins", "brown", "nobel"]
  },
  neutrons: {
    d: { x: "O carbono-12 e o carbono-14 são o mesmo elemento, mas só o carbono-14 é radioativo. O que é diferente entre eles?",
      q: "Qual é o seu palpite?", op: ["O número de prótons", "O número de nêutrons", "O número de elétrons"],
      r: "O número de nêutrons. Os dois têm 6 prótons; o carbono-12 tem 6 nêutrons e o carbono-14 tem 8. Nêutrons a mais deixam o núcleo do carbono-14 instável." },
    o: ["Descrever o nêutron", "Calcular nêutrons com N = A − Z", "Relacionar nêutrons e estabilidade"],
    e: [
      { b: "txt", t: "<p>O <b>nêutron</b> não tem carga e tem massa um pouco maior que a do próton. Ele fica no núcleo, junto com os prótons.</p><p>O número de nêutrons é <b>N</b>. Ele se calcula pelo número de massa: <b>N = A − Z</b>.</p>" },
      { b: "ex", p: "Quantos nêutrons tem o [[n:c-14]]?", l: ["A = [[A:c-14]] e Z = [[Z:c-14]].", "N = A − Z = [[A:c-14]] − [[Z:c-14]] = [[N:c-14]]."] },
      { b: "txt", t: "<p>Os nêutrons ajudam a segurar o núcleo: eles sentem a força nuclear forte, mas não a repulsão elétrica. Por isso, núcleos com muitos prótons precisam de ainda mais nêutrons. O [[n:u-238]] tem [[N:u-238]] nêutrons para [[Z:u-238]] prótons.</p>", min: 1 }
    ],
    v: [{ b: "nuc", id: "c-14" }, { b: "3d", cena: "nucleo", id: "c-14", h: "Carbono-14 em 3D" }],
    i: [{ b: "tab", h: "Nêutrons em alguns nuclídeos da base", cab: ["Nuclídeo", "Z", "N", "N ÷ Z"], l: [["[[nome:c-14]]", "[[Z:c-14]]", "[[N:c-14]]", "1,33"], ["[[nome:co-60]]", "[[Z:co-60]]", "[[N:co-60]]", "1,22"], ["[[nome:pb-206]]", "[[Z:pb-206]]", "[[N:pb-206]]", "1,51"], ["[[nome:u-238]]", "[[Z:u-238]]", "[[N:u-238]]", "1,59"]], nota: "Quanto mais pesado o núcleo, maior a proporção de nêutrons." }],
    x: [{ b: "anz", h: "Calcule N = A − Z", ids: ["co-60", "cs-137", "u-238"] }],
    a: [{ b: "cards", l: [["Reatores nucleares", "A fissão do urânio-235 começa com a absorção de um nêutron.", "⚛️"], ["Datação", "O carbono-14 tem nêutrons a mais e decai. Isso permite datar restos de seres vivos.", "🦴"]] }],
    c: "O nêutron foi o último dos três a ser descoberto: James Chadwick o identificou em 1932, e ganhou o Nobel de Física de 1935.",
    q: [
      { p: "Qual é a carga do nêutron?", op: ["+1", "−1", "Zero"], c: 2, ex: "O nêutron é neutro, como diz o nome." },
      { p: "Quantos nêutrons tem o [[n:co-60]]?", op: ["27", "33", "60"], c: 1, ex: "N = A − Z = [[A:co-60]] − [[Z:co-60]] = [[N:co-60]]." },
      { p: "O que diferencia o carbono-12 do carbono-14?", op: ["Os prótons", "Os nêutrons", "Os elétrons"], c: 1, ex: "Os dois têm 6 prótons; o C-14 tem 2 nêutrons a mais." }
    ],
    k: ["O nêutron não tem carga e fica no núcleo.", "N = A − Z.", "Núcleos pesados têm mais nêutrons que prótons."],
    g: [["Nêutron", "Partícula do núcleo sem carga elétrica."], ["N", "Número de nêutrons do núcleo: N = A − Z."]],
    ref: ["atkins", "brown", "nobel", "iaea"]
  },
  eletrons: {
    d: { x: "Na radioatividade, o núcleo se transforma. E os elétrons, participam das reações químicas ou das reações nucleares?",
      q: "Qual é o seu palpite?", op: ["Só das reações químicas", "Só das nucleares", "Das duas, do mesmo jeito"],
      r: "As reações químicas envolvem os elétrons da eletrosfera; o núcleo não muda. Nas reações nucleares, quem muda é o núcleo. Há casos especiais, como a captura eletrônica (Mundo 4), em que o núcleo captura um elétron." },
    o: ["Descrever o elétron", "Relacionar elétrons, prótons e carga do átomo", "Diferenciar o papel dos elétrons na química e na física nuclear"],
    e: [
      { b: "txt", t: "<p>O <b>elétron</b> tem carga −1 e massa cerca de 1836 vezes menor que a do próton. Ele fica na eletrosfera.</p><p>Num átomo <b>neutro</b>, o número de elétrons é igual ao de prótons. Um <b>íon</b> tem elétrons a mais (ânion, negativo) ou a menos (cátion, positivo).</p>" },
      { b: "tab", cab: ["Espécie", "Prótons", "Elétrons", "Carga"], l: [["Na", "11", "11", "0"], ["Na⁺", "11", "10", "+1"], ["Cl⁻", "17", "18", "−1"]] },
      { b: "txt", t: "<p>Atenção: na emissão β⁻ sai do núcleo um elétron que <b>não estava na eletrosfera</b>. Ele é criado no momento em que um nêutron vira próton.</p>", min: 1 }
    ],
    v: [{ b: "txt", t: "<p>Na cena 3D abaixo, toque em <b>β⁻</b> para ver um nêutron virar próton e um elétron ser lançado para fora.</p>" }, { b: "3d", cena: "nucleo", id: "c-14", h: "O elétron da emissão β⁻ do carbono-14" }],
    i: [{ b: "classif", h: "Química ou nuclear?", cats: ["Reação química (muda a eletrosfera)", "Transformação nuclear (muda o núcleo)"], l: [["Queima do carvão", 0], ["Carbono-14 virando nitrogênio-14", 1], ["Ferrugem do ferro", 0], ["Urânio-238 virando tório-234", 1], ["Sódio formando o íon Na⁺", 0]], ok: "Isso: se o elemento muda, é nuclear." }],
    x: [{ b: "calc", h: "Quantos elétrons?", p: "Quantos elétrons tem o íon Fe³⁺ (o ferro tem Z = 26)?", r: 23, rot: "Elétrons", ex: "26 prótons e carga +3: faltam 3 elétrons, então 26 − 3 = 23.", dica: "O átomo neutro teria 26 elétrons. Carga +3 quer dizer 3 elétrons a menos." }],
    a: [{ b: "cards", l: [["Eletricidade", "A corrente elétrica nos fios é um fluxo de elétrons.", "🔌"], ["Raios X", "São produzidos quando elétrons rápidos são freados ou mudam de nível perto de um núcleo.", "🩻"]] }],
    c: "O elétron foi a primeira partícula subatômica descoberta, por J. J. Thomson, em 1897.",
    q: [
      { p: "Num átomo neutro, o número de elétrons é igual ao de:", op: ["Nêutrons", "Prótons", "Núcleons"], c: 1, ex: "A carga se anula quando há tantos elétrons (−) quanto prótons (+)." },
      { p: "Quantos elétrons tem o íon Cl⁻ (Z = 17)?", op: ["16", "17", "18"], c: 2, ex: "Carga −1: um elétron a mais, 17 + 1 = 18." },
      { p: "Onde ficam os elétrons de um átomo?", op: ["Na eletrosfera, em volta do núcleo", "Dentro do núcleo", "Fora do átomo"], c: 0, ex: "Os elétrons ocupam a eletrosfera; o núcleo tem prótons e nêutrons." },
      { p: "O elétron da emissão β⁻ vem de onde?", op: ["Da eletrosfera", "É criado no núcleo, quando um nêutron vira próton", "De outro átomo"], c: 1, ex: "Na β⁻, um nêutron se transforma em próton, e um elétron e um antineutrino são criados e saem do núcleo.", min: 1 }
    ],
    k: ["O elétron tem carga −1 e é muito leve.", "Reações químicas mexem com elétrons; nucleares, com o núcleo.", "O elétron da emissão β⁻ é criado no núcleo."],
    g: [["Elétron", "Partícula de carga −1 da eletrosfera."], ["Íon", "Átomo com elétrons a mais ou a menos."]],
    ref: ["atkins", "brown"]
  },
  "numero-atomico": {
    d: { x: "Quando o urânio-238 emite uma partícula α, ele deixa de ser urânio. Por que o elemento muda?",
      q: "Qual é o seu palpite?", op: ["Porque perde prótons", "Porque perde elétrons", "Porque fica mais leve"],
      r: "Porque o número de prótons muda. A partícula α leva 2 prótons; o núcleo passa de Z = 92 para Z = 90, que é o tório. Mudou o Z, mudou o elemento." },
    o: ["Definir número atômico (Z)", "Usar Z para identificar o elemento", "Ler Z na notação nuclear"],
    e: [
      { b: "txt", t: "<p><b>Número atômico (Z)</b> é a quantidade de prótons do núcleo. Ele identifica o elemento: na notação nuclear, Z fica embaixo, à esquerda do símbolo.</p>" },
      { b: "eq", h: "Na notação", l: ["[[n:u-238]]: Z = [[Z:u-238]], o urânio", "[[n:th-234]]: Z = [[Z:th-234]], o tório", "[[n:pb-206]]: Z = [[Z:pb-206]], o chumbo"] },
      { b: "txt", t: "<p>Toda transformação nuclear que muda Z muda o elemento: é a <b>transmutação</b>.</p>" }
    ],
    v: [{ b: "nuc", id: "u-238" }, { b: "3d", cena: "nucleo", id: "u-238", h: "Urânio-238: toque em α e veja o Z cair 2" }],
    i: [{ b: "tab", h: "Z muda o elemento", cab: ["Antes", "Emissão", "Depois"], l: [["[[nome:u-238]] (Z = 92)", "α", "[[nome:th-234]] (Z = 90)"], ["[[nome:th-234]] (Z = 90)", "β⁻", "[[nome:pa-234m]] (Z = 91)"], ["[[nome:c-14]] (Z = 6)", "β⁻", "Nitrogênio-14 (Z = 7)"]] }],
    x: [{ b: "emitir", id: "rn-222", em: "alfa", h: "Que elemento se forma?" }],
    a: [{ b: "cards", l: [["Alquimia", "Transformar um elemento em outro era o sonho dos alquimistas. A física nuclear mostrou que isso acontece quando Z muda.", "📜"], ["Elementos sintéticos", "Os elementos com Z acima de 92 foram produzidos em laboratório, como o amerício do detector de fumaça.", "🧯"]] }],
    c: "Henry Moseley mostrou em 1913, pelos raios X dos elementos, que a ordem da tabela periódica é a ordem dos números atômicos.",
    q: [
      { p: "O número atômico é a quantidade de:", op: ["Prótons", "Nêutrons", "Núcleons"], c: 0, ex: "Z conta só os prótons." },
      { p: "Um núcleo com Z = 90 é de qual elemento?", op: ["Urânio", "Tório", "Rádio"], c: 1, ex: "Z = 90 é o tório. O urânio tem 92 e o rádio, 88." },
      { p: "Se uma transformação muda Z, então:", op: ["O elemento continua o mesmo", "O elemento muda", "Só a massa muda"], c: 1, ex: "Z define o elemento: mudou Z, é outro elemento (transmutação)." }
    ],
    k: ["Z é o número de prótons.", "Z define o elemento.", "Mudar Z é transmutação."],
    g: [["Número atômico (Z)", "Quantidade de prótons do núcleo."], ["Transmutação", "Transformação de um elemento em outro, por mudança de Z."]],
    ref: ["atkins", "brown", "iaea"]
  },
  "numero-massa": {
    d: { x: "O número de massa do urânio-238 é 238. A massa desse átomo é exatamente 238 unidades?",
      q: "Qual é o seu palpite?", op: ["Sim, exatamente 238", "Quase: 238,05 u", "Não tem relação"],
      r: "Quase. O número de massa é uma contagem de núcleons (um inteiro). A massa medida do U-238 é cerca de 238,05 u: prótons e nêutrons não pesam exatamente 1 u cada, e parte da massa vira energia de ligação." },
    o: ["Definir número de massa: A = Z + N", "Diferenciar número de massa e massa medida", "Calcular A, Z ou N a partir dos outros dois"],
    e: [
      { b: "txt", t: "<p><b>Número de massa (A)</b> é a soma de prótons e nêutrons: <b>A = Z + N</b>. Na notação, A fica em cima, à esquerda do símbolo.</p>" },
      { b: "ex", p: "Quantos núcleons tem o [[n:cs-137]]?", l: ["A = [[A:cs-137]]: são [[A:cs-137]] núcleons.", "Z = [[Z:cs-137]] prótons.", "N = A − Z = [[A:cs-137]] − [[Z:cs-137]] = [[N:cs-137]] nêutrons."] },
      { b: "alerta", h: "Número de massa não é massa", t: "A é um número inteiro, uma contagem. A massa atômica medida (em u) é quase igual, mas não idêntica." },
      { b: "txt", t: "<p>A diferença entre a soma das massas dos núcleons separados e a massa do núcleo é o <b>defeito de massa</b>, que corresponde à energia de ligação (Mundo 8).</p>", min: 2 }
    ],
    v: [{ b: "nuc", id: "cs-137" }, { b: "3d", cena: "nucleo", id: "cs-137", h: "Césio-137 em 3D" }],
    i: [{ b: "tab", h: "A, Z e N", cab: ["Nuclídeo", "A", "Z", "N"], l: [["[[nome:h-3]]", "[[A:h-3]]", "[[Z:h-3]]", "[[N:h-3]]"], ["[[nome:i-131]]", "[[A:i-131]]", "[[Z:i-131]]", "[[N:i-131]]"], ["[[nome:ra-226]]", "[[A:ra-226]]", "[[Z:ra-226]]", "[[N:ra-226]]"]], nota: "Em todos, A = Z + N." }],
    x: [{ b: "anz", h: "Complete A, Z e N", ids: ["i-131", "ra-226", "am-241"] }],
    a: [{ b: "cards", l: [["Nome do isótopo", "No nome \"césio-137\", 137 é o número de massa.", "🏷️"], ["Espectrometria de massas", "Aparelhos medem a massa de cada átomo com precisão de milésimos de u.", "📈"]] }],
    c: "A unidade de massa atômica (u) é definida como 1/12 da massa de um átomo de carbono-12.",
    q: [
      { p: "O número de massa é:", op: ["A massa do átomo em gramas", "A soma de prótons e nêutrons", "O número de prótons"], c: 1, ex: "A = Z + N: uma contagem de núcleons." },
      { p: "Um nuclídeo tem A = 131 e Z = 53. Quantos nêutrons?", op: ["53", "78", "184"], c: 1, ex: "N = 131 − 53 = 78. É o iodo-131." },
      { p: "O [[n:c-14]] tem A = 14 e Z = 6. Quantos nêutrons ele tem?", op: ["8", "6", "14"], c: 0, ex: "N = A − Z = 14 − 6 = 8." },
      { p: "A massa medida do U-238 é 238,05 u. Por que não é exatamente 238?", op: ["Porque A está errado", "Porque núcleons não pesam exatamente 1 u e parte da massa vira energia de ligação", "Por causa dos elétrons apenas"], c: 1, ex: "A é inteiro; a massa real depende das massas do próton e do nêutron e do defeito de massa.", min: 2 }
    ],
    k: ["A = Z + N.", "A é uma contagem, não a massa medida.", "No nome \"césio-137\", 137 é o A."],
    g: [["Número de massa (A)", "Soma de prótons e nêutrons."], ["Unidade de massa atômica (u)", "1/12 da massa do carbono-12."]],
    ref: ["atkins", "brown", "iaea"]
  }
};
