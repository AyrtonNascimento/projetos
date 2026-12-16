/* LABQUIM · acervo de materiais (compartilhado por index.html, ra.html e cartoes.html)
   Para incluir um material: acrescente um objeto no fim de ACERVO e um construtor em js/modelos3d.js. */
const CATS = {
  "Vidrarias":             { cor:"#0E9F8E", claro:"#D8F3EF" },
  "Equipamentos":          { cor:"#6C5CE7", claro:"#E8E5FF" },
  "Filtração e Separação": { cor:"#2F9BF0", claro:"#DCEFFE" },
  "Aquecimento":           { cor:"#FF6B4A", claro:"#FFE3DC" },
  "Suporte e Fixação":     { cor:"#8D6E63", claro:"#F0E6E0" },
  "Porcelana":             { cor:"#C9A227", claro:"#FFF3CF" },
  "EPIs":                  { cor:"#F2559A", claro:"#FDE1EE" },
  "Outros Materiais":      { cor:"#64748B", claro:"#E7EBF0" }
};

// aquece: "Sim" | "Não" | "Fonte de calor" | "Não se aplica"
// precisao: "—" | "Baixa" | "Média" | "Alta" | "Muito alta"
const ACERVO = [
  { id:"almofariz", nome:"Almofariz com pistilo", categoria:"Porcelana", imagem:"almofariz.jpg", img2d:"almofariz.2d.jpg", video:"almofariz.mp4",
    resumo:"Tritura e pulveriza sólidos.",
    descricao:"Recipiente de paredes grossas (o almofariz) usado com um bastão de ponta arredondada (o pistilo). O interior é áspero, sem esmalte, para aumentar o atrito.",
    funcao:"Triturar, pulverizar e misturar sólidos, aumentando a superfície de contato.",
    caracteristicas:["Porcelana grossa e resistente","Interior áspero para aumentar o atrito","Também existe em vidro, ágata e metal"],
    cuidados:["Não é feito para ir ao aquecimento","Triturar com movimentos circulares, sem golpes fortes","Limpar bem para não contaminar a próxima amostra"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"Quanto menor a partícula, maior a superfície de contato. Por isso um comprimido triturado se dissolve mais rápido!" },

  { id:"argola", nome:"Argola metálica", categoria:"Suporte e Fixação", imagem:"argola.jpg", img2d:"argola.2D.jpg", video:"argola.mp4",
    resumo:"Anel que se prende ao suporte universal.",
    descricao:"Anel de ferro com haste e parafuso de fixação, encaixado na haste do suporte universal.",
    funcao:"Sustentar funis (de vidro ou de separação) e a tela de aquecimento.",
    caracteristicas:["Ferro ou aço, com parafuso de aperto","Altura ajustável ao longo da haste"],
    cuidados:["Conferir o aperto antes de apoiar vidrarias","Se usada sobre a chama, fica quente: manusear com cuidado"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Argola + tela de aquecimento + bico de Bunsen substituem o tripé para aquecer um béquer." },

  { id:"balanca", nome:"Balança analítica", categoria:"Equipamentos", imagem:"balancaanalitica.jpg", img2d:"balancaanalitica.2D.jpg", video:"balancaanalitica.mp4",
    resumo:"Pesagens com altíssima precisão.",
    descricao:"Balança eletrônica muito sensível, protegida por uma cabine de vidro com portas corrediças.",
    funcao:"Determinar massas com precisão de até 0,0001 g (um décimo de miligrama).",
    caracteristicas:["Leitura de 0,0001 g","Cabine de vidro bloqueia correntes de ar","Função tara: desconta a massa do recipiente"],
    cuidados:["Nunca pesar direto no prato: usar vidro de relógio ou papel","Fechar as portas antes de ler o valor","Não pesar objetos quentes: o ar quente sobe e altera a leitura"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"Muito alta",
    curiosidade:"Até a sua respiração perto da balança pode mudar a última casa decimal!" },

  { id:"balao-destilacao", nome:"Balão de destilação", categoria:"Vidrarias", imagem:"balaodedestilacao.jpg", img2d:"balaodedestilacao.2D.jpg", video:"balaodedestilacao.mp4",
    resumo:"Balão com saída lateral para os vapores.",
    descricao:"Balão de fundo redondo com um tubo lateral no gargalo, por onde os vapores seguem para o condensador.",
    funcao:"Aquecer a mistura líquida na destilação e conduzir o vapor até o condensador.",
    caracteristicas:["Vidro borossilicato, resistente ao calor","Saída lateral ligada ao condensador","Fundo redondo distribui o calor por igual"],
    cuidados:["Aquecer com manta ou sobre tela, nunca na chama direta","Encher no máximo até 2/3 do volume","Usar pedras de ebulição para evitar fervura violenta"],
    aquece:"Sim", graduacao:"Não", precisao:"—",
    curiosidade:"A destilação separa líquidos com temperaturas de ebulição diferentes. É assim que se obtém a água destilada." },

  { id:"balao-fundo-chato", nome:"Balão de fundo chato", categoria:"Vidrarias", imagem:"balaodefundo chato.jpg", video:"balaodefundo chato.mp4",
    resumo:"Balão que fica em pé sozinho.",
    descricao:"Balão de vidro com corpo arredondado e base plana, que permite apoiá-lo direto na bancada.",
    funcao:"Aquecer líquidos, preparar e armazenar soluções.",
    caracteristicas:["Base plana: fica em pé sem apoio","Vidro borossilicato","Gargalo estreito reduz perdas por evaporação"],
    cuidados:["Aquecer sobre tela de aquecimento, nunca na chama direta","Evitar choque térmico: não apoiar quente em superfície fria ou molhada"],
    aquece:"Sim", graduacao:"Não", precisao:"—",
    curiosidade:"A base plana é prática, mas resiste menos à pressão do que o fundo redondo." },

  { id:"balao-fundo-redondo", nome:"Balão de fundo redondo", categoria:"Vidrarias", imagem:"balaodefundoredondo.jpg",
    resumo:"Esférico, para aquecimento uniforme.",
    descricao:"Balão esférico de vidro que precisa de apoio (manta, anel de cortiça ou garra) para ficar em pé.",
    funcao:"Aquecer líquidos de forma uniforme em reações, refluxos e destilações.",
    caracteristicas:["Formato esférico distribui calor e pressão por igual","Combina com a manta aquecedora"],
    cuidados:["Aquecer de preferência com manta aquecedora","Sempre fixar com garra ou apoiar em suporte de cortiça"],
    aquece:"Sim", graduacao:"Não", precisao:"—",
    curiosidade:"A esfera é a forma que melhor resiste a diferenças de pressão. Por isso é usada até em destilações a vácuo." },

  { id:"balao-volumetrico", nome:"Balão volumétrico", categoria:"Vidrarias", imagem:"balaovolumetrico.jpg",
    resumo:"Um traço, um volume exato.",
    descricao:"Balão de fundo chato e gargalo longo com um único traço de aferição, calibrado para um volume exato (ex.: 100,00 mL a 20 °C).",
    funcao:"Preparar soluções de concentração exata e fazer diluições precisas.",
    caracteristicas:["Um único traço de aferição no gargalo","Calibrado a 20 °C","Acompanha tampa para homogeneizar"],
    cuidados:["Nunca aquecer: o vidro dilata e perde a calibração","Completar até a base do menisco tocar o traço","Tampar e inverter várias vezes para homogeneizar"],
    aquece:"Não", graduacao:"Traço único", precisao:"Muito alta",
    curiosidade:"Ele mede um só volume, mas mede muito bem! Por isso não tem escala." },

  { id:"bastao", nome:"Bastão de vidro", categoria:"Outros Materiais", imagem:"bastaodevidro.jpg",
    resumo:"Agita misturas e guia líquidos.",
    descricao:"Haste maciça de vidro, sem cavidade interna.",
    funcao:"Agitar e homogeneizar misturas e guiar o líquido durante transferências e filtrações.",
    caracteristicas:["Vidro maciço","Não reage com a maioria das substâncias"],
    cuidados:["Não usar como alavanca nem para triturar","Agitar sem bater com força nas paredes do recipiente"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Na filtração, o bastão guia o líquido para ele não escorrer pela parte de fora do béquer." },

  { id:"bequer", nome:"Béquer", categoria:"Vidrarias", imagem:"bequer.jpg",
    resumo:"O copo multiuso do laboratório.",
    descricao:"Recipiente cilíndrico de vidro, com bico vertedor e escala apenas aproximada de volume.",
    funcao:"Dissolver substâncias, preparar misturas, aquecer líquidos e transferir soluções.",
    caracteristicas:["Bico vertedor","Escala só aproximada","Vidro borossilicato, resistente ao calor"],
    cuidados:["Aquecer sobre tela de aquecimento, não direto na chama","Não usar para medir volumes com precisão: a escala é só uma estimativa"],
    aquece:"Sim", graduacao:"Sim (aproximada)", precisao:"Baixa",
    curiosidade:"O nome vem do alemão Becher, que quer dizer caneca." },

  { id:"bico-bunsen", nome:"Bico de Bunsen", categoria:"Aquecimento", imagem:"bicodebusen.jpg",
    resumo:"Queimador a gás, a chama do laboratório.",
    descricao:"Queimador ligado a uma fonte de gás, com um anel que regula a entrada de ar.",
    funcao:"Fornecer calor para aquecer materiais, esterilizar e fazer testes de chama.",
    caracteristicas:["Anel regulador de ar","Chama azul (completa) é mais quente que a amarela"],
    cuidados:["Verificar mangueiras e vazamentos antes de acender","Acender o fósforo antes de abrir o gás","Prender os cabelos e afastar materiais inflamáveis"],
    aquece:"Fonte de calor", graduacao:"Não", precisao:"—",
    curiosidade:"Chama azul = combustão completa, bem mais quente. Chama amarela = combustão incompleta: mais fria e solta fuligem." },

  { id:"bureta", nome:"Bureta graduada", categoria:"Vidrarias", imagem:"buretagraduada.jpg",
    resumo:"Tubo graduado com torneira, rei da titulação.",
    descricao:"Tubo longo de vidro, graduado em décimos de mL, com torneira na ponta para controlar o escoamento.",
    funcao:"Escoar volumes variáveis com alta precisão, principalmente em titulações.",
    caracteristicas:["Graduação de 0,1 mL","Torneira de vidro ou teflon"],
    cuidados:["Nunca aquecer","Lavar (ambientar) com a própria solução antes de encher","Retirar bolhas de ar da ponta","Ler na altura dos olhos, pela base do menisco"],
    aquece:"Não", graduacao:"Sim", precisao:"Muito alta",
    curiosidade:"Na titulação, uma única gota pode mudar a cor do indicador. Por isso a bureta precisa ser tão precisa." },

  { id:"cadinho", nome:"Cadinho", categoria:"Porcelana", imagem:"cadinho.jpg",
    resumo:"Aguenta temperaturas altíssimas.",
    descricao:"Recipiente de porcelana em forma de copo, resistente a temperaturas acima de 1000 °C.",
    funcao:"Calcinar e fundir sólidos, como na determinação de cinzas de uma amostra.",
    caracteristicas:["Porcelana refratária","Vai direto à chama, apoiado no triângulo de porcelana"],
    cuidados:["Pode ir à chama forte, mas deve ser aquecido aos poucos","Manusear quente só com pinça metálica","Esfriar no dessecador antes de pesar"],
    aquece:"Sim", graduacao:"Não", precisao:"—",
    curiosidade:"Também existem cadinhos de platina, grafite e níquel para temperaturas ainda maiores." },

  { id:"capsula", nome:"Cápsula de porcelana", categoria:"Porcelana", imagem:"capsuladeporcelana.jpg",
    resumo:"Recipiente raso para evaporar líquidos.",
    descricao:"Recipiente raso e arredondado, com bico, que expõe uma grande superfície do líquido.",
    funcao:"Evaporar o líquido de uma solução para recuperar o sólido dissolvido.",
    caracteristicas:["Grande superfície exposta acelera a evaporação","Bico para verter"],
    cuidados:["Pode ser aquecida, mas aos poucos, para não trincar","Usar pinça para manusear quente"],
    aquece:"Sim", graduacao:"Não", precisao:"—",
    curiosidade:"As salinas funcionam como uma cápsula de porcelana gigante: o sol evapora a água e sobra o sal." },

  { id:"centrifuga", nome:"Centrífuga", categoria:"Equipamentos", imagem:"centrifuga.jpg",
    resumo:"Separa misturas girando muito rápido.",
    descricao:"Aparelho com um rotor que gira tubos em alta velocidade.",
    funcao:"Acelerar a separação de sólidos em suspensão ou de líquidos com densidades diferentes.",
    caracteristicas:["Milhares de rotações por minuto (rpm)","Tampa de segurança com trava"],
    cuidados:["Balancear: tubos de massas iguais em posições opostas","Não abrir a tampa antes do rotor parar"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Em minutos, a centrífuga faz o que a decantação levaria horas para fazer." },

  { id:"conta-gotas", nome:"Conta-gotas", categoria:"Outros Materiais", imagem:"contagotas.jpg",
    resumo:"Adiciona reagentes gota a gota.",
    descricao:"Tubo de vidro de ponta fina com um bulbo de borracha.",
    funcao:"Transferir pequenos volumes e adicionar reagentes gota a gota.",
    caracteristicas:["Bulbo de borracha flexível","Uma gota tem cerca de 0,05 mL"],
    cuidados:["Não deixar o líquido entrar no bulbo","Usar um conta-gotas para cada reagente"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Cerca de 20 gotas formam 1 mL, mas isso muda com o líquido e com a ponta usada." },

  { id:"dessecador", nome:"Dessecador", categoria:"Filtração e Separação", imagem:"dessecador.jpg",
    resumo:"Guarda amostras longe da umidade.",
    descricao:"Recipiente de vidro grosso com tampa vedada e um agente secante (como sílica-gel) no fundo.",
    funcao:"Esfriar e guardar substâncias sem que elas absorvam a umidade do ar.",
    caracteristicas:["Tampa com vedação","Placa perfurada separa a amostra do secante"],
    cuidados:["Abrir deslizando a tampa para o lado, nunca puxando para cima","Trocar o secante quando ele mudar de cor"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Alguns tipos de sílica-gel mudam de cor quando ficam saturados de água." },

  { id:"erlenmeyer", nome:"Erlenmeyer", categoria:"Vidrarias", imagem:"erlenmeyer.jpg",
    resumo:"Frasco cônico que não deixa respingar.",
    descricao:"Frasco cônico de vidro, com gargalo estreito e graduação aproximada.",
    funcao:"Agitar soluções sem respingar, aquecer líquidos e realizar titulações.",
    caracteristicas:["Formato cônico evita respingos ao agitar","Escala aproximada"],
    cuidados:["Pode ser aquecido sobre tela de aquecimento","Não usar para medir volumes exatos"],
    aquece:"Sim", graduacao:"Sim (aproximada)", precisao:"Baixa",
    curiosidade:"Foi criado pelo químico alemão Emil Erlenmeyer, no século XIX." },

  { id:"espatula", nome:"Espátula de inox", categoria:"Outros Materiais", imagem:"espatuladeinox.jpg",
    resumo:"Pega e transfere sólidos.",
    descricao:"Haste de aço inox com pontas achatadas (lâmina ou colher).",
    funcao:"Retirar e transferir pequenas quantidades de sólidos.",
    caracteristicas:["Aço inox, resistente à corrosão"],
    cuidados:["Limpar e secar entre um reagente e outro","Nunca devolver sobras de reagente ao frasco original"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Devolver reagente ao frasco é um dos jeitos mais comuns de contaminar o estoque do laboratório." },

  { id:"estante", nome:"Estante para tubos de ensaio", categoria:"Suporte e Fixação", imagem:"estante.jpeg",
    resumo:"Organiza os tubos de ensaio.",
    descricao:"Suporte com furos, de madeira, plástico ou metal.",
    funcao:"Manter tubos de ensaio em pé e organizados.",
    caracteristicas:["Várias posições","Facilita comparar várias reações lado a lado"],
    cuidados:["Não colocar tubos muito quentes em estantes de plástico","Manter limpa e seca"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Organizar os tubos em ordem é a forma mais simples de não trocar amostras." },

  { id:"estufa", nome:"Estufa de secagem", categoria:"Equipamentos", imagem:"estufa.jpg",
    resumo:"Seca materiais com ar quente.",
    descricao:"Câmara com aquecimento elétrico e controle de temperatura.",
    funcao:"Secar vidrarias e amostras e esterilizar materiais.",
    caracteristicas:["Termostato para controlar a temperatura","Circulação de ar quente"],
    cuidados:["Não secar vidrarias volumétricas: o calor altera a calibração","Não colocar materiais inflamáveis","Retirar os materiais com luvas térmicas"],
    aquece:"Fonte de calor", graduacao:"Não", precisao:"—",
    curiosidade:"Secar até massa constante quer dizer pesar, secar de novo e repetir até o valor parar de mudar." },

  { id:"funil-bromo", nome:"Funil de separação (de bromo)", categoria:"Filtração e Separação", imagem:"funildebromo.jpg",
    resumo:"Separa líquidos que não se misturam.",
    descricao:"Funil de vidro em forma de pera, com torneira embaixo e tampa em cima.",
    funcao:"Separar líquidos imiscíveis, como água e óleo, e fazer extrações.",
    caracteristicas:["Torneira para escoar a fase de baixo","Tampa esmerilhada"],
    cuidados:["Não é para aquecimento","Ao agitar, abrir a torneira de vez em quando para aliviar a pressão","Tirar a tampa antes de escoar"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"O líquido mais denso fica embaixo e sai primeiro pela torneira." },

  { id:"funil-buchner", nome:"Funil de Büchner", categoria:"Filtração e Separação", imagem:"funildebuchner.jpg",
    resumo:"Funil da filtração a vácuo.",
    descricao:"Funil de porcelana com uma placa plana cheia de furos.",
    funcao:"Fazer filtração a vácuo, acoplado ao kitassato.",
    caracteristicas:["Porcelana","Placa perfurada onde se apoia o papel de filtro"],
    cuidados:["Não é para aquecimento","Cobrir todos os furos com papel de filtro do tamanho certo","Umedecer o papel antes de ligar o vácuo"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"Com o vácuo, a pressão do ar empurra o líquido pelo filtro e a filtração fica muito mais rápida." },

  { id:"condensador", nome:"Condensador", categoria:"Filtração e Separação", imagem:"funildecondensadr.jpg",
    resumo:"Transforma vapor em líquido.",
    descricao:"Tubo de vidro com parede dupla: por dentro passa o vapor, por fora circula água fria.",
    funcao:"Resfriar e condensar vapores na destilação e no refluxo.",
    caracteristicas:["Parede dupla com entrada e saída de água","Existem modelos reto, de bolas e serpentina"],
    cuidados:["Não vai à chama: ele resfria, não aquece","A água entra por baixo e sai por cima","Ligar a água antes de começar o aquecimento"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"A água entra por baixo para encher todo o condensador e resfriar melhor." },

  { id:"funil-vidro", nome:"Funil de vidro", categoria:"Filtração e Separação", imagem:"funildevidro.jpg",
    resumo:"Transfere líquidos e faz filtração simples.",
    descricao:"Funil cônico de vidro, com haste.",
    funcao:"Transferir líquidos para frascos de boca estreita e fazer filtração simples com papel de filtro.",
    caracteristicas:["Vidro borossilicato","Haste longa"],
    cuidados:["Não é para aquecimento","A haste deve encostar na parede interna do frasco que recebe o líquido","Não encher acima da borda do papel de filtro"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"Na filtração simples, quem faz o trabalho é a gravidade. Por isso ela é mais lenta que a filtração a vácuo." },

  { id:"garra", nome:"Garra metálica", categoria:"Suporte e Fixação", imagem:"garra.jpg",
    resumo:"Prende vidrarias ao suporte.",
    descricao:"Pinça de metal com mordentes, às vezes revestidos de cortiça ou borracha, e parafuso de ajuste.",
    funcao:"Prender buretas, balões e condensadores ao suporte universal.",
    caracteristicas:["Ajuste por rosca","Mordentes revestidos protegem o vidro"],
    cuidados:["Apertar só o suficiente: pressão demais quebra o vidro"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Uma boa montagem tem garras alinhadas, sem forçar o vidro." },

  { id:"kitassato", nome:"Kitassato", categoria:"Vidrarias", imagem:"kitassato.jpg",
    resumo:"Erlenmeyer reforçado com saída lateral.",
    descricao:"Frasco cônico de paredes grossas com uma saída lateral (tubuladura).",
    funcao:"Receber o líquido filtrado na filtração a vácuo, junto com o funil de Büchner.",
    caracteristicas:["Paredes grossas aguentam a diferença de pressão","Saída lateral para a mangueira de vácuo"],
    cuidados:["Nunca aquecer: paredes grossas trincam com o calor","Verificar se há rachaduras antes de usar o vácuo"],
    aquece:"Não", graduacao:"Sim (aproximada)", precisao:"Baixa",
    curiosidade:"O nome homenageia o bacteriologista japonês Kitasato Shibasaburō." },

  { id:"luvas", nome:"Luvas de proteção", categoria:"EPIs", imagem:"luvas.jpg",
    resumo:"Protegem as mãos.",
    descricao:"Luvas descartáveis de nitrila, látex ou vinil.",
    funcao:"Proteger as mãos do contato com substâncias químicas e biológicas.",
    caracteristicas:["Impermeáveis","Nitrila resiste melhor a muitos solventes"],
    cuidados:["Tirar antes de tocar em maçanetas, celular ou no rosto","Descartar se furarem ou se contaminarem","Luvas descartáveis NÃO protegem do calor"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Luva contaminada que encosta no celular leva o reagente junto. Tire antes!" },

  { id:"manta", nome:"Manta aquecedora", categoria:"Aquecimento", imagem:"mantaaquecedora.jpg",
    resumo:"Aquece balões sem chama.",
    descricao:"Aquecedor elétrico em forma de cuba, que envolve o balão de fundo redondo.",
    funcao:"Aquecer balões de forma uniforme e sem chama.",
    caracteristicas:["Controle de potência","Formato encaixa no balão"],
    cuidados:["Usar balão do tamanho da manta","Não derramar líquidos sobre ela"],
    aquece:"Fonte de calor", graduacao:"Não", precisao:"—",
    curiosidade:"Por não ter chama, é a opção mais segura para aquecer líquidos inflamáveis." },

  { id:"mascara", nome:"Máscara de proteção", categoria:"EPIs", imagem:"mascara.jpg",
    resumo:"Protege as vias respiratórias.",
    descricao:"Proteção para nariz e boca. Há máscaras simples (como a cirúrgica da foto), respiradores PFF2 e respiradores com filtros químicos.",
    funcao:"Proteger as vias respiratórias de poeiras, vapores e gases.",
    caracteristicas:["Ajuste no rosto","Filtros específicos para cada tipo de contaminante"],
    cuidados:["Máscara cirúrgica, como a da foto, NÃO protege de vapores químicos: para isso use respirador com filtro adequado","Ajustar bem ao rosto","Trocar o filtro conforme o tipo e o tempo de uso","Não substitui a capela de exaustão"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Para vapores tóxicos, o primeiro recurso é a capela de exaustão. A máscara é uma barreira extra." },

  { id:"oculos", nome:"Óculos de proteção", categoria:"EPIs", imagem:"oculos.jpg",
    resumo:"Protegem os olhos.",
    descricao:"Óculos de policarbonato com proteção lateral.",
    funcao:"Proteger os olhos de respingos, estilhaços e vapores.",
    caracteristicas:["Lentes resistentes a impacto","Proteção lateral"],
    cuidados:["Usar SEMPRE no laboratório, mesmo se estiver só observando","Óculos de grau não substituem os de proteção"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Respingos nos olhos estão entre os acidentes mais comuns no laboratório, e entre os mais fáceis de evitar." },

  { id:"papel-filtro", nome:"Papel de filtro", categoria:"Filtração e Separação", imagem:"papeldefiltro.jpg",
    resumo:"Segura o sólido, deixa passar o líquido.",
    descricao:"Papel poroso de celulose, vendido em discos.",
    funcao:"Reter partículas sólidas e deixar o líquido passar na filtração.",
    caracteristicas:["Porosidades diferentes (filtração rápida ou lenta)","Dobrado em cone ou pregueado"],
    cuidados:["Dobrar do tamanho do funil","Umedecer com o solvente para grudar no funil"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"O filtro de café funciona igualzinho: o pó fica retido e o café passa." },

  { id:"pera", nome:"Pera de sucção", categoria:"Outros Materiais", imagem:"pera.jpg",
    resumo:"Aspira líquidos na pipeta com segurança.",
    descricao:"Bulbo de borracha com três válvulas (A: ar, S: sucção, E: esvaziar), encaixado na pipeta.",
    funcao:"Aspirar líquidos em pipetas sem usar a boca.",
    caracteristicas:["Três válvulas de controle","Borracha resistente"],
    cuidados:["NUNCA pipetar com a boca","Não deixar o líquido entrar na pera"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Pipetar com a boca já foi comum. Hoje é proibido em qualquer laboratório." },

  { id:"pipetador", nome:"Pipetador manual", categoria:"Outros Materiais", imagem:"pipetador.jpg",
    resumo:"Controla a subida e descida do líquido na pipeta.",
    descricao:"Dispositivo que se encaixa no topo da pipeta e é controlado por roda ou botões.",
    funcao:"Aspirar e liberar líquidos na pipeta com controle fino.",
    caracteristicas:["Controle fino do volume","Substitui a pera em muitos laboratórios"],
    cuidados:["Encaixar firme na pipeta, sem forçar o vidro","Não deixar líquido entrar no aparelho"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Pera ou pipetador: o objetivo é o mesmo, manter o reagente longe da sua boca." },

  { id:"pinca-madeira", nome:"Pinça de madeira", categoria:"Suporte e Fixação", imagem:"pincademadeira.jpg",
    resumo:"Segura tubos de ensaio no aquecimento.",
    descricao:"Pinça de madeira com mola, parecida com um pregador de roupas grande.",
    funcao:"Segurar tubos de ensaio durante aquecimentos rápidos na chama.",
    caracteristicas:["Madeira conduz pouco calor","Mola mantém o tubo preso"],
    cuidados:["Prender o tubo perto da boca","Apontar a boca do tubo para longe das pessoas","Não usar em temperaturas muito altas: a madeira queima"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"A madeira é usada justamente por conduzir pouco calor: sua mão fica protegida." },

  { id:"pinca-metalica", nome:"Pinça metálica", categoria:"Suporte e Fixação", imagem:"pincametalica.jpg",
    resumo:"Pega objetos pequenos ou quentes sem usar os dedos.",
    descricao:"Pinça de aço. A da foto tem ponta fina, para objetos pequenos; o modelo longo e forte (tenaz ou pinça de cadinho) é o usado para cadinhos quentes.",
    funcao:"Pegar e transferir objetos pequenos ou quentes; na versão tenaz, retirar cadinhos e cápsulas do fogo.",
    caracteristicas:["Metal resistente a altas temperaturas","Versão de ponta fina (precisão) e versão tenaz (cabo longo, para calor forte)"],
    cuidados:["Segurar firme para não derrubar o material quente","Lembrar que a ponta também fica quente"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Para o cadinho saindo do fogo, pinça metálica. A de madeira pegaria fogo!" },

  { id:"pipeta-pasteur", nome:"Pipeta de Pasteur", categoria:"Vidrarias", imagem:"pipetadepasteur.jpg",
    resumo:"Transfere pequenos volumes, sem medir.",
    descricao:"Tubo fino, de vidro ou plástico, com ponta afilada, usado com um bulbo.",
    funcao:"Transferir pequenas quantidades de líquido, sem precisão de volume.",
    caracteristicas:["Ponta longa e fina","Muitas são descartáveis"],
    cuidados:["Não é para aquecimento","Cuidado: a ponta de vidro quebra fácil"],
    aquece:"Não", graduacao:"Não", precisao:"Baixa",
    curiosidade:"Leva o nome de Louis Pasteur, o cientista da pasteurização." },

  { id:"pipeta-graduada", nome:"Pipeta graduada", categoria:"Vidrarias", imagem:"pipetagraduada.jpg",
    resumo:"Mede volumes variáveis com boa precisão.",
    descricao:"Tubo de vidro com escala ao longo de todo o corpo.",
    funcao:"Medir e transferir volumes variáveis de líquido com boa precisão.",
    caracteristicas:["Escala ao longo do corpo","Permite medir vários volumes diferentes"],
    cuidados:["Nunca aquecer","Usar pera ou pipetador, nunca a boca","Ler na altura dos olhos, pela base do menisco"],
    aquece:"Não", graduacao:"Sim", precisao:"Alta",
    curiosidade:"Ela é versátil (mede vários volumes), mas perde um pouco para a volumétrica em exatidão." },

  { id:"pipeta-volumetrica", nome:"Pipeta volumétrica", categoria:"Vidrarias", imagem:"pipetavolumetrica.jpg",
    resumo:"Um volume fixo, com máxima precisão.",
    descricao:"Tubo de vidro com um bulbo no meio e um único traço de aferição.",
    funcao:"Transferir um volume fixo (ex.: 10,00 mL) com altíssima precisão.",
    caracteristicas:["Um único traço de aferição","Bulbo central"],
    cuidados:["Nunca aquecer","Usar pera ou pipetador","Não soprar a gota que sobra na ponta: ela já foi considerada na calibração"],
    aquece:"Não", graduacao:"Traço único", precisao:"Muito alta",
    curiosidade:"Ela é a parceira ideal do balão volumétrico nas diluições exatas." },

  { id:"pisseta", nome:"Pisseta", categoria:"Outros Materiais", imagem:"pisseta.jpg",
    resumo:"Frasco de jato para lavar e completar volumes.",
    descricao:"Frasco plástico flexível com um tubo de saída que solta um jato quando apertado.",
    funcao:"Lavar materiais e completar volumes, normalmente com água destilada.",
    caracteristicas:["Plástico flexível","Jato direcionado"],
    cuidados:["Não é para aquecimento","Identificar o conteúdo no rótulo","Não encostar a ponta em outras soluções"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"Para acertar o menisco no balão volumétrico, o final é feito com a pisseta, gota a gota." },

  { id:"placa-petri", nome:"Placa de Petri", categoria:"Vidrarias", imagem:"placadepetri.jpg",
    resumo:"Placa rasa com tampa, para culturas.",
    descricao:"Placa rasa e circular, de vidro ou plástico, com tampa.",
    funcao:"Cultivar microrganismos e observar pequenas reações e cristalizações.",
    caracteristicas:["Tampa encaixável","Rasa e transparente"],
    cuidados:["Não vai à chama: vidro fino trinca e plástico derrete","Esterilizar antes de usar em culturas","Segurar pela borda"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"Foi criada em 1887 por Julius Petri, assistente de Robert Koch." },

  { id:"proveta", nome:"Proveta graduada", categoria:"Vidrarias", imagem:"provetagraduada.jpg",
    resumo:"Mede volumes com precisão média.",
    descricao:"Cilindro de vidro ou plástico graduado, com base e bico.",
    funcao:"Medir volumes de líquidos com precisão média.",
    caracteristicas:["Escala ao longo do corpo","Base que dá estabilidade"],
    cuidados:["Nunca aquecer: pode trincar e perder a calibração","Ler na altura dos olhos, pela base do menisco"],
    aquece:"Não", graduacao:"Sim", precisao:"Média",
    curiosidade:"Ela é mais precisa que o béquer e menos que a pipeta. Escolha conforme a exatidão que o experimento exige." },

  { id:"suporte", nome:"Suporte universal", categoria:"Suporte e Fixação", imagem:"suporteuniversal.jpg",
    resumo:"A base de quase toda montagem.",
    descricao:"Base pesada com uma haste vertical de metal.",
    funcao:"Sustentar garras, argolas e mufas para montar aparelhagens.",
    caracteristicas:["Base pesada dá estabilidade","Haste aceita vários acessórios"],
    cuidados:["Montar com o peso centralizado sobre a base para não tombar"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Titulação, destilação, separação de líquidos: quase toda montagem começa por ele." },

  { id:"tela", nome:"Tela de aquecimento", categoria:"Aquecimento", imagem:"teladeamianto.jpg",
    resumo:"Distribui o calor da chama.",
    descricao:"Tela de arame com centro de cerâmica, antes chamada de tela de amianto.",
    funcao:"Espalhar o calor da chama e proteger o vidro, apoiada no tripé ou na argola.",
    caracteristicas:["Centro cerâmico","Arame de ferro"],
    cuidados:["Telas antigas com amianto devem ser descartadas: o amianto causa câncer e é proibido no Brasil","Esperar esfriar antes de tocar"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"O nome antigo, tela de amianto, ainda aparece em muitos livros, mas hoje o centro é de cerâmica." },

  { id:"triangulo", nome:"Triângulo de porcelana", categoria:"Aquecimento", imagem:"triangulodeferro.jpg",
    resumo:"Apoia o cadinho sobre a chama.",
    descricao:"Arames de ferro revestidos por tubos de porcelana, em forma de triângulo.",
    funcao:"Apoiar cadinhos sobre o tripé ou a argola durante aquecimentos fortes.",
    caracteristicas:["Arame de ferro","Revestimento de porcelana"],
    cuidados:["Fica muito quente: esperar esfriar","Conferir se a porcelana não está trincada"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"A porcelana do triângulo e a do cadinho se dilatam de modo parecido, o que reduz trincas." },

  { id:"tripe", nome:"Tripé de ferro", categoria:"Suporte e Fixação", imagem:"tripe.jpg",
    resumo:"Base de apoio sobre o bico de Bunsen.",
    descricao:"Armação de ferro com três pernas.",
    funcao:"Apoiar a tela de aquecimento ou o triângulo sobre o bico de Bunsen.",
    caracteristicas:["Três pernas dão estabilidade","Ferro resistente ao calor"],
    cuidados:["Fica quente durante o uso","Conferir se está firme antes de apoiar vidrarias"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Três pontos de apoio nunca balançam. É por isso que o tripé tem três pernas!" },

  { id:"tubo-ensaio", nome:"Tubo de ensaio", categoria:"Vidrarias", imagem:"tubodeensaio.jpg",
    resumo:"Reações em pequena escala.",
    descricao:"Tubo de vidro com fundo arredondado.",
    funcao:"Fazer reações em pequena escala e testes qualitativos.",
    caracteristicas:["Fundo arredondado","Pode ir direto à chama, preso na pinça de madeira"],
    cuidados:["Aquecer inclinado, pela região do líquido, agitando","Nunca apontar a boca do tubo para alguém"],
    aquece:"Sim", graduacao:"Não", precisao:"—",
    curiosidade:"Usar pouco reagente gera menos resíduo, gasta menos e é mais seguro." },

  { id:"vidro-relogio", nome:"Vidro de relógio", categoria:"Vidrarias", imagem:"vidroderelogio.jpg",
    resumo:"Pesa sólidos e cobre béqueres.",
    descricao:"Vidro redondo e côncavo, parecido com o vidro de um relógio antigo.",
    funcao:"Pesar sólidos, cobrir béqueres e evaporar pequenas quantidades de líquido.",
    caracteristicas:["Côncavo","Vidro fino"],
    cuidados:["Não levar à chama direta: o vidro fino trinca","Manusear pela borda"],
    aquece:"Não", graduacao:"Não", precisao:"—",
    curiosidade:"Usado como tampa, evita que poeira caia no béquer e diminui a evaporação." },

  /* ---- materiais acrescentados em 11/12/2026 (imagem gerada do modelo 3D) ---- */
  { id:"termometro", nome:"Termômetro de laboratório", categoria:"Outros Materiais", imagem:"termometro.jpg", img2d:"modelos/termometro.png", novo:true,
    resumo:"Mede a temperatura de líquidos e banhos.",
    descricao:"Haste de vidro fina com um bulbo na ponta cheio de líquido (álcool colorido ou mercúrio) e uma escala gravada, geralmente de −10 °C a 110 °C.",
    funcao:"Medir a temperatura de líquidos, banhos e do vapor numa destilação.",
    caracteristicas:["Bulbo com líquido que dilata com o calor","Escala gravada no vidro","Na destilação, o bulbo fica na altura da saída lateral"],
    cuidados:["Não usar como bastão para agitar: quebra fácil","Não levar à chama direta","Se for de mercúrio e quebrar, avise o professor: o vapor é tóxico"],
    aquece:"Não", graduacao:"Sim", precisao:"Média",
    curiosidade:"Os termômetros de álcool colorido substituíram os de mercúrio na maioria das escolas por serem mais seguros." },

  { id:"agitador", nome:"Agitador magnético com aquecimento", categoria:"Aquecimento", imagem:"agitador.jpg", img2d:"modelos/agitador.png", novo:true,
    resumo:"Aquece e mistura soluções ao mesmo tempo.",
    descricao:"Aparelho com uma placa lisa no topo, um botão para a temperatura e outro para a velocidade. Um ímã gira por dentro e faz girar a barra magnética colocada no frasco.",
    funcao:"Agitar soluções de forma contínua e, se preciso, aquecê-las sem chama.",
    caracteristicas:["Placa aquecida de cerâmica ou metal","Ímã giratório interno","Controle separado de calor e de agitação"],
    cuidados:["A placa continua quente depois de desligada","Aumentar a velocidade aos poucos para a barra não pular","Não aquecer frascos de paredes grossas nem volumétricos"],
    aquece:"Fonte de calor", graduacao:"Não", precisao:"—",
    curiosidade:"Por não ter chama, é a escolha certa para aquecer solventes inflamáveis (dentro da capela)." },

  { id:"barra-magnetica", nome:"Barra magnética (peixinho)", categoria:"Outros Materiais", imagem:"barramagnetica.jpg", img2d:"modelos/barra-magnetica.png", novo:true,
    resumo:"Gira dentro do frasco para misturar.",
    descricao:"Pequeno ímã revestido de teflon (PTFE), em forma de cápsula. Vai dentro do béquer ou do erlenmeyer, sobre o agitador magnético.",
    funcao:"Misturar o líquido por dentro do frasco, sem bastão e sem contato da mão.",
    caracteristicas:["Ímã revestido de PTFE, que não reage","Vários tamanhos","Retirada com outro ímã (o pescador de barras)"],
    cuidados:["Retirar antes de descartar a solução","Lavar bem para não contaminar a próxima mistura"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"O apelido “peixinho” vem do jeito como a barra “nada” girando no fundo do frasco." },

  { id:"phmetro", nome:"pHmetro de bancada", categoria:"Equipamentos", imagem:"phdebancada.jpg", img2d:"modelos/phmetro.png", novo:true,
    resumo:"Mede o pH de soluções com precisão.",
    descricao:"Aparelho com visor digital ligado a um eletrodo de vidro, mergulhado na solução. O eletrodo fica preso num braço articulado.",
    funcao:"Medir o pH (acidez ou basicidade) de uma solução com muito mais precisão que o papel indicador.",
    caracteristicas:["Eletrodo de vidro sensível","Visor digital com duas casas decimais","Precisa ser calibrado com soluções-tampão"],
    cuidados:["Calibrar antes de usar (pH 4, 7 e 10)","Lavar o eletrodo com água destilada entre as medidas","Guardar o eletrodo sempre úmido, na solução de armazenamento"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"Alta",
    curiosidade:"O bulbo do eletrodo é uma membrana de vidro tão fina que pode quebrar com um toque no fundo do béquer." },

  { id:"capela", nome:"Capela de exaustão", categoria:"Equipamentos", imagem:"capeladeexaustao.jpg", img2d:"modelos/capela.png", novo:true,
    resumo:"Retira vapores tóxicos da bancada.",
    descricao:"Cabine com janela de vidro corrediça (guilhotina) e um exaustor que puxa o ar de dentro para fora do prédio. É um equipamento de proteção coletiva (EPC).",
    funcao:"Trabalhar com reagentes voláteis, tóxicos ou de cheiro forte sem respirar os vapores.",
    caracteristicas:["Janela corrediça de vidro","Exaustor e duto para fora","Iluminação interna"],
    cuidados:["Ligar o exaustor antes de abrir os frascos","Trabalhar com a janela o mais baixa possível","Não usar como depósito de reagentes"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Diluir ácido concentrado, como no Monte a Bancada, deve ser feito dentro da capela." },

  { id:"micropipeta", nome:"Micropipeta", categoria:"Outros Materiais", imagem:"micropipeta.png", img2d:"modelos/micropipeta.png", novo:true,
    resumo:"Mede volumes muito pequenos (µL).",
    descricao:"Pipeta de plástico com êmbolo e um visor onde se ajusta o volume. Usa ponteiras descartáveis encaixadas na ponta.",
    funcao:"Transferir volumes muito pequenos, de microlitros (µL), com alta exatidão.",
    caracteristicas:["Volume ajustável no visor","Ponteiras descartáveis","Dois estágios no êmbolo: aspirar e dispensar"],
    cuidados:["Nunca usar sem ponteira","Não ajustar fora da faixa indicada","Guardar na vertical, sem líquido na ponteira"],
    aquece:"Não se aplica", graduacao:"Sim", precisao:"Muito alta",
    curiosidade:"1 µL é a milésima parte de 1 mL: uma gota comum tem cerca de 50 µL." },

  { id:"jaleco", nome:"Jaleco", categoria:"EPIs", imagem:"jaleco.jpg", img2d:"modelos/jaleco.png", novo:true,
    resumo:"Protege a roupa e a pele de respingos.",
    descricao:"Avental comprido de algodão, de manga longa e abotoado na frente.",
    funcao:"Proteger o corpo e a roupa de respingos de reagentes e de pequenas chamas.",
    caracteristicas:["Manga longa","Comprimento até os joelhos","De preferência 100% algodão"],
    cuidados:["Usar sempre abotoado","Não usar fora do laboratório (refeitório, sala de aula)","Lavar separado das outras roupas"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Tecido sintético derrete e gruda na pele no fogo; por isso o algodão é o preferido." },

  { id:"banho-maria", nome:"Banho-maria", categoria:"Aquecimento", imagem:"banho.jpg", img2d:"modelos/banho-maria.png", novo:true,
    resumo:"Aquece de forma suave e uniforme.",
    descricao:"Cuba de aço inox com água aquecida por uma resistência e um termostato que mantém a temperatura escolhida.",
    funcao:"Aquecer frascos de forma suave e constante, até cerca de 100 °C, sem chama.",
    caracteristicas:["Cuba de inox com água","Termostato","Tampa e suporte para tubos"],
    cuidados:["Nunca ligar sem água na cuba","Usar água destilada para não formar crosta","Cuidado com o vapor ao abrir a tampa"],
    aquece:"Fonte de calor", graduacao:"Não", precisao:"—",
    curiosidade:"O nome vem de Maria, a Judia, alquimista da Antiguidade a quem se atribui a invenção do método." },

  { id:"microscopio", nome:"Microscópio óptico", categoria:"Equipamentos", imagem:"microscopio.jpg", img2d:"modelos/microscopio.png", novo:true,
    resumo:"Amplia o que é pequeno demais para o olho.",
    descricao:"Equipamento com ocular, objetivas de vários aumentos num revólver, platina para a lâmina, fonte de luz e parafusos de foco.",
    funcao:"Observar células, cristais e microrganismos ampliados de 40 a 1000 vezes.",
    caracteristicas:["Objetivas de 4×, 10×, 40× e 100×","Parafusos macrométrico e micrométrico","Luz que atravessa a lâmina"],
    cuidados:["Carregar com as duas mãos: uma no braço, outra na base","Começar sempre pela objetiva de menor aumento","Limpar as lentes só com papel próprio"],
    aquece:"Não se aplica", graduacao:"Não", precisao:"—",
    curiosidade:"Aumento total = aumento da ocular × aumento da objetiva (10× · 40× = 400×)." }
];
const byId = id => ACERVO.find(m => m.id === id);
window.LABQUIM_ACERVO = ACERVO; window.LABQUIM_CATS = CATS;

/* ---------- edições do administrador (api/labquim-conteudo.php) ----------
   O acervo acima é o ORIGINAL. O servidor guarda { materiais: { <id>: campos editados }, novos: [materiais criados] }.
   As edições são aplicadas por cima de cada material; os criados entram no fim da lista.
   Cada material tem um número de marcador fixo (cartão de RA): os originais usam a posição na lista;
   os criados guardam o seu, e um criado que foi excluído continua reservando o número (removido: true).
   Primeiro vale a cópia guardada no aparelho; quando chega a versão do servidor e ela é diferente,
   as páginas recebem o evento "labquim:conteudo" e redesenham. */
(function(){
  const CAMPOS = ["nome","categoria","resumo","descricao","funcao","caracteristicas","cuidados","aquece","graduacao","precisao","curiosidade","imagem","img2d","modelo3d"];
  ACERVO.forEach((m, k) => { m.marcador = k; });
  const BASE_N = ACERVO.length;
  const ORIGINAL = JSON.parse(JSON.stringify(ACERVO));
  const API = new URL("../api/labquim-conteudo.php", document.currentScript ? document.currentScript.src : location.href).href;
  const CACHE = "labquim_edicoes_v2";
  let dados = { materiais: {}, novos: [] };
  const limpar = d => ({ materiais: d && typeof d.materiais === "object" && !Array.isArray(d.materiais) ? d.materiais : {}, novos: Array.isArray(d && d.novos) ? d.novos : [] });
  function aplicar(novo){
    dados = limpar(novo);
    ACERVO.length = BASE_N;
    ACERVO.forEach((m, k) => {
      const o = ORIGINAL[k];
      CAMPOS.forEach(c => { if (c in o) m[c] = JSON.parse(JSON.stringify(o[c])); else delete m[c]; });
      const e = dados.materiais[m.id]; if (!e) return;
      CAMPOS.forEach(c => {
        if (e[c] === undefined || e[c] === "" || (Array.isArray(e[c]) && !e[c].length)) return;
        if (c === "categoria" && !CATS[e[c]]) return;
        m[c] = e[c];
      });
    });
    dados.novos.forEach(n => {
      if (!n || n.removido || !n.id || !n.nome || ACERVO.some(m => m.id === n.id)) return;
      ACERVO.push({ imagem: "sem-foto.svg", aquece: "Não se aplica", graduacao: "Não", precisao: "—", resumo: "", descricao: "", funcao: "", curiosidade: "",
        caracteristicas: [], cuidados: [], ...JSON.parse(JSON.stringify(n)), categoria: CATS[n.categoria] ? n.categoria : "Outros Materiais", novo: true, criado: true });
    });
  }
  try { aplicar(JSON.parse(localStorage.getItem(CACHE) || "{}")); } catch (e) { aplicar({}); }
  const avisar = () => document.dispatchEvent(new CustomEvent("labquim:conteudo"));
  const guardar = () => { try { localStorage.setItem(CACHE, JSON.stringify(dados)); } catch (e) {} };
  const pronto = fetch(API, { credentials: "same-origin", cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || String(j.success) !== "true") return;
    const novo = limpar(j);
    if (JSON.stringify(novo) !== JSON.stringify(dados)) { aplicar(novo); guardar(); avisar(); }
  }).catch(() => {});
  async function salvar(novo){
    const r = await fetch(API, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(novo === null ? { restaurar: true } : limpar(novo)) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) !== "true") throw new Error(j.message || "Não foi possível salvar.");
    aplicar(j); guardar(); avisar();
    return dados;
  }
  /* próximo número de marcador livre (o dicionário dos cartões tem 250) */
  const proximoMarcador = () => Math.max(BASE_N - 1, ...dados.novos.map(n => +n.marcador || 0)) + 1;
  window.LABQUIM_EDICOES = { CAMPOS, ORIGINAL, pronto, salvar, proximoMarcador,
    dados: () => JSON.parse(JSON.stringify(dados)),
    original: id => ORIGINAL.find(m => m.id === id),
    criado: id => dados.novos.find(n => n.id === id && !n.removido) };
})();
