<?php
/*
 * Painel do administrador POR PROJETO e comparação de TODOS os projetos. Somente admin.
 *   GET ?p=<id>&dias=<0|7|30|90>   → painel de um projeto (resultados gerais e de cada aluno)
 *   GET ?p=todos&dias=...           → todos os projetos juntos (comparação)
 * Fontes: autoavaliacoes (todas as atividades do projeto), progresso (chaves do projeto) e usuarios.
 * Projeto novo: acrescente uma linha em PROJETOS (e em admin/projetos.html).
 */
require __DIR__ . '/_base.php';
exigirAdmin();
$pdo = db();

/* id => [nome, prefixos das atividades (autoavaliação), chaves da tabela progresso] */
const PROJETOS = [
  'labquim'       => ['LABQUIM – Vidrarias e Equipamentos', ['LABQUIM'], ['labquim']],
  'geomol'        => ['GeoMol Quest', ['GeoMol'], ['geomol']],
  'roleta'        => ['EletroGiro', ['EletroGiro', 'Roleta de Pauling'], ['pauling']],
  'dadospauling'  => ['Dados Pauling', ['Dados Pauling'], ['dadospauling']],
  'domino'        => ['Dominó Inorgânico', ['Dominó Inorgânico'], ['domino', 'dominoinorganico']],
  'hidrocarbonetos' => ['Roletas dos Hidrocarbonetos', ['Roletas dos Hidrocarbonetos'], ['hidrocarbonetos', 'roletasdoshidrocarbonetos']],
  'nitrogenadas_roletas' => ['RoletasLab 3D', ['RoletasLab 3D', 'Roletas das Funções Nitrogenadas'], ['nitrogenadas_roletas', 'roletasnitrogenadas']],
  'dados_oxigenadas' => ['OxigenoDados 3D', ['OxigenoDados 3D', 'Dados das Funções Oxigenadas'], ['dados_oxigenadas', 'dadosoxigenados']],
  'dados_nitrogenadas' => ['NitrogenoDados 3D', ['NitrogenoDados 3D', 'Dados das Funções Nitrogenadas'], ['dados_nitrogenadas', 'dadosnitrogenados']],
  'placas_oxigenadas' => ['PlacasLab 3D', ['PlacasLab 3D', 'Jogo de Placas: Funções Oxigenadas'], ['placas_oxigenadas', 'placasoxigenadas']],
  'roletas_nox' => ['Roletas do NOX', ['Roletas do NOX', 'Roleta do NOX', 'Roletas do NOx'], ['roletas_nox', 'roletasdonox']],
  'roletas_pauling' => ['Roletas Pauling Digital', ['Roletas Pauling Digital'], ['roletas_pauling']],
  'dominox' => ['DOMINOX Digital', ['DOMINOX Digital'], ['dominox']],
  'baralho_nox' => ['Baralho do NOX Digital', ['Baralho do NOX Digital'], ['baralho_nox']],
  'oxicartas' => ['OxiCartas', ['OxiCartas'], ['oxicartas']],
  'oxinomes' => ['OxiNomes', ['OxiNomes'], ['oxinomes']],
  'azonomes' => ['AzoNomes', ['AzoNomes'], ['azonomes']],
  'azocartas' => ['AzoCartas', ['AzoCartas'], ['azocartas']],
  'ludo_ligacoes' => ['Ludo das Ligações Químicas', ['Ludo das Ligações Químicas', 'Ludo das Ligações'], ['ludodasligacoesquimicas']],
  'radiolab' => ['RadioLab 3D', ['RadioLab 3D', 'RadioLab', 'Partículas Radioativas'], ['particulasradioativas']],
  'probabilidade' => ['Roleta da Probabilidade', ['Roleta da Probabilidade'], ['roleta']],
  'auraorganica'  => ['Aura Orgânica', ['Aura Orgânica'], []],
  'farm'          => ['Farm Atômico', ['Farm Atômico'], []],
  'nucleo'        => ['NÚCLEO LAB', ['NÚCLEO LAB', 'NUCLEO LAB'], []],
  'organica'      => ['OrganiLab 3D', ['OrganiLab 3D', 'Química Orgânica Interativa'], ['organica']],
  'separalab'     => ['SeparaLab 360°', ['SeparaLab 360°', 'SeparaLab'], ['separalab']],
];

