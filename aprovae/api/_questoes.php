<?php
/*
 * APROVAÊ — catálogos (disciplinas, conteúdos, matriz), banco de questões, aprovação,
 * importação e arquivos. Reproduz as permissões que antes eram políticas do banco:
 *  - ver a questão inteira (com gabarito): admin, autor, ou professor/instituição se ela está publicada;
 *  - editar: admin, ou o autor (professor) enquanto ela não está aprovada;
 *  - aprovar/publicar: só admin, e só com a questão completa (pendencias()).
 */
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_questoes.php') { http_response_code(404); exit; }

const LETRAS = ['A', 'B', 'C', 'D', 'E'];
const DIFICULDADES = ['facil', 'media', 'dificil'];
const ORIGENS = ['enem_oficial', 'adaptada', 'autoral', 'terceiros'];
const LICENCAS = ['propria', 'publica_oficial', 'citacao_fonte', 'terceiros_autorizada', 'terceiros_uso_interno'];
const STATUS_Q = ['rascunho', 'em_revisao', 'aprovada', 'arquivada'];
const MAX_TEXTO = 200000;

/* Condição SQL de "liberada para estudo" (alias q) */
const SQL_PUBLICADA = "q.status = 'aprovada' AND q.visibilidade = 'publica' AND q.licenca <> 'terceiros_uso_interno'";

function questaoBasica(string $id, bool $travar = false): ?array {
    return linha('SELECT id, autor_id, status, visibilidade, licenca FROM aprovae_questoes WHERE id = ?' . ($travar ? ' FOR UPDATE' : ''), [$id]);
}
function publicada(array $q): bool { return $q['status'] === 'aprovada' && $q['visibilidade'] === 'publica' && $q['licenca'] !== 'terceiros_uso_interno'; }
function podeVer(?array $u, array $q): bool {
    return ehAdmin($u) || ($u && $q['autor_id'] === $u['id']) || (ehProfessorOuAdmin($u) && publicada($q));
}
function podeEditar(?array $u, array $q): bool {
    return ehAdmin($u) || ($u && $q['autor_id'] === $u['id'] && $q['status'] !== 'aprovada' && ehProfessorOuAdmin($u));
}

/* ---------- Catálogos ---------- */
function acao_catalogos(array $d): array {
    $disc = todas('SELECT id, slug, nome, area, ativa, ordem FROM aprovae_disciplinas ORDER BY ordem, id');
    foreach ($disc as &$x) $x['ativa'] = (bool)$x['ativa'];
    unset($x);
    $cont = todas('SELECT id, disciplina_id, serie, nome, ordem, ativo FROM aprovae_conteudos ORDER BY serie, ordem, id');
    foreach ($cont as &$x) $x['ativo'] = (bool)$x['ativo'];
    unset($x);
    return [
        'disciplinas' => $disc,
        'conteudos' => $cont,
        'competencias' => todas('SELECT id, area, numero, descricao FROM aprovae_competencias ORDER BY area, numero'),
        'habilidades' => todas('SELECT id, area, numero, competencia_id, descricao FROM aprovae_habilidades ORDER BY area, numero'),
    ];
}

function acao_disciplina_criar(array $d): array {
    exigirAdmin();
    $nome = str($d['nome'] ?? '', 80);
    $slug = str($d['slug'] ?? '', 60);
    $area = str($d['area'] ?? '', 80);
    if (mb_strlen($nome) < 3) falha(422, 'Informe o nome da disciplina.');
    if (!preg_match('/^[a-z0-9-]{2,60}$/', $slug)) falha(422, 'Nome da disciplina inválido.');
    if ($area === '') falha(422, 'Informe a área.');
    if (valor('SELECT 1 FROM aprovae_disciplinas WHERE nome = ? OR slug = ?', [$nome, $slug])) falha(409, 'Já existe uma disciplina com esse nome.');
    $ordem = (int)valor('SELECT COALESCE(MAX(ordem), 0) + 1 FROM aprovae_disciplinas');
    q('INSERT INTO aprovae_disciplinas (slug, nome, area, ativa, ordem) VALUES (?, ?, ?, 0, ?)', [$slug, $nome, $area, $ordem]);
    return ['ok' => true];
}

function acao_disciplina_atualizar(array $d): array {
    exigirAdmin();
    $id = intOuNulo($d['id'] ?? null);
    q('UPDATE aprovae_disciplinas SET ativa = ? WHERE id = ?', [!empty($d['ativa']) ? 1 : 0, $id]);
    return ['ok' => true];
}

