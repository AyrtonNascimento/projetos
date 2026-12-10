<?php
/*
 * Aura Orgânica · dados para os gráficos de análise.
 * Quem vê: o administrador (tudo) e quem criou salas (só os resultados das próprias salas).
 * Só entram aqui as respostas que os alunos CONFIRMARAM enviar no fim da partida.
 *
 * GET ?sala=<código ou vazio>&dias=<0|7|30|90|365>&de=AAAA-MM-DD&ate=AAAA-MM-DD&contexto=<sala|treino|>&modo=<individual|dupla|>
 *      &grupo=<0-3>&tema=<função orgânica>&nivel=<Iniciante|Intermediário|Avançado|Mestre>&escolaridade=<...>&instituicao=<...>&formato=csv
 * Tema e nível filtram as QUESTÕES: os acertos de todos os gráficos passam a contar só as questões filtradas.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_aura_questoes.php';
$u = exigirLogin();
$pdo = db();

function q(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
const CORES = ['Amarelo', 'Vermelho', 'Verde', 'Azul'];
const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado', 'Mestre'];
function dataValida($v): ?string { $v = (string)$v; return preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) && checkdate((int)substr($v, 5, 2), (int)substr($v, 8, 2), (int)substr($v, 0, 4)) ? $v : null; }

$onde = ['1=1']; $par = [];
$soHost = !$u['admin'];
if ($soHost) {
    $tem = q($pdo, 'SELECT COUNT(*) n FROM aura_resultados WHERE host_id = ?', [$u['id']])[0]['n'];
    if (!(int)$tem) erro(403, 'Os gráficos ficam disponíveis para o administrador e para quem criou salas (depois que os alunos enviarem as respostas).');
    $onde[] = 'r.host_id = ?'; $par[] = $u['id'];
}
$sala = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)($_GET['sala'] ?? '')) ?? '');
if ($sala !== '') { $onde[] = 'r.sala_codigo = ?'; $par[] = substr($sala, 0, 6); }
$dias = max(0, min(3650, (int)($_GET['dias'] ?? 0)));
if ($dias > 0) { $onde[] = 'r.criado_em >= NOW() - INTERVAL ? DAY'; $par[] = $dias; }
if ($de = dataValida($_GET['de'] ?? '')) { $onde[] = 'r.criado_em >= ?'; $par[] = $de; }
if ($ate = dataValida($_GET['ate'] ?? '')) { $onde[] = 'r.criado_em < DATE_ADD(?, INTERVAL 1 DAY)'; $par[] = $ate; }
$ctx = (string)($_GET['contexto'] ?? '');
if (in_array($ctx, ['sala', 'treino'], true)) { $onde[] = 'r.contexto = ?'; $par[] = $ctx; }
$modo = (string)($_GET['modo'] ?? '');
if (in_array($modo, ['individual', 'dupla'], true)) { $onde[] = 'r.modo = ?'; $par[] = $modo; }
$grupo = (string)($_GET['grupo'] ?? '');
if (preg_match('/^[0-3]$/', $grupo)) { $onde[] = 'r.grupo = ?'; $par[] = (int)$grupo; }
$escol = texto($_GET['escolaridade'] ?? '', 80);
if ($escol !== '') { $onde[] = 'r.usuario_id IN (SELECT id FROM usuarios WHERE escolaridade = ?)'; $par[] = $escol; }
$inst = texto($_GET['instituicao'] ?? '', 160);
if ($inst !== '') { $onde[] = 'r.usuario_id IN (SELECT id FROM usuarios WHERE instituicao = ?)'; $par[] = $inst; }
$W = implode(' AND ', $onde);

$todas = auraQuestoes();

// filtro por questão (tema / nível): lista fixa de índices, sem parâmetros do usuário dentro do SQL
$tema = texto($_GET['tema'] ?? '', 80);
$nivel = (string)($_GET['nivel'] ?? '');
if (!in_array($nivel, NIVEIS, true)) $nivel = '';
$WI = '1=1';
if ($tema !== '' || $nivel !== '') {
    $ids = [];
    foreach ($todas as $qi => $qq) if (($tema === '' || $qq['t'] === $tema) && ($nivel === '' || auraNivel($qi) === $nivel)) $ids[] = (int)$qi;
    $WI = $ids ? 'i.questao IN (' . implode(',', $ids) . ')' : '0=1';
}
// cada partida com os acertos/total só das questões que passam no filtro (sem filtro de questão = a partida inteira)
$FROM = "aura_resultados r JOIN (SELECT i.resultado_id, SUM(i.acertou) ac, COUNT(*) tot FROM aura_resultado_itens i WHERE $WI GROUP BY i.resultado_id) x ON x.resultado_id = r.id";

// ---------- planilha (CSV): uma linha por resposta ----------
if (($_GET['formato'] ?? '') === 'csv') {
    $linhas = q($pdo, "SELECT r.id, DATE_FORMAT(r.criado_em, '%Y-%m-%d %H:%i') data, u.nome, u.idade, u.escolaridade, u.instituicao, u.estado,
                       r.contexto, r.modo, pu.nome parceiro, r.sala_codigo, r.grupo, r.acertos, r.total, r.pontos, r.aura_grupo, r.colocacao_grupo, r.infracoes, r.penalidade,
                       i.ordem, i.questao, i.escolha, i.correta, i.acertou, i.ajuda, i.tempo_ms
                       FROM aura_resultados r JOIN usuarios u ON u.id = r.usuario_id LEFT JOIN usuarios pu ON pu.id = r.parceiro_id
                       JOIN aura_resultado_itens i ON i.resultado_id = r.id
                       WHERE $W AND $WI ORDER BY r.id, i.ordem LIMIT 200000", $par);
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="aura-organica-respostas.csv"');
    $f = fopen('php://output', 'w');
    fwrite($f, "\xEF\xBB\xBF"); // BOM para o Excel abrir com acentos
    $L = ['A', 'B', 'C', 'D', 'E'];
    fputcsv($f, ['resultado', 'data', 'nome', 'idade', 'escolaridade', 'instituicao', 'estado', 'contexto', 'modo', 'dupla_com', 'sala', 'grupo',
                 'acertos_partida', 'questoes_partida', 'aura_jogador', 'aura_grupo', 'colocacao_grupo', 'alertas_tela', 'aura_perdida',
                 'ordem', 'questao_n', 'tema', 'nivel', 'resposta', 'gabarito', 'acertou', 'usou_ajuda', 'tempo_s'], ';');
    foreach ($linhas as $l) {
        $qi = (int)$l['questao'];
        fputcsv($f, [$l['id'], $l['data'], $l['nome'], $l['idade'], $l['escolaridade'], $l['instituicao'], $l['estado'], $l['contexto'], $l['modo'],
                     $l['parceiro'] ?? '', $l['sala_codigo'], $l['grupo'] === null ? '' : CORES[(int)$l['grupo']],
                     $l['acertos'], $l['total'], $l['pontos'], $l['aura_grupo'] ?? '', $l['colocacao_grupo'] ?? '', $l['infracoes'], $l['penalidade'],
                     (int)$l['ordem'] + 1, $qi + 1, $todas[$qi]['t'] ?? '', auraNivel($qi),
                     $l['escolha'] === null ? 'sem resposta' : $L[(int)$l['escolha']], $L[(int)$l['correta']], $l['acertou'] ? 'sim' : 'não',
                     $l['ajuda'] ? 'sim' : 'não', $l['tempo_ms'] === null ? '' : str_replace('.', ',', (string)round($l['tempo_ms'] / 1000, 1))], ';');
    }
    fclose($f);
    exit;
}

// ---------- resumo ----------
$r = q($pdo, "SELECT COUNT(*) n, COUNT(DISTINCT r.usuario_id) jogadores, SUM(x.ac) ac, SUM(x.tot) tot, ROUND(AVG(r.pontos)) aura,
              COUNT(DISTINCT NULLIF(r.sala_codigo, '')) salas FROM $FROM WHERE $W", $par)[0];
$resumo = ['partidas' => (int)$r['n'], 'jogadores' => (int)$r['jogadores'], 'salas' => (int)$r['salas'],
           'acerto' => (int)$r['tot'] ? round(100 * $r['ac'] / $r['tot'], 1) : null, 'aura_media' => $r['aura'] === null ? null : (int)$r['aura']];

// ---------- por questão (inclui distribuição das alternativas e tempo médio) ----------
$porQ = q($pdo, "SELECT i.questao, COUNT(*) n, SUM(i.acertou) ac, SUM(i.escolha IS NULL) sem, ROUND(AVG(i.tempo_ms)) tempo,
                 SUM(i.escolha = 0) a0, SUM(i.escolha = 1) a1, SUM(i.escolha = 2) a2, SUM(i.escolha = 3) a3, SUM(i.escolha = 4) a4
                 FROM aura_resultado_itens i JOIN aura_resultados r ON r.id = i.resultado_id WHERE $W AND $WI GROUP BY i.questao ORDER BY i.questao", $par);
$questoes = []; $temas = []; $niveis = [];
foreach ($porQ as $x) {
    $qi = (int)$x['questao'];
    if (!isset($todas[$qi])) continue;
    $n = (int)$x['n']; $ac = (int)$x['ac'];
    $resumoQ = trim(preg_replace('/\s+/u', ' ', strip_tags($todas[$qi]['q'])) ?? '');
    $questoes[] = [
        'id' => $qi, 'n' => $n, 'acertos' => $ac, 'sem' => (int)$x['sem'], 'erros' => $n - $ac - (int)$x['sem'],
        'acerto' => round(100 * $ac / max(1, $n), 1), 'tempo_s' => $x['tempo'] === null ? null : round($x['tempo'] / 1000, 1),
        'dist' => array_slice([(int)$x['a0'], (int)$x['a1'], (int)$x['a2'], (int)$x['a3'], (int)$x['a4']], 0, count($todas[$qi]['a'])),
        'correta' => $todas[$qi]['c'], 'tema' => $todas[$qi]['t'], 'nivel' => auraNivel($qi),
        'enunciado' => mb_strimwidth($resumoQ, 0, 160, '…'),
        'alternativas' => array_map(fn($a) => mb_strimwidth(trim(strip_tags($a)), 0, 90, '…'), $todas[$qi]['a']),
    ];
    $t = $todas[$qi]['t'];
    $temas[$t] = ['n' => ($temas[$t]['n'] ?? 0) + $n, 'ac' => ($temas[$t]['ac'] ?? 0) + $ac];
    $nv = auraNivel($qi);
    $niveis[$nv] = ['n' => ($niveis[$nv]['n'] ?? 0) + $n, 'ac' => ($niveis[$nv]['ac'] ?? 0) + $ac];
}
$porTema = [];
foreach ($temas as $t => $v) $porTema[] = ['tema' => $t, 'n' => $v['n'], 'acerto' => round(100 * $v['ac'] / max(1, $v['n']), 1)];
usort($porTema, fn($a, $b) => strcmp($a['tema'], $b['tema']));
$porNivel = [];
foreach (['Iniciante', 'Intermediário', 'Avançado', 'Mestre'] as $nv)
    if (isset($niveis[$nv])) $porNivel[] = ['nivel' => $nv, 'n' => $niveis[$nv]['n'], 'acerto' => round(100 * $niveis[$nv]['ac'] / max(1, $niveis[$nv]['n']), 1)];

// ---------- por grupo de cor (só partidas em sala) ----------
$porGrupo = [];
foreach (q($pdo, "SELECT r.grupo, COUNT(*) n, SUM(x.ac) ac, SUM(x.tot) tot, ROUND(AVG(r.pontos)) aura, SUM(r.colocacao_grupo = 1) vitorias
                  FROM $FROM WHERE $W AND r.grupo IS NOT NULL GROUP BY r.grupo ORDER BY r.grupo", $par) as $x)
    $porGrupo[] = ['grupo' => (int)$x['grupo'], 'cor' => CORES[(int)$x['grupo']], 'n' => (int)$x['n'],
                   'acerto' => round(100 * $x['ac'] / max(1, $x['tot']), 1), 'aura_media' => (int)$x['aura'], 'vitorias' => (int)$x['vitorias']];

// ---------- formato (contexto × modo) ----------
$porFormato = [];
foreach (q($pdo, "SELECT r.contexto, r.modo, COUNT(*) n, SUM(x.ac) ac, SUM(x.tot) tot FROM $FROM WHERE $W GROUP BY r.contexto, r.modo", $par) as $x)
    $porFormato[] = ['rotulo' => ($x['modo'] === 'dupla' ? 'Dupla' : 'Individual') . ' · ' . ($x['contexto'] === 'sala' ? 'Sala' : 'Treino'),
                     'n' => (int)$x['n'], 'acerto' => round(100 * $x['ac'] / max(1, $x['tot']), 1)];

// ---------- por dia ----------
$porDia = array_map(fn($x) => ['dia' => $x['dia'], 'n' => (int)$x['n'], 'acerto' => round(100 * $x['ac'] / max(1, $x['tot']), 1)],
    q($pdo, "SELECT DATE(r.criado_em) dia, COUNT(*) n, SUM(x.ac) ac, SUM(x.tot) tot FROM $FROM WHERE $W GROUP BY DATE(r.criado_em) ORDER BY dia", $par));

// ---------- partidas (tabela) e faixas de acerto (histograma) ----------
$partidas = q($pdo, "SELECT r.id, DATE_FORMAT(r.criado_em, '%Y-%m-%d %H:%i') data, u.nome, u.escolaridade, u.instituicao, pu.nome parceiro,
                     r.contexto, r.modo, r.sala_codigo, r.grupo, x.ac acertos, x.tot total, r.pontos, r.aura_grupo, r.colocacao_grupo, r.ajudas, r.pulos, r.infracoes
                     FROM $FROM JOIN usuarios u ON u.id = r.usuario_id LEFT JOIN usuarios pu ON pu.id = r.parceiro_id
                     WHERE $W ORDER BY r.id DESC LIMIT 3000", $par);
$faixas = array_fill(0, 10, 0);
foreach ($partidas as &$p) {
    foreach (['id', 'acertos', 'total', 'pontos', 'ajudas', 'pulos', 'infracoes'] as $k) $p[$k] = (int)$p[$k];
    $p['grupo'] = $p['grupo'] === null ? null : (int)$p['grupo'];
    $p['aura_grupo'] = $p['aura_grupo'] === null ? null : (int)$p['aura_grupo'];
    $p['colocacao_grupo'] = $p['colocacao_grupo'] === null ? null : (int)$p['colocacao_grupo'];
    $pct = $p['total'] ? 100 * $p['acertos'] / $p['total'] : 0;
    $faixas[min(9, (int)floor($pct / 10))]++;
}
unset($p);

$salas = q($pdo, "SELECT r.sala_codigo codigo, COUNT(*) n, DATE_FORMAT(MAX(r.criado_em), '%d/%m/%Y') data FROM aura_resultados r
                  WHERE " . ($u['admin'] ? '1=1' : 'r.host_id = ' . (int)$u['id']) . " AND r.sala_codigo <> '' GROUP BY r.sala_codigo ORDER BY MAX(r.id) DESC LIMIT 300");

// ---------- opções dos filtros (só do que este usuário pode ver) ----------
$base = $soHost ? 'r.host_id = ' . (int)$u['id'] : '1=1';
$opcoes = [
    'temas' => array_values(array_unique(array_map(fn($qq) => $qq['t'], $todas))),
    'niveis' => NIVEIS,
    'escolaridades' => array_column(q($pdo, "SELECT DISTINCT u.escolaridade v FROM aura_resultados r JOIN usuarios u ON u.id = r.usuario_id WHERE $base AND u.escolaridade <> '' ORDER BY v LIMIT 100"), 'v'),
    'instituicoes' => array_column(q($pdo, "SELECT DISTINCT u.instituicao v FROM aura_resultados r JOIN usuarios u ON u.id = r.usuario_id WHERE $base AND u.instituicao <> '' ORDER BY v LIMIT 300"), 'v'),
];
sort($opcoes['temas']);

ok([
    'gerado_em' => date('Y-m-d H:i:s'), 'admin' => $u['admin'], 'opcoes' => $opcoes,
    'resumo' => $resumo, 'questoes' => $questoes, 'por_tema' => $porTema, 'por_nivel' => $porNivel,
    'por_grupo' => $porGrupo, 'por_formato' => $porFormato, 'por_dia' => $porDia, 'faixas' => $faixas,
    'partidas' => $partidas, 'salas' => $salas,
]);
