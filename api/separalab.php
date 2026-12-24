<?php
/*
 * SeparaLab 360° — turmas e tarefas (login obrigatório).
 *   GET  ?acao=eu                         → papel, turmas em que estou (com tarefas), turmas que conduzo; admin: pedidos pendentes
 *   POST ?acao=turma_entrar { codigo } · turma_sair { id }
 *   POST ?acao=professor_solicitar { instituicao, mensagem }
 *   Professor: POST turma_criar { nome, nivel } · turma_editar { id, nome, nivel } · turma_excluir { id }
 *              GET  turma&id=                → estudantes com o resumo do progresso, tarefas e aulas da turma
 *              POST aluno_incluir { id, emails } · aluno_remover { id, usuario_id } · aluno_tempo { id, usuario_id, fator }
 *              POST tarefa_criar { id, tipo, ref, titulo, recado, prazo } · tarefa_excluir { id, tarefa_id }
 *              POST turma_pesos { id, pesos: { fase?: {...}, exp?: {...} } | null }  (null volta ao padrão)
 *   Admin:     POST professor_decidir { usuario_id, status: aprovado|recusado }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_separalab.php';

$u = exigirLogin();
$pdo = slDb();
$acao = (string)($_GET['acao'] ?? '');
$LER = ['eu', 'turma'];
if (!in_array($acao, $LER, true)) exigirMetodo('POST');
$in = in_array($acao, $LER, true) ? [] : entradaJson(20000);

function slTarefas(PDO $pdo, int $turma): array {
    $l = slQ($pdo, "SELECT id, tipo, ref, titulo, recado, DATE_FORMAT(prazo, '%Y-%m-%d') prazo, DATE_FORMAT(criado_em, '%Y-%m-%d') criado_em FROM separalab_tarefas WHERE turma_id = ? ORDER BY id DESC LIMIT 100", [$turma]);
    foreach ($l as &$t) $t['id'] = (int)$t['id'];
    return $l;
}

switch ($acao) {

case 'eu': {
    $p = slPapel($pdo, $u);
    $minhas = slQ($pdo, 'SELECT t.id, t.nome, t.nivel, p.nome professor FROM separalab_turma_alunos a JOIN separalab_turmas t ON t.id = a.turma_id JOIN usuarios p ON p.id = t.professor_id WHERE a.usuario_id = ? ORDER BY a.entrou_em DESC LIMIT 30', [$u['id']]);
    foreach ($minhas as &$t) { $t['id'] = (int)$t['id']; $t['tarefas'] = slTarefas($pdo, $t['id']); $t['pesos'] = slPesosTurma($pdo, $t['id']); }
    unset($t);
    $out = ['papel' => $p['papel'], 'pedido' => $p['pedido'], 'minhas' => $minhas, 'conduzo' => [], 'pedidos' => []];
    if ($p['papel'] !== 'estudante') {
        $out['conduzo'] = slQ($pdo, 'SELECT t.id, t.codigo, t.nome, t.nivel, COUNT(a.usuario_id) alunos FROM separalab_turmas t LEFT JOIN separalab_turma_alunos a ON a.turma_id = t.id
                                     WHERE t.professor_id = ? GROUP BY t.id, t.codigo, t.nome, t.nivel ORDER BY t.id DESC', [$u['id']]);
        foreach ($out['conduzo'] as &$t) { $t['id'] = (int)$t['id']; $t['alunos'] = (int)$t['alunos']; }
        unset($t);
    }
    if ($u['admin']) {
        $out['pedidos'] = slQ($pdo, "SELECT p.usuario_id, p.status, p.instituicao, p.mensagem, DATE_FORMAT(p.criado_em, '%Y-%m-%d') criado_em, u.nome, u.email
                                     FROM separalab_professores p JOIN usuarios u ON u.id = p.usuario_id ORDER BY p.criado_em DESC LIMIT 200");
        foreach ($out['pedidos'] as &$t) $t['usuario_id'] = (int)$t['usuario_id'];
        unset($t);
    }
    ok($out);
}

case 'turma_entrar': {
    if (limiteEstourado('sl_te_' . $u['id'], 20, 60)) erro(429, 'Muitas tentativas. Aguarde um pouco.');
    $t = slQ($pdo, 'SELECT id, nome, professor_id FROM separalab_turmas WHERE codigo = ?', [slCodigo($in['codigo'] ?? '')]);
    if (!$t) erro(404, 'Turma não encontrada. Confira o código com quem dá a aula.');
    if ((int)$t[0]['professor_id'] === $u['id']) erro(422, 'Esta turma é sua: você já a conduz.');
    slX($pdo, 'INSERT IGNORE INTO separalab_turma_alunos (turma_id, usuario_id) VALUES (?, ?)', [(int)$t[0]['id'], $u['id']]);
    ok(['turma' => $t[0]['nome']]);
}

case 'turma_sair':
    slX($pdo, 'DELETE FROM separalab_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [(int)($in['id'] ?? 0), $u['id']]);
    ok();

case 'professor_solicitar': {
    $inst = slTexto($in['instituicao'] ?? '', 160);
    if (mb_strlen($inst) < 3) erro(422, 'Informe a escola ou instituição em que você dá aula.');
    $p = slPapel($pdo, $u);
    if ($p['papel'] !== 'estudante') ok(['status' => 'aprovado']);
    slX($pdo, "INSERT INTO separalab_professores (usuario_id, status, instituicao, mensagem) VALUES (?, 'pendente', ?, ?)
               ON DUPLICATE KEY UPDATE status = 'pendente', instituicao = VALUES(instituicao), mensagem = VALUES(mensagem), criado_em = NOW()",
        [$u['id'], $inst, slTexto($in['mensagem'] ?? '', 400)]);
    ok(['status' => 'pendente']);
}

/* ======================= professor ======================= */

