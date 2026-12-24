/* SeparaLab 360° · Painel de aprendizagem conceitual (seção 50): só com os registros reais deste estudante */
import { $, $$, esc, P, salvar, CATEGORIAS, xpTotal, nivelXp, medalhas, barra, aviso } from "./util.js?v=20261224d";
import { editorPesos } from "./fasecheck.js?v=20261224d";
import { PESOS_EXP, ROT_EXP } from "./pesosturma.js?v=20261224d";
import { relatorioEstudante, emFormato } from "./relatorio.js?v=20261224d";
import { avisoTurma } from "./pesosturma.js?v=20261224d";

const REC = {
  substancias: [["#/substancias", "Substâncias e misturas (construtor de partículas)"]], misturas: [["#/mixbuilder", "MixBuilder"], ["#/fases", "Banco de 18 sistemas"]],
  fases: [["#/fases", "Fases e Componentes"], ["#/mixbuilder", "FaseCheck"]], componentes: [["#/fases", "Fases e Componentes"], ["#/substancias", "Substâncias × elementos"]],
  estados: [["#/materia", "Matéria e estados físicos"], ["#/transformacoes", "Transformação das fases"]], curvas: [["#/curvas", "Curvas de aquecimento"]],
  propriedades: [["#/propriedades", "Propriedades físicas"]], metodos: [["#/processos", "Processos"], ["#/comparador", "Comparador de métodos"], ["#/missoes", "Missões"]],
  vidrarias: [["#/vidrarias", "Vidrarias em 3D"]], montagem: [["#/destilacao", "Destilação guiada"], ["#/processos", "Etapa Montagem dos processos"]],
  seguranca: [["#/destilacao", "Destilação guiada (segurança)"], ["#/processos", "Etapa Segurança dos processos"]], execucao: [["#/separaflow", "SeparaFlow"], ["#/destilacao", "Destilação guiada"]],
  resultados: [["#/laboratorios", "Laboratórios temáticos"], ["#/missoes", "Missões (interpretação)"]], reconstrucao: [["#/quiz/treino", "Quiz em treino"], ["#/missoes", "Missões"]]
};
const taxa = (L) => L.length ? L.reduce((s, r) => s + r[1], 0) / L.length : null;
const pct = x => x == null ? "—" : Math.round(x * 100) + "%";

