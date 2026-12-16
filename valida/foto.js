/* =========================================================
   GEPTEC Valida · salva em PNG cada parte da tela (só administrador; na demonstração, qualquer pessoa).
   Tudo é feito no navegador. Os gráficos (.gv-fig) já têm o botão Exportar; aqui entram as outras partes
   (caixas, indicadores, cartões, ciclo, tabelas, evidências) e o ZIP com tudo da aba.
   data-semfoto: a parte não vira imagem (nomes e e-mails). data-fora: o trecho sai da imagem.
   ========================================================= */
(function (raiz) {
  "use strict";
  const G = raiz.GV, X = raiz.GV_EXP, { esc, $, $$ } = G;
  const PARTES = ".gv-caixa:not(.dest,.gv-centro),.gv-kpis,.gv-prod,.gv-ev,section:not(.gv-caixa,.gv-sec):has(>.gv-cartoes,>.gv-lista)", LARG = 1100;
  const dados = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = await r.blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); };
  const uma = f => { let p; return () => p || (p = f().catch(() => { p = null; return ""; })); };   // busca uma vez só; se falhar, tenta de novo na próxima
  const fonte = uma(async () => {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap")).text(), urls = new Map();
    const bl = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*{[^}]*})/g)].filter(m => /^latin(-ext)?$/.test(m[1])).map(m => m[2]); bl.forEach(b => { const u = b.match(/url\(([^)]+)\)/)[1]; if (!urls.has(u)) urls.set(u, dados(u)); });
    let r = bl.join("\n"); for (const [u, d] of urls) r = r.replaceAll(u, await d); return r;
  });
  const logo = uma(() => dados(new URL("../geptec/geptec-horizontal.png", G.BASE)));
  const folha = () => [...document.styleSheets].find(f => /\/valida\.css/.test(f.href || ""));
  /* as regras de tela valem para a largura da imagem, não para a do aparelho: no celular sai igual ao computador */
  const ler = (rs, w) => [...rs].map(r => r instanceof CSSMediaRule ? (w.matchMedia(r.conditionText).matches ? ler(r.cssRules, w) : "") : r.cssText).join("\n");
  const FIM = `html,body{margin:0!important;padding:0!important;background:none!important;overflow:hidden!important}*{animation:none!important;transition:none!important}
    #gv.gv-foto{min-height:0;padding:20px;background:#f3f5f9;font:600 16px/1.55 'Nunito','Segoe UI',system-ui,sans-serif;box-sizing:border-box}.gv-foto .p>*{margin:0!important;max-width:none!important;box-shadow:none!important}
    .gv-foto .gv-rolar{overflow:visible;max-height:none!important}.gv-foto summary{list-style:none}.gv-foto a{text-decoration:none}.gv-foto .gv-prog-b{border:1px solid #b9c5d3}.gv-foto .gv-ev img{aspect-ratio:auto;object-fit:contain}
    .gv-foto .gv-ad{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:0}.gv-foto .gv-ad figure{margin:0}.gv-foto .gv-ad img{position:static;border-radius:10px}.gv-foto .gv-ad figcaption{margin-top:6px}
    .gv-foto .al{background:#fff4cc;color:#6b3d00;border:2px solid #b45309;border-radius:10px;padding:8px 14px;margin:0 0 14px;font-weight:800;text-align:center}
    .gv-foto footer{display:flex;justify-content:space-between;align-items:center;gap:18px;margin-top:14px;font-size:13.5px;line-height:1.4;color:#55616f}.gv-foto footer b{display:block;color:#0d3b66;font-size:15px}.gv-foto footer span{display:block;overflow-wrap:anywhere}.gv-foto footer img{height:42px;flex:none}`;

  const tituloDe = p => { if (p.dataset.titulo) return p.dataset.titulo; const s = p.matches(".gv-kpis") && p.closest(".gv-sec"), h = $("h2,h3", s || p); return (p.matches(".gv-kpis") ? "Indicadores" + (h ? ": " : "") : "") + (h ? h.textContent.trim() : p.matches(".gv-kpis") ? "" : "Parte"); };
  const limpa = p => {
    const c = p.cloneNode(true);
    $$("button,form,.gv-bt,.so-tela,.gv-filtros,.gv-seg,[data-fora],[hidden]", c).forEach(x => { if (!x.matches(".gv-linha button,.gv-roda button")) x.remove(); });
    $$(".gv-acoes", c).forEach(x => x.remove()); $$("details", c).forEach(x => { x.open = true; }); $$("a", c).forEach(x => x.removeAttribute("href")); $$("[id]", c).forEach(x => x.removeAttribute("id")); return c;
  };
  const linhas = c => { const t = c.cloneNode(true); $$("[aria-hidden=true]", t).forEach(x => x.remove()); const l = $$("h2,h3,p,li,dt,dd,tr,summary,button,.gv-kpi,.gv-prog small", t), r = l.filter(x => !l.some(y => y !== x && y.contains(x))); return r.map(x => [...(x.matches("tr,.gv-kpi") ? x.children : [x])].map(y => y.innerHTML.replace(/<[^>]+>/g, " ")).join(": ")).map(h => { const d = document.createElement("textarea"); d.innerHTML = h; return d.value.replace(/\s+/g, " ").trim(); }).filter(Boolean); };

  /* parte da tela -> { blob, texto }. i = { titulo, sub, url } */
  G.foto = async (p, i) => {
    const [ft, lg] = await Promise.all([fonte(), logo()]), c = limpa(p);
    await Promise.all($$("img", c).map(async m => { m.removeAttribute("loading"); if (!/^data:/.test(m.src)) try { m.src = await dados(m.src); } catch { throw new Error("Não foi possível carregar a foto de “" + tituloDe(p) + "”. Tente de novo."); } }));
    if (p.matches(".gv-kpis")) { const h = document.createElement("h2"), b = document.createElement("div"); h.textContent = tituloDe(p); b.append(h, c); b.className = "gv-caixa"; c.style.margin = "0"; b.dataset.k = 1; return pinta(b, linhas(c).join("; "), 1040, p, i, ft, lg); }
    return pinta(c, linhas(c).slice(1).join("; "), p.matches(".gv-prod,.gv-ev") ? 520 : p.closest(".gv-duas") ? 680 : 1040, p, i, ft, lg);
  };
  async function pinta(c, texto, L, p, i, ft, lg) {
    const al = [G.DEMO ? "DEMONSTRAÇÃO · DADOS FICTÍCIOS" : "", p.dataset.interna ? "USO INTERNO · evidência não publicada" : ""].filter(Boolean).join(" · ");
    const cx = document.createElement("div"); cx.id = "gv"; cx.className = "gv-foto"; cx.innerHTML = `${al ? `<p class="al">${al}</p>` : ""}<div class="p"></div><footer><div><b>${esc(i.titulo)}</b><span>${esc(i.sub)}</span><span>${esc(i.url.replace(/^https?:\/\//, ""))}</span></div>${lg ? `<img src="${lg}" alt="">` : ""}</footer>`; $(".p", cx).append(c);
    // mede numa página à parte, com a largura da imagem e só o estilo do Valida
    const q = document.createElement("iframe"); q.setAttribute("aria-hidden", "true"); q.tabIndex = -1; q.style.cssText = `position:fixed;left:-9999px;top:0;width:${LARG}px;height:800px;border:0;visibility:hidden`; document.body.append(q);
    let css, W = L + 40, H;
    try {
      const d = q.contentDocument; d.open(); d.write("<!doctype html><html lang=pt-BR><head><style></style></head><body></body></html>"); d.close();
      css = (ft + "\n" + ler(folha().cssRules, q.contentWindow) + "\n" + FIM).replace(/]]>/g, ""); $("style", d).textContent = css;
      const v = d.importNode(cx, true); v.style.width = W + "px"; d.body.append(v); await Promise.all([...$$("img", v).map(m => m.decode().catch(() => {})), ...[600, 700, 800, 900].map(n => d.fonts.load(n + " 16px Nunito").catch(() => {}))]);
      const sobra = Math.max(0, ...$$(".gv-rolar", v).map(r => r.scrollWidth - r.clientWidth)); if (sobra) { W += Math.min(sobra + 4, 900); v.style.width = W + "px"; }   // tabela larga não é cortada
      H = Math.ceil(v.getBoundingClientRect().height) + 1;
    } finally { q.remove(); }
    cx.style.width = W + "px";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="${W}" height="${H}"><html xmlns="http://www.w3.org/1999/xhtml" lang="pt-BR"><head><style><![CDATA[${css}]]></style></head><body>${new XMLSerializer().serializeToString(cx)}</body></html></foreignObject></svg>`;
    const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    try { await im.decode(); } catch { throw new Error("Este navegador não conseguiu montar a imagem. Tente no Chrome ou no Edge."); }
    const k = Math.min(Math.max(2, 2000 / W), 10000 / H, Math.sqrt(3e7 / (W * H))), cv = document.createElement("canvas"); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = cv.getContext("2d"), des = () => { g.fillStyle = "#f3f5f9"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); }; des(); await new Promise(ok => setTimeout(ok, 60)); des();   // há navegador que só aplica fonte e fotos internas no segundo desenho
    return { blob: await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error("O navegador não conseguiu gerar a imagem.")), "image/png")), texto: (al ? al + ". " : "") + texto };
  }
  G.salvarFoto = async (p, i) => X.baixar((await G.foto(p, i)).blob, X.limpo(`${i.titulo} ${tituloDe(p)}`) + ".png");

  /* botões na aba aberta. info() = { titulo, sub, url, aba } */
  G.fotos = (m, info) => {
    const bar = document.createElement("div"); bar.className = "gv-foto-b so-tela"; bar.hidden = true; bar.innerHTML = '<span class="gv-peq"></span><button type="button" class="gv-bt sm">🖼️ Salvar todas as imagens (ZIP)</button>'; m.before(bar);
    const livre = e => !e.closest("[data-semfoto]"), partes = () => $$(PARTES, m).filter(p => livre(p) && !p.parentElement.closest(PARTES) && !$(".gv-vazio", p)), figs = () => $$("[data-fig]", m).filter(e => livre(e) && !(G.figs.get(e.dataset.fig) || { privada: 1 }).privada);
    const ver = () => {
      const l = partes(); l.forEach(p => { if (p._foto && p._foto.isConnected) return; const d = p._foto = document.createElement("div"); d.className = "gv-foto-l so-tela"; d.innerHTML = `<button type="button" class="gv-bt sm" aria-label="Salvar imagem: ${esc(tituloDe(p))}">🖼️ Salvar imagem</button>`; $("button", d).onclick = e => { e.stopPropagation(); G.tenta(() => G.salvarFoto(p, info()), e.currentTarget); }; p.matches(".gv-kpis") ? p.after(d) : p.append(d); });
      const n = l.length + figs().length; bar.hidden = n < 2; $("span", bar).textContent = G.DEMO ? "As imagens saem com a marca de demonstração." : "Só o administrador vê os botões de imagem.";
    };
    $("button", bar).onclick = e => { const b = e.currentTarget, t = b.textContent; G.tenta(async () => {
      const i = info(), vis = x => x.getClientRects().length, l = [...partes(), ...figs()].filter(vis).sort((a, c) => a.compareDocumentPosition(c) & 4 ? -1 : 1), z = [], tx = [`Imagens do GEPTEC Valida: ${i.titulo} · ${i.aba}`, i.sub, i.url, "", "Use o texto de cada imagem como texto alternativo ao publicar.", ""]; if (!l.length) throw new Error("Não há imagens nesta aba.");
      for (const [k, p] of l.entries()) { b.textContent = `Gerando ${k + 1} de ${l.length}…`; const f = p.dataset.fig && G.figs.get(p.dataset.fig), r = f ? { blob: await X.png(G.svgFig(f), 1800), texto: [f.sub, G.interp(f), f.n !== undefined ? "Amostra: " + f.n : ""].filter(Boolean).join(". ") } : await G.foto(p, i), nome = f ? f.titulo : tituloDe(p), arq = `${String(k + 1).padStart(2, "0")}-${X.limpo(nome)}.png`; z.push({ nome: arq, blob: r.blob }); tx.push(arq, `${nome}. ${r.texto}`, ""); }
      z.push({ nome: "textos-alternativos.txt", blob: new Blob(["\ufeff" + tx.join("\r\n")], { type: "text/plain" }) }); await X.baixar(await X.zip(z), X.limpo(`${i.titulo} ${i.aba} imagens`) + ".zip"); G.aviso(`${l.length} imagens salvas.`);
    }, b).finally(() => { b.textContent = t; }); };
    let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(ver, 60); }).observe(m, { childList: true, subtree: true }); ver();
  };
})(window);
