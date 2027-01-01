/* RadioLab 3D · conteúdo da página do Professor (V10.0, seções 35 e 36 do prompt). Sem DOM.
   Regras deste arquivo:
   - cada recurso citado existe no site e aponta para a rota dele (o teste do Node confere);
   - as habilidades da BNCC vêm do PDF oficial do MEC, com a página do arquivo; não se atribui toda habilidade a toda atividade;
   - as referências são obras conhecidas da área; a equipe ainda precisa conferir a fundamentação antes de ela contar como aprovada. */

/* [rota, rótulo] dos recursos usados abaixo */
export const RECURSOS = {
  diag: ["questoes/diagnostica", "Avaliação diagnóstica"], simulado: ["questoes/simulado", "Simulado"], praticar: ["questoes/praticar", "Exercícios"],
  jornada: ["jornada", "Jornada Nuclear"], biblioteca: ["biblioteca", "Biblioteca"], cientistas: ["cientistas", "Cientistas"],
  jogar: ["jogar", "Jogo das séries"], regras: ["regras", "Regras do jogo"], cartas: ["cartas", "As cartas"], construtor: ["construtor", "Construtor Nuclear"],
  series: ["series", "Mapa das séries"], nuclideos: ["nuclideos", "Radionuclídeos"], modelos: ["modelos", "Modelos 3D"], comparar: ["modelos/comparar", "Comparar núcleos"],
  universo: ["universo", "Universo Nuclear VR"], ra: ["ra", "RadioLab RA"], cartoesra: ["cartoesra", "Cartões com marcador"],
  laboratorio: ["laboratorio", "Laboratório Virtual"], meiavida: ["meiavida", "Simulador de meia-vida"], investigar: ["investigar", "Investigar"], mundoreal: ["mundoreal", "Mundo Real"], caderno: ["caderno", "Caderno científico"],
  progresso: ["progresso", "Meu progresso"], turmas: ["turmas", "Turmas"], aovivo: ["aovivo", "Aula ao Vivo"], painel: ["painel", "Painel pedagógico"], painelDemo: ["painel/demo", "Painel de demonstração"],
  "u-fundo": ["unidade/fundo", "Unidade: radiação de fundo"], "u-alfa": ["unidade/alfa", "Unidade: emissão alfa"], "u-beta": ["unidade/beta-menos", "Unidade: emissão beta menos"], "u-gama": ["unidade/gama", "Unidade: emissão gama"],
  "u-soddy": ["unidade/soddy-1", "Unidade: leis de Soddy"], "u-balanc": ["unidade/balanceamento", "Unidade: balanceamento"], "u-u238": ["unidade/u238", "Unidade: série do U-238"], "u-ramif": ["unidade/ramificacoes", "Unidade: ramificações"],
  "u-meia": ["unidade/meia-vida", "Unidade: meia-vida"], "u-prob": ["unidade/probabilistico", "Unidade: decaimento probabilístico"], "u-medicina": ["unidade/medicina", "Unidade: medicina nuclear"],
  "u-datacao": ["unidade/datacao", "Unidade: datação"], "u-protecao": ["unidade/protecao", "Unidade: proteção radiológica"], "u-irrad": ["unidade/irradiacao", "Unidade: irradiação e contaminação"], "u-casos": ["unidade/casos", "Unidade: casos reais"], "u-ctsa": ["unidade/ctsa", "Unidade: ciência, tecnologia, sociedade e ambiente"],
  "u-historia": ["unidade/historia", "Unidade: história da radioatividade"], "u-residuos": ["unidade/residuos", "Unidade: resíduos radioativos"], "u-energia": ["unidade/energia-sociedade", "Unidade: energia e sociedade"],
  "e-radiacoes": ["laboratorio/radiacoes", "Experimento: as radiações α, β e γ"], "e-dados": ["laboratorio/dados", "Experimento: meia-vida com dados"], "e-populacao": ["laboratorio/populacao", "Experimento: população de núcleos"],
  "e-detector": ["laboratorio/detector", "Experimento: detecção de radiação"], "e-datacao": ["laboratorio/datacao", "Experimento: datação"], "e-irrad": ["laboratorio/irradiacao", "Experimento: irradiação × contaminação"],
  "e-fundo": ["laboratorio/fundo", "Experimento: radiação de fundo"], "e-protecao": ["laboratorio/protecao", "Experimento: proteção radiológica"], "e-graficos": ["laboratorio/graficos", "Experimento: gráficos de decaimento"],
  "i-identificar": ["investigar/identificar", "Investigação: identificar a emissão"], "i-gama": ["investigar/gama", "Investigação: a emissão gama"], "i-inicial": ["investigar/inicial", "Investigação: o núcleo inicial"],
  "i-ramif": ["investigar/ramificacoes", "Investigação: ramificações"], "i-individual": ["investigar/individual", "Investigação: o núcleo individual"], "i-equacoes": ["investigar/equacoes", "Investigação: equações que fecham"], "i-instaveis": ["investigar/instaveis", "Investigação: núcleos instáveis"],
  "m-radioterapia": ["mundoreal/radioterapia", "Mundo Real: radioterapia"], "m-medicina": ["mundoreal/medicina-nuclear", "Mundo Real: medicina nuclear"], "m-alimentos": ["mundoreal/alimentos", "Mundo Real: irradiação de alimentos"],
  "m-c14": ["mundoreal/carbono14", "Mundo Real: carbono-14"], "m-geologica": ["mundoreal/geologica", "Mundo Real: datação geológica"], "m-energia": ["mundoreal/energia", "Mundo Real: geração de energia"],
  "m-radonio": ["mundoreal/radonio", "Mundo Real: radônio"], "m-residuos": ["mundoreal/residuos", "Mundo Real: resíduos"], "m-historia": ["mundoreal/historia", "Mundo Real: história da ciência nuclear"], "m-fundo": ["mundoreal/fundo", "Mundo Real: radiação natural de fundo"],
  "j-serie": ["jogar/serie", "Jogo: série misteriosa"], "j-cadeia": ["jogar/cadeia", "Jogo: cadeia radioativa"], "j-emissao": ["jogar/emissao", "Jogo: emissão misteriosa"], "j-detetive": ["jogar/detetive", "Jogo: detetive nuclear"], "j-meiavida": ["jogar/meiavida", "Jogo: desafio da meia-vida"]
};

