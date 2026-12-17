/* =========================================================
   GEPTEC Valida · "Minhas tarefas": a lista de quem avalia
   Mostra só o que o perfil da pessoa faz: conhecer, usar o produto e responder aos instrumentos dela.
   Anonimato: o servidor não sabe quem respondeu o quê. Por isso o que já foi feito, os pontos e o
   código pessoal ficam só neste aparelho (localStorage, um espaço por conta).
   ========================================================= */
(function (raiz) {
  "use strict";
  const G = raiz.GV, I = raiz.GV_INST, { esc, $ } = G;
  const FIXOS = { leu: 10, usou: 20, guardou: 10 }, pontos = min => Math.max(10, Math.ceil((+min || 10) / 5) * 10);   // 5 min = 10 pontos
  const interno = pub => pub === "membro" || pub === "pesquisador";

  /* ---------- o que fica no aparelho ---------- */
  const chave = uid => "gv_tarefas_" + uid;
  const ler = uid => { let d = null; try { d = JSON.parse(localStorage.getItem(chave(uid)) || "null"); } catch { /* sem armazenamento */ } return { feitas: {}, codigos: {}, passos: {}, ...(d || {}) }; };
  const gravar = (uid, d) => { try { localStorage.setItem(chave(uid), JSON.stringify(d)); } catch { G.aviso("Este navegador não deixou guardar a sua lista.", true); } };
  const passo = (uid, p, k, v) => { const d = ler(uid); d.passos[p] = { ...(d.passos[p] || {}), [k]: v ? 1 : 0 }; gravar(uid, d); };
  function feita(uid, x, codigo) {
    const d = ler(uid); d.feitas[x.token] = { p: x.produto_id, t: x.titulo, i: x.instrumento, e: x.etapa, pub: x.publico, r: +x.rodada || 1, m: +x.minutos || 10 };
    if (codigo && !interno(x.publico)) d.codigos[x.produto_id + "|" + x.publico] = codigo; gravar(uid, d); return pontos(x.minutos);
  }

  const cobre = (f, id) => f.produtos === "*" || String(f.produtos).split(",").includes(id);
  const perfisNo = (perfis, id) => (perfis || []).filter(f => cobre(f, id));

  /* ---------- a lista de um produto ---------- */
  function montar(p, perfis, minhas, uid) {
    const d = uid === null ? { feitas: {}, codigos: {}, passos: {} } : ler(uid), ps = d.passos[p.id] || {}, visto = new Set(), cats = [p.categoria, ...((p.ficha || {}).hibrido || [])];
    const feitas = Object.entries(d.feitas).filter(([, f]) => f.p === p.id), abertas = minhas.filter(x => x.produto_id === p.id);
    const grupos = perfis.filter(f => f.publicos.length).map(f => {
      const meus = I.doPerfil(f), l = [];
      feitas.filter(([t, x]) => !visto.has(t) && f.publicos.includes(x.pub)).forEach(([t, x]) => { visto.add(t); l.push({ s: "feita", token: t, t: x.t, i: x.i, e: x.e, m: x.m, r: x.r }); });
      abertas.filter(x => !visto.has(x.token) && x.perfis.includes(f.papel)).forEach(x => { visto.add(x.token); l.push({ s: "aberta", token: x.token, t: x.titulo, i: x.instrumento, e: x.etapa, m: +x.minutos || 10, r: +x.rodada || 1 }); });
      /* previstos: os do protocolo para as etapas do perfil (ou os escolhidos pela coordenação) que ainda não abriram */
      const prev = f.instrumentos.length ? meus : meus.filter(k => I.ETAPAS.some(e => e.inst.includes(k)));
      prev.filter(k => { const M = I.INSTRUMENTOS[k], et = ((p.etapas || {})["e" + M.etapa] || {}).s; return ![...visto].some(t => (d.feitas[t] || abertas.find(x => x.token === t) || {}).i === k || (abertas.find(x => x.token === t) || {}).instrumento === k) && et !== "concluida" && (!M.cats || M.cats.some(c => cats.includes(c))); })
        .forEach(k => { const M = I.INSTRUMENTOS[k]; l.push({ s: "fechada", t: M.nome, i: k, e: M.etapa, m: M.minutos, r: 1 }); });
      const ord = { feita: 0, aberta: 1, fechada: 2 }, fim = x => x.i === "posteste" ? 2 : x.i === "preteste" ? 0 : 1; l.sort((a, b) => a.e.localeCompare(b.e) || fim(a) - fim(b) || ord[a.s] - ord[b.s] || a.r - b.r);
      return { f, l };
    });
    const todas = grupos.flatMap(g => g.l), ok = todas.filter(x => x.s === "feita"), ab = todas.filter(x => x.s === "aberta");
    const cods = Object.entries(d.codigos).filter(([k]) => k.startsWith(p.id + "|")).map(([, c]) => c), pede = cods.length > 0;
    const soma = l => l.reduce((s, x) => s + pontos(x.m), 0), tem = k => ps[k] ? 1 : 0;
    const pts = FIXOS.leu * tem("leu") + FIXOS.usou * tem("usou") + (pede ? FIXOS.guardou * tem("guardou") : 0) + soma(ok), max = FIXOS.leu + FIXOS.usou + (pede ? FIXOS.guardou : 0) + soma(ok) + soma(ab);
    const n = tem("leu") + tem("usou") + (pede ? tem("guardou") : 0) + ok.length, tot = 2 + (pede ? 1 : 0) + ok.length + ab.length;
    return { ps, grupos, cods, pede, pts, max, n, tot, pct: Math.round(n / tot * 100), abertas: ab.length, feitas: ok.length, externo: grupos.some(g => g.f.publicos.some(x => !interno(x))),
      selos: [["🌱", "Tudo pronto", "Leia e use o produto", tem("leu") && tem("usou")], ["✍️", "Primeira avaliação", "Responda a um instrumento", ok.length > 0], ["🏅", "Lista em dia", "Faça tudo o que está aberto", ok.length > 0 && n === tot]] };
  }
  const linkProduto = p => p.pasta ? new URL("../" + encodeURI(p.pasta) + "/", G.BASE).href : G.url((p.ficha || {}).link) ? p.ficha.link : "";
  const responder = (token, uid) => new URL("responder.html?t=" + encodeURIComponent(token), G.BASE).href + "#m=" + uid;   // o que vem depois do # não vai para o servidor: a conta não fica ligada à resposta
  const cont = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  const placar = L => `<div class="gv-placar"><div class="gv-pts"><b>${L.pts}</b><span>de ${L.max} pontos</span></div><div class="gv-plac-b"><div class="gv-prog-b" role="progressbar" aria-valuemin="0" aria-valuemax="${L.tot}" aria-valuenow="${L.n}" aria-label="Tarefas concluídas"><i style="width:${L.pct}%"></i></div><p><b>${L.n} de ${L.tot}</b> tarefas concluídas${L.abertas ? ` · ${cont(L.abertas, "avaliação para responder", "avaliações para responder")}` : ""}</p></div></div>`;

  /* o: {p, perfis, minhas, uid, nome, previa} */
  function lista(m, o) {
    const { p, uid } = o, L = montar(p, o.perfis, o.minhas, o.previa ? null : uid), lk = linkProduto(p), dis = o.previa ? " disabled" : "";
    const chip = (n, ok) => `<span class="gv-chip${ok ? " ok" : ""}">${ok ? "✔ " : "+"}${n} pontos</span>`;
    const fixo = (k, t, txt, extra = "") => { const ok = !!L.ps[k]; return `<li class="${ok ? "feita" : "vez"}"><label class="gv-tchk"><input type="checkbox" data-k="${k}"${ok ? " checked" : ""}${dis}><span><b>${t}</b><small>${txt}</small></span></label><div class="gv-tacao">${chip(FIXOS[k], ok)}${extra}</div></li>`; };
    const inst = x => {
      const M = I.INSTRUMENTOS[x.i] || {}, ic = { feita: ["✔", "Feita"], aberta: ["", "Para responder"], fechada: ["🔒", "Ainda não abriu"] }[x.s];
      const det = `${M.nome && M.nome !== x.t ? esc(M.nome) + " · " : ""}Etapa ${esc(x.e)}${x.r > 1 ? ` · rodada ${x.r}` : ""} · cerca de ${esc(x.m)} minutos${x.s === "fechada" ? ". Ainda não abriu." : ""}`;
      return `<li class="${x.s === "aberta" ? "vez" : x.s}"><div class="gv-tchk"><span class="gv-tic" role="img" aria-label="${ic[1]}">${ic[0]}</span><span><b>${esc(x.t)}</b><small>${det}</small></span></div><div class="gv-tacao">${chip(pontos(x.m), x.s === "feita")}${x.s === "aberta" ? o.previa ? '<button class="gv-bt pri" disabled>Responder</button>' : `<a class="gv-bt pri" href="${responder(x.token, uid)}" aria-label="Responder: ${esc(x.t)}">Responder</a>` : ""}</div></li>`;
    };
    m.innerHTML = `<section class="gv-caixa dest"><h2>${o.nome ? `Olá, ${esc(o.nome.split(" ")[0])}! ` : ""}Suas tarefas em ${esc(p.nome)}</h2><p class="gv-peq"><b>${L.grupos.length > 1 ? "Seus perfis" : "Seu perfil"}:</b> ${L.grupos.map(g => esc(g.f.nome)).join(" e ")}</p>${placar(L)}
      <ul class="gv-medalhas" aria-label="Medalhas">${L.selos.map(([i, n, t, ok]) => `<li class="${ok ? "ok" : ""}"><span aria-hidden="true">${i}</span><b>${n}</b><small>${ok ? "Conquistada" : t}</small></li>`).join("")}</ul></section>
    <section class="gv-caixa"><h2>Prepare-se</h2><ol class="gv-tar">
      ${fixo("leu", "Ler como funciona", "Participar é voluntário, e você pode parar quando quiser.")}
      ${fixo("usou", `Usar ${esc(p.nome)}`, "Explore o produto antes de responder.", lk ? `<a class="gv-bt" href="${esc(lk)}" target="_blank" rel="noopener">▶ Abrir</a>` : "")}</ol>
      <details class="gv-como"${L.ps.leu ? "" : " open"}><summary>Como funciona</summary><ul>${L.externo ? "<li>Suas respostas não levam o seu nome. No fim da primeira avaliação, você recebe um código pessoal e usa o mesmo nas próximas.</li><li>Não existe resposta certa sobre o produto. Uma crítica sincera ajuda muito.</li>" : "<li>Esta é a validação interna: aponte tudo o que precisa mudar antes de o produto sair do grupo.</li>"}<li>Os pontos são um incentivo. Contam a tarefa feita, nunca o que você respondeu, e não valem nota.</li><li>Só você vê os seus pontos. Eles ficam guardados neste aparelho.</li></ul></details></section>
    ${L.grupos.map(g => `<section class="gv-caixa"><h2>${L.grupos.length > 1 ? "Responda como " + esc(g.f.nome.toLowerCase()) : "Responda aos instrumentos"}</h2><p class="gv-peq">${esc(g.f.descricao || "")}</p>${g.l.length ? `<ol class="gv-tar">${g.l.map(inst).join("")}</ol>${g.l.some(x => x.s !== "fechada") ? "" : '<p class="gv-nota">Nenhuma avaliação aberta agora. A equipe abre cada uma quando a etapa chega.</p>'}` : '<p class="gv-nota">Nenhuma avaliação para este perfil agora.</p>'}</section>`).join("")}
    ${L.externo ? `<section class="gv-caixa"><h2>Código pessoal</h2>${L.pede ? `${L.cods.map(c => `<p class="gv-codigo">${esc(c)}</p>`).join("")}<ol class="gv-tar">${fixo("guardou", "Guardar o código", "Anote ou tire uma foto. Com ele você continua em outro aparelho ou pede a retirada das suas respostas.", `<button type="button" class="gv-bt" data-cp="${esc(L.cods.join(" "))}">📋 Copiar</button>`)}</ol>` : "<p>Você recebe o código quando enviar a primeira avaliação. Ele aparece aqui.</p>"}
      <details class="gv-como"><summary>Já respondi em outro aparelho</summary><form class="gv-cods"><label class="gv-cp"><span>Seu código pessoal</span><input name="codigo" required placeholder="E01-7K3F" autocapitalize="characters" autocomplete="off"${dis}></label><button class="gv-bt"${dis}>Marcar o que já fiz</button></form></details></section>` : ""}`;
    if (o.previa) return;
    const refaz = k => {
      lista(m, o); const c = k && $(`[data-k="${k}"]`, m); if (c) c.focus({ preventScroll: true });
      const d = montar(p, o.perfis, o.minhas, uid), novo = d.selos.find((s, i) => s[3] && !L.selos[i][3]); if (novo) G.aviso(`${novo[0]} Medalha conquistada: ${novo[1]}`); else if (d.pts > L.pts) G.aviso(`+${d.pts - L.pts} pontos`);
    };
    m.onchange = e => { const k = e.target.dataset.k; if (k) { passo(uid, p.id, k, e.target.checked); refaz(k); } };
    m.onclick = e => { const b = e.target.closest("[data-cp]"); if (b) G.tenta(async () => { await navigator.clipboard.writeText(b.dataset.cp); G.aviso("Código copiado."); }); };
    const f = $(".gv-cods", m); if (f) f.onsubmit = e => { e.preventDefault(); G.tenta(async () => { const r = await G.api("meucodigo", { q: { p: p.id }, corpo: { codigo: f.codigo.value } }); r.feitas.forEach(x => feita(uid, { ...x, produto_id: p.id }, r.codigo)); refaz(); G.aviso(r.feitas.length ? cont(r.feitas.length, "avaliação marcada como feita.", "avaliações marcadas como feitas.") : "Código encontrado, ainda sem respostas."); }, $("button", f)); };
  }

  /* ---------- resumo na página central: um cartão por produto ---------- */
  function resumo(m, o) {
    const l = o.produtos.map(p => ({ p, L: montar(p, perfisNo(o.perfis, p.id), o.minhas, o.uid) })).filter(x => x.L.grupos.length).sort((a, b) => b.L.abertas - a.L.abertas || b.L.feitas - a.L.feitas), pts = l.reduce((s, x) => s + x.L.pts, 0), ab = l.reduce((s, x) => s + x.L.abertas, 0);
    m.innerHTML = `<section class="gv-caixa dest"><h2>Olá, ${esc(o.nome.split(" ")[0])}! Suas tarefas na validação</h2><p>${ab ? `Você tem <b>${cont(ab, "avaliação para responder", "avaliações para responder")}</b>.` : "Nenhuma avaliação aberta agora. Enquanto isso, conheça e use os produtos."}</p><div class="gv-placar"><div class="gv-pts"><b>${pts}</b><span>pontos no total</span></div></div></section>
    <div class="gv-prods">${l.map(({ p, L }) => `<article class="gv-prod" style="--c:${I.CATEGORIAS[p.categoria].cor}"><div class="t"><span class="gv-ico" aria-hidden="true">${esc(p.icone || I.CATEGORIAS[p.categoria].icone)}</span><div><h3>${esc(p.nome)}</h3><p class="gv-peq">${L.grupos.map(g => esc(g.f.nome)).join(" · ")}</p></div></div>${placar(L)}<a class="gv-bt${L.abertas ? " pri" : ""}" href="${new URL("./?p=" + encodeURIComponent(p.id), G.BASE).href}">Abrir minhas tarefas</a></article>`).join("")}</div>`;
  }
  G.tarefas = { lista, resumo, ler, feita, perfisNo };
})(window);
