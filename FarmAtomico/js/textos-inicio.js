/* =========================================================
   Farm Atômico · textos e cartões da página inicial (originais)
   O app.js desenha o início com eles; o painel de edição (editar.html) usa os mesmos como "original".
   Textos com data-tx e botões/cartões com data-bt: o administrador troca o texto e ativa, desativa ou oculta.
   ========================================================= */
export const TEXTOS_INICIO = [
  { k: "ini-subtitulo", rot: "Início: subtítulo do logo", html: "O Caminho da Aura" },
  { k: "ini-slogan", rot: "Início: slogan", html: "Aprenda Química, conquiste conhecimento e evolua sua Aura." },
  { k: "ini-texto", rot: "Início: texto de apresentação", html: "Sua jornada começa no <b>Módulo 01 — A Evolução dos Modelos Atômicos</b>: do átomo indivisível dos gregos à nuvem de probabilidade da Mecânica Quântica.\n          Cada resposta certa, cada revisão e cada dúvida compartilhada fazem sua <b>Aura</b> crescer." },
  { k: "ini-3d-titulo", rot: "Faixa da Jornada 3D: título", html: "NOVO: Jornada 3D dos Modelos Atômicos" },
  { k: "ini-3d-texto", rot: "Faixa da Jornada 3D: texto", html: "Converse com Demócrito, Dalton, Thomson, Rutherford, Bohr, Chadwick e Schrödinger. Experimentos em 3D (raios catódicos, lâmina de ouro, teste de chama), Realidade Aumentada, Realidade Virtual e moléculas 3D." },
  { k: "ini-modos", rot: "Início: título acima dos modos de jogo", html: "🎮 Modos de jogo" }
];
export const BOTOES_HEROI = [
  { k: "farm", href: "#/farm", cls: "btn pri grande", txt: "⚡ INICIAR FARM" },
  { k: "laboratorio", href: "#/laboratorio", cls: "btn grande", txt: "🔬 Laboratório da Aura" },
  { k: "jornada", href: "#/jornada", cls: "btn grande brilho-3d", txt: "🧬 Jornada 3D · RA · RV" }
];
// extra: o app acrescenta um trecho dinâmico depois do texto (ex.: sequência do Desafio Diário)
export const CARTOES_INICIO = [
  { k: "farm", href: "#/farm", ic: "⚡", destaque: true, titulo: "Farm Individual", texto: "O jogo original: 40 degraus de Aura, 3 vidas, 3 pulos e a ajuda dos universitários." },
  { k: "diario", href: "#/diario", ic: "📅", titulo: "Desafio Diário", texto: "5 questões novas por dia, iguais para todos.", extra: "diario" },
  { k: "arena", href: "#/arena", ic: "🏟️", titulo: "Arena de Química", texto: "Desafio ao vivo com a turma: entre com o código da sala do(a) professor(a)." },
  { k: "revisao", href: "#/revisao", ic: "🎯", titulo: "Revisão Inteligente", texto: "Escolha um eixo ou deixe a plataforma sugerir o que você mais precisa revisar." },
  { k: "simulados", href: "#/simulados", ic: "📝", titulo: "Simulado", texto: "Quantidade e tempo à sua escolha, correção automática e relatório no final." },
  { k: "cooperativo", href: "#/arena?modo=cooperativo", ic: "🤝", titulo: "Desafio Cooperativo", texto: "Em duplas ou equipes, numa sala do(a) professor(a): a equipe discute e envia uma resposta só." }
];
/* lista para o painel de edição */
export const EDITAVEIS_INICIO = {
  textos: [...TEXTOS_INICIO,
    ...BOTOES_HEROI.map(b => ({ k: `heroi-${b.k}-txt`, rot: `Botão do início: ${b.txt}`, html: b.txt })),
    ...CARTOES_INICIO.flatMap(c => [
      { k: `modo-${c.k}-titulo`, rot: `Modo ${c.titulo}: título`, html: c.titulo },
      { k: `modo-${c.k}-texto`, rot: `Modo ${c.titulo}: texto`, html: c.texto }])],
  botoes: [...BOTOES_HEROI.map(b => ({ k: `heroi-${b.k}`, rot: `Botão do início: ${b.txt}`, txt: b.txt })),
    { k: "faixa-3d", rot: "Faixa NOVO: Jornada 3D (início)", txt: "🧬 Jornada 3D dos Modelos Atômicos" },
    ...CARTOES_INICIO.map(c => ({ k: `modo-${c.k}`, rot: `Modo de jogo: ${c.titulo}`, txt: `${c.ic} ${c.titulo}` }))]
};
