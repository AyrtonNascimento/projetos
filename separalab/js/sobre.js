/* SeparaLab 360° · autoria, revisão científica, simplificações, segurança e o que ainda falta */
export function montar(el){
  el.innerHTML = `<h1>ℹ️ Autoria, revisão e requisitos</h1>
  <section class="painel"><h2 style="margin-top:0">Autoria</h2>
    <p>Referência didática prioritária: <b>Tópico 5 – Processos de Separação de Misturas</b>, do <b>Prof. Dr. Ayrton Matheus da Silva Nascimento</b>, série <i>Alquimia com o Prof. Ayrton</i>. O material foi transformado em atividades digitais e passou por revisão científica e pedagógica antes de entrar na plataforma.</p>
    <p>Plataforma do <b>GEPTEC – IFAL Campus Batalha</b>. Vidrarias, equipamentos, modelos 3D, Realidade Aumentada e Realidade Virtual vêm do projeto irmão <a href="../vidrariasequipamentos/index.html">LABQUIM – Vidrarias e Equipamentos</a>.</p>
    <p><b>Linhas de Pesquisa:</b> 1 (tecnologias digitais no ensino de Química), 3 (experimentação e laboratório virtual), 4 (produtos educacionais e validação) e 5 (inclusão e acessibilidade).</p></section>

  <section class="painel"><h2 style="margin-top:0">🔬 Revisão científica do material de referência</h2>
    <p>Pontos do material original que foram corrigidos ou detalhados na plataforma:</p>
    <ul>
      <li><b>Decantação ≠ sedimentação.</b> Sedimentação é a deposição das partículas pela gravidade. Decantação é a operação de retirar o líquido de cima depois que elas se depositaram.</li>
      <li><b>“Misturas heterogêneas têm mais de uma fase visível”</b> nem sempre vale. Coloides como leite, sangue e neblina são heterogêneos, mas a olho nu parecem uniformes.</li>
      <li><b>Sublimação com iodo e naftalina:</b> as duas substâncias sublimam, então não se separam assim. Aqui o exemplo é iodo com areia ou com sal.</li>
      <li><b>Sangue:</b> o plasma é cerca de 55% do volume. O material trazia 55% num slide e 60% em outro. O hematócrito fica entre 36% e 50%, e a camada leucoplaquetária é menor que 1%.</li>
      <li><b>Destilação fracionada de água com etanol</b> não passa de cerca de 95,6% de etanol em massa. É um azeótropo que ferve a 78,15 °C.</li>
      <li><b>Destilação fracionada</b> serve para líquidos com pontos de ebulição <i>próximos</i>. Um slide dizia “grande diferença”.</li>
      <li><b>Tela de amianto</b> foi substituída por tela cerâmica ou de aço: o amianto é proibido no Brasil (STF, 2017).</li>
      <li><b>Liquefação fracionada do ar:</b> ao resfriar, o O₂ (−183 °C) se condensa antes do Ar (−186 °C) e do N₂ (−196 °C). Na destilação criogênica, o N₂, mais volátil, sai pelo topo. O CO₂ e a água são removidos antes, na purificação.</li>
      <li><b>Ligas metálicas:</b> nem toda liga é homogênea. O latão é uma solução sólida, mas a solda estanho-chumbo é heterogênea ao microscópio.</li>
      <li><b>Dissolução fracionada com CS₂</b> (tóxico e inflamável) e <b>garimpo com mercúrio</b> aparecem só em simulação, com o impacto ambiental contextualizado.</li>
      <li><b>Cachaça:</b> a abordagem é histórica e científica, incluindo o corte de “cabeça” e “cauda” e o risco do metanol. A plataforma não ensina produção doméstica.</li>
    </ul></section>

  <section class="painel"><h2 style="margin-top:0">Simplificações adotadas</h2>
    <ul>
      <li>Areia, óleo, argila, serragem, leite e sangue são misturas reais. Quando o sistema avisa, cada um é tratado como <b>um componente simplificado</b>.</li>
      <li>O ar acima de um béquer aberto não faz parte do sistema, a menos que você inclua o espaço gasoso.</li>
      <li>Duas fases só coexistem (por exemplo, gelo e água) na temperatura de transição, dentro de uma tolerância de 0,5 °C, como em equilíbrio. Fora dela, o motor mostra o estado estável.</li>
      <li>Pressões de vapor vêm da equação de Antoine (água, etanol, acetona, hexano) ou de uma aproximação de Clausius-Clapeyron com a regra de Trouton. Solubilidades seguem curvas tabeladas e interpoladas.</li>
      <li>A velocidade de sedimentação usa a lei de Stokes, um modelo de esfera isolada em regime lento.</li>
    </ul></section>

  <section class="painel"><h2 style="margin-top:0">🦺 Segurança</h2>
    <p>Atividades marcadas como <span class="etiqueta virtual">só virtual</span> envolvem substâncias perigosas, altas temperaturas ou condições industriais e <b>não devem ser reproduzidas</b> fora de um laboratório supervisionado. Para a prática física, use os exemplos seguros indicados em cada processo.</p></section>

  <section class="painel"><h2 style="margin-top:0">O que ainda não está implementado</h2>
    <p>Para não haver botões falsos, as funções abaixo ainda <b>não</b> existem nesta versão:</p>
    <ul>
      <li>Configuração central dos pesos da avaliação por turma (hoje os pesos valem por aparelho ou conta). Turmas, tarefas, painel do professor e aulas ao vivo já existem.</li>
      <li>Laboratório 3D livre, em que a pessoa monte qualquer aparelho peça por peça. Hoje cada um dos 30 processos (incluindo a torre da refinaria, o alambique, a coluna criogênica, a salina e a ETA) tem uma cena 3D animada passo a passo, com RA e RV, e a destilação simples tem montagem guiada; mas a montagem livre ainda não existe.</li>
      <li>Relatórios em DOCX e cartões com QR próprios. O QuimiTutor (assistente com IA) e os relatórios em PDF já existem.</li>
      <li>Instrumentos específicos do GEPTEC Valida para este produto.</li>
    </ul></section>
  <section class="painel"><h2 style="margin-top:0">Privacidade (LGPD)</h2><p>Seu progresso fica neste aparelho e, se você entrar com sua conta GEPTEC, também na sua conta, para continuar em outro aparelho. Não há ranking público. Textos de justificativa são guardados só para você. No QuimiTutor, vão para o serviço de IA (Anthropic) só as mensagens da conversa, a página e o nível de ensino; seu nome, e-mail e progresso não são enviados, e a conversa não fica guardada no servidor do GEPTEC. Não escreva dados pessoais no chat.</p></section>`;
}
