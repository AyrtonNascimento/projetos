/* OxigenoDados 3D · fontes, erratas do capítulo, privacidade, requisitos e o que ainda não existe */
import { CIENTISTAS, OUTROS_RETRATOS } from "./conteudo/cientistas.js";
/* problemas encontrados no Capítulo 11 (PDF). A plataforma já usa a forma corrigida; correções aprovadas pelo autor em 27/12/2026. */
export const ERRATAS = [
  ["Questão 5, resposta", "gabarito “Letra A” (anidrido)", "A resposta certa é a letra d, éster. CH₃COO(CH₂)₄CH₃ é o etanoato de pentila (acetato de amila), um éster com aroma de banana. O anidrido teria dois grupos C=O ligados ao mesmo oxigênio."],
  ["Exemplo da 1ª etapa (Figura 03)", "“2-propeno ou prop-2-eno”", "propeno (prop-1-eno). A numeração começa pela ponta mais próxima da ligação dupla, que fica no carbono 1. Com três carbonos, o número pode ser omitido."],
  ["Quantidade de dados", "o texto diz que o jogo tem 08 dados", "As planificações (Apêndices A a G) mostram 7 dados: 01 indicador, 02 e 03 prefixos, 04 infixo, 05 radicais, 06 e 07 funções. A plataforma usa os 7."],
  ["Dados 06 e 07", "o texto põe Álcool, Ésteres, Cetonas e Ácidos no 06, e Éteres, Fenóis, Sais e Aldeídos no 07", "As planificações dividem diferente: F tem Fenóis, Aldeídos, Ácidos e Cetonas; G tem Álcool, Ésteres, Éteres e Sais. A plataforma segue as planificações, que são as peças que o professor imprime."],
  ["Material", "duas roletas de MDF de 15 cm, parafuso, ruela e rosca", "Esses itens parecem ter vindo de outro capítulo do livro, o das roletas. O jogo dos dados usa papel cartão para montar os dados."],
  ["Texto e referências", "cita Fonseca (2010), mas a referência é de 2012", "Na plataforma, a referência é FONSECA, 2012, como na lista do capítulo."]
];
export function montar(el, ctx){
  el.innerHTML = `<div class="cab"><h1>Fontes, privacidade e requisitos</h1></div><div class="painel" style="max-width:80ch">
  <h2>De onde vem o jogo</h2><ul>
    <li>NASCIMENTO, A. M. S.; ARAÚJO, R. G. B.; VIANA, K. S. L. Dados das Funções Oxigenadas. In: <i>Elaboração de Jogos Didáticos no Ensino de Química: Desafios e Perspectivas</i>. Capítulo 11, p. 148–164. DOI: <a href="https://doi.org/10.31692/978-85-85074-05-0.148-164" target="_blank" rel="noopener">10.31692/978-85-85074-05-0.148-164</a>. Os sete dados, as três etapas, os grupos e as cinco questões vêm daí.</li>
    <li>O capítulo se apoia em PERUZZO, F. M.; CANTO, E. L. <i>Química na abordagem do cotidiano</i>, v. 1, 4. ed. Moderna, 2006 (tabelas de prefixos e infixos) e em FONSECA, M. R. M. <i>Química (Ensino Médio)</i>, 1. ed., v. 1. Ática, 2012 (os oito grupos funcionais dos dados 06 e 07).</li>
    <li>Nomes sistemáticos: FAVRE, H. A.; POWELL, W. H. <i>Nomenclature of Organic Chemistry: IUPAC Recommendations and Preferred Names 2013</i>. Royal Society of Chemistry, 2014. Os nomes estão em português, com os números logo antes da parte que indicam (propan-2-ol).</li>
    <li>Fusão, ebulição e solubilidade: valores de referência arredondados, a 1 atm, das bases PubChem (National Library of Medicine, EUA) e das fichas de segurança dos fabricantes. Quando o valor não é confiável ou não se aplica, a ficha diz “não informada”.</li>
    <li>Alertas de segurança: classificações da IARC (Agência Internacional de Pesquisa em Câncer) e fichas de segurança. São avisos para estudo, não substituem a ficha oficial do produto.</li>
    <li>Formas 3D: calculadas com a biblioteca aberta OpenChemLib e o campo de força MMFF94, pelo mesmo motor químico do OrganiLab 3D. Cada modelo mostra um arranjo de baixa energia; moléculas reais vibram e giram em torno das ligações simples.</li></ul>
  <h2>O que corrigimos no capítulo</h2><p>Encontramos estes pontos no PDF. A plataforma já usa a forma corrigida. As correções foram aprovadas pelo autor em 27/12/2026.</p>
  <p><a class="bt" href="${encodeURI("Capítulo 11 - Dados das Funções Oxigenadas.pdf")}" target="_blank" rel="noopener">📄 Abrir o PDF do Capítulo 11</a></p>
    <div class="tab-x" tabindex="0" role="region" aria-label="Correções do capítulo"><table class="tab-er"><thead><tr><th scope="col">Onde</th><th scope="col">No livro</th><th scope="col">Na plataforma</th></tr></thead><tbody>${ERRATAS.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que já existe e o que ainda vem</h2><ul>
    <li><b>Já existe (Etapa 1):</b> ${ctx.D.moleculas.length} moléculas oxigenadas (e quatro de referência) com ficha, modelo 3D, realidade aumentada e virtual, comparação lado a lado e cartões para imprimir. Funciona sem internet depois da primeira visita.</li>
    <li><b>Já existe (Etapa 2):</b> o jogo dos sete dados (aba Dados). Os dados rolam em 3D, com som e em tela cheia, e a face Escolha deixa o grupo decidir. O construtor confere cada montagem pelo motor do OrganiLab 3D (IUPAC 2013): o nome, a fórmula e a contagem dos carbonos. Quando uma combinação não existe, ele explica o porquê. Há os oito desafios, os dados soltos para a turma e as planificações para imprimir. A molécula montada abre em 3D, RA e RV. O sal é nomeado pelo ácido de origem.</li>
    <li><b>Já existe (Etapa 3):</b> a Jornada do Oxigênio (aba Aprender), com seis mundos, 16 unidades em oito passos, as duas trilhas, o passaporte, as medalhas, a linha do tempo dos dez cientistas e o jogo “Quem fez isso?”. O texto das unidades vem das unidades do OrganiLab 3D, a plataforma irmã. O desafio de montar de cada unidade abre no construtor do OrganiLab 3D.</li>
    <li><b>Já existe (Etapa 4):</b> Investigar, com as cinco investigações do OrganiLab 3D (hipótese, teste, evidências, explicação e conclusão), e Mundo Real, com nove dos treze temas do OrganiLab 3D: os que têm as funções oxigenadas no centro. Os casos são situações típicas, escritas para o estudo; não descrevem uma empresa ou uma pessoa real.</li>
    <li><b>Ainda não existe:</b> turmas e aula ao vivo (Etapa 5); o banco de questões (Etapa 6); a aba Professor (Etapa 7). Nenhum botão leva a algo que ainda não existe.</li></ul>
  <h2>Cientistas</h2><p>Os dez cientistas não aparecem no capítulo: foram escolhidos para a plataforma e a lista foi confirmada pela coordenação em 27/12/2026. As falas foram escritas para a plataforma, com base na história, e não são citações. Os retratos (só de licença livre) só se movem como a câmera de um documentário: nenhum rosto foi alterado.</p><ul>${[...CIENTISTAS, ...OUTROS_RETRATOS].map(c => `<li><b>${c.nome}</b> (${c.vida}). ${c.cr}</li>`).join("")}</ul>
  <h2>BNCC</h2><p>Habilidades do Ensino Médio (Ciências da Natureza e suas Tecnologias) que a plataforma trabalha. São as mesmas conferidas no texto da BNCC para o RoletasLab 3D, confirmadas pela coordenação para este jogo em 27/12/2026:</p><ul>
    <li><b>EM13CNT104</b>: avaliar benefícios e riscos à saúde e ao ambiente, considerando a composição, a toxicidade e a reatividade de materiais e produtos (o quadro de cuidados de cada ficha).</li>
    <li><b>EM13CNT301</b>: construir questões, elaborar hipóteses e representar e interpretar modelos explicativos (modelos 3D, 2D e a contagem da cadeia principal).</li>
    <li><b>EM13CNT306</b>: avaliar os riscos de atividades cotidianas e justificar comportamentos de segurança (manuseio de metanol, formol, éter e ácidos).</li>
    <li><b>EM13CNT307</b>: analisar as propriedades dos materiais para avaliar seu uso em diferentes aplicações (temperaturas de ebulição, solubilidade e usos no Comparar e nas fichas).</li></ul>
  <h2>Como ler os nomes</h2><ul>
    <li>O <b>nome sistemático</b> segue as regras da IUPAC. O <b>nome usual</b> é o consagrado pelo uso (acetona, ácido acético). O <b>nome comercial</b> é de marca ou produto, e aparece identificado.</li>
    <li>Nos aldeídos, nos ácidos e nos ésteres, o carbono do grupo funcional faz parte da cadeia principal: o etanal tem dois carbonos. Nos ésteres, o nome tem duas partes: a do ácido (etanoato) e a do grupo ligado ao oxigênio (de etila).</li>
    <li>Os <b>sais de ácido carboxílico</b> são iônicos: o carboxilato (–COO⁻) e o metal (Na⁺) não estão ligados como numa molécula. O modelo 3D mostra o par de íons lado a lado, e o nome é conferido pelo ácido de origem (etanoato de sódio vem do ácido etanoico).</li>
    <li>O nome automático cobre cadeias abertas e compostos com um anel simples, com ramos simples. Os nomes de produtos naturais com anéis especiais são escritos à mão, e a ficha avisa.</li></ul>
  <h2>Cartões de realidade aumentada</h2><ul><li>Cada molécula tem um número fixo de marcador, de 160 a 219, que nunca muda nem é reaproveitado. Outros projetos do GEPTEC usam outras faixas, mas cada plataforma só reconhece os próprios cartões.</li></ul>
  <h2>Limites dos modelos</h2><ul><li>As cores dos átomos são uma convenção. O oxigênio é vermelho e o sódio, roxo, como nos modelos de Hofmann. A superfície é aproximada, obtida pelos raios de van der Waals, e não mostra cargas elétricas.</li>
    <li>Nos sais, a distância entre o Na⁺ e o carboxilato é só ilustrativa: em água, os íons se separam e ficam cercados de moléculas de água.</li></ul>
  <h2>O que cada recurso exige</h2><ul>
    <li><b>3D:</b> navegador com WebGL. Sem ele, ficam a estrutura 2D e a descrição em texto.</li>
    <li><b>Cartão de RA e câmera de fundo:</b> câmera, permissão e página em HTTPS.</li>
    <li><b>RA com rastreamento:</b> Android com Google Play Services para RA e Chrome. No iPhone e no iPad, Safari com AR Quick Look.</li>
    <li><b>RV:</b> celular com giroscópio e óculos do tipo Cardboard, ou visor com navegador compatível com WebXR.</li></ul>
  <h2>Privacidade</h2><ul><li>A imagem da câmera é processada só no seu aparelho. Nada é gravado nem enviado.</li><li>Na sua conta ficam guardadas a trilha escolhida, as moléculas exploradas, as respostas e os textos das unidades, das investigações e do Mundo Real, e quais cientistas você já ouviu. Os pontos são calculados a partir disso.</li><li>Foto e gravação da tela 3D ficam disponíveis só para a administração do GEPTEC.</li></ul></div>`;
}
