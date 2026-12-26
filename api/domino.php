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
 *   Versão 4.0:
 *   POST ?acao=turma_cfg { id, ranking, xp{} } (professor) · turma_nome { id, mostrar } (estudante: nome no ranking)
 *   GET  ?acao=modelos · POST modelo_salvar { id?, nome, objetivo, turma_id?, cfg } · modelo_excluir { id }   (modo personalizado)
 *   GET  ?acao=painel&turma=N&aluno=&de=&ate=&modo=online|sala   (painel pedagógico do professor)
 *   GET  ?acao=meu_painel                           (estudante: evolução, troféus, certificados, ranking e metas da turma)
 *   GET  ?acao=certificado&codigo=SALA · ?acao=certificado_verificar&c=CODIGO (público, sem login)
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_domino.php';

// verificação pública de um certificado (sem login): mostra o primeiro nome, a atividade e a data
if (($_GET['acao'] ?? '') === 'certificado_verificar') {
    if (limiteEstourado('dm_cert_' . ($_SERVER['REMOTE_ADDR'] ?? ''), 40, 60)) erro(429, 'Muitas consultas. Espere um pouco.');
    $pdo = dmDb();
    $c = strtoupper(preg_replace('/[^A-Za-z0-9-]/', '', (string)($_GET['c'] ?? '')) ?? '');
    $s = strlen($c) === 17 ? dmQ($pdo, 'SELECT id, codigo, nome, tipo FROM domino_salas WHERE codigo = ?', [substr($c, 0, 6)])[0] ?? null : null;
    if ($s) foreach (dmQ($pdo, "SELECT r.usuario_id, u.nome, DATE_FORMAT(MAX(r.criado_em), '%d/%m/%Y') data FROM domino_resultados r JOIN usuarios u ON u.id = r.usuario_id
                               WHERE r.sala_id = ? GROUP BY r.usuario_id, u.nome", [(int)$s['id']]) as $p)
        if (hash_equals(dmCodigoCert((int)$s['id'], $s['codigo'], (int)$p['usuario_id']), $c))
            ok(['valido' => true, 'nome' => dmNomeCurto($p['nome']), 'atividade' => $s['nome'], 'tipo' => $s['tipo'], 'data' => $p['data']]);
    ok(['valido' => false]);
}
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
    $turmas = dmQ($pdo, 'SELECT t.id, t.nome, t.codigo, t.cfg, a.mostrar_nome, a.entrou_em, u.nome professor FROM domino_turma_alunos a JOIN domino_turmas t ON t.id = a.turma_id
                         JOIN usuarios u ON u.id = t.professor_id WHERE a.usuario_id = ? ORDER BY t.nome', [$u['id']]);
    $xp = null; $xpTurma = null; $quando = '';
    foreach ($turmas as &$t) {
        $cfg = json_decode((string)$t['cfg'], true) ?: [];
        if (!empty($cfg['xp']) && $t['entrou_em'] > $quando) { $xp = $cfg['xp']; $xpTurma = $t['nome']; $quando = $t['entrou_em']; }   // vale a turma mais recente
        $t = ['id' => (int)$t['id'], 'nome' => $t['nome'], 'codigo' => $t['codigo'], 'professor' => dmNomeCurto($t['professor']), 'ranking' => !empty($cfg['ranking']), 'mostrar_nome' => (bool)(int)$t['mostrar_nome']];
    } unset($t);
    ok(['papel' => $pp['papel'], 'pedido' => $pp['pedido'], 'nome' => dmNomeCurto($u['nome']), 'turmas' => $turmas, 'resumo' => dtResumo($pdo, [$u['id']])[$u['id']] ?? null,
        'xp' => $xp ? (object)$xp : null, 'xp_turma' => $xpTurma]);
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
    $l = dmQ($pdo, "SELECT t.id, t.nome, t.codigo, t.cfg, DATE_FORMAT(t.criado_em, '%Y-%m-%d') criado_em, (SELECT COUNT(*) FROM domino_turma_alunos a WHERE a.turma_id = t.id) alunos
                    FROM domino_turmas t WHERE t.professor_id = ? ORDER BY t.id DESC", [$u['id']]);
    foreach ($l as &$t) { $t['id'] = (int)$t['id']; $t['alunos'] = (int)$t['alunos']; $t['cfg'] = json_decode((string)($t['cfg'] ?? ''), true) ?: ['ranking' => false, 'xp' => (object)[]]; } unset($t);
    ok(['turmas' => $l, 'xp_chaves' => DM_XP_CHAVES]);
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

case 'turma_cfg': {   // personalização da turma: ranking opcional e valores de XP
    $exigePost();
    dmExigirProfessor($pdo, $u);
    $t = dtTurmaDoProf($pdo, $u, (int)($in['id'] ?? 0));
    $xp = [];
    foreach (DM_XP_CHAVES as $k) if (isset($in['xp'][$k]) && $in['xp'][$k] !== '') $xp[$k] = max(0, min(200, (int)$in['xp'][$k]));
    $cfg = ['ranking' => !empty($in['ranking']), 'xp' => $xp];
    $pdo->prepare('UPDATE domino_turmas SET cfg = ? WHERE id = ?')->execute([json_encode($cfg), $t['id']]);
    ok(['cfg' => $cfg]);
}

case 'turma_nome': {   // o estudante escolhe se o nome aparece no ranking da turma
    $exigePost();
    $pdo->prepare('UPDATE domino_turma_alunos SET mostrar_nome = ? WHERE turma_id = ? AND usuario_id = ?')->execute([!empty($in['mostrar']) ? 1 : 0, (int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'modelos': {
    $prof = dmEhProfessor($pdo, $u);
    $l = $prof
        ? dmQ($pdo, 'SELECT m.id, m.nome, m.objetivo, m.turma_id, t.nome turma, m.cfg FROM domino_modelos m LEFT JOIN domino_turmas t ON t.id = m.turma_id WHERE m.professor_id = ? ORDER BY m.id DESC', [$u['id']])
        : dmQ($pdo, 'SELECT m.id, m.nome, m.objetivo, m.turma_id, t.nome turma, m.cfg FROM domino_modelos m JOIN domino_turmas t ON t.id = m.turma_id
                     JOIN domino_turma_alunos a ON a.turma_id = m.turma_id WHERE a.usuario_id = ? ORDER BY m.id DESC', [$u['id']]);
    foreach ($l as &$m) { $m['id'] = (int)$m['id']; $m['turma_id'] = $m['turma_id'] ? (int)$m['turma_id'] : null; $m['cfg'] = json_decode($m['cfg'], true) ?: []; } unset($m);
    ok(['modelos' => $l, 'meus' => $prof]);
}

case 'modelo_salvar': {
    $exigePost();
    dmExigirProfessor($pdo, $u);
    $nome = dmTexto($in['nome'] ?? '', 80);
    if (mb_strlen($nome) < 3) erro(422, 'Dê um nome ao modelo.');
    $turma = !empty($in['turma_id']) ? (int)dtTurmaDoProf($pdo, $u, (int)$in['turma_id'])['id'] : null;
    $cfg = dmModeloCfg(is_array($in['cfg'] ?? null) ? $in['cfg'] : []);
    $obj = dmTexto($in['objetivo'] ?? '', 400);
    $id = (int)($in['id'] ?? 0);
    if ($id) {
        $st = $pdo->prepare('UPDATE domino_modelos SET nome = ?, objetivo = ?, turma_id = ?, cfg = ? WHERE id = ? AND professor_id = ?');
        $st->execute([$nome, $obj, $turma, json_encode($cfg), $id, $u['id']]);
        if (!(int)dmV($pdo, 'SELECT COUNT(*) FROM domino_modelos WHERE id = ? AND professor_id = ?', [$id, $u['id']])) erro(404, 'Modelo não encontrado.');
    } else {
        if ((int)dmV($pdo, 'SELECT COUNT(*) FROM domino_modelos WHERE professor_id = ?', [$u['id']]) >= 100) erro(409, 'Limite de 100 modelos.');
        $pdo->prepare('INSERT INTO domino_modelos (professor_id, turma_id, nome, objetivo, cfg) VALUES (?,?,?,?,?)')->execute([$u['id'], $turma, $nome, $obj, json_encode($cfg)]);
        $id = (int)$pdo->lastInsertId();
    }
    ok(['id' => $id, 'cfg' => $cfg]);
}

case 'modelo_excluir': {
    $exigePost();
    $pdo->prepare('DELETE FROM domino_modelos WHERE id = ? AND professor_id = ?')->execute([(int)($in['id'] ?? 0), $u['id']]);
    ok();
}

case 'relatorio_produto': {   // relatório científico do produto: só números agregados (sem nomes nem ids), só para o administrador
    exigirAdmin();
    $f = ['de' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['de'] ?? '')) ? $_GET['de'] : '', 'ate' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['ate'] ?? '')) ? $_GET['ate'] : '', 'modo' => ''];
    $ids = array_map('intval', array_column(dmQ($pdo, 'SELECT DISTINCT usuario_id FROM domino_lances WHERE usuario_id IS NOT NULL UNION SELECT DISTINCT usuario_id FROM domino_resultados'), 'usuario_id'));
    $agr = dmAgregar($pdo, $ids, $f);
    $conta = fn(string $sql) => (int)dmV($pdo, $sql);
    ok(['filtros' => $f, 'resumo' => $agr['resumo'], 'por_funcao' => $agr['por_funcao'], 'compostos' => $agr['compostos'], 'evolucao' => $agr['evolucao'],
        'estrutura' => ['mesas_concluidas' => $conta("SELECT COUNT(*) FROM domino_mesas WHERE estado = 'fim'"), 'mesas_online' => $conta("SELECT COUNT(*) FROM domino_mesas WHERE estado = 'fim' AND sala_id IS NULL"),
            'salas' => $conta('SELECT COUNT(*) FROM domino_salas'), 'turmas' => $conta('SELECT COUNT(*) FROM domino_turmas'),
            'professores' => $conta("SELECT COUNT(*) FROM domino_professores WHERE status = 'aprovado'"), 'contas_com_progresso' => $conta("SELECT COUNT(*) FROM progresso WHERE jogo = 'domino'")],
        'gerado_em' => date('Y-m-d H:i')]);
}

case 'painel': {   // painel pedagógico do professor, com filtros
    dmExigirProfessor($pdo, $u);
    $turmas = dmQ($pdo, 'SELECT id, nome, cfg FROM domino_turmas WHERE professor_id = ? ORDER BY id DESC', [$u['id']]);
    foreach ($turmas as &$t) { $t['id'] = (int)$t['id']; $t['cfg'] = json_decode((string)$t['cfg'], true) ?: ['ranking' => false, 'xp' => []]; } unset($t);
    $tid = (int)($_GET['turma'] ?? 0) ?: ($turmas[0]['id'] ?? 0);
    if (!$tid) ok(['turmas' => [], 'turma' => null]);
    $t = dtTurmaDoProf($pdo, $u, $tid);   // o admin abre a turma de qualquer professor
    if (!array_filter($turmas, fn($x) => $x['id'] === (int)$t['id'])) array_unshift($turmas, ['id' => (int)$t['id'], 'nome' => $t['nome'], 'cfg' => []]);
    $al = dmQ($pdo, 'SELECT a.usuario_id, u.nome, u.acess_ajustes FROM domino_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id WHERE a.turma_id = ? ORDER BY u.nome', [$t['id']]);
    $ids = array_map(fn($a) => (int)$a['usuario_id'], $al);
    $so = (int)($_GET['aluno'] ?? 0);
    if ($so && in_array($so, $ids, true)) $ids = [$so];
    $f = ['de' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['de'] ?? '')) ? $_GET['de'] : '', 'ate' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['ate'] ?? '')) ? $_GET['ate'] : '',
          'modo' => in_array($_GET['modo'] ?? '', ['online', 'sala'], true) ? $_GET['modo'] : '', 'aluno' => $so && count($ids) === 1 ? $so : 0];
    $agr = dmAgregar($pdo, $ids, $f);
    // estudo individual (Treino, quiz, desafios, módulos) salvo na conta: é cumulativo, os filtros não se aplicam
    $prog = [];
    if ($ids) {
        $ph = implode(',', array_fill(0, count($ids), '?'));
        foreach (dmQ($pdo, "SELECT usuario_id, dados FROM progresso WHERE jogo = ? AND usuario_id IN ($ph)", array_merge(['domino'], $ids)) as $r)
            $prog[(int)$r['usuario_id']] = dmResumoEstudo(json_decode((string)$r['dados'], true) ?: []);
    }
    $alunos = [];
    foreach ($al as $a) {
        $id = (int)$a['usuario_id'];
        if (!in_array($id, $ids, true)) continue;
        $alunos[] = ['id' => $id, 'nome' => $a['nome'], 'ajustes' => lista((string)$a['acess_ajustes'])] + ($agr['alunos'][$id] ?? dmVazio()) + ['estudo' => $prog[$id] ?? null];
    }
    ok(['turmas' => array_map(fn($x) => ['id' => $x['id'], 'nome' => $x['nome']], $turmas), 'turma' => ['id' => (int)$t['id'], 'nome' => $t['nome'], 'codigo' => $t['codigo'], 'cfg' => json_decode((string)$t['cfg'], true) ?: ['ranking' => false, 'xp' => []]],
        'todos' => array_map(fn($a) => ['id' => (int)$a['usuario_id'], 'nome' => $a['nome']], $al), 'filtros' => $f,
        'resumo' => $agr['resumo'], 'por_funcao' => $agr['por_funcao'], 'compostos' => $agr['compostos'], 'evolucao' => $agr['evolucao'], 'alunos' => $alunos,
        'coletiva' => dmColetiva($pdo, array_map(fn($a) => (int)$a['usuario_id'], $al))]);
}

case 'meu_painel': {   // o que o servidor registrou do estudante: evolução, troféus, certificados, ranking e metas da turma
    $agr = dmAgregar($pdo, [$u['id']], ['de' => '', 'ate' => '', 'modo' => '']);
    $eu = $agr['alunos'][$u['id']] ?? dmVazio();
    $cert = dmQ($pdo, "SELECT s.id, s.codigo, s.nome, s.tipo, s.cfg, s.host_id, DATE_FORMAT(MAX(r.criado_em), '%d/%m/%Y') data, COUNT(r.id) partidas, SUM(r.venceu) vitorias
                       FROM domino_sala_part p JOIN domino_salas s ON s.id = p.sala_id JOIN domino_resultados r ON r.sala_id = s.id AND r.usuario_id = p.usuario_id
                       WHERE p.usuario_id = ? AND s.estado = 'fim' GROUP BY s.id, s.codigo, s.nome, s.tipo, s.cfg, s.host_id ORDER BY MAX(r.criado_em) DESC LIMIT 40", [$u['id']]);
    $campeao = 0; $podio = 0;
    foreach ($cert as &$c) {
        $c['posicao'] = null;
        if ($c['tipo'] === 'campeonato') {
            $cl = dmClassificacao($pdo, ['id' => (int)$c['id'], 'cfg' => json_decode((string)$c['cfg'], true) ?: []]);
            foreach ($cl as $i => $x) if ($x['usuario_id'] === $u['id']) { $c['posicao'] = $i + 1; $c['participantes'] = count($cl); }
            if ($c['posicao'] === 1) $campeao++; if ($c['posicao'] && $c['posicao'] <= 3) $podio++;
        }
        $c = ['codigo' => $c['codigo'], 'nome' => $c['nome'], 'tipo' => $c['tipo'], 'data' => $c['data'], 'partidas' => (int)$c['partidas'], 'vitorias' => (int)$c['vitorias'],
              'posicao' => $c['posicao'], 'participantes' => $c['participantes'] ?? null];
    } unset($c);
    $limpa = (int)dmV($pdo, 'SELECT COUNT(*) FROM domino_resultados WHERE usuario_id = ? AND venceu = 1 AND erros = 0', [$u['id']]);
    $online = (int)dmV($pdo, 'SELECT COUNT(*) FROM domino_resultados WHERE usuario_id = ? AND venceu = 1 AND sala_id IS NULL', [$u['id']]);
    $salas = (int)dmV($pdo, 'SELECT COUNT(DISTINCT sala_id) FROM domino_resultados WHERE usuario_id = ? AND sala_id IS NOT NULL', [$u['id']]);
    $trofeus = [['🌐', 'Primeira vitória online', $online >= 1], ['🏅', '5 vitórias online', $online >= 5], ['🧼', 'Venceu uma partida sem nenhum encaixe recusado', $limpa >= 1],
                ['👩‍🏫', 'Participou de 3 atividades ao vivo', $salas >= 3], ['🥉', 'Pódio num campeonato (1º a 3º)', $podio >= 1], ['🏆', 'Campeão de um campeonato', $campeao >= 1]];
    // turmas: ranking (se o professor ligou), metas coletivas e XP da turma
    $turmas = [];
    foreach (dmQ($pdo, 'SELECT t.id, t.nome, t.cfg, a.mostrar_nome FROM domino_turma_alunos a JOIN domino_turmas t ON t.id = a.turma_id WHERE a.usuario_id = ? ORDER BY t.nome', [$u['id']]) as $t) {
        $cfg = json_decode((string)$t['cfg'], true) ?: [];
        $mem = dmQ($pdo, 'SELECT a.usuario_id, a.mostrar_nome, u.nome FROM domino_turma_alunos a JOIN usuarios u ON u.id = a.usuario_id WHERE a.turma_id = ?', [(int)$t['id']]);
        $ids = array_map(fn($m) => (int)$m['usuario_id'], $mem);
        $rk = null;
        if (!empty($cfg['ranking'])) {
            $sc = dmRanking($pdo, $ids);
            $rk = [];
            foreach ($sc as $i => $x) {
                if ($i >= 10 && $x['usuario_id'] !== $u['id']) continue;
                $m = array_values(array_filter($mem, fn($m) => (int)$m['usuario_id'] === $x['usuario_id']))[0];
                $rk[] = ['pos' => $i + 1, 'eu' => $x['usuario_id'] === $u['id'], 'nome' => $x['usuario_id'] === $u['id'] || (int)$m['mostrar_nome'] ? dmNomeCurto($m['nome']) : 'Participante',
                         'pontos' => $x['pontos'], 'vitorias' => $x['vitorias'], 'certos' => $x['certos']];
            }
        }
        $turmas[] = ['id' => (int)$t['id'], 'nome' => $t['nome'], 'mostrar_nome' => (bool)(int)$t['mostrar_nome'], 'ranking' => $rk, 'coletiva' => dmColetiva($pdo, $ids)];
    }
    ok(['resumo' => $agr['resumo'], 'por_funcao' => $agr['por_funcao'], 'compostos' => $agr['compostos'], 'evolucao' => $agr['evolucao'], 'eu' => $eu,
        'trofeus' => array_map(fn($x) => ['emoji' => $x[0], 'nome' => $x[1], 'tem' => $x[2]], $trofeus), 'certificados' => $cert, 'turmas' => $turmas]);
}

case 'certificado': {   // certificado de participação numa atividade ao vivo encerrada
    $cod = dmCodigo($_GET['codigo'] ?? '');
    $s = dmQ($pdo, 'SELECT s.*, u.nome professor, u.instituicao FROM domino_salas s JOIN usuarios u ON u.id = s.host_id WHERE s.codigo = ?', [$cod])[0] ?? null;
    if (!$s) erro(404, 'Atividade não encontrada.');
    if ($s['estado'] !== 'fim') erro(409, 'O certificado sai quando o professor encerra a atividade.');
    $r = dmQ($pdo, "SELECT COUNT(*) partidas, SUM(venceu) vitorias, SUM(jogadas) certos, DATE_FORMAT(MIN(criado_em), '%d/%m/%Y') ini, DATE_FORMAT(MAX(criado_em), '%d/%m/%Y') fim
                    FROM domino_resultados WHERE sala_id = ? AND usuario_id = ?", [(int)$s['id'], $u['id']])[0];
    if (!(int)$r['partidas']) erro(403, 'Você não jogou nenhuma partida nesta atividade.');
    $pos = null; $n = null;
    if ($s['tipo'] === 'campeonato') { $cl = dmClassificacao($pdo, ['id' => (int)$s['id'], 'cfg' => json_decode((string)$s['cfg'], true) ?: []]); $n = count($cl);
        foreach ($cl as $i => $x) if ($x['usuario_id'] === $u['id']) $pos = $i + 1; }
    ok(['nome' => $u['nome'], 'atividade' => $s['nome'], 'tipo' => $s['tipo'], 'professor' => $s['professor'], 'instituicao' => $s['instituicao'],
        'periodo' => $r['ini'] === $r['fim'] ? $r['ini'] : "{$r['ini']} a {$r['fim']}", 'partidas' => (int)$r['partidas'], 'vitorias' => (int)$r['vitorias'], 'certos' => (int)$r['certos'],
        'posicao' => $pos, 'participantes' => $n, 'verificacao' => dmCodigoCert((int)$s['id'], $s['codigo'], $u['id'])]);
}

default:
    erro(404, 'Ação desconhecida.');
}
