<?php
/*
 * Formulário público "Escolha da linha de pesquisa" (formulariogeptec/formulario.html).
 * Não exige login. Grava em inscricoes_linhas e avisa a coordenação por e-mail.
 *
 * POST JSON: { nome, email, telefone, vinculo, titulacao, curso, lattes, orcid,
 *              linhas:[1..5], principal, disponibilidade, experiencia, interesse,
 *              consentimento:true, site:"" (armadilha anti-robô, deve vir vazio) }
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_email.php';
exigirMetodo('POST');
$in = entradaJson(30000);

const LINHAS_GEPTEC = [
    1 => 'Tecnologias Educacionais e Jogos',
    2 => 'Cultura Maker e Fabricação Digital',
    3 => 'Experimentação Científica e Tecnológica',
    4 => 'Recursos Didáticos e Inovação Pedagógica',
    5 => 'Tecnologias Aplicadas às Ciências Agrárias, Agroindustriais e Veterinárias',
];

// robôs preenchem o campo escondido: finge sucesso e não grava nada
if (trim((string)($in['site'] ?? '')) !== '') ok(['id' => 0]);

$nome  = texto($in['nome'] ?? '', 120);
$email = mb_strtolower(texto($in['email'] ?? '', 160));
$vinculo = texto($in['vinculo'] ?? '', 80);
$curso = texto($in['curso'] ?? '', 160);
$interesse = mb_substr(trim((string)($in['interesse'] ?? '')), 0, 2000);

if (count(preg_split('/\s+/u', $nome)) < 2) erro(422, 'Informe seu nome completo.');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro(422, 'E-mail inválido.');
if ($vinculo === '') erro(422, 'Informe seu vínculo.');
if (mb_strlen($curso) < 2) erro(422, 'Informe seu curso ou instituição.');
if (mb_strlen($interesse) < 10) erro(422, 'Conte um pouco sobre seu interesse.');
if (($in['consentimento'] ?? false) !== true) erro(422, 'É preciso concordar com o uso dos dados.');

$linhas = array_values(array_unique(array_filter(array_map('intval', (array)($in['linhas'] ?? [])), fn($n) => isset(LINHAS_GEPTEC[$n]))));
sort($linhas);
if (!$linhas) erro(422, 'Marque pelo menos uma linha de pesquisa.');
$principal = (int)($in['principal'] ?? 0);
if (!in_array($principal, $linhas, true)) $principal = $linhas[0];

$lattes = texto($in['lattes'] ?? '', 200);
if ($lattes !== '' && !preg_match('#^https?://\S+$#i', $lattes)) erro(422, 'Endereço do Lattes inválido.');
$orcid = strtoupper(preg_replace('#^https?://orcid\.org/#i', '', texto($in['orcid'] ?? '', 60)));
if ($orcid !== '' && !preg_match('/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/', $orcid)) erro(422, 'ORCID inválido.');

// no máximo 5 envios por hora do mesmo IP
if (limiteEstourado('insc' . ipCliente(), 5, 60)) erro(429, 'Muitos envios seguidos. Tente de novo mais tarde.');

$dados = [
    'telefone'        => texto($in['telefone'] ?? '', 30),
    'titulacao'       => texto($in['titulacao'] ?? '', 60),
    'disponibilidade' => texto($in['disponibilidade'] ?? '', 40),
    'experiencia'     => texto($in['experiencia'] ?? '', 80),
];

$pdo = db();
$pdo->prepare('INSERT INTO inscricoes_linhas (nome, email, telefone, vinculo, titulacao, curso, lattes, orcid, linhas, principal, disponibilidade, experiencia, interesse, consentimento)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())')
    ->execute([$nome, $email, $dados['telefone'], $vinculo, $dados['titulacao'], $curso, $lattes, $orcid,
               implode(',', $linhas), $principal, $dados['disponibilidade'], $dados['experiencia'], $interesse]);
$id = (int)$pdo->lastInsertId();

/* e-mail para a coordenação */
$emailOk = false;
if ($cfg = configEmail()) {
    $esc = fn($v) => htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $txtLinhas = implode("\n", array_map(fn($n) => "Linha $n – " . LINHAS_GEPTEC[$n] . ($n === $principal ? ' (principal)' : ''), $linhas));
    $campos = [
        'Nome' => $nome, 'E-mail' => $email, 'Telefone' => $dados['telefone'], 'Vínculo' => $vinculo,
        'Titulação' => $dados['titulacao'], 'Curso / instituição' => $curso, 'Lattes' => $lattes, 'ORCID' => $orcid,
        'Linhas de Pesquisa' => $txtLinhas, 'Disponibilidade' => $dados['disponibilidade'],
        'Experiência' => $dados['experiencia'], 'Interesse' => $interesse,
    ];
    $tr = ''; $i = 0;
    foreach ($campos as $c => $v) {
        if ($v === '') continue;
        $bg = ++$i % 2 ? '#f3f6fb' : '#ffffff';
        $tr .= "<tr style='background:$bg'><th align='left' valign='top' style='padding:8px 10px;color:#0d3b66;width:32%'>" . $esc($c)
             . "</th><td style='padding:8px 10px'>" . nl2br($esc($v)) . '</td></tr>';
    }
    $corpo = "<div style='font-family:Segoe UI,Arial,sans-serif;color:#10213a'>
      <h2 style='color:#0d3b66;margin:0 0 4px'>🔬 Nova escolha de linha de pesquisa</h2>
      <p style='margin:0 0 12px;color:#5d6e85'>GEPTEC · IFAL Campus Batalha · inscrição nº $id</p>
      <table cellspacing='0' style='border-collapse:collapse;border:1px solid #e3e9f2;font-size:14px;width:100%'>$tr</table>
    </div>";
    $assunto = "GEPTEC – Linha $principal – $nome";
    $emailOk = enviarEmail($cfg['PARA_EMAIL'], $cfg['PARA_NOME'], $assunto, $corpo, $email, $nome);
}

ok(['id' => $id, 'email' => $emailOk ? 'enviado' : 'falhou']);
