<?php
/*
 * Missão Geometria Molecular — perfil, progresso, turmas, atividades e painel do professor (login obrigatório).
 *
 * Estudante
 *   GET  ?acao=eu                                   → perfil, papel, turmas, atividades da turma, permissão de troca de nível
 *   POST ?acao=nivel            { nivel }
 *   POST ?acao=ranking_publico  { publico }
 *   POST ?acao=tentativa        { tipo:quiz|desafio|grupo, nivel, atividade_id?, total, acertos, pontos, tempo_s, detalhes:[{q,t,a}] }
 *   POST ?acao=evento           { tipo }            → XP de exploração (com teto diário)
 *   GET  ?acao=historico                            → tentativas e desempenho por conteúdo
 *   GET  ?acao=ranking&turma=ID                     → ranking individual (só quem autorizou) e de turmas
 *   POST ?acao=turma_entrar     { codigo }   ·  POST ?acao=turma_sair { turma_id }
 *   GET  ?acao=atividade&id=ID                      → quiz/desafio atribuído à turma do aluno
 *   POST ?acao=professor_solicitar { instituicao, disciplina, mensagem }
 *   GET  ?acao=meus_dados                           → cópia dos próprios dados (LGPD, art. 18)
 *   POST ?acao=conta_atualizar  { nome, idade, escolaridade }   ·   POST ?acao=senha_trocar { atual, nova }
 * Professor (aprovado) / admin
 *   GET  ?acao=painel&turma=ID&dias=N   ·  GET ?acao=relatorio_csv&tipo=tentativas|alunos|questoes&turma=ID&dias=N
 *   GET  ?acao=turmas  ·  POST turma_criar|turma_editar|turma_excluir  ·  GET turma_alunos&id=ID  ·  POST turma_remover_aluno
 *   GET  ?acao=atividades  ·  POST atividade_salvar|atividade_excluir
 * Admin
 *   GET  ?acao=admin_professores  ·  POST ?acao=admin_professor_decidir { usuario_id, status:aprovado|recusado }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_geomol.php';

$u = exigirLogin();
$pdo = gmDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(300000) : [];
$exigePost = function () use ($POST) { if (!$POST) erro(405, 'Use POST.'); };

const GM_TIPOS_TENT = ['quiz', 'desafio', 'grupo'];
const GM_EVENTOS = ['explorar' => 2, 'ra' => 10, 'construir' => 5, 'biblioteca' => 2, 'comparar' => 3, 'missao' => 30, 'animacao' => 3];
const GM_ESCOLARIDADE = ['Ensino Fundamental – anos iniciais', 'Ensino Fundamental – anos finais', 'Ensino Médio', 'Ensino Médio Integrado (técnico)',
                         'Curso Técnico Subsequente', 'Ensino Superior (graduação)', 'Pós-graduação', 'Outro'];
const GM_TOPICOS = ['conceitos', 'pares', 'axe', 'geo_eletronica', 'geo_molecular', 'angulos', 'multiplas', 'polaridade', 'expansao', 'limites', 'modelo3d', 'construcao'];

function turmasDoAluno(PDO $pdo, int $uid): array {
    return array_map(fn($t) => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'nivel' => $t['nivel'], 'troca_nivel' => (bool)(int)$t['troca_nivel'],
                                'professor' => gmNomeCurto($t['prof'])],
        gmQ($pdo, 'SELECT t.id, t.nome, t.nivel, t.troca_nivel, u.nome prof FROM geomol_turma_alunos a JOIN geomol_turmas t ON t.id = a.turma_id
                   JOIN usuarios u ON u.id = t.professor_id WHERE a.usuario_id = ? ORDER BY a.entrou_em DESC', [$uid]));
}
function resumoAtividade(array $a): array {
    $d = json_decode($a['dados'], true) ?: [];
    return ['id' => (int)$a['id'], 'tipo' => $a['tipo'], 'titulo' => $a['titulo'], 'nivel' => $a['nivel'],
            'turma_id' => $a['turma_id'] !== null ? (int)$a['turma_id'] : null,
            'itens' => $a['tipo'] === 'quiz' ? count($d['questoes'] ?? []) + count($d['proprias'] ?? []) : count($d['desafios'] ?? []),
            'atualizado_em' => $a['atualizado_em']];
}
/* Desempenho por conteúdo a partir dos detalhes [{q,t,a}] das tentativas. */
function porTopico(array $linhas): array {
    $t = [];
    foreach ($linhas as $l) foreach (json_decode((string)$l['detalhes'], true) ?: [] as $d) {
        $k = (string)($d['t'] ?? ''); if ($k === '') continue;
        $t[$k] = $t[$k] ?? ['topico' => $k, 'n' => 0, 'acertos' => 0];
        $t[$k]['n']++; $t[$k]['acertos'] += !empty($d['a']) ? 1 : 0;
    }
    foreach ($t as &$x) $x['pct'] = $x['n'] ? (int)round(100 * $x['acertos'] / $x['n']) : 0;
    usort($t, fn($a, $b) => $a['pct'] <=> $b['pct']);
    return array_values($t);
}
function porQuestao(array $linhas): array {
    $q = [];
    foreach ($linhas as $l) foreach (json_decode((string)$l['detalhes'], true) ?: [] as $d) {
        $k = (string)($d['q'] ?? ''); if ($k === '') continue;
        $q[$k] = $q[$k] ?? ['q' => $k, 'topico' => (string)($d['t'] ?? ''), 'enun' => (string)($d['e'] ?? ''), 'n' => 0, 'acertos' => 0];
        $q[$k]['n']++; $q[$k]['acertos'] += !empty($d['a']) ? 1 : 0;
        if ($q[$k]['enun'] === '' && !empty($d['e'])) $q[$k]['enun'] = (string)$d['e'];
    }
    foreach ($q as &$x) $x['pct'] = $x['n'] ? (int)round(100 * $x['acertos'] / $x['n']) : 0;
    usort($q, fn($a, $b) => [$a['pct'], -$a['n']] <=> [$b['pct'], -$b['n']]);
    return array_values($q);
}
function filtroAlunos(?array $ids, string $col = 't.usuario_id'): array {
    if ($ids === null) return ['1=1', []];
    if (!$ids) return ['1=0', []];
    return ["$col IN (" . implode(',', array_fill(0, count($ids), '?')) . ')', $ids];
}

