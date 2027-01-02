/* Ludo das Ligações Químicas · meu desempenho: o pedagógico (XP) separado do estratégico (partidas) */
import { esc } from "./util.js";
import { xp, nivel, medalhas, PONTOS, ATIVIDADES, LAB_PARTES } from "./xp.js";
import { TEMAS, CARTAS } from "./cartas.js";
import { MODULOS } from "./conteudo/modulos.js";
import { recomendados } from "./aprender.js";

export function montar(el, ctx){
  const P = ctx.P, t = xp(P), nv = nivel(t), M = medalhas(P);
  const temas = Object.entries(TEMAS).map(([k, v]) => { const [a, n] = P.temas[k] || [0, 0]; return [v, a, n]; });
  const erradas = CARTAS.filter(c => P.cartas[c.id] && P.cartas[c.id][0] < P.cartas[c.id][1]);
  el.innerHTML = `<section class="pagina"><h1>Meu desempenho</h1>
  <p class="lead">Dois placares que não se misturam: o que você aprendeu (XP) e como foram as partidas. Vencer não vale nota.</p>
  <h2>Aprendizagem</h2><div class="nivel"><p><b>${esc(nv.nome)}</b> · ${t} XP</p><div class="barra" role="progressbar" aria-label="Progresso até o próximo nível" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(nv.frac * 100)}"><span style="width:${Math.round(nv.frac * 100)}%"></span></div><p class="mini">${nv.prox ? `Faltam ${nv.falta} XP para ${esc(nv.prox)}.` : "Você chegou ao último nível."}</p></div>
  <table class="tabela"><caption>Acertos por tema</caption><thead><tr><th scope="col">Tema</th><th scope="col">Acertos</th><th scope="col">Respostas</th></tr></thead><tbody>${temas.map(([v, a, n]) => `<tr><th scope="row">${esc(v)}</th><td>${a}</td><td>${n}</td></tr>`).join("")}</tbody></table>
  ${erradas.length ? `<h3>Para revisar</h3><ul>${erradas.map(c => `<li><a href="#/cartas/${c.id}">${esc(c.p)}</a></li>`).join("")}</ul>` : ""}
  <h3>Aprender e LabLigações</h3><ul><li>Módulos concluídos: ${MODULOS.filter(m => P.mods[m.id]?.fim).length} de ${MODULOS.length}</li><li>Exercícios certos de primeira: ${MODULOS.reduce((a, m) => a + (P.mods[m.id]?.ex || []).filter(x => x === 1).length, 0)} de ${MODULOS.reduce((a, m) => a + m.ex.length, 0)}</li><li>Partes do LabLigações concluídas: ${LAB_PARTES.filter(k => P.lab[k]).length} de ${LAB_PARTES.length}</li></ul>
  ${recomendados(P).length ? `<p><b>Módulos recomendados pelas cartas erradas:</b> ${recomendados(P).map(m => `<a href="#/aprender/${m.id}">Módulo ${m.n} · ${esc(m.titulo)}</a>`).join(" · ")}</p>` : ""}
  <h3>Banco de questões e Desafios</h3><ul><li>Questões acertadas de primeira: ${Object.keys(P.qs || {}).length}</li>${Object.entries(P.qt || {}).length ? `<li>Por tema: ${Object.entries(P.qt).map(([k, v]) => `${esc(TEMAS[k] || k)} ${v}`).join("; ")}</li>` : ""}
    <li>Desafios científicos vencidos: ${Object.keys(P.des || {}).length}${Object.keys(P.des || {}).length ? ` (${Object.keys(P.des).map(k => { const [t, n] = k.split("|"); return esc((TEMAS[t] || "todos os temas") + ", " + (["todos os níveis", "Iniciante", "Básico", "Intermediário", "Avançado", "Especialista"][+n] || "")); }).join("; ")})` : ""}</li>
    <li>Atividades cooperativas concluídas: ${Object.keys(P.coop || {}).length}</li><li>Aventura: ${Object.values(P.av || {}).filter(x => x > 0).length} de 24 fases, ${Object.values(P.av || {}).reduce((s, x) => s + x, 0)} de 72 estrelas</li></ul>
    <p><a class="bt sec" href="#/desafio">Fazer um desafio</a> <a class="bt sec" href="#/aventura">Aventura</a></p>
  <h3>Conquistas</h3><ul class="medalhas">${M.map(m => `<li class="${m.ok ? "ok" : ""}"><b>${m.ok ? "🏅" : "○"} ${esc(m.t)}</b> <span>${esc(m.d)} (${m.v} de ${m.a})</span></li>`).join("")}</ul>
  <h3>Como se ganha XP</h3><ul>${Object.entries(PONTOS).map(([k, v]) => `<li>${esc(ATIVIDADES[k])}: ${v} XP</li>`).join("")}</ul>
  <h2>Partidas</h2><ul><li>Partidas terminadas: ${P.jogos.fim}</li><li>Capturas (Onda Eletromagnética): ${P.jogos.capturas}</li><li>Peças levadas à Zona Final: ${P.jogos.concluidas}</li><li>Torres Químicas formadas: ${P.jogos.torres}</li></ul>
  <p class="mini">O progresso fica neste aparelho e, com a conta do GEPTEC aberta, vai para a conta. Numa partida com várias pessoas no mesmo aparelho, o XP vai para a conta aberta.</p></section>`;
}
