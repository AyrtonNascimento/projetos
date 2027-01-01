<?php
/*
 * GEPTEC Valida — estrutura do banco, papéis e regras comuns (incluído por valida.php).
 * Cada produto educacional tem coletas, respostas, evidências e versões próprias (produto_id + versao):
 * nada é somado entre produtos ou entre versões.
 * Não guarda nome nem e-mail de quem avalia: só um código (J01, P01, E01…) com uma chave pessoal.
 * A lista que liga código e pessoa fica com o pesquisador, fora do site (Protocolo, Seção 8.5).
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_valida.php') { http_response_code(404); exit; }

const VALIDA_VERSAO = 18;
const V_ETAPAS = ['0', '1', '2', '3', '4a', '4b', '5'];
const V_ETAPAS_EXTERNAS = ['2', '3', '4a', '4b'];          // só abrem com parecer do CEP
const V_PUBLICOS = ['membro' => 'M', 'juiz' => 'J', 'professor' => 'P', 'estudante' => 'E', 'pesquisador' => 'R'];
/* Perfis: cada pessoa pode ter vários. O perfil decide as etapas e os instrumentos que chegam a ela.
   publicos = como responde (define o termo, o código e a análise) e não muda; nome, descrição, etapas e instrumentos a coordenação edita.
   Lista vazia = todas as etapas, ou todos os instrumentos daquele público. Só 'pesquisador' gerencia a validação. */
const V_PERFIS = [
    'pesquisador' => ['Pesquisador(a) coordenador(a)', 'Coordena a validação dos produtos designados: ficha técnica, coletas, análises, evidências, versões e relatórios. Também responde à validação interna e faz os registros de aplicação.', ['membro', 'pesquisador'], []],
    'membro' => ['Membro do GEPTEC', 'Testa o produto na validação interna, antes das pessoas de fora.', ['membro'], ['1']],
    'juiz' => ['Juiz(a) especialista', 'Avalia relevância, essencialidade e clareza de cada item, em até 3 rodadas Delphi.', ['juiz'], ['2']],
    'especialista' => ['Especialista convidado(a)', 'Especialista em tecnologia, design, acessibilidade ou avaliação. Responde ao mesmo instrumento dos juízes e conta como juiz na análise.', ['juiz'], ['2']],
    'professor' => ['Professor(a) avaliador(a)', 'Avalia se o produto cabe na sala de aula.', ['professor'], ['3']],
    'estudante' => ['Estudante avaliador(a)', 'Participa do piloto e da aplicação. A conta é opcional: a turma também pode entrar pelo link ou QR Code.', ['estudante'], ['4a', '4b']],
    'instituicao' => ['Instituição parceira', 'Acompanha a etapa e os resultados publicados dos produtos vinculados a ela. Não responde a formulários.', [], []],
];
const V_TIPOS_ITEM = ['likert', 'relevancia', 'texto', 'opcao', 'multi', 'numero', 'matriz', 'questao', 'foto'];

/* Projetos que já existem: [id, nome, pasta, categoria, subcategoria, linhas, descrição, ícone] */
const V_PRODUTOS = [
    ['roleta', 'EletroGiro', 'diagramadelinuspauling', 'B', 'Jogo digital', '1,4', 'Distribuição eletrônica, famílias e números quânticos com uma roleta interativa.', '🎡'],
    ['labquim', 'LABQUIM', 'vidrariasequipamentos', 'B', 'Laboratório virtual', '1,3,4', 'Laboratório Virtual de Vidrarias e Equipamentos, com modelos em 3D, RA e RV.', '⚗️'],
    ['auraorganica', 'Aura Orgânica', 'auraorganica', 'B', 'Jogo digital', '1,4', 'Duelo de Funções Oxigenadas, em grupo ou individual.', '🧪'],
    ['geomol', 'GeoMol Quest', 'geometriamolecular', 'B', 'Realidade aumentada e virtual', '1,2,4', 'Geometria Molecular em 3D, RA e RV.', '🕶️'],
    ['dadospauling', 'Dados Pauling', 'dadospauling', 'B', 'Jogo digital', '1,4', 'Distribuição Eletrônica com dados.', '🎲'],
    ['domino', 'Dominó Inorgânico', 'dominoinorganico', 'B', 'Jogo digital', '1,4', 'Funções inorgânicas (ácidos, bases, sais e óxidos) com as 28 peças do dominó do Capítulo 04.', '🧩'],
    ['hidrocarbonetos', 'Roletas dos Hidrocarbonetos', 'roletasdoshidrocarbonetos', 'B', 'Jogo digital', '1,4', 'Nomenclatura e estrutura de hidrocarbonetos com as três roletas do Capítulo 10 e o mediador Carbonito.', '🌀'],
    ['nitrogenadas_roletas', 'RoletasLab 3D', 'roletasnitrogenadas', 'B', 'Jogo digital', '1,4', 'Funções nitrogenadas em 3D, RA e RV a partir das quatro roletas do Capítulo 13, com o mediador Nitrogeninho.', '🧪'],
    ['dados_oxigenadas', 'OxigenoDados 3D', 'dadosoxigenados', 'B', 'Jogo digital', '1,4', 'Funções oxigenadas em 3D, RA e RV a partir dos sete dados do Capítulo 11, com o mediador Ox.', '🎲'],
    ['dados_nitrogenadas', 'NitrogenoDados 3D', 'dadosnitrogenados', 'B', 'Jogo digital', '1,4', 'Funções nitrogenadas em 3D, RA e RV a partir dos seis dados do jogo original, com o Nitrogeninho como mediador.', '🎲'],
    ['placas_oxigenadas', 'PlacasLab 3D', 'placasoxigenadas', 'B', 'Jogo digital', '1,4', 'Funções oxigenadas em 3D, RA e RV a partir do Jogo de Placas, com a mediadora Hexa.', '🔶'],
    ['roletas_nox', 'Roletas do NOX', 'roletasdonox', 'B', 'Jogo digital', '1,4', 'Número de oxidação com quatro roletas em 3D, cartas com resolução e o mago Reducery.', '⚡'],
    ['roletas_pauling', 'Roletas Pauling Digital', 'roletaspauling', 'B', 'Jogo digital', '1,4', 'Níveis, subníveis e distribuição eletrônica com seis roletas, diagrama de Pauling interativo e desafios.', '🎡'],
    ['dominox', 'DOMINOX Digital', 'dominodonox', 'B', 'Jogo digital', '1,4', 'Dominó do número de oxidação com 28 peças, cálculo guiado, treino e desafio da linha completa.', '🁢'],
    ['baralho_nox', 'Baralho do NOX Digital', 'baralhodonox', 'B', 'Jogo digital', '1,4', 'Baralho do número de oxidação com 56 cartas: formar pares, calcular e justificar.', '🃏'],
    ['oxicartas', 'OxiCartas', 'oxicartas', 'B', 'Jogo digital', '1,4', 'Jogo de cartas das funções orgânicas oxigenadas: associar função e estrutura e justificar.', '🧙'],
    ['oxinomes', 'OxiNomes', 'nomenclaturasoxigenadas', 'B', 'Jogo digital', '1,4', 'Jogo de cartas da nomenclatura das funções oxigenadas: ler o nome, achar a função e ligar à estrutura.', '🏷️'],
    ['azonomes', 'AzoNomes', 'azonomes', 'B', 'Jogo digital', '1,4', 'Jogo de cartas da nomenclatura das funções nitrogenadas: ler o nome, achar a função e ligar à estrutura.', '🔵'],
    ['azocartas', 'AzoCartas', 'azocartas', 'B', 'Jogo digital', '1,4', 'Jogo de cartas das funções orgânicas nitrogenadas: associar função e estrutura e justificar.', '🃏'],
    ['ludo_ligacoes', 'Ludo das Ligações Químicas', 'ludodasligacoesquimicas', 'B', 'Jogo digital', '1,4', 'Jogo de tabuleiro das ligações químicas: Bases Químicas, Torres Químicas, Onda Eletromagnética e Casas de Questão com cartas revisadas.', '🎯'],
    ['radiolab', 'RadioLab 3D', 'particulasradioativas', 'B', 'Jogo digital', '1,3,4', 'Versão digital do jogo de cartas Partículas Radioativas: 76 nuclídeos do IAEA, 12 modos de jogo, Construtor, Jornada, 3D/RA/RV, laboratório, questões, turmas e caderno do professor.', '🔬'],
    ['farm', 'Farm Atômico', 'FarmAtomico', 'B', 'Plataforma educacional', '1,4', 'O Caminho da Aura.', '⚛️'],
    ['nucleo', 'NÚCLEO LAB', 'NucleoLab', 'B', 'Simulador', '1,3,4', 'Laboratório Virtual de Física e Química Nuclear.', '☢️'],
    ['probabilidade', 'Roleta da Probabilidade', 'roleta', 'B', 'Jogo digital', '1,4', 'Probabilidade e genética com roleta.', '🎰'],
    ['organica', 'OrganiLab 3D', 'organica', 'B', 'Realidade aumentada e virtual', '1,3,4', 'Funções oxigenadas, nitrogenadas, sulfuradas e mistas em 3D, RA e RV, com construtor de moléculas.', '🔗'],
    ['separalab', 'SeparaLab 360°', 'separalab', 'B', 'Laboratório virtual', '1,3,4,5', 'Laboratório virtual de separação de misturas: fases e componentes, processos, destilação em 3D, SeparaFlow e missões.', '⚗️'],
];

/* Projetos com a validação liberada. ['*'] = todos, inclusive os que forem criados depois.
   Ao mudar esta lista ou V_PRODUTOS, somar 1 em VALIDA_VERSAO. */
const V_LIBERADOS = ['*'];
function liberado(string $id): bool { return in_array('*', V_LIBERADOS, true) || in_array($id, V_LIBERADOS, true); }

