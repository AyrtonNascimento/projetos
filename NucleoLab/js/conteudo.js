/* =========================================================
   NUCLEO LAB · conteúdo pedagógico (8 trilhas BNCC/ENEM e glossário acessível)
   O XP de cada trilha e os desafios são definidos no servidor (api/_nucleo.php).
   ========================================================= */
export const TRILHAS = [
  {
    n: 1, ic: "⚛️", titulo: "Estrutura atômica e núcleo", bncc: ["EM13CNT101", "EM13CNT301"], xp: 50,
    enem: "Constituição da matéria, prótons, nêutrons, elétrons e estabilidade nuclear.",
    brasil: "Base conceitual para a formação científica no Ensino Médio e para as olimpíadas de ciências.",
    objetivos: [
      "Diferenciar prótons, nêutrons e elétrons quanto à carga, à massa relativa e à localização no átomo.",
      "Relacionar o número atômico (Z) e o número de massa (A) à identidade e à composição do núcleo.",
      "Compreender como a interação nuclear forte mantém os prótons unidos apesar da repulsão elétrica."
    ],
    simples: "O átomo tem um núcleo no centro, com prótons (carga positiva) e nêutrons (sem carga), e elétrons em volta. O número de prótons diz qual é o elemento.",
    conceito: "Enquanto os elétrons ocupam a eletrosfera e determinam as interações químicas, o núcleo concentra quase toda a massa do átomo. A repulsão eletrostática entre os prótons é vencida, a distâncias muito curtas (da ordem de 10⁻¹⁵ m), pela interação nuclear forte.",
    exemplos: [{
      titulo: "Prótons e nêutrons a partir de Z e A",
      enunciado: "Um núcleo tem número atômico Z = 92 e número de massa A = 235. Quantos prótons e nêutrons ele contém?",
      simples: "Um núcleo tem Z = 92 e A = 235. Quantos prótons e quantos nêutrons ele tem?",
      passos: ["Número de prótons = Z = 92.", "Número de nêutrons = A − Z = 235 − 92 = 143."],
      resposta: "92 prótons e 143 nêutrons (é o urânio-235)."
    }],
    problemas: [{
      id: "p1", titulo: "Por que o núcleo não se desfaz com a repulsão elétrica?",
      contexto: "Se os prótons têm carga positiva e se repelem, núcleos com dezenas de prótons deveriam se desfazer instantaneamente.",
      simples: "Cargas iguais se empurram. Por que os prótons ficam juntos no núcleo?",
      pergunta: "Que interação atua a curtíssima distância no núcleo e como os nêutrons contribuem para mantê-lo coeso?",
      sintese: "A força nuclear forte atua entre os núcleons (prótons e nêutrons) a distâncias da ordem de femtômetros e supera a repulsão elétrica. Os nêutrons somam atração forte sem somar repulsão."
    }],
    referencias: ["HALLIDAY, D.; RESNICK, R.; WALKER, J. Fundamentos de Física: Óptica e Física Moderna.", "BRASIL. Base Nacional Comum Curricular (BNCC): Ciências da Natureza e suas Tecnologias."],
    ligacoes: [["#/xr/atomo", "🧊 Ver o átomo em 3D, RA e RV"]]
  },
  {
    n: 2, ic: "🧬", titulo: "Isótopos e estabilidade nuclear", bncc: ["EM13CNT101", "EM13CNT105"], xp: 50,
    enem: "Isótopos do hidrogênio, razão N/Z, estabilidade e manejo do trítio.",
    brasil: "Isótopos aplicados à ciência, ao meio ambiente e à pesquisa em energia.",
    objetivos: [
      "Identificar isótopos de um mesmo elemento (mesmo Z, diferente A), incluindo prótio, deutério e trítio.",
      "Analisar a relação entre o número de nêutrons e de prótons na estabilidade nuclear.",
      "Reconhecer os cuidados de contenção e manejo do trítio em instalações de pesquisa."
    ],
    simples: "Isótopos são versões do mesmo elemento com quantidades diferentes de nêutrons. O hidrogênio tem prótio (¹H), deutério (²H) e trítio (³H, que é instável).",
    conceito: "O prótio (¹H) tem apenas um próton; o deutério (²H) tem um próton e um nêutron; o trítio (³H) tem um próton e dois nêutrons e decai por emissão beta com meia-vida de cerca de 12,3 anos, o que exige sistemas fechados e monitorados em pesquisa.",
    exemplos: [{
      titulo: "Comparando deutério e trítio",
      enunciado: "Compare ²H e ³H quanto ao número atômico e ao número de nêutrons.",
      simples: "Compare o deutério (²H) e o trítio (³H): o que é igual e o que muda?",
      passos: ["Os dois têm Z = 1 (um próton): são isótopos do hidrogênio.", "Em ²H, nêutrons = 2 − 1 = 1; em ³H, nêutrons = 3 − 1 = 2."],
      resposta: "Mesmo Z = 1; ²H tem 1 nêutron e ³H tem 2 nêutrons."
    }],
    problemas: [{
      id: "p2", titulo: "Manejo seguro de trítio em experimentos",
      contexto: "Em experimentos de fusão e como traçador, o trítio é um gás radioativo de baixa energia beta que pode atravessar alguns materiais se não houver contenção adequada.",
      simples: "Por que laboratórios precisam de sistemas fechados para lidar com o trítio?",
      pergunta: "Quais medidas de contenção e monitoramento protegem os operadores e o ambiente?",
      sintese: "Sistemas selados de vácuo e contenção, recuperação do gás e monitoramento radiológico contínuo."
    }],
    referencias: ["KRANE, K. S. Introductory Nuclear Physics.", "IAEA. Tritium Handling and Safety in Fusion Facilities."],
    ligacoes: [["#/glossario/isotopos-hidrogenio", "📖 Isótopos do hidrogênio no glossário"]]
  },
  {
    n: 3, ic: "☢️", titulo: "Radioatividade", bncc: ["EM13CNT105", "EM13CNT309"], xp: 60,
    enem: "Decaimento alfa, beta e gama, meia-vida, becquerel (Bq), gray (Gy) e radioproteção.",
    brasil: "Medicina nuclear, radiofármacos, controle de qualidade industrial e normas da CNEN.",
    objetivos: [
      "Distinguir as emissões alfa (α), beta (β) e gama (γ) e sua interação com diferentes materiais.",
      "Calcular massas ou atividades remanescentes usando o conceito de meia-vida.",
      "Diferenciar atividade (Bq) de dose absorvida (Gy) e aplicar os princípios da proteção radiológica."
    ],
    simples: "Núcleos instáveis liberam radiação para ficar estáveis. Meia-vida é o tempo para metade dos átomos decair. Para se proteger: distância, pouco tempo perto da fonte e blindagem.",
    conceito: "A atividade A mede decaimentos por segundo (1 Bq = 1 s⁻¹); o gray mede a energia absorvida por unidade de massa (1 Gy = 1 J/kg). A interação depende do tipo e da energia da radiação e da densidade e espessura do material.",
    exemplos: [{
      titulo: "Massa depois de três meias-vidas",
      enunciado: "Uma amostra de 160 g de um radioisótopo passa por 3 meias-vidas. Qual é a massa restante?",
      simples: "Começamos com 160 g e passamos por 3 meias-vidas. Quanto sobra?",
      passos: ["1ª meia-vida: 160 ÷ 2 = 80 g.", "2ª meia-vida: 80 ÷ 2 = 40 g; 3ª meia-vida: 40 ÷ 2 = 20 g.", "Ou, de uma vez: 160 × (1/2)³ = 160 ÷ 8 = 20 g."],
      resposta: "Restam 20 g."
    }],
    problemas: [{
      id: "p3", titulo: "Escolha da blindagem no laboratório",
      contexto: "Uma fonte emissora de raios gama é manipulada na bancada ao lado de uma fonte alfa de baixa energia.",
      simples: "Por que uma folha de papel basta para a radiação alfa, mas não para os raios gama?",
      pergunta: "Como a natureza da radiação determina o material de blindagem mais indicado?",
      sintese: "Partículas alfa interagem fortemente e param em poucos centímetros de ar ou em papel e pele; raios gama exigem materiais densos e espessos, como chumbo ou concreto."
    }],
    referencias: ["TAUHATA, L. et al. Radioproteção e Dosimetria: Fundamentos. IRD/CNEN.", "CNEN. Norma CNEN NN 3.01: Diretrizes Básicas de Proteção Radiológica."],
    ligacoes: [["#/laboratorios/radioatividade", "🔬 Laboratório de meia-vida e blindagem"]]
  },
  {
    n: 4, ic: "💥", titulo: "Fissão nuclear", bncc: ["EM13CNT106", "EM13CNT302"], xp: 60,
    enem: "Fissão do ²³⁵U, reação em cadeia, fator de multiplicação e balanço de cerca de 200 MeV.",
    brasil: "Funcionamento físico dos reatores nucleares de potência, como os de Angra dos Reis (RJ).",
    objetivos: [
      "Descrever a fissão do ²³⁵U induzida por nêutron, que forma núcleos menores e libera nêutrons e energia.",
      "Explicar a reação em cadeia controlada em reatores civis.",
      "Interpretar o valor aproximado de 200 MeV por fissão e suas principais parcelas."
    ],
    simples: "Na fissão, um nêutron atinge um núcleo pesado, como o urânio-235, que se divide em dois núcleos menores e solta nêutrons e energia (cerca de 200 MeV por fissão, em média).",
    conceito: "A absorção de um nêutron pelo ²³⁵U forma o ²³⁶U em estado excitado e instável, que se divide em fragmentos de massa intermediária e emite 2 ou 3 nêutrons. No reator, barras de controle e moderador mantêm a reação em regime estável (k = 1) para gerar calor continuamente.",
    exemplos: [{
      titulo: "Energia de 5 fissões de ²³⁵U",
      enunciado: "Considerando o balanço médio aproximado de 200 MeV por fissão, qual é a energia de 5 fissões?",
      simples: "Se cada fissão libera cerca de 200 MeV, quanto liberam 5 fissões?",
      passos: ["Energia ≈ 5 × 200 MeV = 1.000 MeV.", "Em joules: 1.000 × 1,602 × 10⁻¹³ J ≈ 1,6 × 10⁻¹⁰ J."],
      resposta: "Cerca de 1.000 MeV (1 GeV), ou 1,6 × 10⁻¹⁰ J."
    }],
    problemas: [{
      id: "p4", titulo: "Estabilidade da reação em cadeia",
      contexto: "Cada fissão libera, em média, mais de um nêutron, mas nem todos provocam nova fissão: alguns escapam e outros são absorvidos.",
      simples: "Como manter a reação em cadeia constante, sem apagar nem disparar?",
      pergunta: "O que acontece quando o fator de multiplicação efetivo é mantido igual a 1?",
      sintese: "Cada geração de nêutrons provoca, em média, o mesmo número de fissões da anterior: a potência do reator fica estável."
    }],
    referencias: ["LAMARSH, J. R.; BARATTA, A. J. Introduction to Nuclear Engineering.", "SERWAY, R. A.; JEWETT, J. W. Física para Cientistas e Engenheiros."],
    ligacoes: [["#/laboratorios/fissao", "🔬 Simulador de fissão e reação em cadeia"], ["#/xr/fissao", "🧊 Fissão em 3D, RA e RV"]]
  },
  {
    n: 5, ic: "☀️", titulo: "Fusão nuclear", bncc: ["EM13CNT106", "EM13CNT306"], xp: 65,
    enem: "Reação ²H + ³H → ⁴He + n + 17,6 MeV, conversão térmica e diferença entre fusão para energia e armas termonucleares.",
    brasil: "Física de plasmas, cooperação científica internacional e rigor conceitual, sem confundir fusão com radioatividade ou armas.",
    objetivos: [
      "Representar a fusão D–T e a divisão aproximada da energia (3,5 MeV no ⁴He e 14,1 MeV no nêutron).",
      "Acompanhar como a energia cinética dos produtos vira calor e pode gerar eletricidade.",
      "Distinguir a fusão controlada para gerar eletricidade das armas termonucleares."
    ],
    simples: "Na fusão D–T, deutério e trítio se unem a altíssima temperatura e liberam 17,6 MeV (3,5 MeV no hélio e 14,1 MeV no nêutron). Esse movimento vira calor, que pode produzir eletricidade.",
    conceito: "Vencer a repulsão entre núcleos positivos exige plasma a cerca de 150 milhões de kelvins, confinado por campos magnéticos (tokamak). Na geração elétrica, a energia cinética dos produtos é convertida em calor no revestimento do reator, o que difere radicalmente, em finalidade e controle, de dispositivos bélicos.",
    exemplos: [{
      titulo: "Partilha de energia na fusão D–T",
      enunciado: "Na reação ²H + ³H → ⁴He + n + 17,6 MeV, que fração da energia fica com o nêutron?",
      simples: "Dos 17,6 MeV liberados, quanto fica com o nêutron?",
      passos: ["O hélio-4 recebe cerca de 3,5 MeV e o nêutron cerca de 14,1 MeV.", "14,1 ÷ 17,6 ≈ 0,80, ou seja, cerca de 80%."],
      resposta: "14,1 MeV, cerca de 80% da energia."
    }],
    problemas: [{
      id: "p5", titulo: "Energia nuclear não é sinônimo de radioatividade",
      contexto: "É comum associar toda energia nuclear à emissão de radiação como etapa obrigatória da produção de eletricidade.",
      simples: "O que gera a eletricidade em um ciclo térmico nuclear: a radiação ou o calor?",
      pergunta: "Por que a conversão da energia cinética em energia térmica é central no processo?",
      sintese: "O calor aquece o fluido de trabalho, que aciona turbinas e geradores. A radiação não é etapa da geração de eletricidade."
    }],
    referencias: ["WESSON, J. Tokamaks. Oxford University Press.", "ITER Organization. Fusion Energy: Plasma Physics and Heating."],
    ligacoes: [["#/laboratorios/fusao", "🔬 Simulador de fusão D–T"], ["#/xr/fusao", "🧊 Fusão em 3D, RA e RV"]]
  },
  {
    n: 6, ic: "🏭", titulo: "Usinas nucleares", bncc: ["EM13CNT106", "EM13CNT307"], xp: 65,
    enem: "Cadeia de conversão de energia, componentes da usina e cálculos de energia em kWh e distribuição.",
    brasil: "Geração termonuclear no Brasil (Angra 1 e Angra 2, em Angra dos Reis, RJ) e a matriz elétrica nacional.",
    objetivos: [
      "Identificar a função do reator, combustível, refrigeração, gerador de vapor, turbina, gerador, condensador e rede.",
      "Acompanhar a sequência: energia nuclear → térmica → mecânica → elétrica → distribuição.",
      "Calcular energia em kWh, perdas na transmissão e estimativas de residências e pessoas atendidas."
    ],
    simples: "Na usina nuclear, o calor do reator ferve água para girar uma turbina, que faz o gerador produzir a eletricidade enviada pela rede até as casas.",
    conceito: "Em reatores do tipo PWR (como Angra 1 e Angra 2), o circuito primário, pressurizado, transfere calor ao gerador de vapor, que produz vapor no circuito secundário para acionar a turbina e o gerador elétrico. Há perdas inevitáveis na conversão (eficiência perto de 33%) e na transmissão.",
    exemplos: [{
      titulo: "Energia elétrica gerada em 24 horas",
      enunciado: "Uma usina com potência elétrica de 1.000 MW opera por 24 h. Qual é a energia gerada em kWh?",
      simples: "Uma usina de 1.000 MW funciona por 24 horas. Quantos kWh ela produz?",
      passos: ["1.000 MW = 1.000.000 kW.", "Energia = 1.000.000 kW × 24 h = 24.000.000 kWh."],
      resposta: "24.000.000 kWh (24 GWh)."
    }],
    problemas: [{
      id: "p6", titulo: "Da usina às residências, com perdas na rede",
      contexto: "Parte da energia gerada se perde nas linhas de transmissão antes de chegar aos consumidores.",
      simples: "Se há 5% de perda na transmissão, toda a energia gerada chega às casas?",
      pergunta: "Como calcular a energia disponível para distribuição e o número estimado de residências atendidas?",
      sintese: "Multiplica-se a energia gerada por (1 − perda) e divide-se pelo consumo médio de uma residência no mesmo período."
    }],
    referencias: ["ELETRONUCLEAR. Central Nuclear Almirante Álvaro Alberto: aspectos técnicos.", "EPE: Empresa de Pesquisa Energética. Balanço Energético Nacional."],
    ligacoes: [["#/laboratorios/usina", "🔬 Usina virtual e balanço em kWh"], ["#/xr/usina", "🧊 Usina em 3D, RA e RV"]]
  },
  {
    n: 7, ic: "🩺", titulo: "Aplicações da energia nuclear", bncc: ["EM13CNT301", "EM13CNT309"], xp: 55,
    enem: "Aplicações médicas, agrícolas, industriais, ambientais e geração de energia elétrica.",
    brasil: "Produção de radiofármacos, radioterapia, irradiação de alimentos e pesquisa em instituições brasileiras.",
    objetivos: [
      "Reconhecer aplicações da tecnologia nuclear na saúde (diagnóstico e terapia), indústria, agricultura e ciência.",
      "Avaliar benefícios e cuidados necessários em cada aplicação tecnológica."
    ],
    simples: "A tecnologia nuclear ajuda em exames médicos, tratamentos de saúde, conservação de alimentos, análises na indústria e geração de energia elétrica.",
    conceito: "Radioisótopos e radiações ionizantes são usados de forma controlada no diagnóstico por imagem, na radioterapia, na esterilização de materiais médico-hospitalares, no controle de processos industriais e na geração firme de eletricidade.",
    exemplos: [{
      titulo: "Escolha do radioisótopo para diagnóstico",
      enunciado: "Por que os exames de diagnóstico costumam preferir traçadores com meia-vida curta (horas) em vez de anos?",
      simples: "Em exames médicos, por que é melhor usar isótopos que perdem a atividade em poucas horas?",
      passos: ["A meia-vida curta permite fazer o exame e reduz o tempo de atividade no organismo.", "Facilita o gerenciamento seguro depois do procedimento."],
      resposta: "Reduz a exposição prolongada e facilita o controle radiológico."
    }],
    problemas: [{
      id: "p7", titulo: "Tecnologia nuclear no cotidiano",
      contexto: "Muitas pessoas pensam que a energia nuclear se resume a usinas ou bombas e ignoram os usos médicos e industriais.",
      simples: "Onde a tecnologia nuclear aparece no dia a dia, além das usinas?",
      pergunta: "Cite dois exemplos na saúde ou na indústria e explique qual propriedade física é aproveitada.",
      sintese: "Cintilografia e radioterapia na medicina; inspeção não destrutiva (gamagrafia) e esterilização na indústria. Aproveitam a capacidade da radiação de atravessar a matéria ou de danificar células e microrganismos."
    }],
    referencias: ["CNEN. Aplicações da energia nuclear na saúde, na agricultura e na indústria.", "OMS / OPAS. Radiation protection and safety in medical uses of ionizing radiation."],
    ligacoes: [["#/glossario/radiofarmaco", "📖 Radiofármaco no glossário"]]
  },
  {
    n: 8, ic: "🌍", titulo: "Impactos ambientais, sociais e tecnológicos", bncc: ["EM13CNT306", "EM13CNT310"], xp: 70,
    enem: "Gestão de rejeitos, segurança, matriz energética, ética científica e contexto histórico e humanitário das armas nucleares.",
    brasil: "Debate informado sobre a matriz energética brasileira, segurança ambiental, soberania tecnológica e responsabilidade social.",
    objetivos: [
      "Analisar impactos ambientais, sociais e econômicos da geração nuclear em comparação com outras fontes.",
      "Compreender a gestão de rejeitos radioativos e a importância da cultura de segurança e da transparência.",
      "Refletir sobre o contexto histórico e as consequências humanitárias e ambientais das armas nucleares."
    ],
    simples: "Toda fonte de energia tem vantagens e desafios. É preciso cuidar dos rejeitos, manter a segurança rigorosa e usar a ciência para o bem social e ambiental.",
    conceito: "A avaliação socioambiental compara emissões de gases de efeito estufa, uso do território, disponibilidade contínua, gestão de rejeitos e marcos regulatórios, além de reconhecer os graves impactos humanitários e ambientais das armas nucleares.",
    exemplos: [{
      titulo: "Análise de uma fonte de energia em várias dimensões",
      enunciado: "Ao avaliar uma fonte de energia para uma região, por que analisar apenas o custo inicial não basta?",
      simples: "Por que olhar só o preço inicial não resolve a escolha de uma fonte de energia?",
      passos: ["É preciso considerar impactos ambientais, segurança, confiabilidade e gestão de resíduos.", "A decisão envolve aspectos técnicos, econômicos e sociais."],
      resposta: "Uma escolha responsável equilibra segurança, meio ambiente, confiabilidade e custo."
    }],
    problemas: [{
      id: "p8", titulo: "Gestão de rejeitos e responsabilidade entre gerações",
      contexto: "Materiais radioativos de meia-vida longa exigem armazenamento seguro e monitorado ao longo do tempo.",
      simples: "O que significa cuidar bem dos rejeitos radioativos para o futuro?",
      pergunta: "Por que a engenharia e a fiscalização pública devem acompanhar todo o ciclo de vida do material?",
      sintese: "Garante o isolamento seguro, previne contaminação e mantém a confiança da sociedade."
    }],
    referencias: ["ONU / UNODA. Humanitarian Impact of Nuclear Weapons.", "IPCC. Climate Change 2022: Mitigation of Climate Change (capítulo sobre sistemas de energia)."],
    ligacoes: [["#/glossario/rejeito", "📖 Rejeito radioativo no glossário"]]
  }
];

