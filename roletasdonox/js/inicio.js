/* Roletas do NOX · início: Reducery ao lado da roda em 3D, as quatro roletas, as áreas, um exemplo resolvido e as conquistas */
import { $ } from "../../geometriamolecular/js/util.js";
import { ROLETAS, NIVEIS, TEMATICAS, roletaSVG } from "./nox/roletas.js";
import { capturarCena } from "./cap.js";
import { suporta3D, conquistas, CARTAS, DISTINTAS } from "./festa.js";
import { COISAS } from "./nox/mundo.js";
import { DESENHO } from "./mascote.js";
import { resolver, formulaHTML } from "./nox/quimica.js";
import { preencher } from "./offline.js";

/* só o que já existe */
const AREAS = [
  ["aprender", "Aprender", "Cinco unidades: átomos e íons, o que é o NOX, como determinar, oxidação e redução, e eletroquímica.", "#ff9d4d", "M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2ZM12 6v14"],
  ["jogar", "Jogar", "Gire a roleta, descubra o NOX e guarde elétrons no baú. Individual, em dupla ou em grupos.", "#aede00", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 3v9l6.4 6.4M12 12l-8.5 3"],
  ["laboratorio", "Laboratório de Eletroquímica", "Monte pilhas em 3D, veja os elétrons no fio, faça a eletrólise da água e compare seis pregos.", "#7be0a0", "M9 3h6M10 3v6L4.500 19a1.500 1.500 0 0 0 1.300 2h12.400a1.500 1.500 0 0 0 1.300-2L14 9V3M7.500 15h9"],
  ["cotidiano", "Onde está o NOX?", `${COISAS.length} situações do dia a dia em 3D, com realidade aumentada e virtual. Quem se oxida?`, "#ffb3c7", "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500 21 21M8 10.500h5"],
  ["cartas", "Cartas do jogo", `As ${CARTAS.length} cartas originais, com a resposta e a resolução comentada.`, "#5cc8ff", "M5 4h10v14H5ZM9 21h10V8M8 9h4M8 13h4"],
  ["calcular", "Calcular NOX", "Escreva uma fórmula e veja a conta passo a passo, com as regras usadas.", "#ffe100", "M6 3h12v18H6ZM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"],
  ["tabela", "Tabela do NOX", "As regras e a tabela periódica com os NOX mais comuns de cada elemento.", "#cda6f5", "M3 5h18v14H3ZM3 10h18M3 15h18M9 5v14M15 5v14"],
  ["simulado", "Simulado", "Escolha os assuntos, responda sem pressa e veja a resolução de cada questão.", "#7af0c8", "M5 3h14v18H5ZM8.500 8l1.200 1.200L12 7M8.500 14l1.200 1.200L12 13M14 8.500h2.500M14 14.500h2.500"],
  ["enem", "Questões do ENEM", "Questões oficiais de 2017 a 2025, com a fonte, o gabarito do INEP e a resolução.", "#5cc8ff", "M4 5h11v16H4ZM15 8l5 1.500-3.500 12-1.500-.500M7 10h5M7 14h5"],
  ["diario", "Diário de bordo", "Anote o que descobriu, onde errou e como corrigiu. Só você lê.", "#ffb3c7", "M6 3h13v18H6ZM6 7H4M6 12H4M6 17H4M10 8h5M10 12h5"],
  ["sala", "Sala ao vivo", "Entre com o código e jogue com a turma toda, cada pessoa no seu aparelho.", "#ff9d4d", "M4 5h16v10H4ZM8 20h8M12 15v5M9 10h.01M12 10h.01M15 10h.01"],
  ["professor", "Professor", "Abra uma sala ao vivo, crie turmas, roletas e provas, e veja uma sugestão de aula.", "#ffd21c", "M3 4h18v12H3ZM12 16v4M8 20h8M7 8h6M7 12h9"]
];
export function montar(el, ctx){
  const P = ctx.progresso.dados, tem3D = suporta3D(), M = conquistas(P), S = resolver("H2SO4"); let cena = null, cap = null, vivo = true;
  el.innerHTML = `<div class="jor">
  <section class="jor-h"><div><h1>Gire, descubra, aprenda e transforme!</h1>
      <p class="jor-s">Caiu em uma pergunta? Descubra o número de oxidação e guarde elétrons no baú. Cuidado com o BOOM! O mago Reducery ajuda com dicas e mostra a conta inteira.</p>
      <p class="linha"><a class="btn pri gr" href="#/jogar">Jogar</a><a class="btn gr" href="#/aprender">Aprender o NOX</a></p>
      <p class="linha" data-instalar hidden></p></div>
    <div class="palco3" id="inP">${tem3D ? "" : `<div class="sem-c">${roletaSVG(ROLETAS[3])}${DESENHO}</div>`}</div></section>
  <section class="mundo" aria-labelledby="inR"><header><h2 id="inR">Escolha a sua roleta</h2><p>As quatro do jogo original, dois níveis avançados e seis temas do dia a dia. Toque em uma para jogar.</p></header>
    <ul class="rodas">${Object.values(ROLETAS).map(R => `<li><a href="#/jogar/${R.id}">${roletaSVG(R)}<b>${R.nome}</b><small>${R.sub}, ${R.setores.length} divisões. ${R.quem}</small>${P.niveis.includes(R.id) ? "<em>✓ Terminada</em>" : ""}</a></li>`).join("")}</ul>
    <ul class="temas">${[...NIVEIS, ...TEMATICAS].map(R => `<li style="--c:${R.cor}"><a href="#/jogar/${R.id}"><b>${R.nome}</b><small>${R.sub}. ${R.quem}</small>${P.niveis.includes(R.id) ? "<em>✓ Terminada</em>" : ""}</a></li>`).join("")}</ul></section>
  <section class="jor-p" aria-labelledby="inA"><h2 id="inA">Por onde entrar</h2><ul class="portais">${AREAS.map(([r, t, d, c, p]) => `<li style="--c:${c}"><a href="#/${r}"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></i><span><b>${t}</b><small>${d}</small></span></a></li>`).join("")}</ul></section>
  <section class="mundo" aria-labelledby="inE"><header><h2 id="inE">Como se descobre um NOX</h2><p>O enxofre do ácido sulfúrico, passo a passo.</p></header>
    <div class="painel ex1"><p class="fg">${formulaHTML(S.partes, 0, 1)}</p><div><ol class="passos">${S.passos.map(p => `<li>${p}</li>`).join("")}</ol><p class="linha"><a class="btn" href="#/calcular">Testar outra fórmula</a></p></div></div></section>
  <section class="mundo" aria-labelledby="inC" id="conquistas"><header><h2 id="inC">Suas conquistas</h2><p>Você já acertou ${P.cartas.length} das ${DISTINTAS.length} perguntas diferentes${P.melhor ? `, e o seu maior baú teve ${P.melhor} elétrons` : ""}. Não há prêmio por velocidade.</p></header>
    <ul class="medalhas">${M.map(m => `<li class="${m.ok ? "ok" : ""}"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/>${m.ok ? '<path class="v" d="m13 23 6 6 12-14"/>' : `<text x="22" y="27" text-anchor="middle">e⁻</text>`}</svg><div><b>${m.t}</b><small>${m.d}. ${m.ok ? "Conquistada!" : `${m.v} de ${m.n}`}</small></div></li>`).join("")}</ul></section></div>`;
  if (tem3D) import("./cena3d.js").then(({ Cena }) => { if (!vivo) return; cena = new Cena($("#inP"), { quem: "tudo", R: ROLETAS[3], rotulo: "Cena 3D: o mago Reducery, de túnica azul e chapéu roxo, ao lado da Roleta 3, com oito divisões coloridas, que gira devagar." }); cena.reagir("acena"); cap = capturarCena($("#inP"), cena, () => "roletas-do-nox"); }).catch(e => { console.error(e); if (vivo) $("#inP").innerHTML = `<div class="sem-c">${roletaSVG(ROLETAS[3])}${DESENHO}</div>`; });
  preencher(el.querySelector("[data-instalar]"));
  return { desmontar(){ vivo = false; if (cap) cap.remover(); if (cena) cena.destruir(); } };
}
