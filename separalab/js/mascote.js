/* SeparaLab 360° · Erlen com balão de fala: no início (grande) e no cabeçalho de cada área (pequeno).
   Fala uma dica da área, comemora os acertos e consola nos erros. */
import { DESENHO } from "./erlen-desenho.js?v=20261226r";
import { suporta3D } from "./util.js?v=20261226r";

const BOAS = ["Isso! Fase separada com sucesso.", "Certo! Você leu bem as propriedades.", "Boa! Isso é pensar como cientista.", "Acertou! Nem precisou de centrífuga."];
const QUASE = ["Quase. Leia o porquê: ele mostra o caminho.", "Essa engana muita gente. Tente de novo.", "Tudo bem errar aqui: é laboratório virtual!", "Hmm, olhe de novo as fases e os componentes."];
const sorteia = l => l[Math.floor(Math.random() * l.length)];
export const FALAS = {
  turmas: "Entre na turma com o código do professor. As tarefas feitas ganham um ✅ sozinhas!",
  aovivo: "Aula ao vivo! Responda no seu tempo. Se precisar, o botão Sair fica sempre aqui em cima.",
  aprender: "Comece pela matéria: tudo o que tem massa e ocupa espaço.",
  materia: "Toque nas imagens: elas giram em 3D. Até o ar do balão é matéria!",
  substancias: "Água pura tem uma substância. Água com sal, duas. E eu tenho água e óleo!",
  fases: "Fase é o que o olho (ou o microscópio) vê separado. Componente é cada substância.",
  propriedades: "Cada método de separação explora uma propriedade. Qual será a desta vez?",
  mixbuilder: "Escolha os materiais, misture e aqueça. Depois me diga quantas fases você vê.",
  simular: "Aqueça, resfrie e veja as fases mudarem na hora.",
  transformacoes: "Aqueça devagar e observe: quando a temperatura para de subir, algo está mudando de estado.",
  curvas: "Patamar no gráfico = mudança de estado. Substância pura tem patamar reto!",
  processos: "São 30 processos. Abra um e veja acontecer em 3D, passo a passo.",
  processo: "Assista à cena, leia o conceito e depois faça as 12 etapas.",
  comparador: "Coloque dois métodos lado a lado: qual separa melhor esta mistura?",
  destilacao: "Primeiro a água do condensador, depois o aquecimento. Não esqueça!",
  separaflow: "Monte a sequência: às vezes há mais de um caminho certo.",
  missoes: "Cada missão tem um problema real. Vamos resolver juntos?",
  laboratorios: "Do sangue à refinaria: a separação está em todo lugar.",
  vidrarias: "Gire as vidrarias em 3D e ponha na sua mesa com a RA.",
  quiz: "Leia com calma. Cada resposta tem explicação.",
  painel: "Aqui está tudo o que você já conquistou. Que tal a próxima medalha?",
  sobre: "Aqui está de onde vem cada informação e o que foi corrigido."
};

/* põe o mascote em "el" e devolve { dizer, reagir, desmontar } */
export function mascote(el, fala, { grande = false } = {}){
  const d = document.createElement("div"); d.className = "erlen" + (grande ? " grande" : "");
  d.innerHTML = `<p class="balao" role="status"></p><div class="erlen-c">${suporta3D() ? "" : DESENHO}</div>`; el.appendChild(d);
  const b = d.querySelector(".balao"), c = d.querySelector(".erlen-c"); let palco = null, vivo = true;
  const dizer = t => { b.textContent = t; b.classList.remove("pula"); void b.offsetWidth; b.classList.add("pula"); };
  const reagir = tipo => { if (palco) palco.reagir(tipo); };
  dizer(fala);
  const resp = e => { dizer(sorteia(e.detail ? BOAS : QUASE)); reagir(e.detail ? "certa" : "errada"); };
  const xp = e => { dizer(`+${e.detail} XP! Continue assim.`); reagir("certa"); };
  document.addEventListener("sl:resposta", resp); document.addEventListener("sl:xp", xp);
  if (suporta3D()) import("./erlen.js?v=20261226r").then(({ PalcoErlen }) => { if (!vivo) return; palco = new PalcoErlen(c); palco.reagir("acena"); }).catch(e => { console.error(e); c.innerHTML = DESENHO; });
  return { dizer, reagir, desmontar(){ vivo = false; document.removeEventListener("sl:resposta", resp); document.removeEventListener("sl:xp", xp); if (palco) palco.destruir(); d.remove(); } };
}
/* chamada pelo app depois de cada página (menos o início): Erlen entra ao lado do título */
export function vestir(el, rota){
  const fala = FALAS[rota], h1 = el.querySelector("h1, h2"); if (!fala || !h1 || el.querySelector(".erlen")) return () => {};
  const cab = document.createElement("div"); cab.className = "cab-erlen"; h1.before(cab); const txt = document.createElement("div"); txt.className = "cab-t"; cab.append(txt);
  // leva o título e o parágrafo de abertura para o cabeçalho
  txt.append(h1); const lead = cab.nextElementSibling; if (lead && lead.matches("p.lead")) txt.append(lead);
  const m = mascote(cab, fala); return () => m.desmontar();
}
