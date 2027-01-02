/* Ludo das Ligações Químicas · manual do jogo, glossário interativo e acessibilidade */
import { esc } from "./util.js";
import { pecaSVG, simbolo } from "./desenho.js";
import { TODAS, INFO } from "./tabuleiro.js";
import { CATEGORIAS } from "./cartas.js";
import { ESPECIAIS, MAO, METAFORA, cartaHTML } from "./especiais.js";

const GLOSSARIO = [
  ["BQ", "Base Química", "O círculo de cada cor, entre dois orbitais, onde as quatro peças começam e para onde voltam quando são capturadas. Para sair, é preciso tirar 1 ou 6 no dado."],
  ["TQ", "Torre Química", "No jogo de papel, cada peça é chamada de Torre Química. Quando duas peças da mesma cor param na mesma casa, elas viram uma torre (na tela, a peça dupla com o selo “2”): ninguém passa por ela, nem a própria cor."],
  ["CQ", "Casa de Questão", "As casas com o ponto de interrogação. Quem para numa delas responde a uma carta sobre ligações químicas. São quatro em cada orbital: 16, 20 ou 24, conforme o tabuleiro tenha 4, 5 ou 6 bases."],
  ["RB", "Rei da Base", "Quem joga com uma base. No modo clássico, o Rei da Base dono do orbital onde a peça parou lê a carta e diz se a resposta está certa."],
  ["AS", "Área de Segurança", "As cinco casas coloridas no eixo do orbital, que levam ao núcleo. Só a própria cor entra. Ali a peça fica protegida da Onda Eletromagnética."],
  ["ZF", "Zona Final", "O núcleo do átomo, no centro do tabuleiro. Da Área de Segurança, só se entra nela com o número exato; com mais, a peça “bate e volta”."],
  ["ZIQ", "Zona de Isolamento Químico", "Onde a peça conclui o percurso, no setor da sua cor, dentro do núcleo. Vence quem levar as quatro peças para lá primeiro."]
];
const REGRAS = [
  ["O Tabuleiro Atômico", "O tabuleiro é um átomo: o núcleo é a Zona Final e cada base tem um orbital, por onde passa o percurso. Antes da partida, escolha o tabuleiro de 4, 5 ou 6 bases (52, 65 ou 78 casas). Cada base tem 13 casas do percurso, 5 de Área de Segurança e 4 Casas de Questão."],
  ["Começo", "De 2 bases até o número de bases do tabuleiro, uma pessoa (ou dupla) por base. Quem começa sai por sorteio ou pelo maior número no dado. As jogadas seguem o sentido horário: azul, roxo, vermelho, laranja (5 e 6 bases), verde e amarelo (6 bases)."],
  ["Sair da Base Química", "Só com 1 ou 6. A peça vai para a casa com a coroa da sua cor. O 6 dá outro lance; o 1 tira a peça, mas não dá outro lance. Se a casa de saída estiver ocupada, não dá para tirar outra peça."],
  ["O 6", "Sempre dá direito a jogar outra vez, quantas vezes vier o 6, mesmo quando não há jogada."],
  ["Andar", "A peça anda no sentido horário o número do dado. Quando houver mais de uma jogada, quem joga escolhe. As peças que podem andar ficam destacadas, e a casa de chegada aparece antes de confirmar."],
  ["Onda Eletromagnética (captura)", "Quem para na casa de uma peça adversária a manda de volta à Base Química. Não vale capturar quem está numa casa de saída (com coroa) nem quem está na Área de Segurança. O nome é uma metáfora do jogo: não é uma simulação do fenômeno físico."],
  ["Torres Químicas", "Duas peças da mesma cor na mesma casa formam uma torre. Ela bloqueia a passagem de todos, tem no máximo duas peças e não se forma nas casas de saída. A torre não anda, a não ser para capturar outra torre na distância exata do dado. Peça sozinha não captura torre. Andar com uma das peças desfaz a torre. As torres podem ser desligadas antes da partida."],
  ["Área de Segurança e Zona Final", "Depois de uma volta, a peça entra na sua Área de Segurança. Para chegar à Zona Final é preciso o número exato. Com mais, a peça vai até o centro e volta o que sobrou (bate e volta)."],
  ["Bônus de 10 casas", "Quem captura uma peça adversária (no lance do dado ou no avanço depois de acertar uma carta) ou leva uma peça à Zona Final escolhe uma peça sua, do percurso ou da Área de Segurança, para avançar 10 casas. Valem as regras de sempre: as torres bloqueiam, pode haver captura e, na Zona Final, o bate e volta. O bônus não abre carta. Se nenhuma peça puder avançar, o bônus se perde. Uma jogada dá um bônus só; se o próprio bônus capturar, vem outro. É uma regra do GEPTEC e dá para desligar antes da partida."],
  ["Equipes de duas bases", "Opcional, com todas as bases de um tabuleiro de 4 ou 6: as bases opostas são parceiras. Quem leva as quatro peças à Zona Final continua no jogo, lança o dado na própria vez e move as peças da parceira, para reforçar a vitória da equipe. A equipe vence quando as oito peças chegam à Zona Final."],
  ["Casas de Questão", "Quem para numa CQ responde a uma carta do Rei da Base dono do orbital. A consequência depende da categoria da carta. As bases laranja e amarela usam as Partes 1, 2 e 4, porque a Parte 3 do jogo de papel só tem as quatro cores originais."],
  ["Fim", "Vence quem levar as quatro peças à Zona de Isolamento Químico. A partida segue até definir as outras colocações."]
];