case 'turma_criar':
case 'turma_editar': {
    slExigirProfessor($pdo, $u);
    $nome = slTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 2) erro(422, 'Dê um nome à turma. Exemplo: 3º ano B, 2026.');
    $trilha = in_array($in['nivel'] ?? '', SL_NIVEIS, true) ? $in['nivel'] : 'medio';
    if ($acao === 'turma_editar') {
        $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
        slX($pdo, 'UPDATE separalab_turmas SET nome = ?, nivel = ? WHERE id = ?', [$nome, $trilha, $t['id']]);
        ok();
    }
    if (limiteEstourado('sl_tc_' . $u['id'], 30, 60)) erro(429, 'Muitas turmas criadas em pouco tempo.');
    $cod = slNovoCodigo($pdo, 'separalab_turmas');
    slX($pdo, 'INSERT INTO separalab_turmas (codigo, professor_id, nome, nivel) VALUES (?, ?, ?, ?)', [$cod, $u['id'], $nome, $trilha]);
    ok(['id' => (int)$pdo->lastInsertId(), 'codigo' => $cod]);
}

case 'turma_pesos': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
    $w = slPesosLimpos($in['pesos'] ?? null);
    if ($w === null) slX($pdo, 'DELETE FROM separalab_turma_pesos WHERE turma_id = ?', [$t['id']]);
    else slX($pdo, 'INSERT INTO separalab_turma_pesos (turma_id, pesos) VALUES (?, ?) ON DUPLICATE KEY UPDATE pesos = VALUES(pesos)', [$t['id'], json_encode($w)]);
    ok(['pesos' => $w]);
}

case 'turma_excluir': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
    slX($pdo, 'DELETE FROM separalab_turmas WHERE id = ?', [$t['id']]);
    ok();
}