$p = (string)($_GET['p'] ?? 'todos');
if ($p !== 'todos' && !isset(PROJETOS[$p])) erro(404, 'Projeto desconhecido.');
$dias = max(0, min(3650, (int)($_GET['dias'] ?? 0)));

function q(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }
/* filtro de autoavaliações de um projeto (atividade começa com um dos prefixos) */
function filtroAval(string $id, int $dias): array {
  $o = []; $par = [];
  foreach (PROJETOS[$id][1] as $pre) { $o[] = 'a.atividade LIKE ?'; $par[] = addcslashes($pre, '%_') . '%'; }
  $w = '(' . implode(' OR ', $o) . ')';
  if ($dias > 0) { $w .= ' AND a.criado_em >= NOW() - INTERVAL ? DAY'; $par[] = $dias; }
  return [$w, $par];
}
function filtroProg(string $id, int $dias): array {
  $ch = PROJETOS[$id][2];
  if (!$ch) return ['0=1', []];
  $w = 'g.jogo IN (' . implode(',', array_fill(0, count($ch), '?')) . ')'; $par = $ch;
  if ($dias > 0) { $w .= ' AND g.atualizado_em >= NOW() - INTERVAL ? DAY'; $par[] = $dias; }
  return [$w, $par];
}
const JOIN_INST = 'LEFT JOIN instituicoes i ON i.codigo = u.instituicao_codigo';
const SQL_INST = "IF(i.codigo IS NULL, u.instituicao, CONCAT(IF(i.sigla <> '', i.sigla, i.nome), IF(u.campus <> '', CONCAT(' – ', u.campus), '')))";

