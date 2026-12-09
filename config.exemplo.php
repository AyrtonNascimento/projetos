<?php
/*
 * Configuração do envio de e-mail (PHPMailer / SMTP Hostinger).
 *
 * 1. Copie este arquivo para "config.php" (na raiz de projetos/, junto com PHPMailer/).
 * 2. Preencha a senha do e-mail em SMTP_PASS.
 * 3. NÃO publique o config.php em repositórios nem compartilhe a senha.
 */
return [
    'SMTP_HOST'   => 'smtp.hostinger.com',
    'SMTP_PORT'   => 587,                       // 587 = STARTTLS
    'SMTP_USER'   => 'ayrton.nascimento@institutoidv.org',
    'SMTP_PASS'   => 'COLOQUE_A_SENHA_AQUI',
    'FROM_NAME'   => 'GEPTEC · IFAL Campus Batalha',

    // Para quem as autoavaliações são enviadas (fixo no servidor, o aluno não escolhe).
    'PARA_EMAIL'  => 'ayrton.nascimento@institutoidv.org',
    'PARA_NOME'   => 'Prof. Ayrton',
];
