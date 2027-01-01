<?php
/*
 * RadioLab 3D — aula ao vivo (login obrigatório; cópia da do OxigenoDados 3D, com tabelas radiolab_*). Quem cria a sala (professor ou admin) conduz.
 * Tempo real por consulta curta: o navegador pergunta a cada ~1,5 s e só recebe dados se a versão mudou (ver _sala_rapida.php).
 *
 *   GET  ?acao=minhas · estado&codigo=&v=&t=<último traço> · relatorio&codigo=
 *   POST ?acao=criar { nome, turma_id?, so_turma }            (professor)
 *   POST ?acao=entrar { codigo, mostrar_nome } · sair { codigo }      (pode sair a qualquer momento e voltar com o código)
 *   Participante: responder { codigo, n, tipo, resposta } · mao { codigo, v } · msg { codigo, texto, so_grupo }
 *                 lousa { codigo, n, rev, dados, passar } · entregar { codigo, n, v }     (a série do grupo, com caneta)
 *                 traco { codigo, n, dados } · traco_apagar { codigo, n }
 *   Quem conduz:  lancar { tipo, modo, titulo, dados, tempo_s } · destacar { f } · tempo { s } · revelar · fechar
 *                 config { chat?, ranking?, video? } · sortear { grupos } · mover { usuario_id, grupo } · remover { usuario_id }
 *                 papeis { ligar?, girar? } · msg_apagar { id } · quadro_limpar { grupo } · maos · encerrar · excluir
 *
 * Atividades: modelo (nuclídeo em 3D para todos) · conteudo (uma página do RadioLab) · perg / enq (pergunta e enquete)
 *             serie (construir uma série: do núcleo-pai ao núcleo final, emissão por emissão) · cartas (distribuir cartas) · quadro.
 * Correção: tudo aqui no servidor. O gabarito só sai depois de revelado; a série é conferida pelas leis de conservação
 * (número de massa e número atômico), com a lista de desafios abaixo.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_radiolab_turmas.php';
require __DIR__ . '/_sala_rapida.php';

$u = srEhEstado() ? srUsuario() : exigirLogin();
$pdo = srEhEstado() ? null : olDb();
$acao = (string)($_GET['acao'] ?? '');
$LER = ['estado', 'minhas', 'relatorio'];
if (!in_array($acao, $LER, true)) exigirMetodo('POST');
$in = in_array($acao, $LER, true) ? [] : entradaJson(120000);

const OS_CANETA_MS = 20000;      // caneta parada por mais que isso: outra pessoa do grupo pode pegar
const OS_PONTOS = ['perg' => 10, 'serie' => 20];
/* papéis da equipe (seção 33), em rodízio: o professor gira a roda quando quiser */
const OS_PAPEIS = ['Calculista', 'Organizador das cartas', 'Investigador', 'Verificador científico', 'Relator'];
const OS_MAX_ATV = 80;
const OS_MAX_TRACOS = 250;       // por quadro
const OS_MAX_PART = 120;

