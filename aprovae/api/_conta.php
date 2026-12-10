<?php
/*
 * APROVAÊ — contas: cadastro, entrada, senhas, perfil e administração de usuários.
 * As regras que antes ficavam nos gatilhos do banco (handle_new_user, proteger_profile) estão aqui.
 */
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_conta.php') { http_response_code(404); exit; }

function problemasSenha(string $s): bool {
    return strlen($s) < 8 || strlen($s) > 200 || !preg_match('/[a-z]/', $s) || !preg_match('/[A-Z]/', $s)
        || !preg_match('/[0-9]/', $s) || !preg_match('/[^A-Za-z0-9]/', $s);
}
function emailOk(string $e): bool { return strlen($e) <= 254 && filter_var($e, FILTER_VALIDATE_EMAIL) !== false; }
function idade(string $nasc): int { return (int)(new DateTime($nasc))->diff(new DateTime('today'))->y; }

/* ---------- Sessão ---------- */
function acao_sessao(array $d): array {
    $u = usuarioAtual();
    return ['perfil' => $u ? perfilPublico($u) : null];
}

function acao_entrar(array $d): array {
    $email = strtolower(str($d['email'] ?? '', 254));
    $senha = (string)($d['senha'] ?? '');
    if (limiteEstourado('entrar|' . ipCliente(), 30, 15) || limiteEstourado('entrar|' . $email, 10, 15)) {
        falha(429, 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.');
    }
    $u = linha('SELECT id, senha_hash, sessao_gen FROM aprovae_usuarios WHERE email = ?', [$email]);
    if (!$u || !password_verify($senha, $u['senha_hash'])) falha(401, 'E-mail ou senha incorretos.');
    if (password_needs_rehash($u['senha_hash'], PASSWORD_DEFAULT)) {
        q('UPDATE aprovae_usuarios SET senha_hash = ? WHERE id = ?', [password_hash($senha, PASSWORD_DEFAULT), $u['id']]);
    }
    entrarComo($u);
    q('UPDATE aprovae_usuarios SET ultimo_login_em = UTC_TIMESTAMP() WHERE id = ?', [$u['id']]);
    registrar($u['id'], 'login', $u['id']);
    $p = linha('SELECT ' . COLUNAS_PERFIL . ' FROM aprovae_usuarios WHERE id = ?', [$u['id']]);
    return ['perfil' => perfilPublico($p)];
}

function acao_sair(array $d): array {
    $u = usuarioAtual();
    if ($u) registrar($u['id'], 'logout', $u['id']);
    encerrarSessao();
    return ['ok' => true];
}

/* ---------- Cadastro ---------- */
function acao_cadastrar(array $d): array {
    if (limiteEstourado('cadastro|' . ipCliente(), 8, 60)) falha(429, 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.');

    $email = strtolower(str($d['email'] ?? '', 254));
    $senha = (string)($d['senha'] ?? '');
    $nome = preg_replace('/\s+/u', ' ', str($d['nome_completo'] ?? '', 150));
    $perfil = ($d['perfil'] ?? '') === 'professor' ? 'professor' : 'estudante';
    $nasc = str($d['data_nascimento'] ?? '', 10);
    $instituicao = strOuNulo($d['instituicao'] ?? '', 200);
    $uf = strtoupper(str($d['uf'] ?? '', 2));
    $municipio = str($d['municipio'] ?? '', 120);
    $ibge = intOuNulo($d['municipio_ibge'] ?? null);
    $respNome = strOuNulo($d['responsavel_nome'] ?? '', 150);
    $respEmail = strOuNulo(strtolower((string)($d['responsavel_email'] ?? '')), 254);
    $termos = str($d['termos_versao'] ?? '', 20);

    if (!emailOk($email)) falha(422, 'Informe um e-mail válido.');
    if (problemasSenha($senha)) falha(422, 'A senha não atende aos requisitos mínimos.');
    if (mb_strlen($nome) < 3 || count(explode(' ', $nome)) < 2) falha(422, 'Informe nome e sobrenome.');
    $dt = DateTime::createFromFormat('!Y-m-d', $nasc);
    if (!$dt || $dt->format('Y-m-d') !== $nasc || $nasc < '1900-01-01' || $dt > new DateTime('today')) falha(422, 'Data de nascimento obrigatória.');
    $anos = idade($nasc);
    if ($anos < 8) falha(422, 'Confira a data de nascimento.');
    if ($perfil === 'professor' && $anos < 18) falha(422, 'O perfil de professor exige maioridade.');
    if ($perfil === 'professor' && mb_strlen((string)$instituicao) < 2) falha(422, 'Informe onde você leciona.');
    if (!preg_match('/^[A-Z]{2}$/', $uf)) falha(422, 'Selecione o estado.');
    if (mb_strlen($municipio) < 2) falha(422, 'Informe o município.');
    if ($termos === '') falha(422, 'É preciso aceitar os termos de uso e a política de privacidade.');
    // Criança (< 12 anos): exige identificação do responsável (LGPD art. 14, §1º)
    if ($anos < 12) {
        if (!$respNome || !$respEmail || !emailOk($respEmail)) falha(422, 'Menores de 12 anos precisam do consentimento de um responsável.');
        if ($respEmail === $email) falha(422, 'Use um e-mail do responsável diferente do e-mail do estudante.');
    } else {
        $respNome = null; $respEmail = null;
    }
    if (valor('SELECT 1 FROM aprovae_usuarios WHERE email = ?', [$email])) {
        falha(409, 'Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.');
    }

    $id = uuid();
    q('INSERT INTO aprovae_usuarios (id, email, senha_hash, nome_completo, data_nascimento, perfil, instituicao, uf, municipio,
       municipio_ibge, responsavel_nome, responsavel_email, termos_versao, termos_aceitos_em, ultimo_login_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())',
      [$id, $email, password_hash($senha, PASSWORD_DEFAULT), $nome, $nasc, $perfil, $instituicao, $uf, $municipio,
       $ibge, $respNome, $respEmail, $termos]);
    registrar($id, 'cadastro', $id, ['perfil' => $perfil]);
    $u = linha('SELECT ' . COLUNAS_PERFIL . ' FROM aprovae_usuarios WHERE id = ?', [$id]);
    entrarComo($u);
    return ['perfil' => perfilPublico($u)];
}

/* ---------- Senhas ---------- */
function acao_esqueci_senha(array $d): array {
    $email = strtolower(str($d['email'] ?? '', 254));
    if (!emailOk($email)) falha(422, 'Informe um e-mail válido.');
    if (limiteEstourado('esqueci|' . ipCliente(), 10, 60) || limiteEstourado('esqueci|' . $email, 3, 30)) {
        falha(429, 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.');
    }
    $u = linha('SELECT id, nome_completo, email FROM aprovae_usuarios WHERE email = ? AND ativo = 1', [$email]);
    // A resposta é sempre a mesma: não revela quem tem conta.
    if ($u) {
        $token = bin2hex(random_bytes(32));
        q('UPDATE aprovae_tokens_senha SET usado_em = UTC_TIMESTAMP() WHERE usuario_id = ? AND usado_em IS NULL', [$u['id']]);
        q('INSERT INTO aprovae_tokens_senha (usuario_id, token_hash, expira_em) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 1 HOUR)',
          [$u['id'], hash('sha256', $token)]);
        $link = urlSite() . '/redefinir-senha?token=' . $token;
        $nome = htmlspecialchars(explode(' ', $u['nome_completo'])[0], ENT_QUOTES, 'UTF-8');
        $l = htmlspecialchars($link, ENT_QUOTES, 'UTF-8');
        $html = "<div style='font-family:Arial,sans-serif;font-size:16px;color:#1d2433;max-width:560px'>
            <h2 style='color:#4f2bd9'>APROVAÊ</h2>
            <p>Olá, $nome!</p>
            <p>Recebemos um pedido para criar uma nova senha da sua conta. O link vale por 1 hora:</p>
            <p><a href='$l' style='display:inline-block;background:#4f2bd9;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold'>Criar nova senha</a></p>
            <p style='font-size:14px;color:#555'>Se o botão não abrir, copie este endereço no navegador:<br>$l</p>
            <p style='font-size:14px;color:#555'>Não pediu? Ignore este e-mail: sua senha continua a mesma.</p></div>";
        if (!enviarEmail($u['email'], $u['nome_completo'], 'APROVAÊ: criar nova senha', $html)) {
            falha(502, 'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos.');
        }
    }
    return ['ok' => true];
}

function acao_redefinir_senha(array $d): array {
    $token = (string)($d['token'] ?? '');
    $senha = (string)($d['senha'] ?? '');
    if (limiteEstourado('redefinir|' . ipCliente(), 20, 60)) falha(429, 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.');
    if (!preg_match('/^[0-9a-f]{64}$/', $token)) falha(400, 'Link inválido ou expirado. Peça um novo link.');
    if (problemasSenha($senha)) falha(422, 'A senha não atende aos requisitos mínimos.');
    $t = linha('SELECT id, usuario_id FROM aprovae_tokens_senha WHERE token_hash = ? AND usado_em IS NULL AND expira_em > UTC_TIMESTAMP()',
               [hash('sha256', $token)]);
    if (!$t) falha(400, 'Link inválido ou expirado. Peça um novo link.');
    $u = transacao(function () use ($t, $senha) {
        q('UPDATE aprovae_tokens_senha SET usado_em = UTC_TIMESTAMP() WHERE usuario_id = ? AND usado_em IS NULL', [$t['usuario_id']]);
        // sessao_gen + 1 derruba as sessões abertas em outros aparelhos
        q('UPDATE aprovae_usuarios SET senha_hash = ?, deve_trocar_senha = 0, sessao_gen = sessao_gen + 1 WHERE id = ?',
          [password_hash($senha, PASSWORD_DEFAULT), $t['usuario_id']]);
        registrar($t['usuario_id'], 'senha_redefinida', $t['usuario_id']);
        return linha('SELECT ' . COLUNAS_PERFIL . ' FROM aprovae_usuarios WHERE id = ?', [$t['usuario_id']]);
    });
    if (!$u['ativo']) falha(403, 'Senha alterada, mas esta conta está desativada.');
    entrarComo($u);
    return ['perfil' => perfilPublico($u)];
}

function acao_trocar_senha(array $d): array {
    $u = exigirUsuario();
    $senha = (string)($d['senha'] ?? '');
    if (problemasSenha($senha)) falha(422, 'A senha não atende aos requisitos mínimos.');
    $atual = (string)valor('SELECT senha_hash FROM aprovae_usuarios WHERE id = ?', [$u['id']]);
    if (password_verify($senha, $atual)) falha(422, 'A nova senha precisa ser diferente da atual.');
    q('UPDATE aprovae_usuarios SET senha_hash = ?, deve_trocar_senha = 0, sessao_gen = sessao_gen + 1 WHERE id = ?',
      [password_hash($senha, PASSWORD_DEFAULT), $u['id']]);
    registrar($u['id'], 'senha_trocada', $u['id']);
    $novo = linha('SELECT ' . COLUNAS_PERFIL . ' FROM aprovae_usuarios WHERE id = ?', [$u['id']]);
    entrarComo($novo); // continua conectado neste aparelho
    return ['perfil' => perfilPublico($novo)];
}

/* ---------- Perfil ---------- */
function acao_atualizar_perfil(array $d): array {
    $u = exigirUsuario();
    $nome = preg_replace('/\s+/u', ' ', str($d['nome_completo'] ?? '', 150));
    $uf = strtoupper(str($d['uf'] ?? '', 2));
    $municipio = str($d['municipio'] ?? '', 120);
    if (mb_strlen($nome) < 3 || count(explode(' ', $nome)) < 2) falha(422, 'Informe nome e sobrenome.');
    if (!preg_match('/^[A-Z]{2}$/', $uf) || mb_strlen($municipio) < 2) falha(422, 'Informe estado e município.');
    q('UPDATE aprovae_usuarios SET nome_completo = ?, instituicao = ?, uf = ?, municipio = ?, municipio_ibge = ? WHERE id = ?',
      [$nome, strOuNulo($d['instituicao'] ?? '', 200), $uf, $municipio, intOuNulo($d['municipio_ibge'] ?? null), $u['id']]);
    return ['ok' => true];
}

function acao_salvar_acessibilidade(array $d): array {
    $u = exigirUsuario();
    $p = $d['preferencias'] ?? [];
    if (!is_array($p)) falha(400, 'Preferências inválidas.');
    $j = json((object)$p);
    if (strlen($j) > 4000) falha(400, 'Preferências grandes demais.');
    q('UPDATE aprovae_usuarios SET preferencias_acessibilidade = ? WHERE id = ?', [$j, $u['id']]);
    return ['ok' => true];
}

/* Tudo o que a plataforma guarda sobre a pessoa (LGPD, art. 18) */
function acao_meus_dados(array $d): array {
    $u = exigirUsuario();
    $resp = todas('SELECT questao_id, alternativa, correta, tempo_segundos, criado_em FROM aprovae_respostas WHERE estudante_id = ? ORDER BY criado_em, id', [$u['id']]);
    foreach ($resp as &$r) { $r['correta'] = (bool)$r['correta']; $r['criado_em'] = iso($r['criado_em']); }
    unset($r);
    $metas = todas('SELECT questoes_semana, minutos_semana, atualizado_em FROM aprovae_metas WHERE estudante_id = ?', [$u['id']]);
    foreach ($metas as &$m) $m['atualizado_em'] = iso($m['atualizado_em']);
    unset($m);
    $listas = todas('SELECT titulo, filtros, questoes, criado_em FROM aprovae_listas WHERE autor_id = ? ORDER BY criado_em', [$u['id']]);
    foreach ($listas as &$l) { $l['filtros'] = (object)desjson($l['filtros']); $l['questoes'] = desjson($l['questoes']); $l['criado_em'] = iso($l['criado_em']); }
    unset($l);
    return ['conta' => ['email' => $u['email'], 'criada_em' => iso($u['criado_em'])], 'perfil' => perfilPublico($u),
            'respostas' => $resp, 'metas_estudo' => $metas, 'listas' => $listas];
}

/* ---------- Administração de usuários ---------- */
function acao_admin_usuarios(array $d): array {
    exigirAdmin();
    $porPagina = max(1, min(100, intOuNulo($d['por_pagina'] ?? 20) ?? 20));
    $pagina = max(0, intOuNulo($d['pagina'] ?? 0) ?? 0);
    $onde = ['1=1']; $p = [];
    $perfil = (string)($d['perfil'] ?? '');
    if ($perfil !== '') { $onde[] = 'perfil = ?'; $p[] = umDe($perfil, ['estudante', 'professor', 'instituicao', 'admin'], 'Perfil'); }
    $termo = str($d['busca'] ?? '', 100);
    if ($termo !== '') {
        $like = '%' . addcslashes($termo, '%_\\') . '%';
        $onde[] = '(nome_completo LIKE ? OR email LIKE ?)'; $p[] = $like; $p[] = $like;
    }
    $w = implode(' AND ', $onde);
    $total = (int)valor("SELECT COUNT(*) FROM aprovae_usuarios WHERE $w", $p);
    $off = $pagina * $porPagina;
    $itens = todas("SELECT id, nome_completo, email, perfil, ativo, uf, municipio, instituicao, criado_em FROM aprovae_usuarios
                    WHERE $w ORDER BY criado_em DESC, id LIMIT $porPagina OFFSET $off", $p);
    foreach ($itens as &$i) { $i['ativo'] = (bool)$i['ativo']; $i['criado_em'] = iso($i['criado_em']); }
    unset($i);
    return ['total' => $total, 'itens' => $itens];
}

function acao_admin_atualizar_usuario(array $d): array {
    $eu = exigirAdmin();
    $id = exigirUuid($d['id'] ?? null, 'Usuário');
    $alvo = linha('SELECT id, perfil, ativo FROM aprovae_usuarios WHERE id = ?', [$id]);
    if (!$alvo) falha(404, 'Usuário não encontrado.');
    $perfil = array_key_exists('perfil', $d) ? umDe($d['perfil'], ['estudante', 'professor', 'instituicao', 'admin'], 'Perfil') : $alvo['perfil'];
    $ativo = array_key_exists('ativo', $d) ? (bool)$d['ativo'] : (bool)$alvo['ativo'];
    // não pode rebaixar nem desativar a si mesmo (evita ficar sem administrador)
    if ($id === $eu['id'] && ($perfil !== 'admin' || !$ativo)) falha(422, 'Você não pode remover seu próprio acesso de administrador.');
    transacao(function () use ($eu, $alvo, $id, $perfil, $ativo) {
        // desativar ou mudar o perfil também derruba as sessões abertas da pessoa
        q('UPDATE aprovae_usuarios SET perfil = ?, ativo = ?, sessao_gen = sessao_gen + ? WHERE id = ?',
          [$perfil, $ativo ? 1 : 0, (!$ativo && $alvo['ativo']) ? 1 : 0, $id]);
        if ($perfil !== $alvo['perfil']) registrar($eu['id'], 'perfil_alterado', $id, ['de' => $alvo['perfil'], 'para' => $perfil]);
        if ($ativo !== (bool)$alvo['ativo']) registrar($eu['id'], $ativo ? 'conta_reativada' : 'conta_desativada', $id);
    });
    return ['ok' => true];
}

function acao_admin_contagens(array $d): array {
    exigirAdmin();
    $r = ['estudante' => 0, 'professor' => 0, 'instituicao' => 0, 'admin' => 0];
    foreach (todas('SELECT perfil, COUNT(*) n FROM aprovae_usuarios GROUP BY perfil') as $x) $r[$x['perfil']] = (int)$x['n'];
    $r['novos'] = (int)valor('SELECT COUNT(*) FROM aprovae_usuarios WHERE criado_em >= UTC_TIMESTAMP() - INTERVAL 7 DAY');
    return $r;
}

function acao_admin_registro(array $d): array {
    exigirAdmin();
    $ev = todas('SELECT id, ator_id, acao, alvo_id, detalhes, criado_em FROM aprovae_registro ORDER BY criado_em DESC, id DESC LIMIT 100');
    $ids = [];
    foreach ($ev as &$e) {
        $e['detalhes'] = (object)desjson($e['detalhes']);
        $e['criado_em'] = iso($e['criado_em']);
        if ($e['ator_id']) $ids[$e['ator_id']] = 1;
        if ($e['alvo_id']) $ids[$e['alvo_id']] = 1;
    }
    unset($e);
    $nomes = [];
    if ($ids) {
        $l = array_keys($ids);
        foreach (todas('SELECT id, nome_completo FROM aprovae_usuarios WHERE id IN (' . marcas($l) . ')', $l) as $p) $nomes[$p['id']] = $p['nome_completo'];
    }
    return ['eventos' => $ev, 'nomes' => (object)$nomes];
}
