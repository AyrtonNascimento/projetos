# APROVAÊ — PLATAFORMA INTELIGENTE DE APRENDIZAGEM E PREPARAÇÃO PARA O ENEM

**Slogan:** Seu conhecimento abre caminhos. Sua aprovação começa aqui!

---

## 0. MATERIAIS DE PARTIDA E CONTA DO ADMINISTRADOR (LER ANTES DE COMEÇAR)

### 0.1 Pasta `quimicapdf` — questões a extrair

Na pasta do projeto existe a pasta **`quimicapdf/`**, com provas em PDF cujas questões devem ser **extraídas e cadastradas no Banco de Questões da APROVAÊ**. Conteúdo atual:

| Arquivo | Tipo |
|---|---|
| `0º BERNOULLI 2025 - D2 .pdf` | Caderno de prova (2º dia: Ciências da Natureza e Matemática) |
| `0º BERNOULLI 2025 - GAB D2.pdf` | Gabarito/resolução do caderno acima |
| `1º BERNOULLI 2025 - D2.pdf` | Caderno de prova (2º dia) |
| `1º BERNOULLI 2025 - GAB D2 .pdf` | Gabarito/resolução do caderno acima |
| `1° SAS 2025 - D2 .pdf` | Caderno de prova (2º dia) — sem gabarito separado na pasta |

Novos PDFs poderão ser acrescentados a essa pasta depois; o processo de importação deve funcionar para qualquer arquivo novo.

**Regras para a extração:**

1. **Extrair apenas as questões de Química** nesta etapa. As questões de Física, Biologia e Matemática do mesmo caderno podem ser identificadas e guardadas como rascunho para a expansão futura, mas não devem ser publicadas agora.
2. Para cada questão, extrair: enunciado, texto de contextualização, imagens/gráficos/tabelas (recortados do PDF e salvos no Supabase Storage, com texto alternativo), as cinco alternativas (A–E) e o gabarito.
3. **Cruzar cada caderno com o seu arquivo "GAB"** para obter o gabarito e, quando houver, a resolução. O caderno do SAS não tem gabarito na pasta: suas questões ficam com o gabarito **pendente** até que alguém o informe; não deduzir o gabarito sem conferência.
4. Registrar a **origem** de cada questão (ex.: "Simulado Bernoulli 2025 — 0º simulado, Dia 2, questão 105") e classificá-la como **questão de terceiros**, separada de "oficial ENEM", "adaptada" e "autoral".
5. Fórmulas, equações químicas, índices e expoentes devem ser preservados corretamente (usar LaTeX/MathML ou mhchem). Conferir manualmente o texto extraído: PDFs costumam quebrar subscritos, setas de reação e caracteres especiais.
6. Conteúdo, série, competência e habilidade (H1–H30) podem ser **sugeridos** automaticamente, mas ficam marcados como "aguardando validação pedagógica" até o administrador ou um professor confirmar (ver seção 6).
7. Toda questão importada entra como **rascunho** e só vai para o banco público depois de revisada e aprovada no painel de administração.
8. Criar uma **tela de importação no painel do administrador** (enviar PDF → ver as questões extraídas lado a lado com a página original → corrigir → aprovar), e não apenas um script avulso, para que novos PDFs possam ser importados sem programação.
9. **Direitos autorais:** os cadernos são materiais de sistemas de ensino privados (Bernoulli e SAS). Até que exista licença ou autorização para uso comercial, essas questões devem ficar **restritas ao uso interno** (referência e base para questões adaptadas), sem aparecer no plano pago nem nos PDFs distribuídos. Deixar um campo "licença de uso" em cada questão para controlar isso.

### 0.2 Conta do administrador

Criar, na primeira configuração do banco, a conta de **administrador geral** da plataforma:

- **E-mail:** definido em `ADMIN_EMAIL` no `.env.local`
- **Senha inicial:** definida em `ADMIN_PASSWORD` no `.env.local` (nunca no Git)
- **Perfil:** administrador (acesso total ao ambiente APROVAÊ Administração)

Cuidados obrigatórios:

