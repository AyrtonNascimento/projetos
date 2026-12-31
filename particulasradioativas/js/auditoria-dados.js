/* RadioLab 3D · matriz de rastreabilidade (seção 48 do prompt). Sem DOM.
   Um requisito por linha, com a seção de origem. Regras desta matriz:
   - "Testado e aprovado" só quando a coordenação aprovou depois dos testes; teste automático não basta;
   - "Em testes": feito e com teste automático passando, à espera da conferência em aparelho real ou da coordenação;
   - os percentuais saem só das linhas daqui, nunca de estimativa;
   - implementar não é o mesmo que aprovar na ciência ou validar na pedagogia.
   Atualizar esta lista a cada versão, junto com o GDD. */
export const STATUS = ["Não iniciado", "Em desenvolvimento", "Parcialmente implementado", "Implementado", "Em testes", "Testado e aprovado", "Necessita correção", "Bloqueado por dependência"];
export const INDICADORES = [["tecnologica", "Implementação tecnológica"], ["cientifica", "Qualidade científica"], ["pedagogica", "Qualidade pedagógica"], ["acessibilidade", "Acessibilidade"], ["gamificacao", "Gamificação"], ["3d", "3D"], ["ra", "RA"], ["rv", "RV"], ["questoes", "Banco de questões"], ["turmas", "Turmas"], ["multiplayer", "Multiplayer"], ["validacao", "Validação"], ["documentacao", "Documentação"]];
export const ATUALIZADO = "2026-12-31";

