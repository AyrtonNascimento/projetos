/* RadioLab 3D · questões autorais do banco (V8.0, seção 30). Sem DOM.
   Escritas para o RadioLab: nenhuma é de prova oficial, e nenhuma é atribuída a exame ou instituição.
   Meias-vidas citadas vêm da base do IAEA (dados/nuclideos.json); os testes conferem cada uma.
   Toda questão aguarda a revisão da equipe (campo rev). Na múltipla escolha, a primeira alternativa é a certa: quem mostra embaralha. */
import { REVISAO } from "./temas.js";

const Q = [];
const au = o => Q.push({ rev: REVISAO.aguardando, origem: "autoral", ...o });
const hab = {
  estrutura: "Relacionar A, Z e N na notação de um nuclídeo.",
  emissoes: "Comparar a natureza, a carga, a massa e o poder de penetração das radiações α, β e γ.",
  equacoes: "Escrever e balancear equações nucleares.",
  series: "Reconhecer as séries radioativas naturais e seus produtos finais.",
  meiavida: "Usar a meia-vida para prever a quantidade restante e o tempo de decaimento.",
  conceitos: "Diferenciar os conceitos básicos de radioatividade e suas unidades.",
  aplicacoes: "Avaliar potencialidades e riscos das aplicações das radiações.",
  graficos: "Ler e interpretar gráficos de decaimento.",
  investigacao: "Planejar e analisar uma investigação científica.",
  protecao: "Aplicar os princípios de tempo, distância e blindagem."
};
/* múltipla escolha: certa, depois [texto, categoria de erro, justificativa] de cada distrator */
function M(id, tema, nivel, enun, certa, erradas, res, ajudas, ref, extra = {}){
  au({ id, tema, nivel, formato: "multipla", objetivo: extra.objetivo || res.split(". ")[0] + ".", habilidade: hab[tema], enun,
    op: [certa, ...erradas.map(e => e[0])], c: 0, cats: [null, ...erradas.map(e => e[1])], dis: [null, ...erradas.map(e => e[2])], res, ajudas, ref, ...extra });
}
/* verdadeiro ou falso: a ordem das opções é fixa */
function VF(id, tema, nivel, enun, verdadeira, cat, disErro, res, ajudas, ref){
  au({ id, tema, nivel, formato: "vf", fixa: true, objetivo: "Julgar uma afirmação sobre " + temaCurto[tema] + ".", habilidade: hab[tema], enun,
    op: ["Verdadeiro", "Falso"], c: verdadeira ? 0 : 1, cats: verdadeira ? [null, cat] : [cat, null], dis: verdadeira ? [null, disErro] : [disErro, null], res, ajudas, ref });
}
const temaCurto = { estrutura: "a estrutura do núcleo", emissoes: "as emissões", equacoes: "as equações nucleares", series: "as séries radioativas", meiavida: "a meia-vida",
  conceitos: "os conceitos de radioatividade", aplicacoes: "as aplicações", graficos: "gráficos de decaimento", investigacao: "o método científico", protecao: "a proteção radiológica" };
const P = (id, tema, nivel, enun, aceitas, cat, dis, res, ajudas, ref) => au({ id, tema, nivel, formato: "preenchimento", objetivo: "Completar uma frase com o termo científico correto.", habilidade: hab[tema], enun, aceitas, cat, dis, res, ajudas, ref });
const A = (id, tema, nivel, enun, pares, cat, dis, res, ajudas, ref) => au({ id, tema, nivel, formato: "associacao", objetivo: "Associar cada termo à sua descrição.", habilidade: hab[tema], enun, pares, cat, dis, res, ajudas, ref });
const O = (id, tema, nivel, enun, ordem, cat, dis, res, ajudas, ref) => au({ id, tema, nivel, formato: "ordenacao", objetivo: "Pôr elementos na ordem correta.", habilidade: hab[tema], enun, ordem, cat, dis, res, ajudas, ref });
const C = (id, tema, nivel, enun, resp, erros, res, ajudas, ref) => au({ id, tema, nivel, formato: "calculo", objetivo: "Resolver um problema numérico passo a passo.", habilidade: hab[tema], enun, resp, erros, res, ajudas, ref });
const Dc = (id, tema, nivel, enun, esperada, criterios, ajudas, ref) => au({ id, tema, nivel, formato: "discursiva", objetivo: "Argumentar por escrito com base em evidências.", habilidade: hab[tema], enun, esperada, criterios, res: esperada, ajudas, ref });

/* ============ Conceitos fundamentais ============ */
M("a-001", "conceitos", 1, "O que é a radioatividade?", "A emissão espontânea de partículas ou de radiação por núcleos instáveis",
  [["A emissão de luz por qualquer material aquecido", "identificacao", "Isso é emissão térmica (incandescência); não envolve o núcleo."],
   ["A reação química entre dois elementos radioativos", "identificacao", "A radioatividade é um fenômeno do núcleo, não uma reação química entre elementos."],
   ["A passagem de corrente elétrica por um metal", "identificacao", "Corrente elétrica é movimento de elétrons; não tem relação com núcleos instáveis."]],
  "A radioatividade é a emissão espontânea de partículas (α, β) ou de radiação (γ) por núcleos instáveis, que assim se transformam.",
  ["Pense em onde acontece: na eletrosfera ou no núcleo?", "A palavra-chave é ‘espontânea’: ninguém precisa provocar.", "O núcleo instável emite algo e se transforma em outro."], ["cnen", "atkins"]);
M("a-002", "conceitos", 1, "Qual é a unidade do Sistema Internacional para a atividade de uma amostra radioativa?", "Becquerel (Bq)",
  [["Sievert (Sv)", "identificacao", "O sievert mede a dose efetiva (o efeito biológico), não a atividade."],
   ["Gray (Gy)", "identificacao", "O gray mede a dose absorvida (energia por massa)."],
   ["Joule (J)", "identificacao", "O joule é unidade de energia."]],
  "Um becquerel é um decaimento por segundo. É a unidade de atividade no SI.",
  ["Atividade conta decaimentos por tempo.", "A unidade leva o nome do descobridor da radioatividade.", "1 Bq = 1 decaimento por segundo."], ["cnen", "okuno"]);
M("a-003", "conceitos", 2, "O que a atividade de uma amostra radioativa mede?", "Quantos núcleos decaem por segundo",
  [["A energia que cada partícula carrega", "identificacao", "Energia é outra grandeza, medida em joules ou elétron-volts."],
   ["Quanto tempo a amostra leva para acabar", "meiavida", "A amostra não ‘acaba’ num tempo definido; a meia-vida é outra grandeza."],
   ["A massa total da amostra", "massa", "Massa é medida em gramas; a atividade depende da quantidade e da meia-vida, mas não é a massa."]],
  "A atividade é o número de decaimentos por unidade de tempo; no SI, em becquerel (1 Bq = 1 decaimento por segundo).",
  ["Pense num contador de cliques por segundo.", "A unidade é o becquerel.", "Mais núcleos ou meia-vida mais curta: atividade maior."], ["okuno", "krane"]);
M("a-004", "conceitos", 2, "Por que a radiação α, β e γ é chamada de ionizante?", "Porque tem energia suficiente para arrancar elétrons de átomos e moléculas",
  [["Porque é formada só de íons", "emissao", "Só a α é uma partícula com carga; γ não tem carga e também é ionizante."],
   ["Porque transforma o material atingido em radioativo", "identificacao", "Ionizar é arrancar elétrons; a radiação α, β e γ não torna o material radioativo."],
   ["Porque só existe dentro de reatores", "identificacao", "Há radiação ionizante natural em todo lugar (rochas, ar, raios cósmicos)."]],
  "Radiação ionizante é a que transfere energia suficiente para arrancar elétrons, formando íons. É isso que pode danificar moléculas como o DNA.",
  ["Ionizar = formar íons.", "Um átomo vira íon quando perde ou ganha elétrons.", "A energia da radiação arranca elétrons."], ["okuno", "cnen"]);
M("a-005", "conceitos", 3, "Qual destes fatores muda a meia-vida de um radionuclídeo?", "Nenhum deles: a meia-vida é uma propriedade do núcleo",
  [["Aquecer a amostra", "meiavida", "A temperatura muda reações químicas, mas não a meia-vida do decaimento α ou β⁻."],
   ["Aumentar a pressão", "meiavida", "A pressão não altera a estabilidade do núcleo."],
   ["Usar uma amostra maior", "meiavida", "Com mais núcleos, a atividade aumenta, mas a fração que decai em cada meia-vida é a mesma."]],
  "A meia-vida depende do núcleo; temperatura, pressão, quantidade e ligações químicas praticamente não a alteram.",
  ["O decaimento acontece dentro do núcleo.", "A química mexe com os elétrons de fora.", "Uma amostra de 1 g ou de 1 kg do mesmo nuclídeo tem a mesma meia-vida."], ["krane", "brown"]);
M("a-006", "conceitos", 3, "Um núcleo de ²²²Rn está numa amostra há muito tempo e ainda não decaiu. O que se pode dizer sobre ele?", "Ele tem a mesma chance de decair no próximo segundo que um núcleo recém-formado",
  [["Ele está prestes a decair, porque já ‘envelheceu’", "meiavida", "Núcleos não envelhecem: a chance de decair por segundo é constante."],
   ["Ele nunca vai decair", "meiavida", "Todo núcleo de ²²²Rn é instável; só não se sabe quando vai decair."],
   ["Ele já não é mais radioativo", "identificacao", "Enquanto não decai, ele continua sendo ²²²Rn, instável."]],
  "O decaimento é aleatório e sem memória: a probabilidade de decair por unidade de tempo não depende da idade do núcleo.",
  ["Pense num dado: tirar 6 não fica mais provável depois de vários lançamentos sem 6.", "A meia-vida descreve muitos núcleos, não um só.", "Cada núcleo tem chance constante por segundo."], ["krane", "okuno"]);
M("a-007", "conceitos", 2, "Qual é a diferença entre dose absorvida e dose efetiva?", "A dose absorvida é a energia por massa (Gy); a efetiva considera o tipo de radiação e o órgão atingido (Sv)",
  [["São a mesma grandeza com nomes diferentes", "identificacao", "Têm unidades e significados diferentes: gray e sievert."],
   ["A dose absorvida é medida em becquerel", "identificacao", "O becquerel mede atividade da fonte, não dose no corpo."],
   ["A dose efetiva só vale para radiação γ", "emissao", "Ela vale para todos os tipos de radiação, com pesos diferentes."]],
  "Gray (Gy) = joule por quilograma de energia absorvida. Sievert (Sv) pondera o tipo de radiação e a sensibilidade de cada tecido.",
  ["Uma unidade mede energia por massa; a outra, o efeito provável.", "Gy e Sv.", "α causa mais dano que γ com a mesma energia absorvida."], ["icrp103", "okuno"]);
M("a-008", "conceitos", 1, "Quem descobriu a radioatividade, em 1896, ao estudar sais de urânio?", "Henri Becquerel",
  [["Marie Curie", "identificacao", "Marie Curie estudou o fenômeno logo depois, deu o nome ‘radioatividade’ e descobriu o polônio e o rádio (1898)."],
   ["Ernest Rutherford", "identificacao", "Rutherford classificou as radiações α e β (1899) e propôs o núcleo atômico (1911)."],
   ["James Chadwick", "identificacao", "Chadwick descobriu o nêutron em 1932."]],
  "Becquerel percebeu, em 1896, que sais de urânio velavam chapas fotográficas mesmo no escuro.",
  ["Foi um físico francês.", "A unidade de atividade leva o nome dele.", "Ele usou chapas fotográficas."], ["nobel"]);
VF("a-009", "conceitos", 1, "A radioatividade é um fenômeno que acontece no núcleo do átomo.", true, "identificacao", "Ela acontece no núcleo; a eletrosfera só participa em processos como a captura eletrônica.",
  "Verdadeiro. São os núcleos instáveis que emitem partículas ou radiação.", ["Onde ficam prótons e nêutrons?", "A química mexe com os elétrons.", "α, β e γ saem do núcleo."], ["cnen"]);
VF("a-010", "conceitos", 2, "Depois de duas meias-vidas, toda a amostra radioativa terá decaído.", false, "meiavida", "Depois de duas meias-vidas resta 1/4; a cada meia-vida cai pela metade, nunca chega a zero de uma vez.",
  "Falso. Resta 1/2 × 1/2 = 1/4 dos núcleos.", ["Metade da metade…", "1 → 1/2 → 1/4.", "Duas meias-vidas não somam ‘duas metades’."], ["brown"]);