/* seção 35: cada referencial, o que diz, onde aparece no RadioLab e a obra de referência */
export const FUNDAMENTOS = [
  { id: "significativa", t: "Aprendizagem significativa", ideia: "Aprende-se de verdade quando o conteúdo novo se ancora no que o estudante já sabe.", no: "Cada unidade abre com uma pergunta do cotidiano (Despertar) e a diagnóstica mostra o que a turma já traz, tema por tema.", r: ["diag", "jornada"], ref: "AUSUBEL, D. P. Aquisição e retenção de conhecimentos: uma perspectiva cognitiva. Lisboa: Plátano, 2003. MOREIRA, M. A. Aprendizagem significativa: a teoria e textos complementares. São Paulo: Livraria da Física, 2011." },
  { id: "construtivismo", t: "Construtivismo", ideia: "O conhecimento é construído pelo estudante ao agir sobre o objeto e ao conversar com os colegas.", no: "No Construtor Nuclear o estudante monta o núcleo e vê a consequência; na aula ao vivo o grupo constrói a série na mesma lousa.", r: ["construtor", "aovivo"], ref: "PIAGET, J. A equilibração das estruturas cognitivas. Rio de Janeiro: Zahar, 1976. VIGOTSKI, L. S. A formação social da mente. São Paulo: Martins Fontes, 1984." },
  { id: "investigacao", t: "Ensino por investigação", ideia: "O estudante parte de um problema, levanta hipóteses, testa e argumenta com dados.", no: "As 8 investigações seguem 9 etapas, do problema à conclusão, e o caderno científico guarda as hipóteses.", r: ["investigar", "caderno"], ref: "CARVALHO, A. M. P. (org.). Ensino de Ciências por investigação: condições para implementação em sala de aula. São Paulo: Cengage Learning, 2013." },
  { id: "jogos", t: "Aprendizagem baseada em jogos", ideia: "O jogo dá objetivo, regra, retorno imediato e vontade de tentar de novo.", no: "O jogo das séries, vindo das cartas Partículas Radioativas, pede a equação a cada carta e explica cada erro.", r: ["jogar", "cartas"], ref: "GEE, J. P. What video games have to teach us about learning and literacy. New York: Palgrave Macmillan, 2003." },
  { id: "problemas", t: "Aprendizagem baseada em problemas", ideia: "Um problema aberto, parecido com os da vida real, organiza o estudo.", no: "Os módulos do Mundo Real partem de situações reais (radioterapia, radônio, resíduos) e pedem uma decisão justificada.", r: ["mundoreal", "u-casos"], ref: "BARROWS, H. S.; TAMBLYN, R. M. Problem-based learning: an approach to medical education. New York: Springer, 1980." },
  { id: "ativas", t: "Metodologias ativas", ideia: "O estudante faz, discute e decide; o professor media.", no: "Aula ao vivo com perguntas, enquetes, séries em grupo, cartas distribuídas e papéis que giram.", r: ["aovivo", "turmas"], ref: "BACICH, L.; MORAN, J. (org.). Metodologias ativas para uma educação inovadora: uma abordagem teórico-prática. Porto Alegre: Penso, 2018." },
  { id: "alfabetizacao", t: "Alfabetização científica", ideia: "Entender a ciência para ler o mundo e participar de decisões.", no: "Cada afirmação traz a fonte (o IAEA para os dados); a ficha separa a conta que fecha da transição que existe de verdade.", r: ["nuclideos", "i-equacoes"], ref: "SASSERON, L. H.; CARVALHO, A. M. P. Alfabetização científica: uma revisão bibliográfica. Investigações em Ensino de Ciências, v. 16, n. 1, p. 59-77, 2011." },
  { id: "gamificacao", t: "Gamificação educacional", ideia: "Elementos de jogo (pontos, níveis, medalhas) dão ritmo e mostram o avanço.", no: "XP, 10 níveis e medalhas, sem ranking público, sem vidas e sem perder pontos ao errar.", r: ["progresso"], ref: "KAPP, K. M. The gamification of learning and instruction: game-based methods and strategies for training and education. San Francisco: Pfeiffer, 2012." },
  { id: "dua", t: "Desenho Universal para a Aprendizagem (DUA)", ideia: "Várias formas de apresentar, de agir e de se engajar, pensadas desde o início.", no: "Texto, 2D, 3D, RA e RV para o mesmo conteúdo; cor com símbolo e padrão; tabela em todo gráfico; ajustes de acessibilidade (♿) e tempo extra por estudante.", r: ["modelos", "painelDemo"], ref: "CAST. Universal Design for Learning Guidelines version 3.0. Lynnfield, MA: CAST, 2024. Disponível em: https://udlguidelines.cast.org." },
  { id: "ctsa", t: "Ensino de Ciências na perspectiva CTSA", ideia: "Ciência, tecnologia, sociedade e ambiente discutidos juntos.", no: "O Mundo 10 (segurança e sociedade), os casos reais, os resíduos e a energia nuclear em debate.", r: ["u-ctsa", "u-residuos"], ref: "SANTOS, W. L. P.; MORTIMER, E. F. Uma análise de pressupostos teóricos da abordagem C-T-S (Ciência-Tecnologia-Sociedade) no contexto da educação brasileira. Ensaio: Pesquisa em Educação em Ciências, v. 2, n. 2, p. 110-132, 2000." },
  { id: "niveis", t: "Representações macroscópicas, submicroscópicas e simbólicas", ideia: "A Química se entende ao circular entre o que se vê, o que acontece com as partículas e como se escreve.", no: "A Biblioteca mostra os três níveis lado a lado; o contador do laboratório (macro), o núcleo em 3D (submicro) e a equação (simbólico).", r: ["biblioteca", "e-detector", "modelos"], ref: "JOHNSTONE, A. H. Why is science difficult to learn? Things are seldom what they seem. Journal of Computer Assisted Learning, v. 7, n. 2, p. 75-83, 1991." }
];

