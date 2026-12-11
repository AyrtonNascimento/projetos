/* =========================================================
   Farm Atômico · ambiente do professor
   #/professor            painel com 7 gráficos (só dados reais), relatórios CSV/PDF
   #/professor/turmas     turmas, estudantes, adaptações pedagógicas
   #/professor/atividades atividades com questões do banco e resultados
   #/professor/questoes   banco: novas questões (com imagem) e estatísticas
   #/professor/materiais  vídeos (legendas/Libras), links e textos do Laboratório
   #/professor/aprovacoes pedidos de perfil de professor (admin)
   ========================================================= */
import { $, $$, esc, rico, semTags, num, api, urlApi, msgErro, toast, confirmar, dialogo, LETRAS, MODOS, tempoTxt, barras, avatar, embaralhar } from "./util.js";
import { carregarChart, criarConjunto, cartaoGrafico } from "./graficos.js?v=20261211c";
import { questaoHTML, AUTO_PERGUNTAS } from "./jogo.js";

const NOME_AJ = { tempo: "⏳ mais tempo", foco: "🎯 foco visível", contraste: "🌓 contraste", fonte: "🔠 texto maior", leitura: "📖 leitura fácil", voz: "🔊 leitura em voz", legendas: "💬 legendas", libras: "🤟 Libras", movimento: "🧘 sem animações", alvos: "👆 botões maiores", cores: "🎨 cores com símbolos", brilho: "🔅 menos brilho" };
const dataBr = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(2, 4) + (s.length > 10 ? " " + s.slice(11, 16) : "") : "";
const ABAS = [["", "📊 Painel"], ["turmas", "🏫 Turmas"], ["atividades", "📌 Atividades"], ["questoes", "❓ Questões"], ["materiais", "🎬 Materiais"], ["forum", "💬 Fórum"], ["aprovacoes", "✅ Aprovações"]];

export async function montar(el, ctx, args){
  await ctx.pronto();
  if (!ctx.ehProfessor()) {
    el.innerHTML = `<section class="painel"><h1>🧑‍🏫 Painel do professor</h1><p>Esta área é para professores aprovados.</p>
      <p>${ctx.S.pedidoProfessor === "pendente" ? "Seu pedido está aguardando a aprovação do administrador." : `Peça o perfil de professor(a) em <a href="#/config">Configurações</a>.`}</p></section>`;
    return;
  }
  const aba = args[0] || "";
  const admin = ctx.S.papel === "admin";
  el.innerHTML = `<div class="tit-linha"><h1>🧑‍🏫 Painel do professor</h1></div>
    <nav class="btns nao-imprimir" aria-label="Seções do painel do professor">${ABAS.filter(([k]) => k !== "aprovacoes" || admin).map(([k, n]) => `<a class="btn peq ${k === aba ? "pri" : ""}" href="#/professor${k ? "/" + k : ""}" ${k === aba ? 'aria-current="page"' : ""}>${n}</a>`).join("")}
      <a class="btn peq" href="#/arena">🏟️ Arena</a>${admin ? `<a class="btn peq" href="../admin/gdd.html?p=farm" title="Documento de Design de Jogo (só administrador)">📘 GDD</a>` : ""}</nav><div id="pfCorpo"></div>`;
  const box = $("#pfCorpo", el);
  const S = { turmas: [] };
  try { S.turmas = (await api("turmas")).turmas; } catch (e) { msgErro(e); }
  if (aba === "turmas") return turmas(box, ctx, S);
  if (aba === "atividades") return atividades(box, ctx, S);
  if (aba === "questoes") return questoes(box, ctx, admin);
  if (aba === "materiais") return materiais(box, ctx);
  if (aba === "forum") return forumMod(box, ctx, S);
  if (aba === "aprovacoes" && admin) return aprovacoes(box);
  return painel(box, ctx, S, admin);
}

/* ---------- seletor de questões do banco (atividades) ---------- */
function seletorQuestoes(ctx, marcadas = []){
  const banco = ctx.banco();
  const porEixo = ctx.D.eixos.map(e => ({ e, qs: banco.filter(q => q.eixo === e.id) })).filter(x => x.qs.length);
  return `<fieldset><legend>Questões (<span data-nq>${marcadas.length}</span> de no máximo 40)</legend>
    <p class="btns" style="margin-top:0"><button type="button" class="btn peq" data-sort="5">Sortear 5</button><button type="button" class="btn peq" data-sort="10">Sortear 10</button><button type="button" class="btn peq" data-sort="0">Limpar</button></p>
    ${porEixo.map(({ e, qs }) => `<details ${qs.some(q => marcadas.includes(q.id)) ? "open" : ""}><summary><b>${e.ic} ${esc(e.nome)}</b> <small class="dica">(${qs.length})</small></summary>
      ${qs.map(q => `<label class="tg"><input type="checkbox" name="q" value="${esc(q.id)}" ${marcadas.includes(q.id) ? "checked" : ""}> <span><small class="selo">${esc(q.id)}${q.professor && !q.editada ? " ✍️" : ""}</small> ${rico(q.enunciado).slice(0, 300)}</span></label>`).join("")}</details>`).join("")}</fieldset>`;
}
function ligarSeletor(f){
  const conta = () => { $("[data-nq]", f).textContent = $$("input[name=q]:checked", f).length; };
  f.addEventListener("change", e => { if (e.target.name === "q") conta(); });
  $$("[data-sort]", f).forEach(b => b.onclick = () => { const cx = $$("input[name=q]", f); cx.forEach(c => { c.checked = false; }); embaralhar(cx).slice(0, +b.dataset.sort).forEach(c => { c.checked = true; }); conta(); });
}

/* =========================================================
   PAINEL: 7 gráficos com dados reais + relatórios
   ========================================================= */
