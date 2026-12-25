/* =========================================================
   GeoMol Quest · Arena Quiz
   Questões do banco (dados/questoes.json) + questões geradas a partir dos dados
   validados das moléculas. Modo individual ou em grupo no mesmo aparelho.
   ========================================================= */
import { $, $$, esc, num, api, msgErro, toast, embaralhar, ler, fatorTempo, TOPICOS, NIVEIS, barras } from "./util.js";
import { suporta3D } from "./lab.js";

const LETRAS = "ABCDE";

/* ---------- normalização ---------- */
export function normalizar(q, { misturar = true } = {}){
  let opcoes, correta, por = q.por_opcao || [];
  if (q.tipo === "vf") { opcoes = ["Verdadeiro", "Falso"]; correta = q.correta ? 0 : 1; por = []; misturar = false; }
  else { opcoes = q.opcoes; correta = q.correta; }
  let ordem = opcoes.map((_, i) => i);
  if (misturar && !q.manterOrdem) ordem = embaralhar(ordem);
  return { id: q.id, topico: q.topico, dificuldade: q.dificuldade || 2, enunciado: q.enunciado, contexto: q.contexto || "", enem: q.enem,
           opcoes: ordem.map(i => opcoes[i]), correta: ordem.indexOf(correta), por_opcao: ordem.map(i => por[i] || ""),
           explicacao: q.explicacao || "", molecula: q.molecula || "", mostrar3d: !!q.mostrar3d };
}