VF("a-011", "conceitos", 2, "Todo material radioativo brilha no escuro.", false, "identificacao", "A radiação α, β e γ é invisível; o brilho de alguns objetos vem de tintas fosforescentes.",
  "Falso. A radiação ionizante é invisível ao olho; só detectores a revelam.", ["Você enxerga raios X?", "Detectores são necessários.", "O brilho de ponteiros antigos vem de uma tinta estimulada pela radiação, não da radiação em si."], ["cnen", "okuno"]);
VF("a-012", "conceitos", 3, "O sievert é usado para comparar o risco biológico de exposições a tipos diferentes de radiação.", true, "identificacao", "É exatamente para isso que a dose efetiva (Sv) foi criada.",
  "Verdadeiro. A dose efetiva pondera o tipo de radiação e a sensibilidade de cada órgão.", ["Gy ou Sv?", "Uma delas leva em conta o tipo de radiação.", "A dose efetiva é a usada nos limites de proteção."], ["icrp103"]);
P("a-013", "conceitos", 1, "O tempo para que metade dos núcleos de uma amostra decaia chama-se ________.", ["meia-vida", "meia vida", "meiavida", "periodo de semidesintegracao"], "meiavida",
  "É a meia-vida (também chamada período de semidesintegração).", "Meia-vida é o tempo para metade dos núcleos decair.", ["‘Meia’ = metade.", "É um tempo.", "Começa com ‘meia’."], ["brown"]);
P("a-014", "conceitos", 2, "A unidade de atividade do SI, igual a um decaimento por segundo, é o ________.", ["becquerel", "bq", "becquerels"], "identificacao",
  "É o becquerel (Bq).", "1 Bq = 1 decaimento por segundo.", ["Homenageia um cientista francês.", "Símbolo: Bq.", "Começa com B."], ["okuno"]);
P("a-015", "conceitos", 3, "A unidade de dose efetiva, usada nos limites de proteção, é o ________.", ["sievert", "sv", "sieverts"], "identificacao",
  "É o sievert (Sv).", "Sievert (Sv) é a unidade de dose efetiva.", ["Não é o gray.", "Símbolo: Sv.", "Homenageia um físico sueco."], ["icrp103"]);
A("a-016", "conceitos", 2, "Associe cada unidade à grandeza que ela mede.", [["Becquerel (Bq)", "Atividade da fonte"], ["Gray (Gy)", "Dose absorvida"], ["Sievert (Sv)", "Dose efetiva"], ["Elétron-volt (eV)", "Energia de uma partícula"]], "identificacao",
  "Cada unidade mede uma grandeza diferente; trocar Bq por Sv, por exemplo, confunde a fonte com o efeito no corpo.", "Bq → atividade; Gy → dose absorvida; Sv → dose efetiva; eV → energia.",
  ["Atividade é sobre a fonte.", "Gy e Sv são sobre o corpo.", "eV é uma unidade pequena de energia."], ["okuno", "icrp103"]);
A("a-017", "conceitos", 3, "Associe cada cientista à sua contribuição.", [["Henri Becquerel", "Radioatividade do urânio (1896)"], ["Marie e Pierre Curie", "Descoberta do polônio e do rádio (1898)"], ["Ernest Rutherford", "Classificação das radiações α e β (1899)"], ["James Chadwick", "Descoberta do nêutron (1932)"], ["Lise Meitner e Otto Hahn", "Fissão nuclear (1938)"]], "identificacao",
  "As datas ajudam: cada descoberta abriu caminho para a seguinte.", "Becquerel → urânio; Curie → polônio e rádio; Rutherford → α e β; Chadwick → nêutron; Meitner e Hahn → fissão.",
  ["A primeira descoberta é de 1896.", "O nêutron foi a última partícula do núcleo a ser descoberta.", "A fissão foi explicada às vésperas da Segunda Guerra."], ["nobel"]);
O("a-018", "conceitos", 3, "Ponha as descobertas na ordem cronológica.", ["Becquerel: radioatividade do urânio", "Marie e Pierre Curie: polônio e rádio", "Rutherford: radiações α e β", "Soddy: isótopos", "Chadwick: o nêutron", "Libby: datação por carbono-14"], "identificacao",
  "Becquerel 1896; Curie 1898; Rutherford 1899; Soddy 1913; Chadwick 1932; Libby e Arnold publicaram a datação em 1949.", "1896 → 1898 → 1899 → 1913 → 1932 → 1949.",
  ["A radioatividade foi descoberta antes de tudo.", "O nêutron veio depois dos isótopos.", "A datação por ¹⁴C é da metade do século XX."], ["nobel", "soddy", "libby"]);
Dc("a-019", "conceitos", 4, "Um núcleo isolado pode decair agora ou daqui a mil anos, mas a meia-vida de uma amostra é muito bem conhecida. Explique como as duas coisas podem ser verdade ao mesmo tempo.",
  "O decaimento de cada núcleo é aleatório: só se conhece a probabilidade de ele decair por unidade de tempo. Numa amostra com muitíssimos núcleos, essa probabilidade se traduz numa fração previsível que decai em cada intervalo, e por isso a meia-vida é bem definida. É como lançar muitos dados: não se sabe qual dado vai dar 6, mas se sabe que cerca de 1/6 dará.",
  ["Diz que o decaimento individual é aleatório ou probabilístico", "Diz que a meia-vida é um comportamento estatístico de muitos núcleos", "Usa uma analogia ou um exemplo (dados, moedas, pipoca…)", "Não afirma que o núcleo ‘envelhece’ ou que a meia-vida é um prazo de validade"],
  ["Pense no experimento dos dados do laboratório.", "Um núcleo × muitos núcleos.", "Probabilidade constante por segundo."], ["krane", "okuno"]);

/* ============ Estrutura nuclear ============ */
M("a-020", "estrutura", 1, "O que indica o número atômico (Z)?", "O número de prótons do núcleo",
  [["O número de nêutrons do núcleo", "neutrons", "Os nêutrons são N = A − Z."],
   ["A soma de prótons e nêutrons", "massa", "Essa soma é o número de massa (A)."],
   ["O número de elétrons que o núcleo emite", "emissao", "Z não tem relação com emissões; é a identidade do elemento."]],
  "Z é o número de prótons e define o elemento químico.", ["Z identifica o elemento.", "Prótons têm carga positiva.", "No ¹⁴₆C, Z = 6."], ["brown"]);
M("a-021", "estrutura", 2, "O que são isótopos?", "Núcleos do mesmo elemento (mesmo Z) com números de massa diferentes",
  [["Núcleos com o mesmo número de massa e Z diferentes", "massa", "Esses são isóbaros."],
   ["Núcleos com o mesmo número de nêutrons", "neutrons", "Esses são isótonos."],
   ["Núcleos que emitem a mesma radiação", "emissao", "Isótopos são definidos pela composição do núcleo, não pela emissão."]],
  "Isótopos têm o mesmo Z (mesmo elemento) e N diferente, por isso A diferente. Ex.: ¹²C, ¹³C e ¹⁴C.", ["‘Iso-topo’ = mesmo lugar na tabela periódica.", "Mesmo elemento.", "¹²C e ¹⁴C."], ["soddy", "brown"]);
M("a-022", "estrutura", 3, "O ¹⁴₆C e o ¹⁴₇N são:", "Isóbaros, porque têm o mesmo número de massa",
  [["Isótopos, porque têm o mesmo número de massa", "massa", "Isótopos têm o mesmo Z; aqui Z é 6 e 7."],
   ["Isótonos, porque têm o mesmo número de nêutrons", "neutrons", "O ¹⁴C tem 8 nêutrons e o ¹⁴N tem 7."],
   ["O mesmo elemento com nomes diferentes", "atomico", "Z diferente significa elemento diferente."]],
  "Os dois têm A = 14 e Z diferente (6 e 7): são isóbaros. O ¹⁴C vira ¹⁴N por β⁻ (dado da base).", ["Compare os números de cima.", "Compare os de baixo.", "Mesmo A → isóbaros."], ["iaea", "brown"]);
M("a-023", "estrutura", 4, "Qual destas afirmações sobre a estabilidade nuclear está correta?", "Todos os nuclídeos com mais de 83 prótons são instáveis",
  [["Quanto mais nêutrons, mais estável é o núcleo, sem limite", "neutrons", "Nêutrons demais também tornam o núcleo instável (ele tende a emitir β⁻)."],
   ["Núcleos pesados estáveis têm N igual a Z", "neutrons", "Nos núcleos pesados estáveis, N é bem maior que Z (no ²⁰⁸Pb, N = 126 e Z = 82)."],
   ["A estabilidade depende só dos elétrons", "identificacao", "A estabilidade nuclear depende da relação entre prótons e nêutrons no núcleo."]],
  "Acima de Z = 83 não há nuclídeo estável; por isso as séries naturais terminam no chumbo ou no bismuto.", ["Onde terminam as séries?", "Pb tem Z = 82; Bi tem Z = 83.", "Urânio, tório e rádio são todos instáveis."], ["krane"]);
VF("a-024", "estrutura", 1, "O número de massa (A) é a soma de prótons e nêutrons.", true, "massa", "A = Z + N: essa é a definição do número de massa.",
  "Verdadeiro. A = Z + N.", ["Massa do núcleo vem de prótons e nêutrons.", "Elétrons quase não têm massa.", "¹⁴C: 6 + 8 = 14."], ["brown"]);
VF("a-025", "estrutura", 2, "Isótopos de um mesmo elemento têm o mesmo número de nêutrons.", false, "neutrons", "Isótopos têm o mesmo número de prótons; o de nêutrons muda.",
  "Falso. Isótopos têm o mesmo Z e N diferentes.", ["O que define o elemento?", "¹²C tem 6 nêutrons; ¹⁴C tem 8.", "Mesmo nêutron = isótonos."], ["brown"]);
P("a-026", "estrutura", 1, "Átomos do mesmo elemento com números de massa diferentes são chamados ________.", ["isotopos", "isótopos", "isotopo"], "atomico",
  "São isótopos.", "Isótopos: mesmo Z, A diferente.", ["Termo criado por Soddy.", "Mesmo lugar na tabela.", "Começa com ‘iso’."], ["soddy"]);
P("a-027", "estrutura", 2, "Núcleos com o mesmo número de nêutrons e Z diferentes são ________.", ["isotonos", "isótonos", "isotono"], "neutrons",
  "São isótonos (o ‘n’ lembra nêutron).", "Isótonos: mesmo N.", ["Não são isótopos nem isóbaros.", "A letra ‘n’ ajuda a lembrar.", "Começa com ‘isóto’."], ["brown"]);
P("a-028", "estrutura", 1, "O número de prótons do núcleo é o número ________ (Z).", ["atomico", "atômico"], "atomico",
  "É o número atômico.", "Z = número atômico = número de prótons.", ["Identifica o elemento.", "É o número de baixo na notação.", "Começa com ‘at’."], ["brown"]);
A("a-029", "estrutura", 2, "Associe cada termo à sua definição.", [["Isótopos", "Mesmo número de prótons"], ["Isóbaros", "Mesmo número de massa"], ["Isótonos", "Mesmo número de nêutrons"]], "atomico",
  "Isótopo → mesmo Z; isóbaro → mesmo A (‘baros’ = peso); isótono → mesmo N.", "Isótopos: Z; isóbaros: A; isótonos: N.", ["‘Baros’ quer dizer peso.", "O ‘n’ de isótono lembra nêutron.", "Isótopo = mesmo elemento."], ["brown"]);
C("a-030", "estrutura", 2, "O ²²⁶₈₈Ra tem quantos nêutrons a mais que prótons?", { v: 50, tol: 0, unid: "nêutrons" },
  [{ v: 138, cat: "neutrons", dis: "138 é o número de nêutrons; a pergunta pede a diferença N − Z." }, { v: 226, cat: "massa", dis: "226 é o número de massa." }, { v: 88, cat: "atomico", dis: "88 é o número de prótons." }],
  "N = 226 − 88 = 138. Diferença: 138 − 88 = 50.", ["Calcule N primeiro.", "N = A − Z.", "Depois, N − Z."], ["iaea"]);

/* ============ Emissões ============ */
M("a-031", "emissoes", 1, "Qual radiação é um núcleo de hélio, com 2 prótons e 2 nêutrons?", "Alfa (α)",
  [["Beta menos (β⁻)", "emissao", "A β⁻ é um elétron emitido pelo núcleo."], ["Gama (γ)", "gama", "A γ é uma onda eletromagnética, sem massa e sem carga."], ["Pósitron (β⁺)", "emissao", "O pósitron é a antipartícula do elétron, com carga +1."]],
  "A partícula α é ⁴₂He: 2 prótons e 2 nêutrons, carga +2.", ["É a mais pesada das três.", "Carga +2.", "⁴₂He."], ["cnen", "atkins"]);
