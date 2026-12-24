/* SeparaLab 360° · Simular (hub) */
import { P, cartao } from "./util.js?v=20261224d";
const AREAS = [
  ["#/mixbuilder", "🧪", "MixBuilder", "Monte misturas, mude temperatura e pressão, agite e espere; o FaseCheck avalia sua classificação", "mixbuilder"],
  ["#/transformacoes", "🎞️", "Transformação das fases", "Aqueça, resfrie, dissolva e aguarde, quadro a quadro", "transformacoes"],
  ["#/curvas", "📈", "Curvas de aquecimento", "Substância pura, mistura, eutética, azeotrópica e efeito da pressão", "curvas"],
  ["#/destilacao", "🔥", "Destilação simples guiada", "20 passos com a montagem em 3D e a simulação das temperaturas", "destilacao"],
  ["#/comparador", "⚖️", "Comparador de métodos", "Dois métodos lado a lado para a mesma mistura", "comparador"],
  ["#/propriedades", "📏", "Simuladores de propriedades", "Densidade, solubilidade, ebulição e pressão, Stokes e outros", "propriedades"]
];
export function montar(el){
  el.innerHTML = `<h1>🔬 Simular</h1><p class="lead">Simulações baseadas em propriedades tabeladas. Os modelos e as simplificações estão descritos em cada tela e na página <a href="#/sobre">Sobre</a>.</p>
    <div class="grade">${AREAS.map(([h, e, ti, s, r]) => cartao({ href: h, emoji: e, titulo: ti, texto: s, selo: P.vistos.includes(r) ? "visitado" : "" })).join("")}</div>`;
}
