/* =========================================================
   GeoMol Quest · Painel do Professor
   Métricas, desempenho por conteúdo e por questão, dificuldades, evolução,
   histórico, turmas, atividades (quizzes e desafios), salas e relatórios (CSV e PDF).
   ========================================================= */
import { $, $$, esc, api, urlApi, msgErro, toast, confirmar, NIVEIS, TOPICOS } from "./util.js";
import { carregarChart, criarConjunto, cartaoGrafico } from "./graficos.js?v=20261211a";
import { gerarQuestoes } from "./arena.js";
import { DESAFIOS_PADRAO, NOMES_FORMA } from "./construtor.js";

const AJ = { tempo: "⏳ mais tempo", voz: "🔊 voz", libras: "🤟 Libras", legendas: "💬 legendas", fonte: "🔠 fonte maior", contraste: "◐ contraste", alvos: "👆 botões grandes", leitura: "📖 leitura facilitada", foco: "⌨️ teclado", movimento: "🧘 sem animação", cores: "🔷 cores", brilho: "🌙 menos brilho" };
const TIPO_T = { quiz: "Quiz", desafio: "Desafios", grupo: "Quiz em grupo", sala: "Sala ao vivo" };
const FORMAS_ALVO = [...new Set(Object.keys(NOMES_FORMA))];
/* cor fixa por entidade (slot da paleta), para a mesma categoria ter a mesma cor em todos os gráficos */
const ORDEM_TIPO = ["quiz", "desafio", "grupo", "sala"];
const SLOT_TIPO = { quiz: 0, desafio: 1, grupo: 2, sala: 3 };
const SLOT_NIVEL = { medio: 6, superior: 4 };
const NOME_NIVEL = { medio: "Ensino Médio", superior: "Ensino Superior" };
/* rótulo longo em linhas curtas (eixos e radar) */
const linhas = (t, max = 16) => { const out = []; let a = ""; String(t).split(" ").forEach(p => { if ((a + " " + p).trim().length > max && a) { out.push(a); a = p; } else a = (a + " " + p).trim(); }); if (a) out.push(a); return out; };
const corta = (t, n) => (t = String(t || "")).length > n ? t.slice(0, n - 1) + "…" : t;
const pctEixo = T => ({ min: 0, max: 100, ticks: { callback: v => v + "%", color: T.txt2 }, grid: { color: T.linha } });