M("a-032", "emissoes", 1, "Qual radiação é barrada por uma folha de papel?", "Alfa (α)",
  [["Gama (γ)", "gama", "A γ atravessa o papel; é preciso chumbo ou concreto espesso para reduzi-la."], ["Beta (β⁻)", "emissao", "A β⁻ atravessa o papel; alguns milímetros de alumínio a barram."], ["Nenhuma delas", "emissao", "A α é barrada pelo papel e até pela camada morta da pele."]],
  "A α, grande e com carga +2, perde energia muito rápido: papel ou a pele a barram.", ["A mais pesada penetra menos.", "Pense em tamanho e carga.", "α < β < γ em penetração."], ["cnen", "okuno"]);
M("a-033", "emissoes", 2, "Qual radiação não tem carga nem massa?", "Gama (γ)",
  [["Alfa (α)", "emissao", "A α tem massa 4 e carga +2."], ["Beta menos (β⁻)", "emissao", "A β⁻ é um elétron: carga −1 e massa pequena, mas não nula."], ["Nêutron", "emissao", "O nêutron não tem carga, mas tem massa."]],
  "A γ é uma onda eletromagnética de alta energia: sem massa e sem carga.", ["É da mesma família da luz.", "Não desvia num campo elétrico.", "Não muda A nem Z."], ["okuno"]);
M("a-034", "emissoes", 2, "Qual radiação tem o maior poder de ionização ao longo do caminho?", "Alfa (α)",
  [["Gama (γ)", "gama", "A γ penetra muito, mas ioniza pouco a cada centímetro."], ["Beta (β⁻)", "emissao", "A β⁻ ioniza menos que a α, por ter carga e massa menores."], ["As três ionizam igual", "emissao", "A ionização por centímetro muda muito: α ≫ β > γ."]],
  "Penetração e ionização andam em sentidos opostos: a α penetra pouco porque ioniza muito e perde a energia rapidamente.", ["Quem perde energia mais rápido?", "Carga maior → mais interação.", "Por isso a α é perigosa se ingerida ou inalada."], ["okuno", "cnen"]);
M("a-035", "emissoes", 3, "De onde vem o elétron emitido numa emissão β⁻?", "De um nêutron do núcleo que se transforma em próton",
  [["Da eletrosfera do átomo", "emissao", "O elétron β⁻ nasce no núcleo; não é um dos elétrons da eletrosfera."], ["De um próton que se transforma em nêutron", "carga", "Esse é o caso da β⁺ e da captura eletrônica."], ["Ele já existia dentro do núcleo", "emissao", "Não há elétrons no núcleo; ele é criado na transformação."]],
  "Na β⁻: n → p + e⁻ + antineutrino. Por isso Z aumenta 1 e A não muda.", ["O que acontece com Z na β⁻?", "Se Z aumenta, surgiu um próton.", "O próton veio de um nêutron."], ["krane", "atkins"]);
M("a-036", "emissoes", 3, "Por que a emissão γ não muda nem o número de massa nem o número atômico?", "Porque a γ é energia: o núcleo só passa de um estado excitado para um estado de menor energia",
  [["Porque a γ tem massa 4 e carga 2", "gama", "Isso é a α."], ["Porque a γ só sai de núcleos estáveis", "gama", "A γ acompanha o decaimento de núcleos que ficaram excitados."], ["Porque a γ tira um próton e põe um nêutron", "gama", "Isso mudaria Z."]],
  "Sem massa e sem carga, a γ leva só energia. O nuclídeo continua o mesmo, agora num estado menos energético.", ["Energia não tem número de massa.", "Pense no ²³⁴ᵐPa → ²³⁴Pa (transição isomérica).", "A γ costuma vir logo depois de uma α ou β."], ["krane", "iaea"]);
M("a-037", "emissoes", 4, "Três feixes passam entre duas placas com cargas opostas. Um desvia para a placa negativa, outro para a positiva e o terceiro segue reto. Qual é qual?", "Para a negativa: α; para a positiva: β⁻; reto: γ",
  [["Para a negativa: β⁻; para a positiva: α; reto: γ", "carga", "Cargas opostas se atraem: a α (+2) vai para a placa negativa."], ["Para a negativa: γ; para a positiva: α; reto: β⁻", "gama", "A γ não tem carga: não desvia."], ["Os três desviam igual", "carga", "Cargas diferentes desviam para lados diferentes; a γ não desvia."]],
  "A α (positiva) é atraída pela placa negativa, a β⁻ (negativa) pela positiva, e a γ (sem carga) segue reto. A β⁻ desvia mais, por ter massa muito menor.", ["Opostos se atraem.", "Qual delas não tem carga?", "A mais leve desvia mais."], ["okuno", "nobel"]);
VF("a-038", "emissoes", 2, "A radiação gama é barrada por uma folha de papel.", false, "gama", "A γ é muito penetrante; o papel barra a α, não a γ.",
  "Falso. A γ só é reduzida por materiais densos e espessos, como chumbo ou concreto.", ["Ela é a mais penetrante.", "Papel barra a α.", "Chumbo reduz a γ."], ["cnen"]);
VF("a-039", "emissoes", 3, "Na emissão β⁺, o número atômico diminui 1 e o número de massa não muda.", true, "carga", "Na β⁺ um próton vira nêutron: Z − 1 e A igual.",
  "Verdadeiro. p → n + e⁺ + neutrino.", ["β⁺ é o oposto da β⁻.", "Um próton some.", "A soma de prótons e nêutrons não muda."], ["krane"]);
VF("a-040", "emissoes", 2, "A partícula α é a mais penetrante das três radiações.", false, "emissao", "É o contrário: a α é a menos penetrante; a γ é a mais.",
  "Falso. Penetração: α < β < γ.", ["Papel barra qual delas?", "A mais pesada…", "A γ é a mais penetrante."], ["cnen"]);
P("a-041", "emissoes", 1, "A radiação ________ é uma onda eletromagnética, sem massa e sem carga.", ["gama", "γ", "radiacao gama", "raios gama"], "gama",
  "É a radiação gama (γ).", "γ = onda eletromagnética.", ["É a mais penetrante.", "Letra grega γ.", "Começa com ‘ga’."], ["okuno"]);
P("a-042", "emissoes", 2, "Na emissão β⁻, um ________ do núcleo se transforma em próton.", ["neutron", "nêutron", "neutrons"], "emissao",
  "É um nêutron.", "n → p + e⁻ + antineutrino.", ["Z aumenta 1.", "A não muda.", "Quem vira próton não pode ser próton."], ["krane"]);
A("a-043", "emissoes", 2, "Associe cada radiação à sua natureza.", [["Alfa (α)", "Núcleo de hélio-4"], ["Beta menos (β⁻)", "Elétron criado no núcleo"], ["Beta mais (β⁺)", "Pósitron"], ["Gama (γ)", "Onda eletromagnética"]], "emissao",
  "Partículas: α (núcleo de He), β⁻ (elétron), β⁺ (pósitron). Energia: γ.", "α → ⁴He; β⁻ → elétron; β⁺ → pósitron; γ → onda.", ["Só uma não é partícula.", "β⁺ é a antipartícula do elétron.", "α = 2 p + 2 n."], ["okuno", "atkins"]);
A("a-044", "emissoes", 2, "Associe cada radiação ao material que a barra (ou reduz muito).", [["Alfa (α)", "Folha de papel"], ["Beta (β⁻)", "Alguns milímetros de alumínio"], ["Gama (γ)", "Chumbo ou concreto espesso"]], "emissao",
  "Quanto mais penetrante, mais denso e espesso o material.", "α → papel; β → alumínio; γ → chumbo ou concreto.", ["Ordem de penetração: α < β < γ.", "O mais leve dos materiais para a menos penetrante.", "A γ nunca é barrada por completo, só reduzida."], ["cnen", "okuno"]);
A("a-045", "emissoes", 3, "Associe cada emissão ao que ela faz com A e Z.", [["α", "A − 4 e Z − 2"], ["β⁻", "A igual e Z + 1"], ["β⁺ ou captura eletrônica", "A igual e Z − 1"], ["γ", "A e Z iguais"]], "emissao",
  "São as leis de deslocamento (Soddy e Fajans, 1913).", "α: −4, −2; β⁻: 0, +1; β⁺/captura: 0, −1; γ: 0, 0.", ["A α leva 4 de massa e 2 de carga.", "As β só mudam Z.", "A γ não muda nada."], ["soddy", "krane"]);
O("a-046", "emissoes", 1, "Ordene as radiações da menos penetrante para a mais penetrante.", ["Alfa (α)", "Beta (β⁻)", "Gama (γ)"], "emissao",
  "α é barrada por papel, β⁻ por alumínio, γ só é reduzida por chumbo ou concreto.", "α → β → γ.", ["Comece pela que o papel barra.", "A do meio é barrada pelo alumínio.", "Termina na γ."], ["cnen"]);
O("a-047", "emissoes", 2, "Ordene as radiações do maior para o menor poder de ionização ao longo do caminho.", ["Alfa (α)", "Beta (β⁻)", "Gama (γ)"], "emissao",
  "Carga e massa maiores interagem mais: α ioniza muito, γ pouco.", "α → β → γ.", ["É a ordem inversa da penetração.", "A α ioniza muito.", "A γ ioniza pouco por centímetro."], ["okuno"]);

/* ============ Equações nucleares ============ */
M("a-048", "equacoes", 2, "Numa equação nuclear, o que se conserva?", "A soma dos números de massa e a soma das cargas (números atômicos)",
  [["Só a massa em gramas", "massa", "Conserva-se A (a contagem de núcleons), não a massa em gramas; parte da massa vira energia."], ["O elemento químico", "identificacao", "O elemento muda: é justamente a transmutação."], ["O número de nêutrons", "neutrons", "N pode mudar (na β⁻, por exemplo, N diminui 1)."]],
  "Dos dois lados, a soma dos A e a soma dos Z são iguais. Assim se descobre o produto.", ["Some os números de cima dos dois lados.", "Some os de baixo.", "Os dois totais batem."], ["atkins", "brown"]);
C("a-049", "equacoes", 3, "Complete: ²¹⁰₈₄Po → ²⁰⁶₈₂Pb + X. Qual é o número de massa de X?", { v: 4, tol: 0, unid: "" },
  [{ v: 2, cat: "massa", dis: "2 é o número atômico de X (84 − 82); o número de massa é 210 − 206." }, { v: 416, cat: "calculo", dis: "Somou 210 e 206; a massa de X é a diferença." }, { v: 0, cat: "massa", dis: "A massa não é zero: X é uma partícula α." }],
  "A: 210 = 206 + 4. Z: 84 = 82 + 2. X é ⁴₂α. O ²¹⁰Po decai por α (dado da base).", ["A soma dos A se conserva.", "210 − 206.", "Depois confira Z: 84 − 82."], ["iaea", "atkins"]);
M("a-050", "equacoes", 3, "Na equação ⁹⁰₃₈Sr → ⁹⁰₃₉Y + X, a partícula X é:", "⁰₋₁β (β⁻)",
  [["⁴₂α", "massa", "Com uma α, A diminuiria 4; aqui A não muda."], ["⁰₊₁β (β⁺)", "carga", "Com uma β⁺, Z diminuiria; aqui Z aumentou 1."], ["⁰₀γ", "gama", "A γ não muda Z; aqui Z mudou."]],
  "A fica 90 e Z passa de 38 para 39: só uma carga −1 sem massa fecha as contas. O ⁹⁰Sr decai por β⁻ (dado da base).", ["Compare A dos dois lados.", "Compare Z.", "Z subiu 1 com A igual."], ["iaea"]);
M("a-051", "equacoes", 4, "Um núcleo emite uma α e depois duas β⁻. Como ficam A e Z em relação ao núcleo inicial?", "A diminui 4 e Z fica igual: o produto é um isótopo do inicial",
  [["A diminui 4 e Z diminui 2", "ordem", "Faltou contar as duas β⁻, que aumentam Z em 2."], ["A diminui 6 e Z diminui 4", "massa", "β⁻ não muda A; e cada β⁻ aumenta Z."], ["A e Z ficam iguais", "massa", "A α tira 4 de massa, e as β⁻ não repõem massa."]],
  "α: A − 4, Z − 2. Duas β⁻: Z + 2. Resultado: A − 4 e Z igual. Ex.: ²³⁸U → ²³⁴Th → ²³⁴Pa → ²³⁴U.", ["Faça passo a passo.", "Some as mudanças de Z: −2 + 1 + 1.", "Mesmo Z = mesmo elemento."], ["soddy", "iaea"]);
