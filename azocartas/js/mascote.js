/* AzoCartas · Azo, o mascote: o nitrogênio com chapéu de feiticeiro. Fica ao lado do título, fala uma dica e reage às respostas. O desenho e a cena são comuns a todos os jogos (../../mascote/). */
import { mascote, aoLado } from "../../mascote/mascote.js"; import { semAnimar } from "./util.js";
const sorteia = L => L[Math.floor(Math.random() * L.length)], BOAS = ["Isso! Você achou o grupo certo.", "Muito bem! O nitrogênio não engana você.", "Certo! Olhou para os vizinhos do nitrogênio."], QUASE = ["Quase. Veja quem está ligado ao nitrogênio.", "Tudo bem errar aqui. Leia a explicação e siga.", "O N tem oxigênio? Comece por essa pergunta."];
const FALAS = {
  jogar: "Oi, eu sou o Azo! Cor igual vale, mas ligação de função vale mais XP.",
  aprender: "Achou o nitrogênio? Então olhe para os vizinhos dele.",
  desafios: "O Feiticeiro é meu amigo. Leia com calma e olhe para o nitrogênio!",
  cartas: "Toque em uma carta para abrir a ficha. Tente dizer a função antes!",
  desempenho: "Veja o quanto você já caminhou!",
  sobre: "Aqui está de onde vem cada informação e o que ainda falta."
};
let agora = null; export const reagir = ok => { if (agora?.el.isConnected) { agora.dizer(sorteia(ok ? BOAS : QUASE)); agora.reagir(ok ? "certa" : "errada"); } };
export function despir(){ agora?.desmontar(); agora = null; }
export function vestir(el, r){ const cab = el.querySelector(".cab"); if (!FALAS[r] || !cab) return; despir(); agora = aoLado(cab, { quem: "azo", fala: FALAS[r], calmo: semAnimar }); }
export const receber = el => { despir(); agora = mascote(el, { quem: "azo", fala: "Oi, eu sou o Azo! Vamos misturar cartas e Química?", calmo: semAnimar }); };