switch ($acao) {

case 'eu': {
    $p = gmPerfil($pdo, $u);
    $papel = gmPapel($pdo, $u);
    $turmas = turmasDoAluno($pdo, $u['id']);
    $ativ = [];
    if ($turmas) {
        $ids = array_column($turmas, 'id');
        $ativ = array_map('resumoAtividade', gmQ($pdo, 'SELECT * FROM geomol_atividades WHERE turma_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY atualizado_em DESC LIMIT 50', $ids));
        $feitas = array_map('intval', array_column(gmQ($pdo, 'SELECT DISTINCT atividade_id FROM geomol_tentativas WHERE usuario_id = ? AND atividade_id IS NOT NULL', [$u['id']]), 'atividade_id'));
        foreach ($ativ as &$a) $a['feita'] = in_array($a['id'], $feitas, true);
    }
    ok(['perfil' => $p + ['nome' => $u['nome'], 'escolaridade' => $u['escolaridade']], 'papel' => $papel['papel'],
        'pedido_professor' => $papel['pedido_professor'], 'troca_nivel' => gmPodeTrocarNivel($pdo, $u), 'turmas' => $turmas, 'atividades' => $ativ]);
}

case 'nivel': {
    $exigePost();
    $nivel = (string)($in['nivel'] ?? '');
    if (!in_array($nivel, GM_NIVEIS, true)) erro(422, 'Nível inválido.');
    gmPerfil($pdo, $u);
    $pode = gmPodeTrocarNivel($pdo, $u);
    if (!$pode['pode'] && $nivel !== gmNivelPadrao($u)) erro(403, $pode['motivo']);
    $pdo->prepare('UPDATE geomol_perfil SET nivel = ? WHERE usuario_id = ?')->execute([$nivel, $u['id']]);
    ok(['nivel' => $nivel]);
}

case 'ranking_publico': {
    $exigePost();
    gmPerfil($pdo, $u);
    $pdo->prepare('UPDATE geomol_perfil SET ranking_publico = ? WHERE usuario_id = ?')->execute([!empty($in['publico']) ? 1 : 0, $u['id']]);
    ok();
}

case 'tentativa': {
    $exigePost();
    $tipo = (string)($in['tipo'] ?? '');
    if (!in_array($tipo, GM_TIPOS_TENT, true)) erro(422, 'Tipo de atividade inválido.');
    $total = max(0, min(100, (int)($in['total'] ?? 0)));
    $acertos = max(0, min($total, (int)($in['acertos'] ?? 0)));
    $pontos = max(0, min(10000, (int)($in['pontos'] ?? 0)));
    $tempo = max(0, min(86400, (int)($in['tempo_s'] ?? 0)));
    if ($total < 1) erro(422, 'Atividade sem itens.');
    $det = [];
    foreach (array_slice(is_array($in['detalhes'] ?? null) ? $in['detalhes'] : [], 0, 100) as $d) {
        if (!is_array($d)) continue;
        $t = (string)($d['t'] ?? '');
        $det[] = ['q' => gmTexto($d['q'] ?? '', 60), 't' => in_array($t, GM_TOPICOS, true) ? $t : '', 'a' => !empty($d['a']) ? 1 : 0, 'e' => gmTexto($d['e'] ?? '', 140)];
    }
    $ativ = null;
    if (!empty($in['atividade_id'])) {
        $ativ = (int)$in['atividade_id'];
        $ok = (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_atividades a JOIN geomol_turma_alunos t ON t.turma_id = a.turma_id WHERE a.id = ? AND t.usuario_id = ?', [$ativ, $u['id']]);
        if (!$ok) $ativ = null;
    }
    if ((int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_tentativas WHERE usuario_id = ? AND criado_em > NOW() - INTERVAL 8 SECOND', [$u['id']]))
        erro(429, 'Você acabou de registrar uma atividade. Aguarde alguns segundos.');
    gmPerfil($pdo, $u);
    // XP calculado no servidor
    if ($tipo === 'quiz') $xp = 10 * $acertos + ($acertos === $total && $total >= 5 ? 20 : 0);
    elseif ($tipo === 'desafio') $xp = (int)round(min($pontos, 100 * $total) / 2);
    else $xp = 5 * $acertos;
    $pdo->beginTransaction();
    $ganho = gmSomarXp($pdo, $u['id'], $xp);
    $pdo->prepare('INSERT INTO geomol_tentativas (usuario_id, tipo, nivel, atividade_id, total, acertos, pontos, tempo_s, xp, detalhes) VALUES (?,?,?,?,?,?,?,?,?,?)')
        ->execute([$u['id'], $tipo, gmNivel($in['nivel'] ?? ''), $ativ, $total, $acertos, $pontos, $tempo, $ganho, json_encode($det, JSON_UNESCAPED_UNICODE)]);
    $pdo->commit();
    ok(['xp_ganho' => $ganho, 'xp' => gmPerfil($pdo, $u)['xp'], 'limite' => $ganho < $xp]);
}

case 'evento': {
    $exigePost();
    $tipo = (string)($in['tipo'] ?? '');
    if (!isset(GM_EVENTOS[$tipo])) erro(422, 'Evento inválido.');
    if (limiteEstourado('gm_ev_' . $u['id'], 120, 10)) ok(['xp_ganho' => 0, 'xp' => gmPerfil($pdo, $u)['xp']]);
    gmPerfil($pdo, $u);
    $pdo->beginTransaction();
    $g = gmSomarXp($pdo, $u['id'], GM_EVENTOS[$tipo], true);
    $pdo->commit();
    ok(['xp_ganho' => $g, 'xp' => gmPerfil($pdo, $u)['xp']]);
}

case 'historico': {
    $linhas = gmQ($pdo, "SELECT t.id, t.tipo, t.nivel, t.total, t.acertos, t.pontos, t.tempo_s, t.xp, t.detalhes, t.sala_id, t.atividade_id,
                                DATE_FORMAT(t.criado_em, '%Y-%m-%d %H:%i') criado_em, s.nome sala_nome, a.titulo atividade
                         FROM geomol_tentativas t LEFT JOIN geomol_salas s ON s.id = t.sala_id LEFT JOIN geomol_atividades a ON a.id = t.atividade_id
                         WHERE t.usuario_id = ? ORDER BY t.id DESC LIMIT 200", [$u['id']]);
    $topicos = porTopico($linhas);
    foreach ($linhas as &$l) { unset($l['detalhes']); foreach (['id', 'total', 'acertos', 'pontos', 'tempo_s', 'xp'] as $k) $l[$k] = (int)$l[$k]; }
    ok(['tentativas' => $linhas, 'topicos' => $topicos]);
}

case 'ranking': {
    $p = gmPerfil($pdo, $u);
    $turma = (int)($_GET['turma'] ?? 0);
    $onde = 'p.ranking_publico = 1'; $par = [];
    if ($turma) {
        if (!(int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$turma, $u['id']]) && !gmEhProfessor($pdo, $u))
            erro(403, 'Você não está nesta turma.');
        $onde .= ' AND p.usuario_id IN (SELECT usuario_id FROM geomol_turma_alunos WHERE turma_id = ?)'; $par[] = $turma;
    }
    $top = gmQ($pdo, "SELECT p.usuario_id, p.xp, u.nome FROM geomol_perfil p JOIN usuarios u ON u.id = p.usuario_id WHERE $onde AND u.admin = 0 ORDER BY p.xp DESC, p.usuario_id LIMIT 50", $par);
    $individual = [];
    foreach ($top as $i => $r) $individual[] = ['pos' => $i + 1, 'nome' => gmNomeCurto($r['nome']), 'xp' => (int)$r['xp'], 'eu' => (int)$r['usuario_id'] === $u['id']];
    $minhaPos = 1 + (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_perfil WHERE xp > ?', [$p['xp']]);
    // equipes = turmas (média de XP dos membros; só turmas com 3+ estudantes)
    $equipes = array_map(fn($r) => ['nome' => $r['nome'], 'membros' => (int)$r['n'], 'media_xp' => (int)round((float)$r['media'])],
        gmQ($pdo, 'SELECT t.nome, COUNT(*) n, AVG(COALESCE(p.xp,0)) media FROM geomol_turmas t JOIN geomol_turma_alunos a ON a.turma_id = t.id
                   LEFT JOIN geomol_perfil p ON p.usuario_id = a.usuario_id GROUP BY t.id HAVING n >= 3 ORDER BY media DESC LIMIT 20'));
    ok(['individual' => $individual, 'eu' => ['xp' => $p['xp'], 'posicao' => $minhaPos, 'publico' => $p['ranking_publico']], 'equipes' => $equipes]);
}

case 'turma_entrar': {
    $exigePost();
    $t = gmQ($pdo, 'SELECT id, nome, professor_id FROM geomol_turmas WHERE codigo = ?', [gmCodigo($in['codigo'] ?? '')]);
    if (!$t) erro(404, 'Turma não encontrada. Confira o código com o(a) professor(a).');
    if ((int)$t[0]['professor_id'] === $u['id']) erro(422, 'Você é o(a) professor(a) desta turma.');
    if (limiteEstourado('gm_turma_' . $u['id'], 20, 60)) erro(429, 'Muitas tentativas. Aguarde um pouco.');
    $pdo->prepare('INSERT IGNORE INTO geomol_turma_alunos (turma_id, usuario_id) VALUES (?, ?)')->execute([$t[0]['id'], $u['id']]);
    ok(['turma' => $t[0]['nome']]);
}

case 'turma_sair': {
    $exigePost();
    $pdo->prepare('DELETE FROM geomol_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([(int)($in['turma_id'] ?? 0), $u['id']]);
    ok();
}

case 'atividade': {
    $id = (int)($_GET['id'] ?? 0);
    $a = gmQ($pdo, 'SELECT * FROM geomol_atividades WHERE id = ?', [$id]);
    if (!$a) erro(404, 'Atividade não encontrada.');
    $a = $a[0];
    $dono = (int)$a['professor_id'] === $u['id'] || $u['admin'];
    $daTurma = $a['turma_id'] && (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$a['turma_id'], $u['id']]);
    if (!$dono && !$daTurma) erro(403, 'Esta atividade é de outra turma.');
    ok(['atividade' => resumoAtividade($a) + ['dados' => json_decode($a['dados'], true)]]);
}

case 'professor_solicitar': {
    $exigePost();
    $inst = gmTexto($in['instituicao'] ?? '', 160); $disc = gmTexto($in['disciplina'] ?? '', 80);
    if (mb_strlen($inst) < 3 || mb_strlen($disc) < 3) erro(422, 'Informe a instituição e a disciplina em que você leciona.');
    $atual = gmPapel($pdo, $u);
    if ($atual['papel'] !== 'estudante') ok(['status' => 'aprovado']);
    $pdo->prepare("INSERT INTO geomol_professores (usuario_id, status, instituicao, disciplina, mensagem) VALUES (?, 'pendente', ?, ?, ?)
                   ON DUPLICATE KEY UPDATE status = IF(status = 'aprovado', status, 'pendente'), instituicao = VALUES(instituicao),
                   disciplina = VALUES(disciplina), mensagem = VALUES(mensagem), criado_em = NOW()")
        ->execute([$u['id'], $inst, $disc, gmTexto($in['mensagem'] ?? '', 400)]);
    ok(['status' => 'pendente']);
}

case 'meus_dados': {
    ok(['conta' => ['nome' => $u['nome'], 'email' => $u['email'], 'idade' => $u['idade'], 'escolaridade' => $u['escolaridade'],
                    'instituicao' => $u['instituicao'], 'estado' => $u['estado'], 'pais' => $u['pais']],
        'perfil' => gmPerfil($pdo, $u), 'turmas' => turmasDoAluno($pdo, $u['id']),
        'tentativas' => gmQ($pdo, 'SELECT tipo, nivel, total, acertos, pontos, tempo_s, xp, detalhes, criado_em FROM geomol_tentativas WHERE usuario_id = ? ORDER BY id', [$u['id']]),
        'salas' => gmQ($pdo, 'SELECT s.nome, s.codigo, p.equipe, p.entrou_em FROM geomol_sala_part p JOIN geomol_salas s ON s.id = p.sala_id WHERE p.usuario_id = ?', [$u['id']])]);
}

/* Gerenciamento do perfil: nome, idade, escolaridade e senha (o e-mail identifica a conta e não muda aqui). */
case 'conta_atualizar': {
    $exigePost();
    $nome = texto($in['nome'] ?? '', 120);
    $idade = (int)($in['idade'] ?? 0);
    $esc = texto($in['escolaridade'] ?? '', 80);
    if (mb_strlen($nome) < 5 || strpos($nome, ' ') === false) erro(422, 'Informe o nome completo (nome e sobrenome).');
    if ($idade < 5 || $idade > 120) erro(422, 'Informe uma idade válida.');
    if (!in_array($esc, GM_ESCOLARIDADE, true)) erro(422, 'Escolha a escolaridade na lista.');
    $pdo->prepare('UPDATE usuarios SET nome = ?, idade = ?, escolaridade = ? WHERE id = ?')->execute([$nome, $idade, $esc, $u['id']]);
    usuarioAtual();   // atualiza a cópia da sessão
    ok();
}

case 'senha_trocar': {
    $exigePost();
    if (limiteEstourado('gm_senha_' . $u['id'], 8, 30)) erro(429, 'Muitas tentativas. Aguarde alguns minutos.');
    $atual = (string)($in['atual'] ?? ''); $nova = (string)($in['nova'] ?? '');
    $hash = (string)gmV($pdo, 'SELECT senha_hash FROM usuarios WHERE id = ?', [$u['id']]);
    if (!password_verify($atual, $hash)) erro(403, 'A senha atual não confere.');
    if (mb_strlen($nova) < 6 || mb_strlen($nova) > 200) erro(422, 'A nova senha precisa ter pelo menos 6 caracteres.');
    $pdo->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?')->execute([password_hash($nova, PASSWORD_DEFAULT), $u['id']]);
    ok();
}

/* ======================= professor ======================= */

case 'turmas': {
    gmExigirProfessor($pdo, $u);
    $l = gmQ($pdo, 'SELECT t.id, t.codigo, t.nome, t.nivel, t.troca_nivel, COUNT(a.usuario_id) alunos FROM geomol_turmas t
                    LEFT JOIN geomol_turma_alunos a ON a.turma_id = t.id WHERE t.professor_id = ? GROUP BY t.id ORDER BY t.id DESC', [$u['id']]);
    foreach ($l as &$t) { $t['id'] = (int)$t['id']; $t['alunos'] = (int)$t['alunos']; $t['troca_nivel'] = (bool)(int)$t['troca_nivel']; }
    ok(['turmas' => $l]);
}

case 'turma_criar':
case 'turma_editar': {
    $exigePost(); gmExigirProfessor($pdo, $u);
    $nome = gmTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 2) erro(422, 'Dê um nome à turma (ex.: 2º ano B – 2026).');
    $nivel = gmNivel($in['nivel'] ?? ''); $troca = !empty($in['troca_nivel']) ? 1 : 0;
    if ($acao === 'turma_criar') {
        if (limiteEstourado('gm_tc_' . $u['id'], 30, 60)) erro(429, 'Muitas turmas criadas em pouco tempo.');
        $cod = gmNovoCodigo($pdo, 'geomol_turmas');
        $pdo->prepare('INSERT INTO geomol_turmas (codigo, professor_id, nome, nivel, troca_nivel) VALUES (?, ?, ?, ?, ?)')->execute([$cod, $u['id'], $nome, $nivel, $troca]);
        ok(['codigo' => $cod, 'id' => (int)$pdo->lastInsertId()]);
    }
    $st = $pdo->prepare('UPDATE geomol_turmas SET nome = ?, nivel = ?, troca_nivel = ? WHERE id = ? AND professor_id = ?');
    $st->execute([$nome, $nivel, $troca, (int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'turma_excluir': {
    $exigePost(); gmExigirProfessor($pdo, $u);
    $pdo->prepare('DELETE FROM geomol_turmas WHERE id = ? AND professor_id = ?')->execute([(int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'turma_alunos': {
    gmExigirProfessor($pdo, $u);
    $id = (int)($_GET['id'] ?? 0);
    gmAlunosDoProfessor($pdo, $u, $id); // confere o dono
    $l = gmQ($pdo, "SELECT u.id, u.nome, u.acess_ajustes, COALESCE(p.xp,0) xp, COALESCE(p.nivel,'') nivel,
                           (SELECT COUNT(*) FROM geomol_tentativas t WHERE t.usuario_id = u.id) tentativas,
                           (SELECT ROUND(100*SUM(t.acertos)/NULLIF(SUM(t.total),0)) FROM geomol_tentativas t WHERE t.usuario_id = u.id) pct,
                           (SELECT DATE_FORMAT(MAX(t.criado_em), '%Y-%m-%d') FROM geomol_tentativas t WHERE t.usuario_id = u.id) ultima
                    FROM geomol_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id LEFT JOIN geomol_perfil p ON p.usuario_id = u.id
                    WHERE a.turma_id = ? ORDER BY u.nome", [$id]);
    foreach ($l as &$a) { $a['id'] = (int)$a['id']; $a['xp'] = (int)$a['xp']; $a['tentativas'] = (int)$a['tentativas'];
                          $a['pct'] = $a['pct'] === null ? null : (int)$a['pct']; $a['ajustes'] = lista((string)$a['acess_ajustes']); unset($a['acess_ajustes']); }
    ok(['alunos' => $l]);
}

case 'turma_remover_aluno': {
    $exigePost(); gmExigirProfessor($pdo, $u);
    $id = (int)($in['id'] ?? 0);
    gmAlunosDoProfessor($pdo, $u, $id);
    $pdo->prepare('DELETE FROM geomol_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([$id, (int)($in['usuario_id'] ?? 0)]);
    ok();
}

case 'atividades': {
    gmExigirProfessor($pdo, $u);
    $l = gmQ($pdo, 'SELECT * FROM geomol_atividades WHERE professor_id = ? ORDER BY atualizado_em DESC', [$u['id']]);
    ok(['atividades' => array_map(fn($a) => resumoAtividade($a) + ['dados' => json_decode($a['dados'], true)], $l)]);
}

case 'atividade_salvar': {
    $exigePost(); gmExigirProfessor($pdo, $u);
    $tipo = ($in['tipo'] ?? '') === 'desafio' ? 'desafio' : 'quiz';
    $titulo = gmTexto($in['titulo'] ?? '', 120);
    if (mb_strlen($titulo) < 3) erro(422, 'Dê um título à atividade.');
    $turma = !empty($in['turma_id']) ? (int)$in['turma_id'] : null;
    if ($turma && (int)gmV($pdo, 'SELECT professor_id FROM geomol_turmas WHERE id = ?', [$turma]) !== $u['id']) erro(403, 'Turma de outro professor.');
    $d = is_array($in['dados'] ?? null) ? $in['dados'] : [];
    $dados = [];
    if ($tipo === 'quiz') {
        $dados['questoes'] = array_values(array_slice(array_map(fn($x) => gmTexto($x, 60), (array)($d['questoes'] ?? [])), 0, 60));
        $dados['proprias'] = [];
        foreach (array_slice((array)($d['proprias'] ?? []), 0, 40) as $i => $q) {
            if (!is_array($q)) continue;
            $ops = array_values(array_filter(array_map(fn($o) => gmTexto($o, 300), (array)($q['opcoes'] ?? [])), 'strlen'));
            $enun = gmTexto($q['enunciado'] ?? '', 800);
            $certa = (int)($q['correta'] ?? -1);
            if ($enun === '' || count($ops) < 2 || count($ops) > 5 || $certa < 0 || $certa >= count($ops)) erro(422, 'Questão própria ' . ($i + 1) . ' incompleta: enunciado, 2 a 5 alternativas e a correta.');
            $top = (string)($q['topico'] ?? 'conceitos');
            $dados['proprias'][] = ['enunciado' => $enun, 'opcoes' => $ops, 'correta' => $certa, 'topico' => in_array($top, GM_TOPICOS, true) ? $top : 'conceitos',
                                    'explicacao' => gmTexto($q['explicacao'] ?? '', 800)];
        }
        if (!$dados['questoes'] && !$dados['proprias']) erro(422, 'Escolha questões do banco ou escreva questões próprias.');
    } else {
        $dados['desafios'] = [];
        foreach (array_slice((array)($d['desafios'] ?? []), 0, 20) as $x) {
            if (!is_array($x)) continue;
            $geo = (string)($x['geometria'] ?? '');
            if (!in_array($geo, array_values(GM_FORMAS), true)) erro(422, 'Escolha a geometria-alvo de cada desafio.');
            $E = isset($x['E']) && $x['E'] !== '' && $x['E'] !== null ? max(0, min(4, (int)$x['E'])) : null;
            $dados['desafios'][] = ['geometria' => $geo, 'E' => $E, 'enunciado' => gmTexto($x['enunciado'] ?? '', 300), 'dica' => gmTexto($x['dica'] ?? '', 300)];
        }
        if (!$dados['desafios']) erro(422, 'Inclua pelo menos um desafio.');
    }
    $json = json_encode($dados, JSON_UNESCAPED_UNICODE);
    $id = (int)($in['id'] ?? 0);
    if ($id) {
        $st = $pdo->prepare('UPDATE geomol_atividades SET tipo = ?, titulo = ?, nivel = ?, turma_id = ?, dados = ? WHERE id = ? AND professor_id = ?');
        $st->execute([$tipo, $titulo, gmNivel($in['nivel'] ?? ''), $turma, $json, $id, $u['id']]);
        ok(['id' => $id]);
    }
    $pdo->prepare('INSERT INTO geomol_atividades (professor_id, tipo, titulo, nivel, turma_id, dados) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$u['id'], $tipo, $titulo, gmNivel($in['nivel'] ?? ''), $turma, $json]);
    ok(['id' => (int)$pdo->lastInsertId()]);
}

case 'atividade_excluir': {
    $exigePost(); gmExigirProfessor($pdo, $u);
    $pdo->prepare('DELETE FROM geomol_atividades WHERE id = ? AND professor_id = ?')->execute([(int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'painel': {
    gmExigirProfessor($pdo, $u);
    $turma = (int)($_GET['turma'] ?? 0) ?: null;
    $dias = max(0, min(3650, (int)($_GET['dias'] ?? 0)));
    $alunos = gmAlunosDoProfessor($pdo, $u, $turma);
    [$fa, $pa] = filtroAlunos($alunos);
    $fd = $dias ? ' AND t.criado_em >= NOW() - INTERVAL ' . $dias . ' DAY' : '';
    // salas: as do professor (admin vê as próprias também aqui; o total geral vai em "geral")
    $minhasSalas = gmQ($pdo, "SELECT s.id, s.codigo, s.nome, s.nivel, s.modulo, s.modo, s.estado, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em,
                                     (SELECT COUNT(*) FROM geomol_sala_part p WHERE p.sala_id = s.id) participantes
                              FROM geomol_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 100", [$u['id']]);
    $idsSalas = array_map('intval', array_column($minhasSalas, 'id'));
    // tentativas individuais dos alunos acompanhados + participações nas salas do professor
    $condSala = $idsSalas ? ' OR t.sala_id IN (' . implode(',', $idsSalas) . ')' : '';
    $linhas = gmQ($pdo, "SELECT t.usuario_id, t.tipo, t.nivel, t.total, t.acertos, t.tempo_s, t.detalhes, t.sala_id, DATE_FORMAT(t.criado_em, '%Y-%m-%d') dia, YEARWEEK(t.criado_em, 3) semana,
                                u.nome, DATE_FORMAT(t.criado_em, '%Y-%m-%d %H:%i') quando
                         FROM geomol_tentativas t JOIN usuarios u ON u.id = t.usuario_id
                         WHERE ((t.tipo <> 'sala' AND $fa)" . ($turma ? '' : $condSala) . ")$fd ORDER BY t.id DESC LIMIT 5000", $pa);
    $estudantes = $alunos === null ? (int)gmV($pdo, 'SELECT COUNT(*) FROM usuarios WHERE admin = 0 AND tipo = \'pessoa\'') : count($alunos);
    $indiv = array_filter($linhas, fn($l) => $l['tipo'] !== 'sala');
    $colet = array_filter($linhas, fn($l) => $l['tipo'] === 'sala');
    $evol = [];
    foreach ($linhas as $l) {
        $k = (string)$l['semana'];
        $evol[$k] = $evol[$k] ?? ['semana' => $k, 'total' => 0, 'acertos' => 0, 'n' => 0];
        $evol[$k]['total'] += (int)$l['total']; $evol[$k]['acertos'] += (int)$l['acertos']; $evol[$k]['n']++;
    }
    ksort($evol);
    $evol = array_values(array_map(fn($e) => $e + ['pct' => $e['total'] ? (int)round(100 * $e['acertos'] / $e['total']) : 0], $evol));
    $historico = array_map(fn($l) => ['quando' => $l['quando'], 'aluno' => $l['nome'], 'tipo' => $l['tipo'], 'total' => (int)$l['total'],
                                      'acertos' => (int)$l['acertos'], 'tempo_s' => (int)$l['tempo_s']], array_slice($linhas, 0, 80));
    $qs = porQuestao($linhas);
    // agregados para os gráficos do painel
    $agrupar = function (string $campo) use ($linhas): array {
        $g = [];
        foreach ($linhas as $l) {
            $k = (string)$l[$campo];
            $g[$k] = $g[$k] ?? [$campo => $k, 'n' => 0, 'total' => 0, 'acertos' => 0];
            $g[$k]['n']++; $g[$k]['total'] += (int)$l['total']; $g[$k]['acertos'] += (int)$l['acertos'];
        }
        ksort($g);
        return array_values(array_map(fn($x) => $x + ['pct' => $x['total'] ? (int)round(100 * $x['acertos'] / $x['total']) : null], $g));
    };
    $faixas = array_fill(0, 10, 0);
    $dispersao = [];
    foreach ($linhas as $l) {
        if (!(int)$l['total']) continue;
        $p = 100 * (int)$l['acertos'] / (int)$l['total'];
        $faixas[min(9, (int)floor($p / 10))]++;
        if (count($dispersao) < 400 && (int)$l['tempo_s'] > 0)
            $dispersao[] = ['s' => round((int)$l['tempo_s'] / (int)$l['total'], 1), 'pct' => (int)round($p), 'nivel' => $l['nivel'], 'tipo' => $l['tipo']];
    }
    $out = [
        'resumo' => ['estudantes' => $estudantes, 'atividades' => count($linhas), 'salas' => count($minhasSalas),
                     'individuais' => count($indiv), 'coletivas' => count($colet),
                     'alunos_ativos' => count(array_unique(array_column($linhas, 'usuario_id'))),
                     'aproveitamento' => array_sum(array_column($linhas, 'total')) ? (int)round(100 * array_sum(array_column($linhas, 'acertos')) / array_sum(array_column($linhas, 'total'))) : null],
        'topicos' => porTopico($linhas),
        'questoes' => array_slice($qs, 0, 60),
        'por_tipo' => $agrupar('tipo'),
        'por_nivel' => $agrupar('nivel'),
        'por_dia' => array_slice($agrupar('dia'), -60),
        'faixas' => $faixas,
        'dispersao' => $dispersao,
        'dificuldades' => array_slice(array_values(array_filter($qs, fn($q) => $q['n'] >= 3 && $q['pct'] < 60)), 0, 8),
        'evolucao' => array_slice($evol, -16),
        'historico' => $historico,
        'salas' => $minhasSalas,
        'turma' => $turma
    ];
    if ($u['admin']) $out['geral'] = ['usuarios' => (int)gmV($pdo, 'SELECT COUNT(*) FROM usuarios WHERE admin = 0 AND tipo = \'pessoa\''),
                                      'perfis' => (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_perfil'),
                                      'professores' => (int)gmV($pdo, "SELECT COUNT(*) FROM geomol_professores WHERE status = 'aprovado'"),
                                      'salas' => (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_salas'),
                                      'tentativas' => (int)gmV($pdo, 'SELECT COUNT(*) FROM geomol_tentativas')];
    ok($out);
}

case 'relatorio_csv': {
    gmExigirProfessor($pdo, $u);
    $turma = (int)($_GET['turma'] ?? 0) ?: null;
    $dias = max(0, min(3650, (int)($_GET['dias'] ?? 0)));
    $tipo = (string)($_GET['tipo'] ?? 'tentativas');
    $alunos = gmAlunosDoProfessor($pdo, $u, $turma);
    [$fa, $pa] = filtroAlunos($alunos);
    $fd = $dias ? ' AND t.criado_em >= NOW() - INTERVAL ' . $dias . ' DAY' : '';
    $salas = array_map('intval', array_column(gmQ($pdo, 'SELECT id FROM geomol_salas WHERE host_id = ?', [$u['id']]), 'id'));
    $condSala = (!$turma && $salas) ? ' OR t.sala_id IN (' . implode(',', $salas) . ')' : '';
    $linhas = gmQ($pdo, "SELECT t.*, u.nome, u.email, s.nome sala FROM geomol_tentativas t JOIN usuarios u ON u.id = t.usuario_id
                         LEFT JOIN geomol_salas s ON s.id = t.sala_id WHERE ((t.tipo <> 'sala' AND $fa)$condSala)$fd ORDER BY t.id", $pa);
    $sep = ';';
    $cel = fn($v) => '"' . str_replace('"', '""', (string)$v) . '"';
    $csv = [];
    if ($tipo === 'alunos') {
        $csv[] = ['Estudante', 'E-mail', 'Atividades', 'Itens', 'Acertos', 'Aproveitamento (%)', 'Tempo total (min)'];
        $ag = [];
        foreach ($linhas as $l) {
            $k = $l['usuario_id'];
            $ag[$k] = $ag[$k] ?? [$l['nome'], $l['email'], 0, 0, 0, 0, 0];
            $ag[$k][2]++; $ag[$k][3] += $l['total']; $ag[$k][4] += $l['acertos']; $ag[$k][6] += $l['tempo_s'];
        }
        foreach ($ag as $a) { $a[5] = $a[3] ? round(100 * $a[4] / $a[3]) : ''; $a[6] = round($a[6] / 60, 1); $csv[] = $a; }
    } elseif ($tipo === 'questoes') {
        $csv[] = ['Questão', 'Conteúdo', 'Enunciado', 'Respostas', 'Acertos', 'Aproveitamento (%)'];
        foreach (porQuestao($linhas) as $q) $csv[] = [$q['q'], $q['topico'], $q['enun'], $q['n'], $q['acertos'], $q['pct']];
    } else {
        $csv[] = ['Data', 'Estudante', 'E-mail', 'Tipo', 'Sala', 'Nível', 'Itens', 'Acertos', 'Aproveitamento (%)', 'Tempo (s)', 'XP'];
        foreach ($linhas as $l) $csv[] = [$l['criado_em'], $l['nome'], $l['email'], $l['tipo'], $l['sala'] ?? '', $l['nivel'], $l['total'], $l['acertos'],
                                          $l['total'] ? round(100 * $l['acertos'] / $l['total']) : '', $l['tempo_s'], $l['xp']];
    }
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="geometria-molecular-' . preg_replace('/[^a-z]/', '', $tipo) . '-' . date('Y-m-d') . '.csv"');
    echo "\xEF\xBB\xBF"; // BOM: o Excel abre com acentos
    foreach ($csv as $linha) echo implode($sep, array_map($cel, $linha)) . "\r\n";
    exit;
}

/* ======================= admin ======================= */

case 'admin_professores': {
    exigirAdmin();
    $l = gmQ($pdo, "SELECT p.usuario_id, p.status, p.instituicao, p.disciplina, p.mensagem, DATE_FORMAT(p.criado_em, '%Y-%m-%d %H:%i') criado_em,
                           u.nome, u.email FROM geomol_professores p JOIN usuarios u ON u.id = p.usuario_id
                    ORDER BY p.status = 'pendente' DESC, p.criado_em DESC LIMIT 300");
    ok(['pedidos' => $l]);
}

case 'admin_professor_decidir': {
    $exigePost();
    $adm = exigirAdmin();
    $status = (string)($in['status'] ?? '');
    if (!in_array($status, ['aprovado', 'recusado'], true)) erro(422, 'Decisão inválida.');
    $st = $pdo->prepare('UPDATE geomol_professores SET status = ?, decidido_em = NOW(), decidido_por = ? WHERE usuario_id = ?');
    $st->execute([$status, $adm['id'], (int)($in['usuario_id'] ?? 0)]);
    ok();
}

default:
    erro(404, 'Ação desconhecida.');
}
