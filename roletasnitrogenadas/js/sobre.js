/* RoletasLab 3D · fontes, erratas do capítulo, privacidade, requisitos e o que ainda não existe */
import { CIENTISTAS, OUTROS_RETRATOS } from "./conteudo/cientistas.js";
/* problemas encontrados no Capítulo 13 (PDF). Todos foram corrigidos na plataforma; correções aprovadas pelo autor em 27/12/2026. */
export const ERRATAS = [
  ["Questão 5, resposta", "“4-metilnutropentano”", "4-metil-1-nitropentano: corrige a digitação e acrescenta o locante do nitro. Os prefixos vêm em ordem alfabética (metil antes de nitro)."],
  ["Questão 4 (DMT)", "pede a “fórmula mínima” e dá como certa C₁₂H₁₆N₂", "C₁₂H₁₆N₂ é a fórmula molecular. A fórmula mínima seria C₆H₈N, que é a alternativa c. Na plataforma, o enunciado pede a fórmula molecular."],
  ["Questão 4, texto", "“Bamisteriopsis caapi” e o DMT “obtido a partir” do cipó", "O nome certo é Banisteriopsis caapi. Na ayahuasca, o DMT vem sobretudo das folhas de Psychotria viridis (chacrona); o cipó fornece substâncias que impedem a destruição do DMT no organismo."],
  ["Exemplo 1.12", "“2-propeno ou prop-2-eno”", "propeno (prop-1-eno). A numeração começa pela ponta mais próxima da ligação dupla, que fica no carbono 1. Com três carbonos, o número pode ser omitido."],
  ["Roleta 04 (figura)", "nitrocomposto desenhado como R–N(=O)→O", "A seta é a notação antiga da ligação dativa. Hoje se escreve R–N⁺(=O)–O⁻, com cargas formais, que é como a plataforma desenha."],
  ["Questão 3 (perindopril)", "resposta e) amina, ácido carboxílico e éster", "A resposta está certa entre as alternativas, mas a molécula também tem uma amida. A plataforma mostra as quatro funções."],
  ["Texto e referências", "cita Fonseca (2010), mas a referência é de 2012", "Na plataforma, a referência é FONSECA, 2012, como na lista do capítulo."],
  ["Texto", "“04 (quarto) roletas”, “itens 1.1 e 1.2” numerados como 1.11 e 1.12, duas figuras com o número 06", "Erros de digitação e de numeração, sem efeito na química. As figuras do apêndice também trocam as cores da roleta 02 em relação à figura 03."]
];
export function montar(el, ctx){
  el.innerHTML = `<div class="cab"><h1>Fontes, privacidade e requisitos</h1></div><div class="painel" style="max-width:80ch">
  <h2>De onde vem o jogo</h2><ul>
    <li>SILVA, D. F. S.; ARAÚJO, N. K. S.; VIANA, K. S. L.; NASCIMENTO, A. M. S. Roletas das Funções Nitrogenadas. In: <i>Elaboração de Jogos Didáticos no Ensino de Química: Desafios e Perspectivas</i>. Capítulo 13, p. 198–213. DOI: <a href="https://doi.org/10.31692/978-85-85074-05-0.198-213" target="_blank" rel="noopener">10.31692/978-85-85074-05-0.198-213</a>. As quatro roletas, as três etapas, os grupos e as cinco questões vêm daí.</li>
    <li>O capítulo se apoia em PERUZZO, F. M.; CANTO, E. L. <i>Química na abordagem do cotidiano</i>, v. 1, 4. ed. Moderna, 2006 (tabelas de prefixos e infixos) e em FONSECA, M. R. M. <i>Química (Ensino Médio)</i>, 1. ed., v. 1. Ática, 2012 (os quatro grupos funcionais da roleta 04).</li>
    <li>Nomes sistemáticos: FAVRE, H. A.; POWELL, W. H. <i>Nomenclature of Organic Chemistry: IUPAC Recommendations and Preferred Names 2013</i>. Royal Society of Chemistry, 2014. Os nomes estão em português, com os números logo antes da parte que indicam (propan-2-amina).</li>
    <li>Fusão, ebulição e solubilidade: valores de referência arredondados, a 1 atm, das bases PubChem (National Library of Medicine, EUA) e das fichas de segurança dos fabricantes. Quando o valor não é confiável ou não se aplica, a ficha diz “não informada”.</li>
    <li>Alertas de segurança: classificações da IARC (Agência Internacional de Pesquisa em Câncer) e fichas de segurança. São avisos para estudo, não substituem a ficha oficial do produto.</li>
    <li>Formas 3D: calculadas com a biblioteca aberta OpenChemLib e o campo de força MMFF94, pelo mesmo motor químico do OrganiLab 3D. Cada modelo mostra um arranjo de baixa energia; moléculas reais vibram e giram em torno das ligações simples.</li></ul>
  <h2>O que corrigimos no capítulo</h2><p>Encontramos estes pontos no PDF. A plataforma já usa a forma corrigida. As correções foram aprovadas pelo autor em 27/12/2026.</p>
  <p><a class="bt" href="${encodeURI("Capítulo 13 - Roletas das Funções Nitrogenadas.pdf")}" target="_blank" rel="noopener">📄 Abrir o PDF do Capítulo 13</a></p>
  <div class="tab-x" tabindex="0" role="region" aria-label="Correções do capítulo"><table class="tab-er"><thead><tr><th scope="col">Onde</th><th scope="col">No livro</th><th scope="col">Na plataforma</th></tr></thead><tbody>${ERRATAS.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que já existe e o que ainda vem</h2><ul>
    <li><b>Já existe (Etapa 1):</b> ${ctx.D.moleculas.length} moléculas nitrogenadas com ficha, modelo 3D, realidade aumentada e virtual, comparação lado a lado e cartões para imprimir. Funciona sem internet depois da primeira visita.</li>
    <li><b>Já existe (Etapa 2):</b> o simulador das quatro roletas nas três etapas do capítulo, com o construtor que confere valências, cadeia principal (contando o carbono do –C≡N e do –CONH₂), numeração, fórmula e nome pela IUPAC 2013; os casos de impossibilidade e de validação; a molécula montada em 3D, RA e RV; os oito desafios; a roleta livre para a turma e as rodas de 15 cm para imprimir. Fora do que o motor cobre com segurança, o jogo avisa e não chuta um nome.</li>
    <li><b>Já existe (Etapa 3):</b> a Jornada do Nitrogênio (aba Aprender), com seis mundos, 15 unidades em oito passos, as duas trilhas, o passaporte, as medalhas, a linha do tempo dos dez cientistas e o jogo “Quem fez isso?”. O texto das unidades vem das unidades do OrganiLab 3D, a plataforma irmã. O desafio de montar de cada unidade abre no construtor do OrganiLab 3D.</li>
    <li><b>Ainda não existe:</b> Investigar e Mundo Real (Etapa 4); turmas e aula ao vivo (Etapa 5); o banco de questões (Etapa 6); a aba Professor (Etapa 7); o sorteio das roletas em modo grupo, com 2 a 10 grupos (fica com as atividades da Etapa 6). Nenhum botão leva a algo que ainda não existe.</li></ul>
  <h2>Cientistas</h2><p>As falas foram escritas para a plataforma, com base na história, e não são citações. Os retratos (só de licença livre) só se movem como a câmera de um documentário: nenhum rosto foi alterado.</p><ul>${[...CIENTISTAS, ...OUTROS_RETRATOS].map(c => `<li><b>${c.nome}</b> (${c.vida}). ${c.cr}</li>`).join("")}</ul>
  <h2>BNCC</h2><p>Habilidades do Ensino Médio (Ciências da Natureza e suas Tecnologias) trabalhadas, conferidas no texto da BNCC em 27/12/2026:</p><ul>
    <li><b>EM13CNT104</b>: avaliar benefícios e riscos à saúde e ao ambiente, considerando a composição, a toxicidade e a reatividade de materiais e produtos (o quadro de cuidados de cada ficha).</li>
    <li><b>EM13CNT301</b>: construir questões, elaborar hipóteses e representar e interpretar modelos explicativos (modelos 3D, 2D e a contagem da cadeia principal).</li>
    <li><b>EM13CNT306</b>: avaliar os riscos de atividades cotidianas e justificar comportamentos de segurança (manuseio de aminas, nitrilas e nitrocompostos).</li>
    <li><b>EM13CNT307</b>: analisar as propriedades dos materiais para avaliar seu uso em diferentes aplicações (temperaturas de ebulição, solubilidade e usos no Comparar e nas fichas).</li></ul>
  <p>Os códigos EM13CNT101 e EM13CNT201, sugeridos no planejamento, foram retirados: a 101 trata de transformações e conservação de matéria e energia, e a 201 trata de modelos sobre a origem da vida, da Terra e do Universo.</p>
  <h2>Como ler os nomes</h2><ul>
    <li>O <b>nome sistemático</b> segue as regras da IUPAC. O <b>nome usual</b> é o consagrado pelo uso (acetonitrila). O <b>nome comercial</b> é de marca ou produto, e aparece identificado.</li>
    <li>Nas nitrilas e nas amidas, o carbono do grupo (–C≡N ou –CONH₂) faz parte da cadeia principal: a propanonitrila tem três carbonos, e não dois. A ficha mostra essa contagem.</li>
    <li>O nome automático cobre cadeias abertas e compostos com um anel simples, com ramos simples. Fármacos com anéis especiais (como a nicotina e o DMT) têm o nome escrito à mão, e a ficha avisa.</li></ul>
  <h2>Cartões de realidade aumentada</h2><ul><li>Cada molécula tem um número fixo de marcador, de 40 a 99, que nunca muda nem é reaproveitado. Outros projetos do GEPTEC usam outras faixas, mas cada plataforma só reconhece os próprios cartões.</li></ul>
  <h2>Limites dos modelos</h2><ul><li>As cores dos átomos são uma convenção. O nitrogênio é azul, como nos modelos de Hofmann. A superfície é aproximada, obtida pelos raios de van der Waals, e não mostra cargas elétricas.</li>
    <li>Os aminoácidos aparecem na forma neutra. Em água, existem principalmente como íons dipolares.</li></ul>
  <h2>O que cada recurso exige</h2><ul>
    <li><b>3D:</b> navegador com WebGL. Sem ele, ficam a estrutura 2D e a descrição em texto.</li>
    <li><b>Cartão de RA e câmera de fundo:</b> câmera, permissão e página em HTTPS.</li>
    <li><b>RA com rastreamento:</b> Android com Google Play Services para RA e Chrome. No iPhone e no iPad, Safari com AR Quick Look.</li>
    <li><b>RV:</b> celular com giroscópio e óculos do tipo Cardboard, ou visor com navegador compatível com WebXR.</li></ul>
  <h2>Privacidade</h2><ul><li>A imagem da câmera é processada só no seu aparelho. Nada é gravado nem enviado.</li><li>Na sua conta ficam guardadas a trilha escolhida, as moléculas exploradas e quais cientistas você já ouviu. Os pontos são calculados a partir disso.</li><li>Foto e gravação da tela 3D ficam disponíveis só para a administração do GEPTEC.</li></ul></div>`;
}
