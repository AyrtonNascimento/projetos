/* SeparaLab 360° · diagnóstico do servidor (para professor ou administrador logado).
   Percorre as APIs reais de turmas, tarefas, pesos e aula ao vivo, criando uma turma e uma aula de teste,
   e apaga as duas no fim, mesmo se algum passo falhar. O relatório mostra só o resultado de cada passo:
   nenhum nome, e-mail ou dado de estudante. */
import { $, esc, hoje } from "./util.js?v=20261224d";
import { api, turmas, sala, logado } from "./rede.js?v=20261224d";
import { PESOS_PADRAO, PESOS_EXP } from "./pesosturma.js?v=20261224d";

const tutor = (acao, corpo) => api("separalab-tutor", acao, corpo);

export function montar(el){
  el.innerHTML = `<h1>🩺 Diagnóstico do servidor</h1>
    <p>Testa, no servidor de verdade, tudo o que o SeparaLab guarda no banco: turmas, tarefas, pesos de avaliação e a aula ao vivo (lançar, responder, revelar, relatório, encerrar).
      Para isso cria uma turma e uma aula com o nome <b>[TESTE]</b> e <b>apaga as duas no final</b>, mesmo se algum passo der erro. Nada é enviado para fora do GEPTEC.</p>
    <p class="dica">Precisa estar logado com uma conta de professor ou de administrador. Leva uns 20 segundos.</p>
    <section class="painel">
      <label><input type="checkbox" id="dgIa"> Testar também o QuimiTutor com uma pergunta curta (gasta poucos tokens da cota do mês)</label>
      <div class="linha"><button class="bt pri" id="dgIr">▶️ Rodar o diagnóstico</button><button class="bt" id="dgCopiar" hidden>📋 Copiar o resultado</button></div>
      <p id="dgResumo" role="status" class="dica"></p>
    </section>
    <table class="tabela" id="dgTab" hidden><thead><tr><th>#</th><th>Passo</th><th>Esperado</th><th>Resultado</th><th>ms</th></tr></thead><tbody></tbody></table>`;
  let texto = "";
  $("#dgIr", el).onclick = async () => {
    $("#dgIr", el).disabled = true; $("#dgCopiar", el).hidden = true;
    const tb = $("#dgTab tbody", el); tb.innerHTML = ""; $("#dgTab", el).hidden = false;
    const R = []; let turma = null, cod = null;
    const linha = (nome, esp, ok, msg, ms) => {   // ok: true, false ou "pulado"
      R.push({ nome, esp, ok, msg, ms });
      tb.insertAdjacentHTML("beforeend", `<tr><td>${R.length}</td><td>${esc(nome)}</td><td>${esc(esp)}</td><td>${ok === "pulado" ? "⏭️" : ok ? "✅" : "❌"} ${esc(msg)}</td><td>${ms}</td></tr>`);
      $("#dgResumo", el).textContent = `Passo ${R.length}…`;
    };
    /* esperado: "ok" ou o código de erro que a API deve dar; conf(j) confere a resposta e devolve o texto do resultado */
    async function passo(nome, fn, esperado = "ok", conf = () => "ok"){
      const t0 = performance.now();
      try {
        const j = await fn(), ms = Math.round(performance.now() - t0);
        if (esperado !== "ok") { linha(nome, `erro ${esperado}`, false, "a API aceitou, mas devia recusar", ms); return j; }
        let m; try { m = conf(j); } catch (e) { m = false; }
        linha(nome, "ok", m !== false, m === false ? "resposta diferente do esperado" : m, ms); return j;
      } catch (e) {
        const ms = Math.round(performance.now() - t0);
        linha(nome, esperado === "ok" ? "ok" : `erro ${esperado}`, e.status === esperado, `erro ${e.status || "rede"}: ${e.message}`, ms); return null;
      }
    }
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    try {
      const est = await passo("QuimiTutor: está disponível?", () => tutor("estado"), "ok", j => j.ligado ? "ligado" : `desligado (${j.motivo})`);
      if (!await logado()) { linha("Login", "ok", false, "sem login: entre na conta GEPTEC e rode de novo", 0); return; }
      const eu = await passo("Turmas: quem sou eu (papel)", () => turmas("eu"), "ok", j => j.papel === "estudante" ? false : `papel: ${j.papel}`);
      if (!eu || eu.papel === "estudante") { linha("Perfil de professor", "ok", false, "esta conta é de estudante: o teste precisa de professor ou administrador", 0); return; }

      const nt = await passo("Criar turma de teste", () => turmas("turma_criar", { nome: `[TESTE] Diagnóstico ${hora}`, nivel: "medio" }), "ok", j => j.id && /^[A-Z0-9]{6}$/.test(j.codigo) ? `código ${j.codigo}` : false);
      if (!nt) return;
      turma = nt;
      await passo("Editar a turma (nome e nível)", () => turmas("turma_editar", { id: turma.id, nome: `[TESTE] Diagnóstico ${hora} (editada)`, nivel: "superior" }));
      await passo("Abrir a turma", () => turmas("turma", null, "&id=" + turma.id), "ok", j => j.turma.nivel === "superior" && Array.isArray(j.alunos) ? `nível superior, ${j.alunos.length} estudante(s)` : false);
      const pf = { ...PESOS_PADRAO, materiais: 20, justificativa: 0 }, pe = { ...PESOS_EXP };
      await passo("Gravar pesos de avaliação da turma", () => turmas("turma_pesos", { id: turma.id, pesos: { fase: pf, exp: pe } }), "ok", j => j.pesos && j.pesos.fase && j.pesos.fase.materiais === 20 ? "pesos gravados" : false);
      await passo("Ler os pesos de volta", () => turmas("turma", null, "&id=" + turma.id), "ok", j => j.pesos && j.pesos.fase.materiais === 20 && j.pesos.exp ? "conferem" : false);
      await passo("Voltar os pesos ao padrão", () => turmas("turma_pesos", { id: turma.id, pesos: null }), "ok", j => j.pesos === null ? "padrão" : false);
      const prazo = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      await passo("Criar tarefa (rota de processo)", () => turmas("tarefa_criar", { id: turma.id, tipo: "rota", ref: "processo/filtracao", titulo: "[TESTE] Filtração", recado: "teste", prazo }));
      await passo("Criar tarefa (link externo)", () => turmas("tarefa_criar", { id: turma.id, tipo: "link", ref: "https://institutoidv.org/geptec/", titulo: "[TESTE] Link", prazo: "" }));
      await passo("Recusar tarefa com prazo inválido", () => turmas("tarefa_criar", { id: turma.id, tipo: "rota", ref: "quiz", titulo: "x", prazo: "2026-02-31" }), 422);
      const tt = await passo("Listar tarefas", () => turmas("turma", null, "&id=" + turma.id), "ok", j => j.tarefas.length === 2 ? "2 tarefas" : false);
      for (const x of (tt && tt.tarefas) || []) await passo(`Apagar tarefa "${x.titulo}"`, () => turmas("tarefa_excluir", { id: turma.id, tarefa_id: x.id }));
      await passo("Incluir estudante por e-mail inexistente", () => turmas("aluno_incluir", { id: turma.id, emails: "ninguem.teste@exemplo.invalid" }), "ok", j => j.incluidos === 0 && j.sem_conta.length === 1 ? "avisou: sem conta" : false);
      await passo("Recusar entrar na própria turma", () => turmas("turma_entrar", { codigo: turma.codigo }), 422);
      await passo("Recusar código de turma inválido", () => turmas("turma_entrar", { codigo: "12" }), 422);
      await passo("Sair de turma (sem efeito)", () => turmas("turma_sair", { id: turma.id }));

      const ns = await passo("Aula ao vivo: criar", () => sala("criar", { nome: `[TESTE] Aula ${hora}`, turma_id: turma.id, so_turma: true }), "ok", j => /^[A-Z0-9]{6}$/.test(j.codigo) ? `código ${j.codigo}` : false);
      if (ns) {
        cod = ns.codigo;
        const E = (conf, nome = "Aula: estado") => passo(nome, () => sala("estado", null, "&codigo=" + cod), "ok", conf);
        await passo("Aula: aparece em minhas aulas", () => sala("minhas"), "ok", j => j.conduzo.some(s => s.codigo === cod) ? "sim" : false);
        await E(j => j.sou_host && j.estado === "aberta" ? "aberta, sou quem conduz" : false);
        await passo("Aula: lançar pergunta", () => sala("lancar", { codigo: cod, tipo: "perg", titulo: "Teste", dados: { p: "Água e óleo formam quantas fases?", op: ["1", "2", "3"], certa: 1, ex: "Dois líquidos imiscíveis: 2 fases." }, tempo_s: 60 }));
        await E(j => j.atv && j.atv.tipo === "perg" && j.atv.gabarito && j.atv.gabarito.certa === 1 ? "pergunta no ar, gabarito só para quem conduz" : false, "Aula: estado com a pergunta");
        await passo("Aula: recusar pergunta sem alternativa certa", () => sala("lancar", { codigo: cod, tipo: "perg", dados: { p: "Teste?", op: ["a", "b"] } }), 422);
        await passo("Aula: quem conduz entra (sem efeito)", () => sala("entrar", { codigo: cod, mostrar_nome: true }));
        await passo("Aula: quem conduz não responde", () => sala("responder", { codigo: cod, n: 1, resposta: "1" }), 403);
        await passo("Aula: levantar a mão (sem efeito)", () => sala("mao", { codigo: cod, mao: true }));
        await passo("Aula: fechar respostas", () => sala("fechar", { codigo: cod }));
        await passo("Aula: revelar resposta", () => sala("revelar", { codigo: cod }));
        await passo("Aula: lançar fases e componentes", () => sala("lancar", { codigo: cod, tipo: "sistema", dados: { nome: "Água e gelo", id: "agua-gelo", f: 2, c: 1, ex: "2 fases, 1 componente." }, tempo_s: 0 }));
        await passo("Aula: lançar enquete", () => sala("lancar", { codigo: cod, tipo: "enq", dados: { p: "A aula está clara?", op: ["Sim", "Mais ou menos", "Não"] } }));
        await passo("Aula: lançar cena 3D", () => sala("lancar", { codigo: cod, tipo: "cena", dados: { id: "filtracao", nome: "Filtração" } }));
        await passo("Aula: avançar a etapa da cena", () => sala("passo", { codigo: cod, passo: 3 }));
        await E(j => j.atv && j.atv.tipo === "cena" && j.atv.passo === 3 ? "cena na etapa 3" : false, "Aula: estado da cena");
        await passo("Aula: relatório", () => sala("relatorio", null, "&codigo=" + cod), "ok", j => j.atividades.length === 4 ? "4 atividades" : false);
        await passo("Aula: botão Sair", () => sala("sair", { codigo: cod }));
        await passo("Aula: encerrar", () => sala("encerrar", { codigo: cod }));
        await E(j => j.estado === "encerrada" ? "encerrada" : false, "Aula: estado depois de encerrar");
        await passo("Aula: recusar atividade depois de encerrada", () => sala("lancar", { codigo: cod, tipo: "enq", dados: { p: "x?", op: ["a", "b"] } }), 409);
        await passo("Turma: aula aparece na turma", () => turmas("turma", null, "&id=" + turma.id), "ok", j => j.salas.some(s => s.codigo === cod) ? "sim" : false);
      }
      if ($("#dgIa", el).checked) {
        if (est && est.ligado) await passo("QuimiTutor: responder uma pergunta", () => tutor("perguntar", { mensagens: [{ papel: "eu", texto: "Em uma frase: água e gelo são quantas fases e quantos componentes?" }], contexto: { pagina: "Diagnóstico", nivel: "medio" } }), "ok", j => j.resposta ? `respondeu (${j.resposta.length} caracteres)` : false);
        else linha("QuimiTutor: responder uma pergunta", "ok", "pulado", "pulado: o tutor está desligado neste servidor (falta IA_CHAVE no segredos.php)", 0);
      }
    } finally {
      if (cod) { await passo("Limpeza: apagar a aula de teste", () => sala("excluir", { codigo: cod })); await passo("Limpeza: a aula sumiu", () => sala("estado", null, "&codigo=" + cod), 404); }
      if (turma) { await passo("Limpeza: apagar a turma de teste", () => turmas("turma_excluir", { id: turma.id })); await passo("Limpeza: a turma sumiu", () => turmas("turma", null, "&id=" + turma.id), 404); }
      const T = R.filter(r => r.ok !== "pulado"), ok = T.filter(r => r.ok === true).length, pul = R.length - T.length;
      $("#dgResumo", el).innerHTML = `<b>${ok} de ${T.length} passos certos${pul ? ` (${pul} pulado${pul > 1 ? "s" : ""})` : ""}.</b> ${ok === T.length ? "O servidor está pronto para turmas e aulas ao vivo." : "Os passos com ❌ mostram a mensagem do servidor."}`;
      texto = `SeparaLab 360° · diagnóstico do servidor · ${hoje()} ${hora}\n${location.host}\n${ok}/${T.length} passos certos${pul ? `, ${pul} pulado(s)` : ""}\n\n` + R.map((r, i) => `${i + 1}. ${r.ok === "pulado" ? "PULADO" : r.ok ? "OK " : "ERRO"} ${r.nome} (esperado: ${r.esp}) → ${r.msg} [${r.ms} ms]`).join("\n");
      $("#dgCopiar", el).hidden = false; $("#dgIr", el).disabled = false;
    }
  };
  $("#dgCopiar", el).onclick = async () => {
    try { await navigator.clipboard.writeText(texto); $("#dgResumo", el).insertAdjacentHTML("beforeend", " Copiado."); }
    catch (e) { const t = document.createElement("textarea"); t.value = texto; t.rows = 12; t.style.width = "100%"; el.appendChild(t); t.select(); }
  };
}
