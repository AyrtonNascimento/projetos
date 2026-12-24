/* SeparaLab 360° · Turmas: o estudante entra com o código e vê as tarefas; o professor cria turmas,
   acompanha o progresso (pontos, atividades e acertos por eixo — nunca as justificativas escritas) e abre aulas ao vivo. */
import { $, $$, esc, P, CATEGORIAS, NIVEIS, NIVEL_CURTO, nivelXp } from "./util.js?v=20261224d";
import { turmas, sala, logado } from "./rede.js?v=20261224d";
import { METODOS } from "./metodos.js?v=20261224d";
import { FICHAS } from "./fichas.js?v=20261224d";
import { LABS } from "./laboratorios.js?v=20261224d";
import { MISSOES } from "./separaflow.js?v=20261224d";
import { imprimir, barraPdf, emFormato } from "./relatorio.js?v=20261224d";
import { PESOS_PADRAO, ROTULOS_PESOS, PESOS_EXP, ROT_EXP, definirPesosDe } from "./pesosturma.js?v=20261224d";

/* o que o professor pode pedir: rota do SeparaLab → nome */
const OPCOES = [
  ["Aprender", [["materia", "Matéria e suas transformações"], ["substancias", "Substâncias puras e misturas"], ["fases", "Fases e Componentes"], ["propriedades", "Propriedades físicas"]]],
  ["Construir e simular", [["mixbuilder", "MixBuilder + FaseCheck"], ["transformacoes", "Simulador de transformação das fases"], ["curvas", "Curvas de aquecimento e resfriamento"], ["destilacao", "Destilação simples guiada"], ["vidrarias", "Vidrarias e equipamentos"]]],
  ["Processos (12 etapas)", Object.keys(FICHAS).map(id => ["processo/" + id, METODOS[id] ? METODOS[id].nome : id])],
  ["Laboratórios temáticos", LABS.map(l => ["laboratorios/" + l[0], l[2]])],
  ["Missões do SeparaFlow", MISSOES.map(m => ["separaflow/" + m.id, m.nome])],
  ["Quiz", [["quiz/diagnostico", "Avaliação diagnóstica"], ["quiz/final", "Avaliação final"], ["quiz/treino", "Treino"]]]
];
const NOME = Object.fromEntries(OPCOES.flatMap(g => g[1]));
const CHAVE = { materia: "fenomenos", substancias: "substancias", propriedades: "propriedades", curvas: "curvas", destilacao: "destilacao-guiada", vidrarias: "vidrarias" };
const PREFIXO = { mixbuilder: "fasecheck:", fases: "sistema:", transformacoes: "transformacao:" };
/* a tarefa conta como feita quando a atividade correspondente tem pontos no progresso */
export function feita(ref, ativ){
  const [r, x] = ref.split("/"), k = Object.keys(ativ || {});
  if (r === "processo") return !!ativ["processo:" + x];
  if (r === "laboratorios") return !!ativ["lab:" + x];
  if (r === "separaflow") return !!ativ["missao:" + x];
  if (r === "quiz") return !!ativ["quiz:" + x];
  if (CHAVE[r]) return !!ativ[CHAVE[r]];
  if (PREFIXO[r]) return k.some(a => a.startsWith(PREFIXO[r]) || (r === "fases" && a === "sistemas-abertos"));
  return null;
}
const ATALHOS = { tempo: "⏱", contraste: "◐", fonte: "A+", leitor: "🔊", movimento: "🐢", dislexia: "Aa", libras: "🤟" };
const xpDe = ativ => Object.values(ativ || {}).reduce((s, a) => s + (a.p || 0), 0);
const pct = (a, b) => b ? Math.round(a / b * 100) : null;
const data = d => d ? d.split("-").reverse().join("/") : "—";