const NI = "Não iniciado", ET = "Em testes", PI = "Parcialmente implementado", BD = "Bloqueado por dependência";
/* [código, seção, descrição, prioridade, versão, status, arquivo, rota, evidência, teste, resultado, limitações, pendências, indicadores] */
const L = [
  ["R01", 1, "Seguir as diretrizes do GEPTEC e o padrão OrganiLab (rotas #/, módulos ES, sem etapa de compilação)", "Alta", "V1.0", ET, "index.html, js/app.js", "#/inicio", "Rotas e módulos no mesmo formato do OxigenoDados 3D", "Navegação sem janela a 390 px e 1280 px", "Todas as rotas abrem sem erro", "", "", "tecnologica"],
  ["R02", 2, "Preservar o material original e a autoria (Ayrton Matheus da Silva Nascimento)", "Alta", "V1.0", PI, "js/sobre.js, js/baralho.js, js/cartas.js", "#/cartas", "Autoria (2025) em Sobre e nas cartas; cada carta digital guarda o que estava impresso na original", "Navegação e testes do baralho", "Passaram", "As 7 imagens das pranchas originais ficam fora do site; a galeria mostra as cartas redesenhadas, com o registro do impresso", "", "documentacao"],
  ["R03", 2, "Registro das correções científicas das cartas (C1 a C7)", "Alta", "V1.0", ET, "js/sobre.js, js/baralho.js, dados/nuclideos.json", "#/cartas", "Correções C1 a C7 listadas e aplicadas nas cartas digitais; aprovadas pela coordenação em 31/12/2026", "Teste: Pb-212 com Z = 82 na base; 80 cartas na base", "Passaram", "C8 (Pa-234 → Pa-234m) proposta na V2.0, aguarda aprovação", "Aprovar a C8", "cientifica,documentacao"],
  ["R04", 2, "Verso digital novo, sem o trevo de risco (decisão D4)", "Média", "V1.0", ET, "js/verso.js", "#/sobre", "Verso desenhado em SVG", "Navegação", "Aparece em Sobre", "", "", "tecnologica"],
  ["R05", 3, "Seis trilhas de aprendizagem", "Alta", "V4.0", NI, "", "", "", "", "", "", "", "pedagogica"],
  ["R06", 4, "Objetivos de aprendizagem", "Alta", "V4.0", NI, "", "", "", "", "", "", "", "pedagogica"],
  ["R07", 5, "Página única com rotas #/ e menu temático agrupado", "Alta", "V1.0", ET, "index.html, js/app.js, css/radiolab.css", "#/inicio", "Menu em 6 grupos; no celular abre um por vez", "Navegação a 390 px e 1280 px", "Sem rolagem lateral", "Os itens das próximas versões aparecem como em desenvolvimento, sem link", "", "tecnologica,acessibilidade"],
  ["R08", 5, "Painel administrativo só para autorizados", "Alta", "V1.0", ET, "js/auditoria.js, editar.html", "#/auditoria", "A aba some para quem não é administrador e a página recusa", "Navegação como visitante e como administrador", "Passou", "", "", "tecnologica"],
  ["R09", 6, "Jornada Nuclear: 10 mundos e 60 unidades", "Alta", "V4.0", NI, "", "", "", "", "", "", "", "pedagogica,gamificacao"],
  ["R10", 7, "Oito etapas em cada unidade", "Alta", "V4.0", NI, "", "", "", "", "", "", "", "pedagogica"],
  ["R11", 8, "Biblioteca conceitual com três níveis de representação", "Média", "V4.0", NI, "", "", "", "", "", "", "", "pedagogica"],
  ["R12", 9, "Leis das emissões α, β⁻, β⁺, γ e captura eletrônica", "Alta", "V1.0", PI, "js/motor.js, js/partida.js", "#/jogar", "Função emitir() com as seis transformações, usada no jogo", "Testes de unidade (α, β⁻, β⁺, CE, γ, TI)", "Passaram", "O jogo usa α, β⁻ e γ; β⁺ e CE aparecem só nas fichas e no 3D", "", "cientifica"],
  ["R13", 10, "Jogo das séries radioativas (15 etapas da partida)", "Alta", "V2.0", ET, "js/jogar.js, js/partida.js", "#/jogar/cadeia", "Palpite, cartas uma a uma, equação a cada passo, conservação, ramificações e comparação com a série", "scripts/testes.mjs (todos os modos, 5 níveis, 40 sorteios) e navegador sem janela a 390 e 1280 px", "Passaram", "Tabela periódica interativa e diagrama comparativo ficam para a V3.0; a partida em andamento não é guardada se a página fechar", "Conferência em aparelho real e pela coordenação", "gamificacao"],
  ["R14", 11, "Cartas digitais com cor, símbolo e padrão", "Alta", "V2.0", ET, "js/cartaui.js, js/cartas.js, js/baralho.js", "#/cartas", "108 cartas: cor original, A e Z à esquerda, padrão α listras, β⁻ pontos, γ ondas; Virar, Ouvir e Ver em 3D", "Navegador sem janela (galeria, filtros, verso)", "Passou", "Narração usa a voz do navegador; modelo 3D abre a ficha do nuclídeo", "Conferência em aparelho real", "acessibilidade"],
  ["R15", 12, "Motor matemático determinístico (α = ΔA/4; β⁻ = Zf − Zi + 2α)", "Alta", "V1.0", ET, "js/motor.js", "#/nuclideos", "Balanço com os passos da conta; usado na ficha de cada nuclídeo", "Os 5 casos obrigatórios", "Passaram", "", "Revisão científica do motor", "cientifica,tecnologica"],
  ["R16", 12, "Recusar quantidades negativas ou fracionárias", "Alta", "V1.0", ET, "js/motor.js", "", "Motivos 'fracionario', 'negativo' e 'massa'", "Testes de unidade", "Passaram", "", "", "cientifica"],
  ["R17", 12, "Apontar a etapa em que o estudante errou", "Alta", "V1.0", ET, "js/motor.js, js/partida.js, js/jogar.js", "#/jogar", "Retorno com a categoria do erro em todos os modos", "Testes de unidade e navegador sem janela", "Passaram", "", "Conferência pela coordenação", "pedagogica"],
  ["R18", 13, "Gama: 'Não é possível determinar com os dados fornecidos'", "Alta", "V1.0", ET, "js/motor.js", "#/nuclideos", "O balanço nunca dá número de γ", "Testes de unidade", "Passaram", "", "", "cientifica"],
  ["R19", 13, "Modo de espectroscopia (níveis de energia e transições)", "Alta", "V3.0", NI, "", "", "", "", "", "A base ainda não tem os níveis de energia (só o do Pa-234m)", "", "cientifica"],
  ["R20", 14, "Quatro séries, com as ramificações", "Alta", "V1.0", ET, "dados/nuclideos.json, js/motor.js", "#/nuclideos", "U-238, U-235, Th-232 e Np-237 completas, com as ramificações do IAEA", "Testes: caminhos, probabilidades e famílias de massa", "Passaram", "", "Revisão científica", "cientifica"],
  ["R21", 14, "Diferenciar balanço matemático de transição documentada", "Alta", "V1.0", ET, "js/motor.js", "#/nuclideos", "Função analisar() separa as duas respostas", "Np-237 → Pb-205: a conta fecha, mas não há transição", "Passou", "", "", "cientifica"],
  ["R22", 15, "Construtor Nuclear com validação dupla", "Alta", "V3.0", NI, "", "", "", "", "", "", "", "cientifica,gamificacao"],
  ["R23", 16, "Doze modos de jogo", "Alta", "V2.0 a V9.0", PI, "js/partida.js, js/jogar.js", "#/jogar", "7 de 12 modos jogáveis; os outros 5 aparecem com a versão em que entram", "scripts/testes.mjs e navegador sem janela", "Passaram", "Detetive (V3.0), Memória (V8.0), Meia-vida (V7.0), Cooperativa e Professor (V9.0)", "", "gamificacao"],
  ["R24", 17, "Seis níveis de dificuldade", "Média", "V2.0", PI, "js/partida.js", "#/jogar", "5 de 6 níveis, com sugestão de subir ou descer", "scripts/testes.mjs (5 níveis)", "Passaram", "O nível Pesquisador entra na V7.0", "", "gamificacao"],
  ["R25", 18, "Modelos 3D em quatro estilos, com alternativa 2D", "Alta", "V1.1", PI, "js/palco3d.js, js/cenas3d.js", "#/nuclideo/u-238", "Núcleo em esferas e esquemático, transformação α, β⁻, β⁺, CE e γ animada, antes e depois; velocidade, quadro a quadro, reinício e tela cheia; desenho 2D e descrição", "Navegador sem janela (WebGL em software)", "Ver o resultado do teste", "Integração ao Estúdio 3D e o núcleo do mascote em 3D ficam para a V5.0", "Teste em celular real", "3d,acessibilidade"],
  ["R26", 19, "RadioLab RA (ArUco, QR e duas cartas)", "Alta", "V6.0", PI, "js/palco3d.js", "#/universo", "RA com a câmera do aparelho e, com WebXR, o modelo na mesa", "Navegador sem janela com câmera falsa", "Abre e fecha", "Marcadores ArUco e QR nas cartas, duas cartas e Quick Look entram na V6.0", "Teste com câmera de celular real", "ra"],
  ["R27", 20, "Universo Nuclear em RV", "Alta", "V6.0", PI, "js/palco3d.js, js/universo.js", "#/universo", "RV em tela cheia com estrelas, óculos de papelão, giroscópio e WebXR; botão ✕ Sair sempre visível", "Navegador sem janela", "Abre e fecha", "As salas (museu, cientistas, meia-vida, aplicações) entram na V6.0", "Teste com óculos reais", "rv"],
  ["R28", 21, "Gerador de cartões com QR Code", "Média", "V6.0", NI, "", "", "", "", "", "", "", "ra"],
  ["R29", 22, "Laboratório virtual com 10 experimentos", "Alta", "V7.0", NI, "", "", "", "", "", "", "", "cientifica,3d"],
  ["R30", 23, "Simulador de meia-vida", "Alta", "V7.0", NI, "", "", "", "", "", "", "", "cientifica"],
  ["R31", 24, "Oito investigações científicas", "Média", "V7.0", NI, "", "", "", "", "", "", "", "pedagogica"],
  ["R32", 25, "Mundo Real: 15 módulos", "Média", "V7.0", NI, "", "", "", "", "", "", "", "pedagogica"],
  ["R33", 26, "Cientistas, linha do tempo e minijogo", "Média", "V4.0", NI, "", "", "", "", "", "", "Retratos só com licença livre confirmada", "pedagogica"],
  ["R34", 27, "Mascote Nuclídeo em 2D", "Média", "V1.0", ET, "js/mascote.js", "#/inicio", "Mascote com balão de fala em cada página", "Navegação", "Aparece e fala", "A versão 3D entra na V5.0; narração opcional depois", "", "gamificacao,acessibilidade"],
  ["R35", 28, "XP, 10 níveis e medalhas", "Média", "V8.0", NI, "", "", "", "", "", "Na V1.0 o progresso já é salvo na conta, sem pontos", "", "gamificacao"],
  ["R36", 29, "Feedback por tipo de erro e 3 níveis de ajuda", "Alta", "V2.0", ET, "js/partida.js, js/jogar.js", "#/jogar", "9 categorias de erro e ajudas em três passos (conceito, conta, exemplo)", "scripts/testes.mjs (3 ajudas em todos os modos e níveis)", "Passaram", "", "Conferência pela coordenação", "pedagogica"],
  ["R37", 30, "Banco de 500 questões", "Alta", "V8.0", NI, "", "", "", "", "", "", "", "questoes"],
  ["R38", 31, "Acessibilidade WCAG 2.2 AA", "Alta", "todas", PI, "acessibilidade.js, css/radiolab.css", "", "Botão ♿ do portal, pular para o conteúdo, foco visível, cor nunca sozinha", "Navegação por teclado nas páginas da V1.0", "Passou", "Falta auditoria completa com leitor de tela real", "", "acessibilidade"],
  ["R39", 32, "Perfis e controle no servidor", "Alta", "V1.0", PI, "auth.js, api/radiolab.php", "", "Login do portal; revisão científica só para administrador, conferida no servidor", "Teste da API", "Ver relatório da versão", "Professor e estudante entram na V9.0", "", "tecnologica"],
  ["R40", 33, "Turmas e aula ao vivo", "Alta", "V9.0", NI, "", "", "", "", "", "", "", "turmas,multiplayer"],
  ["R41", 34, "Dashboards", "Média", "V9.0", NI, "", "", "", "", "", "", "", "turmas"],
  ["R42", 35, "Fundamentação e caderno do professor", "Média", "V10.0", NI, "", "", "", "", "", "", "", "pedagogica,documentacao"],
  ["R43", 36, "BNCC (conferir os textos oficiais)", "Média", "V4.0", NI, "", "", "", "", "", "", "", "pedagogica"],
  ["R44", 37, "GEPTEC Valida", "Alta", "V10.0", PI, "validacao.html, api/_valida.php", "validacao.html", "Ficha do produto cadastrada no Valida", "Diagnóstico", "Ver relatório da versão", "A coleta com estudantes vem depois", "", "validacao"],
  ["R45", 38, "Linhas de Pesquisa 1, 3 e 4 da lista oficial (decisão D6)", "Alta", "V1.0", ET, "index.html, api/_gdd_jogos.mjs", "#/sobre", "Linhas no cabeçalho do portal, no GDD e em Sobre", "Conferência do GDD", "Passou", "", "", "documentacao"],
  ["R46", 39, "Identidade visual, logo e ícone", "Média", "V1.0", PI, "css/radiolab.css, admin/logos/modelos.json", "", "Paleta do prompt; 5 modelos de ícone no painel de logos", "Navegação", "Passou", "O ícone definitivo depende da escolha no painel", "Escolher o ícone", "tecnologica"],
  ["R47", 40, "Base com pelo menos 60 nuclídeos, com fonte e status de revisão", "Alta", "V1.0", ET, "dados/nuclideos.json, dados/fontes/", "#/nuclideos", "76 nuclídeos do IAEA LiveChart (ENSDF), consulta de 31/12/2026", "Testes da base (campos, A = Z + N, fontes)", "Passaram", "", "Revisão científica de cada registro", "cientifica"],
  ["R48", 40, "Painel de revisão científica com histórico", "Alta", "V1.0", PI, "js/nuclideo.js, api/radiolab.php", "#/nuclideo/u-238", "Administrador marca o status e a nota; o histórico fica no servidor", "Teste da API", "Ver relatório da versão", "", "", "cientifica"],
  ["R49", 41, "Infraestrutura PHP 8.5 e MySQL com tabelas radiolab_", "Alta", "V1.0", ET, "api/radiolab.php", "", "Tabelas radiolab_revisoes", "Teste local com PHP e MariaDB", "Ver relatório da versão", "", "", "tecnologica"],
  ["R50", 42, "PWA e uso sem internet", "Alta", "V1.0", ET, "sw.js, js/offline.js, manifest.webmanifest", "", "Service worker com os módulos e a base", "ferramentas/conferir-offline.mjs", "Passou", "Falta testar desligando a rede num celular", "", "tecnologica"],
  ["R51", 43, "LGPD e privacidade", "Alta", "V1.0 e V9.0", PI, "js/sobre.js", "#/sobre", "Texto de privacidade; a V1.0 não coleta dado novo além do login do portal", "Leitura", "—", "Turmas trazem novas regras na V9.0", "", "documentacao"],
  ["R52", 44, "Estúdio 3D e captura (foto e gravação só para o administrador)", "Média", "V5.0", NI, "", "", "", "", "", "", "", "3d"],
  ["R53", 45, "GDD atualizado a cada versão", "Alta", "todas", ET, "api/_gdd_jogos.mjs, api/_gdd.html", "", "Ficha RadioLab 1.0 e GDD geral", "node api/_gdd_gerar.mjs", "Passou", "", "", "documentacao"],
  ["R54", 46, "Dez versões, uma por vez, com aval (decisão D8)", "Alta", "todas", PI, "docs/plano.md", "", "V1.0 entregue depois do aval", "—", "—", "", "", "documentacao"],
  ["R55", 47, "Testes unitários dos casos científicos obrigatórios", "Alta", "V1.0", ET, "scripts/testes.mjs", "", "Todos os casos da seção 47", "node scripts/testes.mjs", "Passaram", "", "", "cientifica,tecnologica"],
  ["R56", 47, "Testes de navegação e responsividade (390 px e 1280 px)", "Alta", "V1.0", ET, "", "", "Navegador sem janela", "Roteiro de navegação", "Ver relatório da versão", "Não substitui aparelhos reais", "Testar em celulares reais", "tecnologica,acessibilidade"],
  ["R57", 47, "Testes de RA, RV, multiplayer e reconexão", "Alta", "V6.0 e V9.0", BD, "", "", "", "", "", "Dependem das versões de RA, RV e turmas", "", "ra,rv,multiplayer"],
  ["R58", 48, "Aba Auditoria do Produto Educacional", "Alta", "V1.0", ET, "js/auditoria.js, js/auditoria-dados.js", "#/auditoria", "Matriz com os 14 campos, 13 indicadores e exportação", "Testes de unidade e navegação", "Passaram", "", "", "documentacao"],
  ["R59", 48, "Exportar a matriz em PDF, Excel e CSV", "Média", "V1.0", ET, "js/auditoria.js", "#/auditoria", "CSV, planilha .xls e impressão em PDF", "Navegação", "Arquivos gerados", "O PDF sai pela impressão do navegador", "", "documentacao"],
  ["R60", 49, "Relatório de cada versão", "Alta", "todas", ET, "", "", "Relatório da V1.0 entregue na conversa", "—", "—", "", "", "documentacao"],
  ["R61", 50, "Instrução final: só considerar concluído o que foi testado e documentado", "Alta", "todas", PI, "js/auditoria-dados.js", "#/auditoria", "Regras no topo desta matriz", "—", "—", "", "", "documentacao"]
];
export const REQUISITOS = L.map(([cod, secao, desc, prio, versao, status, arquivo, rota, evidencia, teste, resultado, limites, pend, ind]) =>
  ({ cod, secao, desc, prio, versao, status, arquivo, rota, evidencia, teste, resultado, limites, pend, data: ATUALIZADO, ind: ind.split(",") }));

