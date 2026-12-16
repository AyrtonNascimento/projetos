<?php
/*
 * GEPTEC · IFAL Campus Batalha — base da API (banco, sessão, permissões).
 * Incluído por todos os endpoints da pasta api/. Não é acessado diretamente.
 *
 * Senhas e dados do banco ficam em ../segredos.php (fora do GitHub).
 */
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_base.php') { http_response_code(404); exit; }

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const SCHEMA_VERSAO = 13;

function responder(int $status, array $corpo): void {
    http_response_code($status);
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE);
    exit;
}
function erro(int $status, string $msg): void { responder($status, ['success' => 'false', 'message' => $msg]); }
function ok(array $extra = []): void { responder(200, ['success' => 'true'] + $extra); }

function exigirMetodo(string $metodo): void {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== $metodo) erro(405, "Use $metodo.");
}
function entradaJson(int $max = 200000): array {
    $bruto = file_get_contents('php://input', false, null, 0, $max);
    $dados = json_decode($bruto ?: '', true);
    if (!is_array($dados)) erro(400, 'Dados inválidos.');
    return $dados;
}

function segredos(): array {
    static $s = null;
    if ($s === null) {
        $arq = dirname(__DIR__) . '/segredos.php';
        if (!is_file($arq)) erro(500, 'segredos.php não encontrado no servidor.');
        $s = require $arq;
    }
    return $s;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $s = segredos();
    try {
        // conexão persistente: o processo do PHP reaproveita a mesma conexão em vários pedidos
        // (a hospedagem limita quantas conexões NOVAS o site abre por hora: erro 1226)
        $pdo = new PDO(
            "mysql:host={$s['DB_HOST']};dbname={$s['DB_NAME']};charset=utf8mb4",
            $s['DB_USER'], $s['DB_PASS'],
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
             PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 10, PDO::ATTR_PERSISTENT => true]
        );
        $reusada = (bool)$pdo->query('SELECT @geptec_c')->fetchColumn();
        $pdo->exec("SET time_zone = '-03:00', @geptec_c = 1");
        contarConexao($reusada ? 'reusadas' : 'novas');
        // a conexão continua aberta depois do pedido: nunca pode sobrar uma transação pela metade
        register_shutdown_function(function () use ($pdo) { if ($pdo->inTransaction()) $pdo->rollBack(); });
    } catch (PDOException $e) {
        $pdo = null;
        error_log('GEPTEC – erro ao conectar no banco: ' . $e->getMessage());
        // número do erro do MySQL (ex.: 1040 = conexões demais no servidor, 1203/1226 = limite da hospedagem)
        // e, no 1226, qual limite estourou (nome e valor; sem usuário nem banco): ajuda a achar a causa
        $cod = (int)($e->errorInfo[1] ?? 0) ?: (preg_match('/\[(\d{4})\]|SQLSTATE\[\w+\] \[(\d{4})\]/', $e->getMessage(), $m) ? (int)($m[2] ?? $m[1]) : 0);
        $lim = preg_match("/exceeded the '(\w+)' resource \(current value: (\d+)\)/", $e->getMessage(), $m) ? " · $m[1]: $m[2]" : '';
        contarConexao('recusadas', $cod . $lim);
        if (isset($GLOBALS['geptec_reserva'])) ($GLOBALS['geptec_reserva'])();   // tem uma cópia guardada? responde com ela
        header('Retry-After: 15');
        erro(503, 'Banco de dados indisponível. Tente de novo em instantes.' . ($cod ? " (código $cod$lim)" : ''));
    }
    garantirEstrutura($pdo);
    return $pdo;
}

