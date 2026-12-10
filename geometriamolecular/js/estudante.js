/* =========================================================
   Missão Geometria Molecular · Espaço do Estudante
   Perfil, nível, narrativa, missões, conquistas, turmas, atividades,
   histórico, ranking (opcional), dados pessoais (LGPD) e pedido de perfil de professor.
   ========================================================= */
import { $, $$, esc, api, msgErro, toast, NIVEIS, TOPICOS, barras, baixar, confirmar } from "./util.js";
import { nivelDe, MEDALHAS, CAPITULOS } from "./gamificacao.js";

const ESCOLARIDADE = ["Ensino Fundamental – anos iniciais", "Ensino Fundamental – anos finais", "Ensino Médio", "Ensino Médio Integrado (técnico)",
  "Curso Técnico Subsequente", "Ensino Superior (graduação)", "Pós-graduação", "Outro"];

export async function montar(el, ctx){
  const { S, G } = ctx;
  const desenhar = () => {
    const nv = nivelDe(G.xp), s = G.s, miss = G.missoesHoje(), cap = G.capituloAtual();
    const p = S.perfil || { nome: "", escolaridade: "" };
    el.innerHTML = `
    <div class="tit-linha"><h1>🎒 Meu espaço</h1><p class="sub">${esc(p.nome || "Estudante")} · ${esc(NIVEIS[S.nivel])} · ${esc({ admin: "Administrador(a)", professor: "Professor(a)", estudante: "Estudante" }[S.papel])}</p></div>
    <div class="grade3">
      <section class="painel">
        <h2>⭐ Nível ${nv.n}</h2><p class="nivel-nome"><b>${esc(nv.nome)}</b></p>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${nv.pct}" aria-label="Progresso de nível"><span style="width:${nv.pct}%"></span></div>
        <p class="dica">${G.xp.toLocaleString("pt-BR")} XP${nv.prox ? ` · faltam ${(nv.prox - G.xp).toLocaleString("pt-BR")}` : ""} · teto de 1.500 XP por dia</p>
        <dl class="cont mini">
          <div><dt>Moléculas exploradas</dt><dd>${s.exploradas.length}/${ctx.D.moleculas.length}</dd></div>
          <div><dt>Geometrias estudadas</dt><dd>${s.geometrias.length}/12</dd></div>
          <div><dt>Estruturas montadas</dt><dd>${s.construidas.length}</dd></div>
          <div><dt>Quizzes</dt><dd>${s.quizzes}</dd></div>
          <div><dt>Questões / acertos</dt><dd>${s.questoes} / ${s.acertos}</dd></div>
        </dl>
        <p><button type="button" class="btn" id="esNivel">🎓 Nível de ensino: ${esc(NIVEIS[S.nivel])}</button></p>
        <p class="dica">${S.troca && S.troca.pode ? "Você pode alternar entre Médio e Superior (" + esc(S.troca.motivo) + ")." : esc((S.troca && S.troca.motivo) || "")}</p>
      </section>
      <section class="painel">
        <h2>📖 A missão</h2>
        <ol class="capitulos">${CAPITULOS.map((c, i) => { const [f, t] = c.meta(s); const ok = f >= t; return `<li class="${ok ? "ok" : i === cap.indice ? "atual" : ""}">
          <span aria-hidden="true">${ok ? "✅" : i === cap.indice ? "▶" : "🔒"}</span><div><b>${esc(c.titulo)}</b>${i === cap.indice ? `<p class="dica">${esc(c.txt)} (${f}/${t})</p><a href="${c.ir}">Ir →</a>` : ""}</div></li>`; }).join("")}</ol>
      </section>
      <section class="painel">
        <h2>📅 Missões de hoje</h2>
        <ul class="missoes">${miss.map(m => `<li class="${m.ok ? "ok" : ""}"><span aria-hidden="true">${m.ok ? "✅" : "⬜"}</span> ${esc(m.txt)} <small>${m.feito}/${m.alvo}</small></li>`).join("")}</ul>
        <h2>🔥 Sequência</h2><p>${s.dias.length} dia(s) de estudo registrados.</p>
      </section>
    </div>

    <section class="painel"><h2>🏅 Conquistas <small>${Object.keys(s.medalhas).length}/${MEDALHAS.length}</small></h2>
      <ul class="medalhas">${MEDALHAS.map(m => { const d = s.medalhas[m.id]; return `<li class="${d ? "ganha" : "bloq"}" title="${esc(m.txt)}"><span class="m-ic" aria-hidden="true">${d ? m.ic : "🔒"}</span>
        <b>${esc(m.nome)}</b><small>${esc(m.txt)}${d ? ` · ${d.split("-").reverse().join("/")}` : ""}</small></li>`; }).join("")}</ul></section>

    <div class="grade2">
      <section class="painel"><h2>🏫 Minhas turmas</h2>
        <ul class="lst">${(S.turmas || []).map(t => `<li><b>${esc(t.nome)}</b> <small>prof. ${esc(t.professor)} · ${esc(NIVEIS[t.nivel])}${t.troca_nivel ? " · troca de nível liberada" : ""}</small>
          <button type="button" class="btn peq" data-sair="${t.id}">Sair</button></li>`).join("") || "<li class='dica'>Você ainda não está em nenhuma turma.</li>"}</ul>
        <form id="esTurma" class="linha-campos"><label class="campo">Código da turma<input id="esCod" maxlength="6" autocapitalize="characters" required></label><button class="btn pri" type="submit">Entrar</button></form>
        <h3 class="h3">Atividades da turma</h3>
        <ul class="lst">${(S.atividades || []).map(a => `<li><b>${esc(a.titulo)}</b> <small>${a.tipo === "quiz" ? "quiz" : "desafios de construção"} · ${a.itens} itens${a.feita ? " · ✓ feita" : ""}</small>
          <a class="btn peq" href="${a.tipo === "quiz" ? "#/arena" : "#/construtor/atividade/" + a.id}">${a.feita ? "Refazer" : "Fazer"}</a></li>`).join("") || "<li class='dica'>Nenhuma atividade atribuída.</li>"}</ul>
      </section>
      <section class="painel"><h2>📊 Meu desempenho</h2><div id="esHist"><p class="dica">Carregando…</p></div></section>
    </div>

    <div class="grade2">
      <section class="painel"><h2>🏆 Ranking</h2>
        <label class="tg"><input type="checkbox" id="esPub"> Quero aparecer no ranking (nome abreviado e XP)</label>
        <p class="dica">Desmarcado, ninguém vê seu nome; você continua vendo a sua posição.</p>
        ${(S.turmas || []).length ? `<label class="sel">Ver <select id="esRkTurma"><option value="">geral</option>${S.turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("")}</select></label>` : ""}
        <div id="esRk"><p class="dica">Carregando…</p></div>
      </section>
      <section class="painel"><h2>👤 Conta e privacidade</h2>
        <details><summary>Editar meus dados</summary><form id="esConta" class="form-grade">
          <label class="campo">Nome completo<input name="nome" maxlength="120" required></label>
          <label class="campo">Idade<input name="idade" type="number" min="5" max="120" required></label>
          <label class="sel">Escolaridade<select name="escolaridade">${ESCOLARIDADE.map(e => `<option>${esc(e)}</option>`).join("")}</select></label>
          <button class="btn pri" type="submit">Salvar</button></form></details>
        <details><summary>Trocar senha</summary><form id="esSenha" class="form-grade">
          <label class="campo">Senha atual<input name="atual" type="password" autocomplete="current-password" required></label>
          <label class="campo">Nova senha (mín. 6)<input name="nova" type="password" minlength="6" autocomplete="new-password" required></label>
          <label class="campo">Repita a nova senha<input name="nova2" type="password" minlength="6" autocomplete="new-password" required></label>
          <button class="btn pri" type="submit">Trocar senha</button></form>
          <p class="dica">Esqueceu a senha? Saia da conta e use “Esqueci minha senha” na tela de entrada.</p></details>
        <p><button type="button" class="btn" id="esDados">⬇️ Baixar meus dados (LGPD)</button></p>
        <p class="dica">Acessibilidade: o botão ♿ (canto inferior esquerdo) guarda seus ajustes na conta. O(a) professor(a) vê só os ajustes ligados, nunca informações de deficiência.</p>
        ${S.papel === "estudante" ? `<details ${S.pedidoProfessor === "pendente" ? "" : ""}><summary>🧑‍🏫 Sou professor(a)</summary>
          ${S.pedidoProfessor === "pendente" ? `<p>Seu pedido está <b>em análise</b> pelo administrador.</p>` : S.pedidoProfessor === "recusado" ? `<p>Seu pedido anterior foi recusado. Você pode enviar de novo com mais informações.</p>` : ""}
          <form id="esProf" class="form-grade"><label class="campo">Instituição onde leciona<input name="instituicao" maxlength="160" required></label>
            <label class="campo">Disciplina<input name="disciplina" maxlength="80" required value="Química"></label>
            <label class="campo">Mensagem (opcional)<textarea name="mensagem" maxlength="400" rows="2"></textarea></label>
            <button class="btn" type="submit">Pedir perfil de professor</button></form></details>` : ""}
      </section>
    </div>`;
    ligar();
  };

  async function historico(){
    try {
      const r = await api("historico");
      const t = r.tentativas.slice(0, 15);
      $("#esHist").innerHTML = `${barras(r.topicos.map(x => ({ rotulo: esc(TOPICOS[x.topico] || x.topico), valor: x.pct, extra: `${x.acertos}/${x.n}` })), { vazio: "Faça quizzes e desafios para ver seu desempenho por conteúdo." })}
        ${r.topicos.length ? `<p class="dica">${r.topicos[0].pct < 60 ? `Sugestão: revise <b>${esc(TOPICOS[r.topicos[0].topico] || r.topicos[0].topico)}</b> no laboratório e na biblioteca.` : "Bom equilíbrio entre os conteúdos!"}</p>` : ""}
        ${t.length ? `<table class="tab"><thead><tr><th>Data</th><th>Atividade</th><th>Acertos</th><th>XP</th></tr></thead><tbody>${t.map(x => `<tr><td>${esc(x.criado_em.slice(0, 10).split("-").reverse().join("/"))}</td>
          <td>${esc(x.atividade || x.sala_nome || { quiz: "Quiz", desafio: "Desafios", grupo: "Quiz em grupo", sala: "Sala ao vivo" }[x.tipo] || x.tipo)}</td><td>${x.acertos}/${x.total}</td><td>${x.xp}</td></tr>`).join("")}</tbody></table>` : ""}`;
    } catch (e) { $("#esHist").innerHTML = `<p class="dica">${esc(e.message)}</p>`; }
  }
  async function ranking(){
    try {
      const turma = $("#esRkTurma") ? $("#esRkTurma").value : "";
      const r = await api("ranking", null, "geomol.php", turma ? "&turma=" + turma : "");
      $("#esPub").checked = !!r.eu.publico;
      $("#esRk").innerHTML = `<p>Sua posição geral: <b>${r.eu.posicao}º</b> (${r.eu.xp} XP)</p>
        <ol class="ranking">${r.individual.map(x => `<li class="${x.eu ? "eu" : ""}"><span>${x.pos}. ${esc(x.nome)}</span><b>${x.xp} XP</b></li>`).join("") || "<li class='dica'>Ninguém autorizou aparecer ainda.</li>"}</ol>
        ${r.equipes.length ? `<h3 class="h3">Turmas (média de XP)</h3><ol class="ranking">${r.equipes.map(x => `<li><span>${esc(x.nome)} <small>${x.membros} estudantes</small></span><b>${x.media_xp}</b></li>`).join("")}</ol>` : ""}`;
    } catch (e) { $("#esRk").innerHTML = `<p class="dica">${esc(e.message)}</p>`; }
  }

  function ligar(){
    $("#esNivel").onclick = () => document.getElementById("chipNivel").click();
    $$("[data-sair]", el).forEach(b => b.onclick = async () => {
      if (!(await confirmar("Sair da turma", "Você deixa de ver as atividades desta turma.", "Sair"))) return;
      try { await api("turma_sair", { turma_id: +b.dataset.sair }); await ctx.recarregarEu(); } catch (e) { msgErro(e); }
    });
    $("#esTurma").onsubmit = async e => {
      e.preventDefault();
      try { const r = await api("turma_entrar", { codigo: $("#esCod").value }); toast(`🏫 Você entrou na turma <b>${esc(r.turma)}</b>.`, "ok"); await ctx.recarregarEu(); } catch (x) { msgErro(x); }
    };
    $("#esPub").onchange = async e => { try { await api("ranking_publico", { publico: e.target.checked }); ranking(); } catch (x) { msgErro(x); } };
    $("#esRkTurma")?.addEventListener("change", ranking);
    const fc = $("#esConta");
    fc.closest("details").addEventListener("toggle", async ev => {
      if (!ev.target.open || fc.dataset.ok) return;
      try { const r = await api("meus_dados"); fc.nome.value = r.conta.nome; fc.idade.value = r.conta.idade; fc.escolaridade.value = r.conta.escolaridade; fc.dataset.ok = 1; } catch (x) { msgErro(x); }
    });
    fc.onsubmit = async e => {
      e.preventDefault();
      try { await api("conta_atualizar", { nome: fc.nome.value, idade: +fc.idade.value, escolaridade: fc.escolaridade.value }); toast("Dados atualizados.", "ok"); await ctx.recarregarEu(); } catch (x) { msgErro(x); }
    };
    const fs = $("#esSenha");
    fs.onsubmit = async e => {
      e.preventDefault();
      if (fs.nova.value !== fs.nova2.value) { toast("As duas senhas novas não são iguais.", "erro"); return; }
      try { await api("senha_trocar", { atual: fs.atual.value, nova: fs.nova.value }); fs.reset(); toast("🔒 Senha trocada.", "ok"); } catch (x) { msgErro(x); }
    };
    $("#esDados").onclick = async () => {
      try { const r = await api("meus_dados"); delete r.success; baixar(new Blob([JSON.stringify({ ...r, progresso_local: G.s }, null, 2)], { type: "application/json" }), "meus-dados-geometria-molecular.json"); } catch (x) { msgErro(x); }
    };
    $("#esProf")?.addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target;
      try { const r = await api("professor_solicitar", { instituicao: f.instituicao.value, disciplina: f.disciplina.value, mensagem: f.mensagem.value });
        toast(r.status === "aprovado" ? "Você já tem perfil de professor." : "Pedido enviado. O administrador vai analisar.", "ok"); await ctx.recarregarEu(); } catch (x) { msgErro(x); }
    });
    historico(); ranking();
  }

  desenhar();
  const re = () => desenhar();
  document.addEventListener("gm:sessao", re);
  return { desmontar(){ document.removeEventListener("gm:sessao", re); } };
}
