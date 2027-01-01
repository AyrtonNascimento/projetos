# RadioLab 3D: Séries Radioativas. Análise e plano (antes da V1.0)

Documento de trabalho de 31/12/2026, para o aval da coordenação. Nada foi programado ainda.

## 1. Os sete materiais originais

| Imagem | Conteúdo |
|---|---|
| Cartas das Partículas - P1 | 20 cartas de radionuclídeo: a série do U-238 inteira (15 cartas, Pb-206 em duas cópias) e o começo da série do Th-232 (Th-232, Ra-228, Ac-228, Th-228) |
| Cartas das Partículas - P2 | 20 cartas: a série do U-235, com a ramificação do Ac-227 (Fr-223) e duas cópias do trecho Pb-211 → Po-211 |
| Cartas das Partículas - P3 | 8 cartas de radionuclídeo (Ra-224, Rn-220, Po-216, Bi-212, dois Pb-212, Rn-219 e Po-215), mais 4 γ, 4 α e 4 β⁻ |
| Cartas das Partículas (geral) | 20 cartas de emissão: 8 α, 8 β⁻ e 4 γ |
| VERSO DE TODOS | 20 versos cinza "Partículas Radioativas" (impressos atrás de P1 e de P2) |
| VERSPO | 8 versos cinza e 12 versos coloridos (atrás de P3) |
| verso | 20 versos coloridos (atrás das cartas de emissão) |

**No total são 80 cartas:** 48 de radionuclídeo e 32 de emissão (12 α em vermelho, 12 β⁻ em azul e 8 γ em amarelo).

As cartas não trazem nome de autor, ano nem regras. Por isso, a autoria e as regras do jogo físico precisam vir da coordenação (veja as decisões, na seção 5).

## 2. Inventário científico das cartas

Conferi o Z impresso de cada carta pelo símbolo do elemento, e conferi também as cadeias das séries.

| # | Problema | Cartas | O certo | Situação |
|---|---|---|---|---|
| C1 | Pb-212 impresso com Z = 84 | as duas cartas Pb-212 de P3 | Pb tem Z = 82 | erro claro |
| C2 | A carta preta "Pb-212" ocupa o lugar do produto estável da série do tório | P3, a carta preta | Nas outras séries, a carta preta é o fim estável (Pb-206). Aqui deveria ser **Pb-208 (Z = 82)** | provável erro; confirmar |
| C3 | A carta preta "Po-211" ocupa o lugar do produto estável da série do U-235 | P2, as duas cartas pretas | O fim estável da série é o **Pb-207 (Z = 82)** | provável erro; confirmar |
| C4 | Faltam nuclídeos nas séries | — | Th-232: Po-212, Tl-208 e Pb-208. U-235: Tl-207 e Pb-207 (o Bi-211 decai quase todo por α, 99,7 %, até o Tl-207) | completar na versão digital |
| C5 | A série do neptúnio-237 não tem cartas | — | Np-237 → … → Bi-209, com o caminho estendido até o Tl-205 | criar as cartas (o prompt pede as quatro séries) |
| C6 | Notação: A fica no canto superior **direito** e Z no inferior esquerdo | todas as 48 | Na notação convencional, A e Z ficam os dois à esquerda (ᴬ_Z X) | a original fica como registro histórico |
| C7 | O verso usa o trevo de risco radiológico | todos os 80 | O prompt pede que o símbolo não seja usado sem motivo em atividades seguras | o original fica só no registro histórico; a versão digital ganha um verso novo (decisão D4) |

Conferi as contas do motor e todas batem com os casos obrigatórios do prompt:

| Caminho | α | β⁻ |
|---|---|---|
| U-238 → Pb-206 | 8 | 6 |
| U-235 → Pb-207 | 7 | 4 |
| Th-232 → Pb-208 | 6 | 4 |
| Np-237 → Bi-209 | 7 | 4 |
| Np-237 → Tl-205 | 8 | 4 |

