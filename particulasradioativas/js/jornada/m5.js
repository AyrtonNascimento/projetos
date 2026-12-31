/* RadioLab 3D · Jornada Nuclear · Mundo 5: Leis e balanceamento. */
export default {
  representacao: {
    d: { x: "Numa prova, aparece a notação ²³⁸₉₂U. Um colega diz que o 238 é o número de prótons. Ele está certo?",
      q: "Qual é o seu palpite?", op: ["Não: 238 é o número de massa (A); 92 é o número atômico (Z)", "Sim: 238 são os prótons", "Os dois números querem dizer a mesma coisa"],
      r: "Não. Na notação <sup>A</sup><sub>Z</sub>X, o número de cima é A (prótons + nêutrons) e o de baixo é Z (prótons). O urânio-238 tem 92 prótons e 146 nêutrons." },
    o: ["Ler e escrever a notação <sup>A</sup><sub>Z</sub>X", "Representar as partículas nucleares", "Converter entre nome e notação"],
    e: [
      { b: "txt", t: "<p>Na notação nuclear <b><sup>A</sup><sub>Z</sub>X</b>: X é o símbolo do elemento, A é o número de massa (em cima) e Z é o número atômico (embaixo). Também se escreve só o nome e A: urânio-238, U-238.</p>" },
      { b: "tab", h: "Partículas na mesma notação", cab: ["Partícula", "Notação", "A", "Z (carga)"], l: [["Alfa", "⁴₂α ou ⁴₂He", "4", "+2"], ["Beta menos", "⁰₋₁β ou ⁰₋₁e", "0", "−1"], ["Pósitron", "⁰₊₁β ou ⁰₊₁e", "0", "+1"], ["Gama", "⁰₀γ", "0", "0"], ["Nêutron", "¹₀n", "1", "0"], ["Próton", "¹₁p ou ¹₁H", "1", "+1"]] }
    ],
    v: [{ b: "nuc", id: "u-238" }, { b: "nuc", id: "rn-222" }],
    i: [{ b: "ex", p: "Escreva a notação do [[nome:rn-222]].", l: ["O radônio tem Z = 86 (tabela periódica).", "A = 222.", "Notação: [[n:rn-222]], com 222 − 86 = 136 nêutrons."] }],
    x: [{ b: "anz", h: "Leia a notação", ids: ["u-238", "rn-222", "po-210", "c-14"] }],
    a: [{ b: "cards", l: [["Rótulos de fontes", "Fontes radioativas trazem o nuclídeo no rótulo, como Cs-137 ou Co-60, e a atividade em becquerel.", "🏷️"]] }],
    c: "Em química, ¹H e ¹₁p podem representar a mesma coisa: o núcleo do hidrogênio comum é um próton.",
    q: [
      { p: "Em ²¹⁰₈₄Po, o número de nêutrons é:", op: ["126", "84", "210"], c: 0, ex: "N = A − Z = 210 − 84 = 126." },
      { p: "Qual é a notação da partícula α?", op: ["⁴₂α", "⁰₋₁β", "¹₀n"], c: 0, ex: "Núcleo de hélio: A = 4, Z = 2." },
      { p: "Na notação <sup>A</sup><sub>Z</sub>X, Z indica:", op: ["O número de prótons", "O número de nêutrons", "A massa"], c: 0, ex: "Z é o número atômico." }
    ],
    k: ["Na notação nuclear, A fica em cima e Z embaixo, como em ²³⁸₉₂U.", "As partículas também têm A e Z (carga).", "N = A − Z."],
    g: [["Notação nuclear", "Representação <sup>A</sup><sub>Z</sub>X de um nuclídeo ou partícula."]],
    ref: ["atkins", "brown"]
  },
  "soddy-1": {
    d: { x: "Em 1913, Frederick Soddy percebeu um padrão: sempre que um núcleo emite α, o elemento formado fica duas casas antes na tabela periódica. Por quê?",
      q: "Qual é o seu palpite?", op: ["Porque a α leva 2 prótons", "Porque a α leva 2 elétrons", "Por coincidência"],
      r: "Porque a α leva 2 prótons (e 2 nêutrons): Z diminui 2 e A diminui 4. É a primeira lei de Soddy, formulada também por Kasimir Fajans." },
    o: ["Enunciar a primeira lei de Soddy", "Aplicá-la a núcleos das séries", "Localizar o produto na tabela periódica"],
    e: [
      { b: "mapa", h: "Primeira lei de Soddy (emissão α)", c: "Quando um núcleo emite uma partícula α", l: [["Número de massa", "diminui 4 unidades"], ["Número atômico", "diminui 2 unidades"], ["Na tabela", "o elemento recua 2 casas"]] },
      { b: "eq", l: ["X (A, Z) → Y (A − 4, Z − 2) + ⁴₂α", "[[n:ra-226]] → [[n:rn-222]] + ⁴₂α", "[[n:rn-222]] → [[n:po-218]] + ⁴₂α"] },
      { b: "alerta", h: "Lei, não receita", t: "A lei diz o que acontece se o núcleo emitir α. Se ele de fato emite α é a natureza que diz, e está na base de dados.", min: 1 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "ra-226,rn-222", h: "Rádio-226 e radônio-222" }],
    i: [{ b: "ex", p: "O [[n:th-230]] emite α.", l: ["A: 230 − 4 = 226.", "Z: 90 − 2 = 88, o rádio.", "Produto: [[n:ra-226]]."] }],
    x: [{ b: "emitir", id: "po-214", em: "alfa" }, { b: "emitir", id: "u-235", em: "alfa" }, { b: "emitir", id: "rn-220", em: "alfa" }],
    a: [{ b: "link", t: "Abrir o Construtor de Séries", href: "#/construtor", d: "Aplique a lei passo a passo numa cadeia." }],
    c: "Soddy recebeu o Nobel de Química de 1921 por suas pesquisas sobre substâncias radioativas e sobre a origem e a natureza dos isótopos.",
    q: [
      { p: "Pela primeira lei de Soddy, na emissão α:", op: ["A − 4 e Z − 2", "A igual e Z + 1", "A − 2 e Z − 4"], c: 0, ex: "A α leva 4 núcleons, 2 deles prótons." },
      { p: "O [[n:po-218]] emite α. O produto tem Z igual a:", op: ["82", "86", "84"], c: 0, ex: "84 − 2 = 82: chumbo." },
      { p: "Depois de uma emissão α, o elemento:", op: ["Recua 2 casas na tabela", "Avança 1 casa", "Fica no mesmo lugar"], c: 0, ex: "Z diminui 2." }
    ],
    k: ["1ª lei de Soddy: emissão α dá A − 4 e Z − 2.", "O elemento recua duas casas."],
    g: [["Primeira lei de Soddy", "Na emissão α, A diminui 4 e Z diminui 2."]],
    ref: ["soddy", "nobel", "atkins"]
  },
  "soddy-2": {
    d: { x: "Depois de uma emissão β⁻, o elemento avança uma casa na tabela, mas a massa do núcleo quase não muda. Como explicar?",
      q: "Qual é o seu palpite?", op: ["Um nêutron vira próton: Z + 1, A igual", "Um próton sai do núcleo", "O núcleo ganha um elétron"],
      r: "Um nêutron vira próton e sai um elétron: Z aumenta 1 e A fica igual. É a segunda lei de Soddy (Soddy-Fajans)." },
    o: ["Enunciar a segunda lei de Soddy", "Aplicá-la a núcleos das séries", "Combinar as duas leis numa sequência"],
    e: [
      { b: "mapa", h: "Segunda lei de Soddy (emissão β⁻)", c: "Quando um núcleo emite uma partícula β⁻", l: [["Número de massa", "não muda"], ["Número atômico", "aumenta 1 unidade"], ["Na tabela", "o elemento avança 1 casa"]] },
      { b: "eq", l: ["X (A, Z) → Y (A, Z + 1) + ⁰₋₁β", "[[n:pb-214]] → [[n:bi-214]] + ⁰₋₁β", "[[n:bi-214]] → [[n:po-214]] + ⁰₋₁β"] },
      { b: "txt", t: "<p>Uma α seguida de duas β⁻ devolve o mesmo Z, com A 4 unidades menor: forma-se um <b>isótopo</b> do núcleo inicial. Foi assim que Soddy chegou à ideia de isótopo.</p>" }
    ],
    v: [{ b: "serie", sid: "u238", h: "Ache na série uma α seguida de duas β⁻" }],
    i: [{ b: "ex", p: "Uma α e duas β⁻ a partir do [[n:u-238]]:", l: ["α: [[n:u-238]] → [[n:th-234]].", "β⁻: [[n:th-234]] → [[n:pa-234m]].", "β⁻: [[n:pa-234m]] → [[n:u-234]].", "O [[n:u-234]] é isótopo do [[n:u-238]]."] }],
    x: [{ b: "emitir", id: "pb-210", em: "betaMenos" }, { b: "emitir", id: "ra-228", em: "betaMenos" }, { b: "emitir", id: "ac-228", em: "betaMenos" }],
    a: [{ b: "link", t: "Jogar o modo Detetive", href: "#/jogar", d: "Ache o erro escondido numa série." }],
    c: "Kasimir Fajans e Frederick Soddy chegaram às leis do deslocamento de forma independente, no mesmo ano de 1913.",
    q: [
      { p: "Pela segunda lei de Soddy, na emissão β⁻:", op: ["A igual e Z + 1", "A − 4 e Z − 2", "A + 1 e Z igual"], c: 0, ex: "Um nêutron vira próton." },
      { p: "Depois de 1 α e 2 β⁻, forma-se:", op: ["Um isótopo do núcleo inicial", "Um isóbaro do núcleo inicial", "O mesmo núcleo"], c: 0, ex: "Z volta ao valor inicial, e A diminui 4." },
      { p: "O [[n:ac-228]] emite β⁻. O produto é:", op: ["[[n:th-228]]", "[[n:ra-228]]", "[[n:ac-227]]"], c: 0, ex: "A 228 igual; 89 + 1 = 90, o tório." }
    ],
    k: ["2ª lei de Soddy: emissão β⁻ dá A igual e Z + 1.", "1 α + 2 β⁻ formam um isótopo do núcleo inicial."],
    g: [["Segunda lei de Soddy", "Na emissão β⁻, A não muda e Z aumenta 1."], ["Leis do deslocamento", "As leis de Soddy e Fajans para α e β."]],
    ref: ["soddy", "atkins", "brown"]
  },
  "conserva-a": {
    d: { x: "Numa equação nuclear, o lado esquerdo tem 226 núcleons. Quantos núcleons deve ter o lado direito?",
      q: "Qual é o seu palpite?", op: ["226, somando todos os produtos", "Menos: parte some", "Mais: aparecem núcleons novos"],
      r: "226. Numa equação nuclear, a soma dos números de massa se conserva: o que há de um lado aparece, somado, do outro." },
    o: ["Aplicar a conservação do número de massa", "Descobrir um número de massa desconhecido", "Conferir equações"],
    e: [
      { b: "txt", t: "<p><b>Conservação do número de massa:</b> a soma dos A dos reagentes é igual à soma dos A dos produtos.</p>" },
      { b: "eq", l: ["[[n:ra-226]] → [[n:rn-222]] + ⁴₂α", "226 = 222 + 4"] },
      { b: "alerta", h: "Número de massa não é massa", t: "O número de massa (contagem de núcleons) se conserva. A massa em quilogramas diminui um pouco: essa diferença vira energia, como se verá no Mundo 8.", min: 2 }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "ra-226", h: "Os núcleons antes e depois" }],
    i: [{ b: "ex", p: "Ache x: ˣ₈₄Po → ²¹⁴₈₂Pb + ⁴₂α.", l: ["x = 214 + 4.", "x = 218.", "É o [[n:po-218]]."] }],
    x: [{ b: "calc", h: "Ache o número de massa", p: "²³⁵₉₂U → ˣ₉₀Th + ⁴₂α. Quanto vale x?", r: 231, rot: "x", ex: "235 − 4 = 231: o [[n:th-231]].", dica: "Some os A dos produtos e iguale a 235." }, { b: "calc", h: "Ache o número de massa", p: "ˣ₈₃Bi → ²¹²₈₄Po + ⁰₋₁β. Quanto vale x?", r: 212, rot: "x", ex: "212 + 0 = 212: o [[n:bi-212]].", dica: "A partícula β⁻ tem A = 0." }],
    a: [{ b: "cards", l: [["Contabilidade nuclear", "Os físicos usam a conservação para identificar produtos desconhecidos de reações.", "🧮"]] }],
    c: "A conservação do número de massa é uma consequência da conservação do número de bárions, uma das leis mais bem testadas da física.",
    q: [
      { p: "Em ²³⁸₉₂U → ˣ₉₀Th + ⁴₂α, x vale:", op: ["234", "238", "242"], c: 0, ex: "238 − 4 = 234." },
      { p: "O que se conserva numa equação nuclear?", op: ["A soma dos números de massa", "O número de elementos", "O número de moléculas"], c: 0, ex: "A soma dos A e a soma dos Z se conservam." },
      { p: "Qual é o A da partícula β⁻?", op: ["0", "1", "4"], c: 0, ex: "O elétron não é núcleon." }
    ],
    k: ["A soma dos números de massa se conserva.", "Use a conservação para achar o A desconhecido."],
    g: [["Conservação do número de massa", "A soma dos A é igual nos dois lados de uma equação nuclear."]],
    ref: ["atkins", "brown"]
  },
  "conserva-q": {
    d: { x: "Na emissão β⁻, o núcleo passa de Z = 82 para Z = 83. A carga do núcleo aumentou. A carga total do universo também aumentou?",
      q: "Qual é o seu palpite?", op: ["Não: a β⁻ leva carga −1, e o total continua 82", "Sim, aumentou 1", "Depende da temperatura"],
      r: "Não. 82 = 83 + (−1): a carga se conserva. A partícula β⁻ leva a carga negativa que equilibra o próton a mais." },
    o: ["Aplicar a conservação da carga", "Descobrir um número atômico desconhecido", "Identificar a partícula que falta"],
    e: [
      { b: "txt", t: "<p><b>Conservação da carga:</b> a soma dos Z (e das cargas das partículas) é igual nos dois lados.</p>" },
      { b: "eq", l: ["[[n:pb-214]] → [[n:bi-214]] + ⁰₋₁β", "82 = 83 + (−1)", "[[n:f-18]] → ¹⁸₈O + ⁰₊₁β", "9 = 8 + 1"] }
    ],
    v: [{ b: "3d", cena: "nucleo", id: "pb-214", h: "β⁻: a carga se conserva" }],
    i: [{ b: "ex", h: "Ache a partícula", p: "²¹⁰₈₃Bi → ²¹⁰₈₄Po + ?", l: ["A: 210 = 210 + A → A = 0.", "Z: 83 = 84 + Z → Z = −1.", "A = 0 e Z = −1: é a β⁻."] }],
    x: [{ b: "calc", h: "Ache o número atômico", p: "²²⁸₈₈Ra → ²²⁸ₓAc + ⁰₋₁β. Quanto vale x?", r: 89, rot: "x", ex: "88 = x − 1 → x = 89: o actínio.", dica: "Iguale as cargas: 88 = x + (−1)." }, { b: "calc", h: "Ache o número atômico", p: "²¹⁸₈₄Po → ²¹⁴ₓPb + ⁴₂α. Quanto vale x?", r: 82, rot: "x", ex: "84 = x + 2 → x = 82.", dica: "A α tem Z = 2." }],
    a: [{ b: "cards", l: [["Detetive de partículas", "Quando falta uma partícula numa equação, A e Z dizem qual é.", "🕵️"]] }],
    c: "A carga elétrica se conserva em todos os processos conhecidos, nucleares ou não.",
    q: [
      { p: "Em ²³⁴₉₀Th → ²³⁴₉₁Pa + ?, a partícula é:", op: ["β⁻", "α", "β⁺"], c: 0, ex: "A = 0 e Z = −1." },
      { p: "Em ¹⁸₉F → ¹⁸₈O + ?, a partícula é:", op: ["β⁺", "β⁻", "α"], c: 0, ex: "A = 0 e Z = +1: pósitron." },
      { p: "Numa equação nuclear, a carga:", op: ["Se conserva", "Sempre aumenta", "Sempre diminui"], c: 0, ex: "A soma dos Z é igual dos dois lados." }
    ],
    k: ["A carga (soma dos Z) se conserva.", "A e Z identificam a partícula que falta."],
    g: [["Conservação da carga", "A soma das cargas é igual nos dois lados de uma equação nuclear."]],
    ref: ["atkins", "brown"]
  },
  balanceamento: {
    d: { x: "Do urânio-238 ao chumbo-206, quantas emissões α e quantas β⁻ acontecem? Dá para saber sem desenhar a série inteira?",
      q: "Qual é o seu palpite?", op: ["Dá: as α vêm da diferença de A; as β⁻, do acerto de Z", "Não: só desenhando", "São sempre 10 de cada"],
      r: "Dá. Só a α muda A: (238 − 206) ÷ 4 = 8 α. As 8 α tiram 16 de Z: 92 − 16 = 76; para chegar a 82, faltam 6 β⁻." },
    o: ["Calcular o número de α e β⁻ entre dois núcleos", "Verificar se dois núcleos podem estar na mesma série", "Resolver problemas de vestibular"],
    e: [
      { b: "eq", h: "O método", l: ["nα = (A inicial − A final) ÷ 4", "nβ⁻ = 2 · nα − (Z inicial − Z final)"], nota: "Se nα não for inteiro, os dois núcleos não estão na mesma cadeia de α e β⁻." },
      { b: "ex", p: "Do [[n:u-238]] ao [[n:pb-206]]:", l: ["nα = (238 − 206) ÷ 4 = 8.", "nβ⁻ = 2 · 8 − (92 − 82) = 16 − 10 = 6.", "Resposta: 8 α e 6 β⁻."] },
      { b: "txt", t: "<p>Como cada α muda A em 4, todos os núcleos de uma série têm o mesmo resto da divisão de A por 4. É por isso que existem quatro séries: 4n, 4n + 1, 4n + 2 e 4n + 3.</p>", min: 1 }
    ],
    v: [{ b: "serie", sid: "th232" }],
    i: [{ b: "balanco", de: "u-235", para: "pb-207" }],
    x: [{ b: "balanco", de: "th-232", para: "pb-208" }, { b: "balanco", de: "ra-226", para: "pb-206" }],
    a: [{ b: "link", t: "Jogar o Balanço Nuclear", href: "#/jogar", d: "Partidas com as 80 cartas e as séries reais." }],
    c: "O mesmo método funciona em qualquer trecho da série, não só do começo ao fim.",
    q: [
      { p: "Do [[n:u-235]] ao [[n:pb-207]], quantas α?", op: ["7", "8", "6"], c: 0, ex: "(235 − 207) ÷ 4 = 7." },
      { p: "Do [[n:th-232]] ao [[n:pb-208]], quantas β⁻?", op: ["4", "6", "2"], c: 0, ex: "nα = 6; nβ⁻ = 12 − (90 − 82) = 4." },
      { p: "O [[n:u-238]] e o [[n:pb-207]] podem estar na mesma série?", op: ["Não: (238 − 207) ÷ 4 não é inteiro", "Sim", "Só com emissão γ"], c: 0, ex: "31 ÷ 4 = 7,75: não dá um número inteiro de α." }
    ],
    k: ["nα = ΔA ÷ 4.", "nβ⁻ = 2 · nα − ΔZ.", "Quatro séries: 4n, 4n + 1, 4n + 2, 4n + 3."],
    g: [["Balanceamento nuclear", "Cálculo das emissões entre dois núcleos de uma cadeia."]],
    ref: ["atkins", "brown", "soddy"]
  }
};
