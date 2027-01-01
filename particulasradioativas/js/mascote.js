/* RadioLab 3D · Nuclídeo, o mediador (seção 27; nome escolhido pela coordenação em 31/12/2026).
   Um núcleo de prótons (vermelho, com +) e nêutrons (ciano, sem sinal), de óculos de proteção e lupa, com um elétron em órbita.
   Fala curta e direta, sem infantilizar. Versão 2D no alto das páginas; a versão 3D (V5.0) fica em Modelos 3D (cenas3d.js, cMascote). As animações param com "menos movimento". */
import { $ } from "../../geometriamolecular/js/util.js";

const P = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="#EF4444" stroke="#10253B" stroke-width="1.6"/><path d="M${x - 4} ${y}h8M${x} ${y - 4}v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
const N = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="#00A9E0" stroke="#10253B" stroke-width="1.6"/>`;
export const DESENHO = `<svg viewBox="0 0 120 120" role="img" aria-label="Nuclídeo, o mediador: um núcleo de prótons vermelhos com sinal de mais e nêutrons azul-claros, de óculos de proteção, segurando uma lupa, com um elétron em órbita">
  <g class="nuc-orb"><ellipse cx="60" cy="60" rx="56" ry="22" fill="none" stroke="#10253B" stroke-width="1.4" stroke-dasharray="3 4" opacity=".55" transform="rotate(-20 60 60)"/><circle cx="111" cy="42" r="4.5" fill="#FACC15" stroke="#10253B" stroke-width="1.2"/></g>
  ${N(44, 40)}${P(62, 34)}${N(78, 44)}${P(36, 58)}${N(84, 62)}${P(46, 76)}${N(64, 80)}${P(78, 78)}${N(60, 58)}
  <rect x="38" y="48" width="44" height="16" rx="7" fill="#e0f5fc" fill-opacity=".55" stroke="#10253B" stroke-width="2"/>
  <g class="nuc-olho" style="transform-origin:60px 56px"><circle cx="50" cy="56" r="4.6" fill="#fff"/><circle cx="70" cy="56" r="4.6" fill="#fff"/><circle cx="50.8" cy="56.6" r="2.4" fill="#10253B"/><circle cx="70.8" cy="56.6" r="2.4" fill="#10253B"/></g>
  <path d="M53 68q7 5 14 0" fill="none" stroke="#10253B" stroke-width="2.2" stroke-linecap="round"/>
  <g><circle cx="98" cy="92" r="9" fill="#fff" fill-opacity=".7" stroke="#10253B" stroke-width="2.4"/><path d="M91.5 98.5 84 106" stroke="#10253B" stroke-width="4" stroke-linecap="round"/></g>
</svg>`;

/* falas por área; o mascote não tira pontos e explica em vez de corrigir no seco */
export const FALAS = {
  inicio: "Eu sou o Nuclídeo. Cada núcleo instável conta uma história até ficar estável. Vamos seguir as séries?",
  nuclideos: "Escolha um nuclídeo. Na ficha, eu mostro de onde veio cada número e faço a conta até o fim da série.",
  nuclideo: "Repare: α tira 4 de A e 2 de Z; β⁻ não mexe em A e soma 1 em Z. E γ? Não muda nenhum dos dois.",
  series: "Cada seta é um decaimento. Seta para baixo e à esquerda: α. Seta para cima e à esquerda: β⁻.",
  jornada: "Dez mundos, do átomo à sociedade. Escolha a sua trilha e comece pelo Mundo 1, ou vá direto ao que precisa.",
  biblioteca: "Escolha um núcleo e uma emissão: eu aplico a lei e confiro na base se esse decaimento acontece mesmo.",
  cientistas: "Cada descoberta veio de muita gente trabalhando junta. Leia as fichas e depois jogue: quem fez o quê?",
  modelos: "Escolha um núcleo e um estilo. Toque num próton ou num nêutron, e compare dois núcleos lado a lado. Eu também estou aqui em 3D!",
  divulgar: "Cada imagem sai com os créditos e a fonte dos dados. Confira o texto antes de publicar.",
  universo: "Visite as salas do Universo Nuclear VR. Em RV, olhe para o anel amarelo para ir ao próximo ponto.",
  ra: "Aponte a câmera para o marcador. Com um núcleo e uma emissão lado a lado, eu mostro a transformação!",
  cartoesra: "Escolha os cartões e a versão. Imprima em tamanho real para o marcador ser lido.",
  laboratorio: "Escreva a sua hipótese antes de simular. Depois compare com os dados: é assim que a ciência avança!",
  meiavida: "Um núcleo sozinho é imprevisível; muitos juntos seguem a curva. Aumente N₀ e veja a diferença.",
  investigar: "Problema, hipótese, dados, evidências e conclusão. Guarde cada etapa no caderno científico.",
  mundoreal: "A radiação tem usos e riscos. Pense nos benefícios, nos limites e nas questões éticas de cada caso.",
  caderno: "Tudo o que você guardou fica neste aparelho. Baixe o arquivo para entregar ao professor.",
  progresso: "O XP vem do que você já fez: refazer não soma de novo e errar não tira pontos. Cada medalha mostra quanto falta.",
  turmas: "Com o código da turma, as tarefas de quem dá a aula aparecem aqui e se marcam sozinhas quando você termina.",
  aovivo: "Na aula ao vivo, cada pessoa usa o próprio aparelho. Você pode sair quando quiser e voltar com o código.",
  professor: "Aqui está o caderno do professor: oito momentos, aulas de 50 minutos e o mapa da BNCC. Cada nome azul abre o recurso.",
  painel: "O painel mostra o caminho em números e gráficos. Cada gráfico tem a mesma informação em tabela, logo abaixo.",
  questoes: "Use as ajudas sem medo: errar aqui não tira pontos. Depois de responder, veja o tipo de erro e a resolução.",
  certificado: "Confira o seu nome e imprima. O certificado registra a participação, sem nota nem carga horária.",
  sobre: "Aqui está de onde vem cada informação, quem criou o jogo e o que foi corrigido nas cartas.",
  auditoria: "Só conta como pronto o que foi testado. O resto fica com o status certo, sem enfeitar."
};

/* põe o mascote no cabeçalho da página e devolve { dizer, desmontar } */
export function mascote(cab, fala){
  const d = document.createElement("div"); d.className = "nuc";
  d.innerHTML = `<p class="balao" role="status"></p><div class="nuc-c">${DESENHO}</div>`;
  cab.classList.add("cab-j"); cab.appendChild(d);
  const b = $(".balao", d), dizer = t => { b.textContent = t; }; dizer(fala);
  return { dizer, desmontar(){ d.remove(); } };
}
export function vestir(el, rota){
  const cab = $(".cab", el), fala = FALAS[rota];
  if (!cab || !fala || $(".nuc", el)) return () => {};
  if (!$(".cab-t", cab)) { const t = document.createElement("div"); t.className = "cab-t"; t.append(...cab.childNodes); cab.append(t); }
  const m = mascote(cab, fala); return m.desmontar;
}
