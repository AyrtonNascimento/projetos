/* =========================================================
   Roletas dos Hidrocarbonetos · módulo Aprenda Hidrocarbonetos (Unidades 01 a 05)
   Textos curtos, figuras em SVG e exercícios de fixação com explicação.
   Valores numéricos (ebulição e densidade) a 1 atm: NIST Chemistry WebBook e CRC Handbook of
   Chemistry and Physics. Nada de habilidade da BNCC aqui antes da conferência com o documento oficial.
   ========================================================= */
import { botao3D, exemplos3D, exemplo3D, MOL, LEGENDA_TIPOS } from "./mol3d.js?v=20261227e";
/* linha de botões "ver em 3D" (cada um abre o visor com RA e RV) */
const ver3D = (...itens) => `<p class="linha ver3d">${itens.map(([cad, t]) => botao3D(cad, t, `🧊 ${t} em 3D`)).join("")}</p>`;
const BUTANO = { n: 4, lig: "an" }, METANO = { n: 1, lig: "an" }, ETANO = { n: 2, lig: "an" }, ETENO = { n: 2, lig: "en", pos: 1 }, ETINO = { n: 2, lig: "in", pos: 1 };
const METILPROPANO = { n: 3, lig: "an", ramos: [{ pos: 2, tam: 1 }] }, DIMETILPROPANO = { n: 3, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 2, tam: 1 }] }, METILBUTANO = { n: 4, lig: "an", ramos: [{ pos: 2, tam: 1 }] };
const ex = exemplos3D;   // ex([estrutura, título, texto, opções], …): moléculas vivas, se formando em 3D, com RA e RV

/* figura: carbono tetraédrico */
const TETRA = `<svg viewBox="0 0 220 150" class="fig" role="img" aria-label="Carbono no centro com quatro ligações simples para hidrogênios, formando um tetraedro com ângulos de 109,5 graus"><title>Carbono tetraédrico (metano)</title>
<g stroke="currentColor" stroke-width="3"><line x1="110" y1="78" x2="110" y2="18"/><line x1="110" y1="78" x2="52" y2="118"/><line x1="110" y1="78" x2="168" y2="118"/><line x1="110" y1="78" x2="138" y2="100" stroke-dasharray="5 4"/></g>
<g font-weight="800" font-size="17" text-anchor="middle" fill="currentColor"><circle cx="110" cy="78" r="16" fill="#334155"/><text x="110" y="84" fill="#fff">C</text>
<text x="110" y="14">H</text><text x="44" y="130">H</text><text x="176" y="130">H</text><text x="146" y="110">H</text></g>
<text x="150" y="40" font-size="13" fill="currentColor">109,5°</text></svg>`;

/* figura: o butano em quatro representações */
const REPRES = `<div class="repres">
<figure><figcaption>Molecular</figcaption><p class="grande">C₄H₁₀</p></figure>
<figure><figcaption>Estrutural plana</figcaption><svg viewBox="0 0 270 104" class="plana" role="img" aria-label="Estrutural plana do butano: quatro carbonos em fila ligados por traços; cada carbono tem hidrogênios acima e abaixo, e há um hidrogênio em cada ponta"><title>Butano, estrutural plana</title><g stroke="currentColor" stroke-width="2.2"><line x1="60" y1="22" x2="60" y2="38"/><line x1="60" y1="62" x2="60" y2="78"/><line x1="110" y1="22" x2="110" y2="38"/><line x1="110" y1="62" x2="110" y2="78"/><line x1="160" y1="22" x2="160" y2="38"/><line x1="160" y1="62" x2="160" y2="78"/><line x1="210" y1="22" x2="210" y2="38"/><line x1="210" y1="62" x2="210" y2="78"/><line x1="70" y1="51" x2="100" y2="51"/><line x1="120" y1="51" x2="150" y2="51"/><line x1="170" y1="51" x2="200" y2="51"/><line x1="24" y1="51" x2="50" y2="51"/><line x1="220" y1="51" x2="246" y2="51"/></g><g fill="currentColor" font-size="19" font-weight="700" text-anchor="middle"><text x="60" y="56">C</text><text x="60" y="16">H</text><text x="60" y="96">H</text><text x="110" y="56">C</text><text x="110" y="16">H</text><text x="110" y="96">H</text><text x="160" y="56">C</text><text x="160" y="16">H</text><text x="160" y="96">H</text><text x="210" y="56">C</text><text x="210" y="16">H</text><text x="210" y="96">H</text><text x="14" y="56">H</text><text x="256" y="56">H</text></g></svg></figure>
<figure><figcaption>Condensada</figcaption><p class="grande">H₃C–CH₂–CH₂–CH₃</p></figure>
<figure><figcaption>Em bastão</figcaption><svg viewBox="0 0 150 60" class="bastao" role="img" aria-label="Fórmula em bastão do butano: uma linha em zigue-zague com três segmentos"><title>Butano em bastão</title><polyline points="10,45 50,15 90,45 130,15" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg></figure>
<figure class="r3d"><figcaption>3D, RA e RV</figcaption>${exemplo3D(BUTANO, "Butano", "A forma real: zigue-zague, cada carbono tetraédrico (109,5°).")}</figure>
</div>`;