/* resumo de um projeto (usado nos dois modos) */
function resumo(PDO $pdo, string $id, int $dias): array {
  [$wa, $pa] = filtroAval($id, $dias); [$wp, $pp] = filtroProg($id, $dias);
  $r = q($pdo, "SELECT COUNT(*) n, COUNT(DISTINCT a.usuario_id) alunos, ROUND(AVG(a.media),2) media, DATE_FORMAT(MAX(a.criado_em),'%Y-%m-%d %H:%i') ultima,
                SUM(a.media >= 4) altas, COUNT(DISTINCT CASE WHEN a.media >= 4 THEN a.usuario_id END) alunos_altas FROM autoavaliacoes a WHERE $wa", $pa)[0];
  $g = q($pdo, "SELECT COUNT(DISTINCT g.usuario_id) n, DATE_FORMAT(MAX(g.atualizado_em),'%Y-%m-%d %H:%i') ultima FROM progresso g WHERE $wp", $pp)[0];
  $ambos = q($pdo, "SELECT COUNT(DISTINCT u.id) n FROM usuarios u WHERE u.admin = 0 AND u.tipo = 'pessoa' AND (EXISTS (SELECT 1 FROM autoavaliacoes a WHERE a.usuario_id = u.id AND $wa)
                    OR EXISTS (SELECT 1 FROM progresso g WHERE g.usuario_id = u.id AND $wp))", array_merge($pa, $pp))[0];
  return ['id' => $id, 'nome' => PROJETOS[$id][0], 'avaliacoes' => (int)$r['n'], 'alunos_aval' => (int)$r['alunos'],
          'media' => $r['media'] === null ? null : (float)$r['media'], 'medias_altas' => (int)$r['altas'], 'alunos_altas' => (int)$r['alunos_altas'], 'alunos_prog' => (int)$g['n'],
          'participantes' => (int)$ambos['n'], 'ultima' => max((string)$r['ultima'], (string)$g['ultima']) ?: null, 'tem_progresso' => (bool)PROJETOS[$id][2]];
}
const HUMOR = ['😄 Confiante', '🙂 Tranquilo(a)', '😐 Mais ou menos', '😟 Com dificuldade', '😵 Perdido(a)'];
$totCad = (int)$pdo->query('SELECT COUNT(*) FROM usuarios WHERE admin = 0 AND tipo = \'pessoa\'')->fetchColumn();

/* ===================== TODOS OS PROJETOS ===================== */
if ($p === 'todos') {
  $proj = []; $semanas = []; $humor = []; $itensMedia = [];
  foreach (array_keys(PROJETOS) as $id) {
    $proj[] = resumo($pdo, $id, $dias);
    [$wa, $pa] = filtroAval($id, $dias);
    foreach (q($pdo, "SELECT DATE_FORMAT(a.criado_em, '%x-S%v') sem, COUNT(*) n FROM autoavaliacoes a WHERE $wa GROUP BY sem", $pa) as $l) $semanas[$id][$l['sem']] = (int)$l['n'];
    [$wp, $pp] = filtroProg($id, $dias);
    foreach (q($pdo, "SELECT DATE_FORMAT(g.atualizado_em, '%x-S%v') sem, COUNT(*) n FROM progresso g WHERE $wp GROUP BY sem", $pp) as $l) $semanas[$id][$l['sem']] = ($semanas[$id][$l['sem']] ?? 0) + (int)$l['n'];
    foreach (q($pdo, "SELECT a.humor, COUNT(*) n FROM autoavaliacoes a WHERE $wa AND a.humor <> '' GROUP BY a.humor", $pa) as $l) $humor[$id][$l['humor']] = (int)$l['n'];
    // média de cada item (1 a 5) agrupada em "faixa": quantos itens ficaram abaixo de 3, entre 3 e 4, acima de 4
    $soma = [];
    foreach (q($pdo, "SELECT a.itens FROM autoavaliacoes a WHERE $wa ORDER BY a.id DESC LIMIT 1500", $pa) as $l)
      foreach ((json_decode((string)$l['itens'], true) ?: []) as $it) { $k = $it['item'] ?? ''; $soma[$k][0] = ($soma[$k][0] ?? 0) + (int)($it['nota'] ?? 0); $soma[$k][1] = ($soma[$k][1] ?? 0) + 1; }
    $f = [0, 0, 0];
    foreach ($soma as $s) { $m = $s[0] / max(1, $s[1]); $f[$m < 3 ? 0 : ($m < 4 ? 1 : 2)]++; }
    $itensMedia[$id] = $f;
  }
  $perfil = q($pdo, "SELECT u.escolaridade rotulo, COUNT(*) n FROM usuarios u WHERE u.admin = 0 AND u.tipo = 'pessoa' GROUP BY u.escolaridade ORDER BY n DESC");
  $estado = q($pdo, "SELECT u.estado rotulo, COUNT(*) n FROM usuarios u WHERE u.admin = 0 AND u.tipo = 'pessoa' GROUP BY u.estado ORDER BY n DESC LIMIT 12");
  $cadDia = q($pdo, "SELECT DATE(u.criado_em) dia, COUNT(*) n FROM usuarios u WHERE u.admin = 0 AND u.tipo = 'pessoa'" . ($dias > 0 ? " AND u.criado_em >= NOW() - INTERVAL $dias DAY" : '') . " GROUP BY dia ORDER BY dia");
  // participação cruzada: em quantos projetos cada aluno participou (avaliou ou tem progresso)
  $quant = []; $avaliaram = []; $altos = [];
  foreach (array_keys(PROJETOS) as $id) {
    [$wa, $pa] = filtroAval($id, $dias); [$wp, $pp] = filtroProg($id, $dias);
    foreach (q($pdo, "SELECT u.id FROM usuarios u WHERE u.admin = 0 AND u.tipo = 'pessoa' AND (EXISTS (SELECT 1 FROM autoavaliacoes a WHERE a.usuario_id = u.id AND $wa)
                      OR EXISTS (SELECT 1 FROM progresso g WHERE g.usuario_id = u.id AND $wp))", array_merge($pa, $pp)) as $l) $quant[(int)$l['id']] = ($quant[(int)$l['id']] ?? 0) + 1;
    foreach (q($pdo, "SELECT a.usuario_id, MAX(a.media) m FROM autoavaliacoes a JOIN usuarios u ON u.id = a.usuario_id AND u.admin = 0 AND u.tipo = 'pessoa' WHERE $wa GROUP BY a.usuario_id", $pa) as $l) {
      $avaliaram[(int)$l['usuario_id']] = 1; if ((float)$l['m'] >= 4) $altos[(int)$l['usuario_id']] = 1; }
  }
  $cruz = []; foreach ($quant as $k) $cruz[$k] = ($cruz[$k] ?? 0) + 1; ksort($cruz);
  $cruz = array_map(fn($k, $n) => ['k' => $k, 'n' => $n], array_keys($cruz), array_values($cruz));
  $semProjeto = $totCad - count($quant);
  ok(['modo' => 'todos', 'gerado_em' => date('Y-m-d H:i:s'), 'cadastrados' => $totCad, 'projetos' => $proj, 'semanas' => $semanas,
      'humor' => $humor, 'humor_ordem' => HUMOR, 'itens_faixa' => $itensMedia, 'escolaridade' => $perfil, 'estado' => $estado, 'cadastros_dia' => $cadDia, 'cruzado' => $cruz, 'sem_projeto' => $semProjeto, 'alunos_avaliaram' => count($avaliaram), 'alunos_media_alta' => count($altos)]);
}

/* ===================== UM PROJETO ===================== */
[$wa, $pa] = filtroAval($p, $dias);
[$wp, $pp] = filtroProg($p, $dias);
$res = resumo($pdo, $p, $dias);

$porDia = q($pdo, "SELECT DATE(a.criado_em) dia, COUNT(*) n, ROUND(AVG(a.media),2) media FROM autoavaliacoes a WHERE $wa GROUP BY dia ORDER BY dia", $pa);
$progDia = q($pdo, "SELECT DATE(g.atualizado_em) dia, COUNT(*) n FROM progresso g WHERE $wp GROUP BY dia ORDER BY dia", $pp);
$humor = q($pdo, "SELECT a.humor, COUNT(*) n FROM autoavaliacoes a WHERE $wa AND a.humor <> '' GROUP BY a.humor", $pa);
$faixa = q($pdo, "SELECT FLOOR(a.media) faixa, COUNT(*) n FROM autoavaliacoes a WHERE $wa GROUP BY faixa ORDER BY faixa", $pa);
// quadro de calor: dia da semana × hora (autoavaliações + gravações de progresso)
$calor = array_fill(0, 7, array_fill(0, 24, 0));
foreach (q($pdo, "SELECT WEEKDAY(a.criado_em) d, HOUR(a.criado_em) h, COUNT(*) n FROM autoavaliacoes a WHERE $wa GROUP BY d, h", $pa) as $l) $calor[(int)$l['d']][(int)$l['h']] += (int)$l['n'];
foreach (q($pdo, "SELECT WEEKDAY(g.atualizado_em) d, HOUR(g.atualizado_em) h, COUNT(*) n FROM progresso g WHERE $wp GROUP BY d, h", $pp) as $l) $calor[(int)$l['d']][(int)$l['h']] += (int)$l['n'];

// participantes do projeto (avaliou OU tem progresso) e seu perfil
$part = "u.admin = 0 AND u.tipo = 'pessoa' AND (EXISTS (SELECT 1 FROM autoavaliacoes a WHERE a.usuario_id = u.id AND $wa) OR EXISTS (SELECT 1 FROM progresso g WHERE g.usuario_id = u.id AND $wp))";
$pPar = array_merge($pa, $pp);
$perfil = function (string $expr) use ($pdo, $part, $pPar) { return q($pdo, "SELECT $expr rotulo, COUNT(*) n FROM usuarios u " . JOIN_INST . " WHERE $part GROUP BY rotulo ORDER BY n DESC LIMIT 12", $pPar); };
$idade = $perfil("CASE WHEN u.idade < 15 THEN 'até 14' WHEN u.idade < 18 THEN '15 a 17' WHEN u.idade < 25 THEN '18 a 24' WHEN u.idade < 40 THEN '25 a 39' ELSE '40 ou mais' END");

// autoavaliações (para itens, indicadores do jogo, palavras e detalhe de cada aluno)
$aval = q($pdo, "SELECT a.id, a.usuario_id, a.atividade, a.turma, a.media, a.humor, a.dificil, a.aprendi, a.itens, a.stats, a.respostas,
                 DATE_FORMAT(a.criado_em, '%Y-%m-%d %H:%i') criado_em FROM autoavaliacoes a WHERE $wa ORDER BY a.id DESC LIMIT 1500", $pa);
$somaItens = []; $ind = []; $txtD = ''; $txtA = ''; $porAluno = [];
foreach ($aval as &$l) {
  $l['id'] = (int)$l['id']; $l['usuario_id'] = (int)$l['usuario_id']; $l['media'] = $l['media'] === null ? null : (float)$l['media'];
  foreach (['itens', 'stats', 'respostas'] as $k) $l[$k] = json_decode((string)$l[$k], true) ?: [];
  foreach ($l['itens'] as $it) { $k = (string)($it['item'] ?? ''); $somaItens[$k][0] = ($somaItens[$k][0] ?? 0) + (int)$it['nota']; $somaItens[$k][1] = ($somaItens[$k][1] ?? 0) + 1;
    $somaItens[$k][2][(int)$it['nota']] = ($somaItens[$k][2][(int)$it['nota']] ?? 0) + 1; }
  // indicadores numéricos que o jogo manda junto (ex.: "XP" → 120, "Materiais vistos" → "12/56" vira 12)
  foreach ($l['stats'] as $s) {
    if (!is_array($s) || count($s) < 2) continue;
    if (preg_match('/^-?\d+(?:[.,]\d+)?/', trim((string)$s[1]), $m)) { $v = (float)str_replace(',', '.', $m[0]); $ind[$s[0]][] = $v; }
  }
  $txtD .= ' ' . $l['dificil']; $txtA .= ' ' . $l['aprendi'];
  $porAluno[$l['usuario_id']][] = $l['id'];
}
unset($l);
$itens = [];
foreach ($somaItens as $k => $s) { $dist = []; for ($n = 1; $n <= 5; $n++) $dist[] = $s[2][$n] ?? 0; $itens[] = ['item' => $k, 'media' => round($s[0] / max(1, $s[1]), 2), 'n' => $s[1], 'dist' => $dist]; }
$indicadores = [];
foreach ($ind as $k => $v) { sort($v); $c = count($v); $indicadores[] = ['rotulo' => $k, 'n' => $c, 'media' => round(array_sum($v) / $c, 2), 'min' => $v[0], 'max' => $v[$c - 1], 'mediana' => $v[intdiv($c, 2)]]; }

function palavras(string $txt): array {
  static $pare = null;
  if ($pare === null) $pare = array_flip(explode(' ', 'a o e é de da do das dos em no na nos nas um uma uns umas que se por para pra pro com sem mais menos muito muita muitos muitas como mas ou ao aos à às eu me mim meu minha você ele ela eles elas isso isto esse essa este esta foi ser ter tem tinha sou estou está estava são era fazer faz fiz pois porque quando onde qual quem já ainda também só sobre entre até depois antes então assim bem bom boa nada tudo todo toda todos todas algo coisa coisas lá aqui nao não sim ok vai vou fica ficou pouco mesmo cada outro outra seu sua nem tão acho consegui conseguir aprendi aprender difícil dificil fácil facil foram fui ficar sei saber'));
  $c = []; if (!preg_match_all('/[\p{L}][\p{L}\-]{2,}/u', mb_strtolower($txt), $m)) return [];
  foreach ($m[0] as $w) if (!isset($pare[$w])) $c[$w] = ($c[$w] ?? 0) + 1;
  arsort($c); $o = []; foreach (array_slice($c, 0, 60, true) as $w => $n) $o[] = [$w, $n]; return $o;
}

// alunos do projeto: uma linha por aluno, com o progresso resumido (campos numéricos e listas do JSON salvo pelo jogo)
$progAluno = [];
foreach (q($pdo, "SELECT g.usuario_id, g.jogo, g.dados, DATE_FORMAT(g.atualizado_em, '%Y-%m-%d %H:%i') em FROM progresso g WHERE $wp", $pp) as $g) {
  $d = json_decode((string)$g['dados'], true); $r = [];
  if (is_array($d)) foreach ($d as $k => $v) {
    if (count($r) >= 10) break;
    if (is_int($v) || is_float($v)) $r[$k] = $v;
    elseif (is_array($v)) $r[$k] = count($v) . (array_keys($v) === range(0, count($v) - 1) ? ' itens' : ' registros');
    elseif (is_bool($v)) $r[$k] = $v ? 'sim' : 'não';
  }
  $progAluno[(int)$g['usuario_id']] = ['em' => $g['em'], 'resumo' => $r];
}
$alunos = q($pdo, "SELECT u.id, u.nome, u.email, u.idade, u.estado, u.escolaridade, " . SQL_INST . " instituicao, DATE_FORMAT(u.ultimo_acesso, '%Y-%m-%d %H:%i') ultimo_acesso
                   FROM usuarios u " . JOIN_INST . " WHERE $part ORDER BY u.nome LIMIT 3000", $pPar);
$idxAval = []; foreach ($aval as $a) $idxAval[$a['id']] = $a;
foreach ($alunos as &$u) {
  $u['id'] = (int)$u['id']; $u['idade'] = (int)$u['idade'];
  $ids = $porAluno[$u['id']] ?? [];
  $u['avaliacoes'] = $ids; $u['n_aval'] = count($ids);
  $ms = array_map(fn($i) => $idxAval[$i]['media'], $ids);
  $u['media'] = $ms ? round(array_sum($ms) / count($ms), 2) : null;
  $u['ultima_media'] = $ids ? $idxAval[$ids[0]]['media'] : null;
  $u['humor'] = $ids ? $idxAval[$ids[0]]['humor'] : '';
  $u['progresso'] = $progAluno[$u['id']] ?? null;
}
unset($u);

ok(['modo' => 'projeto', 'gerado_em' => date('Y-m-d H:i:s'), 'cadastrados' => $totCad, 'resumo' => $res,
    'por_dia' => $porDia, 'progresso_dia' => $progDia, 'humor' => $humor, 'humor_ordem' => HUMOR, 'faixa' => $faixa, 'calor' => $calor,
    'perfil' => ['escolaridade' => $perfil('u.escolaridade'), 'estado' => $perfil('u.estado'), 'instituicao' => $perfil(SQL_INST), 'idade' => $idade],
    'itens' => $itens, 'indicadores' => $indicadores, 'palavras' => ['dificil' => palavras($txtD), 'aprendi' => palavras($txtA)],
    'atividades' => array_values(array_unique(array_column($aval, 'atividade'))), 'avaliacoes' => $aval, 'alunos' => $alunos]);