function osSala(PDO $pdo, $codigo, bool $travar = false): array {
    $r = olQ($pdo, 'SELECT * FROM radiolab_salas WHERE codigo = ?' . ($travar ? ' FOR UPDATE' : ''), [olCodigo($codigo)]);
    if (!$r) erro(404, 'Aula não encontrada. Confira o código.');
    $s = $r[0];
    foreach (['id', 'host_id', 'turma_id', 'pos', 'ativa', 'versao'] as $k) $s[$k] = (int)$s[$k];
    $c = json_decode((string)$s['config'], true) ?: [];
    $s['config'] = ['chat' => !empty($c['chat']), 'ranking' => !empty($c['ranking']), 'video' => (string)($c['video'] ?? ''), 'grupos' => (int)($c['grupos'] ?? 0), 'so_turma' => !empty($c['so_turma']), 'papeis' => !empty($c['papeis']), 'rodada' => max(0, (int)($c['rodada'] ?? 0))];
    return $s;
}
/* grava campos da sala, sobe a versão e avisa quem está olhando */
function osMudou(PDO $pdo, array $s, array $campos = []): void {
    $sets = ['versao = versao + 1']; $par = [];
    foreach ($campos as $k => $v) { $sets[] = "$k = ?"; $par[] = is_array($v) ? olJson($v) : $v; }
    $par[] = $s['id'];
    olX($pdo, 'UPDATE radiolab_salas SET ' . implode(', ', $sets) . ' WHERE id = ?', $par);
    srInvalidar('radiolab', $s['codigo']);
}
function osTransacao(PDO $pdo, callable $fn): void {
    $pdo->beginTransaction();
    try { $fn(); $pdo->commit(); }
    catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
}
function osHost(PDO $pdo, array $u, $codigo, callable $fn, bool $aberta = true): void {
    osTransacao($pdo, function () use ($pdo, $u, $codigo, $fn, $aberta) {
        $s = osSala($pdo, $codigo, true);
        if ($s['host_id'] !== $u['id']) erro(403, 'Só quem criou a aula pode fazer isso.');
        if ($aberta && $s['estado'] !== 'aberta') erro(409, 'Esta aula já foi encerrada.');
        $fn($s);
    });
    ok();
}
function osAtv(PDO $pdo, array $s): ?array {
    if (!$s['pos']) return null;
    $r = olQ($pdo, 'SELECT * FROM radiolab_sala_atv WHERE sala_id = ? AND n = ?', [$s['id'], $s['pos']]);
    if (!$r) return null;
    $a = $r[0];
    return ['n' => (int)$a['n'], 'tipo' => $a['tipo'], 'modo' => $a['modo'], 'titulo' => $a['titulo'], 'dados' => json_decode((string)$a['dados'], true) ?: [],
            'fase' => $a['fase'], 'inicio_ms' => (int)$a['inicio_ms'], 'tempo_s' => (int)$a['tempo_s']];
}
/* vale o maior: o "Mais tempo" que a pessoa ligou no ♿ ou o que o professor definiu na turma */
function osFator(array $p): float { return max(fatorTempo((string)$p['acess_ajustes']), (float)($p['fator'] ?? 1)); }
function osPart(PDO $pdo, array $s, int $uid): ?array {
    $r = olQ($pdo, 'SELECT p.grupo, p.saiu, u.acess_ajustes, a.fator FROM radiolab_sala_part p JOIN usuarios u ON u.id = p.usuario_id
                    LEFT JOIN radiolab_turma_alunos a ON a.usuario_id = p.usuario_id AND a.turma_id = ? WHERE p.sala_id = ? AND p.usuario_id = ?', [$s['turma_id'], $s['id'], $uid]);
    if (!$r || (int)$r[0]['saiu'] !== 0) return null;
    return ['grupo' => (int)$r[0]['grupo'], 'fator' => osFator($r[0])];
}

/* Contexto de quem está escrevendo numa atividade aberta: [sala, atividade, grupo da lousa ou do quadro] */
function osNaAtividade(PDO $pdo, array $u, array $in, string $tipo, bool $hostPode = false): array {
    $s = osSala($pdo, $in['codigo'] ?? '');
    if ($s['estado'] !== 'aberta') erro(409, 'Esta aula já foi encerrada.');
    $host = $s['host_id'] === $u['id'];
    $p = $host ? null : osPart($pdo, $s, $u['id']);
    if (!$p && !($host && $hostPode)) erro(403, 'Entre na aula com o código para participar.');
    $a = osAtv($pdo, $s);
    if (!$a || !$s['ativa'] || $a['n'] !== (int)($in['n'] ?? 0) || $a['tipo'] !== $tipo) erro(409, 'Esta atividade já passou.');
    if ($a['fase'] !== 'aberta') erro(409, 'Esta atividade já foi encerrada.');
    if ($p && $a['tempo_s'] > 0 && olMs() > $a['inicio_ms'] + ($a['tempo_s'] * $p['fator'] + 3) * 1000) erro(409, 'O tempo desta atividade acabou.');
    $g = 0;
    if ($a['modo'] === 'grupo') {
        $g = $p ? $p['grupo'] : max(0, min(8, (int)($in['grupo'] ?? 0)));
        if (!$g) erro(409, $p ? 'Você ainda não está em um grupo. Avise quem conduz a aula.' : 'Escolha o quadro de um grupo.');
    }
    return [$s, $a, $g];
}
/* Desafios de série: do núcleo-pai ao núcleo final. [pai, Z, A, final, Z, A]. Os números vêm da base do IAEA (dados/nuclideos.json). */
const OS_DESAFIOS = [
    'u238-pb206' => ['u-238', 92, 238, 'pb-206', 82, 206], 'u235-pb207' => ['u-235', 92, 235, 'pb-207', 82, 207],
    'th232-pb208' => ['th-232', 90, 232, 'pb-208', 82, 208], 'np237-bi209' => ['np-237', 93, 237, 'bi-209', 83, 209],
    'ra226-pb206' => ['ra-226', 88, 226, 'pb-206', 82, 206], 'rn222-pb206' => ['rn-222', 86, 222, 'pb-206', 82, 206],
    'u238-ra226' => ['u-238', 92, 238, 'ra-226', 88, 226], 'th234-u234' => ['th-234', 90, 234, 'u-234', 92, 234],
];
/* cada emissão muda (Z, A): α tira 2 prótons e 4 núcleons; β⁻ soma um próton; β⁺ e captura eletrônica tiram um; γ não muda nada */
const OS_EMISSAO = ['alfa' => [-2, -4], 'betaMenos' => [1, 0], 'betaMais' => [-1, 0], 'captura' => [-1, 0], 'gama' => [0, 0]];
function osSerie($m): array {
    $p = is_array($m) && is_array($m['passos'] ?? null) ? array_values($m['passos']) : null;
    if ($p === null || count($p) > 40) erro(422, 'Série inválida: no máximo 40 emissões.');
    foreach ($p as $e) if (!is_string($e) || !isset(OS_EMISSAO[$e])) erro(422, 'Emissão desconhecida.');
    return ['passos' => $p];
}
/* a série chega ao núcleo final? [acertou, Z final, A final] */
function osConfere(string $d, array $m): array {
    $x = OS_DESAFIOS[$d] ?? null;
    if (!$x) return [false, 0, 0];
    [$z, $a] = [$x[1], $x[2]];
    foreach ($m['passos'] ?? [] as $e) { $z += OS_EMISSAO[$e][0]; $a += OS_EMISSAO[$e][1]; }
    return [$z === $x[4] && $a === $x[5] && count($m['passos']) > 0, $z, $a];
}
/* as cartas de cada pessoa (ou grupo): sorteio fixo pelo código da aula, pela atividade e por quem recebe */
function osMao(array $ids, int $k, string $semente): array {
    $l = $ids; usort($l, fn($x, $y) => crc32($semente . '|' . $x) <=> crc32($semente . '|' . $y));
    return array_slice($l, 0, $k);
}
function osId($v): string { return is_string($v) && preg_match('/^[a-z0-9-]{1,60}$/', $v) ? $v : ''; }
/* Confere e limpa uma atividade antes de mandar para a sala: [modo, título, dados] */
function osNova(array $in, array $s): array {
    $tipo = (string)($in['tipo'] ?? ''); $d = is_array($in['dados'] ?? null) ? $in['dados'] : [];
    $modo = ($in['modo'] ?? '') === 'grupo' ? 'grupo' : 'cada';
    if ($modo === 'grupo' && !$s['config']['grupos']) erro(409, 'Forme os grupos antes de propor uma atividade em grupo.');
    $p = olTexto($d['p'] ?? '', 900); $tit = olTexto($in['titulo'] ?? '', 160);
    switch ($tipo) {
    case 'modelo':
        if (osId($d['id'] ?? '') === '') erro(422, 'Escolha o nuclídeo.');
        return ['turma', $tit ?: 'Núcleo em 3D', ['id' => osId($d['id']), 'f' => osId($d['f'] ?? '')]];
    case 'conteudo':
        if (!is_string($d['rota'] ?? null) || !preg_match('~^(unidade|investigar|mundoreal|laboratorio|nuclideo|jornada)/[a-z0-9-]{1,60}$|^(construtor|series|meiavida|cartas|regras|universo)$~', $d['rota'])) erro(422, 'Escolha o conteúdo.');
        return ['turma', $tit ?: 'Conteúdo', ['rota' => $d['rota'], 'p' => $p]];
    case 'perg':
    case 'enq': {
        if (mb_strlen($p) < 3) erro(422, 'Escreva a pergunta.');
        $est = $tipo === 'perg' && !empty($d['est']);
        $op = array_map(fn($x) => $est ? osId($x) : olTexto($x, 300), array_values(is_array($d['op'] ?? null) ? $d['op'] : []));
        if (count($op) < 2 || count($op) > 6 || in_array('', $op, true)) erro(422, 'Preencha de duas a seis alternativas.');
        $o = ['p' => $p, 'op' => $op, 'm' => osId($d['m'] ?? ''), 'est' => $est];
        if ($tipo === 'enq') return ['cada', $tit ?: 'Enquete', $o];
        $c = (int)($d['certa'] ?? -1);
        if ($c < 0 || $c >= count($op)) erro(422, 'Marque a alternativa certa.');
        return ['cada', $tit ?: 'Pergunta', $o + ['certa' => $c, 'ex' => olTexto($d['ex'] ?? '', 900)]];
    }
    case 'serie':
        if (!isset(OS_DESAFIOS[$d['d'] ?? ''])) erro(422, 'Escolha o desafio.');
        return [$modo, $tit ?: 'Construir a série', ['d' => $d['d'], 'p' => $p]];
    case 'cartas': {
        $ids = array_values(array_unique(array_filter(is_array($d['ids'] ?? null) ? $d['ids'] : [], fn($x) => is_string($x) && preg_match('/^P[1-5]-\d{2}$/', $x))));
        $k = max(1, min(6, (int)($d['k'] ?? 3)));
        if (count($ids) < $k) erro(422, 'Escolha mais cartas do que cada um vai receber.');
        return [$modo, $tit ?: 'Cartas para a equipe', ['ids' => array_slice($ids, 0, 80), 'k' => $k, 'p' => $p]];
    }
    case 'quadro':
        return [$modo === 'grupo' ? 'grupo' : 'turma', $tit ?: 'Quadro', ['p' => $p]];
    }
    erro(422, 'Tipo de atividade desconhecido.');
    return [];
}

switch ($acao) {

case 'criar': {
    olExigirProfessor($pdo, $u);
    $nome = olTexto($in['nome'] ?? '', 120);
    if (mb_strlen($nome) < 3) erro(422, 'Dê um nome à aula.');
    $turma = (int)($in['turma_id'] ?? 0);
    if ($turma) olTurmaMinha($pdo, $u, $turma);
    if (limiteEstourado('rl_sc_' . $u['id'], 30, 60)) erro(429, 'Muitas aulas criadas na última hora.');
    $cod = olNovoCodigo($pdo, 'radiolab_salas');
    olX($pdo, 'INSERT INTO radiolab_salas (codigo, host_id, turma_id, nome, config) VALUES (?, ?, ?, ?, ?)',
        [$cod, $u['id'], $turma ?: null, $nome, olJson(['chat' => false, 'ranking' => false, 'video' => '', 'grupos' => 0, 'so_turma' => $turma && !empty($in['so_turma'])])]);
    ok(['codigo' => $cod]);
}

case 'minhas': {
    $pr = olPapel($pdo, $u)['papel'] !== 'estudante';
    $c = "SELECT s.codigo, s.nome, s.estado, s.pos atividades, DATE_FORMAT(s.criada_em, '%Y-%m-%d %H:%i') criada_em";
    ok(['professor' => $pr,
        'conduzo' => $pr ? olQ($pdo, "$c, (SELECT COUNT(*) FROM radiolab_sala_part p WHERE p.sala_id = s.id) participantes FROM radiolab_salas s WHERE s.host_id = ? ORDER BY s.id DESC LIMIT 50", [$u['id']]) : [],
        'participei' => olQ($pdo, "$c FROM radiolab_sala_part p JOIN radiolab_salas s ON s.id = p.sala_id WHERE p.usuario_id = ? AND p.saiu < 2 ORDER BY s.id DESC LIMIT 30", [$u['id']]),
        'turmas' => $pr ? olQ($pdo, 'SELECT id, nome FROM radiolab_turmas WHERE professor_id = ? ORDER BY id DESC', [$u['id']]) : []]);
}

case 'entrar': {
    osTransacao($pdo, function () use ($pdo, $u, $in) {
        $s = osSala($pdo, $in['codigo'] ?? '', true);
        if ($s['host_id'] === $u['id']) return;                       // quem conduz já está dentro
        if ($s['estado'] !== 'aberta') erro(409, 'Esta aula já terminou.');
        $mostrar = !empty($in['mostrar_nome']) ? 1 : 0;
        $ja = olQ($pdo, 'SELECT saiu FROM radiolab_sala_part WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']]);
        if ($ja && (int)$ja[0]['saiu'] === 2) erro(403, 'Quem conduz a aula retirou você desta sala. Converse com essa pessoa.');
        if ($ja) olX($pdo, 'UPDATE radiolab_sala_part SET saiu = 0, mostrar_nome = ? WHERE sala_id = ? AND usuario_id = ?', [$mostrar, $s['id'], $u['id']]);
        else {
            if ($s['config']['so_turma'] && !(int)olV($pdo, 'SELECT COUNT(*) FROM radiolab_turma_alunos WHERE turma_id = ? AND usuario_id = ?', [$s['turma_id'], $u['id']])) erro(403, 'Esta aula é só para a turma. Entre primeiro na turma, com o código dela.');
            $n = (int)olV($pdo, 'SELECT COUNT(*) FROM radiolab_sala_part WHERE sala_id = ?', [$s['id']]);
            if ($n >= OS_MAX_PART) erro(409, 'A sala está cheia.');
            $g = 0;                                                   // com grupos formados, entra no menor
            if ($s['config']['grupos']) {
                $tem = array_fill(1, $s['config']['grupos'], 0);
                foreach (olQ($pdo, 'SELECT grupo, COUNT(*) n FROM radiolab_sala_part WHERE sala_id = ? AND saiu = 0 GROUP BY grupo', [$s['id']]) as $r) if (isset($tem[(int)$r['grupo']])) $tem[(int)$r['grupo']] = (int)$r['n'];
                $g = (int)array_search(min($tem), $tem, true);
            }
            olX($pdo, 'INSERT INTO radiolab_sala_part (sala_id, usuario_id, num, grupo, mostrar_nome) VALUES (?, ?, ?, ?, ?)', [$s['id'], $u['id'], $n + 1, $g, $mostrar]);
        }
        osMudou($pdo, $s);
    });
    ok();
}

