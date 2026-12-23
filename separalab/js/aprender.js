/* SeparaLab 360° · Aprender (hub das centrais conceituais) */
import { P, cartao } from "./util.js";

const AREAS = [
  ["#/materia", "🌍", "Matéria e suas transformações", "Matéria, corpo, objeto, estados físicos, propriedades e fenômenos físicos e químicos", "materia"],
  ["#/substancias", "⚛️", "Substâncias puras e misturas", "Simples, compostas, misturas, coloides, eutéticas e azeotrópicas; monte modelos de partículas", "substancias"],
  ["#/fases", "🧩", "Fases e Componentes", "Sistema, fase, componente, interface; banco com 18 sistemas para classificar com o FaseCheck", "fases"],
  ["#/propriedades", "📏", "Propriedades físicas aplicadas", "Densidade, solubilidade, pontos de fusão e ebulição, magnetismo e outras, com simuladores", "propriedades"],
  ["#/vidrarias", "⚗️", "Vidrarias e equipamentos", "Acervo do LABQUIM com modelos 3D, Realidade Aumentada e Realidade Virtual", "vidrarias"]
];
export function montar(el){
  el.innerHTML = `<h1>📘 Aprender</h1>
    <p class="lead">Centrais conceituais baseadas no Tópico 5 – Processos de Separação de Misturas (série Alquimia com o Prof. Ayrton), com revisão científica. Os textos mudam de acordo com o nível de ensino escolhido no topo.</p>
    <div class="grade">${AREAS.map(([h, e, t, s, r]) => cartao({ href: h, emoji: e, titulo: t, texto: s, selo: P.vistos.includes(r) ? "visitado" : "" })).join("")}</div>
    <p class="dica">Algumas centrais ainda estão em preparação. Ao abrir uma delas, o aviso diz isso; nada é apresentado como pronto antes de funcionar.</p>`;
}
