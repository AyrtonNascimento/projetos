<?php
/*
 * GEPTEC Publicações — estrutura do banco, papéis, campos e regras comuns.
 * Incluído por publicacoes.php, publicacoes-arquivo.php, publicacoes-studio.php e ../publicacoes/ver.php.
 *
 * Regras que valem em todo o módulo:
 *  - nada é inventado: campo vazio aparece como "não informado"; DOI, ISBN e autores só entram por cadastro ou importação conferida;
 *  - publicar exige todas as conferências do fluxo editorial (PUB_CHECKS), feitas por quem tem papel de aprovador;
 *  - material gerado (por IA ou por montagem automática) nasce "em revisão" e só vai ao público depois de aprovado.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_publicacoes.php') { http_response_code(404); exit; }

const PUB_VERSAO = 2;                                    // somar 1 ao mudar tabelas ou a carga inicial
const PUB_CRIACAO_GRUPO = '2026-12-07';                  // antes disso é "produção de integrante anterior ao grupo"
const PUB_LINHAS = [1 => 'Tecnologias Educacionais e Jogos', 2 => 'Cultura Maker e Fabricação Digital', 3 => 'Experimentação Científica e Tecnológica',
    4 => 'Recursos Didáticos e Inovação Pedagógica', 5 => 'Tecnologias Aplicadas às Ciências Agrárias, Agroindustriais e Veterinárias'];
const PUB_PERFIS = ['lider' => 'Líder ou coordenação', 'pesquisador' => 'Pesquisador(a)', 'estudante' => 'Estudante pesquisador(a)', 'professor' => 'Professor(a)'];
const PUB_STATUS = ['rascunho' => 'Rascunho', 'em_revisao' => 'Em revisão', 'ajustes' => 'Ajustes pedidos', 'publicado' => 'Publicado no portal', 'retirado' => 'Retirado do portal'];
const PUB_SITUACOES = ['periodico' => 'Publicado em periódico ou editora', 'anais' => 'Publicado em anais de evento', 'preprint' => 'Preprint (sem avaliação por pares)',
    'desenvolvimento' => 'Material em desenvolvimento', 'validacao' => 'Produto em validação', 'validado' => 'Produto validado', 'defendido' => 'Trabalho defendido', 'outro' => 'Outra situação'];
const PUB_CHECKS = ['autoria' => 'Autoria e direitos autorais', 'cientifica' => 'Revisão científica', 'pedagogica' => 'Revisão pedagógica', 'acessibilidade' => 'Acessibilidade', 'institucional' => 'Aprovação institucional'];
const PUB_LICENCAS = ['' => 'Não informada', 'CC BY 4.0' => 'CC BY 4.0', 'CC BY-SA 4.0' => 'CC BY-SA 4.0', 'CC BY-NC 4.0' => 'CC BY-NC 4.0', 'CC BY-NC-SA 4.0' => 'CC BY-NC-SA 4.0',
    'CC BY-ND 4.0' => 'CC BY-ND 4.0', 'CC BY-NC-ND 4.0' => 'CC BY-NC-ND 4.0', 'CC0 1.0' => 'CC0 1.0 (domínio público)', 'reservados' => 'Todos os direitos reservados'];
const PUB_NIVEIS = ['Educação Infantil', 'Ensino Fundamental', 'Ensino Médio', 'Educação Profissional e Tecnológica', 'Ensino Superior', 'Pós-graduação', 'Formação de professores', 'Comunidade em geral'];
const PUB_ACESSIB = ['leitor' => 'Compatível com leitor de tela', 'alt' => 'Imagens com texto alternativo', 'legendas' => 'Vídeos com legendas', 'transcricao' => 'Transcrição de áudio ou vídeo',
    'audiodescricao' => 'Audiodescrição', 'libras' => 'Recursos em Libras', 'simples' => 'Linguagem simples', 'voz' => 'Leitura em voz alta', 'contraste' => 'Alto contraste',
    'fonte' => 'Texto ampliável', 'teclado' => 'Uso só pelo teclado', 'tempo' => 'Tempo ajustável', 'tatil' => 'Material tátil ou em braile'];
const PUB_REDES = ['instagram' => 'Instagram', 'facebook' => 'Facebook', 'linkedin' => 'LinkedIn', 'youtube' => 'YouTube', 'whatsapp' => 'WhatsApp', 'tiktok' => 'TikTok', 'outra' => 'Outra rede'];
const PUB_MIMES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif', 'application/pdf' => 'pdf', 'audio/mpeg' => 'mp3', 'video/mp4' => 'mp4',
    'application/zip' => 'zip', 'model/gltf-binary' => 'glb', 'model/stl' => 'stl', 'text/plain' => 'txt', 'text/csv' => 'csv',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx'];
const PUB_ARQ_MAX = 30000000;                            // 30 MB por arquivo
const PUB_PARTE = 524288;                                // pedaços de 512 KB: cabem no max_allowed_packet da hospedagem

/* Campos de cada publicação, por grupo: [rótulo, tamanho máximo, tipo do campo]. O formulário do painel e a página pública saem daqui.
   "naturezas" = em que tipos de produção o grupo aparece (null = todos). */
