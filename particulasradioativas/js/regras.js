/* RadioLab 3D · regras (V2.0). O jogo físico não tinha regras escritas: as regras abaixo são uma adaptação,
   registrada como tal (decisão de 31/12/2026), para jogar com as cartas na mesa ou no aparelho. */
import { esc } from "../../geometriamolecular/js/util.js";
import { MODOS, NIVEIS } from "./partida.js";
import { EMISSOES } from "./baralho.js";

const ETAPAS = ["Sortear ou escolher a série radioativa.", "Ver o radionuclídeo inicial.", "Ver o nuclídeo final.", "Dar um palpite: quantas α e quantas β⁻?",
  "Escolher as cartas de emissão.", "Calcular a mudança em A e em Z.", "Identificar o núcleo que se formou.", "Escrever a equação nuclear.", "Organizar a cadeia de decaimentos.",
  "Conferir a conservação de A e de Z.", "Reconhecer as ramificações.", "Comparar com a série conhecida.", "Receber o retorno.", "Ver as transformações em 3D.", "Registrar o resultado."];

export function montar(el){
  el.innerHTML = `
  <div class="cab"><h1>Regras do jogo</h1><p>O jogo físico <b>Partículas Radioativas</b> (Ayrton Matheus da Silva Nascimento, 2025) não trazia regras escritas.
  As regras abaixo são uma <b>adaptação</b> feita para a versão digital. Elas servem para jogar no aparelho e também com as cartas impressas na mesa.</p></div>

  <section class="painel prosa"><h2>Corrida das Séries (com as cartas na mesa)</h2>
    <p><b>Para 2 a 4 jogadores ou grupos.</b> Separe as cartas em dois montes: núcleos e emissões. Embaralhe o monte de emissões.</p>
    <ol>
      <li>Cada jogador recebe a carta do início de uma série (U-238, U-235 ou Th-232) e 5 cartas de emissão.</li>
      <li>Na sua vez, jogue uma carta de emissão sobre o seu núcleo. Diga em voz alta a conta: o que acontece com A e com Z.</li>
      <li>Se a conta der o núcleo que vem a seguir na série, pegue a carta desse núcleo e ponha por cima. Compre uma emissão nova.</li>
      <li>Se a emissão não for a que o núcleo faz, a jogada não vale: a carta volta para o fim do monte e você passa a vez.</li>
      <li>A carta <b>γ</b> só vale sobre um núcleo metaestável, como o Pa-234m: ela não muda A nem Z, só tira o excesso de energia.</li>
      <li>Quem errar a conta em voz alta e for corrigido pelos colegas volta a carta e perde a vez.</li>
      <li>Vence quem chegar primeiro ao chumbo estável do fim da sua série (Pb-206, Pb-207 ou Pb-208). No fim, todos conferem: A e Z se conservam?</li>
    </ol>
    <p class="dica">No aparelho, o modo <b>Cadeia radioativa</b> faz essa mesma corrida contra o tempo, e o RadioLab confere cada conta.</p>
  </section>

  <section class="painel"><h2>As três cartas de emissão</h2><ul class="ct-regra">${Object.values(EMISSOES).map(e => `<li><span class="em em-${e.tipo === "gama" ? "gama" : e.tipo}"><i>${e.simbolo}</i>${esc(e.nome)}</span>
    ΔA = ${e.dA}, ΔZ = ${e.dZ > 0 ? "+" : ""}${e.dZ}. ${esc(e.explica)}</li>`).join("")}</ul></section>

  <section class="painel"><h2>As 15 etapas de uma partida</h2><ol class="ct-etapas">${ETAPAS.map(t => `<li>${esc(t)}</li>`).join("")}</ol>
    <p class="dica">Fora do tutorial, o RadioLab não mostra a solução antes da sua tentativa.</p></section>

  <section class="painel"><h2>Modos</h2><ul class="ct-modos">${MODOS.map(m => `<li><b>${m.icone || "•"} ${esc(m.nome)}</b>${m.v ? ` <small class="breve-v">em desenvolvimento, entra na ${m.v}</small>` : ""}: ${esc(m.sobre)}</li>`).join("")}</ul></section>

  <section class="painel"><h2>Níveis</h2><ul class="ct-modos">${NIVEIS.map(n => `<li><b>${esc(n.nome)}</b>${n.v ? ` <small class="breve-v">em desenvolvimento, entra na ${n.v}</small>` : ""}: ${esc(n.sobre)}</li>`).join("")}</ul></section>

  <section class="painel prosa"><h2>Pontos e ajudas</h2>
    <p>Cada rodada vale até <b>10 pontos</b>. Cada erro tira 2 e cada ajuda tira 3, mas a rodada nunca vale menos de 2: quem chega ao fim sempre ganha alguma coisa.
    O modo Aprender a jogar não conta pontos.</p>
    <p>Há três ajudas, uma de cada vez: o <b>conceito</b>, a <b>conta</b> e um <b>exemplo</b> resolvido. Quando você erra, o retorno diz em que parte foi o erro
    (número de massa, número atômico, carga, tipo de emissão, ordem, gama ou identificação do núcleo).</p>
    <p>Depois de três acertos de primeira, o RadioLab sugere subir de nível. Depois de três rodadas difíceis, sugere descer. Quem decide é você.</p>
  </section>
  <p class="linha"><a class="btn" href="#/jogar">▶ Jogar</a> <a class="btn" href="#/cartas">🃏 Ver as cartas</a></p>`;
}
