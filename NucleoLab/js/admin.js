/* =========================================================
   NÚCLEO LAB · administração: pedidos de professor, simuladores, números e auditoria.
   ========================================================= */
import { $, $$, esc, api, num, dataTxt, msgErro, toast } from "./util.js?v=20261220b";

export async function montar(el, ctx){
  el.innerHTML = `<section class="painel"><p class="muted">Carregando…</p></section>`;
  await ctx.pronto();
  if (!ctx.ehAdmin()) { el.innerHTML = `<section class="painel"><h1>Administração</h1><p>Acesso restrito ao administrador.</p></section>`; return {}; }
  let r;
  try { r = await api("admin"); } catch (e) { el.innerHTML = `<section class="painel"><h1>Administração</h1><p class="vazio">${esc(e.message)}</p></section>`; return {}; }
  const N = r.numeros, pend = r.pedidos.filter(p => p.status === "pendente");
  const ST = { pendente: ["lar", "pendente"], aprovado: ["ok", "aprovado"], recusado: ["cinza", "recusado"] };
  el.innerHTML = `
  <section class="painel">
    <span class="selo lar">🛡️ Administração</span>
    <h1>Administração do NÚCLEO LAB</h1>
    <p class="btns"><a class="btn" href="../admin/gdd.html?p=nucleo">📘 GDD do NÚCLEO LAB</a> <a class="btn" href="../admin/gdd.html">📘 GDD geral</a> <a class="btn" href="../admin/">📊 Painel geral</a></p>
    <div class="kpis">
      <div class="kpi cian"><span>Estudantes com perfil</span><b>${num(N.estudantes)}</b></div>
      <div class="kpi"><span>Turmas</span><b>${num(N.turmas)}</b></div>
      <div class="kpi"><span>Questões de professores</span><b>${num(N.questoes_prof)}</b></div>
      <div class="kpi"><span>Avaliações</span><b>${num(N.avaliacoes)}</b></div>
      <div class="kpi"><span>Respostas</span><b>${num(N.respostas)}</b></div>
      <div class="kpi"><span>Trilhas concluídas</span><b>${num(N.trilhas)}</b></div>
      <div class="kpi lar"><span>Medalhas</span><b>${num(N.medalhas)}</b></div>
    </div>
  </section>

  <section class="painel">
    <h2>🧑‍🏫 Pedidos de professor ${pend.length ? `<span class="selo lar">${pend.length} pendente(s)</span>` : ""}</h2>
    ${r.pedidos.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Pessoa</th><th scope="col">Instituição e mensagem</th><th scope="col">Pedido em</th><th scope="col">Situação</th><th scope="col">Decisão</th></tr></thead><tbody>
      ${r.pedidos.map(p => `<tr><td><b>${esc(p.nome)}</b><br><small class="fraco">${esc(p.email)}</small></td><td>${esc(p.instituicao || "")}<br><small class="fraco">${esc(p.mensagem || "")}</small></td><td>${dataTxt(p.criado_em)}</td>
        <td><span class="selo ${ST[p.status][0]}">${ST[p.status][1]}</span></td>
        <td class="btns" style="margin:0">${p.status !== "aprovado" ? `<button type="button" class="btn peq ok" data-dec="aprovado" data-u="${p.usuario_id}">Aprovar</button>` : ""}${p.status !== "recusado" ? `<button type="button" class="btn peq perigo" data-dec="recusado" data-u="${p.usuario_id}">${p.status === "aprovado" ? "Revogar" : "Recusar"}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="vazio">Nenhum pedido.</p>`}
    <p class="dica">Professores já aprovados no FARM ATÔMICO ou no GeoMol entram como professores aqui sem novo pedido.</p>
  </section>

  <section class="painel">
    <h2>🔬 Simuladores</h2>
    <div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Simulador</th><th scope="col">Pessoas</th><th scope="col">Usos</th><th scope="col">Ativo</th></tr></thead><tbody>
      ${r.simuladores.map(s => `<tr><td><b>${esc(s.nome)}</b><br><small class="fraco">${esc(s.slug)}</small></td><td>${num(s.pessoas)}</td><td>${num(s.vezes)}</td>
        <td><label class="linha-ck" style="margin:0"><input type="checkbox" data-sim="${esc(s.slug)}" ${s.ativo ? "checked" : ""}> ${s.ativo ? "ligado" : "desligado"}</label></td></tr>`).join("")}</tbody></table></div>
    <p class="dica">Um simulador desligado some para todos (útil para manutenção ou para uma aula sem ele).</p>
  </section>

  <section class="painel">
    <h2>📜 Auditoria (últimas 150 ações)</h2>
    ${r.auditoria.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Quando</th><th scope="col">Quem</th><th scope="col">Ação</th><th scope="col">Detalhes</th></tr></thead><tbody>
      ${r.auditoria.map(a => `<tr><td>${dataTxt(a.em)}</td><td>${esc(a.quem)}</td><td>${esc(a.acao)}</td><td><small>${esc(a.detalhes || "")}</small></td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nada registrado ainda.</p>`}
  </section>`;

  $$("[data-dec]", el).forEach(b => b.onclick = async () => {
    b.disabled = true;
    try { await api("admin_professor_decidir", { usuario_id: +b.dataset.u, status: b.dataset.dec }); toast("Decisão registrada.", "ok"); montar(el, ctx); }
    catch (e) { msgErro(e); b.disabled = false; }
  });
  $$("[data-sim]", el).forEach(c => c.onchange = async () => {
    try { await api("admin_simulador", { slug: c.dataset.sim, ativo: c.checked }); toast(`Simulador ${c.checked ? "ligado" : "desligado"}.`, "ok"); ctx.recarregar(); montar(el, ctx); }
    catch (e) { msgErro(e); c.checked = !c.checked; }
  });
  return {};
}