case 'sair': {
    osTransacao($pdo, function () use ($pdo, $u, $in) {
        $s = osSala($pdo, $in['codigo'] ?? '', true);
        if (olX($pdo, 'UPDATE radiolab_sala_part SET saiu = 1, mao = 0 WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [$s['id'], $u['id']])) {
            olX($pdo, 'UPDATE radiolab_sala_lousa SET caneta_id = 0 WHERE sala_id = ? AND caneta_id = ?', [$s['id'], $u['id']]);
            osMudou($pdo, $s);
        }
    });
    ok();
}

case 'estado': {
    $cod = olCodigo($_GET['codigo'] ?? '');
    $D = srDados('radiolab', $cod, function () use ($cod) {
        $pdo = olDb();
        $s = osSala($pdo, $cod); $a = osAtv($pdo, $s); $par = [$s['id'], $s['pos']];
        return ['s' => $s, 'a' => $a,
            'parts' => olQ($pdo, 'SELECT p.usuario_id, p.num, p.grupo, p.mostrar_nome, p.mao, p.saiu, u.nome, u.acess_ajustes, a.fator FROM radiolab_sala_part p JOIN usuarios u ON u.id = p.usuario_id
                                  LEFT JOIN radiolab_turma_alunos a ON a.usuario_id = p.usuario_id AND a.turma_id = ? WHERE p.sala_id = ? ORDER BY p.num', [$s['turma_id'], $s['id']]),
            'host' => (string)olV($pdo, 'SELECT nome FROM usuarios WHERE id = ?', [$s['host_id']]),
            'resp' => olQ($pdo, 'SELECT usuario_id, resposta, acertou FROM radiolab_sala_resp WHERE sala_id = ? AND n = ?', $par),
            'pts' => olQ($pdo, "SELECT r.usuario_id, COUNT(*) n, SUM(COALESCE(r.acertou, 0)) ac, SUM(r.pontos) pts FROM radiolab_sala_resp r JOIN radiolab_sala_atv a ON a.sala_id = r.sala_id AND a.n = r.n
                                 WHERE r.sala_id = ? AND a.fase = 'revelada' GROUP BY r.usuario_id", [$s['id']]),
            'msgs' => array_reverse(olQ($pdo, "SELECT id, usuario_id, grupo, texto, DATE_FORMAT(criado_em, '%H:%i') h FROM radiolab_sala_msg WHERE sala_id = ? ORDER BY id DESC LIMIT 60", [$s['id']])),
            'lousas' => olQ($pdo, 'SELECT grupo, dados, rev, caneta_id, caneta_ms, entregue FROM radiolab_sala_lousa WHERE sala_id = ? AND n = ? ORDER BY grupo', $par),
            'tracos' => $a && $a['tipo'] === 'quadro' ? olQ($pdo, 'SELECT id, grupo, usuario_id, dados FROM radiolab_sala_traco WHERE sala_id = ? AND n = ? ORDER BY id', $par) : []];
    }, fn($d) => $d['s']['estado'] !== 'aberta');

    $s = $D['s']; $a = $D['a']; $agora = olMs(); $host = $s['host_id'] === $u['id'];
    $vistos = srPresenca('radiolab', $cod, $u['id']);
    $on = $host ? array_map('intval', array_keys(array_filter($vistos, fn($ms) => $agora - (int)$ms < 20000))) : [];
    if ((int)($_GET['v'] ?? 0) === $s['versao']) ok(['mudou' => false, 'agora_ms' => $agora, 'on' => $on]);

    $eu = null; $porId = [];
    foreach ($D['parts'] as $p) { $porId[(int)$p['usuario_id']] = $p; if ((int)$p['usuario_id'] === $u['id'] && (int)$p['saiu'] === 0) $eu = $p; }
    $base = ['mudou' => true, 'v' => $s['versao'], 'agora_ms' => $agora, 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'estado' => $s['estado'], 'sou_host' => $host];
    if (!$host && !$eu) ok($base + ['fora' => true, 'retirado' => (int)($porId[$u['id']]['saiu'] ?? 0) === 2]);

    $nomeDe = function (int $id) use ($porId, $host, $u, $s, $D): string {
        if ($id === $s['host_id']) return olNomeCurto($D['host']);
        $p = $porId[$id] ?? null;
        if (!$p) return 'Participante';
        return $host || $id === $u['id'] || (int)$p['mostrar_nome'] ? olNomeCurto($p['nome']) : 'Participante ' . (int)$p['num'];
    };
    $meuG = $eu ? (int)$eu['grupo'] : 0;
    $pts = []; foreach ($D['pts'] as $r) $pts[(int)$r['usuario_id']] = ['n' => (int)$r['n'], 'ac' => (int)$r['ac'], 'pts' => (int)$r['pts']];
    $zero = ['n' => 0, 'ac' => 0, 'pts' => 0];
    $resp = []; foreach ($D['resp'] as $r) if ((int)($porId[(int)$r['usuario_id']]['saiu'] ?? 1) === 0) $resp[(int)$r['usuario_id']] = $r;
    $entregues = []; foreach ($D['lousas'] as $l) if ((int)$l['entregue']) $entregues[(int)$l['grupo']] = true;
    $emGrupo = $a && $a['modo'] === 'grupo';

    // papéis da equipe: em cada grupo, pela ordem de chegada, girando a cada rodada
    $papelDe = [];
    if ($s['config']['papeis'] && $s['config']['grupos']) {
        $vez = [];
        foreach ($D['parts'] as $p) if ((int)$p['saiu'] === 0 && (int)$p['grupo']) {
            $g = (int)$p['grupo']; $i = $vez[$g] = ($vez[$g] ?? -1) + 1;
            $papelDe[(int)$p['usuario_id']] = OS_PAPEIS[($i + $s['config']['rodada']) % count(OS_PAPEIS)];
        }
    }
    $lista = []; $maxF = 1.0;
    foreach ($D['parts'] as $p) {
        if ((int)$p['saiu'] !== 0) continue;
        $id = (int)$p['usuario_id']; $maxF = max($maxF, osFator($p));
        $x = ['nome' => $nomeDe($id), 'grupo' => (int)$p['grupo'], 'mao' => (bool)(int)$p['mao'], 'eu' => $id === $u['id'], 'papel' => $papelDe[$id] ?? '',
              'fez' => $a && $a['tipo'] === 'serie' && $emGrupo ? isset($entregues[(int)$p['grupo']]) : isset($resp[$id])];
        // quem conduz vê só os ajustes ligados, nunca o tipo de deficiência
        if ($host) $x += ['id' => $id, 'ajustes' => lista((string)$p['acess_ajustes']), 'fator' => osFator($p)] + ($pts[$id] ?? $zero);
        $lista[] = $x;
    }
    $out = $base + ['host' => olNomeCurto($D['host']), 'config' => $s['config'], 'participantes' => $lista, 'on' => $on,
        'papeis' => OS_PAPEIS,
        'eu' => $eu ? ['grupo' => $meuG, 'mao' => (bool)(int)$eu['mao'], 'fator' => osFator($eu), 'papel' => $papelDe[$u['id']] ?? ''] + ($pts[$u['id']] ?? $zero) : null];

    if ($s['config']['chat'] || $host) {
        $out['msgs'] = [];
        foreach ($D['msgs'] as $m) {
            $g = (int)$m['grupo']; $de = (int)$m['usuario_id'];
            if (!$host && $g && $g !== $meuG && $de !== $u['id']) continue;
            $out['msgs'][] = ['id' => (int)$m['id'], 'nome' => $nomeDe($de), 'prof' => $de === $s['host_id'], 'eu' => $de === $u['id'], 'grupo' => $g, 'texto' => $m['texto'], 'h' => $m['h']];
        }
    }
    // pontos: por grupo quando há grupos (média por pessoa); sem grupos, os cinco primeiros e a própria pessoa
    if ($host || $s['config']['ranking']) {
        $dentro = array_filter($D['parts'], fn($p) => (int)$p['saiu'] === 0); $gr = []; $ind = [];
        for ($g = 1; $g <= $s['config']['grupos']; $g++) {
            $m = array_filter($dentro, fn($p) => (int)$p['grupo'] === $g);
            if ($m) $gr[] = ['grupo' => $g, 'pontos' => (int)round(array_sum(array_map(fn($p) => $pts[(int)$p['usuario_id']]['pts'] ?? 0, $m)) / count($m)), 'meu' => $g === $meuG];
        }
        foreach ($dentro as $p) { $id = (int)$p['usuario_id']; $ind[] = ['nome' => $nomeDe($id), 'pontos' => $pts[$id]['pts'] ?? 0, 'eu' => $id === $u['id']]; }
        $ordem = fn($x, $y) => $y['pontos'] <=> $x['pontos'];
        usort($gr, $ordem); usort($ind, $ordem);
        $corte = $ind[4]['pontos'] ?? 0;
        if (!$host) $ind = $gr ? [] : array_values(array_filter($ind, fn($x) => $x['eu'] || ($x['pontos'] > 0 && $x['pontos'] >= $corte)));
        $out['placar'] = ['grupos' => $gr, 'pessoas' => $ind];
    }

    $out['atv'] = null;
    if ($a && $s['ativa']) {
        $d = $a['dados']; $rev = $a['fase'] === 'revelada'; $pub = $d;
        if (!$host && !$rev) unset($pub['certa'], $pub['ex']);
        if ($a['tipo'] === 'cartas') unset($pub['ids']);
        $o = ['n' => $a['n'], 'tipo' => $a['tipo'], 'modo' => $a['modo'], 'titulo' => $a['titulo'], 'fase' => $a['fase'], 'inicio_ms' => $a['inicio_ms'], 'tempo_s' => $a['tempo_s'],
              'tempo_max' => (int)ceil($a['tempo_s'] * $maxF), 'dados' => $pub, 'respondidas' => count($resp)];
        if (isset($resp[$u['id']])) {
            $o['minha'] = json_decode((string)$resp[$u['id']]['resposta'], true);
            if ($rev && $resp[$u['id']]['acertou'] !== null) $o['acertei'] = (bool)(int)$resp[$u['id']]['acertou'];
        }
        if (in_array($a['tipo'], ['perg', 'enq'], true) && ($host || $rev)) {
            $o['dist'] = array_fill(0, count($d['op']), 0);
            foreach ($resp as $r) { $e = json_decode((string)$r['resposta'], true); if (is_int($e) && isset($o['dist'][$e])) $o['dist'][$e]++; }
        }
        if ($a['tipo'] === 'serie') {
            $ver = [];
            if ($emGrupo) foreach ($D['lousas'] as $l) {
                $g = (int)$l['grupo']; $c = (int)$l['caneta_id']; $ate = (int)$l['caneta_ms'] + OS_CANETA_MS;
                $x = ['grupo' => $g, 'dados' => json_decode((string)$l['dados'], true), 'rev' => (int)$l['rev'], 'entregue' => (bool)(int)$l['entregue'],
                      'caneta' => $c ? $nomeDe($c) : '', 'caneta_minha' => $c === $u['id'], 'caneta_ate' => $c ? $ate : 0];
                if ($host || $rev) $ver[] = $x;
                if (!$host && $g === $meuG) $o['lousa'] = $x;
            } elseif ($host) foreach ($resp as $id => $r) $ver[] = ['id' => $id, 'nome' => $nomeDe($id), 'dados' => json_decode((string)$r['resposta'], true), 'acertou' => $r['acertou'] === null ? null : (bool)(int)$r['acertou']];
            $o['trabalhos'] = $ver;
        }
        if ($a['tipo'] === 'quadro') {
            $t0 = max(0, (int)($_GET['t'] ?? 0)); $ids = []; $novos = [];
            foreach ($D['tracos'] as $t) {
                if (!$host && (int)$t['grupo'] !== ($emGrupo ? $meuG : 0)) continue;
                $ids[] = (int)$t['id'];
                if ((int)$t['id'] > $t0) $novos[] = ['id' => (int)$t['id'], 'grupo' => (int)$t['grupo'], 'eu' => (int)$t['usuario_id'] === $u['id'], 'd' => json_decode((string)$t['dados'], true)];
            }
            $o['ids'] = $ids; $o['novos'] = $novos;
        }
        if ($a['tipo'] === 'cartas') {                // cada pessoa (ou grupo) vê só as próprias cartas; quem conduz vê todas
            $d2 = $a['dados']; $sem = fn(string $quem) => $s['codigo'] . '|' . $a['n'] . '|' . $quem;
            if ($host) {
                $o['maos'] = [];
                if ($emGrupo) for ($g = 1; $g <= $s['config']['grupos']; $g++) $o['maos'][] = ['quem' => 'Grupo ' . $g, 'cartas' => osMao($d2['ids'], $d2['k'], $sem('g' . $g))];
                else foreach ($D['parts'] as $p) if ((int)$p['saiu'] === 0) $o['maos'][] = ['quem' => $nomeDe((int)$p['usuario_id']), 'cartas' => osMao($d2['ids'], $d2['k'], $sem('u' . (int)$p['usuario_id']))];
            } else $o['minhas_cartas'] = $emGrupo && !$meuG ? [] : osMao($d2['ids'], $d2['k'], $sem($emGrupo ? 'g' . $meuG : 'u' . $u['id']));
        }
        if ($a['tipo'] === 'serie' && $rev) $o['desafio'] = OS_DESAFIOS[$a['dados']['d']] ?? null;
        $out['atv'] = $o;
    }
    ok($out);
}

/* ======================= participante ======================= */

case 'responder': {
    $tipo = in_array($in['tipo'] ?? '', ['enq', 'serie'], true) ? $in['tipo'] : 'perg';
    [$s, $a] = osNaAtividade($pdo, $u, $in, $tipo);
    $ac = null; $pts = 0; $r = $in['resposta'] ?? null;
    if ($tipo === 'serie') {
        if ($a['modo'] !== 'cada') erro(409, 'Esta série é do grupo: entregue pela lousa.');
        $r = osSerie($r);
        $ac = osConfere((string)$a['dados']['d'], $r)[0] ? 1 : 0; $pts = $ac * OS_PONTOS['serie'];
    } else {
        if (!is_int($r) || $r < 0 || $r >= count($a['dados']['op'])) erro(422, 'Alternativa inválida.');
        if ($tipo === 'perg') { $ac = $r === $a['dados']['certa'] ? 1 : 0; $pts = $ac * OS_PONTOS['perg']; }
    }
    // a pessoa pode mudar de ideia até a resposta ser mostrada
    olX($pdo, 'INSERT INTO radiolab_sala_resp (sala_id, n, usuario_id, resposta, acertou, pontos, tempo_ms) VALUES (?, ?, ?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE resposta = VALUES(resposta), acertou = VALUES(acertou), pontos = VALUES(pontos), tempo_ms = VALUES(tempo_ms)',
        [$s['id'], $a['n'], $u['id'], olJson($r), $ac, $pts, max(0, min(4000000000, olMs() - $a['inicio_ms']))]);
    osMudou($pdo, $s);
    ok();
}

case 'mao': {
    $s = osSala($pdo, $in['codigo'] ?? '');
    if (olX($pdo, 'UPDATE radiolab_sala_part SET mao = ? WHERE sala_id = ? AND usuario_id = ? AND saiu = 0', [!empty($in['v']) ? 1 : 0, $s['id'], $u['id']])) osMudou($pdo, $s);
    ok();
}

case 'msg': {
    $s = osSala($pdo, $in['codigo'] ?? '');
    if ($s['estado'] !== 'aberta') erro(409, 'Esta aula já foi encerrada.');
    $host = $s['host_id'] === $u['id'];
    $p = $host ? null : osPart($pdo, $s, $u['id']);
    if (!$host && !$p) erro(403, 'Entre na aula para conversar.');
    if (!$host && !$s['config']['chat']) erro(409, 'O chat está fechado agora.');
    $t = olTexto($in['texto'] ?? '', 300);
    if ($t === '') erro(422, 'Escreva a mensagem.');
    if ((int)olV($pdo, 'SELECT COUNT(*) FROM radiolab_sala_msg WHERE sala_id = ? AND usuario_id = ? AND criado_em > NOW() - INTERVAL 10 SECOND', [$s['id'], $u['id']]) >= 4) erro(429, 'Espere alguns segundos antes de mandar outra mensagem.');
    olX($pdo, 'INSERT INTO radiolab_sala_msg (sala_id, usuario_id, grupo, texto) VALUES (?, ?, ?, ?)', [$s['id'], $u['id'], $p && !empty($in['so_grupo']) ? $p['grupo'] : 0, $t]);
    osMudou($pdo, $s);
    ok();
}

/* lousa do grupo: grava se a caneta é minha ou está livre; devolve a versão nova */
case 'lousa': {
    [$s, $a, $g] = osNaAtividade($pdo, $u, $in, 'serie');
    if (!$g) erro(409, 'Esta série é individual.');
    $passar = !empty($in['passar']);
    $m = $passar ? '' : olJson(osSerie($in['dados'] ?? null));
    $rev = 0;
    osTransacao($pdo, function () use ($pdo, $u, $in, $s, $a, $g, $passar, $m, &$rev) {
        $k = [$s['id'], $a['n'], $g];
        olX($pdo, 'INSERT IGNORE INTO radiolab_sala_lousa (sala_id, n, grupo, dados) VALUES (?, ?, ?, ?)', [...$k, '{"passos":[]}']);
        $l = olQ($pdo, 'SELECT rev, caneta_id, caneta_ms FROM radiolab_sala_lousa WHERE sala_id = ? AND n = ? AND grupo = ? FOR UPDATE', $k)[0];
        $dono = (int)$l['caneta_id']; $rev = (int)$l['rev'];
        if ($dono && $dono !== $u['id'] && olMs() - (int)$l['caneta_ms'] <= OS_CANETA_MS) erro(409, 'Outra pessoa do grupo está com a caneta.');
        if ($passar) olX($pdo, 'UPDATE radiolab_sala_lousa SET caneta_id = 0 WHERE sala_id = ? AND n = ? AND grupo = ?', $k);
        else {
            if ((int)($in['rev'] ?? -1) !== $rev) erro(409, 'O grupo mudou a série. Veja a versão nova antes de continuar.');
            $rev++;
            olX($pdo, 'UPDATE radiolab_sala_lousa SET dados = ?, rev = ?, caneta_id = ?, caneta_ms = ?, entregue = 0 WHERE sala_id = ? AND n = ? AND grupo = ?', [$m, $rev, $u['id'], olMs(), ...$k]);
        }
        osMudou($pdo, $s);
    });
    ok(['rev' => $rev]);
}

case 'entregar': {
    [$s, $a, $g] = osNaAtividade($pdo, $u, $in, 'serie');
    if (!$g) erro(409, 'Esta série é individual.');
    if (!(int)olV($pdo, 'SELECT rev FROM radiolab_sala_lousa WHERE sala_id = ? AND n = ? AND grupo = ?', [$s['id'], $a['n'], $g])) erro(409, 'Monte a série antes de entregar.');
    olX($pdo, 'UPDATE radiolab_sala_lousa SET entregue = ?, caneta_id = 0 WHERE sala_id = ? AND n = ? AND grupo = ?', [!empty($in['v']) ? 1 : 0, $s['id'], $a['n'], $g]);
    osMudou($pdo, $s);
    ok();
}

case 'traco': {
    [$s, $a, $g] = osNaAtividade($pdo, $u, $in, 'quadro', true);
    $d = is_array($in['dados'] ?? null) ? $in['dados'] : [];
    $cor = (int)($d['c'] ?? 0); $txt = olTexto($d['t'] ?? '', 60); $pt = [];
    foreach (array_slice(is_array($d['p'] ?? null) ? $d['p'] : [], 0, 400) as $v) { if (!is_int($v)) erro(422, 'Traço inválido.'); $pt[] = max(0, min(1000, $v)); }
    if ($cor < 0 || $cor > 5 || count($pt) < 2 || count($pt) % 2) erro(422, 'Traço inválido.');
    $x = ['c' => $cor, 'p' => $txt !== '' ? array_slice($pt, 0, 2) : $pt] + ($txt !== '' ? ['t' => $txt] : []);
    if ((int)olV($pdo, 'SELECT COUNT(*) FROM radiolab_sala_traco WHERE sala_id = ? AND n = ? AND grupo = ?', [$s['id'], $a['n'], $g]) >= OS_MAX_TRACOS) erro(409, 'O quadro está cheio. Apague algo antes de continuar.');
    olX($pdo, 'INSERT INTO radiolab_sala_traco (sala_id, n, grupo, usuario_id, dados) VALUES (?, ?, ?, ?, ?)', [$s['id'], $a['n'], $g, $u['id'], olJson($x)]);
    $id = (int)$pdo->lastInsertId();
    osMudou($pdo, $s);
    ok(['id' => $id]);
}

/* desfaz o último traço da própria pessoa */
case 'traco_apagar': {
    [$s, $a, $g] = osNaAtividade($pdo, $u, $in, 'quadro', true);
    $id = (int)olV($pdo, 'SELECT MAX(id) FROM radiolab_sala_traco WHERE sala_id = ? AND n = ? AND grupo = ? AND usuario_id = ?', [$s['id'], $a['n'], $g, $u['id']]);
    if ($id) { olX($pdo, 'DELETE FROM radiolab_sala_traco WHERE id = ?', [$id]); osMudou($pdo, $s); }
    ok();
}

/* ======================= quem conduz (osHost termina o pedido) ======================= */

case 'lancar':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        if ($s['pos'] >= OS_MAX_ATV) erro(409, 'Esta aula chegou a 80 atividades. Crie outra para continuar.');
        [$modo, $tit, $d] = osNova($in, $s);
        $tempo = in_array($in['tipo'], ['modelo', 'conteudo', 'cartas'], true) ? 0 : max(0, min(3600, (int)($in['tempo_s'] ?? 0)));
        olX($pdo, "UPDATE radiolab_sala_atv SET fase = 'fechada' WHERE sala_id = ? AND n = ? AND fase = 'aberta'", [$s['id'], $s['pos']]);
        olX($pdo, 'INSERT INTO radiolab_sala_atv (sala_id, n, tipo, modo, titulo, dados, inicio_ms, tempo_s) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [$s['id'], $s['pos'] + 1, (string)$in['tipo'], $modo, $tit, olJson($d), olMs(), $tempo]);
        osMudou($pdo, $s, ['pos' => $s['pos'] + 1, 'ativa' => 1]);
    });
    break;

case 'destacar':                                  // muda a emissão em destaque no núcleo apresentado
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $a = osAtv($pdo, $s);
        if (!$a || $a['tipo'] !== 'modelo') erro(409, 'Não há núcleo em apresentação.');
        $a['dados']['f'] = osId($in['f'] ?? '');
        olX($pdo, 'UPDATE radiolab_sala_atv SET dados = ? WHERE sala_id = ? AND n = ?', [olJson($a['dados']), $s['id'], $a['n']]);
        osMudou($pdo, $s);
    });
    break;

