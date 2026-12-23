/* SeparaLab 360° · início: nível de ensino, trilha e mapa do laboratório */
import { $$, P, NIVEIS, cartao, xpTotal, nivelXp } from "./util.js";
const trocarNivel = n => document.dispatchEvent(new CustomEvent("sl:trocarNivel", { detail: n }));

const TRILHA = [
  ["#/materia", "🧱", "1. Matéria", "Corpo, objeto, massa, volume, estados e fenômenos"],
  ["#/substancias", "⚛️", "2. Substâncias e misturas", "Simples, compostas, misturas, soluções, coloides"],
  ["#/fases", "🧩", "3. Fases e Componentes", "Sistema, fase, componente e o banco de 18 sistemas"],
  ["#/mixbuilder", "🧪", "4. MixBuilder + FaseCheck", "Monte misturas e classifique (100 pontos)"],
  ["#/propriedades", "📏", "5. Propriedades", "18 propriedades e os métodos que as exploram"],
  ["#/processos", "⚗️", "6. Processos", "Catálogo completo, 12 etapas por processo"],
  ["#/separaflow", "🧭", "7. SeparaFlow e missões", "Monte e execute sequências de separação"]
];
export function montar(el){
  const x = xpTotal(), n = nivelXp(x);
  el.innerHTML = `
  <section class="heroi">
    <div>
      <p class="etiqueta" style="background:rgba(255,255,255,.15);color:#fff">Laboratório virtual · GEPTEC</p>
      <h1>SeparaLab 360°</h1>
      <p class="lead">Compreenda a matéria, construa misturas, identifique fases e componentes, escolha processos de separação, monte experimentos e avalie cientificamente os resultados.</p>
      <div class="linha"><a class="bt verde" href="#/mixbuilder">🧪 Abrir o MixBuilder</a><a class="bt" href="#/aprender">📚 Aprender antes de experimentar</a></div>
      <p class="autoria">Conteúdo de referência: <b>Tópico 5 – Processos de Separação de Misturas</b>, da série <i>Alquimia com o Prof. Ayrton</i>, do Prof. Dr. Ayrton Matheus da Silva Nascimento. Os textos foram revisados cientificamente; as correções estão em <a href="#/sobre" style="color:#fff">Revisão científica</a>.</p>
    </div>
    <div>
      <p style="margin:.2rem 0 .4rem;font-weight:700">Escolha o seu nível de ensino</p>
      <div class="niveis">${Object.entries(NIVEIS).map(([k, v]) => `<button type="button" data-n="${k}" aria-pressed="${P.nivel === k}">${v}</button>`).join("")}</div>
      <p style="font-size:.88rem;color:#d8f1ea;margin-top:.6rem">A linguagem, os desafios, as explicações e os cálculos se adaptam ao nível. Dá para trocar a qualquer momento pelo botão 🎓 do topo.</p>
      ${x ? `<p style="margin-top:.6rem"><b>${x} XP</b> · nível ${n.n} (${n.nome}) · <a href="#/painel" style="color:#fff">ver painel</a></p>` : ""}
    </div>
  </section>
  <h2>Trilha sugerida</h2>
  <div class="grade">${TRILHA.map(([h, e, t, s]) => cartao({ href: h, emoji: e, titulo: t, texto: s })).join("")}</div>
  <h2>Mais ambientes</h2>
  <div class="grade">
    ${cartao({ href: "#/destilacao", emoji: "🔥", titulo: "Destilação simples guiada", texto: "20 passos, da escolha do método ao cálculo da recuperação" })}
    ${cartao({ href: "#/transformacoes", emoji: "🎞️", titulo: "Transformação das fases", texto: "Aqueça, dissolva, resfrie e veja as fases mudarem" })}
    ${cartao({ href: "#/curvas", emoji: "📈", titulo: "Curvas de aquecimento", texto: "Puras, misturas, eutéticas e azeotrópicas" })}
    ${cartao({ href: "#/comparador", emoji: "⚖️", titulo: "Comparador de métodos", texto: "Dois ou três processos lado a lado" })}
    ${cartao({ href: "#/laboratorios", emoji: "🏭", titulo: "Laboratórios temáticos", texto: "Sangue, refinaria, salina, ar, cromatografia, ETA e mais" })}
    ${cartao({ href: "#/vidrarias", emoji: "🧫", titulo: "Vidrarias (LABQUIM)", texto: "Modelos 3D, RA e RV do acervo do LABQUIM" })}
    ${cartao({ href: "#/quiz", emoji: "❓", titulo: "Quiz", texto: "Lista 5 do material e questões autorais: treino, diagnóstica e final" })}
    ${cartao({ href: "#/painel", emoji: "📊", titulo: "Painel", texto: "Seu progresso, medalhas e recomendações" })}
  </div>
  <p class="nota" style="margin-top:1rem">Etapa 1 da plataforma. Turmas, salas ao vivo, painel do professor, laboratório 3D navegável e RA/RV próprios do SeparaLab são as próximas etapas: veja a lista completa em <a href="#/sobre">o que falta</a>. Hoje, o 3D, a RA e a RV das vidrarias vêm do acervo do LABQUIM.</p>`;
  $$(".niveis button", el).forEach(b => b.onclick = () => trocarNivel(b.dataset.n));
}