VF("a-052", "equacoes", 2, "Numa equação nuclear balanceada, a soma dos números de massa antes é igual à soma depois.", true, "massa", "É a regra de conservação que permite achar o produto.",
  "Verdadeiro. A soma dos A e a soma dos Z se conservam.", ["Conte os núcleons.", "É como balancear uma equação química, mas com A e Z.", "238 = 234 + 4."], ["atkins"]);
P("a-053", "equacoes", 1, "Na emissão alfa, o número de massa diminui ________ unidades.", ["4", "quatro"], "massa",
  "Diminui 4 (a α leva 2 prótons e 2 nêutrons).", "α = ⁴₂He: A − 4.", ["A α é um núcleo de hélio.", "2 prótons + 2 nêutrons.", "É um número par menor que 5."], ["atkins"]);
P("a-054", "equacoes", 2, "Na emissão alfa, o número atômico diminui ________ unidades.", ["2", "duas", "dois"], "carga",
  "Diminui 2 (a α leva 2 prótons).", "α = ⁴₂He: Z − 2.", ["Conte os prótons da α.", "É a carga da α.", "Metade do número de massa da α."], ["atkins"]);

/* ============ Séries radioativas ============ */
M("a-055", "series", 2, "O que é uma série radioativa?", "Uma sequência de decaimentos em que cada produto instável decai de novo, até chegar a um núcleo estável",
  [["Um grupo de elementos da mesma coluna da tabela periódica", "identificacao", "Isso é um grupo (família) da tabela periódica."], ["Uma lista de elementos em ordem de massa", "identificacao", "A série segue decaimentos reais, não só a ordem de massa."], ["Uma sequência de fissões nucleares", "emissao", "As séries naturais são de α e β⁻, não de fissão."]],
  "Na série do ²³⁸U, por exemplo, há 14 decaimentos α e β⁻ no caminho principal até o ²⁰⁶Pb, estável.", ["Cada produto pode ser instável.", "Termina num núcleo estável.", "Veja a Série do urânio-238 no RadioLab."], ["iaea", "soddy"]);
M("a-056", "series", 2, "Em qual nuclídeo estável termina a série do urânio-238?", "²⁰⁶Pb (chumbo-206)",
  [["²⁰⁷Pb", "identificacao", "O ²⁰⁷Pb é o fim da série do urânio-235."], ["²⁰⁸Pb", "identificacao", "O ²⁰⁸Pb é o fim da série do tório-232."], ["²⁰⁹Bi", "identificacao", "O ²⁰⁹Bi é o fim da série do neptúnio-237."]],
  "Urânio-238 → chumbo-206; urânio-235 → chumbo-207; tório-232 → chumbo-208; neptúnio-237 → bismuto-209.", ["238 − 206 = 32, múltiplo de 4.", "Todas as séries com α mudam A de 4 em 4.", "206 = 238 − 8 × 4."], ["iaea"]);
M("a-057", "series", 3, "Por que os números de massa de uma mesma série diferem sempre de múltiplos de 4?", "Porque só a α muda A, e sempre em 4; a β⁻ não muda A",
  [["Porque cada núcleo perde 4 nêutrons por vez", "massa", "A α leva 2 prótons e 2 nêutrons, não 4 nêutrons."], ["Por coincidência", "massa", "Não é coincidência: é consequência das leis de deslocamento."], ["Porque a β⁻ muda A em 4", "emissao", "A β⁻ não muda A."]],
  "Por isso há quatro séries: A = 4n (tório), 4n + 1 (neptúnio), 4n + 2 (urânio-238) e 4n + 3 (urânio-235).", ["Que emissão muda A?", "Em quanto?", "238 dividido por 4 dá resto 2."], ["krane", "soddy"]);
M("a-058", "series", 4, "Por que a série do neptúnio-237 não é encontrada hoje na natureza, como as outras três?", "Porque a meia-vida do ²³⁷Np (cerca de 2 milhões de anos) é curta diante da idade da Terra",
  [["Porque o neptúnio é estável", "meiavida", "O ²³⁷Np é radioativo (decai por α)."], ["Porque a série não termina num núcleo estável", "identificacao", "Ela termina no ²⁰⁹Bi (e no ²⁰⁵Tl, se contado o decaimento muito lento do bismuto)."], ["Porque ela só tem decaimentos γ", "emissao", "Ela tem decaimentos α e β⁻, como as outras."]],
  "A Terra tem cerca de 4,5 bilhões de anos. O ²³⁸U (4,468 bilhões de anos) e o ²³²Th (14 bilhões) ainda existem; o ²³⁷Np (2,144 milhões) já desapareceu da natureza primordial.", ["Compare a meia-vida com a idade da Terra.", "4,5 bilhões ÷ 2 milhões ≈ 2 000 meias-vidas.", "(1/2)²⁰⁰⁰ é praticamente zero."], ["iaea", "krane"]);
A("a-059", "series", 2, "Associe cada série ao seu nuclídeo final estável.", [["Urânio-238", "Chumbo-206"], ["Urânio-235", "Chumbo-207"], ["Tório-232", "Chumbo-208"], ["Neptúnio-237", "Bismuto-209"]], "identificacao",
  "Três séries terminam em isótopos do chumbo; a do neptúnio, no bismuto-209.", "²³⁸U → ²⁰⁶Pb; ²³⁵U → ²⁰⁷Pb; ²³²Th → ²⁰⁸Pb; ²³⁷Np → ²⁰⁹Bi.", ["A diferença de A é múltiplo de 4.", "238 − 206 = 32.", "235 − 207 = 28."], ["iaea"]);
C("a-060", "series", 4, "Na série do urânio-235, quantas emissões α ocorrem até o ²⁰⁷Pb?", { v: 7, tol: 0, unid: "emissões α" },
  [{ v: 28, cat: "massa", dis: "28 é a diferença de A; cada α tira 4, então divida por 4." }, { v: 4, cat: "calculo", dis: "4 é o número de emissões β⁻ da série, não de α." }, { v: 10, cat: "atomico", dis: "92 − 82 = 10 é a diferença de Z; a contagem de α vem da diferença de A." }],
  "ΔA = 235 − 207 = 28; 28 ÷ 4 = 7 α. As 7 α tiram 14 de Z; como Z cai só 10 (92 → 82), há 4 β⁻.", ["Só a α muda A.", "Cada α tira 4.", "28 ÷ 4."], ["iaea", "soddy"]);
C("a-061", "series", 5, "Na série do tório-232, quantas emissões β⁻ ocorrem até o ²⁰⁸Pb?", { v: 4, tol: 0, unid: "emissões β⁻" },
  [{ v: 6, cat: "calculo", dis: "6 é o número de α (232 − 208 = 24; 24 ÷ 4)." }, { v: 8, cat: "carga", dis: "8 é a queda de Z (90 − 82); as 6 α tiram 12, então faltam 4 β⁻ para compensar." }, { v: 12, cat: "carga", dis: "12 é quanto as α tiram de Z; as β⁻ são a diferença entre 12 e 8." }],
  "α: (232 − 208) ÷ 4 = 6, tirando 12 de Z. Z cai só 90 − 82 = 8. Então 12 − 8 = 4 β⁻.", ["Conte primeiro as α pela massa.", "Quanto as α tiram de Z?", "As β⁻ devolvem a diferença."], ["iaea", "soddy"]);
O("a-062", "series", 3, "Ordene os primeiros membros da série do urânio-238.", ["²³⁸U", "²³⁴Th", "²³⁴ᵐPa", "²³⁴U", "²³⁰Th", "²²⁶Ra", "²²²Rn"], "ordem",
  "α, β⁻, β⁻, α, α, α: ²³⁸U → ²³⁴Th → ²³⁴ᵐPa → ²³⁴U → ²³⁰Th → ²²⁶Ra → ²²²Rn (caminho principal da base).", "²³⁸U → ²³⁴Th → ²³⁴ᵐPa → ²³⁴U → ²³⁰Th → ²²⁶Ra → ²²²Rn.",
  ["A só diminui de 4 em 4.", "Com A igual, Z aumenta (β⁻).", "O radônio vem do rádio."], ["iaea"]);
VF("a-063", "series", 3, "O radônio-222, um gás, é um membro da série do urânio-238.", true, "ordem", "Ele nasce da α do ²²⁶Ra, na série do ²³⁸U.",
  "Verdadeiro. ²²⁶Ra → ²²²Rn + α; por isso o radônio aparece onde há urânio no solo.", ["Procure o ²²²Rn na série.", "Quem é o pai dele?", "²²⁶Ra."], ["iaea", "who"]);
P("a-064", "series", 2, "A série do urânio-238 termina no ________-206.", ["chumbo", "pb"], "identificacao",
  "Termina no chumbo-206.", "²³⁸U → … → ²⁰⁶Pb.", ["Z = 82.", "Símbolo Pb.", "Metal pesado e estável."], ["iaea"]);

/* ============ Meia-vida ============ */
C("a-065", "meiavida", 2, "Uma amostra de carbono-14 (meia-vida de 5 700 anos) hoje tem 25 % do carbono-14 que tinha quando o organismo morreu. Há quanto tempo ele morreu?", { v: 11400, tol: 0, unid: "anos" },
  [{ v: 5700, cat: "meiavida", dis: "Uma meia-vida deixaria 50 %; para 25 % são duas." }, { v: 17100, cat: "meiavida", dis: "Três meias-vidas deixariam 12,5 %." }, { v: 4275, cat: "calculo", dis: "Multiplicou 5 700 por 0,75; a meia-vida não funciona de forma linear." }],
  "100 % → 50 % → 25 %: duas meias-vidas. 2 × 5 700 = 11 400 anos.", ["Quantas vezes dividiu por 2?", "100 → 50 → 25.", "Multiplique o número de meias-vidas por 5 700."], ["iaea", "libby"]);
C("a-066", "meiavida", 3, "O radônio-222 tem meia-vida de 3,8222 dias. Que porcentagem de uma amostra resta depois de 11,4666 dias?", { v: 12.5, tol: 0.01, unid: "%" },
  [{ v: 25, cat: "meiavida", dis: "25 % seria depois de duas meias-vidas; 11,4666 dias são três." }, { v: 33.3, cat: "calculo", dis: "Dividiu 100 por 3; a cada meia-vida a amostra cai pela metade." }, { v: 87.5, cat: "calculo", dis: "87,5 % é a parte que decaiu, não a que resta." }],
  "11,4666 ÷ 3,8222 = 3 meias-vidas: 100 → 50 → 25 → 12,5 %.", ["Divida o tempo pela meia-vida.", "Deu 3.", "(1/2)³ = 1/8."], ["iaea"]);
C("a-067", "meiavida", 3, "Um paciente recebe 800 MBq de flúor-18 (meia-vida de 109,77 minutos) para um exame de PET. Quanto resta, em MBq, depois de 329,31 minutos, considerando só o decaimento?", { v: 100, tol: 0.01, unid: "MBq" },
  [{ v: 266.7, cat: "calculo", dis: "Dividiu 800 por 3; são 3 meias-vidas, e cada uma divide por 2." }, { v: 200, cat: "meiavida", dis: "200 seria depois de duas meias-vidas." }, { v: 700, cat: "calculo", dis: "700 é o que decaiu." }],
  "329,31 ÷ 109,77 = 3 meias-vidas: 800 → 400 → 200 → 100 MBq. (O corpo também elimina parte do material, o que reduz ainda mais.)", ["Quantas meias-vidas?", "329,31 ÷ 109,77 = 3.", "Divida 800 por 2 três vezes."], ["iaea", "cnenAplic"]);
C("a-068", "meiavida", 4, "Quanto tempo leva para uma amostra de trítio (³H, meia-vida de 12,32 anos) cair a 1/16 da quantidade inicial?", { v: 49.28, tol: 0.01, unid: "anos" },
  [{ v: 197.12, cat: "meiavida", dis: "Multiplicou 12,32 por 16; 1/16 = (1/2)⁴, ou seja, 4 meias-vidas." }, { v: 36.96, cat: "meiavida", dis: "Três meias-vidas deixam 1/8, não 1/16." }, { v: 0.77, cat: "calculo", dis: "Dividiu 12,32 por 16; o certo é multiplicar pelo número de meias-vidas." }],
  "1/16 = (1/2)⁴: quatro meias-vidas. 4 × 12,32 = 49,28 anos.", ["16 é potência de 2.", "2⁴ = 16.", "4 × 12,32."], ["iaea"]);
