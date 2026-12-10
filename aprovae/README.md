# APROVAÊ — Fases 1 a 3 (infraestrutura, banco de questões e área do estudante)

> Seu conhecimento abre caminhos. Sua aprovação começa aqui!

React + TypeScript + Tailwind CSS no navegador; API em PHP (`api/`) e o **mesmo banco MySQL dos outros projetos da pasta `projetos`** (tabelas com prefixo `aprovae_`).

## O que a Fase 1 entrega

| Item | Onde |
|---|---|
| Marca (logotipo, ícone, paleta, tipografia Montserrat/Inter) | `src/components/Logo.tsx`, `public/icone.svg`, `src/index.css` |
| Página institucional (proposta, como funciona, estudantes, professores, simulados, acessibilidade, planos, FAQ, contato) | `src/pages/publico/Inicio.tsx` |
| Cadastro completo (nome, e-mail, senha, nascimento, perfil, instituição, UF/município via IBGE, termos, responsável legal p/ < 12 anos) | `src/pages/publico/Cadastro.tsx` |
| Login, recuperação e redefinição de senha por e-mail, sessão persistente (cookie HttpOnly) | `src/pages/publico/*`, `src/lib/auth.tsx`, `api/_conta.php` |
| Perfis: estudante, professor, instituição, administrador, com rotas protegidas | `src/components/Rotas.tsx` |
| Painel do administrador: visão geral, usuários (busca, perfil, ativar/desativar), disciplinas, registro de atividades | `src/pages/app/admin/*` |
| Meu Perfil, troca de senha, download dos próprios dados (LGPD) | `src/pages/app/*` |
| Acessibilidade em todas as telas: tamanho do texto, tema claro/escuro, alto contraste, reduzir animações, navegação por teclado, “pular para o conteúdo” | `src/components/BotaoAcessibilidade.tsx`, `src/lib/acessibilidade.tsx` |
| Banco de dados, permissões e auditoria | `api/_esquema.php`, `api/_conta.php` |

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
| Fluxo de qualidade: rascunho → em revisão → aprovada (só admin, e só se completa) → arquivada | `acao_questao_aprovar` e `pendencias()` em `api/_questoes.php` |
| Importação dos PDFs da pasta `quimicapdf` com revisão do administrador | Admin → Importar PDF |
| Permissões e imagens guardadas no banco | `api/_questoes.php`, `api/imagem.php` |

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
| Regras do estudante no servidor | `api/_estudo.php` |

O estudante nunca recebe gabarito nem resolução antes de responder: tudo passa pela API (`estudo_*`, `responder`), e a correção é feita no servidor. Questões de "uso interno" nunca entram em listas, prática ou PDFs.

O administrador vê a área do estudante pelo grupo **Área do estudante (prévia)** do menu.

## Banco de dados e API

- O APROVAÊ usa o banco MySQL da pasta `projetos` (o mesmo dos jogos), lido de `../segredos.php` (fora do GitHub). Não há `.env` com senhas.
- As tabelas `aprovae_*` nascem sozinhas no primeiro acesso à API (`api/_esquema.php`), já com a matriz do ENEM (CN) e os 48 conteúdos de Química. Para mudar a estrutura, altere o arquivo e suba `ESQUEMA_VERSAO`.
- As contas do APROVAÊ são separadas das contas dos jogos (`aprovae_usuarios`).
- Imagens das questões e páginas dos PDFs importados ficam no próprio banco (`aprovae_arquivos`) e só saem por `api/imagem.php`, que confere quem pode vê-las.
- E-mails (recuperar senha) usam o SMTP do `config.php` da pasta `projetos`, com o remetente “APROVAÊ”.

### Administrador
No primeiro acesso, a API cria a conta de administrador com `APROVAE_ADMIN_EMAIL` e `APROVAE_ADMIN_SENHA` do `segredos.php`. Se essas chaves não existirem, usa `ADMIN_EMAIL` e `ADMIN_SENHA` (as mesmas do painel dos jogos). A senha serve só para o primeiro acesso: o sistema pede uma nova logo ao entrar.

### Desenvolver na sua máquina
```bash
npm install
php -S 127.0.0.1:8765 -t ..   # na pasta aprovae: API local usando o segredos.php de projetos
npm run dev                   # em outro terminal: http://localhost:5173 (o /api vai para o PHP local)
```
Com `APROVAE_SEM_EMAIL=1` no ambiente do PHP, os e-mails não são enviados (só aparecem no log).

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
node scripts/testes/testar-indicadores.ts      # regras de domínio/reforço e recomendações
node scripts/importacao/verificar-docx.ts      # resumo do que a importação lê em cada .docx da pasta quimicapdf (--detalhe N mostra a questão N)
```

## Publicação — https://institutoidv.org/geptec/aprovae/

O APROVAÊ fica na pasta `projetos/aprovae` e vai para o ar junto com os outros projetos: a Hostinger acompanha o GitHub depois de cada push.

Como a Hostinger não roda `npm run build`, o site pronto é gerado na sua máquina e **versionado** na pasta `site/`. O `.htaccess` desta pasta serve só o `site/` (o código-fonte não abre pelo navegador) e faz todas as rotas (`/app`, `/entrar`…) abrirem o aplicativo.

O `.htaccess` deixa passar a pasta `api/` (PHP); nela, os arquivos `_*.php` são internos e não abrem pelo navegador.

Para publicar uma mudança:
```bash
npm run build                 # gera site/
git add aprovae && git commit -m "…" -- aprovae && git push   # na pasta projetos
```

Nenhuma senha entra no `site/` nem no Git: o banco é lido do `segredos.php`, que fica só no servidor.

## Segurança — resumo
- Senhas só como hash (`password_hash`); regras mínimas: 8+ caracteres com maiúscula, minúscula, número e símbolo. Limite de tentativas em entrar, cadastrar e recuperar senha.
- Sessão em cookie HttpOnly e SameSite; toda chamada à API exige o cabeçalho `X-Aprovae`, que outro site não consegue enviar. Trocar ou redefinir a senha, ou ter a conta desativada, derruba as sessões abertas em outros aparelhos.
- Cada usuário lê e edita só o próprio perfil e não muda o próprio perfil, e-mail, termos nem situação; o admin não remove o próprio acesso. O cadastro público só aceita estudante e professor.
- Questões: o professor vê e edita as próprias e lê as já publicadas; não aprova nem publica. O estudante recebe só o que as ações `estudo_*` entregam (sem gabarito nem resolução antes de responder), e só de questões aprovadas, públicas e de licença que permite uso. A correção é feita no servidor.
- Respostas, metas e listas: cada estudante só vê as próprias.
- Imagens enviadas são conferidas pelo conteúdo (PNG, JPG, WEBP, SVG); SVG é servido com CSP que impede scripts.
- `aprovae_registro` guarda cadastro, login/logout, trocas de senha, mudanças de perfil, (des)ativações e aprovações. Só administradores leem.

## Pendências antes do lançamento comercial
- Preencher razão social, CNPJ, encarregado (DPO) e foro em `Termos.tsx` e `Privacidade.tsx` e passar por revisão jurídica.
- Confirmação de e-mail no cadastro (hoje a conta é liberada na hora).
- Ativar 2FA (MFA) para a conta de administrador.