const PUB_CAMPOS = [
    'biblio' => ['nome' => 'Informações bibliográficas', 'naturezas' => null, 'campos' => [
        'veiculo' => ['Periódico, evento, editora ou repositório', 300, 'linha'], 'local' => ['Cidade', 120, 'linha'], 'volume' => ['Volume', 20, 'linha'], 'numero' => ['Número', 20, 'linha'],
        'paginas' => ['Páginas (ex.: 62-87)', 40, 'linha'], 'edicao' => ['Edição', 40, 'linha'], 'organizadores' => ['Organizadores', 600, 'linha'], 'livro' => ['Título do livro (para capítulos)', 400, 'linha'],
        'instituicao' => ['Instituição', 300, 'linha'], 'programa' => ['Curso ou programa (TCC, dissertação, tese)', 300, 'linha'], 'orientacao' => ['Orientação', 300, 'linha'],
        'area' => ['Área do conhecimento', 120, 'linha'], 'idioma' => ['Idioma', 60, 'linha'], 'url' => ['Link da publicação original', 500, 'url'], 'registro' => ['Nº de registro ou patente', 80, 'linha']]],
    'texto' => ['nome' => 'Conteúdo científico', 'naturezas' => null, 'campos' => [
        'objetivos' => ['Objetivos', 4000, 'texto'], 'fundamentacao' => ['Fundamentação teórica', 8000, 'texto'], 'metodologia' => ['Metodologia', 8000, 'texto'],
        'resultados' => ['Resultados', 8000, 'texto'], 'conclusoes' => ['Conclusões e contribuições', 6000, 'texto'], 'sumario' => ['Sumário (livros)', 8000, 'texto']]],
    'entenda' => ['nome' => 'Entenda a pesquisa (linguagem simples)', 'naturezas' => null, 'campos' => [
        'o_que' => ['O que foi pesquisado?', 2000, 'texto'], 'por_que' => ['Por que essa pesquisa é importante?', 2000, 'texto'], 'como' => ['Como foi desenvolvida?', 2000, 'texto'],
        'resultados' => ['Quais foram os principais resultados?', 2500, 'texto'], 'sociedade' => ['Como ela contribui para a sociedade?', 2000, 'texto'], 'educacao' => ['Como pode ser utilizada na educação?', 2000, 'texto']]],
    'niveis' => ['nome' => 'Três níveis de leitura', 'naturezas' => null, 'campos' => [
        'conheca' => ['Conheça (comunidade em geral)', 3000, 'texto'], 'aprenda' => ['Aprenda (estudantes e professores)', 5000, 'texto'], 'aprofunde' => ['Aprofunde-se (pesquisadores)', 8000, 'texto']]],
    'pedagogico' => ['nome' => 'Aplicação pedagógica', 'naturezas' => null, 'campos' => [
        'objetivos' => ['Objetivos de aprendizagem', 3000, 'texto'], 'publico' => ['Público-alvo', 400, 'linha'], 'previos' => ['Conhecimentos prévios', 2000, 'texto'],
        'sugestoes' => ['Sugestões de aplicação', 5000, 'texto'], 'avaliacao' => ['Avaliação', 3000, 'texto'], 'adaptacao' => ['Adaptação e inclusão', 3000, 'texto']]],
    'jogo' => ['nome' => 'Jogo educacional', 'naturezas' => ['jogo'], 'campos' => [
        'conteudos' => ['Conteúdos abordados', 3000, 'texto'], 'regras' => ['Regras', 8000, 'texto'], 'jogadores' => ['Número de jogadores', 200, 'linha'], 'faixa' => ['Faixa etária', 80, 'linha'],
        'tempo' => ['Tempo estimado', 300, 'linha'], 'materiais' => ['Materiais necessários', 2000, 'texto'], 'jogar' => ['Link para jogar', 500, 'url'], 'instrumentos' => ['Avaliação e validação pedagógica', 3000, 'texto']]],
    'experimento' => ['nome' => 'Experimento científico', 'naturezas' => ['experimento'], 'campos' => [
        'materiais' => ['Materiais e reagentes', 4000, 'texto'], 'procedimento' => ['Procedimento', 8000, 'texto'], 'esperado' => ['Resultados esperados', 4000, 'texto'], 'explicacao' => ['Explicação do fenômeno', 6000, 'texto'],
        'cotidiano' => ['Aplicações no cotidiano', 3000, 'texto'], 'seguranca' => ['Cuidados de segurança', 3000, 'texto'], 'epi' => ['Equipamentos de proteção', 1500, 'texto'], 'descarte' => ['Descarte', 2000, 'texto'],
        'questoes' => ['Questões investigativas', 3000, 'texto'], 'simulacao' => ['Link da simulação virtual', 500, 'url']]],
    'plataforma' => ['nome' => 'Plataforma ou software', 'naturezas' => ['plataforma', 'rarv'], 'campos' => [
        'funcionalidades' => ['Funcionalidades', 5000, 'texto'], 'tecnologias' => ['Tecnologias utilizadas', 1500, 'texto'], 'versao' => ['Versão', 40, 'linha'], 'documentacao' => ['Link da documentação', 500, 'url'],
        'acessar' => ['Link de acesso', 500, 'url'], 'alternativa' => ['Alternativa sem RA ou RV', 2000, 'texto']]],
];

/* Categorias iniciais: [grupo, ícone, [[nome, natureza], …]]. Depois o administrador cria e muda pelo painel. */
const PUB_CATEGORIAS = [
    ['Produção bibliográfica', '📄', [['Artigos em periódicos', 'artigo'], ['Livros completos', 'livro'], ['E-books', 'livro'], ['Capítulos de livros', 'capitulo'], ['Trabalhos completos em anais', 'anais'], ['Resumos simples', 'anais'],
        ['Resumos expandidos', 'anais'], ['Editoriais', 'artigo'], ['Relatos de experiência', 'artigo'], ['Revisões de literatura', 'artigo'], ['Dissertações', 'academico'], ['Teses', 'academico'], ['Trabalhos de conclusão de curso', 'academico'],
        ['Relatórios técnico-científicos', 'relatorio'], ['Preprints', 'artigo']]],
    ['Produtos educacionais', '🎲', [['Jogos didáticos analógicos', 'jogo'], ['Jogos digitais', 'jogo'], ['Sequências didáticas', 'material'], ['Guias pedagógicos', 'material'], ['Cartilhas', 'material'], ['Manuais', 'material'], ['Apostilas', 'material'],
        ['Infográficos', 'material'], ['Mapas conceituais', 'material'], ['Histórias em quadrinhos', 'material'], ['Recursos educacionais abertos', 'material'], ['Materiais pedagógicos acessíveis', 'material'], ['Recursos de tecnologia assistiva', 'material']]],
    ['Produção tecnológica', '💻', [['Softwares educacionais', 'plataforma'], ['Aplicativos', 'plataforma'], ['Plataformas digitais', 'plataforma'], ['Simuladores', 'plataforma'], ['Inteligência artificial na educação', 'plataforma'], ['Realidade aumentada', 'rarv'],
        ['Realidade virtual', 'rarv'], ['Modelagem tridimensional', 'rarv'], ['Impressão 3D', 'rarv'], ['Robótica educacional', 'plataforma'], ['Arduino', 'plataforma'], ['Prototipagem', 'plataforma'], ['Patentes e registros de software', 'plataforma']]],
    ['Experimentação científica', '🧪', [['Experimentos de Química', 'experimento'], ['Experimentos de Física', 'experimento'], ['Experimentos de Biologia', 'experimento'], ['Experimentos interdisciplinares', 'experimento'], ['Experimentos de baixo custo', 'experimento'],
        ['Experimentos em Agropecuária', 'experimento'], ['Experimentos em Agroindústria', 'experimento'], ['Experimentos em Biotecnologia', 'experimento'], ['Práticas laboratoriais', 'experimento'], ['Laboratórios virtuais', 'plataforma'],
        ['Protocolos experimentais', 'experimento'], ['Atividades investigativas', 'experimento']]],
    ['Divulgação científica e extensão', '📣', [['Podcasts', 'divulgacao'], ['Vídeos educativos', 'divulgacao'], ['Entrevistas', 'divulgacao'], ['Palestras', 'divulgacao'], ['Oficinas', 'divulgacao'], ['Cursos', 'divulgacao'], ['Webinários', 'divulgacao'],
        ['Exposições científicas', 'divulgacao'], ['Projetos de extensão', 'divulgacao'], ['Feiras de ciências', 'divulgacao'], ['Produções audiovisuais', 'divulgacao'], ['Carrosséis educativos', 'divulgacao'], ['Materiais de popularização da ciência', 'divulgacao']]],
];
const PUB_NATUREZAS = ['artigo' => 'Artigo', 'livro' => 'Livro', 'capitulo' => 'Capítulo', 'anais' => 'Trabalho em evento', 'academico' => 'Trabalho acadêmico', 'relatorio' => 'Relatório', 'jogo' => 'Jogo',
    'material' => 'Material didático', 'plataforma' => 'Plataforma ou software', 'rarv' => 'RA, RV ou 3D', 'experimento' => 'Experimento', 'divulgacao' => 'Divulgação'];