C("a-069", "meiavida", 5, "Em 1987, em Goiânia, uma fonte de césio-137 (meia-vida de 30,08 anos) contaminou pessoas e locais. Que porcentagem do césio-137 daquela época ainda existe 40 anos depois, em 2027? Use f = (1/2)^(t/T).", { v: 39.8, tol: 0.02, rel: true, unid: "%" },
  [{ v: 50, cat: "meiavida", dis: "50 % seria depois de exatamente uma meia-vida (30,08 anos); 40 anos são 1,33 meia-vida." }, { v: 0, cat: "meiavida", dis: "O césio não desaparece em 40 anos: ainda não se passaram nem duas meias-vidas." }, { v: 66.5, cat: "calculo", dis: "Fez uma conta linear (1 − 40/120); o decaimento é exponencial." }],
  "t/T = 40 ÷ 30,08 ≈ 1,33. f = 0,5^1,33 ≈ 0,398: cerca de 40 % ainda existe. Por isso os rejeitos de Goiânia seguem guardados em Abadia de Goiás.", ["Quantas meias-vidas são 40 anos?", "≈ 1,33.", "Use a calculadora: 0,5 elevado a 1,33."], ["goiania", "iaea"]);
C("a-070", "meiavida", 3, "Uma fonte de cobalto-60 (meia-vida de 1 925,28 dias, cerca de 5,27 anos) de um aparelho de radioterapia é trocada quando cai a 25 % da atividade inicial. Depois de quantos dias isso acontece?", { v: 3850.56, tol: 0.001, rel: true, unid: "dias" },
  [{ v: 1925.28, cat: "meiavida", dis: "Uma meia-vida deixa 50 %, não 25 %." }, { v: 1443.96, cat: "calculo", dis: "Multiplicou por 0,75; o decaimento não é linear." }, { v: 7701.12, cat: "meiavida", dis: "Quatro meias-vidas deixariam 6,25 %." }],
  "25 % = (1/2)²: duas meias-vidas, 2 × 1 925,28 = 3 850,56 dias (cerca de 10,5 anos).", ["25 % = 1/4.", "1/4 = (1/2)².", "2 × 1 925,28."], ["iaea", "cnenAplic"]);
M("a-071", "meiavida", 2, "Duas amostras têm o mesmo número de núcleos: uma de iodo-131 (8 dias) e outra de césio-137 (30 anos). Qual tem maior atividade agora?", "A de iodo-131, porque decai mais rápido",
  [["A de césio-137, porque dura mais", "meiavida", "Durar mais significa decair mais devagar: menos decaimentos por segundo."], ["As duas têm a mesma atividade", "meiavida", "Com o mesmo número de núcleos, a atividade é inversamente proporcional à meia-vida."], ["Não há como comparar", "meiavida", "Dá: A = (ln 2 / T) × N."]],
  "A atividade é A = λN, com λ = ln 2 / T. Meia-vida menor → λ maior → mais decaimentos por segundo.", ["Atividade = decaimentos por segundo.", "Quem decai mais rápido?", "A = (ln 2 / T) × N."], ["krane", "iaea"]);
VF("a-072", "meiavida", 2, "Depois de 10 meias-vidas, resta cerca de 0,1 % da amostra.", true, "meiavida", "(1/2)¹⁰ = 1/1 024 ≈ 0,098 %.",
  "Verdadeiro. 1/1 024 ≈ 0,1 %. É uma regra prática usada para dizer que a amostra ‘quase acabou’.", ["2¹⁰ = 1 024.", "1/1 024.", "≈ 0,001."], ["krane"]);
VF("a-073", "meiavida", 3, "Um radionuclídeo com meia-vida longa é sempre mais perigoso que um de meia-vida curta.", false, "meiavida", "Meia-vida curta significa atividade alta por núcleo; o perigo depende também da quantidade, da radiação emitida e da forma de exposição.",
  "Falso. Não há regra simples: meia-vida curta dá atividade alta por pouco tempo; longa, atividade baixa por muito tempo.", ["Pense em atividade.", "Dose depende de muitos fatores.", "O ¹³¹I tem meia-vida curta e é preocupante em acidentes."], ["okuno", "icrp103"]);
O("a-074", "meiavida", 3, "Ordene estes radionuclídeos da menor para a maior meia-vida (valores da base do IAEA).", ["Flúor-18 (109,77 minutos)", "Iodo-131 (8,0252 dias)", "Cobalto-60 (cerca de 5,27 anos)", "Césio-137 (30,08 anos)", "Carbono-14 (5 700 anos)", "Urânio-238 (4,468 bilhões de anos)"], "meiavida",
  "Vão de minutos a bilhões de anos: cada aplicação escolhe a meia-vida adequada.", "¹⁸F → ¹³¹I → ⁶⁰Co → ¹³⁷Cs → ¹⁴C → ²³⁸U.", ["Converta para a mesma unidade.", "Minutos < dias < anos.", "Bilhões de anos é o maior."], ["iaea"]);

/* ============ Aplicações ============ */
M("a-075", "aplicacoes", 2, "Um alimento irradiado com raios γ fica radioativo?", "Não: a radiação atravessa o alimento, mas não deixa material radioativo nele",
  [["Sim, por alguns dias", "identificacao", "Irradiação não é contaminação: o alimento não recebe átomos radioativos."], ["Sim, para sempre", "identificacao", "Não há material radioativo no alimento irradiado."], ["Só se for fruta", "identificacao", "O tipo de alimento não muda o fato: não fica radioativo."]],
  "A irradiação (γ de ⁶⁰Co ou ¹³⁷Cs, feixes de elétrons ou raios X, nas doses permitidas) destrói microrganismos sem tornar o alimento radioativo. No Brasil, é regulada pela Anvisa.", ["Irradiar ≠ contaminar.", "Um raio X de consultório deixa você radioativo?", "O alimento não recebe átomos radioativos."], ["iaeaAlim", "anvisa"]);
M("a-076", "aplicacoes", 2, "Por que o carbono-14 é usado para datar restos de seres vivos?", "Porque o organismo para de repor o ¹⁴C ao morrer, e a quantidade cai com meia-vida conhecida",
  [["Porque o ¹⁴C aumenta depois da morte", "meiavida", "O ¹⁴C diminui: decai por β⁻ e não é mais reposto."], ["Porque só os seres vivos têm carbono", "identificacao", "Rochas também têm carbono; o método depende da troca com o ambiente durante a vida."], ["Porque o ¹⁴C não é radioativo", "identificacao", "Ele é radioativo: decai por β⁻ para ¹⁴N (meia-vida de 5 700 anos)."]],
  "Vivo, o organismo troca carbono com o ambiente. Morto, o ¹⁴C só diminui. Medindo o que resta, calcula-se o tempo (método de Libby, 1949).", ["O que muda quando o ser morre?", "O ¹⁴C decai por β⁻.", "Meia-vida de 5 700 anos."], ["libby", "iaea"]);
M("a-077", "aplicacoes", 3, "Por que o carbono-14 não serve para datar rochas de milhões de anos?", "Porque depois de cerca de 50 mil anos resta pouco ¹⁴C demais para medir",
  [["Porque rochas não têm massa", "identificacao", "Rochas têm massa; o problema é a meia-vida."], ["Porque o ¹⁴C tem meia-vida de bilhões de anos", "meiavida", "A meia-vida do ¹⁴C é de 5 700 anos."], ["Porque o ¹⁴C só funciona em laboratório", "identificacao", "O método funciona em amostras reais, mas só até algumas dezenas de milhares de anos."]],
  "Após ~9 meias-vidas (≈ 50 mil anos) resta menos de 0,2 %. Para rochas, usam-se nuclídeos de meia-vida longa, como ²³⁸U → ²⁰⁶Pb.", ["Quantas meias-vidas há em 1 milhão de anos?", "≈ 175.", "(1/2)¹⁷⁵ é praticamente zero."], ["libby", "patterson"]);
M("a-078", "aplicacoes", 3, "No exame de PET, o flúor-18 é usado porque:", "Tem meia-vida curta (cerca de 110 minutos) e emite pósitrons, cuja aniquilação gera fótons que o aparelho detecta",
  [["Tem meia-vida de milhares de anos", "meiavida", "A meia-vida do ¹⁸F é de 109,77 minutos."], ["Emite partículas α", "emissao", "O ¹⁸F decai por β⁺ (e captura eletrônica), não por α."], ["Não é radioativo", "identificacao", "O exame depende justamente do decaimento."]],
  "O pósitron se aniquila com um elétron e gera dois fótons de 511 keV em sentidos opostos; o aparelho reconstrói a imagem. A meia-vida curta reduz a dose.", ["PET = tomografia por emissão de pósitrons.", "β⁺.", "Meia-vida curta = menos dose."], ["cnenAplic", "iaea"]);
M("a-079", "aplicacoes", 2, "Qual é o uso do amerício-241 nas casas?", "Em detectores de fumaça por ionização",
  [["Em lâmpadas", "identificacao", "Lâmpadas não usam material radioativo."], ["Em fornos de micro-ondas", "identificacao", "Micro-ondas são radiação não ionizante gerada eletricamente."], ["Para esterilizar a água", "identificacao", "Não é esse o uso do ²⁴¹Am."]],
  "As α do ²⁴¹Am ionizam o ar numa câmara; a fumaça altera a corrente e dispara o alarme. A α, pouco penetrante, fica dentro do aparelho.", ["É um emissor α.", "A α ioniza o ar.", "A fumaça muda a corrente."], ["cnenAplic", "iaea"]);
M("a-080", "aplicacoes", 3, "O iodo-131 é usado no tratamento de doenças da tireoide porque:", "A tireoide absorve iodo, e o ¹³¹I emite β⁻ que atinge as células ali concentradas",
  [["Ele é um emissor α de meia-vida longa", "emissao", "O ¹³¹I decai por β⁻ (meia-vida de 8,0252 dias)."], ["Ele não é radioativo", "identificacao", "O tratamento depende do decaimento."], ["Todos os órgãos absorvem iodo igualmente", "identificacao", "É a tireoide que concentra o iodo."]],
  "O órgão capta o iodo, radioativo ou não. As β⁻ têm alcance curto no tecido e atuam ali.", ["Qual órgão usa iodo?", "β⁻ tem alcance curto.", "Meia-vida de 8 dias."], ["cnenAplic", "iaea"]);
M("a-081", "aplicacoes", 4, "Na técnica do inseto estéril, usada contra pragas na agricultura:", "Insetos machos são esterilizados por radiação e soltos; ao acasalar, não geram descendentes",
  [["Os insetos ficam radioativos e matam as plantas", "identificacao", "A irradiação não torna os insetos radioativos."], ["A radiação é espalhada na plantação", "identificacao", "Só os insetos são irradiados, em instalações próprias."], ["As plantas são irradiadas para repelir os insetos", "identificacao", "Não é esse o princípio da técnica."]],
  "A população da praga cai geração após geração, sem inseticida. É promovida pela FAO e pelo IAEA.", ["Quem é irradiado?", "Machos estéreis.", "Sem descendentes, a praga diminui."], ["sit", "cnenAplic"]);
VF("a-082", "aplicacoes", 2, "Materiais médicos podem ser esterilizados com radiação γ já dentro da embalagem fechada.", true, "identificacao", "A γ atravessa a embalagem e destrói microrganismos, sem deixar o material radioativo.",
  "Verdadeiro. É uma vantagem da esterilização por radiação: o produto não precisa ser aberto.", ["A γ é penetrante.", "Irradiar não é contaminar.", "Seringas e luvas são esterilizadas assim."], ["cnenAplic"]);
VF("a-083", "aplicacoes", 3, "Usinas nucleares geram eletricidade pela fissão de núcleos como o urânio-235.", true, "identificacao", "A fissão libera calor, que produz vapor e move turbinas.",
  "Verdadeiro. O calor da fissão aquece água; o vapor gira turbinas ligadas a geradores.", ["Fissão = quebra do núcleo.", "O calor vira vapor.", "Angra 1 e 2 funcionam assim."], ["wna", "cnenAplic"]);
A("a-084", "aplicacoes", 3, "Associe cada aplicação ao radionuclídeo usado.", [["Exame de PET", "Flúor-18"], ["Datação de fósseis recentes", "Carbono-14"], ["Teleterapia e irradiação industrial", "Cobalto-60"], ["Detector de fumaça", "Amerício-241"], ["Tratamento da tireoide", "Iodo-131"]], "identificacao",
  "Cada aplicação escolhe o nuclídeo pela radiação emitida e pela meia-vida.", "PET → ¹⁸F; datação → ¹⁴C; teleterapia → ⁶⁰Co; fumaça → ²⁴¹Am; tireoide → ¹³¹I.", ["PET precisa de emissor de pósitron.", "A tireoide absorve iodo.", "O detector de fumaça usa uma α."], ["cnenAplic", "iaea"]);