async function painel(box, ctx, S, admin){
  const filtro = { turma: +(sessionStorage.getItem("fa_pf_turma") || 0), dias: +(sessionStorage.getItem("fa_pf_dias") || 0) };
  let G = null;
  async function carregar(){
    box.innerHTML = `<div class="carregando"><span class="spin"></span> Carregando dados…</div>`;
    let r;
    try { [r] = await Promise.all([api("painel", null, "farm.php", `&turma=${filtro.turma}&dias=${filtro.dias}`), carregarChart()]); }
    catch (e) { box.innerHTML = `<section class="painel"><p>${esc(e.message)}</p></section>`; return; }
    desenhar(r);
  }
  const filtrosTxt = () => [filtro.turma ? "Turma: " + ((S.turmas.find(t => t.id === filtro.turma) || {}).nome || filtro.turma) : (admin ? "Todos os estudantes" : "Todas as minhas turmas e salas"),
    filtro.dias ? `Últimos ${filtro.dias} dias` : "Todo o período"];
  function desenhar(r){
    const R = r.resumo;
    const qs = `&turma=${filtro.turma}&dias=${filtro.dias}`;
    box.innerHTML = `<section class="painel nao-imprimir"><div class="linha-campos">
        <label class="sel">Turma<select id="pfTurma"><option value="0">${admin ? "Todos os estudantes" : "Todas as minhas turmas e salas"}</option>${S.turmas.map(t => `<option value="${t.id}" ${t.id === filtro.turma ? "selected" : ""}>${esc(t.nome)} (${t.alunos})</option>`).join("")}</select></label>
        <label class="sel">Período<select id="pfDias">${[[0, "Todo o período"], [7, "Últimos 7 dias"], [30, "Últimos 30 dias"], [90, "Últimos 90 dias"], [365, "Último ano"]].map(([d, n]) => `<option value="${d}" ${d === filtro.dias ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
        <p class="btns"><button type="button" class="btn" onclick="print()">🖨️ Imprimir / PDF</button><button type="button" class="btn" id="pfPngs">🖼️ Salvar os gráficos (PNG)</button>
          ${[["tentativas", "Atividades"], ["alunos", "Por estudante"], ["questoes", "Por questão"], ["eixos", "Por eixo"], ["autoavaliacoes", "Autoavaliações"]].map(([t, n]) => `<a class="btn" href="${urlApi("farm.php", `acao=relatorio_csv&tipo=${t}${qs}`)}" download>⬇️ CSV: ${n}</a>`).join("")}</p>
        <p class="dica">Os gráficos usam só respostas registradas de verdade. Sem dados, o gráfico avisa em vez de mostrar números inventados.</p></section>
      <section class="painel brilho"><h2>Resumo · ${esc(filtrosTxt().join(" · "))}</h2><div class="numeros">
        <div class="num"><b>${R.estudantes}</b><span>estudantes acompanhados</span></div><div class="num ok"><b>${R.ativos}</b><span>participaram</span></div>
        <div class="num erro"><b>${R.sem_atividade}</b><span>sem nenhuma atividade</span></div><div class="num"><b>${R.atividades}</b><span>atividades feitas</span></div>
        <div class="num"><b>${R.respostas}</b><span>respostas</span></div><div class="num aura"><b>${R.aproveitamento ?? "—"}${R.aproveitamento !== null ? "%" : ""}</b><span>aproveitamento geral</span></div>
        <div class="num"><b>${R.autoavaliacoes}</b><span>autoavaliações</span></div><div class="num"><b>${R.salas}</b><span>salas da Arena</span></div></div></section>
      <div class="grade2">
        ${cartaoGrafico("p1", "1. Desempenho geral da turma", "Acertos, erros e questões não respondidas em todas as atividades.")}
        ${cartaoGrafico("p2", "2. Percentual de acertos por questão", "As questões mais respondidas, da menor para a maior taxa de acerto.")}
        ${cartaoGrafico("p3", "3. Questões com maior índice de erros", "Questões com 3+ respostas e menos de 60% de acerto.")}
        ${cartaoGrafico("p4", "4. Desempenho por conteúdo", "% de acertos em cada eixo de Modelos Atômicos.")}
        ${cartaoGrafico("p5", "5. Participação dos estudantes", "Atividades feitas por estudante no período.")}
        ${cartaoGrafico("p6", "6. Evolução coletiva", "Aproveitamento da turma e estudantes ativos por semana.")}
        ${cartaoGrafico("p7", "7. Resultados de autoavaliação", `Média (1 a 5) de ${r.auto.n} autoavaliação(ões). É a percepção dos estudantes, separada do desempenho.`)}
        <section class="painel graf"><h3>Conceitos apontados como difíceis</h3><p class="graf-d">Quantas vezes cada eixo foi marcado na autoavaliação.</p>
          ${barras(Object.entries(r.auto.dificeis).map(([e, n]) => ({ rotulo: ctx.eixo(e).curto, valor: n })), { max: Math.max(1, ...Object.values(r.auto.dificeis)), sufixo: "", vazio: "Nenhuma autoavaliação no filtro." })}</section>
      </div>
      <section class="painel"><h2>👥 Estudantes</h2>${r.alunos.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Estudante</th><th>Atividades</th><th>Questões</th><th>Acertos</th><th>%</th><th>Aura no período</th><th>Última</th><th></th></tr></thead><tbody>
        ${r.alunos.map(a => `<tr><td>${esc(a.nome)}</td><td>${a.atividades}</td><td>${a.total}</td><td>${a.acertos}</td><td>${a.pct ?? "—"}${a.pct !== null ? "%" : ""}</td><td>${num(a.aura)}</td><td>${dataBr(a.ultima)}</td>
          <td><button type="button" class="btn peq" data-aluno="${a.id}">Ver</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhum estudante com atividade no filtro.</p>`}</section>
      <div class="grade2">
        <section class="painel"><h2>🪞 Autoavaliações recentes</h2>${r.auto.recentes.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th><th>Estudante</th>${AUTO_PERGUNTAS.map(p => `<th title="${esc(p.t)}">${esc(p.c.slice(0, 6))}</th>`).join("")}<th>Reflexão</th></tr></thead><tbody>
          ${r.auto.recentes.map(a => `<tr><td>${dataBr(a.criado_em)}</td><td>${esc(a.nome)}</td>${a.n.map(x => `<td>${x}</td>`).join("")}<td>${esc(a.reflexao).slice(0, 200) || "—"}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma.</p>`}</section>
        <section class="painel"><h2>📜 Últimas atividades</h2>${r.historico.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th><th>Estudante</th><th>Modo</th><th>Acertos</th><th>Tempo</th></tr></thead><tbody>
          ${r.historico.map(h => `<tr><td>${dataBr(h.quando)}</td><td>${esc(h.aluno)}</td><td>${esc(MODOS[h.modo] || h.modo)}</td><td>${h.acertos}/${h.total}</td><td>${tempoTxt(h.tempo_s)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma.</p>`}</section>
      </div>
      <section class="painel"><h2>🏟️ Salas da Arena</h2>${r.salas.length ? `<ul class="lst">${r.salas.map(s => `<li><a href="#/sala/${esc(s.codigo)}">${esc(s.codigo)}</a> · ${esc(s.nome)} · ${esc(s.modo)} · ${s.participantes} participante(s) · ${dataBr(s.criada_em)}</li>`).join("")}</ul>` : `<p class="vazio">Nenhuma sala. <a href="#/arena">Criar uma sala</a>.</p>`}</section>`;
    $("#pfTurma", box).onchange = e => { filtro.turma = +e.target.value; sessionStorage.setItem("fa_pf_turma", filtro.turma); carregar(); };
    $("#pfDias", box).onchange = e => { filtro.dias = +e.target.value; sessionStorage.setItem("fa_pf_dias", filtro.dias); carregar(); };
    $$("[data-aluno]", box).forEach(b => b.onclick = () => verAluno(ctx, +b.dataset.aluno));
    if (G) G.destruir();
    G = criarConjunto({ filtros: filtrosTxt, prefixo: "farm-atomico-painel" });
    G.desenhar("p1", t => ({ type: "doughnut", data: { labels: ["Acertos", "Erros", "Não respondidas"], datasets: [{ data: [R.acertos, R.erros, R.nao_resp], backgroundColor: [t.serie[5], t.serie[7], t.serie[3]], borderColor: t.fundo }] },
      options: { plugins: { legend: { position: "bottom" } } } }), !R.respostas);
    const qq = [...r.questoes].sort((a, b) => b.n - a.n).slice(0, 25).sort((a, b) => a.pct - b.pct);
    G.desenhar("p2", t => ({ type: "bar", data: { labels: qq.map(q => q.q), datasets: [{ label: "% de acertos", data: qq.map(q => q.pct), backgroundColor: qq.map(q => q.pct >= 70 ? t.serie[5] : q.pct >= 50 ? t.serie[3] : t.serie[7]) }] },
      options: { scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: c => `${qq[c.dataIndex].n} respostas · ${semTags(qq[c.dataIndex].enun).slice(0, 70)}` } } } } }), !qq.length);
    const me = r.maiores_erros;
    G.desenhar("p3", t => ({ type: "bar", data: { labels: me.map(q => q.q), datasets: [{ label: "% de erros", data: me.map(q => 100 - q.pct), backgroundColor: t.serie[7] }] },
      options: { indexAxis: "y", scales: { x: { min: 0, max: 100 } }, plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: c => semTags(me[c.dataIndex].enun).slice(0, 80) } } } } }), !me.length);
    const pe = r.por_eixo.filter(x => x.n);
    G.desenhar("p4", t => ({ type: "bar", data: { labels: pe.map(x => ctx.eixo(x.eixo).curto), datasets: [{ label: "% de acertos", data: pe.map(x => x.pct), backgroundColor: t.serie[2] }] },
      options: { indexAxis: "y", scales: { x: { min: 0, max: 100 } }, plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: c => `${pe[c.dataIndex].n} respostas` } } } } }), !pe.length);
    const al = [...r.alunos].sort((a, b) => b.atividades - a.atividades).slice(0, 40);
    G.desenhar("p5", t => ({ type: "bar", data: { labels: al.map(a => a.nome.split(" ")[0] + " " + (a.nome.split(" ").slice(-1)[0] || "").slice(0, 1) + "."), datasets: [{ label: "Atividades", data: al.map(a => a.atividades), backgroundColor: t.serie[0] }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } }), !al.length);
    const ev = r.evolucao, sem = s => { const a = String(s); return `sem. ${a.slice(4)}/${a.slice(2, 4)}`; };
    G.desenhar("p6", t => ({ type: "line", data: { labels: ev.map(e => sem(e.semana)), datasets: [
        { label: "Aproveitamento (%)", data: ev.map(e => e.pct), borderColor: t.serie[2], backgroundColor: t.serie[2], yAxisID: "y", tension: .25 },
        { label: "Estudantes ativos", data: ev.map(e => e.alunos), borderColor: t.serie[1], backgroundColor: t.serie[1], yAxisID: "y2", tension: .25 }] },
      options: { scales: { y: { min: 0, max: 100, position: "left" }, y2: { beginAtZero: true, position: "right", grid: { drawOnChartArea: false }, ticks: { precision: 0 } } } } }), !ev.length);
    G.desenhar("p7", t => ({ type: "bar", data: { labels: AUTO_PERGUNTAS.map(p => p.c), datasets: [{ label: "Média", data: r.auto.medias, backgroundColor: t.serie[6] }] },
      options: { scales: { y: { min: 0, max: 5, ticks: { stepSize: 1 } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { title: c => AUTO_PERGUNTAS[c[0].dataIndex].t } } } } }), !r.auto.n);
    G.botoes(box);
    $("#pfPngs", box).onclick = e => G.salvarTodos(e.target);
  }
  const antes = () => G && G.tema("claro"), depois = () => G && G.tema("escuro");
  addEventListener("beforeprint", antes); addEventListener("afterprint", depois);
  await carregar();
  return { desmontar(){ if (G) G.destruir(); removeEventListener("beforeprint", antes); removeEventListener("afterprint", depois); } };
}

async function verAluno(ctx, id){
  let r;
  try { r = await api("aluno", null, "farm.php", `&id=${id}`); } catch (e) { msgErro(e); return; }
  const a = r.aluno, dom = r.dominio;
  dialogo({ titulo: `${esc(a.nome)}`, largo: true, html: `<p class="dica">${esc(a.email)}${a.escolaridade ? " · " + esc(a.escolaridade) : ""}${a.instituicao ? " · " + esc(a.instituicao) : ""}</p>
    <div class="perfil-cab">${avatar(r.perfil.avatar, r.perfil.cor, 54)}<div><b>${esc(r.nivel.nome)}</b> · ${num(r.perfil.aura)} Aura · ${r.medalhas.length} conquistas · ${r.visitas.length}/12 eixos estudados</div></div>
    ${a.ajustes.length ? `<p>Ajustes de acessibilidade ligados: ${a.ajustes.map(x => `<span class="selo">${esc(NOME_AJ[x] || x)}</span>`).join(" ")}</p>` : ""}
    <h3>Domínio por eixo (últimas 10 respostas)</h3>${barras(ctx.D.eixos.filter(e => dom[e.id] && dom[e.id].respondidas).map(e => ({ rotulo: e.curto, valor: dom[e.id].recentes, extra: `${dom[e.id].respondidas} resp.` })), { vazio: "Ainda sem respostas." })}
    <h3>Atividades</h3>${r.tentativas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th><th>Modo</th><th>Acertos</th><th>Tempo</th></tr></thead><tbody>${r.tentativas.slice(0, 40).map(t => `<tr><td>${dataBr(t.criado_em)}</td><td>${esc(MODOS[t.modo] || t.modo)}${t.atividade ? ": " + esc(t.atividade) : t.sala ? ": " + esc(t.sala) : ""}</td><td>${t.acertos}/${t.total}</td><td>${tempoTxt(t.tempo_s)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma.</p>`}
    <h3>Autoavaliações</h3>${r.autoavaliacoes.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th>${AUTO_PERGUNTAS.map(p => `<th>${esc(p.c.slice(0, 6))}</th>`).join("")}<th>Reflexão</th></tr></thead><tbody>${r.autoavaliacoes.map(x => `<tr><td>${dataBr(x.criado_em)}</td>${x.n.map(n => `<td>${n}</td>`).join("")}<td>${esc(x.reflexao) || "—"}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma.</p>`}` });
}

/* =========================================================
   TURMAS, ESTUDANTES E ADAPTAÇÕES
   ========================================================= */
async function turmas(box, ctx, S){
  const desenhar = () => {
    box.innerHTML = `<div class="grade2"><form class="painel brilho" id="tuNova"><h2>Nova turma</h2>
        <label class="campo">Nome<input name="nome" required maxlength="80" placeholder="Ex.: 1º ano A – 2026"></label>
        <label class="campo">Descrição (opcional)<input name="descricao" maxlength="200"></label>
        <label class="tg"><input type="checkbox" name="comparar"> Mostrar aos estudantes a média da turma (só com 3+ estudantes, sem identificar ninguém)</label>
        <button class="btn pri">Criar turma</button></form>
      <section class="painel"><h2>Como os estudantes entram</h2><ol class="lst"><li>Cada estudante cria a própria conta do GEPTEC (com o consentimento dele e, se for menor, ciente dos responsáveis).</li>
        <li>Ele digita o <b>código da turma</b> em “Meu painel”, <b>ou</b> você inclui pelo e-mail da conta dele.</li><li>Você passa a ver os resultados e pode definir adaptações.</li></ol></section></div>
      ${S.turmas.length ? S.turmas.map(t => `<section class="painel"><div class="sv-cab"><div><h2 style="margin:0">${esc(t.nome)}</h2><p class="dica" style="margin:0">${esc(t.descricao || "")} · ${t.alunos} estudante(s)${t.comparar_media ? " · média visível" : ""}</p></div>
        <span class="sv-codigo" title="Código da turma">${esc(t.codigo)}</span></div>
        <p class="btns"><button type="button" class="btn" data-ver="${t.id}">👥 Estudantes e adaptações</button><button type="button" class="btn" data-ed="${t.id}">✏️ Editar</button><button type="button" class="btn perigo" data-del="${t.id}">Excluir</button></p>
        <div data-alunos="${t.id}"></div></section>`).join("") : `<p class="vazio painel">Nenhuma turma ainda.</p>`}`;
    $("#tuNova", box).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try { const r = await api("turma_criar", { nome: f.nome.value, descricao: f.descricao.value, comparar_media: f.comparar.checked }); toast(`Turma criada! Código: <b>${esc(r.codigo)}</b>`, "ok", 8000); await recarregar(); }
      catch (x) { msgErro(x); }
    };
    $$("[data-ver]", box).forEach(b => b.onclick = () => alunos(+b.dataset.ver));
    $$("[data-del]", box).forEach(b => b.onclick = async () => { if (await confirmar("Excluir a turma?", "<p>Os estudantes saem da turma e as atividades dela são apagadas. O histórico de cada estudante continua.</p>", "Excluir")) { try { await api("turma_excluir", { id: +b.dataset.del }); await recarregar(); } catch (e) { msgErro(e); } } });
    $$("[data-ed]", box).forEach(b => b.onclick = async () => {
      const t = S.turmas.find(x => x.id === +b.dataset.ed);
      const v = await dialogo({ titulo: "Editar turma", html: `<label class="campo">Nome<input id="teN" value="${esc(t.nome)}" maxlength="80"></label><label class="campo">Descrição<input id="teD" value="${esc(t.descricao || "")}" maxlength="200"></label>
        <label class="tg"><input type="checkbox" id="teC" ${t.comparar_media ? "checked" : ""}> Mostrar a média da turma aos estudantes</label>`,
        botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: "Salvar", valor: ov => ({ nome: $("#teN", ov).value, descricao: $("#teD", ov).value, comparar_media: $("#teC", ov).checked }) }] });
      if (v) { try { await api("turma_editar", { id: t.id, ...v }); await recarregar(); } catch (e) { msgErro(e); } }
    });
  };
  const recarregar = async () => { S.turmas = (await api("turmas")).turmas; desenhar(); };
  async function alunos(id){
    const alvo = $(`[data-alunos="${id}"]`, box);
    alvo.innerHTML = `<p class="dica">Carregando…</p>`;
    let l;
    try { l = (await api("turma_alunos", null, "farm.php", `&id=${id}`)).alunos; } catch (e) { alvo.innerHTML = `<p>${esc(e.message)}</p>`; return; }
    alvo.innerHTML = `<form class="linha-campos" data-cad><label class="campo">Incluir pelo e-mail da conta (vários: separe por vírgula ou linha)<textarea name="emails" rows="2"></textarea></label><button class="btn">Incluir</button></form>
      <p class="dica">Adaptações valem nas atividades e na Arena: mais tempo (o maior entre esta e a do botão ♿), sem cronômetro, feedback reservado (o nome nunca aparece para a turma). O tipo de deficiência nunca aparece aqui; você vê só os ajustes que o estudante ligou.</p>
      ${l.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Estudante</th><th>Aura / nível</th><th>Atividades</th><th>%</th><th>Última</th><th>Ajustes ligados</th><th>Adaptação do professor</th><th></th></tr></thead><tbody>
      ${l.map(a => `<tr><td><button type="button" class="btn peq" data-aluno="${a.id}" style="min-height:0">${esc(a.nome)}</button><br><small class="dica">${esc(a.email)}</small></td><td>${num(a.aura)}<br><small>${esc(a.nivel)}</small></td><td>${a.tentativas}</td><td>${a.pct ?? "—"}</td><td>${dataBr(a.ultima)}</td>
        <td>${a.ajustes.map(x => `<span class="selo" style="font-size:.7rem">${esc(NOME_AJ[x] || x)}</span>`).join("") || "—"}</td>
        <td><form data-ad="${a.id}" style="min-width:220px"><select name="f" class="in" aria-label="Tempo de ${esc(a.nome)}">${[[1, "Tempo normal"], [1.5, "+50% de tempo"], [2, "Dobro do tempo"], [3, "Triplo do tempo"]].map(([v, n]) => `<option value="${v}" ${a.adaptacao.tempo_fator === v ? "selected" : ""}>${n}</option>`).join("")}</select>
          <label class="tg"><input type="checkbox" name="s" ${a.adaptacao.sem_cronometro ? "checked" : ""}> Sem cronômetro</label><label class="tg"><input type="checkbox" name="r" ${a.adaptacao.feedback_reservado ? "checked" : ""}> Feedback reservado</label>
          <input name="o" class="in" maxlength="200" placeholder="Observação pedagógica (só você vê)" value="${esc(a.adaptacao.observacao)}" aria-label="Observação"><button class="btn peq">Salvar</button></form></td>
        <td><button type="button" class="btn peq perigo" data-rem="${a.id}" aria-label="Remover ${esc(a.nome)} da turma">Remover</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhum estudante. Passe o código da turma para eles.</p>`}`;
    $("[data-cad]", alvo).onsubmit = async e => {
      e.preventDefault();
      try { const r = await api("turma_cadastrar", { id, emails: e.target.emails.value }); toast(`${r.incluidos.length} incluído(s).${r.sem_conta.length ? ` Sem conta: ${esc(r.sem_conta.join(", "))} (peça que criem a conta).` : ""}`, r.sem_conta.length ? "info" : "ok", 9000); await recarregar(); alunos(id); }
      catch (x) { msgErro(x); }
    };
    $$("[data-ad]", alvo).forEach(f => f.onsubmit = async e => {
      e.preventDefault();
      try { await api("adaptacao_salvar", { turma_id: id, usuario_id: +f.dataset.ad, tempo_fator: +f.f.value, sem_cronometro: f.s.checked, feedback_reservado: f.r.checked, observacao: f.o.value }); toast("Adaptação salva.", "ok"); }
      catch (x) { msgErro(x); }
    });
    $$("[data-rem]", alvo).forEach(b => b.onclick = async () => { if (await confirmar("Remover da turma?", "<p>O histórico do estudante continua na conta dele.</p>", "Remover")) { try { await api("turma_remover_aluno", { id, usuario_id: +b.dataset.rem }); await recarregar(); alunos(id); } catch (e) { msgErro(e); } } });
    $$("[data-aluno]", alvo).forEach(b => b.onclick = () => verAluno(ctx, +b.dataset.aluno));
  }
  desenhar();
}

/* =========================================================
   ATIVIDADES
   ========================================================= */
async function atividades(box, ctx, S){
  let lista = [];
  const recarregar = async () => { try { lista = (await api("atividades")).atividades; } catch (e) { msgErro(e); } desenhar(); };
  const desenhar = () => {
    box.innerHTML = `<p class="btns"><button type="button" class="btn pri" id="atNova">➕ Nova atividade</button></p><div id="atForm"></div>
      <section class="painel"><h2>Minhas atividades</h2>${lista.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Atividade</th><th>Turma</th><th>Questões</th><th>Correção</th><th>Prazo</th><th>Entregas</th><th>Situação</th><th></th></tr></thead><tbody>
        ${lista.map(a => `<tr><td><b>${esc(a.titulo)}</b></td><td>${esc(a.turma || "—")}</td><td>${a.n}</td><td>${esc(a.feedback)}</td><td>${a.prazo ? dataBr(a.prazo) : "—"}</td><td>${a.entregas} (${a.estudantes} est.)</td><td>${a.ativa ? `<span class="selo ok">aberta</span>` : `<span class="selo">fechada</span>`}</td>
          <td class="btns" style="margin:0"><button type="button" class="btn peq" data-res="${a.id}">Resultados</button><button type="button" class="btn peq" data-ed="${a.id}">Editar</button><a class="btn peq" href="#/atividade/${a.id}">Ver como estudante</a><button type="button" class="btn peq perigo" data-del="${a.id}">Excluir</button></td></tr>`).join("")}</tbody></table></div>`
        : `<p class="vazio">Nenhuma atividade. ${S.turmas.length ? "" : "Crie uma turma primeiro."}</p>`}</section><div id="atRes"></div>`;
    $("#atNova", box).onclick = () => form(null);
    $$("[data-ed]", box).forEach(b => b.onclick = () => form(lista.find(a => a.id === +b.dataset.ed)));
    $$("[data-del]", box).forEach(b => b.onclick = async () => { if (await confirmar("Excluir a atividade?", "<p>As entregas continuam no histórico dos estudantes.</p>", "Excluir")) { try { await api("atividade_excluir", { id: +b.dataset.del }); recarregar(); } catch (e) { msgErro(e); } } });
    $$("[data-res]", box).forEach(b => b.onclick = () => resultados(+b.dataset.res));
  };
  function form(a){
    if (!S.turmas.length) { toast("Crie uma turma antes de criar atividades.", "erro"); location.hash = "#/professor/turmas"; return; }
    const alvo = $("#atForm", box);
    alvo.innerHTML = `<form class="painel brilho" id="atF"><h2>${a ? "Editar" : "Nova"} atividade</h2><div class="form-grade">
      <label class="campo largo">Título<input name="titulo" required maxlength="120" value="${esc(a ? a.titulo : "")}"></label>
      <label class="campo largo">Instruções para os estudantes<textarea name="instrucoes" maxlength="600" rows="2">${esc(a ? a.instrucoes : "")}</textarea></label>
      <label class="sel">Turma<select name="turma_id" required>${S.turmas.map(t => `<option value="${t.id}" ${a && a.turma_id === t.id ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></label>
      <label class="sel">Correção<select name="feedback">${[["imediato", "Comentada após cada questão"], ["final", "Comentada no final"], ["nenhum", "Não mostrar o gabarito"]].map(([v, n]) => `<option value="${v}" ${a && a.feedback === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="campo">Tempo total (minutos; 0 = sem limite)<input name="tempo_min" type="number" min="0" max="240" value="${a ? a.tempo_min : 0}"></label>
      <label class="campo">Pontos por acerto (1 a 100)<input name="pontos" type="number" min="1" max="100" value="${a ? a.pontos : 10}"></label>
      <label class="campo">Tentativas (0 = ilimitadas)<input name="tentativas" type="number" min="0" max="20" value="${a ? a.tentativas : 1}"></label>
      <label class="campo">Prazo (opcional)<input name="prazo" type="datetime-local" value="${a && a.prazo ? a.prazo.slice(0, 16).replace(" ", "T") : ""}"></label>
      <label class="tg"><input type="checkbox" name="embaralhar" ${a && a.embaralhar ? "checked" : ""}> Embaralhar a ordem das questões</label>
      <label class="tg"><input type="checkbox" name="ativa" ${!a || a.ativa ? "checked" : ""}> Aberta para os estudantes</label></div>
      <p class="dica">Estudantes com adaptação recebem o tempo multiplicado; quem tem “sem cronômetro” faz sem limite. Todos podem pausar.</p>
      ${seletorQuestoes(ctx, a ? a.questoes : [])}
      <p class="btns"><button class="btn pri">Salvar atividade</button><button type="button" class="btn" id="atCanc">Cancelar</button></p></form>`;
    const f = $("#atF", alvo); ligarSeletor(f);
    $("#atCanc", f).onclick = () => { alvo.innerHTML = ""; };
    f.onsubmit = async e => {
      e.preventDefault();
      const qs = $$("input[name=q]:checked", f).map(c => c.value);
      if (!qs.length) { toast("Escolha pelo menos uma questão.", "erro"); return; }
      try {
        await api("atividade_salvar", { id: a ? a.id : 0, titulo: f.titulo.value, instrucoes: f.instrucoes.value, turma_id: +f.turma_id.value, feedback: f.feedback.value, tempo_min: +f.tempo_min.value,
          pontos: +f.pontos.value, tentativas: +f.tentativas.value, prazo: f.prazo.value ? f.prazo.value.replace("T", " ") : "", embaralhar: f.embaralhar.checked, ativa: f.ativa.checked, questoes: qs });
        toast("Atividade salva! Ela aparece no painel dos estudantes da turma.", "ok"); recarregar();
      } catch (x) { msgErro(x); }
    };
    alvo.scrollIntoView({ block: "start" });
  }
  async function resultados(id){
    const alvo = $("#atRes", box);
    alvo.innerHTML = `<p class="dica">Carregando…</p>`;
    let r; try { r = await api("atividade_resultados", null, "farm.php", `&id=${id}`); } catch (e) { msgErro(e); return; }
    const entregaram = new Set(r.entregas.map(e => +e.usuario_id));
    const faltam = r.turma.filter(t => !entregaram.has(t.id));
    alvo.innerHTML = `<section class="painel brilho"><h2>Resultados: ${esc(r.atividade.titulo)}</h2>
      <div class="numeros"><div class="num"><b>${entregaram.size}/${r.turma.length}</b><span>estudantes entregaram</span></div><div class="num"><b>${r.entregas.length}</b><span>entregas</span></div>
        <div class="num ok"><b>${r.entregas.length ? Math.round(r.entregas.reduce((s, e) => s + 100 * e.acertos / Math.max(1, e.total), 0) / r.entregas.length) : "—"}%</b><span>média</span></div></div>
      <div class="grade2"><div><h3>Por questão</h3>${barras(r.por_questao.map(q => ({ rotulo: q.questao + " · " + semTags((ctx.q(q.questao) || {}).enunciado || "").slice(0, 40), valor: Math.round(100 * q.a / Math.max(1, q.n)), extra: `${q.a}/${q.n}` })), { vazio: "Ninguém entregou ainda." })}</div>
        <div><h3>Ainda não entregaram (${faltam.length})</h3>${faltam.length ? `<ul class="lst">${faltam.map(t => `<li>${esc(t.nome)}</li>`).join("")}</ul>` : `<p>Todos entregaram! 🎉</p>`}</div></div>
      <h3>Entregas</h3>${r.entregas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Estudante</th><th>Quando</th><th>Acertos</th><th>Erros</th><th>Não resp.</th><th>Pontos</th><th>Tempo</th></tr></thead><tbody>
        ${r.entregas.map(e => `<tr><td>${esc(e.nome)}</td><td>${dataBr(e.quando)}</td><td>${e.acertos}/${e.total}</td><td>${e.erros}</td><td>${e.nao_resp}</td><td>${e.pontos}</td><td>${tempoTxt(e.tempo_s)}</td></tr>`).join("")}</tbody></table></div>` : ""}
      <p class="btns nao-imprimir"><button type="button" class="btn" onclick="print()">🖨️ Imprimir</button></p></section>`;
    alvo.scrollIntoView({ block: "start" });
  }
  await recarregar();
}

/* =========================================================
   BANCO DE QUESTÕES
   ========================================================= */
async function questoes(box, ctx, admin){
  let r;
  const recarregar = async () => { try { r = await api("questoes_prof"); } catch (e) { msgErro(e); return; } desenhar(); };
  const desenhar = () => {
    const est = r.estatisticas;
    const orig = ctx.D.questoes.filter(q => !q.professor || q.editada);
    box.innerHTML = `<section class="painel brilho"><h2>❓ Banco de questões</h2>
        <p>O banco tem as <b>${orig.length} questões auditadas</b> do jogo original${r.minhas.length ? ` e <b>${r.minhas.filter(q => !q.editada).length}</b> questão(ões) nova(s) ${admin ? "de professores" : "suas"}` : ""}.
          ${admin ? "Como administrador, suas questões novas vão para o banco geral e você pode revisar as originais." : "Suas questões novas aparecem para os estudantes das <b>suas turmas</b> e podem entrar nas suas atividades e salas."}</p>
        <p class="btns"><button type="button" class="btn pri" id="qNova">➕ Nova questão</button>${admin ? `<button type="button" class="btn" id="qRev">✏️ Revisar uma questão original</button>` : ""}</p></section>
      <div id="qForm"></div>
      <section class="painel"><h2>${admin ? "Questões novas e revisões" : "Minhas questões"}</h2>${r.minhas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Id</th><th>Eixo</th><th>Enunciado</th><th>Autor</th><th>Respostas</th><th>Situação</th><th></th></tr></thead><tbody>
        ${r.minhas.map(q => `<tr><td>${esc(q.id)}</td><td>${esc(ctx.eixo(q.eixo).curto)}</td><td>${rico(q.enunciado).slice(0, 220)}</td><td>${esc(q.autor)}</td><td>${est[q.id] ? `${est[q.id].pct}% de ${est[q.id].n}` : "—"}</td>
          <td>${q.editada ? `<span class="selo alerta">revisão de original</span>` : ""}${q.ativa ? `<span class="selo ok">ativa</span>` : `<span class="selo">inativa</span>`}</td>
          <td class="btns" style="margin:0"><button type="button" class="btn peq" data-ed="${q.db_id}">Editar</button><button type="button" class="btn peq perigo" data-del="${q.db_id}">Excluir</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma ainda.</p>`}</section>
      <section class="painel"><h2>📋 Questões originais auditadas</h2><p class="dica">Com a taxa de acerto dos seus estudantes. ⚠️ = marcada na auditoria para revisão do(a) professor(a).</p>
        <div class="tabela-box"><table class="tab"><thead><tr><th>Id</th><th>Eixo</th><th>Nível</th><th>Enunciado</th><th>Gabarito</th><th>Seus estudantes</th></tr></thead><tbody>
        ${orig.map(q => `<tr><td>${esc(q.id)}${q.revisar ? " ⚠️" : ""}</td><td>${esc(ctx.eixo(q.eixo).curto)}</td><td>${q.dificuldade}</td><td><details><summary>${rico(q.enunciado).slice(0, 200)}</summary>${(q.auditoria || []).map(x => `<p class="dica">• ${esc(x.nota)}</p>`).join("")}</details></td>
          <td>${LETRAS[q.correta]}</td><td>${est[q.id] ? `${est[q.id].pct}% de ${est[q.id].n}` : "—"}</td></tr>`).join("")}</tbody></table></div></section>`;
    $("#qNova", box).onclick = () => form(null);
    $("#qRev", box) && ($("#qRev", box).onclick = async () => {
      const id = await dialogo({ titulo: "Revisar questão original", html: `<label class="sel">Questão<select id="qrSel">${orig.filter(q => !q.editada).map(q => `<option value="${q.id}">${q.id}${q.revisar ? " ⚠️" : ""} — ${esc(semTags(q.enunciado).slice(0, 80))}</option>`).join("")}</select></label>
        <p class="dica">A revisão substitui a original em todo o Farm (inclusive no Farm Individual). A original fica guardada no arquivo do banco e volta se a revisão for excluída.</p>`,
        botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: "Revisar", valor: ov => $("#qrSel", ov).value }] });
      if (id) form(null, ctx.D.questoes.find(q => q.id === id));
    });
    $$("[data-ed]", box).forEach(b => b.onclick = () => form(r.minhas.find(q => q.db_id === +b.dataset.ed)));
    $$("[data-del]", box).forEach(b => b.onclick = async () => { if (await confirmar("Excluir a questão?", "<p>Ela sai do banco e das atividades futuras. As respostas já dadas continuam nos relatórios.</p>", "Excluir")) { try { await api("questao_excluir", { id: +b.dataset.del }); await recarregar(); } catch (e) { msgErro(e); } } });
  };
  function form(q, original){
    const base = q || original || { eixo: ctx.D.eixos[0].id, dificuldade: 2, enunciado: "", contexto: "", alternativas: ["", "", "", "", ""], correta: 0, porque: [], explicacao: "", curiosidade: "", ativa: true };
    const alts = [...base.alternativas, "", "", "", "", ""].slice(0, 5);
    let imagemId = q ? q.imagem_id : null;
    const alvo = $("#qForm", box);
    alvo.innerHTML = `<form class="painel brilho" id="qF"><h2>${original ? `Revisar a questão original ${esc(original.id)}` : q ? `Editar ${esc(q.id)}` : "Nova questão"}</h2>
      <p class="dica">Formatação permitida: &lt;sub&gt;2&lt;/sub&gt; (subscrito), &lt;sup&gt;+&lt;/sup&gt; (sobrescrito), &lt;b&gt;, &lt;i&gt; e &lt;br&gt;. Ex.: <code>&lt;sub&gt;19&lt;/sub&gt;K&lt;sup&gt;41&lt;/sup&gt;</code> → <sub>19</sub>K<sup>41</sup>.</p>
      <div class="form-grade">
        <label class="sel">Eixo<select name="eixo">${ctx.D.eixos.map(e => `<option value="${e.id}" ${base.eixo === e.id ? "selected" : ""}>${e.n}. ${esc(e.nome)}</option>`).join("")}</select></label>
        <label class="sel">Nível<select name="dificuldade">${[1, 2, 3, 4].map(d => `<option value="${d}" ${base.dificuldade === d ? "selected" : ""}>${d} · ${ctx.D.dificuldades[d - 1]}</option>`).join("")}</select></label>
        <label class="campo largo">Enunciado<textarea name="enunciado" required maxlength="2000" rows="3">${esc(base.enunciado)}</textarea></label>
        <label class="campo largo">Texto de apoio (opcional)<textarea name="contexto" maxlength="3000" rows="2">${esc(base.contexto || "")}</textarea></label>
      </div>
      <fieldset><legend>Alternativas (de 2 a 5; marque a correta e explique cada erro)</legend>
        ${alts.map((a, k) => `<div style="border-bottom:1px dashed var(--borda);padding:6px 0"><label class="tg"><input type="radio" name="correta" value="${k}" ${base.correta === k ? "checked" : ""}> <b>${LETRAS[k]}</b> é a correta</label>
          <input class="in" name="alt${k}" maxlength="400" value="${esc(a)}" aria-label="Alternativa ${LETRAS[k]}" ${k < 2 ? "required" : ""} placeholder="${k < 2 ? "Alternativa " + LETRAS[k] : "Alternativa " + LETRAS[k] + " (opcional)"}">
          <input class="in" name="pq${k}" maxlength="600" value="${esc((base.porque || [])[k] || "")}" aria-label="Por que a ${LETRAS[k]} está errada" placeholder="Por que esta alternativa está errada (equívoco conceitual)" style="margin-top:4px"></div>`).join("")}
      </fieldset>
      <div class="form-grade">
        <label class="campo largo">Explicação da resposta correta<textarea name="explicacao" maxlength="1500" rows="2" required>${esc(base.explicacao || "")}</textarea></label>
        <label class="campo largo">Curiosidade científica (aparece no acerto; opcional)<input name="curiosidade" maxlength="400" value="${esc(base.curiosidade || "")}"></label>
        <div class="campo largo"><span>Imagem (opcional, PNG/JPEG/WebP)</span><input type="file" id="qImg" accept="image/png,image/jpeg,image/webp" class="in">
          <div id="qImgPrev">${imagemId ? `<img src="${urlApi("farm-arquivo.php", "id=" + imagemId)}" alt="" style="max-height:140px;border-radius:8px;margin-top:6px"> <button type="button" class="btn peq perigo" id="qImgTirar">Tirar imagem</button>` : ""}</div></div>
        <label class="campo largo">Descrição da imagem para leitores de tela (obrigatória se houver imagem)<input name="imagem_alt" maxlength="400" value="${esc(q ? (q.midia && q.midia.alt) || "" : "")}"></label>
        <label class="tg"><input type="checkbox" name="ativa" ${base.ativa !== false ? "checked" : ""}> Ativa (aparece no banco)</label>
      </div>
      <p class="btns"><button class="btn pri">Salvar questão</button><button type="button" class="btn" id="qPrev">👁 Pré-visualizar</button><button type="button" class="btn" id="qCanc">Cancelar</button></p></form>`;
    const f = $("#qF", alvo);
    const ler = () => {
      const al = [0, 1, 2, 3, 4].map(k => f["alt" + k].value.trim());
      const n = al.findLastIndex ? al.findLastIndex(x => x) + 1 : al.filter(Boolean).length;
      return { eixo: f.eixo.value, dificuldade: +f.dificuldade.value, enunciado: f.enunciado.value, contexto: f.contexto.value, alternativas: al.slice(0, n),
        correta: +((f.querySelector("input[name=correta]:checked") || {}).value ?? -1), porque: [0, 1, 2, 3, 4].slice(0, n).map(k => f["pq" + k].value), explicacao: f.explicacao.value,
        curiosidade: f.curiosidade.value, imagem_id: imagemId, imagem_alt: f.imagem_alt.value, ativa: f.ativa.checked };
    };
    $("#qCanc", f).onclick = () => { alvo.innerHTML = ""; };
    const tirar = () => { const b = $("#qImgTirar", f); if (b) b.onclick = () => { imagemId = null; $("#qImgPrev", f).innerHTML = ""; }; };
    tirar();
    $("#qImg", f).onchange = async e => {
      const arq = e.target.files[0]; if (!arq) return;
      try {
        const dados = await reduzir(arq);
        const x = await api("enviar", { dados }, "farm-arquivo.php");
        imagemId = x.id; $("#qImgPrev", f).innerHTML = `<img src="${dados}" alt="" style="max-height:140px;border-radius:8px;margin-top:6px"> <button type="button" class="btn peq perigo" id="qImgTirar">Tirar imagem</button>`; tirar();
        toast("Imagem enviada. Escreva a descrição dela.", "ok"); f.imagem_alt.focus();
      } catch (x) { msgErro(x); e.target.value = ""; }
    };
    $("#qPrev", f).onclick = () => {
      const d = ler();
      const prev = { ...d, id: "prévia", midia: imagemId ? { tipo: "imagem", src: urlApi("farm-arquivo.php", "id=" + imagemId), alt: d.imagem_alt } : (original ? original.midia : null) };
      dialogo({ titulo: "Pré-visualização", largo: true, html: questaoHTML(ctx, prev, 0, 1) });
    };
    f.onsubmit = async e => {
      e.preventDefault();
      const d = ler();
      if (d.correta < 0 || d.correta >= d.alternativas.length) { toast("Marque qual alternativa (preenchida) é a correta.", "erro"); return; }
      try {
        await api("questao_salvar", { id: q ? q.db_id : 0, substitui: original ? original.id : (q && q.editada ? q.id : ""), ...d });
        toast("Questão salva!", "ok"); alvo.innerHTML = ""; await recarregar();
        document.dispatchEvent(new CustomEvent("fa:atualizar"));
      } catch (x) { msgErro(x); }
    };
    alvo.scrollIntoView({ block: "start" });
  }
  await recarregar();
}
/* reduz a imagem no navegador (lado maior até 1200 px) para caber no limite do servidor */
function reduzir(arq){
  return new Promise((ok, falha) => {
    if (arq.size > 15 * 1024 * 1024) return falha(new Error("Imagem grande demais (máx. 15 MB)."));
    const img = new Image(), url = URL.createObjectURL(arq);
    img.onload = () => {
      const k = Math.min(1, 1200 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      let q = 0.86, d = cv.toDataURL("image/jpeg", q);
      while (d.length > 1.2e6 && q > 0.4) { q -= 0.12; d = cv.toDataURL("image/jpeg", q); }
      ok(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error("Não foi possível ler a imagem.")); };
    img.src = url;
  });
}

/* =========================================================
   MATERIAIS (vídeos, links e textos do Laboratório)
   ========================================================= */
async function materiais(box, ctx){
  let l = [];
  const recarregar = async () => { try { l = (await api("materiais_prof")).materiais; } catch (e) { msgErro(e); } desenhar(); };
  const desenhar = () => {
    box.innerHTML = `<div id="mtForm"></div><p class="btns"><button type="button" class="btn pri" id="mtNovo">➕ Novo material</button></p>
      <section class="painel"><h2>🎬 Materiais do Laboratório</h2><p class="dica">Aparecem no eixo escolhido do Laboratório da Aura, para todos os estudantes. Prefira vídeos de fontes educacionais confiáveis e com legendas; se houver versão em Libras, informe o link.</p>
      ${l.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Eixo</th><th>Título</th><th>Tipo</th><th>Acessibilidade</th><th>Situação</th><th></th></tr></thead><tbody>
        ${l.map(m => `<tr><td>${esc(ctx.eixo(m.eixo).curto)}</td><td>${esc(m.titulo)}${m.url ? `<br><small><a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.url.slice(0, 60))}</a></small>` : ""}</td><td>${esc(m.tipo)}</td>
          <td>${m.legendado ? "CC " : ""}${m.libras_url ? "🤟" : ""}</td><td>${m.ativo ? `<span class="selo ok">visível</span>` : `<span class="selo">oculto</span>`}</td>
          <td class="btns" style="margin:0"><button type="button" class="btn peq" data-ed="${m.id}">Editar</button><a class="btn peq" href="#/laboratorio/${m.eixo}">Ver</a><button type="button" class="btn peq perigo" data-del="${m.id}">Excluir</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhum material ainda.</p>`}</section>`;
    $("#mtNovo", box).onclick = () => form(null);
    $$("[data-ed]", box).forEach(b => b.onclick = () => form(l.find(m => m.id === +b.dataset.ed)));
    $$("[data-del]", box).forEach(b => b.onclick = async () => { if (await confirmar("Excluir o material?", "", "Excluir")) { try { await api("material_excluir", { id: +b.dataset.del }); recarregar(); } catch (e) { msgErro(e); } } });
  };
  function form(m){
    const alvo = $("#mtForm", box);
    alvo.innerHTML = `<form class="painel brilho" id="mtF"><h2>${m ? "Editar" : "Novo"} material</h2><div class="form-grade">
      <label class="sel">Eixo<select name="eixo">${ctx.D.eixos.map(e => `<option value="${e.id}" ${m && m.eixo === e.id ? "selected" : ""}>${e.n}. ${esc(e.nome)}</option>`).join("")}</select></label>
      <label class="sel">Tipo<select name="tipo">${[["video", "Vídeo (YouTube ou Vimeo aparecem incorporados)"], ["link", "Link (simulação, texto, site)"], ["texto", "Texto escrito aqui"]].map(([v, n]) => `<option value="${v}" ${m && m.tipo === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="campo largo">Título<input name="titulo" required maxlength="140" value="${esc(m ? m.titulo : "")}"></label>
      <label class="campo largo">Link (http:// ou https://)<input name="url" type="url" maxlength="500" value="${esc(m ? m.url : "")}"></label>
      <label class="campo largo">Texto / descrição / transcrição<textarea name="texto" maxlength="8000" rows="3">${esc(m ? m.texto || "" : "")}</textarea></label>
      <label class="campo largo">Versão em Libras (link do vídeo sinalizado, opcional)<input name="libras_url" type="url" maxlength="500" value="${esc(m ? m.libras_url : "")}"></label>
      <label class="tg"><input type="checkbox" name="legendado" ${m && m.legendado ? "checked" : ""}> O vídeo tem legendas em português</label>
      <label class="tg"><input type="checkbox" name="ativo" ${!m || m.ativo ? "checked" : ""}> Visível para os estudantes</label></div>
      <p class="btns"><button class="btn pri">Salvar</button><button type="button" class="btn" id="mtCanc">Cancelar</button></p></form>`;
    const f = $("#mtF", alvo);
    $("#mtCanc", f).onclick = () => { alvo.innerHTML = ""; };
    f.onsubmit = async e => {
      e.preventDefault();
      try { await api("material_salvar", { id: m ? m.id : 0, eixo: f.eixo.value, tipo: f.tipo.value, titulo: f.titulo.value, url: f.url.value, texto: f.texto.value, libras_url: f.libras_url.value, legendado: f.legendado.checked, ativo: f.ativo.checked }); toast("Material salvo!", "ok"); recarregar(); }
      catch (x) { msgErro(x); }
    };
  }
  await recarregar();
}

/* ---------- fórum: atalhos de moderação ---------- */
function forumMod(box, ctx, S){
  box.innerHTML = `<section class="painel brilho"><h2>💬 Moderar Comentários e Dúvidas</h2>
    <p>No fórum você responde com o selo <span class="selo-prof">PROFESSOR(A)</span>, fixa mensagens importantes, marca dúvidas como resolvidas e oculta o que fugir dos combinados.
      Você modera o fórum aberto e os espaços das suas turmas.</p>
    <h3>Abrir</h3><p class="btns"><a class="btn pri" href="#/forum/geral">Fórum geral</a>${ctx.D.eixos.map(e => `<a class="btn peq" href="#/forum/${e.id}">${e.ic} ${esc(e.curto)}</a>`).join("")}</p>
    ${S.turmas.length ? `<p class="dica">Para ver o espaço de uma turma, abra o fórum e escolha “Só a turma” no seletor “Onde”.</p>` : ""}</section>`;
}

/* ---------- aprovações de professores (admin) ---------- */
async function aprovacoes(box){
  const carregar = async () => {
    let l; try { l = (await api("admin_professores")).pedidos; } catch (e) { box.innerHTML = `<p>${esc(e.message)}</p>`; return; }
    box.innerHTML = `<section class="painel"><h2>✅ Pedidos de perfil de professor(a)</h2>${l.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th>Quando</th><th>Nome</th><th>E-mail</th><th>Instituição</th><th>Mensagem</th><th>Situação</th><th></th></tr></thead><tbody>
      ${l.map(p => `<tr><td>${dataBr(p.criado_em)}</td><td>${esc(p.nome)}</td><td>${esc(p.email)}</td><td>${esc(p.instituicao)}</td><td>${esc(p.mensagem)}</td><td>${esc(p.status)}</td>
        <td class="btns" style="margin:0">${p.status !== "aprovado" ? `<button type="button" class="btn peq pri" data-dec="aprovado" data-u="${p.usuario_id}">Aprovar</button>` : ""}${p.status !== "recusado" ? `<button type="button" class="btn peq perigo" data-dec="recusado" data-u="${p.usuario_id}">Recusar</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhum pedido.</p>`}
      <p class="dica">Professores aprovados na GeoMol Quest também já são professores aqui.</p></section>`;
    $$("[data-dec]", box).forEach(b => b.onclick = async () => { try { await api("admin_professor_decidir", { usuario_id: +b.dataset.u, status: b.dataset.dec }); carregar(); } catch (e) { msgErro(e); } });
  };
  carregar();
}
