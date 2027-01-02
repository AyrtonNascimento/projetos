/* Ludo das Ligações Químicas · os oito mundos da Aventura e as regras das fases, sem tela (usado pela página e pelos testes). */
import { QUESTOES } from "./questoes.js";

export const MUNDOS = [
  { nome: "Reino dos Átomos", ic: "⚛️", temas: ["valencia", "ligacao"], hist: "Tudo começa no átomo. Conte os elétrons da camada de valência e descubra por que os átomos se ligam." },
  { nome: "Vale dos Íons", ic: "⚡", temas: ["ions", "ionica"], hist: "No vale, metais cedem elétrons e ametais os recebem. Monte os íons e os cristais." },
  { nome: "Cidade Covalente", ic: "🤝", temas: ["covalente", "octeto"], hist: "Na cidade, os átomos dividem pares de elétrons. Mas nem todo mundo segue o octeto." },
  { nome: "Fortaleza Metálica", ic: "🛡️", temas: ["metalica", "propriedades"], hist: "Um mar de elétrons segura a fortaleza. Por que o metal conduz, brilha e se dobra sem quebrar?" },
  { nome: "Universo Molecular", ic: "🧬", temas: ["geometria"], hist: "As moléculas têm forma. Gire os modelos 3D e descubra a geometria de cada uma." },
  { nome: "Reino da Polaridade", ic: "🧲", temas: ["polaridade"], hist: "Quem puxa mais os elétrons? Siga as setas dos dipolos e veja se elas se anulam." },
  { nome: "Mundo das Interações", ic: "💧", temas: ["intermoleculares"], hist: "Entre as moléculas também há atração: ligação de hidrogênio, dipolos e London." },
  { nome: "Zona de Isolamento Químico", ic: "🌌", temas: ["orbitais"], final: true, hist: "A prova final: orbitais, hibridização e as questões mais difíceis de todos os mundos." }
];
export const FASES = 3, POR_FASE = 5, PASSA = 3;
/* as questões de um mundo, em três fatias por dificuldade */
export function fatias(m){
  const pool = QUESTOES.filter(q => m.temas.includes(q.t) || (m.final && q.n >= 4)).sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1));
  const t = Math.ceil(pool.length / FASES); return [0, 1, 2].map(i => pool.slice(i * t, (i + 1) * t));
}
export const estrelas = certas => certas >= 5 ? 3 : certas === 4 ? 2 : certas >= PASSA ? 1 : 0;
export const chave = (m, f) => `${m + 1}-${f + 1}`;
export const aberta = (AV, m, f) => (m === 0 && f === 0) || (f > 0 ? (AV[chave(m, f - 1)] || 0) > 0 : (AV[chave(m - 1, FASES - 1)] || 0) > 0);

