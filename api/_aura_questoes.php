<?php
/*
 * Aura Orgânica · banco de questões COM GABARITO.
 * Fica só no servidor (arquivos que começam com "_" são bloqueados pelo .htaccess da api/):
 * o navegador recebe as questões sem a resposta certa.
 *
 * Campos: q (enunciado, pode ter <sub>), img (arquivo em auraorganica/), alt, a (alternativas),
 *         c (índice da correta), t (tema = função orgânica, usado nos gráficos).
 * A ordem importa: o índice define o nível (0–9 Iniciante, 10–19 Intermediário,
 * 20–29 Avançado, 30–39 Mestre) e o valor em Aura (AURA_NIVEIS).
 */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_aura_questoes.php') { http_response_code(404); exit; }

const AURA_NIVEIS = [
    10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    150, 200, 250, 300, 350, 400, 450, 500, 600, 750,
    1000, 1250, 1500, 1750, 2000, 2500, 3000, 3500, 4000, 4500,
    5000, 5500, 6000, 7000, 7500, 8000, 8500, 9000, 9500, 10000,
];

function auraNivel(int $i): string {
    return $i < 10 ? 'Iniciante' : ($i < 20 ? 'Intermediário' : ($i < 30 ? 'Avançado' : 'Mestre'));
}
function auraPontos(int $i): int { return AURA_NIVEIS[$i] ?? 10; }

