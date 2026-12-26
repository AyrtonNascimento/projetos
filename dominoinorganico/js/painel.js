/* =========================================================
   Dominó Inorgânico · versão 4.0: gamificação e análise
   Rotas: #/painel (professor) · #/personalizar/ID · #/modelos · #/certificado/SALA · #/verificar/CODIGO
   Também: a parte do servidor em "Meu desempenho" e as partidas do professor em "Jogar".
   Os números vêm só dos registros reais (servidor e progresso da conta); nada é estimado.
   ========================================================= */
import { FUNCOES, ORDEM_FUNCOES, PECAS, XP, CREDITOS } from "./dados.js?v=20261226k";
import * as M from "./motor.js?v=20261226k";
import * as G from "./graficos.js?v=20261226k";
import * as MI from "./gamificacao.js?v=20261226k";

let C = null;
export function iniciar(ctx) { C = ctx; }
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fnNome = f => FUNCOES[f].nome;
const API = new URL("../../api/", import.meta.url);
async function geral(acao, corpo, extra = "") {
  let r;
  try { r = await fetch(new URL(`domino.php?acao=${encodeURIComponent(acao)}${extra}`, API), { method: corpo ? "POST" : "GET", credentials: "same-origin",
    headers: corpo ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined }); }
  catch (e) { throw Object.assign(new Error("Sem conexão com o servidor."), { status: 0 }); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && window.GEPTEC_AUTH) GEPTEC_AUTH.mostrarLogin();
  if (!r.ok || String(j.success) !== "true") throw Object.assign(new Error(j.message || `Erro ${r.status} no servidor.`), { status: r.status });
  return j;
}
const logado = () => !!(window.GEPTEC_AUTH && GEPTEC_AUTH.usuario);
const precisaLogin = (main, titulo) => { main.innerHTML = `<h1>${titulo}</h1><div class="aviso">Entre na sua conta para continuar.</div><p><button type="button" class="bt pri" id="pnLogin">Entrar</button></p>`; $("#pnLogin").addEventListener("click", () => GEPTEC_AUTH.mostrarLogin()); };
const erroTela = (main, x, volta = "#/inicio") => { main.innerHTML = `<div class="aviso erro">${esc(x.message)}</div><p><a class="bt" href="${volta}">← Voltar</a></p>`; };
const B = M.bonita;
const XP_PADRAO = { ...XP };
export const XP_NOMES = { encaixe: "Encaixe correto", identificacao: "Identificação da função", nomenclatura: "Nomenclatura correta", justificativa: "Justificativa científica correta",
  sequencia3: "Três acertos seguidos", desafio: "Desafio concluído", rodada: "Vitória na rodada", partida: "Vitória na partida", quiz: "Quiz concluído", missao: "Missão concluída",
  questao: "Questão do capítulo certa", questoesTodas: "Todas as questões do capítulo" };
const AJ = { tempo: "⏳ mais tempo", voz: "🔊 voz", contraste: "🌓 contraste", fonte: "🔠 letra maior", movimento: "🐢 menos movimento", simples: "🧩 interface simples", libras: "🤟 Libras", leitura: "📖 leitura facilitada" };

/* ---------- exportação: usa o gerador do GEPTEC Valida (Excel, CSV e impressão para PDF) ---------- */
let exp = null;
const EXP = () => exp || (exp = new Promise((ok, no) => {
  if (window.GV_EXP) return ok(window.GV_EXP);
  const s = document.createElement("script"); s.src = new URL("../../valida/exportar.js?v=1", import.meta.url).href;
  s.onload = () => window.GV_EXP ? ok(window.GV_EXP) : no(new Error("gerador indisponível"));
  s.onerror = () => { exp = null; no(new Error("Não foi possível carregar o gerador de arquivos. Verifique a conexão.")); };
  document.head.appendChild(s);
}));

/* ---------- XP definido pelo professor na turma ---------- */
export let xpTurma = null;
export async function aplicarXPdaTurma() {
  if (!logado()) return;
  try {
    const r = await geral("eu");
    Object.assign(XP, XP_PADRAO, r.xp || {});
    xpTurma = r.xp ? r.xp_turma : null;
  } catch (e) { /* sem servidor: ficam os valores padrão */ }
}

/* =================== MISSÕES (Meu desempenho) =================== */
export function missoesHTML(P) {
  const l = MI.estado(P);
  const bloco = (qual, t) => `<div class="cartao"><h3>${t}</h3><ul class="missoes">${l.filter(m => m.qual === qual).map(m => `<li class="${m.feito ? "feita" : ""}">
     <a href="${m.link}">${m.feito ? "✅" : "🎯"} ${esc(m.texto)}</a>${G.progresso(m.prog, m.meta, m.texto)}<small>${m.prog} de ${m.meta}${m.feito ? ` · +${XP.missao} XP` : ""}</small></li>`).join("")}</ul></div>`;
  return `<h2>Missões</h2><p class="msg">Novas missões a cada dia e a cada semana. Contam o que você fizer a partir de hoje; não há cronômetro. Cada missão vale ${XP.missao} XP.
    Missões concluídas até hoje: <b>${(P.missoes && P.missoes.total) || 0}</b>.</p><div class="grade">${bloco("dia", "📅 Missões de hoje")}${bloco("semana", "🗓️ Missões da semana")}</div>`;
}