/* ---------- banco ---------- */
/* Mesma conexão do resto do site; depois de uma chamada longa à IA a conexão pode ter caído: pub(true) confere e reabre. */
function pub(bool $conferir = false): PDO {
    static $pdo = null;
    if (!$pdo) { $pdo = db(); garantirPublicacoes($pdo); }
    if ($conferir) {
        try { $pdo->query('SELECT 1'); }
        catch (PDOException $e) {
            $s = segredos();
            $pdo = new PDO("mysql:host={$s['DB_HOST']};dbname={$s['DB_NAME']};charset=utf8mb4", $s['DB_USER'], $s['DB_PASS'],
                [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 10]);
            $pdo->exec("SET time_zone = '-03:00'");
        }
    }
    return $pdo;
}
function pubTodos(string $sql, array $p = []): array { $st = pub()->prepare($sql); $st->execute($p); return $st->fetchAll(); }
function pubUm(string $sql, array $p = []): ?array { $st = pub()->prepare($sql); $st->execute($p); return $st->fetch() ?: null; }
function pubFaz(string $sql, array $p = []): int { $st = pub()->prepare($sql); $st->execute($p); return $st->rowCount(); }
function pubInsere(string $tab, array $d): int {
    pubFaz("INSERT INTO $tab (" . implode(',', array_keys($d)) . ') VALUES (' . implode(',', array_fill(0, count($d), '?')) . ')', array_values($d));
    return (int)pub()->lastInsertId();
}
function pjs(?string $t): array { $j = json_decode((string)$t, true); return is_array($j) ? $j : []; }
function pjt($v): string { return (string)json_encode($v, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); }

