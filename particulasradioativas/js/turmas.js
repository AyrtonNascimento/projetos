/* RadioLab 3D · Turmas (V9.0, seção 32). #/turmas (entrar, tarefas, as que conduzo, pedido de professor) · #/turmas/<id> (acompanhamento, só de quem conduz)
   Adaptado de dadosoxigenados/js/turmas.js. O servidor (api/radiolab-turmas.php) decide quem é professor: o perfil segue o pedido
   aprovado pelo administrador, e quem já foi aprovado em outro projeto do GEPTEC não precisa pedir de novo. Esconder um botão aqui
   não dá acesso a nada: toda ação é conferida lá. */
import { $, $$, esc, api, toast, msgErro, confirmar, baixar } from "../../geometriamolecular/js/util.js";
import { MUNDOS, UNIDADES } from "./jornada/indice.js";
import { EXPERIMENTOS } from "./lab/experimentos.js";
import { INVESTIGACOES } from "./lab/investigacoes.js";
import { MUNDO } from "./lab/mundoreal.js";
import { TEMAS } from "./banco/temas.js";
import { TRILHAS } from "./blocos.js";
import { resumoUnidade } from "./unidade.js";
import { deResumo, indicadores } from "./painel.js";
import { dataBR, AJ } from "./aovivo.js";

const chamar = (acao, corpo, extra) => api(acao, corpo, "radiolab-turmas.php", extra);
const nomeT = id => (TRILHAS.find(t => t.id === id) || TRILHAS[1]).nome;
/* tipo: [rótulo, endereço, feita?(progresso, ref), opções] */
const TIPO = {
  unidade: ["Unidade da Jornada", r => `#/unidade/${r}`, (P, r) => resumoUnidade(P.unidades[r]).feita, () => MUNDOS.map(m => [`Mundo ${m.n}: ${m.t}`, UNIDADES.filter(u => u.m === m.n).map(u => [u.id, u.t])])],
  experimento: ["Experimento do Laboratório", r => `#/laboratorio/${r}`, (P, r) => (P.cq.exp || []).includes(r), () => [["Laboratório Virtual", EXPERIMENTOS.map(x => [x.id, x.t])]]],
  investigacao: ["Investigação", r => `#/investigar/${r}`, (P, r) => (P.cq.inv || []).includes(r), () => [["Investigações", INVESTIGACOES.map(x => [x.id, x.t])]]],
  mundo: ["Mundo Real", r => `#/mundoreal/${r}`, (P, r) => (P.cq.tema || []).includes(r), () => [["Mundo Real", MUNDO.map(x => [x.id, x.t])]]],
  nuclideo: ["Nuclídeo para explorar", r => `#/nuclideo/${r}`, (P, r) => (P.vistas || []).includes(r), null],
  questoes: ["Exercícios de um tema", () => "#/questoes/praticar", null, () => [["Temas do banco", TEMAS.map(t => [t.id, t.t])]]],
  link: ["Material com link", r => r, null, null]
};
const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

export async function montar(el, ctx, [id]){
  return id && /^\d+$/.test(id) ? turma(el, ctx, +id) : lista(el, ctx);
}

