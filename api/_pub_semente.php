<?php
/*
 * GEPTEC Publicações — carga inicial (roda uma vez, quando o banco do módulo ainda está vazio).
 * Só entra o que já é público e conferível: categorias, as publicações já cadastradas no site do grupo,
 * o artigo da pasta publicacoes/pdf (licença CC BY 4.0, conferida no Crossref) e os 8 produtos educacionais no ar.
 * Os trechos do artigo são literais e indicam a página. Autoria individual dos jogos: não informada.
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_pub_semente.php') { http_response_code(404); exit; }

function pubSemear(PDO $pdo): void {
    if ((int)$pdo->query('SELECT COUNT(*) FROM pub_categorias')->fetchColumn() > 0) return;
    $pdo->beginTransaction();

    $cat = []; $ordem = 0;
    foreach (PUB_CATEGORIAS as [$grupo, $icone, $filhas]) {
        $pai = pubInsere('pub_categorias', ['nome' => $grupo, 'icone' => $icone, 'ordem' => $ordem++]);
        foreach ($filhas as [$nome, $nat]) $cat[$nome] = pubInsere('pub_categorias', ['pai_id' => $pai, 'nome' => $nome, 'icone' => $icone, 'natureza' => $nat, 'ordem' => $ordem++]);
    }

    $autor = function (string $nome, array $extra = []): int {
        $a = pubUm('SELECT id FROM pub_autores WHERE nome = ?', [$nome]);
        return $a ? (int)$a['id'] : pubInsere('pub_autores', ['nome' => $nome] + $extra);
    };
    $item = function (array $d, array $autores, string $nota) use ($autor): int {
        $id = pubInsere('pub_itens', $d + ['slug' => pubSlugLivre($d['titulo']), 'status' => 'publicado', 'publicado_em' => date('Y-m-d H:i:s')]);
        foreach (array_values($autores) as $n => $a) pubFaz('INSERT IGNORE INTO pub_item_autor (item_id, autor_id, ordem) VALUES (?, ?, ?)', [$id, $autor(...$a), $n + 1]);
        pubAudita($id, 'carga inicial', $nota);
        return $id;
    };

    // ---------- o artigo da pasta publicacoes/pdf ----------
    $s = pjs((string)@file_get_contents(__DIR__ . '/_pub_semente.json'));
    if ($s) {
        $id = $item([
            'titulo' => 'Jogos digitais educacionais: o que as dissertações e teses dizem?', 'categoria_id' => $cat['Revisões de literatura'], 'situacao' => 'periodico',
            'data_pub' => '2024-08-30', 'resumo' => $s['resumo'], 'descricao' => 'Revisão sistemática das dissertações e teses da BDTD (2012–2022) sobre jogos digitais no ensino de Química.',
            'palavras' => 'BDTD; Conceitos Químicos; Ensino de Química; Jogos Digitais Educacionais', 'doi' => '10.31692/2595-2498.v7i2.332', 'issn' => '2595-2498', 'licenca' => 'CC BY 4.0',
            'niveis' => 'Ensino Superior|Pós-graduação|Formação de professores', 'linhas' => '1,4', 'dados' => pjt($s['dados']), 'ia_autorizada' => 1,
        ], [['Ayrton Matheus da Silva Nascimento', ['orcid' => '0000-0001-7856-1631', 'vinculo' => 'membro', 'instituicao' => 'IFAL – Campus Batalha']], ['Bruno Silva Leite', ['instituicao' => 'UFRPE']]],
            'Metadados conferidos no PDF e no Crossref. Artigo de acesso aberto (CC BY 4.0). Produção anterior à criação do grupo. Conferências editoriais do portal ainda não registradas.');
        $st = $pdo->prepare('INSERT INTO pub_paginas (item_id, pagina, rotulo, texto) VALUES (?, ?, ?, ?)');
        foreach ($s['paginas'] as $p) $st->execute([$id, $p['p'], $p['rotulo'], $p['texto']]);
        $pdf = glob(dirname(__DIR__) . '/publicacoes/pdf/*AYRTON*.pdf')[0] ?? '';
        if ($pdf !== '') pubGuardarArquivo($id, $pdf, 'jogos-digitais-educacionais-dissertacoes-e-teses.pdf', 'application/pdf',
            ['titulo' => 'Artigo completo (PDF)', 'publico' => 1, 'origem' => 'IJET-PDVL, v. 7, n. 2, 2024. CC BY 4.0.']);
        // rascunho em linguagem simples: só aparece no portal depois que a equipe revisar e aprovar
        $blocos = [];
        foreach ($s['entenda'] as $k => $b) $blocos[] = ['campo' => $k, 'titulo' => PUB_CAMPOS['entenda']['campos'][$k][0], 'texto' => $b['t'], 'natureza' => 'sintese', 'pagina' => $b['p']];
        pubInsere('pub_materiais', ['item_id' => $id, 'tipo' => 'entenda', 'titulo' => 'Entenda a pesquisa', 'publico' => 'Comunidade externa', 'origem' => 'ia', 'dados' => pjt(['blocos' => $blocos])]);
    }

    // ---------- publicações já cadastradas no editor do site ----------
    $l = $pdo->query("SELECT dados FROM site_conteudo WHERE chave = 'geptec'")->fetch();
    $de = ['Artigo' => ['Artigos em periódicos', 'periodico'], 'Livro ou capítulo' => ['Livros completos', 'periodico'], 'Trabalho em anais' => ['Trabalhos completos em anais', 'anais'], 'Trabalho técnico' => ['Relatórios técnico-científicos', 'outro'],
        'Software ou jogo' => ['Softwares educacionais', 'outro'], 'Material didático' => ['Recursos educacionais abertos', 'outro'], 'Dissertação ou tese' => ['Dissertações', 'defendido'], 'Orientação' => ['Trabalhos de conclusão de curso', 'defendido'], 'Produção cultural' => ['Produções audiovisuais', 'outro']];
    foreach (array_slice(pjs($l['dados'] ?? '')['publicacoes'] ?? [], 0, 3000) as $p) {
        if (empty($p['titulo']) || pubData($p['data'] ?? '') === '' || pubUm('SELECT id FROM pub_itens WHERE titulo = ?', [$p['titulo']])) continue;
        [$c, $sit] = $de[$p['tipo'] ?? ''] ?? ['Recursos educacionais abertos', 'outro'];
        $aut = array_map(fn($n) => [mb_substr($n, 0, 160)], array_slice(array_filter(array_map('trim', explode(';', (string)($p['autores'] ?? '')))), 0, 40));
        $item(['titulo' => $p['titulo'], 'categoria_id' => $cat[$c], 'situacao' => $sit, 'data_pub' => $p['data'], 'linhas' => pubLinhas($p['linhas'] ?? []), 'doi' => pubDoi($p['link'] ?? ''),
            'dados' => pjt(pubDados(['biblio' => ['veiculo' => $p['veiculo'] ?? '', 'url' => $p['link'] ?? '']]))], $aut, 'Trazida do editor da página do GEPTEC. Conferir a categoria: o cadastro antigo tinha menos tipos.');
    }

    // ---------- produtos educacionais no ar (fichas do GEPTEC Valida) ----------
    if (!defined('V_PRODUTOS')) require_once __DIR__ . '/_valida.php';
    $no_ar = ['roleta' => '2026-12-08', 'labquim' => '2026-12-08', 'auraorganica' => '2026-12-09', 'geomol' => '2026-12-10', 'dadospauling' => '2026-12-10', 'farm' => '2026-12-10', 'nucleo' => '2026-12-11', 'probabilidade' => '2026-12-08'];
    $de = ['Jogo digital' => 'Jogos digitais', 'Laboratório virtual' => 'Laboratórios virtuais', 'Realidade aumentada e virtual' => 'Realidade aumentada', 'Plataforma educacional' => 'Plataformas digitais', 'Simulador' => 'Simuladores'];
    foreach (V_PRODUTOS as [$vid, $nome, $pasta, , $sub, $linhas, $desc]) {
        $f = V_FICHAS[$vid] ?? [];
        if (!isset($no_ar[$vid])) continue;
        $link = $f['link'] ?? "https://institutoidv.org/geptec/$pasta/";
        $niveis = [];
        foreach (['ensino médio' => 'Ensino Médio', 'técnico' => 'Educação Profissional e Tecnológica', 'superior' => 'Ensino Superior'] as $k => $n) if (str_contains(mb_strtolower($f['nivel'] ?? ''), $k)) $niveis[] = $n;
        $item(['titulo' => $nome, 'categoria_id' => $cat[$de[$sub] ?? 'Plataformas digitais'], 'situacao' => 'desenvolvimento', 'data_pub' => $no_ar[$vid], 'resumo' => $f['descricao'] ?? $desc, 'descricao' => $desc,
            'palavras' => implode('; ', array_filter([$f['area'] ?? '', $sub])), 'niveis' => implode('|', $niveis), 'linhas' => $linhas, 'valida_id' => $vid, 'acessib' => 'contraste,fonte', 'ia_autorizada' => 1,
            'dados' => pjt(pubDados([
                'biblio' => ['instituicao' => 'IFAL – Campus Batalha', 'area' => $f['area'] ?? '', 'idioma' => 'Português', 'url' => $link],
                'pedagogico' => ['objetivos' => $f['objetivos'] ?? '', 'publico' => $f['publico'] ?? ''],
                'jogo' => ['conteudos' => $f['conteudos'] ?? '', 'jogadores' => $f['jogadores'] ?? '', 'tempo' => $f['tempo'] ?? '', 'materiais' => $f['recursos'] ?? '', 'jogar' => $link],
                'plataforma' => ['funcionalidades' => $f['descricao'] ?? '', 'acessar' => $link],
            ]))], [['GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência', ['vinculo' => 'coletivo', 'instituicao' => 'IFAL – Campus Batalha']]],
            'Ficha do GEPTEC Valida. Data: primeira publicação no site. Autoria coletiva do grupo: falta informar as pessoas.');
    }

    // ---------- modelos visuais institucionais (bloqueados: só o administrador muda) ----------
    foreach ([
        ['GEPTEC institucional', 'Todos os usos', ['fundo' => '#ffffff', 'faixa' => '#0d3b66', 'cor' => '#1f8a3b', 'texto' => '#191919', 'titulo' => '#0d3b66', 'fonte' => 'Nunito', 'estilo' => 'faixa']],
        ['Artigos científicos', 'Artigos científicos', ['fundo' => '#f3f5f9', 'faixa' => '#0d3b66', 'cor' => '#164e85', 'texto' => '#191919', 'titulo' => '#0d3b66', 'fonte' => 'Georgia', 'estilo' => 'lateral']],
        ['Jogos educacionais', 'Jogos educacionais', ['fundo' => '#fffaf0', 'faixa' => '#1f8a3b', 'cor' => '#f47230', 'texto' => '#191919', 'titulo' => '#14532d', 'fonte' => 'Nunito', 'estilo' => 'blocos']],
        ['Experimentos', 'Experimentos', ['fundo' => '#f0fbf8', 'faixa' => '#0b6b57', 'cor' => '#00b894', 'texto' => '#16302a', 'titulo' => '#0b5a49', 'fonte' => 'Nunito', 'estilo' => 'faixa']],
        ['Alto contraste', 'Materiais acessíveis', ['fundo' => '#000000', 'faixa' => '#000000', 'cor' => '#ffd400', 'texto' => '#ffffff', 'titulo' => '#ffd400', 'fonte' => 'Verdana', 'estilo' => 'lateral']],
        ['Noite', 'Resultados de pesquisas', ['fundo' => '#0b2239', 'faixa' => '#06182a', 'cor' => '#4ade80', 'texto' => '#eef4fa', 'titulo' => '#ffffff', 'fonte' => 'Nunito', 'estilo' => 'blocos']],
    ] as [$n, $uso, $d]) pubInsere('pub_templates', ['nome' => $n, 'uso' => $uso, 'dados' => pjt($d), 'bloqueado' => 1]);

    $pdo->commit();
    cacheApagar('pub_catalogo');
}
