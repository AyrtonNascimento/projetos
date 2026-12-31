/* Ludo das Ligações Químicas · sobre o projeto: autoria, fundamentos, o que já existe e o que ainda está em desenvolvimento */
import { esc } from "./util.js";
import { REF } from "./cartas.js";

const FALTA = [
  ["Videoaulas e áudios gravados", "Gravações para cada módulo do Aprender. Por enquanto, cada módulo tem o botão “Ouvir”, com a voz do aparelho."],
  ["Banco de questões", "Pelo menos 500 questões revisadas, em cinco níveis e vários formatos; o professor cria, importa e exporta. Questões feitas com inteligência artificial ficam pendentes até a revisão."],
  ["Partidas online e Sala de Aula ao Vivo", "Partidas entre aparelhos diferentes, com as jogadas conferidas no servidor, reconexão, turmas e salas com código e QR Code."],
  ["Outros modos", "Treinamento, desafio científico, cooperativo, aventura (oito mundos) e avaliação."],
  ["Cartas especiais", "Escudo Químico, Energia de Ligação, Portal Molecular e outras, num modo expandido que não muda o clássico."],
  ["Dashboard pedagógico e LudoQuim IA", "Painéis por turma, conteúdo e período, e o assistente que dá dicas sem entregar a resposta."],
  ["Validação do Produto Educacional", "Instrumentos do GEPTEC Valida (E-GameFlow, usabilidade, acessibilidade e outros), pré e pós-teste."]
];