case 'turma': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($_GET['id'] ?? 0));
    $st = $pdo->prepare("SELECT u.id, u.nome, u.acess_ajustes, a.fator, g.dados, DATE_FORMAT(g.atualizado_em, '%Y-%m-%d') ultima
                         FROM separalab_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id LEFT JOIN progresso g ON g.usuario_id = u.id AND g.jogo = ?
                         WHERE a.turma_id = ? ORDER BY u.nome LIMIT 300");
    $st->execute(['separalab', $t['id']]);
    $al = [];
    while ($r = $st->fetch()) $al[] = ['id' => (int)$r['id'], 'nome' => $r['nome'], 'ajustes' => lista((string)$r['acess_ajustes']), 'fator' => (float)$r['fator'],
                                       'ultima' => $r['ultima'], 'prog' => slResumo($r['dados'])];
    $salas = slQ($pdo, "SELECT s.codigo, s.nome, s.estado, s.pos atividades, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em, COUNT(p.usuario_id) participantes
                        FROM separalab_salas s LEFT JOIN separalab_sala_part p ON p.sala_id = s.id WHERE s.turma_id = ? AND s.host_id = ?
                        GROUP BY s.id, s.codigo, s.nome, s.estado, s.pos, s.criada_em ORDER BY s.id DESC LIMIT 50", [$t['id'], $u['id']]);
    ok(['turma' => ['id' => $t['id'], 'codigo' => $t['codigo'], 'nome' => $t['nome'], 'nivel' => $t['nivel']], 'alunos' => $al, 'tarefas' => slTarefas($pdo, $t['id']), 'salas' => $salas, 'pesos' => slPesosTurma($pdo, $t['id'])]);
}

/* O estudante cria a própria conta (com o consentimento) e o professor o inclui pelo e-mail. */
case 'aluno_incluir': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
    if (limiteEstourado('sl_ai_' . $u['id'], 30, 60)) erro(429, 'Muitas inclusões em pouco tempo. Aguarde um pouco.');
    $emails = array_slice(array_values(array_unique(array_filter(array_map(fn($e) => mb_strtolower(trim($e)), preg_split('/[\s,;]+/', is_string($in['emails'] ?? null) ? $in['emails'] : '') ?: []), 'strlen'))), 0, 60);
    if (!$emails) erro(422, 'Informe pelo menos um e-mail.');
    $sim = 0; $sem = [];
    foreach ($emails as $e) {
        $uid = (int)slV($pdo, 'SELECT id FROM usuarios WHERE email = ?', [mb_substr($e, 0, 160)]);
        if (!$uid || $uid === $u['id']) { $sem[] = mb_substr($e, 0, 160); continue; }
        slX($pdo, 'INSERT IGNORE INTO separalab_turma_alunos (turma_id, usuario_id) VALUES (?, ?)', [$t['id'], $uid]); $sim++;
    }
    ok(['incluidos' => $sim, 'sem_conta' => $sem]);
}

case 'aluno_remover': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
    slX($pdo, 'DELETE FROM separalab_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$t['id'], (int)($in['usuario_id'] ?? 0)]);
    ok();
}

case 'aluno_tempo': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
    $f = (float)($in['fator'] ?? 1);
    if (!in_array($f, SL_FATORES, true)) erro(422, 'Escolha um dos tempos da lista.');
    slX($pdo, 'UPDATE separalab_turma_alunos SET fator = ? WHERE turma_id = ? AND usuario_id = ?', [$f, $t['id'], (int)($in['usuario_id'] ?? 0)]);
    ok();
}

case 'tarefa_criar': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
    $tipo = (string)($in['tipo'] ?? '');
    if (!in_array($tipo, SL_TAREFAS, true)) erro(422, 'Tipo de tarefa desconhecido.');
    $ref = $tipo === 'link' ? slHttps($in['ref'] ?? '') : (preg_match('~^[a-z0-9-]{1,40}(/[a-z0-9-]{1,60})?$~', (string)($in['ref'] ?? '')) ? (string)$in['ref'] : '');
    $tit = slTexto($in['titulo'] ?? '', 120);
    if ($ref === '' || $tit === '') erro(422, 'Escolha o que a turma vai fazer e dê um título.');
    $prazo = (string)($in['prazo'] ?? '');
    if ($prazo !== '' && (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $prazo, $d) || !checkdate((int)$d[2], (int)$d[3], (int)$d[1]))) erro(422, 'Prazo inválido.');
    if ((int)slV($pdo, 'SELECT COUNT(*) FROM separalab_tarefas WHERE turma_id = ?', [$t['id']]) >= 100) erro(409, 'A turma já tem 100 tarefas. Apague as antigas.');
    slX($pdo, 'INSERT INTO separalab_tarefas (turma_id, tipo, ref, titulo, recado, prazo) VALUES (?, ?, ?, ?, ?, ?)', [$t['id'], $tipo, $ref, $tit, slTexto($in['recado'] ?? '', 400), $prazo === '' ? null : $prazo]);
    ok();
}

case 'tarefa_excluir': {
    slExigirProfessor($pdo, $u);
    $t = slTurmaMinha($pdo, $u, (int)($in['id'] ?? 0));
    slX($pdo, 'DELETE FROM separalab_tarefas WHERE id = ? AND turma_id = ?', [(int)($in['tarefa_id'] ?? 0), $t['id']]);
    ok();
}

/* ======================= admin ======================= */

case 'professor_decidir': {
    $adm = exigirAdmin();
    $s = (string)($in['status'] ?? '');
    if (!in_array($s, ['aprovado', 'recusado'], true)) erro(422, 'Decisão inválida.');
    slX($pdo, 'UPDATE separalab_professores SET status = ?, decidido_em = NOW(), decidido_por = ? WHERE usuario_id = ?', [$s, $adm['id'], (int)($in['usuario_id'] ?? 0)]);
    ok();
}

default:
    erro(404, 'Ação desconhecida.');
}
