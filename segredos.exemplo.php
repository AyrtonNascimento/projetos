<?php
/*
 * Senhas do banco de dados e do administrador do painel.
 *
 * 1. Copie este arquivo para "segredos.php" (raiz de projetos/, ao lado do config.php).
 * 2. Preencha os valores.
 * 3. O segredos.php NÃO vai para o GitHub (está no .gitignore), porque o
 *    repositório é público e o banco guarda dados pessoais dos alunos.
 *    Envie-o para o servidor pelo Gerenciador de Arquivos da Hostinger.
 */
return [
    'DB_HOST' => 'srv1528.hstgr.io',   // no servidor da Hostinger também pode ser 'localhost'
    'DB_NAME' => 'NOME_DO_BANCO',
    'DB_USER' => 'USUARIO_DO_BANCO',
    'DB_PASS' => 'SENHA_DO_BANCO',

    // Conta do administrador do painel (admin/). É criada sozinha no primeiro acesso.
    'ADMIN_EMAIL' => 'ayrthon.matheus@gmail.com',
    'ADMIN_SENHA' => 'SENHA_DO_ADMIN',

    // Endereço público dos jogos (vai no link de "esqueci minha senha")
    'SITE_URL' => 'https://institutoidv.org/geptec',

    // Opcional · Estúdio 3D: transforma uma foto em modelo 3D por IA (https://www.meshy.ai, plano pago).
    // Sem a chave, o resto do Estúdio funciona normalmente.
    // 'MESHY_CHAVE' => 'msy_...',
];
