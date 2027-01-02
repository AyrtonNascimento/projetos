/* Ludo das Ligações Químicas · Turmas (Etapa 5). #/turmas (entrar, tarefas, as que conduzo, pedido de professor) · #/turmas/<id> (acompanhamento, só de quem conduz)
   Adaptado de particulasradioativas/js/turmas.js. O servidor (api/ludo-turmas.php) decide quem é professor: o perfil segue o pedido
   aprovado pelo administrador, e quem já é professor aprovado em outro projeto do GEPTEC não precisa pedir de novo. Esconder um botão
   aqui não dá acesso a nada: toda ação é conferida lá. */
import { $, $$, esc, api, toast, msgErro, confirmar, baixar, AJ, dataBR, plural, celCSV, NIVEIS_T } from "./comum.js";
import { TEMAS } from "./cartas.js";
import { MODULOS } from "./conteudo/modulos.js";
import { MUNDOS } from "./conteudo/mundos.js";
import { QUESTOES } from "./conteudo/questoes.js";
import { NIVEIS } from "./conteudo/regras-questoes.js";
import { lerAval, refAval, questoesAval, QTDS, MINUTOS } from "./conteudo/avaliacao.js";
import { xp, nivel } from "./xp.js";

const chamar = (acao, corpo, extra) => api(acao, corpo, "ludo-turmas.php", extra);
/* o nome de cada parte do LabLigações (as mesmas de js/lab.js) */
export const LAB = { tabela: "Tabela periódica", ions: "Formar íons", cristal: "Montar o cristal", lewis: "Construtor de Lewis", agua: "Moléculas de água", metal: "Mar de elétrons", condutividade: "Condutividade dos materiais", solucoes: "Condutividade das soluções", dissolucao: "Dissolução do sal", solubilidade: "Polar e apolar", propriedades: "Comparar materiais" };
export const nomeAval = ref => { const a = lerAval(ref); return a ? `${a.tema ? TEMAS[a.tema] : "Todos os temas"} · ${a.nivel ? NIVEIS[a.nivel] : "todos os níveis"} · ${a.qtd} questões${a.min ? ` · ${a.min} min` : ""}` : "Avaliação"; };
/* o progresso deste aparelho no mesmo formato do resumo que o servidor manda ao professor */
export function resumoLocal(P){
  const o = x => x && typeof x === "object" ? x : {};
  return { temas: o(P.temas), qt: o(P.qt), pts: o(P.pts), mods: Object.keys(o(P.mods)).filter(k => o(P.mods[k]).fim), lab: Object.keys(o(P.lab)), av: o(P.av), des: Object.keys(o(P.des)), aval: o(P.aval),
    cartas: Object.values(o(P.cartas)).reduce((s, v) => ({ c: s.c + (+v[0] || 0), r: s.r + (+v[1] || 0) }), { c: 0, r: 0 }), qs: Object.keys(o(P.qs)).length, jogos: o(P.jogos), aulas: Object.keys(o(P.aulas)).length };
}
/* tipo: [rótulo, endereço, feita?(resumo, ref), opções] */
export const TIPO = {
  modulo: ["Módulo do Aprender", r => `#/aprender/${r}`, (P, r) => P.mods.includes(r), () => [["Aprender", MODULOS.map(m => [m.id, `${m.n}. ${m.titulo}`])]]],
  lab: ["Parte do LabLigações", r => `#/lab/${r}`, (P, r) => P.lab.includes(r), () => [["LabLigações", Object.entries(LAB)]]],
  aventura: ["Fase da Aventura", () => "#/aventura", (P, r) => (P.av[r] || 0) > 0, () => MUNDOS.map((m, i) => [`${i + 1}. ${m.nome}`, [1, 2, 3].map(f => [`${i + 1}-${f}`, `${m.nome}, fase ${f}`])])],
  desafio: ["Desafio científico de um tema", () => "#/desafio", (P, r) => P.des.some(k => k.startsWith(r + "|")), () => [["Temas", Object.entries(TEMAS)]]],
  avaliacao: ["Avaliação", r => `#/desafio/aval/${r}`, (P, r) => !!P.aval[r], null],
  partida: ["Partida do Ludo", () => "#/jogar", P => (P.jogos.fim || 0) > 0, () => [["Jogar", [["jogar", "Terminar uma partida"]]]]],
  link: ["Material com link", r => r, null, null]
};
const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const nomeN = id => NIVEIS_T[id] || NIVEIS_T.medio;
/* indicadores de uma pessoa, a partir do resumo */
export function indicadores(P){
  const t = xp({ pts: P.pts }), av = Object.values(P.av || {}), notas = Object.values(P.aval || {}).map(a => a.pc);
  return { xp: t, nivel: nivel(t), mods: P.mods.length, cartas: P.cartas.r ? Math.round(P.cartas.c / P.cartas.r * 100) : null, cartasR: P.cartas.r, qs: P.qs,
    estrelas: av.reduce((s, x) => s + x, 0), fases: av.filter(x => x > 0).length, aval: notas.length ? Math.round(notas.reduce((s, x) => s + x, 0) / notas.length) : null, partidas: P.jogos.fim || 0 };
}