function auraQuestoes(): array {
    return [
        ['t' => 'Fenol', 'q' => 'Sobre a definição estrutural dos fenóis, assinale a afirmação verdadeira:',
         'a' => ['Quando a hidroxila está ligada ao cicloexano, trata-se de um fenol.', 'No fenol, o grupo hidroxila está ligado diretamente ao carbono sp do anel aromático.', 'No fenol, o grupo hidroxila está ligado diretamente ao carbono sp² do anel aromático.', 'Os fenóis são classificados quimicamente como álcoois terciários alifáticos.', 'O grupo hidroxila nos fenóis está ligado a cadeias carbônicas saturadas abertas.'], 'c' => 2],
        ['t' => 'Álcool', 'img' => 'p2.xilitol.png', 'alt' => 'Estrutura do Xilitol',
         'q' => 'O xilitol é um adoçante natural de poder adoçante semelhante ao da sacarose, mas menos calórico, cuja fórmula molecular apresenta 5 carbonos. Qual é sua fórmula molecular e função orgânica?',
         'a' => ['C<sub>5</sub>H<sub>10</sub>O<sub>5</sub> e álcool', 'C<sub>5</sub>H<sub>12</sub>O<sub>5</sub> e ácido carboxílico', 'C<sub>5</sub>H<sub>12</sub>O<sub>5</sub> e álcool', 'C<sub>5</sub>H<sub>12</sub>O<sub>5</sub> e éster', 'C<sub>7</sub>H<sub>5</sub>O<sub>5</sub> e álcool'], 'c' => 2],
        ['t' => 'Fenol', 'img' => 'P3.png', 'alt' => 'Estruturas químicas',
         'q' => 'Resíduos de defensivos agrícolas depositados incorretamente no solo frequentemente apresentam o pentaclorofenol e o hexaclorobenzeno. Qual alternativa conceitua corretamente a função fenol presente nestes compostos?',
         'a' => ['Presença de oxidrila (-OH) ligada a carbono saturado em cadeia ramificada.', 'Presença de hidroxila ligada diretamente a um anel aromático.', 'Presença de carboxila terminal em cadeia aromática polinuclear.', 'Presença de ponte de oxigênio entre dois radicais alquila.', 'Presença de grupo carbonila ligado a hidrogênio.'], 'c' => 1],
        ['t' => 'Álcool', 'q' => 'Um composto orgânico possui 7 átomos de carbono, cadeia aberta, ramificada e insaturada, com duas ligações duplas conjugadas (4 carbonos sp², nenhum sp e os demais sp³) e uma única hidroxila, ligada a carbono primário. Segundo as regras da IUPAC, seu nome oficial é:',
         'a' => ['2,2-dimetil-pent-3-in-1-ol', '3-metil-hex-2-en-2-ol', '2-metil-hex-3,4-dien-2-ol', '3-metil-hex-2,4-dien-1-ol', '3-metil-pent-1,4-dien-3-ol'], 'c' => 3],
        ['t' => 'Álcool', 'q' => 'Nas estruturas de substâncias orgânicas complexas que atuam como princípios ativos naturais, a identificação rápida de grupamentos é vital. Se uma molécula apresenta o grupo funcional característico -OH ligado a carbono saturado alifático, temos a função:',
         'a' => ['Fenol', 'Álcool', 'Éter', 'Cetona', 'Aldeído'], 'c' => 1],
        ['t' => 'Álcool', 'img' => 'P6.png', 'alt' => 'Estrutura do Glicerol',
         'q' => 'O glicerol (propanotriol) está presente em animais e plantas, formando triglicerídeos. Analisando o glicerol, qual das seguintes afirmações está correta?',
         'a' => ['É classificado como álcool e apresenta três hidroxilas em sua estrutura.', 'Possui 3 carbonos unidos estritamente por dupla ligação covalente.', 'Não possui nenhum átomo de hidrogênio em sua molécula.', 'Trata-se de um ácido carboxílico tricínico.', 'Apresenta uma função éter cíclico principal.'], 'c' => 0],
        ['t' => 'Funções mistas', 'img' => 'P7.png', 'alt' => 'Estrutura do Eugenol',
         'q' => 'O cravo-da-índia possui como princípio ativo o eugenol. Sobre o eugenol, é correto afirmar que:',
         'a' => ['Apresenta fórmula molecular C<sub>8</sub>H<sub>12</sub>O<sub>2</sub>.', 'Apresenta as funções éter e fenol em sua estrutura.', 'Possui exclusivamente ligações sigma sem nenhuma ligação pi.', 'Sua cadeia carbônica principal é fechada alicíclica saturada.', 'Apresenta 5 carbonos hibridizados em sp.'], 'c' => 1],
        ['t' => 'Propriedades', 'img' => 'P8.png', 'alt' => 'Modelos moleculares',
         'q' => 'Em estudos termoquímicos de combustão completa de compostos orgânicos oxigenados e hidrocarbonetos, qual classe de substâncias tende a consumir menor quantidade de oxigênio proporcionalmente por mol devido ao seu grau de oxidação prévio?',
         'a' => ['Alcanos', 'Alcenos', 'Ácidos carboxílicos / compostos altamente oxigenados', 'Alcinos de cadeia longa', 'Hidrocarbonetos aromáticos simples'], 'c' => 2],
        ['t' => 'Funções mistas', 'img' => 'P9.png', 'alt' => 'Estrutura da Sacarose',
         'q' => 'A sacarose (C<sub>12</sub>H<sub>22</sub>O<sub>11</sub>), açúcar de mesa, é formada por glicose e frutose. Com base em suas estruturas moleculares típicas de carboidratos, as funções orgânicas predominantes presentes na molécula de sacarose são:',
         'a' => ['Álcool e fenol', 'Álcool e éter (óxido de anel/ligação glicosídica)', 'Álcool e cetona pura', 'Cetona e ácido carboxílico', 'Éter e aldeído livre'], 'c' => 1],
        ['t' => 'Éter', 'img' => 'P10.png', 'alt' => 'Estruturas de Fenol, Éter e Clorofórmio',
         'q' => 'Historicamente, substâncias como o fenol (ácido carbólico), o éter comum e o clorofórmio marcaram a evolução da medicina cirúrgica. Sobre o éter comum (etoxietano), é correto afirmar que:',
         'a' => ['Apresenta forte caráter ácido em solução aquosa diluída.', "Possui o oxigênio ligado entre dois radicais carbônicos (R-O-R').", 'Apresenta ligações de hidrogênio intermoleculares intensas entre suas próprias moléculas.', 'Deriva diretamente da desidratação intermolecular de ácidos carboxílicos.', 'Reage violentamente formando sais e água.'], 'c' => 1],

        ['t' => 'Ácido carboxílico', 'img' => 'P11.png', 'alt' => 'Polimerização do Poliéster Lactomer',
         'q' => 'Analisando a polimerização do poliéster Lactomer™ usado em suturas cirúrgicas absorvíveis, os compostos precursores possuem grupamentos funcionais bem definidos, destacando-se a presença conjunta de:',
         'a' => ['Álcool e ácido carboxílico', 'Aldeído e cetona', 'Éter e amina secundária', 'Fenol e cloreto de acila', 'Somente ligações duplas isoladas'], 'c' => 0],
        ['t' => 'Éster', 'img' => 'P12.png', 'alt' => 'Reação de Esterificação de Fischer',
         'q' => 'Na síntese do óleo essencial de banana (acetato de isoamila) via esterificação de Fischer, os reagentes clássicos empregados pertencem a quais funções orgânicas?',
         'a' => ['Álcool e ácido carboxílico', 'Éter e aldeído', 'Cetona e fenol', 'Hidrocarboneto e amida', 'Aldeído e álcool secundário'], 'c' => 0],
        ['t' => 'Cetona', 'img' => 'P13.png', 'alt' => 'Estrutura do Forbol',
         'q' => 'A árvore da morte (Mancenilheira) contém forbol, uma substância perigosa. Identifique um dos grupamentos funcionais presentes na molécula de forbol:',
         'a' => ['Função fenol e carbonila aromática', 'Função cetona e grupamento hidroxila (álcool)', 'Função aldeído livre e éter crown', 'Função ácido carboxílico e amina primária', 'Função nitrocomposto alifático'], 'c' => 1],
        ['t' => 'Funções mistas', 'img' => 'P14.png', 'alt' => 'Estrutura da Microcistina LR',
         'q' => "A microcistina LR é uma cianotoxina perigosa presente em corpos d'água. As funções orgânicas principais identificadas em sua estrutura complexa incluem:",
         'a' => ['Éter, amida terciária e ácido carboxílico', 'Álcool, amida primária e éter', 'Aldeído, cetona e éster', 'Fenol, amina e cloreto de acila', 'Éter, tiol e ácido sulfônico'], 'c' => 0],
        ['t' => 'Funções mistas', 'img' => 'P15.png', 'alt' => 'Especiarias e estruturas',
         'q' => 'As especiarias como anis-estrelado, canela e cravo-da-índia contêm compostos aromáticos característicos. Analisando o anetol, o eugenol e o cinamaldeído, quais funções oxigenadas destacam-se globalmente nesses óleos essenciais?',
         'a' => ['Aldeído, éter e fenol','Apenas ácidos carboxílicos e aminas', 'Somente hidrocarbonetos saturados', 'Cetonas alifáticas de cadeia curta', 'Ésteres inorgânicos e nitrilas'], 'c' => 0],
        ['t' => 'Éster', 'img' => 'P16.png', 'alt' => 'Feromônios das abelhas',
         'q' => 'Os feromônios das abelhas (composto de trilha e composto de alarme) diferem pelas suas estruturas e funções orgânicas. As funções que caracterizam respectivamente o feromônio de trilha (com álcool) e o de alarme (com éster) são:',
         'a' => ['Álcool e éster', 'Aldeído e cetona', 'Éter e hidrocarboneto', 'Enol e ácido carboxílico', 'Ácido carboxílico e amida'], 'c' => 0],
        ['t' => 'Ácido carboxílico', 'img' => 'P18.png', 'alt' => 'Estruturas do Androstenol e Copulina',
         'q' => 'Nos seres humanos, substâncias como o androstenol e a copulina atuam como feromônios. As funções orgânicas oxigenadas presentes em ambas as estruturas são, respectivamente:',
         'a' => ['Fenol e ácido carboxílico', 'Álcool e ácido carboxílico', 'Álcool e aldeído', 'Álcool e cetona', 'Fenol e éster'], 'c' => 1],
        ['t' => 'Éster', 'q' => 'O ácido butanoico possui um odor extremamente desagradável (manteiga rançosa, chulé), mas ao reagir com etanol forma um éster com agradável aroma de abacaxi. O nome oficial desse éster aromático formado é:',
         'a' => ['Etanoato de butila', 'Butanoato de etila', 'Propanoato de metila', 'Metanoato de propila', 'Etanoato de metila'], 'c' => 1],
        ['t' => 'Aldeído', 'img' => 'P20.png', 'alt' => 'Estrutura da Vanilina',
         'q' => 'A vanilina é o principal componente do aroma de baunilha. Em sua estrutura química, observam-se simultaneamente os grupos funcionais das seguintes funções químicas:',
         'a' => ['Cetona, éster e fenol', 'Fenol, aldeído e éter', 'Álcool, cetona e éter', 'Ácido carboxílico, álcool e aldeído', 'Éter, cetona e amina'], 'c' => 1],
        ['t' => 'Éster', 'img' => 'P21.png', 'alt' => 'Exemplos de anestésicos locais - Eugenol e Benzocaína',
         'q' => 'Para extração de dentes, utilizam-se anestésicos locais como o eugenol e a benzocaína. Analisando a benzocaína, constata-se a presença de um grupo funcional amina conjugado com um grupamento típico de qual função oxigenada?',
         'a' => ['Álcool terciário', 'Éster', 'Aldeído aromático', 'Ácido carboxílico livre', 'Éter cíclico'], 'c' => 1],

        ['t' => 'Aldeído', 'img' => 'P22.png', 'alt' => 'Reação da Glicação e Hemoglobina Glicada',
         'q' => 'A hemoglobina glicada é um parâmetro sanguíneo importante. Na reação de glicação, o grupamento funcional presente na molécula de glicose (cadeia aberta) que reage com a hemoglobina pertence à função:',
         'a' => ['Amina', 'Álcool', 'Cetona', 'Aldeído', 'Ácido carboxílico'], 'c' => 3],
        ['t' => 'Ácido carboxílico', 'q' => 'Uma substância orgânica pura que apresenta fórmula molecular C<sub>2</sub>H<sub>4</sub>O<sub>2</sub> pode pertencer a quais funções orgânicas oxigenadas isoméricas entre si?',
         'a' => ['Apenas éter e álcool', 'Ácido carboxílico ou éster (metanoato de metila / ácido etanoico)', 'Apenas aldeído e cetona', 'Fenol e álcool aromático', 'Dióis vicinais abertos'], 'c' => 1],
        ['t' => 'Éster', 'img' => 'P24.png', 'alt' => 'Estrutura do Propionato de Drostanolona - Masteron',
         'q' => 'O propionato de drostanolona é um esteroide anabolizante (Masteron) muito discutido em exames antidoping no esporte. Sua molécula apresenta qual função oxigenada principal na cadeia esteroide?',
         'a' => ['Função éster e função cetona', 'Função ácido carboxílico livre', 'Função álcool primário isolado', 'Função aldeído terminal', 'Função éter simétrico'], 'c' => 0],
        ['t' => 'Ácido carboxílico', 'q' => 'O acúmulo do ácido 3-metilbutanoico no organismo humano pode gerar transtornos metabólicos. Assinale a alternativa que descreve a estrutura correta desse ácido carboxílico ramificado:',
         'a' => ['Uma cadeia pentanoica com insaturação na ponta', 'Um ácido carboxílico com 5 carbonos totais e uma ramificação metil na posição 3', 'Um aldeído com grupo carbonila na extremidade', 'Um álcool secundário com 4 carbonos', 'Uma cetona cíclica oxigenada'], 'c' => 1],
        ['t' => 'Éster', 'img' => 'P25.png', 'alt' => 'Estrutura da Fenolftaleína',
         'q' => 'Na estrutura da fenolftaleína, indicador ácido-base clássico, além da função fenol, identifica-se outro grupo funcional oxigenado característico de anéis lactonas/ésteres cíclicos:',
         'a' => ['Álcool livre', 'Éster (função éster / éster cíclico)', 'Aldeído alifático', 'Éter simples', 'Cetona alifática'], 'c' => 1],
        ['t' => 'Ácido carboxílico', 'img' => 'P26.png', 'alt' => 'Estrutura do Ácido Jiadifenoico C',
         'q' => 'O ácido jiadifenoico C é um potente antiviral de origem terpênica. A análise estrutural detalhada desse ácido revela a presença marcante de qual função oxigenada ácida principal?',
         'a' => ['Função ácido carboxílico (-COOH)', 'Função éster cíclico', 'Função álcool terciário', 'Função cetona conjugada', 'Função aldeído alifático'], 'c' => 0],
        ['t' => 'Éster', 'img' => 'P27.png', 'alt' => 'Fórmula estrutural plana do Ácido Acetilsalicílico',
         'q' => 'O Ácido Acetilsalicílico (AAS), princípio ativo da aspirina, possui fórmula molecular e grupos funcionais bem definidos. Quais são as funções oxigenadas presentes na molécula do AAS?',
         'a' => ['Apenas álcool e aldeído', 'Função éster e função ácido carboxílico', 'Função éter e cetona', 'Função fenol e amida', 'Apenas ácido carboxílico livre'], 'c' => 1],
        ['t' => 'Aldeído', 'img' => 'P28.png', 'alt' => 'Fórmula estrutural do citronelal e Planta de citronela',
         'q' => 'A substância natural citronelal, extraída da planta de citronela, possui comprovada eficiência como repelente natural de insetos. Em sua estrutura, encontram-se quais grupamentos funcionais oxigenados?',
         'a' => ['Aldeído e insaturação/dupla ligação', 'Ácido carboxílico e éster', 'Cetona e álcool terciário', 'Éter e fenol', 'Dióis vicinais'], 'c' => 0],
        ['t' => 'Propriedades', 'img' => 'P29.png', 'alt' => 'Estruturas de Linalol, Eugenol, Citronelal e Anetol',
         'q' => 'Comparando óleos essenciais como o linalol e o citronelal, as propriedades físicas e estruturais demonstram que tais compostos orgânicos voláteis possuem características marcantes, tais como:',
         'a' => ['Elevadas temperaturas de ebulição devido à volatilidade moderada e interações', 'Solubilidade estática infinita em qualquer proporção em água fria', 'Incapacidade total de sofrer oxidação a ácidos', 'Ausência absoluta de átomos de oxigênio em suas cadeias'], 'c' => 0],
        ['t' => 'Álcool', 'q' => 'Dada a nomenclatura oficial IUPAC para compostos hidroxilados, o 2,3-dimetil-hexan-2-ol pertence à classe dos:',
         'a' => ['Álcoois terciários', 'Álcoois secundários', 'Álcoois primários', 'Enóis conjugados', 'Fenóis substituídos'], 'c' => 0],

        ['t' => 'Fenol', 'q' => 'O composto 2,4-dimetil-fenol possui a hidroxila ligada diretamente a um anel aromático. Do ponto de vista de sua classificação, trata-se de um:',
         'a' => ['Álcool aromático', 'Fenol', 'Éter misto', 'Ácido orgânico', 'Aldeído aromático'], 'c' => 1],
        ['t' => 'Álcool', 'q' => 'Na nomenclatura de compostos oxigenados insaturados, o 3-metil-penten-2-ol-1 apresenta a hidroxila (-OH) primária alcoólica combinada com uma ligação dupla na posição:',
         'a' => ['2', '1', '3', '4', '5'], 'c' => 0],
        ['t' => 'Fenol', 'q' => 'Os antioxidantes adicionados a óleos e gorduras impedem sua rancificação. Certos antioxidantes fenólicos impedem reações radicalares agindo como doadores de átomos de hidrogênio através de seus grupos:',
         'a' => ['Hidroxila fenólica (-OH ligado ao anel benzênico)', 'Grupamentos éter alílico', 'Pontes de oxigênio epóxi', 'Radicais alquil livres', 'Funções cetônicas alifáticas'], 'c' => 0],
        ['t' => 'Éter', 'q' => 'Os radicais alcóxi derivam dos álcoois pela retirada do hidrogênio da hidroxila. A fórmula estrutural que representa corretamente o radical etóxi é:',
         'a' => ['CH<sub>3</sub>-O-', 'CH<sub>3</sub>-CH<sub>2</sub>-O-', 'CH<sub>3</sub>-CH<sub>2</sub>-CH<sub>2</sub>-O-', 'H<sub>3</sub>C-CO-', 'HO-CH<sub>2</sub>-'], 'c' => 1],
        ['t' => 'Cetona', 'q' => 'Na análise de cetonas alifáticas e cíclicas, a presença do grupo carbonila (>C=O) preso obrigatoriamente entre dois átomos de carbono caracteriza a função:',
         'a' => ['Aldeído', 'Cetona', 'Álcool', 'Ácido carboxílico', 'Éter'], 'c' => 1],
        ['t' => 'Aldeído', 'q' => 'O metanal (formol), solução aquosa de grande aplicação industrial e laboratorial, pertence à classe dos aldeídos por apresentar o grupamento carbonila situado:',
         'a' => ['Entre dois carbonos internos', 'Na extremidade da cadeia carbônica (-CHO)', 'Ligado diretamente a três radicais metila', 'Em anel aromático fechado', 'Em ponte com oxigênio etéreo'], 'c' => 1],
        ['t' => 'Ácido carboxílico', 'q' => 'Os ácidos carboxílicos caracterizam-se pela presença do grupamento carboxila. O ácido etanoico (ácido acético), principal componente do vinagre comercial, possui fórmula molecular:',
         'a' => ['C<sub>2</sub>H<sub>4</sub>O<sub>2</sub>', 'CH<sub>4</sub>O', 'C<sub>3</sub>H<sub>6</sub>O<sub>2</sub>', 'C<sub>2</sub>H<sub>6</sub>O', 'C<sub>4</sub>H<sub>8</sub>O<sub>2</sub>'], 'c' => 0],
        ['t' => 'Éster', 'q' => 'A reação de esterificação clássica entre um ácido carboxílico e um álcool, catalisada por meio ácido, produz como substâncias orgânicas principais:',
         'a' => ['Um éster e água', 'Um éter e gás hidrogênio', 'Uma cetona e gás carbônico', 'Um aldeído e água oxigenada', 'Um sal orgânico e amônia'], 'c' => 0],
        ['t' => 'Éter', 'q' => 'Dentre as funções oxigenadas abaixo, qual é praticamente neutra em água por não ter hidrogênio ligado ao oxigênio que possa ser liberado como H⁺, ao contrário dos ácidos carboxílicos e dos fenóis?',
         'a' => ['Álcool', 'Fenol', 'Éter', 'Enol instável', 'Hidroxiácido'], 'c' => 2],
        ['t' => 'Funções mistas', 'q' => 'Consolidando o estudo das funções oxigenadas para o ensino médio e cursos técnicos, a correta identificação dos grupos funcionais (hidroxila, carbonila, carboxila, alcóxi, etc.) permite ao profissional:',
         'a' => ['Compreender propriedades físicas, reatividade química e aplicações tecnológicas em fármacos e agroindústria', 'Apenas memorizar nomes históricos sem aplicação prática', 'Eliminar qualquer necessidade de controle analítico laboratorial', 'Substituir reações orgânicas por processos físicos de medida mecânica'], 'c' => 0],
    ];
}

