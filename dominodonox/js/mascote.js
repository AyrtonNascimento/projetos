/* DOMINOX Digital · Domi, o mascote: fica ao lado do título de cada área, fala uma dica e reage às respostas. O desenho e a cena são comuns a todos os jogos (../../mascote/). */
import { mascote, aoLado } from "../../mascote/mascote.js"; import { semAnimar } from "./util.js";
const sorteia = L => L[Math.floor(Math.random() * L.length)], BOAS = ["Isso! A conta fechou.", "Muito bem! Sinal e número certos.", "Certo! Você seguiu os elétrons."], QUASE = ["Quase. Confira o sinal e refaça a soma.", "Tudo bem errar aqui. Leia a explicação e tente a próxima.", "Quem atrai mais os elétrons fica negativo. Tente de novo."];
const FALAS = {
  aprender: "Primeiro a ideia, depois a conta. Leia com calma, eu espero.",
  laboratorio: "Dê o seu palpite antes de ver o resultado. É assim que se faz ciência!",
  cotidiano: "O NOX está em toda parte. Olhe para quem perde elétrons.",
  tabela: "Toque em um elemento para ver os NOX mais comuns dele.",
  simulado: "Sem pressa. Leia, faça a conta e só então marque.",
  enem: "Primeiro ache a pergunta, depois volte ao texto.",
  diario: "Anote o que deu errado e como você corrigiu.",
  professor: "A aula é sua. Eu ajudo com as questões!",
  desempenho: "Veja o quanto você já caminhou!",
  sobre: "Aqui está de onde vem cada informação e o que ainda falta.",
  jogar: "Oi, eu sou a Domi! Encoste metades com o mesmo NOX.",
  pecas: "São 28 peças. Toque em uma para ver a conta dela.",
  auditoria: "Aqui mostramos o que foi conferido, peça por peça.",
  calculadora: "Monte a conta comigo: a soma tem que dar a carga.",
  treinar: "Treine no seu ritmo. Errar aqui também ensina."
};
let agora = null; export const reagir = ok => { if (agora) { agora.dizer(sorteia(ok ? BOAS : QUASE)); agora.reagir(ok ? "certa" : "errada"); } };
["nox:resposta", "nox:reagir"].forEach(n => document.addEventListener(n, e => reagir(e.detail)));   // as áreas que vêm das Roletas avisam assim
/* chamada por app.js antes de a página ser montada (inicio = o elemento onde ele fica grande) e desmontada na troca de página */
export function vestir(el, r){ const cab = el.querySelector(".cab"); if (!FALAS[r] || !cab) return null; return agora = aoLado(cab, { quem: "domi", fala: FALAS[r], calmo: semAnimar }); }
export const receber = el => agora = mascote(el, { quem: "domi", fala: "Oi, eu sou a Domi! Vamos descobrir o NOX?", calmo: semAnimar });
export function despir(){ agora?.desmontar(); agora = null; }
export const mago = { dizer: t => agora?.dizer(t) };