export const UNIDADES = [
  {
    id: "fundamentos", n: "01", emoji: "⚛️", titulo: "Fundamentos da Química Orgânica",
    resumo: "O carbono, a tetravalência, as ligações sigma e pi, a hibridização e as formas de representar uma molécula.",
    secoes: [
      { t: "O átomo de carbono", html: `<p>O carbono (Z = 6) tem <b>4 elétrons na camada de valência</b>. Para ficar estável, ele compartilha esses elétrons em <b>quatro ligações covalentes</b>: é a <b>tetravalência</b>, a base de toda a Química Orgânica.</p><p>O carbono também se liga a <b>outros carbonos</b>, formando cadeias longas, ramificadas e anéis. Por isso existem milhões de compostos orgânicos.</p>${TETRA}${ex([METANO, "Metano", "O carbono no centro de um tetraedro, com quatro hidrogênios a 109,5°. É o gás natural."])}` },
      { t: "Ligações simples, duplas e triplas", html: `<table><caption>Ligação entre dois carbonos</caption><thead><tr><th scope="col">Ligação</th><th scope="col">Símbolo</th><th scope="col">Sigma (σ)</th><th scope="col">Pi (π)</th></tr></thead><tbody>
        <tr><th scope="row">Simples</th><td>C–C</td><td>1</td><td>0</td></tr><tr><th scope="row">Dupla</th><td>C=C</td><td>1</td><td>1</td></tr><tr><th scope="row">Tripla</th><td>C≡C</td><td>1</td><td>2</td></tr></tbody></table>
        <p>A ligação <b>sigma</b> é a primeira entre dois átomos (orbitais frente a frente). As ligações <b>pi</b> só aparecem nas duplas e triplas (orbitais lado a lado) e são mais fáceis de romper: por isso alcenos e alcinos reagem mais que os alcanos.</p>${ex([ETANO, "Etano", "C–C simples: uma ligação sigma (σ)."], [ETENO, "Eteno", "C=C dupla: σ + π, duas varetas."], [ETINO, "Etino", "C≡C tripla: σ + 2 π, três varetas."])}` },
      { t: "Hibridização e geometria", html: `<table><caption>O carbono conforme as suas ligações</caption><thead><tr><th scope="col">Ligações do carbono</th><th scope="col">Hibridização</th><th scope="col">Geometria</th><th scope="col">Ângulo</th></tr></thead><tbody>
        <tr><td>4 simples</td><td>sp³</td><td>tetraédrica</td><td>109,5°</td></tr><tr><td>1 dupla + 2 simples</td><td>sp²</td><td>trigonal plana</td><td>120°</td></tr><tr><td>1 tripla + 1 simples, ou 2 duplas</td><td>sp</td><td>linear</td><td>180°</td></tr></tbody></table>
        <p>Veja a geometria mudar dentro da mesma molécula:</p>${ex([{ n: 3, lig: "en", pos: 1 }, "Propeno", "Um carbono sp³ (tetraédrico) e dois sp² (planos, 120°)."], [{ n: 3, lig: "in", pos: 1 }, "Propino", "Um carbono sp³ e dois sp (em linha reta, 180°)."], [METANO, "Metano", "Todos sp³: 109,5°."])}` },
      { t: "Representações das estruturas", html: `<p>A mesma molécula pode ser escrita de vários jeitos. Veja o <b>butano</b>, um dos gases do botijão de cozinha:</p>${REPRES}<p>Na fórmula em bastão, cada ponta e cada vértice é um carbono, e os hidrogênios ficam subentendidos.</p>` }
    ],
    quiz: [
      { p: "Quantas ligações covalentes o carbono faz em seus compostos?", op: ["2", "3", "4", "6"], c: 2, ex: "Com 4 elétrons de valência, o carbono faz 4 ligações: é tetravalente." },
      { p: "Quantas ligações pi há em uma ligação tripla C≡C?", op: ["0", "1", "2", "3"], c: 2, ex: "Uma tripla tem 1 sigma e 2 pi." },
      { p: "Um carbono com uma ligação dupla e duas simples tem hibridização:", op: ["sp³", "sp²", "sp", "sp³d"], c: 1, ex: "Uma dupla deixa o carbono sp², trigonal plano, com ângulos de 120°." }
    ]
  },
  {
    id: "cadeias", n: "02", emoji: "⛓️", titulo: "Classificação das cadeias carbônicas",
    resumo: "Aberta ou fechada, normal ou ramificada, saturada ou insaturada, homogênea, aromática, alicíclica, mista e a classificação dos carbonos.",
    secoes: [
      { t: "Aberta ou fechada", html: `<p><b>Aberta (acíclica)</b>: as pontas da cadeia não se encontram, como no butano. <b>Fechada (cíclica)</b>: os carbonos formam um anel, como no ciclo-hexano. <b>Mista</b>: tem uma parte aberta e uma fechada, como no metilciclo-hexano.</p>${ex([BUTANO, "Butano", "Aberta: as pontas não se encontram."], [MOL.cicloexano, "Ciclo-hexano", "Fechada: um anel de seis carbonos (forma de cadeira)."], [MOL.metilcicloexano, "Metilciclo-hexano", "Mista: anel + uma parte aberta (o metil)."])}` },
      { t: "Normal ou ramificada", html: `<p><b>Normal</b>: só duas pontas (extremidades). <b>Ramificada</b>: três ou mais pontas, isto é, há ramos saindo da cadeia principal, como no metilpropano.</p>${ex([BUTANO, "Butano", "Normal: só duas pontas."], [METILPROPANO, "Metilpropano", "Ramificada: três pontas; um ramo metil no carbono 2."])}` },
      { t: "Saturada ou insaturada", html: `<p><b>Saturada</b>: só ligações simples entre carbonos. <b>Insaturada</b>: tem pelo menos uma ligação dupla ou tripla entre carbonos.</p>${ex([BUTANO, "Butano", "Saturada: só ligações simples."], [{ n: 4, lig: "en", pos: 2 }, "But-2-eno", "Insaturada: uma dupla."], [{ n: 4, lig: "in", pos: 1 }, "But-1-ino", "Insaturada: uma tripla."])}` },
      { t: "Homogênea ou heterogênea", html: `<p><b>Heterogênea</b> é a cadeia com um <b>heteroátomo</b> (O, N, S…) entre dois carbonos. Os <b>hidrocarbonetos</b> só têm carbono e hidrogênio, então as cadeias deles são sempre <b>homogêneas</b>.</p>${ex([{ n: 3, lig: "an" }, "Propano", "Só C e H: nenhum heteroátomo entre os carbonos."])}` },
      { t: "Alifática, aromática e alicíclica", html: `<p><b>Aromática</b>: tem anel benzênico (seis carbonos com ligações que se alternam, como no benzeno). <b>Alifática</b>: não tem anel aromático. A cadeia fechada que não é aromática chama-se <b>alicíclica</b>, como a do ciclo-hexano.</p>${ex([{ n: 6, lig: "an" }, "Hexano", "Alifática (aberta): sem anel aromático."], [MOL.cicloexano, "Ciclo-hexano", "Alicíclica: anel que não é aromático."], [MOL.benzeno, "Benzeno", "Aromática: anel plano; as varetas douradas mostram os elétrons espalhados pelo anel."])}` },
      { t: "Carbono primário, secundário, terciário e quaternário", html: `<table><caption>Classificação de cada carbono</caption><thead><tr><th scope="col">Carbono</th><th scope="col">Ligado a quantos outros carbonos</th></tr></thead><tbody><tr><td>Primário</td><td>no máximo 1</td></tr><tr><td>Secundário</td><td>2</td></tr><tr><td>Terciário</td><td>3</td></tr><tr><td>Quaternário</td><td>4</td></tr></tbody></table><p>No 2,2-dimetilpropano, o carbono do meio é quaternário e os outros quatro são primários.</p><p>Nos modelos, cada carbono tem a sua letra:</p>${LEGENDA_TIPOS}${ex([METILBUTANO, "2-metilbutano", "Dois primários, um secundário e um terciário… e mais um primário no ramo.", { tipos: true }], [DIMETILPROPANO, "2,2-dimetilpropano", "O carbono do meio é quaternário; os quatro das pontas são primários.", { tipos: true }])}` }
    ],
    quiz: [
      { p: "Por que a cadeia de um hidrocarboneto é sempre homogênea?", op: ["Porque é sempre aberta", "Porque só tem C e H: não há heteroátomo entre carbonos", "Porque é sempre saturada", "Porque tem anel aromático"], c: 1, ex: "Heterogênea exige um heteroátomo entre carbonos. Hidrocarbonetos só têm C e H." },
      { p: "No metilpropano, o carbono central é:", op: ["primário", "secundário", "terciário", "quaternário"], c: 2, ex: "Ele está ligado a três carbonos: é terciário." },
      { p: "O ciclo-hexano tem cadeia:", op: ["aberta e aromática", "fechada e alicíclica", "aberta e ramificada", "fechada e aromática"], c: 1, ex: "É um anel sem caráter aromático: fechada e alicíclica." }
    ]
  },
  {
    id: "classes", n: "03", emoji: "🧪", titulo: "Classes dos hidrocarbonetos",
    resumo: "Alcanos, alcenos, alcinos, alcadienos, cicloalcanos, cicloalcenos e aromáticos: estrutura, fórmula geral e exemplos.",
    secoes: [
      { t: "As classes lado a lado", html: `<div class="tabela"><table><caption>Classes de hidrocarbonetos (fórmula geral para uma cadeia com uma só insaturação do tipo indicado)</caption><thead><tr><th scope="col">Classe</th><th scope="col">Característica</th><th scope="col">Fórmula geral</th><th scope="col">Exemplo</th></tr></thead><tbody>
        <tr><th scope="row">Alcano</th><td>aberta, só ligações simples</td><td>CₙH₂ₙ₊₂</td><td>propano, C₃H₈ (gás de cozinha)</td></tr>
        <tr><th scope="row">Alceno</th><td>aberta, uma ligação dupla</td><td>CₙH₂ₙ</td><td>eteno, C₂H₄ (amadurece frutas; vira polietileno)</td></tr>
        <tr><th scope="row">Alcino</th><td>aberta, uma ligação tripla</td><td>CₙH₂ₙ₋₂</td><td>etino (acetileno), C₂H₂ (maçarico de solda)</td></tr>
        <tr><th scope="row">Alcadieno</th><td>aberta, duas ligações duplas</td><td>CₙH₂ₙ₋₂</td><td>buta-1,3-dieno, C₄H₆ (borracha sintética)</td></tr>
        <tr><th scope="row">Cicloalcano</th><td>fechada, só simples</td><td>CₙH₂ₙ</td><td>ciclo-hexano, C₆H₁₂</td></tr>
        <tr><th scope="row">Cicloalceno</th><td>fechada, uma dupla</td><td>CₙH₂ₙ₋₂</td><td>ciclo-hexeno, C₆H₁₀</td></tr>
        <tr><th scope="row">Aromático</th><td>anel benzênico</td><td>—</td><td>benzeno, C₆H₆; tolueno (metilbenzeno), C₇H₈</td></tr></tbody></table></div>
        <p>Repare: alcinos e alcadienos com o mesmo número de carbonos têm a <b>mesma fórmula geral</b> (são isômeros), assim como alcenos e cicloalcanos.</p>
        <p>Cada classe da tabela em 3D:</p>${ex([{ n: 3, lig: "an" }, "Propano", "Alcano."], [ETENO, "Eteno", "Alceno."], [ETINO, "Etino", "Alcino."], [MOL.butadieno, "Buta-1,3-dieno", "Alcadieno: duas duplas."], [MOL.cicloexano, "Ciclo-hexano", "Cicloalcano."], [MOL.cicloexeno, "Ciclo-hexeno", "Cicloalceno."], [MOL.benzeno, "Benzeno", "Aromático."], [MOL.tolueno, "Tolueno", "Aromático com um metil (solvente de tintas)."])}` },
      { t: "Mais de uma insaturação", html: `<p>Há hidrocarbonetos com várias ligações duplas, como o <b>isopreno</b> (2-metilbuta-1,3-dieno, C₅H₈), unidade da borracha natural, e o <b>β-caroteno</b> da cenoura, com 11 duplas conjugadas. Cada ligação dupla a mais tira 2 hidrogênios da fórmula; cada tripla tira 4; cada anel tira 2.</p>${ex([MOL.isopreno, "Isopreno", "A unidade da borracha natural: duas duplas e um metil."], [MOL.butadieno, "Buta-1,3-dieno", "Matéria-prima da borracha sintética."])}` }
    ],
    quiz: [
      { p: "Qual é a fórmula molecular de um alceno com 5 carbonos?", op: ["C₅H₁₂", "C₅H₁₀", "C₅H₈", "C₅H₆"], c: 1, ex: "Alceno: CₙH₂ₙ. Com n = 5, C₅H₁₀." },
      { p: "Que classe tem a mesma fórmula geral dos alcinos (CₙH₂ₙ₋₂)?", op: ["Alcanos", "Alcenos", "Alcadienos", "Aromáticos"], c: 2, ex: "Duas duplas tiram 4 H, o mesmo que uma tripla: CₙH₂ₙ₋₂." },
      { p: "O gás que faz as frutas amadurecerem é o:", op: ["metano", "eteno", "etino", "benzeno"], c: 1, ex: "O eteno (etileno) é um hormônio vegetal que acelera o amadurecimento." }
    ]
  },
  {
    id: "nomenclatura", n: "04", emoji: "🏷️", titulo: "Nomenclatura IUPAC",
    resumo: "Cadeia principal, prefixo, infixo, sufixo, numeração, ramos, ordem alfabética, di/tri, hífens e vírgulas, com um exemplo animado.",
    secoes: [
      { t: "As três partes do nome", html: `<p class="formula-nome"><span class="pf">PREFIXO</span> + <span class="in">INFIXO</span> + <span class="sf">SUFIXO</span></p>
        <ul><li><b>Prefixo</b>: quantos carbonos tem a cadeia principal: met (1), et (2), prop (3), but (4), pent (5), hex (6), hept (7), oct (8), non (9), dec (10).</li>
        <li><b>Infixo</b>: o tipo de ligação: <b>an</b> (só simples), <b>en</b> (dupla), <b>in</b> (tripla); <b>dien</b> para duas duplas.</li>
        <li><b>Sufixo</b>: a função. Para os hidrocarbonetos, é <b>o</b>.</li></ul><p>prop + an + o = <b>propano</b>; et + en + o = <b>eteno</b>; et + in + o = <b>etino</b>.</p>` },
      { t: "Passo a passo", html: `<ol class="passos">
        <li><b>Cadeia principal</b>: a sequência <b>mais longa</b> de carbonos (regra da IUPAC de 2013, a que o jogo segue). Se houver duas do mesmo tamanho, vale a que tem mais ligações duplas ou triplas. <small>Muitos livros ainda usam a regra de 1993, em que a cadeia precisa passar pela ligação dupla ou tripla. Quase sempre as duas dão o mesmo nome. Quando não dão, a ligação fica num ramo: <b>metilideno</b> (=CH₂), <b>etilideno</b> (=CH–CH₃), <b>etenil</b> (–CH=CH₂) ou <b>etinil</b> (–C≡CH). Exemplo: CH₂=C(CH₂CH₂CH₃)₂ é o <b>4-metilideno-heptano</b> pela regra de 2013 e o 2-propilpent-1-eno pela de 1993.</small></li>
        <li><b>Numeração</b>: comece pela ponta que dá o <b>menor número à ligação dupla ou tripla</b>; se não houver, ao <b>primeiro ramo</b>.</li>
        <li><b>Localização da insaturação</b>: o número do primeiro carbono da ligação vem antes do infixo: but-<b>2</b>-eno.</li>
        <li><b>Ramos (substituintes alquila)</b>: metil, etil, propil, butil… Cada um com o número do carbono onde está: <b>2</b>-metil.</li>
        <li><b>Ordem alfabética</b>: etil vem antes de metil. Prefixos de quantidade (di, tri) não contam na ordem.</li>
        <li><b>Prefixos multiplicativos</b>: dois ramos iguais = <b>di</b>, três = <b>tri</b>: 2,2-<b>di</b>metilpropano.</li>
        <li><b>Hífens e vírgulas</b>: hífen separa número de letra (2-metil); vírgula separa números (2,2). Antes de h, usa-se hífen: 2-metil-heptano.</li></ol><p>Três exemplos das regras:</p>${ex([{ n: 4, lig: "en", pos: 2 }, "But-2-eno", "A dupla começa no carbono 2: o número vem antes do infixo."], [DIMETILPROPANO, "2,2-dimetilpropano", "Dois metil iguais: di; vírgula entre os números."], [{ n: 7, lig: "an", ramos: [{ pos: 2, tam: 1 }] }, "2-metil-heptano", "Hífen antes do h: metil-heptano."])}` },
      { t: "Ramos mais usados", html: `<div class="tabela"><table><caption>Substituintes alquila</caption><thead><tr><th scope="col">Ramo</th><th scope="col">Estrutura</th><th scope="col">Nome sistemático</th></tr></thead><tbody>
        <tr><td>metil</td><td>–CH₃</td><td>metil</td></tr><tr><td>etil</td><td>–CH₂–CH₃</td><td>etil</td></tr><tr><td>propil</td><td>–CH₂–CH₂–CH₃</td><td>propil</td></tr>
        <tr><td>isopropil</td><td>–CH(CH₃)₂</td><td>propan-2-il</td></tr><tr><td>butil</td><td>–CH₂–CH₂–CH₂–CH₃</td><td>butil</td></tr>
        <tr><td>sec-butil</td><td>–CH(CH₃)–CH₂–CH₃</td><td>butan-2-il</td></tr><tr><td>isobutil</td><td>–CH₂–CH(CH₃)₂</td><td>2-metilpropil</td></tr><tr><td>terc-butil</td><td>–C(CH₃)₃</td><td>2-metilpropan-2-il</td></tr></tbody></table></div>` },
      { t: "Exemplo animado do capítulo", html: `<div id="exemploAnimado"></div>` }
    ],
    quiz: [
      { p: "Qual é o nome de CH₃–CH=CH–CH₂–CH₃?", op: ["pent-3-eno", "pent-2-eno", "pent-2-ino", "pentano"], c: 1, ex: "Cinco carbonos (pent), dupla (en) começando no carbono 2 quando se numera pela ponta mais próxima: pent-2-eno." },
      { p: "Em 4-etil-2-metil-heptano, por que etil vem antes de metil?", op: ["Porque tem mais carbonos", "Pela ordem alfabética", "Porque está no carbono 4", "Porque é o ramo maior"], c: 1, ex: "Os ramos são citados em ordem alfabética: e (etil) antes de m (metil)." },
      { p: "Qual é a fórmula do 2-metilpent-2-eno?", op: ["C₆H₁₀", "C₅H₁₂", "C₆H₁₂", "C₅H₁₀"], c: 2, ex: "Seis carbonos (5 da cadeia + 1 do metil) e uma dupla: CₙH₂ₙ = C₆H₁₂. É a 3ª questão do capítulo." }
    ]
  },
  {
    id: "propriedades", n: "05", emoji: "🔥", titulo: "Propriedades dos hidrocarbonetos",
    resumo: "Polaridade, solubilidade, densidade, volatilidade, pontos de fusão e de ebulição, forças intermoleculares, combustão e ambiente.",
    secoes: [
      { t: "Polaridade e solubilidade", html: `<p>C e H têm eletronegatividades parecidas, então os hidrocarbonetos são <b>praticamente apolares</b>. Por isso <b>não se misturam com a água</b> (polar) e se dissolvem em outros solventes apolares. "Semelhante dissolve semelhante".</p>` },
      { t: "Densidade", html: `<p>Os hidrocarbonetos líquidos são <b>menos densos que a água</b> e boiam sobre ela, como a gasolina e o óleo derramado no mar.</p><div class="tabela"><table><caption>Densidade a 20 °C (g/mL)</caption><thead><tr><th scope="col">Substância</th><th scope="col">Densidade</th></tr></thead><tbody><tr><td>pentano</td><td>0,626</td></tr><tr><td>hexano</td><td>0,659</td></tr><tr><td>octano</td><td>0,703</td></tr><tr><td>benzeno</td><td>0,877</td></tr><tr><td>água</td><td>0,998</td></tr></tbody></table></div>` },
      { t: "Forças intermoleculares e ebulição", html: `<p>Entre moléculas apolares atuam as <b>forças de dispersão de London</b>. Quanto <b>maior a molécula</b> (mais superfície), mais fortes elas são e <b>maior a temperatura de ebulição</b>. Quanto <b>mais ramificada</b>, mais "esférica" e menor o contato: <b>menor a ebulição</b>.</p>
        <div class="tabela"><table><caption>Temperatura de ebulição a 1 atm (°C)</caption><thead><tr><th scope="col">Alcano normal</th><th scope="col">TE</th><th scope="col">Isômeros C₅H₁₂</th><th scope="col">TE</th></tr></thead><tbody>
        <tr><td>metano</td><td>−161,5</td><td>pentano</td><td>36,1</td></tr><tr><td>etano</td><td>−88,6</td><td>2-metilbutano</td><td>27,8</td></tr><tr><td>propano</td><td>−42,1</td><td>2,2-dimetilpropano</td><td>9,5</td></tr>
        <tr><td>butano</td><td>−0,5</td><td></td><td></td></tr><tr><td>hexano</td><td>68,7</td><td></td><td></td></tr><tr><td>octano</td><td>125,7</td><td></td><td></td></tr></tbody></table></div>
        <p>Até 4 carbonos, os alcanos são gases à temperatura ambiente (GLP: propano e butano); de 5 a cerca de 17, líquidos (gasolina, querosene, diesel); acima disso, sólidos (parafina). Moléculas pequenas evaporam fácil: são mais <b>voláteis</b>.</p>
        <p>Compare a forma dos isômeros C₅H₁₂: o pentano é comprido; o 2,2-dimetilpropano é quase uma bola.</p>${ex([{ n: 5, lig: "an" }, "Pentano", "Comprido: ferve a 36,1 °C."], [METILBUTANO, "2-metilbutano", "Um ramo: 27,8 °C."], [DIMETILPROPANO, "2,2-dimetilpropano", "Quase uma bola: 9,5 °C."])}` },
      { t: "Combustão", html: `<p><b>Completa</b> (oxigênio suficiente): forma CO₂ e água. CH₄ + 2 O₂ → CO₂ + 2 H₂O. &nbsp; C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O.</p><p><b>Incompleta</b> (pouco oxigênio): forma monóxido de carbono (CO, tóxico) e fuligem (C). A chama amarela do fogão desregulado é sinal disso.</p>${ex([METANO, "Metano", "CH₄ + 2 O₂ → CO₂ + 2 H₂O (gás natural)."], [{ n: 3, lig: "an" }, "Propano", "C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O (botijão)."])}` },
      { t: "Impactos ambientais", html: `<p>Queimar combustíveis fósseis lança CO₂, que intensifica o <b>efeito estufa</b>. A queima incompleta libera CO e material particulado, que fazem mal à saúde. Vazamentos de petróleo formam manchas que boiam (menos densas que a água) e matam a vida marinha. O metano também é um gás de efeito estufa, liberado por aterros, pela pecuária e por vazamentos de gás natural.</p>` }
    ],
    quiz: [
      { p: "Por que a gasolina não se mistura com a água?", op: ["Porque é mais densa", "Porque é apolar e a água é polar", "Porque é um gás", "Porque tem oxigênio"], c: 1, ex: "Hidrocarbonetos são apolares; a água é polar. Semelhante dissolve semelhante." },
      { p: "Qual isômero de C₅H₁₂ ferve à menor temperatura?", op: ["pentano", "2-metilbutano", "2,2-dimetilpropano", "todos fervem igual"], c: 2, ex: "O mais ramificado (2,2-dimetilpropano, 9,5 °C) tem menos contato entre as moléculas." },
      { p: "A combustão incompleta do metano pode formar:", op: ["só CO₂ e H₂O", "CO e fuligem", "O₂", "H₂"], c: 1, ex: "Com pouco oxigênio, forma-se CO (tóxico) e carbono (fuligem)." }
    ]
  }
];