/*
 * Moléculas para o visualizador 3D (estruturas do PubChem, pelo CID).
 * [rótulo, CID, quando]: 'antes' aparece com a questão aberta; 'depois' só na resolução,
 * porque o nome ou a estrutura entregaria a resposta.
 * CIDs conferidos no PubChem (título e fórmula) em 09/12/2026.
 */
function auraMoleculas(int $i): array {
    static $m = [
        0  => [['Fenol', 996, 'depois']],
        1  => [['Xilitol', 6912, 'antes']],
        2  => [['Pentaclorofenol', 992, 'antes'], ['Hexaclorobenzeno', 8370, 'antes']],
        4  => [['Etanol (exemplo)', 702, 'depois']],
        5  => [['Glicerol', 753, 'antes']],
        6  => [['Eugenol', 3314, 'antes']],
        8  => [['Sacarose', 5988, 'antes']],
        9  => [['Fenol', 996, 'antes'], ['Éter comum (etoxietano)', 3283, 'antes'], ['Clorofórmio', 6212, 'antes']],
        10 => [['Monômero 1', 612, 'antes'], ['Monômero 2', 757, 'antes']],
        11 => [['Acetato de isoamila', 31276, 'antes'], ['Ácido acético', 176, 'depois'], ['Álcool isoamílico', 31260, 'depois']],
        12 => [['Forbol', 442070, 'antes']],
        13 => [['Microcistina LR', 445434, 'antes']],
        14 => [['Anetol', 637563, 'antes'], ['Eugenol', 3314, 'antes'], ['Cinamaldeído', 637511, 'antes']],
        16 => [['Androstenol', 101989, 'antes']],
        17 => [['Ácido butanoico', 264, 'antes'], ['Etanol', 702, 'antes'], ['Butanoato de etila', 7762, 'depois']],
        18 => [['Vanilina', 1183, 'antes']],
        19 => [['Eugenol', 3314, 'antes'], ['Benzocaína', 2337, 'antes']],
        20 => [['Glicose (cadeia aberta)', 107526, 'antes']],
        21 => [['Ácido etanoico', 176, 'depois'], ['Metanoato de metila', 7865, 'depois']],
        22 => [['Propionato de drostanolona', 224004, 'antes']],
        23 => [['Ácido 3-metilbutanoico', 10430, 'depois']],
        24 => [['Fenolftaleína', 4764, 'antes']],
        26 => [['Ácido acetilsalicílico (AAS)', 2244, 'antes']],
        27 => [['Citronelal', 7794, 'antes']],
        28 => [['Linalol', 6549, 'antes'], ['Eugenol', 3314, 'antes'], ['Citronelal', 7794, 'antes'], ['Anetol', 637563, 'antes']],
        29 => [['2,3-dimetil-hexan-2-ol', 137270, 'depois']],
        30 => [['2,4-dimetilfenol', 7771, 'depois']],
        31 => [['3-metilpent-2-en-1-ol', 151039, 'depois']],
        32 => [['BHT (antioxidante fenólico)', 31404, 'depois']],
        33 => [['Etanol', 702, 'depois']],
        34 => [['Propanona (acetona)', 180, 'depois']],
        35 => [['Metanal (formol)', 712, 'depois']],
        36 => [['Ácido etanoico', 176, 'depois']],
        37 => [['Etanoato de etila (exemplo)', 8857, 'depois']],
        38 => [['Éter comum (etoxietano)', 3283, 'depois']],
    ];
    return $m[$i] ?? [];
}
function auraMolPublicas(int $i, bool $todas): array {
    $out = [];
    foreach (auraMoleculas($i) as [$rot, $cid, $quando]) if ($todas || $quando === 'antes') $out[] = ['nome' => $rot, 'cid' => $cid];
    return $out;
}