/* ---------- cópias em arquivo temporário (fora do site), para não abrir o banco à toa ---------- */
function cacheArq(string $nome): string { return sys_get_temp_dir() . '/geptec_cache_' . preg_replace('/[^\w-]/', '_', $nome) . '.json'; }
function cacheLer(string $nome, int $segundos): ?array {
    $j = json_decode((string)@file_get_contents(cacheArq($nome)), true);
    return is_array($j) && isset($j['t']) && is_array($j['d'] ?? null) && time() - (int)$j['t'] < $segundos ? $j['d'] : null;
}
function cacheGravar(string $nome, array $d): void {
    $t = json_encode(['t' => time(), 'd' => $d], JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION);
    if ($t !== false) @file_put_contents(cacheArq($nome), $t, LOCK_EX);
}
function cacheApagar(string $nome): void { @unlink(cacheArq($nome)); }
/* faz $fn(); se o banco falhar e houver uma cópia antiga, devolve a cópia em vez do erro 503 */
function comReserva(?array $velha, callable $fn): array {
    if ($velha === null) return $fn();
    $GLOBALS['geptec_reserva'] = function () { throw new RuntimeException('sem banco'); };
    try { return $fn(); }
    catch (RuntimeException $e) { error_log('GEPTEC – usando cópia guardada: ' . $e->getMessage()); return $velha; }   // PDOException também é RuntimeException
    finally { unset($GLOBALS['geptec_reserva']); }
}

/* Linha de site_conteudo (textos, botões e listas editados pelo administrador): lida do banco no máximo a cada 15 min.
   Quem grava chama conteudoMudou(). Com o banco fora do ar, vale a última cópia. */
function conteudoSite(string $chave): ?array {
    $nome = 'conteudo_' . $chave;
    $c = cacheLer($nome, 900);
    if ($c !== null) return $c['l'];
    return comReserva(cacheLer($nome, 86400 * 30), function () use ($nome, $chave): array {
        $st = db()->prepare('SELECT dados, atualizado_em FROM site_conteudo WHERE chave = ?');
        $st->execute([$chave]);
        $c = ['l' => $st->fetch() ?: null];
        cacheGravar($nome, $c);
        return $c;
    })['l'];
}
function conteudoMudou(string $chave): void { cacheApagar('conteudo_' . $chave); }

/* Conta, por hora, as conexões ao banco (api/saude.php mostra): novas são as que gastam o limite da hospedagem. */
function contarConexao(string $tipo, string $detalhe = ''): void {
    $f = @fopen(cacheArq('conexoes'), 'c+');
    if (!$f) return;
    flock($f, LOCK_EX);
    $j = json_decode((string)stream_get_contents($f), true);
    if (!is_array($j)) $j = [];
    $h = gmdate('Y-m-d H', time() - 10800) . 'h';
    $j['horas'][$h][$tipo] = (int)($j['horas'][$h][$tipo] ?? 0) + 1;
    $j['horas'] = array_slice($j['horas'], -24, null, true);
    if ($tipo === 'novas') {
        $q = basename((string)($_SERVER['SCRIPT_NAME'] ?? ''));
        $j['quem'] = ($j['quem_hora'] ?? '') === $h ? ($j['quem'] ?? []) : [];
        $j['quem_hora'] = $h;
        $j['quem'][$q] = (int)($j['quem'][$q] ?? 0) + 1;
    }
    if ($detalhe !== '') $j['ultimo_limite'] = ['quando' => gmdate('Y-m-d H:i:s', time() - 10800), 'erro' => $detalhe];
    rewind($f); ftruncate($f, 0); fwrite($f, (string)json_encode($j)); fflush($f);
    flock($f, LOCK_UN); fclose($f);
}

