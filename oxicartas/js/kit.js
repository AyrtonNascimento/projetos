/* OxiCartas · o kit do GEPTEC (regras, autoavaliação e linhas de pesquisa), igual em index.html e lab.html. */
GEPTEC.init({
  jogo: "OxiCartas",
  subtitulo: "Descubra, associe e domine as funções orgânicas!",
  linhas: [[1, "Tecnologias Educacionais e Jogos"], [4, "Recursos Didáticos e Inovação Pedagógica"]],
  cor: "#1f1e22", corTexto: "#fff", corTitulo: "#1257b0", corSuave: "#e9f0fa",
  fonte: "'Atkinson Hyperlegible','Segoe UI',system-ui,sans-serif", fonteTitulo: "Nunito,'Arial Rounded MT Bold',sans-serif",
  regras: {
    titulo: "Como jogar",
    intro: "Fique sem cartas antes dos outros. Cada carta jogada precisa combinar com a da mesa.",
    lembrar: "oxicartas_regras_ok",
    blocos: [
      { t: "1. Combine", html: "<p>Jogue uma carta da mesma cor, do mesmo número ou da mesma função orgânica que a carta da mesa.</p>" },
      { t: "2. Use a química", html: "<p>A carta CF traz o nome da função. A carta CE traz uma estrutura. Uma cetona combina com a carta Cetonas de qualquer cor, e também com outra cetona.</p>" },
      { t: "3. Não tem carta?", html: "<p>Compre uma. Se ela servir, você pode jogar na hora ou passar.</p>" },
      { t: "4. Oxigena!", html: "<p>Quando for ficar com uma carta só, toque em <b>Oxigena!</b>. Quem esquece e é flagrado compra duas.</p>" },
      { t: "Cartas especiais", html: "<p><b>+2</b> e <b>+4</b>: o próximo compra e perde a vez. <b>⇌</b> inverte o sentido. <b>⊘</b> bloqueia. <b>★</b> escolhe a cor. O <b>Feiticeiro Químico</b> tira a vez do próximo e traz um desafio. O <b>0</b> permite trocar as mãos, e o <b>7</b> pede silêncio por uma volta. No <b>6</b> e no <b>9</b>, todos batem na mesa, e o último compra uma.</p>" },
      { t: "Sala ao vivo", html: "<p>Quem conduz passa um código de seis letras e números. Todos respondem à mesma pergunta ou jogam em várias mesas, cada pessoa no próprio aparelho. Se a internet cair, entre de novo: a sua mão está guardada.</p>" },
      { t: "Pontos", html: "<p>Os XP valorizam as ligações químicas e as explicações. Errar, pedir ajuda ou demorar não tira nada.</p>" },
      { t: "Aprender, 3D, RA e RV", html: "<p>A <b>Jornada do Oxigênio</b> tem seis mundos com unidades em oito passos. Toda estrutura das cartas tem o botão <b>Ver em 3D, RA e RV</b>. Os <b>cartões de RA</b> são para imprimir e ler com a câmera.</p>" },
      { t: "Acessibilidade", html: "<p>Cada cor tem um símbolo: vermelho triângulo, verde círculo, amarelo losango, azul quadrado. O botão ♿ muda letra, contraste e movimento, lê em voz alta e abre Libras. Tudo funciona pelo teclado.</p>" }
    ],
    botao: "Começar"
  },
  itens: [
    "Eu consigo dizer o que é um grupo funcional.",
    "Eu consigo diferenciar um álcool de um fenol.",
    "Eu consigo diferenciar um aldeído de uma cetona.",
    "Eu consigo diferenciar um ácido carboxílico de um éster.",
    "Eu consigo reconhecer um éter, mesmo com anel aromático.",
    "Eu consigo achar a função em uma estrutura ramificada.",
    "Eu consigo explicar por que uma estrutura combina com uma função."
  ],
  perguntaAprendi: "O que você aprendeu sobre as funções oxigenadas?",
  stats: () => window.OX_STATS ? window.OX_STATS() : []
});