/* por indicador: quantos requisitos, quantos feitos (implementado, em testes ou aprovado) e quantos aprovados.
   O percentual é sobre os requisitos cadastrados daquele indicador. */
const FEITO = new Set(["Implementado", "Em testes", "Testado e aprovado"]);
export function indicadores(R = REQUISITOS){
  return INDICADORES.map(([id, nome]) => {
    const rs = R.filter(r => r.ind.includes(id)), feitos = rs.filter(r => FEITO.has(r.status)).length, aprovados = rs.filter(r => r.status === "Testado e aprovado").length;
    return { id, nome, total: rs.length, feitos, aprovados, parciais: rs.filter(r => r.status === "Parcialmente implementado").length, pct: rs.length ? Math.round(feitos / rs.length * 100) : 0, pctAprov: rs.length ? Math.round(aprovados / rs.length * 100) : 0 };
  });
}
export const CAMPOS = [["cod", "Código"], ["secao", "Seção"], ["desc", "Descrição"], ["prio", "Prioridade"], ["versao", "Versão"], ["status", "Status"], ["arquivo", "Arquivo ou componente"], ["rota", "Rota"], ["evidencia", "Evidência"], ["teste", "Teste executado"], ["resultado", "Resultado"], ["limites", "Limitações"], ["pend", "Pendências"], ["data", "Última atualização"]];