function garantirPublicacoes(PDO $pdo): void {
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_pub_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v' . PUB_VERSAO;
    if (is_file($marca)) return;
    $fim = ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $agora = 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP';
    $id = 'id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY';
    foreach ([
        "pub_categorias ($id, pai_id INT UNSIGNED NULL, nome VARCHAR(120) NOT NULL, icone VARCHAR(16) NOT NULL DEFAULT '', natureza VARCHAR(16) NOT NULL DEFAULT 'material', ordem SMALLINT NOT NULL DEFAULT 0, ativo TINYINT(1) NOT NULL DEFAULT 1",
        "pub_itens ($id, slug VARCHAR(90) NOT NULL UNIQUE, titulo VARCHAR(600) NOT NULL, subtitulo VARCHAR(300) NOT NULL DEFAULT '', categoria_id INT UNSIGNED NOT NULL,
            status VARCHAR(12) NOT NULL DEFAULT 'rascunho', situacao VARCHAR(16) NOT NULL DEFAULT 'outro', data_pub DATE NOT NULL, resumo TEXT NULL, descricao VARCHAR(600) NOT NULL DEFAULT '', palavras VARCHAR(600) NOT NULL DEFAULT '',
            doi VARCHAR(160) NOT NULL DEFAULT '', isbn VARCHAR(20) NOT NULL DEFAULT '', issn VARCHAR(12) NOT NULL DEFAULT '', licenca VARCHAR(24) NOT NULL DEFAULT '', acesso VARCHAR(12) NOT NULL DEFAULT 'aberto', niveis VARCHAR(400) NOT NULL DEFAULT '',
            acessib VARCHAR(300) NOT NULL DEFAULT '', linhas VARCHAR(20) NOT NULL DEFAULT '', capa_id INT UNSIGNED NULL, pai_id INT UNSIGNED NULL, valida_id VARCHAR(40) NOT NULL DEFAULT '', dados LONGTEXT NULL, redes MEDIUMTEXT NULL, checks TEXT NULL,
            versao SMALLINT UNSIGNED NOT NULL DEFAULT 1, ia_autorizada TINYINT(1) NOT NULL DEFAULT 0, criado_por INT UNSIGNED NULL, criado_em $agora, atualizado_em $agora ON UPDATE CURRENT_TIMESTAMP, publicado_em DATETIME NULL,
            INDEX idx_status (status, data_pub), INDEX idx_cat (categoria_id), INDEX idx_doi (doi), INDEX idx_pai (pai_id)",
        "pub_autores ($id, nome VARCHAR(160) NOT NULL, orcid VARCHAR(19) NOT NULL DEFAULT '', lattes VARCHAR(200) NOT NULL DEFAULT '', vinculo VARCHAR(12) NOT NULL DEFAULT 'externo', instituicao VARCHAR(200) NOT NULL DEFAULT '', usuario_id INT UNSIGNED NULL, UNIQUE KEY uq_nome (nome)",
        'pub_item_autor (item_id INT UNSIGNED NOT NULL, autor_id INT UNSIGNED NOT NULL, ordem TINYINT UNSIGNED NOT NULL, PRIMARY KEY (item_id, autor_id), INDEX idx_autor (autor_id), CONSTRAINT fk_pia_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE, CONSTRAINT fk_pia_a FOREIGN KEY (autor_id) REFERENCES pub_autores(id) ON DELETE CASCADE',
        "pub_projetos ($id, nome VARCHAR(300) NOT NULL, descricao TEXT NULL, linhas VARCHAR(20) NOT NULL DEFAULT '', inicio DATE NULL, fim DATE NULL, instituicoes VARCHAR(400) NOT NULL DEFAULT '', ativo TINYINT(1) NOT NULL DEFAULT 1",
        'pub_item_projeto (item_id INT UNSIGNED NOT NULL, projeto_id INT UNSIGNED NOT NULL, PRIMARY KEY (item_id, projeto_id), CONSTRAINT fk_pip_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE, CONSTRAINT fk_pip_p FOREIGN KEY (projeto_id) REFERENCES pub_projetos(id) ON DELETE CASCADE',
        "pub_arquivos ($id, item_id INT UNSIGNED NOT NULL, nome VARCHAR(200) NOT NULL, titulo VARCHAR(200) NOT NULL DEFAULT '', alt VARCHAR(600) NOT NULL DEFAULT '', mime VARCHAR(100) NOT NULL, tamanho INT UNSIGNED NOT NULL, publico TINYINT(1) NOT NULL DEFAULT 0,
            origem VARCHAR(200) NOT NULL DEFAULT '', criado_por INT UNSIGNED NULL, criado_em $agora, INDEX idx_item (item_id), CONSTRAINT fk_parq_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE",
        'pub_arquivo_partes (arquivo_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, dados MEDIUMBLOB NOT NULL, PRIMARY KEY (arquivo_id, n), CONSTRAINT fk_ppar_a FOREIGN KEY (arquivo_id) REFERENCES pub_arquivos(id) ON DELETE CASCADE',
        "pub_paginas (item_id INT UNSIGNED NOT NULL, pagina SMALLINT UNSIGNED NOT NULL, rotulo VARCHAR(20) NOT NULL DEFAULT '', texto MEDIUMTEXT NOT NULL, ocr TINYINT(1) NOT NULL DEFAULT 0, PRIMARY KEY (item_id, pagina), CONSTRAINT fk_ppag_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE",
        "pub_versoes ($id, item_id INT UNSIGNED NOT NULL, versao SMALLINT UNSIGNED NOT NULL, dados LONGTEXT NOT NULL, usuario_id INT UNSIGNED NULL, criado_em $agora, INDEX idx_item (item_id, versao), CONSTRAINT fk_pver_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE",
        "pub_auditoria ($id, item_id INT UNSIGNED NULL, acao VARCHAR(60) NOT NULL, detalhe VARCHAR(600) NOT NULL DEFAULT '', usuario_id INT UNSIGNED NULL, criado_em $agora, INDEX idx_item (item_id), INDEX idx_quando (criado_em)",
        'pub_metricas (item_id INT UNSIGNED NOT NULL, dia DATE NOT NULL, evento VARCHAR(12) NOT NULL, visitante CHAR(32) NOT NULL, PRIMARY KEY (item_id, dia, evento, visitante), INDEX idx_dia (dia), CONSTRAINT fk_pmet_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE',
        'pub_favoritos (usuario_id INT UNSIGNED NOT NULL, item_id INT UNSIGNED NOT NULL, PRIMARY KEY (usuario_id, item_id), CONSTRAINT fk_pfav_u FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE, CONSTRAINT fk_pfav_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE',
        "pub_colecoes ($id, usuario_id INT UNSIGNED NOT NULL, nome VARCHAR(160) NOT NULL, descricao VARCHAR(600) NOT NULL DEFAULT '', trilha TINYINT(1) NOT NULL DEFAULT 0, itens TEXT NOT NULL, atualizado_em $agora ON UPDATE CURRENT_TIMESTAMP, INDEX idx_u (usuario_id), CONSTRAINT fk_pcol_u FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE",
        'pub_perfis (usuario_id INT UNSIGNED PRIMARY KEY, perfil VARCHAR(12) NOT NULL, CONSTRAINT fk_pperf_u FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE',
        "pub_avisos ($id, item_id INT UNSIGNED NULL, tipo VARCHAR(20) NOT NULL, mensagem TEXT NOT NULL, contato VARCHAR(160) NOT NULL DEFAULT '', resolvido TINYINT(1) NOT NULL DEFAULT 0, criado_em $agora",
        "pub_tarefas ($id, item_id INT UNSIGNED NOT NULL, usuario_id INT UNSIGNED NULL, modo VARCHAR(16) NOT NULL, opcoes TEXT NOT NULL, estado VARCHAR(14) NOT NULL DEFAULT 'fila', passos MEDIUMTEXT NOT NULL, trava_ate DATETIME NULL, tentativas TINYINT UNSIGNED NOT NULL DEFAULT 0,
            erro VARCHAR(600) NOT NULL DEFAULT '', tokens_in INT UNSIGNED NOT NULL DEFAULT 0, tokens_out INT UNSIGNED NOT NULL DEFAULT 0, avisar TINYINT(1) NOT NULL DEFAULT 0, criado_em $agora, iniciado_em DATETIME NULL, terminado_em DATETIME NULL, INDEX idx_estado (estado, id), CONSTRAINT fk_ptar_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE",
        "pub_materiais ($id, item_id INT UNSIGNED NOT NULL, tarefa_id INT UNSIGNED NULL, tipo VARCHAR(30) NOT NULL, titulo VARCHAR(300) NOT NULL, publico VARCHAR(60) NOT NULL DEFAULT '', dados LONGTEXT NOT NULL, origem VARCHAR(10) NOT NULL DEFAULT 'montagem', status VARCHAR(10) NOT NULL DEFAULT 'revisao',
            versao SMALLINT UNSIGNED NOT NULL DEFAULT 1, criado_por INT UNSIGNED NULL, aprovado_por INT UNSIGNED NULL, aprovado_em DATETIME NULL, criado_em $agora, atualizado_em $agora ON UPDATE CURRENT_TIMESTAMP, INDEX idx_item (item_id, status), CONSTRAINT fk_pmat_i FOREIGN KEY (item_id) REFERENCES pub_itens(id) ON DELETE CASCADE",
        "pub_material_versoes ($id, material_id INT UNSIGNED NOT NULL, versao SMALLINT UNSIGNED NOT NULL, titulo VARCHAR(300) NOT NULL, dados LONGTEXT NOT NULL, usuario_id INT UNSIGNED NULL, criado_em $agora, INDEX idx_mat (material_id, versao), CONSTRAINT fk_pmv_m FOREIGN KEY (material_id) REFERENCES pub_materiais(id) ON DELETE CASCADE",
        "pub_templates ($id, nome VARCHAR(120) NOT NULL, uso VARCHAR(60) NOT NULL DEFAULT '', dados TEXT NOT NULL, bloqueado TINYINT(1) NOT NULL DEFAULT 0, criado_por INT UNSIGNED NULL",
        'pub_config (chave VARCHAR(40) PRIMARY KEY, valor TEXT NOT NULL',
    ] as $t) $pdo->exec('CREATE TABLE IF NOT EXISTS ' . $t . $fim);

    // dois pedidos ao mesmo tempo não podem fazer a carga inicial duas vezes
    $trava = @fopen($marca . '.trava', 'c');
    if ($trava) flock($trava, LOCK_EX);
    if (!is_file($marca)) {
        require_once __DIR__ . '/_pub_semente.php';
        pubSemear($pdo);
        // nome sem acento (até 20/12/2026): corrige a ficha já gravada do NÚCLEO LAB
        foreach (pubTodos('SELECT id, titulo, resumo, descricao, dados FROM pub_itens WHERE valida_id = ?', ['nucleo']) as $l) {
            $n = array_map(fn($t) => str_replace('NUCLEO LAB', 'NÚCLEO LAB', (string)$t), $l);
            if ($n['titulo'] . $n['resumo'] . $n['descricao'] . $n['dados'] !== $l['titulo'] . $l['resumo'] . $l['descricao'] . $l['dados'])
                pubFaz('UPDATE pub_itens SET titulo = ?, resumo = ?, descricao = ?, dados = ? WHERE id = ?', [$n['titulo'], $n['resumo'], $n['descricao'], $n['dados'], $l['id']]);
        }
        cacheApagar('pub_catalogo');
        @touch($marca);
    }
    if ($trava) { flock($trava, LOCK_UN); fclose($trava); }
}