function acao_conteudo_criar(array $d): array {
    exigirAdmin();
    $disc = intOuNulo($d['disciplina_id'] ?? null);
    $serie = intOuNulo($d['serie'] ?? null);
    $nome = str($d['nome'] ?? '', 120);
    if (!valor('SELECT 1 FROM aprovae_disciplinas WHERE id = ?', [$disc])) falha(422, 'Disciplina inválida.');
    if (!in_array($serie, [1, 2, 3], true)) falha(422, 'Série inválida.');
    if (mb_strlen($nome) < 2) falha(422, 'Informe o nome do conteúdo.');
    if (valor('SELECT 1 FROM aprovae_conteudos WHERE disciplina_id = ? AND nome = ?', [$disc, $nome])) falha(409, 'Já existe um conteúdo com esse nome nesta disciplina.');
    $ordem = (int)valor('SELECT COALESCE(MAX(ordem), 0) + 1 FROM aprovae_conteudos WHERE disciplina_id = ? AND serie = ?', [$disc, $serie]);
    q('INSERT INTO aprovae_conteudos (disciplina_id, serie, nome, ordem) VALUES (?, ?, ?, ?)', [$disc, $serie, $nome, $ordem]);
    return ['ok' => true];
}

function acao_conteudo_atualizar(array $d): array {
    exigirAdmin();
    $id = intOuNulo($d['id'] ?? null);
    $c = linha('SELECT id, disciplina_id FROM aprovae_conteudos WHERE id = ?', [$id]);
    if (!$c) falha(404, 'Conteúdo não encontrado.');
    $set = []; $p = [];
    if (array_key_exists('nome', $d)) {
        $nome = str($d['nome'], 120);
        if (mb_strlen($nome) < 2) falha(422, 'Informe o nome do conteúdo.');
        if (valor('SELECT 1 FROM aprovae_conteudos WHERE disciplina_id = ? AND nome = ? AND id <> ?', [$c['disciplina_id'], $nome, $id])) {
            falha(409, 'Já existe um conteúdo com esse nome nesta disciplina.');
        }
        $set[] = 'nome = ?'; $p[] = $nome;
    }
    if (array_key_exists('serie', $d)) {
        $serie = intOuNulo($d['serie']);
        if (!in_array($serie, [1, 2, 3], true)) falha(422, 'Série inválida.');
        $set[] = 'serie = ?'; $p[] = $serie;
    }
    if (array_key_exists('ordem', $d)) { $set[] = 'ordem = ?'; $p[] = max(0, min(999, intOuNulo($d['ordem']) ?? 0)); }
    if (array_key_exists('ativo', $d)) { $set[] = 'ativo = ?'; $p[] = !empty($d['ativo']) ? 1 : 0; }
    if ($set) { $p[] = $id; q('UPDATE aprovae_conteudos SET ' . implode(', ', $set) . ' WHERE id = ?', $p); }
    return ['ok' => true];
}

/* ---------- Questão completa (editor) ---------- */
function normQuestao(array $q): array {
    foreach (['disciplina_id', 'serie', 'ano_aplicacao', 'numero_origem'] as $k) $q[$k] = $q[$k] === null ? null : (int)$q[$k];
    $q['paginas_origem'] = array_map('intval', desjson($q['paginas_origem'] ?? '[]'));
    foreach (['revisado_em', 'criado_em', 'atualizado_em'] as $k) if (array_key_exists($k, $q)) $q[$k] = iso($q[$k]);
    if (array_key_exists('fonte', $q)) $q['fonte'] = $q['fonte'] ?? '';
    return $q;
}

function acao_questao_carregar(array $d): array {
    $u = exigirProfessor();
    $id = exigirUuid($d['id'] ?? null, 'Questão');
    $q = linha('SELECT * FROM aprovae_questoes WHERE id = ?', [$id]);
    if (!$q || !podeVer($u, $q)) falha(404, 'Questão não encontrada.');
    $alts = todas('SELECT letra, texto, comentario FROM aprovae_questao_alternativas WHERE questao_id = ?', [$id]);
    $porLetra = [];
    foreach ($alts as $a) $porLetra[$a['letra']] = $a;
    $alternativas = array_map(fn($l) => $porLetra[$l] ?? ['letra' => $l, 'texto' => '', 'comentario' => ''], LETRAS);
    $cont = todas('SELECT conteudo_id, principal FROM aprovae_questao_conteudos WHERE questao_id = ?', [$id]);
    foreach ($cont as &$c) $c['principal'] = (bool)$c['principal'];
    unset($c);
    $habs = todas('SELECT habilidade_id, validada, validada_por, validada_em FROM aprovae_questao_habilidades WHERE questao_id = ?', [$id]);
    foreach ($habs as &$h) { $h['validada'] = (bool)$h['validada']; $h['validada_em'] = iso($h['validada_em']); }
    unset($h);
    $imgs = todas('SELECT id, ordem, caminho, alt, legenda, largura, altura FROM aprovae_questao_imagens WHERE questao_id = ? ORDER BY ordem', [$id]);
    unset($q['revisado_por']);
    return ['questao' => normQuestao($q), 'alternativas' => $alternativas, 'conteudos' => $cont, 'habilidades' => $habs, 'imagens' => $imgs];
}

