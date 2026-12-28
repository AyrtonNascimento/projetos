/* Roletas do NOX · fontes, o que é original e o que é novo, pontos a confirmar, privacidade e o que ainda não existe */
import { CARTAS, DISTINTAS, correcao, htmlDe } from "./nox/cartas.js";
import { sinal } from "./nox/quimica.js";
import { EXTRAS } from "./nox/extras.js";

/* pontos em que os documentos do jogo não combinam, ou não dizem; a decisão é da autoria */
export const CONFIRMAR = [
  ["Tentativas", "Uma parte fala em até três tentativas; as outras não falam.", "Três no individual e uma na dupla e nos grupos. Dá para mudar."],
  ["Verdes e vermelhas", "As duas cores trazem as mesmas 24 perguntas.", "Mantidas iguais."],
  ["Nome do jogo", "Roleta do NOX, Roletas do NOX e Roletas do NOx.", "Roletas do NOX."],
  ["Nome do mago", "O texto diz que Reducery é “redução” em latim.", "Dizemos só que o nome lembra redução: em latim, a palavra é reductio."],
  ["Compra com elétrons", "O texto pergunta o que se pode comprar, sem resposta.", "Os elétrons são só pontos."]
];
export function montar(el){
  const corr = CARTAS.filter(c => c.corrigida && c.cor !== "vermelho");
  el.innerHTML = `<div class="cab"><h1>Sobre e fontes</h1></div><div class="painel sob">
  <h2>O que é o jogo</h2><p>Roletas do NOX é um jogo digital para aprender a descobrir o número de oxidação de substâncias simples, íons e compostos. Esta é a versão 2.0, feita no GEPTEC a partir dos documentos do jogo original.</p>
  <h2>O que é original e o que é novo</h2><ul>
    <li><b>Do jogo original:</b> as três roletas e a roleta de oito divisões; as ${CARTAS.length} cartas; o mago Reducery; o baú de elétrons; os pontos; as perguntas 2x e 3x; Passa a vez, BOOM e Gire novamente.</li>
    <li><b>Criado para a versão 2.0:</b> a roda em 3D, o Reducery em 3D, as dicas em três níveis, a resolução de cada carta, a dupla e os grupos na mesma tela, o fim por rodadas ou por meta, a calculadora, a tabela, as conquistas, a parte conceitual (Aprender), os níveis 4 e 5, as seis roletas temáticas e o uso sem internet. As figuras de explosão foram redesenhadas em vetor. O baú não ficar negativo também é sugestão da plataforma.</li></ul>
  <h2>Cartas corrigidas</h2><p>Conferimos as ${CARTAS.length} respostas pela soma dos NOX. Sete respostas e quatro fórmulas impressas não fecham. No jogo vale a forma corrigida, com a confirmação da coordenação. As quatro fórmulas aparecem nas cartas verdes e nas vermelhas.</p>
    <div class="tab-x" tabindex="0" role="region" aria-label="Cartas corrigidas"><table class="tab"><thead><tr><th scope="col">Carta</th><th scope="col">No jogo</th><th scope="col">O que mudou</th></tr></thead><tbody>${corr.map(c => `<tr><th scope="row">${c.cor} ${c.n}</th><td class="nw">${htmlDe(c)}: ${sinal(c.certa)}</td><td>${correcao(c)}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que a coordenação confirmou</h2><p>Os documentos do jogo traziam versões diferentes destes pontos. Vale o que está aqui; as outras versões dos pontos e da Roleta 3 continuam em “Mudar as regras”.</p><ul><li><b>Pontos:</b> 10, 20 e 30 elétrons por acerto, e errar tira 5. A outra tabela é 30, 60 e 90, e errar tira 10.</li><li><b>Roleta 3:</b> a da figura, com um 3x e dois BOOM. A outra tem dois 3x e um BOOM.</li><li><b>Cartas:</b> as 84 da pasta (24 verdes, 24 vermelhas, 12 azuis e 24 roxas). O GDD falava em 72.</li></ul>
  <h2>O que falta confirmar</h2><div class="tab-x" tabindex="0" role="region" aria-label="Pontos a confirmar"><table class="tab"><thead><tr><th scope="col">Onde</th><th scope="col">No material</th><th scope="col">Na plataforma</th></tr></thead><tbody>${CONFIRMAR.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que já existe e o que ainda vem</h2><ul>
    <li><b>Já existe (Etapas 1 e 2):</b> as quatro roletas do jogo original, os níveis 4 e 5 e seis roletas temáticas, para jogar individual, em dupla ou em grupos; ${DISTINTAS.length} perguntas diferentes do jogo original e ${EXTRAS.length} novas; a parte conceitual, com cinco unidades e 15 questões; as cartas com resolução; a calculadora; a tabela; as conquistas. Funciona sem internet depois da primeira visita.</li>
    <li><b>Ainda não existe:</b> roletas criadas pelo professor; laboratório de eletroquímica e aplicações no cotidiano; realidade aumentada e virtual; turmas e sala ao vivo; banco de questões e simulados; diário de bordo e aba Professor. Nenhum botão leva a algo que ainda não existe.</li></ul>
  <h2>Autoria</h2><p>O jogo original e as duas músicas são do <b>GT de Jogos Digitais do PDVL</b>. As músicas começam desligadas: use o botão de som no topo.</p>
  <h2>Como citar a pesquisa</h2><ul class="cita"><li>NASCIMENTO, A. M. S. <b>A utilização do jogo digital Roletas do NOx para aprendizagem de conceitos de número de oxidação na perspectiva da Aprendizagem Tecnológica Ativa</b>. 2026. 322 f. Tese (Doutorado em Ensino das Ciências) – Universidade Federal Rural de Pernambuco, Recife, 2026.</li></ul>
  <h2>Objetivos de aprendizagem (do GDD original)</h2><ul><li>Identificar espécies químicas presentes em transformações de oxidação e redução.</li><li>Reconhecer processos de oxidação e redução no cotidiano.</li><li>Identificar o número de elétrons envolvidos nos processos de oxidação e redução e atribuir o número de oxidação das espécies.</li></ul><p>A roleta trabalha a atribuição do NOX. As unidades 4 e 5 do Aprender tratam dos outros dois. As habilidades da BNCC esperam a escolha da coordenação.</p>
  <h2>De onde vem a química</h2><ul><li>KAREN, P.; McARDLE, P.; TAKATS, J. Comprehensive definition of oxidation state (IUPAC Recommendations 2016). <i>Pure and Applied Chemistry</i>, v. 88, n. 8, p. 831-839, 2016.</li>
    <li>O NOX é uma carga de contagem: imagina-se que os elétrons de cada ligação ficam com o átomo mais eletronegativo. Só nos íons de um átomo ele é a carga de verdade.</li><li>A calculadora usa as regras da página Tabela. Quando elas não bastam, ela avisa e não dá resposta. Em substâncias com átomos do mesmo elemento em situações diferentes, o valor é uma média.</li></ul>
    <p>Nos níveis 4 e 5 e nos temas, as perguntas foram escritas para esta versão, e a resposta sai da conta. Os potenciais padrão de redução do nível 5 são os valores usuais dos livros de Química Geral, a 25 °C.</p>
  <h2>Sorteio</h2><p>A divisão é sorteada pelo aparelho antes de a roda girar, com a mesma chance para todas. A animação só leva a seta até o resultado. O jogo não usa dinheiro nem apostas.</p>
  <h2>Privacidade</h2><ul><li>Na sua conta ficam guardadas as perguntas que você já acertou, as roletas terminadas, o maior baú, os acertos nas unidades e o número de partidas, acertos e erros.</li><li>Os nomes dos grupos são só letras. A plataforma não pede idade, sexo nem outros dados do cadastro previsto no GDD.</li></ul>
  <h2>O que cada recurso exige</h2><ul><li><b>3D:</b> navegador com WebGL. Sem ele, a roda aparece em 2D e o jogo é o mesmo.</li><li><b>Menos movimento:</b> com essa opção ligada no aparelho ou no botão ♿, a roda não gira: o resultado aparece direto.</li><li><b>Som:</b> começa desligado. A música precisa de internet.</li><li><b>Foto e gravação:</b> os botões aparecem só para o administrador. O arquivo fica no aparelho de quem gravou, sem som.</li></ul></div>`;
}