export function montar(el){
  const reg = P.reg, xp = xpTotal(), nv = nivelXp(xp);
  const porCat = Object.keys(CATEGORIAS).map(c => { const L = reg.filter(r => r[0] === c); return { c, n: L.length, geral: taxa(L), diag: taxa(L.filter(r => r[2] === "diagnostico")), fim: taxa(L.filter(r => r[2] === "final")), nd: L.filter(r => r[2] === "diagnostico").length, nf: L.filter(r => r[2] === "final").length }; });
  const comDados = porCat.filter(x => x.n), dif = porCat.filter(x => x.n >= 3 && x.geral < 0.6).sort((a, b) => a.geral - b.geral);
  const temComp = porCat.some(x => x.nd && x.nf);
  const ativ = Object.entries(P.ativ).sort((a, b) => String(b[1].ult || "").localeCompare(String(a[1].ult || "")));
  el.innerHTML = `<h1>📊 Painel de aprendizagem</h1><p class="lead">Calculado só com as suas respostas registradas neste aparelho (e na sua conta, se você entrou). Nada aqui é estimado ou inventado.</p>
    <p><button type="button" class="bt pri" id="pzPdf">🖨️ Relatório em PDF</button> <button type="button" class="bt" id="pzDocx">📄 Relatório em Word (DOCX)</button> <span class="dica">O PDF abre a impressão: escolha “Salvar como PDF”. O Word baixa um arquivo .docx editável.</span></p>
    <div class="grade"><div class="cartao" style="cursor:default"><b>${xp} XP</b><span>Nível ${nv.n}: ${esc(nv.nome)}</span>${nv.prox ? barra((xp - nv.base) / (nv.prox - nv.base), "Progresso até o próximo nível") + `<span class="nota">${nv.prox - xp} XP para o próximo nível</span>` : ""}</div>
      <div class="cartao" style="cursor:default"><b>${reg.length} respostas</b><span>${Object.keys(P.ativ).length} atividades com pontuação</span></div></div>
    <h2>Desempenho por eixo</h2>${comDados.length ? `<div class="tabela"><table><thead><tr><th>Eixo</th><th>Respostas</th><th>Acertos</th><th>Progresso</th></tr></thead><tbody>
      ${comDados.map(x => `<tr><td>${esc(CATEGORIAS[x.c])}</td><td>${x.n}</td><td>${pct(x.geral)}</td><td style="min-width:120px">${barra(x.geral, CATEGORIAS[x.c])}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">Eixos sem respostas ainda: ${esc(porCat.filter(x => !x.n).map(x => CATEGORIAS[x.c]).join(", ") || "nenhum")}.</p>` : `<p class="vazio">Ainda não há respostas registradas. Comece pelo <a href="#/quiz/diagnostico">Quiz diagnóstico</a>.</p>`}
    <h2>Antes e depois</h2>${temComp ? `<div class="comp-graf" role="img" aria-label="Comparação dos acertos na avaliação diagnóstica e na avaliação final por eixo">
      ${porCat.filter(x => x.nd || x.nf).map(x => `<div class="cg-l"><span class="cg-n">${esc(CATEGORIAS[x.c])}</span><span class="cg-b"><i class="d" style="width:${Math.round((x.diag || 0) * 100)}%"></i><em>${pct(x.diag)}</em></span><span class="cg-b"><i class="f" style="width:${Math.round((x.fim || 0) * 100)}%"></i><em>${pct(x.fim)}</em></span></div>`).join("")}
      <p class="cg-leg"><span><i class="d"></i> Diagnóstica (conhecimentos prévios)</span><span><i class="f"></i> Final (depois da intervenção)</span></p></div>
      <div class="tabela"><table><caption class="nota">Os mesmos dados em tabela</caption><thead><tr><th>Eixo</th><th>Diagnóstica</th><th>Final</th><th>Variação</th></tr></thead><tbody>${porCat.filter(x => x.nd || x.nf).map(x => `<tr><td>${esc(CATEGORIAS[x.c])}</td><td>${pct(x.diag)} (${x.nd})</td><td>${pct(x.fim)} (${x.nf})</td><td>${x.diag != null && x.fim != null ? (x.fim >= x.diag ? "+" : "") + Math.round((x.fim - x.diag) * 100) + " p.p." : "—"}</td></tr>`).join("")}</tbody></table></div>`
      : `<p>Para comparar conhecimentos prévios e construídos, faça a <a href="#/quiz/diagnostico">avaliação diagnóstica</a> antes de estudar e a <a href="#/quiz/final">avaliação final</a> depois. ${porCat.some(x => x.nd) ? "✅ Diagnóstica feita; falta a final." : ""}</p>`}
    <h2>Dificuldades e atividades de recuperação</h2>${dif.length ? `<ul>${dif.map(x => `<li><b>${esc(CATEGORIAS[x.c])}</b>: ${pct(x.geral)} de acertos em ${x.n} respostas. Recomendado: ${(REC[x.c] || []).map(([h, t]) => `<a href="${h}">${esc(t)}</a>`).join(", ")}.</li>`).join("")}</ul>`
      : `<p>${comDados.length ? "Nenhum eixo com menos de 60% de acertos (com pelo menos 3 respostas). Continue explorando!" : "As recomendações aparecem quando houver respostas suficientes (3 ou mais por eixo)."}</p>`}
    <h2>Medalhas</h2><div class="grade">${medalhas().map(([e, n, d, ok]) => `<div class="medalha ${ok ? "ganha" : ""}" style="${ok ? "" : "opacity:.45"}"><span aria-hidden="true">${e}</span><b>${esc(n)}</b><span>${esc(d)}</span><span class="nota">${ok ? "Conquistada" : "Ainda não"}</span></div>`).join("")}</div>
    <h2>Atividades</h2>${ativ.length ? `<div class="tabela"><table><thead><tr><th>Atividade</th><th>Melhor</th><th>Tentativas</th><th>Última vez</th></tr></thead><tbody>${ativ.slice(0, 60).map(([id, a]) => `<tr><td>${esc(id)}</td><td>${a.p}/${a.max}</td><td>${a.n}</td><td>${esc(a.ult || "")}</td></tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma atividade pontuada ainda.</p>`}
    <h2>Configuração dos pesos</h2>${avisoTurma("exp")}<p class="nota">Aqui ficam os seus pesos pessoais (aparelho e conta). Quem dá aula define os pesos de cada turma em <a href="#/turmas">Turmas</a> → a turma → ⚖️ Pesos da avaliação, e eles passam a valer para os estudantes dela.</p>
    <details><summary>Pesos do FaseCheck (classificação de misturas, 100 pontos)</summary><div id="pzF"></div></details>
    <details><summary>Pesos dos processos (12 etapas, 100 pontos)</summary><div id="pzE"></div></details>
    <h2>Seus dados</h2><p>Os registros ficam neste aparelho e, se você entrou, na sua conta GEPTEC. Não há ranking público. <button type="button" class="bt mini" id="pzBx">Baixar meus dados (JSON)</button> <button type="button" class="bt mini" id="pzApg">Apagar meu progresso</button></p><div id="pzFb" aria-live="polite"></div>`;
  const nomeEu = () => window.GEPTEC_AUTH && GEPTEC_AUTH.usuario ? GEPTEC_AUTH.usuario.nome : "";
  $("#pzPdf", el).onclick = () => relatorioEstudante(nomeEu(), REC);
  $("#pzDocx", el).onclick = () => emFormato("docx", () => relatorioEstudante(nomeEu(), REC));
  editorPesos($("#pzF", el));
  const W = { ...PESOS_EXP, ...(P.pesosExp || {}) };
  $("#pzE", el).innerHTML = `<div class="cond">${Object.entries(ROT_EXP).map(([k, n]) => `<label class="campo">${esc(n)}<input type="number" min="0" max="50" step="1" data-e="${k}" value="${W[k]}"></label>`).join("")}</div><p class="somaE"></p><button type="button" class="bt" id="pzEs">Salvar pesos</button> <button type="button" class="bt" id="pzEr">Voltar ao padrão</button>`;
  const somaE = () => { const s = $$("[data-e]", el).reduce((a, i) => a + (+i.value || 0), 0); $(".somaE", el).textContent = `Total: ${s} pontos${s !== 100 ? " (a nota é proporcional ao total)" : ""}.`; };
  $$("[data-e]", el).forEach(i => i.oninput = somaE); somaE();
  $("#pzEs", el).onclick = () => { P.pesosExp = Object.fromEntries($$("[data-e]", el).map(i => [i.dataset.e, Math.max(0, +i.value || 0)])); salvar(); aviso($("#pzFb", el), "certo", "Pesos dos processos salvos."); };
  $("#pzEr", el).onclick = () => { P.pesosExp = null; salvar(); montar(el); };
  $("#pzBx", el).onclick = () => { const b = new Blob([JSON.stringify(P, null, 2)], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "separalab-meus-dados.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  $("#pzApg", el).onclick = () => { if (!confirm("Apagar todo o seu progresso do SeparaLab (neste aparelho e, se você entrou, na sua conta)? Isto não pode ser desfeito.")) return; Object.assign(P, { ativ: {}, reg: [], textos: {}, sistemas: [], fluxos: [], pesos: null, pesosExp: null, vistos: [] }); salvar(); montar(el); };
}
