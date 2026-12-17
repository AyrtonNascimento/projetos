/* Fontes, privacidade e requisitos */
import { CIENTISTAS, OUTROS_RETRATOS } from "./conteudo/cientistas.js";
export function montar(el){
  el.innerHTML = `<div class="cab"><h1>Fontes, privacidade e requisitos</h1></div><div class="painel" style="max-width:78ch">
  <h2>De onde vêm as informações</h2><ul>
    <li>Nomes sistemáticos: FAVRE, H. A.; POWELL, W. H. <i>Nomenclature of Organic Chemistry: IUPAC Recommendations and Preferred Names 2013</i>. Royal Society of Chemistry, 2014. Os nomes estão em português, com os números logo antes da parte que indicam (butan-2-ol).</li>
    <li>Identidade das moléculas, fusão e ebulição: PubChem, National Library of Medicine (EUA). Os valores estão arredondados, a 1 atm.</li>
    <li>Formas 3D: calculadas com a biblioteca aberta OpenChemLib e o campo de força MMFF94. Cada modelo mostra um arranjo de baixa energia. Moléculas reais vibram e giram em torno das ligações simples.</li>
    <li>Para estudar mais: SOLOMONS, T. W. G.; FRYHLE, C. B.; SNYDER, S. A. <i>Química Orgânica</i>. LTC. CLAYDEN, J.; GREEVES, N.; WARREN, S. <i>Organic Chemistry</i>. Oxford University Press.</li></ul>
  <h2>Sobre as unidades de estudo</h2><ul>
    <li>As questões foram escritas para esta plataforma. Nenhuma é do ENEM nem de vestibular.</li>
    <li>Polaridade e forças entre moléculas são deduzidas da estrutura: indicam tendências, não medidas. As temperaturas e as solubilidades dos gráficos são do PubChem, arredondadas.</li>
    <li>A simulação de água com outro líquido é um modelo: a atração entre as bolinhas foi ajustada para acompanhar a solubilidade medida.</li>
    <li>Os casos do Mundo Real são situações típicas, e os rótulos são de produtos inventados.</li></ul>
  <h2>Cientistas da Jornada do Carbono</h2><p>As falas foram escritas para a plataforma, com base na história, e não são citações. Os retratos só se movem como a câmera de um documentário: nenhum rosto foi alterado.</p><ul>${[...CIENTISTAS, ...OUTROS_RETRATOS].map(c => `<li><b>${c.nome}</b> (${c.vida}). ${c.cr}</li>`).join("")}</ul>
  <h2>Como ler os nomes</h2><ul>
    <li>O <b>nome sistemático</b> segue as regras da IUPAC. O <b>nome usual</b> é o consagrado pelo uso (acetona). O <b>nome comercial</b> é de marca ou produto, e aparece identificado.</li>
    <li>O construtor nomeia cadeias abertas e compostos com um anel simples, com ramos simples. Fora disso, ele avisa que não dá o nome. Ele também não indica R/S nem E/Z.</li></ul>
  <h2>Limites dos modelos</h2><ul><li>As cores dos átomos são uma convenção. A superfície é aproximada, obtida pelos raios de van der Waals, e não mostra cargas elétricas.</li>
    <li>Os aminoácidos aparecem na forma neutra. Em água, existem principalmente como íons dipolares.</li></ul>
  <h2>O que cada recurso exige</h2><ul>
    <li><b>3D:</b> navegador com WebGL. Sem ele, ficam a estrutura 2D e a descrição em texto.</li>
    <li><b>Cartão de RA e câmera de fundo:</b> câmera, permissão e página em HTTPS.</li>
    <li><b>RA com rastreamento:</b> Android com Google Play Services para RA e Chrome. No iPhone e no iPad, Safari com AR Quick Look.</li>
    <li><b>RV:</b> celular com giroscópio e óculos do tipo Cardboard, ou visor com navegador compatível com WebXR.</li></ul>
  <h2>Privacidade</h2><ul><li>A imagem da câmera é processada só no seu aparelho. Nada é gravado nem enviado.</li><li>Na sua conta ficam guardados a trilha escolhida, os desafios concluídos, as moléculas exploradas e, nas unidades de estudo, os passos vistos, a hipótese, as respostas e o texto da reflexão. Das investigações e do Mundo Real ficam a hipótese, as respostas e o texto que você escrever. Os pontos são calculados a partir disso; ficam guardados também o seu melhor resultado no jogo dos cientistas e quais você já ouviu. Não escreva dados pessoais nesses textos.</li><li>Se você entrar em uma turma, quem dá a aula vê o seu nome, as unidades, os desafios e as investigações que fez, os acertos, o último dia de uso e os ajustes do ♿ que você usa. Não vê o texto das suas reflexões nem o tipo de deficiência. Ao sair da turma, essa pessoa deixa de ver.</li><li>Na aula ao vivo, você escolhe se os colegas veem o seu nome ou um número. Quem conduz sempre vê o nome, as respostas e as mensagens do chat, inclusive as do grupo. Tudo fica guardado com a aula até quem a criou apagar.</li><li>A videochamada é um link para um serviço de fora (Meet, Jitsi, Zoom, Teams ou Conferência Web). O OrganiLab não recebe a imagem nem o som.</li></ul></div>`;
}
