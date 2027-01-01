/* RadioLab 3D · Meu progresso (V8.0, seção 28): XP, nível, estrelas, mapa, medalhas, passaporte científico e certificado. #/progresso
   Sem ranking, sem vidas e sem cronômetro: cada pessoa vê só o próprio caminho. */
import { $, esc } from "../../geometriamolecular/js/util.js";
import * as XP from "./xp.js";

export function montar(el, ctx){
  const P = ctx.progresso.dados, x = XP.xp(P), nv = XP.nivel(x.total), med = XP.medalhas(P), pas = XP.passaporte(P), mp = XP.mapa(P);
  const logado = !!(window.GEPTEC_AUTH && GEPTEC_AUTH.usuario && !GEPTEC_AUTH.usuario.semInternet);
  const ganhas = med.filter(m => m.ok).length, carimbos = pas.filter(c => c.ok).length, estr = mp.reduce((t, m) => t + m.estrelas, 0);
  const partes = Object.entries(x.partes).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  el.innerHTML = `
  <div class="cab"><h1>Meu progresso</h1><p>O seu XP, o seu nível, as medalhas e o passaporte científico. Tudo se calcula do que você já fez: refazer uma atividade não soma de novo e errar nunca tira pontos. Não há ranking: só você vê o seu caminho.</p>
    ${logado ? "" : `<p class="aviso-lab">Você está sem login: o progresso fica só neste aparelho. Entre com a sua conta para guardá-lo.</p>`}</div>
  <section class="painel xp-topo" aria-labelledby="xpN">
    <div class="xp-nivel"><span class="xp-num" aria-hidden="true">${nv.n}</span><div><p class="dica">Nível ${nv.n} de ${XP.NIVEIS.length}</p><h2 id="xpN">${esc(nv.nome)}</h2>
      <p><b>${x.total.toLocaleString("pt-BR")} XP</b>${nv.prox ? ` · faltam ${nv.falta.toLocaleString("pt-BR")} XP para <b>${esc(nv.prox)}</b>` : " · nível máximo"}</p></div></div>
    <div class="xp-barra" role="progressbar" aria-label="Progresso até o próximo nível" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(nv.frac * 100)}"><i style="width:${(nv.frac * 100).toFixed(1)}%"></i></div>
    <ul class="xp-resumo"><li><b>${ganhas}</b> de ${med.length} medalhas</li><li><b>${carimbos}</b> de ${pas.length} carimbos</li><li><b>${estr}</b> de ${mp.reduce((t, m) => t + m.total * 3, 0)} estrelas</li></ul>
    <p class="linha"><a class="btn pri" href="#/certificado">📜 Certificado de participação</a> <a class="btn sec" href="#/jornada">Continuar a Jornada</a></p>
  </section>

  <section class="painel"><h2>De onde vem o seu XP</h2>
    ${partes.length ? `<ul class="barras xp-de">${partes.map(([k, v]) => `<li><span class="b-rot">${esc(XP.ROTULO[k])}</span><span class="b-trilho"><span class="b-barra" style="width:${(v / partes[0][1] * 100).toFixed(1)}%;background:#257de0"></span></span><span class="b-v">${v.toLocaleString("pt-BR")}</span></li>`).join("")}</ul>`
      : `<p class="vazio">Ainda sem XP. Comece uma unidade da Jornada, um experimento ou uma partida.</p>`}
    <details><summary>Quanto vale cada atividade</summary><table class="tab xp-tab"><thead><tr><th>Atividade</th><th>XP</th></tr></thead><tbody>${Object.entries(XP.PONTOS).map(([k, v]) => `<tr><td>${esc(XP.ROTULO[k])}</td><td>${v}</td></tr>`).join("")}</tbody></table>
      <p class="dica">Os dez níveis: ${XP.NIVEIS.map(([t, v]) => `${esc(t)} (${v.toLocaleString("pt-BR")})`).join(" · ")}.</p></details>
  </section>

  <section class="painel"><h2>Mapa de progresso</h2><p class="dica">As dez partes da Jornada Nuclear. Cada unidade vale até três estrelas: passar pelos oito passos; acertar 70 % das questões; acertar todas e escrever a reflexão.</p>
    <ol class="xp-mapa">${mp.map(m => `<li><a href="#/jornada/${m.n}" style="--c:${m.cor}"><span aria-hidden="true">${m.ic}</span><b>Mundo ${m.n}: ${esc(m.t)}</b>
      <span class="xp-mb" role="img" aria-label="${m.feitas} de ${m.total} unidades concluídas"><i style="width:${(m.feitas / m.total * 100).toFixed(0)}%"></i></span><small>${m.feitas} de ${m.total} unidades · ⭐ ${m.estrelas} de ${m.total * 3}</small></a></li>`).join("")}</ol>
  </section>

  <section class="painel"><h2>Medalhas e conquistas</h2>
    <ul class="xp-med">${med.map(m => `<li class="${m.ok ? "ok" : ""}"><span class="xp-mi" aria-hidden="true">${m.ok ? m.ic : "🔒"}</span><b>${esc(m.t)}</b><small>${esc(m.d)}</small>
      <span class="xp-mv">${m.ok ? "✔ conquistada" : `${m.v} de ${m.n}`}</span></li>`).join("")}</ul>
  </section>

  <section class="painel"><h2>Passaporte científico</h2><p class="dica">Um carimbo para cada mundo concluído e para cada área do RadioLab que você explorou.</p>
    <ul class="xp-pas">${pas.map(c => `<li class="${c.ok ? "ok" : ""}"><a href="#/${c.r}"><span class="xp-ci" aria-hidden="true">${c.ok ? c.ic : "○"}</span><span>${esc(c.t)}</span><small>${c.ok ? "carimbado" : `${c.v} de ${c.n}`}</small></a></li>`).join("")}</ul>
  </section>`;
}