/* Resolução comentada: só vai para o navegador depois que a resposta é revelada. */
function auraResolucao(int $i): string {
    static $r = [
        'Nos fenóis, a hidroxila (–OH) está ligada diretamente a um carbono do anel aromático, e todos os carbonos do anel são <b>sp²</b>. Se a –OH estiver em carbono saturado (como no cicloexanol), é álcool.',
        'O xilitol tem 5 carbonos saturados, cada um com uma –OH: HOCH₂–(CHOH)₃–CH₂OH. Contando: <b>C₅H₁₂O₅</b>. Como todas as hidroxilas estão em carbono saturado, a função é <b>álcool</b> (um poliol).',
        'No pentaclorofenol, a –OH está ligada <b>diretamente ao anel benzênico</b>: é isso que define o fenol. O hexaclorobenzeno nem tem oxigênio (é um haleto aromático).',
        '3-metil-hex-2,4-dien-1-ol: cadeia principal de 6 C + 1 metil = <b>7 C</b>; “dien” = duas duplas (C2 e C4); “1-ol” = –OH no carbono 1 (álcool primário). Os 4 carbonos das duplas (C2 a C5) são sp²; os outros 3 são sp³. As outras opções falham: a tripla da A tem carbonos sp, a B é um enol com uma dupla só, a C tem duplas acumuladas (carbono sp) e a E tem só 6 carbonos.',
        '–OH ligada a <b>carbono saturado (sp³)</b> = álcool. No anel aromático seria fenol; em carbono de dupla, enol.',
        'Glicerol (propano-1,2,3-triol): 3 carbonos saturados, cada um com uma –OH. É um <b>triálcool</b>; ligado a ácidos graxos forma os triglicerídeos (ésteres).',
        'No eugenol há –OH ligada ao anel (<b>fenol</b>) e –OCH₃ ligado ao anel (<b>éter</b>, metoxila). A fórmula é C₁₀H₁₂O₂ e há ligações pi no anel e na dupla da cadeia lateral.',
        'Quanto mais oxigenada (oxidada) a molécula, menos O₂ ela precisa para virar CO₂ e H₂O, pois parte do oxigênio já está nela. Por isso <b>ácidos carboxílicos e compostos muito oxigenados</b> consomem menos O₂ do que hidrocarbonetos de tamanho parecido.',
        'Glicose e frutose se unem pela ligação glicosídica (C–O–C) e os anéis têm oxigênio entre carbonos: <b>éter</b>. As várias –OH em carbono saturado são de <b>álcool</b>.',
        'No etoxietano (CH₃CH₂–O–CH₂CH₃) o oxigênio fica entre dois carbonos: <b>R–O–R’</b>. Sem H ligado ao oxigênio, éteres não fazem ligação de hidrogênio entre si e são praticamente neutros.',
        'O poliéster vem de hidroxiácidos (ácido glicólico e ácido lático): cada monômero tem –OH (<b>álcool</b>) e –COOH (<b>ácido carboxílico</b>). A –OH de um reage com a –COOH do outro, formando ligações éster.',
        'Esterificação de Fischer: <b>ácido carboxílico</b> (ácido acético) + <b>álcool</b> (álcool isoamílico) ⇌ acetato de isoamila + água, com catalisador ácido.',
        'O forbol tem carbonila entre carbonos no anel (<b>cetona</b>) e várias –OH em carbono saturado (<b>álcool</b>).',
        'A microcistina LR é um peptídeo cíclico: as ligações peptídicas são <b>amidas</b> (uma delas terciária, no nitrogênio metilado) e há grupos <b>–COOH</b> livres. No aminoácido Adda há um –OCH₃ (<b>éter</b>). A molécula não tem –OH de álcool.',
        'Anetol: éter (–OCH₃ no anel). Eugenol: fenol e éter. Cinamaldeído: aldeído (–CHO). Juntando: <b>aldeído, éter e fenol</b>. Nenhuma das três tem álcool.',
        'Feromônio de trilha: –OH em carbono saturado (<b>álcool</b>). Feromônio de alarme: –COO– entre carbonos (<b>éster</b>, como o acetato de isoamila).',
        'Androstenol: esteroide com –OH em carbono saturado (<b>álcool</b>). Copulinas: mistura de ácidos de cadeia curta, com –COOH (<b>ácido carboxílico</b>).',
        'Ácido butanoico + etanol → éster + água. Nome do éster: parte do ácido com “-ato” (<b>butanoato</b>) + “de” + radical do álcool com “-ila” (<b>etila</b>).',
        'Vanilina: –CHO no anel (<b>aldeído</b>), –OH no anel (<b>fenol</b>) e –OCH₃ (<b>éter</b>).',
        'Benzocaína (4-aminobenzoato de etila): –NH₂ no anel (amina) e –COO–CH₂CH₃ (<b>éster</b>).',
        'Na forma de cadeia aberta, a glicose tem –CHO no carbono 1 (<b>aldeído</b>). É esse grupo que reage com o –NH₂ da hemoglobina na glicação.',
        'C₂H₄O₂ pode ser CH₃–COOH (<b>ácido etanoico</b>) ou H–COO–CH₃ (<b>metanoato de metila, éster</b>): mesma fórmula, funções diferentes (isomeria de função).',
        'O propionato de drostanolona tem carbonila no anel (<b>cetona</b>) e o grupo propionato ligado ao esteroide (<b>éster</b>).',
        '“Butanoico” = 4 C na cadeia principal, com –COOH no C1; “3-metil” = CH₃ no C3. Total de <b>5 carbonos</b>: (CH₃)₂CH–CH₂–COOH.',
        'Além dos fenóis, a fenolftaleína tem uma <b>lactona</b>: –COO– dentro de um anel, ou seja, um éster cíclico.',
        'O grupo ácido é a carboxila <b>–COOH</b>: carbonila e hidroxila no mesmo carbono.',
        'No AAS há –COOH (<b>ácido carboxílico</b>) e –O–CO–CH₃ ligado ao anel (<b>éster</b>, o grupo acetila que dá nome ao ácido acetilsalicílico).',
        'Citronelal: –CHO na ponta da cadeia (<b>aldeído</b>) e uma dupla C=C (<b>insaturação</b>). Fórmula C₁₀H₁₈O.',
        'São voláteis (por isso sentimos o aroma), mas têm oxigênio e fazem interações mais fortes que as de hidrocarbonetos parecidos, o que eleva a temperatura de ebulição. As outras alternativas são falsas: eles têm oxigênio, podem oxidar e não se dissolvem em água em qualquer proporção.',
        'No 2,3-dimetil-hexan-2-ol, a –OH está no C2, que também tem um metil: esse carbono se liga a 3 outros carbonos. Carbono <b>terciário</b> → álcool terciário.',
        '–OH ligada diretamente ao anel aromático = <b>fenol</b>, mesmo com metilas no anel.',
        'Na nomenclatura “penten-2-ol-1”, o 2 indica a posição da dupla (entre C2 e C3) e o 1, a –OH no carbono 1. A dupla está na posição <b>2</b>.',
        'Antioxidantes fenólicos (como o BHT e a vitamina E) doam o H da <b>–OH ligada ao anel</b>. O radical formado é estabilizado pelo anel e interrompe a reação em cadeia da rancificação.',
        'Etóxi é o etanol (CH₃CH₂–OH) sem o H da hidroxila: <b>CH₃–CH₂–O–</b>.',
        'Carbonila (C=O) entre dois carbonos = <b>cetona</b>. Se estiver na ponta da cadeia, ligada a H, é aldeído.',
        'Metanal (H–CHO): a carbonila fica na extremidade, ligada a hidrogênio. Esse grupo <b>–CHO</b> caracteriza os aldeídos.',
        'Ácido etanoico: CH₃–COOH → 2 C, 4 H, 2 O = <b>C₂H₄O₂</b>.',
        'Ácido carboxílico + álcool → <b>éster + água</b> (esterificação), reação reversível catalisada por ácido.',
        'Éteres (R–O–R’) não têm hidrogênio ligado ao oxigênio, então não liberam H⁺: são praticamente <b>neutros</b>, ao contrário de ácidos carboxílicos e fenóis.',
        'Reconhecer os grupos funcionais permite prever propriedades (solubilidade, ponto de ebulição), reatividade e aplicações, por exemplo em <b>fármacos, alimentos e agroindústria</b>.',
    ];
    return $r[$i] ?? '';
}

/* Questão para o navegador: SEM o gabarito e SEM a resolução. */
function auraQuestaoPublica(int $i, ?array $todas = null): array {
    $todas = $todas ?? auraQuestoes();
    $q = $todas[$i];
    return [
        'id' => $i, 'q' => $q['q'], 'a' => $q['a'], 'img' => $q['img'] ?? '', 'alt' => $q['alt'] ?? '',
        'tema' => $q['t'], 'nivel' => auraNivel($i), 'pontos' => auraPontos($i), 'mol' => auraMolPublicas($i, false),
    ];
}

/* Sorteia n questões espalhadas pelos 4 níveis, em ordem crescente de dificuldade. */
function auraSortear(int $n): array {
    $total = count(auraQuestoes());
    if ($n >= $total) return range(0, $total - 1);
    $porNivel = intdiv($n, 4); $resto = $n % 4;
    $out = [];
    for ($nv = 0; $nv < 4; $nv++) {
        $faixa = range($nv * 10, min($total, $nv * 10 + 10) - 1);
        shuffle($faixa);
        $k = $porNivel + ($nv < $resto ? 1 : 0);
        $out = array_merge($out, array_slice($faixa, 0, $k));
    }
    sort($out);
    return $out;
}