/* ---------- papéis ---------- */
function pubPerfil(?array $u): string {
    if (!$u) return 'visitante';
    if ($u['admin']) return 'admin';
    return (string)(pubUm('SELECT perfil FROM pub_perfis WHERE usuario_id = ?', [$u['id']])['perfil'] ?? 'professor');
}
function pubAprova(string $perfil): bool { return in_array($perfil, ['admin', 'lider'], true); }
function pubCria(string $perfil): bool { return in_array($perfil, ['admin', 'lider', 'pesquisador', 'estudante'], true); }
/* [usuário, perfil]; para na hora se não puder */
function pubExige(string $nivel): array {
    $u = exigirLogin(); $p = pubPerfil($u);
    $pode = ['login' => true, 'criar' => pubCria($p), 'aprovar' => pubAprova($p), 'admin' => $p === 'admin'][$nivel];
    if (!$pode) erro(403, ['criar' => 'Sua conta ainda não tem permissão para cadastrar produções. Peça à coordenação do GEPTEC.', 'aprovar' => 'Só a coordenação do grupo pode fazer isso.', 'admin' => 'Acesso restrito ao administrador.'][$nivel] ?? 'Sem permissão.');
    return [$u, $p];
}
function pubDono(array $i, array $u): bool {
    return (int)$i['criado_por'] === $u['id'] || (bool)pubUm('SELECT 1 FROM pub_item_autor ia JOIN pub_autores a ON a.id = ia.autor_id WHERE ia.item_id = ? AND a.usuario_id = ?', [$i['id'], $u['id']]);
}
/* Item que a pessoa pode editar. Publicado só muda com aprovador (ou depois de reaberto). */
function pubItemEditavel(int $id, array $u, string $perfil, bool $gravar = true): array {
    $i = pubUm('SELECT * FROM pub_itens WHERE id = ?', [$id]);
    if (!$i) erro(404, 'Produção não encontrada.');
    if (pubAprova($perfil)) return $i;
    if (!pubCria($perfil) || !pubDono($i, $u)) erro(403, 'Esta produção é de outra pessoa da equipe.');
    if ($gravar && !in_array($i['status'], ['rascunho', 'ajustes'], true)) erro(409, 'Esta produção está com a situação “' . PUB_STATUS[$i['status']] . '”. Peça à coordenação para reabrir antes de mudar.');
    return $i;
}
function pubAudita(?int $item, string $acao, string $detalhe = '', ?int $uid = null): void {
    pubInsere('pub_auditoria', ['item_id' => $item, 'acao' => $acao, 'detalhe' => mb_substr($detalhe, 0, 600), 'usuario_id' => $uid]);
}
function pubMudou(): void { cacheApagar('pub_catalogo'); }

