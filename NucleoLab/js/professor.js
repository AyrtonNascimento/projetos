/* =========================================================
   NÚCLEO LAB · painel do professor
   #/professor                         visão geral (turmas, questões, avaliações)
   #/professor/turma/ID                alunos, dificuldades e ajustes de acessibilidade (nunca o tipo de deficiência)
   #/professor/questao/nova|ID         construtor de questões (7 formatos) com pré-visualização
   #/professor/avaliacao/nova|ID       montagem de avaliação a partir do banco
   #/professor/resultados/ID           notas, desempenho por questão e correção das discursivas
   ========================================================= */
import { $, $$, esc, rico, semTags, api, num, dataTxt, tempoTxt, barras, baixar, msgErro, toast, confirmar } from "./util.js?v=20261220b";
import { montarQuestao, TIPOS, DIFICULDADES } from "./questoes.js?v=20261220b";
import { TRILHAS } from "./conteudo.js?v=20261225d";

const AJUSTES = { fonte: "texto maior", contraste: "alto contraste", brilho: "menos brilho", cores: "cores com símbolos", movimento: "sem animações", leitura: "fonte de fácil leitura",
  voz: "leitura em voz alta", libras: "Libras (VLibras)", legendas: "legendas dos sons", alvos: "botões maiores", foco: "foco do teclado visível", tempo: "mais tempo (+50%)" };
const ajusteTxt = a => AJUSTES[a] || a;
/* célula de planilha: texto que começa com = + - @ ganha um apóstrofo e nunca vira fórmula no Excel ou no Calc */
const celula = v => { let s = String(v ?? ""); if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };

export async function montar(el, ctx, args){
  el.innerHTML = `<section class="painel"><p class="muted">Carregando…</p></section>`;
  await ctx.pronto();
  if (!ctx.ehProfessor()) {
    el.innerHTML = `<section class="painel"><h1>Área do professor</h1><p>Esta área é para professores aprovados. Peça o perfil de professor em <a href="#/painel">Meu painel</a>.</p></section>`;
    return {};
  }
  const [sub, id] = args;
  try {
    if (sub === "turma" && id) return await turma(el, ctx, id);
    if (sub === "questao") return await construtorQuestao(el, ctx, id);
    if (sub === "avaliacao") return await construtorAvaliacao(el, ctx, id);
    if (sub === "resultados" && id) return await resultados(el, ctx, id);
    return await visao(el, ctx);
  } catch (e) { el.innerHTML = `<section class="painel"><h1>Professor</h1><p class="vazio">${esc(e.message)}</p><p><a class="btn" href="#/professor">← Painel do professor</a></p></section>`; return {}; }
}
const voltar = `<p><a href="#/professor">← Painel do professor</a></p>`;

