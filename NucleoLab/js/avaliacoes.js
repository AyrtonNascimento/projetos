/* =========================================================
   NÚCLEO LAB · avaliações: lista, aplicação (com cronômetro opcional) e resultado.
   A nota é calculada no servidor; o cronômetro conta do servidor (recarregar a página não zera).
   Tempo extra de 50% para quem marcou "mais tempo" no botão ♿.
   ========================================================= */
import { $, $$, esc, api, num, tempoTxt, dataTxt, celebrar, msgErro, toast, confirmar, anunciar, legendaSom } from "./util.js?v=20261220b";
import { montarQuestao } from "./questoes.js?v=20261220b";

export async function montar(el, ctx, args, nome){
  el.innerHTML = `<section class="painel"><p class="muted">Carregando…</p></section>`;
  await ctx.pronto();
  if (nome === "avaliacao" && args[0]) return detalhe(el, ctx, args[0]);
  if (nome === "resultado" && args[0]) return resultado(el, ctx, args[0]);
  return lista(el, ctx);
}

/* ---------- lista ---------- */
async function lista(el, ctx){
  await ctx.recarregar();
  const avs = ctx.S.avaliacoes || [];
  const cartao = a => `<article class="cartao">
    <h3>${esc(a.titulo)}</h3>
    <p class="muted">${esc(a.descricao || "")}</p>
    <p class="q-meta"><span class="selo cinza">${a.n} questões · ${num(a.pontos, 2)} pontos</span>
      <span class="selo cinza">${a.tempo_min ? `⏱️ ${a.tempo_min} min` : "sem limite de tempo"}</span>
      ${a.turma ? `<span class="selo lar">Turma: ${esc(a.turma)}</span>` : `<span class="selo">NÚCLEO LAB</span>`}
      ${a.prazo ? `<span class="selo cinza">até ${dataTxt(a.prazo)}</span>` : ""}
      ${a.feitas ? `<span class="selo ok">feita ${a.feitas}× · melhor ${a.melhor ?? "—"}%</span>` : ""}
      ${a.pendentes ? `<span class="selo cinza">${a.pendentes} aguardando correção</span>` : ""}</p>
    <p><a class="btn ${a.feitas ? "" : "pri"}" href="#/avaliacao/${esc(a.id)}">${a.feitas ? "Ver e refazer" : "Começar"}</a></p></article>`;
  el.innerHTML = `
  <section class="painel">
    <span class="selo">📝 Avaliações</span>
    <h1>Avaliações</h1>
    <p class="muted">A avaliação diagnóstica do NÚCLEO LAB está aberta para todos. As outras aparecem quando você entra na turma de um professor (use o código da turma no <a href="#/painel">seu painel</a>).</p>
    <div class="grade duas">${avs.map(cartao).join("") || `<p class="vazio">Nenhuma avaliação disponível.</p>`}</div>
  </section>`;
  return {};
}