/* ---------- utilidades ---------- */
function pubSlug(string $t): string {
    $t = strtr(mb_strtolower($t), ['á'=>'a','à'=>'a','â'=>'a','ã'=>'a','ä'=>'a','é'=>'e','ê'=>'e','è'=>'e','í'=>'i','î'=>'i','ó'=>'o','ô'=>'o','õ'=>'o','ö'=>'o','ú'=>'u','ü'=>'u','ç'=>'c','ñ'=>'n']);
    $t = trim((string)preg_replace('/[^a-z0-9]+/', '-', $t), '-');
    if (strlen($t) > 70) $t = rtrim(substr($t, 0, (int)(strrpos(substr($t, 0, 70), '-') ?: 70)), '-');
    return $t !== '' ? $t : 'producao';
}
function pubSlugLivre(string $t): string {
    $b = pubSlug($t); $s = $b; $n = 2;
    while (pubUm('SELECT id FROM pub_itens WHERE slug = ?', [$s])) $s = $b . '-' . $n++;
    return $s;
}
function pubUrl($v): string { $v = trim((string)$v); return preg_match('#^https?://[^\s<>"]+$#i', $v) ? mb_substr($v, 0, 500) : ''; }
function pubLongo($v, int $max): string { return mb_substr(trim(str_replace("\r", '', (string)$v)), 0, $max); }
function pubLinhas($v): string { $l = array_unique(array_filter(array_map('intval', is_array($v) ? $v : explode(',', (string)$v)), fn($n) => $n >= 1 && $n <= 5)); sort($l); return implode(',', $l); }
function pubData($v): string { $v = (string)$v; return preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) && checkdate((int)$m[2], (int)$m[3], (int)$m[1]) ? $v : ''; }
function pubDoi($v): string { return preg_match('#(10\.\d{4,9}/[^\s"<>]+)#', (string)$v, $m) ? rtrim($m[1], '.,;)') : ''; }
function pubOrcid($v): string {
    if (!preg_match('/(\d{4})-?(\d{4})-?(\d{4})-?(\d{3}[\dXx])/', (string)$v, $m)) return '';
    $d = strtoupper($m[1] . $m[2] . $m[3] . $m[4]); $t = 0;
    for ($i = 0; $i < 15; $i++) $t = ($t + (int)$d[$i]) * 2;
    $r = (12 - $t % 11) % 11;
    return ($r === 10 ? 'X' : (string)$r) === $d[15] ? substr($d, 0, 4) . '-' . substr($d, 4, 4) . '-' . substr($d, 8, 4) . '-' . substr($d, 12) : '';
}
function pubIsbn($v): string {
    $d = strtoupper((string)preg_replace('/[^0-9Xx]/', '', (string)$v)); $s = 0;
    if (strlen($d) === 13 && ctype_digit($d)) { for ($i = 0; $i < 13; $i++) $s += (int)$d[$i] * ($i % 2 ? 3 : 1); return $s % 10 === 0 ? $d : ''; }
    if (preg_match('/^\d{9}[\dX]$/', $d)) { for ($i = 0; $i < 10; $i++) $s += ($d[$i] === 'X' ? 10 : (int)$d[$i]) * (10 - $i); return $s % 11 === 0 ? $d : ''; }
    return '';
}
/* Só os campos conhecidos, no tamanho certo: { grupo: { campo: texto } } */
function pubDados($v): array {
    $r = [];
    foreach (PUB_CAMPOS as $g => $def) foreach ($def['campos'] as $c => [, $max, $tipo]) {
        $x = is_array($v) && is_array($v[$g] ?? null) ? ($v[$g][$c] ?? '') : '';
        if (!is_scalar($x)) continue;
        $x = $tipo === 'url' ? pubUrl($x) : ($tipo === 'linha' ? texto($x, $max) : pubLongo($x, $max));
        if ($x !== '') $r[$g][$c] = $x;
    }
    return $r;
}
/* Links de divulgação e vídeos: [{ rede, url, titulo, transcricao }] */
function pubRedes($v): array {
    $r = [];
    foreach (array_slice(is_array($v) ? $v : [], 0, 30) as $x) {
        if (!is_array($x) || ($u = pubUrl($x['url'] ?? '')) === '') continue;
        $rede = (string)($x['rede'] ?? '');
        $r[] = ['rede' => isset(PUB_REDES[$rede]) ? $rede : 'outra', 'url' => $u, 'titulo' => texto($x['titulo'] ?? '', 200), 'transcricao' => pubLongo($x['transcricao'] ?? '', 20000)];
    }
    return $r;
}
function pubConfig(string $chave, array $padrao = []): array {
    $l = pubUm('SELECT valor FROM pub_config WHERE chave = ?', [$chave]);
    return ($l ? pjs($l['valor']) : []) + $padrao;
}
/* GEPTEC Recomenda: o que a coordenação tirou da página, por que recomenda e a obra da semana */
function pubRecomenda(): array {
    $r = pubConfig('recomenda', ['fora' => [], 'motivos' => [], 'semana' => null]);
    return ['motivos' => (object)$r['motivos']] + $r;
}
function pubConfigGravar(string $chave, array $v): void { pubFaz('INSERT INTO pub_config (chave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)', [$chave, pjt($v)]); }

/* ---------- arquivos (em pedaços, no banco: o endereço direto nunca é público) ---------- */
function pubGuardarArquivo(int $item, string $caminho, string $nome, string $mime, array $extra = []): int {
    $id = pubInsere('pub_arquivos', ['item_id' => $item, 'nome' => mb_substr($nome, 0, 200), 'mime' => $mime, 'tamanho' => (int)filesize($caminho)] + $extra);
    $f = fopen($caminho, 'rb'); $n = 0;
    $st = pub()->prepare('INSERT INTO pub_arquivo_partes (arquivo_id, n, dados) VALUES (?, ?, ?)');
    while (!feof($f)) {
        $b = stream_get_contents($f, PUB_PARTE);
        if ($b === false || $b === '') break;
        $st->execute([$id, $n++, $b]);
    }
    fclose($f);
    return $id;
}