/* Ficha técnica inicial, tirada do GDD do jogo. Só entra quando o produto é criado; depois vale o que a equipe editar. */
const V_FICHAS = [
    'labquim' => [
        'descricao' => 'Laboratório virtual com 56 vidrarias e equipamentos em 8 categorias, todos com modelo 3D em tamanho real, Realidade Aumentada, Realidade Virtual e cartões com QR Code. O estudante abre a ficha de cada material, faz uma previsão antes de ler, enfrenta três desafios rápidos e joga o Quiz da Turma, na lousa ou pelo celular.',
        'area' => 'Química',
        'conteudos' => 'Vidrarias e equipamentos de laboratório; precisão das medidas de volume; aquecimento; filtração e separação; segurança e EPIs.',
        'objetivos' => "Reconhecer as principais vidrarias e equipamentos pelo nome e pela forma.\nSaber para que serve cada material e em que situação usá-lo.\nDiferenciar vidrarias de precisão das que medem volumes aproximados.\nSaber quais materiais podem e quais não podem ser aquecidos.\nConhecer os cuidados de segurança e os EPIs.\nEscolher os materiais certos para montar um experimento.",
        'publico' => 'Estudantes de disciplinas com aula prática e professores de Química',
        'nivel' => 'Ensino médio, técnico e superior',
        'tempo' => 'Exploração livre; desafios de 3 a 10 minutos; Quiz da Turma de 15 a 30 minutos',
        'jogadores' => 'Individual, em dupla ou em grupos (Quiz da Turma)',
        'recursos' => 'Celular, tablet ou computador com internet; projetor para o modo lousa. Opcionais: cartões QR impressos e óculos VR Box.',
        'acessibilidade' => 'Leitura em voz alta, fotos com texto alternativo, textos curtos, mais tempo no quiz e botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/vidrariasequipamentos/',
        'expectativas' => ['reconhecer vidrarias e equipamentos pelo nome e pela forma', 'escolher o material certo para cada situação de laboratório', 'explicar por que um material pode ou não ser aquecido', 'diferenciar vidrarias de precisão das que medem volume aproximado'],
    ],
    'roleta' => [
        'descricao' => 'Uma roleta sorteia um elemento químico. O estudante monta a distribuição eletrônica clicando nos subníveis do Diagrama de Linus Pauling, indica a família do elemento e os quatro números quânticos do elétron de diferenciação, tudo contra o relógio. Acertos dão pontos; dicas custam pontos.',
        'area' => 'Química',
        'conteudos' => 'Estrutura eletrônica dos átomos: níveis e subníveis de energia, Diagrama de Linus Pauling, Princípio de Exclusão de Pauli, Regra de Hund, elétron de diferenciação, números quânticos (principal, secundário, magnético e spin) e relação entre configuração eletrônica e posição na tabela periódica (famílias).',
        'objetivos' => "Seguir a ordem do Diagrama de Linus Pauling (1s → 2s → 2p → 3s…) sem pular subníveis.\nRespeitar a capacidade máxima de cada subnível (s = 2, p = 6, d = 10, f = 14) – Princípio de Pauli.\nIdentificar o subnível mais energético e o elétron de diferenciação.\nDescobrir a família do elemento pelo final da distribuição.\nDeterminar os números quânticos n, ℓ, mℓ e ms, aplicando a Regra de Hund.",
        'publico' => 'Estudantes do ensino médio e técnico (1º ano); professores de Química',
        'nivel' => 'Ensino médio e técnico (1º ano)',
        'tempo' => 'Rodadas de 4 minutos (o professor pode mudar); uma aula de 50 min comporta 6 a 10 rodadas',
        'jogadores' => 'Individual ou turma inteira, com projeção',
        'recursos' => 'Celular, tablet ou computador com internet; projetor para o modo lousa.',
        'acessibilidade' => 'Tirar elétron pelo botão “−” (não depende do botão direito do mouse). Pausa do cronômetro. “Relembre antes de jogar” com o conteúdo em texto. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/diagramadelinuspauling/',
        'expectativas' => ['montar a distribuição eletrônica seguindo o Diagrama de Linus Pauling', 'descobrir a família do elemento pelo final da distribuição', 'determinar os quatro números quânticos do elétron de diferenciação'],
    ],
    'auraorganica' => [
        'descricao' => 'A turma se divide em quatro grupos de cores. O host cria a sala e mostra um código; cada aluno entra pelo celular. As 40 questões sobem de 10 a 10.000 de Aura. O grupo ganha o valor da questão vezes a fração de membros que acertaram: todo mundo conta.',
        'area' => 'Química Orgânica',
        'conteudos' => 'Funções orgânicas oxigenadas (álcool, fenol, éter, éster, aldeído, cetona, ácido carboxílico), funções mistas, propriedades, nomenclatura e fórmulas moleculares de substâncias do cotidiano (xilitol, glicerol, eugenol, vanilina, AAS…).',
        'objetivos' => "Reconhecer o grupo funcional do álcool (–OH em carbono saturado).\nDiferenciar fenol de álcool (–OH ligado ao anel aromático).\nIdentificar éteres (R–O–R') e ésteres (R–COO–R').\nDiferenciar aldeído (carbonila na ponta) de cetona (carbonila entre carbonos).\nReconhecer a carboxila dos ácidos carboxílicos.\nIdentificar várias funções numa mesma molécula (eugenol, vanilina, AAS…).",
        'publico' => 'Ensino médio (3º ano), técnico e cursinho; professores de Química Orgânica',
        'nivel' => 'Ensino médio (3º ano), técnico e cursinho',
        'tempo' => 'Partida de 20 a 40 min (40 questões em 4 níveis); treino livre',
        'jogadores' => 'Quatro grupos na sala ao vivo ou treino individual',
        'recursos' => 'Celular, tablet ou computador com internet; tela do professor para a sala ao vivo.',
        'acessibilidade' => '🔊 sons podem ser desligados. Visor 3D com três estilos e parada da rotação. Imagens das estruturas com texto alternativo. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/auraorganica/',
        'expectativas' => ['reconhecer o grupo funcional de cada função oxigenada', 'diferenciar funções parecidas, como álcool e fenol ou aldeído e cetona', 'identificar várias funções numa mesma molécula'],
    ],
    'geomol' => [
        'descricao' => 'O GeoMol Quest leva a geometria molecular para o espaço: o estudante vê 39 moléculas e íons em 3D, “põe” a molécula sobre a mesa com Realidade Aumentada, entra nela com óculos de celular, monta moléculas no construtor e testa o que aprendeu na Arena e nas salas ao vivo.',
        'area' => 'Química Geral',
        'conteudos' => 'Estruturas de Lewis, cargas formais, modelo VSEPR (TRPECV), notação AXE, 12 geometrias (linear a bipiramidal pentagonal), ângulos de ligação ideais e experimentais, ligações múltiplas, expansão do octeto, limites do modelo, polaridade e momento de dipolo.',
        'objetivos' => "Diferenciar geometria eletrônica (arranjo dos pares) de geometria molecular (posição dos átomos).\nIdentificar pares ligantes e pares isolados no átomo central.\nUsar a notação AXE para prever a forma de uma molécula.\nExplicar por que os ângulos reais podem ser menores que os ideais.\nReconhecer que uma ligação múltipla conta como uma única região de elétrons.\nRelacionar a forma da molécula com a sua polaridade.\nMontar e interpretar modelos 3D de moléculas.",
        'publico' => 'Ensino médio e superior (Química Geral); professores',
        'nivel' => 'Ensino médio e superior',
        'tempo' => 'Missões de 5 a 15 min; salas ao vivo de 20 a 40 min',
        'jogadores' => 'Individual ou em sala ao vivo',
        'recursos' => 'Celular, tablet ou computador com internet. Opcionais: cartões QR impressos e óculos de celular para RV.',
        'acessibilidade' => 'Sem WebGL: descrição em texto e estrutura de Lewis. Botões de RA/RV indisponíveis aparecem desativados com o motivo. Leitura em voz alta das fichas. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/geometriamolecular/',
        'expectativas' => ['prever a forma de uma molécula pela notação AXE', 'diferenciar geometria eletrônica de geometria molecular', 'explicar por que os ângulos reais podem ser menores que os ideais', 'relacionar a forma da molécula com a sua polaridade'],
    ],
    'dadospauling' => [
        'descricao' => 'Seis dados de seis faces sorteiam o nível (n), o subnível e a quantidade de elétrons. O grupo forma o termo (por exemplo, 3s²), faz a distribuição eletrônica até ele, soma os elétrons (Z) e descobre o elemento. Baseado no Capítulo 01 de Nascimento & Viana e de Peruzzo & Canto (2006).',
        'area' => 'Química',
        'conteudos' => 'Níveis e camadas (K a Q), subníveis s, p, d, f, capacidade de cada subnível, Diagrama de Linus Pauling, número atômico (Z) e tabela periódica.',
        'objetivos' => "Ler e aplicar o Diagrama de Linus Pauling na ordem energética correta das setas.\nRelacionar o número quântico principal (n), as camadas (K a Q) e os subníveis (s, p, d, f).\nSaber quantos elétrons cabem em cada subnível e reconhecer subníveis que não existem num nível.\nSomar os elétrons distribuídos e identificar o elemento na tabela periódica.\nDescobrir quantos níveis de energia (camadas) um átomo tem pela distribuição.",
        'publico' => 'Ensino médio (1º ano) e técnico',
        'nivel' => 'Ensino médio (1º ano) e técnico',
        'tempo' => 'Mínimo de 5 rodadas no Modo Professor; uma aula de 50 min',
        'jogadores' => 'Grupos (Modo Professor) ou individual (Modo Estudante)',
        'recursos' => 'Celular, tablet ou computador com internet.',
        'acessibilidade' => 'Prática guiada com dicas. Relatório em texto (copiar, imprimir, .txt). Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/dadospauling/',
        'expectativas' => ['aplicar o Diagrama de Linus Pauling na ordem correta das setas', 'relacionar níveis, camadas e subníveis', 'somar os elétrons distribuídos e identificar o elemento'],
    ],
    'domino' => [
        'descricao' => 'Versão digital do Dominó Inorgânico (Capítulo 04 de Elaboração de Jogos Didáticos no Ensino de Química: Desafios e Perspectivas, de Ayrton Matheus da Silva Nascimento e Kilma da Silva Lima Viana). Cada uma das 28 peças traz o nome de uma função inorgânica numa ponta e uma fórmula na outra; só encaixa a fórmula que pertence à função da ponta. Partidas contra o computador, em treino com dicas ou na mesa compartilhada da sala, com pontos químicos pela soma dos números atômicos.',
        'area' => 'Química',
        'conteudos' => 'Funções inorgânicas pela abordagem de Arrhenius: ácidos, bases, sais e óxidos; fórmulas e nomenclatura; elementos e números atômicos (Z); composição química.',
        'objetivos' => "Classificar fórmulas de ácidos, bases, sais e óxidos.\nRelacionar a fórmula ao nome e ao uso do composto no cotidiano.\nLer os elementos de uma fórmula e somar os números atômicos.\nPlanejar jogadas e aprender com o erro por meio da explicação de cada encaixe.",
        'publico' => 'Ensino médio, técnico e superior',
        'nivel' => 'Ensino médio (1º ano), técnico e superior',
        'tempo' => 'Partidas de 3 a 6 pontos; uma aula de 50 min',
        'jogadores' => '2 a 4 jogadores (contra o computador ou na mesa compartilhada)',
        'recursos' => 'Celular, tablet ou computador com internet.',
        'acessibilidade' => 'Funções com cor, símbolo, padrão e texto. Jogo por toque, arrastar ou teclado. Leitura da mesa em voz. Tema escuro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/dominoinorganico/',
        'expectativas' => ['classificar ácidos, bases, sais e óxidos pela fórmula', 'reconhecer os elementos e os números atômicos de uma fórmula', 'explicar por que um encaixe é válido ou não'],
    ],
    'hidrocarbonetos' => [
        'descricao' => 'Versão digital das Roletas dos Hidrocarbonetos (Capítulo 10 de Elaboração de Jogos Didáticos no Ensino de Química: Desafios e Perspectivas, de Ayrton Matheus da Silva Nascimento, Gabriela Rejane Silva de Medeiros e Kilma da Silva Lima Viana), com a marca visual Carbon Spin 3D. Três roletas sorteiam o número de carbonos (prefixo), o tipo de ligação (infixo) e as ramificações; o estudante constrói a cadeia, completa as valências, escreve a fórmula molecular e dá o nome IUPAC. O mediador Carbonito explica cada passo.',
        'area' => 'Química',
        'conteudos' => 'Hidrocarbonetos (alcanos, alcenos, alcinos); tetravalência do carbono; prefixos e infixos; ramificações; cadeia principal, numeração e nomenclatura IUPAC; fórmula molecular e fórmulas gerais.',
        'objetivos' => "Relacionar prefixo e número de carbonos, infixo e tipo de ligação.\nCompletar as valências do carbono e escrever a fórmula molecular.\nEncontrar a cadeia principal, numerar e nomear cadeias normais e ramificadas.",
        'publico' => 'Ensino médio, técnico e superior',
        'nivel' => 'Ensino médio (3º ano), técnico e superior',
        'tempo' => '4 rodadas por etapa; 5 min (1ª etapa) e 10 min (2ª etapa) por entrega; uma aula de 50 min',
        'jogadores' => 'Individual (treino guiado) ou 2 a 10 grupos com o professor (modo clássico)',
        'recursos' => 'Celular, tablet ou computador; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Mediador com fala em texto e voz. Teclado e leitor de tela. Movimento reduzido para a roleta. Mais tempo ou sem cronômetro. Tema escuro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/roletasdoshidrocarbonetos/',
        'expectativas' => ['relacionar prefixos e infixos à estrutura da cadeia', 'completar as valências e escrever a fórmula molecular', 'encontrar a cadeia principal e dar o nome IUPAC'],
    ],
    'nitrogenadas_roletas' => [
        'descricao' => 'Plataforma digital RoletasLab 3D, feita a partir do jogo Roletas das Funções Nitrogenadas (Capítulo 13 de Elaboração de Jogos Didáticos no Ensino de Química, de Danielly Francielly dos Santos Silva, Natália Kelly da Silva Araújo, Kilma da Silva Lima Viana e Ayrton Matheus da Silva Nascimento). Reúne 54 moléculas nitrogenadas (aminas, amidas, nitrilas, nitrocompostos e moléculas do cotidiano, como remédios) em 3D, Realidade Aumentada com cartões e Realidade Virtual, com ficha, cuidados de segurança e contagem de carbonos da cadeia principal. O mediador Nitrogeninho acompanha cada área. O simulador das quatro roletas chega na próxima etapa.',
        'area' => 'Química',
        'conteudos' => 'Funções nitrogenadas (aminas, amidas, nitrilas e nitrocompostos); grupo funcional; prefixos e infixos; cadeia principal; nomenclatura IUPAC; classificação das aminas; moléculas do cotidiano e fármacos.',
        'objetivos' => "Diferenciar amina, amida, nitrila e nitrocomposto pelo grupo funcional.\nContar os carbonos da cadeia principal, incluindo o carbono do grupo nas nitrilas e amidas.\nReconhecer as funções presentes em moléculas do cotidiano.",
        'publico' => 'Ensino médio e técnico integrado; revisão para vestibulares',
        'nivel' => 'Ensino médio (3º ano) e técnico integrado',
        'tempo' => 'Uma aula de 50 min',
        'jogadores' => 'Individual ou em grupos com o professor',
        'recursos' => 'Celular, tablet ou computador; cartões impressos para a RA; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Todo modelo 3D tem fórmula 2D e descrição em texto. Teclado e leitor de tela. Movimento reduzido. Tema escuro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/roletasnitrogenadas/',
        'expectativas' => ['diferenciar amina, amida, nitrila e nitrocomposto', 'contar os carbonos da cadeia principal', 'justificar as funções de moléculas do cotidiano'],
    ],
    'dados_oxigenadas' => [
        'descricao' => 'Plataforma digital OxigenoDados 3D, feita a partir do jogo Dados das Funções Oxigenadas (Capítulo 11 de Elaboração de Jogos Didáticos no Ensino de Química, de Ayrton Matheus da Silva Nascimento, Rafaela Germania Barbosa de Araújo e Kilma da Silva Lima Viana). Reúne 55 moléculas em 3D, Realidade Aumentada com cartões e Realidade Virtual, com ficha, comparação e cuidados de segurança, e o Ox como mediador.',
        'area' => 'Química',
        'conteudos' => 'Funções oxigenadas (álcoois, fenóis, éteres, aldeídos, cetonas, ácidos carboxílicos, ésteres e sais de ácido carboxílico); grupo funcional; prefixos e infixos; cadeia principal; nomenclatura IUPAC; moléculas do cotidiano.',
        'objetivos' => "Reconhecer os oito grupos funcionais oxigenados.\nDiferenciar aldeído de cetona e ácido de éster.\nDar nome IUPAC a cadeias com grupo funcional.\nRelacionar o grupo funcional a propriedades e usos do cotidiano.",
        'publico' => 'Ensino médio e técnico integrado; revisão para vestibulares',
        'nivel' => 'Ensino médio (3º ano) e técnico integrado',
        'tempo' => 'Uma aula de 50 min',
        'jogadores' => 'Individual ou em grupos com o professor',
        'recursos' => 'Celular, tablet ou computador; cartões impressos para a RA; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Todo modelo 3D tem fórmula 2D e descrição em texto. Teclado e leitor de tela. Movimento reduzido. Tema escuro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/dadosoxigenados/',
        'expectativas' => ['reconhecer os oito grupos funcionais oxigenados', 'diferenciar aldeído de cetona e ácido de éster', 'relacionar a função a usos do cotidiano'],
    ],
    'dados_nitrogenadas' => [
        'descricao' => 'Plataforma digital NitrogenoDados 3D, feita a partir das planificações dos seis dados das funções nitrogenadas e dos conteúdos do jogo Roletas das Funções Nitrogenadas (Capítulo 13 de Elaboração de Jogos Didáticos no Ensino de Química). O estudante joga os dados, monta a molécula em três etapas e recebe a correção da estrutura, da fórmula e do nome. Reúne também 54 moléculas em 3D, Realidade Aumentada com cartões e Realidade Virtual, com o Nitrogeninho como mediador.',
        'area' => 'Química',
        'conteudos' => 'Funções nitrogenadas (aminas, amidas, nitrilas e nitrocompostos); grupo funcional; prefixos e infixos; radicais; cadeia principal; nomenclatura IUPAC; moléculas do cotidiano.',
        'objetivos' => "Diferenciar amina, amida, nitrila e nitrocomposto pelo grupo funcional.\nContar os carbonos da cadeia principal, incluindo o carbono da amida e da nitrila.\nReconhecer combinações impossíveis e explicar o motivo.\nDar nome IUPAC à cadeia montada com os dados.",
        'publico' => 'Ensino médio e técnico integrado; revisão para vestibulares',
        'nivel' => 'Ensino médio (3º ano) e técnico integrado',
        'tempo' => 'Uma aula de 50 min',
        'jogadores' => 'Individual ou em grupos com o professor',
        'recursos' => 'Celular, tablet ou computador; planificações e cartões impressos são opcionais; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Todo modelo 3D tem fórmula 2D e descrição em texto. Teclado e leitor de tela. A animação do dado e o som podem ser desligados. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/dadosnitrogenados/',
        'expectativas' => ['diferenciar amina, amida, nitrila e nitrocomposto', 'contar os carbonos da cadeia principal', 'explicar por que uma combinação dos dados não existe'],
    ],
    'placas_oxigenadas' => [
        'descricao' => 'Plataforma digital PlacasLab 3D, feita a partir do Jogo de Placas: Funções Oxigenadas, material do GEPTEC. Traz as placas hexagonais para conhecer e imprimir (kit, pôster, 18 estruturas, grupos e tabela de respostas) e 30 moléculas em 3D, Realidade Aumentada com cartões e Realidade Virtual, com ficha, comparação e cuidados de segurança, e a Hexa como mediadora.',
        'area' => 'Química',
        'conteudos' => 'Funções oxigenadas (álcoois, fenóis, éteres, aldeídos, cetonas, ácidos carboxílicos, ésteres, sais de ácido carboxílico e enóis); grupo funcional; número de carbonos; prefixo, infixo e terminação; nomenclatura.',
        'objetivos' => "Reconhecer os nove grupos funcionais das placas.\nRelacionar o número de carbonos ao prefixo e o tipo de ligação ao infixo.\nEscolher a terminação do nome pela função.\nDar nome às 18 estruturas do jogo.",
        'publico' => 'Ensino médio e técnico integrado; licenciatura em Química',
        'nivel' => 'Ensino médio (3º ano), técnico integrado e superior',
        'tempo' => 'Uma aula de 50 min',
        'jogadores' => 'Individual ou em grupos com o professor',
        'recursos' => 'Celular, tablet ou computador; placas e cartões impressos; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Todo modelo 3D tem fórmula 2D e descrição em texto. Teclado e leitor de tela. Movimento reduzido. Tema escuro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/placasoxigenadas/',
        'expectativas' => ['reconhecer os grupos funcionais oxigenados', 'relacionar carbonos, ligação e função às partes do nome', 'dar nome a uma estrutura oxigenada'],
    ],
    'roletas_nox' => [
        'descricao' => 'Jogo digital Roletas do NOX, versão 2.0, feito a partir dos documentos do jogo original. Traz quatro roletas em 3D, 84 cartas com resolução, partida individual, em dupla ou em grupos, dicas do mago Reducery, cinco unidades de estudo com 15 questões, calculadora e tabela do número de oxidação.',
        'area' => 'Química',
        'conteudos' => 'Átomos e íons; eletronegatividade; número de oxidação em substâncias simples, íons e compostos; oxidação e redução; agentes oxidante e redutor; noções de pilha, corrosão e eletrólise.',
        'objetivos' => "Determinar o número de oxidação em substâncias simples, íons e compostos.\nExplicar o que o número de oxidação representa.\nReconhecer oxidação e redução pela mudança do NOX.\nReconhecer a oxirredução em pilhas, na corrosão e na eletrólise.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'Uma aula de 50 min',
        'jogadores' => 'Individual, dupla ou de 2 a 10 grupos',
        'recursos' => 'Celular, tablet ou computador; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Teclado e leitor de tela. Fórmulas com descrição em texto. Movimento reduzido: o resultado aparece sem a roda girar. Sons desligados no início. Sem cronômetro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/roletasdonox/',
        'expectativas' => ['determinar o NOX de um elemento em uma substância', 'explicar o que o NOX representa', 'reconhecer oxidação e redução'],
    ],
    'roletas_pauling' => [
        'descricao' => 'Versão digital das seis roletas do jogo Roletas Pauling. O estudante gira o nível, o subnível e a quantidade de elétrons, descobre se a combinação existe e responde a perguntas sobre o resultado. Traz também o diagrama de Pauling interativo, a tabela periódica com a configuração dos 118 elementos, desafios por assunto e um guia de conceitos.',
        'area' => 'Química',
        'conteudos' => 'Níveis e subníveis de energia; orbitais; princípio de Pauli e regra de Hund; diagrama de Pauling; distribuição eletrônica de átomos e íons; camada de valência; números quânticos; tabela periódica; exceções ao diagrama.',
        'objetivos' => "Reconhecer quais subníveis existem em cada nível.\nFazer a distribuição eletrônica de átomos neutros e de íons.\nRepresentar elétrons em orbitais pela regra de Hund.\nRelacionar a configuração eletrônica ao lugar do elemento na tabela periódica.\nExplicar por que há exceções ao diagrama.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'Uma aula de 50 min',
        'jogadores' => 'Individual, dupla ou até 4 grupos no mesmo aparelho',
        'recursos' => 'Celular, tablet ou computador; roletas impressas são opcionais; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Teclado e leitor de tela. Cada cor vem com a letra do subnível. Arrastar tem alternativa por botão. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem cronômetro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/roletaspauling/',
        'expectativas' => ['reconhecer quais subníveis existem em cada nível', 'fazer a distribuição eletrônica pelo diagrama de Pauling', 'relacionar a configuração eletrônica à tabela periódica'],
    ],
    'oxinomes' => [
        'descricao' => 'Versão digital de um jogo de cartas sobre a nomenclatura das funções orgânicas oxigenadas, com 200 cartas: números, especiais, funções e nomes. A carta entra na mesa pela cor, pelo número, pelo símbolo ou pela função. No modo Aprendizagem, o estudante toca na parte do nome que prova a função. Joga-se contra o computador ou em grupos. Traz oito unidades conceituais, 28 moléculas em 3D e a auditoria das cartas.',
        'area' => 'Química',
        'conteudos' => 'Nomenclatura de álcoois, fenóis, aldeídos, cetonas, ácidos carboxílicos, éteres e ésteres; cadeia principal, ramos e posição.',
        'objetivos' => "Reconhecer a função pelo nome.\nSeparar um nome em partes e dizer o que cada uma informa.\nLigar o nome à estrutura.\nNumerar a cadeia pela ponta certa.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'De 10 a 50 min',
        'jogadores' => 'Individual, contra até 3 computadores, ou de 2 a 9 grupos no mesmo aparelho',
        'recursos' => 'Celular, tablet ou computador; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Cada cor tem um símbolo. Teclado e nomes para leitor de tela. Arrastar tem alternativa por toque. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem tempo limite. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/nomenclaturasoxigenadas/',
        'expectativas' => ['reconhecer a função orgânica pelo nome', 'ligar um nome à estrutura', 'dizer o que cada parte de um nome informa'],
    ],
    'azonomes' => [
        'descricao' => 'Jogo de cartas sobre a nomenclatura das funções orgânicas nitrogenadas, com 192 cartas: números, especiais, funções e nomes. A carta entra na mesa pela cor, pelo número, pelo símbolo ou pela função, e o nome precisa mostrar o que prova a função.',
        'area' => 'Química',
        'conteudos' => 'Nomenclatura de aminas, amidas, nitrilas e nitrocompostos (IUPAC 2013); cadeia principal, ramos, posição e a letra N.',
        'objetivos' => "Reconhecer a função pelo nome.
Separar um nome em partes e dizer o que cada uma informa.
Ligar o nome à estrutura.
Usar a letra N nos nomes de aminas e amidas.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'De 10 a 50 min',
        'jogadores' => 'Individual, contra até 3 computadores, ou de 2 a 9 grupos no mesmo aparelho',
        'recursos' => 'Celular, tablet ou computador; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Cada cor tem um símbolo. Teclado e nomes para leitor de tela. Arrastar tem alternativa por toque. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem tempo limite. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/azonomes/',
        'expectativas' => ['reconhecer a função nitrogenada pelo nome', 'ligar um nome à estrutura', 'dizer o que cada parte de um nome informa'],
    ],
    'radiolab' => [
        'descricao' => 'Versão digital do jogo de cartas Partículas Radioativas (2025), de Ayrton Matheus da Silva Nascimento. Reúne a base de 76 nuclídeos das quatro séries radioativas e de exemplos do cotidiano, com os dados do IAEA LiveChart (ENSDF) e a fonte em cada registro; o motor do balanço nuclear; as 80 cartas corrigidas e 12 modos de jogo; o Construtor de séries; a Jornada de 8 mundos; modelos em 3D, realidade aumentada e virtual; laboratório de meia-vida e radiações; Mundo Real; banco de 527 questões com avaliação diagnóstica e simulados; turmas, aula ao vivo e painel do professor; caderno do professor com o mapa da BNCC.',
        'area' => 'Química',
        'conteudos' => 'Radioatividade; emissões alfa, beta menos, beta mais, captura eletrônica e gama; equações nucleares; séries radioativas; ramificações; meia-vida e datação; aplicações e proteção radiológica.',
        'objetivos' => "Dizer o que muda em A e Z em cada emissão.
Calcular as quantidades de alfa e beta menos entre dois nuclídeos de uma série.
Explicar por que a quantidade de gama não se determina só com A e Z.
Diferenciar uma conta que fecha de uma transição nuclear documentada.
Interpretar a meia-vida em gráficos e em situações do cotidiano.",
        'publico' => 'Ensino médio, técnico integrado e licenciatura em Química',
        'nivel' => 'Ensino médio e técnico integrado',
        'tempo' => 'De 20 a 50 min por atividade; sequência de 6 aulas no caderno do professor',
        'jogadores' => '1 pessoa, grupos ou a turma toda (aula ao vivo com o professor)',
        'recursos' => 'Celular, tablet ou computador; câmera para a realidade aumentada e óculos simples para a virtual (opcionais); funciona sem internet depois da primeira visita, menos turmas e aula ao vivo.',
        'acessibilidade' => 'Cada emissão tem cor, símbolo e nome escrito. Diagramas e gráficos têm versão em texto ou tabela. Teclado, foco visível, nomes para leitor de tela e contraste conferido nas 44 páginas (WCAG 2.2 AA, verificação automática; falta teste com leitor de tela real).',
        'link' => 'https://institutoidv.org/geptec/particulasradioativas/',
        'expectativas' => ['dizer o que muda em A e Z em cada emissão', 'calcular alfa e beta menos numa série', 'diferenciar conta que fecha de transição documentada', 'interpretar a meia-vida em gráficos'],
    ],
    'ludo_ligacoes' => [
        'descricao' => 'Versão digital do jogo de tabuleiro Ludo das Ligações Químicas, de autoria do Prof. Ayrton Nascimento (JODEQ). Quatro Bases Químicas com quatro peças cada; saída com 1 ou 6, captura (Onda Eletromagnética), Torres Químicas, Área de Segurança e Zona Final. Nas 16 Casas de Questão, cartas de categorias I, II e III sobre ligações químicas, com as 36 cartas do jogo de papel revisadas e 12 cartas de ligações covalentes do GT de Jogos.',
        'area' => 'Química',
        'conteudos' => 'Valência, formação de íons, ligação iônica, covalente e metálica, regra do octeto e seus limites, fórmulas de compostos iônicos.',
        'objetivos' => "Prever o íon que um elemento costuma formar.
Montar a fórmula de um composto iônico.
Diferenciar ligação iônica, covalente e metálica.
Explicar a regra do octeto e os casos em que ela falha.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio e técnico integrado',
        'tempo' => 'De 20 a 50 min',
        'jogadores' => 'De 2 a 4 bases (até 8 pessoas em duplas), no mesmo aparelho; o computador pode ocupar bases',
        'recursos' => 'Celular, tablet ou computador; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Cada base tem cor, símbolo e textura. Teclado e nomes para leitor de tela em todas as peças. Modo inclusivo com recuperação no lugar de ficar sem jogar. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem tempo limite. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/ludodasligacoesquimicas/',
        'expectativas' => ['prever o íon que um elemento forma', 'diferenciar os tipos de ligação química', 'explicar a regra do octeto e seus limites'],
    ],
    'azocartas' => [
        'descricao' => 'Jogo de cartas sobre as funções orgânicas nitrogenadas, com 192 cartas: números, especiais, funções e estruturas. A carta entra na mesa pela cor, pelo número, pelo símbolo ou pela função, e a ligação química pede uma justificativa.',
        'area' => 'Química',
        'conteudos' => 'Aminas, amidas, nitrilas e nitrocompostos: grupo funcional, fórmula condensada e fórmula molecular.',
        'objetivos' => "Reconhecer a função em uma estrutura.
Achar o grupo funcional.
Justificar por que uma estrutura combina com uma função.
Comparar moléculas pela função e pela fórmula.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'De 10 a 50 min',
        'jogadores' => 'Individual, contra até 3 computadores, ou de 2 a 9 grupos no mesmo aparelho',
        'recursos' => 'Celular, tablet ou computador; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Cada cor tem um símbolo. Teclado e nomes para leitor de tela. Arrastar tem alternativa por toque. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem tempo limite. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/azocartas/',
        'expectativas' => ['reconhecer a função nitrogenada em uma estrutura', 'achar o grupo funcional', 'justificar a ligação entre função e estrutura'],
    ],
    'oxicartas' => [
        'descricao' => 'Versão digital de um jogo de cartas sobre as funções orgânicas oxigenadas, com 207 cartas: números, especiais, funções e estruturas. A carta entra na mesa pela cor, pelo número, pelo símbolo ou pela função. No modo Aprendizagem, o estudante diz o que prova a ligação. Joga-se contra o computador ou em grupos. Traz oito unidades conceituais, um treino de achar o grupo funcional e a auditoria das cartas.',
        'area' => 'Química',
        'conteudos' => 'Grupo funcional; álcoois, fenóis, aldeídos, cetonas, ácidos carboxílicos, éteres e ésteres; estruturas com átomos e em bastão.',
        'objetivos' => "Reconhecer o grupo funcional de sete funções oxigenadas.\nAssociar o nome da função a estruturas diferentes.\nDiferenciar funções parecidas.\nJustificar a associação.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'De 10 a 50 min',
        'jogadores' => 'Individual, contra até 3 computadores, ou de 2 a 9 grupos no mesmo aparelho',
        'recursos' => 'Celular, tablet ou computador; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Cada cor tem um símbolo. Teclado e nomes para leitor de tela. Arrastar tem alternativa por toque. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem tempo limite. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/oxicartas/',
        'expectativas' => ['reconhecer o grupo funcional em estruturas', 'associar função e estrutura', 'justificar por que duas cartas combinam'],
    ],
    'baralho_nox' => [
        'descricao' => 'Versão digital do Baralho do NOX, com 56 cartas: 28 números e 28 fórmulas. Duas cartas formam par quando têm o mesmo NOX. O estudante joga com as cartas abertas, contra o computador ou em grupos. No modo Aprendizagem, calcula o NOX e escolhe a regra que explica o par. Traz a ficha de cada carta, a folha para imprimir e a auditoria do baralho.',
        'area' => 'Química',
        'conteudos' => 'Número de oxidação em substâncias simples, íons, compostos neutros e íons com vários átomos; peróxidos, hidretos e compostos de oxigênio com flúor.',
        'objetivos' => "Determinar o NOX em substâncias simples, íons e compostos.\nMontar a conta em que a soma dos NOX é igual à carga.\nReconhecer as principais exceções.\nEscolher a regra que explica cada valor.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'De 10 a 50 min',
        'jogadores' => 'Individual, contra o computador ou até 4 grupos no mesmo aparelho',
        'recursos' => 'Celular, tablet ou computador; cartas impressas são opcionais; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Teclado e nomes para leitor de tela. Arrastar tem alternativa por toque. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem cronômetro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/baralhodonox/',
        'expectativas' => ['determinar o NOX em substâncias simples, íons e compostos', 'reconhecer as exceções', 'justificar por que duas cartas formam par'],
    ],
    'dominox' => [
        'descricao' => 'Versão digital do DOMINOX, dominó do número de oxidação. Duas peças se ligam quando as metades que se tocam têm o mesmo NOX. O estudante joga só, contra o computador ou em grupos, e pode tentar ligar as 28 peças numa linha. Traz a ficha de cada peça, a auditoria do conjunto, uma calculadora guiada, treino por nível e unidades de conceito.',
        'area' => 'Química',
        'conteudos' => 'Número de oxidação em substâncias simples, íons, compostos neutros e íons com vários átomos; peróxidos, hidretos e compostos de oxigênio com flúor; oxidação e redução.',
        'objetivos' => "Determinar o NOX em substâncias simples, íons e compostos.\nMontar a conta em que a soma dos NOX é igual à carga.\nDiferenciar NOX e carga do íon.\nReconhecer as principais exceções.\nJustificar por que duas peças se ligam.",
        'publico' => 'Ensino médio, técnico integrado e EJA; licenciatura em Química',
        'nivel' => 'Ensino médio, técnico integrado e superior',
        'tempo' => 'De 15 a 50 min',
        'jogadores' => 'Individual, contra o computador ou até 4 grupos no mesmo aparelho',
        'recursos' => 'Celular, tablet ou computador; peças impressas são opcionais; funciona sem internet depois da primeira visita.',
        'acessibilidade' => 'Teclado e leitor de tela. Arrastar tem alternativa por botão. Modos escuro, alto contraste e menos estímulos. Sons desligados no início. Sem cronômetro. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/dominodonox/',
        'expectativas' => ['determinar o NOX em substâncias simples, íons e compostos', 'diferenciar o NOX da carga de um íon', 'justificar o encaixe entre duas peças'],
    ],
    'farm' => [
        'descricao' => 'O Farm Atômico transforma o estudo dos modelos atômicos num caminho de perguntas com 3 vidas, 3 pulos e 1 ajuda dos universitários. Em volta dele: Desafio Diário, Revisão por eixo, Simulados, Arena ao vivo, Laboratório da Aura, Jornada 3D de Demócrito ao modelo quântico, Moléculas 3D, Fórum e painel do professor.',
        'area' => 'Química',
        'conteudos' => '12 eixos: Atomismo grego, Dalton, Thomson, Rutherford, Rutherford-Bohr, Modelo atual e introdução à Mecânica Quântica, Lâmina de ouro, Raios catódicos, Teste de chama, Partículas subatômicas, Número atômico e de massa, Isótopos e íons.',
        'objetivos' => "Descrever a evolução dos modelos atômicos de Demócrito ao modelo quântico.\nRelacionar cada modelo ao experimento que o originou ou derrubou.\nIdentificar prótons, nêutrons e elétrons; calcular Z, A e nêutrons.\nReconhecer isótopos e formação de íons.\nExplicar o teste de chama pelas transições eletrônicas.",
        'publico' => 'Ensino médio (1º ano) e técnico; professores de Química',
        'nivel' => 'Ensino médio (1º ano) e técnico',
        'tempo' => 'Farm de 10 a 15 min; Desafio Diário de 5 min; Arena de 20 a 40 min',
        'jogadores' => 'Individual ou turma na Arena ao vivo',
        'recursos' => 'Celular, tablet ou computador com internet; projetor para a Arena.',
        'acessibilidade' => 'Teclado: A–E respondem, P pausa, setas navegam. Vídeos em Libras cadastrados pelo professor por eixo. Pausa em todas as atividades com tempo. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/FarmAtomico/',
        'expectativas' => ['descrever a evolução dos modelos atômicos', 'relacionar cada modelo ao experimento que o originou ou derrubou', 'calcular prótons, nêutrons e elétrons de um átomo ou íon', 'explicar o teste de chama pelas transições eletrônicas'],
    ],
    'nucleo' => [
        'descricao' => 'O NÚCLEO LAB ensina física e química nuclear com 8 trilhas BNCC/ENEM, laboratórios de fusão D–T, fissão em cadeia, meia-vida e blindagem e uma usina nuclear PWR em 5 etapas, tudo em 3D, RA e RV. Questões em 7 formatos com justificativa, turmas, avaliações e medalhas.',
        'area' => 'Física e Química',
        'conteudos' => 'Estrutura atômica e núcleo; isótopos e estabilidade; radioatividade (α, β, γ) e meia-vida; blindagem; fissão e reação em cadeia; fusão nuclear (D–T, tokamak); usinas nucleares PWR; aplicações (medicina, datação, indústria); impactos.',
        'objetivos' => "Explicar a estrutura do núcleo e calcular prótons e nêutrons a partir de Z e A.\nRelacionar isótopos e estabilidade nuclear.\nCalcular massa remanescente após meias-vidas e escolher blindagem para α, β e γ.\nExplicar fissão, reação em cadeia e fusão D–T.\nDescrever as etapas de uma usina PWR e o balanço de energia.\nAvaliar aplicações e impactos ambientais, sociais e tecnológicos.",
        'publico' => 'Ensino médio (2º e 3º anos), técnico e pré-ENEM; professores de Física e Química',
        'nivel' => 'Ensino médio (2º e 3º anos), técnico e pré-ENEM',
        'tempo' => 'Trilha de 15 a 30 min; simuladores livres; avaliações de 20 a 50 min',
        'jogadores' => 'Individual ou em turmas',
        'recursos' => 'Celular, tablet ou computador com internet. Opcional: óculos de celular para RV.',
        'acessibilidade' => 'Botão “Linguagem simples” no topo. Glossário com resumo simples, definição técnica e exemplo. Tudo funciona pelo teclado. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/NucleoLab/',
        'expectativas' => ['calcular a massa que resta depois de algumas meias-vidas', 'escolher a blindagem adequada para radiação alfa, beta e gama', 'explicar a fissão, a reação em cadeia e a fusão', 'descrever as etapas de uma usina nuclear'],
    ],
    'organica' => [
        'descricao' => 'O OrganiLab 3D reúne 55 moléculas reais com funções oxigenadas, nitrogenadas, sulfuradas e mistas. O estudante gira o modelo 3D, toca nos átomos, vê a molécula sobre um cartão impresso (RA) ou em óculos (RV) e monta estruturas num construtor que confere valências, identifica as funções e dá o nome sistemático quando a estrutura segue as regras que ele conhece.',
        'area' => 'Química',
        'conteudos' => 'Funções oxigenadas (álcool, fenol, enol, éter, aldeído, cetona, ácido carboxílico, éster), nitrogenadas (amina, amida, nitrila, nitrocomposto, imina), sulfuradas (tiol, sulfeto, dissulfeto, sulfóxido, sulfona, ácido sulfônico) e mistas; classificação de cadeias; fórmulas; nomenclatura IUPAC; isomeria de cadeia; geometria e ângulos.',
        'objetivos' => "Reconhecer funções oxigenadas, nitrogenadas e sulfuradas pela estrutura.\nIdentificar mais de uma função na mesma molécula.\nClassificar cadeias em aberta ou fechada, normal ou ramificada, saturada ou insaturada, homogênea ou heterogênea.\nMontar estruturas respeitando as valências de C, H, O, N e S.\nNomear compostos simples pelas regras da IUPAC.\nRelacionar a fórmula estrutural plana com a forma da molécula no espaço.",
        'publico' => 'Ensino médio (3º ano), técnico e início do superior; professores de Química',
        'nivel' => 'Ensino médio (3º ano), técnico e superior',
        'tempo' => 'Uso livre; sugestão de 20 a 50 min por aula',
        'jogadores' => 'Individual, em duplas ou com projeção para a turma',
        'recursos' => 'Celular, tablet ou computador com internet. Opcional: cartões impressos para a RA e óculos de celular para a RV.',
        'acessibilidade' => 'Todo modelo 3D tem estrutura 2D e descrição em texto e aceita o teclado. O 3D na tela mostra o mesmo conteúdo da RA e da RV. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/organica/',
        'expectativas' => ['reconhecer a função orgânica pela estrutura', 'identificar duas ou mais funções na mesma molécula', 'montar uma estrutura com as valências corretas', 'dar o nome sistemático de um composto simples'],
    ],
    'separalab' => [
        'descricao' => 'O SeparaLab 360° transforma o Tópico 5 – Processos de Separação de Misturas (série Alquimia com o Prof. Ayrton) em experiências digitais. O estudante monta misturas e um motor decide fases e componentes pelas propriedades das substâncias; identifica tudo no FaseCheck; estuda 30 processos em 12 etapas; faz a destilação simples guiada com montagem em 3D, RA e RV; monta fluxogramas de separação no SeparaFlow e resolve missões e laboratórios temáticos (sangue, refinaria, salina, ar, cromatografia, tratamento de água, agroindústria).',
        'area' => 'Química',
        'conteudos' => 'Matéria e transformações; substâncias puras e misturas; sistema, fase e componente; processos de separação (catação, peneiração, ventilação, levigação, separação magnética, flotação, dissolução fracionada, decantação, filtração, centrifugação, evaporação, cristalização, destilação simples e fracionada, liquefação fracionada, fusão fracionada, sublimação, cromatografia); curvas de aquecimento; aplicações industriais e agroindustriais.',
        'objetivos' => "Diferenciar substância pura e mistura, substância simples e composta.\nDiferenciar fase de componente e contar os dois.\nRelacionar cada processo de separação à propriedade explorada.\nPlanejar e avaliar sequências de separação.\nReconhecer vidrarias, montagens e cuidados de segurança.\nInterpretar curvas de aquecimento.",
        'publico' => 'Ensino fundamental (anos finais), médio, técnico e superior; professores de Química',
        'nivel' => 'Ensino fundamental, médio, técnico e superior',
        'tempo' => 'Uso livre; sugestão de 20 a 50 min por aula',
        'jogadores' => 'Individual, em duplas ou com projeção para a turma',
        'recursos' => 'Celular, tablet ou computador com internet. Opcional: óculos de celular para a RV.',
        'acessibilidade' => 'Fases com cor, textura, número e descrição em texto; todo arrastar tem alternativa por botões; quatro níveis de ensino; botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/separalab/',
        'expectativas' => ['contar fases e componentes de um sistema', 'escolher o processo de separação pela propriedade', 'montar uma sequência de separação que funcione', 'interpretar uma curva de aquecimento'],
    ],
    'probabilidade' => [
        'descricao' => 'O estudante começa com 1.000 fichas fictícias e aposta numa roleta europeia (um zero). Depois de muitos giros, vê o saldo cair e descobre por quê: o zero dá à banca uma vantagem de cerca de 2,7%. O jogo existe para desmontar a ilusão de “ganhar no azar”.',
        'area' => 'Matemática',
        'conteudos' => 'Espaço amostral, probabilidade clássica, eventos independentes, razão de pagamento, valor esperado, lei dos grandes números, falácia do apostador.',
        'objetivos' => "Calcular a probabilidade de acertar um número (1 em 37) e uma cor (18 em 37).\nEntender os pagamentos (35:1, 2:1 e 1:1).\nExplicar por que o zero dá vantagem à banca.\nReconhecer que resultados anteriores não mudam o próximo giro.\nComparar risco e recompensa.\nReconhecer que, a longo prazo, quem aposta tende a perder (valor esperado negativo).",
        'publico' => 'Ensino médio (Matemática – probabilidade e estatística); educação financeira',
        'nivel' => 'Ensino médio',
        'tempo' => 'Mínimo de 10 giros; 15 a 30 min',
        'jogadores' => 'Individual ou turma, com projeção',
        'recursos' => 'Celular, tablet ou computador com internet; projetor, se for usar com a turma toda.',
        'acessibilidade' => 'Probabilidades e pagamentos escritos na tela. Botão de acessibilidade do portal.',
        'link' => 'https://institutoidv.org/geptec/roleta/',
        'expectativas' => ['calcular a probabilidade de acertar um número e uma cor', 'explicar por que o zero dá vantagem à banca', 'reconhecer que resultados anteriores não mudam o próximo giro', 'explicar por que, a longo prazo, quem aposta tende a perder'],
    ],
];

