<?php
/*
 * Dominó Inorgânico · perfis, turmas e histórico das partidas online (login obrigatório).
 * Privacidade: o professor vê só os estudantes das SUAS turmas, e só os ajustes de acessibilidade (nunca o tipo de deficiência).
 *
 *   GET  ?acao=eu                                    → papel, pedido de professor, minhas turmas (estudante), resumo
 *   POST ?acao=professor_solicitar { instituicao, mensagem }
 *   GET  ?acao=admin_professores · POST ?acao=admin_professor_decidir { usuario_id, status:aprovado|recusado }  (admin)
 *   GET  ?acao=turmas · POST ?acao=turma_criar { nome } · turma_excluir { id } · turma_remover_aluno { id, usuario_id }  (professor)
 *   GET  ?acao=turma_alunos&id=N                     (professor: estudantes e resumo das partidas online de cada um)
 *   POST ?acao=turma_entrar { codigo } · turma_sair { id }                          (estudante)
 *   GET  ?acao=historico                             (minhas partidas online)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_domino.php';

$u = exigirLogin();
$pdo = dmDb();
$acao = (string)($_GET['acao'] ?? '');
$POST = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$in = $POST ? entradaJson(20000) : [];
$exigePost = function () use ($POST) { if (!$POST) erro(405, 'Use POST.'); };

function dtTurmaDoProf(PDO $pdo, array $u, int $id): array {
    $t = dmQ($pdo, 'SELECT * FROM domino_turmas WHERE id = ?', [$id]);
    if (!$t || ((int)$t[0]['professor_id'] !== $u['id'] && !$u['admin'])) erro(403, 'Turma de outro professor.');
    return $t[0];
}
function dtResumo(PDO $pdo, array $ids): array {
    if (!$ids) return [];
    $ph = implode(',', array_fill(0, count($ids), '?'));
    $out = [];
    foreach (dmQ($pdo, "SELECT usuario_id, COUNT(*) partidas, SUM(venceu) vitorias, SUM(jogadas) certos, SUM(erros) erros, MAX(criado_em) ultima
                        FROM domino_resultados WHERE usuario_id IN ($ph) GROUP BY usuario_id", $ids) as $r)
        $out[(int)$r['usuario_id']] = ['partidas' => (int)$r['partidas'], 'vitorias' => (int)$r['vitorias'], 'certos' => (int)$r['certos'], 'erros' => (int)$r['erros'], 'ultima' => $r['ultima']];
    foreach (dmQ($pdo, "SELECT usuario_id, funcao, COUNT(*) n FROM domino_lances WHERE usuario_id IN ($ph) AND tipo = 'erro' GROUP BY usuario_id, funcao", $ids) as $r)
        $out[(int)$r['usuario_id']]['por_funcao'][$r['funcao']] = (int)$r['n'];
    return $out;
}

switch ($acao) {

case 'eu': {
    $pp = dmPapel($pdo, $u);
    $turmas = dmQ($pdo, 'SELECT t.id, t.nome, t.codigo, u.nome professor FROM domino_turma_alunos a JOIN domino_turmas t ON t.id = a.turma_id
                         JOIN usuarios u ON u.id = t.professor_id WHERE a.usuario_id = ? ORDER BY t.nome', [$u['id']]);
    foreach ($turmas as &$t) { $t['id'] = (int)$t['id']; $t['professor'] = dmNomeCurto($t['professor']); } unset($t);
    ok(['papel' => $pp['papel'], 'pedido' => $pp['pedido'], 'nome' => dmNomeCurto($u['nome']), 'turmas' => $turmas, 'resumo' => dtResumo($pdo, [$u['id']])[$u['id']] ?? null]);
}

case 'professor_solicitar': {
    $exigePost();
    if (dmEhProfessor($pdo, $u)) erro(409, 'Você já tem o perfil de professor.');
    $pdo->prepare("INSERT INTO domino_professores (usuario_id, instituicao, mensagem) VALUES (?,?,?)
                   ON DUPLICATE KEY UPDATE status = IF(status = 'aprovado', status, 'pendente'), instituicao = VALUES(instituicao), mensagem = VALUES(mensagem), criado_em = NOW()")
        ->execute([$u['id'], dmTexto($in['instituicao'] ?? $u['instituicao'], 160), dmTexto($in['mensagem'] ?? '', 400)]);
    ok(['pedido' => 'pendente']);
}

case 'admin_professores': {
    exigirAdmin();
    ok(['pedidos' => dmQ($pdo, "SELECT p.usuario_id, u.nome, p.instituicao, p.mensagem, p.status, DATE_FORMAT(p.criado_em, '%Y-%m-%d') criado_em
                                FROM domino_professores p JOIN usuarios u ON u.id = p.usuario_id ORDER BY p.status = 'pendente' DESC, p.criado_em DESC LIMIT 200")]);
}

case 'admin_professor_decidir': {
    $exigePost();
    $adm = exigirAdmin();
    $status = (string)($in['status'] ?? '');
    if (!in_array($status, ['aprovado', 'recusado'], true)) erro(422, 'Decisão inválida.');
    $st = $pdo->prepare('UPDATE domino_professores SET status = ?, decidido_em = NOW(), decidido_por = ? WHERE usuario_id = ?');
    $st->execute([$status, $adm['id'], (int)($in['usuario_id'] ?? 0)]);
    if (!$st->rowCount()) erro(404, 'Pedido não encontrado.');
    ok();
}

case 'turmas': {
    dmExigirProfessor($pdo, $u);
    $l = dmQ($pdo, "SELECT t.id, t.nome, t.codigo, DATE_FORMAT(t.criado_em, '%Y-%m-%d') criado_em, (SELECT COUNT(*) FROM domino_turma_alunos a WHERE a.turma_id = t.id) alunos
                    FROM domino_turmas t WHERE t.professor_id = ? ORDER BY t.id DESC", [$u['id']]);
    foreach ($l as &$t) { $t['id'] = (int)$t['id']; $t['alunos'] = (int)$t['alunos']; } unset($t);
    ok(['turmas' => $l]);
}

case 'turma_criar': {
    $exigePost();
    dmExigirProfessor($pdo, $u);
    $nome = dmTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 2) erro(422, 'Dê um nome à turma.');
    if ((int)dmV($pdo, 'SELECT COUNT(*) FROM domino_turmas WHERE professor_id = ?', [$u['id']]) >= 60) erro(409, 'Limite de 60 turmas.');
    $cod = dmNovoCodigo($pdo, 'domino_turmas');
    $pdo->prepare('INSERT INTO domino_turmas (codigo, professor_id, nome) VALUES (?,?,?)')->execute([$cod, $u['id'], $nome]);
    ok(['id' => (int)$pdo->lastInsertId(), 'codigo' => $cod]);
}

case 'turma_excluir': {
    $exigePost();
    dmExigirProfessor($pdo, $u);
    $t = dtTurmaDoProf($pdo, $u, (int)($in['id'] ?? 0));
    $pdo->prepare('UPDATE domino_salas SET turma_id = NULL WHERE turma_id = ?')->execute([$t['id']]);
    $pdo->prepare('DELETE FROM domino_turmas WHERE id = ?')->execute([$t['id']]);
    ok();
}

case 'turma_alunos': {
    dmExigirProfessor($pdo, $u);
    $t = dtTurmaDoProf($pdo, $u, (int)($_GET['id'] ?? 0));
    $al = dmQ($pdo, "SELECT a.usuario_id, u.nome, u.acess_ajustes, DATE_FORMAT(a.entrou_em, '%Y-%m-%d') entrou_em FROM domino_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id
                     WHERE a.turma_id = ? ORDER BY u.nome", [$t['id']]);
    $res = dtResumo($pdo, array_map(fn($a) => (int)$a['usuario_id'], $al));
    ok(['turma' => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'codigo' => $t['codigo']],
        'alunos' => array_map(fn($a) => ['id' => (int)$a['usuario_id'], 'nome' => $a['nome'], 'entrou_em' => $a['entrou_em'],
                                         'ajustes' => lista((string)$a['acess_ajustes']), 'resumo' => $res[(int)$a['usuario_id']] ?? null], $al)]);
}

case 'turma_remover_aluno': {
    $exigePost();
    dmExigirProfessor($pdo, $u);
    $t = dtTurmaDoProf($pdo, $u, (int)($in['id'] ?? 0));
    $pdo->prepare('DELETE FROM domino_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([$t['id'], (int)($in['usuario_id'] ?? 0)]);
    ok();
}

case 'turma_entrar': {
    $exigePost();
    $t = dmQ($pdo, 'SELECT id, nome, professor_id FROM domino_turmas WHERE codigo = ?', [dmCodigo($in['codigo'] ?? '')]);
    if (!$t) erro(404, 'Turma não encontrada. Confira o código com o professor.');
    if ((int)$t[0]['professor_id'] === $u['id']) erro(422, 'Você é o professor desta turma.');
    if (limiteEstourado('dm_turma_' . $u['id'], 30, 60)) erro(429, 'Muitas tentativas. Espere um pouco.');
    $pdo->prepare('INSERT IGNORE INTO domino_turma_alunos (turma_id, usuario_id) VALUES (?,?)')->execute([(int)$t[0]['id'], $u['id']]);
    ok(['turma' => ['id' => (int)$t[0]['id'], 'nome' => $t[0]['nome']]]);
}

case 'turma_sair': {
    $exigePost();
    $pdo->prepare('DELETE FROM domino_turma_alunos WHERE turma_id = ? AND usuario_id = ?')->execute([(int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'historico': {
    ok(['partidas' => dmQ($pdo, "SELECT r.jogadores, r.venceu, r.completa, r.rodadas_vencidas, r.pontos_quimicos, r.jogadas, r.erros, DATE_FORMAT(r.criado_em, '%d/%m/%Y') data,
                                        s.nome sala, s.tipo FROM domino_resultados r LEFT JOIN domino_salas s ON s.id = r.sala_id
                                 WHERE r.usuario_id = ? ORDER BY r.id DESC LIMIT 50", [$u['id']])]);
}

default:
    erro(404, 'Ação desconhecida.');
}
