/* RadioLab 3D · os 10 experimentos do laboratório virtual (V7.0, seção 22). Só conteúdo: a simulação de cada um
   (campo "sim") fica em js/laboratorio.js. Todo experimento é virtual e conceitual: não pede manipulação de material
   radioativo e não substitui procedimentos profissionais de proteção radiológica.
   [[mv:id]], [[nome:id]] e [[n:id]] trazem os valores da base (IAEA). Referências: chaves de REFS (jornada/indice.js) ou de REFS_LAB. */

export const REFS_LAB = {
  gsr3: "IAEA. Radiation Protection and Safety of Radiation Sources: International Basic Safety Standards (General Safety Requirements Part 3). Viena: IAEA, 2014.",
  intcal: "REIMER, P. J. et al. The IntCal20 Northern Hemisphere radiocarbon age calibration curve (0–55 cal kBP). Radiocarbon, v. 62, n. 4, p. 725-757, 2020.",
  patterson: "PATTERSON, C. Age of meteorites and the earth. Geochimica et Cosmochimica Acta, v. 10, p. 230-237, 1956.",
  who: "WHO. WHO Handbook on Indoor Radon: a public health perspective. Genebra: Organização Mundial da Saúde, 2009.",
  knoll: "KNOLL, G. F. Radiation Detection and Measurement. 4. ed. Hoboken: Wiley, 2010.",
  sit: "DYCK, V. A.; HENDRICHS, J.; ROBINSON, A. S. (ed.). Sterile Insect Technique: principles and practice in area-wide integrated pest management. 2. ed. Boca Raton: CRC Press; IAEA, 2021.",
  anvisa: "BRASIL. Agência Nacional de Vigilância Sanitária. Resolução RDC nº 21, de 26 de janeiro de 2001: regulamento técnico para irradiação de alimentos.",
  cnenRej: "CNEN. Norma CNEN NN 8.01: Gerência de rejeitos radioativos de baixo e médio níveis de radiação. Rio de Janeiro: CNEN, 2014.",
  wna: "WORLD NUCLEAR ASSOCIATION. Nuclear Power Reactors; Radioactive Waste Management (informações públicas). Londres: WNA. https://world-nuclear.org/"
};

export const AVISO = "Experimento virtual e conceitual. Os números da simulação são dados simulados, gerados por sorteio ou por fórmula. Nada aqui substitui os procedimentos de proteção radiológica feitos por profissionais habilitados, e nenhum experimento pede manipular material radioativo de verdade.";