export async function montar(el, ctx, [id]){
  return id && /^\d+$/.test(id) ? turma(el, ctx, +id) : lista(el, ctx);
}

async function lista(el, ctx){
  el.innerHTML = `<section class="pagina gx"><h1>Turmas</h1><p class="lead">Entre com o código de quem dá a aula. As tarefas aparecem aqui e ficam marcadas sozinhas quando você termina.</p><div id="tuX"><p class="mini">Carregando as turmas…</p></div></section>`;
  let R; try { R = await chamar("eu"); } catch (e) { if ($("#tuX")) $("#tuX").innerHTML = `<p class="faixa">${esc(e.message)}</p>${e.status === 401 ? `<p>Entre com a sua conta GEPTEC para usar as turmas.</p>` : ""}`; return; }
  const X = $("#tuX"), P = resumoLocal(ctx.P); if (!X) return;
  const de = async (a, c, ok) => { try { const r = await chamar(a, c); if (ok) toast(ok(r), "ok"); await lista(el, ctx); } catch (e) { msgErro(e); } };
  const tarefa = t => { const [rot, end, f] = TIPO[t.tipo] || TIPO.link, ok = f && f(P, t.ref), atras = t.prazo && !ok && f && t.prazo < hoje(), nota = t.tipo === "avaliacao" && P.aval[t.ref];
    return `<li class="${ok ? "ok" : ""}"><a href="${esc(end(t.ref))}" ${t.tipo === "link" ? `target="_blank" rel="noopener noreferrer"` : ""}><b>${esc(t.titulo)}</b><small>${rot}${t.prazo ? ` · até ${dataBR(t.prazo)}` : ""}${t.recado ? ` · ${esc(t.recado)}` : ""}</small></a>${nota ? `<span class="ok">✓ ${nota.pc}%</span>` : ok ? `<span class="ok">✓ feita</span>` : atras ? `<span class="mini">prazo passou</span>` : ""}</li>`; };
  X.innerHTML = `<form class="gx-entrar linha" id="tuE"><label class="campo">Código da turma<input id="tuC" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234"></label><button class="bt grande">Entrar na turma</button></form>
    <p class="mini">Ao entrar, quem dá a aula passa a ver o seu nome, o nível, os módulos, os acertos nas cartas e nas questões, as estrelas da Aventura, as avaliações e os ajustes do ♿ que você usa. Não vê o tipo de deficiência. Você pode sair da turma quando quiser.</p>
    ${R.minhas.map(t => `<section class="cartao gx-t"><header class="gx-cab"><div><h2>${esc(t.nome)}</h2><p class="mini">${esc(t.professor)} · ${esc(nomeN(t.trilha))}</p></div><button type="button" class="bt sec mini-bt" data-sair="${t.id}" data-n="${esc(t.nome)}">Sair da turma</button></header>${t.tarefas.length ? `<ul class="gx-lst">${t.tarefas.map(tarefa).join("")}</ul>` : `<p>Nenhuma tarefa por enquanto.</p>`}</section>`).join("")}
    ${R.papel !== "estudante" ? `<section class="gx-sec"><h2>Turmas que você conduz</h2>${R.conduzo.length ? `<ul class="gx-lst">${R.conduzo.map(t => `<li><a href="#/turmas/${t.id}"><b>${esc(t.nome)}</b><small>${plural(t.alunos, "estudante", "estudantes")} · ${esc(nomeN(t.trilha))}</small></a><span class="gx-cod">Código ${t.codigo}</span></li>`).join("")}</ul>` : `<p>Crie a primeira e passe o código para a turma.</p>`}</section>
      <section class="cartao"><h2>Nova turma</h2><form id="tuN" class="linha"><label class="campo">Nome<input id="tuNo" type="text" maxlength="80" placeholder="1º ano B, 2027" required></label><label class="campo">Nível<select id="tuTr">${Object.entries(NIVEIS_T).map(([k, n]) => `<option value="${k}" ${k === "medio" ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label><button class="bt">Criar a turma</button></form></section>`
    : `<details class="cartao gx-pedido" ${R.pedido ? "open" : ""}><summary>Dou aula e quero criar turmas</summary>${R.pedido === "pendente" ? `<p>O seu pedido foi enviado e espera a aprovação do administrador.</p>` : `${R.pedido === "recusado" ? `<p>O pedido anterior não foi aprovado. Você pode enviar outro, com mais detalhes.</p>` : ""}<form id="tuP" class="linha"><label class="campo">Escola ou instituição<input data-i type="text" maxlength="160" required></label><label class="campo gx-larga">Mensagem (opcional)<input data-m type="text" maxlength="400" placeholder="Disciplina, turmas, como pretende usar"></label><button class="bt">Pedir o perfil de professor</button></form><p class="mini">Quem já é professor aprovado em outro projeto do GEPTEC não precisa pedir: o perfil vale aqui também.</p>`}</details>`}
    ${(R.pedidos || []).length ? `<section class="cartao"><h2>Pedidos de perfil de professor</h2><ul class="gx-lst">${R.pedidos.sort((a, b) => (b.status === "pendente") - (a.status === "pendente")).map(p => `<li><div><b>${esc(p.nome)}</b><small>${esc(p.email)} · ${esc(p.instituicao)}${p.mensagem ? ` · ${esc(p.mensagem)}` : ""} · ${dataBR(p.criado_em)} · ${p.status}</small></div>${p.status === "pendente" ? `<span class="linha"><button type="button" class="bt mini-bt" data-dec="aprovado" data-u="${p.usuario_id}">Aprovar</button><button type="button" class="bt sec mini-bt" data-dec="recusado" data-u="${p.usuario_id}">Recusar</button></span>` : ""}</li>`).join("")}</ul></section>` : ""}
    <p class="linha gx-fim"><a class="bt sec" href="#/aula">Aula ao vivo do professor</a><a class="bt sec" href="#/sala">Partida entre amigos</a></p>`;
  $("#tuE").onsubmit = e => { e.preventDefault(); const c = $("#tuC").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 6) return toast("O código tem 6 letras e números.", "info"); de("turma_entrar", { codigo: c }, r => `Você entrou na turma ${esc(r.turma)}.`); };
  $$("[data-sair]", X).forEach(b => b.onclick = async () => { if (await confirmar("Sair da turma?", `<p>Quem conduz a turma ${esc(b.dataset.n)} deixa de ver o seu progresso. Nada do que você fez se perde.</p>`, "Sair")) de("turma_sair", { id: +b.dataset.sair }); });
  if ($("#tuN")) $("#tuN").onsubmit = async e => { e.preventDefault(); try { const r = await chamar("turma_criar", { nome: $("#tuNo").value, trilha: $("#tuTr").value }); location.hash = "#/turmas/" + r.id; } catch (x) { msgErro(x); } };
  if ($("#tuP")) $("#tuP").onsubmit = e => { e.preventDefault(); de("professor_solicitar", { instituicao: $("[data-i]", X).value, mensagem: $("[data-m]", X).value }, () => "Pedido enviado."); };
  $$("[data-dec]", X).forEach(b => b.onclick = () => de("professor_decidir", { usuario_id: +b.dataset.u, status: b.dataset.dec }));
}

/* ---------- acompanhamento de uma turma ---------- */
async function turma(el, ctx, id){
  let R; el.innerHTML = `<section class="pagina gx"><p class="mini">Carregando a turma…</p></section>`;
  try { R = await chamar("turma", null, "&id=" + id); } catch (e) { el.innerHTML = `<section class="pagina gx"><p class="faixa">${esc(e.message)}</p><a class="bt sec" href="#/turmas">Voltar</a></section>`; return; }
  const T = R.turma, A = R.alunos.map(a => ({ ...a, I: indicadores(a.prog) }));
  const ativos = A.filter(a => a.ultima && (new Date() - new Date(a.ultima + "T12:00")) / 864e5 <= 7).length;
  const recarregar = () => turma(el, ctx, id), de = async (a, c, ok, volta = true) => { try { const r = await chamar(a, { id, ...c }); if (ok) toast(ok(r), "ok"); if (volta) await recarregar(); return r; } catch (e) { msgErro(e); } };
  const feitos = t => { const f = (TIPO[t.tipo] || [])[2]; return f ? A.filter(a => f(a.prog, t.ref)).length : null; };
  const media = t => { const L = A.map(a => a.prog.aval[t.ref]).filter(Boolean); return L.length ? Math.round(L.reduce((s, x) => s + x.pc, 0) / L.length) : null; };
  /* acertos nas cartas do tabuleiro, por tema, somando a turma */
  const porTema = Object.keys(TEMAS).map(k => { const [c, r] = A.reduce((s, a) => { const v = a.prog.temas[k] || [0, 0]; return [s[0] + v[0], s[1] + v[1]]; }, [0, 0]); return [k, c, r, A.reduce((s, a) => s + (a.prog.qt[k] || 0), 0)]; });
  el.innerHTML = `<section class="pagina gx"><p class="mini"><a href="#/turmas">Turmas</a></p><h1>${esc(T.nome)}</h1><p class="lead">Código <b class="gx-cod">${T.codigo}</b> · ${esc(nomeN(T.trilha))} · ${plural(A.length, "estudante", "estudantes")}</p><p class="linha"><a class="bt" href="#/aula">Abrir uma aula ao vivo</a></p>
    ${A.length ? `<dl class="gx-nums"><div><dt>Ativos nos últimos 7 dias</dt><dd>${ativos} de ${A.length}</dd></div><div><dt>Módulos concluídos, média por pessoa</dt><dd>${(A.reduce((s, a) => s + a.I.mods, 0) / A.length).toFixed(1).replace(".", ",")} de ${MODULOS.length}</dd></div><div><dt>Fases da Aventura, média</dt><dd>${(A.reduce((s, a) => s + a.I.fases, 0) / A.length).toFixed(1).replace(".", ",")} de 24</dd></div></dl>` : `<p class="faixa">A turma ainda não tem estudantes. Passe o código <b>${T.codigo}</b>.</p>`}
    <section class="cartao gx-t"><h2>Tarefas</h2>${R.tarefas.length ? `<ul class="gx-lst">${R.tarefas.map(t => { const n = feitos(t), m = t.tipo === "avaliacao" ? media(t) : null; return `<li><div><b>${esc(t.titulo)}</b><small>${(TIPO[t.tipo] || TIPO.link)[0]}${t.tipo === "avaliacao" ? ` · ${esc(nomeAval(t.ref))}` : ""}${t.prazo ? ` · até ${dataBR(t.prazo)}` : ""}${t.recado ? ` · ${esc(t.recado)}` : ""}</small></div><span class="linha">${n === null ? "" : `<b>${n} de ${A.length} fizeram${m === null ? "" : ` · média ${m}%`}</b>`}<button type="button" class="bt sec mini-bt" data-tx="${t.id}">Apagar</button></span></li>`; }).join("")}</ul>` : `<p>Nenhuma tarefa ainda.</p>`}
      <form id="taF" class="linha"><label class="campo">Tipo<select id="taT">${Object.entries(TIPO).map(([k, t]) => `<option value="${k}">${t[0]}</option>`).join("")}</select></label><span id="taR" class="linha"></span><label class="campo">Recado (opcional)<input id="taM" type="text" maxlength="400"></label><label class="campo">Prazo (opcional)<input id="taP" type="date"></label><button class="bt">Passar a tarefa</button></form>
      <p class="mini" id="taD" hidden></p></section>
    <section class="cartao gx-t"><h2>Estudantes</h2>${A.length ? `<div class="gx-rola"><table class="tabela"><thead><tr><th scope="col">Nome</th><th scope="col">Nível</th><th scope="col">XP</th><th scope="col">Módulos</th><th scope="col">Cartas certas</th><th scope="col">Questões certas</th><th scope="col">Aventura</th><th scope="col">Avaliações</th><th scope="col">Partidas</th><th scope="col">Último uso</th><th scope="col">Tempo nas aulas</th><th scope="col">Ajustes do ♿</th></tr></thead><tbody>${A.map(a => `<tr><th scope="row">${esc(a.nome)}</th><td>${esc(a.I.nivel.nome)}</td><td>${a.I.xp}</td><td>${a.I.mods} de ${MODULOS.length}</td><td>${a.I.cartas === null ? "—" : `${a.I.cartas}% de ${a.I.cartasR}`}</td><td>${a.I.qs}</td><td>${a.I.fases} fases · ${a.I.estrelas} ★</td><td>${a.I.aval === null ? "—" : a.I.aval + "%"}</td><td>${a.I.partidas}</td><td>${a.ultima ? dataBR(a.ultima) : "—"}</td><td><label class="sr" for="ft${a.id}">Tempo de ${esc(a.nome)}</label><select id="ft${a.id}" data-ft="${a.id}">${[1, 1.5, 2, 3].map(f => `<option value="${f}" ${f === a.fator ? "selected" : ""}>× ${String(f).replace(".", ",")}</option>`).join("")}</select></td><td>${a.ajustes.length ? a.ajustes.map(x => esc(AJ[x] || x)).join(", ") : "—"} <button type="button" class="bt sec mini-bt" data-rm="${a.id}" data-n="${esc(a.nome)}">Retirar</button></td></tr>`).join("")}</tbody></table></div><p class="linha"><button type="button" class="bt sec" id="tuCsv">Baixar planilha (CSV)</button></p><p class="mini">O “tempo nas aulas” multiplica o tempo das atividades ao vivo e das avaliações para essa pessoa. Dos ajustes do ♿ aparecem só os ligados, nunca o tipo de deficiência.</p>` : ""}</section>
    ${A.length ? `<section class="cartao gx-t"><h2>A turma por tema</h2><div class="gx-rola"><table class="tabela"><thead><tr><th scope="col">Tema</th><th scope="col">Acertos nas cartas do tabuleiro</th><th scope="col">Questões do banco acertadas</th></tr></thead><tbody>${porTema.map(([k, c, r, q]) => `<tr><th scope="row">${esc(TEMAS[k])}</th><td>${r ? `<span class="gx-barra"><i style="width:${Math.round(c / r * 100)}%"></i></span> ${Math.round(c / r * 100)}% de ${r}` : "—"}</td><td>${q}</td></tr>`).join("")}</tbody></table></div><p class="mini">Os temas com menos acertos mostram o que vale retomar em aula.</p></section>` : ""}
    <section class="cartao gx-t"><h2>Aulas ao vivo</h2>${R.salas.length ? `<ul class="gx-lst">${R.salas.map(s => `<li><a href="#/aula/${s.codigo}${s.estado === "aberta" ? "" : "/relatorio"}"><b>${esc(s.nome)}</b><small>${dataBR(s.criada_em)} · ${plural(s.atividades, "atividade", "atividades")} · ${plural(s.participantes, "pessoa", "pessoas")}</small></a><span class="mini">${s.estado === "aberta" ? "aberta" : "encerrada"}</span></li>`).join("")}</ul>` : `<p>Nenhuma aula desta turma ainda.</p>`}</section>
    <section class="cartao gx-t"><h2>Ajustes da turma</h2><form id="edF" class="linha"><label class="campo">Nome<input id="edN" type="text" maxlength="80" value="${esc(T.nome)}" required></label><label class="campo">Nível<select id="edT">${Object.entries(NIVEIS_T).map(([k, n]) => `<option value="${k}" ${k === T.trilha ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label><button class="bt sec">Salvar</button></form>
      <form id="inF" class="linha"><label class="campo gx-larga">Incluir estudantes pelos e-mails da conta<textarea id="inE" rows="2" placeholder="Separe por vírgula, espaço ou linha"></textarea></label><button class="bt sec">Incluir</button></form><p class="mini">Só entra quem já criou a própria conta.</p><button type="button" class="bt sec" id="tuX2">Apagar a turma</button></section></section>`;

  const refs = () => { const t = $("#taT").value, L = TIPO[t][3]; $("#taD").hidden = t !== "avaliacao";
    $("#taR").innerHTML = t === "link" ? `<label class="campo">Título<input id="taTi" type="text" maxlength="120" required></label><label class="campo">Endereço<input id="taS" type="url" maxlength="300" placeholder="https://" required></label>`
      : t === "avaliacao" ? `<label class="campo">Tema<select id="avTe"><option value="">Todos os temas</option>${Object.entries(TEMAS).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select></label><label class="campo">Nível<select id="avNi"><option value="0">Todos</option>${Object.entries(NIVEIS).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select></label><label class="campo">Questões<select id="avQt">${QTDS.map(n => `<option ${n === 10 ? "selected" : ""}>${n}</option>`).join("")}</select></label><label class="campo">Tempo<select id="avMi">${MINUTOS.map(n => `<option value="${n}" ${n === 15 ? "selected" : ""}>${n ? n + " minutos" : "Sem tempo"}</option>`).join("")}</select></label><label class="campo">Título<input id="taTi" type="text" maxlength="120" placeholder="Avaliação de ligação iônica"></label>`
      : `<label class="campo">O quê<select id="taS">${L().map(([g, o]) => `<optgroup label="${esc(g)}">${o.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join("")}</optgroup>`).join("")}</select></label>`;
    if (t === "avaliacao") { const conta = () => { const r = ref(), n = questoesAval(r, QUESTOES).length, a = lerAval(r); $("#taD").textContent = n < a.qtd ? `Há só ${n} questões nesse tema e nível: a avaliação terá ${n}.` : `Cada estudante responde as mesmas ${a.qtd} questões do banco, uma tentativa cada, sem dica. Vale a primeira vez.`; }; $$("#taR select").forEach(s => s.onchange = conta); conta(); } };
  const ref = () => refAval({ tema: $("#avTe").value, nivel: +$("#avNi").value, qtd: +$("#avQt").value, min: +$("#avMi").value });
  $("#taT").onchange = refs; refs();
  $("#taF").onsubmit = e => { e.preventDefault(); const t = $("#taT").value, s = $("#taS");
    const x = t === "avaliacao" ? { ref: ref(), titulo: $("#taTi").value.trim() || "Avaliação: " + nomeAval(ref()) } : { ref: s.value.trim(), titulo: t === "link" ? $("#taTi").value : s.selectedOptions[0].textContent };
    de("tarefa_criar", { tipo: t, ...x, recado: $("#taM").value, prazo: $("#taP").value }, () => "Tarefa passada à turma."); };
  $$("[data-tx]", el).forEach(b => b.onclick = () => de("tarefa_excluir", { tarefa_id: +b.dataset.tx }));
  $$("[data-ft]", el).forEach(s => s.onchange = () => de("aluno_tempo", { usuario_id: +s.dataset.ft, fator: +s.value }, () => "Tempo salvo. Vale nas aulas ao vivo desta turma.", false));
  $$("[data-rm]", el).forEach(b => b.onclick = async () => { if (await confirmar("Retirar da turma?", `<p>Você deixa de acompanhar ${esc(b.dataset.n)}. O progresso dessa pessoa não muda.</p>`, "Retirar")) de("aluno_remover", { usuario_id: +b.dataset.rm }); });
  if ($("#tuCsv")) $("#tuCsv").onclick = () => baixar(new Blob(["\ufeff" + [["Estudante", "Nível", "XP", "Módulos concluídos", "Cartas certas (%)", "Cartas respondidas", "Questões certas", "Fases da Aventura", "Estrelas", "Média das avaliações (%)", "Partidas", "Último uso"],
    ...A.map(a => [a.nome, a.I.nivel.nome, a.I.xp, a.I.mods, a.I.cartas ?? "", a.I.cartasR, a.I.qs, a.I.fases, a.I.estrelas, a.I.aval ?? "", a.I.partidas, dataBR(a.ultima)])].map(l => l.map(celCSV).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `ludo-turma-${T.codigo}.csv`);
  $("#edF").onsubmit = e => { e.preventDefault(); de("turma_editar", { nome: $("#edN").value, trilha: $("#edT").value }, () => "Turma atualizada."); };
  $("#inF").onsubmit = e => { e.preventDefault(); de("aluno_incluir", { emails: $("#inE").value }, r => `${plural(r.incluidos, "pessoa incluída", "pessoas incluídas")}.${r.sem_conta.length ? ` Sem conta: ${r.sem_conta.map(esc).join(", ")}.` : ""}`); };
  $("#tuX2").onclick = async () => { if (!await confirmar("Apagar a turma?", "<p>Somem a lista de estudantes e as tarefas. O progresso de cada pessoa e os relatórios das aulas continuam.</p>", "Apagar")) return; try { await chamar("turma_excluir", { id }); location.hash = "#/turmas"; } catch (e) { msgErro(e); } };
}
