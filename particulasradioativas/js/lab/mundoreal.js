/* RadioLab 3D · Mundo Real: radioatividade no cotidiano (V7.0, seção 25). Quinze módulos, só conteúdo.
   Cada um: situação-problema, contextualização, conceitos, ilustração (esquema), estudo de caso, recursos interativos,
   modelo 3D quando pertinente, benefícios, limitações, questões éticas/sociais/ambientais, exercícios e referências.
   Sem sensacionalismo: nem toda radiação é prejudicial, e todo uso tem benefícios e limites. */

export const MUNDO = [
  { id: "radioterapia", n: 1, ic: "🎯", t: "Radioterapia",
    problema: "Uma pessoa com câncer vai fazer radioterapia por várias semanas. Se a radiação pode danificar células, como ela é usada para curar?",
    contexto: "A radioterapia usa radiação ionizante para destruir células tumorais ou impedir que se multipliquem. Hoje, a maior parte dos tratamentos externos (teleterapia) usa aceleradores lineares, que produzem raios X de alta energia ou feixes de elétrons; ainda existem equipamentos com fontes de [[nome:co-60]]. Na braquiterapia, fontes seladas são colocadas dentro ou bem perto do tumor.",
    conceitos: ["Radiação ionizante danifica o DNA das células; células que se dividem muito, como as tumorais, são mais sensíveis.", "A dose é planejada para concentrar a energia no tumor e poupar os tecidos sadios.", "O tratamento é dividido em sessões (fracionamento), para que os tecidos sadios se recuperem entre elas.", "O paciente de teleterapia não fica radioativo: é irradiação, não contaminação."],
    esquema: ["Planejamento (imagens e cálculo da dose)", "Feixe de raios X ou de uma fonte de Co-60", "Tumor recebe a dose", "Sessões ao longo de semanas"],
    caso: "Fontes de radioterapia precisam ser controladas do início ao fim. Em 1987, em Goiânia, a fonte de [[nome:cs-137]] de um equipamento de teleterapia desativado, deixado num prédio abandonado, foi retirada e aberta por pessoas que não sabiam do perigo. O pó de cloreto de césio se espalhou, e o resultado foi o maior acidente radiológico do Brasil. O caso mudou as regras de controle e descarte de fontes no país.",
    calc: { id: "co-60", t: 10, u: "a", pergunta: "Uma fonte de cobalto-60 perde atividade com o tempo. Quanto resta depois de" },
    modelo: "co-60", links: [["⏳ Simular o decaimento do cobalto-60", "#/meiavida/co-60"], ["🛡️ Experimento: proteção radiológica", "#/laboratorio/protecao"]],
    benef: ["Cura ou controle de muitos tipos de câncer, sozinha ou com cirurgia e quimioterapia.", "Alívio de dores e sintomas em casos avançados (radioterapia paliativa)."],
    limites: ["Pode causar efeitos colaterais nos tecidos próximos (pele, mucosas).", "Exige equipamentos caros, física médica e manutenção constante."],
    etica: ["A oferta de radioterapia não é igual em todas as regiões, o que afeta o tempo de espera dos pacientes.", "Fontes fora de uso precisam de guarda e descarte seguros: o abandono de uma fonte foi a origem do acidente de Goiânia."],
    ex: [
      { p: "Por que a radioterapia é dividida em várias sessões?", op: ["Para os tecidos sadios se recuperarem entre as sessões", "Porque o aparelho esquenta", "Porque a radiação só funciona à noite", "Para o paciente ficar radioativo aos poucos"], c: 0, ex: "O fracionamento aproveita a diferença de recuperação entre células sadias e tumorais." },
      { p: "Depois de uma sessão de teleterapia, o paciente:", op: ["não emite radiação: a fonte ficou no equipamento", "fica radioativo por alguns anos", "precisa ficar isolado para sempre", "vira uma fonte de cobalto-60"], c: 0, ex: "É irradiação: a radiação atravessa o corpo e, ao desligar o feixe, a exposição termina." }
    ], refs: ["inca", "okuno", "goiania", "cnenAplic"] },

  { id: "medicina-nuclear", n: 2, ic: "💊", t: "Medicina nuclear",
    problema: "Um médico quer ver como a tireoide de um paciente está funcionando, e não só a forma dela. Como uma substância radioativa pode mostrar o funcionamento de um órgão?",
    contexto: "Na medicina nuclear, o paciente recebe um radiofármaco: uma molécula que vai para um órgão ou tecido específico, ligada a um radionuclídeo. A radiação que sai do corpo forma imagens do funcionamento (diagnóstico) ou, com outros radionuclídeos, destrói células doentes (terapia). O [[nome:i-131]] (T½ = [[mv:i-131]]) é usado no tratamento do hipertireoidismo e do câncer de tireoide, porque a tireoide concentra iodo. Para imagens, o radionuclídeo mais usado é o tecnécio-99m, com meia-vida de cerca de 6 horas, que decai para o [[nome:tc-99]].",
    conceitos: ["Radiofármaco = molécula que “procura” o órgão + radionuclídeo que “avisa” onde ela está.", "Para diagnóstico, prefere-se meia-vida curta e emissão γ, que sai do corpo e chega ao detector.", "Para terapia, prefere-se uma emissão que deposite energia perto (como a β⁻ do iodo-131).", "A quantidade usada é planejada para o menor valor que resolve o exame ou o tratamento."],
    esquema: ["Radiofármaco administrado", "Concentra-se no órgão", "Radiação γ sai do corpo", "Câmera forma a imagem do funcionamento"],
    caso: "Iodoterapia: um paciente com hipertireoidismo recebe iodo-131 por via oral. A tireoide absorve o iodo, e a radiação β⁻ reduz a atividade da glândula. Por alguns dias, o paciente segue orientações simples (como evitar contato próximo prolongado com crianças e gestantes), porque o iodo-131 está no corpo e parte é eliminada pela urina. Com a meia-vida de cerca de 8 dias e a eliminação pelo corpo, a atividade cai depressa.",
    calc: { id: "i-131", t: 30, u: "d", pergunta: "Quanto do iodo-131 ainda resta (só pelo decaimento) depois de" },
    modelo: "i-131", links: [["⏳ Simular o decaimento do iodo-131", "#/meiavida/i-131"], ["📈 Experimento: construção de gráficos", "#/laboratorio/graficos"]],
    benef: ["Mostra o funcionamento dos órgãos, muitas vezes antes de surgirem alterações de forma.", "Permite tratar doenças da tireoide e alguns tumores sem cirurgia."],
    limites: ["Radionuclídeos de meia-vida curta exigem produção e transporte rápidos.", "Há exposição à radiação, que precisa ser justificada pelo benefício do exame."],
    etica: ["O Brasil depende da importação de parte dos insumos (como o molibdênio-99, que gera o tecnécio-99m); falhas de fornecimento já atrasaram exames.", "O descarte de materiais e a orientação aos pacientes evitam exposições desnecessárias de outras pessoas."],
    ex: [
      { p: "Por que o iodo-131 é usado para tratar a tireoide?", op: ["Porque a tireoide concentra iodo, e o radionuclídeo vai direto para ela", "Porque ele é estável", "Porque ele emite só luz visível", "Porque ele não é absorvido pelo corpo"], c: 0, ex: "A química do iodo leva o radionuclídeo ao órgão; a radiação age ali." },
      { p: "Para uma imagem de diagnóstico, qual é a melhor combinação?", op: ["Meia-vida curta e emissão γ", "Meia-vida de milhares de anos e emissão α", "Nenhuma radiação", "Meia-vida longa e emissão α"], c: 0, ex: "A γ sai do corpo e é detectada; a meia-vida curta reduz a exposição depois do exame." }
    ], refs: ["cnenAplic", "okuno", "iaea"] },

  { id: "pet-spect", n: 3, ic: "🖥️", t: "PET e SPECT",
    problema: "Num exame de PET, o tumor aparece “aceso” na imagem. De onde vem essa luz, se o paciente recebeu uma glicose modificada?",
    contexto: "Na tomografia por emissão de pósitrons (PET), o paciente recebe um radiofármaco com um emissor β⁺, como a fluordesoxiglicose com [[nome:f-18]] (T½ = [[mv:f-18]]). Células que consomem muita glicose, como muitas células tumorais, acumulam mais radiofármaco. Cada pósitron emitido encontra um elétron e os dois se aniquilam, produzindo dois fótons γ de 511 keV em sentidos opostos; um anel de detectores registra os pares e reconstrói a imagem em 3D. Na SPECT, o radiofármaco emite γ diretamente (como o tecnécio-99m), e uma câmera gira em torno do paciente.",
    conceitos: ["β⁺: um próton do núcleo vira nêutron e sai um pósitron (a antipartícula do elétron).", "Aniquilação: pósitron + elétron → dois fótons γ de 511 keV, em sentidos opostos.", "A detecção em coincidência (dois fótons ao mesmo tempo) localiza a origem.", "PET e SPECT mostram função (metabolismo, fluxo); tomografia e ressonância mostram mais a forma."],
    esquema: ["Glicose com F-18 injetada", "Célula ativa acumula", "β⁺ + elétron → 2 fótons γ opostos", "Anel de detectores reconstrói a imagem"],
    caso: "O flúor-18 é produzido num cíclotron. Como a meia-vida é de menos de 2 horas, o radiofármaco precisa chegar ao hospital poucas horas depois de produzido: cidades longe de um cíclotron têm mais dificuldade para oferecer o exame.",
    calc: { id: "f-18", t: 4, u: "h", pergunta: "Quanto do flúor-18 produzido resta depois de uma viagem de" },
    modelo: "f-18", links: [["⏳ Simular o decaimento do flúor-18", "#/meiavida/f-18"], ["⚖️ Experimento: comparação entre radionuclídeos", "#/laboratorio/comparar"]],
    benef: ["Localiza tumores e metástases e avalia a resposta ao tratamento.", "Estuda o funcionamento do cérebro e do coração."],
    limites: ["Depende de cíclotron próximo (PET) e de equipamentos caros.", "Nem todo tumor consome muita glicose, e inflamações também acumulam o radiofármaco."],
    etica: ["A distribuição desigual de cíclotrons e de aparelhos de PET afeta o acesso ao exame.", "A exposição do paciente e da equipe é pequena, mas precisa ser justificada e otimizada."],
    ex: [
      { p: "Na PET, o que o detector registra?", op: ["Dois fótons γ em sentidos opostos, produzidos na aniquilação do pósitron", "O pósitron saindo do corpo", "Partículas α", "Luz visível do tumor"], c: 0, ex: "O pósitron se aniquila perto de onde foi emitido; os dois fótons de 511 keV saem do corpo." },
      { p: "Por que o flúor-18 precisa ser usado poucas horas depois de produzido?", op: ["Porque a meia-vida dele é de cerca de 110 minutos", "Porque ele explode", "Porque ele vira urânio", "Porque ele é estável"], c: 0, ex: "Em poucas horas, restam frações pequenas: (1/2) a cada 110 minutos." }
    ], refs: ["cnenAplic", "okuno", "iaea"] },

  { id: "esterilizacao", n: 4, ic: "🧫", t: "Esterilização de materiais médicos",
    problema: "Seringas, luvas e fios de sutura chegam ao hospital estéreis e dentro da embalagem fechada. Como esterilizar algo sem abrir o pacote e sem derreter o plástico?",
    contexto: "Muitos materiais médicos descartáveis são esterilizados por radiação: passam por câmaras com fontes de [[nome:co-60]] (radiação γ) ou por aceleradores de elétrons, já embalados. A radiação mata microrganismos danificando o DNA deles, sem aquecer o material.",
    conceitos: ["A radiação γ atravessa a embalagem e o produto.", "Não há calor: serve para plásticos que derreteriam numa autoclave.", "O material não fica radioativo: as energias usadas estão abaixo das que ativariam os núcleos.", "A dose é validada para cada produto."],
    esquema: ["Produto já embalado", "Passa pela câmara de irradiação", "Radiação mata os microrganismos", "Produto estéril, sem ficar radioativo"],
    caso: "Bancos de tecidos usam a irradiação para esterilizar enxertos (como pele e ossos) usados em queimados e em cirurgias, reduzindo o risco de transmitir infecções.",
    calc: { id: "co-60", t: 5.27, u: "a", pergunta: "Uma fonte de cobalto-60 de esterilização precisa ser reposta aos poucos. Quanto resta depois de" },
    modelo: "co-60", links: [["🧤 Experimento: irradiação × contaminação", "#/laboratorio/irradiacao"]],
    benef: ["Esteriliza produtos já embalados, em grande quantidade.", "Funciona a frio, sem resíduos químicos."],
    limites: ["Alguns materiais mudam de cor ou ficam frágeis com a radiação.", "As instalações exigem blindagem, controle e licenciamento."],
    etica: ["Instalações com fontes intensas exigem segurança contra roubo e acidentes.", "A confiança do público depende de informação clara de que o produto não fica radioativo."],
    ex: [
      { p: "Uma seringa esterilizada por radiação γ:", op: ["não fica radioativa e pode ser usada", "fica radioativa por alguns dias", "precisa ser lavada antes de usar", "só pode ser usada em radioterapia"], c: 0, ex: "É irradiação: a fonte fica na câmara." },
      { p: "Por que a esterilização por radiação é boa para plásticos?", op: ["Porque não usa calor", "Porque derrete o plástico", "Porque deixa o plástico radioativo", "Porque só funciona com metal"], c: 0, ex: "A autoclave usa vapor quente; a radiação esteriliza a frio." }
    ], refs: ["cnenAplic", "okuno"] },

  { id: "alimentos", n: 5, ic: "🧅", t: "Irradiação de alimentos",
    problema: "No supermercado, você encontra um pacote com o símbolo de uma planta num círculo e a frase “alimento tratado por processo de irradiação”. Ele é seguro? Ficou radioativo?",
    contexto: "A irradiação de alimentos usa doses controladas de radiação γ, raios X ou feixes de elétrons para inibir o brotamento (batata, cebola, alho), eliminar insetos de grãos e frutas e reduzir microrganismos que causam doenças ou estragam o alimento. No Brasil, a prática é regulamentada pela ANVISA, e o rótulo precisa informar o tratamento. O alimento não fica radioativo.",
    conceitos: ["É irradiação: a fonte não entra em contato com o alimento e não fica nele.", "A dose é escolhida para o objetivo: baixa para brotamento, maior para microrganismos.", "O símbolo internacional (Radura) e a frase no rótulo informam o consumidor.", "A irradiação complementa, mas não substitui, a higiene e a refrigeração."],
    esquema: ["Alimento embalado", "Dose controlada de radiação", "Menos brotos, insetos e microrganismos", "Rótulo informa o tratamento"],
    caso: "Frutas exportadas podem ser irradiadas para eliminar pragas, como a mosca-das-frutas, sem usar fumigantes químicos. A FAO e a IAEA mantêm um programa conjunto que orienta países sobre o uso seguro da técnica.",
    calc: null, modelo: "co-60", links: [["🧤 Experimento: irradiação × contaminação", "#/laboratorio/irradiacao"]],
    benef: ["Aumenta o tempo de armazenamento e reduz perdas.", "Reduz microrganismos causadores de doenças e substitui alguns tratamentos químicos."],
    limites: ["Pode alterar um pouco o sabor, a textura ou algumas vitaminas.", "Não elimina toxinas já formadas nem recupera um alimento estragado."],
    etica: ["O consumidor tem direito à informação no rótulo e à escolha.", "O medo da palavra “radiação” pode levar a rejeitar um alimento seguro: informação científica ajuda a decidir."],
    ex: [
      { p: "Um alimento irradiado:", op: ["não é radioativo", "é radioativo e perigoso", "precisa ficar guardado 100 anos", "emite luz no escuro"], c: 0, ex: "A radiação atravessa o alimento e a fonte fica fora: não há contaminação." },
      { p: "Qual destes NÃO é um objetivo da irradiação de alimentos?", op: ["Tornar o alimento radioativo para conservar", "Inibir o brotamento", "Eliminar insetos", "Reduzir microrganismos"], c: 0, ex: "A irradiação não torna o alimento radioativo." }
    ], refs: ["iaeaAlim", "anvisa", "cnenAplic"] },

  { id: "agricultura", n: 6, ic: "🌾", t: "Aplicações agrícolas",
    problema: "Uma praga ataca pomares de frutas. Agrotóxicos matam também insetos úteis. Existe um jeito de controlar a praga usando radiação, sem espalhar veneno?",
    contexto: "Na técnica do inseto estéril, machos da praga são criados em grande quantidade e esterilizados por radiação. Soltos no campo, eles acasalam com as fêmeas selvagens, que não geram descendentes; com o tempo, a população da praga diminui. A técnica já foi usada contra a mosca-das-frutas e a mosca-da-bicheira. A radiação também induz mutações usadas no melhoramento de plantas e, com traçadores radioativos, permite estudar como as plantas absorvem nutrientes e fertilizantes.",
    conceitos: ["A radiação danifica o DNA das células reprodutivas do inseto, que fica estéril, mas continua vivo e ativo.", "O inseto estéril não é radioativo (é irradiação).", "Mutação induzida: a radiação aumenta a variedade genética, e os agricultores selecionam as plantas úteis.", "Traçadores: um radionuclídeo “marca” um nutriente e mostra o caminho dele na planta."],
    esquema: ["Criação de machos", "Esterilização por radiação", "Soltura no campo", "Fêmeas sem descendentes: a praga diminui"],
    caso: "No Brasil, a biofábrica Moscamed, em Juazeiro (BA), produz insetos estéreis para o controle da mosca-das-frutas no Vale do São Francisco, uma região exportadora de frutas.",
    calc: null, modelo: null, links: [["🔍 Investigação: por que os núcleos são instáveis?", "#/investigar/instaveis"]],
    benef: ["Controle de pragas com menos agrotóxicos.", "Variedades de plantas mais resistentes ou produtivas."],
    limites: ["A técnica do inseto estéril exige criar e soltar milhões de insetos por muito tempo.", "Só funciona bem em programas de área ampla, coordenados com outras medidas."],
    etica: ["Reduzir agrotóxicos traz benefícios ambientais e para a saúde dos trabalhadores rurais.", "Variedades obtidas por mutação induzida precisam de avaliação como qualquer nova variedade."],
    ex: [
      { p: "Na técnica do inseto estéril, a radiação é usada para:", op: ["esterilizar os machos criados", "matar todas as fêmeas do campo", "tornar as frutas radioativas", "aumentar o número de insetos férteis"], c: 0, ex: "Machos estéreis competem com os selvagens e reduzem os descendentes." },
      { p: "Um inseto esterilizado por radiação e solto no campo é radioativo?", op: ["Não: foi irradiado, não contaminado", "Sim, por toda a vida", "Sim, e contamina as frutas", "Só à noite"], c: 0, ex: "Irradiação não deixa material radioativo no inseto." }
    ], refs: ["sit", "cnenAplic"] },

  { id: "carbono14", n: 7, ic: "🦴", t: "Datação por carbono-14",
    problema: "Arqueólogos encontraram restos de uma fogueira numa caverna. Quantos anos tem aquele carvão?",
    contexto: "Na alta atmosfera, nêutrons produzidos pelos raios cósmicos transformam nitrogênio-14 em [[nome:c-14]]. O C-14 entra no gás carbônico, nas plantas e nos animais. Enquanto vivos, os organismos mantêm a proporção de C-14 do ambiente; depois da morte, ela diminui pelo decaimento β⁻ (T½ = [[mv:c-14]]). Medindo quanto C-14 resta, calcula-se há quanto tempo o organismo morreu. O método foi desenvolvido por Willard Libby, que recebeu o Nobel de Química de 1960.",
    conceitos: ["Idade = T½ × log₂(fração inicial / fração restante).", "Serve para materiais que já foram vivos (madeira, carvão, ossos, tecidos), até cerca de 50 000 anos.", "A idade precisa ser calibrada, porque a produção de C-14 na atmosfera variou ao longo do tempo (curvas IntCal).", "A meia-vida não muda com a temperatura nem com a química do material."],
    esquema: ["Raios cósmicos produzem C-14", "Seres vivos incorporam C-14", "Depois da morte, o C-14 decai", "Mede-se o que resta e calcula-se a idade"],
    caso: "Um carvão de fogueira tem um quarto do C-14 de uma árvore viva. São duas meias-vidas: cerca de 11 400 anos. Com a calibração, o laboratório transforma esse valor em anos de calendário com uma faixa de incerteza.",
    calc: { id: "c-14", t: 11400, u: "a", pergunta: "Quanto do carbono-14 resta numa amostra de" },
    modelo: "c-14", links: [["🦴 Experimento: datação radioativa", "#/laboratorio/datacao"], ["⏳ Simulador com o carbono-14", "#/meiavida/c-14"]],
    benef: ["Dá cronologia a sítios arqueológicos, fósseis recentes e mudanças do clima.", "Ajuda a verificar a autenticidade de objetos históricos."],
    limites: ["Não serve para materiais muito antigos (mais de cerca de 50 000 anos) nem para rochas.", "Amostras contaminadas com carbono mais novo ou mais velho dão idades erradas."],
    etica: ["Coletar amostras de restos humanos exige respeito às comunidades de origem.", "Resultados precisam ser apresentados com a incerteza, sem exageros."],
    ex: [
      { p: "Um osso tem 12,5 % do C-14 de um ser vivo. Quantas meias-vidas se passaram?", op: ["3", "2", "4", "8"], c: 0, ex: "100 → 50 → 25 → 12,5: três meias-vidas, cerca de 17 100 anos." },
      { p: "O método do carbono-14 serve para datar:", op: ["um tecido de algodão antigo", "uma rocha vulcânica de 1 milhão de anos", "um meteorito", "uma moeda de ouro"], c: 0, ex: "O algodão foi uma planta viva: trocava carbono com o ambiente." }
    ], refs: ["libby", "intcal", "iaea"] },

  { id: "geologica", n: 8, ic: "🪨", t: "Datação geológica",
    problema: "Como sabemos que a Terra tem cerca de 4,5 bilhões de anos, se ninguém estava lá para contar?",
    contexto: "Rochas e minerais guardam “relógios” radioativos de meia-vida muito longa. No método urânio-chumbo, o [[nome:u-238]] (T½ = [[mv:u-238]]) decai, por toda a série, até o [[nome:pb-206]], e o [[nome:u-235]] (T½ = [[mv:u-235]]) até o [[nome:pb-207]]. Cristais de zircão incorporam urânio quando se formam, mas quase nenhum chumbo: o chumbo que há neles hoje veio do decaimento. No método potássio-argônio, parte do [[nome:k-40]] (T½ = [[mv:k-40]]) se transforma em argônio-40, um gás que fica preso na rocha depois que ela se solidifica.",
    conceitos: ["Idade = (T½ / ln 2) × ln(1 + filho/pai), se no início não havia o núcleo filho.", "Dois relógios (U-238 e U-235) na mesma amostra permitem conferir o resultado.", "A meia-vida precisa ser compatível com a idade: bilhões de anos pedem meias-vidas de bilhões de anos.", "A idade da Terra (cerca de 4,55 bilhões de anos) foi obtida por Clair Patterson, em 1956, com meteoritos."],
    esquema: ["Cristal se forma com urânio e sem chumbo", "U-238 decai pela série", "Pb-206 se acumula", "Razão Pb/U dá a idade"],
    caso: "Os minerais mais antigos conhecidos na Terra são zircões de Jack Hills, na Austrália, com cerca de 4,4 bilhões de anos, datados pelo método urânio-chumbo.",
    calc: { id: "u-238", t: 4.5e9, u: "a", pergunta: "Quanto do urânio-238 original resta depois de" },
    modelo: "u-238", links: [["🦴 Experimento: datação radioativa", "#/laboratorio/datacao"], ["⛓️ Mapa das séries", "#/series"]],
    benef: ["Dá a escala de tempo da Terra, da vida e do Sistema Solar.", "Ajuda a entender a formação de montanhas, oceanos e jazidas minerais."],
    limites: ["A rocha pode perder ou ganhar urânio, chumbo ou argônio, o que altera a idade.", "Exige equipamentos muito precisos (espectrômetros de massa)."],
    etica: ["Resultados científicos sobre a idade da Terra às vezes são contestados por motivos não científicos: é importante explicar como a evidência é obtida.", "A mineração de amostras deve respeitar áreas protegidas."],
    ex: [
      { p: "Num zircão, há tanto Pb-206 quanto U-238 (razão 1). Se todo o chumbo veio do urânio, a idade é:", op: ["uma meia-vida do U-238, cerca de 4,5 bilhões de anos", "4,5 mil anos", "zero", "duas meias-vidas"], c: 0, ex: "Metade do urânio virou chumbo: uma meia-vida." },
      { p: "Por que o carbono-14 não serve para datar a idade da Terra?", op: ["Porque a meia-vida dele é curta demais para bilhões de anos", "Porque a Terra não tem carbono", "Porque o C-14 é estável", "Porque o C-14 só existe em ossos"], c: 0, ex: "Em bilhões de anos, não sobraria C-14 para medir." }
    ], refs: ["patterson", "krane", "iaea"] },

  { id: "industria", n: 9, ic: "🏭", t: "Aplicações industriais",
    problema: "Como uma fábrica confere se uma solda de oleoduto tem uma trinca por dentro, sem cortar o tubo?",
    contexto: "Na gamagrafia industrial, uma fonte de radiação γ (como irídio-192 ou [[nome:co-60]]) é posicionada de um lado da peça e um filme ou detector do outro; falhas internas aparecem na imagem. Medidores nucleares controlam a espessura de papel, plástico e chapas metálicas e o nível de líquidos em tanques. Detectores de fumaça residenciais usam uma pequena fonte de [[nome:am-241]] (T½ = [[mv:am-241]]): as partículas α ionizam o ar entre duas placas, e a fumaça reduz a corrente elétrica, disparando o alarme.",
    conceitos: ["Penetração: γ atravessa metal; a variação da intensidade revela falhas.", "Medidores: quanto mais espesso o material, menos radiação chega ao detector.", "A fonte do detector de fumaça é selada e muito pequena; o perigo está em abri-la.", "Traçadores radioativos localizam vazamentos em tubulações enterradas."],
    esquema: ["Fonte γ de um lado", "Radiação atravessa a peça", "Detector do outro lado", "Falhas aparecem na imagem"],
    caso: "Fontes industriais de gamagrafia são pequenas e intensas. Perdas e roubos de fontes acontecem no mundo todo; por isso, as fontes são registradas e fiscalizadas (no Brasil, pela CNEN), e quem encontra um objeto com o trevo da radiação deve se afastar e avisar as autoridades.",
    calc: { id: "am-241", t: 10, u: "a", pergunta: "Quanto do amerício-241 de um detector de fumaça resta depois de" },
    modelo: "am-241", links: [["🧱 Experimento: comparação entre as radiações", "#/laboratorio/radiacoes"]],
    benef: ["Inspeção sem destruir a peça, aumentando a segurança de pontes, aviões e dutos.", "Controle de qualidade contínuo na produção e alarmes de fumaça baratos e confiáveis."],
    limites: ["Fontes intensas exigem operadores treinados, isolamento da área e transporte controlado.", "Detectores de fumaça com fonte radioativa precisam de descarte adequado."],
    etica: ["Fontes perdidas ou roubadas já causaram acidentes graves: o controle é uma responsabilidade pública.", "Trabalhadores expostos têm direito a monitoramento e proteção."],
    ex: [
      { p: "No detector de fumaça com amerício-241, a fumaça dispara o alarme porque:", op: ["reduz a ionização do ar entre as placas, e a corrente cai", "aumenta a radiação", "transforma o amerício em chumbo", "apaga a fonte"], c: 0, ex: "As partículas α ionizam o ar; a fumaça captura os íons e a corrente diminui." },
      { p: "Na gamagrafia de uma solda, usa-se radiação γ porque ela:", op: ["atravessa o metal", "é parada pelo papel", "tem carga +2", "não interage com a matéria"], c: 0, ex: "A γ penetra no metal; diferenças de espessura e trincas mudam a intensidade que chega ao detector." }
    ], refs: ["cnenAplic", "okuno", "gsr3"] },

  { id: "energia", n: 10, ic: "⚡", t: "Geração de energia",
    problema: "Uma usina nuclear gera eletricidade sem queimar combustível. De onde vem a energia, e quais são os custos e os riscos?",
    contexto: "Num reator de fissão, nêutrons lentos atingem núcleos de [[nome:u-235]], que se dividem em dois núcleos menores, liberam energia e 2 ou 3 nêutrons. Esses nêutrons causam novas fissões numa reação em cadeia controlada por barras de controle e por um moderador (como a água). O calor produz vapor, que move turbinas e geradores. No Brasil, a Central Nuclear Almirante Álvaro Alberto, em Angra dos Reis (RJ), tem as usinas Angra 1 e Angra 2.",
    conceitos: ["Fissão: um núcleo pesado se divide e parte da massa vira energia (E = mc²).", "Reação em cadeia: os nêutrons liberados causam novas fissões; no reator, ela é mantida constante.", "O combustível usado contém produtos de fissão muito radioativos, como o [[nome:cs-137]] e o [[nome:sr-90]].", "A usina não emite gás carbônico ao gerar energia, mas produz rejeitos radioativos."],
    esquema: ["Nêutron atinge U-235", "Fissão libera calor e nêutrons", "Calor gera vapor", "Vapor move a turbina e o gerador"],
    caso: "Os acidentes de Chernobyl (1986, na atual Ucrânia) e de Fukushima (2011, no Japão, depois de um terremoto e um tsunami) mostraram as consequências de falhas de projeto, de operação e de preparação para eventos extremos, e levaram a mudanças nas normas de segurança do mundo todo.",
    calc: { id: "cs-137", t: 30.08, u: "a", pergunta: "Quanto do césio-137 de um rejeito resta depois de" },
    modelo: "u-235", links: [["🌌 Universo Nuclear VR: fissão na sala do laboratório", "#/universo/sala/laboratorio"], ["⏳ Simular o césio-137", "#/meiavida/cs-137"]],
    benef: ["Geração contínua de eletricidade com baixa emissão de gases de efeito estufa.", "Pouco combustível produz muita energia."],
    limites: ["Rejeitos de alta atividade precisam ser guardados por muito tempo.", "Custos de construção altos e exigência de segurança rigorosa."],
    etica: ["A escolha da matriz energética envolve clima, custo, segurança e aceitação das comunidades.", "As decisões sobre rejeitos afetam gerações futuras."],
    ex: [
      { p: "Na fissão do urânio-235, a reação em cadeia acontece porque:", op: ["cada fissão libera nêutrons que causam novas fissões", "o urânio queima com o oxigênio", "a água explode", "o urânio emite só luz"], c: 0, ex: "2 ou 3 nêutrons por fissão mantêm a reação; as barras de controle absorvem o excesso." },
      { p: "Qual é uma desvantagem da energia nuclear?", op: ["A produção de rejeitos radioativos de longa duração", "A emissão de muito gás carbônico na operação", "A necessidade de queimar carvão", "Não gerar eletricidade"], c: 0, ex: "Os rejeitos exigem gestão segura por muito tempo." }
    ], refs: ["wna", "chernobyl", "fukushima", "cnenAplic"] },

  { id: "cosmica", n: 11, ic: "🌌", t: "Radiação cósmica",
    problema: "Tripulantes de avião recebem mais radiação do que quem trabalha no chão. Por quê, se o avião não carrega nada radioativo?",
    contexto: "Partículas de alta energia vindas do Sol e de fora do Sistema Solar (principalmente prótons) atingem a atmosfera e produzem chuveiros de partículas secundárias. A atmosfera funciona como blindagem: quanto mais alto, menos ar acima e mais radiação cósmica. A radiação cósmica foi descoberta por Victor Hess em voos de balão, em 1912. Ela também produz o [[nome:c-14]] usado na datação.",
    conceitos: ["A dose cósmica cresce com a altitude e com a latitude (perto dos polos, o campo magnético protege menos).", "Em média, a radiação cósmica contribui com cerca de 0,39 mSv por ano para a dose natural (UNSCEAR 2008).", "Tripulações de voo são consideradas expostas ocupacionalmente em muitos países.", "Astronautas fora da proteção da atmosfera recebem doses bem maiores."],
    esquema: ["Partículas cósmicas chegam à Terra", "Colidem com a atmosfera", "Chuveiros de partículas secundárias", "Mais radiação em grandes altitudes"],
    caso: "Cidades em grande altitude, como La Paz (Bolívia), recebem mais radiação cósmica do que cidades ao nível do mar, como Maceió. Isso faz parte do fundo natural e não tem relação com material radioativo.",
    calc: null, modelo: null, links: [["🌍 Experimento: radiação natural de fundo", "#/laboratorio/fundo"], ["🦴 Datação com o C-14 produzido pelos raios cósmicos", "#/mundoreal/carbono14"]],
    benef: ["Produz o carbono-14, que permite datar materiais orgânicos.", "Ajudou a descobrir novas partículas, como o píon, com participação de César Lattes."],
    limites: ["Não pode ser desligada; só reduzida por blindagem (atmosfera, estruturas).", "Em voos espaciais longos, a proteção dos astronautas ainda é um desafio."],
    etica: ["Trabalhadores de voo têm direito a informação sobre a própria exposição.", "Comparar exposições ajuda a evitar medo desproporcional de outras fontes."],
    ex: [
      { p: "Por que a radiação cósmica é maior num avião em voo?", op: ["Porque há menos atmosfera acima para absorver a radiação", "Porque o avião é radioativo", "Porque os motores emitem radiação", "Porque o avião está mais perto do Sol"], c: 0, ex: "A atmosfera é uma blindagem natural; a 10 km de altitude, há bem menos ar acima." },
      { p: "Quem descobriu a radiação cósmica, em voos de balão?", op: ["Victor Hess, em 1912", "Marie Curie, em 1898", "Röntgen, em 1895", "Chadwick, em 1932"], c: 0, ex: "Hess mediu que a radiação aumentava com a altitude; recebeu o Nobel de Física de 1936." }
    ], refs: ["unscear", "okuno", "nobel"] },

  { id: "fundo", n: 12, ic: "🌍", t: "Radiação natural de fundo",
    problema: "Uma pessoa que nunca fez um exame com radiação também recebe radiação todos os anos. De onde ela vem?",
    contexto: "A radiação natural de fundo vem do espaço (radiação cósmica), das rochas e do solo (urânio, tório e potássio-40), do ar (radônio) e dos alimentos. Segundo o UNSCEAR (2008), a média mundial é de cerca de 2,4 mSv por ano, com grandes variações. O próprio corpo é levemente radioativo, principalmente pelo [[nome:k-40]] (T½ = [[mv:k-40]]) e pelo carbono-14: num adulto, acontecem alguns milhares de decaimentos por segundo.",
    conceitos: ["Fontes naturais: inalação (radônio) ≈ 1,26; terrestre ≈ 0,48; cósmica ≈ 0,39; ingestão ≈ 0,29 mSv/ano (médias mundiais).", "O fundo varia com o solo, a altitude, os materiais de construção e a ventilação.", "Detectores sempre registram o fundo; ele é descontado das medidas.", "Conhecer o fundo ajuda a comparar outras exposições."],
    esquema: ["Espaço: raios cósmicos", "Solo e rochas: U, Th, K-40", "Ar: radônio", "Alimentos e o próprio corpo"],
    caso: "Em Guarapari (ES), as areias monazíticas, ricas em tório, fazem o fundo natural de algumas praias ser bem mais alto que a média. A região é estudada há décadas e recebe turistas normalmente.",
    calc: { id: "k-40", t: 1e6, u: "a", pergunta: "Quanto do potássio-40 da Terra resta depois de" },
    modelo: "k-40", links: [["🌍 Experimento: radiação natural de fundo", "#/laboratorio/fundo"], ["📟 Experimento: detecção de radiação", "#/laboratorio/detector"]],
    benef: ["Conhecer o fundo natural dá uma escala para comparar riscos.", "Radionuclídeos naturais permitem datar rochas e estudar processos da Terra."],
    limites: ["Médias mundiais não descrevem cada lugar: medições locais são necessárias.", "O radônio em ambientes fechados pode elevar bastante a dose, e precisa de avaliação."],
    etica: ["Informar sem alarmar: a radiação natural sempre existiu e faz parte da vida.", "Políticas públicas sobre radônio em moradias envolvem custo e benefício."],
    ex: [
      { p: "A maior parcela média da dose natural vem:", op: ["do radônio inalado", "dos raios cósmicos", "do potássio-40 dos alimentos", "das usinas nucleares"], c: 0, ex: "Cerca de 1,26 dos 2,4 mSv anuais médios (UNSCEAR 2008)." },
      { p: "O corpo humano é levemente radioativo principalmente por causa:", op: ["do potássio-40 e do carbono-14 naturais", "dos raios X", "do urânio da água", "do flúor-18"], c: 0, ex: "Eles fazem parte dos elementos que o corpo usa normalmente." }
    ], refs: ["unscear", "cnen", "okuno"] },

  { id: "radonio", n: 13, ic: "🏠", t: "Radônio",
    problema: "Por que a Organização Mundial da Saúde recomenda medir e ventilar o radônio em casas e escolas? É um gás que ninguém vê nem cheira.",
    contexto: "O [[nome:rn-222]] (T½ = [[mv:rn-222]]) é um gás produzido na série do urânio-238, a partir do [[nome:ra-226]], presente no solo e em alguns materiais de construção. Ele escapa para o ar e se acumula em ambientes fechados e pouco ventilados, como porões. Seus produtos de decaimento, como o [[nome:po-218]] e o [[nome:po-214]], são emissores α que se depositam nos pulmões. A OMS considera o radônio a segunda maior causa de câncer de pulmão, depois do tabagismo, e recomenda um nível de referência de 100 Bq/m³ no ar interno.",
    conceitos: ["É um gás nobre: não reage e escapa do solo.", "O risco vem principalmente dos produtos de decaimento α depositados nos pulmões.", "Ventilação e vedação de fissuras no piso reduzem a concentração.", "Fumantes expostos ao radônio têm risco muito maior."],
    esquema: ["Urânio no solo", "Rádio-226 gera radônio-222", "Gás se acumula em ambiente fechado", "Produtos α nos pulmões; ventilar reduz"],
    caso: "Países como os Estados Unidos e vários da Europa têm programas de medição de radônio em moradias e escolas. No Brasil, há estudos em regiões com solos ricos em urânio e tório, e a medição é a primeira etapa para decidir se é preciso agir.",
    calc: { id: "rn-222", t: 30, u: "d", pergunta: "Se a entrada de radônio parasse, quanto restaria no ar depois de" },
    modelo: "rn-222", links: [["⛓️ O radônio na série do urânio-238", "#/series"], ["🔍 Investigação: é possível prever quando um núcleo decai?", "#/investigar/individual"]],
    benef: ["Entender o radônio permite reduzir um risco evitável com medidas simples.", "O radônio também é usado como traçador em estudos de solo e de águas."],
    limites: ["A concentração varia com o clima, a estação e a construção: medições longas são mais confiáveis.", "Medidores precisam ser calibrados e usados corretamente."],
    etica: ["Moradores têm direito a informação sobre riscos nas próprias casas e escolas.", "Soluções de baixo custo (ventilação) precisam ser acessíveis a todos."],
    ex: [
      { p: "Por que o radônio se acumula mais em porões fechados?", op: ["Porque vem do solo e se acumula onde o ar não circula", "Porque é produzido pelos móveis", "Porque é mais leve que o ar e sobe", "Porque só existe à noite"], c: 0, ex: "O gás escapa do solo; sem ventilação, a concentração aumenta." },
      { p: "O maior risco do radônio para a saúde vem:", op: ["dos produtos de decaimento α depositados nos pulmões", "da radiação γ que atravessa as paredes", "do cheiro forte", "da reação química com a água"], c: 0, ex: "Emissores α dentro do pulmão depositam a energia em poucas células." }
    ], refs: ["who", "unscear", "cnen"] },

  { id: "residuos", n: 14, ic: "🛢️", t: "Gestão de resíduos radioativos",
    problema: "Hospitais, indústrias e usinas produzem resíduos radioativos. O que fazer com eles, e por quanto tempo?",
    contexto: "Os rejeitos radioativos são classificados pela atividade e pela meia-vida. Rejeitos de meia-vida curta (como materiais de medicina nuclear) podem ser guardados até decaírem e depois descartados como lixo comum, sob controle. Rejeitos de baixa e média atividade são tratados, acondicionados e levados a depósitos. O combustível usado das usinas, de alta atividade, fica em piscinas e depois em sistemas a seco; a solução de longo prazo discutida no mundo é o repositório geológico profundo, como o que a Finlândia constrói.",
    conceitos: ["Depois de 10 meias-vidas, resta cerca de 0,1 % da atividade inicial ((1/2)¹⁰ ≈ 1/1024).", "O tempo de guarda depende da meia-vida: dias para o iodo-131, séculos para o césio-137.", "As barreiras (embalagem, concreto, rocha) isolam o rejeito enquanto ele decai.", "No Brasil, a gestão dos rejeitos segue normas da CNEN."],
    esquema: ["Classificar pela atividade e meia-vida", "Tratar e acondicionar", "Guardar em depósito com barreiras", "Esperar o decaimento e monitorar"],
    caso: "Os rejeitos do acidente de Goiânia (roupas, móveis, solo e restos de casas contaminados com césio-137) foram acondicionados e levados a um depósito em Abadia de Goiás, construído para esse fim e monitorado até hoje.",
    calc: { id: "cs-137", t: 300, u: "a", pergunta: "Quanto do césio-137 de um rejeito resta depois de" },
    modelo: "cs-137", links: [["🔍 Investigação: a meia-vida e os núcleos restantes", "#/investigar/influencia"], ["⏳ Simular o césio-137", "#/meiavida/cs-137"]],
    benef: ["A gestão correta isola o material até ele perder a atividade.", "Rejeitos de meia-vida curta podem ser liberados com segurança depois do decaimento."],
    limites: ["Rejeitos de meia-vida longa exigem soluções que durem muito mais que uma vida humana.", "Depósitos precisam de escolha de local, aceitação pública e monitoramento."],
    etica: ["Quem se beneficia hoje da energia ou da medicina deixa rejeitos para as próximas gerações.", "Comunidades perto de depósitos precisam ser ouvidas e informadas."],
    ex: [
      { p: "Depois de 10 meias-vidas, resta aproximadamente:", op: ["0,1 % da atividade inicial", "10 %", "50 %", "nada, exatamente zero"], c: 0, ex: "(1/2)¹⁰ = 1/1024 ≈ 0,1 %." },
      { p: "Por que um rejeito com iodo-131 pode ser liberado muito antes que um com césio-137?", op: ["Porque a meia-vida do iodo-131 (cerca de 8 dias) é muito menor que a do césio-137 (cerca de 30 anos)", "Porque o iodo-131 é estável", "Porque o césio-137 não decai", "Porque o iodo-131 é um gás nobre"], c: 0, ex: "Dez meias-vidas do iodo-131 são cerca de 80 dias; do césio-137, cerca de 300 anos." }
    ], refs: ["cnenRej", "goiania", "wna"] },

  { id: "historia", n: 15, ic: "📜", t: "História da ciência nuclear",
    problema: "Em pouco mais de 50 anos, a humanidade passou da descoberta dos raios X à primeira reação em cadeia. Quem fez essas descobertas, e como uma levou à outra?",
    contexto: "A história da radioatividade é feita de perguntas, experimentos e colaborações: Röntgen descobriu os raios X (1895); Becquerel, a radiação do urânio (1896); Marie e Pierre Curie, o polônio e o rádio; Rutherford e Soddy explicaram a transmutação; Chadwick descobriu o nêutron (1932); Irène e Frédéric Joliot-Curie, a radioatividade artificial (1934); Lise Meitner e Otto Frisch explicaram a fissão (1939), observada por Otto Hahn e Fritz Strassmann; Fermi dirigiu a primeira reação em cadeia controlada (1942); e o brasileiro César Lattes participou da descoberta do píon (1947).",
    conceitos: ["Cada descoberta abriu novas perguntas: os raios X levaram a Becquerel, que levou aos Curie.", "Modelos científicos mudam com as evidências (do átomo indivisível ao núcleo com prótons e nêutrons).", "Mulheres tiveram papéis centrais, muitas vezes com menos reconhecimento na época (como Lise Meitner).", "A ciência nuclear trouxe benefícios (medicina, energia) e dilemas (armas nucleares)."],
    esquema: ["1895 · raios X", "1896–1898 · radioatividade, polônio e rádio", "1911–1932 · núcleo, isótopos e nêutron", "1934–1947 · radioatividade artificial, fissão e píon"],
    caso: "Lise Meitner explicou, com o sobrinho Otto Frisch, que o núcleo de urânio se dividia, mas o Nobel de Química de 1944 foi dado só a Otto Hahn. O caso é discutido até hoje como exemplo de reconhecimento desigual na ciência.",
    calc: null, modelo: "u-235", historia: true, links: [["👩‍🔬 Cientistas e o jogo “Quem fez essa descoberta?”", "#/cientistas"], ["🌌 Galeria dos cientistas no Universo VR", "#/universo/sala/cientistas"]],
    benef: ["Conhecer a história mostra como a ciência é construída por evidências e debates.", "Inspira estudantes, inclusive com exemplos brasileiros como César Lattes."],
    limites: ["Narrativas simplificadas podem esconder colaboradores e erros que fizeram parte do caminho.", "Datas e atribuições precisam de fontes confiáveis."],
    etica: ["As armas nucleares mostram que o uso do conhecimento envolve escolhas éticas e políticas.", "O reconhecimento justo de todos os participantes, inclusive mulheres e cientistas de países periféricos, é uma questão atual."],
    ex: [
      { p: "Quem descobriu o nêutron, em 1932?", op: ["James Chadwick", "Marie Curie", "Enrico Fermi", "Röntgen"], c: 0, ex: "Chadwick identificou uma partícula sem carga no núcleo; recebeu o Nobel de Física de 1935." },
      { p: "Qual cientista brasileiro participou da descoberta do píon nos raios cósmicos?", op: ["César Lattes", "Oswaldo Cruz", "Carlos Chagas", "Santos Dumont"], c: 0, ex: "Lattes participou da descoberta do píon em 1947 e ajudou a fundar o CBPF." }
    ], refs: ["nobel", "soddy", "cnen"] }
];
