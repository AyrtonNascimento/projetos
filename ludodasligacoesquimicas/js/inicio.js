/* Ludo das Ligações Químicas · início */
import { esc, guardado } from "./util.js";
import { tabuleiroSVG } from "./desenho.js";
import { xp, nivel } from "./xp.js";
import { preencher } from "./offline.js";
import { CARTAS } from "./cartas.js";

export function montar(el, ctx){
  const salva = guardado("partida", null), t = xp(ctx.P), nv = nivel(t), corr = CARTAS.filter(c => c.correcao).length;
  el.innerHTML = `<section class="pagina inicio">
    <div class="heroi"><div class="heroi-txt"><p class="sobretit">Jogo de tabuleiro digital · GEPTEC</p><h1>Ludo das Ligações Químicas</h1>
      <p class="lema">Cada jogada, uma ligação. Cada desafio, uma aprendizagem.</p>
      <p>O Ludo do jogo de papel do Prof. Ayrton Nascimento (JODEQ), agora no celular e no computador, num Tabuleiro Atômico de 4, 5 ou 6 Bases Químicas, com Torres Químicas, a Onda Eletromagnética e as Casas de Questão com cartas de ligações químicas.</p>
      <p class="heroi-bts">${salva && !salva.E?.fim ? `<a class="bt grande" href="#/jogar/continuar">Continuar a partida</a> <a class="bt sec" href="#/jogar/nova">Nova partida</a>` : `<a class="bt grande" href="#/jogar/nova">Jogar agora</a>`} <a class="bt sec" href="#/manual">Como jogar</a> <a class="bt sec" href="#/sala">Jogar com amigos</a> <a class="bt sec" href="#/aprender">Estudar</a></p>
      <p data-instalar hidden></p></div>
      <div class="heroi-tab" aria-hidden="true">${tabuleiroSVG().replace(/role="img"[^>]*>/, ">").replace(/<title[\s\S]*?<\/desc>/, "")}</div></div>
    <div class="cartoes">
      <article class="cartao"><h2>De 2 a 6 bases</h2><p>Escolha o tabuleiro de 4, 5 ou 6 bases e jogue sozinho contra o computador (fácil ou estratégico), com colegas no mesmo aparelho ou em duplas, até 12 pessoas.</p></article>
      <article class="cartao"><h2>As regras do jogo de papel</h2><p>Saída com 1 ou 6, o 6 dá outro lance, captura, Área de Segurança, “bate e volta” e Torres Químicas (que dá para desligar). O motor confere cada jogada.</p></article>
      <article class="cartao"><h2>${CARTAS.length} cartas revisadas</h2><p>As 36 cartas do jogo de papel, 12 de ligações covalentes do GT de Jogos e 30 novas. ${corr} cartas tiveram correção, com o texto original, a justificativa e a referência.</p></article>
      <article class="cartao"><h2><a href="#/aprender">Aprender</a></h2><p>Onze módulos, do átomo às teorias da ligação, com exemplos resolvidos e exercícios. A carta errada no jogo indica o módulo para estudar.</p></article>
      <article class="cartao"><h2><a href="#/desafio">Desafios</a></h2><p>Mais de 600 questões em cinco níveis, do Iniciante ao Especialista: treine com dicas ou encare o Desafio Científico. O professor cria, importa e exporta as próprias questões no <a href="#/banco">banco de questões</a>. Em grupo, joguem o modo Cooperativo.</p></article>
      <article class="cartao"><h2><a href="#/aventura">Aventura</a></h2><p>Oito mundos, do Reino dos Átomos à Zona de Isolamento Químico, com três fases cada e até 72 estrelas. As questões do banco também podem cair nas Casas de Questão do tabuleiro.</p></article>
      <article class="cartao"><h2><a href="#/turmas">Turmas e aula ao vivo</a></h2><p>Quem dá aula cria a turma, passa tarefas e avaliações e acompanha o progresso. Na <a href="#/aula">aula ao vivo</a>, a turma responde, monta fórmulas em grupo, recebe cartas e desenha no mesmo quadro.</p></article>
      <article class="cartao"><h2><a href="#/lab">LabLigações</a></h2><p>Tabela periódica, formação de íons, construtor de Lewis, cristal, mar de elétrons e experimentos de condutividade e solubilidade.</p></article>
      <article class="cartao"><h2><a href="#/universo">Universo em 3D, RA e RV</a></h2><p>O Tabuleiro Atômico em 3D, com as quatro ligações sobre as bases, a bancada do LABQUIM e as <a href="#/moleculas">47 moléculas</a>. Imprima os <a href="#/cartoesra">cartões de RA</a> para a turma.</p></article>
      <article class="cartao"><h2>Clássico ou automático</h2><p>No modo clássico, o Rei da Base lê a pergunta e diz se a resposta está certa. No automático, o sistema mostra as alternativas, corrige e explica.</p></article>
    </div>
    <div class="faixa"><p><b>Seu nível:</b> ${esc(nv.nome)} · ${t} XP. ${nv.prox ? `Faltam ${nv.falta} XP para ${esc(nv.prox)}.` : ""} O XP vem das cartas acertadas e da recuperação, nunca da vitória ou da sorte no dado. <a href="#/desempenho">Meu desempenho</a></p></div>
  </section>`;
  preencher(el.querySelector("[data-instalar]"));
}
