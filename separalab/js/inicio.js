/* SeparaLab 360° · início: Erlen dá as boas-vindas, nível de ensino, jornada com o progresso real e portais */
import { $, $$, P, NIVEIS, esc, xpTotal, nivelXp, medalhas } from "./util.js?v=20261226r";
import { mascote } from "./mascote.js?v=20261226r";
import { calmo, comSom, definirCalmo, definirSom, confete } from "./festa.js?v=20261226r";
import { preencher } from "./offline.js?v=20261226r";
const trocarNivel = n => document.dispatchEvent(new CustomEvent("sl:trocarNivel", { detail: n }));

/* progresso de cada estação, calculado das atividades feitas (P.ativ) */
const A = () => P.ativ, pct = id => { const a = A()[id]; return a && a.max ? Math.min(100, Math.round(a.p / a.max * 100)) : 0; };
const conta = (pre, total) => Math.min(100, Math.round(Object.keys(A()).filter(k => k.startsWith(pre) && A()[k].p > 0).length / total * 100));
const JORNADA = [
  ["#/materia", "🧱", "Matéria", "Corpo, massa, volume, estados e fenômenos", () => pct("fenomenos")],
  ["#/substancias", "⚛️", "Substâncias e misturas", "Simples, compostas, soluções, coloides", () => pct("substancias")],
  ["#/fases", "🧩", "Fases e componentes", "Os 18 sistemas do banco", () => conta("sistema:", 18)],
  ["#/mixbuilder", "🧪", "MixBuilder", "Monte misturas e faça 5 FaseChecks", () => conta("fasecheck:", 5)],
  ["#/propriedades", "📏", "Propriedades", "Qual propriedade cada método explora", () => pct("propriedades")],
  ["#/processos", "⚗️", "Processos", "30 processos em 3D, 12 etapas cada", () => conta("processo:", 30)],
  ["#/separaflow", "🧭", "SeparaFlow e missões", "As 10 missões científicas", () => conta("missao:", 10)]
];
const PORTAIS = [
  ["#/destilacao", "🔥", "Destilação guiada", "20 passos com montagem em 3D", "laranja"],
  ["#/laboratorios", "🏭", "Laboratórios", "Sangue, refinaria, alambique, salina, ETA", "azul"],
  ["#/transformacoes", "🎞️", "Transformações", "Aqueça e veja as moléculas em 3D", "verde"],
  ["#/curvas", "📈", "Curvas", "Aquecendo, resfriando e os patamares", "vermelho"],
  ["#/comparador", "⚖️", "Comparador", "Métodos lado a lado", "roxo"],
  ["#/vidrarias", "🧫", "Vidrarias 3D · RA · RV", "O acervo do LABQUIM", "ciano"],
  ["#/quiz", "❓", "Quiz", "Lista 5 e questões autorais", "amarelo"],
  ["#/painel", "📊", "Painel", "Progresso, medalhas e recomendações", "cinza"],
  ["#/turmas", "👩‍🏫", "Turmas", "Tarefas do professor e progresso da turma", "verde"],
  ["#/aovivo", "📡", "Ao vivo", "Aula em tempo real com perguntas e cenas 3D", "vermelho"]
];
const OLA = ["Olá! Eu sou o Erlen. Dentro de mim tem água e óleo: duas fases, dois componentes!", "Bem-vindo ao laboratório! Vamos separar umas misturas hoje?", "Oi! Sabia que a água do mar vira água doce por destilação?"];

