/* =========================================================
   NÚCLEO LAB · trilhas pedagógicas (8 trilhas BNCC/ENEM)
   ========================================================= */
import { $, $$, esc, api, msgErro, celebrar, simples, ler, anunciar, toast } from "./util.js?v=20261220b";
import { TRILHAS } from "./conteudo.js?v=20261225d";

export async function montar(el, ctx, args){
  let n = Math.min(8, Math.max(1, parseInt(args[0], 10) || 1));
  const abertos = new Set();
  let salvando = false;

  function desenhar(){
    const t = TRILHAS[n - 1];
    const s = simples();
    const feita = ctx.trilhaFeita(n);
    const feitas = ctx.S.trilhas.length;
    el.innerHTML = `
    <section class="painel">
      <div class="cab"><div>
        <span class="selo">🧭 8 trilhas · BNCC e ENEM</span>
        <h1>Trilhas de aprendizagem</h1>
        <p class="muted">${s ? "Escolha uma trilha de 1 a 8. Leia os objetivos, veja exemplos prontos e pense nas situações do dia a dia." :
          "Cada trilha tem objetivos, explicação conceitual, exemplos resolvidos, situações-problema investigativas e referências científicas."}</p>
      </div>
      <div><p class="muted" style="margin:0 0 4px">${feitas} de 8 concluídas</p><div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="8" aria-valuenow="${feitas}" aria-label="Trilhas concluídas"><i style="width:${feitas / 8 * 100}%"></i></div></div></div>
      <nav class="trilhas-nav" aria-label="As 8 trilhas">
        ${TRILHAS.map(x => `<button type="button" class="trilha-bt" data-n="${x.n}" aria-current="${x.n === n}"><b>T${x.n} ${x.ic}</b><span>${esc(x.titulo)}</span>${ctx.trilhaFeita(x.n) ? `<span class="feito">✓ concluída</span>` : ""}</button>`).join("")}
      </nav>
    </section>

    <article class="painel destaque" aria-labelledby="tituloTrilha">
      <div class="cab"><div>
        <span class="selo lar">Trilha ${t.n} de 8 · BNCC: ${t.bncc.join(", ")}</span>
        <h2 id="tituloTrilha" style="font-size:clamp(1.3rem,3.6vw,1.8rem)">${t.ic} ${esc(t.titulo)}</h2>
        <p class="dica"><b>Foco ENEM:</b> ${esc(t.enem)}<br><b>Contexto no Brasil:</b> ${esc(t.brasil)}</p>
      </div>
      <div class="btns" style="margin:0"><button type="button" class="btn peq" id="btLer">🔊 Ouvir a trilha</button></div></div>

      <div class="bloco"><h3>${s ? "📘 Resumo em linguagem simples" : "📘 Explicação conceitual"}</h3><p>${esc(s ? t.simples : t.conceito)}</p>
        ${s ? "" : `<details><summary>Ver resumo em linguagem simples</summary><p>${esc(t.simples)}</p></details>`}</div>

      <div class="bloco lar"><h3>🎯 Objetivos de aprendizagem</h3><ul class="lista">${t.objetivos.map(o => `<li>${esc(o)}</li>`).join("")}</ul></div>

      <h3>💡 Exemplos resolvidos</h3>
      ${t.exemplos.map(x => `<div class="bloco"><h4>${esc(x.titulo)}</h4><p><b>${esc(s ? x.simples : x.enunciado)}</b></p>
        <ol class="passos">${x.passos.map(p => `<li>${esc(p)}</li>`).join("")}</ol><p class="resposta-final">Resposta: ${esc(x.resposta)}</p></div>`).join("")}

      <h3>🔎 Situações-problema investigativas</h3>
      ${t.problemas.map(p => `<div class="bloco lar"><h4>${esc(p.titulo)}</h4><p>${esc(s ? p.simples : p.contexto)}</p><p><b>${esc(p.pergunta)}</b></p>
        <label class="campo"><span>Escreva sua hipótese antes de ver a síntese (fica só neste aparelho)</span><textarea data-hip="${p.id}" rows="3">${esc(localStorage.getItem("nl_hip_" + p.id) || "")}</textarea></label>
        <button type="button" class="btn peq" data-sintese="${p.id}" aria-expanded="${abertos.has(p.id)}">${abertos.has(p.id) ? "Ocultar a síntese" : "Ver a síntese orientadora"}</button>
        <div class="sintese" id="sint-${p.id}" ${abertos.has(p.id) ? "" : "hidden"}><b>Síntese:</b> ${esc(p.sintese)}</div></div>`).join("")}

      ${t.ligacoes.length ? `<div class="btns">${t.ligacoes.map(([h, r]) => `<a class="btn" href="${h}">${r}</a>`).join("")} <a class="btn" href="#/praticar/${t.n}">📝 Questões desta trilha</a></div>` : ""}

      <div class="bloco"><h3>📚 Referências científicas e normativas</h3><ul class="lista">${t.referencias.map(r => `<li>${esc(r)}</li>`).join("")}</ul></div>

      <div class="bloco ok">
        ${feita ? `<p><b>✓ Trilha concluída.</b> ${n < 8 ? `Siga para a trilha ${n + 1}: ${esc(TRILHAS[n].titulo)}.` : "Você chegou ao fim das 8 trilhas!"}</p>`
          : `<p>${abertos.size || t.problemas.every(p => localStorage.getItem("nl_hip_" + p.id)) ? "Pronto para concluir? " : "Dica: pense na situação-problema antes de concluir. "}Ao concluir, você ganha <b>+${t.xp} XP</b> (uma vez).</p>`}
        <div class="btns">
          ${feita ? "" : `<button type="button" class="btn ok" id="btConcluir">✅ Concluir a trilha ${n} (+${t.xp} XP)</button>`}
          ${n > 1 ? `<button type="button" class="btn" data-n="${n - 1}">← Trilha ${n - 1}</button>` : ""}
          ${n < 8 ? `<button type="button" class="btn pri" data-n="${n + 1}">Trilha ${n + 1} →</button>` : `<a class="btn pri" href="#/painel">🏅 Ver meus desafios</a>`}
        </div>
      </div>
    </article>`;

    $$("[data-n]", el).forEach(b => b.onclick = () => { n = +b.dataset.n; history.replaceState(null, "", `#/trilhas/${n}`); desenhar(); anunciar(`Trilha ${n}: ${TRILHAS[n - 1].titulo}`); $("#tituloTrilha").scrollIntoView({ block: "start" }); });
    $$("[data-sintese]", el).forEach(b => b.onclick = () => {
      const id = b.dataset.sintese, box = $("#sint-" + id, el), abrir = box.hidden;
      box.hidden = !abrir; b.setAttribute("aria-expanded", String(abrir)); b.textContent = abrir ? "Ocultar a síntese" : "Ver a síntese orientadora";
      if (abrir) abertos.add(id); else abertos.delete(id);
    });
    $$("[data-hip]", el).forEach(tx => tx.oninput = () => { try { localStorage.setItem("nl_hip_" + tx.dataset.hip, tx.value.slice(0, 2000)); } catch (e) {} });
    $("#btLer", el).onclick = () => ler(`${t.titulo}. ${s ? t.simples : t.conceito} Objetivos: ${t.objetivos.join(" ")}`);
    const bc = $("#btConcluir", el);
    if (bc) bc.onclick = async () => {
      if (salvando) return; salvando = true; bc.disabled = true;
      try {
        const r = await api("trilha_concluir", { trilha: n });
        if (!ctx.trilhaFeita(n)) ctx.S.trilhas.push({ trilha: n, xp: r.xp_ganho });
        celebrar(r);
        toast(`✅ Trilha ${n} concluída!${r.xp_ganho ? ` <b>+${r.xp_ganho} XP</b>` : ""}`, "ok");
        ctx.recarregar();
        desenhar();
      } catch (e) { msgErro(e); bc.disabled = false; }
      finally { salvando = false; }
    };
  }
  await Promise.race([ctx.pronto(), new Promise(r => setTimeout(r, 1500))]);
  desenhar();
  const f = () => desenhar();
  document.addEventListener("nl:sessao", f);
  return { desmontar(){ document.removeEventListener("nl:sessao", f); }, redesenhar: desenhar };
}
