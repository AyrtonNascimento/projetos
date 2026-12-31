/* =====================================================================
   GEPTEC · dados da página de apresentação e do formulário
   ---------------------------------------------------------------------
   ESTE É O ÚNICO ARQUIVO QUE VOCÊ PRECISA EDITAR.
   A página (index.html) e o formulário (formulario.html) leem tudo daqui:
   os cards da equipe, as publicações de cada linha e todos os gráficos.

   FOTOS  → coloque a imagem na pasta  fotos/  (quadrada, ~400×400 px, .jpg)
            e escreva o nome em  foto: "fotos/nome-do-arquivo.jpg".
            Sem foto, aparece um círculo com as iniciais.
   LATTES → endereço completo, ex.: "http://lattes.cnpq.br/1234567890123456"
   ORCID  → só o código, ex.: "0000-0002-1825-0097"
   PUBLICAÇÕES → só as produzidas desde a criação do grupo (07/12/2026); use o editar.html.
            Os gráficos de produção por ano se atualizam sozinhos.

   Atenção: o repositório é público. Não coloque e-mail pessoal nem telefone aqui.
   ===================================================================== */

window.GEPTEC = {
  nome: "GEPTEC",
  nomeCompleto: "Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência",
  instituicao: "Instituto Federal de Alagoas (IFAL) · Campus Batalha",
  grandeArea: "Ciências Agrárias",
  criacao: "2026-12-07",   // data de criação do grupo: as publicações contam a partir dela

  objetivo: "Desenvolver estudos, pesquisas e projetos interdisciplinares que integrem educação, ciência, tecnologia e inovação, por meio da Cultura Maker, fabricação digital, jogos educativos, experimentação científica, desenvolvimento de recursos didáticos, embalagens e protótipos, e tecnologias para processamento e aplicação nas áreas de Ciências Agrárias e Ciências Exatas e da Terra, contribuindo para a produção de conhecimentos científicos, tecnológicos e educacionais. As ações consideram as condições do semiárido, com convivência harmônica com a seca, a inclusão produtiva de agricultores familiares, povos e comunidades tradicionais, fortalecendo o desenvolvimento socioeconômico regional e a formação acadêmica e profissional dos estudantes.",

  /* Parcerias institucionais citadas na proposta */
  nucleos: ["NEABI – Núcleo de Estudos Afro-Brasileiros e Indígenas", "NAPNE – Núcleo de Atendimento às Pessoas com Necessidades Específicas"],

  linhas: [
    { n: 1, nome: "Tecnologias Educacionais e Jogos", icone: "🎮",
      desc: "Investiga o desenvolvimento e a aplicação de jogos digitais e analógicos, ambientes virtuais, simuladores, gamificação e recursos tecnológicos nos processos de ensino e aprendizagem, considerando a acessibilidade, a inclusão, a diversidade cultural e a valorização das relações étnico-raciais." },
    { n: 2, nome: "Cultura Maker e Fabricação Digital", icone: "🛠️",
      desc: "Desenvolve pesquisas envolvendo impressão 3D, robótica educacional, programação, Arduino, modelagem tridimensional, prototipagem e fabricação de dispositivos aplicados à educação e às áreas profissionais, com ênfase na acessibilidade, na inclusão e no desenvolvimento de tecnologias socialmente acessíveis." },
    { n: 3, nome: "Experimentação Científica e Tecnológica", icone: "🧪",
      desc: "Investiga metodologias experimentais, práticas laboratoriais, atividades investigativas e desenvolvimento de experimentos relacionados às Ciências da Natureza, Ciências Agrárias, Biotecnologia, Agroindústria e Medicina Veterinária, valorizando a diversidade de saberes, os conhecimentos tradicionais e a participação inclusiva na produção científica." },
    { n: 4, nome: "Recursos Didáticos e Inovação Pedagógica", icone: "📚",
      desc: "Investiga a produção, aplicação e avaliação de materiais didáticos, modelos tridimensionais, kits experimentais, recursos interativos e tecnologias assistivas, considerando a acessibilidade, a educação inclusiva, a equidade, as relações étnico-raciais e a valorização das histórias e culturas afro-brasileiras e indígenas." },
    { n: 5, nome: "Tecnologias Aplicadas às Ciências Agrárias, Agroindustriais e Veterinárias", icone: "🌱",
      desc: "Investiga o desenvolvimento e a aplicação de tecnologias voltadas à produção agropecuária, processamento de alimentos, biotecnologia, saúde e bem-estar animal, automação e inovação nos sistemas produtivos." }
  ],

  /* Equipe (Anexo I). Preencha foto, lattes, orcid e as linhas de cada pessoa (ex.: linhas: [1, 4]). */
  membros: [
    { nome: "Ayrton Matheus da Silva Nascimento", papel: "Líder", titulacao: "Doutorado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "0000-0001-7856-1631", linhas: [1, 3, 4] },
    { nome: "Elâne Rafaella Cordeiro Nunes Serafim", papel: "Vice-líder", titulacao: "Doutorado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "0000-0002-9558-8999", linhas: [4, 5] },
    { nome: "Luana Cypriano de Souza", papel: "Pesquisadora", titulacao: "Mestrado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "0000-0001-5742-6254", linhas: [3, 5] },
    { nome: "João Gabriel Gama Vila Nova", papel: "Pesquisador", titulacao: "Mestrado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "0000-0002-6920-2650", linhas: [1, 2] },
    { nome: "Elias Silva Gallina", papel: "Pesquisador", titulacao: "Mestrado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "0000-0002-9219-8426", linhas: [3, 5] },
    { nome: "Magno Luiz de Abreu", papel: "Pesquisador", titulacao: "Doutorado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "", linhas: [5] },
    { nome: "Gabriela Rejane da Silva Medeiros", papel: "Pesquisadora", titulacao: "Mestrado", instituicao: "SEDUC-PE / UFRPE", foto: "", lattes: "", orcid: "", linhas: [1, 4] },
    { nome: "Cleiton Marcio Pinto Braga", papel: "Pesquisador", titulacao: "Doutorado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "", linhas: [5] },
    { nome: "Cicera Ramos da Silva", papel: "Pesquisadora", titulacao: "Especialização", instituicao: "SEDUC-PE", foto: "", lattes: "", orcid: "", linhas: [] },
    { nome: "Beatriz Soares da Conceição Oliveira", papel: "Pesquisadora", titulacao: "Mestrado", instituicao: "IFAL – Campus Batalha", foto: "", lattes: "", orcid: "", linhas: [] }
  ],

  /* Indicadores do Anexo I: produção dos 3 integrantes efetivos nos últimos 3 anos. */
  indicadores: {
    periodo: "últimos 3 anos (3 integrantes efetivos do IFAL)",
    itens: [
      ["Corpo editorial", 48],
      ["Trabalhos em anais de eventos", 42],
      ["Outros trabalhos técnicos", 35],
      ["Participação em bancas", 27],
      ["Artigos em periódicos (ISSN)", 21],
      ["Livros e capítulos", 21],
      ["Orientações concluídas", 12],
      ["Produção cultural", 5],
      ["Traduções", 0],
      ["Propriedade intelectual", 0]
    ]
  },

  /* Tipos aceitos em "tipo" (use exatamente um destes nomes) */
  tipos: ["Artigo", "Livro ou capítulo", "Trabalho em anais", "Trabalho técnico", "Software ou jogo", "Material didático", "Dissertação ou tese", "Orientação", "Produção cultural", "Outro"],

  /* -------------------------------------------------------------------
     PUBLICAÇÕES / PRODUÇÕES DO GEPTEC
     Só contam as produções a partir da criação do grupo (veja "criacao" lá em cima).
     O jeito mais fácil de cadastrar é pelo editor: geptec/editar.html
     Modelo, se quiser editar aqui:

     { data: "2026-12-20", tipo: "Artigo", linhas: [1, 4],
       titulo: "Título do trabalho",
       autores: "NASCIMENTO, A. M. S.; SERAFIM, E. R. C. N.",
       veiculo: "Nome da revista, evento ou editora",
       link: "https://doi.org/..." },

     "linhas" pode ter mais de uma linha. "link" pode ficar vazio ("").
     ------------------------------------------------------------------- */
  publicacoes: [
  ],

  /* -------------------------------------------------------------------
     EVENTOS CIENTÍFICOS e NOTÍCIAS: cadastre pelo editor (editar.html → abas Eventos e Notícias).
     ------------------------------------------------------------------- */
  tiposEvento: ["Congresso", "Simpósio", "Seminário", "Encontro", "Jornada", "Semana acadêmica", "Feira de ciências", "Workshop", "Oficina", "Minicurso", "Palestra", "Mesa-redonda", "Webinário", "Outro"],
  papeisEvento: ["Organização", "Apresentação de trabalho", "Palestra ou mesa", "Minicurso ministrado", "Participação", "Avaliação de trabalhos", "Divulgação"],
  eventos: [],
  categoriasNoticia: ["Reunião do grupo", "Participação em evento", "Banca", "Apresentação de trabalho", "Publicação", "Premiação", "Projeto aprovado", "Oficina ou minicurso", "Visita técnica", "Parceria", "Extensão", "Outro"],
  noticias: [],

  /* -------------------------------------------------------------------
     BOTÕES DA PÁGINA: cada um pode ficar "on" (ativo), "off" (aparece cinza e não clica) ou "oculto".
     O estado é escolhido no editor (editar.html → aba Botões). Aqui fica só o catálogo.
     [chave, rótulo, grupo]
     ------------------------------------------------------------------- */
  botoesCatalogo: [
    ["menu-sobre", "Sobre", "Menu do topo"], ["menu-linhas", "Linhas", "Menu do topo"], ["menu-equipe", "Equipe", "Menu do topo"],
    ["menu-producao", "Produção", "Menu do topo"], ["menu-publicacoes", "Publicações", "Menu do topo"], ["menu-recomenda", "Recomenda", "Menu do topo"], ["menu-eventos", "Eventos", "Menu do topo"],
    ["menu-noticias", "Notícias", "Menu do topo"], ["menu-jogos", "Jogos Digitais (menu)", "Menu do topo"], ["menu-validacao", "Validação de Produtos Educacionais", "Menu do topo"], ["menu-acessos", "Acessos", "Menu do topo"],
    ["menu-contato", "Contato", "Menu do topo"], ["menu-participar", "Participar →", "Menu do topo"],
    ["hero-participar", "Escolher minha linha de pesquisa →", "Topo da página"], ["hero-linhas", "Conhecer as linhas", "Topo da página"],
    ["compartilhar", "Compartilhar o GEPTEC (redes sociais)", "Topo da página"],
    ["linha-verpubs", "Ver publicações (cartões das linhas)", "Linhas de Pesquisa"], ["portal-publicacoes", "Abrir o portal GEPTEC Publicações", "Publicações"], ["linha-participar", "Participar desta linha", "Linhas de Pesquisa"],
    ["graf-tabela", "Tabela / Gráfico", "Gráficos"], ["graf-salvar", "Salvar imagem", "Gráficos"],
    ["evento-site", "Site do evento", "Eventos"], ["evento-inscricao", "Inscrição", "Eventos"], ["evento-agenda", "Adicionar à agenda", "Eventos"],
    ["noticia-ler", "Ler notícia completa", "Notícias"], ["noticia-link", "Saiba mais (link externo)", "Notícias"],
    ["jogar-roleta", "Jogar – EletroGiro", "Jogos"], ["jogar-labquim", "Jogar – LABQUIM", "Jogos"], ["jogar-auraorganica", "Jogar – Aura Orgânica", "Jogos"],
    ["jogar-geomol", "Jogar – GeoMol Quest", "Jogos"], ["jogar-dadospauling", "Jogar – Dados Pauling", "Jogos"], ["jogar-domino", "Jogar – Dominó Inorgânico", "Jogos"], ["jogar-hidrocarbonetos", "Jogar – Roletas dos Hidrocarbonetos", "Jogos"], ["jogar-nitrogenadas_roletas", "Jogar – RoletasLab 3D", "Jogos"], ["jogar-dados_oxigenadas", "Jogar – OxigenoDados 3D", "Jogos"], ["jogar-dados_nitrogenadas", "Jogar – NitrogenoDados 3D", "Jogos"], ["jogar-placas_oxigenadas", "Jogar – PlacasLab 3D", "Jogos"], ["jogar-roletas_nox", "Jogar – Roletas do NOX", "Jogos"], ["jogar-roletas_pauling", "Jogar – Roletas Pauling Digital", "Jogos"], ["jogar-dominox", "Jogar – DOMINOX Digital", "Jogos"], ["jogar-baralho_nox", "Jogar – Baralho do NOX Digital", "Jogos"], ["jogar-oxicartas", "Jogar – OxiCartas", "Jogos"], ["jogar-oxinomes", "Jogar – OxiNomes", "Jogos"], ["jogar-azonomes", "Jogar – AzoNomes", "Jogos"], ["jogar-azocartas", "Jogar – AzoCartas", "Jogos"], ["jogar-ludo_ligacoes", "Jogar – Ludo das Ligações Químicas", "Jogos"], ["jogar-radiolab", "Jogar – RadioLab 3D", "Jogos"], ["jogar-farm", "Jogar – Farm Atômico", "Jogos"],
    ["jogar-nucleo", "Jogar – NÚCLEO LAB", "Jogos"], ["jogar-organica", "Jogar – OrganiLab 3D", "Jogos"], ["jogar-separalab", "Jogar – SeparaLab 360°", "Jogos"], ["compartilhar-jogo", "Compartilhar cada jogo", "Jogos"],
    ["citar-copiar", "Copiar citação", "Final da página"], ["chamada-formulario", "Ir para o formulário →", "Final da página"],
    ["rodape-contato", "Contato (rodapé)", "Final da página"], ["rodape-admin", "Área do administrador (rodapé)", "Final da página"]
  ],
  botoes: {}
};