/* =================== visão geral =================== */
async function visao(el, ctx){
  const [p, b] = await Promise.all([api("prof"), api("banco_prof")]);
  el.innerHTML = `
  <section class="painel">
    <span class="selo lar">🧑‍🏫 Painel do professor</span>
    <h1>Turmas, questões e avaliações</h1>
    <div class="kpis">
      <div class="kpi"><span>Turmas</span><b>${p.turmas.length}</b></div>
      <div class="kpi"><span>Estudantes</span><b>${p.turmas.reduce((s, t) => s + t.alunos, 0)}</b></div>
      <div class="kpi cian"><span>Minhas questões</span><b>${b.minhas.length}</b><small>+ ${b.institucionais.length} do banco institucional</small></div>
      <div class="kpi lar"><span>Discursivas para corrigir</span><b>${p.avaliacoes.reduce((s, a) => s + a.pendentes, 0)}</b></div>
    </div>
  </section>

  <section class="painel">
    <div class="cab"><h2>🏫 Turmas</h2><button type="button" class="btn pri" id="novaTurma">＋ Nova turma</button></div>
    ${p.turmas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Turma</th><th scope="col">Código</th><th scope="col">Estudantes</th><th scope="col">Situação</th><th scope="col"></th></tr></thead><tbody>
      ${p.turmas.map(t => `<tr><td><b>${esc(t.nome)}</b><br><small class="fraco">${esc(t.descricao || "")}</small></td><td><code style="font-size:1.1rem;letter-spacing:.15em">${esc(t.codigo)}</code></td><td>${t.alunos}</td><td>${t.ativa ? `<span class="selo ok">ativa</span>` : `<span class="selo cinza">encerrada</span>`}</td><td><a class="btn peq" href="#/professor/turma/${t.id}">Abrir</a></td></tr>`).join("")}</tbody></table></div>`
      : `<p class="vazio">Crie uma turma e passe o código para os estudantes entrarem pelo “Meu painel”.</p>`}
  </section>

  <section class="painel">
    <div class="cab"><h2>📝 Avaliações</h2><a class="btn pri" href="#/professor/avaliacao/nova">＋ Nova avaliação</a></div>
    ${p.avaliacoes.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Avaliação</th><th scope="col">Turma</th><th scope="col">Envios</th><th scope="col">Média</th><th scope="col">A corrigir</th><th scope="col"></th></tr></thead><tbody>
      ${p.avaliacoes.map(a => `<tr><td><b>${esc(a.titulo)}</b><br><small class="fraco">${a.questoes.length} questões${a.tempo_min ? ` · ${a.tempo_min} min` : ""}${a.publicada ? "" : " · rascunho"}</small></td><td>${esc(a.turma || "—")}</td><td>${a.envios} (${a.alunos} alunos)</td><td>${a.media !== null ? a.media + "%" : "—"}</td><td>${a.pendentes ? `<span class="selo lar">${a.pendentes}</span>` : "0"}</td>
        <td class="btns" style="margin:0"><a class="btn peq" href="#/professor/resultados/${esc(a.id)}">Resultados</a><a class="btn peq" href="#/professor/avaliacao/${esc(a.id)}">Editar</a></td></tr>`).join("")}</tbody></table></div>`
      : `<p class="vazio">Nenhuma avaliação ainda.</p>`}
  </section>

  <section class="painel">
    <div class="cab"><h2>❓ Banco de questões</h2><a class="btn pri" href="#/professor/questao/nova">＋ Nova questão</a></div>
    <div class="form-grade">
      <label class="campo"><span>Mostrar</span><select id="bOrig"><option value="minhas">Minhas questões</option><option value="inst">Banco institucional (NÚCLEO LAB)</option></select></label>
      <label class="campo"><span>Formato</span><select id="bTipo"><option value="">Todos</option>${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label class="campo"><span>Buscar</span><input id="bBusca" type="search" placeholder="assunto ou enunciado"></label>
    </div>
    <div id="bLista"></div>
  </section>`;

  $("#novaTurma", el).onclick = () => editarTurma(null, () => visao(el, ctx));
  if (!b.minhas.length) $("#bOrig", el).value = "inst";
  const lista = () => {
    const orig = $("#bOrig", el).value, tipo = $("#bTipo", el).value, busca = $("#bBusca", el).value.trim().toLowerCase();
    const qs = (orig === "minhas" ? b.minhas : b.institucionais).filter(q => (!tipo || q.tipo === tipo) && (!busca || (q.assunto + " " + semTags(q.enunciado)).toLowerCase().includes(busca)));
    $("#bLista", el).innerHTML = qs.length ? qs.map(q => `<div class="q-linha"><span class="selo ${q.publicada ? "" : "cinza"}">${esc(q.id)}</span>
      <p><b>${esc(q.assunto)}</b> · ${esc(TIPOS[q.tipo])} · ${esc(DIFICULDADES[q.dificuldade] || "")}${q.trilha ? ` · trilha ${q.trilha}` : ""}${q.publicada ? "" : " · <i>rascunho</i>"}<br><small class="fraco">${esc(semTags(q.enunciado).slice(0, 160))}…</small></p>
      <span class="btns" style="margin:0"><button type="button" class="btn peq" data-ver="${esc(q.id)}">Ver</button>${orig === "minhas" ? `<a class="btn peq" href="#/professor/questao/${esc(q.id)}">Editar</a><button type="button" class="btn peq perigo" data-del="${esc(q.id)}">Excluir</button>` : ""}</span></div>`).join("")
      : `<p class="vazio">${orig === "minhas" ? "Você ainda não criou questões." : "Nenhuma questão encontrada."}</p>`;
  };
  $$("#bOrig,#bTipo", el).forEach(s => s.onchange = lista); $("#bBusca", el).oninput = lista; lista();
  $("#bLista", el).addEventListener("click", async e => {
    const v = e.target.closest("[data-ver]"), d = e.target.closest("[data-del]");
    if (v) { const q = [...b.minhas, ...b.institucionais].find(x => x.id === v.dataset.ver); verQuestao(q); }
    if (d) {
      if (!(await confirmar("Excluir questão?", `<p>A questão <b>${esc(d.dataset.del)}</b> será apagada. Avaliações que a usam deixam de mostrá-la.</p>`, "Excluir"))) return;
      try { await api("questao_excluir", { id: d.dataset.del }); toast("Questão excluída.", "ok"); visao(el, ctx); } catch (er) { msgErro(er); }
    }
  });
  return {};
}
/* pré-visualização com a correção (o professor vê o gabarito) */
async function verQuestao(q){
  const { dialogo } = await import("./util.js?v=20261220b");
  await dialogo({ titulo: `Questão ${esc(q.id)}`, largo: true, html: `<div id="dlgQ"></div>`, aoAbrir: ov => {
    const ui = montarQuestao($("#dlgQ", ov), q);
    ui.corrigir({ gabarito: q.gabarito, justificativa: q.justificativa, distratores: q.distratores, esperado: q.esperado }, { resposta: null, correta: undefined });
    $("[data-fb] h4", ov) && ($("[data-fb] h4", ov).textContent = "Gabarito e justificativa");
    const p = $("[data-fb] p", ov); if (p && p.textContent === "Questão deixada em branco.") p.remove();
  } });
}
async function editarTurma(t, depois){
  const { dialogo } = await import("./util.js?v=20261220b");
  const v = await dialogo({ titulo: t ? "Editar turma" : "Nova turma", html: `
    <label class="campo"><span>Nome da turma</span><input id="tNome" maxlength="80" value="${esc(t ? t.nome : "")}" placeholder="Ex.: 2º ano A · Física 2026"></label>
    <label class="campo"><span>Descrição (opcional)</span><input id="tDesc" maxlength="300" value="${esc(t ? t.descricao || "" : "")}"></label>
    ${t ? `<label class="linha-ck"><input type="checkbox" id="tAtiva" ${t.ativa ? "checked" : ""}> Turma ativa (desmarque para encerrar: ninguém mais entra pelo código)</label>` : ""}`,
    botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: "Salvar", valor: ov => ({ id: t ? t.id : null, nome: $("#tNome", ov).value, descricao: $("#tDesc", ov).value, ativa: t ? $("#tAtiva", ov).checked : true }) }] });
  if (!v) return;
  try { const r = await api("turma_salvar", v); toast(t ? "Turma salva." : `✅ Turma criada. Código para os estudantes: <b>${esc(r.codigo)}</b>`, "ok", 8000); depois(); } catch (e) { msgErro(e); }
}