/* seção 35: o caderno do professor, em 8 momentos */
export const MOMENTOS = [
  { n: 1, t: "Diagnóstico inicial", min: "15 a 20 min", obj: "Saber o que a turma já sabe sobre átomo, núcleo e radiação, tema por tema.",
    prof: "Peça a avaliação diagnóstica (20 questões, duas de cada tema). Na turma, passe como tarefa; o painel mostra o resultado por habilidade.", est: "Responde sem consulta. Errar aqui não tira XP: serve para planejar.",
    r: ["diag", "painel"], ev: "Acertos por tema no painel pedagógico (gráfico de desempenho por habilidade).", dua: "Permita tempo extra (o fator de tempo de cada estudante fica na turma) e leitura em voz alta." },
  { n: 2, t: "Contextualização", min: "10 a 15 min", obj: "Ligar a radioatividade a situações reais antes de qualquer fórmula.",
    prof: "Abra um módulo do Mundo Real na aula ao vivo (atividade Conteúdo) e faça uma enquete: \"Onde você acha que existe radiação perto de você?\"", est: "Vota, comenta e anota dúvidas no caderno científico.",
    r: ["mundoreal", "m-fundo", "aovivo"], ev: "Resultado da enquete e as perguntas anotadas.", dua: "A enquete é anônima para a turma; quem conduz vê os nomes. Use imagem e áudio, não só texto." },
  { n: 3, t: "Levantamento de hipóteses", min: "10 min", obj: "Fazer o estudante prever antes de ver.",
    prof: "Mostre o U-238 e o Pb-206 e pergunte: quantas emissões α e β⁻ levam de um ao outro? Lance como pergunta ou como série na aula ao vivo, sem corrigir ainda.", est: "Escreve a hipótese e a justificativa (em grupo, um de cada vez com a caneta).",
    r: ["aovivo", "i-inicial", "caderno"], ev: "Hipóteses registradas antes da correção.", dua: "Aceite a resposta falada, escrita ou montada com as cartas." },
  { n: 4, t: "Exploração conceitual", min: "15 a 25 min", obj: "Construir as leis das emissões e a conservação de A e Z.",
    prof: "Use as unidades das emissões e as leis de Soddy; mostre o núcleo em 3D e o efeito de cada emissão.", est: "Percorre as 8 etapas da unidade e testa as emissões no Construtor.",
    r: ["u-alfa", "u-beta", "u-gama", "u-soddy", "construtor", "modelos"], ev: "Questões das unidades concluídas (painel: progresso na Jornada).", dua: "Cada emissão tem cor, símbolo e nome; todo diagrama tem a versão em texto." },
  { n: 5, t: "Aplicação do jogo", min: "20 a 30 min", obj: "Usar as leis para montar séries reais, carta por carta.",
    prof: "Explique as regras (2 min) e jogue em duplas o modo Cadeia radioativa; ou distribua as cartas na aula ao vivo.", est: "Joga, escreve a equação de cada passo e confere a conservação.",
    r: ["regras", "j-cadeia", "cartas", "aovivo"], ev: "Partidas e acertos do jogo no painel; séries montadas na aula ao vivo.", dua: "Nível do jogo ajustável; o modo Aprender a jogar mostra a carta certa e o porquê." },
  { n: 6, t: "Investigação", min: "25 a 40 min", obj: "Resolver um problema com dados e argumentar.",
    prof: "Escolha uma investigação (por exemplo: \"Por que duas equações balanceadas podem não representar transições igualmente possíveis?\") e organize os papéis do grupo.", est: "Segue as 9 etapas: problema, hipótese, plano, dados, análise, conclusão, comunicação.",
    r: ["investigar", "i-equacoes", "i-ramif", "caderno"], ev: "Conclusão escrita no caderno científico e apresentada à turma.", dua: "Papéis no grupo (Calculista, Organizador das cartas, Investigador, Verificador científico e Relator) dão a cada um uma forma de participar." },
  { n: 7, t: "Avaliação", min: "20 a 30 min", obj: "Verificar o que mudou desde o diagnóstico.",
    prof: "Passe o simulado (ou questões do banco filtradas pelo tema da aula). Compare com a diagnóstica no painel.", est: "Resolve, vê a resolução de cada questão e a categoria do erro.",
    r: ["simulado", "praticar", "painel"], ev: "Gráfico Diagnóstico × último simulado no painel pedagógico.", dua: "Cronômetro só opcional; ajudas em três níveis em cada questão." },
  { n: 8, t: "Reflexão", min: "10 min", obj: "Fechar o ciclo: o que aprendi, o que ainda não sei, onde isso aparece na vida.",
    prof: "Volte às hipóteses do momento 3. Proponha o quadro da aula ao vivo: \"Uma coisa que eu pensava e mudei\".", est: "Compara a hipótese com o resultado e escreve a reflexão (etapa Refletir da unidade).",
    r: ["aovivo", "caderno", "progresso"], ev: "Respostas no quadro e a etapa Refletir das unidades.", dua: "A reflexão pode ser escrita, falada ou desenhada." }
];