export const EXPERIMENTOS = [
  { id: "populacao", n: 1, ic: "🟥", t: "Decaimento de uma população de núcleos", sim: "populacao",
    intro: "Uma amostra radioativa tem um número enorme de núcleos instáveis. Nenhum deles avisa quando vai decair. Mesmo assim, a quantidade que resta na amostra segue uma curva muito regular. Neste experimento você acompanha uma população de núcleos virtuais, meia-vida a meia-vida.",
    objetivo: "Observar que, a cada meia-vida, cerca de metade dos núcleos restantes decai, e comparar o resultado do sorteio com a previsão da fórmula N = N₀ × (1/2)ⁿ.",
    fund: "O decaimento é um processo aleatório: em um intervalo de uma meia-vida, cada núcleo tem 50 % de chance de decair, independentemente dos outros e da idade que tem. Para uma população grande, a fração que decai fica muito perto de 50 %, e o número de núcleos restantes depois de n meias-vidas é N = N₀ × (1/2)ⁿ. A curva não chega a zero em um tempo fixo: ela cai pela metade de novo a cada meia-vida.",
    hipotese: "Se começarmos com 400 núcleos, quantos você espera que restem depois de 3 meias-vidas? Será exatamente esse número?",
    variaveis: { ind: "número de meias-vidas passadas (n)", dep: "número de núcleos restantes (N)", ctrl: "a chance de decair em cada meia-vida (50 %) e o tamanho inicial da população (N₀)" },
    proc: ["Escolha o tamanho da população (100, 400 ou 1 600 núcleos).", "Toque em “Passar uma meia-vida”: cada núcleo tem 50 % de chance de decair (fica cinza).", "Repita até 6 meias-vidas. A tabela e o gráfico são preenchidos sozinhos.", "Compare a coluna “sorteio” com a coluna “fórmula”.", "Recomece com outro tamanho e veja se a diferença entre sorteio e fórmula muda."],
    interp: "O sorteio quase nunca dá o número exato da fórmula, mas fica perto dele. Com 100 núcleos, as diferenças são visíveis; com 1 600, a curva do sorteio quase cobre a teórica. Isso mostra que a fórmula descreve a população, não cada núcleo.",
    concl: "Em cada meia-vida, cerca de metade dos núcleos restantes decai. O decaimento individual é imprevisível, mas o comportamento de muitos núcleos é estatisticamente previsível, e tanto mais previsível quanto maior a população.",
    q: [
      { p: "Uma amostra tem 800 núcleos instáveis. Depois de 3 meias-vidas, a fórmula prevê quantos restantes?", op: ["100", "200", "266", "0"], c: 0, ex: "800 → 400 → 200 → 100: três vezes pela metade, 800 × (1/2)³ = 100." },
      { p: "No sorteio com 100 núcleos, depois de 1 meia-vida restaram 46. O que isso indica?", op: ["Flutuação estatística normal: metade é a previsão média, não uma regra exata", "A meia-vida mudou durante o experimento", "O sorteio está errado, deveria dar 50", "Alguns núcleos decaíram duas vezes"], c: 0, ex: "Com poucos núcleos, o resultado varia em torno de 50. A meia-vida é a mesma; o que muda é o acaso de cada sorteio." },
      { p: "Por que não é possível dizer qual núcleo vai decair primeiro?", op: ["Porque o decaimento de cada núcleo é aleatório: só a probabilidade é conhecida", "Porque os núcleos mais velhos decaem antes", "Porque falta um equipamento mais preciso", "Porque os núcleos combinam entre si quem decai"], c: 0, ex: "A chance de decair não depende da idade do núcleo nem dos vizinhos. Ela é a mesma para todos, a cada instante." }
    ], refs: ["krane", "okuno", "atkins"] },

  { id: "dados", n: 2, ic: "🎲", t: "Experimento virtual de meia-vida com dados", sim: "dados",
    intro: "Um modelo clássico das aulas de radioatividade usa dados: cada dado é um “núcleo”, e quem tirar 6 “decai” e sai do jogo. Aqui os dados são virtuais, e você pode lançar centenas de uma vez.",
    objetivo: "Medir a “meia-vida” de uma população de dados e comparar com o valor previsto pela probabilidade, (5/6)ⁿ = 1/2.",
    fund: "Em cada lançamento, um dado tem chance 1/6 de tirar 6 e sair, e 5/6 de continuar. Depois de n lançamentos, resta a fração (5/6)ⁿ. A metade é alcançada quando (5/6)ⁿ = 1/2, isto é, n = ln 2 / ln(6/5) ≈ 3,8 lançamentos: essa é a “meia-vida” dos dados. É uma analogia: núcleos reais não lançam dados, mas também têm uma probabilidade fixa de decair em cada intervalo de tempo.",
    hipotese: "Quantos lançamentos você acha que são necessários para que metade dos dados saia? E para sobrar só um quarto?",
    variaveis: { ind: "número de lançamentos", dep: "número de dados que continuam no jogo", ctrl: "a chance de sair em cada lançamento (1/6) e o número inicial de dados" },
    proc: ["Escolha quantos dados começam (50, 200 ou 1 000).", "Toque em “Lançar” para um lançamento por vez, ou em “Lançar até o fim” para 20 lançamentos.", "A tabela registra quantos dados continuam depois de cada lançamento.", "Leia no gráfico em que lançamento a curva passa pela linha da metade.", "Compare a sua “meia-vida” com os 3,8 lançamentos da teoria."],
    interp: "A curva dos dados tem a mesma forma da curva do decaimento: cai depressa no começo e devagar no fim, sempre pela mesma fração. Depois de cerca de 3,8 lançamentos sobra metade; depois de cerca de 7,6, um quarto.",
    concl: "Quando cada unidade tem uma chance fixa de “sair” por intervalo, a população decai de forma exponencial e tem uma meia-vida bem definida. Esse é o comportamento dos núcleos radioativos.",
    q: [
      { p: "Se a chance de sair em cada lançamento fosse 1/2 (uma moeda, em vez de um dado), qual seria a “meia-vida”?", op: ["1 lançamento", "2 lançamentos", "3,8 lançamentos", "6 lançamentos"], c: 0, ex: "Com chance 1/2, metade sai em cada lançamento: a meia-vida é de 1 lançamento." },
      { p: "Com 1 000 dados, depois de cerca de 7,6 lançamentos espera-se que restem aproximadamente:", op: ["250 dados", "500 dados", "125 dados", "0 dados"], c: 0, ex: "7,6 lançamentos são duas “meias-vidas” (2 × 3,8): 1 000 → 500 → 250." },
      { p: "Em que a analogia dos dados difere do decaimento real?", op: ["O dado precisa ser lançado; o núcleo decai sozinho, a qualquer instante, sem causa externa", "Os dados não seguem nenhuma probabilidade", "No decaimento real, todos os núcleos decaem ao mesmo tempo", "Não há nenhuma diferença"], c: 0, ex: "O dado muda só quando é lançado, em passos. O núcleo pode decair em qualquer instante, e nada de fora o faz decair." }
    ], refs: ["atkins", "brown"] },

  { id: "radiacoes", n: 3, ic: "🧱", t: "Comparação qualitativa entre as radiações α, β e γ", sim: "radiacoes",
    intro: "As radiações emitidas pelos núcleos não são todas iguais. Algumas são paradas por uma folha de papel; outras atravessam paredes. Neste experimento você compara, de forma qualitativa, a penetração e o desvio de cada uma.",
    objetivo: "Comparar o alcance, a carga, a massa e o poder de ionização das radiações alfa, beta e gama.",
    fund: "A partícula α é um núcleo de hélio (2 prótons e 2 nêutrons), de carga +2 e massa grande: ioniza muito e perde energia depressa, por isso é parada por uma folha de papel ou pela pele. A partícula β⁻ é um elétron criado no núcleo no momento do decaimento, de carga −1 e massa muito pequena: atravessa o papel e é parada por alguns milímetros de alumínio. A radiação γ é uma onda eletromagnética de alta energia, sem carga e sem massa: ioniza pouco, penetra muito e só é reduzida por camadas espessas de chumbo ou concreto, sem nunca chegar a zero. Num campo elétrico, α e β⁻ desviam para lados opostos (β⁻ bem mais, por ser leve); γ não desvia.",
    hipotese: "Qual das três radiações você acha que chega mais longe através da matéria? E qual desvia mais num campo elétrico?",
    variaveis: { ind: "o tipo de radiação e a barreira colocada no caminho", dep: "se a radiação atravessa a barreira e quanto ela desvia no campo elétrico", ctrl: "a mesma fonte conceitual e a mesma distância" },
    proc: ["Escolha a radiação: α, β⁻ ou γ.", "Escolha a barreira: nenhuma, papel, alumínio (alguns milímetros) ou chumbo (alguns centímetros).", "Observe até onde as partículas chegam na animação.", "Ligue o campo elétrico e veja para que lado cada radiação desvia.", "Preencha a tabela comparativa com o que observou."],
    interp: "A radiação que mais ioniza é a que menos penetra: a α perde a energia em poucos centímetros de ar. A γ, que quase não ioniza, atravessa muito material. O desvio no campo elétrico revela a carga: para o lado negativo, positiva (α); para o positivo, negativa (β⁻); sem desvio, neutra (γ).",
    concl: "As três radiações diferem na natureza (partícula ou onda), na carga, na massa, no poder de ionização e na penetração. Essas diferenças explicam por que a blindagem muda conforme a radiação.",
    q: [
      { p: "Uma radiação foi totalmente parada por uma folha de papel. Ela provavelmente é:", op: ["α", "β⁻", "γ", "nenhuma das três"], c: 0, ex: "A α tem grande massa e carga +2: ioniza muito e perde a energia depressa. O papel basta para pará-la." },
      { p: "No campo elétrico, uma radiação não desviou. O que isso indica?", op: ["Que ela não tem carga, como a γ", "Que ela tem carga muito grande", "Que ela é um núcleo de hélio", "Que o campo estava desligado, sempre"], c: 0, ex: "Só radiação com carga desvia num campo elétrico. A γ é eletromagnética, sem carga." },
      { p: "Por que uma fonte α é pouco perigosa fora do corpo, mas muito perigosa se for inalada ou ingerida?", op: ["Porque fora do corpo a pele e o ar a param; dentro, ela deposita toda a energia em poucas células", "Porque dentro do corpo ela vira γ", "Porque a α só existe dentro do corpo", "Porque a α aumenta de massa dentro do corpo"], c: 0, ex: "O poder de ionização da α é alto, mas o alcance é curto. Dentro do corpo não há barreira entre a fonte e as células vizinhas." }
    ], refs: ["okuno", "cnen", "atkins"] },

  { id: "detector", n: 4, ic: "📟", t: "Simulação conceitual de detecção de radiação", sim: "detector",
    intro: "Não vemos nem sentimos a radiação ionizante, mas podemos detectá-la. Um detector Geiger-Müller transforma cada partícula ou fóton que ioniza o gás do tubo num pulso elétrico, que vira um clique e uma contagem.",
    objetivo: "Perceber que as contagens de um detector variam ao acaso, que sempre existe a radiação de fundo e que a contagem de uma fonte pequena diminui com a distância.",
    fund: "As contagens num intervalo seguem a estatística de Poisson: repetindo a mesma medida, os números variam em torno de uma média, com flutuação típica próxima da raiz quadrada da média. Mesmo sem fonte, o detector conta a radiação de fundo (cósmica e do ambiente), que precisa ser descontada. Para uma fonte pequena, a radiação se espalha em todas as direções, e a contagem cai aproximadamente com o inverso do quadrado da distância: no dobro da distância, cerca de um quarto das contagens.",
    hipotese: "Se você afastar o detector de 20 cm para 40 cm da fonte, a contagem cai para metade, para um quarto ou continua igual?",
    variaveis: { ind: "a distância entre fonte e detector (e a presença da fonte)", dep: "o número de contagens em 10 segundos", ctrl: "o tempo de contagem e a fonte conceitual" },
    proc: ["Sem fonte, faça 5 medidas de 10 s: é a radiação de fundo.", "Coloque a fonte conceitual e meça a 20 cm.", "Repita a 30, 40, 60 e 80 cm.", "Desconte a média do fundo de cada medida.", "Compare os pontos do gráfico com a curva do inverso do quadrado."],
    interp: "As contagens nunca se repetem exatamente: a variação faz parte do fenômeno, não é erro do aparelho. Depois de descontar o fundo, os pontos acompanham a curva 1/d²: dobrar a distância divide a contagem por cerca de quatro.",
    concl: "Detectar radiação é contar eventos aleatórios. Boas medidas repetem a contagem, descontam o fundo e levam em conta a distância. A distância é uma das formas mais simples de reduzir a exposição.",
    q: [
      { p: "Sem nenhuma fonte por perto, o detector marcou 18, 23 e 20 contagens em 10 s. Isso significa que:", op: ["Existe radiação de fundo, e as contagens variam ao acaso", "O detector está quebrado", "Há uma fonte escondida, obrigatoriamente", "A radiação de fundo é sempre zero"], c: 0, ex: "A radiação natural de fundo está em todo lugar. Contagens que variam em torno de uma média são o esperado." },
      { p: "A 20 cm de uma fonte pequena, o detector conta 400 por intervalo (já sem o fundo). A 40 cm, espera-se cerca de:", op: ["100", "200", "400", "800"], c: 0, ex: "Dobrar a distância divide por 2² = 4: 400 / 4 = 100." },
      { p: "Por que repetir várias vezes a mesma medida?", op: ["Para estimar a média e a flutuação, já que cada contagem varia ao acaso", "Para a fonte decair mais depressa", "Porque a primeira medida é sempre errada", "Para aumentar a radiação de fundo"], c: 0, ex: "Com várias medidas, a média fica mais confiável e dá para dizer quanto os valores variam." }
    ], refs: ["knoll", "okuno"] },

  { id: "graficos", n: 5, ic: "📈", t: "Construção de gráficos de decaimento", sim: "graficos",
    intro: "Um laboratório registrou a contagem de uma amostra ao longo de vários dias. Você recebe a tabela e precisa construir o gráfico, encontrar a meia-vida e descobrir qual radionuclídeo é.",
    objetivo: "Construir o gráfico de decaimento a partir de uma tabela, estimar a meia-vida pela leitura do gráfico e pela escala logarítmica, e identificar o radionuclídeo.",
    fund: "Num gráfico de N (ou de contagens) em função do tempo, a meia-vida é o tempo para a curva cair à metade, a partir de qualquer ponto. Em escala logarítmica, ln N = ln N₀ − λt é uma reta: a inclinação é −λ, e a meia-vida sai de T½ = ln 2 / λ. Dados medidos têm flutuação, por isso é melhor usar a tendência de todos os pontos do que um ponto só.",
    hipotese: "Olhando só a tabela, em quantos dias você acha que a contagem cai à metade?",
    variaveis: { ind: "o tempo desde a primeira medida (dias)", dep: "as contagens por minuto (já sem o fundo)", ctrl: "o mesmo detector e a mesma posição da amostra" },
    proc: ["Leia a tabela de contagens (dados simulados, com flutuação).", "Toque em “Pôr os pontos no gráfico”.", "Arraste a linha vertical até o instante em que a contagem vale metade da inicial.", "Confira a sua estimativa e ligue a escala logarítmica: os pontos se alinham numa reta.", "Veja o ajuste da reta e descubra o radionuclídeo."],
    interp: "A leitura direta no gráfico dá uma boa estimativa, mas depende de um ponto. A reta na escala logarítmica usa todos os pontos e dá uma meia-vida mais confiável. Comparando com a base, a amostra é de um radionuclídeo usado na medicina.",
    concl: "Um gráfico bem construído permite medir a meia-vida e identificar um radionuclídeo. A escala logarítmica transforma a curva exponencial numa reta, que é mais fácil de ajustar.",
    q: [
      { p: "Num gráfico de decaimento, a contagem cai de 800 para 400 em 8 dias. Quanto tempo leva para cair de 400 para 200?", op: ["8 dias", "4 dias", "16 dias", "Não dá para saber"], c: 0, ex: "A meia-vida é a mesma em qualquer trecho da curva: mais 8 dias." },
      { p: "Por que, na escala logarítmica, os pontos do decaimento ficam numa reta?", op: ["Porque ln N = ln N₀ − λt é uma função do primeiro grau em t", "Porque o decaimento para de ser exponencial", "Porque a escala log apaga a flutuação", "Porque a meia-vida dobra a cada ponto"], c: 0, ex: "O logaritmo transforma a exponencial numa reta de inclinação −λ." },
      { p: "Uma reta ajustada em ln N × t tem inclinação −0,0866 por dia. Qual é a meia-vida?", op: ["cerca de 8 dias", "cerca de 0,09 dia", "cerca de 11,5 dias", "cerca de 0,69 dia"], c: 0, ex: "λ = 0,0866 por dia; T½ = ln 2 / λ = 0,693 / 0,0866 ≈ 8 dias." }
    ], refs: ["krane", "brown", "iaea"] },

  { id: "comparar", n: 6, ic: "⚖️", t: "Comparação entre radionuclídeos", sim: "comparar",
    intro: "As meias-vidas dos radionuclídeos vão de frações de segundo a bilhões de anos. Neste experimento você escolhe até três radionuclídeos reais da base e compara quanto de cada um resta depois de um mesmo tempo.",
    objetivo: "Relacionar o valor da meia-vida com a rapidez do decaimento, comparando radionuclídeos no mesmo intervalo de tempo.",
    fund: "Depois de um tempo t, a fração que resta é (1/2)^(t/T½). Quanto menor a meia-vida, mais meias-vidas cabem no mesmo tempo e menos resta. Por isso o [[nome:f-18]] (T½ = [[mv:f-18]]) quase desaparece em um dia, enquanto o [[nome:cs-137]] (T½ = [[mv:cs-137]]) quase não muda no mesmo dia.",
    hipotese: "Depois de um mês, qual destes sobra mais: flúor-18, iodo-131 ou césio-137? Por quê?",
    variaveis: { ind: "o radionuclídeo (a meia-vida) e o tempo decorrido", dep: "a porcentagem que resta", ctrl: "a mesma quantidade inicial (100 %) para todos" },
    proc: ["Escolha até três radionuclídeos.", "Escolha o intervalo de tempo: 1 hora, 1 dia, 1 mês, 1 ano, 100 anos ou 10 000 anos.", "Compare as curvas no gráfico e a tabela com a porcentagem restante.", "Troque o intervalo e veja qual radionuclídeo “some” primeiro.", "Registre no caderno qual relação você encontrou."],
    interp: "O que importa é quantas meias-vidas cabem no tempo: em 1 dia cabem cerca de 13 meias-vidas do flúor-18 e só uma fração minúscula de uma meia-vida do césio-137. Não existe radionuclídeo “rápido” ou “lento” em absoluto, e sim em relação ao tempo que interessa.",
    concl: "Quanto menor a meia-vida, mais depressa o radionuclídeo decai. A escolha de um radionuclídeo para uma aplicação depende disso: exames médicos usam meias-vidas curtas; a datação de rochas usa meias-vidas muito longas.",
    q: [
      { p: "Depois de 1 dia, qual destes tem a MENOR porcentagem restante?", op: ["[[nome:f-18]] ([[mv:f-18]])", "[[nome:i-131]] ([[mv:i-131]])", "[[nome:cs-137]] ([[mv:cs-137]])", "[[nome:c-14]] ([[mv:c-14]])"], c: 0, ex: "A menor meia-vida é a do flúor-18: em 1 dia cabem cerca de 13 meias-vidas, e sobra quase nada." },
      { p: "Por que a datação de rochas de bilhões de anos usa o [[nome:u-238]] e não o [[nome:c-14]]?", op: ["Porque a meia-vida do urânio-238 ([[mv:u-238]]) é da ordem da idade das rochas; o carbono-14 já teria sumido", "Porque o carbono-14 não decai", "Porque o urânio-238 tem meia-vida curta", "Porque as rochas não têm carbono, sempre"], c: 0, ex: "Depois de muitas meias-vidas, quase nada resta para medir. O C-14 serve para até cerca de 50 000 anos." },
      { p: "Dois radionuclídeos têm meias-vidas de 1 dia e 2 dias. Depois de 4 dias, as porcentagens restantes são:", op: ["6,25 % e 25 %", "25 % e 50 %", "50 % e 25 %", "12,5 % e 12,5 %"], c: 0, ex: "4 dias = 4 meias-vidas do primeiro, (1/2)⁴ = 6,25 %; e 2 meias-vidas do segundo, (1/2)² = 25 %." }
    ], refs: ["iaea", "krane"] },

  { id: "datacao", n: 7, ic: "🦴", t: "Simulação de datação radioativa", sim: "datacao",
    intro: "Como se sabe a idade de um osso, de um tecido antigo ou de uma rocha? A resposta está nos núcleos radioativos que eles guardam. Neste experimento você data amostras virtuais com o carbono-14 e com o urânio-238.",
    objetivo: "Calcular a idade de uma amostra a partir da fração de radionuclídeo que resta, e reconhecer os limites de cada método.",
    fund: "Enquanto um ser vivo respira ou se alimenta, ele troca carbono com o ambiente e mantém a proporção de carbono-14 da atmosfera, onde o C-14 é produzido continuamente pelos raios cósmicos. Depois da morte, a troca para e o C-14 decai com T½ = [[mv:c-14]]. Se resta a fração f, a idade é t = T½ × log₂(1/f). Rochas são datadas por pares pai-filho de meia-vida longa, como o [[nome:u-238]] (T½ = [[mv:u-238]]), que termina no [[nome:pb-206]]: se não havia chumbo-206 no início, t = (T½ / ln 2) × ln(1 + Pb/U).",
    hipotese: "Um osso tem um quarto do carbono-14 de um ser vivo. Qual você estima que é a idade dele?",
    variaveis: { ind: "a fração de C-14 que resta (ou a razão Pb-206/U-238)", dep: "a idade calculada da amostra", ctrl: "a meia-vida, que não muda com temperatura, pressão ou ligação química" },
    proc: ["No método do carbono-14, arraste a fração restante e veja a idade calculada.", "Resolva a amostra misteriosa: a fração medida é dada; calcule a idade e confira.", "No método urânio-chumbo, arraste a razão Pb-206/U-238 de um cristal de zircão.", "Compare as escalas de tempo dos dois métodos.", "Leia os limites de cada método."],
    interp: "Cada meia-vida passada divide por dois o C-14: 25 % correspondem a duas meias-vidas, cerca de 11 400 anos. Depois de cerca de 50 000 anos resta menos de 0,3 % do C-14, e a medida fica imprecisa: é o limite do método. O urânio-238, com meia-vida de bilhões de anos, data rochas da idade da Terra.",
    concl: "A datação radioativa usa a regularidade do decaimento como relógio. O método precisa de um radionuclídeo com meia-vida compatível com a idade procurada e de hipóteses sobre a amostra (troca de carbono até a morte; ausência de chumbo inicial).",
    q: [
      { p: "Uma amostra de madeira tem 50 % do carbono-14 de uma árvore viva. A idade aproximada é:", op: ["uma meia-vida, cerca de 5 700 anos", "duas meias-vidas, cerca de 11 400 anos", "cerca de 2 850 anos", "não dá para datar madeira"], c: 0, ex: "Metade restante = uma meia-vida: [[mv:c-14]]." },
      { p: "Por que o carbono-14 não serve para datar uma rocha de 2 bilhões de anos?", op: ["Porque depois de tantas meias-vidas praticamente não sobra C-14 para medir (e a rocha não troca carbono como um ser vivo)", "Porque o C-14 decai mais depressa em rochas", "Porque o C-14 só existe em rochas", "Porque a meia-vida do C-14 muda com o tempo"], c: 0, ex: "Em 2 bilhões de anos caberiam centenas de milhares de meias-vidas do C-14." },
      { p: "Os laboratórios de radiocarbono ainda usam a meia-vida de Libby (5 568 anos) e depois calibram a idade. Por quê?", op: ["Por convenção histórica; a calibração com curvas como a IntCal20 corrige as variações do C-14 na atmosfera", "Porque 5 568 anos é o valor correto e 5 700 está errado", "Porque a calibração não é necessária", "Porque cada laboratório usa um valor diferente"], c: 0, ex: "A “idade radiocarbono” é calculada com 5 568 anos por convenção; a curva de calibração transforma essa idade em anos de calendário." }
    ], refs: ["libby", "intcal", "patterson", "iaea"] },

  { id: "irradiacao", n: 8, ic: "🧤", t: "Irradiação × contaminação", sim: "irradiacao",
    intro: "Um alimento irradiado fica radioativo? Uma pessoa que fez radioterapia emite radiação depois? Para responder, é preciso separar duas situações diferentes: ser irradiado e ser contaminado.",
    objetivo: "Distinguir irradiação (exposição à radiação vinda de uma fonte externa) de contaminação (presença de material radioativo onde ele não deveria estar) em situações do cotidiano.",
    fund: "Na irradiação, a radiação atravessa ou atinge o objeto e a fonte fica do lado de fora. Quando a fonte é afastada ou desligada, a exposição acaba, e o objeto não passa a emitir radiação (as energias usadas na esterilização e nos alimentos não tornam o material radioativo). Na contaminação, o próprio material radioativo (poeira, líquido, gás) fica sobre a pele, na roupa, num objeto ou dentro do corpo, e continua emitindo até ser removido ou decair. O acidente de Goiânia, em 1987, foi um caso de contaminação: o pó de cloreto de césio-137 de uma fonte de radioterapia abandonada se espalhou pelas mãos, casas e objetos das pessoas.",
    hipotese: "Um alimento tratado por irradiação passa a emitir radiação? E um objeto sujo de poeira radioativa?",
    variaveis: { ind: "a situação descrita", dep: "a classificação (irradiação ou contaminação) e se o objeto passa a emitir radiação", ctrl: "as definições de irradiação e contaminação" },
    proc: ["Leia cada situação.", "Classifique: irradiação ou contaminação.", "Leia a explicação depois de cada resposta.", "No fim, confira o quadro-resumo das diferenças.", "Escreva no caderno um exemplo seu de cada tipo."],
    interp: "O que decide é onde está o material radioativo. Se ele ficou longe e só a radiação chegou, é irradiação, e basta afastar a fonte. Se o material veio junto e ficou, é contaminação, e é preciso descontaminar (remover) ou esperar o decaimento, com orientação técnica.",
    concl: "Irradiação e contaminação são situações diferentes, com riscos e cuidados diferentes. Confundir as duas gera medo sem motivo (como recusar um alimento irradiado) ou descuido perigoso (como levar para casa um objeto contaminado).",
    itens: [
      { s: "Seringas embaladas passam por uma câmara com fonte de cobalto-60 para serem esterilizadas.", r: "irr", ex: "A radiação γ atravessa a embalagem e mata os microrganismos. A fonte fica na câmara; a seringa não fica radioativa." },
      { s: "Uma pessoa pisa em pó radioativo e leva o pó na sola do sapato para casa.", r: "cont", ex: "O material radioativo foi junto com o sapato: é contaminação, que pode se espalhar." },
      { s: "Um paciente faz uma radiografia do braço.", r: "irr", ex: "Os raios X atravessam o braço durante o exame. Ao desligar o aparelho, a exposição acaba." },
      { s: "Em Goiânia (1987), crianças brincaram com um pó brilhante de césio-137 retirado de uma fonte abandonada.", r: "cont", ex: "O próprio césio-137 ficou na pele, na roupa e foi ingerido: contaminação externa e interna." },
      { s: "Cebolas são tratadas com radiação para não brotarem durante o armazenamento.", r: "irr", ex: "É irradiação de alimentos: a cebola não fica radioativa e pode ser consumida." },
      { s: "Num laboratório, um líquido com material radioativo respinga e mancha o jaleco de um técnico.", r: "cont", ex: "O próprio material radioativo ficou no tecido. O jaleco precisa ser retirado e tratado conforme as normas do laboratório, para o material não se espalhar." },
      { s: "Uma solda de tubulação é inspecionada por gamagrafia, com a fonte posicionada do lado de fora.", r: "irr", ex: "A radiação atravessa a peça e marca o filme ou o detector. A peça não fica radioativa." },
      { s: "Gás radônio se acumula no porão mal ventilado de uma casa e é respirado.", r: "cont", ex: "O material radioativo está no próprio ar: o radônio e seus produtos de decaimento entram nos pulmões, como numa contaminação interna. Ventilar o ambiente reduz o acúmulo." }
    ],
    q: [
      { p: "Um alimento irradiado, depois do tratamento, passa a emitir radiação?", op: ["Não: a fonte ficou fora e as energias usadas não tornam o alimento radioativo", "Sim, para sempre", "Sim, por alguns anos", "Só se for aquecido"], c: 0, ex: "É irradiação, não contaminação. A irradiação de alimentos é regulamentada e o alimento é seguro para consumo." },
      { p: "Qual é a primeira providência no caso de contaminação da pele com material radioativo?", op: ["Seguir a orientação técnica para remover o material (descontaminar), sem espalhá-lo", "Afastar-se do aparelho de raios X", "Esperar que a pele se torne irradiada", "Nada: contaminação desaparece sozinha na hora"], c: 0, ex: "Na contaminação o material precisa ser removido. Em situação real, quem orienta são os profissionais de proteção radiológica." },
      { p: "Por que o acidente de Goiânia é um exemplo de contaminação, e não apenas de irradiação?", op: ["Porque o pó de césio-137 se espalhou e ficou em pessoas, casas e objetos", "Porque não houve radiação", "Porque o césio-137 não é radioativo", "Porque só houve radiografias"], c: 0, ex: "O material radioativo saiu da blindagem e se espalhou. Além da exposição, houve contaminação externa e interna." }
    ], refs: ["goiania", "cnen", "iaeaAlim", "okuno"] },

  { id: "fundo", n: 9, ic: "🌍", t: "Análise da radiação natural de fundo", sim: "fundo",
    intro: "Toda pessoa recebe radiação ionizante o tempo todo, vinda do espaço, do solo, das construções, dos alimentos e do ar. Essa radiação natural de fundo existe desde a formação da Terra.",
    objetivo: "Conhecer as fontes da radiação natural de fundo, comparar as contribuições médias de cada uma e observar como um detector registra o fundo.",
    fund: "Segundo o UNSCEAR (relatório de 2008), a dose efetiva média mundial por fontes naturais é de cerca de 2,4 mSv por ano: inalação (principalmente radônio) cerca de 1,26 mSv; radiação terrestre externa cerca de 0,48 mSv; radiação cósmica cerca de 0,39 mSv; ingestão (como o potássio-40 e radionuclídeos das séries do urânio e do tório nos alimentos) cerca de 0,29 mSv. São médias: os valores variam muito com a altitude, o tipo de solo e de construção e a ventilação. Há regiões com fundo mais alto, como as praias de areia monazítica (rica em tório) de Guarapari, no Espírito Santo.",
    hipotese: "Qual você acha que é a maior fonte de radiação natural para a população: os raios cósmicos, o solo, os alimentos ou o ar que respiramos?",
    variaveis: { ind: "a fonte natural de radiação", dep: "a contribuição média para a dose anual (mSv)", ctrl: "médias mundiais de um mesmo relatório (UNSCEAR 2008)" },
    proc: ["Observe o gráfico de barras com as contribuições médias.", "Toque em cada fonte para ler de onde ela vem.", "No detector virtual, faça 10 contagens de 1 minuto sem fonte nenhuma.", "Calcule a média e veja quanto as contagens variam.", "Registre no caderno a maior e a menor fonte."],
    interp: "A maior parcela média vem do radônio, um gás da série do urânio-238 que se acumula em ambientes fechados. O fundo nunca é zero, e as contagens de um detector sem fonte variam ao acaso em torno de uma média, que precisa ser descontada de qualquer medida.",
    concl: "A radiação natural faz parte do ambiente. Conhecer o fundo ajuda a comparar outras exposições (como a de um exame médico) e a interpretar medidas. Nem toda radiação é artificial, e nem toda exposição tem o mesmo risco.",
    q: [
      { p: "Segundo o UNSCEAR (2008), a maior contribuição média para a dose natural vem:", op: ["da inalação, principalmente do radônio", "dos raios cósmicos", "dos alimentos", "da radiação terrestre externa"], c: 0, ex: "Cerca de 1,26 dos 2,4 mSv anuais médios vêm da inalação, principalmente de radônio e de seus produtos de decaimento." },
      { p: "Por que a radiação cósmica é maior no alto de uma montanha do que ao nível do mar?", op: ["Porque há menos atmosfera acima para absorver as partículas cósmicas", "Porque as montanhas são radioativas", "Porque a gravidade puxa a radiação para cima", "Porque faz mais frio"], c: 0, ex: "A atmosfera funciona como blindagem. Quanto mais alto, menos ar acima, mais radiação cósmica." },
      { p: "O corpo humano é levemente radioativo. Um dos principais motivos é:", op: ["o potássio-40, presente no potássio natural dos alimentos e do corpo", "o flúor-18 da água", "o urânio da roupa", "a luz do Sol"], c: 0, ex: "O potássio natural tem uma pequena fração de K-40 (T½ = [[mv:k-40]]), que está em todos os seres vivos." }
    ], refs: ["unscear", "cnen", "okuno"] },

  { id: "protecao", n: 10, ic: "🛡️", t: "Proteção radiológica em nível conceitual", sim: "protecao",
    intro: "Quem trabalha com radiação segue três princípios práticos para reduzir a exposição: menos tempo perto da fonte, mais distância e blindagem adequada. Este experimento mostra, de forma conceitual e com um índice relativo, como cada um atua.",
    objetivo: "Compreender como o tempo, a distância e a blindagem reduzem a exposição à radiação de uma fonte externa.",
    fund: "A exposição acumulada é proporcional ao tempo de permanência. Para uma fonte pequena, ela diminui com o inverso do quadrado da distância. Uma blindagem adequada à radiação reduz a intensidade: cada “camada semirredutora” corta a intensidade pela metade (a espessura de cada camada depende do material e da energia da radiação). A proteção radiológica também segue os princípios de justificação, otimização (manter as doses tão baixas quanto razoavelmente exequível, o princípio ALARA) e limitação de doses, definidos por normas da CNEN e recomendações da ICRP e da IAEA.",
    hipotese: "O que reduz mais a exposição: ficar metade do tempo perto da fonte ou ficar no dobro da distância?",
    variaveis: { ind: "tempo de permanência, distância e número de camadas de blindagem", dep: "índice relativo de exposição (100 = situação de referência)", ctrl: "a mesma fonte conceitual" },
    proc: ["Comece na referência: 10 minutos a 1 metro, sem blindagem (índice 100).", "Reduza o tempo pela metade e observe o índice.", "Volte o tempo e dobre a distância.", "Acrescente camadas semirredutoras de blindagem.", "Combine os três fatores e registre a combinação que menos expõe."],
    interp: "Metade do tempo divide o índice por 2; o dobro da distância divide por 4; cada camada semirredutora divide por 2. Os fatores se multiplicam: combinar pouca permanência, distância e blindagem reduz muito a exposição. Este índice é apenas uma comparação relativa, não uma dose real.",
    concl: "Tempo, distância e blindagem são as bases práticas da proteção contra fontes externas. Em situações reais, o planejamento, a medição e as decisões são feitos por profissionais habilitados, seguindo as normas. Diante de uma fonte desconhecida, a atitude correta é não tocar, afastar-se e avisar as autoridades.",
    q: [
      { p: "Dobrar a distância de uma fonte pequena reduz a exposição para:", op: ["um quarto", "metade", "a mesma", "um oitavo"], c: 0, ex: "Pelo inverso do quadrado: (1/2)² = 1/4." },
      { p: "Três camadas semirredutoras reduzem a intensidade para:", op: ["1/8", "1/3", "1/6", "zero"], c: 0, ex: "Cada camada corta pela metade: (1/2)³ = 1/8. Nenhuma blindagem zera a radiação γ." },
      { p: "Uma pessoa encontra um objeto metálico estranho com o símbolo do trevo da radiação num terreno baldio. O que fazer?", op: ["Não tocar, afastar-se, manter outras pessoas longe e avisar as autoridades (Defesa Civil, CNEN)", "Levar para casa para examinar", "Abrir para ver o que tem dentro", "Vender num ferro-velho"], c: 0, ex: "Foi exatamente a abertura de uma fonte abandonada que causou o acidente de Goiânia. Fontes radioativas só devem ser manipuladas por profissionais." }
    ], refs: ["icrp103", "gsr3", "cnen", "goiania"] }
];