- Criar a conta pelo Supabase Auth (senha guardada só como hash). **Não escrever o e-mail nem a senha no código-fonte, em arquivos versionados no Git ou em migrações**: usar variáveis de ambiente (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) num script de inicialização (seed) executado uma única vez, ou criar o usuário direto no painel do Supabase e só então atribuir o perfil de administrador.
- Exigir a **troca da senha no primeiro acesso**.
- Marcar o e-mail como verificado e permitir ativar autenticação em dois fatores para essa conta.
- Nenhum cadastro público pode escolher o perfil "administrador"; esse perfil só pode ser concedido por um administrador existente.

---

## 1. IDENTIDADE DO PROJETO

Desenvolva uma plataforma educacional digital denominada APROVAÊ, destinada à preparação de estudantes para o ENEM, vestibulares e outros processos seletivos.

A APROVAÊ será uma EdTech com foco em aprendizagem personalizada, avaliação educacional, inteligência artificial, acessibilidade e inovação pedagógica.

O projeto deverá iniciar com a disciplina de Química, especialmente com os conteúdos de Ciências da Natureza e suas Tecnologias, mas deverá possuir arquitetura tecnológica preparada para expansão futura para:

- Química;
- Física;
- Biologia;
- Matemática;
- Linguagens;
- Ciências Humanas;
- Outras disciplinas e áreas do conhecimento.

A APROVAÊ não deverá ser apenas um banco de questões, mas um ecossistema educacional completo, conectando estudantes, professores e instituições de ensino.

### Identidade visual

Criar uma identidade visual moderna, jovem, tecnológica, acadêmica e comercial.

- Nome: APROVAÊ.
- Conceito: aprendizagem, conhecimento, evolução e aprovação.
- Slogan: Seu conhecimento abre caminhos. Sua aprovação começa aqui!

Paleta de cores sugerida:

- Azul-marinho: #102B50.
- Azul tecnológico: #2475C7.
- Turquesa: #55D6D0.
- Branco: #FFFFFF.
- Cinza claro: #F3F6FA.
- Cor de destaque: #FFB84D.

Tipografia:

- Títulos: Montserrat ou Poppins.
- Textos: Inter ou Open Sans.

Criar logotipo original, com possibilidade de utilizar um símbolo de aprovação associado a elementos de conhecimento, educação e tecnologia.

A marca deverá funcionar em:

- Site.
- Aplicativo web.
- Ícone de aplicativo.
- Redes sociais.
- Materiais didáticos.
- Certificados.
- PDFs.
- Apresentações institucionais.

Não utilizar elementos visuais infantis. A comunicação deverá ser adequada principalmente a estudantes do Ensino Médio, professores e instituições.

### Uso no celular

A maioria dos estudantes vai acessar pelo celular. Todas as telas (inclusive simulados, banco de questões, painéis e administração) devem ser responsivas e testadas em ~390 px de largura: sem rolagem horizontal, textos legíveis, botões fáceis de tocar e imagens/tabelas das questões ampliáveis.

## 2. ESTRUTURA GERAL DA PLATAFORMA

A APROVAÊ deverá possuir quatro grandes ambientes:

1. APROVAÊ Estudante.
2. APROVAÊ Professor.
3. APROVAÊ Simulados.
4. APROVAÊ Administração.

Cada ambiente deverá possuir funcionalidades, permissões e painéis específicos.

## 3. CADASTRO E AUTENTICAÇÃO

Implementar sistema de cadastro e login com:

- Nome completo.
- E-mail.
- Senha.
- Data de nascimento.
- Tipo de usuário.
- Instituição de ensino, quando aplicável.
- Estado e município.
- Aceite dos termos de uso e política de privacidade.

Permitir autenticação por e-mail e senha e, futuramente, provedores externos.

Criar recuperação de senha, validação de e-mail e controle de sessões.

Permitir que estudantes e professores tenham perfis diferentes.

Implementar proteção de dados conforme a LGPD, considerando especialmente usuários menores de idade.

A conta inicial de administrador está descrita na seção 0.2.

## 4. APROVAÊ ESTUDANTE

Criar um ambiente personalizado para o estudante.

### Painel inicial

Apresentar:

- Saudação personalizada.
- Progresso geral.
- Quantidade de questões resolvidas.
- Percentual de acertos.
- Tempo de estudo.
- Últimas atividades.
- Metas semanais.
- Recomendações de estudo.
- Próximos simulados.
- Evolução da aprendizagem.