/* aulas de 50 minutos: [minutos, o que fazer, recursos] */
export const AULAS = [
  { t: "Aula 1 · Das emissões às equações", publico: "Ensino médio (1ª ou 2ª série)", obj: "Reconhecer α, β⁻ e γ pela mudança em A e Z e escrever a equação.",
    passos: [[5, "Diagnóstico rápido: enquete com 3 perguntas na aula ao vivo.", ["aovivo"]], [10, "Núcleo em 3D: mostre o U-238 emitindo α e discuta o que mudou.", ["modelos", "aovivo"]],
      [15, "Unidades da emissão α e da β⁻ (Explorar e Visualizar) em duplas.", ["u-alfa", "u-beta"]], [15, "Jogo: Emissão misteriosa, três rodadas por dupla.", ["j-emissao"]], [5, "Pergunta de saída: por que γ não muda o elemento?", ["i-gama"]]],
    aval: "Acertos da enquete de saída e do jogo." },
  { t: "Aula 2 · A série do urânio-238", publico: "Ensino médio (2ª ou 3ª série)", obj: "Montar a série do U-238 ao Pb-206 e conferir 8 α e 6 β⁻ pelo balanço.",
    passos: [[5, "Hipótese: quantas α e β⁻ do U-238 ao Pb-206?", ["aovivo"]], [10, "Balanço no quadro: ΔA ÷ 4 dá as α; a carga dá as β⁻.", ["u-balanc"]],
      [20, "Construir a série na aula ao vivo, em grupos, com papéis.", ["aovivo"]], [10, "Mapa das séries: comparar com a série real e as ramificações.", ["series", "u-ramif"]], [5, "Reflexão: a conta que fecha é sempre a transição que acontece?", ["i-equacoes"]]],
    aval: "Séries entregues (corrigidas no servidor) e a reflexão final." },
  { t: "Aula 3 · Meia-vida, acaso e risco", publico: "Ensino médio e técnico", obj: "Entender a meia-vida como estatística de muitos núcleos e aplicá-la à saúde e ao ambiente.",
    passos: [[10, "Experimento com dados: cada lance é uma meia-vida.", ["e-dados"]], [15, "Simulador de meia-vida: 100 e 10 000 núcleos; o que muda?", ["meiavida"]],
      [15, "Mundo Real: medicina nuclear ou carbono-14 (a turma escolhe).", ["m-medicina", "m-c14"]], [10, "Questões do banco sobre meia-vida, com resolução.", ["praticar"]]],
    aval: "Questões do banco e o gráfico construído no simulador." }
];

