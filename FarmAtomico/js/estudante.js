/* =========================================================
   Farm Atômico · ambiente do estudante
   #/estudante (painel e perfil) · #/conquistas (medalhas, missões, ranking) ·
   #/evolucao (Central de Evolução da Aura: 6 gráficos com dados reais) · #/autoavaliacao
   ========================================================= */
import { $, $$, esc, num, api, msgErro, toast, avatar, NOMES_AVATAR, MODOS, tempoTxt, barras, confirmar } from "./util.js";
import { carregarChart, criarConjunto, cartaoGrafico } from "./graficos.js?v=20261211c";
import { formAutoavaliacao, AUTO_PERGUNTAS } from "./jogo.js";

export async function montar(el, ctx, args, nome){
  await ctx.pronto();
  if (nome === "conquistas") return conquistas(el, ctx);
  if (nome === "evolucao") return evolucao(el, ctx);
  if (nome === "autoavaliacao") return autoavaliacao(el, ctx);
  return painel(el, ctx);
}
const dataBr = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + (s.length > 10 ? " " + s.slice(11, 16) : "") : "";

/* ---------- painel do estudante ---------- */
function painel(el, ctx){
  const S = ctx.S, p = S.perfil, nv = S.nivel;
  const desenhar = () => {
    const ativ = S.atividades || [];
    el.innerHTML = `<div class="tit-linha"><h1>🧑‍🎓 Meu painel</h1><p class="sub">Sua jornada no Caminho da Aura.</p></div>
    <div class="grade2">
      <section class="painel brilho"><div class="perfil-cab">${avatar(p.avatar, p.cor, 84, "Seu avatar")}<div>
        <h2 style="margin:0">${esc(p.apelido || p.nome)}</h2><p class="dica" style="margin:0">${esc(p.nome)}${p.escolaridade ? " · " + esc(p.escolaridade) : ""}</p>
        <span class="selo aura">${esc(nv.nome)}</span> <span class="aura-txt">${num(p.aura)} Aura</span></div></div>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${nv.pct}" aria-label="Progresso de nível"><span style="width:${nv.pct}%"></span></div>
        <p class="dica">${nv.prox ? `Faltam ${num(nv.prox - p.aura)} para ${esc(nv.prox_nome)}.` : "Nível máximo!"} Níveis: Iniciante · Intermediário (20 mil) · Avançado (80 mil) · Mestre (200 mil) · Mestre Supremo (400 mil + os 12 eixos estudados + 70% de acertos).</p>
        <div class="numeros"><div class="num aura"><b>🔥 ${S.sequencia.atual}</b><span>dias seguidos no Diário</span></div>
          <div class="num"><b>${S.medalhas.filter(m => m.quando).length}/${S.medalhas.length}</b><span>conquistas</span></div>
          <div class="num"><b>${S.visitas.length}/12</b><span>eixos estudados</span></div></div>
        <p class="btns"><a class="btn" href="#/conquistas">🏅 Conquistas e ranking</a><a class="btn" href="#/evolucao">📈 Central de Evolução</a></p>
      </section>
      <form class="painel" id="ePerfil"><h2>🎨 Personalizar perfil</h2>
        <label class="campo">Apelido (aparece no fórum e, se você quiser, no ranking)<input name="apelido" maxlength="40" value="${esc(p.apelido)}" placeholder="${esc(p.nome.split(" ")[0])}"></label>
        <fieldset><legend>Avatar</legend><div class="avatares" role="group" aria-label="Escolha o avatar">${S.avatares.map(a => `<button type="button" data-av="${a}" aria-pressed="${a === p.avatar}" title="${NOMES_AVATAR[a]}" aria-label="${NOMES_AVATAR[a]}">${avatar(a, p.cor, 46)}</button>`).join("")}</div></fieldset>
        <fieldset><legend>Cor</legend><div class="cores" role="group" aria-label="Escolha a cor">${S.cores.map(c => `<button type="button" data-cor="${c}" style="background:${c}" aria-pressed="${c === p.cor}" aria-label="Cor ${c}"></button>`).join("")}</div></fieldset>
        <label class="tg"><input type="checkbox" name="ranking" ${p.ranking_publico ? "checked" : ""}> Mostrar meu apelido e minha Aura no ranking geral (se desmarcado, ninguém vê)</label>
        <button class="btn pri">Salvar perfil</button></form>
    </div>
    <div class="grade2">
      <section class="painel"><h2>🏫 Minhas turmas</h2>
        ${S.turmas.length ? `<ul class="lst">${S.turmas.map(t => `<li><b>${esc(t.nome)}</b> · prof. ${esc(t.professor)} <button type="button" class="btn peq perigo" data-sair="${t.id}">Sair</button></li>`).join("")}</ul>` : `<p class="dica">Você ainda não está em nenhuma turma.</p>`}
        <form id="eTurma" class="linha-campos"><label class="campo">Código da turma<input name="codigo" required maxlength="10" autocapitalize="characters" style="text-transform:uppercase"></label><button class="btn">Entrar na turma</button></form>
        <p class="dica">Na turma, o(a) professor(a) acompanha seus resultados e pode passar atividades.</p></section>
      <section class="painel"><h2>📌 Atividades</h2>${ativ.length ? `<ul class="lst">${ativ.map(a => `<li><a href="#/atividade/${a.id}"><b>${esc(a.titulo)}</b></a> · ${a.n} questões
          ${a.feitas ? `<span class="selo ok">feita ${a.feitas}× · melhor ${a.melhor}%</span>` : `<span class="selo alerta">pendente</span>`}${a.prazo ? ` <small class="dica">prazo ${dataBr(a.prazo)}</small>` : ""}</li>`).join("")}</ul>` : `<p class="vazio">Nenhuma atividade das suas turmas.</p>`}</section>
    </div>
    <section class="painel"><h2>📜 Histórico de atividades</h2><div id="eHist"><p class="dica">Carregando…</p></div></section>`;
    let av = p.avatar, cor = p.cor;
    $$("[data-av]", el).forEach(b => b.onclick = () => { av = b.dataset.av; $$("[data-av]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); });
    $$("[data-cor]", el).forEach(b => b.onclick = () => { cor = b.dataset.cor; $$("[data-cor]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); $$("[data-av] .avatar", el).forEach(a => { a.style.background = cor; }); });
    $("#ePerfil", el).onsubmit = async e => {
      e.preventDefault();
      try { const r = await api("perfil", { apelido: e.target.apelido.value, avatar: av, cor, ranking_publico: e.target.ranking.checked }); Object.assign(p, r.perfil); toast("Perfil salvo!", "ok"); document.dispatchEvent(new CustomEvent("fa:aura", { detail: { aura: p.aura } })); }
      catch (x) { msgErro(x); }
    };
    $("#eTurma", el).onsubmit = async e => {
      e.preventDefault();
      try { const r = await api("turma_entrar", { codigo: e.target.codigo.value }); toast(`Você entrou na turma ${esc(r.turma)}!`, "ok"); await ctx.recarregar(); desenhar(); }
      catch (x) { msgErro(x); }
    };
    $$("[data-sair]", el).forEach(b => b.onclick = async () => { if (await confirmar("Sair da turma?", "<p>O(a) professor(a) deixará de acompanhar seus resultados.</p>", "Sair")) { try { await api("turma_sair", { turma_id: +b.dataset.sair }); await ctx.recarregar(); desenhar(); } catch (e) { msgErro(e); } } });
    api("historico").then(h => {
      const box = $("#eHist", el); if (!box) return;
      box.innerHTML = h.tentativas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th><th>Modo</th><th>Questões</th><th>Acertos</th><th>%</th><th>Tempo</th><th>Aura</th></tr></thead><tbody>
        ${h.tentativas.slice(0, 60).map(t => `<tr><td>${dataBr(t.criado_em)}</td><td>${esc(MODOS[t.modo] || t.modo)}${t.atividade ? `: ${esc(t.atividade)}` : t.sala ? `: ${esc(t.sala)}` : t.eixo ? `: ${esc(ctx.eixo(t.eixo).curto)}` : ""}</td>
          <td>${t.total}</td><td>${t.acertos}</td><td>${t.total ? Math.round(100 * t.acertos / t.total) : 0}%</td><td>${tempoTxt(t.tempo_s)}</td><td class="aura-txt">+${num(t.aura)}</td></tr>`).join("")}</tbody></table></div>`
        : `<p class="vazio">Nenhuma atividade ainda. Que tal começar pelo <a href="#/farm">Farm</a>?</p>`;
    }).catch(() => {});
  };
  desenhar();
}

/* ---------- conquistas, missões e ranking ---------- */
async function conquistas(el, ctx){
  const S = ctx.S;
  const ganhas = S.medalhas.filter(m => m.quando).length;
  el.innerHTML = `<div class="tit-linha"><h1>🏅 Conquistas e Ranking</h1><p class="sub">Conquistas valorizam acerto, persistência, participação, evolução e colaboração.</p></div>
    <section class="painel brilho"><h2>Medalhas (${ganhas}/${S.medalhas.length})</h2><div class="medalhas">${S.medalhas.map(m => `<div class="medalha ${m.quando ? "ganha" : "bloq"}">
      <span class="m-ic" aria-hidden="true">${m.ic}</span><b>${esc(m.nome)}</b><small>${esc(m.desc)}</small><small>${m.quando ? `✔ ${dataBr(m.quando)}` : "🔒 ainda não"}</small></div>`).join("")}</div></section>
    <div class="grade2">
      <section class="painel"><h2>📅 Missões de hoje</h2><ul class="missoes">${S.missoes.lista.map(m => `<li class="${m.ok ? "ok" : ""}"><span aria-hidden="true">${m.ok ? "✅" : m.ic}</span> ${esc(m.txt)} <small>${m.feito}/${m.alvo}</small></li>`).join("")}</ul>
        <p class="dica">+${S.missoes.aura} de Aura por missão. As missões mudam todo dia.</p></section>
      <section class="painel"><h2>🏆 Ranking</h2>
        <label class="sel">Ver<select id="rkTurma"><option value="0">Geral (quem autorizou)</option>${S.turmas.map(t => `<option value="${t.id}">Turma: ${esc(t.nome)}</option>`).join("")}</select></label>
        <div id="rkLista"><p class="dica">Carregando…</p></div>
        <p class="dica">${S.perfil.ranking_publico ? "Você aparece no ranking." : "Você não aparece no ranking. Para aparecer, marque a opção no <a href=\"#/estudante\">Meu painel</a>."} O ranking é opcional: ninguém é obrigado a se expor.</p></section>
    </div>`;
  const carregar = async () => {
    const t = +$("#rkTurma", el).value;
    try {
      const r = await api("ranking", null, "farm.php", t ? `&turma=${t}` : "");
      $("#rkLista", el).innerHTML = r.ranking.length ? `<ol class="ranking">${r.ranking.map(x => `<li class="${x.eu ? "eu" : ""}">${avatar(x.avatar, x.cor, 30)} <span>${esc(x.nome)} <small class="dica">${esc(x.nivel)}</small></span><b>${num(x.aura)}</b></li>`).join("")}</ol>` : `<p class="vazio">Ninguém autorizou aparecer no ranking ainda.</p>`;
    } catch (e) { $("#rkLista", el).innerHTML = `<p>${esc(e.message)}</p>`; }
  };
  $("#rkTurma", el).onchange = carregar;
  carregar();
}

/* ---------- Central de Evolução da Aura ---------- */
async function evolucao(el, ctx){
  el.innerHTML = `<div class="carregando"><span class="spin"></span> Carregando sua evolução…</div>`;
  let h;
  try { [h] = await Promise.all([api("historico"), carregarChart()]); }
  catch (e) { el.innerHTML = `<section class="painel"><h1>📈 Central de Evolução</h1><p>${esc(e.message)}</p></section>`; return; }
  const T = [...h.tentativas].reverse();          // do mais antigo para o mais recente
  const tot = T.reduce((a, t) => ({ q: a.q + t.total, ac: a.ac + t.acertos, er: a.er + t.erros, nr: a.nr + t.nao_resp, s: a.s + t.tempo_s, au: a.au + t.aura }), { q: 0, ac: 0, er: 0, nr: 0, s: 0, au: 0 });
  const pct = tot.q ? Math.round(100 * tot.ac / tot.q) : null;
  const dom = h.dominio;
  const eixos = ctx.D.eixos.map(e => ({ e, d: dom[e.id] || {} }));
  const fortes = eixos.filter(x => x.d.respondidas >= 3 && x.d.recentes >= 70).sort((a, b) => b.d.recentes - a.d.recentes);
  const fracos = eixos.filter(x => x.d.respondidas >= 3 && x.d.recentes < 60).sort((a, b) => a.d.recentes - b.d.recentes);
  const nunca = eixos.filter(x => !x.d.respondidas);
  const auto = [...h.autoavaliacoes].reverse();
  const ult = T.slice(-1)[0];
  el.innerHTML = `<div class="tit-linha"><h1>📈 Central de Evolução da Aura</h1><p class="sub">Só dados reais das suas atividades. A autoavaliação aparece separada do desempenho.</p></div>
    ${ult ? `<section class="painel brilho"><h2>Última atividade: ${esc(MODOS[ult.modo] || ult.modo)} · ${dataBr(ult.criado_em)}</h2><div class="numeros">
      <div class="num"><b>${ult.total}</b><span>questões</span></div><div class="num ok"><b>${ult.acertos}</b><span>acertos</span></div><div class="num erro"><b>${ult.erros}</b><span>erros</span></div>
      <div class="num"><b>${ult.nao_resp}</b><span>não respondidas</span></div><div class="num"><b>${ult.total ? Math.round(100 * ult.acertos / ult.total) : 0}%</b><span>aproveitamento</span></div>
      <div class="num"><b style="font-size:1.1rem">${tempoTxt(ult.tempo_s)}</b><span>tempo</span></div><div class="num aura"><b>+${num(ult.aura)}</b><span>Aura</span></div>
      <div class="num ouro"><b style="font-size:1.1rem">${esc(ctx.S.nivel.nome)}</b><span>nível atual</span></div></div></section>` : ""}
    <section class="painel"><h2>No total</h2><div class="numeros">
      <div class="num"><b>${T.length}</b><span>atividades</span></div><div class="num"><b>${tot.q}</b><span>questões</span></div><div class="num ok"><b>${tot.ac}</b><span>acertos</span></div>
      <div class="num erro"><b>${tot.er}</b><span>erros</span></div><div class="num"><b>${tot.nr}</b><span>não respondidas</span></div><div class="num"><b>${pct ?? "—"}${pct !== null ? "%" : ""}</b><span>aproveitamento</span></div>
      <div class="num"><b style="font-size:1.1rem">${tempoTxt(tot.s)}</b><span>tempo de estudo</span></div><div class="num aura"><b>${num(ctx.S.perfil.aura)}</b><span>Aura</span></div></div>
      ${h.comparacao.length ? `<p>👥 Comparação com a turma (autorizada pelo(a) professor(a)): ${h.comparacao.map(c => `<b>${esc(c.turma)}</b>: média ${c.media_pct}% (${c.estudantes} estudantes) · você ${pct ?? "—"}%`).join(" · ")}</p>` : ""}
      <p class="btns nao-imprimir"><button type="button" class="btn" onclick="print()">🖨️ Imprimir / salvar PDF</button><button type="button" class="btn" id="evPng">🖼️ Salvar todos os gráficos</button></p></section>
    ${T.length ? `<div class="grade2">
      ${cartaoGrafico("g1", "1. Acertos × erros", "Todas as respostas registradas.")}
      ${cartaoGrafico("g2", "2. Desempenho por eixo", "% de acertos nas últimas 10 respostas de cada eixo.")}
      ${cartaoGrafico("g3", "3. Evolução ao longo das atividades", "Aproveitamento (%) em cada atividade, da mais antiga à mais recente.")}
      ${cartaoGrafico("g4", "4. Participação nas atividades", "Atividades feitas em cada modo.")}
      ${cartaoGrafico("g5", "5. Resultados da autoavaliação", "Média das suas notas (1 a 5) em cada pergunta; é a sua percepção, não a nota.")}
      ${cartaoGrafico("g6", "6. Evolução em relação às atividades anteriores", "Cada atividade comparada com a média das anteriores.")}
    </div>` : `<section class="painel"><p class="vazio">Os gráficos aparecem depois da sua primeira atividade. Comece pelo <a href="#/farm">Farm</a> ou pelo <a href="#/diario">Desafio Diário</a>.</p></section>`}
    <div class="grade3">
      <section class="painel"><h2>💪 Pontos fortes</h2>${fortes.length ? `<ul class="lst">${fortes.map(x => `<li>${x.e.ic} ${esc(x.e.nome)} <b>${x.d.recentes}%</b></li>`).join("")}</ul>` : `<p class="dica">Responda pelo menos 3 questões de um eixo para ver seus pontos fortes.</p>`}</section>
      <section class="painel"><h2>🧩 Dificuldades identificadas</h2>${fracos.length ? `<ul class="lst">${fracos.map(x => `<li>${x.e.ic} ${esc(x.e.nome)} <b>${x.d.recentes}%</b></li>`).join("")}</ul>` : `<p class="dica">Nenhum eixo abaixo de 60% nas últimas respostas. 👏</p>`}
        ${h.erradas.length ? `<p class="dica">Questões que você mais errou: ${h.erradas.slice(0, 6).map(x => `<a href="#/forum/q:${esc(x.questao)}">${esc(x.questao)}</a>`).join(", ")}</p>` : ""}</section>
      <section class="painel"><h2>🎯 Recomendações</h2><ul class="lst">
        ${fracos.slice(0, 3).map(x => `<li>Reveja <a href="#/laboratorio/${x.e.id}">${esc(x.e.curto)}</a> no Laboratório e pratique na <a href="#/revisao/${x.e.id}">Revisão</a>.</li>`).join("")}
        ${nunca.length ? `<li>Você ainda não praticou: ${nunca.slice(0, 4).map(x => `<a href="#/laboratorio/${x.e.id}">${esc(x.e.curto)}</a>`).join(", ")}${nunca.length > 4 ? "…" : ""}.</li>` : ""}
        ${!ctx.S.sequencia.fez_hoje ? `<li>Faça o <a href="#/diario">Desafio Diário</a> de hoje.</li>` : ""}
        ${h.erradas.length ? `<li>Refaça as questões que mais errou na <a href="#/revisao">Revisão Inteligente</a>.</li>` : ""}
        <li>Tem dúvida? Pergunte em <a href="#/forum">Dúvidas e Comentários</a>.</li></ul></section>
    </div>
    <section class="painel"><h2>📜 Histórico</h2>${T.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th><th>Modo</th><th>Questões</th><th>Acertos</th><th>Erros</th><th>Não resp.</th><th>%</th><th>Tempo</th><th>Aura</th></tr></thead><tbody>
      ${h.tentativas.slice(0, 100).map(t => `<tr><td>${dataBr(t.criado_em)}</td><td>${esc(MODOS[t.modo] || t.modo)}${t.atividade ? `: ${esc(t.atividade)}` : t.sala ? `: ${esc(t.sala)}` : ""}</td><td>${t.total}</td><td>${t.acertos}</td><td>${t.erros}</td><td>${t.nao_resp}</td>
        <td>${t.total ? Math.round(100 * t.acertos / t.total) : 0}%</td><td>${tempoTxt(t.tempo_s)}</td><td>+${num(t.aura)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Sem atividades.</p>`}</section>`;
  if (!T.length) return;
  const G = criarConjunto({ prefixo: "farm-atomico-evolucao" });
  const pctT = t => t.total ? Math.round(100 * t.acertos / t.total) : 0;
  const rot = T.map((t, i) => `${i + 1}. ${MODOS[t.modo] ? MODOS[t.modo].split(" ")[0] : t.modo} ${dataBr(t.criado_em).slice(0, 5)}`);
  const pcts = T.map(pctT);
  G.desenhar("g1", tm => ({ type: "doughnut", data: { labels: ["Acertos", "Erros", "Não respondidas"], datasets: [{ data: [tot.ac, tot.er, tot.nr], backgroundColor: [tm.serie[5], tm.serie[7], tm.serie[3]], borderColor: tm.fundo }] },
    options: { plugins: { legend: { position: "bottom" } } } }), !tot.q);
  const comDados = eixos.filter(x => x.d.respondidas);
  G.desenhar("g2", tm => ({ type: "bar", data: { labels: comDados.map(x => x.e.curto), datasets: [{ label: "% de acertos recentes", data: comDados.map(x => x.d.recentes), backgroundColor: comDados.map(x => x.d.recentes >= 70 ? tm.serie[5] : x.d.recentes >= 50 ? tm.serie[3] : tm.serie[7]) }] },
    options: { indexAxis: "y", scales: { x: { min: 0, max: 100 } }, plugins: { legend: { display: false } } } }), !comDados.length);
  G.desenhar("g3", tm => ({ type: "line", data: { labels: rot.slice(-40), datasets: [{ label: "Aproveitamento (%)", data: pcts.slice(-40), borderColor: tm.serie[2], backgroundColor: tm.serie[2], tension: .25 }] },
    options: { scales: { y: { min: 0, max: 100 }, x: { ticks: { maxRotation: 60, autoSkip: true } } } } }));
  const modos = {}; T.forEach(t => { modos[t.modo] = (modos[t.modo] || 0) + 1; });
  G.desenhar("g4", tm => ({ type: "bar", data: { labels: Object.keys(modos).map(m => MODOS[m] || m), datasets: [{ label: "Atividades", data: Object.values(modos), backgroundColor: tm.serie[0] }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } }));
  const med = AUTO_PERGUNTAS.map((_, i) => auto.length ? +(auto.reduce((a, x) => a + x.n[i], 0) / auto.length).toFixed(1) : 0);
  const ultA = auto.slice(-1)[0];
  G.desenhar("g5", tm => ({ type: "bar", data: { labels: AUTO_PERGUNTAS.map(p => p.c), datasets: [{ label: "Média", data: med, backgroundColor: tm.serie[6] }, ...(ultA ? [{ label: "Última", data: ultA.n, backgroundColor: tm.serie[1] }] : [])] },
    options: { scales: { y: { min: 0, max: 5, ticks: { stepSize: 1 } } } } }), !auto.length);
  const mediaAnt = pcts.map((_, i) => i ? Math.round(pcts.slice(0, i).reduce((a, b) => a + b, 0) / i) : null);
  G.desenhar("g6", tm => ({ type: "bar", data: { labels: rot.slice(-20), datasets: [
      { type: "bar", label: "Esta atividade (%)", data: pcts.slice(-20), backgroundColor: pcts.slice(-20).map((p, k) => { const m = mediaAnt.slice(-20)[k]; return m === null || p >= m ? tm.serie[5] : tm.serie[1]; }) },
      { type: "line", label: "Média das anteriores (%)", data: mediaAnt.slice(-20), borderColor: tm.serie[3], backgroundColor: tm.serie[3], spanGaps: true }] },
    options: { scales: { y: { min: 0, max: 100 }, x: { ticks: { maxRotation: 60 } } } } }), T.length < 2);
  G.botoes(el);
  $("#evPng", el).onclick = e => G.salvarTodos(e.target);
  const antes = () => G.tema("claro"), depois = () => G.tema("escuro");
  addEventListener("beforeprint", antes); addEventListener("afterprint", depois);
  return { desmontar(){ G.destruir(); removeEventListener("beforeprint", antes); removeEventListener("afterprint", depois); } };
}

/* ---------- autoavaliação ---------- */
async function autoavaliacao(el, ctx){
  let h = null;
  try { h = await api("historico"); } catch (e) { msgErro(e); }
  const lista = h ? h.autoavaliacoes : [];
  el.innerHTML = `<div class="tit-linha"><h1>🪞 Autoavaliação</h1><p class="sub">Pense sobre como você está aprendendo. Ela fica registrada separada do seu desempenho nas questões.</p></div>
    <div id="auForm"></div>
    <section class="painel"><h2>Minhas autoavaliações (${lista.length})</h2>${lista.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th><th>Depois de</th>${AUTO_PERGUNTAS.map(p => `<th title="${esc(p.t)}">${esc(p.c)}</th>`).join("")}<th>Eixos difíceis</th><th>Reflexão</th></tr></thead><tbody>
      ${lista.map(a => `<tr><td>${dataBr(a.criado_em)}</td><td>${esc(MODOS[a.modo] || "—")}</td>${a.n.map(x => `<td>${x}</td>`).join("")}<td>${a.dificeis.map(d => esc(ctx.eixo(d).curto)).join(", ") || "—"}</td><td>${esc(a.reflexao) || "—"}</td></tr>`).join("")}</tbody></table></div>
      <p class="dica">Escala de 1 a 5. Em “Dificuldade” e “Revisar”, números maiores indicam que o conteúdo pesou mais.</p>` : `<p class="vazio">Nenhuma ainda.</p>`}
      <p><a href="#/evolucao">Ver o gráfico da autoavaliação na Central de Evolução →</a></p></section>`;
  const ult = h && h.tentativas[0];
  formAutoavaliacao($("#auForm", el), ctx, { tentativa_id: ult ? ult.id : null, modo: ult ? ult.modo : "", aoEnviar: () => setTimeout(() => autoavaliacao(el, ctx), 1500) });
}
