/* RadioLab 3D · Jornada Nuclear · Mundo 6: Séries radioativas. Cadeias conferidas na base (nuclideos.json). */
export default {
  "conceito-serie": {
    d: { x: "Existem dezenas de núcleos radioativos pesados na natureza, mas todos parecem pertencer a só três famílias. Por que três, e não uma ou dez?",
      q: "Qual é o seu palpite?", op: ["Porque a α muda A de 4 em 4, e A só pode ter quatro restos na divisão por 4", "Por acaso", "Porque existem três elementos radioativos"],
      r: "Porque só a α muda A, e sempre de 4 em 4. Todo núcleo de uma série tem o mesmo resto da divisão de A por 4. Há quatro famílias (4n, 4n + 1, 4n + 2, 4n + 3); a 4n + 1, do netúnio, já desapareceu da natureza." },
    o: ["Definir série radioativa", "Classificar um núcleo na sua família pelo número de massa", "Reconhecer as quatro séries"],
    e: [
      { b: "txt", t: "<p>Uma <b>série (ou família) radioativa</b> é a sequência de decaimentos que começa num núcleo pesado de vida muito longa e termina num núcleo estável.</p>" },
      { b: "tab", h: "As quatro séries", cab: ["Série", "Família", "Início", "Fim", "Na natureza?"], l: [["Urânio", "4n + 2", "[[nome:u-238]] ([[mv:u-238]])", "[[nome:pb-206]]", "sim"], ["Actínio", "4n + 3", "[[nome:u-235]] ([[mv:u-235]])", "[[nome:pb-207]]", "sim"], ["Tório", "4n", "[[nome:th-232]] ([[mv:th-232]])", "[[nome:pb-208]]", "sim"], ["Netúnio", "4n + 1", "[[nome:np-237]] ([[mv:np-237]])", "[[nome:bi-209]] → [[nome:tl-205]]", "não (extinta)"]] },
      { b: "ex", p: "A que família pertence o [[n:ra-226]]?", l: ["226 ÷ 4 = 56, resto 2.", "Família 4n + 2: a série do urânio-238."] }
    ],
    v: [{ b: "3d", cena: "carta", h: "Todos os nuclídeos das séries, no gráfico N × Z" }],
    i: [{ b: "classif", h: "Qual família?", t: "Divida A por 4 e olhe o resto.", cats: ["4n (tório)", "4n + 1 (netúnio)", "4n + 2 (urânio)", "4n + 3 (actínio)"], l: [["[[n:rn-222]]", 2], ["[[n:rn-220]]", 0], ["[[n:rn-219]]", 3], ["[[n:bi-213]]", 1], ["[[n:pb-210]]", 2]], ok: "Isso: o resto de A ÷ 4 diz a família." }],
    x: [{ b: "calc", h: "Resto da divisão", p: "Qual é o resto da divisão de 235 por 4?", r: 3, rot: "Resto", ex: "235 = 4 × 58 + 3: família 4n + 3, a do actínio.", dica: "4 × 58 = 232." }],
    a: [{ b: "link", t: "Ver as quatro séries", href: "#/series", d: "Diagramas interativos com a fonte de cada dado." }],
    c: "A série do netúnio só foi reconstruída no século XX, a partir de núcleos produzidos em reatores.",
    q: [
      { p: "Por que há só quatro séries?", op: ["A α muda A de 4 em 4", "Só existem quatro elementos pesados", "A β muda A de 4 em 4"], c: 0, ex: "Só a α muda A, e sempre por 4." },
      { p: "O [[n:pb-208]] é o fim de qual série?", op: ["Tório", "Urânio", "Actínio"], c: 0, ex: "208 ÷ 4 = 52, resto 0: família 4n." },
      { p: "Qual série não existe mais na natureza?", op: ["A do netúnio", "A do urânio", "A do tório"], c: 0, ex: "O netúnio-237 tem meia-vida de [[mv:np-237]], muito menor que a idade da Terra." }
    ],
    k: ["Série radioativa: cadeia de decaimentos até um núcleo estável.", "Quatro famílias pelo resto de A ÷ 4.", "Três séries são naturais; a do netúnio é extinta."],
    g: [["Família radioativa", "Conjunto de núcleos ligados por decaimentos, com o mesmo resto de A ÷ 4."]],
    ref: ["iaea", "krane", "atkins"]
  },
  u238: {
    d: { x: "O radônio do porão de uma casa vem do urânio do solo, a muitos passos de distância na série. Quantos passos separam o urânio-238 do radônio-222?",
      q: "Qual é o seu palpite?", op: ["Seis passos: α, β⁻, β⁻, α, α, α", "Um passo", "Dez passos"],
      r: "Seis: U-238 →α Th-234 →β⁻ Pa-234m →β⁻ U-234 →α Th-230 →α Ra-226 →α Rn-222. São 4 α e 2 β⁻ até o radônio." },
    o: ["Percorrer a série do urânio-238", "Identificar os membros de vida longa", "Relacionar a série ao radônio e ao chumbo-206"],
    e: [
      { b: "eq", h: "A cadeia principal", l: ["[[n:u-238]] → [[n:th-234]] (α)", "[[n:th-234]] → [[n:pa-234m]] (β⁻)", "[[n:pa-234m]] → [[n:u-234]] (β⁻)", "[[n:u-234]] → [[n:th-230]] (α)", "[[n:th-230]] → [[n:ra-226]] (α)", "[[n:ra-226]] → [[n:rn-222]] (α)", "[[n:rn-222]] → [[n:po-218]] (α)", "[[n:po-218]] → [[n:pb-214]] (α)", "[[n:pb-214]] → [[n:bi-214]] (β⁻)", "[[n:bi-214]] → [[n:po-214]] (β⁻)", "[[n:po-214]] → [[n:pb-210]] (α)", "[[n:pb-210]] → [[n:bi-210]] (β⁻)", "[[n:bi-210]] → [[n:po-210]] (β⁻)", "[[n:po-210]] → [[n:pb-206]] (α)"], nota: "8 α e 6 β⁻. As ramificações raras ficam na unidade Ramificações." },
      { b: "tab", h: "Membros de vida longa", cab: ["Nuclídeo", "Meia-vida"], l: [["[[nome:u-238]]", "[[mv:u-238]]"], ["[[nome:u-234]]", "[[mv:u-234]]"], ["[[nome:th-230]]", "[[mv:th-230]]"], ["[[nome:ra-226]]", "[[mv:ra-226]]"], ["[[nome:pb-210]]", "[[mv:pb-210]]"]] }
    ],
    v: [{ b: "serie", sid: "u238" }, { b: "3d", cena: "serie", sid: "u238" }],
    i: [{ b: "balanco", de: "u-238", para: "rn-222" }],
    x: [{ b: "ordenar", h: "Ordene o trecho da série", l: ["[[n:ra-226]]", "[[n:rn-222]]", "[[n:po-218]]", "[[n:pb-214]]", "[[n:bi-214]]", "[[n:po-214]]"], ok: "Ordem certa: α, α, α, β⁻, β⁻.", dica: "Comece pelo rádio-226 e aplique α até o chumbo-214." }],
    a: [{ b: "cards", l: [["Radônio em casa", "Em regiões com solo rico em urânio, recomenda-se ventilar porões e medir o radônio.", "🏠"], ["Rádio de Marie Curie", "O rádio-226 que os Curie isolaram é membro desta série.", "🧪"]] }],
    c: "O chumbo-206 acumulado em minerais de urânio permite datar rochas de bilhões de anos (datação urânio-chumbo).",
    q: [
      { p: "A série do urânio-238 termina no:", op: ["[[n:pb-206]]", "[[n:pb-208]]", "[[n:bi-209]]"], c: 0, ex: "Família 4n + 2: chumbo-206." },
      { p: "Do [[n:u-238]] ao [[n:pb-206]], quantas α e β⁻?", op: ["8 α e 6 β⁻", "6 α e 4 β⁻", "7 α e 4 β⁻"], c: 0, ex: "(238 − 206) ÷ 4 = 8; 16 − 10 = 6." },
      { p: "Qual gás aparece na série do urânio?", op: ["[[n:rn-222]]", "Hélio-3", "Argônio-40"], c: 0, ex: "O radônio-222 nasce do rádio-226." }
    ],
    k: ["Série do urânio: [[n:u-238]] → [[n:pb-206]], 8 α e 6 β⁻.", "Inclui rádio-226 e radônio-222.", "O chumbo-206 é estável."],
    g: [["Série do urânio", "Família 4n + 2, do urânio-238 ao chumbo-206."]],
    ref: ["iaea", "unscear", "atkins"]
  },
  u235: {
    d: { x: "O urânio natural tem só cerca de 0,72 % de urânio-235. Mesmo assim, ele é o começo de uma série inteira. Que série é essa?",
      q: "Qual é o seu palpite?", op: ["A série do actínio, que termina no chumbo-207", "A mesma série do urânio-238", "Nenhuma"],
      r: "A série do actínio (4n + 3), que vai do urânio-235 ao chumbo-207, com 7 α e 4 β⁻." },
    o: ["Percorrer a série do urânio-235", "Comparar com a série do urânio-238", "Calcular as emissões da série"],
    e: [
      { b: "eq", h: "A cadeia principal", l: ["[[n:u-235]] → [[n:th-231]] (α)", "[[n:th-231]] → [[n:pa-231]] (β⁻)", "[[n:pa-231]] → [[n:ac-227]] (α)", "[[n:ac-227]] → [[n:th-227]] (β⁻)", "[[n:th-227]] → [[n:ra-223]] (α)", "[[n:ra-223]] → [[n:rn-219]] (α)", "[[n:rn-219]] → [[n:po-215]] (α)", "[[n:po-215]] → [[n:pb-211]] (α)", "[[n:pb-211]] → [[n:bi-211]] (β⁻)", "[[n:bi-211]] → [[n:tl-207]] (α)", "[[n:tl-207]] → [[n:pb-207]] (β⁻)"], nota: "7 α e 4 β⁻." },
      { b: "tab", h: "Abundância do urânio natural (base)", cab: ["Isótopo", "Abundância", "Série"], l: [["[[nome:u-238]]", "99,27 %", "urânio"], ["[[nome:u-235]]", "0,72 %", "actínio"], ["[[nome:u-234]]", "0,005 %", "urânio (é filho do U-238)"]] }
    ],
    v: [{ b: "serie", sid: "u235" }, { b: "3d", cena: "serie", sid: "u235" }],
    i: [{ b: "balanco", de: "u-235", para: "pb-207" }],
    x: [{ b: "emitir", id: "pa-231", em: "alfa" }, { b: "emitir", id: "th-227", em: "alfa" }],
    a: [{ b: "cards", l: [["Rádio-223", "Membro desta série, é usado no tratamento de metástases ósseas do câncer de próstata.", "💊"], ["Combustível nuclear", "O urânio-235 é o isótopo físsil do urânio natural.", "⚛️"]] }],
    c: "O nome série do actínio vem do actínio-227, que foi identificado antes de se saber que a série começava no urânio-235.",
    q: [
      { p: "A série do urânio-235 termina no:", op: ["[[n:pb-207]]", "[[n:pb-206]]", "[[n:pb-208]]"], c: 0, ex: "Família 4n + 3: chumbo-207." },
      { p: "Quantas α há do [[n:u-235]] ao [[n:pb-207]]?", op: ["7", "8", "6"], c: 0, ex: "(235 − 207) ÷ 4 = 7." },
      { p: "O [[n:ra-223]] emite α. O produto é:", op: ["[[n:rn-219]]", "[[n:rn-222]]", "[[n:fr-223]]"], c: 0, ex: "223 − 4 = 219; 88 − 2 = 86." }
    ],
    k: ["Série do actínio: [[n:u-235]] → [[n:pb-207]], 7 α e 4 β⁻.", "O U-235 é 0,72 % do urânio natural."],
    g: [["Série do actínio", "Família 4n + 3, do urânio-235 ao chumbo-207."]],
    ref: ["iaea", "krane", "cnenAplic"]
  },
  th232: {
    d: { x: "No meio da série do tório, o bismuto-212 tem duas saídas: às vezes emite β⁻, às vezes α. Os dois caminhos chegam ao mesmo lugar?",
      q: "Qual é o seu palpite?", op: ["Sim: os dois chegam ao chumbo-208", "Não: cada um termina num elemento diferente", "Só um caminho é real"],
      r: "Sim. Bi-212 →β⁻ Po-212 →α Pb-208, ou Bi-212 →α Tl-208 →β⁻ Pb-208. Uma α e uma β⁻ em qualquer ordem levam ao mesmo núcleo." },
    o: ["Percorrer a série do tório-232", "Analisar a ramificação do bismuto-212", "Calcular as emissões da série"],
    e: [
      { b: "eq", h: "A cadeia", l: ["[[n:th-232]] → [[n:ra-228]] (α)", "[[n:ra-228]] → [[n:ac-228]] (β⁻)", "[[n:ac-228]] → [[n:th-228]] (β⁻)", "[[n:th-228]] → [[n:ra-224]] (α)", "[[n:ra-224]] → [[n:rn-220]] (α)", "[[n:rn-220]] → [[n:po-216]] (α)", "[[n:po-216]] → [[n:pb-212]] (α)", "[[n:pb-212]] → [[n:bi-212]] (β⁻)", "[[n:bi-212]] → [[n:po-212]] (β⁻, 64,06 %) → [[n:pb-208]] (α)", "[[n:bi-212]] → [[n:tl-208]] (α, 35,94 %) → [[n:pb-208]] (β⁻)"], nota: "6 α e 4 β⁻ por qualquer caminho." },
      { b: "txt", t: "<p>O [[n:po-212]] vive só [[mv:po-212]]; o [[n:tl-208]], [[mv:tl-208]].</p>" }
    ],
    v: [{ b: "serie", sid: "th232" }, { b: "3d", cena: "serie", sid: "th232" }],
    i: [{ b: "balanco", de: "th-232", para: "pb-208" }],
    x: [{ b: "ordenar", h: "Ordene a série do tório", l: ["[[n:th-232]]", "[[n:ra-228]]", "[[n:ac-228]]", "[[n:th-228]]", "[[n:ra-224]]", "[[n:rn-220]]", "[[n:po-216]]", "[[n:pb-212]]"], ok: "Ordem certa até o chumbo-212.", dica: "α, β⁻, β⁻, α, α, α, α." }],
    a: [{ b: "cards", l: [["Torônio", "O radônio-220 desta série é chamado torônio; vive [[mv:rn-220]].", "💨"], ["Areias de tório", "As areias monazíticas do litoral do Espírito Santo e do Rio de Janeiro contêm tório.", "🏖️"]] }],
    c: "O tório-232 é cerca de três vezes mais abundante na crosta terrestre que o urânio.",
    q: [
      { p: "A série do tório termina no:", op: ["[[n:pb-208]]", "[[n:pb-206]]", "[[n:tl-205]]"], c: 0, ex: "Família 4n: chumbo-208." },
      { p: "O [[n:bi-212]] decai por:", op: ["β⁻ e α, em ramos", "Só γ", "Só α"], c: 0, ex: "β⁻ em 64,06 % e α em 35,94 %." },
      { p: "Do [[n:th-232]] ao [[n:pb-208]], quantas β⁻?", op: ["4", "6", "2"], c: 0, ex: "nα = 6; nβ⁻ = 12 − 8 = 4." }
    ],
    k: ["Série do tório: [[n:th-232]] → [[n:pb-208]], 6 α e 4 β⁻.", "O [[n:bi-212]] se ramifica, e os dois ramos chegam ao chumbo-208."],
    g: [["Série do tório", "Família 4n, do tório-232 ao chumbo-208."]],
    ref: ["iaea", "krane"]
  },
  np237: {
    d: { x: "Uma das quatro séries não se encontra mais na natureza. Por quê?",
      q: "Qual é o seu palpite?", op: ["Seu membro mais longo vive pouco perto da idade da Terra", "Ela nunca existiu", "Foi destruída por usinas"],
      r: "O netúnio-237, seu membro de vida mais longa, tem meia-vida de cerca de 2 milhões de anos, muito menor que os 4,5 bilhões de anos da Terra. O que existia já decaiu. Hoje a série é produzida em reatores." },
    o: ["Percorrer a série do netúnio-237", "Explicar por que ela é extinta", "Discutir o caso do bismuto-209"],
    e: [
      { b: "eq", h: "A cadeia", l: ["[[n:np-237]] → [[n:pa-233]] (α)", "[[n:pa-233]] → [[n:u-233]] (β⁻)", "[[n:u-233]] → [[n:th-229]] (α)", "[[n:th-229]] → [[n:ra-225]] (α)", "[[n:ra-225]] → [[n:ac-225]] (β⁻)", "[[n:ac-225]] → [[n:fr-221]] (α)", "[[n:fr-221]] → [[n:at-217]] (α)", "[[n:at-217]] → [[n:bi-213]] (α)", "[[n:bi-213]] → [[n:po-213]] (β⁻) → [[n:pb-209]] (α)", "[[n:pb-209]] → [[n:bi-209]] (β⁻)", "[[n:bi-209]] → [[n:tl-205]] (α, [[mv:bi-209]])"], nota: "Até o bismuto-209: 7 α e 4 β⁻. Até o tálio-205: 8 α e 4 β⁻." },
      { b: "alerta", h: "O bismuto-209", t: "Foi considerado estável por muito tempo. Hoje se sabe que decai por α, com meia-vida de [[mv:bi-209]], bilhões de vezes a idade do Universo. Na prática, é estável; a série termina nele ou, rigorosamente, no tálio-205." }
    ],
    v: [{ b: "serie", sid: "np237" }, { b: "3d", cena: "serie", sid: "np237" }],
    i: [{ b: "balanco", de: "np-237", para: "bi-209" }],
    x: [{ b: "emitir", id: "u-233", em: "alfa" }, { b: "emitir", id: "pa-233", em: "betaMenos" }],
    a: [{ b: "cards", l: [["Actínio-225", "Membro desta série, é estudado para a terapia com partículas α contra tumores.", "🎯"], ["Detector de fumaça", "O amerício-241 dos detectores decai em netúnio-237: entra nesta série.", "🔥"]] }],
    c: "A meia-vida do netúnio-237 é de [[mv:np-237]]: em 4,5 bilhões de anos, passaram mais de 2 mil meias-vidas.",
    q: [
      { p: "Por que a série do netúnio é extinta?", op: ["O Np-237 vive pouco perto da idade da Terra", "Ela termina num gás", "Não tem emissão α"], c: 0, ex: "Meia-vida de [[mv:np-237]], contra 4,5 bilhões de anos." },
      { p: "Qual é a família da série do netúnio?", op: ["4n + 1", "4n", "4n + 2"], c: 0, ex: "237 ÷ 4 = 59, resto 1." },
      { p: "O [[n:am-241]] decai em:", op: ["[[n:np-237]]", "[[n:u-238]]", "Plutônio-241"], c: 0, ex: "α: 241 − 4 = 237; 95 − 2 = 93, o netúnio." }
    ],
    k: ["Série do netúnio: 4n + 1, extinta na natureza.", "Termina no bismuto-209 (quase estável) ou no tálio-205."],
    g: [["Série do netúnio", "Família 4n + 1, do netúnio-237 ao bismuto-209 e ao tálio-205."]],
    ref: ["iaea", "krane"]
  },
  ramificacoes: {
    d: { x: "O bismuto-214 decai por β⁻ em 99,979 % das vezes. Nas outras 0,021 %, emite α. Isso muda o fim da série?",
      q: "Qual é o seu palpite?", op: ["Não: os ramos se reencontram e chegam ao mesmo núcleo estável", "Sim: cria uma quinta série", "O ramo raro não existe de verdade"],
      r: "Não. O ramo raro passa pelo tálio-210 e se junta de novo à cadeia no chumbo-210. Como cada ramo combina α e β⁻ na mesma quantidade, todos terminam no chumbo-206." },
    o: ["Definir ramificação e razão de ramificação", "Identificar os ramos nas séries da base", "Explicar por que os ramos se reencontram"],
    e: [
      { b: "txt", t: "<p>Uma <b>ramificação</b> acontece quando um núcleo pode decair de mais de um modo. A <b>razão de ramificação</b> é a porcentagem de núcleos que segue cada caminho.</p>" },
      { b: "tab", h: "Ramificações da base", cab: ["Nuclídeo", "Modos (razão)", "Série"], l: [["[[nome:bi-214]]", "[[modos:bi-214]]", "urânio"], ["[[nome:po-218]]", "[[modos:po-218]]", "urânio"], ["[[nome:bi-212]]", "[[modos:bi-212]]", "tório"], ["[[nome:ac-227]]", "[[modos:ac-227]]", "actínio"], ["[[nome:bi-211]]", "[[modos:bi-211]]", "actínio"], ["[[nome:bi-213]]", "[[modos:bi-213]]", "netúnio"]] },
      { b: "ex", p: "O ramo raro do [[n:bi-214]]:", l: ["[[n:bi-214]] → [[n:tl-210]] (α).", "[[n:tl-210]] → [[n:pb-210]] (β⁻).", "Pelo ramo comum: [[n:bi-214]] → [[n:po-214]] (β⁻) → [[n:pb-210]] (α).", "Os dois chegam ao [[n:pb-210]]."] }
    ],
    v: [{ b: "serie", sid: "u238", h: "Ache o ramo do bismuto-214 no diagrama" }],
    i: [{ b: "calc", h: "Quantos núcleos em cada ramo?", p: "De 100 000 núcleos de [[n:bi-214]], quantos seguem o ramo α (0,021 %)?", r: 21, rot: "Núcleos", ex: "100 000 × 0,021 ÷ 100 = 21. Os outros 99 979 seguem o ramo β⁻.", dica: "Multiplique 100 000 por 0,021 e divida por 100." }],
    x: [{ b: "classif", h: "Qual ramo é o principal?", cats: ["β⁻ é o principal", "α é o principal"], l: [["[[n:bi-214]]", 0], ["[[n:po-218]]", 1], ["[[n:bi-212]]", 0], ["[[n:bi-211]]", 1], ["[[n:ac-227]]", 0]], ok: "Isso: os modos e as razões estão na ficha de cada nuclídeo." }],
    a: [{ b: "link", t: "Conferir os ramos no Construtor", href: "#/construtor", d: "O Construtor aceita os dois caminhos e compara com a base." }],
    c: "Algumas ramificações são raríssimas: o chumbo-210 emite α em apenas 0,0000019 % dos decaimentos, segundo a base.",
    q: [
      { p: "Ramificação é:", op: ["Quando um núcleo pode decair de mais de um modo", "Quando a série acaba", "Quando um núcleo é estável"], c: 0, ex: "Cada modo tem sua porcentagem." },
      { p: "Os ramos do [[n:bi-212]] terminam:", op: ["No mesmo [[n:pb-208]]", "Em núcleos diferentes", "Em gases"], c: 0, ex: "β⁻ + α ou α + β⁻ dão o mesmo resultado." },
      { p: "Por que os ramos se reencontram?", op: ["Os dois combinam o mesmo número de α e β⁻", "Por acaso", "Porque a γ corrige"], c: 0, ex: "A ordem das emissões não muda o resultado final." }
    ],
    k: ["Ramificação: mais de um modo de decaimento.", "A razão de ramificação é a porcentagem de cada ramo.", "Os ramos se reencontram no mesmo núcleo."],
    g: [["Ramificação", "Possibilidade de um núcleo decair por mais de um modo."], ["Razão de ramificação", "Fração dos decaimentos que segue cada modo."]],
    ref: ["iaea", "krane"]
  }
};