/* Salva a questão e todos os vínculos numa transação. Serve ao editor e às importações. */
function acao_questao_salvar(array $d): array {
    $u = exigirProfessor();
    $admin = ehAdmin($u);
    $in = $d['questao'] ?? null;
    if (!is_array($in)) falha(400, 'Dados da questão ausentes.');

    $disc = intOuNulo($in['disciplina_id'] ?? null);
    if (!valor('SELECT 1 FROM aprovae_disciplinas WHERE id = ?', [$disc])) falha(422, 'Disciplina inválida.');
    $serie = intOuNulo($in['serie'] ?? null);
    if ($serie !== null && !in_array($serie, [1, 2, 3], true)) falha(422, 'Série inválida.');
    $dific = $in['dificuldade'] ?? null; if ($dific === '') $dific = null;
    if ($dific !== null) umDe($dific, DIFICULDADES, 'Dificuldade');
    $origem = umDe($in['origem'] ?? 'autoral', ORIGENS, 'Origem');
    $ano = intOuNulo($in['ano_aplicacao'] ?? null) ?: null;
    if ($ano !== null && ($ano < 1998 || $ano > 2100)) falha(422, 'Ano de aplicação inválido.');
    if ($origem === 'enem_oficial' && $ano === null) falha(422, 'Questão do ENEM oficial precisa do ano de aplicação.');
    $gab = $in['gabarito'] ?? null; if ($gab === '') $gab = null;
    if ($gab !== null) umDe($gab, LETRAS, 'Gabarito');
    $status = umDe($in['status'] ?? 'rascunho', STATUS_Q, 'Situação');
    $visib = umDe($in['visibilidade'] ?? 'privada', ['privada', 'publica'], 'Visibilidade');

    $campos = [
        'disciplina_id' => $disc, 'serie' => $serie, 'dificuldade' => $dific, 'origem' => $origem,
        'fonte' => strOuNulo($in['fonte'] ?? null, 500), 'ano_aplicacao' => $ano,
        'licenca' => umDe($in['licenca'] ?? 'propria', LICENCAS, 'Licença'),
        'contexto' => str($in['contexto'] ?? '', MAX_TEXTO), 'enunciado' => str($in['enunciado'] ?? '', MAX_TEXTO), 'gabarito' => $gab,
        'res_interpretacao' => str($in['res_interpretacao'] ?? '', MAX_TEXTO), 'res_fundamentacao' => str($in['res_fundamentacao'] ?? '', MAX_TEXTO),
        'res_passo_a_passo' => str($in['res_passo_a_passo'] ?? '', MAX_TEXTO), 'res_sintese' => str($in['res_sintese'] ?? '', MAX_TEXTO),
        'resolucao_original' => str($in['resolucao_original'] ?? '', MAX_TEXTO),
        'status' => $status, 'visibilidade' => $visib,
    ];
    // Dados de importação: só a administração grava
    if ($admin) {
        foreach (['importacao_id', 'numero_origem', 'paginas_origem', 'assinatura', 'notas_importacao'] as $k) {
            if (!array_key_exists($k, $in)) continue;
            $v = $in[$k];
            if ($k === 'importacao_id') $campos[$k] = $v ? exigirUuid($v, 'Importação') : null;
            elseif ($k === 'numero_origem') $campos[$k] = intOuNulo($v);
            elseif ($k === 'paginas_origem') $campos[$k] = json(array_values(array_map('intval', is_array($v) ? $v : [])));
            elseif ($k === 'assinatura') $campos[$k] = strOuNulo($v, 255);
            else $campos[$k] = str($v, 20000);
        }
    }

    $id = $in['id'] ?? null;
    if ($id !== null && $id !== '') exigirUuid($id, 'Questão'); else $id = null;

    return transacao(function () use ($u, $admin, $d, $campos, $id) {
        $antiga = $id ? questaoBasica($id, true) : null;
        if ($id && !$antiga) falha(404, 'Questão não encontrada.');
        if ($antiga && !podeEditar($u, $antiga)) falha(403, 'Esta questão já foi aprovada. Só a administração pode alterá-la.');
        // Toda aprovação passa pela porta de qualidade (acao_questao_aprovar)
        if ($campos['status'] === 'aprovada' && (!$antiga || $antiga['status'] !== 'aprovada')) {
            falha(422, 'Use a ação "Aprovar" (verifica se a questão está completa).');
        }
        if (!$admin && $campos['visibilidade'] === 'publica') {
            falha(403, 'A publicação no banco público depende de aprovação da administração.');
        }
        if ($antiga) {
            $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($campos)));
            q("UPDATE aprovae_questoes SET $set, atualizado_em = UTC_TIMESTAMP() WHERE id = ?", [...array_values($campos), $id]);
        } else {
            $id = uuid();
            $campos += ['paginas_origem' => '[]', 'notas_importacao' => ''];
            $cols = array_merge(['id', 'autor_id'], array_keys($campos));
            q('INSERT INTO aprovae_questoes (' . implode(', ', $cols) . ') VALUES (' . marcas($cols) . ')', [$id, $u['id'], ...array_values($campos)]);
        }

        // Alternativas (A–E)
        $alts = [];
        foreach ((array)($d['alternativas'] ?? []) as $a) if (is_array($a) && in_array($a['letra'] ?? '', LETRAS, true)) $alts[$a['letra']] = $a;
        $st = db()->prepare('INSERT INTO aprovae_questao_alternativas (questao_id, letra, texto, comentario) VALUES (?, ?, ?, ?)
                             ON DUPLICATE KEY UPDATE texto = VALUES(texto), comentario = VALUES(comentario)');
        foreach (LETRAS as $l) $st->execute([$id, $l, str($alts[$l]['texto'] ?? '', MAX_TEXTO), str($alts[$l]['comentario'] ?? '', MAX_TEXTO)]);

        // Conteúdos: substitui o conjunto
        q('DELETE FROM aprovae_questao_conteudos WHERE questao_id = ?', [$id]);
        $vistos = [];
        foreach ((array)($d['conteudos'] ?? []) as $c) {
            $cid = intOuNulo($c['conteudo_id'] ?? null);
            if ($cid === null || isset($vistos[$cid])) continue;
            if (!valor('SELECT 1 FROM aprovae_conteudos WHERE id = ?', [$cid])) falha(422, 'Conteúdo inválido.');
            $vistos[$cid] = 1;
            q('INSERT INTO aprovae_questao_conteudos (questao_id, conteudo_id, principal) VALUES (?, ?, ?)', [$id, $cid, !empty($c['principal']) ? 1 : 0]);
        }

        // Habilidades: quem validou e quando é gravado aqui, nunca vem do navegador
        $atuais = [];
        foreach (todas('SELECT habilidade_id, validada FROM aprovae_questao_habilidades WHERE questao_id = ?', [$id]) as $h) $atuais[(int)$h['habilidade_id']] = (bool)$h['validada'];
        $manter = [];
        foreach ((array)($d['habilidades'] ?? []) as $h) {
            $hid = intOuNulo($h['habilidade_id'] ?? null);
            if ($hid === null || isset($manter[$hid])) continue;
            if (!valor('SELECT 1 FROM aprovae_habilidades WHERE id = ?', [$hid])) falha(422, 'Habilidade inválida.');
            $manter[$hid] = 1;
            $val = !empty($h['validada']);
            if (!array_key_exists($hid, $atuais)) {
                q('INSERT INTO aprovae_questao_habilidades (questao_id, habilidade_id, validada, validada_por, validada_em) VALUES (?, ?, ?, ?, ?)',
                  [$id, $hid, $val ? 1 : 0, $val ? $u['id'] : null, $val ? agora() : null]);
            } elseif ($val && !$atuais[$hid]) {
                q('UPDATE aprovae_questao_habilidades SET validada = 1, validada_por = ?, validada_em = UTC_TIMESTAMP() WHERE questao_id = ? AND habilidade_id = ?', [$u['id'], $id, $hid]);
            } elseif (!$val && $atuais[$hid]) {
                q('UPDATE aprovae_questao_habilidades SET validada = 0, validada_por = NULL, validada_em = NULL WHERE questao_id = ? AND habilidade_id = ?', [$id, $hid]);
            }
        }
        $sobra = array_diff(array_keys($atuais), array_keys($manter));
        if ($sobra) q('DELETE FROM aprovae_questao_habilidades WHERE questao_id = ? AND habilidade_id IN (' . marcas($sobra) . ')', [$id, ...$sobra]);

        // Imagens (metadados; o arquivo já foi enviado por enviar_arquivo)
        $ordens = [];
        $st = db()->prepare('INSERT INTO aprovae_questao_imagens (id, questao_id, ordem, caminho, alt, legenda, largura, altura) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                             ON DUPLICATE KEY UPDATE caminho = VALUES(caminho), alt = VALUES(alt), legenda = VALUES(legenda), largura = VALUES(largura), altura = VALUES(altura)');
        foreach ((array)($d['imagens'] ?? []) as $i) {
            $ordem = intOuNulo($i['ordem'] ?? null);
            if ($ordem === null || $ordem < 1 || $ordem > 500 || isset($ordens[$ordem])) falha(422, 'Ordem de imagem inválida.');
            $caminho = (string)($i['caminho'] ?? '');
            if (strpos($caminho, $id . '/') !== 0 || !valor("SELECT 1 FROM aprovae_arquivos WHERE balde = 'questoes' AND caminho = ?", [$caminho])) {
                falha(422, "A imagem $ordem não foi enviada corretamente. Remova-a e envie de novo.");
            }
            $alt = str($i['alt'] ?? '', 2000);
            if (mb_strlen($alt) < 3) falha(422, "Escreva o texto alternativo da imagem $ordem (pelo menos 3 letras) antes de salvar.");
            $ordens[$ordem] = 1;
            $st->execute([uuid(), $id, $ordem, $caminho, $alt, str($i['legenda'] ?? '', 2000), intOuNulo($i['largura'] ?? null), intOuNulo($i['altura'] ?? null)]);
        }
        $o = array_keys($ordens);
        q('DELETE FROM aprovae_questao_imagens WHERE questao_id = ?' . ($o ? ' AND ordem NOT IN (' . marcas($o) . ')' : ''), [$id, ...$o]);

        return ['id' => $id];
    });
}

