<?php
/*
 * Estado das salas ao vivo lido do banco UMA vez e compartilhado por todos.
 * Motivo: a hospedagem limita as conexões ao MySQL por hora (erro 1226). Antes, cada resposta de um aluno
 * mudava a versão da sala e TODOS os participantes iam ao banco buscar o estado novo (N alunos × N respostas).
 * Como funciona:
 *   • srDados() guarda num arquivo temporário (fora do site) os dados crus da sala: sala, participantes, respostas…
 *     O primeiro que pergunta depois de uma mudança lê o banco; os outros esperam o arquivo e leem dele.
 *   • toda gravação na sala chama srInvalidar(): o arquivo é esvaziado no fim do pedido, já com a transação gravada.
 *   • cada API monta a resposta de cada pessoa a partir desses dados (o gabarito nunca sai do servidor).
 *   • por segurança o arquivo vence sozinho em 60 s (10 min com a partida encerrada).
 */

/* este pedido é um "estado" (só leitura)? então a API não abre o banco no começo */
function srEhEstado(): bool { return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET' && ($_GET['acao'] ?? '') === 'estado'; }

/* quem está perguntando, pela sessão (sem banco); solta a sessão logo, para não segurar os outros pedidos do aluno */
function srUsuario(): array {
    $u = usuarioAtual(600);
    if (!$u) erro(401, 'Faça login para continuar.');
    session_write_close();
    return $u;
}

function srCod(string $cod): string { return substr(strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $cod)), 0, 12); }
function srArq(string $jogo, string $cod): string { return sys_get_temp_dir() . '/geptec_sala2_' . $jogo . '_' . srCod($cod) . '.json'; }

/* $doBanco() devolve um array com os dados crus da sala; $fim($dados) diz se a partida já acabou */
function srDados(string $jogo, string $cod, callable $doBanco, callable $fim): array {
    $f = @fopen(srArq($jogo, $cod), 'c+');
    if (!$f) return $doBanco();
    $ler = function () use ($f): ?array {
        rewind($f);
        $j = json_decode((string)stream_get_contents($f), true);
        return is_array($j) && isset($j['d'], $j['ate']) && is_array($j['d']) && time() < (int)$j['ate'] ? $j['d'] : null;
    };
    flock($f, LOCK_SH);
    $d = $ler();
    if ($d === null) {
        flock($f, LOCK_EX);          // só um vai ao banco; quem esperou aqui já encontra o arquivo pronto
        $d = $ler();
        if ($d === null) {
            $d = $doBanco();
            $t = json_encode(['ate' => time() + ($fim($d) ? 600 : 60), 'd' => $d], JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION);
            if ($t !== false) { rewind($f); ftruncate($f, 0); fwrite($f, $t); fflush($f); }
        }
    }
    flock($f, LOCK_UN);
    fclose($f);
    return $d;
}

function srLimpar(string $jogo, string $cod): void { @file_put_contents(srArq($jogo, $cod), '', LOCK_EX); }

/* chamar em toda gravação da sala: esvazia o arquivo no fim do pedido (depois do commit, antes de a resposta sair) */
function srInvalidar(string $jogo, string $cod): void {
    static $marcadas = [];
    $k = srArq($jogo, $cod);
    if (isset($marcadas[$k])) return;
    $marcadas[$k] = true;
    register_shutdown_function(function () use ($jogo, $cod) {
        srLimpar($jogo, $cod);
        if (random_int(1, 200) === 1)        // de vez em quando apaga os arquivos de salas antigas (têm nomes dos participantes)
            foreach (array_merge(glob(sys_get_temp_dir() . '/geptec_sala2_*') ?: [], glob(sys_get_temp_dir() . '/geptec_pres_*') ?: []) as $a)
                if (time() - (int)@filemtime($a) > 172800) @unlink($a);
    });
}

/* Presença sem banco: anota que $uid está na sala e devolve [uid => quando (ms)] de todos */
function srPresenca(string $jogo, string $cod, int $uid = 0): array {
    $f = @fopen(sys_get_temp_dir() . '/geptec_pres_' . $jogo . '_' . srCod($cod) . '.json', 'c+');
    if (!$f) return [];
    flock($f, $uid ? LOCK_EX : LOCK_SH);
    $m = json_decode((string)stream_get_contents($f), true);
    if (!is_array($m)) $m = [];
    if ($uid) {
        $m[$uid] = (int)round(microtime(true) * 1000);
        rewind($f); ftruncate($f, 0); fwrite($f, (string)json_encode((object)$m)); fflush($f);
    }
    flock($f, LOCK_UN);
    fclose($f);
    return $m;
}