### Menu do estudante

- Meu Painel.
- Banco de Questões.
- Estudar por Série.
- Estudar por Conteúdo.
- Estudar por Competência.
- Estudar por Habilidade.
- Listas em PDF.
- Simulados.
- Meu Desempenho.
- Tutor Inteligente.
- Trilhas de Aprendizagem.
- Minhas Conquistas.
- Minha Acessibilidade.
- Minha Assinatura.
- Meu Perfil.

## 5. BANCO DE QUESTÕES APROVAÊ

Desenvolver um banco de questões com filtros combináveis.

A primeira disciplina será Química. As primeiras questões virão da pasta `quimicapdf` (seção 0.1).

Organizar os conteúdos pedagogicamente em três grupos:

**1º ANO**

- Introdução à Química.
- Matéria e energia.
- Propriedades da matéria.
- Estados físicos e mudanças de estado.
- Substâncias e misturas.
- Separação de misturas.
- Modelos atômicos.
- Estrutura atômica.
- Distribuição eletrônica.
- Tabela periódica.
- Propriedades periódicas.
- Ligações químicas.
- Geometria molecular.
- Polaridade.
- Forças intermoleculares.
- Funções inorgânicas.

**2º ANO**

- Reações químicas.
- Balanceamento.
- Leis ponderais.
- Estequiometria.
- Mol e massa molar.
- Soluções.
- Concentração comum.
- Molaridade.
- Diluição.
- Mistura de soluções.
- Propriedades coligativas.
- Termoquímica.
- Cinética química.
- Equilíbrio químico.
- Equilíbrio iônico.
- pH e pOH.

**3º ANO**

- Eletroquímica.
- Pilhas e baterias.
- Eletrólise.
- Química orgânica.
- Cadeias carbônicas.
- Funções orgânicas.
- Nomenclatura.
- Isomeria plana.
- Isomeria espacial.
- Reações orgânicas.
- Polímeros.
- Petróleo e combustíveis.
- Bioquímica.
- Química ambiental.
- Química industrial.
- Química e sociedade.

O administrador deverá poder criar novos conteúdos, reorganizar categorias e cadastrar disciplinas futuras.

Cada questão deverá apresentar:

- Enunciado.
- Texto de contextualização.
- Imagens, gráficos ou tabelas.
- Cinco alternativas.
- Gabarito.
- Conteúdo.
- Série de referência.
- Competência.
- Habilidade.
- Nível de dificuldade.
- Origem da questão.
- Ano de aplicação, quando oficial.
- Resolução detalhada.
- Comentário de todas as alternativas.
- Situação da licença de uso (própria, oficial pública, de terceiros com autorização, de terceiros só para uso interno).

Diferenciar claramente questões oficiais do ENEM, questões adaptadas, questões autorais e questões de terceiros (como as dos simulados Bernoulli e SAS da pasta `quimicapdf`).

## 6. MATRIZ DE COMPETÊNCIAS E HABILIDADES DO ENEM

Implementar a matriz oficial de referência de Ciências da Natureza e suas Tecnologias.

Cadastrar as oito competências de área e as 30 habilidades, de H1 a H30, respeitando integralmente a redação oficial do INEP.

Cada questão deverá estar vinculada à competência e habilidade efetivamente mobilizadas.

Permitir filtros por:

- Competência.
- Habilidade.
- Conteúdo.
- Disciplina.
- Série.
- Dificuldade.

O sistema deverá reconhecer que uma questão pode envolver conhecimentos de mais de um conteúdo ou disciplina.

Não atribuir habilidades automaticamente sem validação pedagógica.

## 7. RESOLUÇÕES DETALHADAS

Todas as questões deverão possuir uma seção de resolução comentada.

Organizar as resoluções em cinco partes:

1. Interpretação do enunciado.
2. Fundamentação científica.
3. Resolução passo a passo.
4. Análise das cinco alternativas.
5. Síntese do conhecimento e dicas para questões semelhantes.

Para questões com cálculos, apresentar fórmulas, substituições, unidades, operações matemáticas e justificativas.

Para questões conceituais, apresentar explicações fundamentadas e contextualizadas.