function acao_questao_excluir(array $d): array {
    $u = exigirProfessor();
    $id = exigirUuid($d['id'] ?? null, 'Questão');
    $q = questaoBasica($id);
    if (!$q) falha(404, 'Questão não encontrada.');
    if (!(ehAdmin($u) || ($q['autor_id'] === $u['id'] && in_array($q['status'], ['rascunho', 'em_revisao'], true)))) {
        falha(403, 'Você só pode excluir suas questões em rascunho ou em revisão.');
    }
    transacao(function () use ($id) {
        q("DELETE FROM aprovae_arquivos WHERE balde = 'questoes' AND caminho LIKE ?", [$id . '/%']);
        q('DELETE FROM aprovae_questoes WHERE id = ?', [$id]);
    });
    return ['ok' => true];
}

/* ---------- Porta de qualidade ---------- */
function pendencias(string $id): array {
    $x = linha('SELECT * FROM aprovae_questoes WHERE id = ?', [$id]);
    if (!$x) return ['Questão não encontrada'];
    $p = [];
    $vazio = fn($s) => trim((string)$s) === '';
    if ($vazio($x['enunciado'])) $p[] = 'Enunciado vazio';
    if ($x['gabarito'] === null) $p[] = 'Gabarito não definido';
    if ($x['serie'] === null) $p[] = 'Série de referência não definida';
    if ($x['dificuldade'] === null) $p[] = 'Dificuldade não definida';
    if ($vazio($x['fonte']) && $x['origem'] !== 'autoral') $p[] = 'Fonte/origem não informada';
    $alts = todas('SELECT letra, texto, comentario FROM aprovae_questao_alternativas WHERE questao_id = ?', [$id]);
    $imgs = todas('SELECT ordem, alt FROM aprovae_questao_imagens WHERE questao_id = ?', [$id]);
    $preenchidas = 0;
    foreach ($alts as $a) {
        $temImg = false;
        foreach ($imgs as $i) if (strpos($a['texto'], 'img:' . $i['ordem'] . ')') !== false) { $temImg = true; break; }
        if (!$vazio($a['texto']) || $temImg) $preenchidas++;
    }
    if ($preenchidas < 5) $p[] = 'As cinco alternativas precisam estar preenchidas';
    $semAlt = count(array_filter($imgs, fn($i) => strpos($i['alt'], 'PENDENTE:') === 0));
    if ($semAlt > 0) $p[] = "Escreva a descrição (texto alternativo) de $semAlt imagem(ns)";
    $tudo = $x['contexto'] . $x['enunciado'] . implode('', array_column($alts, 'texto'));
    if (strpos($tudo, 'FIGURA PENDENTE') !== false) $p[] = 'Há figura que não pôde ser importada do Word (insira a imagem)';
    if (count(array_filter($alts, fn($a) => !$vazio($a['comentario']))) < 5) $p[] = 'Faltam comentários de alternativas (resolução, parte 4)';
    if ($vazio($x['res_interpretacao'])) $p[] = 'Resolução: falta a interpretação do enunciado';
    if ($vazio($x['res_fundamentacao'])) $p[] = 'Resolução: falta a fundamentação científica';
    if ($vazio($x['res_passo_a_passo'])) $p[] = 'Resolução: falta o passo a passo';
    if ($vazio($x['res_sintese'])) $p[] = 'Resolução: falta a síntese e dicas';
    if (!(int)valor('SELECT COUNT(*) FROM aprovae_questao_conteudos WHERE questao_id = ?', [$id])) $p[] = 'Vincule pelo menos um conteúdo';
    $hab = todas('SELECT validada FROM aprovae_questao_habilidades WHERE questao_id = ?', [$id]);
    if (!count(array_filter($hab, fn($h) => (int)$h['validada'] === 1))) $p[] = 'Vincule e valide pelo menos uma habilidade';
    if (count(array_filter($hab, fn($h) => (int)$h['validada'] === 0))) $p[] = 'Há habilidades sugeridas ainda não validadas';
    return $p;
}

