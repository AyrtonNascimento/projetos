/* OxiCartas · Oxi, o mascote: o oxigênio com chapéu de feiticeiro. Fica ao lado do título, fala uma dica e reage às respostas. O desenho e a cena são comuns a todos os jogos (../../mascote/). */
import { mascote, aoLado } from "../../mascote/mascote.js"; import { semAnimar } from "./util.js";
const sorteia = L => L[Math.floor(Math.random() * L.length)], BOAS = ["Isso! Você achou o grupo certo.", "Muito bem! O oxigênio não engana você.", "Certo! Olhou para os vizinhos do oxigênio."], QUASE = ["Quase. Veja quem está ligado ao oxigênio.", "Tudo bem errar aqui. Leia a explicação e siga.", "Tem carbonila? Comece por essa pergunta."];
const FALAS = {
  jogar: "Oi, eu sou o Oxi! Cor igual vale, mas ligação de função vale mais XP.",
  aprender: "Achou o oxigênio? Então olhe para os vizinhos dele.",
  desafios: "O Feiticeiro é meu amigo. Leia com calma e olhe para o oxigênio!",
  sala: "Peça o código a quem conduz. Aqui a turma toda joga junta!",
  turmas: "Tem o código da turma? É só digitar aqui.",
  cartas: "Toque em uma carta para abrir a ficha. Tente dizer a função antes!",
  auditoria: "Aqui mostramos o que mudou em relação ao papel, carta por carta.",
  desempenho: "Veja o quanto você já caminhou!",
  sobre: "Aqui está de onde vem cada informação e o que ainda falta."
};
let agora = null; export const reagir = ok => { if (agora?.el.isConnected) { agora.dizer(sorteia(ok ? BOAS : QUASE)); agora.reagir(ok ? "certa" : "errada"); } };
export function despir(){ agora?.desmontar(); agora = null; }
export function vestir(el, r){ const cab = el.querySelector(".cab"); if (!FALAS[r] || !cab) return; despir(); agora = aoLado(cab, { quem: "oxi", fala: FALAS[r], calmo: semAnimar }); }
export const receber = el => { despir(); agora = mascote(el, { quem: "oxi", fala: "Oi, eu sou o Oxi! Vamos misturar cartas e Química?", calmo: semAnimar }); };