export const CATEGORIAS = ["Estrutura e isótopos", "Radioatividade e dose", "Reações e usinas"];
/* glosa = palavras-chave para apoio visual em Libras (a tradução completa vem do VLibras, no botão ♿) */
export const GLOSSARIO = [
  { id: "z-a", termo: "Número atômico (Z) e número de massa (A)", cat: 0,
    simples: "Z é a quantidade de prótons e diz qual é o elemento. A é a soma de prótons e nêutrons.",
    tecnico: "Z = número de prótons do núcleo (identidade química); A = Z + N, em que N é o número de nêutrons. Notação: ᴬX, por exemplo ²³⁵U (Z = 92).",
    exemplo: "O ¹²C tem Z = 6 e A = 12, portanto 6 nêutrons.", glosa: "NÚMERO + PRÓTON · SOMAR + NÊUTRON" },
  { id: "isotopos-hidrogenio", termo: "Isótopos do hidrogênio (prótio, deutério e trítio)", cat: 0,
    simples: "Três formas do hidrogênio: todas com 1 próton, mas com 0, 1 ou 2 nêutrons.",
    tecnico: "Prótio (¹H: 1 próton, 0 nêutron), deutério (²H: 1 próton, 1 nêutron) e trítio (³H: 1 próton, 2 nêutrons; instável, emissor beta, T½ ≈ 12,3 anos).",
    exemplo: "Deutério e trítio são os combustíveis da fusão estudada para gerar energia.", glosa: "HIDROGÊNIO + TIPOS + NÊUTRON" },
  { id: "forca-forte", termo: "Interação nuclear forte", cat: 0,
    simples: "Força muito intensa e de curtíssimo alcance que segura prótons e nêutrons juntos no núcleo.",
    tecnico: "Interação atrativa entre núcleons, dominante a distâncias de cerca de 1 a 3 femtômetros (10⁻¹⁵ m); supera a repulsão coulombiana entre prótons e se anula rapidamente com a distância.",
    exemplo: "Explica por que núcleos com muitos prótons não se desfazem sozinhos.", glosa: "FORÇA + FORTE + SEGURAR + NÚCLEO" },
  { id: "meia-vida", termo: "Meia-vida (T½)", cat: 1,
    simples: "Tempo para metade dos núcleos radioativos de uma amostra decair.",
    tecnico: "Intervalo característico de um radionuclídeo em que o número de núcleos instáveis N(t) e a atividade A(t) caem à metade: T½ = ln 2 / λ, em que λ é a constante de decaimento.",
    exemplo: "800 g com meia-vida de 4 dias: restam 400 g em 4 dias e 200 g em 8 dias.", glosa: "METADE + TEMPO + TRANSFORMAR" },
  { id: "alfa", termo: "Radiação alfa (α)", cat: 1,
    simples: "Pedacinho do núcleo com 2 prótons e 2 nêutrons. Para numa folha de papel.",
    tecnico: "Núcleo de hélio-4 emitido por núcleos pesados; alta ionização e baixo alcance (poucos centímetros no ar). Perigosa principalmente se inalada ou ingerida.",
    exemplo: "²³⁸U → ²³⁴Th + ⁴He: Z cai 2 e A cai 4.", glosa: "PARTÍCULA + PESADA + PAPEL + PARAR" },
  { id: "beta", termo: "Radiação beta (β)", cat: 1,
    simples: "Elétron (ou pósitron) muito rápido que sai do núcleo. Para em alguns milímetros de alumínio.",
    tecnico: "No decaimento β⁻ um nêutron se transforma em próton e emite um elétron e um antineutrino (Z aumenta 1, A não muda). Penetração intermediária.",
    exemplo: "O trítio decai por β⁻ e vira hélio-3.", glosa: "ELÉTRON + RÁPIDO + ALUMÍNIO + PARAR" },
  { id: "gama", termo: "Radiação gama (γ)", cat: 1,
    simples: "Luz invisível de altíssima energia. Atravessa muito material; precisa de chumbo ou concreto.",
    tecnico: "Radiação eletromagnética emitida quando o núcleo passa de um estado excitado para um de menor energia. Sem carga e sem massa; é atenuada exponencialmente por materiais densos.",
    exemplo: "O tecnécio-99m emite gama, captado pela câmera nos exames de cintilografia.", glosa: "ONDA + ENERGIA + ATRAVESSAR + CHUMBO" },
  { id: "becquerel", termo: "Becquerel (Bq)", cat: 1,
    simples: "Mede quantos decaimentos radioativos acontecem por segundo na fonte.",
    tecnico: "Unidade do SI de atividade radioativa: 1 Bq = 1 desintegração por segundo (s⁻¹).",
    exemplo: "Uma fonte de 500 Bq tem, em média, 500 decaimentos por segundo.", glosa: "MEDIDA + ATIVIDADE + SEGUNDO" },
  { id: "gray", termo: "Gray (Gy)", cat: 1,
    simples: "Mede quanta energia de radiação cada quilograma de material ou de tecido absorveu.",
    tecnico: "Unidade do SI de dose absorvida: 1 Gy = 1 joule depositado por quilograma de matéria (J/kg).",
    exemplo: "Bq fala da fonte (quantos decaimentos); Gy fala de quem recebe (quanta energia absorveu).", glosa: "DOSE + ENERGIA + ABSORVER + QUILO" },
  { id: "sievert", termo: "Sievert (Sv)", cat: 1,
    simples: "Mede o efeito da radiação no corpo, levando em conta o tipo de radiação e o órgão atingido.",
    tecnico: "Unidade de dose equivalente e dose efetiva: a dose absorvida (Gy) multiplicada por fatores de ponderação da radiação e dos tecidos. Usada nos limites de proteção radiológica.",
    exemplo: "Os limites anuais para o público e para trabalhadores são expressos em milisieverts (mSv).", glosa: "EFEITO + CORPO + RADIAÇÃO + MEDIDA" },
  { id: "radiofarmaco", termo: "Radiofármaco", cat: 1,
    simples: "Remédio com um átomo radioativo, usado para fazer exames de imagem ou tratar doenças.",
    tecnico: "Composto que associa um radionuclídeo a uma molécula que se acumula em determinado órgão ou tecido; usado no diagnóstico (emissores gama ou de pósitrons) ou na terapia (emissores beta ou alfa).",
    exemplo: "No Brasil, radiofármacos são produzidos por institutos da CNEN, como o IPEN.", glosa: "REMÉDIO + RADIOATIVO + EXAME" },
  { id: "fissao-u235", termo: "Fissão nuclear (²³⁵U)", cat: 2,
    simples: "Um núcleo pesado de urânio-235 absorve um nêutron e se divide em dois, soltando nêutrons e cerca de 200 MeV.",
    tecnico: "A captura de um nêutron pelo ²³⁵U leva ao ²³⁶U excitado, que se cinde em fragmentos menores com emissão de 2 a 3 nêutrons e energia média de cerca de 200 MeV.",
    exemplo: "No reator, o controle da reação em cadeia mantém a produção de calor estável.", glosa: "DIVIDIR + NÚCLEO PESADO + NÊUTRON" },
  { id: "reacao-cadeia", termo: "Reação em cadeia e fator k", cat: 2,
    simples: "Os nêutrons de uma fissão provocam outras fissões. O número k diz se a reação cresce, fica estável ou se apaga.",
    tecnico: "Fator de multiplicação efetivo k = nêutrons de uma geração ÷ nêutrons da geração anterior. k < 1: subcrítico; k = 1: crítico (potência constante); k > 1: supercrítico.",
    exemplo: "Inserir as barras de controle reduz k e desacelera a reação.", glosa: "NÊUTRON + PASSAR + PRÓXIMO + REPETIR" },
  { id: "moderador", termo: "Moderador", cat: 2,
    simples: "Material que freia os nêutrons para que eles causem mais fissões no urânio-235.",
    tecnico: "Meio de núcleos leves (água leve, água pesada, grafite) que reduz a energia dos nêutrons rápidos por colisões até a faixa térmica, em que a probabilidade de fissão do ²³⁵U é muito maior.",
    exemplo: "Nos reatores PWR de Angra, a própria água do circuito primário é o moderador.", glosa: "FREAR + NÊUTRON + ÁGUA" },
  { id: "barras-controle", termo: "Barras de controle", cat: 2,
    simples: "Barras que absorvem nêutrons. Entrando no reator, diminuem a reação; saindo, aumentam.",
    tecnico: "Elementos com grande capacidade de absorver nêutrons (boro, cádmio, liga prata-índio-cádmio) inseridos no núcleo do reator para ajustar k ou desligá-lo (desligamento rápido, o SCRAM).",
    exemplo: "No desligamento de emergência, todas as barras caem no núcleo em segundos.", glosa: "BARRA + ABSORVER + NÊUTRON + CONTROLAR" },
  { id: "fusao-dt", termo: "Fusão nuclear (deutério–trítio)", cat: 2,
    simples: "Dois núcleos leves (²H e ³H) se unem a altíssima temperatura e formam hélio-4, um nêutron e 17,6 MeV.",
    tecnico: "²H + ³H → ⁴He (3,5 MeV) + n (14,1 MeV). Exige plasma a cerca de 150 milhões de K e confinamento; a energia cinética vira calor no revestimento do reator.",
    exemplo: "É a reação estudada no ITER, um projeto internacional de pesquisa em fusão.", glosa: "UNIR + NÚCLEO + CALOR" },
  { id: "mev", termo: "Elétron-volt (eV e MeV)", cat: 2,
    simples: "Unidade de energia bem pequena, usada para medir a energia de partículas e reações nucleares.",
    tecnico: "1 eV = 1,602 × 10⁻¹⁹ J, a energia adquirida por um elétron ao atravessar 1 volt. 1 MeV = 10⁶ eV = 1,602 × 10⁻¹³ J.",
    exemplo: "Uma fissão libera cerca de 200 MeV; uma reação química típica libera poucos eV.", glosa: "ENERGIA + PEQUENA + PARTÍCULA" },
  { id: "gerador-vapor", termo: "Gerador de vapor", cat: 2,
    simples: "Equipamento que usa o calor da água do reator para ferver outra água e produzir vapor para a turbina.",
    tecnico: "Trocador de calor das usinas PWR que transfere energia térmica do circuito primário para o secundário sem misturar os fluidos.",
    exemplo: "O vapor sob pressão gira as pás da turbina, acoplada ao gerador elétrico.", glosa: "CALOR + ÁGUA + VAPOR + TURBINA" },
  { id: "rejeito", termo: "Rejeito radioativo", cat: 2,
    simples: "Material radioativo que não tem mais uso e precisa ser guardado com segurança até perder a atividade.",
    tecnico: "Classificado por atividade e meia-vida (baixa, média e alta atividade). Exige acondicionamento, barreiras de engenharia, monitoramento e fiscalização (no Brasil, pela CNEN) até decair a níveis seguros.",
    exemplo: "O combustível usado de Angra fica em piscinas e depois em armazenamento a seco, monitorado.", glosa: "LIXO + RADIOATIVO + GUARDAR + SEGURO" }
];
