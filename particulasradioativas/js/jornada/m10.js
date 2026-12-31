/* RadioLab 3D · Jornada Nuclear · Mundo 10: Segurança e sociedade. */
export default {
  protecao: {
    d: { x: "Um técnico precisa trabalhar perto de uma fonte de radiação γ. Que três atitudes reduzem a dose que ele recebe?",
      q: "Qual é o seu palpite?", op: ["Menos tempo, mais distância e blindagem", "Usar óculos escuros", "Trabalhar mais rápido sem planejamento"],
      r: "Tempo, distância e blindagem: ficar o menor tempo possível, o mais longe possível e com material adequado entre ele e a fonte. São os três pilares da proteção radiológica." },
    o: ["Aplicar os princípios de tempo, distância e blindagem", "Conhecer os princípios da proteção radiológica", "Usar a lei do inverso do quadrado em nível simples"],
    e: [
      { b: "cards", h: "Os três pilares", l: [["Tempo", "A dose cresce com o tempo de exposição: metade do tempo, metade da dose.", "⏱️"], ["Distância", "Para uma fonte pequena, a dose cai com o quadrado da distância: o dobro da distância, um quarto da dose.", "📏"], ["Blindagem", "Material adequado entre a fonte e as pessoas: papel para α, acrílico ou alumínio para β, chumbo ou concreto para γ.", "🧱"]] },
      { b: "tab", h: "Princípios da proteção radiológica (ICRP)", cab: ["Princípio", "O que diz"], l: [["Justificação", "só usar radiação quando o benefício supera o risco"], ["Otimização (ALARA)", "manter as doses tão baixas quanto razoavelmente possível"], ["Limitação de dose", "respeitar os limites para trabalhadores e para o público"]] },
      { b: "txt", t: "<p>No Brasil, as normas de proteção radiológica são da CNEN. O limite de dose efetiva para o público é de <b>1 mSv por ano</b>, além do fundo natural e dos exames médicos.</p>", min: 1 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "cs-137", h: "Uma fonte γ de césio-137" }],
    i: [{ b: "calc", h: "Distância", p: "A 1 m de uma fonte pequena, a taxa de dose é de 40 µSv/h. Qual é a taxa a 2 m?", r: 10, rot: "Taxa", u: "µSv/h", ex: "O dobro da distância dá 1/4 da dose: 40 ÷ 4 = 10 µSv/h.", dica: "Divida por 2² = 4." }],
    x: [{ b: "calc", h: "Tempo", p: "Com taxa de 10 µSv/h, quanto o técnico recebe em 30 minutos?", r: 5, rot: "Dose", u: "µSv", ex: "10 × 0,5 h = 5 µSv.", dica: "30 minutos são 0,5 hora." }, { b: "classif", h: "Qual pilar?", cats: ["Tempo", "Distância", "Blindagem"], l: [["Usar uma pinça longa para pegar a fonte", 1], ["Planejar a tarefa para terminar mais rápido", 0], ["Pôr uma parede de concreto entre a sala e a fonte", 2], ["Ficar atrás do biombo de chumbo no raio X", 2]], ok: "Isso." }],
    a: [{ b: "cards", l: [["O trevo", "O símbolo de radiação ionizante (trevo) avisa onde há fontes. Não entre em áreas sinalizadas sem autorização.", "☢️"], ["No dentista", "O avental de chumbo e o biombo do técnico aplicam a blindagem e a distância.", "🦷"]] }],
    c: "ALARA vem do inglês As Low As Reasonably Achievable: tão baixo quanto razoavelmente possível.",
    q: [
      { p: "Ao dobrar a distância de uma fonte pequena, a dose fica:", op: ["4 vezes menor", "2 vezes menor", "Igual"], c: 0, ex: "Lei do inverso do quadrado." },
      { p: "O princípio ALARA diz:", op: ["Manter as doses tão baixas quanto razoavelmente possível", "Qualquer dose é permitida", "Só médicos usam radiação"], c: 0, ex: "É o princípio da otimização." },
      { p: "Para blindar raios γ, usa-se:", op: ["Chumbo ou concreto", "Papel", "Tecido"], c: 0, ex: "γ é muito penetrante." }
    ],
    k: ["Tempo, distância e blindagem.", "Justificação, otimização (ALARA) e limitação de dose.", "Limite para o público: 1 mSv por ano."],
    g: [["Proteção radiológica", "Conjunto de medidas para proteger as pessoas e o ambiente da radiação ionizante."], ["ALARA", "Princípio de manter doses tão baixas quanto razoavelmente possível."], ["Sievert (Sv)", "Unidade de dose efetiva, que leva em conta o tipo de radiação e o órgão."]],
    ref: ["icrp103", "cnen", "okuno"]
  },
  irradiacao: {
    d: { x: "Depois de um exame de raio X, a pessoa pode abraçar a família sem risco? E alguém que tem pó radioativo na roupa?",
      q: "Qual é o seu palpite?", op: ["A do raio X sim; quem tem pó radioativo precisa ser descontaminado", "Os dois estão radioativos", "Nenhum dos dois tem problema"],
      r: "A pessoa do raio X foi irradiada: a radiação passou e foi embora, e ela não ficou radioativa. Quem tem pó radioativo está contaminado: carrega a fonte consigo e pode espalhá-la, e precisa ser descontaminado." },
    o: ["Diferenciar irradiação e contaminação", "Diferenciar contaminação externa e interna", "Aplicar a distinção a situações reais"],
    e: [
      { b: "tab", cab: ["", "Irradiação", "Contaminação"], l: [["O que é", "exposição à radiação vinda de uma fonte", "presença de material radioativo onde não deveria estar"], ["A pessoa fica radioativa?", "não (salvo casos raros, como nêutrons intensos)", "sim, enquanto houver o material"], ["Pode passar para outros?", "não", "sim, se o material se espalhar"], ["O que fazer", "afastar-se da fonte", "remover o material (descontaminar)"]] },
      { b: "txt", t: "<p>A contaminação pode ser <b>externa</b> (na pele, na roupa) ou <b>interna</b> (material inalado, ingerido ou que entrou por ferimento). A interna é mais difícil de remover.</p>" }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "cs-137", h: "Césio-137: o material do acidente de Goiânia" }],
    i: [{ b: "classif", h: "Irradiação ou contaminação?", cats: ["Irradiação", "Contaminação"], l: [["Fazer uma tomografia", 0], ["Ter pó de [[n:cs-137]] na pele", 1], ["Receber radioterapia com acelerador", 0], ["Inalar [[n:rn-222]] e seus filhos", 1], ["Alimento esterilizado com γ", 0]], ok: "Isso: contaminação é ter o material; irradiação é receber a radiação." }],
    x: [{ b: "classif", h: "Externa ou interna?", cats: ["Contaminação externa", "Contaminação interna"], l: [["Pó radioativo nas mãos", 0], ["Comer alimento com radionuclídeo", 1], ["Respirar ar com radônio", 1], ["Roupa com respingo radioativo", 0]], ok: "Isso." }],
    a: [{ b: "cards", l: [["Goiânia", "As pessoas foram contaminadas pelo pó de cloreto de césio que manusearam, não por terem ficado perto de alguém irradiado.", "⚠️"]] }],
    c: "Pacientes que fazem certos tratamentos com radiofármacos, como o iodo-131, recebem orientações por alguns dias, porque têm o material no corpo.",
    q: [
      { p: "Uma pessoa que fez raio X:", op: ["Não ficou radioativa", "Ficou radioativa por um mês", "Precisa ser isolada"], c: 0, ex: "Foi irradiada, não contaminada." },
      { p: "Contaminação radioativa é:", op: ["Ter material radioativo no corpo ou na roupa", "Receber raios γ de longe", "Usar celular"], c: 0, ex: "É a presença do material." },
      { p: "Para tratar contaminação externa, deve-se:", op: ["Remover o material, por exemplo lavando a pele e trocando a roupa", "Só esperar", "Irradiar de novo"], c: 0, ex: "Descontaminação." }
    ],
    k: ["Irradiado: recebeu radiação; não fica radioativo.", "Contaminado: tem o material; precisa descontaminar.", "Contaminação pode ser externa ou interna."],
    g: [["Irradiação", "Exposição à radiação de uma fonte."], ["Contaminação radioativa", "Presença indesejada de material radioativo."], ["Descontaminação", "Remoção do material radioativo."]],
    ref: ["cnen", "goiania", "okuno"]
  },
  fundo: {
    d: { x: "Uma pessoa que nunca fez exames nem trabalhou com radiação recebe dose de radiação todo ano. Quanto, mais ou menos?",
      q: "Qual é o seu palpite?", op: ["Cerca de 2,4 mSv por ano, na média mundial", "Zero", "Mil mSv por ano"],
      r: "Cerca de 2,4 mSv por ano, na média mundial estimada pelo UNSCEAR, vindos sobretudo do radônio, da crosta, dos raios cósmicos e dos alimentos. O valor varia de lugar para lugar." },
    o: ["Conhecer a radiação de fundo e suas fontes", "Comparar doses do cotidiano", "Diferenciar gray e sievert"],
    e: [
      { b: "tab", h: "Fontes naturais (média mundial, UNSCEAR)", cab: ["Fonte", "Parcela aproximada"], l: [["Radônio inalado", "cerca de metade"], ["Radiação da crosta (solo e construções)", "cerca de 1/5"], ["Raios cósmicos", "cerca de 1/6"], ["Alimentos e água (potássio-40 e outros)", "cerca de 1/8"]], nota: "Valores arredondados; a soma dá cerca de 2,4 mSv por ano." },
      { b: "tab", h: "Unidades de dose", cab: ["Grandeza", "Unidade", "O que mede"], l: [["Dose absorvida", "gray (Gy)", "energia absorvida por quilograma: 1 Gy = 1 J/kg"], ["Dose efetiva", "sievert (Sv)", "dose ponderada pelo tipo de radiação e pelo órgão"]], min: 1 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "rn-222,k-40", h: "Radônio-222 e potássio-40: as maiores fontes naturais" }],
    i: [{ b: "ordenar", h: "Ordene da menor para a maior dose (valores típicos)", l: ["Radiografia de tórax", "Um ano de radiação de fundo", "Uma tomografia de abdome"], ok: "Certo: frações de mSv, cerca de 2,4 mSv, cerca de 10 mSv.", dica: "A radiografia simples é a de menor dose." }],
    x: [{ b: "calc", h: "Quanto em 10 anos?", p: "Com 2,4 mSv por ano de fundo natural, qual é a dose em 10 anos?", r: 24, rot: "Dose", u: "mSv", ex: "2,4 × 10 = 24 mSv.", dica: "Multiplique por 10." }],
    a: [{ b: "cards", l: [["Voos", "Em grandes altitudes, os raios cósmicos são mais intensos; tripulações recebem doses um pouco maiores.", "✈️"], ["Guarapari", "Algumas praias com areia de tório têm fundo natural mais alto que a média.", "🏖️"]] }],
    c: "Há regiões do mundo, como Ramsar, no Irã, e Kerala, na Índia, com fundo natural muitas vezes maior que a média.",
    q: [
      { p: "A maior fonte natural de dose, em média, é:", op: ["O radônio", "O celular", "A televisão"], c: 0, ex: "Cerca de metade do fundo natural." },
      { p: "O sievert mede:", op: ["Dose efetiva", "Atividade", "Meia-vida"], c: 0, ex: "Atividade é em becquerel." },
      { p: "A radiação de fundo:", op: ["Existe em todo lugar e varia com a região", "Só existe perto de usinas", "É zero no Brasil"], c: 0, ex: "Depende do solo, da altitude e das construções." }
    ],
    k: ["Fundo natural médio: cerca de 2,4 mSv por ano.", "O radônio é a maior fonte natural.", "Gray: energia absorvida; sievert: dose efetiva."],
    g: [["Dose absorvida", "Energia absorvida por unidade de massa (gray, Gy)."], ["Dose efetiva", "Dose ponderada pelo tipo de radiação e pelos órgãos (sievert, Sv)."], ["Gray (Gy)", "Unidade de dose absorvida: 1 J/kg."]],
    ref: ["unscear", "icrp103", "cnen"]
  },
  residuos: {
    d: { x: "Um hospital usa iodo-131 e uma usina tem combustível usado. Os dois geram rejeitos radioativos. Devem ser tratados da mesma maneira?",
      q: "Qual é o seu palpite?", op: ["Não: depende da atividade e da meia-vida", "Sim, todos vão para o lixo comum", "Sim, todos são enterrados juntos"],
      r: "Não. Rejeitos de meia-vida curta, como o iodo-131, podem ser guardados até decaírem e depois descartados. Rejeitos de alta atividade e vida longa, como o combustível usado, exigem guarda especial por muito tempo." },
    o: ["Classificar rejeitos radioativos", "Relacionar meia-vida e tempo de guarda", "Conhecer a gestão de rejeitos no Brasil"],
    e: [
      { b: "tab", h: "Classes de rejeitos (simplificado)", cab: ["Classe", "Exemplos", "Gestão"], l: [["Meia-vida muito curta", "rejeitos de medicina nuclear ([[n:i-131]], tecnécio-99m)", "guardar até decair; depois, descarte controlado"], ["Baixa e média atividade", "luvas, filtros, peças de usinas", "acondicionamento e depósito em repositórios"], ["Alta atividade", "combustível usado, produtos de fissão como [[n:cs-137]] e [[n:sr-90]]", "piscinas e armazenamento seco; repositórios profundos em estudo"]] },
      { b: "txt", t: "<p>Uma regra prática: depois de <b>10 meias-vidas</b>, a atividade cai a menos de 1/1000 do valor inicial.</p>" }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "cs-137,sr-90", h: "Dois produtos de fissão de vida média" }],
    i: [{ b: "calc", h: "Tempo de guarda", p: "Quantos dias leva para o [[n:i-131]] (meia-vida de cerca de 8 dias) passar por 10 meias-vidas?", r: 80, tol: 1, rot: "Dias", ex: "10 × 8 = 80 dias, ou seja, menos de 3 meses.", dica: "Multiplique 8 por 10." }],
    x: [{ b: "calc", h: "Tempo de guarda", p: "E para o [[n:cs-137]] (cerca de 30 anos de meia-vida), quantos anos são 10 meias-vidas?", r: 300, tol: 3, rot: "Anos", ex: "10 × 30 = 300 anos.", dica: "Multiplique 30 por 10." }, { b: "classif", h: "Como guardar?", cats: ["Guardar até decair e descartar", "Guarda especial de longo prazo"], l: [["Seringa com resto de tecnécio-99m", 0], ["Combustível usado de Angra", 1], ["Frasco vazio de [[n:i-131]]", 0], ["Rejeito com [[n:cs-137]] concentrado", 1]], ok: "Isso: a meia-vida decide." }],
    a: [{ b: "cards", l: [["Abadia de Goiás", "Os rejeitos do acidente de Goiânia estão num depósito definitivo construído em Abadia de Goiás (GO).", "🏗️"], ["Angra", "O combustível usado fica em piscinas e em armazenamento seco no próprio local.", "🏭"]] }],
    c: "A Finlândia constrói um dos primeiros repositórios geológicos profundos para combustível usado, a centenas de metros de profundidade.",
    q: [
      { p: "Rejeitos de meia-vida muito curta podem:", op: ["Ser guardados até decaírem", "Ir direto para o lixo comum", "Ser queimados"], c: 0, ex: "Depois de cerca de 10 meias-vidas, a atividade é desprezível." },
      { p: "Depois de 10 meias-vidas, resta:", op: ["Menos de 1/1000", "Metade", "Nada, exatamente"], c: 0, ex: "(1/2)¹⁰ = 1/1024." },
      { p: "O combustível usado é rejeito de:", op: ["Alta atividade", "Baixa atividade", "Atividade nula"], c: 0, ex: "Tem produtos de fissão e actinídeos." }
    ],
    k: ["A gestão depende da atividade e da meia-vida.", "10 meias-vidas reduzem a menos de 1/1000.", "Combustível usado exige guarda de longo prazo."],
    g: [["Rejeito radioativo", "Material sem uso que contém radionuclídeos acima dos limites de dispensa."], ["Repositório", "Instalação para guardar rejeitos de forma definitiva."]],
    ref: ["cnen", "iaea", "goiania"]
  },
  casos: {
    d: { x: "Em 1987, em Goiânia, um aparelho de radioterapia abandonado foi desmontado e uma cápsula com pó brilhante foi aberta. O que tornou esse acidente tão grave?",
      q: "Qual é o seu palpite?", op: ["O pó de césio-137 se espalhou e contaminou pessoas e lugares", "O aparelho explodiu como uma bomba", "O acidente não teve consequências"],
      r: "A cápsula continha cloreto de césio-137 em pó, solúvel e fácil de espalhar. Sem saber do perigo, pessoas o manusearam e o levaram a casas e a outros locais. Houve mortes, centenas de pessoas contaminadas e uma grande operação de descontaminação." },
    o: ["Conhecer acidentes radiológicos e nucleares históricos", "Relacionar cada caso aos conceitos estudados", "Discutir as lições aprendidas sem sensacionalismo"],
    e: [
      { b: "tab", h: "Três casos", cab: ["Caso", "Data e local", "O que houve", "Lição"], l: [["Goiânia", "setembro de 1987, Goiás, Brasil", "fonte de [[n:cs-137]] de radioterapia abandonada, aberta e espalhada", "controle de fontes e informação ao público"], ["Chernobyl", "26 de abril de 1986, Ucrânia (então URSS)", "explosão e incêndio num reator durante um teste, com liberação de material radioativo", "projeto seguro de reatores e cultura de segurança"], ["Fukushima Daiichi", "11 de março de 2011, Japão", "terremoto e tsunami cortaram o resfriamento de reatores", "preparo para eventos naturais extremos"]] },
      { b: "txt", t: "<p>Goiânia foi um acidente <b>radiológico</b> (fonte radioativa), não nuclear (reator). Chernobyl e Fukushima foram classificados no nível 7, o mais alto da escala internacional INES.</p>" },
      { b: "alerta", h: "Respeito às vítimas", t: "Esses casos envolveram pessoas reais. O estudo serve para entender a ciência e prevenir novos acidentes." }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "cs-137,i-131", h: "Césio-137 e iodo-131, importantes nesses acidentes" }],
    i: [{ b: "calc", h: "Quanto ainda resta?", p: "De 1987 a 2047 passam 60 anos. Que fração do [[n:cs-137]] de 1987 ainda existirá em 2047? (Meia-vida de cerca de 30 anos.) Responda em porcentagem.", r: 25, tol: 0.5, rot: "Porcentagem", u: "%", ex: "60 ÷ 30 = 2 meias-vidas: 1/4 = 25 %.", dica: "Quantas meias-vidas cabem em 60 anos?" }],
    x: [{ b: "classif", h: "Qual conceito explica?", cats: ["Contaminação", "Meia-vida", "Blindagem"], l: [["Em Goiânia, o pó grudou na pele e nos objetos", 0], ["O césio-137 de Chernobyl ainda é medido décadas depois", 1], ["Depósitos de rejeitos usam concreto espesso", 2], ["O iodo-131 liberado em 1986 já não é encontrado hoje", 1]], ok: "Isso: os conceitos do RadioLab explicam os casos reais." }],
    a: [{ b: "cards", l: [["CNEN", "Depois de Goiânia, o Brasil reforçou o controle de fontes radioativas.", "🇧🇷"], ["Iodo estável", "Em acidentes com liberação de iodo-131, autoridades podem distribuir iodo estável para proteger a tireoide.", "💊"]] }],
    c: "O acidente de Goiânia é considerado um dos mais graves acidentes radiológicos do mundo fora de instalações nucleares.",
    q: [
      { p: "O acidente de Goiânia envolveu:", op: ["Uma fonte de césio-137 de radioterapia", "Um reator nuclear", "Uma bomba"], c: 0, ex: "Foi um acidente radiológico." },
      { p: "Chernobyl e Fukushima foram classificados no nível:", op: ["7 da escala INES", "1 da escala INES", "Não foram classificados"], c: 0, ex: "Nível 7: acidente grave." },
      { p: "Por que o iodo-131 de 1986 já não é encontrado hoje?", op: ["Sua meia-vida é de cerca de 8 dias", "Porque foi recolhido", "Porque virou césio"], c: 0, ex: "Em poucos meses, passaram muitas meias-vidas." }
    ],
    k: ["Goiânia (1987): acidente radiológico com césio-137.", "Chernobyl (1986) e Fukushima (2011): nível 7 da escala INES.", "Meia-vida, contaminação e blindagem explicam os casos."],
    g: [["Acidente radiológico", "Acidente com fonte radioativa, fora de reator."], ["Escala INES", "Escala internacional de eventos nucleares e radiológicos, de 0 a 7."]],
    ref: ["goiania", "chernobyl", "fukushima"]
  },
  ctsa: {
    d: { x: "Uma cidade discute se aceita um repositório de rejeitos radioativos de baixa atividade. Quem deve participar da decisão?",
      q: "Qual é o seu palpite?", op: ["Cientistas, autoridades e a população, com informação clara", "Só os políticos", "Ninguém: decide-se por sorteio"],
      r: "Todos os afetados, com informação científica clara e honesta. Questões que envolvem ciência, tecnologia, sociedade e ambiente (CTSA) pedem decisões informadas e participação." },
    o: ["Relacionar radioatividade, ciência, tecnologia, sociedade e ambiente", "Argumentar com base em evidências", "Reconhecer desinformação sobre radioatividade"],
    e: [
      { b: "mapa", h: "CTSA", c: "Radioatividade na sociedade", l: [["Ciência", "o que se sabe sobre núcleos, doses e riscos"], ["Tecnologia", "usinas, exames, radioterapia, irradiação"], ["Sociedade", "saúde, empregos, medo, decisões"], ["Ambiente", "rejeitos, emissões, acidentes"]] },
      { b: "tab", h: "Mitos e fatos", cab: ["Mito", "Fato"], l: [["Toda radiação é perigosa", "a radiação não ionizante (rádio, Wi-Fi) não ioniza; o risco da ionizante depende da dose"], ["Alimento irradiado é radioativo", "não fica radioativo"], ["Quem fez raio X fica radioativo", "não fica: foi irradiado, não contaminado"], ["Não existe radiação natural", "existe, e todos recebem cerca de 2,4 mSv por ano"]] }
    ],
    v: [{ b: "3d", cena: "carta", h: "Os nuclídeos da base: a ciência por trás das decisões" }],
    i: [{ b: "classif", h: "Mito ou fato?", cats: ["Mito", "Fato"], l: [["O celular emite radiação ionizante", 0], ["Bananas têm potássio-40", 1], ["Morango irradiado fica radioativo", 0], ["O radônio é a maior fonte natural de dose", 1]], ok: "Isso: argumentos precisam de evidências." }],
    x: [{ b: "ordenar", h: "Como avaliar uma notícia sobre radiação", l: ["Ver quem publicou e se cita fontes", "Procurar o número: qual dose ou atividade?", "Comparar com referências, como o fundo natural", "Consultar órgãos como a CNEN"], ok: "Ordem razoável.", dica: "Fonte, número, comparação, confirmação." }],
    a: [{ b: "link", t: "Testar o que aprendeu nos Desafios", href: "#/jogar", d: "Partidas e o modo Detetive com as séries reais." }],
    c: "A divulgação científica foi decisiva na resposta de Goiânia: equipes foram às ruas explicar a diferença entre irradiação e contaminação.",
    q: [
      { p: "CTSA significa:", op: ["Ciência, Tecnologia, Sociedade e Ambiente", "Centro Técnico de Segurança Atômica", "Controle Total de Substâncias Ativas"], c: 0, ex: "É uma abordagem de ensino que liga ciência e sociedade." },
      { p: "Para avaliar um risco de radiação, a informação mais importante é:", op: ["A dose", "A cor do material", "O nome do material"], c: 0, ex: "O risco depende da dose." },
      { p: "Qual é uma atitude cidadã diante de uma notícia alarmante?", op: ["Conferir fontes e números antes de compartilhar", "Compartilhar logo", "Ignorar toda a ciência"], c: 0, ex: "Evidências antes de opinião." }
    ],
    k: ["Radioatividade envolve ciência, tecnologia, sociedade e ambiente.", "Decisões pedem evidências e participação.", "Mitos se combatem com números e fontes."],
    g: [["CTSA", "Abordagem que relaciona Ciência, Tecnologia, Sociedade e Ambiente."], ["Desinformação", "Informação falsa ou enganosa, compartilhada por engano ou de propósito."]],
    ref: ["cnen", "unscear", "goiania"]
  }
};