Dc("a-085", "aplicacoes", 4, "Um colega diz que não compra frutas irradiadas porque ‘elas ficam radioativas’. Explique a ele, com argumentos científicos, se isso procede.",
  "Não procede. Na irradiação, o alimento fica exposto a raios γ (de ⁶⁰Co ou ¹³⁷Cs), a feixes de elétrons ou a raios X, em doses controladas. Essa radiação transfere energia e destrói microrganismos, mas não coloca átomos radioativos no alimento: não há contaminação. É como tirar uma radiografia: a pessoa não fica radioativa. A técnica é aprovada pela FAO, pela OMS e, no Brasil, regulada pela Anvisa (RDC 21/2001).",
  ["Diferencia irradiação de contaminação", "Diz que não ficam átomos radioativos no alimento", "Cita o efeito útil (destruir microrganismos, conservar)", "Cita uma fonte confiável ou a regulamentação"],
  ["Irradiar ≠ contaminar.", "Pense na radiografia.", "Quem regula no Brasil?"], ["iaeaAlim", "anvisa"]);
Dc("a-086", "aplicacoes", 5, "Avalie a energia nuclear como fonte de eletricidade: cite pelo menos um benefício e um risco, e proponha um critério para decidir.",
  "Benefícios: produz muita energia com pouco combustível e quase não emite gases de efeito estufa durante a operação. Riscos: acidentes graves (Chernobyl, 1986; Fukushima, 2011) e rejeitos de meia-vida longa que precisam de guarda segura. Um critério razoável compara, com dados, as emissões, a segurança por energia gerada, o custo e a gestão dos rejeitos, diante das alternativas disponíveis.",
  ["Cita pelo menos um benefício com justificativa", "Cita pelo menos um risco com justificativa", "Propõe um critério de decisão baseado em evidências", "Não usa tom alarmista nem apenas opinião"],
  ["Pense em emissões de CO₂.", "Pense em rejeitos e acidentes.", "Que dados usaria para decidir?"], ["wna", "chernobyl", "fukushima"]);

/* ============ Proteção radiológica conceitual ============ */
M("a-087", "protecao", 1, "Quais são os três cuidados práticos para reduzir a exposição à radiação externa?", "Tempo, distância e blindagem",
  [["Calor, frio e umidade", "identificacao", "Temperatura e umidade não reduzem a exposição."], ["Luz, som e cor", "identificacao", "Não são medidas de proteção radiológica."], ["Comer, beber e dormir", "identificacao", "Não são medidas de proteção radiológica."]],
  "Menos tempo perto da fonte, mais distância e uma barreira adequada entre a fonte e a pessoa.", ["Quanto tempo?", "Quão longe?", "Com o quê entre você e a fonte?"], ["cnen", "icrp103"]);
C("a-088", "protecao", 3, "A 1 m de uma pequena fonte, a taxa de dose é de 80 µSv/h. Pela lei do inverso do quadrado da distância, qual é a taxa a 2 m?", { v: 20, tol: 0, unid: "µSv/h" },
  [{ v: 40, cat: "calculo", dis: "Dividiu por 2; a taxa cai com o quadrado da distância, então divida por 2² = 4." }, { v: 160, cat: "calculo", dis: "Afastar-se diminui a taxa, não aumenta." }, { v: 320, cat: "calculo", dis: "Multiplicou por 4; o certo é dividir." }],
  "Dobrar a distância divide a taxa por 2² = 4: 80 ÷ 4 = 20 µSv/h.", ["A taxa cai com o quadrado da distância.", "2² = 4.", "80 ÷ 4."], ["okuno", "icrp103"]);
M("a-089", "protecao", 2, "Qual é a diferença entre irradiação e contaminação?", "Na irradiação, a pessoa recebe radiação de uma fonte externa; na contaminação, o material radioativo fica sobre ou dentro do corpo",
  [["São a mesma coisa", "identificacao", "São situações diferentes, com cuidados diferentes."], ["Na irradiação, a pessoa fica radioativa", "identificacao", "Irradiada, a pessoa não fica radioativa; contaminada, carrega o material."], ["A contaminação só acontece com radiação γ", "emissao", "Contaminar é ter o material radioativo junto; qualquer emissor pode contaminar."]],
  "Em Goiânia (1987), o pó de cloreto de césio-137 contaminou pessoas e locais: por isso houve descontaminação e rejeitos.", ["Contaminar = levar o material junto.", "Irradiar = receber a radiação de fora.", "Pense em Goiânia."], ["goiania", "cnen"]);
M("a-090", "protecao", 3, "Por que uma fonte α é pouco perigosa fora do corpo, mas muito perigosa se for inalada ou ingerida?", "Fora do corpo a pele a barra; dentro, ela deposita toda a energia em tecidos vivos próximos",
  [["Porque a α só existe dentro do corpo", "emissao", "A α existe fora também; a diferença é o que há entre a fonte e as células."], ["Porque dentro do corpo a α vira γ", "gama", "A α não vira γ."], ["Porque a pele absorve a α e fica radioativa", "identificacao", "A pele barra a α, mas não fica radioativa por isso."]],
  "A α ioniza muito em curta distância. Na pele morta, não chega às células vivas; inalada (como o radônio e seus filhos), atinge direto os pulmões.", ["Qual o alcance da α?", "A camada externa da pele é morta.", "Pense no radônio nos pulmões."], ["okuno", "who"]);
M("a-091", "protecao", 3, "O que o princípio ALARA (otimização) recomenda?", "Manter as doses tão baixas quanto razoavelmente possível, mesmo abaixo dos limites",
  [["Usar a maior dose permitida", "identificacao", "É o contrário: o limite não é meta."], ["Nunca usar radiação em medicina", "identificacao", "O princípio admite o uso justificado, com doses otimizadas."], ["Só se proteger de radiação γ", "emissao", "Vale para qualquer radiação ionizante."]],
  "ALARA = as low as reasonably achievable. Com justificação e limitação de dose, é a base da proteção radiológica (ICRP 103).", ["A sigla começa com ‘as low as’.", "Limite não é meta.", "Justificar, otimizar, limitar."], ["icrp103", "gsr3"]);
M("a-092", "protecao", 2, "Por que o radônio preocupa em ambientes fechados?", "Porque é um gás radioativo que sai do solo e se acumula em lugares pouco ventilados",
  [["Porque é um metal que gruda nas paredes", "identificacao", "O radônio é um gás nobre."], ["Porque emite só ondas de rádio", "identificacao", "O nome vem do rádio (elemento), não de ondas de rádio; ele emite α."], ["Porque é produzido por celulares", "identificacao", "Ele vem do decaimento do rádio no solo e nas rochas."]],
  "O ²²²Rn (α, 3,8222 dias) vem do ²²⁶Ra. Inalado, ele e seus filhos depositam α nos pulmões. Ventilar reduz a concentração.", ["Vem do solo.", "É um gás.", "Ventilação ajuda."], ["who", "unscear"]);
VF("a-093", "protecao", 2, "Dobrar a distância de uma pequena fonte reduz a taxa de dose a um quarto.", true, "calculo", "Lei do inverso do quadrado: (1/2)² = 1/4.",
  "Verdadeiro, para uma fonte pequena e sem barreiras no caminho.", ["Inverso do quadrado.", "2² = 4.", "1/4."], ["okuno"]);
VF("a-094", "protecao", 2, "Uma pessoa irradiada por um aparelho de raios X passa a emitir radiação.", false, "identificacao", "Irradiação externa não deixa a pessoa radioativa.",
  "Falso. Ela recebeu radiação, mas não tem material radioativo no corpo.", ["Irradiar ≠ contaminar.", "Pense no exame de raio X.", "Desligado o aparelho, acabou a radiação."], ["cnen"]);
P("a-095", "protecao", 1, "Os três cuidados de proteção contra a radiação externa são tempo, ________ e blindagem.", ["distancia", "distância"], "identificacao",
  "É a distância.", "Tempo, distância e blindagem.", ["Afastar-se ajuda.", "Inverso do quadrado.", "Começa com ‘dis’."], ["cnen"]);
P("a-096", "protecao", 2, "O gás radioativo da série do urânio-238 que se acumula em porões e ambientes fechados é o ________.", ["radonio", "radônio", "radonio-222", "radônio-222", "rn", "rn-222"], "identificacao",
  "É o radônio (²²²Rn).", "²²⁶Ra → ²²²Rn + α.", ["É um gás nobre.", "Vem do rádio.", "Símbolo Rn."], ["who"]);
Dc("a-097", "protecao", 4, "Em 1987, em Goiânia, uma cápsula de césio-137 foi aberta por pessoas que não sabiam o que era. Explique por que o caso foi de contaminação, e não só de irradiação, e que lição ele deixa.",
  "A cápsula continha cloreto de césio-137 em pó, que se espalhou: grudou na pele, nas roupas e nas casas, e foi ingerido. Por isso houve contaminação (o material radioativo foi junto com as pessoas), além da irradiação. A lição é que fontes radioativas precisam de controle, identificação (o símbolo do trifólio) e descarte seguro, e que a população deve saber reconhecer o perigo e avisar as autoridades.",
  ["Explica que o material radioativo se espalhou com as pessoas e os objetos", "Diferencia contaminação de irradiação", "Cita uma lição de segurança (controle, sinalização ou descarte)", "Usa tom respeitoso, sem sensacionalismo"],
  ["A fonte era um pó.", "O pó foi levado para casas.", "Quem controla fontes no Brasil é a CNEN."], ["goiania", "cnen"]);

/* ============ Investigação científica ============ */
M("a-098", "investigacao", 2, "Num experimento de meia-vida com dados, o que é a variável independente?", "O número de lançamentos (o ‘tempo’ do experimento)",
  [["O número de dados que restam", "identificacao", "Essa é a variável dependente: ela muda conforme os lançamentos."], ["A cor dos dados", "identificacao", "A cor não interfere: é uma variável controlada ou irrelevante."], ["A meia-vida", "meiavida", "A meia-vida é o que se quer descobrir a partir dos dados."]],
  "A variável independente é a que o investigador escolhe (o lançamento); a dependente, a que se mede (os dados restantes).", ["O que você escolhe?", "O que você mede?", "A independente vai no eixo x."], ["atkins", "brown"]);
M("a-099", "investigacao", 3, "Dois grupos fizeram o sorteio de decaimento: um com 50 núcleos, outro com 5 000. O resultado de qual grupo tende a ficar mais perto da curva teórica?", "O de 5 000, porque a flutuação relativa diminui com mais núcleos",
  [["O de 50, porque é mais fácil contar", "calculo", "Contar é mais fácil, mas a flutuação relativa é maior."], ["Os dois ficam iguais", "calculo", "Com poucos núcleos, as diferenças em relação à teoria são bem maiores."], ["Nenhum, porque o sorteio não tem relação com a teoria", "identificacao", "O sorteio reproduz a teoria em média; é isso que o experimento mostra."]],
  "A flutuação relativa cai aproximadamente com 1/√N: muitos núcleos deixam a curva experimental colada na teórica.", ["Pense em lançar 10 moedas ou 10 000.", "Estatística de muitos eventos.", "Veja o experimento de população no laboratório."], ["krane", "okuno"]);
M("a-100", "investigacao", 3, "Um detector marca 30 contagens por minuto longe de qualquer fonte. O que isso indica?", "A radiação natural de fundo, que deve ser descontada das medidas",
  [["Que o detector está quebrado", "identificacao", "Há radiação natural em todo lugar; contagens de fundo são esperadas."], ["Que há uma fonte escondida no laboratório", "identificacao", "Sem outras evidências, o mais provável é o fundo natural."], ["Que o ar é radioativo só no laboratório", "identificacao", "O fundo existe em todo lugar: solo, ar (radônio) e raios cósmicos."]],
  "Toda medida inclui o fundo (solo, materiais de construção, radônio, raios cósmicos). Subtrai-se o fundo da medida com a fonte.", ["Existe radiação natural?", "De onde ela vem?", "Medida líquida = medida − fundo."], ["unscear", "knoll"]);
M("a-101", "investigacao", 4, "Uma estudante diz: ‘a meia-vida do meu sorteio deu 0,93 em vez de 1,0, então a teoria está errada’. Qual é a melhor resposta?", "Repetir o experimento, juntar os dados e comparar com a incerteza esperada antes de concluir",
  [["Ela tem razão: qualquer diferença prova que a teoria está errada", "calculo", "Diferenças pequenas são esperadas num processo aleatório."], ["Apagar os dados e usar o valor teórico", "identificacao", "Apagar dados não é científico: registram-se e analisam-se."], ["Mudar o número de núcleos até dar 1,0", "identificacao", "Ajustar o experimento até dar o valor esperado é viés."]],
  "Uma conclusão se apoia em evidências suficientes: repetições, incerteza e comparação honesta.", ["O processo é aleatório.", "Uma medida basta?", "Pense em repetição e incerteza."], ["krane"]);