/* Cria as tabelas e a conta de administrador na primeira vez (e quando a versão muda). */
function garantirEstrutura(PDO $pdo): void {
    $s = segredos();
    // a marca muda quando a senha do admin muda no segredos.php: aí a conta é atualizada (sem expor a senha no nome)
    $impressao = hash('sha256', ($s['DB_PASS'] ?? '') . '|' . ($s['ADMIN_EMAIL'] ?? '') . '|' . ($s['ADMIN_SENHA'] ?? ''));
    $marca = sys_get_temp_dir() . '/geptec_schema_' . md5($s['DB_HOST'] . $s['DB_NAME'] . $impressao) . '_v' . SCHEMA_VERSAO;
    if (is_file($marca)) return;

    $pdo->exec("CREATE TABLE IF NOT EXISTS usuarios (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(120) NOT NULL,
        idade TINYINT UNSIGNED NOT NULL,
        estado VARCHAR(60) NOT NULL,
        escolaridade VARCHAR(80) NOT NULL,
        instituicao VARCHAR(160) NOT NULL,
        pais VARCHAR(80) NOT NULL,
        email VARCHAR(160) NOT NULL UNIQUE,
        senha_hash VARCHAR(255) NOT NULL,
        admin TINYINT(1) NOT NULL DEFAULT 0,
        consentimento DATETIME NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ultimo_acesso DATETIME NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS autoavaliacoes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        atividade VARCHAR(120) NOT NULL,
        turma VARCHAR(60) NOT NULL DEFAULT '',
        media DECIMAL(3,1) NULL,
        humor VARCHAR(40) NOT NULL DEFAULT '',
        dificil TEXT NULL,
        aprendi TEXT NULL,
        itens LONGTEXT NULL,
        stats LONGTEXT NULL,
        respostas LONGTEXT NULL,
        linhas VARCHAR(400) NOT NULL DEFAULT '',
        dados LONGTEXT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_atividade (atividade),
        INDEX idx_criado (criado_em),
        CONSTRAINT fk_aval_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS tentativas_login (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        ip VARCHAR(45) NOT NULL,
        quando DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ip (ip, quando)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // progresso de cada aluno em cada jogo (XP, recordes, histórico...)
    $pdo->exec("CREATE TABLE IF NOT EXISTS progresso (
        usuario_id INT UNSIGNED NOT NULL,
        jogo VARCHAR(40) NOT NULL,
        dados LONGTEXT NOT NULL,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (usuario_id, jogo),
        CONSTRAINT fk_prog_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // formulário público de escolha das linhas de pesquisa (geptec/formulario.html)
    $pdo->exec("CREATE TABLE IF NOT EXISTS inscricoes_linhas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(120) NOT NULL,
        email VARCHAR(160) NOT NULL,
        telefone VARCHAR(30) NOT NULL DEFAULT '',
        vinculo VARCHAR(80) NOT NULL,
        titulacao VARCHAR(60) NOT NULL DEFAULT '',
        curso VARCHAR(160) NOT NULL,
        lattes VARCHAR(200) NOT NULL DEFAULT '',
        orcid VARCHAR(19) NOT NULL DEFAULT '',
        linhas VARCHAR(20) NOT NULL,
        principal TINYINT UNSIGNED NOT NULL,
        disponibilidade VARCHAR(40) NOT NULL DEFAULT '',
        experiencia VARCHAR(80) NOT NULL DEFAULT '',
        interesse TEXT NOT NULL,
        consentimento DATETIME NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_criado (criado_em),
        INDEX idx_principal (principal)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // conteúdo editável da página do GEPTEC (geptec/editar.html)
    $pdo->exec("CREATE TABLE IF NOT EXISTS site_conteudo (
        chave VARCHAR(40) PRIMARY KEY,
        dados LONGTEXT NOT NULL,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        atualizado_por INT UNSIGNED NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // contador de acessos (sem dados pessoais: o visitante é um número aleatório do navegador, guardado só como hash)
    $pdo->exec("CREATE TABLE IF NOT EXISTS site_visitas (
        dia DATE NOT NULL,
        pagina VARCHAR(80) NOT NULL,
        visitante CHAR(32) NOT NULL,
        views INT UNSIGNED NOT NULL DEFAULT 1,
        PRIMARY KEY (dia, pagina, visitante),
        INDEX idx_pagina (pagina, dia),
        INDEX idx_visitante (visitante)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $pdo->exec("CREATE TABLE IF NOT EXISTS site_online (
        visitante CHAR(32) NOT NULL PRIMARY KEY,
        pagina VARCHAR(80) NOT NULL,
        visto_em DATETIME NOT NULL,
        INDEX idx_visto (visto_em)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // fotos da equipe (já reduzidas no navegador)
    $pdo->exec("CREATE TABLE IF NOT EXISTS site_fotos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        mime VARCHAR(20) NOT NULL,
        dados MEDIUMBLOB NOT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // códigos de "esqueci minha senha" (guarda só o hash do código)
    $pdo->exec("CREATE TABLE IF NOT EXISTS senha_tokens (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        token_hash CHAR(64) NOT NULL,
        expira_em DATETIME NOT NULL,
        usado_em DATETIME NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_token (token_hash),
        CONSTRAINT fk_tok_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // ---------- Aura Orgânica: salas ao vivo (apagadas após 2 dias) ----------
    $pdo->exec("CREATE TABLE IF NOT EXISTS aura_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        estado VARCHAR(10) NOT NULL DEFAULT 'lobby',
        ordem TEXT NOT NULL,
        pos SMALLINT NOT NULL DEFAULT -1,
        tempo_limite SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        q_inicio_ms BIGINT NOT NULL DEFAULT 0,
        pulos TINYINT UNSIGNED NOT NULL DEFAULT 3,
        placar VARCHAR(120) NOT NULL DEFAULT '[0,0,0,0]',
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_atual (atualizada_em),
        CONSTRAINT fk_aura_host FOREIGN KEY (host_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS aura_participantes (
        sala_id INT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL,
        modo VARCHAR(10) NOT NULL DEFAULT 'individual',
        parceiro_id INT UNSIGNED NULL,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id),
        CONSTRAINT fk_aurap_sala FOREIGN KEY (sala_id) REFERENCES aura_salas(id) ON DELETE CASCADE,
        CONSTRAINT fk_aurap_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // uma "ajuda" (elimina 2 alternativas) por grupo e por partida
    $pdo->exec("CREATE TABLE IF NOT EXISTS aura_ajudas (
        sala_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL,
        pos SMALLINT NOT NULL,
        eliminadas VARCHAR(20) NOT NULL,
        PRIMARY KEY (sala_id, grupo),
        CONSTRAINT fk_auraa_sala FOREIGN KEY (sala_id) REFERENCES aura_salas(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // respostas durante a partida (servem para o placar; a análise usa só o que o aluno confirmar enviar)
    $pdo->exec("CREATE TABLE IF NOT EXISTS aura_sala_respostas (
        sala_id INT UNSIGNED NOT NULL,
        pos SMALLINT NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL,
        questao SMALLINT NOT NULL,
        escolha TINYINT UNSIGNED NOT NULL,
        acertou TINYINT(1) NOT NULL,
        tempo_ms INT UNSIGNED NOT NULL,
        PRIMARY KEY (sala_id, pos, usuario_id),
        CONSTRAINT fk_aurar_sala FOREIGN KEY (sala_id) REFERENCES aura_salas(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // ---------- Aura Orgânica: resultados enviados com o consentimento do aluno ----------
    $pdo->exec("CREATE TABLE IF NOT EXISTS aura_resultados (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT UNSIGNED NOT NULL,
        parceiro_id INT UNSIGNED NULL,
        contexto VARCHAR(10) NOT NULL,
        modo VARCHAR(10) NOT NULL,
        sala_id INT UNSIGNED NULL,
        sala_codigo CHAR(6) NOT NULL DEFAULT '',
        host_id INT UNSIGNED NULL,
        grupo TINYINT UNSIGNED NULL,
        total SMALLINT UNSIGNED NOT NULL,
        respondidas SMALLINT UNSIGNED NOT NULL,
        acertos SMALLINT UNSIGNED NOT NULL,
        pontos INT UNSIGNED NOT NULL,
        aura_grupo INT UNSIGNED NULL,
        colocacao_grupo TINYINT UNSIGNED NULL,
        ajudas TINYINT UNSIGNED NOT NULL DEFAULT 0,
        pulos TINYINT UNSIGNED NOT NULL DEFAULT 0,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_sala_usuario (sala_id, usuario_id),
        INDEX idx_criado (criado_em),
        INDEX idx_host (host_id),
        INDEX idx_codigo (sala_codigo),
        CONSTRAINT fk_aurares_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS aura_resultado_itens (
        resultado_id INT UNSIGNED NOT NULL,
        ordem SMALLINT UNSIGNED NOT NULL,
        questao SMALLINT UNSIGNED NOT NULL,
        escolha TINYINT UNSIGNED NULL,
        correta TINYINT UNSIGNED NOT NULL,
        acertou TINYINT(1) NOT NULL,
        ajuda TINYINT(1) NOT NULL DEFAULT 0,
        tempo_ms INT UNSIGNED NULL,
        PRIMARY KEY (resultado_id, ordem),
        INDEX idx_questao (questao),
        CONSTRAINT fk_auraitem_res FOREIGN KEY (resultado_id) REFERENCES aura_resultados(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // ---------- LABQUIM: Quiz da Turma em sala ao vivo (apagadas após 2 dias) ----------
    $pdo->exec("CREATE TABLE IF NOT EXISTS labquim_salas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        codigo CHAR(6) NOT NULL UNIQUE,
        host_id INT UNSIGNED NOT NULL,
        estado VARCHAR(10) NOT NULL DEFAULT 'lobby',
        perguntas MEDIUMTEXT NOT NULL,
        grupos TEXT NOT NULL,
        pos SMALLINT NOT NULL DEFAULT -1,
        tempo_limite SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        q_inicio_ms BIGINT NOT NULL DEFAULT 0,
        pulos TINYINT UNSIGNED NOT NULL DEFAULT 3,
        placar VARCHAR(200) NOT NULL DEFAULT '',
        versao INT UNSIGNED NOT NULL DEFAULT 1,
        criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_atual (atualizada_em),
        CONSTRAINT fk_lq_host FOREIGN KEY (host_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS labquim_participantes (
        sala_id INT UNSIGNED NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL,
        modo VARCHAR(10) NOT NULL DEFAULT 'individual',
        parceiro_id INT UNSIGNED NULL,
        infracoes TINYINT UNSIGNED NOT NULL DEFAULT 0,
        penalidade INT UNSIGNED NOT NULL DEFAULT 0,
        entrou_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sala_id, usuario_id),
        CONSTRAINT fk_lqp_sala FOREIGN KEY (sala_id) REFERENCES labquim_salas(id) ON DELETE CASCADE,
        CONSTRAINT fk_lqp_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS labquim_ajudas (
        sala_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL,
        pos SMALLINT NOT NULL,
        eliminadas VARCHAR(20) NOT NULL,
        PRIMARY KEY (sala_id, grupo),
        CONSTRAINT fk_lqa_sala FOREIGN KEY (sala_id) REFERENCES labquim_salas(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS labquim_respostas (
        sala_id INT UNSIGNED NOT NULL,
        pos SMALLINT NOT NULL,
        usuario_id INT UNSIGNED NOT NULL,
        grupo TINYINT UNSIGNED NOT NULL,
        escolha TINYINT UNSIGNED NOT NULL,
        acertou TINYINT(1) NOT NULL,
        tempo_ms INT UNSIGNED NOT NULL,
        PRIMARY KEY (sala_id, pos, usuario_id),
        CONSTRAINT fk_lqr_sala FOREIGN KEY (sala_id) REFERENCES labquim_salas(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // v6: alertas de "saiu da tela / print" e Aura perdida por isso (acrescenta as colunas se faltarem)
    $colunas = [
        ['aura_participantes', 'infracoes', 'TINYINT UNSIGNED NOT NULL DEFAULT 0'],
        ['aura_participantes', 'penalidade', 'INT UNSIGNED NOT NULL DEFAULT 0'],
        ['aura_resultados', 'infracoes', 'TINYINT UNSIGNED NOT NULL DEFAULT 0'],
        ['aura_resultados', 'penalidade', 'INT UNSIGNED NOT NULL DEFAULT 0'],
        // v7: instituição escolhida da lista do MEC (NULL = "Outra", digitada) e campus
        ['usuarios', 'instituicao_codigo', 'INT UNSIGNED NULL'],
        ['usuarios', 'campus', "VARCHAR(80) NOT NULL DEFAULT ''"],
        // v8: acessibilidade — necessidades funcionais, ajustes ativos e (opcional, com consentimento) o tipo de deficiência
        ['usuarios', 'acess_necessidades', "VARCHAR(400) NOT NULL DEFAULT ''"],
        ['usuarios', 'acess_ajustes', "VARCHAR(400) NOT NULL DEFAULT ''"],
        ['usuarios', 'pcd', "VARCHAR(300) NOT NULL DEFAULT ''"],
        ['usuarios', 'pcd_consentimento', 'DATETIME NULL'],
        ['autoavaliacoes', 'ajustes', "VARCHAR(400) NOT NULL DEFAULT ''"],
        ['aura_resultados', 'ajustes', "VARCHAR(400) NOT NULL DEFAULT ''"],
        // v11: quem sai da Aura Orgânica no meio da partida (a linha fica, para manter grupo e alertas se voltar)
        ['aura_participantes', 'saiu', 'TINYINT(1) NOT NULL DEFAULT 0'],
        ['labquim_participantes', 'saiu', 'TINYINT(1) NOT NULL DEFAULT 0'],   // v12: o mesmo no LABQUIM
        ['usuarios', 'tipo', "VARCHAR(12) NOT NULL DEFAULT 'pessoa'"],   // v13: pessoa | instituicao (conta de instituição parceira)
        ['usuarios', 'responsavel', "VARCHAR(120) NOT NULL DEFAULT ''"],   // quem cuida da conta da instituição
    ];
    $existe = $pdo->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?');
    foreach ($colunas as [$tab, $col, $def]) {
        $existe->execute([$tab, $col]);
        if (!(int)$existe->fetchColumn()) {
            try { $pdo->exec("ALTER TABLE $tab ADD COLUMN $col $def"); }
            catch (PDOException $e) { if ((int)($e->errorInfo[1] ?? 0) !== 1060) throw $e; }   // outro pedido criou a coluna no mesmo instante
        }
    }

    carregarInstituicoes($pdo);

    // conta do administrador
    $email = mb_strtolower(trim((string)($s['ADMIN_EMAIL'] ?? '')));
    if ($email !== '' && !empty($s['ADMIN_SENHA'])) {
        $st = $pdo->prepare('SELECT id, admin, senha_hash FROM usuarios WHERE email = ?');
        $st->execute([$email]);
        $u = $st->fetch();
        if ($u && !password_verify((string)$s['ADMIN_SENHA'], $u['senha_hash'])) {
            // a senha do admin é a do segredos.php: se ela foi trocada lá, vale a nova
            $pdo->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?')
                ->execute([password_hash((string)$s['ADMIN_SENHA'], PASSWORD_DEFAULT), $u['id']]);
            $pdo->prepare('DELETE FROM senha_tokens WHERE usuario_id = ?')->execute([$u['id']]);
        }
        if (!$u) {
            $pdo->prepare("INSERT INTO usuarios (nome, idade, estado, escolaridade, instituicao, pais, email, senha_hash, admin, consentimento)
                           VALUES ('Administrador GEPTEC', 0, 'Alagoas', 'Pós-graduação', 'IFAL Campus Batalha', 'Brasil', ?, ?, 1, NOW())")
                ->execute([$email, password_hash((string)$s['ADMIN_SENHA'], PASSWORD_DEFAULT)]);
        } elseif (!(int)$u['admin']) {
            $pdo->prepare('UPDATE usuarios SET admin = 1 WHERE id = ?')->execute([$u['id']]);
        }
    }
    @touch($marca);
}

/* ---------- Instituições do MEC (lista fixa) ----------
   Fonte: Censo da Educação Superior 2024 (INEP), que usa o cadastro e-MEC.
   api/dados/instituicoes.csv → uma linha por instituição (código e-MEC).
   api/dados/campi.csv        → municípios onde cada instituição oferece curso presencial (sugestões de campus).
   Recarregado sempre que SCHEMA_VERSAO muda; para atualizar a lista, troque os CSVs e suba a versão. */
function carregarInstituicoes(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS instituicoes (
        codigo INT UNSIGNED PRIMARY KEY,
        sigla VARCHAR(40) NOT NULL DEFAULT '',
        nome VARCHAR(200) NOT NULL,
        uf CHAR(2) NOT NULL DEFAULT '',
        municipio VARCHAR(80) NOT NULL DEFAULT '',
        categoria VARCHAR(40) NOT NULL DEFAULT '',
        organizacao VARCHAR(40) NOT NULL DEFAULT '',
        INDEX idx_nome (nome),
        INDEX idx_sigla (sigla)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $pdo->exec("CREATE TABLE IF NOT EXISTS instituicoes_campi (
        codigo INT UNSIGNED NOT NULL,
        municipio VARCHAR(80) NOT NULL,
        uf CHAR(2) NOT NULL,
        PRIMARY KEY (codigo, municipio, uf)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $ler = function (string $arq): array {
        $f = @fopen(__DIR__ . '/dados/' . $arq, 'r');
        if (!$f) return [];
        fgetcsv($f, 0, ';', '"', ''); // cabeçalho
        $linhas = [];
        while (($l = fgetcsv($f, 0, ';', '"', '')) !== false) if (count($l) > 1) $linhas[] = $l;
        fclose($f);
        return $linhas;
    };
    $inserir = function (string $sql, int $cols, array $linhas) use ($pdo): void {
        foreach (array_chunk($linhas, 400) as $bloco) {
            $marc = implode(',', array_fill(0, count($bloco), '(' . implode(',', array_fill(0, $cols, '?')) . ')'));
            $vals = [];
            foreach ($bloco as $l) for ($i = 0; $i < $cols; $i++) $vals[] = $l[$i] ?? '';
            $pdo->prepare($sql . $marc)->execute($vals);
        }
    };

    $ies = $ler('instituicoes.csv');
    if (!$ies) return; // sem o arquivo: mantém o que já está no banco
    $pdo->beginTransaction();
    try {
        $inserir('REPLACE INTO instituicoes (codigo, sigla, nome, uf, municipio, categoria, organizacao) VALUES ', 7, $ies);
        $campi = $ler('campi.csv');
        if ($campi) {
            $pdo->exec('DELETE FROM instituicoes_campi');
            $inserir('INSERT IGNORE INTO instituicoes_campi (codigo, municipio, uf) VALUES ', 3, $campi);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

/* Nome que fica gravado em usuarios.instituicao (e aparece no painel e nas planilhas). */
function nomeInstituicao(array $ies, string $campus): string {
    $txt = $ies['nome'] . ($ies['sigla'] !== '' ? " ({$ies['sigla']})" : '');
    if ($campus !== '') $txt .= ' – Campus ' . $campus;
    return mb_substr($txt, 0, 160);
}

/* ---------- Sessão ---------- */
function iniciarSessao(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('GEPTECSESS');
    ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 7));
    session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 7, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

/* $cache > 0: aceita os dados guardados na sessão há até $cache segundos (só para leituras: salas e me.php).
   Permissões e gravações usam sempre o banco. */
function usuarioAtual(int $cache = 0): ?array {
    iniciarSessao();
    if (empty($_SESSION['uid'])) return null;
    $g = $_SESSION['u_cache'] ?? null;
    if ($cache > 0 && is_array($g) && (int)($g['u']['id'] ?? 0) === (int)$_SESSION['uid'] && time() - (int)$g['t'] < $cache) return $g['u'];
    $st = db()->prepare('SELECT id, nome, tipo, idade, estado, escolaridade, instituicao, pais, email, admin,
                                acess_necessidades, acess_ajustes, pcd FROM usuarios WHERE id = ?');
    $st->execute([(int)$_SESSION['uid']]);
    $u = $st->fetch();
    if (!$u) { $_SESSION = []; return null; }
    $u['id'] = (int)$u['id']; $u['idade'] = (int)$u['idade']; $u['admin'] = (bool)(int)$u['admin'];
    $u['acessibilidade'] = ['necessidades' => lista($u['acess_necessidades']), 'ajustes' => lista($u['acess_ajustes']), 'pcd' => lista($u['pcd'])];
    unset($u['acess_necessidades'], $u['acess_ajustes'], $u['pcd']);
    if (session_status() === PHP_SESSION_ACTIVE) $_SESSION['u_cache'] = ['t' => time(), 'u' => $u];
    return $u;
}

/* ---------- Acessibilidade ----------
   Abordagem funcional (o que ajuda a pessoa a jogar), não diagnóstico. O tipo de deficiência (nomenclatura da LBI)
   é opcional, separado e só é gravado com consentimento específico (dado pessoal sensível, LGPD art. 11).
   As mesmas chaves existem no auth.js. */
const ACESS_NECESSIDADES = ['leitor_tela', 'baixa_visao', 'daltonismo', 'sensivel_luz', 'surdez', 'prefere_ler',
    'cliques_precisos', 'so_teclado', 'fadiga_motora', 'instrucoes_diretas', 'distracao', 'dislexia', 'mais_tempo'];
const ACESS_AJUSTES = ['fonte', 'contraste', 'brilho', 'cores', 'movimento', 'leitura', 'voz', 'libras', 'legendas', 'alvos', 'foco', 'tempo'];
const PCD_TIPOS = ['fisica', 'auditiva', 'visual', 'intelectual', 'tea', 'multipla', 'aprendizagem', 'nao_informar'];

function lista(?string $csv): array { return $csv === null || $csv === '' ? [] : array_values(array_filter(explode(',', $csv), 'strlen')); }
/* Mantém só as chaves permitidas, sem repetir, como texto "a,b,c" para gravar. */
function listaValida($v, array $permitidas): string {
    if (!is_array($v)) return '';
    return implode(',', array_values(array_unique(array_filter(array_map('strval', $v), fn($k) => in_array($k, $permitidas, true)))));
}
/* Lê o que veio do navegador e devolve as colunas a gravar em usuarios. */
function acessibilidadeDe(array $d): array {
    $pcd = listaValida($d['pcd'] ?? [], PCD_TIPOS);
    if ($pcd !== 'nao_informar') $pcd = implode(',', array_diff(lista($pcd), ['nao_informar']));
    $consentiu = !empty($d['pcd_consentimento']);
    if ($pcd === 'nao_informar') return ['acess_necessidades' => listaValida($d['necessidades'] ?? [], ACESS_NECESSIDADES),
        'acess_ajustes' => listaValida($d['ajustes'] ?? [], ACESS_AJUSTES), 'pcd' => 'nao_informar', 'pcd_consentimento' => null];
    if ($pcd !== '' && !$consentiu) erro(422, 'Para informar o tipo de deficiência, marque a autorização específica (ou deixe essa parte em branco).');
    return ['acess_necessidades' => listaValida($d['necessidades'] ?? [], ACESS_NECESSIDADES),
            'acess_ajustes' => listaValida($d['ajustes'] ?? [], ACESS_AJUSTES),
            'pcd' => $pcd, 'pcd_consentimento' => $pcd !== '' ? date('Y-m-d H:i:s') : null];
}
/* O aluno joga com mais tempo? (fator aplicado aos cronômetros) */
const FATOR_TEMPO_EXTRA = 1.5;
function fatorTempo(string $ajustesCsv): float { return in_array('tempo', lista($ajustesCsv), true) ? FATOR_TEMPO_EXTRA : 1.0; }
function exigirLogin(): array {
    $u = usuarioAtual();
    if (!$u) erro(401, 'Faça login para continuar.');
    return $u;
}
function exigirAdmin(): array {
    $u = exigirLogin();
    if (!$u['admin']) erro(403, 'Acesso restrito ao administrador.');
    return $u;
}

function ipCliente(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? 'x'), 0, 45); }

/* Limite de tentativas por chave (usa a tabela tentativas_login). Retorna true se estourou. */
function limiteEstourado(string $chave, int $max, int $minutos): bool {
    $k = substr($chave, 0, 2) . md5($chave);
    $st = db()->prepare('SELECT COUNT(*) FROM tentativas_login WHERE ip = ? AND quando > NOW() - INTERVAL ? MINUTE');
    $st->execute([$k, $minutos]);
    if ((int)$st->fetchColumn() >= $max) return true;
    db()->prepare('INSERT INTO tentativas_login (ip) VALUES (?)')->execute([$k]);
    return false;
}

/* Endereço público do site (para links em e-mails). Configurado em segredos.php → SITE_URL. */
function urlSite(): string {
    $s = segredos();
    if (!empty($s['SITE_URL'])) return rtrim((string)$s['SITE_URL'], '/');
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    return ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/x.php')), '/\\');
}

function texto($v, int $max): string {
    $v = trim(preg_replace('/\s+/u', ' ', (string)$v) ?? '');
    return mb_substr($v, 0, $max);
}
