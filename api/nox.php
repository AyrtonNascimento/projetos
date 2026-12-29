<?php
/*
 * Roletas do NOX — turmas (login obrigatório).
 *   GET  ?acao=eu                          → papel, turmas em que estou, turmas que conduzo; admin: pedidos de professor
 *   POST ?acao=turma_entrar { codigo } · turma_sair { id } · professor_solicitar { instituicao }
 *   Professor: POST turma_criar { nome } · turma_editar { id, nome } · turma_excluir { id } · aluno_remover { id, usuario_id }
 *              GET  turma&id=              → estudantes com o resumo do progresso e as salas da turma
 *   Admin:     POST professor_decidir { usuario_id, status: aprovado|recusado }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_nox.php';

$u = exigirLogin();
$acao = (string)($_GET['acao'] ?? '');
$ler = in_array($acao, ['eu', 'turma'], true);
if (!$ler) exigirMetodo('POST');
$in = $ler ? [] : entradaJson(5000);
$pdo = nxDb();

switch ($acao) {

case 'eu': {
    $p = nxPapel($pdo, $u);
    $int = function (array $l, array $ks): array { foreach ($l as &$t) foreach ($ks as $k) $t[$k] = (int)$t[$k]; return $l; };
    ok(['papel' => $p['papel'], 'pedido' => $p['pedido'],
        'minhas' => $int(nxQ($pdo, 'SELECT t.id, t.nome, p.nome professor FROM nox_turma_alunos a JOIN nox_turmas t ON t.id = a.turma_id JOIN usuarios p ON p.id = t.professor_id
                                    WHERE a.usuario_id = ? ORDER BY a.entrou_em DESC LIMIT 30', [$u['id']]), ['id']),
        'conduzo' => $p['papel'] === 'estudante' ? [] : $int(nxQ($pdo, 'SELECT t.id, t.codigo, t.nome, COUNT(a.usuario_id) alunos FROM nox_turmas t LEFT JOIN nox_turma_alunos a ON a.turma_id = t.id
                                    WHERE t.professor_id = ? GROUP BY t.id, t.codigo, t.nome ORDER BY t.id DESC', [$u['id']]), ['id', 'alunos']),
        'pedidos' => !$u['admin'] ? [] : $int(nxQ($pdo, "SELECT p.usuario_id, p.status, p.instituicao, DATE_FORMAT(p.criado_em, '%d/%m/%Y') criado_em, u.nome, u.email
                                    FROM nox_professores p JOIN usuarios u ON u.id = p.usuario_id ORDER BY p.status = 'pendente' DESC, p.criado_em DESC LIMIT 200"), ['usuario_id'])]);
}

case 'turma_entrar': {
    if (limiteEstourado('nx_te_' . $u['id'], 20, 60)) erro(429, 'Muitas tentativas. Aguarde um pouco.');
    $t = nxQ($pdo, 'SELECT id, nome, professor_id FROM nox_turmas WHERE codigo = ?', [nxCodigo($in['codigo'] ?? '')]);
    if (!$t) erro(404, 'Turma não encontrada. Confira o código com quem dá a aula.');
    if ((int)$t[0]['professor_id'] === $u['id']) erro(422, 'Esta turma é sua: você já a conduz.');
    nxX($pdo, 'INSERT IGNORE INTO nox_turma_alunos (turma_id, usuario_id) VALUES (?, ?)', [(int)$t[0]['id'], $u['id']]);
    ok(['turma' => $t[0]['nome']]);
}

case 'turma_sair':
    nxX($pdo, 'DELETE FROM nox_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [nxInt($in['id'] ?? 0), $u['id']]);
    ok();

case 'professor_solicitar': {
    $inst = nxTexto($in['instituicao'] ?? '', 160);
    if (mb_strlen($inst) < 3) erro(422, 'Informe a escola ou instituição em que você dá aula.');
    if (nxPapel($pdo, $u)['papel'] !== 'estudante') ok(['status' => 'aprovado']);
    if (limiteEstourado('nx_ps_' . $u['id'], 5, 60)) erro(429, 'Muitos pedidos em pouco tempo. Aguarde um pouco.');
    nxX($pdo, "INSERT INTO nox_professores (usuario_id, status, instituicao) VALUES (?, 'pendente', ?)
               ON DUPLICATE KEY UPDATE status = 'pendente', instituicao = VALUES(instituicao), criado_em = NOW()", [$u['id'], $inst]);
    ok(['status' => 'pendente']);
}

case 'professor_decidir': {
    if (!$u['admin']) erro(403, 'Acesso restrito ao administrador.');
    $st = $in['status'] ?? '';
    if (!in_array($st, ['aprovado', 'recusado'], true)) erro(422, 'Escolha aprovar ou recusar.');
    if (!nxX($pdo, 'UPDATE nox_professores SET status = ?, decidido_em = NOW(), decidido_por = ? WHERE usuario_id = ?', [$st, $u['id'], nxInt($in['usuario_id'] ?? 0)])) erro(404, 'Pedido não encontrado.');
    ok();
}

/* ======================= professor ======================= */