async function lista(el, ctx){
  el.innerHTML = `<div class="cab"><h1>Turmas</h1><p>Entre com o código de quem dá a aula. As tarefas aparecem aqui e ficam marcadas sozinhas quando você termina.</p></div><div id="tuX"><p class="carregando">Carregando as turmas…</p></div>`;
  let R; try { R = await chamar("eu"); } catch (e) { if ($("#tuX")) $("#tuX").innerHTML = `<p class="vazio">${esc(e.message)}</p>${e.status === 401 ? `<p>Entre com a sua conta para usar as turmas.</p>` : ""}`; return; }
  const X = $("#tuX"), P = ctx.progresso.dados; if (!X) return;
  const de = async (a, c, ok) => { try { const r = await chamar(a, c); if (ok) toast(ok(r), "ok"); await lista(el, ctx); } catch (e) { msgErro(e); } };
  const tarefa = t => { const [rot, end, f] = TIPO[t.tipo] || TIPO.link, ok = f && f(P, t.ref), atras = t.prazo && !ok && f && t.prazo < hoje();
    return `<li class="${ok ? "ok" : ""}"><a href="${esc(end(t.ref))}" ${t.tipo === "link" ? `target="_blank" rel="noopener noreferrer"` : ""} ${t.tipo === "questoes" ? `data-tema="${esc(t.ref)}"` : ""}><b>${esc(t.titulo)}</b><small>${rot}${t.prazo ? ` · até ${dataBR(t.prazo)}` : ""}${t.recado ? ` · ${esc(t.recado)}` : ""}</small></a>${ok ? `<span class="ok">✓ feita</span>` : atras ? `<span class="dica">prazo passou</span>` : ""}</li>`; };
  X.innerHTML = `<form class="entrar" id="tuE"><label class="campo">Código da turma<input id="tuC" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234"></label><button class="btn pri gr">Entrar na turma</button></form>
    <p class="jor-nota">Ao entrar, quem dá a aula passa a ver o seu nome, as unidades, os acertos, o tempo de uso, as avaliações que você fez e os ajustes do ♿ que você usa. Não vê o texto das suas hipóteses e reflexões nem o tipo de deficiência. Você pode sair da turma quando quiser.</p>
    ${R.minhas.map(t => `<section class="painel tu-t"><header class="linha"><div><h2>${esc(t.nome)}</h2><p class="dica">${esc(t.professor)} · trilha ${esc(nomeT(t.trilha))}</p></div><button type="button" class="btn peq" data-sair="${t.id}" data-n="${esc(t.nome)}">Sair da turma</button></header>${t.tarefas.length ? `<ul class="lst pap">${t.tarefas.map(tarefa).join("")}</ul>` : `<p>Nenhuma tarefa por enquanto.</p>`}</section>`).join("")}
    ${R.papel !== "estudante" ? `<section class="av-l"><h2>Turmas que você conduz</h2>${R.conduzo.length ? `<ul class="lst">${R.conduzo.map(t => `<li><a href="#/turmas/${t.id}"><b>${esc(t.nome)}</b><small>${plural(t.alunos, "estudante", "estudantes")} · trilha ${esc(nomeT(t.trilha))}</small></a><span class="ao">Código ${t.codigo}</span></li>`).join("")}</ul>` : `<p>Crie a primeira e passe o código para a turma.</p>`}</section>
      <section class="painel av-n"><h2>Nova turma</h2><form id="tuN" class="av-f"><label class="campo">Nome<input id="tuNo" type="text" maxlength="80" placeholder="2º ano B, 2027" required></label><label class="campo">Trilha<select id="tuTr">${TRILHAS.map(t => `<option value="${t.id}" ${t.id === "medio" ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></label><button class="btn pri">Criar a turma</button></form></section>`
    : `<details class="como" ${R.pedido ? "open" : ""}><summary>Dou aula e quero criar turmas</summary>${R.pedido === "pendente" ? `<p>O seu pedido foi enviado e espera a aprovação do administrador.</p>` : `${R.pedido === "recusado" ? `<p>O pedido anterior não foi aprovado. Você pode enviar outro, com mais detalhes.</p>` : ""}<form id="tuP" class="av-f"><label class="campo">Escola ou instituição<input data-i type="text" maxlength="160" required></label><label class="campo larga">Mensagem (opcional)<input data-m type="text" maxlength="400" placeholder="Disciplina, turmas, como pretende usar"></label><button class="btn pri">Pedir o perfil de professor</button></form><p class="dica">Quem já é professor aprovado em outro projeto do GEPTEC não precisa pedir: o perfil vale aqui também.</p>`}</details>`}
    ${(R.pedidos || []).length ? `<section class="painel" style="margin-top:20px"><h2>Pedidos de perfil de professor</h2><ul class="lst pap">${R.pedidos.sort((a, b) => (b.status === "pendente") - (a.status === "pendente")).map(p => `<li><div><b>${esc(p.nome)}</b><small>${esc(p.email)} · ${esc(p.instituicao)}${p.mensagem ? ` · ${esc(p.mensagem)}` : ""} · ${dataBR(p.criado_em)} · ${p.status}</small></div>${p.status === "pendente" ? `<span class="linha"><button type="button" class="btn peq pri" data-dec="aprovado" data-u="${p.usuario_id}">Aprovar</button><button type="button" class="btn peq" data-dec="recusado" data-u="${p.usuario_id}">Recusar</button></span>` : ""}</li>`).join("")}</ul></section>` : ""}
    <p class="linha" style="margin-top:20px"><a class="btn" href="#/aovivo">Aula ao vivo</a><a class="btn" href="#/painel">Painel pedagógico</a></p>`;
  $("#tuE").onsubmit = e => { e.preventDefault(); const c = $("#tuC").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 6) return toast("O código tem 6 letras e números.", "info"); de("turma_entrar", { codigo: c }, r => `Você entrou na turma ${esc(r.turma)}.`); };
  $$("[data-tema]", X).forEach(a => a.onclick = () => sessionStorage.setItem("radiolab-bq-tema", a.dataset.tema));
  $$("[data-sair]", X).forEach(b => b.onclick = async () => { if (await confirmar("Sair da turma?", `<p>Quem conduz a turma ${esc(b.dataset.n)} deixa de ver o seu progresso. Nada do que você fez se perde.</p>`, "Sair")) de("turma_sair", { id: +b.dataset.sair }); });
  if ($("#tuN")) $("#tuN").onsubmit = async e => { e.preventDefault(); try { const r = await chamar("turma_criar", { nome: $("#tuNo").value, trilha: $("#tuTr").value }); location.hash = "#/turmas/" + r.id; } catch (x) { msgErro(x); } };
  if ($("#tuP")) $("#tuP").onsubmit = e => { e.preventDefault(); de("professor_solicitar", { instituicao: $("[data-i]", X).value, mensagem: $("[data-m]", X).value }, () => "Pedido enviado."); };
  $$("[data-dec]", X).forEach(b => b.onclick = () => de("professor_decidir", { usuario_id: +b.dataset.u, status: b.dataset.dec }));
}

/* ---------- acompanhamento de uma turma ---------- */
async function turma(el, ctx, id){
  let R; el.innerHTML = `<p class="carregando">Carregando a turma…</p>`;
  try { R = await chamar("turma", null, "&id=" + id); } catch (e) { el.innerHTML = `<div class="vazio"><p>${esc(e.message)}</p><a class="btn" href="#/turmas">Voltar</a></div>`; return; }
  const T = R.turma, A = R.alunos.map(a => { const P = deResumo(a.prog); return { ...a, P, I: indicadores(P) }; });
  const ativos = A.filter(a => a.ultima && (new Date() - new Date(a.ultima + "T12:00")) / 864e5 <= 7).length, resp = A.reduce((s, a) => s + a.I.resp, 0), cert = A.reduce((s, a) => s + a.I.cert, 0);
  const recarregar = () => turma(el, ctx, id), de = async (a, c, ok, volta = true) => { try { const r = await chamar(a, { id, ...c }); if (ok) toast(ok(r), "ok"); if (volta) await recarregar(); return r; } catch (e) { msgErro(e); } };
  const feitos = t => { const f = (TIPO[t.tipo] || [])[2]; return f ? A.filter(a => f(a.P, t.ref)).length : null; };
  el.innerHTML = `<div class="cab"><p class="un-mod"><a href="#/turmas">Turmas</a></p><h1>${esc(T.nome)}</h1><p>Código <b class="cod">${T.codigo}</b> · trilha ${esc(nomeT(T.trilha))} · ${plural(A.length, "estudante", "estudantes")}</p><p class="linha"><a class="btn pri" href="#/painel/${T.id}">Painel pedagógico da turma</a><a class="btn" href="#/aovivo">Abrir uma aula ao vivo</a></p></div>
    ${A.length ? `<dl class="nums"><div><dt>Ativos nos últimos 7 dias</dt><dd>${ativos} de ${A.length}</dd></div><div><dt>Unidades concluídas, média por pessoa</dt><dd>${(A.reduce((s, a) => s + a.I.unidades, 0) / A.length).toFixed(1).replace(".", ",")} de ${UNIDADES.length}</dd></div><div><dt>Acertos nas questões das unidades</dt><dd>${resp ? Math.round(cert / resp * 100) + "%" : "sem respostas"}</dd></div></dl>` : `<p class="vazio">A turma ainda não tem estudantes. Passe o código <b>${T.codigo}</b>.</p>`}
    <section class="painel tu-t"><h2>Tarefas</h2>${R.tarefas.length ? `<ul class="lst pap">${R.tarefas.map(t => { const n = feitos(t); return `<li><div><b>${esc(t.titulo)}</b><small>${(TIPO[t.tipo] || TIPO.link)[0]}${t.prazo ? ` · até ${dataBR(t.prazo)}` : ""}${t.recado ? ` · ${esc(t.recado)}` : ""}</small></div><span class="linha">${n === null ? "" : `<b>${n} de ${A.length} fizeram</b>`}<button type="button" class="btn peq" data-tx="${t.id}">Apagar</button></span></li>`; }).join("")}</ul>` : `<p>Nenhuma tarefa ainda.</p>`}
      <form id="taF" class="av-f"><label class="campo">Tipo<select id="taT">${Object.entries(TIPO).map(([k, t]) => `<option value="${k}">${t[0]}</option>`).join("")}</select></label><span id="taR" class="av-f"></span><label class="campo">Recado (opcional)<input id="taM" type="text" maxlength="400"></label><label class="campo">Prazo (opcional)<input id="taP" type="date"></label><button class="btn pri">Passar a tarefa</button></form></section>
    <section class="painel tu-t"><h2>Estudantes</h2>${A.length ? `<div class="rola"><table class="tab fixa"><thead><tr><th scope="col">Nome</th><th scope="col">Nível</th><th scope="col">Unidades</th><th scope="col">Acertos</th><th scope="col">Minutos</th><th scope="col">Último uso</th><th scope="col">Tempo nas aulas</th><th scope="col">Ajustes do ♿</th></tr></thead><tbody>${A.map(a => `<tr><th scope="row">${esc(a.nome)}</th><td>${esc(a.I.nivel.nome)}</td><td>${a.I.unidades}</td><td>${a.I.acertos == null ? "—" : a.I.acertos + "%"}</td><td>${a.I.min}</td><td>${a.ultima ? dataBR(a.ultima) : "—"}</td><td><label class="sr" for="ft${a.id}">Tempo de ${esc(a.nome)}</label><select id="ft${a.id}" data-ft="${a.id}">${[1, 1.5, 2, 3].map(f => `<option value="${f}" ${f === a.fator ? "selected" : ""}>× ${String(f).replace(".", ",")}</option>`).join("")}</select></td><td>${a.ajustes.length ? a.ajustes.map(x => esc(AJ[x] || x)).join(", ") : "—"} <button type="button" class="btn peq" data-rm="${a.id}" data-n="${esc(a.nome)}">Retirar</button></td></tr>`).join("")}</tbody></table></div><p class="linha"><button type="button" class="btn" id="tuCsv">Baixar planilha (CSV)</button></p><p class="dica">O “tempo nas aulas” multiplica o tempo das atividades ao vivo para essa pessoa. Dos ajustes do ♿ aparecem só os ligados, nunca o tipo de deficiência.</p>` : ""}</section>
    <section class="painel tu-t"><h2>Aulas ao vivo</h2>${R.salas.length ? `<ul class="lst pap">${R.salas.map(s => `<li><a href="#/aovivo/${s.codigo}${s.estado === "aberta" ? "" : "/relatorio"}"><b>${esc(s.nome)}</b><small>${dataBR(s.criada_em)} · ${plural(s.atividades, "atividade", "atividades")} · ${plural(s.participantes, "pessoa", "pessoas")}</small></a><span class="dica">${s.estado === "aberta" ? "aberta" : "encerrada"}</span></li>`).join("")}</ul>` : `<p>Nenhuma aula desta turma ainda.</p>`}</section>
    <section class="painel tu-t"><h2>Ajustes da turma</h2><form id="edF" class="av-f"><label class="campo">Nome<input id="edN" type="text" maxlength="80" value="${esc(T.nome)}" required></label><label class="campo">Trilha<select id="edT">${TRILHAS.map(t => `<option value="${t.id}" ${t.id === T.trilha ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></label><button class="btn">Salvar</button></form>
      <form id="inF" class="av-f" style="margin-top:14px"><label class="campo larga">Incluir estudantes pelos e-mails da conta<textarea id="inE" rows="2" placeholder="Separe por vírgula, espaço ou linha"></textarea></label><button class="btn">Incluir</button></form><p class="dica">Só entra quem já criou a própria conta.</p><button type="button" class="btn" id="tuX2">Apagar a turma</button></section>`;

  const refs = () => { const t = $("#taT").value, L = TIPO[t][3];
    $("#taR").innerHTML = t === "link" ? `<label class="campo">Título<input id="taTi" type="text" maxlength="120" required></label><label class="campo">Endereço<input id="taS" type="url" maxlength="300" placeholder="https://" required></label>`
      : t === "nuclideo" ? `<label class="campo">Nuclídeo<select id="taS">${ctx.D.nuclideos.map(n => `<option value="${n.id}">${esc(n.nome)}</option>`).join("")}</select></label>`
      : `<label class="campo">O quê<select id="taS">${L().map(([g, o]) => `<optgroup label="${esc(g)}">${o.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join("")}</optgroup>`).join("")}</select></label>`; };
  $("#taT").onchange = refs; refs();
  $("#taF").onsubmit = e => { e.preventDefault(); const s = $("#taS"), t = $("#taT").value; de("tarefa_criar", { tipo: t, ref: s.value.trim(), titulo: t === "link" ? $("#taTi").value : s.selectedOptions[0].textContent, recado: $("#taM").value, prazo: $("#taP").value }, () => "Tarefa passada à turma."); };
  $$("[data-tx]", el).forEach(b => b.onclick = () => de("tarefa_excluir", { tarefa_id: +b.dataset.tx }));
  $$("[data-ft]", el).forEach(s => s.onchange = () => de("aluno_tempo", { usuario_id: +s.dataset.ft, fator: +s.value }, () => "Tempo salvo. Vale nas aulas ao vivo desta turma.", false));
  $$("[data-rm]", el).forEach(b => b.onclick = async () => { if (await confirmar("Retirar da turma?", `<p>Você deixa de acompanhar ${esc(b.dataset.n)}. O progresso dessa pessoa não muda.</p>`, "Retirar")) de("aluno_remover", { usuario_id: +b.dataset.rm }); });
  if ($("#tuCsv")) $("#tuCsv").onclick = () => { const q = s => { s = String(s ?? ""); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
    baixar(new Blob(["﻿" + [["Estudante", "Nível", "XP", "Unidades concluídas", "Questões respondidas", "Acertos", "Minutos", "Último uso"], ...A.map(a => [a.nome, a.I.nivel.nome, a.I.xp, a.I.unidades, a.I.resp, a.I.cert, a.I.min, dataBR(a.ultima)])].map(l => l.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `radiolab-turma-${T.codigo}.csv`); };
  $("#edF").onsubmit = e => { e.preventDefault(); de("turma_editar", { nome: $("#edN").value, trilha: $("#edT").value }, () => "Turma atualizada."); };
  $("#inF").onsubmit = e => { e.preventDefault(); de("aluno_incluir", { emails: $("#inE").value }, r => `${plural(r.incluidos, "pessoa incluída", "pessoas incluídas")}.${r.sem_conta.length ? ` Sem conta: ${r.sem_conta.map(esc).join(", ")}.` : ""}`); };
  $("#tuX2").onclick = async () => { if (!await confirmar("Apagar a turma?", "<p>Somem a lista de estudantes e as tarefas. O progresso de cada pessoa e os relatórios das aulas continuam.</p>", "Apagar")) return; try { await chamar("turma_excluir", { id }); location.hash = "#/turmas"; } catch (e) { msgErro(e); } };
}
