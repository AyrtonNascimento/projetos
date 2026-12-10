# APROVAÊ — Fases 1 a 3 (infraestrutura, banco de questões e área do estudante)

> Seu conhecimento abre caminhos. Sua aprovação começa aqui!

React + TypeScript + Tailwind CSS + Supabase (PostgreSQL, Auth, Row Level Security).

## O que a Fase 1 entrega

| Item | Onde |
|---|---|
| Marca (logotipo, ícone, paleta, tipografia Montserrat/Inter) | `src/components/Logo.tsx`, `public/icone.svg`, `src/index.css` |
| Página institucional (proposta, como funciona, estudantes, professores, simulados, acessibilidade, planos, FAQ, contato) | `src/pages/publico/Inicio.tsx` |
| Cadastro completo (nome, e-mail, senha, nascimento, perfil, instituição, UF/município via IBGE, termos, responsável legal p/ < 12 anos) | `src/pages/publico/Cadastro.tsx` |
| Login, confirmação de e-mail, recuperação e redefinição de senha, sessão persistente | `src/pages/publico/*`, `src/lib/auth.tsx` |
| Perfis: estudante, professor, instituição, administrador, com rotas protegidas | `src/components/Rotas.tsx` |
| Painel do administrador: visão geral, usuários (busca, perfil, ativar/desativar), disciplinas, registro de atividades | `src/pages/app/admin/*` |
| Meu Perfil, troca de senha, download dos próprios dados (LGPD) | `src/pages/app/*` |
| Acessibilidade em todas as telas: tamanho do texto, tema claro/escuro, alto contraste, reduzir animações, navegação por teclado, “pular para o conteúdo” | `src/components/BotaoAcessibilidade.tsx`, `src/lib/acessibilidade.tsx` |
| Banco de dados + RLS + auditoria | `supabase/migrations/0001_fase1.sql` |

Os painéis de estudante e professor mostram estados vazios honestos: não há dados fictícios.

## O que a Fase 2 entrega

| Item | Onde |
|---|---|
| Conteúdos de Química por série (48, editáveis: renomear, reordenar, mudar série, desativar, criar) | Admin → Conteúdos (`src/pages/app/admin/Conteudos.tsx`) |
| Matriz oficial do ENEM (INEP) de Ciências da Natureza: 8 competências e H1–H30, texto oficial | Admin → Competências e habilidades |
| Cadastro e edição de questões: contexto, enunciado, imagens com texto alternativo obrigatório, 5 alternativas com comentário, gabarito, dificuldade, origem, licença, conteúdos (com principal), habilidades com validação pedagógica | `/app/questoes/nova`, `src/pages/app/questoes/EditorQuestao.tsx` |
| Resolução em 5 partes (interpretação, fundamentação, passo a passo, análise das alternativas, síntese) | mesmo editor |
| Fórmulas e equações químicas (`$...$`, `$$...$$`, `\ce{...}`), tabelas e negrito em Markdown, com pré-visualização | `src/lib/questoes/render.ts` |
| Banco com filtros combináveis (disciplina, série, conteúdo, competência, habilidade, dificuldade, origem, status, importação, texto) | `/app/questoes` |
| Fluxo de qualidade: rascunho → em revisão → aprovada (só admin, e só se completa) → arquivada | função `aprovar_questao` + gatilho `proteger_questao` |
| Importação dos PDFs da pasta `quimicapdf` com revisão do administrador | Admin → Importar PDF |
| Banco, RLS e armazenamento privado | `supabase/migrations/0002_fase2_banco_questoes.sql` |

A habilidade **nunca** é atribuída automaticamente: quem classifica escolhe e marca como validada. Uma questão só é aprovada se tiver gabarito, 5 alternativas, resolução completa, conteúdo principal e ao menos uma habilidade validada.

## O que a Fase 3 entrega