VF("a-102", "investigacao", 2, "Uma hipótese precisa poder ser testada com dados.", true, "identificacao", "Uma hipótese que não pode ser testada não ajuda a investigar.",
  "Verdadeiro. A hipótese é uma explicação provisória que os dados podem confirmar ou refutar.", ["Hipótese × opinião.", "Dá para testar?", "Pense no experimento com dados."], ["atkins"]);
O("a-103", "investigacao", 2, "Ordene as etapas de uma investigação científica, como no Investigar do RadioLab.", ["Problema", "Hipótese", "Planejamento", "Coleta de dados", "Análise", "Conclusão"], "identificacao",
  "A conclusão vem por último, apoiada na análise dos dados coletados.", "Problema → hipótese → planejamento → coleta → análise → conclusão.", ["Começa com uma pergunta.", "Antes de medir, planeja-se.", "Conclui-se só no fim."], ["atkins"]);
Dc("a-104", "investigacao", 4, "Planeje um experimento com 100 dados para estimar a meia-vida do ‘decaimento’ em que sai o número 6. Diga as variáveis, o procedimento e como achar a meia-vida.",
  "Variável independente: o número de lançamentos. Dependente: quantos dados restam. Controladas: o tipo de dado e a regra (sai o 6). Procedimento: lançar os 100 dados, retirar os que deram 6, anotar quantos restam e repetir até sobrar poucos; repetir o experimento para ter mais dados. Análise: fazer o gráfico de dados restantes × lançamentos e ler quando restam 50; a previsão é de cerca de 3,8 lançamentos (ln 2 / ln(6/5)).",
  ["Identifica as variáveis independente, dependente e controladas", "Descreve um procedimento que pode ser repetido", "Explica como ler a meia-vida no gráfico ou na tabela", "Prevê repetições para reduzir a flutuação"],
  ["O ‘tempo’ é o lançamento.", "O que se conta a cada lançamento?", "Quando restam 50?"], ["atkins", "brown"]);

/* ============ Interpretação de gráficos (autorais) ============ */
const curva = (N0, T, tmax, n) => Array.from({ length: n + 1 }, (_, i) => { const x = tmax * i / n; return { x: +x.toFixed(3), y: Math.round(N0 * Math.pow(0.5, x / T)) }; });
au({ id: "a-105", tema: "graficos", nivel: 2, formato: "grafico", objetivo: "Reconhecer a forma exponencial do decaimento.", habilidade: hab.graficos,
  enun: "O gráfico mostra uma curva hipotética em que a quantidade cai sempre o mesmo número de núcleos por dia. Ele representa um decaimento radioativo?",
  grafico: { titulo: "Curva hipotética (linear), não é dado real", x: "tempo (dias)", y: "núcleos restantes", pts: [0, 1, 2, 3, 4, 5].map(x => ({ x, y: 1000 - 200 * x })), metade: null },
  op: ["Não: no decaimento cai sempre a mesma fração, e a curva é exponencial", "Sim: toda curva que desce é de decaimento", "Sim: a meia-vida é de 5 dias", "Não: no decaimento a quantidade aumenta"], c: 0,
  cats: [null, "meiavida", "meiavida", "identificacao"], dis: [null, "Descer não basta: o decaimento perde a mesma fração (metade a cada meia-vida), não a mesma quantidade.", "Numa reta a ‘meia-vida’ mudaria com o tempo; em 5 dias a reta chega a zero, o que o decaimento nunca faz.", "No decaimento a quantidade de núcleos instáveis diminui."],
  res: "No decaimento, a quantidade cai pela metade a cada meia-vida: a curva é exponencial e nunca chega a zero de uma vez. Uma reta significa perder a mesma quantidade por tempo.", ajudas: ["Quanto cai em cada dia?", "E no decaimento, o que é constante?", "Compare com as curvas do laboratório."], ref: ["krane", "brown"] });
au({ id: "a-106", tema: "graficos", nivel: 3, formato: "grafico", objetivo: "Ler no gráfico a fração restante depois de várias meias-vidas.", habilidade: hab.graficos,
  enun: "O gráfico mostra a curva teórica do radônio-222 (meia-vida de 3,8222 dias), começando com 800 núcleos. Pelo gráfico, quantos núcleos restam em 7,6444 dias?",
  grafico: { titulo: "Radônio-222: curva teórica", x: "tempo (dias)", y: "núcleos restantes", pts: curva(800, 3.8222, 15.2888, 16), metade: 3.8222 },
  op: ["200", "400", "100", "0"], c: 0, cats: [null, "meiavida", "meiavida", "meiavida"],
  dis: [null, "400 é o valor em uma meia-vida (3,8 dias); 7,64 dias são duas.", "100 seria em três meias-vidas (11,5 dias).", "A curva nunca chega a zero nesse intervalo."],
  res: "7,6444 dias = 2 meias-vidas: 800 → 400 → 200.", ajudas: ["Ache 7,6 no eixo do tempo.", "São duas meias-vidas.", "800 ÷ 4."], ref: ["iaea"] });
au({ id: "a-107", tema: "graficos", nivel: 4, formato: "grafico", objetivo: "Reconhecer a radiação de fundo num gráfico de contagens.", habilidade: hab.graficos,
  enun: "Dados simulados: um detector mede uma fonte de meia-vida curta. As contagens caem e depois ficam em torno de 30 por minuto. O que explica esse patamar?",
  grafico: { titulo: "Contagens por minuto (dados simulados)", x: "tempo (min)", y: "contagens por minuto", pts: curva(600, 4, 32, 16).map(p => ({ x: p.x, y: p.y + 30 })), metade: null },
  op: ["A radiação natural de fundo, que continua depois que a fonte quase acabou", "A fonte parou de decair", "A meia-vida aumentou com o tempo", "O detector passou a contar em dobro"], c: 0,
  cats: [null, "meiavida", "meiavida", "calculo"], dis: [null, "A fonte continua decaindo; o patamar é outra coisa.", "A meia-vida não muda.", "Não há motivo para o detector dobrar as contagens."],
  res: "O fundo (solo, ar, raios cósmicos) soma cerca de 30 contagens por minuto a toda medida. Para a meia-vida da fonte, subtrai-se o fundo.", ajudas: ["Existe radiação sem fonte nenhuma?", "O patamar não cai.", "Medida líquida = total − fundo."], ref: ["unscear", "knoll"] });

/* ============ Interpretação de imagem (SVG) ============ */
/* núcleo desenhado com cores fixas: vermelhas = prótons, cinzas = nêutrons (a contagem é a que o enunciado pede) */
function nucleoSVG(p, n){
  const cores = [...Array(p).fill("#d94c3d"), ...Array(n).fill("#9aa5b1")];
  for (let i = cores.length - 1; i > 0; i--) { const j = (i * 7 + 3) % (i + 1); [cores[i], cores[j]] = [cores[j], cores[i]]; }
  const c = cores.map((cor, i) => { const a = i * 2.4, d = 10 * Math.sqrt(i); return `<circle cx="${(90 + d * Math.cos(a)).toFixed(1)}" cy="${(75 + d * Math.sin(a)).toFixed(1)}" r="11" fill="${cor}" stroke="#fff" stroke-width="1.5"/>`; }).join("");
  return `<svg viewBox="0 0 260 150" role="img" aria-label="Núcleo com ${p} prótons (vermelhos) e ${n} nêutrons (cinzas)">${c}<circle cx="190" cy="50" r="8" fill="#d94c3d"/><text x="204" y="55" font-size="13">próton</text><circle cx="190" cy="80" r="8" fill="#9aa5b1"/><text x="204" y="85" font-size="13">nêutron</text></svg>`;
}
const img = (id, tema, nivel, enun, svg, certa, erradas, res, ajudas, ref) => M(id, tema, nivel, enun, certa, erradas, res, ajudas, ref, { formato: "imagem", svg, objetivo: "Interpretar uma imagem científica." });
img("a-108", "estrutura", 2, "A imagem mostra um núcleo com 3 prótons (vermelhos) e 4 nêutrons (cinzas). Que nuclídeo é?", nucleoSVG(3, 4), "⁷₃Li (lítio-7)",
  [["⁴₃Li", "massa", "A conta os prótons e os nêutrons: 3 + 4 = 7."], ["⁷₄Be", "atomico", "Z é o número de prótons (3), e Z = 3 é o lítio."], ["³₃Li", "massa", "3 é só o número de prótons; A = 3 + 4."]],
  "Z = 3 (lítio), A = 3 + 4 = 7: ⁷₃Li.", ["Conte as vermelhas.", "Some todas.", "Z = 3 é o lítio."], ["brown"]);
const raios = `<svg viewBox="0 0 320 150" role="img" aria-label="Três feixes, 1, 2 e 3, saem de uma fonte à esquerda. O feixe 1 para na folha de papel; o 2 para na placa de alumínio; o 3 atravessa as duas e é reduzido pelo bloco de chumbo">
<rect x="4" y="60" width="26" height="30" fill="#f4c542" stroke="#333"/><text x="6" y="108" font-size="11">fonte</text>
<line x1="30" y1="40" x2="96" y2="40" stroke="#d94c3d" stroke-width="3"/><text x="40" y="34" font-size="13">1</text>
<line x1="30" y1="75" x2="166" y2="75" stroke="#257de0" stroke-width="3"/><text x="40" y="69" font-size="13">2</text>
<line x1="30" y1="112" x2="250" y2="112" stroke="#00a37a" stroke-width="3"/><line x1="274" y1="112" x2="312" y2="112" stroke="#00a37a" stroke-width="1.5" stroke-dasharray="4 3"/><text x="40" y="106" font-size="13">3</text>
<rect x="96" y="20" width="4" height="115" fill="#e9dcc0"/><text x="82" y="146" font-size="11">papel</text>
<rect x="166" y="20" width="8" height="115" fill="#b9c3cc"/><text x="148" y="146" font-size="11">alumínio</text>
<rect x="250" y="20" width="24" height="115" fill="#5f6b77"/><text x="244" y="146" font-size="11">chumbo</text></svg>`;
img("a-109", "emissoes", 2, "Na imagem, três radiações saem da mesma fonte. Qual feixe é a radiação β⁻?", raios, "O feixe 2, barrado pelo alumínio",
  [["O feixe 1, barrado pelo papel", "emissao", "O que o papel barra é a α."], ["O feixe 3, que atravessa o alumínio", "gama", "O que atravessa tudo e só é reduzido pelo chumbo é a γ."], ["Nenhum: a β⁻ não é barrada", "emissao", "Alguns milímetros de alumínio barram a β⁻."]],
  "1 = α (papel), 2 = β⁻ (alumínio), 3 = γ (reduzida pelo chumbo).", ["Ordem de penetração: α < β < γ.", "A do meio.", "Alumínio."], ["cnen", "okuno"]);
img("a-110", "emissoes", 3, "Na mesma imagem, qual feixe tem o maior poder de ionização ao longo do caminho?", raios, "O feixe 1 (α)",
  [["O feixe 3 (γ)", "gama", "A γ é a mais penetrante, justamente porque ioniza pouco por centímetro."], ["O feixe 2 (β⁻)", "emissao", "A β⁻ ioniza menos que a α."], ["Os três ionizam igual", "emissao", "Ionização e penetração variam em sentidos opostos."]],
  "O feixe que para logo (α) é o que perde a energia mais depressa, ionizando muito.", ["Quem perde energia mais rápido?", "O que para no papel.", "Ionização é o inverso da penetração."], ["okuno"]);
const campo = `<svg viewBox="0 0 300 160" role="img" aria-label="Três feixes, A, B e C, entram entre uma placa positiva em cima e uma negativa embaixo. A curva para cima forte, B segue reto, C curva para baixo suave">
<rect x="90" y="8" width="180" height="10" fill="#d94c3d"/><text x="276" y="18" font-size="14">+</text>
<rect x="90" y="142" width="180" height="10" fill="#257de0"/><text x="276" y="152" font-size="14">−</text>
<rect x="6" y="70" width="24" height="20" fill="#f4c542" stroke="#333"/>
<path d="M30 80 L90 80 Q170 78 250 26" fill="none" stroke="#444" stroke-width="2.5"/><text x="254" y="30" font-size="13">A</text>
<path d="M30 80 L270 80" fill="none" stroke="#444" stroke-width="2.5"/><text x="274" y="84" font-size="13">B</text>
<path d="M30 80 L90 80 Q170 82 250 112" fill="none" stroke="#444" stroke-width="2.5"/><text x="254" y="120" font-size="13">C</text></svg>`;
img("a-111", "emissoes", 4, "Três feixes passam entre placas eletrizadas (positiva em cima, negativa embaixo). A desvia muito para cima, B segue reto e C desvia pouco para baixo. Qual é a identificação correta?", campo, "A = β⁻, B = γ, C = α",
  [["A = α, B = γ, C = β⁻", "carga", "A α é positiva: é atraída pela placa negativa, embaixo."], ["A = γ, B = α, C = β⁻", "gama", "A γ não tem carga: é a que segue reto."], ["A = α, B = β⁻, C = γ", "carga", "Quem segue reto é a γ; as partículas com carga desviam."]],
  "A β⁻ (negativa e muito leve) desvia muito para a placa positiva; a α (positiva e pesada) desvia pouco para a negativa; a γ segue reto.", ["Opostos se atraem.", "A mais leve desvia mais.", "Sem carga, sem desvio."], ["okuno", "nobel"]);