/* =================== turma =================== */
async function turma(el, ctx, id){
  const r = await api("turma", null, `&id=${encodeURIComponent(id)}`);
  const t = r.turma;
  el.innerHTML = `
  <section class="painel">${voltar}
    <span class="selo lar">🏫 Turma</span>
    <h1>${esc(t.nome)}</h1>
    <p class="muted">${esc(t.descricao || "")}</p>
    <p>Código para os estudantes entrarem: <code style="font-size:1.6rem;letter-spacing:.25em;font-weight:900">${esc(t.codigo)}</code> ${t.ativa ? "" : `<span class="selo cinza">encerrada</span>`}</p>
    <div class="btns"><button type="button" class="btn peq" id="tCopiar">📋 Copiar convite</button><button type="button" class="btn peq" id="tEditar">✏️ Editar</button><button type="button" class="btn peq" id="tCsv">⬇️ Planilha (CSV)</button><a class="btn peq pri" href="#/professor/avaliacao/nova?turma=${t.id}">＋ Avaliação para esta turma</a><button type="button" class="btn peq perigo" id="tExcluir">Excluir turma</button></div>
  </section>
  <section class="painel">
    <h2>Estudantes (${r.alunos.length})</h2>
    ${r.alunos.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Nome</th><th scope="col">Nível · XP</th><th scope="col">Trilhas</th><th scope="col">Acerto</th><th scope="col">Ajustes de acessibilidade</th><th scope="col"></th></tr></thead><tbody>
      ${r.alunos.map(a => `<tr><td><b>${esc(a.nome)}</b>${a.escolaridade ? `<br><small class="fraco">${esc(a.escolaridade)}</small>` : ""}</td><td>${esc(a.nivel)} · ${num(a.xp)}</td><td>${a.trilhas}/8</td><td>${a.acerto !== null ? a.acerto + "%" : "—"} <small class="fraco">(${a.respostas})</small></td>
        <td>${a.ajustes.length ? a.ajustes.map(x => `<span class="selo cinza">${esc(ajusteTxt(x))}</span>`).join(" ") : "—"}</td><td><button type="button" class="btn peq perigo" data-rem="${a.id}" data-nome="${esc(a.nome)}">Remover</button></td></tr>`).join("")}</tbody></table></div>
      <p class="dica">Os ajustes são os que o próprio estudante ligou no botão ♿ (por exemplo, “mais tempo” dá 50% a mais nas avaliações com cronômetro). O tipo de deficiência nunca aparece aqui: é um dado sensível (LGPD, art. 11).</p>`
      : `<p class="vazio">Nenhum estudante ainda. Passe o código <b>${esc(t.codigo)}</b>.</p>`}
  </section>
  <section class="painel">
    <div class="grade duas">
      <div><h2>Temas com mais erros</h2>${barras(r.dificuldades.map(d => ({ rotulo: d.assunto, valor: d.erro, extra: `${d.alunos_com_erro} aluno(s)` })), { vazio: "Ainda sem respostas.", inverso: true })}<p class="dica">Percentual de respostas erradas por tema (questões objetivas).</p></div>
      <div><h2>Trilhas concluídas</h2>${barras(TRILHAS.map(x => ({ rotulo: `${x.n}. ${x.titulo}`, valor: r.alunos.length ? Math.round(100 * r.por_trilha[x.n] / r.alunos.length) : null, extra: `${r.por_trilha[x.n]}` })), { vazio: "—" })}</div>
    </div>
    ${r.avaliacoes.length ? `<h2>Avaliações da turma</h2><ul class="lista">${r.avaliacoes.map(a => `<li><a href="#/professor/resultados/${esc(a.id)}">${esc(a.titulo)}</a>${a.publicada ? "" : " (rascunho)"}</li>`).join("")}</ul>` : ""}
  </section>`;
  const url = new URL("./", location.href).href;
  $("#tCopiar", el).onclick = async () => {
    const txt = `Entre na turma "${t.nome}" no NÚCLEO LAB: abra ${url}, entre com sua conta, vá em "Meu painel" e digite o código ${t.codigo}.`;
    try { await navigator.clipboard.writeText(txt); toast("Convite copiado.", "ok"); } catch (e) { toast(esc(txt), "info", 12000); }
  };
  $("#tEditar", el).onclick = () => editarTurma(t, () => turma(el, ctx, id));
  $("#tExcluir", el).onclick = async () => {
    if (!(await confirmar("Excluir turma?", `<p>A turma <b>${esc(t.nome)}</b> será apagada e os estudantes saem dela. O progresso individual (XP, trilhas) continua com cada um. As avaliações da turma ficam sem turma.</p>`, "Excluir"))) return;
    try { await api("turma_excluir", { id: t.id }); location.hash = "#/professor"; } catch (e) { msgErro(e); }
  };
  $("#tCsv", el).onclick = () => {
    const linhas = [["Nome", "Escolaridade", "Nível", "XP", "Trilhas concluídas", "Respostas", "Acerto (%)", "Ajustes de acessibilidade", "Entrou em"],
      ...r.alunos.map(a => [a.nome, a.escolaridade || "", a.nivel, a.xp, a.trilhas, a.respostas, a.acerto ?? "", a.ajustes.map(ajusteTxt).join(" / "), a.entrou_em])];
    const csv = "﻿" + linhas.map(l => l.map(celula).join(";")).join("\r\n");
    baixar(new Blob([csv], { type: "text/csv;charset=utf-8" }), `nucleolab-turma-${t.codigo}.csv`);
  };
  $$("[data-rem]", el).forEach(b => b.onclick = async () => {
    if (!(await confirmar("Remover estudante?", `<p>Remover <b>${esc(b.dataset.nome)}</b> da turma? O estudante pode voltar com o código.</p>`, "Remover"))) return;
    try { await api("turma_remover_aluno", { turma_id: t.id, usuario_id: +b.dataset.rem }); turma(el, ctx, id); } catch (e) { msgErro(e); }
  });
  return {};
}

/* =================== construtor de questões =================== */
const LETRAS = "ABCDE", ROM = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
function vazioQ(){
  return { id: null, tipo: "multipla", trilha: "", dificuldade: "intermediario", assunto: "", competencia: "", habilidade: "", xp: 25, publicada: true, enunciado: "", imagem: "", justificativa: "",
    alternativas: [0, 1, 2, 3].map(i => ({ t: "", correta: i === 0, explicacao: "" })), afirmativas: [0, 1, 2].map(() => ({ t: "", v: true, explicacao: "" })),
    pares: [0, 1, 2].map(() => ({ a: "", b: "" })), itens: ["", "", ""], esperado: "", grafico: { titulo: "", eixoX: "", eixoY: "", pontos: [{ x: 0, y: 0 }, { x: 1, y: 1 }] } };
}
/* questão salva → formulário */
function paraForm(q){
  const f = vazioQ();
  Object.assign(f, { id: q.id, tipo: q.tipo, trilha: q.trilha ?? "", dificuldade: q.dificuldade, assunto: q.assunto, competencia: q.competencia || "", habilidade: q.habilidade || "", xp: q.xp, publicada: q.publicada, enunciado: q.enunciado, imagem: q.imagem || "", justificativa: q.justificativa || "", esperado: q.esperado || "" });
  const d = q.distratores || {};
  if (q.alternativas) f.alternativas = q.alternativas.map(a => ({ t: a.t, correta: a.k === q.gabarito, explicacao: d[a.k] || "" }));
  if (q.afirmativas) f.afirmativas = q.afirmativas.map(a => ({ t: a.t, v: !!q.gabarito[a.k], explicacao: d[a.k] || "" }));
  if (q.colunaA) f.pares = q.colunaA.map(a => ({ a: a.t, b: (q.colunaB.find(b => b.k === q.gabarito[a.k]) || {}).t || "" }));
  if (q.itens) f.itens = q.gabarito.map(k => (q.itens.find(i => i.k === k) || {}).t || "");
  if (q.grafico) f.grafico = JSON.parse(JSON.stringify(q.grafico));
  return f;
}
/* formulário → formato de exibição (para a pré-visualização) */
function paraPrevia(f){
  const q = { id: "previa", tipo: f.tipo, trilha: f.trilha ? +f.trilha : null, dificuldade: f.dificuldade, assunto: f.assunto, habilidade: f.habilidade, enunciado: f.enunciado || "(enunciado)", imagem: f.imagem };
  const fb = { justificativa: f.justificativa, distratores: {} };
  if (["multipla", "enem", "grafico"].includes(f.tipo)) {
    const al = f.alternativas.filter(a => a.t.trim());
    q.alternativas = al.map((a, i) => ({ k: LETRAS[i], t: a.t }));
    fb.gabarito = LETRAS[al.findIndex(a => a.correta)] || null;
    al.forEach((a, i) => { if (a.explicacao && !a.correta) fb.distratores[LETRAS[i]] = a.explicacao; });
    if (f.tipo === "grafico") q.grafico = f.grafico;
  }
  if (f.tipo === "vf") { const af = f.afirmativas.filter(a => a.t.trim()); q.afirmativas = af.map((a, i) => ({ k: ROM[i], t: a.t })); fb.gabarito = Object.fromEntries(af.map((a, i) => [ROM[i], a.v])); af.forEach((a, i) => { if (a.explicacao) fb.distratores[ROM[i]] = a.explicacao; }); }
  if (f.tipo === "associacao") { const p = f.pares.filter(x => x.a.trim() && x.b.trim()); q.colunaA = p.map((x, i) => ({ k: String(i + 1), t: x.a })); q.colunaB = p.map((x, i) => ({ k: "abcdefgh"[i], t: x.b })); fb.gabarito = Object.fromEntries(p.map((x, i) => [String(i + 1), "abcdefgh"[i]])); }
  if (f.tipo === "ordenacao") { const it = f.itens.filter(x => x.trim()); q.itens = it.map((t, i) => ({ k: "abcdefgh"[i], t })); fb.gabarito = q.itens.map(i => i.k); }
  if (f.tipo === "discursiva") fb.esperado = f.esperado;
  return { q, fb };
}

async function construtorQuestao(el, ctx, id){
  let f = vazioQ();
  if (id && id !== "nova") {
    const b = await api("banco_prof");
    const q = b.minhas.find(x => x.id === id);
    if (!q) throw new Error("Questão não encontrada entre as suas.");
    f = paraForm(q);
  }
  el.innerHTML = `
  <section class="painel">${voltar}
    <span class="selo lar">❓ Construtor de questões</span>
    <h1>${f.id ? `Editar questão ${esc(f.id)}` : "Nova questão"}</h1>
    <p class="muted">Use <code>&lt;sub&gt;</code> e <code>&lt;sup&gt;</code> para índices (ex.: ²³⁵U pode ser escrito com os próprios símbolos ou como &lt;sup&gt;235&lt;/sup&gt;U), <code>&lt;b&gt;</code> e <code>&lt;i&gt;</code>. O gabarito fica só no servidor.</p>
    <form id="fq" novalidate>
      <div class="form-grade">
        <label class="campo"><span>Formato</span><select name="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label class="campo"><span>Trilha</span><select name="trilha"><option value="">Nenhuma</option>${TRILHAS.map(t => `<option value="${t.n}">${t.n}. ${esc(t.titulo)}</option>`).join("")}</select></label>
        <label class="campo"><span>Dificuldade</span><select name="dificuldade">${Object.entries(DIFICULDADES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label class="campo"><span>Assunto científico</span><input name="assunto" maxlength="120" placeholder="Ex.: meia-vida"></label>
        <label class="campo"><span>Competência (opcional)</span><input name="competencia" maxlength="60" placeholder="Ex.: CE 1 (BNCC)"></label>
        <label class="campo"><span>Habilidade (opcional)</span><input name="habilidade" maxlength="30" placeholder="Ex.: EM13CNT103"></label>
        <label class="campo"><span>XP no primeiro acerto</span><input name="xp" type="number" min="5" max="100"></label>
      </div>
      <label class="campo"><span>Enunciado</span><textarea name="enunciado" rows="5" maxlength="4000"></textarea></label>
      <label class="campo"><span>Imagem (opcional, link https://)</span><input name="imagem" type="url" maxlength="500" placeholder="https://…"></label>
      <div id="qPartes"></div>
      <label class="campo" id="campoJust"><span>Justificativa pedagógica (por que a resposta está certa)</span><textarea name="justificativa" rows="4" maxlength="3000"></textarea></label>
      <label class="linha-ck"><input type="checkbox" name="publicada"> Publicada (visível para praticar nas suas turmas e para usar em avaliações)</label>
      <div class="btns"><button type="button" class="btn" id="qPrevia">👁️ Pré-visualizar</button><button type="submit" class="btn pri grande">💾 Salvar questão</button></div>
    </form>
  </section>
  <section class="painel" id="qPreviaBox" hidden><h2>Pré-visualização (como o estudante vê, seguida da correção)</h2><div id="qPreviaQ"></div></section>`;
  const fq = $("#fq", el);
  ["tipo", "trilha", "dificuldade", "assunto", "competencia", "habilidade", "xp", "enunciado", "imagem", "justificativa"].forEach(k => fq.elements[k].value = f[k] ?? "");
  fq.elements.publicada.checked = !!f.publicada;

  function lerTopo(){ ["tipo", "trilha", "dificuldade", "assunto", "competencia", "habilidade", "xp", "enunciado", "imagem", "justificativa"].forEach(k => f[k] = fq.elements[k].value); f.publicada = fq.elements.publicada.checked; }
  const linha = (tag, corpo, i, total, min, max) => `<div class="item-edit" data-i="${i}"><span class="tag">${tag}</span><div>${corpo}</div><span class="btns" style="margin:0">${total > min ? `<button type="button" class="btn peq perigo" data-rm="${i}" aria-label="Remover ${tag}">✕</button>` : ""}</span></div>`;
  function partes(){
    const t = f.tipo; let h = "";
    if (["multipla", "enem", "grafico"].includes(t)) {
      if (t === "grafico") h += `<fieldset class="bloco"><legend><b>Gráfico</b></legend><div class="form-grade">
        <label class="campo"><span>Título</span><input data-g="titulo" value="${esc(f.grafico.titulo)}" maxlength="100"></label>
        <label class="campo"><span>Eixo x (com unidade)</span><input data-g="eixoX" value="${esc(f.grafico.eixoX)}" maxlength="40"></label>
        <label class="campo"><span>Eixo y (com unidade)</span><input data-g="eixoY" value="${esc(f.grafico.eixoY)}" maxlength="40"></label></div>
        <label class="campo"><span>Pontos: um por linha, no formato x;y (2 a 20 pontos)</span><textarea data-g="pontos" rows="5">${esc(f.grafico.pontos.map(p => `${p.x};${p.y}`).join("\n"))}</textarea></label></fieldset>`;
      h += `<h3>Alternativas (marque a correta)</h3><div class="itens-edit">${f.alternativas.map((a, i) => linha(LETRAS[i], `
        <label class="linha-ck"><input type="radio" name="correta" value="${i}" ${a.correta ? "checked" : ""}> Correta</label>
        <textarea data-k="t" placeholder="Texto da alternativa ${LETRAS[i]}" maxlength="600">${esc(a.t)}</textarea>
        <input data-k="explicacao" placeholder="${a.correta ? "(a correta é explicada na justificativa)" : "Por que está errada? (análise do distrator, opcional)"}" value="${esc(a.explicacao)}" maxlength="600" style="margin-top:6px">`, i, f.alternativas.length, 2)).join("")}</div>
        ${f.alternativas.length < 5 ? `<button type="button" class="btn peq" data-add="alternativas">＋ Alternativa</button>` : ""}`;
    }
    if (t === "vf") h += `<h3>Afirmativas</h3><div class="itens-edit">${f.afirmativas.map((a, i) => linha(ROM[i], `
        <textarea data-k="t" placeholder="Afirmativa ${ROM[i]}" maxlength="600">${esc(a.t)}</textarea>
        <span class="btns" style="margin:6px 0 0"><label class="linha-ck"><input type="radio" name="v${i}" value="1" data-k="v" ${a.v ? "checked" : ""}> Verdadeira</label><label class="linha-ck"><input type="radio" name="v${i}" value="0" data-k="v" ${a.v ? "" : "checked"}> Falsa</label></span>
        <input data-k="explicacao" placeholder="Explicação desta afirmativa (opcional)" value="${esc(a.explicacao)}" maxlength="600">`, i, f.afirmativas.length, 2)).join("")}</div>
        ${f.afirmativas.length < 8 ? `<button type="button" class="btn peq" data-add="afirmativas">＋ Afirmativa</button>` : ""}`;
    if (t === "associacao") h += `<h3>Pares corretos (a coluna II é embaralhada automaticamente)</h3><div class="itens-edit">${f.pares.map((p, i) => linha(i + 1, `
        <input data-k="a" placeholder="Item da coluna I (ex.: Deutério)" value="${esc(p.a)}" maxlength="200">
        <textarea data-k="b" placeholder="Definição correspondente (coluna II)" maxlength="600" style="margin-top:6px">${esc(p.b)}</textarea>`, i, f.pares.length, 2)).join("")}</div>
        ${f.pares.length < 8 ? `<button type="button" class="btn peq" data-add="pares">＋ Par</button>` : ""}`;
    if (t === "ordenacao") h += `<h3>Etapas na ordem CORRETA (o estudante as recebe embaralhadas)</h3><div class="itens-edit">${f.itens.map((it, i) => linha(i + 1, `<textarea data-k="t" placeholder="Etapa ${i + 1}" maxlength="600">${esc(it)}</textarea>`, i, f.itens.length, 3)).join("")}</div>
        ${f.itens.length < 8 ? `<button type="button" class="btn peq" data-add="itens">＋ Etapa</button>` : ""}`;
    if (t === "discursiva") h += `<label class="campo"><span>Resposta esperada (conceitos que o estudante deve articular; aparece para você na correção)</span><textarea data-esperado rows="5" maxlength="3000">${esc(f.esperado)}</textarea></label>`;
    $("#qPartes", el).innerHTML = h;
    $("#campoJust", el).querySelector("span").textContent = t === "discursiva" ? "Comentário pedagógico (opcional, aparece depois da correção)" : "Justificativa pedagógica (por que a resposta está certa)";
  }
  /* lê as partes variáveis do formulário */
  function lerPartes(){
    const t = f.tipo, box = $("#qPartes", el);
    const its = $$(".item-edit", box);
    if (["multipla", "enem", "grafico"].includes(t)) {
      const c = +((box.querySelector('input[name="correta"]:checked') || {}).value ?? -1);
      f.alternativas = its.map((d, i) => ({ t: $('[data-k="t"]', d).value, explicacao: $('[data-k="explicacao"]', d).value, correta: i === c }));
      if (t === "grafico") {
        const g = k => $(`[data-g="${k}"]`, box).value;
        f.grafico = { titulo: g("titulo"), eixoX: g("eixoX"), eixoY: g("eixoY"),
          pontos: g("pontos").split(/\n+/).map(l => l.split(/[;\t]/).map(x => parseFloat(x.replace(",", ".")))).filter(p => p.length >= 2 && isFinite(p[0]) && isFinite(p[1])).map(([x, y]) => ({ x, y })) };
      }
    }
    if (t === "vf") f.afirmativas = its.map(d => ({ t: $('[data-k="t"]', d).value, v: ($('[data-k="v"]:checked', d) || {}).value === "1", explicacao: $('[data-k="explicacao"]', d).value }));
    if (t === "associacao") f.pares = its.map(d => ({ a: $('[data-k="a"]', d).value, b: $('[data-k="b"]', d).value }));
    if (t === "ordenacao") f.itens = its.map(d => $('[data-k="t"]', d).value);
    if (t === "discursiva") f.esperado = $("[data-esperado]", box).value;
  }
  partes();
  fq.elements.tipo.onchange = () => { lerPartes(); f.tipo = fq.elements.tipo.value; partes(); };
  $("#qPartes", el).addEventListener("click", e => {
    const add = e.target.closest("[data-add]"), rm = e.target.closest("[data-rm]");
    if (!add && !rm) return;
    lerPartes();
    const lista = { multipla: "alternativas", enem: "alternativas", grafico: "alternativas", vf: "afirmativas", associacao: "pares", ordenacao: "itens" }[f.tipo];
    if (add) f[lista].push(lista === "itens" ? "" : lista === "pares" ? { a: "", b: "" } : { t: "", v: true, correta: false, explicacao: "" });
    if (rm) { f[lista].splice(+rm.dataset.rm, 1); if (lista === "alternativas" && !f.alternativas.some(a => a.correta)) f.alternativas[0].correta = true; }
    partes();
  });
  $("#qPrevia", el).onclick = () => {
    lerTopo(); lerPartes();
    const { q, fb } = paraPrevia(f);
    $("#qPreviaBox", el).hidden = false;
    const ui = montarQuestao($("#qPreviaQ", el), q);
    ui.corrigir(fb, { resposta: null, correta: undefined });
    const fbBox = $("#qPreviaQ [data-fb] h4", el); if (fbBox) fbBox.textContent = "Gabarito e justificativa";
    const p = $("#qPreviaQ [data-fb] p", el); if (p && p.textContent === "Questão deixada em branco.") p.remove();
    $("#qPreviaBox", el).scrollIntoView({ behavior: "smooth", block: "start" });
  };
  fq.onsubmit = async e => {
    e.preventDefault();
    lerTopo(); lerPartes();
    const corpo = { ...f, trilha: f.trilha || null, xp: +f.xp || 25 };
    try { const r = await api("questao_salvar", corpo); toast(`💾 Questão ${esc(r.id)} salva.`, "ok"); location.hash = "#/professor"; } catch (er) { msgErro(er); }
  };
  return {};
}

/* =================== construtor de avaliações =================== */
async function construtorAvaliacao(el, ctx, id){
  const [p, b] = await Promise.all([api("prof"), api("banco_prof")]);
  const banco = [...b.minhas.filter(q => q.publicada), ...b.institucionais];
  const turmaUrl = new URLSearchParams(location.hash.split("?")[1] || "").get("turma");
  let a = { id: null, titulo: "", descricao: "", turma_id: turmaUrl ? +turmaUrl : (p.turmas[0] ? p.turmas[0].id : ""), tempo_min: "", tentativas: 1, mostrar_gabarito: true, publicada: true, prazo: "", questoes: [] };
  if (id && id !== "nova" && !id.startsWith("nova")) {
    const x = p.avaliacoes.find(v => v.id === id);
    if (!x) throw new Error("Avaliação não encontrada entre as suas.");
    a = { ...x, tempo_min: x.tempo_min || "", prazo: x.prazo ? x.prazo.slice(0, 16).replace(" ", "T") : "" };
  }
  if (!p.turmas.length && !ctx.ehAdmin()) {
    el.innerHTML = `<section class="painel">${voltar}<h1>Nova avaliação</h1><p>Crie uma turma primeiro: a avaliação é aplicada aos estudantes de uma turma.</p></section>`;
    return {};
  }
  el.innerHTML = `
  <section class="painel">${voltar}
    <span class="selo lar">📝 Avaliação</span>
    <h1>${a.id ? "Editar avaliação" : "Nova avaliação"}</h1>
    <form id="fa" novalidate>
      <div class="form-grade">
        <label class="campo"><span>Título</span><input name="titulo" maxlength="140" required></label>
        <label class="campo"><span>Turma</span><select name="turma_id">${ctx.ehAdmin() ? `<option value="">Sem turma (aberta a todos)</option>` : ""}${p.turmas.map(t => `<option value="${t.id}">${esc(t.nome)} (${esc(t.codigo)})</option>`).join("")}</select></label>
        <label class="campo"><span>Tempo-limite em minutos (vazio = livre)</span><input name="tempo_min" type="number" min="1" max="600"></label>
        <label class="campo"><span>Tentativas por estudante (0 = ilimitadas)</span><input name="tentativas" type="number" min="0" max="10"></label>
        <label class="campo"><span>Prazo (opcional)</span><input name="prazo" type="datetime-local"></label>
      </div>
      <label class="campo"><span>Orientações aos estudantes</span><textarea name="descricao" rows="3" maxlength="600"></textarea></label>
      <label class="linha-ck"><input type="checkbox" name="mostrar_gabarito"> Mostrar gabarito e justificativas depois do envio</label>
      <label class="linha-ck"><input type="checkbox" name="publicada"> Publicada (desmarque para deixar como rascunho)</label>
      <p class="dica">Quem ativou “mais tempo” no botão ♿ recebe automaticamente 50% a mais no cronômetro.</p>
      <h2>Questões escolhidas <span id="aTot" class="selo cinza"></span></h2>
      <ol id="aSel" class="ordem"></ol>
      <details open><summary><b>Adicionar questões do banco</b></summary>
        <div class="form-grade" style="margin-top:8px">
          <label class="campo"><span>Trilha</span><select id="aTr"><option value="">Todas</option>${TRILHAS.map(t => `<option value="${t.n}">${t.n}. ${esc(t.titulo)}</option>`).join("")}</select></label>
          <label class="campo"><span>Formato</span><select id="aTp"><option value="">Todos</option>${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
          <label class="campo"><span>Buscar</span><input id="aBusca" type="search"></label>
        </div>
        <div id="aBanco"></div>
      </details>
      <div class="btns"><button type="submit" class="btn pri grande">💾 Salvar avaliação</button>${a.id ? `<button type="button" class="btn perigo" id="aExcluir">Excluir avaliação</button>` : ""}</div>
    </form>
  </section>`;
  const fa = $("#fa", el);
  ["titulo", "descricao", "tempo_min", "tentativas", "prazo"].forEach(k => fa.elements[k].value = a[k] ?? "");
  fa.elements.turma_id.value = a.turma_id ?? "";
  fa.elements.mostrar_gabarito.checked = !!a.mostrar_gabarito; fa.elements.publicada.checked = !!a.publicada;
  let sel = a.questoes.map(x => ({ q: x.q, pontos: x.pontos }));
  const achar = qid => banco.find(q => q.id === qid);
  function desenharSel(){
    $("#aTot", el).textContent = `${sel.length} questão(ões) · ${num(sel.reduce((s, x) => s + (+x.pontos || 0), 0), 2)} pontos`;
    $("#aSel", el).innerHTML = sel.length ? sel.map((x, i) => { const q = achar(x.q); return `<li><span><b>${esc(x.q)}</b> · ${q ? `${esc(q.assunto)} · ${esc(TIPOS[q.tipo])}` : "<i>questão indisponível</i>"}
      <label style="display:inline-flex;gap:4px;align-items:center;margin-left:6px">pontos <input type="number" min="0.1" max="100" step="0.1" value="${x.pontos}" data-pts="${i}" style="width:80px"></label></span>
      <span class="mov"><button type="button" data-up="${i}" aria-label="Subir" ${i ? "" : "disabled"}>↑</button><button type="button" data-dn="${i}" aria-label="Descer" ${i < sel.length - 1 ? "" : "disabled"}>↓</button><button type="button" data-x="${i}" aria-label="Tirar a questão ${esc(x.q)}">✕</button></span></li>`; }).join("")
      : `<li style="display:block" class="vazio">Escolha questões abaixo.</li>`;
    desenharBanco();
  }
  function desenharBanco(){
    const tr = $("#aTr", el).value, tp = $("#aTp", el).value, bu = $("#aBusca", el).value.trim().toLowerCase();
    const qs = banco.filter(q => !sel.some(x => x.q === q.id) && (!tr || String(q.trilha) === tr) && (!tp || q.tipo === tp) && (!bu || (q.assunto + " " + semTags(q.enunciado)).toLowerCase().includes(bu)));
    $("#aBanco", el).innerHTML = qs.slice(0, 80).map(q => `<div class="q-linha"><span class="selo ${q.autor === "NÚCLEO LAB" ? "" : "lar"}">${esc(q.id)}</span><p><b>${esc(q.assunto)}</b> · ${esc(TIPOS[q.tipo])} · ${esc(DIFICULDADES[q.dificuldade] || "")}<br><small class="fraco">${esc(semTags(q.enunciado).slice(0, 140))}…</small></p><button type="button" class="btn peq pri" data-add="${esc(q.id)}">＋ Incluir</button></div>`).join("") || `<p class="vazio">Nenhuma questão disponível com esses filtros.</p>`;
  }
  $("#aSel", el).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.up) { const i = +b.dataset.up; [sel[i - 1], sel[i]] = [sel[i], sel[i - 1]]; }
    if (b.dataset.dn) { const i = +b.dataset.dn; [sel[i + 1], sel[i]] = [sel[i], sel[i + 1]]; }
    if (b.dataset.x) sel.splice(+b.dataset.x, 1);
    desenharSel();
  });
  $("#aSel", el).addEventListener("input", e => { const i = e.target.dataset.pts; if (i !== undefined) { sel[+i].pontos = +e.target.value || 1; $("#aTot", el).textContent = `${sel.length} questão(ões) · ${num(sel.reduce((s, x) => s + (+x.pontos || 0), 0), 2)} pontos`; } });
  $("#aBanco", el).addEventListener("click", e => { const b = e.target.closest("[data-add]"); if (b) { sel.push({ q: b.dataset.add, pontos: 1 }); desenharSel(); toast(`Questão ${esc(b.dataset.add)} incluída.`, "info", 1800); } });
  $$("#aTr,#aTp", el).forEach(s => s.onchange = desenharBanco); $("#aBusca", el).oninput = desenharBanco;
  desenharSel();
  fa.onsubmit = async e => {
    e.preventDefault();
    const el_ = fa.elements;
    const corpo = { id: a.id, titulo: el_.titulo.value, descricao: el_.descricao.value, turma_id: el_.turma_id.value ? +el_.turma_id.value : null, tempo_min: el_.tempo_min.value ? +el_.tempo_min.value : null,
      tentativas: +el_.tentativas.value || 0, prazo: el_.prazo.value ? el_.prazo.value.replace("T", " ") + ":00" : null, mostrar_gabarito: el_.mostrar_gabarito.checked, publicada: el_.publicada.checked, questoes: sel };
    try { await api("avaliacao_salvar", corpo); toast("💾 Avaliação salva.", "ok"); location.hash = "#/professor"; } catch (er) { msgErro(er); }
  };
  const bx = $("#aExcluir", el);
  if (bx) bx.onclick = async () => {
    if (!(await confirmar("Excluir avaliação?", "<p>A avaliação e <b>todas as tentativas e notas</b> dos estudantes serão apagadas.</p>", "Excluir tudo"))) return;
    try { await api("avaliacao_excluir", { id: a.id }); location.hash = "#/professor"; } catch (er) { msgErro(er); }
  };
  return {};
}

/* =================== resultados e correção =================== */
async function resultados(el, ctx, id){
  const r = await api("avaliacao_resultados", null, `&id=${encodeURIComponent(id)}`);
  const a = r.avaliacao;
  const notas = r.tentativas.filter(t => t.maximo).map(t => 100 * t.nota / t.maximo);
  const media = notas.length ? Math.round(notas.reduce((s, x) => s + x, 0) / notas.length) : null;
  el.innerHTML = `
  <section class="painel">${voltar}
    <span class="selo lar">📊 Resultados</span>
    <h1>${esc(a.titulo)}</h1>
    <p class="muted">${a.turma ? `Turma ${esc(a.turma)} · ` : ""}${a.questoes.length} questões${a.tempo_min ? ` · ${a.tempo_min} min` : ""}</p>
    <div class="kpis"><div class="kpi"><span>Envios</span><b>${r.tentativas.length}</b></div><div class="kpi cian"><span>Média</span><b>${media !== null ? media + "%" : "—"}</b></div><div class="kpi lar"><span>Discursivas a corrigir</span><b>${r.pendentes.length}</b></div></div>
    <div class="btns"><a class="btn peq" href="#/professor/avaliacao/${esc(a.id)}">✏️ Editar</a><button type="button" class="btn peq" id="rCsv">⬇️ Notas (CSV)</button></div>
  </section>
  ${r.pendentes.length ? `<section class="painel"><h2>✍️ Correção das discursivas</h2><div id="rPend">${r.pendentes.map(p => `
    <form class="questao" data-r="${p.resposta_id}"><p class="q-meta"><span class="selo">${esc(p.aluno)}</span><span class="selo cinza">${esc(p.questao)}</span></p>
      <div class="q-enun">${rico(p.enunciado)}</div>
      ${p.esperado ? `<details><summary>Resposta esperada</summary><p>${rico(p.esperado)}</p></details>` : ""}
      <div class="bloco"><b>Resposta do estudante:</b><p style="white-space:pre-wrap">${esc(p.texto || "(em branco)")}</p></div>
      <div class="form-grade"><label class="campo"><span>Pontos (0 a ${num(p.maximo, 2)})</span><input type="number" name="pontos" min="0" max="${p.maximo}" step="0.1" required></label>
      <label class="campo"><span>Comentário para o estudante</span><input name="comentario" maxlength="1000"></label></div>
      <button class="btn pri" type="submit">Salvar correção</button></form>`).join("")}</div></section>` : ""}
  <section class="painel">
    <h2>Notas</h2>
    ${r.tentativas.length ? `<div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Estudante</th><th scope="col">Nota</th><th scope="col">Tempo</th><th scope="col">Enviada em</th><th scope="col"></th></tr></thead><tbody>
      ${r.tentativas.map(t => `<tr><td>${esc(t.aluno)}</td><td>${num(t.nota, 2)} / ${num(t.maximo, 2)}${t.pendentes ? ` <small class="fraco">(${t.pendentes} a corrigir)</small>` : ""}</td><td>${t.tempo_s !== null ? tempoTxt(t.tempo_s) : "—"}${t.fora_do_tempo ? ` <span class="selo cinza">fora do tempo</span>` : ""}</td><td>${dataTxt(t.enviada_em)}</td><td><a href="#/resultado/${t.id}">Ver respostas</a></td></tr>`).join("")}</tbody></table></div>`
      : `<p class="vazio">Nenhum envio ainda.</p>`}
    <h2>Desempenho por questão</h2>
    ${barras(r.questoes.map(q => ({ rotulo: `${q.id} · ${q.assunto}`, valor: q.stats ? q.stats.media : null, extra: q.stats ? `(${q.stats.n})` : "" })), { vazio: "Sem respostas ainda." })}
    <p class="dica">Média de aproveitamento em cada questão (créditos parciais incluídos). Questões com média baixa indicam temas para retomar em aula.</p>
  </section>`;
  $$("#rPend form", el).forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    try { await api("corrigir", { resposta_id: +f.dataset.r, pontos: +String(f.elements.pontos.value).replace(",", "."), comentario: f.elements.comentario.value }); toast("Correção salva.", "ok"); resultados(el, ctx, id); }
    catch (er) { msgErro(er); }
  });
  $("#rCsv", el).onclick = () => {
    const linhas = [["Estudante", "Nota", "Máximo", "Percentual", "A corrigir", "Tempo (s)", "Fora do tempo", "Enviada em"],
      ...r.tentativas.map(t => [t.aluno, t.nota, t.maximo, t.maximo ? Math.round(100 * t.nota / t.maximo) : "", t.pendentes, t.tempo_s ?? "", t.fora_do_tempo ? "sim" : "não", t.enviada_em])];
    const csv = "﻿" + linhas.map(l => l.map(celula).join(";")).join("\r\n");
    baixar(new Blob([csv], { type: "text/csv;charset=utf-8" }), `nucleolab-${a.id}-notas.csv`);
  };
  return {};
}