| Item | Onde |
|---|---|
| Meu Painel: números gerais, meta semanal (questões e minutos), recomendações, evolução e atividade recente | `/app` (estudante) |
| Banco de questões com filtros (série, conteúdo, competência, habilidade, dificuldade, origem, texto, situação: não resolvidas, erradas…) e prática em sequência | Banco de Questões, `/app/estudar` |
| Estudar por série, conteúdo, competência ou habilidade, com o progresso de cada item | menu "Estudar por…" |
| Resolver questão: cronômetro (pausa com a aba escondida), correção no servidor, resolução em 5 partes e comentário de cada alternativa só depois de responder | `ResponderQuestao.tsx` |
| Meu Desempenho: acertos, erros, aproveitamento, evolução semanal/mensal (gráfico com tooltip e "ver como tabela"), conteúdos dominados e para reforço, competências, habilidades com dificuldade, recomendações | `/app/desempenho` |
| Histórico de respostas (filtro acertos/erros) e botão para apagar todo o histórico | `/app/historico` |
| Listas em PDF: escolhe filtros e quantidade, sorteia as questões e gera a folha A4 com cabeçalho, espaço de resposta, folha de respostas e gabarito. Versão do professor traz as resoluções | `/app/listas` → "Imprimir" → **Salvar como PDF** |
| Importação das listas em Word (.docx) da pasta `quimicapdf` | Admin → **Importar Word** |
| Funções seguras no banco | `supabase/migrations/0003_fase3_estudante.sql` |

O estudante nunca recebe gabarito nem resolução antes de responder: tudo passa por funções do banco (`estudo_*`, `responder_questao`), e a correção é feita no servidor. Questões de "uso interno" nunca entram em listas, prática ou PDFs.

O administrador vê a área do estudante pelo grupo **Área do estudante (prévia)** do menu.

## Configuração (uma vez)

### 1. Criar o projeto no Supabase
1. Crie uma conta em https://supabase.com e um projeto novo (região *South America (São Paulo)*).
2. Em **SQL Editor**, cole e execute todo o conteúdo de `supabase/migrations/0001_fase1.sql` depois o de `supabase/migrations/0002_fase2_banco_questoes.sql` (ela cria também os *buckets* privados `questoes` e `importacoes`) e por fim o de `supabase/migrations/0003_fase3_estudante.sql`. A 0002 e a 0003 podem ser executadas de novo sem estragar nada.
3. Em **Authentication → URL Configuration**:
   - *Site URL*: `http://localhost:5173` (troque pelo domínio quando publicar);
   - *Redirect URLs*: `http://localhost:5173/**` e, depois, `https://SEU-DOMINIO/**`.
4. Em **Authentication → Sign In / Providers → Email**: deixe *Confirm email* **ligado**.
5. (Recomendado) **Authentication → Emails**: traduza os modelos de e-mail para português e configure um SMTP próprio antes do lançamento (o SMTP padrão do Supabase tem limite baixo de envios).

### 2. Preencher o `.env.local`
Em **Project Settings → API** copie *Project URL*, a chave `anon` e a chave `service_role` para o `.env.local` (já existe, com os dados do administrador preenchidos).

> A `service_role` ignora todas as regras de segurança: ela fica **só** no `.env.local` da sua máquina, nunca no navegador nem no Git.

### 3. Instalar e criar o administrador
```bash
npm install
npm run criar-admin   # cria a conta de administrador e exige troca de senha no 1º acesso
npm run dev           # abre em http://localhost:5173
```

## Importar as questões da pasta `quimicapdf`

### Listas em Word (.docx)
Entre como administrador → **Importar Word** e selecione vários `.docx` de uma vez (os `.doc` antigos precisam ser salvos como `.docx` no Word antes).

1. A página lê cada arquivo no navegador: separa as questões, converte as equações do Word em fórmulas, guarda as figuras e reconhece a instituição de origem (ex.: “(UNICISAL)”, “Mackenzie-SP 2014”, “ENEM 2019”). O gabarito vem de “Gabarito: X” ou, quando a lista marca a alternativa certa com cor, como **sugestão** a confirmar.
2. Confira a tabela: tipo de cada questão, disciplina e conteúdo sugeridos, repetidas (entre arquivos e já no banco, pela assinatura do texto). Por padrão só vêm marcadas as objetivas e as questões em imagem; discursivas e somatórias ficam de fora (o banco só trabalha com 5 alternativas).
3. Escolha o que fazer com questões **sem fonte**: *autorais* (padrão) ou *terceiros — uso interno*.
4. Cada questão entra como **rascunho, privada**. Com instituição identificada, a licença é **“Vestibular/concurso, com a instituição citada”**, e a instituição aparece para o estudante e nos PDFs. ENEM com ano vira origem “ENEM oficial”.
5. Revise cada uma em **Revisar questões** (a lista do item “Notas da importação” diz o que conferir): transcreva as questões que vieram só como imagem, insira as figuras EMF/WMF que o navegador não lê (marcadas “FIGURA PENDENTE”), descreva as imagens, escolha a habilidade e escreva a resolução em 5 partes. Só depois de aprovada a questão aparece para os estudantes.

### Cadernos em PDF
Entre como administrador → **Importar PDF**. Para cada caderno:

| Caderno | PDF do caderno | PDF de gabarito | Questões |
|---|---|---|---|
| Bernoulli Simulado 0 – Dia 2 | o arquivo `GAB` (já traz enunciado + gabarito + resolução) | — | 91–135 |
| Bernoulli Simulado 1 – Dia 2 | o arquivo `GAB` | — | 91–135 |
| SAS – Dia 2 | o caderno | **não há gabarito na pasta**: as questões entram sem gabarito e ficam pendentes | 91–135 |

1. A página lê o PDF no próprio navegador, separa as questões e sugere a disciplina de cada uma (Química vem marcada). **Confira a lista**: a sugestão às vezes erra (ex.: questões de Biologia sobre DNA).
2. Ao importar, cada questão entra como **rascunho, privada, licença “terceiros — só uso interno”**, com a página original guardada para consulta.
3. Abra **Revisar questões** e, em cada uma: corrija o texto, recorte imagens/gráficos da página original (botão *Recortar da página*), escreva o texto alternativo, marque conteúdos e habilidades e complete a resolução em 5 partes.

> Material de terceiros (Bernoulli, SAS) fica restrito ao uso interno: nunca aparece para estudantes nem em PDFs distribuídos, mesmo aprovado. Os PDFs da pasta trazem a marca “Disponibilizado por Jardim da Babilônia”, ou seja, não vieram direto das editoras. Uso público exige autorização por escrito da editora; a alternativa é usar essas questões como inspiração para questões **autorais**.

## Testes
```bash
npm run build                        # checagem de tipos + build
node scripts/testes/testar-sql.mjs   # roda as migrações num PostgreSQL embutido e testa as regras de segurança
node scripts/testes/testar-indicadores.ts      # regras de domínio/reforço e recomendações
node scripts/importacao/verificar-docx.ts      # resumo do que a importação lê em cada .docx da pasta quimicapdf (--detalhe N mostra a questão N)
```

## Publicação — https://institutoidv.org/geptec/aprovae/

O APROVAÊ fica na pasta `projetos/aprovae` e vai para o ar junto com os outros projetos: a Hostinger acompanha o GitHub depois de cada push.

Como a Hostinger não roda `npm run build`, o site pronto é gerado na sua máquina e **versionado** na pasta `site/`. O `.htaccess` desta pasta serve só o `site/` (o código-fonte não abre pelo navegador) e faz todas as rotas (`/app`, `/entrar`…) abrirem o aplicativo.

Para publicar uma mudança:
```bash
npm run build                 # gera site/ com as chaves VITE_ do .env.local
git add aprovae && git commit -m "…" -- aprovae && git push   # na pasta projetos
```

No Supabase (**Authentication → URL Configuration**): *Site URL* `https://institutoidv.org/geptec/aprovae/` e, em *Redirect URLs*, `https://institutoidv.org/geptec/aprovae/**` (mantenha `http://localhost:5173/**` para desenvolver).

Só as chaves públicas (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) entram no `site/`. A `service_role` e a senha do administrador nunca entram no build.

## Segurança — resumo
- Senhas só como hash (Supabase Auth); regras mínimas: 8+ caracteres com maiúscula, minúscula, número e símbolo.
- RLS em todas as tabelas: cada usuário lê/edita só o próprio perfil; administrador lê/edita todos.
- Gatilho `proteger_profile` impede que um usuário mude o próprio perfil para admin, se reative, altere e-mail ou termos; impede o admin de remover o próprio acesso.
- O cadastro público só aceita os perfis estudante e professor.
- Questões: o professor vê e edita as próprias e lê as já publicadas; não aprova nem publica. Estudantes não leem a tabela de questões: recebem só o que as funções `estudo_*` entregam (sem gabarito nem resolução antes de responder), e só de questões aprovadas, públicas e de licença que permite uso.
- Respostas, metas e listas: cada estudante só vê as próprias; respostas e listas só são gravadas por funções que validam tudo no servidor.
- Imagens de questões e páginas importadas ficam em *buckets* privados, servidos por links temporários.
- `registro_atividades` guarda cadastro, login/logout, trocas de senha, mudanças de perfil e (des)ativações. Só administradores leem.

## Pendências antes do lançamento comercial
- Preencher razão social, CNPJ, encarregado (DPO) e foro em `Termos.tsx` e `Privacidade.tsx` e passar por revisão jurídica.
- SMTP próprio e modelos de e-mail em português.
- Ativar 2FA (MFA) para a conta de administrador.