/* ---------- detalhe + aplicação ---------- */
async function detalhe(el, ctx, id){
  let d;
  try { d = await api("avaliacao", null, `&id=${encodeURIComponent(id)}`); } catch (e) { el.innerHTML = `<section class="painel"><h1>Avaliação</h1><p class="vazio">${esc(e.message)}</p><p><a class="btn" href="#/avaliacoes">← Avaliações</a></p></section>`; return {}; }
  const a = d.avaliacao;
  const restam = a.tentativas > 0 ? Math.max(0, a.tentativas - a.feitas) : null;
  const encerrada = a.prazo && new Date(a.prazo.replace(" ", "T")) < new Date();
  const fator = window.GEPTEC_A11Y && GEPTEC_A11Y.tem && GEPTEC_A11Y.tem("tempo");
  el.innerHTML = `
  <section class="painel">
    <p><a href="#/avaliacoes">← Avaliações</a></p>
    <span class="selo">📝 ${a.turma ? `Turma ${esc(a.turma)} · Prof. ${esc(a.autor)}` : "NÚCLEO LAB"}</span>
    <h1>${esc(a.titulo)}</h1>
    <p>${esc(a.descricao || "")}</p>
    <div class="kpis">
      <div class="kpi"><span>Questões</span><b>${a.n}</b></div>
      <div class="kpi"><span>Pontos</span><b>${num(a.pontos, 2)}</b></div>
      <div class="kpi"><span>Tempo</span><b>${a.tempo_min ? `${a.tempo_min} min` : "livre"}</b>${a.tempo_min && fator ? `<small>+50% (ajuste de acessibilidade)</small>` : ""}</div>
      <div class="kpi"><span>Tentativas</span><b>${restam === null ? "ilimitadas" : `${restam} restante(s)`}</b></div>
    </div>
    ${a.tempo_min ? `<p class="dica">⏱️ O cronômetro começa quando você clicar em Começar e continua contando se você sair da página. ${fator ? "" : "Se precisar de mais tempo por acessibilidade, ative “mais tempo” no botão ♿ antes de começar."}</p>` : ""}
    <p class="btns">${encerrada ? `<span class="selo cinza">Prazo encerrado</span>` : restam === 0 ? `<span class="selo cinza">Você usou todas as tentativas</span>` : `<button type="button" class="btn pri grande" id="avComecar">▶ Começar</button>`}</p>
    ${d.minhas.length ? `<h2>Minhas tentativas</h2><div class="tabela-box"><table class="tab"><thead><tr><th scope="col">Enviada em</th><th scope="col">Nota</th><th scope="col">XP</th><th scope="col"></th></tr></thead><tbody>
      ${d.minhas.map(t => `<tr><td>${dataTxt(t.enviada_em)}</td><td>${num(t.nota, 2)} / ${num(t.maximo, 2)}${t.pendentes ? ` <small class="fraco">(${t.pendentes} pendente)</small>` : ""}</td><td>+${t.xp}</td><td><a href="#/resultado/${t.id}">Ver correção</a></td></tr>`).join("")}</tbody></table></div>` : ""}
  </section>
  <div id="avApl"></div>`;
  let parar = null;
  const bt = $("#avComecar", el);
  if (bt) bt.onclick = async () => {
    bt.disabled = true;
    try { const r = await api("iniciar", { id: a.id }); parar = aplicar(el, ctx, r); }
    catch (e) { msgErro(e); bt.disabled = false; }
  };
  return { desmontar(){ parar && parar(); } };
}

function aplicar(el, ctx, ini){
  const chave = "nl_av_" + ini.tentativa_id;
  let respostas = {};
  try { respostas = JSON.parse(localStorage.getItem(chave) || "{}"); } catch (e) {}
  const Q = ini.questoes; let i = 0, ui = null, enviando = false;
  const fim = ini.restante_s !== null ? Date.now() + ini.restante_s * 1000 : null;
  el.innerHTML = `
  <section class="painel">
    <h1>${esc(ini.titulo)}</h1>
    ${fim ? `<p><span class="cronometro" id="avCrono" role="timer" aria-live="off">⏱️ <span></span></span>${ini.mais_tempo ? ` <small class="fraco">com 50% de tempo extra</small>` : ""}</p>` : ""}
    <nav class="navq" id="avNav" aria-label="Ir para a questão"></nav>
    <div id="avQ"></div>
    <div class="btns">
      <button type="button" class="btn" id="avAnt">← Anterior</button>
      <button type="button" class="btn" id="avProx">Próxima →</button>
      <button type="button" class="btn ok grande" id="avEnviar">✔ Enviar avaliação</button>
    </div>
    <p class="dica">Suas respostas ficam guardadas neste aparelho até o envio.</p>
  </section>`;
  const guardar = () => { if (ui) { const v = ui.valor(); if (v === null) delete respostas[Q[i].id]; else respostas[Q[i].id] = v; } try { localStorage.setItem(chave, JSON.stringify(respostas)); } catch (e) {} nav(); };
  function nav(){
    $("#avNav", el).innerHTML = Q.map((q, k) => `<button type="button" data-i="${k}" class="${q.id in respostas ? "resp" : ""}" aria-current="${k === i}" aria-label="Questão ${k + 1}${q.id in respostas ? ", respondida" : ""}">${k + 1}</button>`).join("");
  }
  function mostrar(k){
    if (ui) guardar();
    i = k;
    ui = montarQuestao($("#avQ", el), Q[i], { numero: i + 1, total: Q.length, resposta: respostas[Q[i].id] ?? null, aoMudar: guardar });
    $("#avAnt", el).disabled = i === 0; $("#avProx", el).disabled = i === Q.length - 1;
    nav();
  }
  $("#avNav", el).addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) { mostrar(+b.dataset.i); $("#avQ h3", el).focus?.(); } });
  $("#avAnt", el).onclick = () => i > 0 && mostrar(i - 1);
  $("#avProx", el).onclick = () => i < Q.length - 1 && mostrar(i + 1);
  async function enviar(auto = false){
    if (enviando) return;
    guardar();
    const faltam = Q.filter(q => !(q.id in respostas)).length;
    if (!auto && faltam && !(await confirmar("Enviar a avaliação?", `<p>Você deixou <b>${faltam}</b> questão(ões) em branco. Depois de enviar não dá para mudar.</p>`, "Enviar assim mesmo"))) return;
    enviando = true; $("#avEnviar", el).disabled = true;
    try {
      const r = await api("enviar", { tentativa_id: ini.tentativa_id, respostas });
      try { localStorage.removeItem(chave); } catch (e) {}
      pararCrono();
      celebrar(r);
      legendaSom("[avaliação enviada]");
      history.replaceState(null, "", `#/resultado/${r.tentativa.id}`);
      desenharResultado(el, r);
      ctx.recarregar();
    } catch (e) { msgErro(e); enviando = false; $("#avEnviar", el).disabled = false; }
  }
  $("#avEnviar", el).onclick = () => enviar(false);
  let tm = null; const avisos = new Set();
  function tick(){
    const s = Math.max(0, Math.round((fim - Date.now()) / 1000));
    const c = $("#avCrono", el); if (!c) return;
    $("span", c).textContent = tempoTxt(s) + " restantes";
    c.classList.toggle("pouco", s <= 60);
    [300, 60].forEach(lim => { if (s <= lim && s > 0 && !avisos.has(lim)) { avisos.add(lim); anunciar(`Faltam ${lim / 60} minuto${lim > 60 ? "s" : ""}.`); toast(`⏱️ Faltam ${tempoTxt(s)}.`, "info"); } });
    if (s <= 0) { pararCrono(); toast("⏱️ O tempo acabou. Enviando suas respostas…", "info"); enviar(true); }
  }
  const pararCrono = () => { if (tm) clearInterval(tm); tm = null; };
  if (fim) { tick(); tm = setInterval(tick, 1000); }
  mostrar(0);
  el.scrollIntoView({ block: "start" });
  return () => { guardar(); pararCrono(); };
}