/* ---------- gerador a partir das moléculas ---------- */
export function gerarQuestoes(D, nivel){
  const nomes = [...new Set(D.geometrias.map(g => g.nome))];
  const simples = D.moleculas.filter(m => !m.multicentro && (nivel === "superior" || m.destaque_medio));
  const out = [];
  const outras = (certa, n = 3, extra = []) => {
    const pool = [...new Set([...extra.filter(x => x && x !== certa), ...embaralhar(nomes.filter(x => x !== certa))])];
    return pool.slice(0, n);
  };
  simples.forEach(m => {
    const c = m.centros[0], ce = m.atomos[c.atomo].el, F = m.formula, E = c.E, eNome = m.geo_eletronica?.nome, mNome = m.geo_molecular.nome;
    const base = `${F}: o ${ce} tem ${c.n} átomo(s) ligado(s) e ${E} par(es) isolado(s)${c.radical ? " e 1 elétron desemparelhado" : ""} (${m.axe}) → ${m.dominios} regiões`;
    // geometria molecular
    {
      const dist = outras(mNome, 3, [eNome !== mNome ? eNome : null]);
      out.push({ id: `g:mol:${m.id}`, topico: "geo_molecular", dificuldade: E ? 2 : 1, tipo: "multipla", molecula: m.id,
        enunciado: `Qual é a geometria molecular de ${F} (${m.nome.toLowerCase()})?`, opcoes: [mNome, ...dist], correta: 0,
        por_opcao: ["", ...dist.map(d => d === eNome ? "Essa é a geometria eletrônica (o arranjo de todas as regiões, inclusive os pares isolados). A geometria molecular considera só os átomos." : "")],
        explicacao: `${base}, em geometria eletrônica ${(eNome || "").toLowerCase()}. ${E ? `Como ${E > 1 ? "há pares isolados" : "há um par isolado"}, a forma dos átomos é ${mNome.toLowerCase()}.` : "Sem pares isolados, a forma dos átomos coincide com o arranjo."}` });
    }
    // geometria eletrônica
    if (eNome) {
      const dist = outras(eNome, 3, [mNome !== eNome ? mNome : null]).filter(x => D.geometrias.some(g => g.nome === x));
      out.push({ id: `g:ele:${m.id}`, topico: "geo_eletronica", dificuldade: 2, tipo: "multipla", molecula: m.id,
        enunciado: `Qual é a geometria eletrônica (arranjo das regiões de elétrons) em volta do átomo central de ${F}?`, opcoes: [eNome, ...dist.slice(0, 3)], correta: 0,
        por_opcao: ["", ...dist.slice(0, 3).map(d => d === mNome ? "Essa é a geometria molecular (só os átomos). A pergunta é sobre o arranjo de todas as regiões." : "")],
        explicacao: `${base}, que se arrumam numa geometria ${eNome.toLowerCase()}.` });
    }
    // AXE
    {
      const ax = (n, e) => "AX" + (n > 1 ? String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) : "") + (e ? "E" + (e > 1 ? String(e).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) : "") : "");
      const certa = ax(c.n, E + c.radical);
      const cand = embaralhar([ax(c.n, E + c.radical + 1), ax(c.n + 1, Math.max(0, E + c.radical - 1)), ax(c.n, Math.max(0, E + c.radical - 1)), ax(c.n + E + c.radical, 0), ax(c.n - 1 || 1, E + c.radical + 1)])
        .filter((x, i, a) => x !== certa && a.indexOf(x) === i).slice(0, 3);
      out.push({ id: `g:axe:${m.id}`, topico: "axe", dificuldade: 2, tipo: "multipla", molecula: m.id,
        enunciado: `Qual notação AXE descreve o átomo central de ${F}?`, opcoes: [certa, ...cand], correta: 0,
        explicacao: `A = átomo central (${ce}), X = átomos ligados (${c.n}), E = pares isolados (${E})${c.radical ? "; o elétron desemparelhado conta como uma região" : ""}. Logo, ${certa}.` });
    }
    // pares isolados
    {
      const op = embaralhar([0, 1, 2, 3, 4].filter(x => x !== E)).slice(0, 3);
      out.push({ id: `g:par:${m.id}`, topico: "pares", dificuldade: 1, tipo: "multipla", molecula: m.id, manterOrdem: true,
        enunciado: `Quantos pares isolados há no átomo central (${ce}) de ${F}?`, opcoes: [E, ...op].sort((a, b) => a - b).map(String), correta: [E, ...op].sort((a, b) => a - b).indexOf(E),
        explicacao: `${base}. ${m.lewis && m.lewis.obs ? m.lewis.obs : "Veja a estrutura de Lewis: os pares que não fazem ligação ficam no átomo central."}` });
    }
    // ligações múltiplas: regiões
    const lc = m.ligacoes.filter(l => l.a === c.atomo || l.b === c.atomo);
    if (lc.some(l => l.ordem > 1)) {
      const D_ = m.dominios, errado = lc.reduce((s, l) => s + l.ordem, 0) + E;
      const op = [...new Set([D_, errado, D_ + 1, Math.max(1, D_ - 1)])].slice(0, 4).sort((a, b) => a - b);
      out.push({ id: `g:reg:${m.id}`, topico: "multiplas", dificuldade: 2, tipo: "multipla", molecula: m.id, manterOrdem: true,
        enunciado: `Quantas regiões de elétrons há em volta do átomo central de ${F}?`, opcoes: op.map(String), correta: op.indexOf(D_),
        por_opcao: op.map(x => x === errado && errado !== D_ ? "Você contou cada ligação da dupla (ou tripla) separadamente. Uma ligação múltipla conta como uma única região." : ""),
        explicacao: `Cada átomo ligado conta 1 região, seja a ligação simples, dupla ou tripla, e cada par isolado conta 1. ${F}: ${c.n} + ${E} = ${D_} regiões.` });
    }
    // ângulos
    (m.angulos || []).filter(a => a.experimental != null).slice(0, 1).forEach(a => {
      const val = a.experimental, cand = [90, 101.6, 104.5, 107, 109.5, 117, 120, 134, 180, 72].filter(x => Math.abs(x - val) > 4);
      const op = [val, ...embaralhar(cand).slice(0, 3)].sort((x, y) => x - y);
      out.push({ id: `g:ang:${m.id}`, topico: "angulos", dificuldade: 3, tipo: "multipla", molecula: m.id, manterOrdem: true,
        enunciado: `O ângulo ${a.rotulo} medido em ${F} é de aproximadamente:`, opcoes: op.map(x => num(x, 1) + "°"), correta: op.indexOf(val),
        explicacao: `Valor medido: ${num(val, 1)}° (ideal do modelo: ${num(a.ideal, 1)}°). ${val < a.ideal - 0.5 ? "É menor que o ideal porque os pares isolados (ou as ligações múltiplas) repelem mais." : Math.abs(val - a.ideal) <= 0.5 ? "Igual ao ideal: não há pares isolados distorcendo a forma." : "É maior que o ideal: a região de maior densidade eletrônica abre esse ângulo."}` });
      if (E > 0 && val < a.ideal - 0.5) out.push({ id: `g:pq:${m.id}`, topico: "angulos", dificuldade: 2, tipo: "multipla", molecula: m.id,
        enunciado: `Em ${F}, o ângulo ${a.rotulo} (${num(val, 1)}°) é menor que o ideal (${num(a.ideal, 1)}°). Por quê?`,
        opcoes: ["Os pares isolados repelem mais que os pares ligantes e aproximam as ligações", "Os átomos ligados se atraem entre si", "O átomo central é muito pequeno", "As ligações são todas duplas"], correta: 0,
        explicacao: "Ordem de repulsão: par isolado–par isolado > par isolado–par ligante > par ligante–par ligante. Os pares isolados ocupam mais espaço e “empurram” os átomos." });
    });
    // polaridade
    if (m.polaridade && m.polaridade.polar !== null && m.polaridade.polar !== undefined) {
      const polar = m.polaridade.polar;
      out.push({ id: `g:pol:${m.id}`, topico: "polaridade", dificuldade: 2, tipo: "multipla", molecula: m.id, manterOrdem: true,
        enunciado: `A molécula ${F} é polar ou apolar?`,
        opcoes: ["Polar: os dipolos das ligações não se cancelam", "Apolar: os dipolos das ligações se cancelam pela simetria", "Apolar, porque todas as ligações são apolares", "Polar, porque toda ligação entre átomos diferentes deixa a molécula polar"],
        correta: polar ? 0 : (m.ligacoes.every(l => m.atomos[l.a].el === m.atomos[l.b].el) ? 2 : 1),
        por_opcao: ["", "", "", "Ligação polar não basta: se a forma for simétrica, os dipolos se anulam (ex.: CO₂)."],
        explicacao: `${F} é ${mNome.toLowerCase()}. ${polar ? `A forma não é simétrica (ou há par isolado), então os dipolos se somam${m.polaridade.dipolo_D != null ? `: μ = ${num(m.polaridade.dipolo_D, 2)} D` : ""}.` : "A forma é simétrica e os dipolos das ligações se cancelam (μ = 0)."}` });
    }
    // leitura do modelo 3D
    out.push({ id: `g:3d:${m.id}`, topico: "modelo3d", dificuldade: 2, tipo: "multipla", molecula: m.id, mostrar3d: true,
      enunciado: "Observe o modelo 3D (gire com o dedo ou as setas). Qual é a geometria molecular mostrada?", opcoes: [mNome, ...outras(mNome, 3, [eNome !== mNome ? eNome : null])], correta: 0,
      explicacao: `É ${F}: ${mNome.toLowerCase()}. ${E ? "Repare nos lobos roxos: são os pares isolados, que não entram no nome da forma." : ""}` });
  });
  return out;
}