/* ---------- montagem dos dados públicos ---------- */
function pubAutoresDe(array $ids): array {
    if (!$ids) return [];
    $r = [];
    foreach (pubTodos('SELECT ia.item_id, a.id, a.nome, a.orcid, a.lattes, a.vinculo, a.instituicao FROM pub_item_autor ia JOIN pub_autores a ON a.id = ia.autor_id WHERE ia.item_id IN (' . implode(',', array_map('intval', $ids)) . ') ORDER BY ia.item_id, ia.ordem') as $a) {
        $i = (int)$a['item_id']; unset($a['item_id']); $a['id'] = (int)$a['id']; $r[$i][] = $a;
    }
    return $r;
}
function pubNumeros(array $ids): array {
    if (!$ids) return [];
    $r = [];
    foreach (pubTodos('SELECT item_id, evento, COUNT(*) n FROM pub_metricas WHERE item_id IN (' . implode(',', array_map('intval', $ids)) . ') GROUP BY item_id, evento') as $m) $r[(int)$m['item_id']][$m['evento']] = (int)$m['n'];
    return $r;
}
function pubCategorias(bool $todas = false): array {
    $r = [];
    foreach (pubTodos('SELECT * FROM pub_categorias' . ($todas ? '' : ' WHERE ativo = 1') . ' ORDER BY ordem, id') as $c)
        $r[(int)$c['id']] = ['id' => (int)$c['id'], 'pai_id' => $c['pai_id'] ? (int)$c['pai_id'] : null, 'nome' => $c['nome'], 'icone' => $c['icone'], 'natureza' => $c['natureza'], 'ativo' => (int)$c['ativo'], 'ordem' => (int)$c['ordem']];
    return $r;
}
function pubCartao(array $i, array $autores, array $num, array $cats): array {
    $id = (int)$i['id'];
    $c = $cats[(int)$i['categoria_id']] ?? ['nome' => '', 'natureza' => 'material'];
    $d = pjs($i['dados']);
    return ['id' => $id, 'slug' => $i['slug'], 'titulo' => $i['titulo'], 'subtitulo' => $i['subtitulo'], 'categoria' => (int)$i['categoria_id'], 'categoria_nome' => $c['nome'], 'natureza' => $c['natureza'],
        'status' => $i['status'], 'situacao' => $i['situacao'], 'data' => $i['data_pub'], 'ano' => (int)substr($i['data_pub'], 0, 4), 'do_grupo' => $i['data_pub'] >= PUB_CRIACAO_GRUPO,
        'descricao' => $i['descricao'], 'palavras' => array_values(array_filter(array_map('trim', explode(';', $i['palavras'])), 'strlen')), 'doi' => $i['doi'], 'isbn' => $i['isbn'], 'issn' => $i['issn'],
        'licenca' => $i['licenca'], 'acesso' => $i['acesso'], 'niveis' => array_values(array_filter(explode('|', $i['niveis']), 'strlen')), 'acessib' => lista($i['acessib']), 'linhas' => array_map('intval', lista($i['linhas'])),
        'capa' => $i['capa_id'] ? (int)$i['capa_id'] : null, 'pai' => $i['pai_id'] ? (int)$i['pai_id'] : null, 'valida' => $i['valida_id'],
        'veiculo' => $d['biblio']['veiculo'] ?? '', 'area' => $d['biblio']['area'] ?? '', 'instituicao' => $d['biblio']['instituicao'] ?? '', 'redes' => array_map(fn($r) => ['rede' => $r['rede'], 'url' => $r['url']], pjs($i['redes'])),
        'autores' => $autores[$id] ?? [], 'vistas' => $num[$id]['ver'] ?? 0, 'downloads' => $num[$id]['baixar'] ?? 0, 'compart' => $num[$id]['compartilhar'] ?? 0,
        'publicado_em' => $i['publicado_em'], 'atualizado_em' => $i['atualizado_em'], 'dados' => ['biblio' => (object)($d['biblio'] ?? [])]];
}
/* Página completa de um item. $publico = só o que o visitante pode ver. */
function pubCompleto(array $i, bool $publico): array {
    $id = (int)$i['id'];
    $r = pubCartao($i, pubAutoresDe([$id]), pubNumeros([$id]), pubCategorias(true));
    $r['resumo'] = (string)$i['resumo']; $r['dados'] = (object)pjs($i['dados']); $r['redes'] = pjs($i['redes']); $r['versao'] = (int)$i['versao'];
    $r['arquivos'] = array_map(fn($a) => ['id' => (int)$a['id'], 'publico' => (int)$a['publico'], 'tamanho' => (int)$a['tamanho']] + $a,
        pubTodos('SELECT id, nome, titulo, alt, mime, tamanho, publico, origem FROM pub_arquivos WHERE item_id = ?' . ($publico ? ' AND publico = 1' : '') . ' ORDER BY id', [$id]));
    $r['materiais'] = !$publico ? [] : array_map(fn($m) => ['id' => (int)$m['id'], 'dados' => pjs($m['dados']), 'visual' => isset(pjs($m['dados'])['paginas']) ? pjs(pubUm('SELECT dados FROM pub_templates ORDER BY id = ? DESC, id LIMIT 1', [(int)(pjs($m['dados'])['tpl'] ?? 0)])['dados'] ?? '') : null] + $m,
        pubTodos("SELECT id, tipo, titulo, publico, dados, origem, aprovado_em FROM pub_materiais WHERE item_id = ? AND status = 'publicado' ORDER BY tipo, id", [$id]));
    $r['projetos'] = pubTodos('SELECT p.id, p.nome, p.linhas FROM pub_item_projeto ip JOIN pub_projetos p ON p.id = ip.projeto_id WHERE ip.item_id = ?', [$id]);
    $r['capitulos'] = pubTodos("SELECT slug, titulo FROM pub_itens WHERE pai_id = ? AND status = 'publicado' ORDER BY id", [$id]);
    $r['livro'] = $i['pai_id'] ? pubUm("SELECT slug, titulo FROM pub_itens WHERE id = ? AND status = 'publicado'", [$i['pai_id']]) : null;
    return $r;
}

/* ---------- dashboard de cada publicação ----------
   Só o que precisa do banco: acessos por dia, palavras por página e gráficos aprovados no Studio.
   O resto (números, proporções, etapas) o navegador tira dos campos públicos, com publicacoes/js/dash-dados.js. */