export async function montar(el, ctx, params){
  const { D, S } = ctx;
  if (!S.pronto) await new Promise(res => { const f = () => { document.removeEventListener("gm:sessao", f); res(); }; document.addEventListener("gm:sessao", f); setTimeout(f, 6000); });
  if (!ctx.ehProfessor()) {
    el.innerHTML = `<section class="painel"><h1>🧑‍🏫 Área do professor</h1><p>Esta área é para professores aprovados.</p>
      <p>${S.pedidoProfessor === "pendente" ? "Seu pedido está em análise pelo administrador." : `Peça o perfil de professor em <a href="#/estudante">Meu espaço</a> → “Sou professor(a)”.`}</p></section>`;
    return;
  }
  const admin = S.papel === "admin";
  const conj = criarConjunto({ prefixo: "geomol-quest", filtros: () => {
    const t = $("#pfTurma"), d = $("#pfDias");
    if (!t || !d) return [];
    return [t.value ? "Turma " + t.options[t.selectedIndex].text : "Todas as turmas e salas", d.value === "0" ? "Todo o período" : "Últimos " + d.options[d.selectedIndex].text];
  } });
  let aba = params[0] || "geral", turmas = [];
  el.innerHTML = `
  <div class="tit-linha"><h1>🧑‍🏫 Painel do professor</h1><p class="sub">Acompanhe a turma, crie atividades e conduza salas ao vivo.</p>${admin ? `<a class="btn" href="../admin/gdd.html?p=geomol" title="Documento de Design de Jogo (só administrador)">📘 GDD</a>` : ""}</div>
  <div class="abas-int" role="tablist">
    ${[["geral", "📊 Visão geral"], ["turmas", "🏫 Turmas"], ["atividades", "📝 Atividades"], ["salas", "👥 Salas"], ...(admin ? [["admin", "🛡️ Administração"]] : [])]
      .map(([k, t]) => `<button type="button" role="tab" data-aba="${k}" aria-selected="${k === aba}">${t}</button>`).join("")}
  </div>
  <div id="pfCorpo"></div>`;
  const corpo = $("#pfCorpo");
  const carregarTurmas = async () => { try { turmas = (await api("turmas")).turmas; } catch (e) { msgErro(e); } };
  await carregarTurmas();

  const abrir = k => {
    aba = k;
    $$("[data-aba]", el).forEach(b => b.setAttribute("aria-selected", b.dataset.aba === k));
    history.replaceState(null, "", "#/professor/" + k);
    ({ geral, turmas: abaTurmas, atividades: abaAtividades, salas: abaSalas, admin: abaAdmin })[k]();
  };
  $$("[data-aba]", el).forEach(b => b.onclick = () => abrir(b.dataset.aba));

  /* ---------- visão geral ---------- */
  async function geral(){
    corpo.innerHTML = `<div class="filtros painel">
      <label class="sel">Turma <select id="pfTurma"><option value="">todas as minhas turmas e salas</option>${turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label>
      <label class="sel">Período <select id="pfDias"><option value="7">7 dias</option><option value="30" selected>30 dias</option><option value="90">90 dias</option><option value="0">tudo</option></select></label>
      <span class="exportar">Exportar: <a class="btn peq" id="csvT">CSV atividades</a> <a class="btn peq" id="csvA">CSV estudantes</a> <a class="btn peq" id="csvQ">CSV questões</a>
        <button type="button" class="btn peq" id="pfPdf">🖨️ PDF</button> <button type="button" class="btn peq" id="pfPngs" title="Baixa uma imagem PNG de cada gráfico">🖼️ Salvar todos os gráficos</button></span>
    </div><div id="pfDados"><div class="carregando"><span class="spin"></span> Carregando…</div></div>`;
    const atualizar = async () => {
      const t = $("#pfTurma").value, d = $("#pfDias").value;
      const q = `&turma=${t}&dias=${d}`;
      ["T:tentativas", "A:alunos", "Q:questoes"].forEach(x => { const [k, tipo] = x.split(":"); $("#csv" + k).href = urlApi("geomol.php", `acao=relatorio_csv&tipo=${tipo}${q}`); });
      try {
        const r = await api("painel", null, "geomol.php", q);
        const R = r.resumo;
        $("#pfDados").innerHTML = `
        <div class="relatorio-cab"><h2>Relatório · ${esc(t ? turmas.find(x => x.id == t)?.nome || "" : "todas as turmas e salas")} · ${d === "0" ? "todo o período" : "últimos " + d + " dias"}</h2>
          <p class="dica">Gerado em ${new Date().toLocaleString("pt-BR")} · GeoMol Quest – Geometria Molecular (GEPTEC/IFAL)</p></div>
        <div class="kpis">
          <div class="kpi"><b>${R.estudantes}</b><span>estudantes acompanhados</span></div>
          <div class="kpi"><b>${R.alunos_ativos}</b><span>estudantes ativos no período</span></div>
          <div class="kpi"><b>${R.atividades}</b><span>atividades concluídas</span><small>${R.individuais} individuais · ${R.coletivas} em salas</small></div>
          <div class="kpi"><b>${R.aproveitamento === null ? "—" : R.aproveitamento + "%"}</b><span>aproveitamento médio</span></div>
          <div class="kpi"><b>${R.salas}</b><span>salas criadas</span></div>
        </div>
        ${r.geral ? `<p class="dica">Plataforma: ${r.geral.usuarios} usuários · ${r.geral.perfis} perfis na missão · ${r.geral.professores} professores · ${r.geral.salas} salas · ${r.geral.tentativas} atividades.</p>` : ""}
        <div class="grade-graf">
          ${cartaoGrafico("gTipoN", "Atividades por tipo", "Quantas atividades foram concluídas em cada formato")}
          ${cartaoGrafico("gTipoAc", "Aproveitamento por tipo", "% de itens corretos em cada formato de atividade")}
          ${cartaoGrafico("gNivel", "Atividades por nível de ensino", "Ensino Médio ou Superior, conforme o nível em que a atividade foi feita")}
          ${cartaoGrafico("gConteudo", "Aproveitamento por conteúdo", "% de acerto em cada conteúdo de geometria molecular", "alta")}
          ${cartaoGrafico("gEvol", "Evolução semanal", "% de acerto de todas as atividades de cada semana")}
          ${cartaoGrafico("gDia", "Atividades por dia", "Volume de participação (até os últimos 60 dias com atividade)")}
          ${cartaoGrafico("gFaixas", "Distribuição do aproveitamento", "Quantas atividades ficaram em cada faixa de % de acerto")}
          ${cartaoGrafico("gTempo", "Tempo por item × aproveitamento", "Cada ponto é uma atividade: tempo médio por item e % de acerto")}
          ${cartaoGrafico("gQuestoes", "Acertos e erros nas questões mais difíceis", "As até 12 questões com menor % de acerto · passe o dedo ou o mouse para ver o enunciado", "larga")}
        </div>
        <section class="painel"><h3>⚠️ Principais dificuldades</h3>
          ${r.dificuldades.length ? `<ul class="lst dif">${r.dificuldades.map(q => `<li><b>${q.pct}%</b> de acerto em ${q.n} respostas · <small>${esc(TOPICOS[q.topico] || q.topico)}</small><br>${esc(q.enun || q.q)}</li>`).join("")}</ul>
            <p class="dica">Sugestão: retome esses pontos no Laboratório 3D (pares isolados e poliedros) e na Biblioteca (comparação) antes de um novo quiz.</p>`
            : `<p class="dica">Nenhuma questão abaixo de 60% (com 3 ou mais respostas) no período.</p>`}</section>
        <section class="painel"><h3>Desempenho por questão</h3>
          ${r.questoes.length ? `<div class="tab-rol"><table class="tab"><thead><tr><th>Questão</th><th>Conteúdo</th><th>Respostas</th><th>Acertos</th></tr></thead><tbody>
          ${r.questoes.map(q => `<tr><td>${esc(q.enun || q.q)}</td><td>${esc(TOPICOS[q.topico] || q.topico)}</td><td>${q.n}</td><td class="${q.pct < 50 ? "ruim" : q.pct >= 70 ? "bom" : ""}">${q.pct}%</td></tr>`).join("")}</tbody></table></div>` : `<p class="dica">Sem respostas no período.</p>`}</section>
        <section class="painel"><h3>Histórico recente</h3>
          ${r.historico.length ? `<div class="tab-rol"><table class="tab"><thead><tr><th>Quando</th><th>Estudante</th><th>Tipo</th><th>Acertos</th><th>Tempo</th></tr></thead><tbody>
          ${r.historico.map(h => `<tr><td>${esc(h.quando.slice(5).replace("-", "/"))}</td><td>${esc(h.aluno)}</td><td>${esc(TIPO_T[h.tipo] || h.tipo)}</td><td>${h.acertos}/${h.total}</td><td>${Math.round(h.tempo_s / 60)} min</td></tr>`).join("")}</tbody></table></div>` : `<p class="dica">Sem atividades no período.</p>`}</section>`;
        await desenharGraficos(r);
      } catch (e) { $("#pfDados").innerHTML = `<p class="dica">${esc(e.message)}</p>`; }
    };
    $("#pfTurma").onchange = atualizar; $("#pfDias").onchange = atualizar;
    $("#pfPdf").onclick = () => {
      document.body.classList.add("imprimindo"); conj.tema("claro"); // sem animação: o PDF sai com os gráficos completos
      window.print();
      setTimeout(() => { document.body.classList.remove("imprimindo"); conj.tema("tela"); }, 500);
    };
    $("#pfPngs").onclick = e => conj.salvarTodos(e.currentTarget);
    atualizar();
  }

  /* ---------- gráficos da visão geral ---------- */
  async function desenharGraficos(r){
    try { await carregarChart(); }
    catch (e) { $$(".graf-area", el).forEach(a => a.innerHTML = `<p class="graf-vazio">${esc(e.message)}</p>`); return; }
    const des = conj.desenhar;
    const ntot = arr => arr.reduce((a, x) => a + x.n, 0);
    const pctTxt = (n, tot) => tot ? Math.round(100 * n / tot) + "%" : "—";

    // tipo (rosca: quantidade · área polar: aproveitamento) — mesma cor por tipo nos dois
    const Tp = ORDEM_TIPO.map(k => r.por_tipo.find(x => x.tipo === k)).filter(Boolean), totTp = ntot(Tp);
    des("gTipoN", T => ({ type: "doughnut",
      data: { labels: Tp.map(x => TIPO_T[x.tipo]), datasets: [{ data: Tp.map(x => x.n), backgroundColor: Tp.map(x => T.serie[SLOT_TIPO[x.tipo]]), borderColor: T.fundo, borderWidth: 2 }] },
      options: { cutout: "58%", plugins: { legend: { position: "bottom", labels: { color: T.txt } }, tooltip: { callbacks: { label: c => ` ${c.label}: ${c.raw} atividades (${pctTxt(c.raw, totTp)})` } } } } }), !Tp.length);
    const TpA = Tp.filter(x => x.pct !== null);
    des("gTipoAc", T => ({ type: "polarArea",
      data: { labels: TpA.map(x => TIPO_T[x.tipo]), datasets: [{ data: TpA.map(x => x.pct), backgroundColor: TpA.map(x => T.serie[SLOT_TIPO[x.tipo]] + "cc"), borderColor: T.fundo, borderWidth: 2 }] },
      options: { plugins: { legend: { position: "bottom", labels: { color: T.txt } }, tooltip: { callbacks: { label: c => ` ${c.label}: ${c.raw}% de acerto · ${TpA[c.dataIndex].acertos}/${TpA[c.dataIndex].total} itens` } } },
        scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, callback: v => v + "%", backdropColor: "transparent", color: T.txt2 }, grid: { color: T.linha }, angleLines: { color: T.linha } } } } }), !TpA.length);

    // nível de ensino (pizza)
    const Nv = ["medio", "superior"].map(k => r.por_nivel.find(x => x.nivel === k)).filter(Boolean), totNv = ntot(Nv);
    des("gNivel", T => ({ type: "pie",
      data: { labels: Nv.map(x => NOME_NIVEL[x.nivel]), datasets: [{ data: Nv.map(x => x.n), backgroundColor: Nv.map(x => T.serie[SLOT_NIVEL[x.nivel]]), borderColor: T.fundo, borderWidth: 2 }] },
      options: { plugins: { legend: { position: "bottom", labels: { color: T.txt } }, tooltip: { callbacks: { label: c => { const x = Nv[c.dataIndex]; return [` ${c.label}: ${c.raw} atividades (${pctTxt(c.raw, totNv)})`, ` Aproveitamento: ${x.pct === null ? "—" : x.pct + "%"}`]; } } } } } }), !Nv.length);

    // conteúdo (radar), na ordem fixa dos conteúdos
    const Ct = Object.keys(TOPICOS).map(k => r.topicos.find(x => x.topico === k)).filter(Boolean);
    des("gConteudo", T => ({ type: "radar",
      data: { labels: Ct.map(x => linhas(TOPICOS[x.topico], 14)), datasets: [{ label: "% de acerto", data: Ct.map(x => x.pct), borderColor: T.serie[5], backgroundColor: T.serie[5] + "33", pointBackgroundColor: T.serie[5], pointBorderColor: T.fundo, pointBorderWidth: 2 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { title: c => TOPICOS[Ct[c[0].dataIndex].topico], label: c => ` ${c.raw}% de acerto · ${Ct[c.dataIndex].acertos}/${Ct[c.dataIndex].n} respostas` } } },
        scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, callback: v => v + "%", backdropColor: "transparent", color: T.txt2 }, grid: { color: T.linha }, angleLines: { color: T.linha },
          pointLabels: { font: { size: 11, weight: 800 }, color: T.txt } } } } }), Ct.length < 3);

    // evolução semanal (linha com área)
    const Ev = r.evolucao;
    des("gEvol", T => ({ type: "line",
      data: { labels: Ev.map(e => "sem. " + String(e.semana).slice(4)), datasets: [{ label: "% de acerto", data: Ev.map(e => e.pct), borderColor: T.serie[2], backgroundColor: T.serie[2] + "33", fill: true, tension: .25, pointBackgroundColor: T.serie[2], pointBorderColor: T.fundo, pointBorderWidth: 2 }] },
      options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.raw}% de acerto · ${Ev[c.dataIndex].n} atividades` } } },
        scales: { y: pctEixo(T), x: { grid: { display: false }, ticks: { color: T.txt2 } } } } }), !Ev.length);

    // por dia (barras)
    const Dd = r.por_dia;
    des("gDia", T => ({ type: "bar",
      data: { labels: Dd.map(d => d.dia.split("-").reverse().slice(0, 2).join("/")), datasets: [{ label: "Atividades", data: Dd.map(d => d.n), backgroundColor: T.serie[3], maxBarThickness: 30 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => { const d = Dd[c.dataIndex]; return [` ${c.raw} atividades`, ` ${d.pct === null ? "—" : d.pct + "%"} de acerto`]; } } } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0, color: T.txt2 }, grid: { color: T.linha } }, x: { grid: { display: false }, ticks: { color: T.txt2 } } } } }), !Dd.length);

    // histograma das faixas de aproveitamento
    const Fx = r.faixas;
    des("gFaixas", T => ({ type: "bar",
      data: { labels: Fx.map((_, i) => `${i * 10}–${i === 9 ? 100 : i * 10 + 9}%`), datasets: [{ label: "Atividades", data: Fx, backgroundColor: T.serie[6], barPercentage: 1, categoryPercentage: .94 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.raw} atividades` } } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0, color: T.txt2 }, grid: { color: T.linha } }, x: { grid: { display: false }, ticks: { color: T.txt2 } } } } }), !Fx.some(Boolean));

    // tempo × aproveitamento (dispersão; um conjunto por nível, para a legenda)
    const Ds = r.dispersao;
    des("gTempo", T => ({ type: "scatter",
      data: { datasets: ["medio", "superior"].map(nv => ({ label: NOME_NIVEL[nv], data: Ds.filter(p => p.nivel === nv).map(p => ({ x: p.s, y: p.pct, p })),
        backgroundColor: T.serie[SLOT_NIVEL[nv]], borderColor: T.fundo, borderWidth: 2, pointRadius: 6, pointHoverRadius: 8 })).filter(d => d.data.length) },
      options: { plugins: { legend: { position: "bottom", labels: { color: T.txt } }, tooltip: { callbacks: { label: c => [` ${TIPO_T[c.raw.p.tipo] || c.raw.p.tipo}`, ` ${c.raw.y}% de acerto · ${String(c.raw.x).replace(".", ",")} s por item`] } } },
        scales: { x: { beginAtZero: true, title: { display: true, text: "Tempo médio por item (s)", color: T.txt2 }, ticks: { color: T.txt2 }, grid: { color: T.linha } },
          y: { ...pctEixo(T), title: { display: true, text: "% de acerto", color: T.txt2 } } } } }), !Ds.length);

    // questões mais difíceis (barras horizontais empilhadas: acertos × erros)
    const Q = r.questoes.slice(0, 12);
    const area = $("#gQuestoes")?.parentElement;
    if (area) area.style.height = Math.max(220, 46 + Q.length * 34) + "px";
    des("gQuestoes", T => ({ type: "bar",
      data: { labels: Q.map(q => corta(q.enun || q.q, 34)), datasets: [
        { label: "Acertos", data: Q.map(q => q.acertos), backgroundColor: T.serie[0], borderColor: T.fundo, borderWidth: { right: 2 }, maxBarThickness: 22 },
        { label: "Erros", data: Q.map(q => q.n - q.acertos), backgroundColor: T.serie[1], borderColor: T.fundo, borderWidth: { right: 2 }, maxBarThickness: 22 }] },
      options: { indexAxis: "y", plugins: { legend: { position: "top", align: "end", labels: { color: T.txt } },
        tooltip: { mode: "index", intersect: false, callbacks: { title: c => linhas(Q[c[0].dataIndex].enun || Q[c[0].dataIndex].q, 48), afterBody: c => ` ${Q[c[0].dataIndex].pct}% de acerto · ${TOPICOS[Q[c[0].dataIndex].topico] || ""}` } } },
        scales: { x: { stacked: true, beginAtZero: true, ticks: { precision: 0, color: T.txt2 }, grid: { color: T.linha } }, y: { stacked: true, grid: { display: false }, ticks: { color: T.txt } } } } }), !Q.length);

    conj.botoes(el);
  }

  /* ---------- turmas ---------- */
  async function abaTurmas(){
    await carregarTurmas();
    corpo.innerHTML = `<div class="grade2">
      <form class="painel" id="tmNova"><h2>Nova turma</h2>
        <label class="campo">Nome<input name="nome" maxlength="80" required placeholder="Ex.: 2º ano B – 2026"></label>
        <label class="sel">Nível<select name="nivel"><option value="medio">Ensino Médio</option><option value="superior">Ensino Superior</option></select></label>
        <label class="tg"><input type="checkbox" name="troca"> Permitir que os estudantes troquem de nível (Médio ↔ Superior)</label>
        <button class="btn pri" type="submit">Criar turma</button></form>
      <section class="painel"><h2>Minhas turmas</h2>
        <ul class="lst turmas">${turmas.map(t => `<li data-id="${t.id}"><div><b>${esc(t.nome)}</b> <span class="cod">${esc(t.codigo)}</span>
          <small>${esc(NIVEIS[t.nivel])} · ${t.alunos} estudante(s)</small></div>
          <label class="tg inline"><input type="checkbox" class="tmTroca" ${t.troca_nivel ? "checked" : ""}> troca de nível</label>
          <button type="button" class="btn peq tmAlunos">Estudantes</button> <button type="button" class="btn peq perigo tmExc">Excluir</button></li>`).join("") || "<li class='dica'>Crie a primeira turma e passe o código aos estudantes (Meu espaço → Minhas turmas).</li>"}</ul>
      </section></div><section class="painel" id="tmDet" hidden></section>`;
    $("#tmNova").onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try { const r = await api("turma_criar", { nome: f.nome.value, nivel: f.nivel.value, troca_nivel: f.troca.checked }); toast(`Turma criada. Código: <b>${esc(r.codigo)}</b>`, "ok", 8000); abaTurmas(); } catch (x) { msgErro(x); }
    };
    $$(".turmas li[data-id]", corpo).forEach(li => {
      const t = turmas.find(x => x.id == li.dataset.id);
      li.querySelector(".tmTroca").onchange = async e => { try { await api("turma_editar", { id: t.id, nome: t.nome, nivel: t.nivel, troca_nivel: e.target.checked }); toast("Turma atualizada.", "ok", 1800); } catch (x) { msgErro(x); } };
      li.querySelector(".tmExc").onclick = async () => { if (await confirmar("Excluir turma", `Excluir <b>${esc(t.nome)}</b>? Os estudantes saem da turma (o histórico deles continua).`, "Excluir")) { try { await api("turma_excluir", { id: t.id }); abaTurmas(); } catch (x) { msgErro(x); } } };
      li.querySelector(".tmAlunos").onclick = () => alunos(t);
    });
  }
  async function alunos(t){
    const box = $("#tmDet"); box.hidden = false; box.innerHTML = `<div class="carregando"><span class="spin"></span></div>`;
    try {
      const r = await api("turma_alunos", null, "geomol.php", "&id=" + t.id);
      box.innerHTML = `<h2>${esc(t.nome)} · código <span class="cod">${esc(t.codigo)}</span></h2>
        ${r.alunos.length ? `<div class="tab-rol"><table class="tab"><thead><tr><th>Estudante</th><th>Nível</th><th>XP</th><th>Atividades</th><th>Aproveitamento</th><th>Última</th><th>Ajustes de acessibilidade</th><th></th></tr></thead><tbody>
        ${r.alunos.map(a => `<tr><td>${esc(a.nome)}</td><td>${esc(NIVEIS[a.nivel] || "—")}</td><td>${a.xp}</td><td>${a.tentativas}</td><td>${a.pct === null ? "—" : a.pct + "%"}</td><td>${esc(a.ultima ? a.ultima.split("-").reverse().join("/") : "—")}</td>
          <td><small>${a.ajustes.map(x => AJ[x] || x).join(", ") || "—"}</small></td><td><button type="button" class="btn peq" data-rem="${a.id}">Remover</button></td></tr>`).join("")}</tbody></table></div>
          <p class="dica">Você vê apenas os ajustes ligados (ex.: mais tempo), para adaptar a aula. Informações sobre deficiência não são mostradas.</p>` : `<p class="dica">Ninguém entrou ainda. Código da turma: <b>${esc(t.codigo)}</b>.</p>`}`;
      $$("[data-rem]", box).forEach(b => b.onclick = async () => { if (await confirmar("Remover estudante", "Remover da turma?", "Remover")) { try { await api("turma_remover_aluno", { id: t.id, usuario_id: +b.dataset.rem }); alunos(t); } catch (x) { msgErro(x); } } });
      box.scrollIntoView({ behavior: "smooth" });
    } catch (e) { box.innerHTML = `<p class="dica">${esc(e.message)}</p>`; }
  }

  /* ---------- atividades ---------- */
  async function abaAtividades(){
    let lista = [];
    try { lista = (await api("atividades")).atividades; } catch (e) { msgErro(e); }
    corpo.innerHTML = `<section class="painel"><h2>Atividades</h2>
      <p><button type="button" class="btn pri" id="atNovaQ">➕ Novo quiz</button> <button type="button" class="btn pri" id="atNovaD">➕ Novos desafios de construção</button></p>
      <ul class="lst">${lista.map(a => `<li><b>${esc(a.titulo)}</b> <small>${a.tipo === "quiz" ? "quiz" : "desafios"} · ${a.itens} itens · ${esc(NIVEIS[a.nivel])} · ${esc(turmas.find(t => t.id === a.turma_id)?.nome || "sem turma")}</small>
        <button type="button" class="btn peq" data-ed="${a.id}">Editar</button> <button type="button" class="btn peq perigo" data-ex="${a.id}">Excluir</button></li>`).join("") || "<li class='dica'>Nenhuma atividade criada.</li>"}</ul></section>
      <section class="painel" id="atEd" hidden></section>`;
    $("#atNovaQ").onclick = () => editor({ tipo: "quiz", titulo: "", nivel: S.nivel, turma_id: null, dados: { questoes: [], proprias: [] } });
    $("#atNovaD").onclick = () => editor({ tipo: "desafio", titulo: "", nivel: S.nivel, turma_id: null, dados: { desafios: DESAFIOS_PADRAO.slice(0, 4).map(({ geometria, E, enunciado, dica }) => ({ geometria, E, enunciado, dica })) } });
    $$("[data-ed]", corpo).forEach(b => b.onclick = () => editor(lista.find(a => a.id == b.dataset.ed)));
    $$("[data-ex]", corpo).forEach(b => b.onclick = async () => { if (await confirmar("Excluir atividade", "As tentativas já feitas continuam no histórico.", "Excluir")) { try { await api("atividade_excluir", { id: +b.dataset.ex }); abaAtividades(); } catch (x) { msgErro(x); } } });
  }

  function editor(a){
    const box = $("#atEd"); box.hidden = false;
    const banco = [...D.questoes, ...gerarQuestoes(D, "superior")];
    const sel = new Set(a.dados.questoes || []);
    let proprias = (a.dados.proprias || []).map(q => ({ ...q })), desafios = (a.dados.desafios || []).map(d => ({ ...d }));
    box.innerHTML = `<h2>${a.id ? "Editar" : "Nova"} atividade: ${a.tipo === "quiz" ? "quiz" : "desafios de construção"}</h2>
      <form id="atForm" class="form-grade">
        <label class="campo">Título<input name="titulo" maxlength="120" required value="${esc(a.titulo)}"></label>
        <label class="sel">Nível<select name="nivel"><option value="medio" ${a.nivel === "medio" ? "selected" : ""}>Ensino Médio</option><option value="superior" ${a.nivel === "superior" ? "selected" : ""}>Ensino Superior</option></select></label>
        <label class="sel">Turma<select name="turma"><option value="">— (rascunho)</option>${turmas.map(t => `<option value="${t.id}" ${t.id === a.turma_id ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></label>
        <div id="atItens"></div>
        <p><button class="btn pri" type="submit">Salvar</button> <button class="btn" type="button" id="atCanc">Cancelar</button></p>
      </form>`;
    const itens = $("#atItens");
    const desenharQuiz = () => {
      const top = $("#atTop")?.value || "", org = $("#atOrg")?.value || "banco", busca = ($("#atBusca")?.value || "").toLowerCase();
      const filtrados = banco.filter(q => (!top || q.topico === top) && (org === "todas" || (org === "banco" ? !q.id.startsWith("g:") : q.id.startsWith("g:"))) && (!busca || q.enunciado.toLowerCase().includes(busca)));
      itens.innerHTML = `<fieldset><legend>Questões do banco (${sel.size} escolhidas)</legend>
        <div class="linha-campos"><label class="sel">Conteúdo<select id="atTop"><option value="">todos</option>${Object.entries(D.topicos).map(([k, t]) => `<option value="${k}" ${k === top ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
        <label class="sel">Origem<select id="atOrg"><option value="banco" ${org === "banco" ? "selected" : ""}>banco comentado</option><option value="geradas" ${org === "geradas" ? "selected" : ""}>geradas das moléculas</option><option value="todas" ${org === "todas" ? "selected" : ""}>todas</option></select></label>
        <label class="campo">Buscar<input id="atBusca" value="${esc(busca)}"></label></div>
        <ul class="lst banco">${filtrados.slice(0, 150).map(q => `<li><label class="tg"><input type="checkbox" value="${esc(q.id)}" ${sel.has(q.id) ? "checked" : ""}> ${esc(q.enunciado)} <small>${esc(TOPICOS[q.topico] || q.topico)} · dif. ${q.dificuldade || 2}${q.nivel ? " · " + q.nivel.map(n => n === "medio" ? "EM" : "ES").join("/") : ""}</small></label></li>`).join("")}</ul></fieldset>
        <fieldset><legend>Questões próprias (${proprias.length})</legend>
          ${proprias.map((q, i) => `<div class="propria" data-i="${i}">
            <label class="campo">Enunciado<textarea class="pEn" rows="2">${esc(q.enunciado)}</textarea></label>
            ${[0, 1, 2, 3, 4].map(k => `<label class="alt-ed"><input type="radio" name="pc${i}" value="${k}" ${q.correta === k ? "checked" : ""} aria-label="Alternativa ${"ABCDE"[k]} é a correta"> ${"ABCDE"[k]}) <input class="pOp" data-k="${k}" value="${esc((q.opcoes || [])[k] || "")}" placeholder="${k < 2 ? "obrigatória" : "opcional"}"></label>`).join("")}
            <label class="sel">Conteúdo<select class="pTop">${Object.entries(D.topicos).map(([k, t]) => `<option value="${k}" ${q.topico === k ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
            <label class="campo">Explicação da resposta<textarea class="pEx" rows="2">${esc(q.explicacao || "")}</textarea></label>
            <button type="button" class="btn peq perigo pRem">Remover questão</button></div>`).join("")}
          <button type="button" class="btn" id="atAddP">➕ Escrever questão</button></fieldset>`;
      $$(".banco input", itens).forEach(c => c.onchange = () => { c.checked ? sel.add(c.value) : sel.delete(c.value); itens.querySelector("legend").textContent = `Questões do banco (${sel.size} escolhidas)`; });
      ["atTop", "atOrg"].forEach(id => $("#" + id).onchange = () => { lerProprias(); desenharQuiz(); });
      $("#atBusca").onchange = () => { lerProprias(); desenharQuiz(); };
      $("#atAddP").onclick = () => { lerProprias(); proprias.push({ enunciado: "", opcoes: ["", "", "", ""], correta: 0, topico: "conceitos", explicacao: "" }); desenharQuiz(); };
      $$(".pRem", itens).forEach(b => b.onclick = () => { lerProprias(); proprias.splice(+b.closest(".propria").dataset.i, 1); desenharQuiz(); });
    };
    const lerProprias = () => {
      $$(".propria", itens).forEach(d => {
        const i = +d.dataset.i, ops = $$(".pOp", d).map(x => x.value.trim());
        const marcada = d.querySelector(`input[name=pc${i}]:checked`);
        proprias[i] = { enunciado: $(".pEn", d).value.trim(), opcoes: ops, correta: marcada ? +marcada.value : 0, topico: $(".pTop", d).value, explicacao: $(".pEx", d).value.trim() };
      });
    };
    const desenharDesafios = () => {
      itens.innerHTML = `<fieldset><legend>Desafios (${desafios.length})</legend>
        ${desafios.map((d, i) => `<div class="propria" data-i="${i}">
          <label class="sel">Forma-alvo<select class="dG">${FORMAS_ALVO.map(f => `<option value="${f}" ${d.geometria === f ? "selected" : ""}>${esc(NOMES_FORMA[f])}</option>`).join("")}</select></label>
          <label class="sel">Pares isolados no central<select class="dE"><option value="">qualquer</option>${[0, 1, 2, 3, 4].map(k => `<option ${d.E === k ? "selected" : ""}>${k}</option>`).join("")}</select></label>
          <label class="campo">Enunciado<input class="dEn" value="${esc(d.enunciado || "")}" maxlength="300"></label>
          <label class="campo">Dica<input class="dDi" value="${esc(d.dica || "")}" maxlength="300"></label>
          <button type="button" class="btn peq perigo dRem">Remover</button></div>`).join("")}
        <p><button type="button" class="btn" id="atAddD">➕ Desafio</button> <label class="sel">ou modelo pronto <select id="atModelo"><option value="">—</option>${DESAFIOS_PADRAO.map((d, i) => `<option value="${i}">${esc(d.enunciado)}</option>`).join("")}</select></label></p></fieldset>`;
      $("#atAddD").onclick = () => { lerDesafios(); desafios.push({ geometria: "tetraedrica", E: null, enunciado: "", dica: "" }); desenharDesafios(); };
      $("#atModelo").onchange = e => { if (e.target.value === "") return; lerDesafios(); const { geometria, E, enunciado, dica } = DESAFIOS_PADRAO[+e.target.value]; desafios.push({ geometria, E, enunciado, dica }); desenharDesafios(); };
      $$(".dRem", itens).forEach(b => b.onclick = () => { lerDesafios(); desafios.splice(+b.closest(".propria").dataset.i, 1); desenharDesafios(); });
    };
    const lerDesafios = () => {
      $$(".propria", itens).forEach(d => { const i = +d.dataset.i; desafios[i] = { geometria: $(".dG", d).value, E: $(".dE", d).value === "" ? null : +$(".dE", d).value, enunciado: $(".dEn", d).value.trim(), dica: $(".dDi", d).value.trim() }; });
    };
    if (a.tipo === "quiz") desenharQuiz(); else desenharDesafios();
    $("#atCanc").onclick = () => { box.hidden = true; };
    $("#atForm").onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      let dados;
      if (a.tipo === "quiz") { lerProprias(); dados = { questoes: [...sel], proprias: proprias.map(q => ({ ...q, opcoes: q.opcoes.filter(Boolean) })) }; }
      else { lerDesafios(); dados = { desafios: desafios.map(d => ({ ...d, enunciado: d.enunciado || `Monte uma molécula ${NOMES_FORMA[d.geometria].toLowerCase()}${d.E !== null ? ` com ${d.E} par(es) isolado(s) no central` : ""}.` })) }; }
      try { await api("atividade_salvar", { id: a.id || 0, tipo: a.tipo, titulo: f.titulo.value, nivel: f.nivel.value, turma_id: f.turma.value || null, dados }); toast("Atividade salva.", "ok"); abaAtividades(); }
      catch (x) { msgErro(x); }
    };
    box.scrollIntoView({ behavior: "smooth" });
  }

  /* ---------- salas ---------- */
  async function abaSalas(){
    corpo.innerHTML = `<section class="painel"><h2>Salas ao vivo</h2><p><a class="btn pri" href="#/salas">➕ Criar sala</a></p><div id="sl"><div class="carregando"><span class="spin"></span></div></div></section>`;
    try {
      const r = await api("minhas", null, "geomol-sala.php");
      $("#sl").innerHTML = r.salas.length ? `<div class="tab-rol"><table class="tab"><thead><tr><th>Código</th><th>Nome</th><th>Tipo</th><th>Modo</th><th>Participantes</th><th>Situação</th><th>Criada</th></tr></thead><tbody>
        ${r.salas.map(s => `<tr><td><a href="#/sala/${s.codigo}"><b>${esc(s.codigo)}</b></a></td><td>${esc(s.nome)}</td><td>${s.modulo === "construtor" ? "construção" : "quiz"}</td><td>${esc(s.modo)}</td><td>${s.participantes}</td>
          <td>${esc({ lobby: "aguardando", pergunta: "em andamento", revelada: "em andamento", fim: "encerrada" }[s.estado] || s.estado)}</td><td>${esc(s.criada_em.slice(0, 10).split("-").reverse().join("/"))}</td></tr>`).join("")}</tbody></table></div>`
        : `<p class="dica">Nenhuma sala criada.</p>`;
    } catch (e) { $("#sl").innerHTML = `<p class="dica">${esc(e.message)}</p>`; }
  }

  /* ---------- administração ---------- */
  async function abaAdmin(){
    corpo.innerHTML = `<section class="painel"><h2>Pedidos de perfil de professor</h2><div id="adm"><div class="carregando"><span class="spin"></span></div></div></section>`;
    try {
      const r = await api("admin_professores");
      $("#adm").innerHTML = r.pedidos.length ? `<div class="tab-rol"><table class="tab"><thead><tr><th>Nome</th><th>E-mail</th><th>Instituição / disciplina</th><th>Mensagem</th><th>Situação</th><th></th></tr></thead><tbody>
        ${r.pedidos.map(p => `<tr><td>${esc(p.nome)}</td><td>${esc(p.email)}</td><td>${esc(p.instituicao)}<br><small>${esc(p.disciplina)}</small></td><td><small>${esc(p.mensagem)}</small></td><td>${esc(p.status)}</td>
          <td>${p.status !== "aprovado" ? `<button type="button" class="btn peq pri" data-d="aprovado" data-u="${p.usuario_id}">Aprovar</button>` : ""} ${p.status !== "recusado" ? `<button type="button" class="btn peq perigo" data-d="recusado" data-u="${p.usuario_id}">${p.status === "aprovado" ? "Revogar" : "Recusar"}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`
        : `<p class="dica">Nenhum pedido.</p>`;
      $$("[data-d]", corpo).forEach(b => b.onclick = async () => { try { await api("admin_professor_decidir", { usuario_id: +b.dataset.u, status: b.dataset.d }); abaAdmin(); } catch (x) { msgErro(x); } });
    } catch (e) { $("#adm").innerHTML = `<p class="dica">${esc(e.message)}</p>`; }
  }

  abrir(["geral", "turmas", "atividades", "salas", "admin"].includes(aba) && (aba !== "admin" || admin) ? aba : "geral");
  return { desmontar(){ conj.destruir(); } };
}