Os valores de meia-vida e as frações das ramificações vão ser tirados do IAEA LiveChart e do NNDC/NuDat, com a fonte e a data em cada registro, e passam pela revisão científica antes de aparecer como dado definitivo. Nada será inventado.

## 3. O que reaproveitar do GEPTEC

| Peça | De onde vem | Para que serve no RadioLab |
|---|---|---|
| Estrutura da plataforma (rotas, telas, XP, jornada de 8 etapas, turmas, aula ao vivo, Professor, Validação, PWA) | OrganiLab 3D (`organica/`) e o prompt modelo (`modelos/prompt-modelo-organilab.md`) | o esqueleto inteiro |
| Física nuclear pronta: `decaimento()`, isótopos e blindagem; cenas de núcleo em 3D; RA e RV | NÚCLEO LAB (`NucleoLab/js/fisica.js`, `cena3d.js`, `xr.js`) | simulador de meia-vida e modelos de núcleo |
| Palco 3D comum, com RA, RV, toque, foto e gravação | Ludo (`palco3d.js`) | emissões animadas e cenas das séries |
| Cartões de RA (ArUco 36h12, QR Code, PDF 1/4/9 por folha, ZIP) e leitor pela câmera | Ludo (`cartoesra.js`, `leitorra.js`, `codigos.js`), AzoCartas e OxiNomes | cartões das 80 cartas; marcadores novos, distantes dos de todos os outros jogos |
| Login, painel do professor, acessibilidade, captura, contador | `auth.js`, `acessibilidade.js`, `captura.js`, `contador.js` | iguais aos dos outros projetos |
| GDD, GEPTEC Valida, Diagnóstico, painel de logos, conferência offline | `api/_gdd_jogos.mjs`, `admin/`, `ferramentas/` | registro institucional |
| Three.js r170 | `geometriamolecular/vendor/three` (é a mesma versão do LABQUIM) | 3D |

## 4. Matriz de rastreabilidade dos 50 tópicos (situação de partida: tudo "Não iniciado")