const trifolio = `<svg viewBox="0 0 160 160" role="img" aria-label="Símbolo amarelo e preto com um círculo central e três pás"><rect width="160" height="160" fill="#f4c542"/>
<circle cx="80" cy="80" r="12" fill="#111"/>${[0, 120, 240].map(a => `<path d="M80 80 L${(80 + 62 * Math.cos((a - 90 - 30) * Math.PI / 180)).toFixed(1)} ${(80 + 62 * Math.sin((a - 90 - 30) * Math.PI / 180)).toFixed(1)} A62 62 0 0 1 ${(80 + 62 * Math.cos((a - 90 + 30) * Math.PI / 180)).toFixed(1)} ${(80 + 62 * Math.sin((a - 90 + 30) * Math.PI / 180)).toFixed(1)} Z" fill="#111" transform="translate(0 0)"/>`).join("")}<circle cx="80" cy="80" r="20" fill="#f4c542"/><circle cx="80" cy="80" r="12" fill="#111"/></svg>`;
img("a-112", "protecao", 1, "O que indica este símbolo, afixado em equipamentos e portas?", trifolio, "Presença de fonte de radiação ionizante",
  [["Perigo de choque elétrico", "identificacao", "O choque elétrico tem outro símbolo (um raio)."], ["Material inflamável", "identificacao", "O inflamável é indicado por uma chama."], ["Área de descanso", "identificacao", "É um símbolo de advertência, não de descanso."]],
  "É o trifólio, símbolo internacional da radiação ionizante. Em Goiânia, ninguém reconheceu a cápsula: aprender o símbolo também é proteção.", ["Amarelo e preto = advertência.", "Três pás.", "Aparece em equipamentos de radiologia."], ["cnen", "goiania"]);
const seta = `<svg viewBox="0 0 240 170" role="img" aria-label="Diagrama com N no eixo horizontal e Z no vertical. Uma seta vai de um ponto para outro ponto 2 unidades à esquerda e 2 abaixo">
<line x1="30" y1="150" x2="230" y2="150" stroke="#333"/><line x1="30" y1="150" x2="30" y2="10" stroke="#333"/><text x="218" y="166" font-size="12">N</text><text x="12" y="20" font-size="12">Z</text>
${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<line x1="${50 + i * 24}" y1="150" x2="${50 + i * 24}" y2="146" stroke="#333"/>`).join("")}
<circle cx="170" cy="50" r="7" fill="#257de0"/><circle cx="122" cy="98" r="7" fill="#00a37a"/><line x1="165" y1="55" x2="128" y2="92" stroke="#d94c3d" stroke-width="3"/><path d="M128 92 l3 -10 l7 7 z" fill="#d94c3d"/>
<text x="178" y="46" font-size="12">pai</text><text x="92" y="116" font-size="12">filho</text></svg>`;
img("a-113", "equacoes", 4, "No diagrama de nêutrons (N) × prótons (Z), a seta liga o pai ao filho: N diminui 2 e Z diminui 2. Que decaimento ela representa?", seta, "Alfa (α)",
  [["Beta menos (β⁻)", "emissao", "Na β⁻, N diminui 1 e Z aumenta 1 (a seta iria para cima e para a esquerda)."], ["Gama (γ)", "gama", "A γ não muda N nem Z: não haveria seta."], ["Beta mais (β⁺)", "emissao", "Na β⁺, Z diminui 1 e N aumenta 1."]],
  "A α leva 2 prótons e 2 nêutrons: a seta desce 2 em Z e recua 2 em N.", ["Quanto muda Z?", "Quanto muda N?", "Quem leva 2 e 2?"], ["krane"]);

/* ============ Atividades em 3D (autorais) ============ */
const d3 = (id, tema, nivel, modelo, enun, certa, erradas, res, ajudas, ref) => M(id, tema, nivel, enun, certa, erradas, res, ajudas, ref, { formato: "tresd", modelo, objetivo: "Observar um modelo 3D e tirar uma conclusão." });
d3("a-114", "emissoes", 2, "rn-222", "Abra o ²²²Rn nos Modelos 3D, no estilo ‘Transformação’. Que partícula sai do núcleo?", "Uma α (2 prótons e 2 nêutrons)",
  [["Um elétron (β⁻)", "emissao", "O ²²²Rn decai por α (dado da base)."], ["Nada: o radônio é estável", "identificacao", "O ²²²Rn é radioativo (meia-vida de 3,8222 dias)."], ["Um nêutron sozinho", "emissao", "Não é emissão de nêutron."]],
  "²²²₈₆Rn → ²¹⁸₈₄Po + ⁴₂α.", ["Veja quantas esferas saem juntas.", "Duas de cada cor.", "É um núcleo de hélio."], ["iaea"]);
d3("a-115", "estrutura", 3, "c-14", "Abra o ¹⁴C nos Modelos 3D e compare o número de prótons e de nêutrons. O que explica que ele seja instável?", "Tem nêutrons a mais (8 nêutrons para 6 prótons) e decai por β⁻, virando ¹⁴N",
  [["Tem prótons a mais e emite α", "neutrons", "Tem 6 prótons e 8 nêutrons: sobram nêutrons. E decai por β⁻."], ["É estável: nada acontece", "identificacao", "O ¹⁴C decai por β⁻ (5 700 anos)."], ["Tem o mesmo número de prótons e de nêutrons", "neutrons", "N = 8 e Z = 6."]],
  "Com nêutrons a mais, um nêutron vira próton (β⁻): ¹⁴₆C → ¹⁴₇N + ⁰₋₁β.", ["Conte as esferas de cada cor.", "N = 8, Z = 6.", "Nêutron sobrando → β⁻."], ["iaea"]);
d3("a-116", "series", 3, "u-238", "Abra o ²³⁸U nos Modelos 3D e siga o primeiro decaimento da série. Qual é o primeiro produto?", "²³⁴Th (tório-234)",
  [["²³⁴Pa", "ordem", "O ²³⁴Pa vem depois, da β⁻ do ²³⁴Th."], ["²³⁸Np", "carga", "Isso seria uma β⁻ do ²³⁸U, que não é o modo da base."], ["²⁰⁶Pb", "ordem", "O ²⁰⁶Pb é o fim da série, não o primeiro produto."]],
  "²³⁸U → ²³⁴Th + α (100 % dos decaimentos, base do IAEA).", ["A série começa com uma α.", "A − 4, Z − 2.", "Z = 90 é o tório."], ["iaea"]);
d3("a-117", "emissoes", 3, "co-60", "Abra o ⁶⁰Co nos Modelos 3D. Ele decai por β⁻ para ⁶⁰Ni. O que acontece com o número de prótons?", "Aumenta 1 (de 27 para 28)",
  [["Diminui 2", "emissao", "Isso seria uma α."], ["Fica igual", "gama", "Isso seria uma γ; na β⁻, Z aumenta."], ["Diminui 1", "carga", "Isso seria β⁺ ou captura eletrônica."]],
  "Na β⁻ um nêutron vira próton: Z 27 → 28 e A continua 60.", ["β⁻: n → p.", "Z + 1.", "Cobalto (27) → níquel (28)."], ["iaea"]);

/* ============ Mais múltipla escolha e VF para completar os temas ============ */
M("a-118", "conceitos", 2, "Qual é a principal fonte da dose de radiação natural que a população recebe, em média, no mundo?", "A inalação de radônio e de seus produtos",
  [["As usinas nucleares", "identificacao", "A contribuição das usinas para o público é muito pequena."], ["Os telefones celulares", "identificacao", "Celulares emitem radiação não ionizante."], ["Os raios cósmicos, sempre", "identificacao", "Os raios cósmicos contribuem, mas em média menos que o radônio."]],
  "Segundo o UNSCEAR (2008), a inalação (sobretudo radônio) responde por cerca de metade da dose natural média, de cerca de 2,4 mSv por ano.", ["É um gás.", "Vem do solo.", "Série do urânio-238."], ["unscear"]);
VF("a-119", "conceitos", 3, "Celulares e fornos de micro-ondas emitem radiação ionizante.", false, "identificacao", "Eles emitem radiação eletromagnética de baixa energia, não ionizante.",
  "Falso. Micro-ondas e ondas de rádio não têm energia para ionizar átomos.", ["Energia da radiação importa.", "Ionizar = arrancar elétrons.", "Rádio e micro-ondas têm baixa energia."], ["okuno"]);
M("a-120", "aplicacoes", 3, "Na radioterapia, o tratamento é dividido em várias sessões principalmente para:", "Dar tempo para os tecidos sadios se recuperarem entre as sessões",
  [["Deixar o paciente radioativo aos poucos", "identificacao", "Na teleterapia o paciente não fica radioativo."], ["Esfriar o aparelho", "identificacao", "O motivo é biológico, não técnico."], ["Aumentar a dose nos tecidos sadios", "identificacao", "O objetivo é o contrário: poupar os tecidos sadios."]],
  "O fracionamento aproveita a diferença de recuperação entre células sadias e tumorais.", ["Pense nos tecidos sadios.", "Recuperação entre sessões.", "Objetivo: maximizar o efeito no tumor."], ["inca", "okuno"]);
M("a-121", "series", 3, "Por que rádio e radônio são encontrados em rochas com urânio?", "Porque são membros da série do urânio-238, produzidos continuamente pelo decaimento",
  [["Porque foram colocados ali por mineração", "identificacao", "Eles se formam naturalmente pelo decaimento."], ["Porque têm meia-vida maior que a do urânio", "meiavida", "Têm meia-vida bem menor; existem porque são repostos pela série."], ["Porque são isótopos do urânio", "atomico", "Têm Z diferente: são outros elementos."]],
  "O ²³⁸U decai lentamente e repõe os membros da série; por isso o ²²⁶Ra (1 600 anos) ainda existe na natureza.", ["Eles são filhos de quem?", "Veja a série do ²³⁸U.", "Sem urânio, sumiriam."], ["iaea"]);
M("a-122", "meiavida", 4, "A vida média (τ) de um radionuclídeo é:", "Cerca de 1,44 vez a meia-vida (τ = T / ln 2)",
  [["Igual à meia-vida", "meiavida", "São grandezas diferentes: τ = T / ln 2 ≈ 1,44 T."], ["Metade da meia-vida", "meiavida", "A vida média é maior que a meia-vida."], ["O tempo para tudo decair", "meiavida", "Esse tempo não existe: nunca chega a zero."]],
  "τ = 1/λ = T / ln 2 ≈ 1,443 T. É o tempo médio de vida de um núcleo.", ["ln 2 ≈ 0,693.", "1 / 0,693 ≈ 1,44.", "τ > T."], ["krane"]);
VF("a-123", "equacoes", 3, "Na captura eletrônica, o núcleo captura um elétron, e o número atômico aumenta 1.", false, "carga", "Na captura eletrônica, um próton vira nêutron: Z diminui 1.",
  "Falso. p + e⁻ → n + neutrino: Z − 1, A igual.", ["Um próton some.", "Mesmo efeito da β⁺.", "Z diminui."], ["krane"]);
M("a-124", "protecao", 3, "Por que os trabalhadores que lidam com radiação usam dosímetro?", "Para medir a dose recebida e garantir que fique abaixo dos limites",
  [["Para se proteger da radiação", "identificacao", "O dosímetro mede; não protege."], ["Para deixar de ser irradiado", "identificacao", "Ele registra a exposição, não a impede."], ["Para identificar a fonte", "identificacao", "Ele mede a dose acumulada na pessoa."]],
  "O dosímetro registra a dose acumulada; é um instrumento de controle, não de blindagem.", ["Medir × proteger.", "Dose acumulada.", "Limites de dose ocupacional."], ["gsr3", "cnen"]);

export const AUTORAIS = Q;