function garantirValida(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_valida_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . VALIDA_VERSAO;
    if (is_file($marca)) return;
    $fim = ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_produtos (
        id VARCHAR(40) PRIMARY KEY,
        codigo VARCHAR(24) NOT NULL UNIQUE,
        nome VARCHAR(160) NOT NULL,
        pasta VARCHAR(80) NOT NULL DEFAULT '',
        categoria CHAR(1) NOT NULL DEFAULT 'B',
        subcategoria VARCHAR(80) NOT NULL DEFAULT '',
        linhas VARCHAR(20) NOT NULL DEFAULT '',
        icone VARCHAR(16) NOT NULL DEFAULT '',
        versao VARCHAR(20) NOT NULL DEFAULT '1.0',
        ficha LONGTEXT NULL,
        etapas LONGTEXT NULL,
        publico LONGTEXT NULL,
        ativo TINYINT(1) NOT NULL DEFAULT 1,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_versoes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        produto_id VARCHAR(40) NOT NULL,
        versao VARCHAR(20) NOT NULL,
        data DATE NOT NULL,
        sugestao TEXT NULL,
        origem VARCHAR(80) NOT NULL DEFAULT '',
        decisao VARCHAR(12) NOT NULL DEFAULT 'acatada',
        alteracao TEXT NOT NULL,
        motivo TEXT NULL,
        responsavel VARCHAR(160) NOT NULL DEFAULT '',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prod (produto_id, data)
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_etica (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(300) NOT NULL,
        situacao VARCHAR(16) NOT NULL DEFAULT 'preparacao',
        caae VARCHAR(40) NOT NULL DEFAULT '',
        parecer VARCHAR(40) NOT NULL DEFAULT '',
        aprovado_em DATE NULL,
        valido_ate DATE NULL,
        produtos VARCHAR(600) NOT NULL DEFAULT '*',
        documentos LONGTEXT NULL,
        obs TEXT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_coletas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        produto_id VARCHAR(40) NOT NULL,
        versao VARCHAR(20) NOT NULL,
        etapa VARCHAR(3) NOT NULL,
        instrumento VARCHAR(24) NOT NULL,
        publico VARCHAR(12) NOT NULL,
        rodada TINYINT UNSIGNED NOT NULL DEFAULT 1,
        titulo VARCHAR(200) NOT NULL,
        token CHAR(20) NOT NULL UNIQUE,
        config LONGTEXT NOT NULL,
        situacao VARCHAR(12) NOT NULL DEFAULT 'rascunho',
        etica_id INT UNSIGNED NULL,
        criada_por INT UNSIGNED NULL,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        aberta_em DATETIME NULL,
        encerrada_em DATETIME NULL,
        INDEX idx_prod (produto_id, versao)
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_participantes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        produto_id VARCHAR(40) NOT NULL,
        publico VARCHAR(12) NOT NULL,
        numero SMALLINT UNSIGNED NOT NULL,
        chave CHAR(4) NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_num (produto_id, publico, numero)
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_respostas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        coleta_id INT UNSIGNED NOT NULL,
        participante_id INT UNSIGNED NOT NULL,
        respostas LONGTEXT NOT NULL,
        consentimento VARCHAR(40) NOT NULL DEFAULT '',
        origem VARCHAR(12) NOT NULL DEFAULT 'site',
        segundos INT UNSIGNED NULL,
        excluida VARCHAR(200) NOT NULL DEFAULT '',
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_resp (coleta_id, participante_id),
        CONSTRAINT fk_vresp_col FOREIGN KEY (coleta_id) REFERENCES valida_coletas(id) ON DELETE CASCADE,
        CONSTRAINT fk_vresp_par FOREIGN KEY (participante_id) REFERENCES valida_participantes(id) ON DELETE CASCADE
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_evidencias (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        produto_id VARCHAR(40) NOT NULL,
        coleta_id INT UNSIGNED NULL,
        versao VARCHAR(20) NOT NULL,
        etapa VARCHAR(3) NOT NULL DEFAULT '0',
        tipo VARCHAR(20) NOT NULL DEFAULT 'foto',
        titulo VARCHAR(200) NOT NULL,
        descricao TEXT NULL,
        autoria VARCHAR(160) NOT NULL DEFAULT '',
        data DATE NOT NULL,
        pessoas TINYINT(1) NOT NULL DEFAULT 0,
        autorizacao VARCHAR(200) NOT NULL DEFAULT '',
        link VARCHAR(400) NOT NULL DEFAULT '',
        mime VARCHAR(60) NOT NULL DEFAULT '',
        dados MEDIUMBLOB NULL,
        publicada TINYINT(1) NOT NULL DEFAULT 0,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prod (produto_id, versao)
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_relatorios (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        produto_id VARCHAR(40) NOT NULL,
        versao VARCHAR(20) NOT NULL,
        tipo VARCHAR(40) NOT NULL,
        titulo VARCHAR(300) NOT NULL,
        conteudo LONGTEXT NOT NULL,
        situacao VARCHAR(12) NOT NULL DEFAULT 'minuta',
        aprovado_por INT UNSIGNED NULL,
        aprovado_em DATETIME NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_prod (produto_id)
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_equipe (
        usuario_id INT UNSIGNED NOT NULL,
        papel VARCHAR(12) NOT NULL,
        produtos VARCHAR(600) NOT NULL DEFAULT '*',
        direcao TEXT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, papel),
        CONSTRAINT fk_veq_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    $fim");
    // até a versão 2 cada pessoa tinha um perfil só; os cadastros existentes continuam valendo
    if (!$pdo->query("SHOW COLUMNS FROM valida_equipe LIKE 'direcao'")->fetch()) {
        try { $pdo->exec('ALTER TABLE valida_equipe ADD COLUMN direcao TEXT NULL AFTER produtos, DROP PRIMARY KEY, ADD PRIMARY KEY (usuario_id, papel)'); }
        catch (PDOException $e) { if ((int)($e->errorInfo[1] ?? 0) !== 1060) throw $e; }   // 1060 = outro pedido já fez a mudança
    }
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_perfis (
        id VARCHAR(12) PRIMARY KEY,
        nome VARCHAR(80) NOT NULL,
        descricao VARCHAR(500) NOT NULL DEFAULT '',
        publico VARCHAR(12) NOT NULL DEFAULT '',
        direcao TEXT NULL,
        ativo TINYINT(1) NOT NULL DEFAULT 1
    $fim");
    $pdo->exec("CREATE TABLE IF NOT EXISTS valida_auditoria (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NULL,
        acao VARCHAR(40) NOT NULL,
        produto_id VARCHAR(40) NOT NULL DEFAULT '',
        detalhe VARCHAR(400) NOT NULL DEFAULT '',
        quando DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_quando (quando)
    $fim");
    foreach (V_PRODUTOS as [$id, $nome, $pasta, $cat, $sub, $linhas, $desc, $ic]) {
        if (liberado($id)) criarProduto($pdo, $id, $nome, $pasta, $cat, $sub, $linhas, V_FICHAS[$id] ?? ['descricao' => $desc], $ic);
    }
    // produto criado com o nome antigo: passa a se chamar OrganiLab 3D (nome e ficha)
    $st = $pdo->prepare('SELECT nome, ficha FROM valida_produtos WHERE id = ?');
    $st->execute(['organica']);
    if (($l = $st->fetch()) && $l['nome'] === 'Química Orgânica Interativa') {
        $ficha = str_replace(['A Química Orgânica Interativa', 'Química Orgânica Interativa'], ['O OrganiLab 3D', 'OrganiLab 3D'], (string)$l['ficha']);
        $pdo->prepare('UPDATE valida_produtos SET nome = ?, ficha = ? WHERE id = ?')->execute(['OrganiLab 3D', $ficha, 'organica']);
    }
    // a Roleta Pauling passou a se chamar EletroGiro (30/12/2026): só o nome; id, pasta e coletas continuam os mesmos
    $pdo->prepare('UPDATE valida_produtos SET nome = ? WHERE id = ? AND nome = ?')->execute(['EletroGiro', 'roleta', 'Roleta Pauling']);
    // nome sem acento (até 20/12/2026): corrige o nome e a ficha já gravados
    $st->execute(['nucleo']);
    if (($l = $st->fetch()) && str_contains($l['nome'] . $l['ficha'], 'NUCLEO LAB')) {
        $pdo->prepare('UPDATE valida_produtos SET nome = ?, ficha = ? WHERE id = ?')
            ->execute([str_replace('NUCLEO LAB', 'NÚCLEO LAB', $l['nome']), str_replace('NUCLEO LAB', 'NÚCLEO LAB', (string)$l['ficha']), 'nucleo']);
    }
    @touch($marca);
}

function temProduto(PDO $pdo, string $id): bool {
    $st = $pdo->prepare('SELECT 1 FROM valida_produtos WHERE id = ?');
    $st->execute([$id]);
    return (bool)$st->fetchColumn();
}
/* Cria o produto com o próximo código GEPTEC-PE-AAAA-NN. Se o id já existe, não muda nada. */
function criarProduto(PDO $pdo, string $id, string $nome, string $pasta, string $cat, string $sub, string $linhas, array $ficha, string $icone): bool {
    if (temProduto($pdo, $id)) return false;
    $pre = 'GEPTEC-PE-' . date('Y') . '-';
    for ($i = 0; $i < 5; $i++) {
        $st = $pdo->prepare('SELECT codigo FROM valida_produtos WHERE codigo LIKE ?');
        $st->execute([$pre . '%']);
        $maior = 0;
        foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $c) $maior = max($maior, (int)substr((string)$c, strlen($pre)));
        try {
            $pdo->prepare('INSERT INTO valida_produtos (id, codigo, nome, pasta, categoria, subcategoria, linhas, ficha, icone) VALUES (?,?,?,?,?,?,?,?,?)')
                ->execute([$id, $pre . str_pad((string)($maior + 1), 2, '0', STR_PAD_LEFT), $nome, $pasta, $cat, $sub, $linhas,
                           json_encode((object)$ficha, JSON_UNESCAPED_UNICODE), $icone]);
            return true;
        } catch (PDOException $e) {
            if ((int)($e->errorInfo[1] ?? 0) !== 1062) throw $e;   // 1062 = outro pedido pegou o mesmo número: tenta o próximo
            if (temProduto($pdo, $id)) return false;
        }
    }
    return false;
}

/* Projeto novo no portal entra sozinho: toda pasta com index.html que usa o auth.js vira um produto. */
function descobrirProjetos(PDO $pdo): void {
    if (!liberado('*')) return;   // no piloto, só entra o que está em V_LIBERADOS
    $conhecidas = array_map('strtolower', $pdo->query("SELECT pasta FROM valida_produtos WHERE pasta <> ''")->fetchAll(PDO::FETCH_COLUMN));
    foreach (glob(dirname(__DIR__) . '/*/index.html') ?: [] as $arq) {
        $pasta = basename(dirname($arq));
        if (in_array(strtolower($pasta), $conhecidas, true) || in_array(strtolower($pasta), ['geptec', 'admin', 'valida', 'aprovae', '3d'], true)) continue;
        $html = (string)@file_get_contents($arq, false, null, 0, 400000);
        if (strpos($html, '../auth.js') === false) continue;
        $nome = preg_match('#<title>(.*?)</title>#is', $html, $m) ? texto(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'), 160) : '';
        $id = substr((string)preg_replace('/[^a-z0-9]/', '', strtolower($pasta)), 0, 40);
        if ($id !== '') criarProduto($pdo, $id, $nome !== '' ? $nome : $pasta, $pasta, 'B', 'Jogo digital', '', [], '🎮');
    }
}

function js(?string $t): array { $a = json_decode($t ?? '', true); return is_array($a) ? $a : []; }
function auditar(string $acao, string $produto = '', string $detalhe = ''): void {
    iniciarSessao();
    db()->prepare('INSERT INTO valida_auditoria (usuario_id, acao, produto_id, detalhe) VALUES (?,?,?,?)')
        ->execute([isset($_SESSION['uid']) ? (int)$_SESSION['uid'] : null, $acao, $produto, mb_substr($detalhe, 0, 400)]);
}

/* ---------- papéis ---------- */
/* Perfis de fábrica com as edições da coordenação, mais os perfis criados por ela. */
function perfisDef(): array {
    static $d = null;
    if ($d !== null) return $d;
    $d = [];
    foreach (V_PERFIS as $id => [$nome, $desc, $pubs, $et]) $d[$id] = ['id' => $id, 'nome' => $nome, 'descricao' => $desc, 'publicos' => $pubs, 'etapas' => $et, 'instrumentos' => [], 'ativo' => true, 'fixo' => true];
    foreach (db()->query('SELECT * FROM valida_perfis ORDER BY nome')->fetchAll() as $l) {
        $x = direcaoOk(js($l['direcao'])) ?? ['etapas' => [], 'instrumentos' => []];
        $d[$l['id']] = ['id' => $l['id'], 'nome' => $l['nome'], 'descricao' => $l['descricao'], 'publicos' => $d[$l['id']]['publicos'] ?? array_filter([$l['publico']]), 'ativo' => (bool)$l['ativo'], 'fixo' => isset(V_PERFIS[$l['id']])] + $x;
    }
    return $d;
}
/* {etapas, instrumentos} conferidos, ou null quando não há direcionamento próprio */
function direcaoOk($v): ?array {
    if (!is_array($v) || !isset($v['etapas'])) return null;
    return ['etapas' => array_values(array_intersect(V_ETAPAS, array_map('strval', (array)$v['etapas']))),
        'instrumentos' => array_values(array_unique(array_filter(array_map('strval', array_slice((array)($v['instrumentos'] ?? []), 0, 40)), fn($x) => (bool)preg_match('/^[A-Za-z_]{1,24}$/', $x))))];
}
/* Etapas que cada público pode ter: gente de fora só nas que exigem parecer do CEP. */
function etapasDoPublico(array $pubs): array { return array_intersect($pubs, ['juiz', 'professor', 'estudante']) ? V_ETAPAS_EXTERNAS : V_ETAPAS; }
/* Junta o cadastro da pessoa com o perfil: o direcionamento próprio, quando existe, vale no lugar do padrão. */
function perfilResolvido(array $l): ?array {
    $d = perfisDef()[$l['papel']] ?? null;
    if (!$d || !$d['ativo']) return null;
    return ['papel' => $l['papel'], 'produtos' => $l['produtos']] + (direcaoOk(js($l['direcao'])) ?? []) + $d;
}
function equipeDe(?array $u): ?array {
    if (!$u) return null;
    $st = db()->prepare('SELECT papel, produtos, direcao FROM valida_equipe WHERE usuario_id = ?');
    $st->execute([$u['id']]);
    $ps = array_values(array_filter(array_map('perfilResolvido', $st->fetchAll())));
    if ($u['admin']) return ['papel' => 'admin', 'produtos' => '*', 'perfis' => $ps];
    if (!$ps) return null;
    $p = array_values(array_filter($ps, fn($x) => $x['papel'] === 'pesquisador'))[0] ?? $ps[0];   // quem coordena é identificado como pesquisador
    return ['papel' => $p['papel'], 'produtos' => $p['produtos'], 'perfis' => $ps];
}
function cobre(string $produtos, string $produto): bool { return $produtos === '*' || in_array($produto, explode(',', $produtos), true); }
function gere(?array $eq, string $produto): bool { return $eq !== null && in_array($eq['papel'], ['admin', 'pesquisador'], true) && cobre($eq['produtos'], $produto); }
/* A coleta chega a quem tem este perfil? (produto, público, etapa e instrumento) */
function recebe(array $perfil, array $c): bool {
    return cobre($perfil['produtos'], $c['produto_id']) && in_array($c['publico'], $perfil['publicos'], true)
        && (!$perfil['etapas'] || in_array($c['etapa'], $perfil['etapas'], true)) && (!$perfil['instrumentos'] || in_array($c['instrumento'], $perfil['instrumentos'], true));
}
function exigirGestao(string $produto): array {
    $u = exigirLogin();
    $eq = equipeDe($u);
    if (!gere($eq, $produto)) erro(403, 'Seu perfil não permite gerenciar a validação deste produto.');
    return $u + ['papel' => $eq['papel']];
}
function produtoOu404(string $id): array {
    $st = db()->prepare('SELECT * FROM valida_produtos WHERE id = ?');
    $st->execute([$id]);
    $p = $st->fetch();
    if (!$p) erro(404, 'Produto não encontrado.');
    return $p;
}

/* Parecer do CEP em vigor que cobre o produto (ou null). Sem ele, nenhuma coleta externa abre nem recebe resposta. */
function eticaVigente(string $produto): ?array {
    $st = db()->prepare("SELECT id, titulo, caae, parecer, aprovado_em, valido_ate FROM valida_etica
        WHERE situacao = 'aprovado' AND caae <> '' AND parecer <> '' AND aprovado_em IS NOT NULL AND aprovado_em <= CURDATE()
          AND (valido_ate IS NULL OR valido_ate >= CURDATE()) AND (produtos = '*' OR FIND_IN_SET(?, produtos))
        ORDER BY aprovado_em DESC LIMIT 1");
    $st->execute([$produto]);
    return $st->fetch() ?: null;
}
function exigirEtica(string $produto, string $etapa): ?int {
    if (!in_array($etapa, V_ETAPAS_EXTERNAS, true)) return null;
    $e = eticaVigente($produto);
    if (!$e) erro(409, 'Bloqueado: as etapas 2 a 4 só começam depois do parecer favorável do CEP. O administrador cadastra o CAAE, o número do parecer e a data de aprovação na Documentação ética da central.');
    return (int)$e['id'];
}

/* ---------- limpeza do que vem do navegador ---------- */
function dataOk($v): ?string {
    $v = is_scalar($v) ? (string)$v : '';
    return preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) && checkdate((int)$m[2], (int)$m[3], (int)$m[1]) ? $v : null;
}
function longo($v, int $max): string { return mb_substr(trim(str_replace("\r", '', is_scalar($v) ? (string)$v : '')), 0, $max); }
function livre($v, int $nivel = 0) {   // estrutura livre, só com textos, números e sim/não
    if (is_string($v)) return mb_substr($v, 0, 6000);
    if (is_int($v) || is_float($v) || is_bool($v) || $v === null) return $v;
    if (!is_array($v) || $nivel > 7) return null;
    $s = [];
    foreach (array_slice($v, 0, 600, true) as $k => $x) $s[is_int($k) ? $k : mb_substr((string)$k, 0, 80)] = livre($x, $nivel + 1);
    return $s;
}
function idsProdutos($v): string {   // '*' ou "geomol,labquim"
    if ($v === '*') return '*';
    return implode(',', array_filter(array_map(fn($x) => is_scalar($x) ? (string)$x : '', (array)$v), fn($x) => (bool)preg_match('/^[a-z0-9_-]{1,40}$/', $x)));
}
function linhasOk($v): string {
    $l = array_values(array_unique(array_filter(array_map('intval', (array)$v), fn($n) => $n >= 1 && $n <= 5)));
    sort($l);
    return implode(',', $l);
}
/* Arquivo em data URL → [mime, bytes]. Confere o conteúdo da imagem e do PDF, não só o nome. */
function arquivoDe(string $u, array $mimes, int $max): array {
    if (!preg_match('#^data:([\w/+.-]+)(?:;[\w=.-]+)*;base64,#', $u, $m)) erro(422, 'Arquivo inválido.');
    $bin = base64_decode(substr($u, strlen($m[0])), true);
    if ($bin === false || $bin === '') erro(422, 'Arquivo inválido.');
    if (strlen($bin) > $max) erro(413, 'Arquivo grande demais (máximo ' . round($max / 1000000, 1) . ' MB).');
    $mime = strtolower($m[1]);
    if (strpos($mime, 'image/') === 0) { $i = @getimagesizefromstring($bin); $mime = $i ? $i['mime'] : ''; }
    if ($mime === 'application/pdf' && strncmp($bin, '%PDF', 4) !== 0) $mime = '';
    if (!in_array($mime, $mimes, true)) erro(422, 'Tipo de arquivo não aceito.');
    return [$mime, $bin];
}

/* Itens do formulário aplicado (cópia do instrumento com as adaptações registradas). */
function itensLimpos($lista): array {
    $itens = []; $vistos = [];
    foreach (array_slice(is_array($lista) ? $lista : [], 0, 150) as $i) {
        if (!is_array($i)) continue;
        $c = is_scalar($i['c'] ?? null) ? (string)$i['c'] : '';
        $tipo = is_scalar($i['tipo'] ?? null) ? (string)$i['tipo'] : '';
        if (!preg_match('/^[A-Za-z0-9_]{1,16}$/', $c) || isset($vistos[$c]) || !in_array($tipo, V_TIPOS_ITEM, true)) erro(422, 'Item inválido ou repetido: ' . mb_substr($c, 0, 20));
        $vistos[$c] = 1;
        $n = ['c' => $c, 'tipo' => $tipo, 't' => longo($i['t'] ?? '', 1500)];
        if ($n['t'] === '') erro(422, 'O item ' . $c . ' está sem texto.');
        foreach (['dim' => 80, 'ajuda' => 500, 'bloco' => 120, 'original' => 1500, 'justificativa' => 600] as $k => $max) if (!empty($i[$k])) $n[$k] = longo($i[$k], $max);
        if (!empty($i['inv'])) $n['inv'] = true;
        foreach (['ops', 'linhas'] as $k) if (is_array($i[$k] ?? null)) $n[$k] = array_values(array_filter(array_map(fn($x) => longo($x, 300), array_slice($i[$k], 0, 40)), 'strlen'));
        if (in_array($tipo, ['opcao', 'multi', 'questao', 'matriz'], true) && count($n['ops'] ?? []) < 2) erro(422, 'O item ' . $c . ' precisa de pelo menos 2 opções.');
        if ($tipo === 'matriz' && empty($n['linhas'])) erro(422, 'O item ' . $c . ' precisa de linhas.');
        if ($tipo === 'questao') {
            $n['correta'] = (int)($i['correta'] ?? -1);
            if ($n['correta'] < 0 || $n['correta'] >= count($n['ops'])) erro(422, 'Marque a alternativa correta do item ' . $c . '.');
        }
        if (is_array($i['se'] ?? null) && preg_match('/^[A-Za-z0-9_]{1,16}$/', (string)($i['se']['c'] ?? ''))) $n['se'] = ['c' => (string)$i['se']['c'], 'v' => (int)($i['se']['v'] ?? 0)];
        if (is_string($i['img'] ?? null) && $i['img'] !== '') { arquivoDe($i['img'], ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], 600000); $n['img'] = $i['img']; $n['alt'] = longo($i['alt'] ?? '', 300); }
        if (is_array($i['anterior'] ?? null)) $n['anterior'] = livre($i['anterior']);
        $itens[] = $n;
    }
    if (!$itens) erro(422, 'O formulário precisa ter pelo menos um item.');
    return $itens;
}

/* Confere cada resposta com o item aplicado. Em branco = ausente (nunca vira zero). */
function respostasLimpas(array $itens, $r, callable $guardarFoto): array {
    $r = is_array($r) ? $r : [];
    $s = []; $fotos = [];
    foreach ($itens as $i) {
        $c = $i['c'];
        if (!array_key_exists($c, $r) || $r[$c] === null || $r[$c] === '') continue;
        $v = $r[$c];
        $n = count($i['ops'] ?? []);
        switch ($i['tipo']) {
            case 'likert':
                if (is_numeric($v) && (int)$v >= 1 && (int)$v <= 5) $s[$c] = (int)$v;
                break;
            case 'relevancia':
                if (!is_array($v)) break;
                $x = [];
                if (is_numeric($v['r'] ?? null) && (int)$v['r'] >= 1 && (int)$v['r'] <= 4) $x['r'] = (int)$v['r'];
                if (in_array($v['e'] ?? '', ['E', 'U', 'N'], true)) $x['e'] = $v['e'];
                $sug = longo($v['s'] ?? '', 2000);
                if ($sug !== '') $x['s'] = $sug;
                if (isset($x['r']) && $x['r'] <= 2 && $sug === '') erro(422, 'Item ' . $c . ': com nota 1 ou 2, escreva uma sugestão.');
                if ($x) $s[$c] = $x;
                break;
            case 'texto':
                $t = longo($v, 4000);
                if ($t !== '') $s[$c] = $t;
                break;
            case 'numero':
                if (is_numeric($v)) $s[$c] = (float)$v;
                break;
            case 'opcao':
            case 'questao':
                if (is_numeric($v) && (int)$v >= 0 && (int)$v < $n) $s[$c] = (int)$v;
                break;
            case 'multi':
                if (!is_array($v)) break;
                $m = array_values(array_unique(array_filter(array_map('intval', $v), fn($k) => $k >= 0 && $k < $n)));
                if ($m) $s[$c] = $m;
                break;
            case 'matriz':
                if (!is_array($v)) break;
                $m = [];
                for ($l = 0; $l < count($i['linhas']); $l++) {
                    $k = $v['l' . $l] ?? null;
                    if (is_numeric($k) && (int)$k >= 0 && (int)$k < $n) $m['l' . $l] = (int)$k;
                }
                if ($m) $s[$c] = $m;
                break;
            case 'foto':
                if (is_string($v)) $fotos[$c] = [arquivoDe($v, ['image/jpeg', 'image/png', 'image/webp'], 1500000), $i['t']];
                break;
        }
    }
    // só grava as imagens depois que todo o resto foi conferido
    foreach ($fotos as $c => [$f, $t]) $s[$c] = 'arq:' . $guardarFoto($f[0], $f[1], $t);
    return $s;
}

/* ---------- participantes: código pessoal (E01-7K3F) ---------- */
const V_LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function codigoPart(string $publico, int $n): string { return (V_PUBLICOS[$publico] ?? 'X') . str_pad((string)$n, 2, '0', STR_PAD_LEFT); }
/* Chamar fora de transação: com a turma enviando junta, quem perde o número tenta o seguinte. */
function novoParticipante(string $produto, string $publico): array {
    $chave = '';
    for ($i = 0; $i < 4; $i++) $chave .= V_LETRAS[random_int(0, strlen(V_LETRAS) - 1)];
    for ($i = 0; $i < 60; $i++) {
        $st = db()->prepare('SELECT COALESCE(MAX(numero), 0) + 1 FROM valida_participantes WHERE produto_id = ? AND publico = ?');
        $st->execute([$produto, $publico]);
        $n = (int)$st->fetchColumn();
        try {
            db()->prepare('INSERT INTO valida_participantes (produto_id, publico, numero, chave) VALUES (?,?,?,?)')->execute([$produto, $publico, $n, $chave]);
            return ['id' => (int)db()->lastInsertId(), 'completo' => codigoPart($publico, $n) . '-' . $chave];
        } catch (PDOException $e) { if ((int)($e->errorInfo[1] ?? 0) !== 1062) throw $e; }
    }
    erro(503, 'Muitas respostas ao mesmo tempo. Tente de novo.');
    return [];
}
function participantePorCodigo(string $produto, string $publico, string $codigo): ?array {
    $codigo = strtoupper((string)preg_replace('/\s/', '', $codigo));
    if (!preg_match('/^([A-Z])(\d{1,5})-?([A-Z0-9]{4})$/', $codigo, $m) || $m[1] !== (V_PUBLICOS[$publico] ?? '')) return null;
    $st = db()->prepare('SELECT id, numero, chave FROM valida_participantes WHERE produto_id = ? AND publico = ? AND numero = ? AND chave = ?');
    $st->execute([$produto, $publico, (int)$m[2], $m[3]]);
    $p = $st->fetch();
    return $p ? ['id' => (int)$p['id'], 'completo' => codigoPart($publico, (int)$p['numero']) . '-' . $p['chave']] : null;
}
