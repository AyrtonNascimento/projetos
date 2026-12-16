/* =========================================================
   GEPTEC Valida · peças comuns das telas: servidor, entrada, janelas, figuras com exportação
   ========================================================= */
(function (raiz) {
  "use strict";
  const BASE = new URL("./", document.currentScript.src), API = new URL("../api/", BASE);
  const DEMO = new URLSearchParams(location.search).get("demo") === "1";
  const I = raiz.GV_INST, S = raiz.GV_SVG, X = raiz.GV_EXP;
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const data = d => d ? String(d).slice(0, 10).split("-").reverse().join("/") : "–";
  const url = u => /^https?:\/\//i.test(u || "") ? u : "";
  const G = { BASE, DEMO, esc, $, $$, data, url, figs: new Map(), nivel: (() => { try { return localStorage.getItem("gv_nivel") || "s"; } catch { return "s"; } })() };

  /* ---------- servidor ---------- */
  G.api = async (a, o = {}) => {
    if (DEMO) return raiz.GV_DEMO.api(a, o);
    const u = new URL("valida.php", API); u.searchParams.set("a", a); Object.entries(o.q || {}).forEach(([k, v]) => v !== undefined && u.searchParams.set(k, v));
    let r, j; try { r = await fetch(u, { method: o.corpo ? "POST" : "GET", credentials: "same-origin", cache: "no-store", ...(o.corpo ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(o.corpo) } : {}) }); j = await r.json(); } catch { throw Object.assign(new Error("Sem conexão com o servidor. Confira a internet e tente de novo."), { rede: true }); }
    if (String(j.success) !== "true") throw Object.assign(new Error(j.message || "Não foi possível concluir."), { status: r.status }); return j;
  };
  G.arquivo = id => DEMO ? "" : new URL("valida.php?a=arquivo&id=" + id, API).href;

  /* ---------- avisos e janelas ---------- */
  G.aviso = (t, erro) => { let b = $("#gvAviso"); if (!b) { b = document.createElement("div"); b.id = "gvAviso"; b.setAttribute("role", "status"); document.body.appendChild(b); } const d = $("dialog[open]:last-of-type"); (d || document.body).appendChild(b); b.className = erro ? "erro" : ""; b.textContent = (erro ? "⚠️ " : "✔ ") + t; b.hidden = false; clearTimeout(G._t); G._t = setTimeout(() => { b.hidden = true; }, erro ? 8000 : 3500); };
  G.tenta = async (f, bt) => { if (bt) bt.disabled = true; try { return await f(); } catch (e) { G.aviso(e.message || "Não foi possível concluir.", true); } finally { if (bt) bt.disabled = false; } };
  G.janela = (titulo, html, o = {}) => {
    const d = document.createElement("dialog"); d.className = "gv-dlg" + (o.larga ? " larga" : ""); d.innerHTML = `<div class="gv-dlg-t"><h2>${esc(titulo)}</h2><button type="button" class="gv-x" aria-label="Fechar">✕</button></div><div class="gv-dlg-c">${html}</div>`;
    d.setAttribute("aria-label", titulo); document.body.appendChild(d); const volta = document.activeElement; $(".gv-x", d).onclick = () => d.close(); d.addEventListener("close", () => { const a = $("#gvAviso", d); if (a) document.body.appendChild(a); d.remove(); if (volta && volta.isConnected) volta.focus(); o.fechou && o.fechou(); }); d.showModal(); return d;
  };
  G.confirma = (titulo, texto, bt = "Confirmar", campo) => new Promise(ok => { let r = null; const d = G.janela(titulo, `<p>${texto}</p>${campo ? `<label class="gv-cp"><span>${esc(campo)}</span><textarea rows="3" required></textarea></label>` : ""}<div class="gv-acoes"><button class="gv-bt pri" type="button">${esc(bt)}</button><button class="gv-bt" type="button" data-n>Cancelar</button></div>`, { fechou: () => ok(r) }); $(".pri", d).onclick = () => { const t = $("textarea", d); if (t && !t.value.trim()) { t.focus(); return G.aviso("Preencha o campo para continuar.", true); } r = t ? t.value.trim() : true; d.close(); }; $("[data-n]", d).onclick = () => d.close(); });
  /* nomes dos perfis de quem entrou */
  G.perfisDe = e => [...new Set([...(e.papel === "admin" || !(e.perfis || []).length ? [(I.PAPEIS[e.papel] || [e.papel])[0]] : []), ...(e.perfis || []).map(p => p.nome)])].join(" · ");
  G.dados = f => { const o = {}; new FormData(f).forEach((v, k) => { if (k.endsWith("[]")) (o[k.slice(0, -2)] = o[k.slice(0, -2)] || []).push(v); else o[k] = v; }); return o; };
  G.campo = (n, rot, v = "", o = {}) => `<label class="gv-cp${o.l ? " l" : ""}"><span>${esc(rot)}${o.obr ? " *" : ""}</span>${o.ops ? `<select name="${n}"${o.obr ? " required" : ""}>${o.ops.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>` : o.area ? `<textarea name="${n}" rows="${o.area}"${o.obr ? " required" : ""} placeholder="${esc(o.ex || "")}">${esc(v)}</textarea>` : `<input name="${n}" type="${o.tipo || "text"}" value="${esc(v)}"${o.obr ? " required" : ""} placeholder="${esc(o.ex || "")}"${o.ex2 || ""}>`}${o.dica ? `<small>${esc(o.dica)}</small>` : ""}</label>`;

  /* ---------- entrar ---------- */
  G.entrar = aoEntrar => { const d = G.janela("Entrar na validação", `<p>Use a mesma conta dos jogos do GEPTEC. Estudantes não precisam de conta: entram pelo link ou QR Code da avaliação.</p><form class="gv-form">${G.campo("email", "E-mail", "", { tipo: "email", obr: 1, l: 1, ex2: ' autocomplete="email"' })}${G.campo("senha", "Senha", "", { tipo: "password", obr: 1, l: 1, ex2: ' autocomplete="current-password"' })}<div class="gv-acoes l"><button class="gv-bt pri">Entrar</button></div></form><p class="gv-peq">Ainda não tem conta? Crie em qualquer jogo do GEPTEC e peça ao administrador o perfil de avaliador(a) ou pesquisador(a). Instituição parceira: <a href="${new URL("../vidrariasequipamentos/?cadastro=instituicao", BASE).href}">crie a conta da instituição</a>.</p>`);
    $("form", d).onsubmit = async e => { e.preventDefault(); const b = $("button.pri", d); b.disabled = true; try { const r = await fetch(new URL("login.php", API), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(G.dados(e.target)) }), j = await r.json(); if (String(j.success) !== "true") throw new Error(j.message); d.close(); aoEntrar(); } catch (x) { G.aviso(x instanceof SyntaxError || x instanceof TypeError ? "Sem conexão com o servidor." : x.message, true); b.disabled = false; } }; };
  G.sair = async () => { await fetch(new URL("logout.php", API), { method: "POST", credentials: "same-origin" }).catch(() => {}); location.reload(); };

  /* ---------- selos ---------- */
  const CL = ["", "#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"];
  G.linhas = l => `<div class="gv-selos" aria-label="Linhas de Pesquisa">${(l || []).map(n => `<span class="gv-selo"><i style="--c:${CL[n]}"></i>Linha ${n} · ${esc(I.LINHAS[n])}</span>`).join("") || '<span class="gv-selo">Linha de Pesquisa a definir</span>'}</div>`;
  G.progresso = p => { const e = p.etapas || {}, ok = I.ETAPAS.filter(x => e["e" + x.id] && e["e" + x.id].s === "concluida").length, at = I.ETAPAS.find(x => !(e["e" + x.id] && e["e" + x.id].s === "concluida")), s = at && e["e" + at.id] ? e["e" + at.id].s : "pendente";
    return { ok, pct: Math.round(ok / I.ETAPAS.length * 100), atual: at || null, status: !at ? "concluida" : s === "revisao" ? "revisao" : ok || s === "andamento" ? "validacao" : "desenvolvimento" }; };
  G.STATUS = { desenvolvimento: ["✏️", "Em desenvolvimento"], validacao: ["🔬", "Em validação"], revisao: ["🕓", "Aguardando revisão"], concluida: ["🏆", "Validação concluída"] };
  G.barra = p => { const g = G.progresso(p); return `<div class="gv-prog"><div class="gv-prog-b" role="progressbar" aria-valuenow="${g.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Etapas do protocolo concluídas"><i style="width:${g.pct}%"></i></div><small><b>${g.ok} de 7 etapas</b> do protocolo concluídas (${g.pct}%). Não é índice de validade.</small></div>`; };

  /* ---------- figuras ----------
     f = { id, titulo, sub, fonte, n, como:{s,p,c}, desenho(W)→svg, tabela:{cab,linhas}, dims, privada } */
  const W_EXP = 900;
  G.svgFig = (f, W = W_EXP, o = {}) => {   // figura completa para exportar: título, legenda, gráfico, amostra e fonte
    const g = f.desenho(W - 40), [, h] = X.dims(g); let y = 18, s = ""; const add = (t, op, dy = 4) => { const l = S.linhas(20, y, t, W - 40, op); s += l.s; y += l.h + dy; };
    if (o.titulo !== false) { add(f.titulo, { tam: 19, peso: 700, cor: S.C.navy }); if (f.sub) add(f.sub, { tam: 14, cor: S.C.suave }, 8); }
    s += g.replace("<svg ", `<svg x="20" y="${y + 4}" `); y += h + 14; add([f.n !== undefined ? "Amostra: " + f.n : "", "Fonte: " + (f.fonte || "GEPTEC Valida")].filter(Boolean).join(". ") + ".", { tam: 12.5, cor: S.C.suave }, 6);
    if (DEMO) { s += S.T(W - 20, 16, "DEMONSTRAÇÃO · DADOS FICTÍCIOS", { tam: 12, peso: 700, anc: "end", cor: "#b45309" }); }
    return S.svg(W, y + 8, s, f.titulo);
  };
  const interp = f => f.como ? f.como[G.nivel] || f.como.s || f.como.p || f.como.c || "" : "";
  G.figura = f => { G.figs.set(f.id, f); return `<figure class="gv-fig" id="fig-${f.id}" data-fig="${f.id}"><div class="gv-fig-t"><div><h3>${esc(f.titulo)}</h3>${f.sub ? `<p>${esc(f.sub)}</p>` : ""}</div><button type="button" class="gv-bt sm" data-exp="${f.id}" aria-label="Exportar: ${esc(f.titulo)}">⬇️ Exportar</button></div><div class="gv-graf"></div><figcaption><p class="gv-int">${esc(interp(f))}</p><p class="gv-peq">${f.n !== undefined ? `Amostra: ${esc(f.n)}. ` : ""}Fonte: ${esc(f.fonte || "GEPTEC Valida")}.</p></figcaption>${f.tabela ? `<details class="gv-tab"><summary>Ver os números em tabela</summary><div class="gv-rolar">${G.tabela(f.tabela)}</div></details>` : ""}</figure>`; };
  const cel = v => typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 3 }) : v === null || v === undefined || v === "" ? "–" : esc(v);
  G.tabela = t => `<table><thead><tr>${t.cab.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.linhas.map(l => `<tr>${l.map((v, i) => i ? `<td${typeof v === "number" ? ' class="n"' : ""}>${cel(v)}</td>` : `<th scope="row">${cel(v)}</th>`).join("")}</tr>`).join("")}</tbody></table>`;
  const desenhar = el => { const f = G.figs.get(el.dataset.fig), a = $(".gv-graf", el); if (!f || !a || !a.clientWidth) return; const w = Math.min(a.clientWidth, 860); if (a._w === w) return; a._w = w; a.innerHTML = f.desenho(w); $$("[data-t]", a).forEach(e => { e.setAttribute("tabindex", "-1"); }); };
  const ro = new ResizeObserver(l => l.forEach(x => desenhar(x.target)));
  G.ativar = r => { $$("[data-fig]", r).forEach(e => { ro.observe(e); desenhar(e); }); };
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-exp]"); if (b) G.exportarFig(G.figs.get(b.dataset.exp)); });
  /* dica ao passar o mouse ou tocar */
  const dc = document.createElement("div"); dc.id = "gvDica"; dc.hidden = true; document.addEventListener("DOMContentLoaded", () => document.body.appendChild(dc)); if (document.body) document.body.appendChild(dc);
  const mostra = e => { const t = e.target.closest && e.target.closest("[data-t]"); if (!t) { dc.hidden = true; return; } dc.textContent = t.dataset.t; dc.hidden = false; const x = Math.min(e.clientX + 14, innerWidth - dc.offsetWidth - 8), y = e.clientY + 18; dc.style.left = Math.max(6, x) + "px"; dc.style.top = (y + dc.offsetHeight > innerHeight ? e.clientY - dc.offsetHeight - 12 : y) + "px"; };
  document.addEventListener("pointermove", mostra); document.addEventListener("pointerdown", mostra);

  G.exportarFig = f => {
    const nome = X.limpo(f.titulo), d = G.janela("Exportar: " + f.titulo, `<p>A imagem sai com título, amostra e fonte. ${f.privada ? "<b>Uso interno:</b> mostra respostas por participante (só códigos). Não publique." : "Confira a interpretação antes de publicar."}</p><div class="gv-grade-bt">
      ${[["png", "🖼️ PNG"], ["dpi", "🖨️ PNG 300 DPI (artigo)"], ["jpg", "📷 JPG"], ["svg", "✏️ SVG (editável)"], ["pdf", "📄 PDF"], ["copiar", "📋 Copiar imagem"], ["imprimir", "🖨️ Imprimir"], ...(f.tabela ? [["csv", "📊 CSV"], ["xlsx", "📗 Excel"]] : [])].map(([k, t]) => `<button type="button" class="gv-bt" data-k="${k}">${t}</button>`).join("")}</div>`);
    d.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (!b) return; G.tenta(async () => { const s = G.svgFig(f), k = b.dataset.k; if (k === "png") await X.baixar(await X.png(s, 1800), nome + ".png"); if (k === "dpi") await X.baixar(await X.png300(s), nome + "-300dpi.png"); if (k === "jpg") await X.baixar(await X.jpg(s, 1800), nome + ".jpg"); if (k === "svg") await X.baixar(X.svgBlob(s), nome + ".svg"); if (k === "pdf") await X.baixar(await X.pdf([s]), nome + ".pdf"); if (k === "copiar") { await X.copiar(s); G.aviso("Imagem copiada."); } if (k === "imprimir") X.imprimir(s, f.titulo); if (k === "csv") await X.baixar(X.csv(f.tabela.cab, f.tabela.linhas), nome + ".csv"); if (k === "xlsx") await X.baixar(await X.xlsx([{ nome: f.titulo, ...f.tabela }]), nome + ".xlsx"); }, b); });
  };
  /* painel inteiro numa imagem só (para o Instagram, o relatório ou a apresentação) */
  G.painelSvg = (figs, titulo) => { const W = 1400, c = 2, w = 680; let y = 70, s = S.T(20, 44, titulo, { tam: 26, peso: 700, cor: S.C.navy }), h = [y, y]; figs.forEach(f => { const v = G.svgFig(f, w), [, a] = X.dims(v), k = h[0] <= h[1] ? 0 : 1; s += v.replace("<svg ", `<svg x="${k * (w + 20) + 10}" y="${h[k]}" `); h[k] += a + 16; }); y = Math.max(...h.slice(0, c)); return S.svg(W, y + 12, s, titulo); };
  G.setNivel = n => { G.nivel = n; try { localStorage.setItem("gv_nivel", n); } catch {} $$("[data-fig]").forEach(e => { const f = G.figs.get(e.dataset.fig); if (f) $(".gv-int", e).textContent = interp(f); }); };
  G.interp = interp;
  G.vazioHtml = t => `<div class="gv-vazio">${t}</div>`;
  raiz.GV = G;
})(window);