export function montar(el){
  el.innerHTML = `<section class="pagina"><h1>Manual do jogo</h1><p class="lead">As regras são as do jogo de papel. O motor do jogo confere cada jogada, então não dá para fazer um movimento proibido.</p>
  <h2>As Bases Químicas</h2><p class="mini">No tabuleiro de 4 bases: azul, roxa, vermelha e verde. O de 5 acrescenta a laranja; o de 6, a laranja e a amarela.</p><ul class="bases-l">${TODAS.map(b => `<li style="--c:${INFO[b].cor}"><span class="pl-peca">${pecaSVG(b)}</span><b>${INFO[b].nome}</b>: símbolo ${INFO[b].forma}, textura de ${INFO[b].textura}.</li>`).join("")}</ul>
  <p class="mini">Cada base tem cor, símbolo e textura: dá para jogar sem distinguir as cores.</p>
  <h2>Regras</h2>${REGRAS.map(([t, x]) => `<details class="regra"><summary>${esc(t)}</summary><p>${esc(x)}</p></details>`).join("")}
  <h2>Categorias das cartas</h2><table class="tabela"><caption>O que acontece depois da resposta</caption><thead><tr><th scope="col">Categoria</th><th scope="col">Nível</th><th scope="col">Se acertar</th><th scope="col">Se errar</th></tr></thead>
  <tbody>${Object.values(CATEGORIAS).map(c => `<tr><th scope="row">${c.nome}</th><td>${c.nivel}</td><td>Avança ${c.acerto === 1 ? "uma casa" : "duas casas"}</td><td>${c.erro === 0 ? "Fica na mesma casa" : c.erro === -1 ? "Volta uma casa" : "Fica uma rodada sem jogar (no modo inclusivo: atividade de recuperação)"}</td></tr>`).join("")}</tbody></table>
  <p class="mini">Avançar depois da carta segue as regras de sempre (pode capturar, formar torre ou parar numa torre). Voltar só acontece se a casa de trás estiver livre.</p>
  <h2 id="especiais">Cartas especiais (modo expandido)</h2>
  <p>Opcionais: só entram quando a partida liga “Cartas especiais” em Jogar. O modo clássico não muda. Quem acerta uma Casa de Questão ganha uma carta especial do baralho especial (duas de cada uma das ${Object.keys(ESPECIAIS).length}), até ${MAO} na mão.
  Cada base usa no máximo uma carta por vez, antes de lançar o dado; a Segunda Chance é usada ao errar uma Casa de Questão. Avançar com uma carta especial segue as regras de sempre (torres bloqueiam, pode capturar), mas não abre Casa de Questão nem dá o bônus de 10 casas.
  Nas cartas com atividade, dá para guardar a carta de volta antes de responder. O computador recebe e usa só Escudo Químico, Energia de Ligação, Catalisador e Segunda Chance. No modo inclusivo, quando o erro já abre a recuperação, a Segunda Chance não é oferecida nessa jogada. Por enquanto, as cartas especiais valem nas partidas no mesmo aparelho (ainda não na sala entre amigos).</p>
  <p class="faixa">${esc(METAFORA)}</p>
  <div class="esp-grade">${Object.keys(ESPECIAIS).map(k => cartaHTML(k)).join("")}</div>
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
