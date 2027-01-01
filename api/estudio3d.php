<?php
/*
 * GEPTEC Estúdio 3D · cenas em 3D, RA e RV montadas pelo administrador (pasta 3d/).
 *   GET ?lista=1[&p=projeto] → público: cenas publicadas (sem os dados), do projeto pedido
 *   GET ?id=N                → cena publicada com os dados (o administrador abre também os rascunhos)
 *   GET ?arq=N               → modelo .glb usado numa cena publicada (o administrador abre todos)
 *   GET ?tudo=1              → admin: todas as cenas, modelos enviados e se a IA está ligada
 *   POST (admin) { acao: salvar | desligar | excluir | arquivo-novo | arquivo-parte | arquivo-fim | arquivo-excluir | ia-criar | ia-ver }
 * As leituras públicas saem de uma cópia em arquivo: não abrem o banco a cada visita.
 * Fotos e capas ficam em api/geptec-foto.php. Imagem → 3D por IA só funciona com MESHY_CHAVE no segredos.php.
 */
require __DIR__ . '/_base.php';

const E3_PROJETOS = ['labquim', 'geomol', 'farm', 'nucleo', 'auraorganica', 'dadospauling', 'roleta', 'probabilidade', 'organica', 'separalab', 'domino', 'hidrocarbonetos', 'nitrogenadas_roletas', 'dados_oxigenadas', 'dados_nitrogenadas', 'placas_oxigenadas', 'roletas_nox', 'roletas_pauling', 'dominox', 'baralho_nox', 'oxicartas', 'oxinomes', 'azonomes', 'azocartas', 'ludo_ligacoes', 'radiolab'];
const E3_PARTE = 491520;          // 480 KB por pedaço (a hospedagem recusa envios perto de 1 MB)
const E3_MAX = 26214400;          // 25 MB por modelo
const E3_FOTO = '#^\.\./api/geptec-foto\.php\?id=\d{1,9}$#';