/* sequência didática de 6 aulas, ligada aos 8 momentos */
export const SEQUENCIA = [
  [1, "Diagnóstico e contexto", [1, 2], "Diagnóstica como tarefa da turma; Mundo Real da radiação de fundo; enquete.", ["diag", "m-fundo", "aovivo"]],
  [2, "O núcleo e a estabilidade", [3, 4], "Hipóteses sobre núcleos instáveis; unidades do Mundo 2; Construtor.", ["i-instaveis", "construtor"]],
  [3, "Emissões e equações", [4, 5], "Leis de Soddy; Aula 1 deste caderno.", ["u-soddy", "j-emissao"]],
  [4, "Séries radioativas", [5, 6], "Aula 2 deste caderno; investigação das ramificações.", ["aovivo", "i-ramif"]],
  [5, "Meia-vida e aplicações", [6], "Aula 3 deste caderno; investigação do núcleo individual.", ["meiavida", "i-individual"]],
  [6, "Avaliação e reflexão", [7, 8], "Simulado; comparação no painel; quadro de reflexão.", ["simulado", "painel", "aovivo"]]
];

/* projetos interdisciplinares */
export const PROJETOS = [
  { t: "Quantos anos tem isso? A datação e a história da Terra", areas: ["Química", "Física", "Matemática", "História", "Geografia"],
    pergunta: "Como a ciência sabe a idade de um fóssil, de uma múmia ou de uma rocha?", produto: "Linha do tempo da turma com as idades medidas e o método de cada uma.",
    r: ["m-c14", "m-geologica", "e-datacao", "u-datacao"] },
  { t: "Radiação que cura: medicina nuclear e radioterapia", areas: ["Química", "Biologia", "Física", "Saúde", "Ética e sociedade"],
    pergunta: "Por que a mesma radiação que pode causar câncer também trata o câncer?", produto: "Folheto explicativo para pacientes, conferido pela turma.",
    r: ["m-medicina", "m-radioterapia", "u-medicina", "e-protecao"] },
  { t: "Energia nuclear em debate", areas: ["Química", "Física", "Geografia", "Educação ambiental", "Tecnologia", "Ética e sociedade"],
    pergunta: "O Brasil deveria construir mais usinas nucleares?", produto: "Júri simulado com argumentos baseados em dados e fontes.",
    r: ["m-energia", "m-residuos", "u-energia", "u-residuos", "u-ctsa"] },
  { t: "Goiânia, 1987: o que aprendemos", areas: ["Química", "História", "Saúde", "Biologia", "Ética e sociedade"],
    pergunta: "Como um aparelho de radioterapia abandonado virou o maior acidente radiológico do Brasil, e o que mudou depois?", produto: "Podcast ou mural com a linha do tempo e as lições de proteção radiológica.",
    r: ["u-casos", "u-irrad", "e-irrad", "u-protecao"] },
  { t: "Radiação em casa e na escola", areas: ["Química", "Física", "Matemática", "Geografia", "Saúde"],
    pergunta: "De onde vem a radiação natural que recebemos todo dia e quanto ela representa?", produto: "Infográfico com as fontes de radiação natural e artificial, com os números e as fontes.",
    r: ["m-fundo", "m-radonio", "e-fundo", "u-fundo"] }
];

