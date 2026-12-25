/* =========================================================
   NÚCLEO LAB · meu painel: XP, nível, trilhas, desafios e medalhas, desempenho por tema, turmas e pedido de professor.
   ========================================================= */
import { $, $$, esc, api, num, dataTxt, barras, msgErro, toast, confirmar, dialogo } from "./util.js?v=20261220b";
import { TRILHAS } from "./conteudo.js?v=20261225d";

export async function montar(el, ctx){
  el.innerHTML = `<section class="painel"><p class="muted">Carregando seu painel…</p></section>`;
  await ctx.pronto();
  await ctx.recarregar();
  let h = { respostas: [], tentativas: [] };
  try { h = await api("historico"); } catch (e) { msgErro(e); }
  const S = ctx.S;
  const n = S.nivel, xp = S.perfil.xp;
  const pctNivel = n.prox ? Math.round(100 * (xp - n.min) / (n.prox - n.min)) : 100;

  // desempenho por trilha e por assunto (só questões objetivas, corrigidas na hora)
  const obj = h.respostas.filter(r => r.correta !== null);
  const porTrilha = TRILHAS.map(t => { const rs = obj.filter(r => r.trilha === t.n); return { rotulo: `${t.n}. ${t.titulo}`, valor: rs.length ? Math.round(100 * rs.filter(r => r.correta).length / rs.length) : null, extra: rs.length ? `(${rs.length})` : "" }; });
  const assuntos = {};
  obj.forEach(r => { const a = r.assunto || "Outros"; (assuntos[a] ||= { n: 0, ok: 0 }); assuntos[a].n++; if (r.correta) assuntos[a].ok++; });
  const fracos = Object.entries(assuntos).map(([a, v]) => ({ rotulo: a, valor: Math.round(100 * v.ok / v.n), n: v.n })).filter(x => x.valor < 60).sort((a, b) => a.valor - b.valor).slice(0, 6);

  el.innerHTML = `
  <section class="painel">
    <span class="selo">📈 Meu painel</span>
    <h1>Olá, ${esc(String(S.perfil.nome || "").split(" ")[0])}!</h1>
    <div class="kpis">
      <div class="kpi cian"><span>XP total</span><b>${num(xp)}</b></div>
      <div class="kpi lar"><span>Nível ${n.n}</span><b>${esc(n.nome)}</b><small>${n.prox ? `faltam ${num(n.prox - xp)} XP para ${esc(n.prox_nome)}` : "nível máximo!"}</small></div>
      <div class="kpi"><span>Trilhas concluídas</span><b>${S.trilhas.length} de 8</b></div>
      <div class="kpi ok"><span>Acertos nas questões</span><b>${S.respostas.total ? Math.round(100 * S.respostas.certas / S.respostas.total) + "%" : "—"}</b><small>${num(S.respostas.total)} respostas</small></div>
    </div>
    <div class="ctrl"><span class="rot"><span>Progresso no nível</span><span class="val">${pctNivel}%</span></span>
      <div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctNivel}" aria-label="Progresso até o próximo nível"><i style="width:${pctNivel}%"></i></div></div>
    <details><summary>Ver todos os níveis</summary><ol class="lista">${S.niveis.map((x, i) => `<li ${i + 1 === n.n ? 'style="font-weight:900;color:var(--laranja)"' : ""}>${esc(x.nome)}: a partir de ${num(x.min)} XP</li>`).join("")}</ol></details>
  </section>

  <section class="painel">
    <h2>🧭 Trilhas de aprendizagem</h2>
    <ul class="lista" style="list-style:none;padding:0">${TRILHAS.map(t => { const f = S.trilhas.find(x => x.trilha === t.n); return `<li class="q-linha"><span>${t.ic}</span><p><a href="#/trilhas/${t.n}"><b>${t.n}. ${esc(t.titulo)}</b></a><br><small class="fraco">${f ? `concluída em ${dataTxt(f.em)} · +${f.xp} XP` : `${t.xp} XP ao concluir`}</small></p><span class="selo ${f ? "ok" : "cinza"}">${f ? "✓ concluída" : "a fazer"}</span></li>`; }).join("")}</ul>
  </section>

  <section class="painel">
    <h2>🏅 Desafios e medalhas</h2>
    <div class="grade duas">${S.desafios.map(d => `<div class="cartao medalha ${d.ganha_em ? "ganha" : ""}"><span class="ic" aria-hidden="true">${d.ic}</span><div>
      <h3 style="margin:0">${esc(d.nome)}</h3><p class="dica" style="margin:.2em 0">${esc(d.desc)}</p>
      <p style="margin:.2em 0"><b>${esc(d.medalha)}</b> · +${d.xp} XP</p>
      ${d.ganha_em ? `<span class="selo ok">conquistada em ${dataTxt(d.ganha_em)}</span>` : `<div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${d.progresso}" aria-label="Progresso do desafio ${esc(d.nome)}"><i style="width:${d.progresso}%"></i></div><small class="fraco">${d.progresso}%</small>`}
    </div></div>`).join("")}</div>
  </section>

  <section class="painel">
    <h2>🎯 Meu desempenho</h2>
    <div class="grade duas">
      <div><h3>Acertos por trilha</h3>${barras(porTrilha.filter(x => x.valor !== null), { vazio: "Responda questões em “Praticar” para ver seu desempenho." })}</div>
      <div><h3>Temas para revisar</h3>${fracos.length ? `<ul class="lista">${fracos.map(f => `<li><b>${esc(f.rotulo)}</b>: ${f.valor}% de acerto em ${f.n} resposta(s)</li>`).join("")}</ul><p><a class="btn peq" href="#/praticar">Praticar de novo</a></p>` : `<p class="vazio">Nenhum tema abaixo de 60% de acerto. 👏</p>`}</div>
    </div>
    <h3>Avaliações enviadas</h3>
    ${h.tentativas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Avaliação</th><th scope="col">Nota</th><th scope="col">Enviada em</th><th scope="col"></th></tr></thead><tbody>
      ${h.tentativas.map(t => `<tr><td>${esc(t.titulo)}</td><td>${num(t.nota, 2)} / ${num(t.maximo, 2)}${t.pendentes ? ` <small class="fraco">(${t.pendentes} pendente)</small>` : ""}</td><td>${dataTxt(t.em)}</td><td><a href="#/resultado/${t.id}">Ver</a></td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma ainda. <a href="#/avaliacoes">Ver avaliações</a></p>`}
  </section>

  <section class="painel">
    <h2>👥 Minhas turmas</h2>
    <form id="fTurma" class="btns" autocomplete="off">
      <label class="campo" style="margin:0"><span>Código da turma (6 caracteres)</span><input id="tCod" maxlength="6" inputmode="text" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase;letter-spacing:.2em;max-width:180px" required></label>
      <button class="btn pri" type="submit">Entrar na turma</button>
    </form>
    ${S.turmas.length ? `<ul class="lista" style="list-style:none;padding:0">${S.turmas.map(t => `<li class="q-linha"><span>🏫</span><p><b>${esc(t.nome)}</b> · Prof. ${esc(t.professor)}<br><small class="fraco">${esc(t.descricao || "")}${t.descricao ? " · " : ""}desde ${dataTxt(t.entrou_em)}</small></p><button type="button" class="btn peq" data-sair="${t.id}" data-nome="${esc(t.nome)}">Sair</button></li>`).join("")}</ul>` : `<p class="vazio">Você ainda não está em nenhuma turma.</p>`}
  </section>

  <section class="painel" id="secProf">
    <h2>🧑‍🏫 Perfil de professor</h2>
    ${ctx.ehProfessor() ? `<p>Você tem o perfil de professor. <a class="btn lar" href="#/professor">Abrir o painel do professor</a></p>`
      : S.pedidoProfessor === "pendente" ? `<p><span class="selo lar">Pedido em análise</span> O administrador vai avaliar seu pedido.</p>`
      : `${S.pedidoProfessor === "recusado" ? `<p><span class="selo cinza">Pedido anterior recusado</span> Você pode enviar um novo pedido com mais informações.</p>` : ""}
        <p class="muted">Professores criam turmas, questões e avaliações e acompanham o desempenho dos estudantes. O pedido é analisado pelo administrador.</p>
        <p><button type="button" class="btn" id="btPedir">Pedir perfil de professor</button></p>`}
  </section>`;

  $("#fTurma", el).onsubmit = async e => {
    e.preventDefault();
    const codigo = $("#tCod", el).value.trim().toUpperCase();
    try { const r = await api("turma_entrar", { codigo }); toast(`✅ Você entrou na turma <b>${esc(r.turma.nome)}</b> (Prof. ${esc(r.turma.professor)}).`, "ok"); montar(el, ctx); }
    catch (er) { msgErro(er); }
  };
  $$("[data-sair]", el).forEach(b => b.onclick = async () => {
    if (!(await confirmar("Sair da turma?", `<p>Você vai sair de <b>${esc(b.dataset.nome)}</b>. Para voltar, precisará do código de novo.</p>`, "Sair"))) return;
    try { await api("turma_sair", { turma_id: +b.dataset.sair }); montar(el, ctx); } catch (er) { msgErro(er); }
  });
  const bp = $("#btPedir", el);
  if (bp) bp.onclick = async () => {
    const v = await dialogo({ titulo: "Pedir perfil de professor", html: `
      <label class="campo"><span>Escola ou instituição em que você leciona</span><input id="pInst" maxlength="160"></label>
      <label class="campo"><span>Mensagem (disciplina, turmas…), opcional</span><textarea id="pMsg" rows="3" maxlength="400"></textarea></label>`,
      botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: "Enviar pedido", valor: ov => ({ instituicao: $("#pInst", ov).value, mensagem: $("#pMsg", ov).value }) }] });
    if (!v) return;
    try { await api("professor_solicitar", v); toast("📨 Pedido enviado. Aguarde a análise do administrador.", "ok"); montar(el, ctx); } catch (er) { msgErro(er); }
  };
  return {};
}