case 'turma_criar':
case 'turma_editar': {
    nxExigirProfessor($pdo, $u);
    $nome = nxTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 2) erro(422, 'Dê um nome à turma. Exemplo: 2º ano B.');
    if ($acao === 'turma_editar') {
        nxX($pdo, 'UPDATE nox_turmas SET nome = ? WHERE id = ?', [$nome, nxTurmaMinha($pdo, $u, nxInt($in['id'] ?? 0))['id']]);
        ok();
    }
    if (limiteEstourado('nx_tc_' . $u['id'], 30, 60)) erro(429, 'Muitas turmas criadas em pouco tempo.');
    $cod = nxNovoCodigo($pdo, 'nox_turmas');
    nxX($pdo, 'INSERT INTO nox_turmas (codigo, professor_id, nome) VALUES (?, ?, ?)', [$cod, $u['id'], $nome]);
    ok(['id' => (int)$pdo->lastInsertId(), 'codigo' => $cod]);
}

case 'turma_excluir':
    nxExigirProfessor($pdo, $u);
    nxX($pdo, 'DELETE FROM nox_turmas WHERE id = ?', [nxTurmaMinha($pdo, $u, nxInt($in['id'] ?? 0))['id']]);
    ok();

case 'aluno_remover':
    nxExigirProfessor($pdo, $u);
    nxX($pdo, 'DELETE FROM nox_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [nxTurmaMinha($pdo, $u, nxInt($in['id'] ?? 0))['id'], nxInt($in['usuario_id'] ?? 0)]);
    ok();

case 'turma': {
    nxExigirProfessor($pdo, $u);
    $t = nxTurmaMinha($pdo, $u, nxInt($_GET['id'] ?? 0));
    $al = [];
    foreach (nxQ($pdo, "SELECT u.id, u.nome, g.dados, DATE_FORMAT(g.atualizado_em, '%d/%m/%Y') ultima FROM nox_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id
                        LEFT JOIN progresso g ON g.usuario_id = u.id AND g.jogo = 'roletas_nox' WHERE a.turma_id = ? ORDER BY u.nome LIMIT 300", [$t['id']]) as $r)
        $al[] = ['id' => (int)$r['id'], 'nome' => $r['nome'], 'ultima' => $r['ultima']] + nxResumo($r['dados']);
    ok(['turma' => $t, 'alunos' => $al,
        'salas' => nxQ($pdo, "SELECT codigo, nome, estado, DATE_FORMAT(criada_em, '%d/%m/%Y') criada_em FROM nox_salas WHERE turma_id = ? AND host_id = ? ORDER BY id DESC LIMIT 50", [$t['id'], $u['id']])]);
}

default:
    erro(404, 'Ação desconhecida.');
}
