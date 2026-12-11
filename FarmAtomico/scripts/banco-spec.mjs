/* =========================================================
   Farm Atômico · especificação pedagógica do banco (Módulo 01)
   ---------------------------------------------------------
   O TEXTO das questões NÃO está aqui: ele é lido do HTML original
   (originais/FarmAtomico.HTML) por scripts/gerar-banco.mjs.
   Aqui ficam só: eixo, dificuldade, mídia, feedback por alternativa
   e as correções da auditoria, cada uma com justificativa.

   Chave: posição do objeto no array original, contando de 1 e
   ignorando o "buraco" criado pela vírgula dupla (},,).
   ========================================================= */

/* Os 12 eixos do Módulo 01 (ordem pedagógica). */
export const EIXOS = [
  { id: "atomismo",   n: 1,  nome: "Atomismo de Demócrito e Leucipo", curto: "Atomismo grego", ic: "🏛️" },
  { id: "dalton",     n: 2,  nome: "Modelo atômico de Dalton", curto: "Dalton", ic: "⚪" },
  { id: "thomson",    n: 3,  nome: "Modelo atômico de Thomson", curto: "Thomson", ic: "🍮" },
  { id: "rutherford", n: 4,  nome: "Modelo atômico de Rutherford", curto: "Rutherford", ic: "🎯" },
  { id: "bohr",       n: 5,  nome: "Modelo atômico de Rutherford-Bohr", curto: "Rutherford-Bohr", ic: "🪐" },
  { id: "atual",      n: 6,  nome: "Modelo atual e introdução à Mecânica Quântica", curto: "Modelo atual", ic: "☁️" },
  { id: "laminaouro", n: 7,  nome: "Experimento da lâmina de ouro", curto: "Lâmina de ouro", ic: "🥇" },
  { id: "catodicos",  n: 8,  nome: "Raios catódicos e descoberta do elétron", curto: "Raios catódicos", ic: "⚡" },
  { id: "chama",      n: 9,  nome: "Teste de chama e transições eletrônicas", curto: "Teste de chama", ic: "🔥" },
  { id: "particulas", n: 10, nome: "Estrutura atômica: prótons, nêutrons e elétrons", curto: "Partículas", ic: "⚛️" },
  { id: "numeros",    n: 11, nome: "Número atômico e número de massa", curto: "Z e A", ic: "🔢" },
  { id: "isotopos",   n: 12, nome: "Isótopos e formação de íons", curto: "Isótopos e íons", ic: "➕" }
];

/* Dificuldade (os 4 níveis do jogo original). */
export const DIFICULDADES = ["Iniciante", "Intermediário", "Avançado", "Mestre"];

/* Mídias otimizadas (pasta midia/). Os originais estão em originais/. */
export const MIDIAS = {
  potassio: { tipo: "video", src: "midia/potassio-39.mp4", poster: "midia/potassio-39.jpg", original: "P38.potassio.gif",
    alt: "Animação 3D de um átomo de potássio: núcleo com prótons e nêutrons e 19 elétrons girando em 4 camadas. O rótulo indica Z = 19, massa 39,098, p:19 e n:20.",
    legenda: "Atenção: a animação mostra o potássio-39 (19 prótons e 20 nêutrons), o isótopo mais comum. A questão trata do potássio-41." },
  chama: { tipo: "video", src: "midia/teste-de-chama.mp4", poster: "midia/teste-de-chama.jpg", original: "P1/P5/P15.testedechama.gif (3 arquivos idênticos)",
    alt: "Vídeo curto de cinco chamas lado a lado, cada uma com sais de um elemento: lítio (vermelho), estrôncio (vermelho), sódio (amarelo-alaranjado), cobre (verde-azulado) e potássio (lilás).",
    legenda: "Teste de chama: Li, Sr, Na, Cu e K. Cada elemento emite luz de cor característica." },
  pudim: { tipo: "imagem", src: "midia/pudim-de-passas.jpg", original: "P2/P4.pudimcompassas.jpg (2 arquivos idênticos)",
    alt: "Ilustração de um pudim com passas ao lado de uma esfera azul (fluido positivo) com pontos vermelhos (elétrons) espalhados: o modelo do pudim de passas.",
    legenda: "Modelo de Thomson: esfera de carga positiva com elétrons incrustados." },
  fogos: { tipo: "video", src: "midia/fogos-de-artificio.mp4", poster: "midia/fogos-de-artificio.jpg", original: "P6.fogosdeartificio.gif",
    alt: "Vídeo de fogos de artifício no céu noturno, com explosões em vermelho, azul, branco e verde, em formas de anéis e coração.",
    legenda: "As cores dos fogos vêm de sais metálicos cujos elétrons, excitados pelo calor, emitem luz ao voltar aos níveis de menor energia." },
  lamina: { tipo: "video", src: "midia/lamina-de-ouro.mp4", poster: "midia/lamina-de-ouro.jpg", original: "P7.laminadeouro.gif",
    alt: "Animação 3D do experimento de Rutherford: bloco de chumbo com fonte radioativa, placa com orifício, lâmina de ouro amarela no centro e anteparo verde circular onde surgem pontos de luz.",
    legenda: "Experimento da lâmina de ouro: partículas alfa atravessam a lâmina e marcam o anteparo; poucas são desviadas." },
  balas: { tipo: "imagem", src: "midia/balas-perdidas.jpg", original: "P9.bala.png",
    alt: "Cena noturna de uma rua com um rastro luminoso verde-azulado mostrando a trajetória de uma bala até a parede; um perito usa um tablet e um scanner em tripé.",
    legenda: "Ilustração: perícia de trajetória com marcação fluorescente." },
  tirinha: { tipo: "imagem", src: "midia/eugenia-e-lolita.jpg", original: "P10.eugeneiaelolita.jpg",
    alt: "Tirinha em 3 quadros. Quadro 1: Eugênia diz 'Entendi, então o átomo é um tipo de pudim ou bolo!' e Lolita responde 'Não, Eugênia. É uma cebola.' Quadro 2: o professor diz 'Esqueça o que eu disse, Lolita! Vamos pensar em energia.' Quadro 3: uma aluna diz 'Haaa... Então é só ligar os dois na tomada.'",
    legenda: "Charge usada na UPE 2016." },
  folhaOuro: { tipo: "imagem", src: "midia/folha-de-ouro.png", original: "P13.ouro.png",
    alt: "Esquema do experimento: bloco de chumbo com polônio emite um feixe de partículas alfa, que passa por uma placa de chumbo com orifício e atinge uma lâmina finíssima de ouro. Um papel fotográfico em arco registra a maioria dos pontos em frente à lâmina e alguns pontos desviados para os lados e para trás.",
    legenda: "Montagem do experimento de Rutherford (Geiger e Marsden, 1909–1911)." },
  cores: { tipo: "imagem", src: "midia/cores-pirotecnia.jpg", original: "P16.cores.png",
    alt: "Infográfico 'O Fenômeno da Emissão de Cores em Shows Pirotécnicos'. À esquerda, níveis de energia n = 1 a 4 e um esquema: o elétron absorve o calor da reação, vai ao estado excitado e, ao voltar, emite um fóton de energia específica (cor). À direita, sais e suas cores: vermelho (nitrato ou cloreto de estrôncio), laranja (cloreto de cálcio), amarelo (nitrato de sódio), verde (cloreto de bário), azul (cloreto de cobre) e roxo (mistura de estrôncio e cobre).",
    legenda: "Cores dos fogos e os sais que as produzem." },
  catodicos: { tipo: "video", src: "midia/raios-catodicos.mp4", poster: "midia/raios-catodicos.jpg", original: "P40.raioscatodicos.mp4 e .gif",
    alt: "Animação de um tubo de vidro com gás rarefeito, com um eletrodo negativo (cátodo) à esquerda e um positivo (ânodo) embaixo; ao ligar a fonte, um feixe sai do cátodo e o tubo brilha.",
    legenda: "Tubo de raios catódicos: o feixe sai do cátodo (–). Thomson mostrou que ele é formado por partículas negativas, os elétrons. (Vídeo sem som.)" },
  sequencia: { tipo: "imagem", src: "midia/sequencia-modelos.svg", original: "(figura ausente no original; criada para a auditoria)",
    alt: "Três representações numeradas. I: uma esfera maciça e lisa. II: uma esfera positiva com pequenas cargas negativas espalhadas. III: um núcleo pequeno no centro com elétrons em órbitas circulares ao redor.",
    legenda: "Figura reconstruída: a questão citava 'representações gráficas', mas o original não tinha imagem." }
};

