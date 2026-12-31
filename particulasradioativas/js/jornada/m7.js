/* RadioLab 3D · Jornada Nuclear · Mundo 7: Tempo e decaimento. */
export default {
  "meia-vida": {
    d: { x: "Um hospital recebe uma amostra de iodo-131, de meia-vida de cerca de 8 dias. Depois de 16 dias, quanto da amostra ainda é iodo-131?",
      q: "Qual é o seu palpite?", op: ["Um quarto", "Nada", "Metade"],
      r: "Um quarto. Em 8 dias, sobra metade; em mais 8 dias, metade da metade: 1/4. Depois de n meias-vidas, sobra (1/2)ⁿ." },
    o: ["Definir meia-vida", "Calcular a quantidade restante depois de n meias-vidas", "Comparar meias-vidas de nuclídeos da base"],
    e: [
      { b: "txt", t: "<p><b>Meia-vida</b> (T½) é o tempo para que metade dos núcleos de uma amostra decaia. Ela é característica de cada nuclídeo e não depende da quantidade inicial.</p>" },
      { b: "eq", h: "Quanto sobra", l: ["N = N₀ · (1/2)ⁿ", "n = t ÷ T½"], nota: "N₀: núcleos no início; N: núcleos depois do tempo t." },
      { b: "tab", h: "Meias-vidas da base", cab: ["Nuclídeo", "Meia-vida"], l: [["[[nome:po-212]]", "[[mv:po-212]]"], ["[[nome:rn-222]]", "[[mv:rn-222]]"], ["[[nome:i-131]]", "[[mv:i-131]]"], ["[[nome:co-60]]", "[[mv:co-60]]"], ["[[nome:cs-137]]", "[[mv:cs-137]]"], ["[[nome:c-14]]", "[[mv:c-14]]"], ["[[nome:u-238]]", "[[mv:u-238]]"]], nota: "Das centenas de nanossegundos aos bilhões de anos." }
    ],
    v: [{ b: "meiavida", n: 100 }],
    i: [{ b: "ex", p: "80 g de [[n:i-131]] depois de 24 dias:", l: ["n = 24 ÷ 8 = 3 meias-vidas (usando T½ ≈ 8 dias).", "N = 80 · (1/2)³ = 80 ÷ 8 = 10 g."] }],
    x: [{ b: "calc", h: "Quanto sobra?", p: "Uma fonte tem 64 mg de um nuclídeo. Quanto resta depois de 5 meias-vidas?", r: 2, rot: "Massa", u: "mg", ex: "64 ÷ 2⁵ = 64 ÷ 32 = 2 mg.", dica: "Divida por 2 cinco vezes." }, { b: "calc", h: "Quantas meias-vidas?", p: "Uma amostra caiu de 1000 para 125 núcleos. Quantas meias-vidas passaram?", r: 3, rot: "n", ex: "1000 → 500 → 250 → 125: 3 meias-vidas.", dica: "Quantas vezes 1000 foi dividido por 2?" }],
    a: [{ b: "cards", l: [["Iodo-131 na medicina", "Meia-vida de [[mv:i-131]]: dura o suficiente para tratar a tireoide e some em semanas.", "🩺"], ["Tecnécio-99m", "O mais usado em exames, com meia-vida de cerca de 6 horas.", "⏱️"]] }],
    c: "Depois de 10 meias-vidas, sobra menos de um milésimo da amostra: (1/2)¹⁰ = 1/1024.",
    q: [
      { p: "Meia-vida é o tempo para:", op: ["Metade dos núcleos decair", "Todos os núcleos decaírem", "A amostra esquentar"], c: 0, ex: "Metade decai a cada meia-vida." },
      { p: "Depois de 3 meias-vidas, resta:", op: ["1/8", "1/3", "1/6"], c: 0, ex: "(1/2)³ = 1/8." },
      { p: "A meia-vida depende da massa inicial?", op: ["Não", "Sim: quanto mais massa, maior", "Sim: quanto mais massa, menor"], c: 0, ex: "É uma propriedade do nuclídeo." }
    ],
    k: ["Meia-vida: tempo para metade decair.", "N = N₀ · (1/2)ⁿ, com n = t ÷ T½.", "Cada nuclídeo tem sua meia-vida."],
    g: [["Meia-vida", "Tempo para metade dos núcleos de uma amostra decair."]],
    ref: ["atkins", "brown", "okuno"]
  },
  constante: {
    d: { x: "Dois nuclídeos: um com meia-vida de 1 hora, outro de 1 ano. Qual tem mais chance de decair no próximo segundo, núcleo por núcleo?",
      q: "Qual é o seu palpite?", op: ["O de meia-vida curta", "O de meia-vida longa", "Os dois têm a mesma chance"],
      r: "O de meia-vida curta. A chance de decair por unidade de tempo é a constante de decaimento λ, e ela é inversamente proporcional à meia-vida: λ = ln 2 ÷ T½." },
    o: ["Definir a constante de decaimento", "Relacionar λ e T½", "Usar a lei exponencial"],
    e: [
      { b: "eq", h: "Constante de decaimento", l: ["λ = ln 2 ÷ T½ ≈ 0,693 ÷ T½", "N(t) = N₀ · e^(−λt)", "τ = 1 ÷ λ (vida média)"], nota: "λ tem unidade de inverso de tempo: s⁻¹, ano⁻¹." },
      { b: "ex", p: "λ do [[n:c-14]], com T½ = 5700 anos:", l: ["λ = 0,693 ÷ 5700.", "λ ≈ 1,22 × 10⁻⁴ por ano."] },
      { b: "prof", t: "Para o Ensino Médio, basta (1/2)ⁿ. A forma exponencial com λ fica para o Técnico e o Superior.", min: 2 }
    ],
    v: [{ b: "meiavida", n: 200, h: "Simulação com 200 núcleos" }],
    i: [{ b: "calc", h: "Calcule λ", p: "Um nuclídeo tem meia-vida de 10 dias. Qual é λ, em dia⁻¹? (Use ln 2 = 0,693.)", r: 0.0693, tol: 0.0005, rot: "λ", u: "dia⁻¹", ex: "λ = 0,693 ÷ 10 = 0,0693 por dia.", dica: "Divida 0,693 pela meia-vida.", min: 2 }],
    x: [{ b: "classif", h: "λ maior ou menor?", cats: ["λ maior (decai mais rápido)", "λ menor (decai mais devagar)"], l: [["[[n:po-214]], [[mv:po-214]]", 0], ["[[n:u-238]], [[mv:u-238]]", 1], ["[[n:rn-220]], [[mv:rn-220]]", 0], ["[[n:th-232]], [[mv:th-232]]", 1]], ok: "Isso: meia-vida curta, λ grande." }],
    a: [{ b: "cards", l: [["Escolha de radiofármacos", "λ grande dá atividade alta com pouco material, mas o produto some rápido: é preciso equilibrar.", "⚖️"]] }],
    c: "O decaimento exponencial também descreve a descarga de um capacitor e a eliminação de alguns medicamentos pelo corpo.",
    q: [
      { p: "Se a meia-vida dobra, λ:", op: ["Cai pela metade", "Dobra", "Não muda"], c: 0, ex: "λ = ln 2 ÷ T½." },
      { p: "λ representa:", op: ["A chance de decair por unidade de tempo", "A massa do núcleo", "A energia da emissão"], c: 0, ex: "É a probabilidade de decaimento por unidade de tempo." },
      { p: "λ do [[n:c-14]] é cerca de:", op: ["1,22 × 10⁻⁴ por ano", "5700 por ano", "0,5 por ano"], c: 0, ex: "0,693 ÷ 5700." }
    ],
    k: ["λ = ln 2 ÷ T½.", "N = N₀ · e^(−λt).", "Meia-vida curta, λ grande."],
    g: [["Constante de decaimento (λ)", "Probabilidade de decaimento de um núcleo por unidade de tempo."], ["Vida média (τ)", "Tempo médio de vida de um núcleo: τ = 1 ÷ λ."]],
    ref: ["krane", "atkins"]
  },
  atividade: {
    d: { x: "Duas amostras têm o mesmo número de núcleos: uma de urânio-238 e outra de iodo-131. Um contador Geiger aponta para cada uma. Qual faz o contador clicar mais?",
      q: "Qual é o seu palpite?", op: ["A de iodo-131", "A de urânio-238", "As duas igual"],
      r: "A de iodo-131. A atividade é A = λ · N: com o mesmo N, quem tem λ maior (meia-vida menor) decai mais vezes por segundo." },
    o: ["Definir atividade e suas unidades", "Calcular a atividade com A = λN", "Relacionar atividade e meia-vida"],
    e: [
      { b: "txt", t: "<p><b>Atividade</b> é o número de decaimentos por unidade de tempo. A unidade no SI é o <b>becquerel</b> (1 Bq = 1 decaimento por segundo). A unidade antiga é o <b>curie</b> (1 Ci = 3,7 × 10¹⁰ Bq).</p>" },
      { b: "eq", l: ["A = λ · N", "A(t) = A₀ · (1/2)ⁿ"], nota: "A atividade cai com a mesma meia-vida dos núcleos." },
      { b: "alerta", h: "Atividade não é dose", t: "A atividade diz quantos decaimentos ocorrem; a dose diz quanta energia o corpo absorve. Uma fonte de alta atividade, bem blindada, pode dar dose baixa.", min: 1 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "i-131,u-238", h: "Mesmo número de núcleos, atividades muito diferentes" }],
    i: [{ b: "ex", p: "Uma fonte tem 8000 Bq. Qual é a atividade depois de 2 meias-vidas?", l: ["8000 ÷ 2 = 4000 Bq.", "4000 ÷ 2 = 2000 Bq."] }],
    x: [{ b: "calc", h: "Atividade depois do tempo", p: "Uma fonte de [[n:co-60]] tem 40 000 Bq. Qual é a atividade depois de 3 meias-vidas?", r: 5000, rot: "Atividade", u: "Bq", ex: "40 000 ÷ 8 = 5000 Bq.", dica: "Três meias-vidas: divida por 2³." }, { b: "calc", h: "Converta", p: "Quantos becquerels há em 2 Ci? Escreva em bilhões de Bq (10⁹).", r: 74, rot: "Bilhões de Bq", ex: "2 × 3,7 × 10¹⁰ = 7,4 × 10¹⁰ = 74 × 10⁹ Bq.", dica: "1 Ci = 37 bilhões de Bq.", min: 1 }],
    a: [{ b: "cards", l: [["O corpo humano", "Uma pessoa adulta tem alguns milhares de becquerels, sobretudo de potássio-40 e carbono-14.", "🧍"], ["Fontes hospitalares", "Fontes de radioterapia antigas tinham atividades da ordem de milhares de curies.", "🏥"]] }],
    c: "O curie foi definido, originalmente, como a atividade de 1 grama de rádio-226.",
    q: [
      { p: "1 becquerel é:", op: ["1 decaimento por segundo", "1 grama de material radioativo", "1 joule por quilograma"], c: 0, ex: "Bq mede decaimentos por segundo." },
      { p: "Com o mesmo número de núcleos, tem mais atividade:", op: ["O de menor meia-vida", "O de maior meia-vida", "Tanto faz"], c: 0, ex: "A = λN, e λ é maior quando T½ é menor." },
      { p: "A atividade de uma fonte, com o tempo:", op: ["Diminui com a meia-vida do nuclídeo", "Aumenta", "Fica constante"], c: 0, ex: "A = A₀ · (1/2)ⁿ." }
    ],
    k: ["Atividade = decaimentos por segundo (Bq).", "A = λN.", "1 Ci = 3,7 × 10¹⁰ Bq."],
    g: [["Atividade", "Número de decaimentos por unidade de tempo."], ["Becquerel (Bq)", "Unidade de atividade: um decaimento por segundo."], ["Curie (Ci)", "Unidade antiga de atividade: 3,7 × 10¹⁰ Bq."]],
    ref: ["okuno", "cnen", "krane"]
  },
  graficos: {
    d: { x: "O gráfico da quantidade de núcleos pelo tempo é uma curva que cai cada vez mais devagar e nunca toca o zero. Por que não é uma reta?",
      q: "Qual é o seu palpite?", op: ["Porque a cada meia-vida cai metade do que resta, não um valor fixo", "Porque o aparelho erra", "Porque o decaimento acelera"],
      r: "Porque a cada meia-vida cai metade do que resta: no começo, metade é muito; depois, metade é pouco. Isso dá uma curva exponencial decrescente." },
    o: ["Ler o gráfico de decaimento", "Obter a meia-vida do gráfico", "Reconhecer a curva exponencial"],
    e: [
      { b: "tab", h: "Tabela de decaimento (N₀ = 1000)", cab: ["Meias-vidas", "0", "1", "2", "3", "4", "5"], l: [["Núcleos restantes", "1000", "500", "250", "125", "62,5", "31,25"]] },
      { b: "lista", h: "Como achar a meia-vida no gráfico", l: ["Leia N₀ no eixo vertical, no tempo zero.", "Ache N₀ ÷ 2 no eixo vertical.", "Desça até o eixo do tempo: esse é T½.", "Confira com N₀ ÷ 4: deve dar 2 T½."] },
      { b: "txt", t: "<p>Em escala logarítmica no eixo vertical, a curva vira uma reta, com inclinação −λ.</p>", min: 3 }
    ],
    v: [{ b: "meiavida", n: 100, h: "Veja a curva se formar" }],
    i: [{ b: "calc", h: "Leia a tabela", p: "Uma amostra tem 600 núcleos em t = 0 e 300 em t = 12 min. Qual é a meia-vida?", r: 12, rot: "T½", u: "min", ex: "Caiu pela metade em 12 min: T½ = 12 min.", dica: "Quando N chegou à metade?" }],
    x: [{ b: "calc", h: "Previsão", p: "Com a mesma amostra (T½ = 12 min, 600 núcleos), quantos restam em t = 36 min?", r: 75, rot: "Núcleos", ex: "36 ÷ 12 = 3 meias-vidas; 600 ÷ 8 = 75.", dica: "Quantas meias-vidas cabem em 36 min?" }],
    a: [{ b: "cards", l: [["Gestão de rejeitos", "Rejeitos de meia-vida curta são guardados até a atividade cair o suficiente: dez meias-vidas reduzem a menos de um milésimo.", "📦"]] }],
    c: "Na prática, quando restam poucos núcleos, a curva deixa de ser lisa: ela é uma média, e cada núcleo decai ao acaso.",
    q: [
      { p: "A curva de decaimento é:", op: ["Exponencial decrescente", "Uma reta", "Uma parábola"], c: 0, ex: "Cai metade do que resta a cada meia-vida." },
      { p: "No gráfico, a meia-vida é o tempo em que N vale:", op: ["N₀ ÷ 2", "Zero", "2 N₀"], c: 0, ex: "Metade do valor inicial." },
      { p: "A curva chega a zero?", op: ["Teoricamente, nunca; na prática, quando o último núcleo decai", "Sim, em uma meia-vida", "Sim, em duas meias-vidas"], c: 0, ex: "A curva média se aproxima de zero sem tocá-lo." }
    ],
    k: ["O decaimento é exponencial.", "No gráfico, T½ é o tempo em que N = N₀ ÷ 2.", "Em escala log, a curva vira reta."],
    g: [["Curva exponencial", "Curva em que a variação é proporcional ao valor atual."]],
    ref: ["atkins", "krane"]
  },
  probabilistico: {
    d: { x: "Você observa um único núcleo de radônio-222, de meia-vida de cerca de 3,8 dias. Ele vai decair exatamente daqui a 3,8 dias?",
      q: "Qual é o seu palpite?", op: ["Não: pode decair agora ou daqui a semanas; 3,8 dias é o tempo em que metade de muitos núcleos decai", "Sim, exatamente", "Nunca vai decair"],
      r: "Não. O decaimento de um núcleo é aleatório. A meia-vida é uma propriedade estatística: com muitos núcleos, metade decai em 3,8 dias, mas não se sabe quando um núcleo em particular vai decair." },
    o: ["Explicar o caráter aleatório do decaimento", "Distinguir o comportamento de um núcleo e de muitos", "Simular o decaimento"],
    e: [
      { b: "txt", t: "<p>Cada núcleo tem, em cada intervalo de tempo, a mesma chance de decair, sem \"memória\": um núcleo velho não está mais perto de decair que um novo. Com muitos núcleos, essa chance individual vira uma lei previsível.</p>" },
      { b: "tab", h: "Um núcleo × muitos núcleos", cab: ["", "Um núcleo", "Muitos núcleos"], l: [["Quando decai?", "imprevisível", "metade em cada meia-vida"], ["A meia-vida", "é uma probabilidade", "é observada como média"], ["Flutuações", "o tempo todo", "pequenas em termos relativos"]] },
      { b: "alerta", h: "Moeda", t: "É como jogar moedas: não se sabe o resultado de uma moeda, mas com mil moedas sai cara em cerca de metade." }
    ],
    v: [{ b: "meiavida", n: 20, h: "Com 20 núcleos: veja as flutuações" }, { b: "meiavida", n: 400, h: "Com 400 núcleos: a curva fica mais lisa" }],
    i: [{ b: "lista", h: "Experimente", l: ["Rode a simulação de 20 núcleos várias vezes: o resultado muda bastante.", "Rode a de 400: o resultado fica perto do esperado.", "Compare: o comportamento médio só aparece com muitos núcleos."] }],
    x: [{ b: "classif", h: "Previsível ou não?", cats: ["Previsível", "Imprevisível"], l: [["Quando um núcleo de [[n:rn-222]] vai decair", 1], ["Quanto de 1 mol de [[n:rn-222]] resta em 3,8 dias", 0], ["Qual de dois núcleos idênticos decai primeiro", 1], ["A atividade média de uma fonte grande", 0]], ok: "Isso: o individual é aleatório; o coletivo é previsível." }],
    a: [{ b: "cards", l: [["Geradores de números aleatórios", "O decaimento radioativo já foi usado para gerar números verdadeiramente aleatórios.", "🎲"]] }],
    c: "O caráter aleatório do decaimento foi uma das primeiras pistas de que a natureza, na escala atômica, obedece a leis de probabilidade (mecânica quântica).",
    q: [
      { p: "O decaimento de um único núcleo é:", op: ["Aleatório", "Totalmente previsível", "Controlado pela temperatura"], c: 0, ex: "Só a média de muitos núcleos é previsível." },
      { p: "Um núcleo que já existe há muito tempo:", op: ["Tem a mesma chance de decair que um recém-formado", "Está quase decaindo", "Nunca mais decai"], c: 0, ex: "O decaimento não tem memória." },
      { p: "A meia-vida é uma grandeza:", op: ["Estatística", "Exata para cada núcleo", "Química"], c: 0, ex: "Vale para conjuntos grandes de núcleos." }
    ],
    k: ["Cada núcleo decai ao acaso.", "Com muitos núcleos, metade decai em cada meia-vida.", "O decaimento não tem memória."],
    g: [["Processo aleatório", "Fenômeno cujo resultado individual não pode ser previsto, só a sua probabilidade."]],
    ref: ["krane", "okuno"]
  },
  equilibrio: {
    d: { x: "Numa rocha antiga de urânio, o rádio-226 decai o tempo todo, mas a quantidade de rádio não diminui ao longo de milhares de anos. Por quê?",
      q: "Qual é o seu palpite?", op: ["Porque o urânio produz rádio no mesmo ritmo em que o rádio decai", "Porque o rádio não decai dentro da rocha", "Por acaso"],
      r: "Porque, depois de muito tempo, cada membro da série é produzido no mesmo ritmo em que decai: as atividades ficam iguais. É o equilíbrio secular." },
    o: ["Definir equilíbrio radioativo", "Diferenciar equilíbrio secular e transitório", "Relacionar as quantidades às meias-vidas"],
    e: [
      { b: "txt", t: "<p>Quando o pai tem meia-vida muito maior que a do filho, depois de algumas meias-vidas do filho as <b>atividades se igualam</b>: λ₁N₁ = λ₂N₂. É o <b>equilíbrio secular</b>.</p>" },
      { b: "eq", l: ["A_pai = A_filho", "λ₁ · N₁ = λ₂ · N₂", "N₂ ÷ N₁ = T½(filho) ÷ T½(pai)"], nota: "Quem vive menos fica em menor quantidade." },
      { b: "tab", h: "Tipos de equilíbrio", cab: ["Tipo", "Condição", "Exemplo"], l: [["Secular", "T½ do pai ≫ T½ do filho", "[[n:ra-226]] ([[mv:ra-226]]) e [[n:rn-222]] ([[mv:rn-222]])"], ["Transitório", "T½ do pai um pouco maior", "molibdênio-99 (66 h) e tecnécio-99m (6 h)"], ["Sem equilíbrio", "T½ do pai < T½ do filho", "o pai some antes"]], min: 2 }
    ],
    v: [{ b: "serie", sid: "u238", h: "Numa rocha antiga, todos os membros têm a mesma atividade" }],
    i: [{ b: "ex", p: "Rádio-226 e radônio-222 em equilíbrio secular:", l: ["N(Rn) ÷ N(Ra) = 3,8 dias ÷ 1600 anos.", "1600 anos ≈ 584 000 dias.", "Para cada átomo de radônio, há cerca de 150 000 de rádio."], min: 1 }],
    x: [{ b: "classif", h: "Há equilíbrio secular?", cats: ["Sim, tende ao equilíbrio secular", "Não"], l: [["[[n:ra-226]] → [[n:rn-222]]", 0], ["[[n:u-238]] → [[n:th-234]]", 0], ["Pai de meia-vida menor que a do filho", 1]], ok: "Isso: precisa que o pai viva muito mais." }],
    a: [{ b: "cards", l: [["Gerador de tecnécio", "Hospitais recebem molibdênio-99 e extraem o tecnécio-99m que se acumula: um equilíbrio transitório.", "🏥"], ["Radônio na água", "Águas que passam por rochas de urânio carregam radônio em equilíbrio com o rádio das rochas.", "💧"]] }],
    c: "O equilíbrio secular permite medir o urânio de uma rocha pelos raios γ dos seus filhos, como o bismuto-214.",
    q: [
      { p: "No equilíbrio secular:", op: ["As atividades do pai e do filho são iguais", "As massas são iguais", "O filho não decai"], c: 0, ex: "λ₁N₁ = λ₂N₂." },
      { p: "O equilíbrio secular exige:", op: ["Pai de meia-vida muito maior que a do filho", "Pai e filho de mesma meia-vida", "Filho estável"], c: 0, ex: "O pai praticamente não diminui enquanto o filho se acumula." },
      { p: "Em equilíbrio, quem está em menor quantidade?", op: ["O de menor meia-vida", "O de maior meia-vida", "Os dois iguais"], c: 0, ex: "N₂ ÷ N₁ = T½(filho) ÷ T½(pai)." }
    ],
    k: ["Equilíbrio secular: atividades iguais na série.", "Exige pai de vida muito mais longa.", "Quem vive menos fica em menor quantidade."],
    g: [["Equilíbrio secular", "Estado em que pai e filho têm a mesma atividade, com pai de vida muito mais longa."], ["Equilíbrio transitório", "Equilíbrio com meias-vidas próximas, em que a razão das atividades é constante."]],
    ref: ["krane", "iaea"]
  }
};
