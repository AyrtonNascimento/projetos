<?php
/*
 * Dados do painel do administrador. Somente admin.
 * GET ?atividade=<nome ou vazio>&dias=<7|30|90|0>
 */
require __DIR__ . '/_base.php';
exigirAdmin();
$pdo = db();

$atividade = texto($_GET['atividade'] ?? '', 120);
$dias = max(0, min(3650, (int)($_GET['dias'] ?? 0)));

$onde = ['1=1']; $par = [];
if ($atividade !== '') { $onde[] = 'a.atividade = ?'; $par[] = $atividade; }
if ($dias > 0)         { $onde[] = 'a.criado_em >= NOW() - INTERVAL ? DAY'; $par[] = $dias; }
$W = implode(' AND ', $onde);

function q(PDO $pdo, string $sql, array $par = []): array { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(); }

// instituição: nome oficial do MEC (lista fixa) + campus; cadastros antigos ou "Outra" usam o texto digitado
const JOIN_INST = 'LEFT JOIN instituicoes i ON i.codigo = u.instituicao_codigo';
const SQL_INST = "COALESCE(CONCAT(i.nome, IF(i.sigla <> '', CONCAT(' (', i.sigla, ')'), '')), u.instituicao)";
const SQL_INST_CURTA = "IF(i.codigo IS NULL, u.instituicao, CONCAT(IF(i.sigla <> '', i.sigla, i.nome), IF(u.campus <> '', CONCAT(' – Campus ', u.campus), '')))";

// ---------- resumo ----------
$res = q($pdo, "SELECT COUNT(*) n, COUNT(DISTINCT a.usuario_id) alunos, ROUND(AVG(a.media),2) media, MAX(a.id) ultimo FROM autoavaliacoes a WHERE $W", $par)[0];
$totUsuarios = (int)$pdo->query('SELECT COUNT(*) FROM usuarios WHERE admin = 0 AND tipo = \'pessoa\'')->fetchColumn();
$ultimoGeral = (int)$pdo->query('SELECT COALESCE(MAX(id),0) FROM autoavaliacoes')->fetchColumn();

// ---------- séries ----------
$porDia = q($pdo, "SELECT DATE(a.criado_em) dia, COUNT(*) n, ROUND(AVG(a.media),2) media FROM autoavaliacoes a WHERE $W GROUP BY DATE(a.criado_em) ORDER BY dia", $par);
$porAtividade = q($pdo, "SELECT a.atividade, COUNT(*) n, ROUND(AVG(a.media),2) media, MAX(a.linhas) linhas FROM autoavaliacoes a WHERE $W GROUP BY a.atividade ORDER BY n DESC", $par);
$humor = q($pdo, "SELECT a.humor, COUNT(*) n FROM autoavaliacoes a WHERE $W AND a.humor <> '' GROUP BY a.humor ORDER BY n DESC", $par);
$faixaNota = q($pdo, "SELECT FLOOR(a.media) faixa, COUNT(*) n FROM autoavaliacoes a WHERE $W GROUP BY FLOOR(a.media) ORDER BY faixa", $par);