function acao_questao_pendencias(array $d): array {
    $u = exigirProfessor();
    $id = exigirUuid($d['id'] ?? null, 'Questão');
    $q = questaoBasica($id);
    if (!$q || !podeVer($u, $q)) falha(404, 'Questão não encontrada.');
    return pendencias($id);
}

function acao_questao_aprovar(array $d): array {
    $u = exigirAdmin();
    $id = exigirUuid($d['id'] ?? null, 'Questão');
    $publicar = !array_key_exists('publicar', $d) || !empty($d['publicar']);
    $pend = pendencias($id);
    if ($pend) falha(422, 'Questão incompleta: ' . implode('; ', $pend));
    transacao(function () use ($u, $id, $publicar) {
        q("UPDATE aprovae_questoes SET status = 'aprovada', visibilidade = IF(?, 'publica', visibilidade), revisado_por = ?,
           revisado_em = UTC_TIMESTAMP(), atualizado_em = UTC_TIMESTAMP() WHERE id = ?", [$publicar ? 1 : 0, $u['id'], $id]);
        registrar($u['id'], 'questao_aprovada', $id, ['publicada' => $publicar]);
    });
    return ['ok' => true];
}

/* ---------- Lista do banco (professor/admin) ---------- */
function acao_questoes_listar(array $d): array {
    $u = exigirProfessor();
    $porPagina = max(1, min(100, intOuNulo($d['por_pagina'] ?? 20) ?? 20));
    $pagina = max(0, intOuNulo($d['pagina'] ?? 0) ?? 0);
    $onde = []; $p = [];
    if (!ehAdmin($u)) { $onde[] = '(q.autor_id = ? OR (' . SQL_PUBLICADA . '))'; $p[] = $u['id']; }
    foreach (['disciplina' => 'q.disciplina_id', 'serie' => 'q.serie'] as $k => $col) {
        if (($d[$k] ?? '') !== '') { $onde[] = "$col = ?"; $p[] = intOuNulo($d[$k]); }
    }
    if (($d['dificuldade'] ?? '') !== '') { $onde[] = 'q.dificuldade = ?'; $p[] = umDe($d['dificuldade'], DIFICULDADES, 'Dificuldade'); }
    if (($d['origem'] ?? '') !== '') { $onde[] = 'q.origem = ?'; $p[] = umDe($d['origem'], ORIGENS, 'Origem'); }
    if (($d['status'] ?? '') !== '') { $onde[] = 'q.status = ?'; $p[] = umDe($d['status'], STATUS_Q, 'Situação'); }
    if (($d['importacao'] ?? '') !== '') { $onde[] = 'q.importacao_id = ?'; $p[] = exigirUuid($d['importacao'], 'Importação'); }
    if (($d['conteudo'] ?? '') !== '') {
        $onde[] = 'EXISTS (SELECT 1 FROM aprovae_questao_conteudos c WHERE c.questao_id = q.id AND c.conteudo_id = ?)'; $p[] = intOuNulo($d['conteudo']);
    }
    $habs = array_values(array_filter(array_map('intval', (array)($d['habilidades'] ?? []))));
    if ($habs) {
        $onde[] = 'EXISTS (SELECT 1 FROM aprovae_questao_habilidades h WHERE h.questao_id = q.id AND h.habilidade_id IN (' . marcas($habs) . '))';
        array_push($p, ...$habs);
    }
    $termo = str($d['busca'] ?? '', 200);
    if ($termo !== '') {
        $like = '%' . addcslashes($termo, '%_\\') . '%';
        $onde[] = '(q.enunciado LIKE ? OR q.contexto LIKE ? OR q.fonte LIKE ?)'; array_push($p, $like, $like, $like);
    }
    $w = $onde ? implode(' AND ', $onde) : '1=1';
    $total = (int)valor("SELECT COUNT(*) FROM aprovae_questoes q WHERE $w", $p);
    $ordem = ($d['importacao'] ?? '') !== '' ? 'q.numero_origem IS NULL, q.numero_origem, q.id' : 'q.atualizado_em DESC, q.id';
    $off = $pagina * $porPagina;
    $itens = todas("SELECT q.id, q.enunciado, q.contexto, q.serie, q.dificuldade, q.origem, q.status, q.visibilidade, q.fonte, q.gabarito,
                    q.disciplina_id, q.numero_origem FROM aprovae_questoes q WHERE $w ORDER BY $ordem LIMIT $porPagina OFFSET $off", $p);
    $ids = array_column($itens, 'id');
    $hab = []; $con = [];
    if ($ids) {
        foreach (todas('SELECT questao_id, habilidade_id, validada FROM aprovae_questao_habilidades WHERE questao_id IN (' . marcas($ids) . ')', $ids) as $h) {
            $hab[$h['questao_id']][] = ['habilidade_id' => (int)$h['habilidade_id'], 'validada' => (bool)$h['validada']];
        }
        foreach (todas('SELECT questao_id, conteudo_id, principal FROM aprovae_questao_conteudos WHERE questao_id IN (' . marcas($ids) . ')', $ids) as $c) {
            $con[$c['questao_id']][] = ['conteudo_id' => (int)$c['conteudo_id'], 'principal' => (bool)$c['principal']];
        }
    }
    foreach ($itens as &$i) { $i['questao_habilidades'] = $hab[$i['id']] ?? []; $i['questao_conteudos'] = $con[$i['id']] ?? []; }
    unset($i);
    return ['total' => $total, 'itens' => $itens];
}

/* ---------- Importações ---------- */
function acao_importacao_criar(array $d): array {
    $u = exigirAdmin();
    $fonte = str($d['fonte'] ?? '', 300);
    $caderno = str($d['arquivo_caderno'] ?? '', 300);
    if (mb_strlen($fonte) < 1 || $caderno === '') falha(422, 'Informe a fonte e o arquivo.');
    $id = uuid();
    q('INSERT INTO aprovae_importacoes (id, fonte, arquivo_caderno, arquivo_gabarito, total_paginas, tipo, criado_por) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [$id, $fonte, $caderno, strOuNulo($d['arquivo_gabarito'] ?? null, 300), max(0, min(30000, intOuNulo($d['total_paginas'] ?? 0) ?? 0)),
       umDe($d['tipo'] ?? 'pdf', ['pdf', 'docx'], 'Tipo'), $u['id']]);
    return ['id' => $id];
}

function acao_importacoes_listar(array $d): array {
    exigirAdmin();
    $l = todas("SELECT i.id, i.fonte, i.arquivo_caderno, i.arquivo_gabarito, i.criado_em,
                (SELECT COUNT(*) FROM aprovae_questoes q WHERE q.importacao_id = i.id) AS n_questoes
                FROM aprovae_importacoes i ORDER BY i.criado_em DESC LIMIT 200");
    foreach ($l as &$i) { $i['criado_em'] = iso($i['criado_em']); $i['n_questoes'] = (int)$i['n_questoes']; }
    unset($i);
    return $l;
}

/* Quais assinaturas já existem (para não importar a mesma questão duas vezes) */
function acao_assinaturas_existentes(array $d): array {
    exigirAdmin();
    $a = array_values(array_unique(array_filter(array_map(fn($x) => mb_substr((string)$x, 0, 255), (array)($d['assinaturas'] ?? [])), 'strlen')));
    if (!$a) return [];
    if (count($a) > 1000) falha(400, 'Lote grande demais.');
    return coluna('SELECT DISTINCT assinatura FROM aprovae_questoes WHERE assinatura IN (' . marcas($a) . ')', $a);
}

/* Imagem enviada pela importação do Word: registra os metadados depois do envio do arquivo */
function acao_questao_imagem_adicionar(array $d): array {
    $u = exigirProfessor();
    $id = exigirUuid($d['questao_id'] ?? null, 'Questão');
    $q = questaoBasica($id);
    if (!$q || !podeEditar($u, $q)) falha(403, 'Você não pode editar esta questão.');
    $caminho = (string)($d['caminho'] ?? '');
    if (strpos($caminho, $id . '/') !== 0 || !valor("SELECT 1 FROM aprovae_arquivos WHERE balde = 'questoes' AND caminho = ?", [$caminho])) falha(422, 'Arquivo inválido.');
    $ordem = intOuNulo($d['ordem'] ?? null);
    if ($ordem === null || $ordem < 1 || $ordem > 500) falha(422, 'Ordem inválida.');
    $alt = str($d['alt'] ?? '', 2000);
    if (mb_strlen($alt) < 3) falha(422, 'Texto alternativo obrigatório.');
    q('INSERT INTO aprovae_questao_imagens (id, questao_id, ordem, caminho, alt, legenda) VALUES (?, ?, ?, ?, ?, ?)',
      [uuid(), $id, $ordem, $caminho, $alt, str($d['legenda'] ?? '', 2000)]);
    return ['ok' => true];
}

/* ---------- Arquivos ---------- */
const MIMES_QUESTAO = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp', 'image/svg+xml' => 'svg'];
const MIMES_PAGINA = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];

function acao_enviar_arquivo(array $d): array {
    $u = exigirProfessor();
    $arq = $_FILES['arquivo'] ?? null;
    if (!$arq || !is_array($arq) || ($arq['error'] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($arq['tmp_name'])) {
        falha(400, 'O arquivo não chegou ao servidor. Tente de novo.');
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($arq['tmp_name']) ?: '';
    if ($mime === 'image/svg' || ($mime === 'text/xml' || $mime === 'text/plain') && stripos((string)file_get_contents($arq['tmp_name'], false, null, 0, 2000), '<svg') !== false) $mime = 'image/svg+xml';
    $balde = $_POST['balde'] ?? '';
    if ($balde === 'questoes') {
        $qid = exigirUuid($_POST['questao_id'] ?? null, 'Questão');
        $q = questaoBasica($qid);
        if (!$q || !podeEditar($u, $q)) falha(403, 'Você não pode editar esta questão.');
        if (!isset(MIMES_QUESTAO[$mime])) falha(415, 'Use imagens PNG, JPG, WEBP ou SVG.');
        if ($arq['size'] > 5 * 1024 * 1024) falha(413, 'A imagem passa de 5 MB.');
        $caminho = $qid . '/' . uuid() . '.' . MIMES_QUESTAO[$mime];
    } elseif ($balde === 'importacoes') {
        if (!ehAdmin($u)) falha(403, 'Somente a administração importa questões.');
        $imp = exigirUuid($_POST['importacao_id'] ?? null, 'Importação');
        if (!valor('SELECT 1 FROM aprovae_importacoes WHERE id = ?', [$imp])) falha(404, 'Importação não encontrada.');
        $pag = intOuNulo($_POST['pagina'] ?? null);
        if ($pag === null || $pag < 1 || $pag > 30000) falha(400, 'Página inválida.');
        if (!isset(MIMES_PAGINA[$mime])) falha(415, 'Formato de página inválido.');
        if ($arq['size'] > 10 * 1024 * 1024) falha(413, 'A página passa de 10 MB.');
        $caminho = "$imp/p$pag.png";
    } else {
        falha(400, 'Destino inválido.');
    }
    q('REPLACE INTO aprovae_arquivos (balde, caminho, mime, tamanho, dados) VALUES (?, ?, ?, ?, ?)',
      [$balde, $caminho, $mime, (int)$arq['size'], file_get_contents($arq['tmp_name'])]);
    return ['caminho' => $caminho];
}
