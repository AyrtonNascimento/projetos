/* Roletas do NOX · fontes, o que é original e o que é novo, pontos a confirmar, privacidade e o que ainda não existe */
import { CARTAS, DISTINTAS, correcao, htmlDe } from "./nox/cartas.js";
import { sinal } from "./nox/quimica.js";

/* pontos em que os documentos do jogo não combinam, ou não dizem; a decisão é da autoria */
export const CONFIRMAR = [
  ["Pontos", "Uma parte do GDD diz 10, 20 e 30, e errar tira 5. A narrativa diz 30, 60 e 90, e errar tira 10.", "Vale a primeira. A outra pode ser escolhida em “Mudar as regras”."],
  ["Tentativas", "Uma parte fala em até três tentativas; as outras não falam.", "Três no individual e uma na dupla e nos grupos. Dá para mudar."],
  ["Roleta 3", "A figura tem um 3x e dois BOOM. A lista de ajustes tem dois 3x e um BOOM.", "Vale a figura. A lista pode ser escolhida em “Mudar as regras”."],
  ["Número de cartas", "O GDD fala em 18 por cor (72). A pasta traz 24 verdes, 24 vermelhas, 12 azuis e 24 roxas (84).", "Entraram as 84. Falta saber quais ficam, e se faltam 12 azuis."],
  ["Verdes e vermelhas", "As duas cores trazem as mesmas 24 perguntas.", "Mantidas iguais."],
  ["Nome do jogo", "Roleta do NOX, Roletas do NOX e Roletas do NOx.", "Roletas do NOX."],
  ["Nome do mago", "O texto diz que Reducery é “redução” em latim.", "Dizemos só que o nome lembra redução: em latim, a palavra é reductio."],
  ["Músicas e desenhos", "Não há informação sobre quem fez as duas músicas nem as figuras de explosão.", "As músicas não foram publicadas, e as figuras foram redesenhadas."],
  ["Compra com elétrons", "O texto pergunta o que se pode comprar, sem resposta.", "Os elétrons são só pontos."]
];
export function montar(el){
  const corr = CARTAS.filter(c => c.corrigida && c.cor !== "vermelho");
  el.innerHTML = `<div class="cab"><h1>Sobre e fontes</h1></div><div class="painel sob">
  <h2>O que é o jogo</h2><p>Roletas do NOX é um jogo digital para aprender a descobrir o número de oxidação de substâncias simples, íons e compostos. Esta é a versão 2.0, feita no GEPTEC a partir dos documentos do jogo original.</p>
  <h2>O que é original e o que é novo</h2><ul>
    <li><b>Do jogo original:</b> as três roletas e a roleta de oito divisões; as ${CARTAS.length} cartas; o mago Reducery; o baú de elétrons; os pontos; as perguntas 2x e 3x; Passa a vez, BOOM e Gire novamente.</li>
    <li><b>Criado para a versão 2.0:</b> a roda em 3D, o Reducery em 3D, as dicas em três níveis, a resolução de cada carta, a dupla e os grupos na mesma tela, o fim por rodadas ou por meta, a calculadora, a tabela, as conquistas, a parte conceitual (Aprender) e o uso sem internet. O baú não ficar negativo também é sugestão da plataforma.</li></ul>
  <h2>Cartas corrigidas</h2><p>Conferimos as ${CARTAS.length} respostas pela soma dos NOX. Sete respostas e quatro fórmulas impressas não fecham. No jogo vale a forma corrigida, à espera da confirmação da autoria. As quatro fórmulas aparecem nas cartas verdes e nas vermelhas.</p>
    <div class="tab-x" tabindex="0" role="region" aria-label="Cartas corrigidas"><table class="tab"><thead><tr><th scope="col">Carta</th><th scope="col">No jogo</th><th scope="col">O que mudou</th></tr></thead><tbody>${corr.map(c => `<tr><th scope="row">${c.cor} ${c.n}</th><td class="nw">${htmlDe(c)}: ${sinal(c.certa)}</td><td>${correcao(c)}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que falta confirmar</h2><div class="tab-x" tabindex="0" role="region" aria-label="Pontos a confirmar"><table class="tab"><thead><tr><th scope="col">Onde</th><th scope="col">No material</th><th scope="col">Na plataforma</th></tr></thead><tbody>${CONFIRMAR.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que já existe e o que ainda vem</h2><ul>
    <li><b>Já existe (Etapa 1):</b> as quatro roletas, para jogar individual, em dupla ou em grupos; ${DISTINTAS.length} perguntas diferentes; a parte conceitual, com cinco unidades e 15 questões; as cartas com resolução; a calculadora; a tabela; as conquistas. Funciona sem internet depois da primeira visita.</li>
    <li><b>Ainda não existe:</b> os níveis 4 e 5 e as roletas temáticas; laboratório de eletroquímica e aplicações no cotidiano; realidade aumentada e virtual; turmas e sala ao vivo; banco de questões e simulados; diário de bordo e aba Professor. Nenhum botão leva a algo que ainda não existe.</li></ul>
  <h2>Como citar a pesquisa</h2><ul class="cita"><li>NASCIMENTO, A. M. S. <b>A utilização do jogo digital Roletas do NOx para aprendizagem de conceitos de número de oxidação na perspectiva da Aprendizagem Tecnológica Ativa</b>. 2026. 322 f. Tese (Doutorado em Ensino das Ciências) – Universidade Federal Rural de Pernambuco, Recife, 2026.</li></ul><p>A ficha de autoria do jogo (nomes e funções da equipe) não está nos documentos e espera a confirmação da coordenação.</p>
  <h2>Objetivos de aprendizagem (do GDD original)</h2><ul><li>Identificar espécies químicas presentes em transformações de oxidação e redução.</li><li>Reconhecer processos de oxidação e redução no cotidiano.</li><li>Identificar o número de elétrons envolvidos nos processos de oxidação e redução e atribuir o número de oxidação das espécies.</li></ul><p>A roleta trabalha a atribuição do NOX. As unidades 4 e 5 do Aprender tratam dos outros dois. As habilidades da BNCC esperam a escolha da coordenação.</p>
  <h2>De onde vem a química</h2><ul><li>KAREN, P.; McARDLE, P.; TAKATS, J. Comprehensive definition of oxidation state (IUPAC Recommendations 2016). <i>Pure and Applied Chemistry</i>, v. 88, n. 8, p. 831-839, 2016.</li>
    <li>O NOX é uma carga de contagem: imagina-se que os elétrons de cada ligação ficam com o átomo mais eletronegativo. Só nos íons de um átomo ele é a carga de verdade.</li><li>A calculadora usa as regras da página Tabela. Quando elas não bastam, ela avisa e não dá resposta. Em substâncias com átomos do mesmo elemento em situações diferentes, o valor é uma média.</li></ul>
  <h2>Sorteio</h2><p>A divisão é sorteada pelo aparelho antes de a roda girar, com a mesma chance para todas. A animação só leva a seta até o resultado. O jogo não usa dinheiro nem apostas.</p>
  <h2>Privacidade</h2><ul><li>Na sua conta ficam guardadas as perguntas que você já acertou, as roletas terminadas, o maior baú, os acertos nas unidades e o número de partidas, acertos e erros.</li><li>Os nomes dos grupos são só letras. A plataforma não pede idade, sexo nem outros dados do cadastro previsto no GDD.</li></ul>
  <h2>O que cada recurso exige</h2><ul><li><b>3D:</b> navegador com WebGL. Sem ele, a roda aparece em 2D e o jogo é o mesmo.</li><li><b>Menos movimento:</b> com essa opção ligada no aparelho ou no botão ♿, a roda não gira: o resultado aparece direto.</li><li><b>Som:</b> começa desligado.</li></ul></div>`;
}
