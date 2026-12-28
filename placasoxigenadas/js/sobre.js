/* PlacasLab 3D · fontes, pontos a confirmar, privacidade, requisitos e o que ainda não existe */
import { CIENTISTAS } from "./conteudo/cientistas.js";
/* pontos do material do jogo que pedem a decisão da coordenação */
export const CONFIRMAR = [
  ["Placa do sal, estrutura", "o grupo aparece como “OMe”", "Redesenhada com O⁻ e M⁺ (metal). “OMe” costuma ser lido como metoxi (–OCH₃), o que faria do sal um éster."],
  ["Placa do sal, nome", "PREFIXO + INFIXO + OATO DE + PREFIXO + METAL", "A placa foi mantida. O nome usa só o metal no fim, sem prefixo: 3-metilbutanoato de potássio."],
  ["Placa do ácido, ordem", "RADICAL + ÁCIDO + PREFIXO + INFIXO", "A ordem foi mantida na placa. No nome, a palavra “ácido” vem primeiro: ácido 3,4-dimetilpentanoico."],
  ["Placa do fenol", "HIDROXI-BENZENO", "A placa foi mantida. A IUPAC de 2013 usa “fenol” como nome principal: a estrutura 2 é o 4-metilfenol."],
  ["Carbonos e prefixos", "as placas de carbono vão até 10C, e as de prefixo, até DODEC (12)", "As duas foram mantidas. Falta decidir se entram as placas 11C e 12C."]
];
/* o que o autor já decidiu */
const DECIDIDO = [
  ["Placa do ácido", "ÓICO", "OICO, sem acento, como manda o Acordo Ortográfico."],
  ["Placa do enol", "R = C – OH", "C = C – OH: a ligação dupla do enol é entre dois carbonos."],
  ["Placa 10C", "vermelha nas imagens do jogo e amarela no pedido do pôster", "Vermelha no kit e amarela no pôster."]
];
export function montar(el, ctx){
  const M = ctx.D.moleculas, kit = M.filter(m => m.est).length;
  el.innerHTML = `<div class="cab"><h1>Fontes, privacidade e requisitos</h1></div><div class="painel" style="max-width:80ch">
  <h2>De onde vem o jogo</h2><ul>
    <li><b>Jogo de Placas: Funções Oxigenadas</b>, de Ayrton Matheus da Silva Nascimento (2018): oito folhas de placas, 18 estruturas, dez placas de grupo e a tabela de respostas. As placas foram redesenhadas em vetor a partir dessas folhas. As figuras de fundo dos arquivos de estruturas e de grupos não foram usadas, porque a origem delas não está informada.</li>
    <li>As outras ${M.length - kit} moléculas são os exemplos das unidades de funções oxigenadas do <b>Aprender</b> do <a href="../organica/#/aprender">OrganiLab 3D</a>.</li>
    <li>Nomes sistemáticos: FAVRE, H. A.; POWELL, W. H. <i>Nomenclature of Organic Chemistry: IUPAC Recommendations and Preferred Names 2013</i>. Royal Society of Chemistry, 2014. Os nomes estão em português, com os números logo antes da parte que indicam (propan-2-ol).</li>
    <li>Fusão, ebulição e solubilidade: valores de referência arredondados, a 1 atm. Quando não há um valor confiável, a ficha diz “não informada”.</li>
    <li>Formas 3D: calculadas com a biblioteca aberta OpenChemLib e o campo de força MMFF94, pelo mesmo motor químico do OrganiLab 3D. Cada modelo mostra um arranjo de baixa energia; moléculas reais vibram e giram em torno das ligações simples.</li></ul>
  <h2>Como citar</h2><ul style="overflow-wrap:anywhere"><li>O jogo: NASCIMENTO, Ayrton Matheus da Silva. <b>Jogo de placas</b>: funções oxigenadas. Vitória de Santo Antão, PE: IDV, 2018. 1 jogo didático.</li><li>A plataforma: GRUPO DE ESTUDOS E PESQUISAS EM TECNOLOGIA, EDUCAÇÃO E CIÊNCIA. <b>PlacasLab 3D</b>: junte as placas e dê nome à molécula. Versão 1.0. Batalha, AL: GEPTEC, IFAL Campus Batalha, 2026. Disponível em: https://institutoidv.org/geptec/placasoxigenadas/. Acesso em: (dia, mês e ano da sua visita).</li></ul>
  <h2>O que falta confirmar</h2><p>Encontramos estes pontos no material. Eles aguardam a decisão da coordenação.</p>
    <div class="tab-x" tabindex="0" role="region" aria-label="Pontos a confirmar"><table class="tab-er"><thead><tr><th scope="col">Onde</th><th scope="col">No material</th><th scope="col">Na plataforma</th></tr></thead><tbody>${CONFIRMAR.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  <h2>O que foi corrigido</h2><p>Mudanças em relação às placas originais, aprovadas pelo autor em 28/12/2026.</p>
    <div class="tab-x" tabindex="0" role="region" aria-label="Correções aprovadas"><table class="tab-er"><thead><tr><th scope="col">Onde</th><th scope="col">No material</th><th scope="col">Na plataforma</th></tr></thead><tbody>${DECIDIDO.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  <h2>Regras da partida</h2><ul><li><b>Do autor:</b> uma estrutura é sorteada, e os estudantes escolhem as placas: prefixo (número de carbonos), infixo, grupo funcional, terminação e os radicais ligados na cadeia principal. O jogo pode ser individual, em dupla ou em grupos.</li>
    <li><b>Sugeridas pela plataforma:</b> na dupla e nos grupos (até dez), um joga de cada vez; um ponto por nome certo; novas tentativas com dica, sem perder pontos; resposta disponível depois da primeira tentativa.</li>
    <li>O kit não tem placas de radicais nem de metal: elas foram criadas só para a tela. Para os anéis, vale a opção “sem placa” no prefixo e no infixo, porque “benzeno” já vem pronto no nome.</li>
    <li>O nome montado não leva o número do grupo funcional nem o da ligação dupla. O nome completo aparece no fim da rodada.</li></ul>
  <h2>O que já existe e o que ainda vem</h2><ul>
    <li><b>Já existe (Etapas 1 e 2):</b> a partida na tela, com sorteio, conferência e dicas; as placas para conhecer e imprimir (kit, pôster, estruturas, grupos e tabela); ${M.length} moléculas com ficha, modelo 3D, realidade aumentada e virtual, comparação lado a lado e cartões. Funciona sem internet depois da primeira visita.</li>
    <li><b>Ainda não existe:</b> Aprender (Etapa 3); Investigar e Mundo Real (Etapa 4); turmas e aula ao vivo (Etapa 5); o banco de questões (Etapa 6); a aba Professor (Etapa 7). Nenhum botão leva a algo que ainda não existe.</li></ul>
  <h2>Cientistas</h2><p>Os cientistas não aparecem no material do jogo: vieram do OxigenoDados 3D, e a coordenação confirmou a lista em 28/12/2026. As falas foram escritas para a plataforma, com base na história, e não são citações. Os retratos (só de licença livre) só se movem como a câmera de um documentário: nenhum rosto foi alterado.</p><ul>${CIENTISTAS.map(c => `<li><b>${c.nome}</b> (${c.vida}). ${c.cr}</li>`).join("")}</ul>
  <h2>BNCC</h2><p>Habilidades do Ensino Médio (Ciências da Natureza e suas Tecnologias) que a plataforma trabalha. São as mesmas do OxigenoDados 3D:</p><ul>
    <li><b>EM13CNT104</b>: avaliar benefícios e riscos à saúde e ao ambiente, considerando a composição, a toxicidade e a reatividade de materiais e produtos (o quadro de cuidados de cada ficha).</li>
    <li><b>EM13CNT301</b>: construir questões, elaborar hipóteses e representar e interpretar modelos explicativos (as estruturas, os modelos 3D e a montagem do nome com as placas).</li>
    <li><b>EM13CNT306</b>: avaliar os riscos de atividades cotidianas e justificar comportamentos de segurança (manuseio de formol, éter e ácidos).</li>
    <li><b>EM13CNT307</b>: analisar as propriedades dos materiais para avaliar seu uso em diferentes aplicações (temperaturas de ebulição, solubilidade e usos no Comparar e nas fichas).</li></ul>
  <h2>Como ler os nomes</h2><ul>
    <li>O <b>nome sistemático</b> segue as regras da IUPAC. O <b>nome usual</b> é o consagrado pelo uso (acetona, ácido acético).</li>
    <li>Nos aldeídos, nos ácidos e nos ésteres, o carbono do grupo funcional faz parte da cadeia principal: o etanal tem dois carbonos. Nos ésteres, o nome tem duas partes: a do ácido (etanoato) e a do grupo ligado ao oxigênio (de etila).</li>
    <li>Os <b>sais de ácido carboxílico</b> são iônicos: o carboxilato (–COO⁻) e o metal (Na⁺ ou K⁺) não estão ligados como numa molécula. O nome é conferido pelo ácido de origem.</li>
    <li>Os <b>enóis</b> existem em equilíbrio com um aldeído ou uma cetona, que quase sempre predomina: por isso as fichas deles não trazem fusão nem ebulição.</li></ul>
  <h2>Cartões de realidade aumentada</h2><ul><li>Cada molécula tem um número fixo de marcador, de 220 a 249, que nunca muda nem é reaproveitado. Outros projetos do GEPTEC usam outras faixas, e cada plataforma só reconhece os próprios cartões.</li></ul>
  <h2>Limites dos modelos</h2><ul><li>As cores dos átomos são uma convenção. O oxigênio é vermelho; o sódio e o potássio, roxos. A superfície é aproximada, obtida pelos raios de van der Waals, e não mostra cargas elétricas.</li>
    <li>Nos sais, a distância entre o metal e o carboxilato é só ilustrativa: em água, os íons se separam e ficam cercados de moléculas de água.</li>
    <li>Quando uma molécula tem mais de uma forma no espaço (estereoisômeros), o modelo mostra uma delas, e o nome não indica qual.</li></ul>
  <h2>O que cada recurso exige</h2><ul>
    <li><b>3D:</b> navegador com WebGL. Sem ele, ficam a estrutura 2D e a descrição em texto.</li>
    <li><b>Cartão de RA e câmera de fundo:</b> câmera, permissão e página em HTTPS.</li>
    <li><b>RA com rastreamento:</b> Android com Google Play Services para RA e Chrome. No iPhone e no iPad, Safari com AR Quick Look.</li>
    <li><b>RV:</b> celular com giroscópio e óculos do tipo Cardboard, ou visor com navegador compatível com WebXR.</li></ul>
  <h2>Privacidade</h2><ul><li>A imagem da câmera é processada só no seu aparelho. Nada é gravado nem enviado.</li><li>Na sua conta ficam guardadas as estruturas que você nomeou, o número de rodadas, as moléculas exploradas e quais cientistas você já ouviu. Os pontos são calculados a partir disso.</li><li>Foto e gravação da tela 3D ficam disponíveis só para a administração do GEPTEC.</li></ul></div>`;
}
