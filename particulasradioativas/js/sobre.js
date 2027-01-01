/* RadioLab 3D · Sobre: autoria, material original, correções das cartas, fontes, Linhas de Pesquisa, privacidade e versões. */
import { esc } from "../../geometriamolecular/js/util.js";
import { verso } from "./verso.js";
import { VERSOES } from "./inicio.js";

export const CORRECOES = [
  ["C1", "As duas cartas de Pb-212 trazem Z = 84.", "O chumbo tem Z = 82."],
  ["C2", "A carta preta do fim da série do tório traz Pb-212.", "O fim estável é o Pb-208 (Z = 82)."],
  ["C3", "As cartas pretas do fim da série do U-235 trazem Po-211.", "O fim estável é o Pb-207 (Z = 82)."],
  ["C4", "Faltam nuclídeos nas séries do tório e do U-235.", "Entram Po-212, Tl-208 e Pb-208; Tl-207 e Pb-207 (o Bi-211 decai quase todo por α, 99,724 %, até o Tl-207)."],
  ["C5", "A série do neptúnio-237 não tem cartas.", "A versão digital cria a série, do Np-237 ao Bi-209, com o caminho estendido até o Tl-205."],
  ["C6", "A fica no canto superior direito da carta e Z no inferior esquerdo.", "Na notação usual, A e Z ficam os dois à esquerda do símbolo. A carta original é mantida no registro histórico."],
  ["C7", "O verso usa o trevo de risco radiológico.", "A versão digital tem um verso novo, sem o trevo; o original fica só no registro histórico."],
  ["C8", "A carta Pa-234 de P1 ocupa o lugar do protactínio da série do U-238.", "Na série, o Th-234 decai (β⁻) quase sempre para o estado metaestável Pa-234m, que dá o U-234. A carta digital é a do Pa-234m; o Pa-234 (estado fundamental) aparece como ramificação (0,16 %, por TI). Aprovada pela coordenação em 31/12/2026."]
];

export function montar(el, ctx){
  const D = ctx.D;
  el.innerHTML = `
  <div class="cab"><h1>Sobre o RadioLab 3D</h1><p>Do núcleo instável à estabilidade: descubra, transforme e aprenda.</p></div>
  <div class="prosa">
    <h2>O jogo original</h2>
    <p>O RadioLab 3D é a versão digital do jogo de cartas <b>Partículas Radioativas</b>, criado em 2025 por <b>Ayrton Matheus da Silva Nascimento</b>. São 80 cartas: 48 de radionuclídeo e 32 de emissão (12 α em vermelho, 12 β⁻ em azul e 8 γ em amarelo), em sete pranchas de impressão (três de frente das cartas de radionuclídeo, uma das cartas de emissão e três de verso).</p>
    <p>As cartas não trazem as regras escritas. Por isso, as <a href="#/regras">regras da versão digital</a> (V2.0) são uma adaptação a partir das orientações do projeto e ficam registradas como adaptação, até que a coordenação indique o manual do jogo físico.</p>
    <h2>Correções das cartas</h2>
    <p>As correções abaixo foram conferidas na base científica e aprovadas pela coordenação em 31/12/2026. Elas valem para as cartas digitais; as cartas originais ficam guardadas como estão, como registro histórico.</p>
    <ul class="corr">${CORRECOES.map(([c, a, b]) => `<li><b>${c}.</b> ${esc(a)} <b>Na versão digital:</b> ${esc(b)}</li>`).join("")}</ul>
    <h2>O verso das cartas</h2>
    <div class="versos"><figure>${verso({ largura: 180 })}<figcaption>O verso novo da versão digital: uma escada de decaimentos α e β⁻ até um núcleo estável.</figcaption></figure>
      <p style="flex:1 1 280px">O verso original usa o trevo de risco radiológico. Como as atividades do RadioLab são seguras, o símbolo não aparece na versão digital (decisão de 31/12/2026). O original continua no registro histórico do material.</p></div>
    <h2>De onde vêm os dados</h2>
    <p>Todos os ${D.nuclideos.length} nuclídeos vêm do <a href="https://www-nds.iaea.org/relnsd/vcharthtml/VChartHTML.html" target="_blank" rel="noopener">IAEA LiveChart of Nuclides</a>, da Seção de Dados Nucleares da Agência Internacional de Energia Atômica, que publica os dados avaliados do ENSDF. A consulta foi feita em 31/12/2026, e o arquivo de origem está guardado junto com a plataforma (<code>dados/fontes/</code>). Cada ficha traz a data de corte da avaliação e o link para o dado bruto.</p>
    <p>Nada foi completado de cabeça: quando a fonte não tem um valor, a ficha não mostra o valor. Todos os registros estão como <b>a revisar</b> até a revisão científica, que o administrador registra na ficha de cada nuclídeo, com histórico.</p>
    <p>${esc(D.fonte.reuso)}</p>
    <h2>Como o motor faz as contas</h2>
    <p>Para α e β⁻: α = (A inicial − A final) ÷ 4 e β⁻ = Z final − Z inicial + 2α. A resposta só vale com números inteiros e não negativos. A emissão γ não muda A nem Z; por isso, só com A e Z, a quantidade de γ é sempre: <i>não é possível determinar com os dados fornecidos</i>. E uma conta que fecha não basta: o motor também procura, na base, uma cadeia de decaimentos que exista de verdade.</p>
    <h2>Linhas de Pesquisa do GEPTEC</h2>
    <ul><li>Linha 1: Tecnologias Educacionais e Jogos.</li><li>Linha 3: Experimentação Científica e Tecnológica.</li><li>Linha 4: Recursos Didáticos e Inovação Pedagógica.</li></ul>
    <h2>Privacidade</h2>
    <p>O RadioLab usa o login do portal GEPTEC. Ele guarda na sua conta o seu progresso: os nuclídeos que você abriu, as unidades, as partidas, as conquistas, os resultados das avaliações, os minutos de uso e quantas vezes você abriu o 3D, a RA e a RV. Nenhum dado é enviado a outros serviços.</p>
    <p><b>Turmas (V9.0).</b> Se você entrar numa turma, quem a conduz passa a ver o seu nome e esse resumo do progresso, além dos ajustes do ♿ que você liga. Não vê o texto das suas hipóteses e reflexões nem o tipo de deficiência. Na aula ao vivo, os colegas só veem o seu nome se você escolher; quem conduz sempre vê. Você pode sair da turma e da aula quando quiser. O perfil de professor depende de aprovação do administrador, e cada permissão é conferida no servidor.</p>
    <h2>Versões</h2>
    <ul>${VERSOES.map(([v, t, d, f]) => `<li><b>${v}</b> · ${esc(t)}: ${esc(d)}${f ? " <b>(no ar)</b>" : ""}</li>`).join("")}</ul>
    <p class="dica">GEPTEC – IFAL Campus Batalha. Versão 1.0, de 31/12/2026.</p>
  </div>`;
}
