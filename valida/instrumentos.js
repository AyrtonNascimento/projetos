/* =========================================================
   GEPTEC Valida · banco de instrumentos científicos (só dados, sem tela)
   Fontes: Protocolo de Validação de Produtos Educacionais – GEPTEC/IFAL (seções 3 a 8)
           Instrumentos.pdf – Apêndices A, B e I da tese de Nascimento (2026)
   Os textos originais NÃO são editados aqui: as adaptações ficam registradas em cada coleta,
   com a redação original e a justificativa do pesquisador.
   ========================================================= */
(function (raiz) {
  "use strict";
  const FONTE = "Protocolo GEPTEC 1.0", TESE = "Tese de Nascimento (2026)", MODELO = "Modelo do portal";

  const CATEGORIAS = {
    A: { nome: "Jogos analógicos", icone: "🎲", cor: "#b45309", termo: "jogo", esp: "JA", d7: "D7a", subs: ["Tabuleiro", "Cartas", "Dominó", "Jogo de dados", "Roleta física", "Jogo inclusivo", "Quiz físico"] },
    B: { nome: "Jogos digitais e aplicativos", icone: "🎮", cor: "#0d6e8c", termo: "jogo", esp: "JD", d7: "D7b", subs: ["Jogo digital", "Plataforma educacional", "Simulador", "Aplicativo", "Laboratório virtual", "Realidade aumentada e virtual", "Ambiente 3D"] },
    C: { nome: "Materiais e sequências didáticas", icone: "📚", cor: "#6d28d9", termo: "material", esp: "JM", d7: "D7c", subs: ["Livro", "E-book", "Manual", "Cartilha", "Infográfico", "Vídeo educativo", "Sequência didática", "Roteiro pedagógico"] },
    D: { nome: "Kits experimentais e maker", icone: "🛠️", cor: "#1f8a3b", termo: "kit", esp: "JK", d7: "D7d", subs: ["Experimento científico", "Robótica", "Arduino", "Impressão 3D", "Protótipo", "Fabricação digital", "Tecnologia assistiva"] }
  };

  const DIMENSOES = {
    D1: { nome: "Objetivos de aprendizagem", icone: "🎯", criterio: "Clareza dos objetivos de aprendizagem; coerência com a BNCC e com o plano de curso.", base: "Kaplún (2003); Rizzatti et al. (2020)" },
    D2: { nome: "Conteúdo científico", icone: "🔬", criterio: "Correção conceitual; linguagem científica; representações (macro, submicro, simbólica); nível adequado ao público.", base: "Pasquali (2010); Cunha (2012)" },
    D3: { nome: "Estrutura e organização", icone: "🧩", criterio: "Sequência lógica; tempo de aplicação; orientações ao professor.", base: "Kaplún (2003)" },
    D4: { nome: "Linguagem e apresentação", icone: "🖋️", criterio: "Clareza dos textos e regras; legibilidade; qualidade visual.", base: "Alexandre; Coluci (2011)" },
    D5: { nome: "Relevância e aplicabilidade", icone: "🌱", criterio: "Contextualização (inclusive com o eixo agrário e agroindustrial); viabilidade de custo; replicabilidade em outras escolas.", base: "CAPES (2019); Rizzatti et al. (2020)" },
    D6: { nome: "Acessibilidade e inclusão", icone: "♿", criterio: "Múltiplas formas de representação, ação e engajamento; adaptações para estudantes com deficiência.", base: "CAST (2018)" },
    D7a: { nome: "Ludicidade e jogabilidade", icone: "🎲", criterio: "Regras claras; equilíbrio entre sorte e conhecimento; desafio; interação social; durabilidade; equilíbrio entre função lúdica e educativa.", base: "Kishimoto (2011); Soares (2013); Nascimento; Leite (2025)" },
    D7b: { nome: "Experiência e usabilidade", icone: "📱", criterio: "Interface; navegação; feedback; desempenho e compatibilidade com celulares; experiência do jogador.", base: "Sweetser; Wyeth (2005); Nascimento (2026); Brooke (1996); Leite (2018)" },
    D7c: { nome: "Mediação didática", icone: "🧑‍🏫", criterio: "Alinhamento entre objetivos, atividades e avaliação; problematização; protagonismo do estudante.", base: "Kaplún (2003)" },
    D7d: { nome: "Segurança e reprodutibilidade", icone: "🥽", criterio: "Segurança química (FDS, EPI, descarte); reprodutibilidade; custo; arquivos abertos de fabricação; robustez.", base: "Pasquali (2010); CAPES (2019)" }
  };

  const ETAPAS = [
    { id: "0", nome: "Protótipo", icone: "✏️", quem: "Autor(es)", min: 0, objetivo: "Fechar a versão 1.0 e documentar objetivos, conteúdos, público e regras.", inst: [], criterio: "Ficha técnica completa" },
    { id: "1", nome: "Validação interna", icone: "🔎", quem: "5 a 10 membros do GEPTEC", min: 5, objetivo: "Corrigir falhas evidentes antes da exposição externa.", inst: ["pretesteInterno"], criterio: "Nenhum erro conceitual; ajustes registrados" },
    { id: "2", nome: "Juízes especialistas", icone: "⚖️", quem: "6 a 10 juízes", min: 6, objetivo: "Validade de conteúdo e de aparência, em até 3 rodadas Delphi.", inst: ["juizes", "acessibilidade"], criterio: "IVC-I ≥ 0,78 em cada item; IVC-E ≥ 0,90; CVR igual ou acima do valor crítico" },
    { id: "3", nome: "Professores", icone: "🧑‍🏫", quem: "10 a 20 professores de Química/Ciências", min: 10, objetivo: "Aplicabilidade e viabilidade em sala de aula.", inst: ["professores"], criterio: "≥ 80% de concordância por item; α ≥ 0,70" },
    { id: "4a", nome: "Estudantes: piloto", icone: "🧪", quem: "10 a 15 estudantes do público-alvo", min: 10, objetivo: "Validade semântica e usabilidade.", inst: ["semantica", "sus"], criterio: "≥ 80% de compreensão; SUS ≥ 68" },
    { id: "4b", nome: "Estudantes: aplicação", icone: "🏫", quem: "Uma ou mais turmas", min: 10, objetivo: "Engajamento e aprendizagem em situação real, pelas cinco etapas do CEALE.", inst: ["egameflow", "estudantes", "preteste", "posteste"], criterio: "≥ 80% de concordância; ganho no pós-teste" },
    { id: "5", nome: "Versão final", icone: "🏆", quem: "Coordenação do GEPTEC", min: 0, objetivo: "Consolidar, publicar e registrar.", inst: [], criterio: "Produto e relatório arquivados" }
  ];

  const CEALE = [
    { n: 1, nome: "Antevisão", icone: "🔭", cor: "#0d6e8c", oque: "Levantamento dos conhecimentos iniciais e do perfil lúdico dos estudantes (“arte de jogar e aprender”), de forma lúdica.", foco: "Construtos iniciais e lacunas; conteúdos de maior dificuldade; cultura lúdica da turma.", inst: ["perfil", "entrevista", "dificuldades", "preteste", "observacao", "diario"] },
    { n: 2, nome: "Preparação", icone: "📖", cor: "#1f8a3b", oque: "Explanação dos construtos para investir nas lacunas identificadas, com estratégia didática lúdica (por exemplo, paródia).", foco: "Construção de novas réplicas; preparação para o jogo.", inst: ["observacao", "diario"] },
    { n: 3, nome: "Intervenção Lúdica Tecnológica", icone: "🕹️", cor: "#7c3aed", oque: "Vivência do produto após a leitura das regras, observando engajamento, aprendizagem e permanência na Zona do Flow.", foco: "Características lúdicas e educativas; Zona do Flow e ZIF; estratégias de resolução.", inst: ["egameflow", "sus", "observacao"] },
    { n: 4, nome: "Referendo", icone: "✅", cor: "#b45309", oque: "Reaplicação das questões da Antevisão para verificar se as lacunas foram superadas.", foco: "Expectativas de aprendizagem alcançadas; comparação com a Antevisão.", inst: ["posteste", "observacao"] },
    { n: 5, nome: "Reconstrução Conceitual", icone: "🔁", cor: "#be185d", oque: "Reflexão sobre todo o ciclo e sobre o produto (regras, diagramação, engajamento).", foco: "Revisão dos construtos pessoais; sugestões de melhoria do produto.", inst: ["estudantes", "autoavaliacao", "sugestoes", "diario"] }
  ];

  /* elementos do E-GameFlow: função no modelo e eixo de equilíbrio (Protocolo, 7.6) */
  const ELEMENTOS = [
    ["Concentração", "Lúdica"], ["Desafios", "Lúdica"], ["Habilidades do Jogador", "Lúdica"], ["Controle", "Lúdica"], ["Objetivos Claros", "Lúdica"],
    ["Feedback", "Lúdica"], ["Imersão", "Lúdica"], ["Interação Social", "Lúdica"], ["Abordagem Conceitual", "Educativa"], ["Percepção Geral", "Percepção do produto"]
  ];
  const EIXOS = [
    { nome: "Concentração – Imersão", el: ["Concentração", "Imersão"], lud: "Foco sustentado, perda da noção do tempo e prazer de jogar por si só (“círculo mágico”).", edu: "Permanência mais longa e intensa no conteúdo, com elaboração conceitual contínua." },
    { nome: "Desafios – Objetivos Claros", el: ["Desafios", "Objetivos Claros"], lud: "Competição saudável (agon) e sensação de superação progressiva.", edu: "Dificuldade graduada e metas explícitas; o erro vira informação para regular a ação." },
    { nome: "Habilidades do Jogador – Controle", el: ["Habilidades do Jogador", "Controle"], lud: "Agência: decidir quando arriscar, quando passar a vez, que estratégia usar.", edu: "Metacognição e autorregulação; o estudante conduz, como prevê a ATA." },
    { nome: "Feedback – Interação Social – Percepção Geral", el: ["Feedback", "Interação Social", "Percepção Geral"], lud: "Retorno imediato, recompensas, narrativa, som e design.", edu: "Feedback que aponta onde e como melhorar; mediação entre pares e convergência de significados." }
  ];

  const D = {
  juizes: [
    ["J01","D1","Os objetivos de aprendizagem do produto estão claramente definidos."],
    ["J02","D1","Os objetivos são coerentes com a BNCC e com o currículo de Química/Ciências do nível indicado."],
    ["J03","D1","As atividades do produto permitem alcançar os objetivos propostos."],
    ["J04","D2","Os conceitos químicos estão apresentados de forma cientificamente correta."],
    ["J05","D2","A nomenclatura, os símbolos e as unidades seguem as normas da IUPAC e do SI."],
    ["J06","D2","O produto articula os níveis macroscópico, submicroscópico e simbólico quando o conteúdo exige."],
    ["J07","D2","A profundidade do conteúdo é adequada ao público-alvo indicado."],
    ["J08","D2","O produto ajuda a superar concepções alternativas conhecidas sobre o tema."],
    ["J09","D3","A sequência das atividades, fases ou telas é lógica e progressiva."],
    ["J10","D3","O tempo previsto de aplicação é compatível com as aulas da Educação Básica."],
    ["J11","D3","As orientações ao professor bastam para aplicar o produto sem a presença do autor."],
    ["J12","D4","Textos, regras e comandos são claros e adequados ao público-alvo."],
    ["J13","D4","Ilustrações, cores e tipografia são legíveis e ajudam a compreensão."],
    ["J14","D4","O produto tem aparência atrativa para estudantes."],
    ["J15","D5","O produto contextualiza o conteúdo com o cotidiano ou o mundo do trabalho (por exemplo, agroindústria e agropecuária)."],
    ["J16","D5","O produto pode ser reproduzido ou aplicado em outras escolas com recursos acessíveis."],
    ["J17","D5","O produto é inovador em relação aos recursos já existentes para o tema."],
    ["J18","D6","O produto oferece mais de uma forma de representar a informação (texto, imagem, som, manipulação)."],
    ["J19","D6","O produto pode ser adaptado para estudantes com deficiência visual, auditiva, motora ou intelectual."]
  ],
  espec: [
    ["JA1","As regras são completas e não geram ambiguidades durante a partida."],
    ["JA2","O jogo equilibra fatores de sorte e de conhecimento químico."],
    ["JA3","O nível de desafio é adequado e progressivo."],
    ["JA4","O jogo promove interação, cooperação ou competição saudável entre os jogadores."],
    ["JA5","Tabuleiro, cartas e peças são duráveis e de baixo custo de reprodução."],
    ["JA6","O jogo mantém equilíbrio entre a função lúdica e a função educativa."],
    ["JD1","A interface é intuitiva e a navegação dispensa instruções externas."],
    ["JD2","O jogo dá feedback imediato e explicativo sobre acertos e erros."],
    ["JD3","O jogo funciona sem falhas nos celulares e computadores comuns nas escolas, inclusive com internet limitada."],
    ["JD4","Pontuação, fases, desafios e recompensas estimulam o engajamento."],
    ["JD5","A tecnologia digital é parte da aprendizagem do conceito, e não apenas ilustração."],
    ["JD6","O jogo protege os dados pessoais dos usuários, conforme a LGPD."],
    ["JM1","Objetivos, atividades e instrumentos de avaliação estão alinhados."],
    ["JM2","As atividades partem de uma situação-problema ou questão significativa."],
    ["JM3","As atividades favorecem o protagonismo e a participação ativa dos estudantes."],
    ["JM4","A avaliação proposta é formativa e permite acompanhar a aprendizagem."],
    ["JM5","As referências e fontes usadas são confiáveis e atualizadas."],
    ["JK1","O roteiro indica os riscos, os EPI necessários e o descarte correto dos resíduos."],
    ["JK2","O experimento produz resultados reprodutíveis nas condições de uma escola."],
    ["JK3","Os materiais são de baixo custo e fáceis de obter."],
    ["JK4","Os arquivos e as instruções de montagem (impressão 3D, corte a laser, eletrônica) são completos e abertos."],
    ["JK5","O experimento relaciona com clareza o fenômeno observado e o conceito químico."],
    ["JK6","Os componentes resistem ao uso repetido em sala."]
  ],
  prof: [
    ["P01","O produto é adequado ao nível de ensino em que leciono."],
    ["P02","Eu conseguiria aplicar o produto com a infraestrutura da minha escola."],
    ["P03","O tempo de aplicação cabe no planejamento das minhas aulas."],
    ["P04","As orientações ao professor são suficientes para aplicar o produto."],
    ["P05","O conteúdo químico está correto e bem apresentado."],
    ["P06","O produto pode despertar o interesse dos meus estudantes."],
    ["P07","O produto favorece a participação ativa dos estudantes."],
    ["P08","O produto ajuda a superar dificuldades comuns dos estudantes nesse conteúdo."],
    ["P09","O custo de reprodução ou de acesso é viável para minha escola."],
    ["P10","O produto pode ser usado com estudantes com deficiência, com adaptações simples."],
    ["P11","Eu usaria este produto nas minhas aulas."],
    ["P12","Eu recomendaria este produto a outros professores."]
  ],
  sus: [
    ["S01","Eu usaria este jogo com frequência."],
    ["S02","Achei o jogo desnecessariamente complicado."],
    ["S03","Achei o jogo fácil de usar."],
    ["S04","Eu precisaria da ajuda de uma pessoa para conseguir usar o jogo."],
    ["S05","As funções do jogo estão bem integradas."],
    ["S06","Achei o jogo muito inconsistente."],
    ["S07","Imagino que a maioria das pessoas aprenderia a usar este jogo rapidamente."],
    ["S08","Achei o jogo muito trabalhoso de usar."],
    ["S09","Eu me senti confiante ao usar o jogo."],
    ["S10","Precisei aprender muitas coisas antes de conseguir usar o jogo."]
  ],
  est: [
    ["E01","Engajamento","O produto prendeu minha atenção."],
    ["E02","Engajamento","Foi divertido usar este produto."],
    ["E03","Engajamento","Eu gostaria de usar este produto novamente."],
    ["E04","Desafio","As atividades não eram fáceis nem difíceis demais."],
    ["E05","Desafio","Eu me senti capaz de vencer os desafios."],
    ["E06","Interação","Pude trocar ideias com os colegas durante a atividade."],
    ["E07","Interação","A competição ou a cooperação com os colegas me motivou."],
    ["E08","Clareza","Entendi as regras e instruções sem dificuldade."],
    ["E09","Clareza","Os textos e as imagens eram fáceis de entender."],
    ["E10","Aprendizagem percebida","O produto me ajudou a entender o conteúdo de Química."],
    ["E11","Aprendizagem percebida","Consigo explicar o conteúdo melhor do que antes."],
    ["E12","Aprendizagem percebida","Percebi relação entre o conteúdo e situações do meu curso ou do dia a dia."],
    ["E13","Aprendizagem percebida","Aprendi com meus erros durante a atividade."],
    ["E14","Relevância","Prefiro aprender este conteúdo com este produto a aprender só com aula expositiva."],
    ["E15","Relevância","Eu recomendaria este produto aos meus colegas."]
  ],
  egf: [
    ["C1","Concentração","Fiquei atento ao [jogo] por causa dos estímulos dos desafios enquanto jogava.",0,0],
    ["C2","Concentração","Algo interessante no início do jogo capturou rapidamente minha atenção e me manteve concentrado.",0,0],
    ["C3","Concentração","Não me senti sobrecarregado pelos desafios do [jogo].",0,0],
    ["C4","Concentração","O volume de conhecimento a mobilizar era grande, mas adequado às minhas habilidades (cognição, percepção e memória).",0,0],
    ["D1","Desafios","Senti-me capaz de concluir os desafios propostos.",0,0],
    ["D2","Desafios","Enquanto jogava, percebi diferentes níveis de desafio.",0,0],
    ["D3","Desafios","Os novos desafios foram apresentados em um ritmo adequado para o aprendizado.",0,0],
    ["D4","Desafios","Consegui manter um bom índice de acertos em cada rodada.",0,0],
    ["H1","Habilidades do Jogador","Foi fácil entender o [jogo] e começar a jogar, sem precisar de material auxiliar.",0,0],
    ["H2","Habilidades do Jogador","Aprender o [jogo] não foi chato ou monótono, mas divertido.",0,0],
    ["H3","Habilidades do Jogador","Havia instruções iniciais no próprio jogo.",0,0],
    ["H4","Habilidades do Jogador","Meu conhecimento sobre o tema aumentou à medida que avancei no jogo.",0,0],
    ["H5","Habilidades do Jogador","Fui recompensado pelo meu esforço e pelo conhecimento obtido enquanto jogava.",0,0],
    ["H6","Habilidades do Jogador","Não tive dificuldade para aprender a jogar, pois as telas e os desafios eram fáceis de entender.",1,0],
    ["Co1","Controle","Sempre tive controle sobre minhas interações no jogo.",0,0],
    ["Co2","Controle","Senti-me no controle ao usar telas, botões, menus e demais elementos de interação.",1,0],
    ["Co3","Controle","Consegui iniciar, pausar, rever os desafios e sair do jogo sem transtornos.",1,0],
    ["Co4","Controle","Percebi que minhas atitudes e meu controle emocional influenciam o que acontece no jogo.",0,0],
    ["O1","Objetivos Claros","Percebi o objetivo principal do jogo logo no início.",0,0],
    ["O2","Objetivos Claros","Percebi objetivos intermediários apresentados ao longo dos desafios.",0,0],
    ["F1","Feedback","Tive informações sobre o meu progresso enquanto jogava.",0,0],
    ["F2","Feedback","Tive respostas imediatas sobre as minhas ações.",0,0],
    ["F3","Feedback","Meu status e minha pontuação estavam sempre visíveis.",0,0],
    ["I1","Imersão","Fiquei envolvido no jogo.",0,0],
    ["I2","Imersão","Perdi a noção do tempo enquanto jogava.",0,0],
    ["IS1","Interação Social","Houve interação entre mim e o personagem do jogo.",0,0],
    ["IS2","Interação Social","Houve interação entre mim e a narrativa do jogo.",0,0],
    ["IS3","Interação Social","Houve interação entre mim e as interfaces do jogo.",1,0],
    ["IS4","Interação Social","Houve interação entre mim e a sonoplastia do jogo.",1,0],
    ["IS5","Interação Social","Troquei ideias e estratégias com os colegas durante o jogo.",0,0],
    ["AC1","Abordagem Conceitual","Consegui [expectativa de aprendizagem 1]. Ex.: calcular o NOx em substâncias simples.",0,0],
    ["AC2","Abordagem Conceitual","Consegui [expectativa de aprendizagem 2]. Ex.: calcular o NOx em substâncias compostas binárias.",0,0],
    ["AC3","Abordagem Conceitual","Consegui [expectativa de aprendizagem 3]. Ex.: calcular o NOx em substâncias compostas ternárias.",0,0],
    ["MN1","Percepção Geral – Mecânica/Narrativa","Eu jogaria o [jogo] voluntariamente, mesmo que não fosse indicado pela escola.",0,0],
    ["MN2","Percepção Geral – Mecânica/Narrativa","As regras do jogo estão claras.",0,0],
    ["MN3","Percepção Geral – Mecânica/Narrativa","Os objetivos do jogo estão claros.",0,0],
    ["MN4","Percepção Geral – Mecânica/Narrativa","Eu me diverti jogando o [jogo].",0,0],
    ["MN5","Percepção Geral – Mecânica/Narrativa","Houve momentos conflitantes e tensos no jogo.",0,0],
    ["MN6","Percepção Geral – Mecânica/Narrativa","Há uma condição de vitória: é possível chegar ao final e ganhar.",0,0],
    ["MN7","Percepção Geral – Mecânica/Narrativa","Achei o jogo interativo.",0,0],
    ["MN8","Percepção Geral – Mecânica/Narrativa","Em alguns momentos, alguma informação do jogo poderia ser abordada de outra forma ou com outros recursos.",0,1],
    ["MN9","Percepção Geral – Mecânica/Narrativa","O jogo é facilmente acessado pela rede ou pela internet.",1,0],
    ["MN10","Percepção Geral – Mecânica/Narrativa","Encontrei algum erro no jogo.",0,1],
    ["MN11","Percepção Geral – Mecânica/Narrativa","Li e entendi a história do jogo.",0,0],
    ["MN12","Percepção Geral – Mecânica/Narrativa","Os elementos narrativos fariam falta na jogabilidade.",0,0],
    ["DE1","Percepção Geral – Design/Estética","Os elementos estéticos tornam o jogo mais divertido.",0,0],
    ["SM1","Percepção Geral – Sonoplastia/Música","Os elementos multimídia (áudio, vídeo, imagens e figuras) foram suficientes para a apresentação do jogo.",0,0]
  ],
  tese: [
    ["C1","Fiquei atento ao [jogo] em função dos estímulos que foram fornecidos pelos desafios (passatempos) enquanto jogava."],
    ["C2","Houve algo interessante no início do jogo, pois a minha atenção foi capturada rapidamente me mantendo concentrado no [jogo] enquanto jogava."],
    ["C3","Não me senti sobrecarregado pelos desafios do [jogo]."],
    ["C4","Percebi que o volume de conhecimento a ser observado era grande, mas adequado às minhas habilidades (cognição, percepção e memória)."],
    ["D1","Senti-me capaz para concluir os desafios (passatempos) que foram propostos."],
    ["D2","Enquanto eu jogava, percebi diferentes níveis de desafios no [jogo]."],
    ["D3","Senti que os novos desafios são apresentados em um ritmo adequado para o aprendizado."],
    ["D4","Manter um bom índice de acertos durante cada rodada do [jogo]."],
    ["H1","Foi fácil entender o [jogo] e começar a jogar. Não precisei ler as instruções ou qualquer material auxiliar."],
    ["H2","Para mim, aprender o [jogo] não foi chato ou monótono, mas sim divertido."],
    ["H3","Verifiquei que existiam as instruções iniciais no próprio ambiente do [jogo]."],
    ["H4","Percebi que o meu conhecimento (habilidades) sobre a temática do jogo aumentava a partir do meu progresso ao longo do [jogo]."],
    ["H5","Fui recompensado pelo meu esforço e pelo conhecimento obtido enquanto jogava."],
    ["H6","Não encontrei dificuldades em aprender a jogar o [jogo], pois a interação com as telas e a compressão dos desafios são de fácil entendimento."],
    ["Co1","Sempre tive controle sobre as minhas interações no [jogo]."],
    ["Co2","Senti-me no controle na manipulação (ou utilização) das telas, botões, menus e demais elementos de interação de forma apropriada."],
    ["Co3","Tive controle sobre o andamento do [jogo], de modo que consegui iniciar, parar, rever os desafios, e sair do jogo de forma apropriada, sem causar nenhum transtorno enquanto jogava."],
    ["Co4","Vi que os controles emocionais e atitudinais sobre o [jogo] e minhas ações são importantes e que refletem (pode modificar) no mundo jogo."],
    ["O1","Percebi o objetivo principal do [jogo] logo no início do jogo."],
    ["O2","Ao longo do [jogo] percebi que haviam alguns objetivos intermediários que foram apresentados (ou propostos) no decorrer dos desafios."],
    ["F1","Tive informações sobre o meu progresso no [jogo] enquanto jogava."],
    ["F2","Tive respostas imediatas sobre as minhas ações no [jogo] enquanto jogava."],
    ["F3","O meu status no [jogo] e pontuação estavam sempre visíveis."],
    ["I1","Fiquei envolvido no [jogo]."],
    ["I2","Perdi a noção de tempo enquanto jogava."],
    ["IS1","O [jogo] apresentou interação entre você e o personagem do jogo."],
    ["IS2","O [jogo] apresentou interação entre você e a narrativa do jogo."],
    ["IS3","O [jogo] apresentou interação entre você e as interfaces do jogo."],
    ["IS4","O [jogo] apresentou interação entre você e a sonoplastia do jogo."],
    ["AC1","Consegui calcular o NOX das substâncias simples?"],
    ["AC2","Consegui calcular o NOX das substâncias compostas binária?"],
    ["AC3","Consegui calcular o NOX das substâncias compostas ternária?"],
    ["MN1","Eu jogaria voluntariamente o jogo [jogo], mesmo que ele não fosse indicado na escola ou em alguma atividade vinculada ao Ensino."],
    ["MN2","As regras do jogo estão claras."],
    ["MN3","Os objetivos do jogo estão claros."],
    ["MN4","Eu me diverti jogando o [jogo]"],
    ["MN5","Houve momentos conflitantes e tensos no jogo."],
    ["MN6","Percebi que há uma condição de vitória no jogo, ou seja, que é possível chegar até o final e ganhar."],
    ["MN7","Achei o jogo interativo."],
    ["MN8","Em alguns momentos achei que alguma informação presente no jogo poderia ser abordada de outra forma ou com outros recursos."],
    ["MN9","O jogo é facilmente acessado via rede ou pela Internet."],
    ["MN10","Você encontrou algum erro no jogo?"],
    ["MN11","Eu li e entendi a história do [jogo]."],
    ["MN12","Os elementos narrativos da história do jogo fariam falta na jogabilidade do jogo [jogo]."],
    ["DE1","Os elementos estéticos do jogo fazem com que ele fique mais divertido."],
    ["SM1","Os elementos multimídias (áudio, vídeo, imagens e figuras) foram suficientes para a apresentação do jogo [jogo]."]
  ],
  refs: [
    "ALEXANDRE, N. M. C.; COLUCI, M. Z. O. Validade de conteúdo nos processos de construção e adaptação de instrumentos de medidas. Ciência & Saúde Coletiva, v. 16, n. 7, p. 3061-3068, 2011.",
    "AYRE, C.; SCALLY, A. J. Critical values for Lawshe's content validity ratio: revisiting the original methods of calculation. Measurement and Evaluation in Counseling and Development, v. 47, n. 1, p. 79-86, 2014.",
    "BANGOR, A.; KORTUM, P.; MILLER, J. Determining what individual SUS scores mean: adding an adjective rating scale. Journal of Usability Studies, v. 4, n. 3, p. 114-123, 2009.",
    "BARDIN, L. Análise de conteúdo. São Paulo: Edições 70, 2016.",
    "BRASIL. Conselho Nacional de Saúde. Resolução nº 466, de 12 de dezembro de 2012. Brasília, 2012.",
    "BRASIL. Conselho Nacional de Saúde. Resolução nº 510, de 7 de abril de 2016. Brasília, 2016.",
    "BRASIL. Lei nº 9.609, de 19 de fevereiro de 1998. Dispõe sobre a proteção da propriedade intelectual de programa de computador. Brasília, 1998.",
    "BRASIL. Lei nº 13.709, de 14 de agosto de 2018. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, 2018.",
    "BROOKE, J. SUS: a \"quick and dirty\" usability scale. In: JORDAN, P. W. et al. (ed.). Usability evaluation in industry. London: Taylor & Francis, 1996. p. 189-194.",
    "CAPES. Documento de Área: Área 46 – Ensino. Brasília: CAPES, 2019.",
    "CAST. Universal Design for Learning Guidelines version 2.2. Wakefield, MA: CAST, 2018.",
    "CRONBACH, L. J. Coefficient alpha and the internal structure of tests. Psychometrika, v. 16, n. 3, p. 297-334, 1951.",
    "CSIKSZENTMIHALYI, M. Flow: the psychology of optimal experience. New York: Harper Perennial Modern Classics, 2008.",
    "CUNHA, M. B. Jogos no ensino de química: considerações teóricas para sua utilização em sala de aula. Química Nova na Escola, v. 34, n. 2, p. 92-98, 2012.",
    "FEHRING, R. J. Methods to validate nursing diagnoses. Heart & Lung, v. 16, n. 6, p. 625-629, 1987.",
    "HAKE, R. R. Interactive-engagement versus traditional methods: a six-thousand-student survey of mechanics test data for introductory physics courses. American Journal of Physics, v. 66, n. 1, p. 64-74, 1998.",
    "JEGERS, K. Pervasive game flow: understanding player enjoyment in pervasive gaming. Computers in Entertainment, v. 5, n. 1, p. 9, 2007.",
    "KAPLÚN, G. Material educativo: a experiência do aprendizado. Comunicação & Educação, n. 27, p. 46-60, 2003.",
    "KELLY, G. A. The psychology of personal constructs: a theory of personality. New York: Norton, 1955. v. 1.",
    "KISHIMOTO, T. M. (org.). Jogo, brinquedo, brincadeira e a educação. 14. ed. São Paulo: Cortez, 2011.",
    "LAWSHE, C. H. A quantitative approach to content validity. Personnel Psychology, v. 28, n. 4, p. 563-575, 1975.",
    "LEITE, B. S. Aprendizagem tecnológica ativa. Revista Internacional de Educação Superior, v. 4, n. 3, p. 580-609, 2018.",
    "LYNN, M. R. Determination and quantification of content validity. Nursing Research, v. 35, n. 6, p. 382-385, 1986.",
    "NASCIMENTO, A. M. S. A utilização do jogo digital Roletas do NOx para aprendizagem de conceitos de número de oxidação na perspectiva da Aprendizagem Tecnológica Ativa. 2026. 322 f. Tese (Doutorado em Ensino das Ciências) – Universidade Federal Rural de Pernambuco, Recife, 2026.",
    "NASCIMENTO, A. M. S.; LEITE, B. S. Ciclo de Experiência de Atividade Lúdica e Educativa (CEALE). Caderno Pedagógico, v. 22, n. 4, e13851, 2025.",
    "PASQUALI, L. Instrumentação psicológica: fundamentos e práticas. Porto Alegre: Artmed, 2010.",
    "PETRI, G.; GRESSE VON WANGENHEIM, C.; BORGATTO, A. F. MEEGA+: um modelo para a avaliação de jogos educacionais para o ensino de computação. Revista Brasileira de Informática na Educação, v. 27, n. 3, p. 52-81, 2019.",
    "POLIT, D. F.; BECK, C. T. The content validity index: are you sure you know what's being reported? Critique and recommendations. Research in Nursing & Health, v. 29, n. 5, p. 489-497, 2006.",
    "POLIT, D. F.; BECK, C. T.; OWEN, S. V. Is the CVI an acceptable indicator of content validity? Appraisal and recommendations. Research in Nursing & Health, v. 30, n. 4, p. 459-467, 2007.",
    "RIZZATTI, I. M. et al. Os produtos e processos educacionais dos programas de pós-graduação profissionais: proposições de um grupo de colaboradores. ACTIO: Docência em Ciências, v. 5, n. 2, p. 1-17, 2020.",
    "SOARES, M. H. F. B. Jogos e atividades lúdicas para o ensino de química. Goiânia: Kelps, 2013.",
    "SWEETSER, P.; WYETH, P. GameFlow: a model for evaluating player enjoyment in games. Computers in Entertainment, v. 3, n. 3, p. 3, 2005.",
    "TULLIS, T. S.; STETSON, J. N. A comparison of questionnaires for assessing website usability. In: USABILITY PROFESSIONALS ASSOCIATION CONFERENCE, 2004, Minneapolis. Proceedings [...]. Minneapolis: UPA, 2004."
  ]
  };

  /* ---------- atalhos de itens ---------- */
  const txt = (c, t, x) => ({ c, tipo: "texto", t, ...x });
  const op = (c, t, ops, x) => ({ c, tipo: "opcao", t, ops, ...x });
  const mu = (c, t, ops, x) => ({ c, tipo: "multi", t, ops, ...x });
  const lk = (c, t, dim, x) => ({ c, tipo: "likert", t, dim, ...x });

  const PERFIL_JOGADOR = [
    op("pf_nivel", "Nível de ensino", ["Ensino Fundamental – anos finais", "Ensino Médio e/ou Técnico", "Educação de Jovens e Adultos (EJA)", "Graduação ou pós-graduação", "Profissional em geral"], { bloco: "Perfil" }),
    op("pf_rede", "Instituição", ["Pública", "Privada"], { bloco: "Perfil" }),
    op("pf_idade", "Faixa etária", ["De 12 a 15 anos", "De 16 a 18 anos", "De 19 a 25 anos", "De 26 a 40 anos", "Maior que 40 anos"], { bloco: "Perfil" }),
    op("pf_uso", "Com que frequência você usa dispositivos móveis para jogos digitais?", ["Diariamente", "Semanalmente", "Quinzenalmente", "Raramente", "Nunca"], { bloco: "Perfil" }),
    op("pf_tempo", "Quanto tempo você joga por dia?", ["Menos de 1 hora", "De 1 a 3 horas", "De 4 a 5 horas", "De 6 a 8 horas", "Mais de 8 horas", "Prefiro não responder"], { bloco: "Perfil" })
  ];

  const egf = (lista, p) => {
    const ana = p.categoria === "A", exp = (p.ficha && p.ficha.expectativas) || [];
    const ini = PERFIL_JOGADOR.slice(), porEl = {};
    const itens = lista.filter(i => !(ana && i[3])).flatMap(([c, el, t, , inv]) => {
      const e = el.split(" – ")[0], sub = el.split(" – ")[1];
      let x = t;
      if (e === "Abordagem Conceitual") {
        if (exp.length) return porEl[e] ? [] : (porEl[e] = 1, exp.map((y, k) => lk("AC" + (k + 1), "Consegui " + y.replace(/^consegui\s+/i, "").replace(/\.$/, "") + ".", e, { bloco: e })));
        x = t.replace(/ Ex\.:.*$/, "");
      }
      return [lk(c, x, e, { bloco: sub ? e + " – " + sub : e, ...(inv ? { inv: true } : {}) })];
    });
    const com = []; let ult = "";
    itens.forEach((i, k) => {   // palavra opcional ao fim de cada elemento (parte qualitativa)
      com.push(i); ult = i.dim;
      if (!itens[k + 1] || itens[k + 1].dim !== ult) com.push(txt("pal_" + ELEMENTOS.findIndex(e => e[0] === ult), `Escreva uma palavra ou expressão que traduza o que você sentiu em “${ult}” (opcional).`, { bloco: i.bloco, dim: ult, ajuda: "curta" }));
    });
    const fim = [txt("SUG1", "O que você modificaria no jogo?", { bloco: "Sugestões" }), txt("SUG2", "O que você acrescentaria ao jogo?", { bloco: "Sugestões" }), txt("SUG3", "O que você excluiria do jogo?", { bloco: "Sugestões" }),
      txt("SUG4", "Conte um pouco da sua experiência com o jogo.", { bloco: "Sugestões" })];
    if (!ana) fim.push({ c: "PRINT", tipo: "foto", t: "Envie a captura da tela de estatísticas do fim da partida (opcional).", ajuda: "Confira se a imagem não mostra seu nome.", bloco: "Sugestões" });
    return [...ini, ...com, ...fim];
  };
  const tipos = p => [...new Set([p.categoria, ...((p.ficha && p.ficha.hibrido) || [])])].filter(c => CATEGORIAS[c]);

  /* id → instrumento. itens(produto) devolve a lista pronta para aquele produto. */
  const INSTRUMENTOS = {
    pretesteInterno: { n: 2, nome: "Pré-teste interno", sec: "6.2", versao: FONTE, etapa: "1", publico: "membro", minutos: 30, intro: "Use o produto como se fosse estudante e, em seguida, responda por escrito.",
      itens: () => [op("I1", "Há algum erro conceitual, de nomenclatura ou de unidade?", ["Não", "Sim"], { dim: "D2" }), txt("I1t", "Onde está o erro conceitual?", { dim: "D2", se: { c: "I1", v: 1 } }),
        op("I2", "Alguma regra, comando ou instrução ficou ambígua?", ["Não", "Sim"], { dim: "D4" }), txt("I2t", "Qual regra, comando ou instrução?", { dim: "D4", se: { c: "I2", v: 1 } }),
        op("I3", "O tempo previsto foi suficiente?", ["Sim", "Não"], { dim: "D3" }), op("I4", "Houve falha técnica, peça faltante ou risco de segurança?", ["Não", "Sim"], { dim: "D7" }), txt("I4t", "Descreva a falha, a peça ou o risco.", { dim: "D7", se: { c: "I4", v: 1 } }),
        op("I5", "Os itens dos questionários (Seções 6.3 a 6.7) estão claros para este produto?", ["Sim", "Não"], { dim: "D4" }), txt("I5t", "Quais itens não estão claros?", { dim: "D4", se: { c: "I5", v: 1 } }),
        op("I6", "Você encontrou alguma barreira de acessibilidade?", ["Não", "Sim"], { dim: "D6", ajuda: "Pergunta acrescentada pelo portal: teclado, leitor de tela, contraste, legendas, tamanho dos botões." }), txt("I6t", "Descreva a barreira.", { dim: "D6", se: { c: "I6", v: 1 } })] },
    juizes: { n: 3, nome: "Avaliação dos juízes especialistas", sec: "6.3", versao: FONTE, etapa: "2", publico: "juiz", minutos: 40, intro: "Para cada item, marque a relevância (1 a 4) e a essencialidade, e escreva sugestões. A sugestão é obrigatória quando a nota for 1 ou 2.",
      itens: p => [op("JP1", "Maior titulação", ["Doutorado em Ensino de Ciências/Química, Educação ou Química", "Mestrado nas mesmas áreas", "Outra titulação ou área"], { bloco: "Parte A – Caracterização" }),
        mu("JP2", "Marque o que se aplica a você", ["Tese ou dissertação sobre jogos, recursos didáticos, TDIC ou experimentação", "Artigo publicado nos últimos 5 anos sobre o tipo de produto avaliado", "Docência de Química ou Ciências por 3 anos ou mais", "Participação em grupo de pesquisa cadastrado no CNPq na área", "Experiência prévia como avaliador de produtos educacionais ou de instrumentos"], { bloco: "Parte A – Caracterização" }),
        op("JP3", "Perfil principal neste painel", ["Conteúdo químico/científico", "Ensino (jogos, metodologias ativas ou tecnologias)", "Técnico (computação, design ou fabricação digital)", "Educação Especial"], { bloco: "Parte A – Caracterização" }),
        ...D.juizes.map(([c, d, t]) => ({ c, tipo: "relevancia", t, dim: d, bloco: d + " – " + DIMENSOES[d].nome })),
        ...tipos(p).flatMap(k => D.espec.filter(i => i[0].startsWith(CATEGORIAS[k].esp)).map(([c, t]) => ({ c, tipo: "relevancia", t, dim: CATEGORIAS[k].d7, bloco: CATEGORIAS[k].d7 + " – " + DIMENSOES[CATEGORIAS[k].d7].nome }))),
        txt("JC1", "Quais são os pontos fortes do produto?", { bloco: "Parte C – Questões abertas" }), txt("JC2", "Que conteúdo, regra ou elemento deveria ser incluído, retirado ou modificado?", { bloco: "Parte C – Questões abertas" }), txt("JC3", "Outras observações.", { bloco: "Parte C – Questões abertas" })] },
    professores: { n: 4, nome: "Avaliação dos professores", sec: "6.4", versao: FONTE, etapa: "3", publico: "professor", minutos: 20, intro: "Conheça o produto (manual, vídeo demonstrativo ou uso direto) e responda de 1 (discordo totalmente) a 5 (concordo totalmente).",
      itens: () => [op("pp_rede", "Rede em que você leciona", ["Federal", "Estadual", "Municipal", "Privada"], { bloco: "Perfil" }), op("pp_tempo", "Tempo de docência em Ciências ou Química", ["Menos de 1 ano", "De 1 a 3 anos", "De 4 a 10 anos", "Mais de 10 anos"], { bloco: "Perfil" }),
        ...D.prof.map(([c, t], i) => lk(c, t, ["D3", "D5", "D3", "D3", "D2", "D4", "D7", "D2", "D5", "D6", "D5", "D5"][i], { bloco: "Avaliação do produto" })),
        txt("PA1", "Pontos fortes do produto", { bloco: "Questões abertas" }), txt("PA2", "Limitações para a realidade da sua escola", { bloco: "Questões abertas" }), txt("PA3", "Adaptações que você faria", { bloco: "Questões abertas" })] },
    semantica: { n: 5, nome: "Validação semântica", sec: "6.5", versao: FONTE, etapa: "4a", publico: "estudante", minutos: 30, intro: "Leia cada frase do produto e conte, com as suas palavras, o que você entendeu. Não existe resposta certa ou errada.",
      nota: "Cadastre cada regra, comando, carta ou texto do produto como um item. O pesquisador marca depois se a explicação corresponde ao sentido pretendido.",
      itens: () => [txt("V1", "O que você entendeu desta frase/regra? Como diria com as suas palavras? “[cole aqui a 1ª regra ou comando do produto]”", { dim: "D4" }), op("V1c", "Sobre a frase anterior:", ["Entendi tudo", "Entendi em parte", "Não entendi"], { dim: "D4" }), txt("V1p", "Alguma palavra está difícil ou estranha?", { dim: "D4", ajuda: "curta" })] },
    sus: { n: 6, nome: "System Usability Scale (SUS)", sec: "6.6", versao: FONTE, etapa: "4a", publico: "estudante", minutos: 5, cats: ["A", "B", "D"], intro: "Responda de 1 (discordo totalmente) a 5 (concordo totalmente), pensando em como foi usar o produto.",
      itens: p => { const k = CATEGORIAS[p.categoria].termo; return D.sus.map(([c, t]) => lk(c, t.replace(/jogo/g, k), "SUS")); } },
    estudantes: { n: 7, nome: "Questionário dos estudantes", sec: "6.7", versao: FONTE, etapa: "4b", publico: "estudante", minutos: 10, intro: "Responda logo após usar o produto, de 1 (discordo totalmente) a 5 (concordo totalmente).",
      itens: p => { const k = { A: "jogo", B: "jogo", C: "material", D: "experimento" }[p.categoria] || "produto"; return [...D.est.map(([c, d, t]) => lk(c, t.replace(/produto/g, k), d, { bloco: d })), txt("EA1", "O que você mais gostou?", { bloco: "Questões abertas" }), txt("EA2", "O que você mudaria?", { bloco: "Questões abertas" })]; } },
    egameflow: { n: 8, nome: "E-GameFlow", sec: "6.8", versao: FONTE, etapa: "4b", publico: "estudante", minutos: 15, cats: ["A", "B"], intro: "Responda logo após jogar. 1 = discordo totalmente; 2 = discordo; 3 = talvez; 4 = concordo parcialmente; 5 = concordo totalmente.",
      nota: "Preencha as expectativas de aprendizagem na ficha técnica: elas viram os itens de Abordagem Conceitual. Por ser instrumento autoral, passa pelos juízes na Etapa 2 sempre que for adaptado a um novo jogo.",
      itens: p => egf(D.egf, p) },
    egameflow_tese: { n: 8, nome: "E-GameFlow (redação da tese)", sec: "Apêndice I", versao: TESE, etapa: "4b", publico: "estudante", minutos: 15, cats: ["A", "B"], intro: "Responda logo após jogar. 1 = discordo totalmente; 2 = discordo; 3 = talvez; 4 = concordo parcialmente; 5 = concordo totalmente.",
      nota: "Redação original do Apêndice I, com o nome do jogo no lugar de “Roletas do NOx” e o Controle com os códigos Co1 a Co4. As leituras inversas (MN8 e MN10) seguem o protocolo.",
      itens: p => egf(D.tese.map(([c, t]) => { const r = D.egf.find(x => x[0] === c) || []; return [c, r[1], /^AC/.test(c) ? r[2] : t, r[3], r[4]]; }), p) },
    perfil: { n: 9, nome: "Perfil lúdico e tecnológico", sec: "Apêndice A", versao: TESE, etapa: "4b", publico: "estudante", minutos: 10, intro: "Queremos conhecer sua relação com jogos e tecnologias. Não existe resposta certa ou errada.",
      itens: () => [op("Q4", "Você traz celular para a escola, em dia de aula?", ["Não, pois não tenho celular", "Não, mas tenho celular", "Sim"]), op("Q5", "Como você acessa a internet na escola?", ["Internet do meu chip", "Internet da escola", "Não acesso"]),
        mu("Q6", "Quais aparelhos eletrônicos você possui em casa?", ["Computador/notebook", "Tablet", "Celular", "Outros", "Nenhum"]), op("Q7", "Em qual aparelho você mais acessa a internet?", ["Computador/notebook", "Tablet", "Celular", "Outros", "Nenhum"]),
        op("Q8", "Você possui internet em casa?", ["Sim", "Não"]), op("Q9", "No celular, você tem internet móvel?", ["Sim", "Não"]), op("Q10", "No celular ou no computador, você joga algum jogo digital?", ["Sim", "Não"]), txt("Q10t", "Qual(is) jogo(s)?", { ajuda: "curta", se: { c: "Q10", v: 0 } }),
        mu("Q11", "Que tipo (gênero) de jogo digital você mais gosta?", ["Ação", "Aventura", "Estratégia", "Atirador (shooter)", "Esporte", "Simulação de veículos", "Quebra-cabeça (puzzle)", "Festa", "Música/ritmo", "Simulação de vida", "Outros"]),
        op("Q12", "Quanto tempo você usa o celular por dia?", ["2 horas", "4 horas", "6 horas", "8 horas", "Acima de 12 horas"]), op("Q13", "Com que frequência você joga jogos digitais?", ["1x por semana", "3x por semana", "5x por semana", "Todos os dias"]),
        mu("Q14", "Que recursos didáticos são usados nas aulas de Química?", ["Jogo digital", "Software", "Experimentos", "Resolução de problemas", "Aula de campo", "Paródia", "Jogo analógico", "Maker", "Nenhum desses", "Outros"])] },
    entrevista: { n: 10, nome: "Entrevista semiestruturada", sec: "Apêndice A", versao: TESE, etapa: "4b", publico: "estudante", minutos: 20, intro: "Roteiro para conversa com o estudante. O pesquisador pode registrar as respostas.",
      itens: () => [txt("Q1", "Você já teve alguma experiência com jogo digital nas aulas de Química? Se sim, com que frequência e quais foram os conteúdos vivenciados?"), txt("Q2", "Se a resposta anterior for sim, você acha que as contribuições de jogo digital auxiliam a superar as dificuldades de compreensão do conteúdo? Justifique."),
        txt("Q3", "Em alguma disciplina houve a utilização de jogo digital nas aulas? Se sim, com que frequência e quais foram os conteúdos vivenciados?"), txt("Q15", "Defina com algumas palavras o que é um jogo analógico educativo."), txt("Q16", "Defina com algumas palavras o que é um jogo digital educativo.")] },
    dificuldades: { n: 9, nome: "Dificuldades nos conteúdos (Antevisão)", sec: "Apêndice B", versao: TESE, etapa: "4b", publico: "estudante", minutos: 10, intro: "Marque o seu nível de compreensão em cada conteúdo: fácil, médio, difícil ou não se aplica (NA).",
      nota: "A lista da tese é de Físico-Química. Troque as linhas pelos conteúdos do seu produto e registre a adaptação.",
      itens: () => [{ c: "CONT", tipo: "matriz", t: "Nível de compreensão nos conteúdos de Físico-Química", ops: ["Fácil", "Médio", "Difícil", "NA"], linhas: ["Soluções e suas unidades de concentração", "Diluição e mistura de soluções", "Reações químicas em soluções", "Propriedades coligativas", "Introdução à termoquímica", "Lei de Hess / Energia de ligação", "Cinética Química", "Equilíbrio químico", "Deslocamento de equilíbrio químico", "Equilíbrios iônicos", "Soluções-tampão", "Produto de solubilidade", "Número de oxidação (NOX)", "Reações de oxirredução", "Espontaneidade de reações de oxirredução", "Pilhas", "Eletrólise", "Radioatividade", "Gases"] }, txt("CONTo", "Outros conteúdos difíceis", { ajuda: "curta" })] },
    preteste: { n: 11, nome: "Pré-teste de conhecimentos", sec: "6.7", versao: FONTE, etapa: "4b", publico: "estudante", minutos: 20, intro: "Responda sozinho(a), sem consulta. Este teste não vale nota.", teste: true,
      nota: "Escreva de 8 a 12 questões sobre o conteúdo do produto. O teste também passa pelos juízes na Etapa 2. Para o pós-teste, o portal copia as mesmas questões.",
      itens: () => [{ c: "T1", tipo: "questao", t: "[Enunciado da questão 1]", ops: ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"], correta: 0 }] },
    posteste: { n: 11, nome: "Pós-teste de conhecimentos", sec: "6.7", versao: FONTE, etapa: "4b", publico: "estudante", minutos: 20, intro: "Responda sozinho(a), sem consulta. Este teste não vale nota. Use o mesmo código pessoal do pré-teste.", teste: true, copia: "preteste",
      itens: () => [{ c: "T1", tipo: "questao", t: "[Enunciado da questão 1]", ops: ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"], correta: 0 }] },
    observacao: { n: 12, nome: "Protocolo de observação", sec: "3.1", versao: MODELO, etapa: "4b", publico: "pesquisador", minutos: 40, intro: "Registro do pesquisador durante a aplicação. Não escreva nomes de estudantes.",
      nota: "O protocolo e a tese citam este instrumento, mas o roteiro não está nos documentos recebidos. Este é um modelo inicial para o pesquisador revisar antes do uso.",
      itens: () => [op("OB1", "Etapa do CEALE observada", CEALE.map(e => e.nome)), lk("OB2", "Os estudantes permaneceram concentrados na atividade.", "Concentração"), lk("OB3", "Os estudantes persistiram diante dos desafios.", "Desafios"), lk("OB4", "Houve troca de ideias e cooperação entre os colegas.", "Interação Social"), lk("OB5", "Os estudantes usaram conceitos científicos ao justificar suas escolhas.", "Abordagem Conceitual"),
        txt("OB6", "Estratégias de resolução observadas"), txt("OB7", "Falas e reações que indicam frustração, tédio ou entusiasmo"), txt("OB8", "Momentos em que a mediação docente foi necessária")] },
    diario: { n: 13, nome: "Diário de bordo", sec: "3.1", versao: MODELO, etapa: "4b", publico: "pesquisador", minutos: 15, intro: "Registro do dia da aplicação. Não escreva nomes de estudantes.", nota: "Modelo inicial: revise antes do uso (o roteiro não consta dos documentos recebidos).",
      itens: () => [op("DB1", "Etapa do CEALE", CEALE.map(e => e.nome)), txt("DB2", "O que foi feito hoje"), txt("DB3", "O que funcionou bem"), txt("DB4", "Dificuldades e imprevistos"), txt("DB5", "Decisões e próximos passos")] },
    autoavaliacao: { n: 14, nome: "Autoavaliação", sec: "3.1", versao: MODELO, etapa: "4b", publico: "estudante", minutos: 8, intro: "Pense em como foi a sua aprendizagem. Não vale nota.", nota: "Modelo inicial, na linha da autoavaliação que os jogos do GEPTEC já usam. Revise antes do uso.",
      itens: () => [lk("AU1", "Participei das atividades do começo ao fim.", "Autoavaliação"), lk("AU2", "Consegui explicar as minhas respostas.", "Autoavaliação"), lk("AU3", "Aprendi com os meus erros.", "Autoavaliação"), lk("AU4", "Ajudei e fui ajudado(a) pelos colegas.", "Autoavaliação"), txt("AU5", "O que foi mais difícil para você?"), txt("AU6", "O que mudou no que você pensava sobre o conteúdo?")] },
    sugestoes: { n: 15, nome: "Registro de sugestões", sec: "6.8 C", versao: FONTE, etapa: "4b", publico: "estudante", minutos: 5, intro: "Sua opinião ajuda a melhorar o produto.",
      itens: () => [txt("SG1", "O que você modificaria?"), txt("SG2", "O que você acrescentaria?"), txt("SG3", "O que você excluiria?")] },
    acessibilidade: { n: 16, nome: "Checklist de acessibilidade (WCAG 2.2 e DUA)", sec: "WCAG 2.2 AA", versao: MODELO, etapa: "2", publico: "juiz", minutos: 40, intro: "Use o produto com teclado, leitor de tela, zoom de 200% e celular. Para cada critério, marque o que encontrou. Não é preciso ter deficiência para responder: o checklist é técnico.",
      nota: "Checklist de conformidade montado pelo portal a partir das WCAG 2.2, nível AA (W3C, 2023), e do Desenho Universal para a Aprendizagem (CAST, 2018). Não é escala validada e não entra no IVC: serve à auditoria técnica de acessibilidade, por exemplo com o NAPNE ou com especialistas em acessibilidade.",
      itens: () => {
        const ops = ["Atende", "Atende em parte", "Não atende", "Não se aplica"], m = (c, t, linhas) => ({ c, tipo: "matriz", t, ops, linhas, dim: "D6", bloco: t });
        return [
          m("WP", "Perceptível", ["1.1.1 Imagens, ícones e gráficos têm descrição em texto", "1.3.1 Títulos, listas, tabelas e campos estão marcados como tal", "1.4.1 A cor não é a única forma de passar uma informação", "1.4.3 O texto tem contraste de pelo menos 4,5:1", "1.4.4 O texto pode ser ampliado a 200% sem perder conteúdo", "1.4.10 Não há rolagem lateral numa tela de 320 px", "1.4.11 Ícones, bordas e controles têm contraste de pelo menos 3:1"]),
          m("WO", "Operável", ["2.1.1 Tudo funciona só com o teclado", "2.2.1 Há tempo ajustável, tempo extra ou atividade sem cronômetro", "2.3.1 Nada pisca mais de três vezes por segundo", "2.4.3 A ordem do foco segue a lógica da tela", "2.4.7 O foco do teclado fica sempre visível", "2.5.7 Quem não consegue arrastar tem outra forma de fazer a ação", "2.5.8 Botões e alvos de toque têm pelo menos 24 × 24 px"]),
          m("WC", "Compreensível", ["3.1.1 O idioma da página está declarado", "3.2.3 A navegação fica no mesmo lugar em todas as telas", "3.3.1 Os erros são explicados em texto", "3.3.2 Os campos têm rótulo e instrução"]),
          m("WR", "Robusto", ["4.1.2 O leitor de tela anuncia o nome e a função de cada controle", "4.1.3 Mensagens de acerto, erro e vez são anunciadas sem mudar o foco"]),
          lk("DUA1", "O produto oferece mais de uma forma de representação do conteúdo (texto, imagem, som, 3D).", "D6", { bloco: "Desenho Universal para a Aprendizagem" }),
          lk("DUA2", "O produto oferece mais de uma forma de ação e expressão (toque, teclado, voz, escolha de modo).", "D6", { bloco: "Desenho Universal para a Aprendizagem" }),
          lk("DUA3", "O produto oferece mais de uma forma de engajamento (níveis, modos individuais e coletivos, metas).", "D6", { bloco: "Desenho Universal para a Aprendizagem" }),
          op("AC_ferr", "Como você usou o produto nesta avaliação?", ["Só com teclado", "Com leitor de tela", "Com zoom ou lupa", "Com celular", "De várias formas"], { bloco: "Contexto" }),
          txt("AC_bar", "Barreiras encontradas: diga a tela e o que aconteceu.", { bloco: "Contexto" }),
          txt("AC_sug", "Sugestões para tornar o produto mais acessível.", { bloco: "Contexto" })
        ];
      } },
    livre: { n: 0, nome: "Formulário em branco", sec: "", versao: MODELO, etapa: "4b", publico: "estudante", minutos: 10, intro: "", itens: () => [lk("X1", "[Escreva o primeiro item]", "")] }
  };

  /* instrumentos sugeridos para a categoria do produto */
  function sugeridos(p) { return Object.entries(INSTRUMENTOS).filter(([k, i]) => k !== "livre" && k !== "egameflow_tese" && (!i.cats || tipos(p).some(c => i.cats.includes(c)))).map(([k]) => k); }
  function montar(id, p) {   // um banco do produto (bancos.js) substitui o modelo, quando existir
    const i = INSTRUMENTOS[id], q = ((raiz.GV_BANCOS || {})[p.id] || {})[id], l = q ? (typeof q === "function" ? q(p, i) : q) : i.itens(p);
    return l.map(x => ({ ...x, t: x.t.replace(/jogo \[jogo\]/g, "[jogo]").replace(/\[jogo\]/g, p.nome) }));
  }
  /* pontuação do juiz (Protocolo 4.1, adaptado de Fehring): 5 ou mais para ser incluído */
  function pontosJuiz(r) { const m = r.JP2 || []; return ([4, 3, 0][r.JP1] ?? 0) + [2, 2, 1, 1, 1].reduce((s, v, i) => s + (m.includes(i) ? v : 0), 0); }

  const DOCUMENTOS_CEP = ["Projeto de pesquisa completo (protocolo adaptado ao formato do CEP)", "Folha de rosto assinada pelo dirigente do IFAL", "Termo de anuência da direção do Campus Batalha e de cada escola parceira", "Termo de compromisso do pesquisador responsável e da equipe", "TCLE para juízes e professores", "TCLE para pais ou responsáveis e TALE para estudantes menores", "TCLE para estudantes maiores de 18 anos", "Instrumentos de coleta em PDF e links dos formulários on-line", "Cronograma (coleta somente após aprovação) e orçamento", "Currículos Lattes da equipe", "Autorização de uso de imagem e voz, quando houver registro"];

  /* Termos resumidos da Seção 8 do protocolo. O texto oficial é o aprovado pelo CEP. */
  const TERMOS = {
    adulto: (p, min) => `<p>Você está sendo convidado(a) a avaliar o produto educacional <b>${p}</b>, desenvolvido pelo GEPTEC. Pesquisa: <b>Validação de produtos educacionais para o Ensino de Química e de Ciências – GEPTEC/IFAL</b>. Pesquisador responsável: Prof. Dr. Ayrton Matheus da Silva Nascimento, IFAL – Campus Batalha. Sua participação consiste em conhecer o produto e responder a um questionário de cerca de ${min} minutos.</p>
      <p><b>Riscos:</b> cansaço ou desconforto ao responder. Você pode interromper e retomar quando quiser, e pode deixar questões em branco. <b>Benefícios:</b> contribuir para a produção de recursos didáticos validados e de acesso aberto.</p>
      <p><b>Sigilo:</b> não pedimos o seu nome; os resultados são apresentados de forma agrupada. Os dados ficam armazenados em dispositivo local do pesquisador por 5 anos e são retirados das plataformas virtuais após o download.</p>
      <p><b>Liberdade:</b> a participação é voluntária, sem pagamento ou custo, e você pode desistir a qualquer momento, sem prejuízo. Ressarcimento e indenização são garantidos nos termos da Resolução CNS nº 510/2016. <b>Dúvidas éticas:</b> CEPSH/Ifal, eticaempesquisa@ifal.edu.br.</p>`,
    menor: p => `<p>Olá! Estamos testando <b>${p}</b>, criado pelo nosso grupo de pesquisa, e queremos saber a sua opinião. Se você aceitar, vai usar o produto na aula e responder a algumas perguntas. <b>Não existe resposta certa ou errada, e nada disso vale nota.</b></p>
      <p>Seu nome não vai aparecer em nenhum lugar. Se ficar desconfortável, você pode parar quando quiser, sem nenhum problema, mesmo que seu responsável tenha autorizado. Se tiver dúvidas, fale com o professor Ayrton.</p>`
  };

  const PAPEIS = {
    admin: ["Administrador geral", "Projetos, perfis, documentação ética, revisão e publicação dos resultados."],
    pesquisador: ["Pesquisador(a) e membro do GEPTEC", "Ficha técnica, coletas, análises, evidências, versões e relatórios dos produtos que coordena."],
    membro: ["Membro do GEPTEC", "Testa o produto na validação interna."],
    juiz: ["Juiz(a) especialista", "Vê as avaliações abertas dos produtos designados e responde ao questionário de relevância e essencialidade."],
    professor: ["Professor(a) avaliador(a)", "Vê as avaliações abertas dos produtos designados e avalia a aplicabilidade em sala."],
    instituicao: ["Instituição parceira", "Acompanha a etapa e os resultados publicados dos produtos vinculados a ela."],
    estudante: ["Estudante avaliador(a)", "Não precisa de conta: entra pelo link ou QR Code entregue pelo professor e recebe um código pessoal."],
    visitante: ["Visitante", "Vê só os resultados agregados, revisados e autorizados."]
  };
  const PUBLICOS = { membro: "Membros do GEPTEC", juiz: "Juízes especialistas", professor: "Professores", estudante: "Estudantes", pesquisador: "Registro do pesquisador" };
  const LINHAS = { 1: "Tecnologias Educacionais e Jogos", 2: "Cultura Maker e Fabricação Digital", 3: "Experimentação Científica e Tecnológica", 4: "Recursos Didáticos e Inovação Pedagógica", 5: "Tecnologias Aplicadas às Ciências Agrárias, Agroindustriais e Veterinárias" };

  /* instrumentos que um perfil recebe: os escolhidos ou, sem escolha, todos os do público naquelas etapas */
  const doPerfil = p => Object.keys(INSTRUMENTOS).filter(k => k !== "livre" || p.instrumentos.includes(k)).filter(k => p.instrumentos.length ? p.instrumentos.includes(k) : p.publicos.includes(INSTRUMENTOS[k].publico) && (!p.etapas.length || p.etapas.includes(INSTRUMENTOS[k].etapa)));
  raiz.GV_INST = { CATEGORIAS, DIMENSOES, ETAPAS, CEALE, ELEMENTOS, EIXOS, INSTRUMENTOS, DOCUMENTOS_CEP, TERMOS, PAPEIS, PUBLICOS, LINHAS, REFERENCIAS: D.refs, sugeridos, montar, pontosJuiz, doPerfil };
})(typeof window !== "undefined" ? window : globalThis);