/* Seleciona questões conforme a configuração. */
export function montarQuiz(D, nivel, { topicos = null, n = 10, dificuldade = 0, origem = "tudo" } = {}){
  let pool = [];
  if (origem !== "geradas") pool.push(...D.questoes.filter(q => (q.nivel || []).includes(nivel)));
  if (origem !== "banco") pool.push(...gerarQuestoes(D, nivel));
  if (topicos && topicos.length) pool = pool.filter(q => topicos.includes(q.topico));
  if (dificuldade) pool = pool.filter(q => (q.dificuldade || 2) === dificuldade);
  // no máximo 2 questões geradas sobre a mesma molécula
  const porMol = {};
  const escolhidas = [];
  for (const q of embaralhar(pool)) {
    if (q.molecula) { porMol[q.molecula] = (porMol[q.molecula] || 0) + 1; if (porMol[q.molecula] > 2) continue; }
    escolhidas.push(q);
    if (escolhidas.length >= n) break;
  }
  return escolhidas.map(q => normalizar(q));
}

/* ---------- página ---------- */
export async function montar(el, ctx, params){
  const { D, S, G } = ctx;
  let visor = null, pararTimer = () => {};
  const limparVisor = () => { if (visor) { visor.destruir(); visor = null; } };

  function telaConfig(){
    limparVisor();
    const ativs = (S.atividades || []).filter(a => a.tipo === "quiz");
    el.innerHTML = `
    <div class="tit-linha"><h1>🎯 Arena Quiz</h1><p class="sub">Nível: <b>${esc(NIVEIS[S.nivel])}</b>. Cada resposta tem explicação; no fim, você se autoavalia.</p></div>
    <div class="grade2">
      <form class="painel" id="azForm">
        <h2>Montar o quiz</h2>
        <fieldset class="topicos"><legend>Conteúdos</legend>
          <label class="tg"><input type="checkbox" id="azTodos" checked> Todos</label>
          ${Object.entries(D.topicos).map(([k, t]) => `<label class="tg"><input type="checkbox" name="top" value="${k}" checked> ${esc(t)}</label>`).join("")}
        </fieldset>
        <div class="linha-campos">
          <label class="sel">Questões <select id="azN"><option>5</option><option selected>10</option><option>15</option><option>20</option></select></label>
          <label class="sel">Dificuldade <select id="azDif"><option value="0">todas</option><option value="1">fácil</option><option value="2">média</option><option value="3">difícil</option></select></label>
          <label class="sel">Tempo por questão <select id="azTempo"><option value="0">sem tempo</option><option value="30">30 s</option><option value="60" selected>60 s</option><option value="90">90 s</option></select></label>
        </div>
        <fieldset><legend>Modo</legend>
          <label class="tg"><input type="radio" name="modo" value="individual" checked> Individual</label>
          <label class="tg"><input type="radio" name="modo" value="grupo"> Grupo (equipes revezam no mesmo aparelho)</label>
          <div id="azEquipes" hidden><p class="dica">Nomes das equipes (2 a 4):</p>
            ${[1, 2, 3, 4].map(i => `<input type="text" class="eq" maxlength="20" placeholder="Equipe ${i}${i > 2 ? " (opcional)" : ""}" value="${i <= 2 ? "Equipe " + i : ""}" aria-label="Equipe ${i}">`).join("")}</div>
        </fieldset>
        ${fatorTempo() > 1 ? `<p class="dica">⏳ Seu ajuste de acessibilidade dá +50% de tempo.</p>` : ""}
        <button class="btn pri grande" type="submit">▶ Começar</button>
      </form>
      <section class="painel">
        <h2>📋 Atividades da turma</h2>
        ${ativs.length ? `<ul class="lst ativs">${ativs.map(a => `<li><b>${esc(a.titulo)}</b> <small>${a.itens} questões · ${esc(NIVEIS[a.nivel])}${a.feita ? " · ✓ feita" : ""}</small>
          <button type="button" class="btn peq" data-ativ="${a.id}">${a.feita ? "Refazer" : "Fazer"}</button></li>`).join("")}</ul>` : `<p class="dica">Nenhum quiz atribuído. Entre numa turma em <a href="#/estudante">Meu espaço</a> com o código do(a) professor(a).</p>`}
        <h2>🕘 Seu histórico</h2><div id="azHist"><p class="dica">Carregando…</p></div>
      </section>
    </div>`;
    const form = $("#azForm");
    $("#azTodos").addEventListener("change", e => $$("[name=top]", form).forEach(c => c.checked = e.target.checked));
    $$("[name=modo]", form).forEach(r => r.addEventListener("change", () => { $("#azEquipes").hidden = form.modo.value !== "grupo"; }));
    form.addEventListener("submit", e => {
      e.preventDefault();
      const topicos = $$("[name=top]:checked", form).map(c => c.value);
      if (!topicos.length) { toast("Escolha pelo menos um conteúdo.", "info"); return; }
      const qs = montarQuiz(D, S.nivel, { topicos, n: +$("#azN").value, dificuldade: +$("#azDif").value });
      if (!qs.length) { toast("Não há questões com esses filtros. Tente outra dificuldade ou mais conteúdos.", "info"); return; }
      const modo = form.modo.value;
      const equipes = modo === "grupo" ? $$(".eq", form).map(i => i.value.trim()).filter(Boolean).slice(0, 4) : [];
      if (modo === "grupo" && equipes.length < 2) { toast("Dê nome a pelo menos 2 equipes.", "info"); return; }
      jogar({ questoes: qs, tempo: +$("#azTempo").value, modo, equipes, titulo: "Quiz" });
    });
    $$("[data-ativ]", el).forEach(b => b.addEventListener("click", async () => {
      try {
        const r = await api("atividade", null, "geomol.php", "&id=" + b.dataset.ativ);
        const a = r.atividade, idx = Object.fromEntries([...D.questoes, ...gerarQuestoes(D, "superior")].map(q => [q.id, q]));
        const qs = [...(a.dados.questoes || []).map(id => idx[id]).filter(Boolean), ...(a.dados.proprias || []).map((q, i) => ({ ...q, id: `prof:${a.id}:${i}`, tipo: "multipla" }))].map(q => normalizar(q));
        if (!qs.length) { toast("Essa atividade está vazia.", "info"); return; }
        jogar({ questoes: qs, tempo: +$("#azTempo").value, modo: "individual", equipes: [], titulo: a.titulo, atividade: a.id });
      } catch (e) { msgErro(e); }
    }));
    historico();
  }

  async function historico(){
    try {
      const r = await api("historico");
      const t = r.tentativas.slice(0, 8);
      $("#azHist").innerHTML = t.length ? `<table class="tab"><thead><tr><th>Quando</th><th>Atividade</th><th>Acertos</th><th>XP</th></tr></thead><tbody>
        ${t.map(x => `<tr><td>${esc(x.criado_em.slice(5, 16).replace("-", "/"))}</td><td>${esc(x.atividade || x.sala_nome || { quiz: "Quiz", desafio: "Desafios", grupo: "Quiz em grupo", sala: "Sala ao vivo" }[x.tipo] || x.tipo)}</td><td>${x.acertos}/${x.total}</td><td>${x.xp}</td></tr>`).join("")}</tbody></table>
        <h3 class="h3">Desempenho por conteúdo</h3>${barras(r.topicos.map(x => ({ rotulo: esc(TOPICOS[x.topico] || x.topico), valor: x.pct, extra: `${x.acertos}/${x.n}` })))}`
        : `<p class="dica">Você ainda não concluiu nenhuma atividade.</p>`;
    } catch (e) { $("#azHist").innerHTML = `<p class="dica">${esc(e.message)}</p>`; }
  }

  function jogar(cfg){
    const Q = cfg.questoes, nE = cfg.equipes.length;
    const st = { i: 0, respostas: [], pontos: nE ? cfg.equipes.map(() => 0) : [0], inicio: Date.now(), timer: null, fimQ: 0 };
    const tempoQ = cfg.tempo ? Math.round(cfg.tempo * fatorTempo()) : 0;
    pararTimer = () => clearInterval(st.timer);

    const tela = () => {
      limparVisor();
      clearInterval(st.timer);
      const q = Q[st.i], eq = nE ? st.i % nE : 0;
      el.innerHTML = `<section class="quiz painel" aria-labelledby="qzEnun">
        <div class="qz-topo">
          <span class="chip">${st.i + 1}/${Q.length}</span>
          <span class="chip">${esc(TOPICOS[q.topico] || q.topico)}</span>
          ${nE ? `<span class="chip vez">Vez de: <b>${esc(cfg.equipes[eq])}</b></span>` : `<span class="chip">⭐ ${st.pontos[0]} pts</span>`}
          ${tempoQ ? `<span class="chip tempo" id="qzTempo" aria-live="off">⏱ ${tempoQ}s</span>` : ""}
          <button type="button" class="btn peq" id="qzOuvir">🔊 Ouvir</button>
          <button type="button" class="btn peq" id="qzSair">Sair</button>
        </div>
        <div class="prog fina"><span style="width:${100 * st.i / Q.length}%"></span></div>
        ${q.contexto ? `<p class="contexto">${esc(q.contexto)}</p>` : ""}
        <h2 id="qzEnun" class="enun">${esc(q.enunciado)}</h2>
        ${q.enem ? `<p class="dica">Estilo ENEM</p>` : ""}
        ${q.molecula && suporta3D() ? (q.mostrar3d ? `<div class="visor qz-visor" id="qzVisor"></div>` : `<button type="button" class="btn peq" id="qzVer3d">🧊 Ver a molécula em 3D</button><div id="qzVisorBox"></div>`) : ""}
        <div class="alts" role="group" aria-label="Alternativas">${q.opcoes.map((o, k) => `<button type="button" class="alt" data-k="${k}"><span class="letra">${LETRAS[k]}</span><span>${esc(o)}</span></button>`).join("")}</div>
        <div id="qzFeed" aria-live="polite"></div>
        ${nE ? `<div class="placar-eq">${cfg.equipes.map((n, k) => `<span class="${k === eq ? "vez" : ""}">${esc(n)}: <b>${st.pontos[k]}</b></span>`).join("")}</div>` : ""}
      </section>`;
      const mostrar3D = async alvo => {
        const { Visor } = await import("./visor3d.js");
        visor = new Visor(alvo, { autoGirar: true });
        const m = ctx.molecula(q.molecula);
        visor.mostrar(m, { rotulos: !q.mostrar3d || true, angulos: false, pares: true, poliedro: "nenhum", dipolo: false });
        visor.enquadrar();
      };
      if (q.mostrar3d && $("#qzVisor")) mostrar3D($("#qzVisor"));
      $("#qzVer3d")?.addEventListener("click", e => { e.target.remove(); const d = document.createElement("div"); d.className = "visor qz-visor"; $("#qzVisorBox").appendChild(d); mostrar3D(d); });
      $("#qzOuvir").onclick = () => ler(q.enunciado + ". " + q.opcoes.map((o, k) => `Alternativa ${LETRAS[k]}: ${o}`).join(". "));
      $("#qzSair").onclick = () => { clearInterval(st.timer); telaConfig(); };
      $$(".alt", el).forEach(b => b.addEventListener("click", () => responder(+b.dataset.k)));
      if (tempoQ) {
        st.fimQ = Date.now() + tempoQ * 1000;
        st.timer = setInterval(() => {
          const r = Math.max(0, Math.ceil((st.fimQ - Date.now()) / 1000));
          const t = $("#qzTempo"); if (t) { t.textContent = `⏱ ${r}s`; t.classList.toggle("alerta", r <= 5); }
          if (r <= 0) { clearInterval(st.timer); responder(-1); }
        }, 250);
      }
      $(".alt", el).focus({ preventScroll: true });
    };

    const responder = k => {
      if (st.respostas.length > st.i) return;
      clearInterval(st.timer);
      const q = Q[st.i], ok = k === q.correta, eq = nE ? st.i % nE : 0;
      const restante = tempoQ ? Math.max(0, (st.fimQ - Date.now()) / 1000) : 0;
      const pts = ok ? 10 + (tempoQ ? Math.round(5 * restante / tempoQ) : 0) : 0;
      st.pontos[eq] += pts;
      st.respostas.push({ q, k, ok, eq });
      G.registrar("questao", { acertou: ok });
      $$(".alt", el).forEach(b => { const j = +b.dataset.k; b.disabled = true; if (j === q.correta) b.classList.add("certa"); else if (j === k) b.classList.add("errada"); });
      const porque = k >= 0 && !ok && q.por_opcao[k] ? `<p class="porque">Sobre a sua escolha: ${esc(q.por_opcao[k])}</p>` : "";
      $("#qzFeed").innerHTML = `<div class="feed ${ok ? "ok" : "erro"}"><p class="f-tit">${ok ? `✅ Correto! +${pts}` : k < 0 ? "⏱ O tempo acabou." : "❌ Não foi dessa vez."}</p>
        ${!ok ? `<p>Resposta: <b>${LETRAS[q.correta]}) ${esc(q.opcoes[q.correta])}</b></p>` : ""}${porque}
        <p>${esc(q.explicacao)}</p>
        <button type="button" class="btn pri" id="qzProx">${st.i + 1 < Q.length ? "Próxima →" : "Ver resultado"}</button></div>`;
      if (window.GEPTEC_A11Y) GEPTEC_A11Y.legenda(ok ? "Resposta correta" : "Resposta incorreta");
      $("#qzProx").onclick = () => { st.i++; if (st.i < Q.length) tela(); else fim(); };
      $("#qzProx").focus();
    };

    const fim = async () => {
      limparVisor();
      const total = Q.length, ac = st.respostas.filter(r => r.ok).length, tempo = Math.round((Date.now() - st.inicio) / 1000);
      const topicos = {};
      st.respostas.forEach(r => { const t = r.q.topico; topicos[t] = topicos[t] || { n: 0, a: 0 }; topicos[t].n++; if (r.ok) topicos[t].a++; });
      G.registrar("quiz", { total, acertos: ac });
      el.innerHTML = `<section class="painel resultado">
        <h1>🏁 ${esc(cfg.titulo)}: resultado</h1>
        ${nE ? `<div class="placar-final">${cfg.equipes.map((n, k) => ({ n, p: st.pontos[k] })).sort((a, b) => b.p - a.p).map((x, i) => `<p class="${i ? "" : "venc"}">${i ? "" : "🏆 "}${esc(x.n)}: <b>${x.p}</b> pts</p>`).join("")}</div>`
          : `<p class="grande-num">${ac}/${total}</p><p>${Math.round(100 * ac / total)}% de acertos · ${st.pontos[0]} pontos · ${Math.floor(tempo / 60)} min ${tempo % 60} s</p>`}
        <p id="rsXp" class="dica">Registrando…</p>
        <h2 class="h3">Por conteúdo</h2>
        ${barras(Object.entries(topicos).map(([t, x]) => ({ rotulo: esc(TOPICOS[t] || t), valor: Math.round(100 * x.a / x.n), extra: `${x.a}/${x.n}` })))}
        <h2 class="h3">Revise</h2>
        <ol class="revisao">${st.respostas.map(r => `<li class="${r.ok ? "ok" : "erro"}"><p><b>${r.ok ? "✅" : "❌"}</b> ${esc(r.q.enunciado)}</p>
          ${r.ok ? "" : `<p>Resposta: <b>${esc(r.q.opcoes[r.q.correta])}</b>${r.k >= 0 ? ` · você marcou: ${esc(r.q.opcoes[r.k])}` : " · sem resposta"}</p><p class="dica">${esc(r.q.explicacao)}</p>`}</li>`).join("")}</ol>
        <div class="autoav cartao"><h2 class="h3">📝 Autoavaliação</h2><p>Como foi? Registre o que você domina e o que ainda é difícil. O(a) professor(a) recebe sua reflexão.</p>
          <button type="button" class="btn pri" id="rsAuto">Fazer autoavaliação</button></div>
        <p><button type="button" class="btn" id="rsDeNovo">Jogar de novo</button> <a class="btn" href="#/laboratorio">Revisar no laboratório</a></p>
      </section>`;
      $("#rsAuto").onclick = () => window.GEPTEC && GEPTEC.autoavaliacao();
      $("#rsDeNovo").onclick = telaConfig;
      try {
        const r = await api("tentativa", { tipo: nE ? "grupo" : "quiz", nivel: S.nivel, atividade_id: cfg.atividade || null, total, acertos: ac, pontos: nE ? Math.max(...st.pontos) : st.pontos[0], tempo_s: tempo,
          detalhes: st.respostas.map(r => ({ q: r.q.id, t: r.q.topico, a: r.ok, e: r.q.enunciado.slice(0, 140) })) });
        G.definirXp(r.xp);
        $("#rsXp").innerHTML = r.xp_ganho ? `⭐ +${r.xp_ganho} XP${r.limite ? " (você atingiu o limite diário de XP)" : ""}` : r.limite ? "Limite diário de XP atingido: o resultado foi registrado." : "Resultado registrado.";
      } catch (e) { $("#rsXp").textContent = "⚠️ " + e.message; }
    };
    tela();
  }

  telaConfig();
  return { desmontar(){ pararTimer(); limparVisor(); } };
}