Utilizar recursos visuais, equações químicas, gráficos e representações moleculares quando necessário.

Para as questões importadas da pasta `quimicapdf`, aproveitar a resolução dos arquivos "GAB" quando existir, reescrevendo-a no formato de cinco partes acima (sem copiar o texto literalmente). Resoluções geradas por IA ficam como rascunho até revisão humana.

## 8. APROVAÊ INTELIGÊNCIA ARTIFICIAL

Desenvolver ferramentas de IA para apoiar professores e estudantes.

### Gerador inteligente de questões

Permitir que o professor selecione:

- Disciplina.
- Conteúdo.
- Série.
- Competência.
- Habilidade.
- Dificuldade.
- Quantidade.
- Contextualização.
- Formato de questão.

Gerar questões originais com cinco alternativas, gabarito e resolução completa.

A IA deverá verificar:

- Correção científica.
- Correção dos cálculos.
- Existência de apenas uma alternativa correta.
- Coerência dos distratores.
- Adequação à habilidade selecionada.
- Qualidade do contexto.
- Adequação ao estilo ENEM.

As questões geradas deverão ser salvas como rascunho até aprovação do professor.

### Tutor Inteligente APROVAÊ

Criar um assistente de aprendizagem integrado à plataforma.

Permitir que o estudante:

- Faça perguntas sobre conteúdos.
- Solicite explicações adicionais.
- Peça exemplos.
- Receba dicas progressivas.
- Revise cálculos.
- Tire dúvidas sobre questões.
- Solicite exercícios semelhantes.

O tutor deverá adotar postura pedagógica, estimular o raciocínio e evitar simplesmente entregar respostas sem explicação.

## 9. APROVAÊ PDF — LISTAS E MATERIAIS

Criar um gerador de listas de exercícios em PDF.

Permitir selecionar questões por:

- Conteúdo.
- Série.
- Competência.
- Habilidade.
- Dificuldade.
- Quantidade.

Disponibilizar:

- **Versão estudante:** questões, alternativas, espaço para respostas e folha de gabarito.
- **Versão professor:** questões, gabarito e resoluções detalhadas.

Os arquivos deverão apresentar identidade visual APROVAÊ, paginação, identificação da atividade e layout adequado para impressão A4.

Permitir download e impressão.

Questões de terceiros marcadas "só para uso interno" não entram nos PDFs distribuídos.

## 10. APROVAÊ SIMULADOS

Desenvolver um ambiente de simulados com experiência semelhante à aplicação do ENEM.

### Simulados personalizados

Permitir que o estudante escolha conteúdos, habilidades, quantidade de questões e tempo de realização.

### Simulado de Ciências da Natureza

Criar provas com 45 questões, contemplando Química, Física e Biologia.

### Simulado completo do segundo dia

Criar ambiente com:

- 45 questões de Ciências da Natureza.
- 45 questões de Matemática.
- Cronômetro.
- Navegação entre questões.
- Marcação de respostas.
- Sinalização de questões pendentes.
- Revisão.
- Finalização.
- Envio automático ao término do tempo.

Configurar os tempos e procedimentos de acordo com as regras vigentes do ENEM.

### Relatórios

Apresentar:

- Acertos e erros.
- Percentual de aproveitamento.
- Desempenho por disciplina.
- Desempenho por conteúdo.
- Desempenho por competência.
- Desempenho por habilidade.
- Tempo por questão.
- Evolução entre simulados.

### Implementação da TRI

Preparar módulo estatístico baseado no modelo logístico de três parâmetros (3PL).

Considerar:

- Discriminação (a).
- Dificuldade (b).
- Acerto casual (c).
- Proficiência (theta).

Implementar armazenamento de parâmetros calibrados, métodos de estimação de proficiência e análise de padrões de resposta.

Não atribuir parâmetros TRI fictícios às questões.

Enquanto não existir banco de itens devidamente calibrado, apresentar resultados como diagnóstico pedagógico ou estimativa experimental, sem afirmar que reproduzem a nota oficial do ENEM.

Explicar ao estudante que as estimativas da APROVAÊ não são notas oficiais do INEP.

## 11. APROVAÊ DESEMPENHO

Criar painel de análise da aprendizagem.

Apresentar:

- Questões resolvidas.
- Acertos.
- Erros.
- Aproveitamento.
- Evolução semanal.
- Evolução mensal.
- Conteúdos dominados.
- Conteúdos que precisam de reforço.
- Competências com melhor desempenho.
- Habilidades com dificuldades.
- Histórico de simulados.

Criar gráficos interativos.

Implementar recomendações personalizadas com base nas respostas do estudante.

## 12. APROVAÊ PROFESSOR

Desenvolver um ambiente específico para docentes.

Funcionalidades:

- Cadastro de professor.
- Painel docente.
- Criação de turmas.
- Cadastro e convite de estudantes.
- Criação de questões.
- Gerador de questões por IA.
- Banco de questões autorais.
- Criação de listas.
- Criação de avaliações.
- Criação de simulados.
- Compartilhamento de atividades.
- Acompanhamento de desempenho.
- Relatórios individuais e coletivos.
- Exportação de relatórios em PDF e planilhas.

Permitir criar questões privadas, compartilhadas com determinadas turmas ou disponibilizadas publicamente no banco da plataforma, conforme as permissões.

## 13. APROVAÊ ACESSÍVEL

A acessibilidade deverá estar presente em todos os ambientes.

Adotar:

- WCAG 2.2 nível AA.
- eMAG.
- Lei Brasileira de Inclusão (Lei nº 13.146/2015).
- Desenho Universal para a Aprendizagem (DUA).
- Game Accessibility Guidelines, quando aplicável.

**Recursos visuais**

- Ampliação de fontes.
- Alto contraste.
- Modo escuro.
- Compatibilidade com leitores de tela.
- Texto alternativo para imagens (inclusive as imagens recortadas dos PDFs importados).
- Navegação visual organizada.

**Recursos auditivos**

- Legendas.
- Transcrições.
- Integração com ferramentas de Libras.
- Alertas visuais.

**Recursos motores**

- Navegação integral por teclado.
- Botões acessíveis.
- Compatibilidade com tecnologias assistivas.
- Ausência de interações exclusivamente por arrastar e soltar.

**Recursos cognitivos**

- Linguagem simples.
- Instruções por etapas.
- Redução de animações.
- Controle de estímulos.
- Layout previsível.
- Dicas progressivas.
- Ajustes de tempo em atividades de treinamento.

Criar seção "Minha Acessibilidade" para personalização das preferências.

## 14. APROVAÊ CONQUISTAS

Implementar gamificação:

- Pontuação.
- Medalhas.
- Níveis.
- Desafios.
- Metas semanais.
- Sequências de estudo.
- Missões.
- Trilhas.
- Certificados.

Valorizar a evolução individual, evitando exposição negativa de estudantes.

## 15. APROVAÊ ASSINATURAS

Implementar modelo comercial com assinaturas mensais e anuais.

**Plano gratuito**

- Cadastro.
- Questões limitadas.
- Acesso demonstrativo.
- Resoluções disponíveis para as questões liberadas.

**Plano Premium Estudante**

- Banco completo.
- Resoluções.
- PDFs.
- Simulados.
- Relatórios.
- Tutor de IA, conforme limites do plano.
- Trilhas de aprendizagem.

**Plano Professor**

- Banco de questões.
- Geração de questões com IA.
- Turmas.
- Avaliações.
- Listas.
- Simulados.
- Relatórios.

**Plano Institucional**

- Gestão de professores.
- Gestão de turmas.
- Acompanhamento institucional.
- Relatórios consolidados.
- Condições comerciais próprias.

Implementar:

- Checkout.
- Pix.
- Cartão.
- Assinatura mensal.
- Assinatura anual.
- Renovação autorizada.
- Cancelamento.
- Histórico de pagamentos.
- Controle de acesso por assinatura.

Preparar integração com Mercado Pago ou Stripe.

Os valores deverão ser definidos e alterados pelo administrador.

## 16. APROVAÊ ADMINISTRAÇÃO

Criar painel administrativo completo, acessível pela conta de administrador da seção 0.2.

Permitir:

