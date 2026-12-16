/* =========================================================
   GeoMol Quest · textos e cartões da página inicial (originais)
   O app.js desenha o início com eles; o painel de edição (editar.html) usa os mesmos como "original".
   Cada texto tem data-tx e cada cartão data-bt: o administrador pode trocar o texto e ativar, desativar ou ocultar.
   ========================================================= */
export const TEXTOS_INICIO = [
  { k: "ini-sub", rot: "Início: subtítulo do título", html: "Missão Atlas Molecular" },
  { k: "ini-lead", rot: "Início: texto de apresentação", html: "Uma tempestade de elétrons embaralhou o <b>Atlas Molecular</b>. Para restaurá-lo, você vai <b>ver</b> as moléculas no seu espaço,\n          <b>montar</b> estruturas átomo por átomo e <b>provar</b> o que aprendeu. Tudo com o modelo VSEPR: os pares de elétrons se repelem e decidem a forma." },
  { k: "ini-ambientes", rot: "Início: título acima dos cartões", html: "Escolha um ambiente" }
];
// grande: cartões principais (com "ir"); o texto do Laboratório 3D vem depois do número de moléculas
export const CARTOES_INICIO = [
  { k: "ra", href: "#/ra", cls: "amb-ra", ic: "🕶️", grande: true, titulo: "Realidade Aumentada", texto: "Coloque moléculas em 3D sobre a mesa, gire, aproxime e veja pares isolados e ângulos.", ir: "Abrir RA →" },
  { k: "construtor", href: "#/construtor", cls: "amb-con", ic: "🏗️", grande: true, titulo: "Construção de moléculas", texto: "Escolha átomos na tabela periódica, faça ligações e descubra a geometria com validação científica.", ir: "Construir →" },
  { k: "arena", href: "#/arena", cls: "amb-quiz", ic: "🎯", grande: true, titulo: "Arena Quiz", texto: "Questões com explicação de cada alternativa, modo individual ou em grupo, e autoavaliação no fim.", ir: "Jogar →" },
  { k: "laboratorio", href: "#/laboratorio", ic: "🧪", titulo: "Laboratório 3D", texto: "moléculas e íons com Lewis, AXE, ângulos e polaridade.", contagem: true },
  { k: "biblioteca", href: "#/biblioteca", ic: "📐", titulo: "Biblioteca de geometrias", texto: "As 12 formas, comparadas lado a lado." },
  { k: "salas", href: "#/salas", ic: "👥", titulo: "Salas ao vivo", texto: "Entre com o código da sala ou, se for professor(a), seja o host." },
  { k: "rv", href: "#/rv", ic: "🥽", titulo: "Realidade Virtual", texto: "Veja a molécula ao seu redor com óculos VR Box ou Cardboard." },
  { k: "cartoes-ra", href: "#/cartoes-ra", ic: "🃏", titulo: "Cartões de RA", texto: "Aponte a câmera para o cartão impresso e a molécula 3D aparece em cima dele." },
  { k: "cartoes", href: "#/cartoes", ic: "🔳", titulo: "Cartões com QR Code", texto: "Imprima um cartão por molécula: o celular lê o código e abre em RA ou RV." }
];
/* lista para o painel de edição */
export const EDITAVEIS_INICIO = {
  textos: [...TEXTOS_INICIO, ...CARTOES_INICIO.flatMap(c => [
    { k: `amb-${c.k}-titulo`, rot: `Cartão ${c.titulo}: título`, html: c.titulo },
    { k: `amb-${c.k}-texto`, rot: `Cartão ${c.titulo}: texto`, html: c.texto }])],
  botoes: CARTOES_INICIO.map(c => ({ k: `amb-${c.k}`, rot: `Cartão do início: ${c.titulo}`, txt: `${c.ic} ${c.titulo}` }))
};