export function montar(el){
  const x = xpTotal(), n = nivelXp(x), faixa = n.prox ? Math.round((x - n.base) / (n.prox - n.base) * 100) : 100, med = medalhas(), ganhas = med.filter(m => m[3]).length;
  const prog = JORNADA.map(j => j[4]()), i0 = prog.findIndex(p => p < 100), aqui = i0 < 0 ? JORNADA.length - 1 : i0;
  el.innerHTML = `
  <section class="heroi heroi-erlen">
    <div class="heroi-m" id="inErlen"></div>
    <div class="heroi-t">
      <p class="etiqueta" style="background:rgba(255,255,255,.15);color:#fff">Laboratório virtual · GEPTEC</p>
      <h1>SeparaLab 360°</h1>
      <p class="lead">Compreenda a matéria, construa misturas, identifique fases e componentes, escolha processos de separação, monte experimentos em 3D e avalie os resultados.</p>
      <div class="linha"><a class="bt verde" href="${JORNADA[aqui][0]}">▶ ${x ? "Continuar a jornada" : "Começar a jornada"}</a><a class="bt" href="#/mixbuilder">🧪 MixBuilder</a></div>
      <div class="nivel-xp">
        <div><b>Nível ${n.n} · ${esc(n.nome)}</b><span>${x} XP${n.prox ? ` · faltam ${n.prox - x} para o nível ${n.n + 1}` : ""}</span></div>
        <div class="xpb" role="progressbar" aria-label="Progresso até o próximo nível" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${faixa}"><i style="width:${Math.max(2, faixa)}%"></i></div>
        <span>🏅 ${ganhas} de ${med.length} medalhas</span>
      </div>
    </div>
  </section>
  <section class="painel niveis-box">
    <p style="margin:0 0 .4rem;font-weight:700">🎓 Seu nível de ensino</p>
    <div class="niveis">${Object.entries(NIVEIS).map(([k, v]) => `<button type="button" data-n="${k}" aria-pressed="${P.nivel === k}">${v}</button>`).join("")}</div>
    <div class="linha prefs"><button type="button" class="bt mini" id="inSom" aria-pressed="${comSom()}">${comSom() ? "🔊 Som ligado" : "🔇 Som desligado"}</button>
      <button type="button" class="bt mini" id="inCalmo" aria-pressed="${calmo()}">${calmo() ? "🧘 Modo calmo ligado" : "✨ Animações ligadas"}</button>
      <span class="dica">A linguagem e os desafios se adaptam ao nível. O modo calmo para as animações e o confete.</span></div>
    <p class="linha" data-instalar hidden></p>
  </section>
  <h2>🗺️ Sua jornada</h2>
  <ol class="jornada">${JORNADA.map(([h, e, t, s], i) => `<li class="${prog[i] === 100 ? "feita" : ""} ${i === aqui ? "aqui" : ""}"><a href="${h}" style="--p:${prog[i]}%">
    <span class="est"><span aria-hidden="true">${e}</span></span><span class="est-t"><b>${i + 1}. ${t}</b><span>${s}</span><span class="est-p">${prog[i] === 100 ? "✅ concluída" : prog[i] ? `${prog[i]}% feito` : i === aqui ? "👉 você está aqui" : "a explorar"}</span></span></a></li>`).join("")}</ol>
  <h2>🚪 Portais do laboratório</h2>
  <div class="portais">${PORTAIS.map(([h, e, t, s, c]) => `<a class="portal ${c}" href="${h}"><span class="p-ic" aria-hidden="true">${e}</span><b>${t}</b><span>${s}</span></a>`).join("")}</div>
  <p class="autoria-in">Conteúdo de referência: <b>Tópico 5 – Processos de Separação de Misturas</b>, da série <i>Alquimia com o Prof. Ayrton</i>, do Prof. Dr. Ayrton Matheus da Silva Nascimento. Os textos foram revisados cientificamente; as correções estão em <a href="#/sobre">Sobre</a>.</p>`;
  $$(".niveis button", el).forEach(b => b.onclick = () => trocarNivel(b.dataset.n));
  $("#inSom", el).onclick = e => { definirSom(!comSom()); e.target.setAttribute("aria-pressed", String(comSom())); e.target.textContent = comSom() ? "🔊 Som ligado" : "🔇 Som desligado"; };
  $("#inCalmo", el).onclick = e => { definirCalmo(!calmo()); e.target.setAttribute("aria-pressed", String(calmo())); e.target.textContent = calmo() ? "🧘 Modo calmo ligado" : "✨ Animações ligadas"; if (!calmo()) confete(40); };
  const m = mascote($("#inErlen", el), x ? `Que bom te ver de novo! Você está no nível ${n.n}. Bora para a estação ${aqui + 1}: ${JORNADA[aqui][2]}?` : OLA[Math.floor(Math.random() * OLA.length)], { grande: true });
  preencher(el.querySelector("[data-instalar]"));
  return { desmontar(){ m.desmontar(); } };
}