| Seção | Requisito | Versão | Reaproveita |
|---|---|---|---|
| 1 | Diretrizes, padrão OrganiLab | V1.0 | OrganiLab |
| 2 | Material original, galeria de 7 versões, registro de correções | V2.0 | Ludo (cartas corrigidas) |
| 3 | Seis trilhas de aprendizagem | V4.0 | OrganiLab |
| 4 | Objetivos de aprendizagem | V4.0 | — |
| 5 | SPA, menu temático agrupado | V1.0 | OrganiLab |
| 6 | Jornada: 10 mundos, 60 unidades | V4.0 | OrganiLab |
| 7 | Oito etapas por unidade | V4.0 | OrganiLab |
| 8 | Biblioteca conceitual, três níveis de representação | V4.0 | Ludo (Aprender) |
| 9 | Leis das emissões (α, β⁻, β⁺, γ, captura eletrônica) | V2.0 | — |
| 10 | Jogo das séries, 15 etapas de partida | V2.0 | — |
| 11 | Cartas digitais (cor, símbolo e padrão) | V2.0 | Ludo |
| 12 | Motor matemático determinístico | V2.0 | — |
| 13 | Gama: balanço nuclear e espectroscopia | V2.0 e V3.0 | — |
| 14 | Quatro séries, com ramificações | V2.0 e V3.0 | — |
| 15 | Construtor Nuclear com validação dupla | V3.0 | OrganiLab (construtor) |
| 16 | Doze modos de jogo | V2.0 a V9.0 | — |
| 17 | Seis níveis de dificuldade | V2.0 | — |
| 18 | Modelos 3D em quatro estilos, com alternativa 2D | V5.0 | NÚCLEO LAB, palco do Ludo |
| 19 | RadioLab RA (ArUco, QR, duas cartas) | V6.0 | Ludo, AzoCartas |
| 20 | Universo Nuclear VR | V6.0 | Ludo (Universo), palco |
| 21 | Gerador de cartões | V6.0 | Ludo (cartões de RA) |
| 22 | Laboratório virtual, 10 experimentos | V7.0 | NÚCLEO LAB |
| 23 | Simulador de meia-vida | V7.0 | NÚCLEO LAB (`decaimento`) |
| 24 | Oito investigações | V7.0 | OrganiLab |
| 25 | Mundo Real, 15 módulos | V7.0 | OrganiLab |
| 26 | Cientistas, linha do tempo e minijogo | V4.0 | OrganiLab, OxigenoDados |
| 27 | Mascote | V1.0 | — |
| 28 | XP, 10 níveis, medalhas | V8.0 (base na V1.0) | OrganiLab |
| 29 | Feedback por tipo de erro, 3 níveis de ajuda | V2.0 | — |
| 30 | Banco de 500 questões | V8.0 | OxigenoDados (Etapa 6) |
| 31 | Acessibilidade WCAG 2.2 AA | todas | `acessibilidade.js` |
| 32 | Perfis e controle no servidor | V1.0 | `auth.js`, api |
| 33 | Turmas e aula ao vivo | V9.0 | OrganiLab, OxigenoDados |
| 34 | Dashboards | V9.0 | OrganiLab |
| 35 | Fundamentação e caderno do professor | V10.0 | Aba Professor |
| 36 | BNCC (conferir os textos oficiais) | V4.0 | — |
| 37 | GEPTEC Valida | V10.0 | `geptec-valida` |
| 38 | Linhas de Pesquisa | V1.0 | lista oficial |
| 39 | Identidade visual, logo e ícone | V1.0 | painel de logos |
| 40 | Base de 60 nuclídeos com fonte | V1.0 | — |
| 41 | Infraestrutura (PHP 8.5, MySQL `radiolab_`) | V1.0 | `api/_base.php` |
| 42 | PWA e uso offline | V1.0 | `ferramentas/conferir-offline.mjs` |
| 43 | LGPD e privacidade | V1.0 e V9.0 | regras GEPTEC |
| 44 | Estúdio 3D e captura | V5.0 | `captura.js`, `3d/` |
| 45 | GDD | todas | `api/_gdd_jogos.mjs` |
| 46 | Dez versões, uma por vez | — | — |
| 47 | Testes e casos científicos | todas | testes do Ludo e do NÚCLEO LAB |
| 48 | Aba de Auditoria do Produto Educacional | V1.0 | — |
| 49 | Relatório de cada versão | todas | — |
| 50 | Instrução final | — | — |

Na V1.0, a aba de Auditoria vai ler esta matriz requisito por requisito (seção 48). Os percentuais serão calculados só sobre o que tiver sido verificado.

## 5. Decisões pendentes

- **D1. Pasta e id.** O prompt diz `projetos/radiolab`, mas o pedido foi usar a pasta `particulasradioativas`. A proposta é usar a pasta `particulasradioativas` com o id `radiolab`.
- **D2. Autoria do jogo físico "Partículas Radioativas".** As cartas não trazem autor. Quem é o autor, e de que ano é o jogo?
- **D3. Regras do jogo físico.** As imagens mostram só as cartas. Existe um manual? Sem ele, a mecânica sai do prompt (seções 10 a 17) e fica registrada como adaptação.
- **D4. O trevo de risco no verso.** A proposta é deixá-lo só na versão original da galeria e criar um verso novo, com a identidade do RadioLab.
- **D5. As correções C1 a C5.** Precisam do aval: o Pb-212 passa para Z = 82, a carta preta do tório vira Pb-208, as pretas do U-235 viram Pb-207, entram as cartas que faltam e é criada a série do neptúnio.
- **D6. Linhas de Pesquisa.** O prompt traz nomes diferentes da lista oficial. A proposta é usar a lista oficial, nas Linhas 1 (Tecnologias Educacionais e Jogos), 3 (Experimentação Científica e Tecnológica) e 4 (Recursos Didáticos e Inovação Pedagógica).
- **D7. Nome do mascote.** "Núcleo" se confunde com o NÚCLEO LAB, que já existe. Sugestões: Nuclídeo, Isótopo ou Rádio.
- **D8. Escala.** São 60 unidades, 500 questões e 10 versões. A proposta é entregar uma versão por vez, com aval, como no Ludo.

