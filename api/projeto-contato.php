<?php
/*
 * Mensagem da página de contato de um projeto (<projeto>/contato.html) → e-mail para o professor,
 * no mesmo formato e para o mesmo endereço da autoavaliação (config.php: PARA_EMAIL).
 * Não precisa de login e NÃO usa o banco de dados (não pesa no limite de conexões da hospedagem).
 * POST JSON { p, nome, vinculo, assunto, mensagem, email?, pagina?, site (campo-isca: tem de vir vazio) }
 * Proteção contra abuso: campo-isca + no máximo 5 mensagens por hora por endereço de rede.
 */
require __DIR__ . '/_base.php';
require __DIR__ . '/_email.php';
exigirMetodo('POST');

const PROJETOS_CONTATO = [
    'labquim' => 'LABQUIM – Laboratório Virtual', 'geomol' => 'GeoMol Quest', 'farm' => 'Farm Atômico',
    'nucleo' => 'NÚCLEO LAB', 'auraorganica' => 'Aura Orgânica', 'dadospauling' => 'Dados Pauling', 'domino' => 'Dominó Inorgânico', 'hidrocarbonetos' => 'Roletas dos Hidrocarbonetos', 'nitrogenadas_roletas' => 'RoletasLab 3D', 'dados_oxigenadas' => 'OxigenoDados 3D', 'dados_nitrogenadas' => 'NitrogenoDados 3D', 'placas_oxigenadas' => 'PlacasLab 3D', 'roletas_nox' => 'Roletas do NOX', 'roletas_pauling' => 'Roletas Pauling Digital', 'dominox' => 'DOMINOX Digital', 'baralho_nox' => 'Baralho do NOX Digital', 'oxicartas' => 'OxiCartas', 'oxinomes' => 'OxiNomes', 'azonomes' => 'AzoNomes', 'azocartas' => 'AzoCartas', 'ludo_ligacoes' => 'Ludo das Ligações Químicas', 'radiolab' => 'RadioLab 3D',
    'roleta' => 'EletroGiro', 'probabilidade' => 'Roleta da Probabilidade', 'organica' => 'OrganiLab 3D',
    'separalab' => 'SeparaLab 360°',
];

$in = entradaJson(20000);
if (trim((string)($in['site'] ?? '')) !== '') ok();   // robô preencheu o campo-isca: finge que enviou

$p = (string)($in['p'] ?? '');
if (!isset(PROJETOS_CONTATO[$p])) erro(422, 'Projeto inválido.');
$projeto  = PROJETOS_CONTATO[$p];
$nome     = texto($in['nome'] ?? '', 100);
$vinculo  = texto($in['vinculo'] ?? '', 60);
$assunto  = texto($in['assunto'] ?? '', 120);
$mensagem = mb_substr(trim((string)($in['mensagem'] ?? '')), 0, 1500);
$email    = trim((string)($in['email'] ?? ''));
$pagina   = texto($in['pagina'] ?? '', 300);
if (mb_strlen($nome) < 3) erro(422, 'Escreva seu nome.');
if (mb_strlen($mensagem) < 3) erro(422, 'Escreva a mensagem.');
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) erro(422, 'O e-mail para resposta não parece válido.');

// no máximo 5 mensagens por hora por endereço de rede (arquivo temporário, sem banco)
$arq = sys_get_temp_dir() . '/geptec_contato_' . substr(hash('sha256', 'contato|' . ipCliente()), 0, 24) . '.json';
$antes = array_filter((array)json_decode((string)@file_get_contents($arq), true), fn($t) => is_numeric($t) && $t > time() - 3600);
if (count($antes) >= 5) erro(429, 'Você já enviou várias mensagens nesta hora. Tente de novo mais tarde.');

$esc = fn($v) => htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$campos = [
    'Projeto' => $projeto, 'Nome' => $nome, 'Você é' => $vinculo, 'Assunto' => $assunto,
    'E-mail para resposta' => $email !== '' ? $email : '(não informado)', 'Mensagem' => $mensagem,
    'Enviado de' => $pagina, 'Data' => date('d/m/Y H:i'),
];
$linhas = ''; $n = 0;
foreach ($campos as $campo => $valor) {
    if ($valor === '') continue;
    $bg = ++$n % 2 ? '#f3f6fb' : '#ffffff';
    $linhas .= "<tr style='background:$bg'><th align='left' valign='top' style='padding:8px 10px;color:#0d3b66;width:38%'>"
             . $esc($campo) . "</th><td style='padding:8px 10px'>" . nl2br($esc($valor)) . '</td></tr>';
}
$corpo = "<div style='font-family:Segoe UI,Arial,sans-serif;color:#10213a'>
  <h2 style='color:#0d3b66;margin:0 0 4px'>✉️ Contato – " . $esc($projeto) . "</h2>
  <p style='margin:0 0 12px;color:#5d6e85'>GEPTEC · IFAL Campus Batalha · mensagem enviada pela página de contato do projeto</p>
  <table cellspacing='0' style='border-collapse:collapse;border:1px solid #e3e9f2;font-size:14px;width:100%'>$linhas</table>
  <p style='color:#5d6e85;font-size:12px'>" . ($email !== '' ? 'Para responder, use “Responder”: a resposta vai para o e-mail informado.' : 'A pessoa não informou e-mail para resposta.') . "</p>
</div>";

$cfg = configEmail();
if (!$cfg) erro(503, 'O envio de e-mail não está configurado no servidor.');
$ok = enviarEmail($cfg['PARA_EMAIL'], $cfg['PARA_NOME'], "Contato – $projeto – $nome" . ($assunto !== '' ? " ($assunto)" : ''), $corpo, $email !== '' ? $email : null, $nome);
if (!$ok) erro(502, 'Não foi possível enviar agora. Tente de novo em instantes.');

$antes[] = time();
@file_put_contents($arq, json_encode(array_values($antes)), LOCK_EX);
ok(['enviado' => true]);
