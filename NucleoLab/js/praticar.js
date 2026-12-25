/* =========================================================
   NÚCLEO LAB · praticar: banco de questões com correção imediata e justificativa.
   XP só no primeiro acerto de cada questão (refazer serve para estudar, não para farmar pontos).
   ========================================================= */
import { $, $$, esc, api, celebrar, msgErro, simples, toast } from "./util.js?v=20261220b";
import { montarQuestao, TIPOS, DIFICULDADES } from "./questoes.js?v=20261220b";
import { TRILHAS } from "./conteudo.js?v=20261225d";

const F = { trilha: "", tipo: "", dif: "", situacao: "" };

export async function montar(el, ctx, args){
  el.innerHTML = `<section class="painel"><p class="muted">Carregando questões…</p></section>`;
  await ctx.pronto();   // sem login, a janela de entrada do GEPTEC aparece e a página continua depois
  let lista = [];
  try { lista = (await api("questoes")).questoes; } catch (e) { el.innerHTML = `<section class="painel"><h1>Praticar</h1><p class="vazio">${esc(e.message)}</p></section>`; return {}; }
  if (args[0] && /^\d$/.test(args[0])) F.trilha = args[0];
  let pos = 0, filtrada = [], atual = null;

  el.innerHTML = `
  <section class="painel">
    <span class="selo">✏️ Praticar · correção na hora</span>
    <h1>Banco de questões</h1>
    <p class="muted">${simples() ? "Responda, confira e leia a explicação. Você ganha XP no primeiro acerto de cada questão." : "Cada resposta é corrigida no servidor e devolve a justificativa e a análise dos distratores. O XP é concedido apenas no primeiro acerto de cada questão."}</p>
    <div class="form-grade">
      <label class="campo"><span>Trilha</span><select id="fTrilha"><option value="">Todas</option>${TRILHAS.map(t => `<option value="${t.n}">${t.n}. ${esc(t.titulo)}</option>`).join("")}</select></label>
      <label class="campo"><span>Formato</span><select id="fTipo"><option value="">Todos</option>${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label class="campo"><span>Dificuldade</span><select id="fDif"><option value="">Todas</option>${Object.entries(DIFICULDADES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label class="campo"><span>Situação</span><select id="fSit"><option value="">Todas</option><option value="nova">Ainda não respondidas</option><option value="errei">Que eu errei</option><option value="acertei">Que eu acertei</option></select></label>
    </div>
    <p class="dica" id="pConta" aria-live="polite"></p>
  </section>
  <section class="painel" aria-label="Questão">
    <div id="pQ"></div>
    <div class="btns" id="pAcoes">
      <button type="button" class="btn" id="pAnt">← Anterior</button>
      <button type="button" class="btn pri grande" id="pResp">Responder</button>
      <button type="button" class="btn" id="pProx">Próxima →</button>
    </div>
  </section>`;
  $("#fTrilha", el).value = F.trilha; $("#fTipo", el).value = F.tipo; $("#fDif", el).value = F.dif; $("#fSit", el).value = F.situacao;

  function filtrar(){
    F.trilha = $("#fTrilha", el).value; F.tipo = $("#fTipo", el).value; F.dif = $("#fDif", el).value; F.situacao = $("#fSit", el).value;
    filtrada = lista.filter(q => (!F.trilha || String(q.trilha) === F.trilha) && (!F.tipo || q.tipo === F.tipo) && (!F.dif || q.dificuldade === F.dif)
      && (!F.situacao || (F.situacao === "nova" ? !q.feita : F.situacao === "errei" ? q.feita && q.acertou === false : q.acertou === true)));
    const feitas = lista.filter(q => q.feita).length, certas = lista.filter(q => q.acertou).length;
    $("#pConta", el).textContent = `${filtrada.length} questão(ões) neste filtro · no total você já respondeu ${feitas} de ${lista.length} e acertou ${certas}.`;
    pos = 0; mostrar();
  }
  function mostrar(){
    const box = $("#pQ", el);
    $("#pAcoes", el).hidden = !filtrada.length;
    if (!filtrada.length) { box.innerHTML = `<p class="vazio">Nenhuma questão com esses filtros.</p>`; return; }
    const q = filtrada[pos];
    atual = { q, ui: montarQuestao(box, q, { numero: pos + 1, total: filtrada.length, extraMeta: q.feita ? `<span class="selo ${q.acertou ? "ok" : "cinza"}">${q.acertou ? "✓ já acertou" : "já tentou"}</span>` : "" }), respondida: false };
    $("#pResp", el).disabled = false; $("#pResp", el).textContent = "Responder";
    $("#pAnt", el).disabled = pos === 0; $("#pProx", el).disabled = pos >= filtrada.length - 1;
  }
  async function responder(){
    if (!atual) return;
    if (atual.respondida) { atual.respondida = false; mostrar(); return; }
    const v = atual.ui.valor();
    if (v === null) { toast("Responda a questão antes de enviar.", "info"); return; }
    if (!atual.ui.completa()) { toast("Faltam itens: complete todas as partes da questão.", "info"); return; }
    const bt = $("#pResp", el); bt.disabled = true;
    try {
      const r = await api("praticar", { q: atual.q.id, resposta: v });
      atual.ui.corrigir(r.feedback, { correta: r.correta, fracao: r.fracao, resposta: v });
      atual.q.feita = true; if (r.correta) atual.q.acertou = true; else if (atual.q.acertou !== true && r.correta === false) atual.q.acertou = false;
      if (r.xp_ganho === 0 && r.correta && atual.q.feita) toast("Acertou de novo! O XP desta questão já foi contado antes.", "info", 3500);
      celebrar(r);
      atual.respondida = true; bt.textContent = "↺ Tentar de novo";
      $("[data-fb]", atual.ui.el).scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch (e) { msgErro(e); }
    bt.disabled = false;
  }
  $$("#fTrilha,#fTipo,#fDif,#fSit", el).forEach(s => s.addEventListener("change", filtrar));
  $("#pResp", el).onclick = responder;
  $("#pAnt", el).onclick = () => { if (pos > 0) { pos--; mostrar(); $("#pQ", el).scrollIntoView({ block: "start" }); } };
  $("#pProx", el).onclick = () => { if (pos < filtrada.length - 1) { pos++; mostrar(); $("#pQ", el).scrollIntoView({ block: "start" }); } };
  filtrar();
  return {};
}
