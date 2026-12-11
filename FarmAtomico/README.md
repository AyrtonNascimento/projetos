# Farm Atômico — O Caminho da Aura

Plataforma educacional de Química do GEPTEC (IFAL Campus Batalha). Módulo 01: Modelos Atômicos e Estrutura Atômica, em 12 eixos.

Endereço: https://institutoidv.org/geptec/FarmAtomico/

**Linhas de Pesquisa do GEPTEC:** Linha 1 (Tecnologias Educacionais e Jogos) e Linha 4 (Recursos Didáticos e Inovação Pedagógica).

## O que tem

Estudante:
- Farm Individual: o jogo original, com 3 vidas, 3 pulos e 1 ajuda dos universitários.
- Desafio Diário.
- Revisão Inteligente por eixo.
- Simulados com quantidade e tempo configuráveis.
- Atividades da turma.
- Arena de Química ao vivo, nos modos individual, equipes ou cooperativo.
- Laboratório da Aura, com 12 eixos: explicação, linha do tempo, animações com legenda, mídias e fixação.
- **Jornada 3D dos Modelos Atômicos** (`#/jornada`): linha do tempo de Demócrito ao modelo quântico, com retrato "vivo" de cada cientista (movimento, luz e voz com legenda sincronizada), modelo em 3D, experimento interativo em 3D (divisão da matéria, reação de Dalton, tubo de raios catódicos, lâmina de ouro com zoom atômico, teste de chama com espectro, descoberta do nêutron e dupla fenda), desafio e avanço de cada modelo, Química no dia a dia, pergunta relâmpago, Passaporte Atômico e jogo "Quem disse?".
- **Moléculas 3D** (`#/moleculas`): água, CO₂, O₂, metano, amônia, etanol e o cristal de NaCl.
- **Realidade Aumentada** em toda cena 3D: WebXR com rastreamento (Android/Chrome com ARCore), AR Quick Look (iPhone/iPad, arquivo USDZ gerado na hora) e câmera sobreposta (qualquer celular). **Realidade Virtual**: óculos de celular (VR Box/Cardboard), visor WebXR (Quest, Pico) e tela inteira.
- Fórum.
- Conquistas, missões e ranking (opcional).
- Central de Evolução, com 6 gráficos.
- Autoavaliação depois de cada atividade.

Professor (precisa de aprovação do admin):
- Turmas, com adaptações por estudante.
- Atividades.
- Questões novas, com imagem.
- Materiais e vídeos por eixo, incluindo versão em Libras.
- Salas da Arena.
- Moderação do fórum.
- Painel com 7 gráficos feitos só com dados reais, mais exportação CSV, PNG e PDF.

Acessibilidade:
- Usa o painel compartilhado do GEPTEC (`../acessibilidade.js`).
- Quem ativou "mais tempo" recebe ×1,5 no tempo; o professor pode dar ×2 ou ×3 por turma.
- Pausa, teclado (A–E, P, setas) e legendas nas animações.
- Modo sem movimento.

## Arquivos

| Onde | O quê |
|---|---|
| `index.html`, `js/`, `css/` | Front-end: ES modules, sem build |
| `dados/questoes.json` | Banco auditado (gerado por `scripts/gerar-banco.mjs`) |
| `dados/laboratorio.json` | Conteúdo dos 12 eixos |
| `midia/` | Imagens e animações das questões |
| `js/jornada.js`, `js/cenas.js`, `js/cena3d.js`, `dados/jornada.json` | Jornada 3D, cenas 3D e motor de RA/RV |
| `lib/three/` | Three.js r170 (licença MIT) |
| `img/cientistas/` | Retratos de domínio público (Wikimedia Commons); créditos em `dados/jornada.json` e na página de cada modelo. O de Demócrito é uma pintura de Ribera (1630): não existe retrato real dele. |
| `originais/` | O jogo original (`FarmAtomico.HTML`) e as mídias, guardados sem alteração |
| `../api/farm.php`, `farm-sala.php`, `farm-arquivo.php`, `_farm.php` | API PHP + MySQL |

## Auditoria do banco original

O array original tinha 41 posições, das quais 40 eram questões únicas:
- A posição 40 estava vazia.
- A q01 aparecia duplicada (posições 1 e 38).

Correções feitas:
- **Gabarito corrigido:** q11, de B para C.
- **Alternativas ajustadas** (redação ou duplicidade): q01, q10, q13, q15 e q37.
- **Variantes** (mesma ideia de outra questão; continuam no banco): q12 (de q04), q16 (de q06), q17 (de q07), q24 (de q14), q26 (de q18) e q27 (de q13).
- **Para revisão do professor:** q04, q19, q22 e q29. O admin pode publicar uma versão revisada pelo painel ("revisar original"), e a original fica preservada.

Nenhuma questão foi inventada para substituir as originais.

## Configuração no servidor

1. **`segredos.php`** fica na raiz de `projetos/`, fora do git, e é enviado à mão. A Farm usa as mesmas chaves do resto do GEPTEC: `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, `ADMIN_EMAIL`, `ADMIN_SENHA`. Não há chave nova.
2. **Tabelas:** são criadas sozinhas no primeiro acesso (prefixo `farm_`).
3. **Professores:**
   - O professor pede acesso pela aba Professor.
   - O admin aprova em Professor → Aprovações.
   - Quem já foi aprovado na GeoMol Quest também vale.
4. **Vídeos e simulações externas:**
   - Os links PhET de cada eixo já estão no conteúdo.
   - Vídeos (YouTube etc.) e versões em Libras são cadastrados pelo professor em Professor → Materiais.
5. **Estudantes na turma:** o professor inclui o e-mail de quem já tem conta no GEPTEC. A conta é criada pelo próprio estudante, com o aceite de uso de dados (LGPD).

## O que foi verificado (11/12/2026)

O teste rodou num servidor local isolado: PHP 8, MariaDB 11.4 e um banco de teste. Não tocou no banco de produção.

- **API, 78 checagens sem falha.**
  - Contas e aprovação de professor.
  - Pontuação no servidor do Farm (vidas e limite de pulos), do Diário, do Simulado e das atividades (limite de tentativas, bloqueio de quem é de fora da turma).
  - Autoavaliação, visita ao laboratório, histórico e ranking.
  - Turma por e-mail e adaptação; questão do professor visível só para a turma dele.
  - Fórum com moderação; um estudante não consegue moderar.
  - Arena completa: entrar, responder uma vez só, entrada tardia, pausa, revelar, próxima, encerrar e ranking. O gabarito não vai para o estudante antes da hora.
  - Painel e ficha do estudante.
  - CSV exige login; "meus dados" (LGPD); upload e leitura de imagem.
- **Correção feita no teste:** a consulta de "questões que mais erro" quebrava no MariaDB (`ORDER BY` com alias de agregado). Já está corrigida.
- **Navegador (Edge headless):** 83 telas, todas as rotas e os 12 eixos, em 390 px e 1280 px.
  - Nenhuma tem rolagem horizontal, erro de JavaScript da página ou texto de erro.
  - Uma partida completa do Farm chegou ao resultado e à autoavaliação.

Ainda não testado:
- A Arena com uma turma real em celulares diferentes ao mesmo tempo (a sincronização é por consulta a cada 1,5 s).
- O uso com leitor de tela real (NVDA/TalkBack).
- O servidor da Hostinger em si.