/* =================== O QUE O SERVIDOR REGISTROU (Meu desempenho) =================== */
export async function secaoServidor(el) {
  if (!logado()) { el.innerHTML = `<h2>Partidas online e na sala</h2><p class="msg">Entre na sua conta para ver os troféus, a evolução, os certificados e o ranking da turma.</p>`; return; }
  el.innerHTML = `<p class="carregando">Carregando o que o servidor registrou…</p>`;
  let r; try { r = await geral("meu_painel"); } catch (x) { el.innerHTML = `<div class="aviso erro">${esc(x.message)}</div>`; return; }
  const ev = r.evolucao.map(e => ({ x: dataCurta(e.semana), y: G.pct(e.certos, e.certos + e.erros), n: e.certos + e.erros }));
  el.innerHTML = `<h2>Partidas online e na sala (registradas no servidor)</h2>
   <div class="grade kpis">${G.kpi("Partidas", r.eu.partidas)}${G.kpi("Vitórias", r.eu.vitorias)}${G.kpi("Encaixes certos", r.eu.certos)}${G.kpi("Acerto", r.eu.certos + r.eu.erros ? G.pct(r.eu.certos, r.eu.certos + r.eu.erros) + "%" : "—")}</div>
   <h3>🏆 Troféus</h3><div class="grade">${r.trofeus.map(t => `<div class="cartao medalha ${t.tem ? "tem" : ""}"><b aria-hidden="true">${t.emoji}</b><span>${esc(t.nome)}${t.tem ? "" : " <small>(ainda não)</small>"}</span></div>`).join("")}</div>
   ${r.eu.certos + r.eu.erros ? `<h3>Acerto por função</h3>${barrasFuncao(r.por_funcao, "Acerto por função nas partidas online e na sala")}
   <h3>Evolução semana a semana</h3>${G.linha(ev, { titulo: "Acerto dos encaixes por semana (online e sala)" })}` : `<p class="msg">Quando você jogar online ou numa sala ao vivo, a evolução aparece aqui.</p>`}
   <h3>📜 Certificados de participação</h3>
   ${r.certificados.length ? `<ul>${r.certificados.map(c => `<li><b>${esc(c.nome)}</b> · ${c.tipo === "campeonato" ? `🏆 campeonato${c.posicao ? ` · ${c.posicao}º de ${c.participantes}` : ""}` : "aula ao vivo"} · ${esc(c.data)} · ${c.partidas} partida(s)
      <a class="bt mini" href="#/certificado/${c.codigo}">📜 Ver o certificado</a></li>`).join("")}</ul>` : `<p class="msg">Os certificados aparecem quando o professor encerra uma atividade ao vivo em que você jogou.</p>`}
   ${r.turmas.map(t => `<h3>🏫 ${esc(t.nome)}</h3>
     <div class="cartao"><h4>Metas da turma (todos juntos)</h4><ul class="missoes">${t.coletiva.map(m => `<li class="${m.feito ? "feita" : ""}"><span>${m.emoji} ${esc(m.nome)}</span>${G.progresso(m.valor, m.meta, m.nome)}<small>${m.valor} de ${m.meta}</small></li>`).join("")}</ul></div>
     ${t.ranking ? `<div class="cartao"><h4>Ranking da turma</h4><p class="msg">O professor ligou o ranking: 3 pontos por partida vencida e 1 por rodada vencida. Aparecem os 10 primeiros e você.</p>
       ${t.ranking.length ? `<div class="tabela"><table><thead><tr><th>#</th><th>Estudante</th><th>Pontos</th><th>Vitórias</th><th>Encaixes certos</th></tr></thead><tbody>${t.ranking.map(x => `<tr ${x.eu ? 'class="eu"' : ""}><td>${x.pos}</td><td>${esc(x.nome)}${x.eu ? " (você)" : ""}</td><td><b>${x.pontos}</b></td><td>${x.vitorias}</td><td>${x.certos}</td></tr>`).join("")}</tbody></table></div>` : "<p>Ninguém jogou ainda.</p>"}
       <label><input type="checkbox" data-nome="${t.id}" ${t.mostrar_nome ? "checked" : ""}> Mostrar meu nome no ranking (sem marcar, os colegas veem “Participante”)</label></div>` : ""}`).join("")}`;
  el.querySelectorAll("[data-nome]").forEach(c => c.addEventListener("change", async () => { try { await geral("turma_nome", { id: +c.dataset.nome, mostrar: c.checked }); secaoServidor(el); } catch (x) { alert(x.message); } }));
}
const dataCurta = s => { const [a, m, d] = String(s).split("-"); return `${d}/${m}`; };
function barrasFuncao(pf, titulo) {
  return G.barras(ORDEM_FUNCOES.map(f => { const x = pf.find(p => p.funcao === f) || { certos: 0, erros: 0 }, t = x.certos + x.erros;
    return { rotulo: `${FUNCOES[f].simbolo} ${fnNome(f)}`, valor: G.pct(x.certos, t), detalhe: t ? `${x.certos} de ${t}` : "", cor: G.COR[f] }; }), { titulo, vazio: "sem lances" });
}

/* =================== PAINEL DO PROFESSOR =================== */
let F = { turma: 0, aluno: 0, de: "", ate: "", modo: "" }, ULT = null;
export async function telaPainel(partes) {
  const main = C.main;
  if (!logado()) return precisaLogin(main, "📊 Painel do professor");
  if (partes[1]) F = { turma: +partes[1], aluno: 0, de: "", ate: "", modo: "" };
  main.innerHTML = `<p class="carregando">Montando o painel…</p>`;
  const q = `&turma=${F.turma || ""}&aluno=${F.aluno || ""}&de=${F.de}&ate=${F.ate}&modo=${F.modo}`;
  let r; try { r = await geral("painel", null, q); } catch (x) {
    if (x.status === 403) { main.innerHTML = `<h1>📊 Painel do professor</h1><div class="aviso">O painel é do professor. O seu progresso está em <a href="#/desempenho">Meu desempenho</a>.</div>`; return; }
    return erroTela(main, x);
  }
  if (!r.turma) { main.innerHTML = `<h1>📊 Painel do professor</h1><div class="aviso">Crie uma turma para ver o painel. <a href="#/turmas">Turmas</a></div>`; return; }
  ULT = r; F.turma = r.turma.id;
  const s = r.resumo, tot = s.certos + s.erros;
  const comp = r.compostos.filter(c => c.erros > 0).slice(0, 8);
  const ev = r.evolucao.map(e => ({ x: dataCurta(e.semana), y: G.pct(e.certos, e.certos + e.erros), n: e.certos + e.erros }));
  const col = ORDEM_FUNCOES.map(f => ({ f, rotulo: `${FUNCOES[f].simbolo} ${fnNome(f)}` }));
  main.innerHTML = `<h1>📊 Painel do professor</h1>
  <form class="filtros cartao" id="pnF" aria-label="Filtros do painel">
    <label class="campo">Turma<select name="turma">${r.turmas.map(t => `<option value="${t.id}" ${t.id === r.turma.id ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></label>
    <label class="campo">Estudante<select name="aluno"><option value="">Toda a turma</option>${r.todos.map(a => `<option value="${a.id}" ${a.id === r.filtros.aluno ? "selected" : ""}>${esc(a.nome)}</option>`).join("")}</select></label>
    <label class="campo">De<input type="date" name="de" value="${esc(r.filtros.de)}"></label>
    <label class="campo">Até<input type="date" name="ate" value="${esc(r.filtros.ate)}"></label>
    <label class="campo">Modalidade<select name="modo"><option value="">Online e sala</option><option value="online" ${r.filtros.modo === "online" ? "selected" : ""}>Só online</option><option value="sala" ${r.filtros.modo === "sala" ? "selected" : ""}>Só sala ao vivo</option></select></label>
    <p class="linha"><button class="bt pri" type="submit">Aplicar</button><button class="bt" type="button" id="pnLimpar">Limpar</button></p>
  </form>
  <p class="linha"><a class="bt" href="#/personalizar/${r.turma.id}">⚙️ Personalizar a turma</a><a class="bt" href="#/modelos">🧩 Modelos de partida</a><a class="bt" href="#/turmas/${r.turma.id}">🏫 Estudantes</a></p>
  <div class="grade kpis">${G.kpi("Estudantes que jogaram", `${s.estudantes} de ${r.todos.length}`)}${G.kpi("Partidas", s.partidas)}${G.kpi("Encaixes certos", s.certos)}${G.kpi("Encaixes recusados", s.erros)}${G.kpi("Taxa de acerto", tot ? G.pct(s.certos, tot) + "%" : "—")}</div>
  <p class="msg">Os filtros valem para as partidas online e da sala, que o servidor confere. O estudo individual (treino, quiz, desafios) é o total salvo na conta de cada estudante.
    A rapidez das jogadas não entra em nenhum número.</p>
  <div class="grade graficos">
   <section class="cartao"><h2>Acerto por função</h2>${barrasFuncao(r.por_funcao, "Taxa de acerto dos encaixes por função em jogo")}</section>
   <section class="cartao"><h2>Compostos com mais recusas</h2>${comp.length ? G.barras(comp.map(c => { const t = c.certos + c.erros; return { rotulo: `${B(c.formula)} · ${FUNCOES[c.funcao].simbolo} ${fnNome(c.funcao)}`, valor: G.pct(c.erros, t), detalhe: `${c.erros} de ${t}`, cor: G.COR[c.funcao] }; }), { titulo: "Taxa de recusa dos encaixes que envolveram cada composto" }) : `<p class="msg">Nenhuma recusa no período.</p>`}</section>
   <section class="cartao"><h2>Evolução semana a semana</h2>${G.linha(ev, { titulo: "Taxa de acerto dos encaixes por semana" })}</section>
  </div>
  <h2>Recusas por estudante e função (mapa de calor)</h2>
  ${r.alunos.length ? G.calor(r.alunos.map(a => ({ rotulo: a.nome, a })), col, (l, c) => { const x = l.a.por_funcao[c.f] || {}, n = (x.certos || 0) + (x.erros || 0); return n ? { taxa: G.pct(x.erros || 0, n), n, dica: `${l.rotulo} · ${fnNome(c.f)}: ` } : null; },
     { titulo: "Estudante", legenda: "Taxa de recusa (número pequeno: quantos lances). Quanto mais escuro, mais recusas." }) : "<p>Ninguém na turma ainda.</p>"}
  <h2>Participação e estudo individual</h2>
  <div class="tabela"><table><thead><tr><th>Estudante</th><th>Partidas</th><th>Vitórias</th><th>Certos / recusados</th><th>Acerto</th><th>XP</th><th>Quiz (melhor por nível)</th><th>Desafios</th><th>Dicas no treino</th><th>Módulos</th><th>Missões</th><th>Ajustes</th></tr></thead><tbody>
   ${r.alunos.map(a => { const t = a.certos + a.erros, e = a.estudo; return `<tr><td>${esc(a.nome)}</td><td>${a.partidas}</td><td>${a.vitorias}</td><td>${a.certos} / ${a.erros}</td><td>${t ? G.pct(a.certos, t) + "%" : "—"}</td>
     <td>${e ? e.xp : "—"}</td><td>${e ? `${e.quiz.sessoes} quiz${Object.keys(e.quiz.melhor_nivel).length ? " · " + Object.entries(e.quiz.melhor_nivel).map(([n, v]) => `N${n} ${v}%`).join(", ") : ""}` : "—"}</td>
     <td>${e ? e.desafios : "—"}</td><td>${e ? e.dicas : "—"}</td><td>${e ? `${e.modulos} de 9` : "—"}</td><td>${e ? e.missoes : "—"}</td><td><small>${a.ajustes.map(x => AJ[x] || x).join(" · ") || "—"}</small></td></tr>`; }).join("")}</tbody></table></div>
  <p class="msg">Você vê só os ajustes de acessibilidade ligados, nunca o tipo de deficiência. Usar os ajustes nunca reduz pontos nem XP.</p>
  <h2>Metas coletivas da turma</h2><ul class="missoes cartao">${r.coletiva.map(m => `<li class="${m.feito ? "feita" : ""}"><span>${m.emoji} ${esc(m.nome)}</span>${G.progresso(m.valor, m.meta, m.nome)}<small>${m.valor} de ${m.meta}</small></li>`).join("")}</ul>
  <h2>Relatórios</h2><p class="linha"><button type="button" class="bt" id="pnPdf">🖨 PDF (imprimir)</button><button type="button" class="bt" id="pnXlsx">⬇ Excel (.xlsx)</button><button type="button" class="bt" id="pnCsv">⬇ CSV</button></p><p id="pnMsg" class="msg" aria-live="polite"></p>`;
  const f = $("#pnF");
  f.addEventListener("submit", e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); F = { turma: +d.turma, aluno: +d.aluno || 0, de: d.de, ate: d.ate, modo: d.modo }; telaPainel([]); });
  f.turma.addEventListener("change", () => { F = { turma: +f.turma.value, aluno: 0, de: "", ate: "", modo: "" }; telaPainel([]); });
  $("#pnLimpar").addEventListener("click", () => { F = { turma: F.turma, aluno: 0, de: "", ate: "", modo: "" }; telaPainel([]); });
  $("#pnCsv").addEventListener("click", () => exportar("csv"));
  $("#pnXlsx").addEventListener("click", () => exportar("xlsx"));
  $("#pnPdf").addEventListener("click", () => exportar("pdf"));
}
function tabelasDoPainel(r) {
  const filtro = `${r.filtros.de || "início"} a ${r.filtros.ate || "hoje"} · ${r.filtros.modo === "online" ? "só online" : r.filtros.modo === "sala" ? "só sala ao vivo" : "online e sala"}`;
  const alunos = { nome: "Estudantes", cab: ["Estudante", "Partidas", "Vitórias", "Encaixes certos", "Encaixes recusados", "Acerto (%)", ...ORDEM_FUNCOES.map(f => `Recusas · ${fnNome(f)}`), "XP", "Quiz feitos", "Desafios", "Dicas no treino", "Módulos", "Missões", "Ajustes de acessibilidade"],
    linhas: r.alunos.map(a => { const t = a.certos + a.erros, e = a.estudo || {}; return [a.nome, a.partidas, a.vitorias, a.certos, a.erros, t ? G.pct(a.certos, t) : "", ...ORDEM_FUNCOES.map(f => (a.por_funcao[f] || {}).erros || 0),
      e.xp ?? "", e.quiz ? e.quiz.sessoes : "", e.desafios ?? "", e.dicas ?? "", e.modulos ?? "", e.missoes ?? "", a.ajustes.join(", ")]; }) };
  const funcoes = { nome: "Por função", cab: ["Função", "Encaixes certos", "Recusados", "Acerto (%)"], linhas: r.por_funcao.map(x => [fnNome(x.funcao), x.certos, x.erros, x.certos + x.erros ? G.pct(x.certos, x.certos + x.erros) : ""]) };
  const comp = { nome: "Compostos", cab: ["Fórmula", "Função", "Encaixes certos", "Recusados", "Recusa (%)"], linhas: r.compostos.map(c => [B(c.formula), fnNome(c.funcao), c.certos, c.erros, G.pct(c.erros, c.certos + c.erros)]) };
  const evo = { nome: "Evolução", cab: ["Semana (segunda-feira)", "Encaixes certos", "Recusados", "Acerto (%)"], linhas: r.evolucao.map(e => [e.semana, e.certos, e.erros, G.pct(e.certos, e.certos + e.erros)]) };
  const res = { nome: "Resumo", cab: ["Indicador", "Valor"], linhas: [["Turma", r.turma.nome], ["Período e modalidade", filtro], ["Estudantes que jogaram", r.resumo.estudantes], ["Estudantes na turma", r.todos.length], ["Partidas", r.resumo.partidas],
    ["Encaixes certos", r.resumo.certos], ["Encaixes recusados", r.resumo.erros], ["Gerado em", new Date().toLocaleString("pt-BR")], ["Fonte", "Dominó Inorgânico Digital · GEPTEC – IFAL Campus Batalha · registros do servidor"]] };
  return { filtro, abas: [res, alunos, funcoes, comp, evo] };
}
async function exportar(tipo) {
  const r = ULT; if (!r) return;
  const msg = $("#pnMsg"); msg.textContent = "Gerando…";
  try {
    const X = await EXP(), { filtro, abas } = tabelasDoPainel(r), nome = `painel-domino-${X.limpo ? X.limpo(r.turma.nome) : "turma"}`;
    if (tipo === "csv") await X.baixar(X.csv(abas[1].cab, abas[1].linhas), `${nome}.csv`);
    else if (tipo === "xlsx") await X.baixar(await X.xlsx(abas), `${nome}.xlsx`);
    else {
      const tab = a => `<h2>${esc(a.nome)}</h2><table><thead><tr>${a.cab.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${a.linhas.map(l => `<tr>${l.map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      const graf = [...document.querySelectorAll("main .graficos figure")].map(f => f.outerHTML).join("");
      X.imprimir(`<h1>Painel do Dominó Inorgânico · ${esc(r.turma.nome)}</h1><p>${esc(filtro)} · gerado em ${esc(new Date().toLocaleString("pt-BR"))}</p>${graf}${abas.map(tab).join("")}
        <p>Os números vêm só dos registros reais do servidor e do progresso salvo na conta. A rapidez das jogadas não é usada como medida de aprendizagem.</p>
        <p>Referência: ${esc(CREDITOS.autores)}, Dominó Inorgânico (Capítulo 04), ${esc(CREDITOS.doi)} · Linhas de Pesquisa 1 e 4 do GEPTEC.</p>`, `Painel ${r.turma.nome}`);
    }
    msg.textContent = tipo === "pdf" ? "Na janela de impressão, escolha “Salvar como PDF”." : "Arquivo baixado.";
  } catch (x) { msg.textContent = "⚠️ " + x.message; }
}

/* =================== PERSONALIZAR A TURMA (ranking e XP) =================== */
export async function telaPersonalizar(partes) {
  const main = C.main, id = +partes[1];
  if (!logado()) return precisaLogin(main, "⚙️ Personalizar a turma");
  let r; try { r = await geral("turmas"); } catch (x) { return erroTela(main, x, "#/turmas"); }
  const t = r.turmas.find(x => x.id === id);
  if (!t) return erroTela(main, new Error("Turma não encontrada entre as suas."), "#/turmas");
  const xp = t.cfg.xp || {};
  main.innerHTML = `<h1>⚙️ ${esc(t.nome)}: personalização</h1>
  <form class="cartao" id="psF">
   <h2>Ranking</h2>
   <label><input type="checkbox" name="ranking" ${t.cfg.ranking ? "checked" : ""}> Mostrar o ranking da turma aos estudantes</label>
   <p class="msg">Desligado por padrão. Ligado, cada estudante vê os 10 primeiros e a própria posição, nunca as últimas. Quem não autorizar aparece como “Participante”.</p>
   <h2>Valores de XP</h2><p class="msg">O XP é independente dos pontos da partida. Vazio = valor padrão. De 0 a 200. Vale para os estudantes desta turma (se o estudante estiver em mais de uma turma, vale a mais recente).</p>
   <div class="tabela"><table><thead><tr><th>Ação</th><th>Padrão</th><th>Nesta turma</th></tr></thead><tbody>
    ${r.xp_chaves.map(k => `<tr><td>${esc(XP_NOMES[k] || k)}</td><td>${XP_PADRAO[k] ?? "—"}</td><td><input type="number" min="0" max="200" inputmode="numeric" name="xp_${k}" value="${xp[k] ?? ""}" aria-label="XP de ${esc(XP_NOMES[k] || k)}" style="width:6rem"></td></tr>`).join("")}</tbody></table></div>
   <p class="linha"><button class="bt pri" type="submit">💾 Salvar</button><a class="bt" href="#/painel/${t.id}">← Painel</a></p><p id="psMsg" class="msg" aria-live="polite"></p></form>`;
  $("#psF").addEventListener("submit", async e => {
    e.preventDefault();
    const d = new FormData(e.target), x = {};
    r.xp_chaves.forEach(k => { const v = d.get("xp_" + k); if (v !== "" && v != null) x[k] = +v; });
    try { await geral("turma_cfg", { id, ranking: d.get("ranking") === "on", xp: x }); $("#psMsg").textContent = "✅ Salvo. Os estudantes recebem os novos valores ao entrar."; } catch (x2) { $("#psMsg").textContent = "⚠️ " + x2.message; }
  });
}

/* =================== MODELOS DE PARTIDA (modo personalizado) =================== */
export const resumoModelo = c => `${c.pecas ? c.pecas.length : 28} peças · até ${c.porMao || 6} por mão · meta ${c.meta || 3} · ${c.criterio === "atomos" ? "Z × átomos" : "soma dos Z"} · explicações ${c.explicacoes === "fim" ? "no fim" : "na hora"} · consulta ${c.consulta === "bloqueada" ? "bloqueada" : "liberada"}${c.duracao ? ` · cerca de ${c.duracao} min` : ""}`;
export async function telaModelos(partes) {
  const main = C.main;
  if (!logado()) return precisaLogin(main, "🧩 Modelos de partida");
  let r, tu; try { [r, tu] = await Promise.all([geral("modelos"), geral("turmas").catch(() => ({ turmas: [] }))]); } catch (x) { return erroTela(main, x); }
  if (!r.meus) { main.innerHTML = `<h1>🧩 Modelos de partida</h1><div class="aviso">Os modelos são do professor. Os da sua turma aparecem em <a href="#/jogar">Jogar</a>.</div>`; return; }
  const ed = partes[1] === "novo" ? {} : partes[1] ? r.modelos.find(m => m.id === +partes[1]) : null;
  if (ed) return editorModelo(ed, tu.turmas);
  main.innerHTML = `<h1>🧩 Modelos de partida</h1>
   <p class="lead">No modo personalizado, você escolhe as peças, quantas vão para cada mão, a meta, as regras e o objetivo pedagógico.
    O modelo serve para abrir uma sala ao vivo, criar uma mesa online e, se for de uma turma, os estudantes jogam contra o computador em “Jogar”.</p>
   <p><a class="bt pri" href="#/modelos/novo">➕ Novo modelo</a> <a class="bt" href="#/painel">📊 Painel</a></p>
   ${r.modelos.length ? `<div class="grade">${r.modelos.map(m => `<div class="cartao"><h3>${esc(m.nome)}</h3>${m.objetivo ? `<p>🎯 ${esc(m.objetivo)}</p>` : ""}
     <p class="msg">${esc(resumoModelo(m.cfg))}${m.turma ? ` · turma ${esc(m.turma)}` : " · sem turma"}</p>
     <p class="linha"><a class="bt mini" href="#/modelos/${m.id}">✏️ Editar</a><a class="bt mini" href="#/aovivo?modelo=${m.id}">👩‍🏫 Abrir sala</a><a class="bt mini" href="#/jogar?modelo=${m.id}">🎲 Testar</a>
     <button type="button" class="bt mini" data-ex="${m.id}">🗑 Apagar</button></p></div>`).join("")}</div>` : "<p>Nenhum modelo ainda.</p>"}`;
  main.querySelectorAll("[data-ex]").forEach(b => b.addEventListener("click", async () => { if (confirm("Apagar este modelo?")) { await geral("modelo_excluir", { id: +b.dataset.ex }).catch(x => alert(x.message)); telaModelos([]); } }));
}
function editorModelo(m, turmas) {
  const main = C.main, c = m.cfg || {}, sel = new Set(c.pecas || PECAS.map(p => p.id));
  const r = (n, v, t, atual) => `<label><input type="radio" name="${n}" value="${v}" ${String(atual) === String(v) ? "checked" : ""}> ${t}</label>`;
  main.innerHTML = `<h1>🧩 ${m.id ? "Editar o modelo" : "Novo modelo de partida"}</h1>
  <form class="cartao" id="moF">
   <label class="campo">Nome<input name="nome" maxlength="80" required value="${esc(m.nome || "")}" placeholder="Ex.: Só óxidos e sais"></label>
   <label class="campo">Objetivo pedagógico<textarea name="objetivo" maxlength="400" rows="2" placeholder="Ex.: Diferenciar óxidos de sais pela fórmula.">${esc(m.objetivo || "")}</textarea></label>
   <label class="campo">Turma (os estudantes dela jogam este modelo contra o computador)<select name="turma_id"><option value="">Nenhuma</option>${turmas.map(t => `<option value="${t.id}" ${t.id === m.turma_id ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></label>
   <label class="campo">Duração sugerida (minutos; 0 = livre). É só uma orientação: não há cronômetro.<input type="number" name="duracao" min="0" max="180" value="${c.duracao || 0}" style="width:7rem"></label>
   <fieldset><legend>Jogadores (mesa online e contra o computador)</legend><div class="opcoes">${[2, 3, 4].map(n => r("jogadores", n, n, c.jogadores || 2)).join("")}</div></fieldset>
   <fieldset><legend>Peças por mão</legend><div class="opcoes">${[3, 4, 5, 6, 7].map(n => r("porMao", n, n, c.porMao || 6)).join("")}</div></fieldset>
   <fieldset><legend>Meta da partida</legend><div class="opcoes">${[1, 2, 3, 4, 5, 6].map(n => r("meta", n, `${n} ponto${n > 1 ? "s" : ""}`, c.meta || 3)).join("")}</div></fieldset>
   <fieldset><legend>Pontos das peças</legend><div class="opcoes">${r("criterio", "distintos", "Soma dos Z dos elementos", c.criterio || "distintos")}${r("criterio", "atomos", "Z × número de átomos", c.criterio)}</div></fieldset>
   <fieldset><legend>Empate no fechamento</legend><div class="opcoes">${r("empate", "ninguem", "Rodada sem vencedor", c.empate || "ninguem")}${r("empate", "menos_pecas", "Vence quem tem menos peças", c.empate)}</div></fieldset>
   <fieldset><legend>Explicação dos erros</legend><div class="opcoes">${r("explicacoes", "agora", "Na hora", c.explicacoes || "agora")}${r("explicacoes", "fim", "Só no fim da rodada", c.explicacoes)}</div></fieldset>
   <fieldset><legend>Consulta à tabela periódica</legend><div class="opcoes">${r("consulta", "livre", "Liberada", c.consulta || "livre")}${r("consulta", "bloqueada", "Bloqueada", c.consulta)}</div></fieldset>
   <fieldset><legend>Peças do baralho (de 10 a 28)</legend>
     <p class="linha"><button type="button" class="bt mini" data-todas="1">Todas</button><button type="button" class="bt mini" data-todas="0">Nenhuma</button>
      ${ORDEM_FUNCOES.map(f => `<button type="button" class="bt mini" data-fn="${f}">+ fórmulas de ${fnNome(f).toLowerCase()}</button>`).join("")}</p>
     <div class="pecas-escolha">${PECAS.map(p => `<label><input type="checkbox" name="peca" value="${p.id}" ${sel.has(p.id) ? "checked" : ""}> <span class="selo fn fn-${p.rotulo}">${FUNCOES[p.rotulo].simbolo} ${fnNome(p.rotulo)}</span> | <b class="formula">${B(p.formula)}</b> <small>(${fnNome(M.funcaoDe(p.formula)).toLowerCase()})</small></label>`).join("")}</div>
     <p id="moInfo" class="msg" aria-live="polite"></p></fieldset>
   <p class="linha"><button class="bt pri" type="submit">💾 Salvar o modelo</button><a class="bt" href="#/modelos">Cancelar</a></p><p id="moMsg" class="msg" aria-live="polite"></p></form>`;
  const f = $("#moF");
  const info = () => {
    const d = new FormData(f), ids = d.getAll("peca").map(Number), j = +d.get("jogadores"), b = M.baralho(ids, +d.get("porMao"), j);
    const n = ids.length, forms = ORDEM_FUNCOES.map(fn => `${FUNCOES[fn].simbolo} ${ids.filter(i => M.funcaoDe(M.PECA[i].formula) === fn).length}`).join(" ");
    $("#moInfo").innerHTML = n < 10 ? `⚠️ ${n} peça(s): escolha pelo menos 10 (com menos, vale o baralho inteiro).` : !b.pecas && n < 28 ? `⚠️ Com ${j} jogadores são precisas pelo menos ${3 * j} peças (3 por mão); com ${n}, vale o baralho inteiro. Numa sala, as mesas com mais jogadores também usam o baralho inteiro.` :
      `${n} peça(s) · fórmulas por função: ${forms} · com ${j} jogadores: ${b.porMao} por mão e ${n - b.porMao * j} no dorme.${b.porMao < +d.get("porMao") ? " A mão diminuiu para caber." : ""}`;
  };
  f.addEventListener("change", info); info();
  f.querySelectorAll("[data-todas]").forEach(b => b.addEventListener("click", () => { f.querySelectorAll("[name=peca]").forEach(c => c.checked = b.dataset.todas === "1"); info(); }));
  f.querySelectorAll("[data-fn]").forEach(b => b.addEventListener("click", () => { f.querySelectorAll("[name=peca]").forEach(c => { if (M.funcaoDe(M.PECA[+c.value].formula) === b.dataset.fn) c.checked = true; }); info(); }));
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const d = new FormData(f), ids = d.getAll("peca").map(Number);
    const cfg = { pecas: ids.length >= 10 && ids.length < 28 ? ids : [], jogadores: +d.get("jogadores"), porMao: +d.get("porMao"), meta: +d.get("meta"), criterio: d.get("criterio"), empate: d.get("empate"),
      explicacoes: d.get("explicacoes"), consulta: d.get("consulta"), duracao: +d.get("duracao") || 0 };
    try { await geral("modelo_salvar", { id: m.id || 0, nome: d.get("nome"), objetivo: d.get("objetivo"), turma_id: +d.get("turma_id") || null, cfg }); location.hash = "#/modelos"; }
    catch (x) { $("#moMsg").textContent = "⚠️ " + x.message; }
  });
}
/* modelos que o estudante (ou o professor) pode jogar contra o computador, na tela Jogar */
export async function modelosParaJogar(el, jogar, pedido) {
  if (!logado()) return;
  let r; try { r = await geral("modelos"); } catch (e) { return; }
  const l = r.modelos;
  if (pedido) { const m = l.find(x => x.id === pedido); if (m) return jogar(m); }
  if (!l.length) return;
  el.innerHTML = `<section class="cartao" style="margin:1rem 0"><h2>🧩 Partidas preparadas pelo professor</h2>${l.map(m => `<div class="linha" style="justify-content:space-between;border-top:1px solid var(--borda);padding:.5rem 0">
     <div><b>${esc(m.nome)}</b>${m.turma ? ` <small>· ${esc(m.turma)}</small>` : ""}${m.objetivo ? `<br>🎯 ${esc(m.objetivo)}` : ""}<br><small>${esc(resumoModelo(m.cfg))}</small></div>
     <button type="button" class="bt pri" data-jm="${m.id}">▶ Jogar</button></div>`).join("")}<p class="msg">Contra o computador (nível médio), com as regras e as peças que o professor escolheu.</p></section>`;
  el.querySelectorAll("[data-jm]").forEach(b => b.addEventListener("click", () => jogar(l.find(x => x.id === +b.dataset.jm))));
}

/* =================== CERTIFICADO =================== */
export async function telaCertificado(partes) {
  const main = C.main, cod = String(partes[1] || "").toUpperCase();
  if (!logado()) return precisaLogin(main, "📜 Certificado");
  main.innerHTML = `<p class="carregando">Gerando o certificado…</p>`;
  let c; try { c = await geral("certificado", null, `&codigo=${encodeURIComponent(cod)}`); } catch (x) { return erroTela(main, x, "#/desempenho"); }
  const link = location.href.split("#")[0] + "#/verificar/" + c.verificacao;
  const html = `<div class="certificado">
    <p class="cert-topo">Instituto Federal de Alagoas · Campus Batalha · GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência</p>
    <h1>Certificado de participação</h1>
    <p>Certificamos que <b>${esc(c.nome)}</b> participou da atividade <b>“${esc(c.atividade)}”</b> (${c.tipo === "campeonato" ? "campeonato" : "aula ao vivo"}) com o
      <b>Dominó Inorgânico Digital</b>, conduzida por ${esc(c.professor)}${c.instituicao ? ` (${esc(c.instituicao)})` : ""}, em ${esc(c.periodo)}.</p>
    <p>Jogou ${c.partidas} partida(s), com ${c.certos} encaixe(s) químico(s) certo(s)${c.vitorias ? ` e ${c.vitorias} vitória(s)` : ""}${c.posicao ? `, e ficou em ${c.posicao}º lugar entre ${c.participantes} participantes` : ""}.</p>
    <p class="cert-ref">Jogo baseado no Capítulo 04 de <i>${esc(CREDITOS.obra)}</i> (${esc(CREDITOS.autores)}; ${esc(CREDITOS.doi)}). Linhas de Pesquisa 1 e 4 do GEPTEC.</p>
    <p class="cert-cod">Código de verificação: <b>${esc(c.verificacao)}</b><br>Confira em: ${esc(link)}</p></div>`;
  main.innerHTML = `${html}<p class="linha nao-imprime"><button type="button" class="bt pri" id="ctImp">🖨 Imprimir ou salvar em PDF</button><a class="bt" href="#/desempenho">← Meu desempenho</a></p><p id="ctMsg" class="msg"></p>`;
  $("#ctImp").addEventListener("click", async () => {
    try { const X = await EXP(); X.imprimir(`<style>.certificado{border:6px double #0d3b66;padding:1.6cm;text-align:center}.cert-topo,.cert-ref,.cert-cod{font-size:9.5pt;color:#4a5b70}</style>${html}`, `Certificado ${c.atividade}`); $("#ctMsg").textContent = "Na janela de impressão, escolha “Salvar como PDF”."; }
    catch (x) { $("#ctMsg").textContent = "⚠️ " + x.message; }
  });
}
export async function telaVerificar(partes) {
  const main = C.main, c = String(partes[1] || "").toUpperCase();
  main.innerHTML = `<p class="carregando">Conferindo…</p>`;
  let r; try { r = await geral("certificado_verificar", null, `&c=${encodeURIComponent(c)}`); } catch (x) { return erroTela(main, x); }
  main.innerHTML = `<h1>📜 Verificação de certificado</h1>${r.valido
    ? `<div class="aviso ok">✅ Certificado válido: <b>${esc(r.nome)}</b> participou de <b>“${esc(r.atividade)}”</b> (${r.tipo === "campeonato" ? "campeonato" : "aula ao vivo"}), última partida em ${esc(r.data)}.</div>`
    : `<div class="aviso erro">Código não encontrado. Confira se foi digitado igual ao do certificado.</div>`}
    <form class="linha" id="vfF"><label class="campo">Código<input id="vfC" value="${esc(c)}" maxlength="17" autocapitalize="characters"></label><button class="bt" type="submit">Conferir</button></form>`;
  $("#vfF").addEventListener("submit", e => { e.preventDefault(); location.hash = "#/verificar/" + $("#vfC").value.trim().toUpperCase(); });
}