case 'tempo':                                     // s > 0: acrescenta segundos (a partir de agora, se já acabou) · s = 0: tira o tempo
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $a = osAtv($pdo, $s);
        if (!$a || $a['fase'] !== 'aberta') erro(409, 'Não há atividade aberta.');
        $mais = max(0, min(1800, (int)($in['s'] ?? 0)));
        $passou = (int)ceil((olMs() - $a['inicio_ms']) / 1000);
        olX($pdo, 'UPDATE radiolab_sala_atv SET tempo_s = ? WHERE sala_id = ? AND n = ?', [$mais ? min(7200, max($a['tempo_s'], $passou) + $mais) : 0, $s['id'], $a['n']]);
        osMudou($pdo, $s);
    });
    break;

case 'revelar':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $a = osAtv($pdo, $s);
        if (!$a || !$s['ativa'] || $a['fase'] !== 'aberta') erro(409, 'Não há atividade aberta.');
        if ($a['tipo'] === 'serie' && $a['modo'] === 'grupo')                 // a série entregue pela lousa vale para o grupo inteiro
            foreach (olQ($pdo, 'SELECT grupo, dados FROM radiolab_sala_lousa WHERE sala_id = ? AND n = ? AND entregue = 1', [$s['id'], $a['n']]) as $l) {
                $g = (int)$l['grupo']; $c = osConfere((string)$a['dados']['d'], json_decode((string)$l['dados'], true) ?: [])[0] ? 1 : 0;
                foreach (olQ($pdo, 'SELECT usuario_id FROM radiolab_sala_part WHERE sala_id = ? AND grupo = ? AND saiu = 0', [$s['id'], $g]) as $p)
                    olX($pdo, 'INSERT INTO radiolab_sala_resp (sala_id, n, usuario_id, resposta, acertou, pontos) VALUES (?, ?, ?, ?, ?, ?)
                               ON DUPLICATE KEY UPDATE acertou = VALUES(acertou), pontos = VALUES(pontos)', [$s['id'], $a['n'], (int)$p['usuario_id'], olJson(['grupo' => $g]), $c, $c * OS_PONTOS['serie']]);
            }
        olX($pdo, "UPDATE radiolab_sala_atv SET fase = 'revelada' WHERE sala_id = ? AND n = ?", [$s['id'], $a['n']]);
        osMudou($pdo, $s);
    });
    break;