export function montar(el){
  el.innerHTML = `<section class="pagina"><h1>Sobre o projeto</h1>
  <p class="lead">O Ludo das Ligações Químicas é um produto educacional do GEPTEC (IFAL Campus Batalha). Ele leva para o digital o jogo de tabuleiro de papel e mantém o modo clássico como referência.</p>
  <h2>Autoria</h2><p>Jogo de papel original: <b>Prof. Ayrton Nascimento</b>, projeto Jogos Didáticos no Ensino de Química (JODEQ): tabuleiro, regras e as cartas das Partes 1 a 3. As cartas da Parte 4 vêm do rascunho de ligações covalentes do GT de Jogos. Versão digital: GEPTEC.</p>
  <h2>Para quem</h2><p>Ensino Médio, Ensino Técnico Integrado e Ensino Superior (revisão de ligações químicas).</p>
  <h2>Linhas de Pesquisa do GEPTEC</h2><ul><li>Linha 1 · Tecnologias Educacionais e Jogos</li><li>Linha 4 · Recursos Didáticos e Inovação Pedagógica</li></ul>
  <h2>Fundamentos</h2><p>O jogo une a função lúdica e a função educativa, em equilíbrio. As cartas trabalham os três níveis do conhecimento químico: o macroscópico (o sal, o metal), o submicroscópico (íons, elétrons, pares) e o simbólico (fórmulas e estruturas). Errar não tira pontos, e a recuperação do modo inclusivo evita que alguém fique de fora da partida. A plataforma segue o Desenho Universal para a Aprendizagem.</p>
  <h2>O que já existe (versão 1.0)</h2><ul>
    <li><b>Tabuleiro Atômico</b> (1.2), desenho próprio do GEPTEC: o núcleo é a Zona Final e cada base tem um orbital. Pode ter 4, 5 ou 6 bases (52, 65 ou 78 casas), sempre com 13 casas por base, coroas nas saídas, 4 Casas de Questão por orbital e Área de Segurança de 5 casas, como nas regras do jogo de papel.</li>
    <li>O motor de regras completo, com testes automáticos de cada regra (saída com 1 ou 6, lances extras, captura, proteção nas saídas e na AS, torres, bloqueio, captura entre torres, bate e volta, fim e colocações).</li>
    <li><b>Bônus de 10 casas</b> (1.2; captura desde 1.6.1): quem leva uma peça à Zona Final ou captura uma peça escolhe uma peça para avançar 10 casas (regra opcional).</li>
    <li><b>Foto e gravação da partida</b> (1.2), só para o administrador: o tabuleiro, as peças, a vez, o dado e a carta aberta, em imagem ou vídeo horizontal ou vertical.</li>
    <li>Partidas de 2 a 6 bases no mesmo aparelho, em duplas ou contra o computador (fácil ou estratégico), salvas automaticamente.</li>
    <li>As 78 cartas revisadas (36 do jogo de papel, 12 do GT de Jogos e 30 novas), nos modos clássico e automático, com voz, dica, explicação, histórico de correções e modo inclusivo.</li>
    <li><b>Moléculas em 3D</b> (1.4): 47 substâncias com os dados do GeoMol, três modelos, ângulos, pares, cargas formais, polaridade, nuvem de elétrons, Realidade Aumentada, Realidade Virtual e a ficha de cada átomo. Todas as figuras do Aprender e as ferramentas do LabLigações também têm cena 3D (1.3).</li>
    <li><b>Cartões de RA</b> (1.5): um cartão para imprimir por substância (47), com a molécula em 3D, marcador próprio do Ludo e QR Codes, em PDF, impressão ou ZIP, com verso. O <a href="#/ra">leitor de RA</a> põe a molécula em pé sobre o cartão, e lê vários cartões de uma vez.</li>
    <li><b>Universo das Ligações Químicas</b> (1.6): o Tabuleiro Atômico de 4, 5 ou 6 bases em 3D, RA e RV, com o núcleo, a peça andando e as quatro ligações sobre as bases, e a bancada com as vidrarias do LABQUIM. Nas cartas, o botão <b>Ver em 3D</b> abre as substâncias que a carta cita.</li>
    <li>Glossário, manual, desempenho com XP e conquistas, aparência clara, escura e de alto contraste e uso sem internet.</li>
    <li><b>Aprender Ligações Químicas</b> (1.1): os 11 módulos, com texto, figura, exemplo resolvido passo a passo, glossário científico, 33 exercícios com explicação, mapa conceitual, trilhas de Ensino Médio e Superior e recomendação de módulo depois de cada carta errada.</li>
    <li><b>LabLigações</b> (1.1): tabela periódica com distribuição eletrônica, formação de íons, montagem do cristal, construtor de Lewis com 16 espécies (geometria, σ e π, polaridade, cargas formais), mar de elétrons, moléculas de água e cinco experimentos virtuais (condutividade de materiais e de soluções, dissolução do sal, polar e apolar, comparação de materiais).</li></ul>
  <h2>Em desenvolvimento</h2><p>Estas partes ainda não existem. Elas entram uma etapa por vez e não aparecem como botão antes de funcionar:</p>
  <dl class="falta">${FALTA.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("")}</dl>
  <h2>Referências científicas</h2><ul class="refs">${Object.values(REF).map(r => `<li>${esc(r)}</li>`).join("")}
    <li>ZANON, D. A. V.; GUERREIRO, M. A. S.; OLIVEIRA, R. C. Jogo didático Ludo Químico para o ensino de nomenclatura dos compostos orgânicos: projeto, produção, aplicação e avaliação. Ciências &amp; Cognição, v. 13, p. 72-81, 2008.</li>
    <li>BROWN, T. L.; LEMAY, H. E.; BURSTEN, B. E.; MURPHY, C. J.; WOODWARD, P. M. Química: a ciência central. 13. ed. São Paulo: Pearson, 2016 (valores de energia de ligação, energia reticular e temperaturas usados no Aprender e no LabLigações).</li>
    <li>Motor de geometria e polaridade do LabLigações: o mesmo do GeoMol Quest (GEPTEC), baseado em Atkins e Jones, Princípios de química, cap. 3.</li>
    <li>KISHIMOTO, T. M. (org.). Jogo, brinquedo, brincadeira e a educação. São Paulo: Cortez, 1996.</li></ul>
  <h2>Privacidade</h2><p>A partida e o progresso ficam neste aparelho. Com a conta do GEPTEC aberta, o progresso vai para a conta. Não há ranking público, e nenhum dado de acessibilidade é pedido.</p>
  <h2>Versões</h2><ul><li>1.6.2 (31/12/2026): equipes de duas bases; quem termina passa a jogar pelas peças da parceira.</li><li>1.6.1 (31/12/2026): quem captura uma peça também ganha o bônus de 10 casas.</li><li>1.6 (31/12/2026): Universo das Ligações Químicas em 3D, RA e RV, com o Tabuleiro Atômico e a bancada do LABQUIM; “Ver em 3D” nas cartas. Fim da Etapa 3.</li><li>1.5 (31/12/2026): cartões de RA para imprimir (47 substâncias, PDF, impressão e ZIP, com verso) e o leitor de RA, com marcadores próprios do Ludo; aval da equipe às 28 correções das cartas do jogo de papel.</li><li>1.4 (31/12/2026): página Moléculas em 3D, com 47 substâncias, Realidade Aumentada, Realidade Virtual e a ficha de cada átomo; foto e gravação das cenas 3D para o administrador.</li><li>1.3 (31/12/2026): cenas em 3D com Realidade Aumentada e Realidade Virtual no Aprender e no LabLigações; 30 cartas novas (78 no total); tabuleiro maior no computador.</li><li>1.2 (31/12/2026): Tabuleiro Atômico próprio, com 4, 5 ou 6 bases; Bônus da Zona Final; foto e gravação da partida.</li><li>1.1 (31/12/2026): Aprender Ligações Químicas (11 módulos) e LabLigações (11 partes).</li><li>1.0 (31/12/2026): tabuleiro, motor de regras, partidas locais e contra o computador e as 48 cartas revisadas.</li></ul>
  <p><a class="bt sec" href="validacao.html">Validação do produto (GEPTEC Valida)</a> <a class="bt sec" href="contato.html">Contato</a></p></section>`;
}