/* seção 36: habilidades da BNCC, texto do PDF oficial (BRASIL, 2018), página do arquivo e onde o RadioLab as trabalha */
export const BNCC_FONTE = "BRASIL. Ministério da Educação. Base Nacional Comum Curricular. Brasília: MEC, 2018. Arquivo BNCC_EI_EF_110518_versaofinal_site.pdf, disponível em https://basenacionalcomum.mec.gov.br. Texto conferido em 01/01/2027.";
export const BNCC = [
  { cod: "EM13CNT103", pag: 557, texto: "Utilizar o conhecimento sobre as radiações e suas origens para avaliar as potencialidades e os riscos de sua aplicação em equipamentos de uso cotidiano, na saúde, no ambiente, na indústria, na agricultura e na geração de energia elétrica.",
    r: ["mundoreal", "u-medicina", "m-alimentos", "m-energia", "e-radiacoes"], nao: "Não trabalha o funcionamento elétrico dos equipamentos." },
  { cod: "EM13CNT104", pag: 557, texto: "Avaliar os benefícios e os riscos à saúde e ao ambiente, considerando a composição, a toxicidade e a reatividade de diferentes materiais e produtos, como também o nível de exposição a eles, posicionando-se criticamente e propondo soluções individuais e/ou coletivas para seus usos e descartes responsáveis.",
    r: ["m-residuos", "u-residuos", "e-irrad", "u-protecao"], nao: "A toxicidade química dos materiais só aparece de passagem; o foco é a exposição à radiação." },
  { cod: "EM13CNT205", pag: 559, texto: "Interpretar resultados e realizar previsões sobre atividades experimentais, fenômenos naturais e processos tecnológicos, com base nas noções de probabilidade e incerteza, reconhecendo os limites explicativos das ciências.",
    r: ["e-dados", "e-populacao", "meiavida", "i-individual", "u-prob"], nao: "" },
  { cod: "EM13CNT301", pag: 561, texto: "Construir questões, elaborar hipóteses, previsões e estimativas, empregar instrumentos de medição e representar e interpretar modelos explicativos, dados e/ou resultados experimentais para construir, avaliar e justificar conclusões no enfrentamento de situações-problema sob uma perspectiva científica.",
    r: ["investigar", "e-detector", "e-graficos", "construtor", "caderno"], nao: "Os instrumentos de medição são simulados; não há medição com aparelho real." },
  { cod: "EM13CNT302", pag: 561, texto: "Comunicar, para públicos variados, em diversos contextos, resultados de análises, pesquisas e/ou experimentos, elaborando e/ou interpretando textos, gráficos, tabelas, símbolos, códigos, sistemas de classificação e equações, por meio de diferentes linguagens, mídias, tecnologias digitais de informação e comunicação (TDIC), de modo a participar e/ou promover debates em torno de temas científicos e/ou tecnológicos de relevância sociocultural e ambiental.",
    r: ["u-balanc", "series", "i-equacoes", "aovivo"], nao: "A produção para públicos variados depende da proposta do professor (os projetos abaixo)." },
  { cod: "EM13CNT303", pag: 561, texto: "Interpretar textos de divulgação científica que tratem de temáticas das Ciências da Natureza, disponíveis em diferentes mídias, considerando a apresentação dos dados, tanto na forma de textos como em equações, gráficos e/ou tabelas, a consistência dos argumentos e a coerência das conclusões, visando construir estratégias de seleção de fontes confiáveis de informações.",
    r: ["m-historia", "u-casos", "u-historia", "nuclideos"], nao: "O RadioLab não traz textos jornalísticos de fora; o professor leva a matéria e a turma a confere com as fontes do site." },
  { cod: "EM13CNT306", pag: 561, texto: "Avaliar os riscos envolvidos em atividades cotidianas, aplicando conhecimentos das Ciências da Natureza, para justificar o uso de equipamentos e recursos, bem como comportamentos de segurança, visando à integridade física, individual e coletiva, e socioambiental, podendo fazer uso de dispositivos e aplicativos digitais que viabilizem a estruturação de simulações de tais riscos.",
    r: ["e-protecao", "u-protecao", "m-radonio", "e-fundo"], nao: "", extra: true }
];