case 'fechar':                                    // volta à sala, sem atividade na tela
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        olX($pdo, "UPDATE radiolab_sala_atv SET fase = 'fechada' WHERE sala_id = ? AND n = ? AND fase = 'aberta'", [$s['id'], $s['pos']]);
        osMudou($pdo, $s, ['ativa' => 0]);
    });
    break;

case 'config':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $c = $s['config'];
        foreach (['chat', 'ranking'] as $k) if (array_key_exists($k, $in)) $c[$k] = !empty($in[$k]);
        if (array_key_exists('video', $in)) $c['video'] = olVideo($in['video']);
        osMudou($pdo, $s, ['config' => $c]);
    });
    break;

case 'sortear':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $n = (int)($in['grupos'] ?? 0);
        if ($n !== 0 && ($n < 2 || $n > 8)) erro(422, 'Forme de 2 a 8 grupos.');
        $a = osAtv($pdo, $s);
        if ($a && $s['ativa'] && $a['modo'] === 'grupo' && $a['fase'] === 'aberta') erro(409, 'Termine a atividade em grupo antes de mudar os grupos.');
        $ids = array_map('intval', array_column(olQ($pdo, 'SELECT usuario_id FROM radiolab_sala_part WHERE sala_id = ? AND saiu = 0', [$s['id']]), 'usuario_id'));
        shuffle($ids);
        olX($pdo, 'UPDATE radiolab_sala_part SET grupo = 0 WHERE sala_id = ?', [$s['id']]);
        if ($n) foreach ($ids as $i => $id) olX($pdo, 'UPDATE radiolab_sala_part SET grupo = ? WHERE sala_id = ? AND usuario_id = ?', [$i % $n + 1, $s['id'], $id]);
        osMudou($pdo, $s, ['config' => ['grupos' => $n] + $s['config']]);
    });
    break;