/* Exemplo animado da Unidade 04: o próprio exemplo da 2ª etapa do capítulo.
   Hexano + metil no C2 + propil no C4 → a cadeia mais longa muda → 4-etil-2-metil-heptano. */
export { ver3D };
export const EXEMPLO_CAP = { n: 6, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 4, tam: 3 }] };
export const PASSOS_EXEMPLO = [
  "1) As roletas deram hexano (6 carbonos, ligação simples). Na roleta 03 saíram 2 ramos: um metil (1C), preso no carbono 2, e um propil (3C), preso no carbono 4.",
  "2) O nome “4-propil-2-metil-hexano” parece óbvio, mas está errado: antes de nomear, é preciso procurar a cadeia mais longa.",
  "3) Seguindo pelo propil, a cadeia tem 7 carbonos (destacados): a cadeia principal é um heptano. O propil “some” como ramo e sobra um etil.",
  "4) Numeração: a ponta que dá os menores números aos ramos deixa o metil no carbono 2 e o etil no carbono 4.",
  "5) Ordem alfabética (etil antes de metil): 4-etil-2-metil-heptano. É a resposta do capítulo."
];

/* As cinco questões complementares do capítulo, com as observações da revisão científica */
export const QUESTOES_CAP = [
  { id: "q1", fonte: "UFSC", p: "Com relação ao composto CH₃–CH₂–CH₂–CH(CH₂–CH₃)–C(CH₃)₃, os nomes dos grupos ligados ao carbono terciário são:",
    op: ["etil, n-propil e t-butil", "etil, n-propil e s-butil", "metil, etil e n-propil", "metil e 3-hexil", "etil, n-propil e isobutil"], c: 0, m3d: [[{ n: 6, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 2, tam: 1 }, { pos: 3, tam: 2 }] }, "O composto da questão"]],
    ex: "O carbono terciário (CH) está ligado a um n-propil (CH₂CH₂CH₃), a um etil (CH₂CH₃) e a um terc-butil (C(CH₃)₃). Nome sistemático do terc-butil: 2-metilpropan-2-il." },
  { id: "q2", fonte: "UFF-RJ", p: "O limoneno, hidrocarboneto cíclico insaturado do aroma da laranja e do limão, é denominado:",
    op: ["1-metil-4-(isopropenil)cicloexeno", "1-metil-2-(4-propenil)cicloexeno", "1-(isopropenil)-4-metil-cicloexeno", "1-metil-4-(1-propenil)cicloexeno", "1-(isopropenil)-4-metil-3-cicloexeno"], c: 0,
    ex: "A alternativa a está certa na nomenclatura usual dos livros. Na escrita atual da IUPAC, o nome é 1-metil-4-(prop-1-en-2-il)ciclo-hex-1-eno." },
  { id: "q3", fonte: "Capítulo 10", p: "O composto 2-metilpent-2-eno tem fórmula molecular:", op: ["C₆H₁₀", "C₅H₁₂", "C₆H₁₂", "C₅H₁₀", "C₅H₈"], c: 2, m3d: [[{ n: 5, lig: "en", pos: 2, ramos: [{ pos: 2, tam: 1 }] }, "2-metilpent-2-eno"]],
    ex: "Cadeia de 5 carbonos + 1 do metil = 6 carbonos, com uma dupla: CₙH₂ₙ = C₆H₁₂." },
  { id: "q4", fonte: "Capítulo 10", p: "Qual é o nome dos compostos C(CH₃)₄ e H₃C–CH₂–CH₂–CH₂–CH₃?", op: ["2,2-dimetilpropano e pentano", "tetrametilmetano e pentano", "neopentano e butano", "2-metilbutano e pentano"], c: 0, m3d: [[{ n: 3, lig: "an", ramos: [{ pos: 2, tam: 1 }, { pos: 2, tam: 1 }] }, "2,2-dimetilpropano"], [{ n: 5, lig: "an" }, "Pentano"]],
    ex: "C(CH₃)₄: cadeia principal de 3 carbonos com dois metil no carbono 2, o 2,2-dimetilpropano. O segundo é o pentano. Os dois são isômeros, C₅H₁₂." },
  { id: "q5", fonte: "Capítulo 10", m3d: [[{ n: 5, lig: "en", pos: 2, ramos: [{ pos: 2, tam: 1 }] }, "2-metilpent-2-eno"]], p: "Forme a estrutura do 2-metilpent-2-eno. Qual é a fórmula condensada correta?", op: ["H₃C–C(CH₃)=CH–CH₂–CH₃", "H₃C–CH(CH₃)–CH=CH–CH₃", "H₂C=C(CH₃)–CH₂–CH₂–CH₃", "H₃C–C(CH₃)=C=CH–CH₃"], c: 0,
    ex: "Cadeia de 5 carbonos com a dupla entre C2 e C3 e o metil no C2: H₃C–C(CH₃)=CH–CH₂–CH₃, como na resposta do capítulo." }
];

