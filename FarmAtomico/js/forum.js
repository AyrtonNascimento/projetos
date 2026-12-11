/* =========================================================
   Farm Atômico · Comentários e Dúvidas
   Perguntas e comentários por assunto (geral, eixo ou questão), públicos ou só da turma.
   O(a) professor(a) responde (selo de professor), fixa, marca como resolvida e oculta.
   ========================================================= */
import { $, $$, esc, rico, api, msgErro, toast, confirmar, dialogo, avatar, celebrar, LETRAS } from "./util.js";

export async function montar(el, ctx, args){
  await ctx.pronto();
  let contexto = args[0] || "geral";
  let turma = +(sessionStorage.getItem("fa_forum_turma") || 0) || 0;
  const turmas = ctx.S.turmas || [];
  if (turma && !turmas.some(t => t.id === turma) && !ctx.ehProfessor()) turma = 0;
  let profTurmas = [];
  if (ctx.ehProfessor()) { try { profTurmas = (await api("turmas")).turmas; } catch (e) {} }
  const todasTurmas = [...turmas, ...profTurmas.filter(p => !turmas.some(t => t.id === p.id))];

  async function carregar(){
    el.innerHTML = `<div class="carregando"><span class="spin"></span> Carregando…</div>`;
    let r;
    try { r = await api("forum", null, "farm.php", `&contexto=${encodeURIComponent(contexto)}${turma ? `&turma=${turma}` : ""}`); }
    catch (e) { el.innerHTML = `<section class="painel"><h1>💬 Comentários e Dúvidas</h1><p>${esc(e.message)}</p><p><a class="btn" href="#/forum">Voltar ao fórum geral</a></p></section>`; return; }
    desenhar(r);
  }

  function cabContexto(){
    if (contexto.startsWith("q:")) {
      const q = ctx.q(contexto.slice(2));
      return q ? `<div class="q-contexto"><p class="dica" style="margin:0">Conversa sobre a questão <b>${esc(q.id)}</b> · ${esc(ctx.eixo(q.eixo).curto)}</p><p style="margin:4px 0">${rico(q.enunciado)}</p>
        <details><summary>Ver alternativas e gabarito</summary><ol type="A">${q.alternativas.map((a, k) => `<li>${rico(a)}${k === q.correta ? " <b>✓ correta</b>" : ""}</li>`).join("")}</ol><p>${rico(q.explicacao)}</p></details></div>` : "";
    }
    if (contexto !== "geral") { const e = ctx.eixo(contexto); return `<p class="dica">Assunto: <b>${e.ic} ${esc(e.nome)}</b> · <a href="#/laboratorio/${e.id}">estudar no Laboratório</a></p>`; }
    return "";
  }

  function post(p, mod, filho){
    const acoes = [];
    if (!filho && mod) acoes.push(`<button type="button" class="btn peq" data-mod="fixado" data-id="${p.id}" data-v="${p.fixado ? 0 : 1}">${p.fixado ? "📌 Desafixar" : "📌 Fixar"}</button>`,
      `<button type="button" class="btn peq" data-mod="resolvido" data-id="${p.id}" data-v="${p.resolvido ? 0 : 1}">${p.resolvido ? "↺ Reabrir" : "✅ Marcar resolvida"}</button>`);
    if (mod) acoes.push(`<button type="button" class="btn peq" data-mod="oculto" data-id="${p.id}" data-v="${p.oculto ? 0 : 1}">${p.oculto ? "👁 Mostrar" : "🙈 Ocultar"}</button>`);
    if (p.meu) acoes.push(`<button type="button" class="btn peq" data-edit="${p.id}">✏️ Editar</button>`);
    if (p.meu || mod) acoes.push(`<button type="button" class="btn peq perigo" data-del="${p.id}">Excluir</button>`);
    return `<article class="post ${p.fixado ? "fixado" : ""} ${p.oculto ? "oculto" : ""}" id="post${p.id}">
      <div class="post-cab">${avatar(p.avatar, p.cor, 28)}<b>${esc(p.autor)}</b>${p.professor ? `<span class="selo-prof">PROFESSOR(A)</span>` : ""}
        <span>${esc(p.criado_em.slice(8, 10) + "/" + p.criado_em.slice(5, 7) + " " + p.criado_em.slice(11))}${p.editado_em ? " · editado" : ""}</span>
        ${p.fixado ? `<span class="selo alerta">📌 fixado</span>` : ""}${p.resolvido ? `<span class="selo ok">✅ resolvida</span>` : ""}${p.oculto ? `<span class="selo erro">oculto${mod ? "" : " (só você vê)"}</span>` : ""}</div>
      ${p.titulo ? `<h3>${esc(p.titulo)}</h3>` : ""}<p class="corpo" data-txt="${p.id}">${esc(p.texto)}</p>
      ${acoes.length ? `<div class="btns" style="margin:4px 0">${acoes.join("")}</div>` : ""}
      ${filho ? "" : `<div class="respostas">${(p.respostas || []).map(x => post(x, mod, true)).join("")}
        <form data-resp="${p.id}" class="nao-imprimir"><label class="campo"><span class="so-leitor">Responder</span><textarea name="texto" rows="2" maxlength="4000" placeholder="Escreva uma resposta ou comentário…" required></textarea></label>
        <button class="btn peq">Responder</button></form></div>`}
    </article>`;
  }

  function desenhar(r){
    const ctxOpts = [["geral", "💬 Geral"], ...ctx.D.eixos.map(e => [e.id, `${e.ic} ${e.curto}`])];
    if (contexto.startsWith("q:")) ctxOpts.unshift([contexto, `❓ Questão ${contexto.slice(2)}`]);
    el.innerHTML = `<div class="tit-linha"><h1>💬 Comentários e Dúvidas</h1><p class="sub">Pergunte, comente e ajude colegas. Ajudar também vale conquistas!</p></div>
      <section class="painel"><div class="linha-campos">
        <label class="sel">Assunto<select id="fmCtx">${ctxOpts.map(([v, n]) => `<option value="${esc(v)}" ${v === contexto ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
        <label class="sel">Onde<select id="fmTurma"><option value="0">Fórum aberto (todos do Farm Atômico)</option>${todasTurmas.map(t => `<option value="${t.id}" ${t.id === turma ? "selected" : ""}>Só a turma: ${esc(t.nome)}</option>`).join("")}</select></label></div>
        ${cabContexto()}
        <p class="dica">Combinados: respeito, nada de dados pessoais (telefone, endereço) e foco no conteúdo. ${r.moderador ? "<b>Você modera este espaço.</b>" : "O(a) professor(a) pode ocultar mensagens fora dos combinados."}</p>
      </section>
      <form class="painel brilho" id="fmNovo"><h2>Nova dúvida ou comentário</h2>
        <label class="campo">Título<input name="titulo" required maxlength="140" placeholder="Ex.: Por que o elétron não cai no núcleo?"></label>
        <label class="campo">Mensagem<textarea name="texto" required maxlength="4000" rows="3"></textarea></label>
        <button class="btn pri">Publicar</button></form>
      <section aria-label="Conversas">${r.posts.length ? r.posts.map(p => post(p, r.moderador, false)).join("") : `<p class="vazio painel">Nenhuma conversa aqui ainda. Que tal começar?</p>`}</section>`;
    $("#fmCtx", el).onchange = e => { location.hash = "#/forum/" + e.target.value; };
    $("#fmTurma", el).onchange = e => { turma = +e.target.value; sessionStorage.setItem("fa_forum_turma", turma); carregar(); };
    $("#fmNovo", el).onsubmit = async e => {
      e.preventDefault(); const f = e.target; const b = $("button", f); b.disabled = true;
      try { const x = await api("forum_postar", { contexto, turma_id: turma || null, titulo: f.titulo.value, texto: f.texto.value }); toast("Publicado!", "ok"); celebrar(x); carregar(); }
      catch (x) { b.disabled = false; msgErro(x); }
    };
    $$("[data-resp]", el).forEach(f => f.onsubmit = async e => {
      e.preventDefault(); const b = $("button", f); b.disabled = true;
      try { const x = await api("forum_postar", { pai_id: +f.dataset.resp, texto: f.texto.value }); celebrar(x); carregar(); }
      catch (x) { b.disabled = false; msgErro(x); }
    });
    $$("[data-mod]", el).forEach(b => b.onclick = async () => { try { await api("forum_moderar", { id: +b.dataset.id, [b.dataset.mod]: +b.dataset.v }); carregar(); } catch (e) { msgErro(e); } });
    $$("[data-del]", el).forEach(b => b.onclick = async () => { if (await confirmar("Excluir mensagem?", "<p>A mensagem e as respostas dela serão apagadas.</p>", "Excluir")) { try { await api("forum_excluir", { id: +b.dataset.del }); carregar(); } catch (e) { msgErro(e); } } });
    $$("[data-edit]", el).forEach(b => b.onclick = async () => {
      const id = +b.dataset.edit, atual = $(`[data-txt="${id}"]`, el).textContent;
      const novo = await dialogo({ titulo: "Editar mensagem", html: `<label class="campo">Texto<textarea id="fmEd" rows="5" maxlength="4000">${esc(atual)}</textarea></label>`,
        botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: "Salvar", valor: ov => $("#fmEd", ov).value }] });
      if (novo) { try { await api("forum_editar", { id, texto: novo }); carregar(); } catch (e) { msgErro(e); } }
    });
  }
  await carregar();
}