case 'mover':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $g = (int)($in['grupo'] ?? 0);
        if ($g < 1 || $g > $s['config']['grupos']) erro(422, 'Grupo inválido.');
        olX($pdo, 'UPDATE radiolab_sala_part SET grupo = ? WHERE sala_id = ? AND usuario_id = ?', [$g, $s['id'], (int)($in['usuario_id'] ?? 0)]);
        osMudou($pdo, $s);
    });
    break;

case 'remover':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $id = (int)($in['usuario_id'] ?? 0);
        olX($pdo, 'UPDATE radiolab_sala_part SET saiu = 2, mao = 0 WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $id]);
        olX($pdo, 'UPDATE radiolab_sala_lousa SET caneta_id = 0 WHERE sala_id = ? AND caneta_id = ?', [$s['id'], $id]);
        osMudou($pdo, $s);
    });
    break;

case 'papeis':                                    // liga os papéis da equipe ou gira a roda (cada um passa para o papel seguinte)
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        $c = $s['config'];
        if (array_key_exists('ligar', $in)) $c['papeis'] = !empty($in['ligar']);
        if (!empty($in['girar'])) $c['rodada'] = ($c['rodada'] + 1) % count(OS_PAPEIS);
        osMudou($pdo, $s, ['config' => $c]);
    });
    break;