- Gerenciar usuários.
- Gerenciar professores.
- Gerenciar estudantes.
- Gerenciar disciplinas.
- Gerenciar conteúdos.
- Gerenciar competências e habilidades.
- Gerenciar questões.
- **Importar questões de PDF** (fluxo da seção 0.1) e revisar/aprovar as questões importadas.
- Aprovar questões de IA.
- Gerenciar simulados.
- Gerenciar assinaturas.
- Gerenciar pagamentos.
- Gerenciar planos.
- Gerenciar denúncias.
- Conceder ou retirar o perfil de administrador de outros usuários.
- Visualizar indicadores comerciais e pedagógicos.

## 17. ARQUITETURA TECNOLÓGICA

Utilizar arquitetura moderna, escalável e modular.

Tecnologias sugeridas:

- React.
- TypeScript.
- Tailwind CSS.
- Supabase.
- PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- API de inteligência artificial.
- Integração com gateway de pagamento.
- Biblioteca de gráficos.
- Serviço de geração de PDFs.
- Biblioteca de leitura de PDF para a importação de questões (extração de texto e recorte de imagens por página).

Implementar:

- Banco de dados relacional.
- Controle de acesso por perfil.
- Row Level Security.
- Segurança de APIs.
- Registro de atividades.
- Backups.
- Proteção de dados.
- Estrutura preparada para crescimento.
- Credenciais e segredos (chaves de API, senha inicial do administrador) somente em variáveis de ambiente, nunca no repositório.

A arquitetura deverá permitir acrescentar novas disciplinas sem reconstruir o sistema.

## 18. PÁGINA INSTITUCIONAL

Criar uma página pública de apresentação da APROVAÊ.

Seções:

- Página inicial.
- Nossa proposta.
- Como funciona.
- Para estudantes.
- Para professores.
- Simulados.
- Acessibilidade.
- Planos e assinaturas.
- Perguntas frequentes.
- Contato.
- Login.
- Cadastro.

Apresentar a marca com identidade visual consistente e linguagem jovem, acolhedora e profissional.

## 19. ETAPAS DE DESENVOLVIMENTO

Desenvolver progressivamente:

**FASE 1 — Identidade e infraestrutura**

- Marca APROVAÊ.
- Interface.
- Banco de dados.
- Cadastro.
- Login.
- Perfis.
- Criação da conta de administrador (seção 0.2).

**FASE 2 — Banco de questões**

- Estrutura de conteúdos.
- Competências e habilidades.
- Cadastro de questões.
- Resoluções.
- Importação das questões de Química da pasta `quimicapdf` (seção 0.1), com revisão no painel administrativo.

**FASE 3 — Estudante**

- Painel.
- Filtros.
- Histórico.
- PDFs.
- Indicadores.

**FASE 4 — Professor**

- Turmas.
- Questões autorais.
- IA.
- Listas.
- Avaliações.

**FASE 5 — Simulados**

- Cronômetro.
- Aplicação.
- Resultados.
- Infraestrutura TRI.

**FASE 6 — Acessibilidade**

- Recursos de inclusão.
- Auditoria.
- Testes com tecnologias assistivas.

**FASE 7 — Monetização**

- Planos.
- Pagamentos.
- Assinaturas.
- Painel financeiro.

**FASE 8 — Publicação**

- Testes.
- Segurança.
- Otimização.
- Domínio.
- Lançamento.

## 20. ORIENTAÇÕES OBRIGATÓRIAS

A APROVAÊ deverá ser uma plataforma funcional, não apenas uma demonstração visual.

Não criar botões sem funcionamento ou informações fictícias apresentadas como dados reais.

Todos os módulos deverão estar integrados ao banco de dados.

Implementar autenticação, permissões, armazenamento e operações reais.

Quando depender de credenciais externas, documentar as configurações necessárias.

Priorizar segurança, acessibilidade, qualidade científica e experiência do usuário.

Começar com Química, usando as questões da pasta `quimicapdf` como primeiro conteúdo do banco, mas preparar a plataforma para expansão para todas as disciplinas do ENEM.

Construir cada fase, testar e validar antes de iniciar a próxima.

**OBJETIVO FINAL:** transformar a APROVAÊ em uma plataforma educacional de referência em preparação para o ENEM e vestibulares, combinando ciência, tecnologia, inteligência artificial, avaliação educacional e inclusão.

**APROVAÊ — Seu conhecimento abre caminhos. Sua aprovação começa aqui!**
