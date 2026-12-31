/* RadioLab 3D · Jornada Nuclear · Mundo 9: Aplicações. */
export default {
  medicina: {
    d: { x: "Para ver como está funcionando a tireoide de um paciente, o médico pede que ele engula uma pequena quantidade de um radionuclídeo. Por que usar algo radioativo para enxergar um órgão?",
      q: "Qual é o seu palpite?", op: ["A radiação que sai do órgão mostra onde o material se acumulou", "Para esquentar o órgão", "Porque o raio X não existe"],
      r: "Porque a radiação γ que sai do corpo mostra onde o radiofármaco se acumulou e como o órgão funciona. É a medicina nuclear de diagnóstico." },
    o: ["Descrever o uso de radionuclídeos no diagnóstico e na terapia", "Relacionar meia-vida e escolha do radionuclídeo", "Reconhecer os exames de cintilografia e PET"],
    e: [
      { b: "txt", t: "<p>Na <b>medicina nuclear</b>, o paciente recebe um <b>radiofármaco</b>: uma molécula que vai a um órgão, ligada a um radionuclídeo. No diagnóstico, câmeras detectam a radiação γ; na terapia, a radiação destrói células doentes.</p>" },
      { b: "tab", h: "Radionuclídeos da medicina", cab: ["Nuclídeo", "Uso", "Meia-vida"], l: [["Tecnécio-99m", "cintilografia (ossos, coração, rins)", "cerca de 6 h"], ["[[nome:f-18]]", "PET, com glicose marcada (FDG)", "[[mv:f-18]]"], ["[[nome:i-131]]", "tratamento da tireoide", "[[mv:i-131]]"], ["[[nome:ra-223]]", "metástases ósseas do câncer de próstata", "[[mv:ra-223]]"]] },
      { b: "mapa", h: "Como escolher", c: "O radionuclídeo ideal depende do objetivo", l: [["Diagnóstico", "emissor γ, meia-vida de horas, pouca dose"], ["Terapia", "emissor α ou β⁻, que deposita energia perto"], ["Meia-vida", "longa o bastante para o exame, curta para não sobrar no corpo"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "i-131,f-18", h: "Iodo-131 e flúor-18" }],
    i: [{ b: "calc", h: "Quanto sobra no corpo?", p: "Um paciente recebe [[n:i-131]]. Sem contar a eliminação pelo corpo, que fração ainda é iodo-131 depois de cerca de 32 dias (4 meias-vidas)?", r: 6.25, tol: 0.01, rot: "Porcentagem", u: "%", ex: "(1/2)⁴ = 1/16 = 6,25 %. Na prática, o corpo também elimina iodo, e sobra menos.", dica: "Divida 100 % por 2 quatro vezes." }],
    x: [{ b: "classif", h: "Diagnóstico ou terapia?", cats: ["Diagnóstico", "Terapia"], l: [["PET com [[n:f-18]]", 0], ["[[n:i-131]] para hipertireoidismo", 1], ["Cintilografia óssea com tecnécio-99m", 0], ["[[n:ra-223]] em metástases ósseas", 1]], ok: "Isso." }],
    a: [{ b: "cards", l: [["Medicina nuclear no Brasil", "Hospitais públicos e privados fazem milhões de procedimentos; muitos radiofármacos são produzidos pelo IPEN/CNEN.", "🏥"], ["Por que o iodo?", "A tireoide usa iodo para fazer hormônios, por isso o iodo-131 se concentra nela.", "🦋"]] }],
    c: "George de Hevesy, que criou o método dos traçadores radioativos, ganhou o Nobel de Química de 1943.",
    q: [
      { p: "Um radiofármaco é:", op: ["Uma molécula ligada a um radionuclídeo", "Um remédio comum", "Um aparelho de raio X"], c: 0, ex: "A molécula leva o radionuclídeo ao órgão." },
      { p: "Para diagnóstico, prefere-se um radionuclídeo que emita:", op: ["γ, que sai do corpo e é detectado", "α, que fica no corpo", "Nada"], c: 0, ex: "A radiação γ atravessa o corpo e chega à câmera." },
      { p: "Por que o [[n:i-131]] é usado na tireoide?", op: ["A tireoide acumula iodo", "Porque ele é estável", "Porque emite α"], c: 0, ex: "O órgão absorve iodo para fazer hormônios." }
    ],
    k: ["Radiofármaco: molécula + radionuclídeo.", "Diagnóstico com γ; terapia com α ou β⁻.", "A meia-vida deve combinar com o uso."],
    g: [["Medicina nuclear", "Uso de radionuclídeos no diagnóstico e na terapia."], ["Radiofármaco", "Medicamento com um radionuclídeo."], ["PET", "Tomografia por emissão de pósitrons."], ["Cintilografia", "Imagem feita a partir da radiação γ de um radiofármaco."]],
    ref: ["cnenAplic", "inca", "okuno"]
  },
  radioterapia: {
    d: { x: "A radiação ionizante pode danificar células. Como, então, ela é usada para tratar o câncer?",
      q: "Qual é o seu palpite?", op: ["Concentrando a dose no tumor e poupando os tecidos sadios", "Irradiando o corpo inteiro com dose alta", "Ela não é usada no câncer"],
      r: "A radioterapia concentra a dose no tumor, com planejamento, feixes de várias direções e sessões divididas, para poupar ao máximo os tecidos sadios. As células tumorais são, em geral, mais sensíveis e se reparam pior." },
    o: ["Descrever a radioterapia", "Diferenciar teleterapia e braquiterapia", "Relacionar radioterapia e proteção dos tecidos sadios"],
    e: [
      { b: "tab", h: "Tipos de radioterapia", cab: ["Tipo", "Como é", "Fontes"], l: [["Teleterapia", "o feixe vem de fora do corpo", "aceleradores lineares; antigamente, muito [[n:co-60]]"], ["Braquiterapia", "a fonte fica dentro ou junto do tumor", "irídio-192, iodo-125"], ["Terapia com radiofármacos", "o radionuclídeo vai ao tumor pelo sangue", "[[n:i-131]], [[n:ra-223]]"]] },
      { b: "txt", t: "<p>A dose total é dividida em sessões (<b>fracionamento</b>), o que dá tempo para os tecidos sadios se repararem.</p>" }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "co-60", h: "O cobalto-60 das antigas bombas de cobalto" }],
    i: [{ b: "calc", h: "Troca de fonte", p: "Uma fonte de [[n:co-60]] (meia-vida de cerca de 5,27 anos) é trocada quando a atividade cai à metade. De quantos em quantos anos, aproximadamente?", r: 5.27, tol: 0.1, rot: "Anos", ex: "Uma meia-vida: cerca de 5,27 anos ([[mv:co-60]]).", dica: "Cair à metade leva uma meia-vida." }],
    x: [{ b: "classif", h: "Tele ou braqui?", cats: ["Teleterapia", "Braquiterapia"], l: [["Acelerador linear apontado para o tumor", 0], ["Sementes de iodo-125 implantadas na próstata", 1], ["Feixe γ de [[n:co-60]] vindo do aparelho", 0], ["Fonte de irídio-192 colocada junto ao tumor", 1]], ok: "Isso: tele é de longe; braqui é de perto." }],
    a: [{ b: "cards", l: [["INCA", "O Instituto Nacional de Câncer orienta o tratamento pelo SUS, incluindo a radioterapia.", "🇧🇷"], ["Goiânia, 1987", "O acidente começou com uma fonte de césio-137 de um aparelho de radioterapia abandonado. Veja no Mundo 10.", "⚠️"]] }],
    c: "Marie Curie incentivou o uso do rádio no tratamento de tumores já nas primeiras décadas do século XX.",
    q: [
      { p: "Na braquiterapia, a fonte fica:", op: ["Dentro ou junto do tumor", "Longe do corpo", "Fora do hospital"], c: 0, ex: "Braqui vem do grego: curto, perto." },
      { p: "Por que se divide a dose em sessões?", op: ["Para os tecidos sadios se repararem", "Para gastar menos energia", "Porque a máquina esquenta"], c: 0, ex: "É o fracionamento." },
      { p: "A radioterapia busca:", op: ["Concentrar a dose no tumor", "Irradiar o corpo todo", "Tornar o paciente radioativo"], c: 0, ex: "Na teleterapia, o paciente não fica radioativo." }
    ],
    k: ["Radioterapia concentra a dose no tumor.", "Teleterapia: feixe externo; braquiterapia: fonte junto ao tumor.", "O fracionamento protege os tecidos sadios."],
    g: [["Radioterapia", "Tratamento com radiação ionizante, sobretudo de tumores."], ["Teleterapia", "Radioterapia com feixe externo."], ["Braquiterapia", "Radioterapia com a fonte junto ao tumor."], ["Fracionamento", "Divisão da dose total em sessões."]],
    ref: ["inca", "okuno", "icrp103"]
  },
  alimentos: {
    d: { x: "Um morango irradiado com raios γ dura mais na geladeira. Ele fica radioativo?",
      q: "Qual é o seu palpite?", op: ["Não: a irradiação não deixa o alimento radioativo", "Sim, fica radioativo para sempre", "Sim, por alguns dias"],
      r: "Não. Os raios γ atravessam o alimento, eliminam microrganismos e insetos e não deixam radionuclídeos. É como uma luz muito energética que passa e vai embora." },
    o: ["Explicar a irradiação de alimentos", "Diferenciar irradiação e contaminação", "Reconhecer o símbolo radura"],
    e: [
      { b: "txt", t: "<p>Na <b>irradiação de alimentos</b>, o produto é exposto a raios γ (em geral do [[n:co-60]]), a feixes de elétrons ou a raios X, em doses controladas. A radiação elimina bactérias, fungos e insetos, retarda o brotamento e aumenta a validade.</p>" },
      { b: "alerta", h: "Irradiado não é contaminado", t: "Um alimento irradiado não contém material radioativo. Ele só ficaria radioativo se partículas radioativas fossem parar nele, o que se chama contaminação." },
      { b: "lista", h: "Usos", l: ["Especiarias e temperos.", "Frutas e legumes: retardar o amadurecimento.", "Batata e cebola: impedir o brotamento.", "Esterilização de materiais médicos, como seringas e luvas."] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "co-60", h: "A fonte γ mais usada na irradiação" }],
    i: [{ b: "classif", h: "Fica radioativo?", cats: ["Não fica radioativo", "Fica com material radioativo"], l: [["Morango irradiado com γ do [[n:co-60]]", 0], ["Seringa esterilizada com raios γ", 0], ["Verdura com pó de [[n:cs-137]] depositado", 1], ["Paciente depois de um raio X", 0]], ok: "Isso: só fica radioativo o que recebe material radioativo." }],
    x: [{ b: "calc", h: "Validade", p: "Uma fruta dura 6 dias; irradiada, dura 2,5 vezes mais. Quantos dias passa a durar?", r: 15, rot: "Dias", ex: "6 × 2,5 = 15 dias. (Os números deste exemplo são ilustrativos.)", dica: "Multiplique 6 por 2,5." }],
    a: [{ b: "cards", l: [["Radura", "Símbolo internacional que identifica alimentos irradiados: uma planta estilizada dentro de um círculo.", "🌱"], ["No Brasil", "A irradiação de alimentos é regulamentada pela Anvisa.", "🇧🇷"]] }],
    c: "A irradiação de alimentos é aprovada pela FAO e pela OMS em dezenas de países.",
    q: [
      { p: "Um alimento irradiado fica radioativo?", op: ["Não", "Sim", "Depende da cor"], c: 0, ex: "A radiação passa e não deixa radionuclídeos." },
      { p: "Para que serve irradiar alimentos?", op: ["Eliminar microrganismos e aumentar a validade", "Deixar o alimento radioativo", "Mudar o sabor"], c: 0, ex: "Conservação e segurança." },
      { p: "Qual é a fonte γ mais usada?", op: ["[[n:co-60]]", "[[n:u-238]]", "[[n:c-14]]"], c: 0, ex: "Cobalto-60, que emite raios γ energéticos." }
    ],
    k: ["Irradiar alimentos elimina microrganismos.", "Alimento irradiado não fica radioativo.", "Irradiação é diferente de contaminação."],
    g: [["Irradiação de alimentos", "Exposição de alimentos à radiação ionizante para conservá-los."], ["Radura", "Símbolo internacional de alimento irradiado."]],
    ref: ["iaeaAlim", "cnenAplic", "okuno"]
  },
  datacao: {
    d: { x: "Um pedaço de carvão de uma fogueira antiga tem só um quarto do carbono-14 de uma madeira viva. Há quanto tempo a árvore morreu?",
      q: "Qual é o seu palpite?", op: ["Cerca de 11 400 anos (duas meias-vidas)", "Cerca de 5700 anos", "Cerca de 1 milhão de anos"],
      r: "Duas meias-vidas: 2 × 5700 = cerca de 11 400 anos. Enquanto vivo, o ser absorve carbono-14; depois da morte, só decai." },
    o: ["Explicar a datação por carbono-14", "Calcular idades simples", "Conhecer outros métodos de datação"],
    e: [
      { b: "txt", t: "<p>Seres vivos trocam carbono com o ambiente e mantêm uma proporção quase constante de carbono-14. Quando morrem, a troca para, e o carbono-14 decai com meia-vida de [[mv:c-14]]. Medindo quanto resta, estima-se a idade.</p>" },
      { b: "tab", h: "Métodos de datação", cab: ["Método", "Nuclídeo", "Meia-vida", "Usado para"], l: [["Carbono-14", "[[nome:c-14]]", "[[mv:c-14]]", "restos orgânicos de até cerca de 50 mil anos"], ["Potássio-argônio", "[[nome:k-40]]", "[[mv:k-40]]", "rochas vulcânicas"], ["Urânio-chumbo", "[[nome:u-238]] e [[nome:u-235]]", "bilhões de anos", "as rochas mais antigas e a idade da Terra"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "c-14", h: "O carbono-14 e o decaimento β⁻" }],
    i: [{ b: "ex", p: "Um osso tem 1/8 do carbono-14 original.", l: ["1/8 = (1/2)³: três meias-vidas.", "3 × 5700 = 17 100 anos."] }],
    x: [{ b: "calc", h: "Data", p: "Um tecido tem 1/2 do carbono-14 original. Qual é a idade aproximada, em anos?", r: 5700, tol: 50, rot: "Idade", u: "anos", ex: "Uma meia-vida: cerca de 5700 anos.", dica: "Metade: uma meia-vida." }, { b: "calc", h: "Data", p: "Uma semente tem 1/16 do carbono-14 original. Qual é a idade aproximada, em anos?", r: 22800, tol: 100, rot: "Idade", u: "anos", ex: "1/16 = (1/2)⁴; 4 × 5700 = 22 800 anos.", dica: "Quantas vezes 1 foi dividido por 2 até 1/16?" }],
    a: [{ b: "cards", l: [["Arqueologia no Brasil", "O carbono-14 ajudou a datar sítios arqueológicos como os da Serra da Capivara, no Piauí.", "🏺"], ["Idade da Terra", "A datação urânio-chumbo de meteoritos indica cerca de 4,5 bilhões de anos.", "🌍"]] }],
    c: "Willard Libby desenvolveu a datação por carbono-14 e recebeu o Nobel de Química de 1960.",
    q: [
      { p: "Depois que um ser vivo morre, o carbono-14:", op: ["Só decai, sem reposição", "Aumenta", "Fica constante"], c: 0, ex: "A troca com o ambiente para." },
      { p: "Por que o carbono-14 não serve para datar dinossauros?", op: ["Depois de cerca de 50 mil anos, sobra C-14 de menos para medir", "Porque dinossauros não tinham carbono", "Porque é proibido"], c: 0, ex: "Dinossauros têm dezenas de milhões de anos." },
      { p: "Qual método data rochas muito antigas?", op: ["Urânio-chumbo", "Carbono-14", "Trítio"], c: 0, ex: "O urânio tem meias-vidas de bilhões de anos." }
    ],
    k: ["Seres vivos mantêm C-14 constante; depois da morte, ele decai.", "Idade = número de meias-vidas × 5700 anos.", "Rochas antigas: urânio-chumbo e potássio-argônio."],
    g: [["Datação radiométrica", "Estimativa de idade pela quantidade restante de um radionuclídeo."]],
    ref: ["libby", "nobel", "atkins"]
  },
  industria: {
    d: { x: "Como saber se a solda de um oleoduto de aço está perfeita por dentro, sem cortá-lo?",
      q: "Qual é o seu palpite?", op: ["Fazendo uma \"radiografia\" da solda com raios γ", "Batendo com um martelo", "Pesando o tubo"],
      r: "Com a gamagrafia: uma fonte γ de um lado e um filme ou detector do outro. Falhas na solda deixam passar mais radiação e aparecem na imagem." },
    o: ["Citar usos industriais da radioatividade", "Relacionar cada uso a uma propriedade da radiação", "Reconhecer os cuidados com fontes industriais"],
    e: [
      { b: "tab", h: "Usos na indústria", cab: ["Uso", "Como funciona", "Exemplo de fonte"], l: [["Gamagrafia", "imagem de soldas e peças com raios γ", "irídio-192, [[n:co-60]]"], ["Medidores de nível e espessura", "a radiação que atravessa indica a quantidade de material", "[[n:cs-137]], fontes β"], ["Traçadores", "pequenas quantidades de radionuclídeo seguem um fluido e revelam vazamentos", "vários, de meia-vida curta"], ["Esterilização", "raios γ eliminam microrganismos em produtos embalados", "[[n:co-60]]"], ["Detectores de fumaça", "a α ioniza o ar da câmara", "[[n:am-241]]"]] },
      { b: "alerta", h: "Fontes exigem controle", t: "Fontes industriais e médicas são registradas e fiscalizadas pela CNEN. Uma fonte perdida ou abandonada pode causar acidentes graves." }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "am-241,cs-137", h: "Amerício-241 e césio-137" }],
    i: [{ b: "classif", h: "Que propriedade é usada?", cats: ["Poder de penetração", "Poder de ionização", "Facilidade de detecção (traçador)"], l: [["Gamagrafia de soldas", 0], ["Detector de fumaça", 1], ["Achar vazamento num cano enterrado", 2], ["Medidor de espessura de papel", 0]], ok: "Isso." }],
    x: [{ b: "calc", h: "Quanto tempo a fonte dura?", p: "Uma fonte de [[n:cs-137]] (meia-vida de cerca de 30 anos) é usada até cair a 1/4 da atividade inicial. Por quantos anos, aproximadamente?", r: 60, tol: 1, rot: "Anos", ex: "1/4 = duas meias-vidas: cerca de 60 anos ([[mv:cs-137]] cada).", dica: "1/4 corresponde a quantas meias-vidas?" }],
    a: [{ b: "cards", l: [["Petróleo", "Sondas com fontes radioativas ajudam a analisar rochas em poços de petróleo.", "🛢️"], ["Agricultura", "Traçadores mostram como as plantas absorvem fertilizantes.", "🌾"]] }],
    c: "Raios γ esterilizam boa parte das seringas, luvas e curativos descartáveis usados nos hospitais.",
    q: [
      { p: "A gamagrafia usa a radiação γ por causa do seu:", op: ["Alto poder de penetração", "Alto poder de ionização", "Peso"], c: 0, ex: "Os raios γ atravessam o aço." },
      { p: "Um traçador radioativo serve para:", op: ["Seguir o caminho de uma substância", "Esquentar a substância", "Deixar a substância estável"], c: 0, ex: "Pequenas quantidades são fáceis de detectar." },
      { p: "No Brasil, quem fiscaliza fontes radioativas?", op: ["A CNEN", "O Detran", "Ninguém"], c: 0, ex: "Comissão Nacional de Energia Nuclear." }
    ],
    k: ["Gamagrafia, medidores, traçadores e esterilização.", "Cada uso explora uma propriedade da radiação.", "Fontes são registradas e fiscalizadas pela CNEN."],
    g: [["Gamagrafia", "Imagem de peças obtida com raios γ."], ["Traçador radioativo", "Radionuclídeo usado para seguir o caminho de uma substância."]],
    ref: ["cnenAplic", "cnen", "iaea"]
  },
  "energia-sociedade": {
    d: { x: "Um país precisa de mais eletricidade e quer reduzir as emissões de CO₂. A energia nuclear é uma boa opção?",
      q: "Qual é o seu palpite?", op: ["Depende: tem vantagens e desvantagens que a sociedade precisa pesar", "Sempre sim", "Sempre não"],
      r: "Depende. A energia nuclear quase não emite CO₂ na operação e gera muita energia, mas tem custo alto, rejeitos de vida longa e exige segurança rigorosa. A decisão envolve ciência, economia, ética e política." },
    o: ["Discutir o papel da energia nuclear na matriz elétrica", "Avaliar argumentos com base em evidências", "Comparar fontes de energia"],
    e: [
      { b: "tab", h: "Comparação de fontes (qualitativa)", cab: ["Fonte", "Emissão de CO₂ na operação", "Depende do clima?", "Principal desafio"], l: [["Nuclear", "muito baixa", "não", "rejeitos e custo"], ["Hidrelétrica", "baixa", "sim (chuvas)", "áreas alagadas"], ["Solar e eólica", "muito baixa", "sim", "armazenamento"], ["Termelétrica a carvão ou gás", "alta", "não", "emissões e poluição"]] },
      { b: "txt", t: "<p>No Brasil, a eletricidade vem sobretudo de hidrelétricas e, cada vez mais, de eólicas e solares. A energia nuclear responde por uma parcela pequena, de poucos por cento.</p>" }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "u-235", h: "O urânio-235, combustível das usinas" }],
    i: [{ b: "classif", h: "Argumento a favor ou contra?", cats: ["A favor", "Contra"], l: [["Funciona dia e noite, com qualquer clima", 0], ["Gera rejeitos que duram milhares de anos", 1], ["Emite pouco CO₂ na operação", 0], ["O custo de construção é muito alto", 1]], ok: "Isso: os dois lados têm argumentos reais." }],
    x: [{ b: "ordenar", h: "Etapas de uma boa decisão", l: ["Levantar as necessidades de energia", "Reunir evidências sobre cada fonte", "Comparar custos, riscos e benefícios", "Ouvir a sociedade e decidir"], ok: "Ordem razoável: necessidade, evidência, comparação, decisão.", dica: "Primeiro o problema, por último a decisão." }],
    a: [{ b: "cards", l: [["Angra 1 e Angra 2", "Juntas, abastecem uma parte importante da energia do estado do Rio de Janeiro.", "🏭"], ["Clima", "O IPCC inclui a energia nuclear entre as fontes de baixa emissão de carbono.", "🌡️"]] }],
    c: "França, Estados Unidos e China estão entre os países com mais reatores nucleares em operação.",
    q: [
      { p: "Uma vantagem da energia nuclear é:", op: ["Baixa emissão de CO₂ na operação", "Não gerar rejeitos", "Não precisar de segurança"], c: 0, ex: "Os rejeitos e a segurança são desafios." },
      { p: "A principal fonte de eletricidade do Brasil é:", op: ["Hidrelétrica", "Nuclear", "Carvão"], c: 0, ex: "As hidrelétricas dominam a matriz elétrica brasileira." },
      { p: "A decisão de usar energia nuclear deve:", op: ["Pesar evidências, riscos, custos e a opinião da sociedade", "Ser tomada só por gosto", "Ignorar os rejeitos"], c: 0, ex: "É uma questão CTSA: ciência, tecnologia, sociedade e ambiente." }
    ],
    k: ["Energia nuclear: baixa emissão, muita energia, mas rejeitos e custo.", "No Brasil, é uma parcela pequena da matriz.", "A decisão envolve ciência e sociedade."],
    g: [["Matriz elétrica", "Conjunto das fontes que geram a eletricidade de um país."]],
    ref: ["cnen", "iaea", "unscear"]
  }
};