## 6. O que entra na V1.0 (fundação), se aprovada

1. A pasta com a mesma estrutura do OrganiLab: `index.html`, as rotas, o menu agrupado (Aprender, Jogar, Explorar, RA/RV, Turmas, Professor e Sobre), PWA, `sw.js` e uso offline conferido.
2. A identidade visual na paleta do prompt (#10253B, #00A9E0, #10B981, #FACC15, #EF4444) e os modelos de ícone no painel de logos.
3. A base científica inicial em `dados/nuclideos.json`: os nuclídeos das quatro séries, com A, Z, N, meia-vida, modos, produtos, ramificações, fonte e status de revisão. São cerca de 45 nas séries, e 60 com os complementares.
4. O motor matemático (seção 12), com os testes dos casos obrigatórios da seção 47.
5. Autenticação GEPTEC, a API `api/radiolab.php` com as tabelas `radiolab_` e o registro no site, no GDD, no Diagnóstico e no Valida.
6. A aba **Auditoria do Produto Educacional**, com esta matriz.
7. O mascote em 2D. Todo o resto aparece como "em desenvolvimento", sem botão falso.

## 7. Situação em 01/01/2027: as dez versões entregues

| Versão | O que entrou | Commit |
|---|---|---|
| V1.0 | Base de 76 nuclídeos (IAEA), motor do balanço, mapa das séries, cartas corrigidas (C1 a C8) | ver o GDD |
| V1.1 | 3D, RA e RV do núcleo | ver o GDD |
| V2.0 | 80 cartas digitais, regras e modos básicos | 41be0e1 |
| V3.0 | Construtor de séries | 1e0524f |
| V4.0 | Jornada de 8 mundos e 6 trilhas | 21c2fbe |
| V5.0 | Modelos 3D | 6d296f3 |
| V6.0 | RA/RV e cartões | 6cbd4ec |
| V7.0 | Laboratório e Mundo Real | 0802861 |
| V8.0 | XP e banco de 527 questões | 2a6049f |
| V9.0 | Turmas, aula ao vivo e painel | 71f4b4f |
| V10.0 | Caderno do professor e BNCC (47e3450); 12 modos, acessibilidade, Valida e auditoria | ver o GDD |

### Acessibilidade (seção 31)

Verificação automática em navegador sem janela, nas 44 páginas, a 390 px e a 1280 px: idioma da página, um único h1, ordem dos títulos, texto alternativo, nome de botões e links, rótulos dos campos, alvos de pelo menos 24 px, tabindex positivo, elementos com foco escondidos, ids repetidos, contraste do texto (4,5:1, ou 3:1 no texto grande) e foco visível em 25 tabulações por página.

Achados e correções: o verde da barra GEPTEC (#1f8a3b, 4,41:1 sobre branco) passou a #1b7a34; os títulos dos gráficos deixaram de ser h4 soltos; o painel ganhou um h2. Depois disso, nenhum problema nas duas larguras.

Não foi feito: teste com leitor de tela real (NVDA, TalkBack, VoiceOver) e com pessoas com deficiência. O contraste sobre imagens e dentro das cenas 3D não é medido pela verificação.

### O que continua pendente

- Revisão científica dos 76 registros e revisão pedagógica do caderno e do mapa da BNCC pela equipe.
- Teste em aparelhos reais (RA com cartão impresso, RV com óculos) e com uma turma real.
- Coleta do GEPTEC Valida com juízes e estudantes.
- Modo de espectroscopia (R19): bloqueado até a base ter os níveis de energia do IAEA.