case 'msg_apagar':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        olX($pdo, 'DELETE FROM radiolab_sala_msg WHERE id = ? AND sala_id = ?', [(int)($in['id'] ?? 0), $s['id']]);
        osMudou($pdo, $s);
    });
    break;

case 'quadro_limpar':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo, $in) {
        olX($pdo, 'DELETE FROM radiolab_sala_traco WHERE sala_id = ? AND n = ? AND grupo = ?', [$s['id'], $s['pos'], (int)($in['grupo'] ?? 0)]);
        osMudou($pdo, $s);
    });
    break;

case 'maos':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        olX($pdo, 'UPDATE radiolab_sala_part SET mao = 0 WHERE sala_id = ?', [$s['id']]);
        osMudou($pdo, $s);
    });
    break;

case 'encerrar':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        if ($s['estado'] !== 'aberta') return;
        olX($pdo, "UPDATE radiolab_sala_atv SET fase = 'fechada' WHERE sala_id = ? AND fase = 'aberta'", [$s['id']]);
        osMudou($pdo, $s, ['estado' => 'fim', 'ativa' => 0, 'encerrada_em' => date('Y-m-d H:i:s')]);
    }, false);
    break;

case 'excluir':
    osHost($pdo, $u, $in['codigo'] ?? '', function ($s) use ($pdo) {
        olX($pdo, 'DELETE FROM radiolab_salas WHERE id = ?', [$s['id']]);
        srInvalidar('radiolab', $s['codigo']);
    }, false);
    break;

