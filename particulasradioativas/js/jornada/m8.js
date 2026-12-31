/* RadioLab 3D · Jornada Nuclear · Mundo 8: Energia nuclear. Nível conceitual e educacional, sem instruções operacionais. */
export default {
  fissao: {
    d: { x: "No fim de 1938, químicos bombardearam urânio com nêutrons e encontraram bário, um elemento com quase metade da massa do urânio. Como um núcleo pesado poderia dar um elemento tão mais leve?",
      q: "Qual é o seu palpite?", op: ["O núcleo de urânio se partiu em dois pedaços", "O bário estava no frasco por contaminação", "O urânio emitiu dezenas de partículas α"],
      r: "O núcleo se partiu: é a fissão nuclear. Otto Hahn e Fritz Strassmann observaram o bário; Lise Meitner e Otto Frisch explicaram o fenômeno em 1939." },
    o: ["Definir fissão nuclear", "Descrever a reação em cadeia em nível conceitual", "Balancear uma equação de fissão"],
    e: [
      { b: "txt", t: "<p>Na <b>fissão</b>, um núcleo pesado, como o urânio-235, absorve um nêutron, fica instável e se divide em dois núcleos médios, liberando 2 ou 3 nêutrons e muita energia: cerca de 200 MeV por fissão.</p>" },
      { b: "eq", h: "Um exemplo de fissão", l: ["¹₀n + ²³⁵₉₂U → ¹⁴¹₅₆Ba + ⁹²₃₆Kr + 3 ¹₀n", "Massa: 1 + 235 = 141 + 92 + 3 = 236", "Carga: 0 + 92 = 56 + 36 + 0 = 92"], nota: "Há muitos pares de produtos possíveis; este é um dos mais citados." },
      { b: "mapa", h: "Reação em cadeia", c: "Os nêutrons liberados podem provocar novas fissões", l: [["Em cadeia controlada", "cada fissão gera, em média, uma nova fissão: usinas"], ["Controle", "moderadores e barras de controle regulam os nêutrons"], ["Sem controle", "o número de fissões cresce rapidamente"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "u-235", h: "O urânio-235, núcleo físsil" }],
    i: [{ b: "calc", h: "Balanceie", p: "¹₀n + ²³⁵₉₂U → ¹⁴⁰₅₄Xe + ⁹⁴ₓSr + 2 ¹₀n. Qual é o número atômico x do estrôncio?", r: 38, rot: "x", ex: "92 = 54 + x → x = 38.", dica: "Iguale as cargas; o nêutron tem Z = 0." }],
    x: [{ b: "calc", h: "Balanceie a massa", p: "Na mesma reação, confira a massa: 1 + 235 = 140 + 94 + 2 · 1?", r: 236, rot: "Total de cada lado", ex: "236 = 236: a reação está balanceada.", dica: "Some os números de massa de um lado." }],
    a: [{ b: "cards", l: [["Angra dos Reis", "As usinas Angra 1 e Angra 2, no Rio de Janeiro, geram eletricidade pela fissão do urânio.", "🏭"], ["Combustível", "O combustível usa urânio enriquecido em urânio-235, em pastilhas de óxido de urânio.", "⚛️"]] }],
    c: "Lise Meitner, que explicou a fissão, não recebeu o Nobel; o elemento meitnério (Z = 109) a homenageia.",
    q: [
      { p: "Fissão nuclear é:", op: ["A divisão de um núcleo pesado em núcleos menores", "A união de núcleos leves", "A emissão de uma partícula α"], c: 0, ex: "Fissão é quebra." },
      { p: "O que mantém a reação em cadeia?", op: ["Os nêutrons liberados em cada fissão", "Os elétrons", "A luz"], c: 0, ex: "Os nêutrons podem provocar novas fissões." },
      { p: "Quem explicou a fissão em 1939?", op: ["Lise Meitner e Otto Frisch", "Marie Curie", "James Chadwick"], c: 0, ex: "A partir dos resultados de Hahn e Strassmann." }
    ],
    k: ["Fissão: núcleo pesado se divide e libera nêutrons e energia.", "Os nêutrons podem manter uma reação em cadeia.", "A e Z se conservam."],
    g: [["Fissão nuclear", "Divisão de um núcleo pesado em dois núcleos médios."], ["Reação em cadeia", "Sequência de fissões provocadas pelos nêutrons liberados."], ["Material físsil", "Material cujo núcleo sofre fissão com nêutrons lentos, como o urânio-235."]],
    ref: ["nobel", "cnen", "krane"]
  },
  fusao: {
    d: { x: "O Sol brilha há cerca de 4,6 bilhões de anos sem combustível fóssil. De onde vem tanta energia?",
      q: "Qual é o seu palpite?", op: ["Da fusão de núcleos de hidrogênio em hélio", "Da queima de carvão", "Da fissão de urânio"],
      r: "Da fusão nuclear: no centro do Sol, a temperaturas de milhões de graus, núcleos de hidrogênio se unem formando hélio e liberando energia." },
    o: ["Definir fusão nuclear", "Explicar por que ela exige temperaturas altíssimas", "Balancear uma equação de fusão"],
    e: [
      { b: "txt", t: "<p>Na <b>fusão</b>, núcleos leves se unem e formam um núcleo mais pesado. Para isso, precisam vencer a repulsão elétrica, o que exige temperaturas de milhões de graus: é por isso que a fusão acontece naturalmente nas estrelas.</p>" },
      { b: "eq", h: "Exemplos", l: ["²₁H + ³₁H → ⁴₂He + ¹₀n + 17,6 MeV", "No Sol, em várias etapas: 4 ¹₁H → ⁴₂He + 2 ⁰₊₁β + 2 ν + energia"], nota: "Deutério (²H) e trítio (³H, o [[n:h-3]]) são isótopos do hidrogênio." }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "h-3", h: "O trítio, um dos núcleos da fusão" }],
    i: [{ b: "calc", h: "Balanceie", p: "²₁H + ²₁H → ³₂He + ?. Qual é o número de massa da partícula que falta?", r: 1, rot: "A", ex: "2 + 2 = 3 + 1: falta um nêutron, ¹₀n.", dica: "Some os A de cada lado." }],
    x: [{ b: "classif", h: "Fissão ou fusão?", cats: ["Fissão", "Fusão"], l: [["Urânio-235 se divide em bário e criptônio", 0], ["Hidrogênio vira hélio no Sol", 1], ["Deutério + trítio → hélio-4 + nêutron", 1], ["Usinas de Angra", 0]], ok: "Isso: fissão quebra, fusão une." }],
    a: [{ b: "cards", l: [["ITER", "Projeto internacional, na França, que estuda a fusão controlada para gerar energia.", "🔬"], ["Estrelas", "Todos os elementos até o ferro foram formados por fusão no interior de estrelas.", "⭐"]] }],
    c: "Os átomos de carbono e de oxigênio do seu corpo foram formados por fusão dentro de estrelas que existiram antes do Sol.",
    q: [
      { p: "Fusão nuclear é:", op: ["A união de núcleos leves", "A divisão de núcleos pesados", "A emissão de raios γ"], c: 0, ex: "Fusão é união." },
      { p: "Por que a fusão exige temperaturas altíssimas?", op: ["Para vencer a repulsão entre os núcleos positivos", "Para derreter os núcleos", "Para evaporar os elétrons"], c: 0, ex: "Os núcleos precisam se aproximar muito, apesar da repulsão." },
      { p: "De onde vem a energia do Sol?", op: ["Da fusão de hidrogênio em hélio", "Da fissão de urânio", "Da combustão"], c: 0, ex: "Fusão no núcleo solar." }
    ],
    k: ["Fusão: núcleos leves se unem e liberam energia.", "Exige temperaturas de milhões de graus.", "É a fonte de energia das estrelas."],
    g: [["Fusão nuclear", "União de núcleos leves num núcleo mais pesado."], ["Deutério", "Isótopo do hidrogênio com um nêutron (²H)."], ["Trítio", "Isótopo radioativo do hidrogênio com dois nêutrons (³H)."]],
    ref: ["krane", "atkins", "cnen"]
  },
  ligacao: {
    d: { x: "Se você somar as massas de 2 prótons e 2 nêutrons soltos, o resultado é maior que a massa de um núcleo de hélio-4. Para onde foi a massa que falta?",
      q: "Qual é o seu palpite?", op: ["Virou a energia que mantém o núcleo unido (energia de ligação)", "Foi um erro de medida", "Ficou com os elétrons"],
      r: "A diferença, o defeito de massa, corresponde à energia de ligação: a energia liberada quando o núcleo se forma, e que seria preciso fornecer para separá-lo." },
    o: ["Definir defeito de massa e energia de ligação", "Interpretar a curva de energia de ligação por núcleon", "Explicar por que fissão e fusão liberam energia"],
    e: [
      { b: "txt", t: "<p>O <b>defeito de massa</b> é a diferença entre a soma das massas dos núcleons separados e a massa do núcleo. A <b>energia de ligação</b> é essa massa convertida em energia: E = Δm · c².</p>" },
      { b: "ex", p: "Hélio-4:", l: ["Massa de 2 p + 2 n ≈ 4,0319 u.", "Massa do núcleo de ⁴He ≈ 4,0015 u.", "Δm ≈ 0,0304 u.", "E ≈ 0,0304 × 931,5 MeV ≈ 28,3 MeV, cerca de 7,1 MeV por núcleon."] },
      { b: "mapa", h: "A curva da energia de ligação por núcleon", c: "O máximo fica perto do ferro e do níquel (cerca de 8,8 MeV por núcleon)", l: [["Núcleos leves", "ligação menor: unir (fusão) libera energia"], ["Núcleos médios", "os mais firmes"], ["Núcleos pesados", "ligação um pouco menor: dividir (fissão) libera energia"]] }
    ],
    v: [{ b: "3d", cena: "carta", h: "Leves, médios e pesados na carta dos nuclídeos" }],
    i: [{ b: "calc", h: "Converta massa em energia", p: "Um núcleo tem defeito de massa de 0,1 u. Qual é a energia de ligação, em MeV? (1 u = 931,5 MeV)", r: 93.15, tol: 0.05, rot: "Energia", u: "MeV", ex: "0,1 × 931,5 = 93,15 MeV.", dica: "Multiplique o defeito de massa por 931,5.", min: 2 }],
    x: [{ b: "classif", h: "Libera energia?", cats: ["Libera energia", "Não libera energia"], l: [["Fundir dois núcleos de hidrogênio", 0], ["Dividir um núcleo de urânio", 0], ["Dividir um núcleo de ferro-56", 1], ["Fundir dois núcleos de ferro", 1]], ok: "Isso: libera energia o processo que vai em direção ao ferro." }],
    a: [{ b: "cards", l: [["Estrelas e ferro", "As estrelas fundem elementos até o ferro; além dele, a fusão deixa de liberar energia.", "⭐"]] }],
    c: "1 u (unidade de massa atômica) equivale a cerca de 931,5 MeV de energia.",
    q: [
      { p: "Defeito de massa é:", op: ["A diferença entre a massa dos núcleons soltos e a do núcleo", "Um erro de balança", "A massa dos elétrons"], c: 0, ex: "O núcleo pesa menos que suas partes." },
      { p: "Qual núcleo está entre os mais firmes?", op: ["Ferro-56", "Hidrogênio-1", "Urânio-238"], c: 0, ex: "O máximo da curva fica perto do ferro e do níquel." },
      { p: "Por que a fissão do urânio libera energia?", op: ["Os produtos têm mais energia de ligação por núcleon", "Os produtos têm mais massa", "Porque o urânio é estável"], c: 0, ex: "Os núcleos médios são mais ligados." }
    ],
    k: ["Núcleo pesa menos que suas partes: defeito de massa.", "Energia de ligação = Δm · c².", "Fusão de leves e fissão de pesados liberam energia."],
    g: [["Defeito de massa", "Diferença entre a massa dos núcleons separados e a do núcleo."], ["Energia de ligação", "Energia liberada na formação de um núcleo."], ["Unidade de massa atômica (u)", "1/12 da massa do carbono-12."]],
    ref: ["krane", "atkins"]
  },
  "massa-energia": {
    d: { x: "Einstein escreveu E = mc². Por que uma quantidade minúscula de massa pode virar uma energia enorme?",
      q: "Qual é o seu palpite?", op: ["Porque c² é um número gigantesco", "Porque a massa explode", "Porque é só uma teoria"],
      r: "Porque c, a velocidade da luz, é cerca de 3 × 10⁸ m/s, e c² é cerca de 9 × 10¹⁶ m²/s². Cada quilograma corresponde a 9 × 10¹⁶ joules." },
    o: ["Aplicar E = mc² em nível conceitual", "Comparar energias químicas e nucleares", "Calcular a energia de uma massa pequena"],
    e: [
      { b: "eq", l: ["E = m · c²", "c ≈ 3 × 10⁸ m/s", "1 g → 9 × 10¹³ J"] },
      { b: "tab", h: "Comparação de energias por evento", cab: ["Processo", "Energia típica"], l: [["Uma reação química (queima)", "alguns eV"], ["Uma emissão α", "alguns MeV"], ["Uma fissão de urânio-235", "cerca de 200 MeV"], ["Uma fusão deutério-trítio", "17,6 MeV"]], nota: "1 MeV = 1 milhão de eV." }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "u-235", h: "O núcleo que perde massa e libera energia" }],
    i: [{ b: "calc", h: "Calcule", p: "Quanta energia há em 1 miligrama (10⁻⁶ kg) de massa? Escreva em bilhões de joules (10⁹ J).", r: 90, rot: "Bilhões de J", ex: "E = 10⁻⁶ × 9 × 10¹⁶ = 9 × 10¹⁰ J = 90 bilhões de joules.", dica: "Multiplique 10⁻⁶ por 9 × 10¹⁶." }],
    x: [{ b: "classif", h: "Química ou nuclear?", cats: ["Energia química (eV)", "Energia nuclear (MeV)"], l: [["Queima de gás de cozinha", 0], ["Fissão do urânio", 1], ["Pilha de lanterna", 0], ["Emissão α do [[n:po-210]]", 1]], ok: "Isso: os processos nucleares envolvem milhões de vezes mais energia por evento." }],
    a: [{ b: "cards", l: [["Pastilha de combustível", "Uma pastilha de urânio do tamanho de uma borracha gera energia comparável à de toneladas de carvão.", "🔋"]] }],
    c: "Nas reações químicas, a massa também muda, mas tão pouco que nenhuma balança percebe.",
    q: [
      { p: "Em E = mc², c é:", op: ["A velocidade da luz", "A carga do elétron", "A constante de decaimento"], c: 0, ex: "c ≈ 3 × 10⁸ m/s." },
      { p: "Por evento, a energia nuclear é:", op: ["Milhões de vezes maior que a química", "Igual à química", "Menor que a química"], c: 0, ex: "MeV contra eV." },
      { p: "Na fissão, a massa dos produtos é:", op: ["Um pouco menor que a dos reagentes", "Maior", "Igual"], c: 0, ex: "A massa que falta virou energia." }
    ],
    k: ["E = mc²: massa e energia se equivalem.", "Energias nucleares são milhões de vezes maiores que as químicas."],
    g: [["Equivalência massa-energia", "Relação E = mc² entre massa e energia."], ["Elétron-volt (eV)", "Unidade de energia: 1,6 × 10⁻¹⁹ J."]],
    ref: ["krane", "atkins", "nobel"]
  },
  energia: {
    d: { x: "Uma usina nuclear não queima nada e não emite fumaça de combustão. Então, o que sai das torres de resfriamento?",
      q: "Qual é o seu palpite?", op: ["Vapor de água", "Radiação visível", "Fumaça preta"],
      r: "Vapor de água. A fissão aquece a água, o vapor move uma turbina e um gerador; depois, a água é resfriada. O que sai das torres é vapor, como o de uma chaleira." },
    o: ["Descrever, em nível conceitual, como uma usina nuclear gera eletricidade", "Discutir vantagens e desvantagens", "Conhecer a energia nuclear no Brasil"],
    e: [
      { b: "linha", h: "Da fissão à tomada", l: [["1", "No reator, a fissão do urânio libera calor."], ["2", "O calor aquece água e forma vapor."], ["3", "O vapor gira uma turbina."], ["4", "A turbina move um gerador elétrico."], ["5", "O vapor é condensado e a água volta ao ciclo."]] },
      { b: "tab", h: "Prós e contras", cab: ["Vantagens", "Desvantagens"], l: [["Quase não emite gases de efeito estufa na operação", "Gera rejeitos radioativos de vida longa"], ["Muita energia com pouco combustível", "Exige segurança rigorosa e alto investimento"], ["Funciona sem depender de sol ou vento", "Acidentes graves, embora raros, têm consequências duradouras"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "u-235,cs-137", h: "O combustível e um produto de fissão de vida média" }],
    i: [{ b: "ordenar", h: "Ordene as transformações de energia", l: ["Energia nuclear (fissão)", "Energia térmica (calor)", "Energia cinética do vapor e da turbina", "Energia elétrica"], ok: "Ordem certa: nuclear, térmica, cinética, elétrica.", dica: "Comece pela fissão e termine na eletricidade." }],
    x: [{ b: "classif", h: "Vantagem ou desvantagem?", cats: ["Vantagem", "Desvantagem"], l: [["Baixa emissão de CO₂ na operação", 0], ["Rejeitos de vida longa", 1], ["Pouco combustível para muita energia", 0], ["Alto custo de construção", 1]], ok: "Isso: a decisão de usar energia nuclear pesa os dois lados." }],
    a: [{ b: "cards", l: [["Angra 1 e Angra 2", "Em operação em Angra dos Reis (RJ); as obras de Angra 3 já começaram, com interrupções.", "🇧🇷"], ["Submarino", "O Brasil desenvolve um submarino com propulsão nuclear.", "🚢"]] }],
    c: "O Brasil tem uma das maiores reservas de urânio do mundo e domina a tecnologia de enriquecimento de urânio.",
    q: [
      { p: "Numa usina nuclear, a fissão produz diretamente:", op: ["Calor", "Eletricidade", "Fumaça"], c: 0, ex: "O calor gera vapor, que move a turbina." },
      { p: "O que sai das torres de resfriamento?", op: ["Vapor de água", "Raios γ", "Gás radioativo"], c: 0, ex: "É vapor do circuito de resfriamento." },
      { p: "Qual é uma desvantagem da energia nuclear?", op: ["Gera rejeitos radioativos", "Emite muito CO₂", "Depende do vento"], c: 0, ex: "Os rejeitos exigem gestão por muito tempo." }
    ],
    k: ["Usina nuclear: fissão → calor → vapor → turbina → eletricidade.", "Baixa emissão de CO₂, mas rejeitos de vida longa.", "No Brasil: Angra 1 e Angra 2."],
    g: [["Reator nuclear", "Equipamento em que a fissão em cadeia é mantida de forma controlada."], ["Turbina", "Máquina que gira com o vapor e move o gerador."]],
    ref: ["cnen", "cnenAplic", "iaea"]
  },
  "comparar-processos": {
    d: { x: "Decaimento α, fissão e fusão: os três mudam núcleos e liberam energia. O que os diferencia?",
      q: "Qual é o seu palpite?", op: ["O decaimento é espontâneo; fissão e fusão costumam ser provocadas", "São a mesma coisa", "Só a fusão libera energia"],
      r: "O decaimento é espontâneo e libera energia de um núcleo instável. A fissão quebra um núcleo pesado, em geral provocada por nêutrons. A fusão une núcleos leves, a temperaturas altíssimas." },
    o: ["Comparar decaimento, fissão e fusão", "Classificar processos nucleares", "Revisar o Mundo 8"],
    e: [
      { b: "tab", h: "Quadro comparativo", cab: ["", "Decaimento", "Fissão", "Fusão"], l: [["O que acontece", "núcleo instável emite partícula ou γ", "núcleo pesado se divide", "núcleos leves se unem"], ["Espontâneo?", "sim", "em geral provocada por nêutron", "exige temperatura altíssima"], ["Energia por evento", "keV a alguns MeV", "cerca de 200 MeV", "alguns a dezenas de MeV"], ["Onde ocorre", "minerais, corpo, hospitais", "usinas", "estrelas, experimentos"]] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "po-210,u-235,h-3", h: "Um emissor α, um núcleo físsil e um núcleo da fusão" }],
    i: [{ b: "classif", h: "Qual processo?", cats: ["Decaimento", "Fissão", "Fusão"], l: [["[[n:ra-226]] → [[n:rn-222]] + α", 0], ["n + U-235 → Ba + Kr + 3 n", 1], ["H-2 + H-3 → He-4 + n", 2], ["[[n:c-14]] → N-14 + β⁻", 0]], ok: "Isso." }],
    x: [{ b: "ordenar", h: "Ordene pela energia por evento (da menor para a maior)", l: ["Uma reação química", "Um decaimento α", "Uma fusão deutério-trítio", "Uma fissão de urânio-235"], ok: "Certo: eV, alguns MeV, 17,6 MeV, cerca de 200 MeV.", dica: "A química é a menor; a fissão, a maior por evento." }],
    a: [{ b: "link", t: "Revisar no Construtor", href: "#/construtor", d: "Monte cadeias de decaimento e veja a energia de cada passo." }],
    c: "Por unidade de massa de combustível, a fusão libera mais energia que a fissão, embora cada evento de fissão libere mais.",
    q: [
      { p: "Qual processo é espontâneo?", op: ["O decaimento radioativo", "A fusão no laboratório", "A fissão provocada"], c: 0, ex: "Núcleos instáveis decaem sozinhos." },
      { p: "Qual libera mais energia por evento?", op: ["A fissão do urânio-235", "Uma reação química", "Um decaimento γ típico"], c: 0, ex: "Cerca de 200 MeV." },
      { p: "Qual ocorre nas estrelas?", op: ["Fusão", "Fissão controlada", "Combustão"], c: 0, ex: "A fusão de hidrogênio é a fonte de energia das estrelas." }
    ],
    k: ["Decaimento: espontâneo.", "Fissão: quebra de núcleos pesados.", "Fusão: união de núcleos leves."],
    g: [["Processo nuclear", "Transformação que envolve o núcleo atômico."]],
    ref: ["krane", "cnen"]
  }
};
