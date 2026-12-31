/* AzoNomes · o kit do GEPTEC (regras, autoavaliação e linhas de pesquisa), usado em index.html. */
GEPTEC.init({
  jogo: "AzoNomes",
  subtitulo: "Leia o nome, descubra a função!",
  linhas: [[1, "Tecnologias Educacionais e Jogos"], [4, "Recursos Didáticos e Inovação Pedagógica"]],
  cor: "#0d3b78", corTexto: "#fff", corTitulo: "#0d3b78", corSuave: "#e6eef9",
  fonte: "'Atkinson Hyperlegible','Segoe UI',system-ui,sans-serif", fonteTitulo: "Nunito,'Arial Rounded MT Bold',sans-serif",
  regras: {
    titulo: "Como jogar",
    intro: "Fique sem cartas antes dos outros. Cada carta jogada precisa combinar com a da mesa.",
    lembrar: "azonomes_regras_ok",
    blocos: [
      { t: "1. Combine", html: "<p>Jogue uma carta da mesma cor, do mesmo número ou da mesma função orgânica que a carta da mesa.</p>" },
      { t: "2. Use a química", html: "<p>A carta CF traz a função. A carta CN traz o nome de uma molécula. A propan-2-amina combina com a carta Aminas de qualquer cor, e também com o nome de outra amina.</p>" },
      { t: "3. Não tem carta?", html: "<p>Compre uma. Se ela servir, você pode jogar na hora ou passar.</p>" },
      { t: "4. Azota!", html: "<p>Quando for ficar com uma carta só, toque em <b>Azota!</b>. Azoto é o nome antigo do nitrogênio. Quem esquece e é flagrado compra duas.</p>" },
      { t: "Cartas especiais", html: "<p><b>+2</b> e <b>+4</b>: o próximo compra e perde a vez. <b>⇌</b> inverte o sentido. <b>⊘</b> bloqueia. <b>★</b> escolhe a cor. O <b>Feiticeiro Químico</b> tira a vez do próximo e traz um desafio. O <b>0</b> permite trocar as mãos, e o <b>7</b> pede silêncio por uma volta. No <b>6</b> e no <b>9</b>, todos batem na mesa, e o último compra uma.</p>" },
      { t: "Pontos", html: "<p>Os XP valorizam ler o nome e ligar o nome à função e à estrutura. Errar, pedir ajuda ou demorar não tira nada.</p>" },
      { t: "Aprender e 3D", html: "<p>Em <b>Aprender</b>, cada nome é aberto em partes: carbonos, ligações, posição e função. Todo nome das cartas tem o botão para ver a molécula em 3D.</p>" },
      { t: "Acessibilidade", html: "<p>Cada cor tem um símbolo: vermelho triângulo, verde círculo, amarelo losango, azul quadrado. O botão ♿ muda letra, contraste e movimento, lê em voz alta e abre Libras. Tudo funciona pelo teclado.</p>" }
    ],
    botao: "Começar"
  },
  itens: [
    "Eu consigo separar um nome em partes e dizer o que cada uma informa.",
    "Eu consigo descobrir a função pelo nome.",
    "Eu consigo diferenciar os finais “amina”, “amida” e “nitrila”.",
    "Eu consigo contar a cadeia pela ponta certa.",
    "Eu consigo dar nome a uma estrutura simples.",
    "Eu consigo desenhar uma molécula a partir do nome.",
    "Eu consigo dizer o que significa a letra N em um nome, como em N-metiletanamida."
  ],
  perguntaAprendi: "O que você aprendeu sobre os nomes das funções nitrogenadas?",
  stats: () => window.OX_STATS ? window.OX_STATS() : []
});