/* ---------- resultado ---------- */
async function resultado(el, ctx, tid){
  try { desenharResultado(el, await api("resultado", null, `&tentativa=${encodeURIComponent(tid)}`)); }
  catch (e) { el.innerHTML = `<section class="painel"><h1>Resultado</h1><p class="vazio">${esc(e.message)}</p></section>`; }
  return {};
}
function desenharResultado(el, r){
  const t = r.tentativa, pct = t.maximo ? Math.round(100 * t.nota / t.maximo) : 0;
  el.innerHTML = `
  <section class="painel">
    <p><a href="#/avaliacao/${esc(t.avaliacao)}">← Voltar à avaliação</a></p>
    <span class="selo">📊 Resultado</span>
    <h1>${esc(t.titulo)}</h1>
    ${r.aluno ? `<p><b>Estudante:</b> ${esc(r.aluno)}</p>` : ""}
    <div class="kpis">
      <div class="kpi ${pct >= 70 ? "ok" : pct >= 50 ? "lar" : ""}"><span>Nota</span><b>${num(t.nota, 2)} / ${num(t.maximo, 2)}</b><small>${pct}% ${t.pendentes ? "(parcial)" : ""}</small></div>
      <div class="kpi"><span>Aguardando o professor</span><b>${t.pendentes}</b><small>questões discursivas</small></div>
      <div class="kpi cian"><span>XP ganho</span><b>+${t.xp}</b></div>
      <div class="kpi"><span>Tempo</span><b>${t.tempo_s !== null ? tempoTxt(t.tempo_s) : "—"}</b>${t.fora_do_tempo ? `<small>enviada depois do limite</small>` : ""}</div>
    </div>
    ${r.gabarito_liberado ? "" : `<p class="dica">O professor ainda não liberou o gabarito: você vê o que acertou, mas não a resposta certa.</p>`}
    <div class="btns"><button type="button" class="btn peq" onclick="print()">🖨️ Imprimir ou salvar em PDF</button></div>
  </section>
  <section class="painel" id="resItens"></section>`;
  const box = $("#resItens", el);
  r.itens.forEach((it, k) => {
    const d = document.createElement("div"); box.appendChild(d);
    const ui = montarQuestao(d, it, { numero: k + 1, total: r.itens.length, resposta: it.resposta });
    ui.corrigir(it.feedback || null, { correta: it.correta, fracao: it.maximo ? (it.pontos ?? 0) / it.maximo : null, pontos: it.pontos, maximo: it.maximo, comentario: it.comentario, resposta: it.resposta });
  });
}
