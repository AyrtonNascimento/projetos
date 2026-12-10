<?php
/*
 * APROVAÊ — ponto único da API.  POST api/?acao=<nome>  com JSON (ou multipart, para enviar arquivos).
 * Toda chamada leva o cabeçalho "X-Aprovae: 1": um formulário de outro site não consegue enviá-lo,
 * o que, junto com o cookie SameSite=Lax, impede ações feitas em nome do usuário por terceiros.
 */
declare(strict_types=1);

require __DIR__ . '/_base.php';
require __DIR__ . '/_conta.php';
require __DIR__ . '/_questoes.php';
require __DIR__ . '/_estudo.php';

const ACOES = [
    // contas
    'sessao', 'entrar', 'sair', 'cadastrar', 'esqueci_senha', 'redefinir_senha', 'trocar_senha',
    'atualizar_perfil', 'salvar_acessibilidade', 'meus_dados',
    'admin_usuarios', 'admin_atualizar_usuario', 'admin_contagens', 'admin_registro',
    // catálogos e questões
    'catalogos', 'disciplina_criar', 'disciplina_atualizar', 'conteudo_criar', 'conteudo_atualizar',
    'questao_carregar', 'questao_salvar', 'questao_excluir', 'questao_pendencias', 'questao_aprovar', 'questoes_listar',
    'importacao_criar', 'importacoes_listar', 'assinaturas_existentes', 'questao_imagem_adicionar', 'enviar_arquivo',
    // estudante
    'estudo_buscar', 'estudo_sessao', 'estudo_questao', 'estudo_resolucao', 'responder', 'meu_desempenho', 'mapa_estudo',
    'meu_historico', 'apagar_historico', 'salvar_meta', 'minhas_listas', 'montar_lista', 'apagar_lista', 'lista_impressao',
];

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') falha(405, 'Use POST.');
    if (($_SERVER['HTTP_X_APROVAE'] ?? '') !== '1') falha(403, 'Requisição recusada.');
    $acao = (string)($_GET['acao'] ?? '');
    if (!in_array($acao, ACOES, true)) falha(404, 'Ação desconhecida.');

    if ($acao === 'enviar_arquivo') {
        $dados = [];
    } else {
        $bruto = file_get_contents('php://input', false, null, 0, 8 * 1024 * 1024 + 1);
        if (strlen((string)$bruto) > 8 * 1024 * 1024) falha(413, 'Dados grandes demais.');
        $dados = $bruto === '' || $bruto === false ? [] : json_decode($bruto, true);
        if (!is_array($dados)) falha(400, 'Dados inválidos.');
    }
    responderJson(200, ('acao_' . $acao)($dados));
} catch (ErroApi $e) {
    responderJson($e->status, ['erro' => $e->getMessage()]);
} catch (PDOException $e) {
    error_log('APROVAÊ – erro de banco em ' . ($_GET['acao'] ?? '?') . ': ' . $e->getMessage());
    $info = $e->errorInfo[1] ?? 0;
    if ($info === 1062) responderJson(409, ['erro' => 'Esse registro já existe.']);
    if ($info === 1451) responderJson(409, ['erro' => 'Não dá para apagar: há outros registros ligados a este.']);
    if ($info === 1452) responderJson(422, ['erro' => 'Referência inválida.']);
    responderJson(500, ['erro' => 'Erro no servidor. Tente de novo em instantes.']);
} catch (Throwable $e) {
    error_log('APROVAÊ – erro em ' . ($_GET['acao'] ?? '?') . ': ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    responderJson(500, ['erro' => 'Erro no servidor. Tente de novo em instantes.']);
}