const PUB_VAZIAS = 'a o e as os um uma uns umas de da do das dos em no na nos nas por pelo pela pelos pelas para com sem sob sobre entre até que qual quais quando como onde porque pois mas mais menos muito muita muitos muitas ou se seu sua seus suas ao aos à às este esta estes estas esse essa esses essas isto isso aquele aquela aqueles aquelas ser são foi foram era eram sendo sido está estão estar ter tem têm tinha houve há pode podem deve devem também já não sim ainda apenas assim além após antes durante cada todo toda todos todas outro outra outros outras mesmo mesma mesmos mesmas forma partir meio através acordo modo vez vezes segundo conforme bem fonte figura figuras quadro tabela página disponível acesso http https www et al ano anos dois duas três quatro cinco the of and in to for with on is are was were by from this that as an be it its which their has have not or at los las el la y del para por con una como que se su sus es más entre sobre lhe lhes ele ela eles elas nós nosso nossa diante desta deste dessa desse destas destes dessas desses nesta neste nessa nesse nisso disso deles delas dele dela qualquer alguns algumas algum alguma nenhum nenhuma então logo portanto enquanto embora contudo porém onde cujo cuja';
function pubTermos(array $i, bool $equipe): ?array {
    $id = (int)$i['id'];
    // ao público, só quando a equipe liberou um PDF: de texto restrito não sai nem a contagem
    if (!$equipe && ($i['acesso'] !== 'aberto' || !pubUm("SELECT id FROM pub_arquivos WHERE item_id = ? AND publico = 1 AND mime = 'application/pdf' LIMIT 1", [$id]))) return null;
    $m = pubUm('SELECT COUNT(*) n, COALESCE(SUM(CHAR_LENGTH(texto)), 0) t FROM pub_paginas WHERE item_id = ?', [$id]);
    if ((int)$m['n'] < 2) return null;
    $marca = md5($m['n'] . '|' . $m['t'] . '|' . $i['palavras'] . '|' . $i['atualizado_em'] . '|6');
    $c = cacheLer("pub_termos_$id", 86400 * 30);
    if ($c && ($c['marca'] ?? '') === $marca) return $c['r'];
    $pags = pubTodos('SELECT pagina, rotulo, texto FROM pub_paginas WHERE item_id = ? ORDER BY pagina LIMIT 800', [$id]);
    $nl = fn($l) => trim((string)preg_replace('/\d+/', '#', $l));   // o número da página muda de um cabeçalho para outro
    $rep = [];                                             // cabeçalho e rodapé se repetem: não contam como texto
    foreach ($pags as $p) foreach (array_unique(array_map($nl, explode("\n", $p['texto']))) as $l) if ($l !== '') $rep[$l] = ($rep[$l] ?? 0) + 1;
    $vazias = array_flip([...explode(' ', PUB_VAZIAS), ...preg_split('/[^\p{L}-]+/u', mb_strtolower(pjs($i['dados'])['biblio']['veiculo'] ?? ''), -1, PREG_SPLIT_NO_EMPTY)]); $tot = []; $por = []; $rot = []; $txt = []; $n = 0; $fim = false;
    foreach ($pags as $k => $p) {
        $t = implode(' ', array_filter(array_map('trim', explode("\n", $p['texto'])), fn($l) => $l !== '' && $rep[$nl($l)] < 3));
        if ($k > count($pags) / 3 && preg_match('/\bREFER[ÊE]NCIAS\b/u', $t, $x, PREG_OFFSET_CAPTURE)) { $t = substr($t, 0, $x[0][1]); $fim = true; }
        $t = mb_strtolower((string)preg_replace('/\s+/u', ' ', $t));
        $rot[] = $p['rotulo'] !== '' ? $p['rotulo'] : (string)$p['pagina']; $txt[] = $t;
        preg_match_all('/\p{L}+(?:-\p{L}+)*/u', $t, $w); $n += count($w[0]);
        foreach ($w[0] as $q) if (mb_strlen($q) > 3 && !isset($vazias[$q]) && !preg_match('/^\p{L}{1,3}(-\p{L}{1,3})+$/u', $q)) { $tot[$q] = ($tot[$q] ?? 0) + 1; $por[$q][$k] = ($por[$q][$k] ?? 0) + 1; }
        if ($fim) break;
    }
    // singular e plural contam juntos, com o nome da forma mais usada
    foreach (array_keys($tot) as $pl) foreach (['/ões$/u' => 'ão', '/ais$/u' => 'al', '/s$/u' => ''] as $re => $por_) {
        $sg = (string)preg_replace($re, $por_, (string)$pl);
        if ($sg === (string)$pl || !isset($tot[$sg], $tot[$pl])) continue;
        [$fica, $sai] = $tot[$sg] >= $tot[$pl] ? [$sg, $pl] : [$pl, $sg];
        $tot[$fica] += $tot[$sai]; foreach ($por[$sai] as $k => $v) $por[$fica][$k] = ($por[$fica][$k] ?? 0) + $v;
        unset($tot[$sai], $por[$sai]); break;
    }
    // uma vez em quase toda página = cabeçalho ou rodapé da revista, não assunto
    foreach ($por as $k => $v) if (count($v) > 4 && max($v) === 1 && count($v) >= .8 * count($txt)) unset($tot[$k]);
    arsort($tot); $q = count($txt);
    $linha = function (string $termo, bool $chave) use ($txt): array {
        $v = array_map(fn($t) => preg_match_all('/(?<!\p{L})' . preg_quote(mb_strtolower($termo), '/') . '(?!\p{L})/u', $t), $txt);
        return ['termo' => $termo, 'chave' => $chave, 'total' => array_sum($v), 'por' => $v];
    };
    $mapa = [];
    foreach (array_slice(array_filter(array_map('trim', explode(';', $i['palavras']))), 0, 8) as $t) { $l = $linha($t, true); if ($l['total']) $mapa[] = $l; }
    $top = []; foreach (array_slice($tot, 0, 12, true) as $t => $v) if ($v > 2) $top[] = ['termo' => (string)$t, 'total' => $v];
    foreach ($top as $t) { if (count($mapa) >= 9) break; if (!in_array($t['termo'], array_map(fn($x) => mb_strtolower($x['termo']), $mapa), true)) $mapa[] = ['termo' => $t['termo'], 'chave' => false, 'total' => $t['total'], 'por' => array_map(fn($k) => $por[$t['termo']][$k] ?? 0, range(0, $q - 1))]; }
    $r = ['palavras' => $n, 'lidas' => $q, 'paginas' => count($pags), 'rotulos' => $rot, 'top' => $top, 'mapa' => $mapa];
    cacheGravar("pub_termos_$id", ['marca' => $marca, 'r' => $r]);
    return $r;
}
function pubDash(array $i, bool $equipe): array {
    $id = (int)$i['id']; $c = []; $cfg = pubConfig('dash_' . $id, ['ocultos' => []]);
    foreach (pubTodos("SELECT dados FROM pub_materiais WHERE item_id = ? AND tipo = 'dashboard' AND status = 'publicado' ORDER BY id", [$id]) as $m) foreach (pjs($m['dados'])['componentes'] ?? [] as $x) $c[] = $x;
    return ['acessos' => pubTodos('SELECT dia, evento, COUNT(*) n FROM pub_metricas WHERE item_id = ? AND dia >= CURDATE() - INTERVAL 400 DAY GROUP BY dia, evento ORDER BY dia', [$id]),
        'termos' => pubTermos($i, $equipe), 'componentes' => $c, 'ocultos' => array_values($cfg['ocultos'])];
}
