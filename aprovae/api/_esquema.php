<?php
/*
 * APROVAÊ — estrutura do banco (MySQL/MariaDB). Cria as tabelas "aprovae_*" na primeira vez
 * e sempre que ESQUEMA_VERSAO mudar. Tudo é idempotente (pode rodar de novo sem estragar nada).
 */
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_esquema.php') { http_response_code(404); exit; }

const ESQUEMA_VERSAO = 1;
const VERSAO_TERMOS = '2026-12';

function garantirEsquema(PDO $pdo): void {
    $s = segredos();
    [$adminEmail, $adminSenha] = adminInicial();
    $marca = sys_get_temp_dir() . '/aprovae_esquema_' . md5($s['DB_HOST'] . '|' . $s['DB_NAME'] . '|' . $adminEmail . '|' . ESQUEMA_VERSAO);
    if (is_file($marca)) return;

    $T = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $sql = [
        "CREATE TABLE IF NOT EXISTS aprovae_meta (
            chave VARCHAR(60) PRIMARY KEY,
            valor TEXT NOT NULL
        ) $T",

        // Contas e perfis (separadas das contas dos jogos GEPTEC)
        "CREATE TABLE IF NOT EXISTS aprovae_usuarios (
            id CHAR(36) PRIMARY KEY,
            email VARCHAR(254) NOT NULL UNIQUE,
            senha_hash VARCHAR(255) NOT NULL,
            sessao_gen INT UNSIGNED NOT NULL DEFAULT 1,
            nome_completo VARCHAR(150) NOT NULL,
            data_nascimento DATE NOT NULL,
            perfil ENUM('estudante','professor','instituicao','admin') NOT NULL DEFAULT 'estudante',
            instituicao VARCHAR(200) NULL,
            uf CHAR(2) NOT NULL,
            municipio VARCHAR(120) NOT NULL,
            municipio_ibge INT NULL,
            responsavel_nome VARCHAR(150) NULL,
            responsavel_email VARCHAR(254) NULL,
            termos_versao VARCHAR(20) NOT NULL,
            termos_aceitos_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            deve_trocar_senha TINYINT(1) NOT NULL DEFAULT 0,
            ativo TINYINT(1) NOT NULL DEFAULT 1,
            preferencias_acessibilidade TEXT NOT NULL DEFAULT '{}',
            ultimo_login_em DATETIME NULL,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            KEY aprovae_usuarios_perfil (perfil),
            KEY aprovae_usuarios_criado (criado_em)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_registro (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            ator_id CHAR(36) NULL,
            acao VARCHAR(60) NOT NULL,
            alvo_id CHAR(36) NULL,
            detalhes TEXT NOT NULL DEFAULT '{}',
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY aprovae_registro_criado (criado_em)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_tentativas (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            chave CHAR(64) NOT NULL,
            quando DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY aprovae_tentativas_chave (chave, quando)
        ) $T",

        // "Esqueci minha senha": guarda só o hash do código enviado por e-mail
        "CREATE TABLE IF NOT EXISTS aprovae_tokens_senha (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            usuario_id CHAR(36) NOT NULL,
            token_hash CHAR(64) NOT NULL UNIQUE,
            expira_em DATETIME NOT NULL,
            usado_em DATETIME NULL,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY aprovae_tokens_usuario (usuario_id),
            CONSTRAINT aprovae_tokens_usuario_fk FOREIGN KEY (usuario_id) REFERENCES aprovae_usuarios (id) ON DELETE CASCADE
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_disciplinas (
            id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            slug VARCHAR(60) NOT NULL UNIQUE,
            nome VARCHAR(80) NOT NULL UNIQUE,
            area VARCHAR(80) NOT NULL,
            ativa TINYINT(1) NOT NULL DEFAULT 0,
            ordem SMALLINT NOT NULL DEFAULT 0,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_conteudos (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            disciplina_id SMALLINT UNSIGNED NOT NULL,
            serie TINYINT UNSIGNED NOT NULL,
            nome VARCHAR(120) NOT NULL,
            ordem SMALLINT NOT NULL DEFAULT 0,
            ativo TINYINT(1) NOT NULL DEFAULT 1,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY aprovae_conteudos_nome (disciplina_id, nome),
            KEY aprovae_conteudos_serie (disciplina_id, serie, ordem),
            CONSTRAINT aprovae_conteudos_disc_fk FOREIGN KEY (disciplina_id) REFERENCES aprovae_disciplinas (id)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_competencias (
            id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            area CHAR(2) NOT NULL,
            numero SMALLINT NOT NULL,
            descricao TEXT NOT NULL,
            UNIQUE KEY aprovae_competencias_num (area, numero)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_habilidades (
            id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            area CHAR(2) NOT NULL,
            numero SMALLINT NOT NULL,
            competencia_id SMALLINT UNSIGNED NOT NULL,
            descricao TEXT NOT NULL,
            UNIQUE KEY aprovae_habilidades_num (area, numero),
            CONSTRAINT aprovae_habilidades_comp_fk FOREIGN KEY (competencia_id) REFERENCES aprovae_competencias (id)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_importacoes (
            id CHAR(36) PRIMARY KEY,
            fonte VARCHAR(300) NOT NULL,
            arquivo_caderno VARCHAR(300) NOT NULL,
            arquivo_gabarito VARCHAR(300) NULL,
            total_paginas SMALLINT NOT NULL DEFAULT 0,
            tipo ENUM('pdf','docx') NOT NULL DEFAULT 'pdf',
            criado_por CHAR(36) NULL,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_questoes (
            id CHAR(36) PRIMARY KEY,
            disciplina_id SMALLINT UNSIGNED NOT NULL,
            serie TINYINT UNSIGNED NULL,
            dificuldade ENUM('facil','media','dificil') NULL,
            origem ENUM('enem_oficial','adaptada','autoral','terceiros') NOT NULL DEFAULT 'autoral',
            fonte VARCHAR(500) NULL,
            ano_aplicacao SMALLINT NULL,
            licenca ENUM('propria','publica_oficial','citacao_fonte','terceiros_autorizada','terceiros_uso_interno') NOT NULL DEFAULT 'propria',
            contexto MEDIUMTEXT NOT NULL,
            enunciado MEDIUMTEXT NOT NULL,
            gabarito CHAR(1) NULL,
            res_interpretacao MEDIUMTEXT NOT NULL,
            res_fundamentacao MEDIUMTEXT NOT NULL,
            res_passo_a_passo MEDIUMTEXT NOT NULL,
            res_sintese MEDIUMTEXT NOT NULL,
            resolucao_original MEDIUMTEXT NOT NULL,
            status ENUM('rascunho','em_revisao','aprovada','arquivada') NOT NULL DEFAULT 'rascunho',
            visibilidade ENUM('privada','publica') NOT NULL DEFAULT 'privada',
            autor_id CHAR(36) NULL,
            revisado_por CHAR(36) NULL,
            revisado_em DATETIME NULL,
            importacao_id CHAR(36) NULL,
            numero_origem SMALLINT NULL,
            paginas_origem TEXT NOT NULL DEFAULT '[]',
            assinatura VARCHAR(255) NULL,
            notas_importacao TEXT NOT NULL DEFAULT '',
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY aprovae_questoes_status (status, visibilidade),
            KEY aprovae_questoes_disc (disciplina_id, serie, dificuldade),
            KEY aprovae_questoes_autor (autor_id),
            KEY aprovae_questoes_import (importacao_id, numero_origem),
            KEY aprovae_questoes_assinatura (assinatura),
            CONSTRAINT aprovae_questoes_disc_fk FOREIGN KEY (disciplina_id) REFERENCES aprovae_disciplinas (id),
            CONSTRAINT aprovae_questoes_imp_fk FOREIGN KEY (importacao_id) REFERENCES aprovae_importacoes (id) ON DELETE SET NULL
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_questao_alternativas (
            questao_id CHAR(36) NOT NULL,
            letra CHAR(1) NOT NULL,
            texto MEDIUMTEXT NOT NULL,
            comentario MEDIUMTEXT NOT NULL,
            PRIMARY KEY (questao_id, letra),
            CONSTRAINT aprovae_alt_q_fk FOREIGN KEY (questao_id) REFERENCES aprovae_questoes (id) ON DELETE CASCADE
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_questao_conteudos (
            questao_id CHAR(36) NOT NULL,
            conteudo_id INT UNSIGNED NOT NULL,
            principal TINYINT(1) NOT NULL DEFAULT 0,
            PRIMARY KEY (questao_id, conteudo_id),
            KEY aprovae_qc_conteudo (conteudo_id),
            CONSTRAINT aprovae_qc_q_fk FOREIGN KEY (questao_id) REFERENCES aprovae_questoes (id) ON DELETE CASCADE,
            CONSTRAINT aprovae_qc_c_fk FOREIGN KEY (conteudo_id) REFERENCES aprovae_conteudos (id)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_questao_habilidades (
            questao_id CHAR(36) NOT NULL,
            habilidade_id SMALLINT UNSIGNED NOT NULL,
            validada TINYINT(1) NOT NULL DEFAULT 0,
            validada_por CHAR(36) NULL,
            validada_em DATETIME NULL,
            PRIMARY KEY (questao_id, habilidade_id),
            KEY aprovae_qh_hab (habilidade_id),
            CONSTRAINT aprovae_qh_q_fk FOREIGN KEY (questao_id) REFERENCES aprovae_questoes (id) ON DELETE CASCADE,
            CONSTRAINT aprovae_qh_h_fk FOREIGN KEY (habilidade_id) REFERENCES aprovae_habilidades (id)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_questao_imagens (
            id CHAR(36) PRIMARY KEY,
            questao_id CHAR(36) NOT NULL,
            ordem SMALLINT NOT NULL DEFAULT 1,
            caminho VARCHAR(200) NOT NULL,
            alt TEXT NOT NULL,
            legenda TEXT NOT NULL,
            largura INT NULL,
            altura INT NULL,
            UNIQUE KEY aprovae_qi_ordem (questao_id, ordem),
            CONSTRAINT aprovae_qi_q_fk FOREIGN KEY (questao_id) REFERENCES aprovae_questoes (id) ON DELETE CASCADE
        ) $T",

        // Arquivos (imagens das questões e páginas dos PDFs importados) ficam no próprio banco
        "CREATE TABLE IF NOT EXISTS aprovae_arquivos (
            balde ENUM('questoes','importacoes') NOT NULL,
            caminho VARCHAR(200) NOT NULL,
            mime VARCHAR(40) NOT NULL,
            tamanho INT UNSIGNED NOT NULL,
            dados MEDIUMBLOB NOT NULL,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (balde, caminho)
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_respostas (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            estudante_id CHAR(36) NOT NULL,
            questao_id CHAR(36) NOT NULL,
            alternativa CHAR(1) NOT NULL,
            correta TINYINT(1) NOT NULL,
            tempo_segundos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY aprovae_resp_est_data (estudante_id, criado_em),
            KEY aprovae_resp_est_q (estudante_id, questao_id),
            KEY aprovae_resp_q (questao_id),
            CONSTRAINT aprovae_resp_u_fk FOREIGN KEY (estudante_id) REFERENCES aprovae_usuarios (id) ON DELETE CASCADE,
            CONSTRAINT aprovae_resp_q_fk FOREIGN KEY (questao_id) REFERENCES aprovae_questoes (id) ON DELETE CASCADE
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_metas (
            estudante_id CHAR(36) PRIMARY KEY,
            questoes_semana SMALLINT UNSIGNED NOT NULL,
            minutos_semana SMALLINT UNSIGNED NULL,
            atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT aprovae_metas_u_fk FOREIGN KEY (estudante_id) REFERENCES aprovae_usuarios (id) ON DELETE CASCADE
        ) $T",

        "CREATE TABLE IF NOT EXISTS aprovae_listas (
            id CHAR(36) PRIMARY KEY,
            autor_id CHAR(36) NOT NULL,
            titulo VARCHAR(120) NOT NULL,
            filtros TEXT NOT NULL DEFAULT '{}',
            questoes TEXT NOT NULL,
            criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY aprovae_listas_autor (autor_id, criado_em),
            CONSTRAINT aprovae_listas_u_fk FOREIGN KEY (autor_id) REFERENCES aprovae_usuarios (id) ON DELETE CASCADE
        ) $T",
    ];
    foreach ($sql as $cmd) $pdo->exec($cmd);

    semearCatalogos($pdo);
    garantirAdminInicial($pdo, $adminEmail, $adminSenha);
    $pdo->prepare('REPLACE INTO aprovae_meta (chave, valor) VALUES (?, ?)')->execute(['esquema_versao', (string)ESQUEMA_VERSAO]);
    @file_put_contents($marca, date('c'));
}

/* Conta do administrador: APROVAE_ADMIN_* no segredos.php; se não houver, a mesma do painel GEPTEC. */
function adminInicial(): array {
    $s = segredos();
    $email = strtolower(trim((string)($s['APROVAE_ADMIN_EMAIL'] ?? $s['ADMIN_EMAIL'] ?? '')));
    $senha = (string)($s['APROVAE_ADMIN_SENHA'] ?? $s['ADMIN_SENHA'] ?? '');
    return [$email, $senha];
}

function garantirAdminInicial(PDO $pdo, string $email, string $senha): void {
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($senha) < 6) return;
    $st = $pdo->prepare('SELECT id, perfil, ativo FROM aprovae_usuarios WHERE email = ?');
    $st->execute([$email]);
    $u = $st->fetch();
    if (!$u) {
        $id = uuid();
        // Nasce com troca de senha obrigatória: a senha do segredos.php serve só para o primeiro acesso.
        $pdo->prepare("INSERT INTO aprovae_usuarios (id, email, senha_hash, nome_completo, data_nascimento, perfil, uf, municipio,
                       termos_versao, deve_trocar_senha) VALUES (?, ?, ?, 'Administração APROVAÊ', '1990-01-01', 'admin', 'AL', 'Não informado', ?, 1)")
            ->execute([$id, $email, password_hash($senha, PASSWORD_DEFAULT), VERSAO_TERMOS]);
        $pdo->prepare("INSERT INTO aprovae_registro (ator_id, acao, alvo_id, detalhes) VALUES (NULL, 'admin_inicial_configurado', ?, '{}')")->execute([$id]);
    } elseif ($u['perfil'] !== 'admin' || !(int)$u['ativo']) {
        $pdo->prepare("UPDATE aprovae_usuarios SET perfil = 'admin', ativo = 1 WHERE id = ?")->execute([$u['id']]);
        $pdo->prepare("INSERT INTO aprovae_registro (ator_id, acao, alvo_id, detalhes) VALUES (NULL, 'admin_inicial_configurado', ?, '{}')")->execute([$u['id']]);
    }
}

function semearCatalogos(PDO $pdo): void {
    $ins = $pdo->prepare('INSERT IGNORE INTO aprovae_disciplinas (slug, nome, area, ativa, ordem) VALUES (?, ?, ?, ?, ?)');
    foreach ([
        ['quimica', 'Química', 'Ciências da Natureza e suas Tecnologias', 1, 1],
        ['fisica', 'Física', 'Ciências da Natureza e suas Tecnologias', 0, 2],
        ['biologia', 'Biologia', 'Ciências da Natureza e suas Tecnologias', 0, 3],
        ['matematica', 'Matemática', 'Matemática e suas Tecnologias', 0, 4],
        ['linguagens', 'Linguagens', 'Linguagens, Códigos e suas Tecnologias', 0, 5],
        ['humanas', 'Ciências Humanas', 'Ciências Humanas e suas Tecnologias', 0, 6],
    ] as $d) $ins->execute($d);

    // Matriz de referência de Ciências da Natureza (redação oficial INEP)
    $ins = $pdo->prepare("INSERT IGNORE INTO aprovae_competencias (area, numero, descricao) VALUES ('CN', ?, ?)");
    foreach ([
        1 => 'Compreender as ciências naturais e as tecnologias a elas associadas como construções humanas, percebendo seus papéis nos processos de produção e no desenvolvimento econômico e social da humanidade.',
        2 => 'Identificar a presença e aplicar as tecnologias associadas às ciências naturais em diferentes contextos.',
        3 => 'Associar intervenções que resultam em degradação ou conservação ambiental a processos produtivos e sociais e a instrumentos ou ações científico-tecnológicos.',
        4 => 'Compreender interações entre organismos e ambiente, em particular aquelas relacionadas à saúde humana, relacionando conhecimentos científicos, aspectos culturais e características individuais.',
        5 => 'Entender métodos e procedimentos próprios das ciências naturais e aplicá-los em diferentes contextos.',
        6 => 'Apropriar-se de conhecimentos da física para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.',
        7 => 'Apropriar-se de conhecimentos da química para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.',
        8 => 'Apropriar-se de conhecimentos da biologia para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.',
    ] as $n => $d) $ins->execute([$n, $d]);

    $ins = $pdo->prepare("INSERT IGNORE INTO aprovae_habilidades (area, numero, competencia_id, descricao)
                          SELECT 'CN', ?, id, ? FROM aprovae_competencias WHERE area = 'CN' AND numero = ?");
    foreach ([
        [1, 1, 'Reconhecer características ou propriedades de fenômenos ondulatórios ou oscilatórios, relacionando-os a seus usos em diferentes contextos.'],
        [2, 1, 'Associar a solução de problemas de comunicação, transporte, saúde ou outro, com o correspondente desenvolvimento científico e tecnológico.'],
        [3, 1, 'Confrontar interpretações científicas com interpretações baseadas no senso comum, ao longo do tempo ou em diferentes culturas.'],
        [4, 1, 'Avaliar propostas de intervenção no ambiente, considerando a qualidade da vida humana ou medidas de conservação, recuperação ou utilização sustentável da biodiversidade.'],
        [5, 2, 'Dimensionar circuitos ou dispositivos elétricos de uso cotidiano.'],
        [6, 2, 'Relacionar informações para compreender manuais de instalação ou utilização de aparelhos, ou sistemas tecnológicos de uso comum.'],
        [7, 2, 'Selecionar testes de controle, parâmetros ou critérios para a comparação de materiais e produtos, tendo em vista a defesa do consumidor, a saúde do trabalhador ou a qualidade de vida.'],
        [8, 3, 'Identificar etapas em processos de obtenção, transformação, utilização ou reciclagem de recursos naturais, energéticos ou matérias-primas, considerando processos biológicos, químicos ou físicos neles envolvidos.'],
        [9, 3, 'Compreender a importância dos ciclos biogeoquímicos ou do fluxo energia para a vida, ou da ação de agentes ou fenômenos que podem causar alterações nesses processos.'],
        [10, 3, 'Analisar perturbações ambientais, identificando fontes, transporte e(ou) destino dos poluentes ou prevendo efeitos em sistemas naturais, produtivos ou sociais.'],
        [11, 3, 'Reconhecer benefícios, limitações e aspectos éticos da biotecnologia, considerando estruturas e processos biológicos envolvidos em produtos biotecnológicos.'],
        [12, 3, 'Avaliar impactos em ambientes naturais decorrentes de atividades sociais ou econômicas, considerando interesses contraditórios.'],
        [13, 4, 'Reconhecer mecanismos de transmissão da vida, prevendo ou explicando a manifestação de características dos seres vivos.'],
        [14, 4, 'Identificar padrões em fenômenos e processos vitais dos organismos, como manutenção do equilíbrio interno, defesa, relações com o ambiente, sexualidade, entre outros.'],
        [15, 4, 'Interpretar modelos e experimentos para explicar fenômenos ou processos biológicos em qualquer nível de organização dos sistemas biológicos.'],
        [16, 4, 'Compreender o papel da evolução na produção de padrões, processos biológicos ou na organização taxonômica dos seres vivos.'],
        [17, 5, 'Relacionar informações apresentadas em diferentes formas de linguagem e representação usadas nas ciências físicas, químicas ou biológicas, como texto discursivo, gráficos, tabelas, relações matemáticas ou linguagem simbólica.'],
        [18, 5, 'Relacionar propriedades físicas, químicas ou biológicas de produtos, sistemas ou procedimentos tecnológicos às finalidades a que se destinam.'],
        [19, 5, 'Avaliar métodos, processos ou procedimentos das ciências naturais que contribuam para diagnosticar ou solucionar problemas de ordem social, econômica ou ambiental.'],
        [20, 6, 'Caracterizar causas ou efeitos dos movimentos de partículas, substâncias, objetos ou corpos celestes.'],
        [21, 6, 'Utilizar leis físicas e (ou) químicas para interpretar processos naturais ou tecnológicos inseridos no contexto da termodinâmica e(ou) do eletromagnetismo.'],
        [22, 6, 'Compreender fenômenos decorrentes da interação entre a radiação e a matéria em suas manifestações em processos naturais ou tecnológicos, ou em suas implicações biológicas, sociais, econômicas ou ambientais.'],
        [23, 6, 'Avaliar possibilidades de geração, uso ou transformação de energia em ambientes específicos, considerando implicações éticas, ambientais, sociais e/ou econômicas.'],
        [24, 7, 'Utilizar códigos e nomenclatura da química para caracterizar materiais, substâncias ou transformações químicas.'],
        [25, 7, 'Caracterizar materiais ou substâncias, identificando etapas, rendimentos ou implicações biológicas, sociais, econômicas ou ambientais de sua obtenção ou produção.'],
        [26, 7, 'Avaliar implicações sociais, ambientais e/ou econômicas na produção ou no consumo de recursos energéticos ou minerais, identificando transformações químicas ou de energia envolvidas nesses processos.'],
        [27, 7, 'Avaliar propostas de intervenção no meio ambiente aplicando conhecimentos químicos, observando riscos ou benefícios.'],
        [28, 8, 'Associar características adaptativas dos organismos com seu modo de vida ou com seus limites de distribuição em diferentes ambientes, em especial em ambientes brasileiros.'],
        [29, 8, 'Interpretar experimentos ou técnicas que utilizam seres vivos, analisando implicações para o ambiente, a saúde, a produção de alimentos, matérias primas ou produtos industriais.'],
        [30, 8, 'Avaliar propostas de alcance individual ou coletivo, identificando aquelas que visam à preservação e a implementação da saúde individual, coletiva ou do ambiente.'],
    ] as [$n, $c, $d]) $ins->execute([$n, $d, $c]);

    // Conteúdos de Química por série
    $ins = $pdo->prepare("INSERT IGNORE INTO aprovae_conteudos (disciplina_id, serie, nome, ordem)
                          SELECT id, ?, ?, ? FROM aprovae_disciplinas WHERE slug = 'quimica'");
    $series = [
        1 => ['Introdução à Química', 'Matéria e energia', 'Propriedades da matéria', 'Estados físicos e mudanças de estado', 'Substâncias e misturas',
              'Separação de misturas', 'Modelos atômicos', 'Estrutura atômica', 'Distribuição eletrônica', 'Tabela periódica', 'Propriedades periódicas',
              'Ligações químicas', 'Geometria molecular', 'Polaridade', 'Forças intermoleculares', 'Funções inorgânicas'],
        2 => ['Reações químicas', 'Balanceamento', 'Leis ponderais', 'Estequiometria', 'Mol e massa molar', 'Soluções', 'Concentração comum', 'Molaridade',
              'Diluição', 'Mistura de soluções', 'Propriedades coligativas', 'Termoquímica', 'Cinética química', 'Equilíbrio químico', 'Equilíbrio iônico', 'pH e pOH'],
        3 => ['Eletroquímica', 'Pilhas e baterias', 'Eletrólise', 'Química orgânica', 'Cadeias carbônicas', 'Funções orgânicas', 'Nomenclatura', 'Isomeria plana',
              'Isomeria espacial', 'Reações orgânicas', 'Polímeros', 'Petróleo e combustíveis', 'Bioquímica', 'Química ambiental', 'Química industrial', 'Química e sociedade'],
    ];
    foreach ($series as $serie => $nomes) foreach ($nomes as $i => $nome) $ins->execute([$serie, $nome, $i + 1]);
}