/* Quem conduziu vê a tabela completa; quem participou vê só a própria linha. */
case 'relatorio': {
    $s = osSala($pdo, $_GET['codigo'] ?? '');
    $host = $s['host_id'] === $u['id'];
    if (!$host && !(int)olV($pdo, 'SELECT COUNT(*) FROM radiolab_sala_part WHERE sala_id = ? AND usuario_id = ?', [$s['id'], $u['id']])) erro(403, 'Você não participou desta aula.');
    $atv = []; $revelada = [];
    foreach (olQ($pdo, 'SELECT n, tipo, modo, titulo, fase, dados FROM radiolab_sala_atv WHERE sala_id = ? ORDER BY n', [$s['id']]) as $a) {
        $d = json_decode((string)$a['dados'], true) ?: []; $rev = $a['fase'] === 'revelada'; $revelada[(int)$a['n']] = $rev;
        $x = ['n' => (int)$a['n'], 'tipo' => $a['tipo'], 'modo' => $a['modo'], 'titulo' => $a['titulo'], 'fase' => $a['fase'], 'p' => $d['p'] ?? ''];
        if ($a['tipo'] === 'perg' && ($host || $rev)) { $x['ex'] = $d['ex'] ?? ''; $x['certa'] = $d['op'][$d['certa'] ?? 0] ?? ''; $x['est'] = !empty($d['est']); }
        $atv[] = $x;
    }
    $P = [];
    foreach (olQ($pdo, 'SELECT p.usuario_id, p.grupo, p.saiu, u.nome FROM radiolab_sala_part p JOIN usuarios u ON u.id = p.usuario_id WHERE p.sala_id = ?' . ($host ? '' : ' AND p.usuario_id = ?') . ' ORDER BY u.nome', $host ? [$s['id']] : [$s['id'], $u['id']]) as $p)
        $P[(int)$p['usuario_id']] = ['nome' => $p['nome'], 'grupo' => (int)$p['grupo'], 'saiu' => (int)$p['saiu'], 'msgs' => 0, 'r' => []];
    foreach (olQ($pdo, 'SELECT usuario_id, n, acertou, pontos, tempo_ms FROM radiolab_sala_resp WHERE sala_id = ? ORDER BY n', [$s['id']]) as $r) {
        $id = (int)$r['usuario_id']; $rev = !empty($revelada[(int)$r['n']]);
        if (isset($P[$id]) && ($host || $rev)) $P[$id]['r'][] = ['n' => (int)$r['n'], 'ok' => $r['acertou'] === null ? null : (bool)(int)$r['acertou'], 'pts' => $rev ? (int)$r['pontos'] : 0];
    }
    foreach (olQ($pdo, 'SELECT usuario_id, COUNT(*) n FROM radiolab_sala_msg WHERE sala_id = ? GROUP BY usuario_id', [$s['id']]) as $r) if (isset($P[(int)$r['usuario_id']])) $P[(int)$r['usuario_id']]['msgs'] = (int)$r['n'];
    ok(['nome' => $s['nome'], 'codigo' => $s['codigo'], 'estado' => $s['estado'], 'sou_host' => $host, 'criada_em' => substr((string)$s['criada_em'], 0, 16), 'atividades' => $atv, 'pessoas' => array_values($P)]);
}

default:
    erro(404, 'Ação desconhecida.');
}