// ---------- perfil de quem respondeu ----------
$perfil = function (string $col) use ($pdo, $W, $par) {
    return q($pdo, "SELECT u.$col rotulo, COUNT(DISTINCT u.id) n FROM autoavaliacoes a JOIN usuarios u ON u.id = a.usuario_id WHERE $W GROUP BY u.$col ORDER BY n DESC", $par);
};
$idades = q($pdo, "SELECT CASE WHEN u.idade < 15 THEN 'até 14' WHEN u.idade < 18 THEN '15 a 17' WHEN u.idade < 25 THEN '18 a 24'
                   WHEN u.idade < 40 THEN '25 a 39' ELSE '40 ou mais' END rotulo, COUNT(DISTINCT u.id) n
                   FROM autoavaliacoes a JOIN usuarios u ON u.id = a.usuario_id WHERE $W AND u.tipo = 'pessoa' GROUP BY rotulo", $par);
$ordemIdade = ['até 14', '15 a 17', '18 a 24', '25 a 39', '40 ou mais'];
$porInstituicao = q($pdo, "SELECT " . SQL_INST_CURTA . " rotulo, COUNT(DISTINCT u.id) n FROM autoavaliacoes a JOIN usuarios u ON u.id = a.usuario_id " . JOIN_INST . " WHERE $W GROUP BY rotulo ORDER BY n DESC", $par);
usort($idades, function ($x, $y) use ($ordemIdade) { return array_search($x['rotulo'], $ordemIdade) <=> array_search($y['rotulo'], $ordemIdade); });

// ---------- linhas detalhadas (tabela, itens, palavras) ----------
$linhas = q($pdo, "SELECT a.id, a.atividade, a.turma, a.media, a.humor, a.dificil, a.aprendi, a.itens, a.stats, a.respostas, a.linhas, a.ajustes,
                   DATE_FORMAT(a.criado_em, '%Y-%m-%d %H:%i') criado_em,
                   u.nome, u.email, u.idade, u.estado, u.pais, u.escolaridade, " . SQL_INST . " instituicao, u.campus
                   FROM autoavaliacoes a JOIN usuarios u ON u.id = a.usuario_id " . JOIN_INST . " WHERE $W ORDER BY a.id DESC LIMIT 2000", $par);

$somaItens = [];
$textoDificil = ''; $textoAprendi = '';
foreach ($linhas as &$l) {
    $l['id'] = (int)$l['id']; $l['idade'] = (int)$l['idade']; $l['media'] = $l['media'] === null ? null : (float)$l['media'];
    foreach (['itens', 'stats', 'respostas'] as $k) { $l[$k] = json_decode((string)$l[$k], true) ?: []; }
    foreach ($l['itens'] as $it) {
        $chave = $l['atividade'] . "\u{1F}" . $it['item'];
        if (!isset($somaItens[$chave])) $somaItens[$chave] = ['atividade' => $l['atividade'], 'item' => $it['item'], 'soma' => 0, 'n' => 0];
        $somaItens[$chave]['soma'] += (int)$it['nota']; $somaItens[$chave]['n']++;
    }
    $textoDificil .= ' ' . $l['dificil'];
    $textoAprendi .= ' ' . $l['aprendi'];
}
unset($l);
$itens = array_values(array_map(function ($x) {
    return ['atividade' => $x['atividade'], 'item' => $x['item'], 'media' => round($x['soma'] / max(1, $x['n']), 2), 'n' => $x['n']];
}, $somaItens));

// ---------- nuvem de palavras ----------
function palavras(string $txt): array {
    static $pare = null;
    if ($pare === null) $pare = array_flip(explode(' ',
        'a o e é de da do das dos em no na nos nas um uma uns umas que se por para pra pro com sem mais menos muito muita muitos muitas ' .
        'como mas ou ao aos à às eu me mim meu minha meus minhas você vocês ele ela eles elas isso isto esse essa este esta aquilo ' .
        'foi ser ter tem tinha tive sou estou está estava são era fazer faz fiz pois porque quando onde qual quais quem já ainda também ' .
        'só sobre entre até depois antes então assim bem bom boa nada tudo todo toda todos todas algo alguma algum coisa coisas lá aqui ' .
        'nao não sim ok vai vou fica ficou pouco pouca mesmo mesma cada outro outra outros outras seu sua seus suas nem tão tanto acho ' .
        'consegui conseguir aprendi aprender difícil dificil difíceis dificeis fácil facil fáceis foram fui fomos ficar sei saber'));
    $cont = [];
    $txt = mb_strtolower($txt);
    if (!preg_match_all('/[\p{L}][\p{L}\-]{2,}/u', $txt, $m)) return [];
    foreach ($m[0] as $p) { if (!isset($pare[$p])) $cont[$p] = ($cont[$p] ?? 0) + 1; }
    arsort($cont);
    $out = [];
    foreach (array_slice($cont, 0, 80, true) as $p => $n) $out[] = [$p, $n];
    return $out;
}

// ---------- cadastros ----------
$usuarios = q($pdo, "SELECT u.id, u.nome, u.tipo, u.responsavel, u.email, u.idade, u.estado, u.pais, u.escolaridade, " . SQL_INST . " instituicao, u.campus,
                     u.acess_ajustes ajustes, u.acess_necessidades necessidades, u.pcd,
                     DATE_FORMAT(u.criado_em, '%Y-%m-%d %H:%i') criado_em, DATE_FORMAT(u.ultimo_acesso, '%Y-%m-%d %H:%i') ultimo_acesso,
                     (SELECT COUNT(*) FROM autoavaliacoes a WHERE a.usuario_id = u.id) avaliacoes,
                     (SELECT GROUP_CONCAT(p.jogo ORDER BY p.jogo SEPARATOR ', ') FROM progresso p WHERE p.usuario_id = u.id) jogos,
                     (SELECT DATE_FORMAT(MAX(p.atualizado_em), '%Y-%m-%d %H:%i') FROM progresso p WHERE p.usuario_id = u.id) progresso_em
                     FROM usuarios u " . JOIN_INST . " WHERE u.admin = 0 ORDER BY u.id DESC LIMIT 5000");
$atividades = array_column(q($pdo, 'SELECT DISTINCT atividade FROM autoavaliacoes ORDER BY atividade'), 'atividade');

ok([
    'gerado_em' => date('Y-m-d H:i:s'),
    'ultimo_id_geral' => $ultimoGeral,
    'resumo' => ['avaliacoes' => (int)$res['n'], 'alunos' => (int)$res['alunos'], 'media' => $res['media'] === null ? null : (float)$res['media'],
                 'cadastrados' => $totUsuarios],
    'atividades' => $atividades,
    'por_dia' => $porDia, 'por_atividade' => $porAtividade, 'humor' => $humor, 'faixa_nota' => $faixaNota,
    'perfil' => ['escolaridade' => $perfil('escolaridade'), 'estado' => $perfil('estado'), 'pais' => $perfil('pais'),
                 'instituicao' => $porInstituicao, 'idade' => $idades],
    'itens' => $itens,
    'palavras' => ['dificil' => palavras($textoDificil), 'aprendi' => palavras($textoAprendi)],
    'avaliacoes' => $linhas,
    'usuarios' => $usuarios,
]);
