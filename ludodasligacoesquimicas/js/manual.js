/* Ludo das Ligações Químicas · manual do jogo, glossário interativo e acessibilidade */
import { esc } from "./util.js";
import { pecaSVG, simbolo } from "./desenho.js";
import { BASES, INFO } from "./tabuleiro.js";
import { CATEGORIAS } from "./cartas.js";

const GLOSSARIO = [
  ["BQ", "Base Química", "O quadrante de cada cor, onde as quatro peças começam e para onde voltam quando são capturadas. Para sair, é preciso tirar 1 ou 6 no dado."],
  ["TQ", "Torre Química", "No jogo de papel, cada peça é chamada de Torre Química. Quando duas peças da mesma cor param na mesma casa, elas viram uma torre (na tela, a peça dupla com o selo “2”): ninguém passa por ela, nem a própria cor."],
  ["CQ", "Casa de Questão", "As casas com o ponto de interrogação. Quem para numa delas responde a uma carta sobre ligações químicas. São 16, quatro em cada braço do tabuleiro."],
  ["RB", "Rei da Base", "Quem joga com uma base. No modo clássico, o Rei da Base dono do braço onde a peça parou lê a carta e diz se a resposta está certa."],
  ["AS", "Área de Segurança", "As cinco casas coloridas que levam ao centro. Só a própria cor entra. Ali a peça fica protegida da Onda Eletromagnética."],
  ["ZF", "Zona Final", "O centro do tabuleiro. Da Área de Segurança, só se entra nela com o número exato; com mais, a peça “bate e volta”."],
  ["ZIQ", "Zona de Isolamento Químico", "Onde a peça conclui o percurso, no triângulo da sua cor. Vence quem levar as quatro peças para lá primeiro."]
];
const REGRAS = [
  ["Começo", "De 2 a 4 bases, uma pessoa (ou dupla) por base. Quem começa sai por sorteio ou pelo maior número no dado. As jogadas seguem o sentido horário: azul, roxo, vermelho e verde."],
  ["Sair da Base Química", "Só com 1 ou 6. A peça vai para a casa com a coroa da sua cor. O 6 dá outro lance; o 1 tira a peça, mas não dá outro lance. Se a casa de saída estiver ocupada, não dá para tirar outra peça."],
  ["O 6", "Sempre dá direito a jogar outra vez, quantas vezes vier o 6, mesmo quando não há jogada."],
  ["Andar", "A peça anda no sentido horário o número do dado. Quando houver mais de uma jogada, quem joga escolhe. As peças que podem andar ficam destacadas, e a casa de chegada aparece antes de confirmar."],
  ["Onda Eletromagnética (captura)", "Quem para na casa de uma peça adversária a manda de volta à Base Química. Não vale capturar quem está numa casa de saída (com coroa) nem quem está na Área de Segurança. O nome é uma metáfora do jogo: não é uma simulação do fenômeno físico."],
  ["Torres Químicas", "Duas peças da mesma cor na mesma casa formam uma torre. Ela bloqueia a passagem de todos, tem no máximo duas peças e não se forma nas casas de saída. A torre não anda, a não ser para capturar outra torre na distância exata do dado. Peça sozinha não captura torre. Andar com uma das peças desfaz a torre. As torres podem ser desligadas antes da partida."],
  ["Área de Segurança e Zona Final", "Depois de uma volta, a peça entra na sua Área de Segurança. Para chegar à Zona Final é preciso o número exato. Com mais, a peça vai até o centro e volta o que sobrou (bate e volta)."],
  ["Casas de Questão", "Quem para numa CQ responde a uma carta. A consequência depende da categoria da carta."],
  ["Fim", "Vence quem levar as quatro peças à Zona de Isolamento Químico. A partida segue até definir as outras colocações."]
];

export function montar(el){
  el.innerHTML = `<section class="pagina"><h1>Manual do jogo</h1><p class="lead">As regras são as do jogo de papel. O motor do jogo confere cada jogada, então não dá para fazer um movimento proibido.</p>
  <h2>As quatro Bases Químicas</h2><ul class="bases-l">${BASES.map(b => `<li style="--c:${INFO[b].cor}"><span class="pl-peca">${pecaSVG(b)}</span><b>${INFO[b].nome}</b>: símbolo ${INFO[b].forma}, textura de ${INFO[b].textura}.</li>`).join("")}</ul>
  <p class="mini">Cada base tem cor, símbolo e textura: dá para jogar sem distinguir as cores.</p>
  <h2>Regras</h2>${REGRAS.map(([t, x]) => `<details class="regra"><summary>${esc(t)}</summary><p>${esc(x)}</p></details>`).join("")}
  <h2>Categorias das cartas</h2><table class="tabela"><caption>O que acontece depois da resposta</caption><thead><tr><th scope="col">Categoria</th><th scope="col">Nível</th><th scope="col">Se acertar</th><th scope="col">Se errar</th></tr></thead>
  <tbody>${Object.values(CATEGORIAS).map(c => `<tr><th scope="row">${c.nome}</th><td>${c.nivel}</td><td>Avança ${c.acerto === 1 ? "uma casa" : "duas casas"}</td><td>${c.erro === 0 ? "Fica na mesma casa" : c.erro === -1 ? "Volta uma casa" : "Fica uma rodada sem jogar (no modo inclusivo: atividade de recuperação)"}</td></tr>`).join("")}</tbody></table>
  <p class="mini">Avançar depois da carta segue as regras de sempre (pode capturar, formar torre ou parar numa torre). Voltar só acontece se a casa de trás estiver livre.</p>
  <h2 id="glossario">Glossário do tabuleiro</h2><div class="glossario">${GLOSSARIO.map(([s, n, x]) => `<details class="gl"><summary><abbr title="${esc(n)}">${s}</abbr> <span>${esc(n)}</span></summary><p>${esc(x)}</p></details>`).join("")}</div>
  <h2 id="acessibilidade">Acessibilidade</h2><ul>
    <li>Tudo funciona pelo teclado: Tab chega ao dado, às peças que podem andar e à lista de jogadas; Enter confirma.</li>
    <li>Cada jogada é narrada para leitores de tela, e o botão <b>Situação</b> mostra onde está cada peça, em texto.</li>
    <li>As cartas têm botão para ouvir, dica opcional e nenhum tempo marcado.</li>
    <li>Em <b>Aparência e som</b>, no topo: modo claro, escuro e alto contraste, sons (começam desligados), animações e o modo com menos estímulos.</li>
    <li>O botão ♿ muda o tamanho da letra, o contraste e o movimento, lê em voz alta e abre Libras.</li>
    <li>O modo inclusivo troca “fica uma rodada sem jogar” por uma atividade de recuperação. Ninguém precisa informar diagnóstico, e usar esses recursos não tira pontos.</li>
  </ul></section>`;
}
