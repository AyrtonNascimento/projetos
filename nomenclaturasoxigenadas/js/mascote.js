/* OxiNomes · Nomi, o mascote: um carbono de quatro braços com crachá. O desenho e a cena são comuns a todos os jogos (../../mascote/). */
import { mascote, aoLado } from "../../mascote/mascote.js"; import { semAnimar } from "./util.js";
const sorteia = L => L[Math.floor(Math.random() * L.length)], BOAS = ["Isso! Você leu o nome até o fim.", "Muito bem! O final do nome não engana.", "Certo! Agora dê nome a outra."], QUASE = ["Quase. Olhe para o final do nome.", "Tudo bem errar aqui. Leia a explicação e siga.", "Leia o nome em partes: carbonos, ligação, função."];
const FALAS = { jogar: "Oi, eu sou o Nomi! Eu faço quatro ligações. Você liga função e nome.", aprender: "Todo nome é um crachá: o final diz a função.", cartas: "Toque em uma carta para abrir a ficha. Tente desenhar a estrutura antes!", auditoria: "Aqui está o que mudou em relação ao papel, nome por nome.", desempenho: "Veja o quanto você já caminhou!", sobre: "Aqui está de onde vem cada informação e o que ainda falta." };
let agora = null; export const reagir = ok => { if (agora?.el.isConnected) { agora.dizer(sorteia(ok ? BOAS : QUASE)); agora.reagir(ok ? "certa" : "errada"); } };
export function despir(){ agora?.desmontar(); agora = null; }
export function vestir(el, r){ const cab = el.querySelector(".cab"); if (!FALAS[r] || !cab) return; despir(); agora = aoLado(cab, { quem: "nomi", fala: FALAS[r], calmo: semAnimar }); }
export const receber = el => { despir(); agora = mascote(el, { quem: "nomi", fala: "Oi, eu sou o Nomi! Leia o meu crachá e descubra quem é quem.", calmo: semAnimar }); };