/* matriz da seção 36: unidade, objetivo (da própria unidade), atividade, habilidade e evidência */
export const MATRIZ = [
  ["fundo", "e-fundo", ["EM13CNT306", "EM13CNT103"], "Comparação das fontes de radiação no relatório do experimento"],
  ["alfa", "j-emissao", ["EM13CNT301"], "Acertos no jogo Emissão misteriosa"],
  ["gama", "i-gama", ["EM13CNT301", "EM13CNT302"], "Conclusão da investigação no caderno científico"],
  ["balanceamento", "u-balanc", ["EM13CNT302"], "Equações balanceadas nas questões da unidade"],
  ["u238", "j-cadeia", ["EM13CNT301", "EM13CNT302"], "Série montada no jogo ou na aula ao vivo"],
  ["ramificacoes", "i-ramif", ["EM13CNT301"], "Explicação das ramificações com dados da base"],
  ["meia-vida", "e-dados", ["EM13CNT205"], "Gráfico dos lançamentos e a meia-vida estimada"],
  ["probabilistico", "i-individual", ["EM13CNT205"], "Argumento sobre o acaso no decaimento de um só núcleo"],
  ["medicina", "m-medicina", ["EM13CNT103"], "Decisão justificada no módulo do Mundo Real"],
  ["datacao", "m-c14", ["EM13CNT103", "EM13CNT205"], "Idade calculada e a incerteza do método"],
  ["irradiacao", "e-irrad", ["EM13CNT104", "EM13CNT306"], "Diferença entre irradiação e contaminação explicada"],
  ["residuos", "m-residuos", ["EM13CNT104"], "Proposta de gestão de resíduos com argumentos"],
  ["casos", "u-casos", ["EM13CNT303", "EM13CNT306"], "Análise de um caso real com as fontes"],
  ["historia", "m-historia", ["EM13CNT303"], "Linha do tempo com as descobertas e as fontes"]
];

/* relação com os componentes e temas (seção 36) */
export const COMPONENTES = [
  ["Química", "Núcleo, isótopos, equações nucleares, séries, elementos da tabela periódica."],
  ["Física", "Energia de ligação, E = mc², fissão e fusão, interação da radiação com a matéria."],
  ["Matemática", "Função exponencial, logaritmo (meia-vida), probabilidade, gráficos e proporção."],
  ["Biologia", "Efeitos da radiação nas células, mutação, medicina nuclear."],
  ["História", "Becquerel, os Curie, Rutherford, a era nuclear, Goiânia 1987."],
  ["Geografia", "Matriz energética, usinas de Angra, mineração de urânio, datação geológica."],
  ["Educação ambiental", "Resíduos radioativos, radiação de fundo, impactos da geração de energia."],
  ["Tecnologia", "Detectores, aparelhos de diagnóstico, irradiação de alimentos, RA e RV."],
  ["Saúde", "Radioterapia, proteção radiológica, exames, radônio em ambientes fechados."],
  ["Ética e sociedade", "Riscos e benefícios, decisões coletivas, uso pacífico e responsabilidade."]
];