/* Revisão científica do capítulo: o que o jogo digital corrige ou atualiza (precisa do aval do autor) */
export const REVISAO = [
  { onde: "1ª etapa, item 1.2 e Figura 06", original: "“2-propeno ou prop-2-eno”", digital: "<b>propeno</b> (ou prop-1-eno)",
    porque: "A figura mostra CH₃–CH=CH₂. Numerando pela ponta mais próxima da dupla, ela começa no carbono 1. No propeno o número nem é preciso, porque só existe uma posição possível para a dupla." },
  { onde: "Procedimento físico e 1ª etapa", original: "“Para formar as 02 (duas) roletas” e “utilizando 04 (quatro) Roletas”", digital: "três roletas",
    porque: "O jogo tem três roletas (Apêndices B, C e D). Na 1ª etapa usam-se as roletas 01 e 02; na 2ª, as três." },
  { onde: "Regra", original: "“O jogo é constituído em três etapas”", digital: "duas etapas",
    porque: "O capítulo descreve duas etapas (cadeias normais e cadeias ramificadas)." },
  { onde: "Roleta 03", original: "“radical”", digital: "“ramificação (radical)”",
    porque: "O termo atual é substituinte ou ramificação; “radical” hoje indica uma espécie com elétron desemparelhado. O jogo mostra os dois termos." }
];