let vivo = true;
export function montar(el, params = []){
  vivo = true;
  el.innerHTML = `<h1>👩‍🏫 Turmas</h1>
    <p class="lead">Entre na turma com o código que o professor passar. Quem dá aula cria turmas, propõe tarefas, acompanha o progresso e abre aulas ao vivo.</p>
    <div id="tu"><p class="dica">Esperando o login na conta GEPTEC…</p></div>`;
  const box = $("#tu", el);
  logado().then(u => { if (!vivo) return; if (!u) { box.innerHTML = `<div class="feedback info">Faça login para usar as turmas.</div>`; return; } params[0] ? abrirTurma(box, +params[0]) : inicio(box); });
  return { desmontar(){ vivo = false; } };
}

const erroEm = (box, e) => { box.innerHTML = `<div class="feedback erro" role="alert">⚠️ ${esc(e.message)}</div><p><button class="bt" type="button" onclick="location.reload()">Tentar de novo</button></p>`; };
const msg = (el, tipo, t) => { el.innerHTML = t ? `<div class="feedback ${tipo}" role="status">${t}</div>` : ""; };

async function inicio(box){
  let D; try { D = await turmas("eu"); } catch (e) { return erroEm(box, e); }
  if (!vivo) return;
  const prof = D.papel !== "estudante";
  box.innerHTML = `
    <section class="tu-bloco">
      <h2>🎒 Minhas turmas</h2>
      <form class="linha" id="tuEntrar"><label>Código da turma <input name="codigo" maxlength="8" autocomplete="off" required placeholder="EX: K7P2QM" class="codigo"></label><button class="bt pri">Entrar</button></form>
      <div id="tuEntrarMsg"></div>
      ${D.minhas.length ? D.minhas.map(t => turmaAluno(t)).join("") : `<p class="vazio">Você ainda não está em nenhuma turma.</p>`}
      <p><a class="bt" href="#/aovivo">📡 Entrar numa aula ao vivo</a></p>
    </section>
    ${prof ? `<section class="tu-bloco">
      <h2>🧑‍🏫 Turmas que conduzo</h2>
      ${D.conduzo.length ? `<div class="grade">${D.conduzo.map(t => `<a class="cartao" href="#/turmas/${t.id}"><b>${esc(t.nome)}</b><span>${esc(NIVEL_CURTO[t.nivel] || "")} · ${t.alunos} estudante(s)</span><span class="etiqueta azul">código ${esc(t.codigo)}</span></a>`).join("")}</div>` : `<p class="vazio">Nenhuma turma criada ainda.</p>`}
      <form class="linha" id="tuCriar"><label>Nome da turma <input name="nome" maxlength="80" required placeholder="3º ano B, 2026"></label>
        <label>Nível <select name="nivel">${Object.entries(NIVEIS).map(([k, v]) => `<option value="${k}"${k === P.nivel ? " selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
        <button class="bt pri">Criar turma</button></form><div id="tuCriarMsg"></div>
      <p><a class="bt" href="#/aovivo">📡 Aulas ao vivo</a></p>
    </section>` : `<section class="tu-bloco"><h2>🧑‍🏫 Você dá aula?</h2>
      ${D.pedido === "pendente" ? `<div class="feedback info">Seu pedido de perfil de professor está com o administrador. Assim que for aprovado, esta parte libera a criação de turmas e aulas ao vivo.</div>`
      : `${D.pedido === "recusado" ? `<div class="feedback erro">O pedido anterior não foi aprovado. Você pode mandar outro com mais informações.</div>` : ""}
      <p>Peça o perfil de professor. Quem já é professor aprovado no OrganiLab, no GeoMol, no Farm ou no NÚCLEO LAB já pode usar.</p>
      <form id="tuPedir" class="pilha"><label>Escola ou instituição <input name="instituicao" maxlength="160" required></label>
        <label>Mensagem (opcional) <textarea name="mensagem" maxlength="400" rows="2" placeholder="Disciplina, turmas, como pretende usar"></textarea></label>
        <button class="bt pri">Pedir perfil de professor</button></form><div id="tuPedirMsg"></div>`}</section>`}
    ${D.pedidos && D.pedidos.length ? `<section class="tu-bloco"><h2>🛡️ Pedidos de professor (administração)</h2>
      <div class="tabela"><table class="tabela"><thead><tr><th>Nome</th><th>E-mail</th><th>Instituição</th><th>Mensagem</th><th>Data</th><th>Situação</th></tr></thead><tbody>
      ${D.pedidos.map(p => `<tr><td>${esc(p.nome)}</td><td>${esc(p.email)}</td><td>${esc(p.instituicao)}</td><td>${esc(p.mensagem)}</td><td>${data(p.criado_em)}</td>
        <td>${p.status === "pendente" ? `<button class="bt mini pri" data-dec="aprovado" data-u="${p.usuario_id}">Aprovar</button> <button class="bt mini" data-dec="recusado" data-u="${p.usuario_id}">Recusar</button>` : esc(p.status)}</td></tr>`).join("")}
      </tbody></table></div></section>` : ""}`;

  $("#tuEntrar", box).onsubmit = async e => { e.preventDefault(); const m = $("#tuEntrarMsg", box);
    try { const r = await turmas("turma_entrar", { codigo: e.target.codigo.value }); msg(m, "ok", `✅ Você entrou na turma <b>${esc(r.turma)}</b>.`); setTimeout(() => vivo && inicio(box), 900); }
    catch (er) { msg(m, "erro", "⚠️ " + esc(er.message)); } };
  $$("[data-sair]", box).forEach(b => b.onclick = async () => { if (!confirm("Sair desta turma? Você pode voltar depois com o código.")) return; try { await turmas("turma_sair", { id: +b.dataset.sair }); inicio(box); } catch (er) { alert(er.message); } });
  const fc = $("#tuCriar", box); if (fc) fc.onsubmit = async e => { e.preventDefault();
    try { const r = await turmas("turma_criar", { nome: fc.nome.value, nivel: fc.nivel.value }); location.hash = "#/turmas/" + r.id; } catch (er) { msg($("#tuCriarMsg", box), "erro", "⚠️ " + esc(er.message)); } };
  const fp = $("#tuPedir", box); if (fp) fp.onsubmit = async e => { e.preventDefault();
    try { await turmas("professor_solicitar", { instituicao: fp.instituicao.value, mensagem: fp.mensagem.value }); inicio(box); } catch (er) { msg($("#tuPedirMsg", box), "erro", "⚠️ " + esc(er.message)); } };
  $$("[data-dec]", box).forEach(b => b.onclick = async () => { try { await turmas("professor_decidir", { usuario_id: +b.dataset.u, status: b.dataset.dec }); inicio(box); } catch (er) { alert(er.message); } });
}

function turmaAluno(t){
  const tar = t.tarefas || [];
  return `<details class="tu-turma" open><summary><b>${esc(t.nome)}</b> <span class="dica">· ${esc(NIVEL_CURTO[t.nivel] || "")} · prof. ${esc(t.professor)}</span></summary>
    ${tar.length ? `<ul class="tu-tarefas">${tar.map(x => { const f = x.tipo === "rota" ? feita(x.ref, P.ativ) : null, atras = x.prazo && !f && x.prazo < new Date().toISOString().slice(0, 10);
      return `<li class="${f ? "feita" : ""}"><span class="tu-check" aria-hidden="true">${f ? "✅" : f === false ? "⬜" : "🔗"}</span>
        <div><a href="${x.tipo === "link" ? esc(x.ref) : "#/" + esc(x.ref)}"${x.tipo === "link" ? ' target="_blank" rel="noopener"' : ""}><b>${esc(x.titulo)}</b></a>
        ${x.recado ? `<p class="dica">${esc(x.recado)}</p>` : ""}
        <span class="dica">${f ? "feita" : f === false ? "a fazer" : "link externo"}${x.prazo ? ` · prazo ${data(x.prazo)}` : ""}${atras ? ` · <b class="atrasada">prazo passou</b>` : ""}</span></div></li>`; }).join("")}</ul>`
    : `<p class="vazio">Sem tarefas por enquanto.</p>`}
    ${t.pesos ? `<p class="dica">⚖️ Esta turma tem pesos de avaliação próprios, definidos pelo professor: eles valem no FaseCheck e nas etapas dos processos.</p>` : ""}
    <p><button class="bt mini" type="button" data-sair="${t.id}">Sair da turma</button></p></details>`;
}

/* ---------- painel do professor: uma turma ---------- */
async function abrirTurma(box, id){
  let D; try { D = await turmas("turma", null, "&id=" + id); } catch (e) { return erroEm(box, e); }
  if (!vivo) return;
  const T = D.turma, al = D.alunos, tar = D.tarefas;
  const linhas = al.map(a => {
    const at = a.prog.ativ || {}, xp = xpDe(at), cat = a.prog.cat || {};
    const tot = f => Object.values(cat).reduce((s, c) => [s[0] + c[f][0], s[1] + c[f][1]], [0, 0]);
    const d = tot("diag"), fi = tot("final"), pr = tot("pratica");
    return { a, xp, n: Object.keys(at).length, nivel: nivelXp(xp).n, diag: pct(d[1], d[0]), fin: pct(fi[1], fi[0]), prat: pct(pr[1], pr[0]), feitas: tar.filter(x => x.tipo === "rota" && feita(x.ref, at)).length, cat };
  });
  const eixos = Object.keys(CATEGORIAS);
  const media = k => { let s = [0, 0]; linhas.forEach(l => { const c = l.cat[k]; if (c) ["diag", "pratica", "final"].forEach(f => { s[0] += c[f][0]; s[1] += c[f][1]; }); }); return pct(s[1], s[0]); };
  const cor = p => p == null ? "" : p >= 70 ? "bom" : p >= 50 ? "medio" : "fraco";
  box.innerHTML = `<p><a href="#/turmas">← Turmas</a></p>
    <div class="tu-cab"><div><h2>${esc(T.nome)}</h2><p class="dica">${esc(NIVEIS[T.nivel] || "")} · ${al.length} estudante(s)</p></div>
      <div class="tu-codigo" aria-label="Código da turma ${esc(T.codigo.split("").join(" "))}"><span>código da turma</span><b>${esc(T.codigo)}</b></div></div>
    <div class="linha"><button class="bt pri" id="tuAula">📡 Abrir aula ao vivo com esta turma</button><button class="bt" id="tuPdf">🖨️ Relatório (PDF)</button><button class="bt" id="tuDocx">📄 Relatório (Word)</button><button class="bt" id="tuCsv">⬇️ Baixar tabela (CSV)</button>
      <button class="bt" id="tuRen">✏️ Renomear</button><button class="bt perigo" id="tuDel">🗑️ Excluir turma</button></div>
    <p class="nota">🔒 Você vê pontos, atividades feitas e acertos por eixo dos estudantes desta turma. As justificativas escritas por eles ficam só na conta de cada um. Dos recursos de acessibilidade, aparecem só os ajustes ligados (por exemplo, ⏱ mais tempo), nunca o motivo.</p>

    <section class="tu-bloco"><h3>📊 Progresso da turma</h3>
    ${al.length ? `<div class="tabela"><table class="tabela tu-tab"><thead><tr><th>Estudante</th><th>XP</th><th>Nível</th><th>Atividades</th><th>Tarefas</th><th>Diagnóstica</th><th>Final</th><th>Prática</th><th>Última vez</th><th>Tempo extra</th><th></th></tr></thead><tbody>
      ${linhas.map(l => `<tr><td><b>${esc(l.a.nome)}</b> ${l.a.ajustes.map(x => `<span class="tu-aj" title="ajuste ligado: ${esc(x)}">${ATALHOS[x] || "♿"}</span>`).join("")}</td>
        <td>${l.xp}</td><td>${l.nivel}</td><td>${l.n}</td><td>${l.feitas}/${tar.filter(x => x.tipo === "rota").length}</td>
        <td class="${cor(l.diag)}">${l.diag == null ? "—" : l.diag + "%"}</td><td class="${cor(l.fin)}">${l.fin == null ? "—" : l.fin + "%"}${l.diag != null && l.fin != null ? ` <span class="dica">(${l.fin - l.diag >= 0 ? "+" : ""}${l.fin - l.diag})</span>` : ""}</td>
        <td class="${cor(l.prat)}">${l.prat == null ? "—" : l.prat + "%"}</td><td>${data(l.a.ultima)}</td>
        <td><select data-tempo="${l.a.id}" aria-label="Tempo nas atividades cronometradas para ${esc(l.a.nome)}">${[1, 1.5, 2, 3].map(f => `<option value="${f}"${+l.a.fator === f ? " selected" : ""}>${f === 1 ? "normal" : "×" + String(f).replace(".", ",")}</option>`).join("")}</select></td>
        <td><button class="bt mini" data-rem="${l.a.id}" aria-label="Tirar ${esc(l.a.nome)} da turma">Tirar</button></td></tr>`).join("")}
    </tbody></table></div>
    <h3>🧭 Acertos da turma por eixo</h3>
    <div class="tu-eixos">${eixos.map(k => { const p = media(k); return `<div class="tu-eixo ${cor(p)}"><span>${esc(CATEGORIAS[k])}</span><b>${p == null ? "—" : p + "%"}</b><i style="width:${p || 0}%"></i></div>`; }).join("")}</div>
    <p class="dica">Verde: 70% ou mais · amarelo: 50 a 69% · vermelho: abaixo de 50% · “—”: ainda sem respostas. Eixos em vermelho são bons candidatos a uma aula ao vivo de revisão.</p>`
    : `<p class="vazio">Ninguém entrou ainda. Passe o código <b>${esc(T.codigo)}</b> para a turma: cada estudante entra em Turmas com a própria conta.</p>`}
    <details><summary>Incluir estudantes pelo e-mail da conta</summary>
      <form id="tuIncl" class="pilha"><label>E-mails (um por linha ou separados por vírgula) <textarea name="emails" rows="3"></textarea></label><button class="bt">Incluir</button></form><div id="tuInclMsg"></div></details>
    </section>

    <section class="tu-bloco"><h3>📝 Tarefas</h3>
      <form id="tuTar" class="pilha">
        <div class="linha"><label>Tipo <select name="tipo"><option value="rota">Atividade do SeparaLab</option><option value="link">Link externo (https)</option></select></label>
          <label class="tu-rota">Atividade <select name="ref">${OPCOES.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join("")}</optgroup>`).join("")}</select></label>
          <label class="tu-link" hidden>Endereço <input name="link" type="url" placeholder="https://"></label></div>
        <div class="linha"><label>Título <input name="titulo" maxlength="120" required></label><label>Prazo <input name="prazo" type="date"></label></div>
        <label>Recado (opcional) <input name="recado" maxlength="400"></label>
        <button class="bt pri">Propor tarefa</button></form><div id="tuTarMsg"></div>
      ${tar.length ? `<ul class="tu-tarefas">${tar.map(x => { const n = x.tipo === "rota" ? linhas.filter(l => feita(x.ref, l.a.prog.ativ)).length : null;
        return `<li><span class="tu-check" aria-hidden="true">${x.tipo === "link" ? "🔗" : "📌"}</span><div><b>${esc(x.titulo)}</b> <span class="dica">${x.tipo === "rota" ? esc(NOME[x.ref] || x.ref) : esc(x.ref)}${x.prazo ? " · prazo " + data(x.prazo) : ""}</span>
          ${n != null ? `<div class="barra" role="img" aria-label="${n} de ${al.length} fizeram"><span style="width:${al.length ? n / al.length * 100 : 0}%"></span></div><span class="dica">${n} de ${al.length} fizeram</span>` : ""}</div>
          <button class="bt mini" data-deltar="${x.id}" aria-label="Apagar a tarefa ${esc(x.titulo)}">Apagar</button></li>`; }).join("")}</ul>` : `<p class="vazio">Nenhuma tarefa ainda.</p>`}
    </section>

    <section class="tu-bloco"><h3>⚖️ Pesos da avaliação</h3>
      <p class="dica">${D.pesos ? "Esta turma usa pesos próprios. Eles valem para os estudantes dela no lugar dos pesos pessoais." : "Esta turma usa os pesos padrão (100 pontos). Mude abaixo para valer para todos os estudantes dela."} O resultado é sempre convertido para 0–100; cada critério vai de 0 a 50.</p>
      <form id="tuPes">
        <details ${D.pesos && D.pesos.fase ? "open" : ""}><summary>FaseCheck: classificação de misturas</summary>
          <div class="cond">${Object.entries(ROTULOS_PESOS).map(([k, n]) => `<label class="campo">${esc(n)}<input type="number" min="0" max="50" step="1" data-g="fase" data-k="${k}" value="${((D.pesos || {}).fase || PESOS_PADRAO)[k]}"></label>`).join("")}</div><p class="dica" data-soma="fase"></p></details>
        <details ${D.pesos && D.pesos.exp ? "open" : ""}><summary>Processos: as 12 etapas</summary>
          <div class="cond">${Object.entries(ROT_EXP).map(([k, n]) => `<label class="campo">${esc(n)}<input type="number" min="0" max="50" step="1" data-g="exp" data-k="${k}" value="${((D.pesos || {}).exp || PESOS_EXP)[k]}"></label>`).join("")}</div><p class="dica" data-soma="exp"></p></details>
        <div class="linha"><button class="bt pri">Salvar pesos da turma</button><button type="button" class="bt" id="tuPesP">Voltar ao padrão</button></div>
      </form><div id="tuPesMsg" aria-live="polite"></div>
      <p class="nota">Os estudantes recebem os pesos novos ao abrir o SeparaLab (em até 10 minutos, se já estiverem com ele aberto). Pontos já ganhos não mudam: o peso vale para as próximas tentativas.</p>
    </section>

    <section class="tu-bloco"><h3>📡 Aulas ao vivo desta turma</h3>
      ${D.salas.length ? `<ul class="tu-salas">${D.salas.map(s => `<li><a href="#/aovivo/${esc(s.codigo)}"><b>${esc(s.nome)}</b></a> <span class="dica">${esc(s.criada_em)} · ${s.participantes} participante(s) · ${s.atividades} atividade(s) · ${s.estado === "aberta" ? "🟢 aberta" : "encerrada"}</span></li>`).join("")}</ul>` : `<p class="vazio">Nenhuma aula ainda.</p>`}
    </section>`;

  const f = $("#tuTar", box), sincr = () => { const l = f.tipo.value === "link"; $(".tu-link", f).hidden = !l; $(".tu-rota", f).hidden = l; if (!l && !f.titulo.dataset.mexeu) f.titulo.value = NOME[f.ref.value] || ""; };
  f.tipo.onchange = sincr; f.ref.onchange = sincr; f.titulo.oninput = () => f.titulo.dataset.mexeu = "1"; sincr();
  f.onsubmit = async e => { e.preventDefault();
    try { await turmas("tarefa_criar", { id, tipo: f.tipo.value, ref: f.tipo.value === "link" ? f.link.value : f.ref.value, titulo: f.titulo.value, recado: f.recado.value, prazo: f.prazo.value }); abrirTurma(box, id); }
    catch (er) { msg($("#tuTarMsg", box), "erro", "⚠️ " + esc(er.message)); } };
  $$("[data-deltar]", box).forEach(b => b.onclick = async () => { if (!confirm("Apagar esta tarefa?")) return; try { await turmas("tarefa_excluir", { id, tarefa_id: +b.dataset.deltar }); abrirTurma(box, id); } catch (er) { alert(er.message); } });
  $$("[data-rem]", box).forEach(b => b.onclick = async () => { if (!confirm("Tirar este estudante da turma? O progresso dele não é apagado.")) return; try { await turmas("aluno_remover", { id, usuario_id: +b.dataset.rem }); abrirTurma(box, id); } catch (er) { alert(er.message); } });
  $$("[data-tempo]", box).forEach(s => s.onchange = async () => { try { await turmas("aluno_tempo", { id, usuario_id: +s.dataset.tempo, fator: +s.value }); } catch (er) { alert(er.message); } });
  $("#tuIncl", box).onsubmit = async e => { e.preventDefault();
    try { const r = await turmas("aluno_incluir", { id, emails: e.target.emails.value }); msg($("#tuInclMsg", box), "ok", `${r.incluidos} incluído(s).${r.sem_conta.length ? `<br>Sem conta no GEPTEC (peça que criem a conta e depois inclua de novo): ${r.sem_conta.map(esc).join(", ")}` : ""}`); if (r.incluidos) setTimeout(() => vivo && abrirTurma(box, id), 1500); }
    catch (er) { msg($("#tuInclMsg", box), "erro", "⚠️ " + esc(er.message)); } };
  const fp = $("#tuPes", box), somaP = () => ["fase", "exp"].forEach(g => { const v = $$(`[data-g=${g}]`, fp).reduce((a, i) => a + (+i.value || 0), 0); $(`[data-soma=${g}]`, fp).textContent = `Total: ${v} pontos${v ? "" : " (zerado: volta ao padrão)"}.`; });
  $$("input[data-g]", fp).forEach(i => i.oninput = somaP); somaP();
  const grupo = g => Object.fromEntries($$(`[data-g=${g}]`, fp).map(i => [i.dataset.k, Math.max(0, Math.min(50, Math.round(+i.value || 0)))]));
  fp.onsubmit = async e => { e.preventDefault();
    try { await turmas("turma_pesos", { id, pesos: { fase: grupo("fase"), exp: grupo("exp") } }); msg($("#tuPesMsg", box), "ok", "✅ Pesos salvos. Valem para os estudantes desta turma."); }
    catch (er) { msg($("#tuPesMsg", box), "erro", "⚠️ " + esc(er.message)); } };
  $("#tuPesP", box).onclick = async () => { if (!confirm("Voltar esta turma aos pesos padrão (100 pontos)?")) return;
    try { await turmas("turma_pesos", { id, pesos: null }); abrirTurma(box, id); } catch (er) { msg($("#tuPesMsg", box), "erro", "⚠️ " + esc(er.message)); } };
  $("#tuRen", box).onclick = async () => { const n = prompt("Novo nome da turma:", T.nome); if (!n) return; try { await turmas("turma_editar", { id, nome: n, nivel: T.nivel }); abrirTurma(box, id); } catch (er) { alert(er.message); } };
  $("#tuDel", box).onclick = async () => { if (!confirm(`Excluir a turma "${T.nome}"? As tarefas somem; o progresso dos estudantes continua na conta de cada um.`)) return; try { await turmas("turma_excluir", { id }); location.hash = "#/turmas"; } catch (er) { alert(er.message); } };
  $("#tuAula", box).onclick = async () => { try { const r = await sala("criar", { nome: `${T.nome} · ${new Date().toLocaleDateString("pt-BR")}`, turma_id: id, so_turma: true }); location.hash = "#/aovivo/" + r.codigo; } catch (er) { alert(er.message); } };
  const relTurma = () => {
    const rota = tar.filter(x => x.tipo === "rota");
    const corpo = `<section class="rp-resumo"><div><b>${al.length}</b><span>estudantes</span></div><div><b>${tar.length}</b><span>tarefas</span></div>
        <div><b>${linhas.length ? Math.round(linhas.reduce((s, l) => s + l.xp, 0) / linhas.length) : 0}</b><span>XP médio</span></div><div><b>${D.salas.length}</b><span>aulas ao vivo</span></div></section>
      <h2>Progresso por estudante</h2>
      ${al.length ? `<table><thead><tr><th>Estudante</th><th>XP</th><th>Nível</th><th>Atividades</th><th>Tarefas</th><th>Diagnóstica</th><th>Final</th><th>Prática</th><th>Última vez</th></tr></thead><tbody>
        ${linhas.map(l => `<tr><td>${esc(l.a.nome)}${l.a.fator > 1 ? ` <span class="rp-nota">(tempo ×${String(l.a.fator).replace(".", ",")})</span>` : ""}</td><td>${l.xp}</td><td>${l.nivel}</td><td>${l.n}</td><td>${l.feitas}/${rota.length}</td>
          <td>${l.diag == null ? "—" : l.diag + "%"}</td><td>${l.fin == null ? "—" : l.fin + "%"}</td><td>${l.prat == null ? "—" : l.prat + "%"}</td><td>${data(l.a.ultima)}</td></tr>`).join("")}</tbody></table>` : `<p>Nenhum estudante na turma ainda.</p>`}
      <h2>Acertos da turma por eixo</h2>
      <table><thead><tr><th>Eixo</th><th>Acertos</th><th></th></tr></thead><tbody>${eixos.map(k => { const p = media(k); return `<tr><td>${esc(CATEGORIAS[k])}</td><td>${p == null ? "—" : p + "%"}</td><td>${p == null ? "" : barraPdf(p / 100)}</td></tr>`; }).join("")}</tbody></table>
      ${eixos.some(k => { const p = media(k); return p != null && p < 50; }) ? `<p><b>Para revisar:</b> ${eixos.filter(k => { const p = media(k); return p != null && p < 50; }).map(k => esc(CATEGORIAS[k])).join(", ")}.</p>` : ""}
      ${tar.length ? `<h2>Tarefas</h2><table><thead><tr><th>Tarefa</th><th>Atividade</th><th>Prazo</th><th>Feita por</th></tr></thead><tbody>${tar.map(x => `<tr><td>${esc(x.titulo)}</td><td>${x.tipo === "rota" ? esc(NOME[x.ref] || x.ref) : "link externo"}</td><td>${data(x.prazo)}</td>
        <td>${x.tipo === "rota" ? `${linhas.filter(l => feita(x.ref, l.a.prog.ativ)).length} de ${al.length}` : "—"}</td></tr>`).join("")}</tbody></table>` : ""}
      <p class="rp-nota">Dados pedagógicos da turma, para uso do professor. As justificativas escritas pelos estudantes não aparecem aqui; da acessibilidade, só o tempo extra definido na turma.</p>`;
    imprimir({ titulo: `Relatório da turma ${T.nome}`, subtitulo: `${esc(NIVEIS[T.nivel] || "")} · código ${esc(T.codigo)}`, corpo, arquivo: `separalab-turma-${T.codigo}` });
  };
  $("#tuPdf", box).onclick = relTurma;
  $("#tuDocx", box).onclick = () => emFormato("docx", relTurma);
  $("#tuCsv", box).onclick = () => {
    const cab = ["Estudante", "XP", "Nível", "Atividades", "Tarefas feitas", "Diagnóstica %", "Final %", "Prática %", "Última vez", ...eixos.map(k => CATEGORIAS[k] + " %")];
    const rows = linhas.map(l => [l.a.nome, l.xp, l.nivel, l.n, l.feitas, l.diag ?? "", l.fin ?? "", l.prat ?? "", l.a.ultima || "", ...eixos.map(k => { const c = l.cat[k]; if (!c) return ""; const t = c.diag[0] + c.pratica[0] + c.final[0]; return pct(c.diag[1] + c.pratica[1] + c.final[1], t) ?? ""; })]);
    baixarCsv(`separalab-turma-${T.codigo}.csv`, [cab, ...rows]);
  };
}

export function baixarCsv(nome, linhas){
  const txt = "\ufeff" + linhas.map(l => l.map(v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(";")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" })); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