function e3(): PDO {
    static $ok = false;
    $pdo = db();
    if ($ok) return $pdo;
    $ok = true;
    $s = segredos();
    $marca = sys_get_temp_dir() . '/geptec_e3d_' . md5($s['DB_HOST'] . $s['DB_NAME']) . '_v1';
    if (is_file($marca)) return $pdo;
    $fim = ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $pdo->exec("CREATE TABLE IF NOT EXISTS est3d_cenas (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nome VARCHAR(120) NOT NULL, descricao VARCHAR(600) NOT NULL DEFAULT '',
        dados MEDIUMTEXT NOT NULL, capa VARCHAR(80) NOT NULL DEFAULT '', projetos VARCHAR(160) NOT NULL DEFAULT '', material VARCHAR(40) NOT NULL DEFAULT '', publicado TINYINT(1) NOT NULL DEFAULT 0,
        criado_por INT UNSIGNED NULL, criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, INDEX idx_pub (publicado)" . $fim);
    $pdo->exec("CREATE TABLE IF NOT EXISTS est3d_arquivos (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, nome VARCHAR(120) NOT NULL, tamanho INT UNSIGNED NOT NULL, pronto TINYINT(1) NOT NULL DEFAULT 0,
        origem VARCHAR(60) NOT NULL DEFAULT '', criado_por INT UNSIGNED NULL, criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP" . $fim);
    $pdo->exec("CREATE TABLE IF NOT EXISTS est3d_partes (arquivo_id INT UNSIGNED NOT NULL, n SMALLINT UNSIGNED NOT NULL, dados MEDIUMBLOB NOT NULL, PRIMARY KEY (arquivo_id, n),
        CONSTRAINT fk_e3p FOREIGN KEY (arquivo_id) REFERENCES est3d_arquivos(id) ON DELETE CASCADE" . $fim);
    @file_put_contents($marca, '1');
    return $pdo;
}
function arquivosDe(array $dados): array {
    $l = [];
    foreach ($dados['objetos'] ?? [] as $o) if (($o['t'] ?? '') === 'glb') $l[] = (int)($o['arq'] ?? 0);
    return array_values(array_unique(array_filter($l)));
}
/* tudo o que o público pode ver: cenas publicadas e os modelos que elas usam */
function publicas(): array {
    $c = cacheLer('estudio3d', 900);
    if ($c !== null) return $c;
    return comReserva(cacheLer('estudio3d', 86400 * 30), function (): array {
        $c = ['cenas' => [], 'arqs' => []];
        foreach (e3()->query('SELECT id, nome, descricao, capa, projetos, dados, atualizado_em FROM est3d_cenas WHERE publicado = 1 ORDER BY atualizado_em DESC, id DESC') as $l) {
            $d = json_decode($l['dados'], true) ?: [];
            foreach (arquivosDe($d) as $a) $c['arqs'][$a] = 1;
            $c['cenas'][] = ['id' => (int)$l['id'], 'projetos' => lista($l['projetos']), 'dados' => $l['dados']] + $l;
        }
        cacheGravar('estudio3d', $c);
        return $c;
    });
}
function cenaSaida(array $l, bool $dados): array {
    $s = ['id' => (int)$l['id'], 'nome' => $l['nome'], 'descricao' => $l['descricao'], 'capa' => $l['capa'], 'projetos' => is_array($l['projetos']) ? $l['projetos'] : lista($l['projetos']), 'atualizado_em' => $l['atualizado_em']];
    if (isset($l['publicado'])) $s += ['publicado' => (bool)$l['publicado'], 'material' => $l['material']];
    return $s + ($dados ? ['dados' => json_decode($l['dados'], true)] : []);
}
function ehAdm(): bool { $u = usuarioAtual(); return $u && !empty($u['admin']); }

/* ---------- leitura ---------- */
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    if (!empty($_GET['lista'])) {
        $p = (string)($_GET['p'] ?? '');
        $l = array_filter(publicas()['cenas'], fn($c) => $p === '' || in_array($p, $c['projetos'], true));
        ok(['cenas' => array_values(array_map(fn($c) => cenaSaida($c, false), $l))]);
    }
    if (!empty($_GET['id'])) {
        $id = (int)$_GET['id'];
        foreach (publicas()['cenas'] as $c) if ($c['id'] === $id && empty($_GET['editar'])) ok(['cena' => cenaSaida($c, true)]);
        if (!ehAdm()) erro(404, 'Esta cena não está publicada.');
        $st = e3()->prepare('SELECT * FROM est3d_cenas WHERE id = ?'); $st->execute([$id]);
        $c = $st->fetch() ?: erro(404, 'Cena não encontrada.');
        ok(['cena' => cenaSaida($c, true)]);
    }
    if (!empty($_GET['arq'])) entregar((int)$_GET['arq']);
    exigirAdmin();
    $cs = array_map(fn($l) => cenaSaida($l, false), e3()->query("SELECT id, nome, descricao, capa, projetos, material, publicado, atualizado_em FROM est3d_cenas ORDER BY atualizado_em DESC, id DESC")->fetchAll());
    $as = e3()->query('SELECT id, nome, tamanho, origem, criado_em FROM est3d_arquivos WHERE pronto = 1 ORDER BY id DESC')->fetchAll();
    ok(['cenas' => $cs, 'arquivos' => array_map(fn($a) => ['id' => (int)$a['id'], 'tamanho' => (int)$a['tamanho']] + $a, $as), 'ia' => chaveIa() !== '']);
}
function entregar(int $id): never {
    $livre = isset(publicas()['arqs'][$id]);
    if (!$livre && !ehAdm()) erro(404, 'Modelo não encontrado.');
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
    // o conteúdo de um id nunca muda: fica uma cópia em arquivo temporário
    $tmp = sys_get_temp_dir() . '/geptec_e3d_' . $id . '.glb';
    if (!is_file($tmp)) {
        $st = e3()->prepare('SELECT tamanho FROM est3d_arquivos WHERE id = ? AND pronto = 1'); $st->execute([$id]);
        $tam = (int)($st->fetchColumn() ?: 0) ?: erro(404, 'Modelo não encontrado.');
        $novo = $tmp . '.' . bin2hex(random_bytes(4)); $f = fopen($novo, 'wb');
        $st = e3()->prepare('SELECT dados FROM est3d_partes WHERE arquivo_id = ? AND n = ?');
        for ($n = 0; $n * E3_PARTE < $tam; $n++) { $st->execute([$id, $n]); fwrite($f, (string)$st->fetchColumn()); $st->closeCursor(); }
        fclose($f);
        if (filesize($novo) !== $tam) { @unlink($novo); erro(500, 'Modelo incompleto no servidor.'); }
        rename($novo, $tmp);
    }
    header('Content-Type: model/gltf-binary');
    header('Cache-Control: ' . ($livre ? 'public, max-age=86400' : 'private, max-age=600'));
    header("Content-Security-Policy: default-src 'none'");
    header('Content-Disposition: attachment; filename="modelo-' . $id . '.glb"');
    header('Content-Length: ' . filesize($tmp));
    while (ob_get_level()) ob_end_clean();
    readfile($tmp);
    exit;
}

/* ---------- escrita: só administrador ---------- */
exigirMetodo('POST');
$adm = exigirAdmin();
$in = entradaJson(1400000);
$acao = (string)($in['acao'] ?? '');

function pegarCena(int $id): array {
    $st = e3()->prepare('SELECT * FROM est3d_cenas WHERE id = ?'); $st->execute([$id]);
    return $st->fetch() ?: erro(404, 'Cena não encontrada.');
}
/* liga (ou desliga) a cena ao modelo 3D de um material do LABQUIM, na mesma camada de edições do acervo */
function ligarMaterial(int $cena, string $material, string $foto, string $campoFoto, int $adm): void {
    $st = db()->prepare('SELECT dados FROM site_conteudo WHERE chave = ?'); $st->execute(['labquim']);
    $antes = (string)($st->fetchColumn() ?: '');
    $d = json_decode($antes, true) ?: []; $m = $d['materiais'] ?? []; $novos = $d['novos'] ?? []; $achou = false;
    $marca = 'estudio:' . $cena;
    $aplicar = function (array $x, bool $este) use ($marca, $foto, $campoFoto, &$achou): array {
        if (($x['modelo3d'] ?? '') === $marca) unset($x['modelo3d']);
        if ($este) { $achou = true; $x['modelo3d'] = $marca; if ($foto !== '' && $campoFoto !== '') $x[$campoFoto] = $foto; }
        return $x;
    };
    foreach ($novos as $i => $n) if (empty($n['removido'])) $novos[$i] = $aplicar($n, ($n['id'] ?? '') === $material);
    foreach ($m as $id => $x) { $m[$id] = $aplicar($x, !$achou && (string)$id === $material); if (!$m[$id]) unset($m[$id]); }
    if ($material !== '' && !$achou) $m[$material] = $aplicar([], true);
    $json = json_encode(['materiais' => (object)$m, 'novos' => array_values($novos)], JSON_UNESCAPED_UNICODE);
    if ($json === $antes || ($antes === '' && $material === '')) return;
    db()->prepare('INSERT INTO site_conteudo (chave, dados, atualizado_por) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE dados = VALUES(dados), atualizado_por = VALUES(atualizado_por)')->execute(['labquim', $json, $adm]);
    conteudoMudou('labquim');
}

if ($acao === 'salvar') {
    $nome = texto($in['nome'] ?? '', 120) ?: erro(422, 'Dê um nome à cena.');
    $dados = is_array($in['dados'] ?? null) ? $in['dados'] : erro(422, 'Cena vazia.');
    $obj = $dados['objetos'] ?? null;
    if (!is_array($obj) || !$obj) erro(422, 'Coloque pelo menos um objeto na cena.');
    if (count($obj) > 80) erro(422, 'Use até 80 objetos por cena.');
    foreach ($obj as $o) if (!is_array($o) || !in_array($o['t'] ?? '', ['peca', 'mol', 'subst', 'img', 'glb', 'forma', 'texto', 'nucleo'], true)) erro(422, 'Há um objeto desconhecido na cena.');
    $json = json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION);
    if ($json === false || strlen($json) > 900000) erro(422, 'Cena grande demais. Use menos moléculas grandes.');
    $capa = (string)($in['capa'] ?? ''); if (!preg_match(E3_FOTO, $capa)) $capa = '';
    $proj = array_values(array_intersect(E3_PROJETOS, is_array($in['projetos'] ?? null) ? $in['projetos'] : []));
    $pub = !empty($in['publicado']) ? 1 : 0;
    $material = preg_match('/^[a-z0-9-]{1,40}$/', (string)($in['material'] ?? '')) ? (string)$in['material'] : '';
    $campoFoto = in_array($in['foto_em'] ?? '', ['imagem', 'img2d'], true) ? $in['foto_em'] : '';
    $vals = [$nome, texto($in['descricao'] ?? '', 600), $json, $capa, implode(',', $proj), $material, $pub];
    $id = (int)($in['id'] ?? 0);
    if ($id) {
        pegarCena($id);
        e3()->prepare('UPDATE est3d_cenas SET nome = ?, descricao = ?, dados = ?, capa = ?, projetos = ?, material = ?, publicado = ? WHERE id = ?')->execute([...$vals, $id]);
    } else {
        e3()->prepare('INSERT INTO est3d_cenas (nome, descricao, dados, capa, projetos, material, publicado, criado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')->execute([...$vals, (int)$adm['id']]);
        $id = (int)e3()->lastInsertId();
    }
    if ($pub && $material !== '') e3()->prepare('UPDATE est3d_cenas SET material = ? WHERE material = ? AND id <> ?')->execute(['', $material, $id]);   // um material, uma cena
    ligarMaterial($id, $pub ? $material : '', $capa, $campoFoto, (int)$adm['id']);
    cacheApagar('estudio3d');
    ok(['cena' => cenaSaida(pegarCena($id), false)]);
}
/* o material volta ao modelo original; a cena continua no Estúdio */
if ($acao === 'desligar') {
    $id = (int)($in['id'] ?? 0); pegarCena($id);
    e3()->prepare('UPDATE est3d_cenas SET material = ? WHERE id = ?')->execute(['', $id]);
    ligarMaterial($id, '', '', '', (int)$adm['id']);
    cacheApagar('estudio3d');
    ok();
}
if ($acao === 'excluir') {
    $id = (int)($in['id'] ?? 0); pegarCena($id);
    ligarMaterial($id, '', '', '', (int)$adm['id']);
    e3()->prepare('DELETE FROM est3d_cenas WHERE id = ?')->execute([$id]);
    cacheApagar('estudio3d');
    ok();
}

/* ---------- modelos .glb ---------- */
function novoArquivo(string $nome, int $tam, string $origem, int $adm): int {
    if ($tam < 20 || $tam > E3_MAX) erro(422, 'O modelo precisa ter até 25 MB.');
    e3()->exec('DELETE FROM est3d_arquivos WHERE pronto = 0 AND criado_em < NOW() - INTERVAL 1 DAY');   // envios interrompidos
    e3()->prepare('INSERT INTO est3d_arquivos (nome, tamanho, origem, criado_por) VALUES (?, ?, ?, ?)')->execute([$nome, $tam, $origem, $adm]);
    return (int)e3()->lastInsertId();
}
function guardarParte(int $id, int $n, string $bin): void {
    e3()->prepare('INSERT INTO est3d_partes (arquivo_id, n, dados) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE dados = VALUES(dados)')->execute([$id, $n, $bin]);
}
function concluirArquivo(int $id): array {
    $st = e3()->prepare('SELECT * FROM est3d_arquivos WHERE id = ?'); $st->execute([$id]); $a = $st->fetch() ?: erro(404, 'Envio não encontrado.');
    $st = e3()->prepare('SELECT SUM(LENGTH(dados)) FROM est3d_partes WHERE arquivo_id = ?'); $st->execute([$id]); $tem = (int)$st->fetchColumn();
    $st = e3()->prepare('SELECT SUBSTRING(dados, 1, 12) FROM est3d_partes WHERE arquivo_id = ? AND n = 0'); $st->execute([$id]); $cab = (string)$st->fetchColumn();
    $h = strlen($cab) === 12 ? unpack('a4m/Vv/Vt', $cab) : null;
    if (!$h || $h['m'] !== 'glTF' || $h['v'] !== 2 || $h['t'] !== $tem || $tem !== (int)$a['tamanho']) {
        e3()->prepare('DELETE FROM est3d_arquivos WHERE id = ?')->execute([$id]);
        erro(422, 'O arquivo não é um modelo .glb (glTF 2.0) válido ou chegou incompleto.');
    }
    e3()->prepare('UPDATE est3d_arquivos SET pronto = 1 WHERE id = ?')->execute([$id]);
    return ['id' => $id, 'nome' => $a['nome'], 'tamanho' => $tem, 'origem' => $a['origem']];
}
if ($acao === 'arquivo-novo') ok(['id' => novoArquivo(texto($in['nome'] ?? '', 120) ?: 'modelo.glb', (int)($in['tamanho'] ?? 0), 'enviado', (int)$adm['id']), 'parte' => E3_PARTE]);
if ($acao === 'arquivo-parte') {
    $bin = base64_decode((string)($in['dados'] ?? ''), true); $n = (int)($in['n'] ?? -1); $id = (int)($in['id'] ?? 0);
    if ($bin === false || $bin === '' || strlen($bin) > E3_PARTE || $n < 0 || $n * E3_PARTE > E3_MAX) erro(422, 'Pedaço inválido.');
    $st = e3()->prepare('SELECT pronto FROM est3d_arquivos WHERE id = ?'); $st->execute([$id]); $p = $st->fetchColumn();
    if ($p === false || (int)$p === 1) erro(404, 'Envio não encontrado.');
    guardarParte($id, $n, $bin);
    ok();
}
if ($acao === 'arquivo-fim') ok(['arquivo' => concluirArquivo((int)($in['id'] ?? 0))]);
if ($acao === 'arquivo-excluir') {
    $id = (int)($in['id'] ?? 0);
    foreach (e3()->query('SELECT nome, dados FROM est3d_cenas') as $c) if (in_array($id, arquivosDe(json_decode($c['dados'], true) ?: []), true)) erro(409, 'Este modelo está na cena “' . $c['nome'] . '”. Tire-o da cena antes.');
    e3()->prepare('DELETE FROM est3d_arquivos WHERE id = ?')->execute([$id]);
    @unlink(sys_get_temp_dir() . '/geptec_e3d_' . $id . '.glb');
    ok();
}

/* ---------- foto → 3D por IA (Meshy): só com a chave no segredos.php e a pedido do administrador ---------- */
function chaveIa(): string { return trim((string)(segredos()['MESHY_CHAVE'] ?? '')); }
function meshy(string $metodo, string $caminho, ?array $corpo = null): array {
    if (chaveIa() === '') erro(409, 'A geração por IA não está ligada: falta a chave MESHY_CHAVE no arquivo segredos.php do servidor.');
    $c = curl_init((segredos()['MESHY_URL'] ?? 'https://api.meshy.ai') . $caminho);
    curl_setopt_array($c, [CURLOPT_CUSTOMREQUEST => $metodo, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . chaveIa(), 'Content-Type: application/json']]);
    if ($corpo !== null) curl_setopt($c, CURLOPT_POSTFIELDS, json_encode($corpo));
    $r = curl_exec($c); $cod = (int)curl_getinfo($c, CURLINFO_RESPONSE_CODE);
    $j = is_string($r) ? json_decode($r, true) : null;
    if ($cod === 401) erro(502, 'O Meshy recusou a chave. Confira MESHY_CHAVE no segredos.php.');
    if ($cod === 402) erro(502, 'A conta do Meshy está sem créditos.');
    if ($cod < 200 || $cod > 299 || !is_array($j)) { error_log('Meshy ' . $cod . ' ' . substr((string)$r, 0, 300)); erro(502, 'O Meshy não respondeu como esperado' . ($cod ? " (código $cod)" : '') . '.'); }
    return $j;
}
if ($acao === 'ia-criar') {
    $img = (string)($in['imagem'] ?? '');
    if (!preg_match('#^data:image/(jpeg|png);base64,[A-Za-z0-9+/=]+$#', $img) || strlen($img) > 1300000) erro(422, 'Use uma foto JPG ou PNG.');
    $r = meshy('POST', '/openapi/v2/image-to-3d', ['image_url' => $img, 'ai_model' => 'latest', 'should_texture' => true, 'texture_model' => 'meshy-7', 'enable_pbr' => true, 'should_remesh' => true, 'target_polycount' => 40000, 'target_formats' => ['glb']]);
    ok(['tarefa' => (string)($r['id'] ?? '')]);
}
if ($acao === 'ia-ver') {
    $t = (string)($in['tarefa'] ?? ''); if (!preg_match('/^[\w-]{8,80}$/', $t)) erro(422, 'Tarefa inválida.');
    $origem = 'ia:' . substr($t, 0, 56);
    $st = e3()->prepare('SELECT id, nome, tamanho, origem FROM est3d_arquivos WHERE origem = ? AND pronto = 1'); $st->execute([$origem]);
    if ($a = $st->fetch()) ok(['estado' => 'pronto', 'arquivo' => ['id' => (int)$a['id'], 'tamanho' => (int)$a['tamanho']] + $a]);
    $r = meshy('GET', '/openapi/v2/tasks/' . $t);
    $e = (string)($r['status'] ?? '');
    if (in_array($e, ['FAILED', 'CANCELED', 'EXPIRED'], true)) ok(['estado' => 'falhou', 'motivo' => texto($r['task_error']['message'] ?? '', 300)]);
    if ($e !== 'SUCCEEDED') ok(['estado' => 'andando', 'progresso' => (int)($r['progress'] ?? 0)]);
    $url = (string)($r['output']['model_urls']['glb'] ?? $r['model_urls']['glb'] ?? '');
    $teste = (string)(segredos()['MESHY_URL'] ?? '');
    if (!str_starts_with($url, 'https://assets.meshy.ai/') && !($teste !== '' && str_starts_with($url, $teste))) erro(502, 'O Meshy não devolveu o modelo .glb.');
    $tmp = tempnam(sys_get_temp_dir(), 'e3d'); $f = fopen($tmp, 'wb'); $c = curl_init($url); $soma = 0;
    curl_setopt_array($c, [CURLOPT_TIMEOUT => 120, CURLOPT_FOLLOWLOCATION => false, CURLOPT_WRITEFUNCTION => function ($c, $b) use ($f, &$soma) { $soma += strlen($b); return $soma > E3_MAX ? 0 : fwrite($f, $b); }]);
    $bom = curl_exec($c) && (int)curl_getinfo($c, CURLINFO_RESPONSE_CODE) === 200; fclose($f);
    if (!$bom) { @unlink($tmp); erro(502, $soma > E3_MAX ? 'O modelo gerado passou de 25 MB.' : 'Não foi possível baixar o modelo gerado.'); }
    $id = novoArquivo((texto($in['nome'] ?? '', 100) ?: 'Modelo por IA') . '.glb', $soma, $origem, (int)$adm['id']);
    $f = fopen($tmp, 'rb'); for ($n = 0; !feof($f); $n++) { $b = (string)stream_get_contents($f, E3_PARTE); if ($b !== '') guardarParte($id, $n, $b); } fclose($f); @unlink($tmp);
    ok(['estado' => 'pronto', 'arquivo' => concluirArquivo($id)]);
}
erro(400, 'Ação desconhecida.');