/* Escala de Aura do jogo original (40 degraus), preservada. */
export const AURA_ORIGINAL = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
  150, 200, 250, 300, 350, 400, 450, 500, 600, 750,
  1000, 1250, 1500, 1750, 2000, 2500, 3000, 3500, 4000, 4500,
  5000, 5500, 6000, 7000, 7500, 8000, 8500, 9000, 9500, 10000
];

/* ---------- uma entrada por objeto do array original ---------- */
export const SPEC = {
  1: { id: "q01", eixo: "numeros", rel: ["particulas", "isotopos"], dif: 2, midia: "potassio",
    corrige: { alternativas: { 2: "19 prótons, 19 elétrons e 41 nêutrons." } },
    auditoria: [
      { tipo: "duplicada", nota: "A questão aparecia duas vezes no array (posições 1 e 38), idêntica. Foi mantida uma vez; é por isso que o banco tem 40 questões, uma para cada degrau da escala de Aura." },
      { tipo: "alternativa_repetida", nota: "As alternativas A e C eram idênticas ('19 prótons, 19 elétrons e 22 nêutrons.'). A C foi trocada por '19 prótons, 19 elétrons e 41 nêutrons.', o mesmo distrator da questão do ferro (que usa o número de massa como se fosse de nêutrons)." },
      { tipo: "imagem", nota: "A animação mostra o potássio-39 (n = 20), não o potássio-41 da questão. Mantida com legenda explícita, para não induzir o erro de contar 20 nêutrons." }
    ],
    explicacao: "“Composição nuclear” é o que existe no núcleo: prótons e nêutrons. Z = 19 → 19 prótons; nêutrons = A − Z = 41 − 19 = 22. Os elétrons ficam na eletrosfera, fora do núcleo.",
    porque: [
      "Os números estão certos para o átomo neutro, mas elétrons não fazem parte do núcleo. A pergunta é sobre a composição nuclear.",
      "Elétrons não estão no núcleo, e faltaram os 19 prótons.",
      "41 é o número de massa (A = prótons + nêutrons), não o número de nêutrons. E elétrons não estão no núcleo.",
      "Faltaram os nêutrons, e os elétrons não estão no núcleo.",
      null],
    curiosidade: "O potássio natural tem 93,3% de K-39, 6,7% de K-41 e 0,012% de K-40, que é radioativo e está presente até na banana." },

  2: { id: "q02", eixo: "chama", rel: ["bohr"], dif: 1, midia: "chama",
    explicacao: "No modelo de Rutherford-Bohr, os elétrons ocupam níveis de energia definidos. A chama fornece energia, o elétron salta para um nível mais externo e, ao voltar, libera essa energia como luz de cor característica de cada elemento.",
    porque: [
      "Para Dalton, o átomo é uma esfera maciça e indivisível, sem elétrons: não há como explicar emissão de luz.",
      "Thomson já tinha elétrons, mas sem níveis de energia; o modelo não explica por que cada elemento emite cores específicas.",
      null,
      "O atomismo de Demócrito é filosófico: não descreve estrutura interna do átomo.",
      "Sommerfeld refinou o modelo de Bohr (órbitas elípticas, subníveis). A explicação das cores pelos saltos entre níveis nasce com Bohr, por isso a resposta esperada é Rutherford-Bohr."],
    curiosidade: "Cada elemento tem um espectro de emissão próprio, como uma impressão digital: lítio (vermelho), sódio (amarelo), potássio (lilás), cobre (verde-azulado)." },

  3: { id: "q03", eixo: "thomson", dif: 1, midia: "pudim",
    explicacao: "J. J. Thomson, depois de identificar o elétron (1897), propôs o átomo como uma esfera de carga positiva com elétrons incrustados, neutra no total: o “pudim de passas” (1904).",
    porque: [
      "Dalton propôs o átomo como esfera maciça e indivisível, a “bola de bilhar”.",
      null,
      "Rutherford propôs o modelo nuclear: núcleo pequeno e denso com elétrons ao redor.",
      "Bohr organizou os elétrons em níveis de energia (órbitas estacionárias).",
      "Chadwick descobriu o nêutron (1932); não propôs o pudim de passas."],
    curiosidade: "As “passas” são os elétrons; a “massa do pudim” é a carga positiva espalhada por todo o átomo." },

  4: { id: "q04", eixo: "rutherford", rel: ["particulas"], dif: 3, revisar: true,
    auditoria: [
      { tipo: "conceito", nota: "Alternativas ambíguas: há 'Rutherford' (gabarito) e 'Rutherford-Chadwick'. Rutherford previu o nêutron em 1920 e Chadwick o descobriu em 1932. O gabarito foi mantido porque segue a tradição didática (o nêutron como previsão do modelo de Rutherford; ver apostila Química I, CECIERJ), mas um estudante que conheça a história pode marcar a E com razão. Sugestão ao professor: trocar a alternativa E (por exemplo, por 'Sommerfeld') ou aceitar as duas." },
      { tipo: "duplicada", nota: "Mesmo assunto da questão q12 (variante com outras alternativas). As duas foram mantidas; os modos de revisão não sorteiam as duas juntas." }
    ],
    explicacao: "Rutherford propôs o núcleo atômico (1911) e, em 1920, previu que nele haveria uma partícula sem carga, com massa parecida com a do próton. Chadwick confirmou essa partícula, o nêutron, em 1932. Por isso os livros tratam o nêutron como uma previsão do modelo de Rutherford.",
    porque: [
      "Bohr (1913) tratou da organização dos elétrons em níveis de energia, não do conteúdo do núcleo.",
      "No modelo de Dalton não há partículas subatômicas.",
      "No modelo de Thomson não existe núcleo.",
      null,
      "“Rutherford-Chadwick” aparece em alguns materiais para o modelo nuclear já com o nêutron confirmado. A questão segue a convenção de atribuir a primeira consideração do nêutron ao modelo de Rutherford (previsão de 1920)."],
    curiosidade: "Chadwick recebeu o Nobel de Física de 1935 pela descoberta do nêutron." },

  5: { id: "q05", eixo: "thomson", dif: 1, midia: "pudim",
    explicacao: "No modelo de Thomson, o átomo é uma esfera com carga positiva distribuída e elétrons (cargas negativas) incrustados, de modo que o total é neutro. Foi o primeiro modelo com natureza elétrica.",
    porque: [
      "Orbitais pertencem ao modelo atual (Mecânica Quântica).",
      "Níveis de energia são de Bohr.",
      null,
      "Núcleo e eletrosfera surgem com Rutherford.",
      "Subníveis vêm de Sommerfeld e do modelo atual."],
    curiosidade: "Thomson recebeu o Nobel de Física de 1906 pelos estudos de condução elétrica em gases." },

  6: { id: "q06", eixo: "chama", rel: ["bohr"], dif: 1, midia: "chama",
    explicacao: "A chama fornece energia; elétrons a absorvem e saltam para níveis mais externos (estado excitado). Ao voltar, liberam a energia como luz de comprimento de onda definido, que vemos como uma cor.",
    porque: [
      null,
      "O calor da chama fornece a energia, mas a cor depende do elemento, não da chama.",
      "A cor característica não vem da combustão do material, e sim da emissão de luz pelos elétrons.",
      "Mudar a temperatura não muda a cor característica de cada elemento, que tem comprimentos de onda fixos.",
      "No teste de chama os núcleos não mudam: só os elétrons trocam de nível."],
    curiosidade: "A luz amarela do sódio tem comprimento de onda de cerca de 589 nm, a mesma das antigas lâmpadas de vapor de sódio das ruas." },

  7: { id: "q07", eixo: "bohr", rel: ["chama"], dif: 2, midia: "fogos",
    explicacao: "As cores dos fogos de artifício são explicadas pelo modelo de Bohr: o calor da explosão excita os elétrons dos sais metálicos, que emitem luz de cor característica ao voltar a níveis de menor energia.",
    porque: [
      null,
      "Dalton não considerava elétrons nem níveis de energia.",
      "Thomson tinha elétrons, mas sem níveis de energia definidos.",
      "Rutherford descreveu o núcleo, mas seu modelo não explica as cores de emissão.",
      "Lavoisier formulou a lei de conservação das massas; não propôs modelo atômico."],
    curiosidade: "Sais de estrôncio dão o vermelho, de bário o verde, de sódio o amarelo e de cobre o azul." },

  8: { id: "q08", eixo: "laminaouro", rel: ["rutherford"], dif: 1, midia: "lamina",
    explicacao: "No experimento da lâmina de ouro (Geiger, Marsden e Rutherford, 1909–1911), partículas alfa foram lançadas contra uma lâmina finíssima de ouro, e os desvios revelaram o núcleo atômico.",
    porque: [
      null,
      "Raios catódicos são feixes de elétrons; levaram Thomson à descoberta do elétron.",
      "Difração é um fenômeno ondulatório (raios X, luz), não o experimento com partículas alfa.",
      "Espectros são a luz decomposta em cores; ligados ao modelo de Bohr.",
      "Eletrólise é uma reação química provocada pela corrente elétrica (Faraday)."],
    curiosidade: "A lâmina de ouro tinha cerca de 0,0004 mm, o equivalente a uns mil átomos de espessura." },

  9: { id: "q09", eixo: "chama", rel: ["bohr"], dif: 3, midia: "chama",
    explicacao: "A água de cozimento contém sal (NaCl). Na chama, os elétrons do sódio são excitados e, ao voltar ao estado fundamental, emitem fótons de luz amarela (cerca de 589 nm).",
    porque: [
      "Não há formação de gás cloro nessa situação, e o cloro não produz chama amarela.",
      null,
      "Carboidratos não geram essa cor; a luz amarela é a emissão característica do sódio.",
      "Água e gás de cozinha não formam hidrogênio nessa situação.",
      "Proteínas não emitem luz amarela na chama."],
    curiosidade: "Bastam traços de sódio para a chama ficar amarela: por isso esse teste é tão sensível." },

  10: { id: "q10", eixo: "bohr", rel: ["chama"], dif: 3, midia: "balas",
    corrige: { alternativas: { 3: "Modelo de Dalton-Thomson", 4: "Modelo de Rutherford-Thomson" } },
    auditoria: [{ tipo: "ortografia", nota: "Nos distratores D e E, 'Thompson' foi corrigido para 'Thomson' (J. J. Thomson)." }],
    explicacao: "Corantes fluorescentes absorvem radiação ultravioleta e emitem luz visível quando seus elétrons voltam a níveis de menor energia. O modelo de Rutherford-Bohr (níveis de energia) explica por que uma lâmpada de luz negra (UV) revela as marcas.",
    porque: [
      "Dalton não considerava elétrons nem níveis de energia.",
      "Thomson tinha elétrons, mas sem níveis de energia.",
      null,
      "Não existe um modelo “Dalton-Thomson”: são propostas diferentes e incompatíveis (indivisível × divisível).",
      "Não existe um modelo “Rutherford-Thomson”: Rutherford substituiu o modelo de Thomson."],
    curiosidade: "A fluorescência para assim que a luz UV é desligada; a fosforescência continua brilhando por mais tempo." },

  11: { id: "q11", eixo: "thomson", rel: ["bohr"], dif: 3, midia: "tirinha", fonte: "UPE 2016 (SSA 1, 2º dia, questão 15)",
    corrige: { correta: 2 },
    auditoria: [{ tipo: "gabarito", nota: "Gabarito corrigido de B ('Dalton e Rutherford-Bohr') para C ('Thomson e Rutherford-Bohr'). Na charge, Eugênia compara o átomo a um pudim (modelo de Thomson) e Lolita a uma cebola, em camadas (níveis de energia de Rutherford-Bohr). As alternativas são as da UPE 2016, cuja resposta é a C." }],
    explicacao: "Eugênia fala em “pudim ou bolo”: o modelo de Thomson (pudim de passas). Lolita fala em “cebola”: camadas, ou seja, os níveis de energia do modelo de Rutherford-Bohr.",
    porque: [
      "Dalton não é o pudim (Dalton é a “bola de bilhar”), e a cebola em camadas não combina com Thomson.",
      "O pudim de Eugênia é o modelo de Thomson, não o de Dalton (esfera maciça).",
      null,
      "O modelo quântico não é o pudim; e a cebola (camadas) não é Thomson.",
      "A ordem e os modelos não combinam: o pudim é Thomson e a cebola, Rutherford-Bohr."],
    curiosidade: "No 2º quadro o professor pede para “pensar em energia”: é exatamente o que diferencia o modelo de Bohr." },

  12: { id: "q12", eixo: "rutherford", rel: ["particulas"], dif: 2, varianteDe: "q04",
    explicacao: "Entre as alternativas, só o modelo de Rutherford tem núcleo. Rutherford previu, em 1920, uma partícula neutra no núcleo; Chadwick a descobriu em 1932.",
    porque: [
      "Bohr tratou da distribuição dos elétrons em níveis de energia.",
      "Dalton não admitia partículas subatômicas.",
      "No modelo de Thomson não há núcleo.",
      "Demócrito propôs uma ideia filosófica, sem partículas subatômicas.",
      null],
    curiosidade: "Sem o nêutron, a massa dos núcleos não fechava: o hélio tem 2 prótons, mas massa de cerca de 4 u." },

  13: { id: "q13", eixo: "thomson", rel: ["catodicos"], dif: 2,
    corrige: { alternativas: { 4: "Sommerfeld" } },
    auditoria: [{ tipo: "ortografia", nota: "'Sommerfield' corrigido para 'Sommerfeld' (Arnold Sommerfeld)." }],
    explicacao: "Thomson foi o primeiro a propor um átomo divisível, porque o elétron é uma partícula menor que o átomo e faz parte dele.",
    porque: [
      "Bohr veio depois (1913), quando o átomo já era considerado divisível.",
      "Dalton defendia o átomo indivisível.",
      null,
      "Rutherford (1911) também veio depois de Thomson.",
      "Sommerfeld (1916) ampliou o modelo de Bohr."],
    curiosidade: "A palavra “átomo” vem do grego e significa “indivisível”: o nome ficou, mesmo depois de Thomson." },

  14: { id: "q14", eixo: "laminaouro", rel: ["rutherford"], dif: 3, midia: "folhaOuro",
    explicacao: "Como a maioria das partículas alfa atravessou a lâmina sem desvio, o átomo tem muito espaço vazio. Como poucas foram desviadas ou refletidas, há um núcleo muito pequeno, denso e positivo.",
    porque: [
      null,
      "Essa é a descrição do modelo de Thomson, que o experimento contrariou: ele não explica os grandes desvios.",
      "Troca núcleo por eletrosfera: a eletrosfera é grande e pouco densa.",
      "Inverte as cargas: a carga positiva fica concentrada no núcleo.",
      "“Carga nuclear efetiva” é um conceito posterior, não uma conclusão do experimento."],
    curiosidade: "O núcleo é de 10 mil a 100 mil vezes menor que o átomo: um grão de areia no centro de um estádio." },

  15: { id: "q15", eixo: "thomson", dif: 1, midia: "pudim",
    corrige: { alternativas: { 0: "Bola de Bilhar", 1: "Raios Catódicos" } },
    auditoria: [
      { tipo: "ortografia", nota: "'Bolha de Bilhar' corrigido para 'Bola de Bilhar' e 'Raios Católicos' para 'Raios Catódicos'." },
      { tipo: "conceito", nota: "O enunciado data o modelo de 1898. Thomson já discutia a ideia desde 1897–1899, mas o modelo foi publicado em 1904. O enunciado foi preservado e o feedback esclarece a data." }
    ],
    explicacao: "O modelo de Thomson ficou conhecido como “pudim de passas”: uma massa positiva com elétrons incrustados. Ele foi publicado em 1904, alguns anos depois da descoberta do elétron (1897).",
    porque: [
      "“Bola de bilhar” é a analogia do modelo de Dalton (esfera maciça).",
      "Raios catódicos foram o experimento que revelou o elétron, não o modelo em si.",
      "A imagem é parecida, mas a analogia consagrada é o pudim de passas.",
      null,
      "“Sistema solar” é a analogia do modelo de Rutherford (elétrons girando ao redor do núcleo)."],
    curiosidade: "Thomson foi o primeiro modelo atômico a explicar a natureza elétrica da matéria." },

  16: { id: "q16", eixo: "chama", rel: ["bohr"], dif: 2, midia: "chama", varianteDe: "q06",
    explicacao: "Os íons da amostra absorvem energia da chama; seus elétrons saltam para níveis mais externos e, ao retornar, liberam essa energia na forma de luz de cor característica.",
    porque: [
      null,
      "A alça (platina ou níquel-cromo) é escolhida justamente por não colorir a chama.",
      "A mistura com o ar não define a cor; a cor é do elemento presente na amostra.",
      "O oxigênio do ambiente mantém a chama, mas não determina a cor característica.",
      "A temperatura ambiente não influencia a cor emitida."],
    curiosidade: "Antes da espectroscopia moderna, o teste de chama era uma das formas mais rápidas de identificar metais." },

  17: { id: "q17", eixo: "bohr", rel: ["chama"], dif: 2, midia: "cores", varianteDe: "q07",
    auditoria: [{ tipo: "imagem", nota: "O infográfico original tinha um trecho de texto corrompido em inglês ('absorbat therção absorbat energir from a pyrotecnic reaction'). Na versão otimizada, esse trecho foi coberto pela legenda correta em português; o arquivo original está em originais/P16.cores.png." }],
    explicacao: "Niels Bohr (1913) propôs que os elétrons ocupam níveis de energia definidos. Ao ganhar energia, o elétron vai para um nível mais externo; ao voltar, emite um fóton de energia específica, ou seja, de cor definida.",
    porque: [
      null,
      "Dalton não considerava elétrons.",
      "J. J. Thomson (Joseph John Thomson) não propôs níveis de energia.",
      "Rutherford descreveu o núcleo, mas não os níveis de energia.",
      "Sommerfeld ampliou o modelo de Bohr depois; a explicação original das emissões é de Bohr."],
    curiosidade: "O azul é a cor mais difícil de obter nos fogos: depende de compostos de cobre em uma faixa estreita de temperatura." },

  18: { id: "q18", eixo: "atomismo", rel: ["dalton"], dif: 3,
    explicacao: "John Dalton (1803–1808) retomou a ideia dos átomos indivisíveis e imutáveis e a transformou em teoria científica, apoiada nas leis das combinações químicas.",
    porque: [
      "Boyle ajudou a definir elemento químico, mas não formulou a teoria atômica moderna.",
      null,
      "Lavoisier formulou a lei de conservação das massas, não uma teoria atômica.",
      "Bohr trabalhou com átomos divisíveis, com elétrons em níveis.",
      "Thomson mostrou que o átomo é divisível."],
    curiosidade: "Dalton também estudou o daltonismo, condição que ele próprio tinha e que leva o seu nome." },

  19: { id: "q19", eixo: "dalton", rel: ["thomson", "bohr"], dif: 2, midia: "sequencia",
    auditoria: [{ tipo: "texto_apoio", nota: "O enunciado cita 'representações gráficas', mas o original não tinha imagem. Foi criada uma figura simples (I: esfera maciça; II: esfera positiva com elétrons; III: núcleo com elétrons em órbitas), coerente com o gabarito. Confira se corresponde à figura da fonte original." }],
    explicacao: "A sequência histórica clássica é: Dalton (1808, esfera maciça) → Thomson (1904, pudim de passas) → Rutherford-Bohr (1911–1913, núcleo e níveis de energia).",
    porque: [
      "A figura I é a esfera maciça de Dalton, não o modelo de Thomson.",
      "A ordem está invertida: Rutherford-Bohr é o mais recente dos três.",
      "A figura II é o pudim de Thomson e a III, o átomo com órbitas.",
      null,
      "A figura I é a esfera maciça de Dalton, não o modelo de Bohr."],
    curiosidade: "Cada modelo não “apagou” o anterior: aproveitou o que funcionava e corrigiu o que os experimentos contrariavam." },

  20: { id: "q20", eixo: "atomismo", dif: 1,
    explicacao: "Leucipo e seu discípulo Demócrito (século V a.C.) defenderam que tudo é formado por átomos indivisíveis e pelo vazio. Era uma ideia filosófica, sem experimentos.",
    porque: [
      "Proust formulou a lei das proporções constantes (1799).",
      "Lavoisier formulou a lei de conservação das massas (século XVIII).",
      "Thomson propôs o átomo divisível, com elétrons (século XX).",
      null,
      "Rutherford propôs o modelo nuclear (1911)."],
    curiosidade: "Aristóteles discordava dos atomistas, e sua opinião prevaleceu por quase dois mil anos." },

  21: { id: "q21", eixo: "catodicos", rel: ["thomson"], dif: 3,
    explicacao: "Com os raios catódicos, Thomson (1897) mostrou que o feixe é formado por partículas negativas, com razão carga/massa fixa, presentes em qualquer material: o elétron. O átomo passou a ser considerado divisível.",
    porque: [
      "Os raios X (Röntgen, 1895) não comprovaram o elétron.",
      "Millikan, com as gotículas de óleo (1909), mediu a carga do elétron; isso não originou o conceito de orbital.",
      "Os experimentos com partículas alfa revelaram o núcleo (Rutherford).",
      null,
      "Os espectros do hidrogênio levaram aos níveis de energia (Bohr), não à comprovação do elétron."],
    curiosidade: "As antigas TVs de tubo funcionavam com um feixe de raios catódicos varrendo a tela." },

  22: { id: "q22", eixo: "dalton", rel: ["isotopos"], dif: 4,
    corrige: { contexto: "<p>Postulados da teoria atômica de Dalton:</p><ol type=\"I\"><li>Toda matéria é formada por átomos, partículas maciças e indivisíveis.</li><li>Átomos de um mesmo elemento químico são idênticos entre si, inclusive na massa.</li><li>Átomos de elementos diferentes têm massas e propriedades diferentes.</li><li>As substâncias compostas se formam pela combinação de átomos em proporções fixas de números inteiros e pequenos.</li><li>Nas reações químicas, os átomos não são criados nem destruídos: apenas se rearranjam.</li></ol>" },
    auditoria: [{ tipo: "texto_apoio", nota: "O enunciado cita 'postulados descritos', mas o original não trazia a lista. Os postulados foram escritos na ordem clássica dos livros didáticos, com o II sobre átomos idênticos, coerente com o gabarito. Confira com a fonte original." }],
    explicacao: "Isótopos são átomos do mesmo elemento (mesmo número de prótons) com massas diferentes (números de nêutrons diferentes). Isso contraria o postulado II, segundo o qual todos os átomos de um elemento seriam idênticos, inclusive na massa.",
    porque: [
      "O postulado I (indivisibilidade) foi contrariado pela descoberta do elétron, não pelos isótopos.",
      null,
      "O postulado III continua válido na essência: elementos diferentes têm átomos diferentes.",
      "O postulado IV (proporções fixas) continua válido para as substâncias compostas.",
      "O postulado V continua válido para as reações químicas (não para as nucleares)."],
    curiosidade: "Os isótopos foram nomeados por Frederick Soddy em 1913: “iso” (mesmo) + “topos” (lugar) na tabela periódica." },

  23: { id: "q23", eixo: "laminaouro", rel: ["rutherford"], dif: 3, midia: "lamina",
    explicacao: "Como só uma pequena fração das partículas alfa sofreu grandes desvios, a região que as desvia (o núcleo) tem diâmetro muito pequeno em comparação ao átomo.",
    porque: [
      "Se o átomo fosse maciço e rígido, a maioria das partículas seria barrada ou desviada.",
      "Essa é a ideia de Thomson, que não explica os grandes desvios.",
      "Partículas alfa são positivas, como o núcleo: há repulsão, não atração.",
      null,
      "Elétrons têm massa cerca de 7 300 vezes menor que a da partícula alfa; não causariam os grandes desvios."],
    curiosidade: "Rutherford comparou: foi como disparar um projétil de canhão contra uma folha de papel e vê-lo voltar." },

  24: { id: "q24", eixo: "laminaouro", rel: ["rutherford"], dif: 3, varianteDe: "q14",
    auditoria: [{ tipo: "duplicada", nota: "Mesma pergunta da q14 (sem a figura) e quase as mesmas alternativas. Mantida como variante; os modos de revisão não sorteiam as duas juntas." }],
    explicacao: "A maioria das partículas atravessou sem desvio (muito espaço vazio) e poucas foram desviadas ou refletidas (núcleo pequeno, denso e positivo).",
    porque: [
      null,
      "Descreve o modelo de Thomson, contrariado pelo experimento.",
      "A eletrosfera é grande e pouco densa; o denso é o núcleo.",
      "As cargas estão invertidas: o positivo fica no núcleo.",
      "Massa uniformemente distribuída é a ideia de Thomson; os desvios mostram a massa concentrada no núcleo."],
    curiosidade: "Geiger e Marsden contaram os pontos de luz um a um, no escuro, olhando por um microscópio." },

  25: { id: "q25", eixo: "thomson", dif: 4,
    explicacao: "A limpeza por indução eletrostática depende de cargas elétricas positivas e negativas na matéria. O primeiro modelo a admitir essas cargas foi o de Thomson.",
    porque: [
      null,
      "Rutherford também tem cargas, mas a pergunta pede quem explicou primeiro (“inicialmente”): Thomson.",
      "Bohr veio depois e tratou de níveis de energia.",
      "Para Dalton, o átomo não tinha cargas elétricas.",
      "Sommerfeld é posterior e tratou de órbitas elípticas."],
    curiosidade: "A eletrização por atrito, conhecida desde a Grécia antiga com o âmbar, só foi explicada depois que o elétron foi descoberto." },

  26: { id: "q26", eixo: "atomismo", rel: ["dalton"], dif: 3, varianteDe: "q18",
    auditoria: [{ tipo: "duplicada", nota: "Versão resumida da q18 (mesmas alternativas e gabarito). Mantida como variante." }],
    explicacao: "Dalton retomou a ideia dos átomos indivisíveis e imutáveis, agora com base em experimentos e nas leis das combinações químicas.",
    porque: [
      "Boyle contribuiu com o conceito de elemento, mas não com a teoria atômica.",
      null,
      "Lavoisier formulou a conservação das massas.",
      "Bohr trabalhou com átomos divisíveis.",
      "Thomson mostrou que o átomo é divisível."],
    curiosidade: "Dalton era professor de escola e fez muitas medições do tempo (meteorologia) ao longo da vida." },

  27: { id: "q27", eixo: "thomson", rel: ["catodicos"], dif: 2, varianteDe: "q13",
    auditoria: [{ tipo: "duplicada", nota: "Versão resumida da q13. Mantida como variante." }],
    explicacao: "Com a descoberta do elétron, Thomson foi o primeiro a propor um átomo formado por partes menores: um átomo divisível.",
    porque: [
      "Bohr é posterior a Thomson.",
      "Dalton defendia o átomo indivisível.",
      null,
      "Rutherford é posterior a Thomson.",
      "Schrödinger (1926) é do modelo quântico, bem posterior."],
    curiosidade: "Thomson foi orientador de Rutherford no laboratório Cavendish, em Cambridge." },

  28: { id: "q28", eixo: "dalton", rel: ["thomson"], dif: 4,
    explicacao: "Para Dalton, o átomo era indivisível. As descobertas do fim do século XIX (radioatividade e elétron) mostraram que ele tinha partes, e o modelo de Thomson sucedeu o de Dalton.",
    porque: [
      null,
      "Núcleo positivo e eletrosfera surgem com Rutherford.",
      "Dalton não considerava níveis nem orbitais de energia.",
      "A ordem está invertida: Dalton (1808) veio antes de Rutherford (1911).",
      "O núcleo denso foi proposto por Rutherford, não por Thomson."],
    curiosidade: "A radioatividade foi descoberta por Becquerel em 1896, um ano antes do elétron." },

  29: { id: "q29", eixo: "rutherford", dif: 3,
    auditoria: [{ tipo: "texto_apoio", nota: "O poema citado não está no original. A questão continua respondível pela descrição (núcleo central com elétrons ao redor), mas vale incluir o poema se a fonte for encontrada." }],
    explicacao: "Um núcleo central com elétrons ao redor (a “névoa”) é a imagem do modelo de Rutherford: núcleo pequeno e denso e uma eletrosfera grande.",
    porque: [
      "Bohr também tem núcleo, mas o centro da ideia dele são os níveis de energia definidos.",
      null,
      "O modelo de Thomson não tem núcleo.",
      "O modelo de Dalton não tem núcleo nem elétrons.",
      "Sommerfeld trata de órbitas elípticas e subníveis."],
    curiosidade: "A palavra “névoa” lembra a nuvem eletrônica do modelo atual, que veio depois, nos anos 1920." },

  30: { id: "q30", eixo: "bohr", rel: ["chama", "catodicos"], dif: 4,
    explicacao: "No tubo com gás rarefeito, elétrons acelerados colidem com os átomos de neônio e excitam seus elétrons; ao voltar a níveis de menor energia, eles emitem luz vermelho-alaranjada. O modelo de Rutherford-Bohr explica essa emissão.",
    porque: [
      null,
      "Dalton não considerava elétrons nem níveis de energia.",
      "Dalton não explica emissão de luz.",
      "Nenhum dos dois modelos tem níveis de energia.",
      "Thomson explica a natureza elétrica do feixe, mas a emissão de luz de cor definida é explicada pelos níveis de Bohr."],
    curiosidade: "Só o neônio dá o vermelho-alaranjado; os letreiros de outras cores usam outros gases ou tubos com pó fluorescente." },

  31: { id: "q31", eixo: "bohr", dif: 1,
    explicacao: "Bohr (1913) propôs que o elétron gira em órbitas estacionárias, de energia fixa (quantizada), e só emite ou absorve energia ao saltar de uma órbita para outra.",
    porque: [
      "Dalton não considerava elétrons.",
      "Thomson não propôs níveis de energia.",
      "Rutherford não explicou por que o elétron não perde energia e cai no núcleo; foi isso que Bohr resolveu.",
      null,
      "Demócrito propôs uma ideia filosófica."],
    curiosidade: "Bohr recebeu o Nobel de Física de 1922." },

  32: { id: "q32", eixo: "atual", dif: 2,
    explicacao: "No modelo atual, não se fala em trajetória definida do elétron: fala-se em orbital, a região onde é maior a probabilidade de encontrá-lo (Schrödinger, 1926, e o princípio da incerteza de Heisenberg).",
    porque: [
      "Órbitas elípticas são de Sommerfeld.",
      null,
      "O pudim de passas é o modelo de Thomson.",
      "A esfera maciça é o modelo de Dalton.",
      "Os orbitais seguem regras bem definidas (números quânticos)."],
    curiosidade: "Um orbital comporta no máximo dois elétrons, com spins opostos (princípio de exclusão de Pauli)." },

  33: { id: "q33", eixo: "particulas", dif: 1,
    explicacao: "O próton tem carga positiva e fica no núcleo, junto com os nêutrons.",
    porque: [
      "O elétron tem carga negativa e fica na eletrosfera.",
      "O nêutron não tem carga.",
      null,
      "O pósitron tem carga positiva, mas é a antipartícula do elétron e não faz parte do núcleo.",
      "O neutrino não tem carga e quase não tem massa."],
    curiosidade: "A massa do próton é cerca de 1 836 vezes a do elétron." },

  34: { id: "q34", eixo: "particulas", dif: 1,
    explicacao: "O nêutron não tem carga elétrica e tem massa muito parecida com a do próton (um pouco maior).",
    porque: [
      "O elétron tem carga negativa e massa muito menor.",
      null,
      "O próton tem carga positiva.",
      "O fóton é uma partícula de luz, sem massa de repouso.",
      "O pósitron tem carga positiva e a massa do elétron."],
    curiosidade: "Fora do núcleo, um nêutron livre se desintegra em cerca de 15 minutos." },

  35: { id: "q35", eixo: "numeros", dif: 1,
    explicacao: "O número atômico (Z) é o número de prótons do núcleo. Ele identifica o elemento químico.",
    porque: [
      "O número de nêutrons é n = A − Z.",
      null,
      "Os elétrons de valência dependem da distribuição eletrônica, não definem Z.",
      "A massa (aproximada) é dada pelo número de massa A.",
      "Prótons e nêutrons juntos (nucleons) somam o número de massa A."],
    curiosidade: "Moseley mostrou em 1913 que a tabela periódica deve ser ordenada por Z, não pela massa." },

  36: { id: "q36", eixo: "numeros", dif: 1,
    explicacao: "O número de massa (A) é a soma de prótons e nêutrons: A = Z + n. Os elétrons têm massa desprezível.",
    porque: [
      "Elétrons têm massa desprezível e não entram no cálculo de A.",
      null,
      "Faltaram os prótons, e os elétrons não entram.",
      "Faltaram os prótons.",
      "Massa e carga não se somam; A é uma contagem de partículas do núcleo."],
    curiosidade: "A é sempre um número inteiro; a massa atômica da tabela (ex.: 39,098 para o K) é uma média dos isótopos." },

  37: { id: "q37", eixo: "isotopos", rel: ["numeros"], dif: 4,
    corrige: { alternativas: { 4: "27 - 29 - 33" } },
    auditoria: [{ tipo: "alternativa_repetida", nota: "As alternativas D e E eram idênticas ('60 - 27 - 35'). A E foi trocada por '27 - 29 - 33', que testa a confusão entre cátion (perde elétrons) e ânion (ganha elétrons)." }],
    explicacao: "Co²⁺ com Z = 27 e A = 60: prótons = 27; elétrons = 27 − 2 = 25 (o cátion bivalente perdeu 2 elétrons); nêutrons = 60 − 27 = 33.",
    porque: [
      "27 elétrons é o átomo neutro, e o número de nêutrons está errado (60 − 27 = 33).",
      null,
      "60 é o número de massa, não o de prótons; e 29 elétrons seria um ânion.",
      "60 é o número de massa, não o de prótons.",
      "29 elétrons seria um ânion (ganhou 2 elétrons). O cátion Co²⁺ perdeu 2: tem 25."],
    curiosidade: "O cobalto-60 emite radiação gama e tem meia-vida de cerca de 5,3 anos; foi usado nas “bombas de cobalto” da radioterapia." },

  38: { merge: 1 },

  39: { id: "q38", eixo: "numeros", rel: ["particulas"], dif: 2,
    explicacao: "Composição nuclear: prótons e nêutrons. Z = 26 → 26 prótons; nêutrons = 56 − 26 = 30. Elétrons ficam fora do núcleo.",
    porque: [
      "Os números valem para o átomo neutro, mas elétrons não ficam no núcleo.",
      "Elétrons não estão no núcleo, e faltaram os prótons.",
      "56 é o número de massa, não o de nêutrons.",
      "Faltaram os nêutrons, e elétrons não são nucleares.",
      null],
    curiosidade: "O ferro-56 é um dos núcleos mais estáveis que existem e é o isótopo mais abundante do ferro (cerca de 92%)." },

  40: { id: "q39", eixo: "isotopos", rel: ["numeros"], dif: 3,
    explicacao: "Al³⁺ com Z = 13 e A = 27: prótons = 13; nêutrons = 27 − 13 = 14; elétrons = 13 − 3 = 10 (o cátion trivalente perdeu 3 elétrons).",
    porque: [
      null,
      "13 elétrons é o átomo neutro; o íon Al³⁺ perdeu 3.",
      "Prótons e elétrons foram trocados.",
      "16 prótons seria outro elemento (enxofre).",
      "Nêutrons = 27 − 13 = 14, não 13."],
    curiosidade: "O alumínio natural tem um único isótopo estável, o alumínio-27." },

  41: { id: "q40", eixo: "catodicos", rel: ["thomson"], dif: 1, midia: "catodicos",
    explicacao: "J. J. Thomson (1897) mostrou que os raios catódicos são partículas negativas, muito mais leves que o átomo: os elétrons.",
    porque: [
      "Dalton propôs o átomo indivisível, sem elétrons.",
      null,
      "Rutherford descobriu o núcleo.",
      "Bohr propôs os níveis de energia.",
      "Chadwick descobriu o nêutron (1932)."],
    curiosidade: "Thomson mediu a razão carga/massa do elétron desviando o feixe com campos elétricos e magnéticos." }
};
