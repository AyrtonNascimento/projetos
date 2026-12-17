/* =========================================================
   GEPTEC Valida · formulário de quem avalia (e prévia do pesquisador)
   GV.formulario(el, form, {previa, aoEnviar}) desenha o questionário em passos, com salvamento
   automático no aparelho, perguntas condicionais e revisão do que ficou em branco.
   ========================================================= */
(function (raiz) {
  "use strict";
  const G = raiz.GV, I = raiz.GV_INST, { esc, $, $$ } = G;
  const LIK = ["Discordo totalmente", "Discordo", "Neutro / talvez", "Concordo", "Concordo totalmente"], REL = ["Não relevante", "Pouco relevante", "Relevante", "Muito relevante"], ESS = [["E", "Essencial"], ["U", "Útil, mas não essencial"], ["N", "Não necessário"]];
  const radios = (n, ops, v, cls = "") => `<div class="gv-ops ${cls}">${ops.map(([k, t, g]) => `<label><input type="radio" name="${n}" value="${k}"${String(v) === String(k) ? " checked" : ""}><span>${g ? `<b>${g}</b>` : ""}<em>${esc(t)}</em></span></label>`).join("")}</div>`;

  function item(i, v, num) {
    const n = "q_" + i.c, leg = `<legend><span class="gv-num">${num}</span> ${esc(i.t)}</legend>${i.ajuda && i.ajuda !== "curta" ? `<p class="gv-peq">${esc(i.ajuda)}</p>` : ""}${i.img ? `<img class="gv-item-img" src="${esc(i.img)}" alt="${esc(i.alt || "Imagem da questão")}">` : ""}${i.anterior ? `<details class="gv-ant"><summary>O que mudou desde a rodada anterior</summary><p><b>Redação anterior:</b> ${esc(i.anterior.t || "")}</p>${i.anterior.ivc !== undefined ? `<p><b>IVC do grupo:</b> ${esc(i.anterior.ivc)}</p>` : ""}${(i.anterior.sug || []).length ? `<p><b>Sugestões do grupo (sem identificação):</b></p><ul>${i.anterior.sug.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}</details>` : ""}`; let c = "";
    if (i.tipo === "likert") c = radios(n, LIK.map((t, k) => [k + 1, t, k + 1]), v, "lik");
    else if (i.tipo === "relevancia") { const x = v || {}; c = `<p class="gv-sub">Relevância</p>${radios(n + "_r", REL.map((t, k) => [k + 1, t, k + 1]), x.r, "lik q4")}<p class="gv-sub">Essencialidade</p>${radios(n + "_e", ESS, x.e, "q3")}<label class="gv-cp"><span>Sugestões <i data-ob ${x.r && x.r <= 2 ? "" : "hidden"}>(obrigatório para nota 1 ou 2)</i></span><textarea name="${n}_s" rows="2">${esc(x.s || "")}</textarea></label>`; }
    else if (i.tipo === "texto") c = i.ajuda === "curta" ? `<input class="gv-txt" name="${n}" maxlength="300" value="${esc(v || "")}" aria-label="${esc(i.t)}">` : `<textarea class="gv-txt" name="${n}" rows="3" maxlength="4000" aria-label="${esc(i.t)}">${esc(v || "")}</textarea>`;
    else if (i.tipo === "numero") c = `<input class="gv-txt" type="number" inputmode="decimal" step="any" name="${n}" value="${esc(v ?? "")}" aria-label="${esc(i.t)}">`;
    else if (i.tipo === "opcao" || i.tipo === "questao") c = radios(n, i.ops.map((t, k) => [k, t]), v, "col");
    else if (i.tipo === "multi") c = `<div class="gv-ops col">${i.ops.map((t, k) => `<label><input type="checkbox" name="${n}" value="${k}"${(v || []).includes(k) ? " checked" : ""}><span><em>${esc(t)}</em></span></label>`).join("")}</div>`;
    else if (i.tipo === "matriz") c = i.linhas.map((l, k) => `<fieldset class="gv-mat"><legend>${esc(l)}</legend>${radios(n + "_l" + k, i.ops.map((t, o) => [o, t]), (v || {})["l" + k], "lin")}</fieldset>`).join("");
    else if (i.tipo === "foto") c = `<input class="gv-txt" type="file" accept="image/*" name="${n}" aria-label="${esc(i.t)}"><div class="gv-prev">${v ? `<img src="${v}" alt="Imagem escolhida"><button type="button" class="gv-bt sm" data-tira="${i.c}">Retirar imagem</button>` : ""}</div>`;
    return `<fieldset class="gv-q" data-c="${i.c}">${leg}${c}<p class="gv-erro" hidden></p></fieldset>`;
  }
  function ler(el, i) {
    const n = "q_" + i.c, m = k => { const x = $(`[name="${k}"]:checked`, el); return x ? x.value : null; };
    if (["likert", "opcao", "questao"].includes(i.tipo)) { const v = m(n); return v === null ? undefined : +v; }
    if (i.tipo === "relevancia") { const r = m(n + "_r"), e = m(n + "_e"), s = $(`[name="${n}_s"]`, el).value.trim(), o = {}; if (r) o.r = +r; if (e) o.e = e; if (s) o.s = s; return Object.keys(o).length ? o : undefined; }
    if (i.tipo === "texto") return $(`[name="${n}"]`, el).value.trim() || undefined;
    if (i.tipo === "numero") { const v = $(`[name="${n}"]`, el).value; return v === "" ? undefined : +v; }
    if (i.tipo === "multi") { const l = $$(`[name="${n}"]:checked`, el).map(x => +x.value); return l.length ? l : undefined; }
    if (i.tipo === "matriz") { const o = {}; i.linhas.forEach((_, k) => { const v = m(n + "_l" + k); if (v !== null) o["l" + k] = +v; }); return Object.keys(o).length ? o : undefined; }
    return undefined;
  }
  async function reduzir(f, max = 1400) {   // redesenhar a foto também apaga a localização e os dados da câmera
    const u = URL.createObjectURL(f); try { const im = new Image(); await new Promise((a, b) => { im.onload = a; im.onerror = () => b(new Error("Não foi possível abrir esta imagem.")); im.src = u; }); const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .85); } finally { URL.revokeObjectURL(u); }
  }
  G.reduzirFoto = reduzir;

  G.formulario = (el, form, o = {}) => {
    const chave = "gv_r_" + (o.token || ""), R = {}; let passo = 0, inicio = Date.now(), antes = 0; if (o.token) try { const s = JSON.parse(localStorage.getItem(chave) || "null"); if (s && s.r) { Object.assign(R, s.r); passo = s.p || 0; antes = s.s || 0; } } catch {}
    const vis = i => !i.se || (Array.isArray(R[i.se.c]) ? R[i.se.c].includes(i.se.v) : R[i.se.c] === i.se.v);
    const passos = []; form.itens.forEach(i => { const u = passos[passos.length - 1], b = i.bloco || ""; if (!u || (u.b !== b) || u.l.length >= 10) passos.push({ b, l: [i] }); else u.l.push(i); }); passo = Math.min(passo, passos.length - 1);
    const segundos = () => Math.round(antes + (Date.now() - inicio) / 1000), salvar = () => { if (o.token) try { localStorage.setItem(chave, JSON.stringify({ r: R, p: passo, s: segundos() })); } catch {} };
    const num = i => form.itens.filter(vis).indexOf(i) + 1;
    function desenha(foco) {
      const p = passos[passo], l = p.l, tot = form.itens.filter(vis).length, feitas = form.itens.filter(i => vis(i) && R[i.c] !== undefined).length;
      el.innerHTML = `<div class="gv-passo"><div class="gv-prog-b" role="progressbar" aria-valuemin="0" aria-valuemax="${passos.length}" aria-valuenow="${passo + 1}" aria-label="Parte ${passo + 1} de ${passos.length}"><i style="width:${(passo + 1) / passos.length * 100}%"></i></div><p class="gv-peq">Parte ${passo + 1} de ${passos.length} · ${feitas} de ${tot} respondidas${o.token ? " · salvo neste aparelho" : ""}</p></div>${p.b ? `<h2 tabindex="-1" class="gv-bloco">${esc(p.b)}</h2>` : '<h2 tabindex="-1" class="sr">Perguntas</h2>'}<form novalidate>${l.map(i => `<div data-w="${i.c}"${vis(i) ? "" : " hidden"}>${item(i, R[i.c], num(i) || "•")}</div>`).join("")}<div class="gv-acoes">${passo ? '<button type="button" class="gv-bt" data-v>← Voltar</button>' : ""}<button class="gv-bt pri">${passo < passos.length - 1 ? "Continuar →" : o.previa ? "Concluir prévia" : "Enviar respostas"}</button></div></form>`;
      const f = $("form", el); if (foco) { const h = $("h2", el); h.focus({ preventScroll: true }); el.scrollIntoView({ block: "start" }); }
      const mudou = e => { const q = e.target.closest(".gv-q"); if (!q) return; const i = l.find(x => x.c === q.dataset.c); if (i.tipo !== "foto") { const v = ler(q, i); if (v === undefined) delete R[i.c]; else R[i.c] = v; } const ob = $("[data-ob]", q); if (ob) ob.hidden = !(R[i.c] && R[i.c].r <= 2); $(".gv-erro", q).hidden = true; l.forEach(x => { const w = $(`[data-w="${x.c}"]`, el), m = vis(x); if (w.hidden === m) w.hidden = !m; if (!m) delete R[x.c]; }); salvar(); };
      f.addEventListener("input", mudou); f.addEventListener("change", async e => { if (e.target.type === "file") { const q = e.target.closest(".gv-q"), c = q.dataset.c; if (e.target.files[0]) await G.tenta(async () => { R[c] = await reduzir(e.target.files[0]); $(".gv-prev", q).innerHTML = `<img src="${R[c]}" alt="Imagem escolhida"><button type="button" class="gv-bt sm" data-tira="${c}">Retirar imagem</button>`; salvar(); }); } else mudou(e); });
      f.addEventListener("click", e => { const t = e.target.closest("[data-tira]"); if (t) { delete R[t.dataset.tira]; salvar(); desenha(); } if (e.target.closest("[data-v]")) { passo--; salvar(); desenha(true); } });
      f.onsubmit = async e => { e.preventDefault(); let ruim = null; l.filter(vis).forEach(i => { const v = R[i.c]; let m = ""; if (i.tipo === "relevancia" && v) { if (!v.r) m = "Marque a relevância."; else if (v.r <= 2 && !v.s) m = "Para nota 1 ou 2, escreva uma sugestão."; } const q = $(`[data-c="${i.c}"]`, el), x = $(".gv-erro", q); x.textContent = m; x.hidden = !m; if (m && !ruim) ruim = q; });
        if (ruim) { ruim.scrollIntoView({ block: "center" }); const x = $("input,textarea", ruim); x && x.focus({ preventScroll: true }); return; }
        const br = l.filter(i => vis(i) && R[i.c] === undefined && i.tipo !== "texto" && i.tipo !== "foto"); if (br.length && !f.dataset.ok) { f.dataset.ok = 1; const x = $(`[data-c="${br[0].c}"]`, el), y = $(".gv-erro", x); y.textContent = `${br.length} pergunta(s) em branco nesta parte. Você pode responder agora ou tocar de novo em “Continuar” para deixar em branco.`; y.hidden = false; x.scrollIntoView({ block: "center" }); return; }
        if (passo < passos.length - 1) { passo++; salvar(); return desenha(true); }
        const b = $("button.pri", f); b.disabled = true; b.textContent = "Enviando…"; try { await o.aoEnviar(R, segundos()); if (o.token) try { localStorage.removeItem(chave); } catch {} } catch (x) { G.aviso(x.message + (x.rede ? " Suas respostas continuam salvas neste aparelho." : ""), true); b.disabled = false; b.textContent = "Enviar respostas"; } };
    }
    desenha();
  };

  /* ---------- página responder.html?t=token ---------- */
  G.paginaResponder = async el => {
    const t = new URLSearchParams(location.search).get("t") || "", erro = m => { el.innerHTML = `<div class="gv-caixa gv-centro"><p class="gv-emoji" aria-hidden="true">📭</p><h1>Formulário indisponível</h1><p>${esc(m)}</p><div class="gv-acoes meio"><button class="gv-bt" type="button" id="gvE">Entrar com minha conta</button><a class="gv-bt" href="../geptec/validacao.html">Conhecer o GEPTEC Valida</a></div></div>`; $("#gvE").onclick = () => G.entrar(() => location.reload()); };
    let f; try { f = (await G.api("form", { q: { t } })).form; } catch (e) { return erro(e.message); }
    document.title = f.titulo + " · GEPTEC Valida"; const uid = (location.hash.match(/^#m=(\d+)$/) || [])[1], meu = uid ? G.tarefas.ler(uid).codigos[f.produto_id + "|" + f.publico] || "" : "", est = f.publico === "estudante", interno = f.publico === "membro" || f.publico === "pesquisador";
    const topo = `<header class="gv-resp-t"><span aria-hidden="true">${esc(f.icone || "🔬")}</span><div><small>GEPTEC · IFAL Campus Batalha</small><h1>${esc(f.titulo)}</h1><p>${esc(f.produto)} · versão ${esc(f.versao)} · cerca de ${f.minutos} minutos</p></div></header>`;
    el.innerHTML = `${topo}<div class="gv-caixa"><form id="gvC">${f.intro ? `<p>${esc(f.intro)}</p>` : ""}${G.url(f.material) ? `<p><a class="gv-bt" href="${esc(f.material)}" target="_blank" rel="noopener">📎 Abrir o material que será avaliado</a></p>` : ""}${f.pasta ? `<p><a class="gv-bt" href="../${esc(encodeURI(f.pasta))}/" target="_blank" rel="noopener">▶ Abrir ${esc(f.produto)}</a></p>` : ""}
      ${interno ? '<p class="gv-peq">Formulário interno da equipe do GEPTEC.</p>' : `<section class="gv-termo" aria-label="${est ? "Termo de assentimento" : "Termo de consentimento"}" tabindex="0"><h2>${est ? "Termo de Assentimento (TALE)" : "Termo de Consentimento (TCLE)"}</h2>${est ? I.TERMOS.menor(esc(f.produto)) : I.TERMOS.adulto(esc(f.produto), f.minutos)}${f.caae ? `<p class="gv-peq">CAAE ${esc(f.caae)} · Parecer ${esc(f.parecer)}</p>` : ""}</section>
      ${est ? `<div class="gv-ops col"><label><input type="radio" name="cons" value="tale+tcle" required><span><em>Tenho menos de 18 anos. Aceito participar, e meu responsável já assinou o termo entregue pela escola.</em></span></label><label><input type="radio" name="cons" value="tcle" required><span><em>Tenho 18 anos ou mais, assinei o termo e aceito participar.</em></span></label></div><p class="gv-peq">Não quer participar? Basta fechar esta página. Você faz a atividade da aula normalmente, e isso não muda a sua nota.</p>` : `<label class="gv-chk"><input type="checkbox" name="cons" value="tcle" required> Li o termo e aceito participar da pesquisa.</label>`}
      <details class="gv-cod"${f.instrumento === "posteste" || f.rodada > 1 || meu ? " open" : ""}><summary>Já tenho um código pessoal</summary><label class="gv-cp"><span>Código pessoal</span><input name="codigo" value="${esc(meu)}" placeholder="${est ? "E01-7K3F" : "J01-7K3F"}" autocapitalize="characters" autocomplete="off"><small>${f.instrumento === "posteste" ? "Use o mesmo código do pré-teste. Sem ele, não dá para comparar antes e depois." : "Deixe em branco na primeira vez: você recebe um código no final."}</small></label></details>`}
      <input class="gv-isca" name="site" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="gv-acoes"><button class="gv-bt pri">Começar →</button></div></form></div>`;
    $("#gvC").onsubmit = e => { e.preventDefault(); const c = G.dados(e.target); el.innerHTML = topo + '<div class="gv-caixa" id="gvF"></div>';
      G.formulario($("#gvF"), f, { token: t, aoEnviar: async (r, s) => { const x = await G.api("responder", { corpo: { t, codigo: c.codigo || "", consentimento: c.cons || "", respostas: r, segundos: s, site: c.site || "" } }), pts = uid ? G.tarefas.feita(uid, { ...f, token: t }, interno ? "" : x.codigo) : 0;
        el.innerHTML = `${topo}<div class="gv-caixa gv-centro"><p class="gv-emoji" aria-hidden="true">🎉</p><h2 tabindex="-1" id="gvOk">Respostas enviadas. Obrigado!</h2>${pts ? `<p><span class="gv-chip ok">✔ +${pts} pontos</span></p>` : ""}${interno ? "" : `<p>Este é o seu código pessoal:</p><p class="gv-codigo">${esc(x.codigo)}</p><p><b>Anote ou tire uma foto.</b> ${f.instrumento === "preteste" ? "Você vai precisar dele no pós-teste." : "Ele serve para responder à próxima etapa sem dizer o seu nome e para pedir a retirada das suas respostas."}</p><button type="button" class="gv-bt" id="gvCp">📋 Copiar código</button>`}${uid ? `<div class="gv-acoes meio"><a class="gv-bt pri" href="./?p=${encodeURIComponent(f.produto_id)}">✅ Voltar às minhas tarefas</a></div>` : ""}</div>`; $("#gvOk").focus(); const b = $("#gvCp"); if (b) b.onclick = () => G.tenta(async () => { await navigator.clipboard.writeText(x.codigo); G.aviso("Código copiado."); }); } }); };
  };
})(window);
