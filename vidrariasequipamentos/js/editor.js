/* =========================================================
   LABQUIM · editor do acervo (só administrador)
   Botão "✏️ Editar" na ficha do material: muda textos, categoria, propriedades, a foto principal e a
   imagem 2D. As fotos novas são reduzidas no navegador e enviadas para api/geptec-foto.php; as edições
   vão para api/labquim-conteudo.php e valem para todos. "Restaurar original" desfaz só este material.
   abrirEditorLabquim(null) cria um material novo (ganha um número de marcador fixo para o cartão de RA);
   um material criado pode ser excluído.
   ========================================================= */
(function(){
  const E = () => window.LABQUIM_EDICOES;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const FOTO_API = new URL("../../api/geptec-foto.php", document.currentScript.src).href;   // js/ → vidrariasequipamentos/ → projetos/api
  const css = `
  .ed-ov{position:fixed;inset:0;z-index:3000;background:rgba(20,33,61,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 10px}
  .ed-box{background:#fff;border:2px solid #14213D;border-radius:22px;box-shadow:0 8px 0 #14213D;width:min(860px,100%);padding:18px 20px;font-family:inherit;color:#14213D}
  .ed-box h2{margin:0 0 2px;font-size:1.35rem}.ed-box .sub{margin:0 0 12px;color:#55607a;font-size:.88rem}
  .ed-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}.ed-grid .tudo{grid-column:1/-1}
  .ed-box label{display:block;font-weight:800;font-size:.82rem}
  .ed-box input,.ed-box select,.ed-box textarea{display:block;width:100%;margin-top:4px;padding:8px 10px;border:2px solid #c9d2e3;border-radius:10px;font-family:inherit;font-weight:600;font-size:.92rem;color:#14213D;background:#fff;box-sizing:border-box}
  .ed-box textarea{min-height:74px;resize:vertical}
  .ed-box input[hidden]{display:none}
  .ed-box input:focus,.ed-box select:focus,.ed-box textarea:focus{outline:3px solid #0E9F8E55;border-color:#0E9F8E}
  .ed-box small.d{font-weight:600;color:#55607a}
  .ed-img{display:flex;gap:10px;align-items:center;margin-top:4px;flex-wrap:wrap}
  .ed-img img{width:110px;height:110px;object-fit:contain;border:2px solid #c9d2e3;border-radius:12px;background:#f6f8fb}
  .ed-img .b{display:flex;flex-direction:column;gap:6px}
  .ed-bt{display:inline-flex;align-items:center;gap:6px;border:2px solid #14213D;border-radius:11px;padding:7px 12px;background:#fff;font-family:inherit;font-weight:800;font-size:.86rem;color:#14213D;cursor:pointer}
  .ed-bt.pri{background:#0E9F8E;border-color:#0E9F8E;color:#fff}.ed-bt.per{border-color:#E5484D;color:#E5484D}
  .ed-bt[disabled]{opacity:.5;cursor:wait}
  .ed-pe{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center}.ed-pe .sp{flex:1}
  .ed-msg{font-weight:800;font-size:.86rem}.ed-msg.erro{color:#C62828}.ed-msg.ok{color:#0E7A6E}
  .ed-mud{display:inline-block;margin-left:6px;font-size:.7rem;font-weight:800;color:#fff;background:#FF8A00;border-radius:999px;padding:0 7px}
  @media(max-width:640px){.ed-grid{grid-template-columns:1fr}.ed-box{padding:14px}}`;
  function garantirCss(){ if (!document.getElementById("edCss")) { const s = document.createElement("style"); s.id = "edCss"; s.textContent = css; document.head.appendChild(s); } }

  /* reduz a foto no navegador (máx. 1000 px, JPG) antes de enviar; o servidor do site recusa envios de mais de ~1 MB,
     então baixa a qualidade (e depois o tamanho) até o arquivo ficar abaixo de ~700 KB */
  function reduzir(arquivo){
    return new Promise((ok, falha) => {
      if (!/^image\/(jpeg|png|webp|gif)$/.test(arquivo.type)) return falha(new Error("Escolha uma imagem JPG, PNG ou WebP."));
      const img = new Image(), url = URL.createObjectURL(arquivo);
      img.onload = () => {
        let lado = 1000, q = 0.86, dados = "";
        for (let t = 0; t < 8; t++) {
          const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          dados = c.toDataURL("image/jpeg", q);
          if (dados.length < 700000) break;
          if (q > 0.6) q -= 0.12; else lado = Math.round(lado * 0.8);
        }
        URL.revokeObjectURL(url); ok(dados);
      };
      img.onerror = () => { URL.revokeObjectURL(url); falha(new Error("Não foi possível ler a imagem.")); };
      img.src = url;
    });
  }
  async function enviarFoto(arquivo){
    const dados = await reduzir(arquivo);
    const r = await fetch(FOTO_API, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imagem: dados }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) !== "true") throw new Error(j.message || `Não foi possível enviar a foto (erro ${r.status}${r.status === 403 ? ": arquivo grande demais para o servidor" : r.status === 404 ? ": endereço não encontrado" : ""}).`);
    return j.foto; // "../api/geptec-foto.php?id=N"
  }

  const TXT = [["nome", "Nome", "input"], ["resumo", "Resumo (uma frase)", "input"], ["descricao", "Descrição", "textarea", "tudo"],
    ["funcao", "Função", "textarea", "tudo"], ["caracteristicas", "Características (uma por linha)", "lista"], ["cuidados", "Cuidados (um por linha)", "lista"],
    ["precisao", "Precisão", "input"], ["curiosidade", "Curiosidade", "textarea"]];
  const OPC = { aquece: ["Sim", "Não", "Não se aplica"], graduacao: ["Sim", "Não"] };
  const MODELOS = [["auto", "Automático (recomendado)"], ["original", "Modelo 3D desenhado (original)"], ["revolucao", "Gerar pela imagem: girar o contorno (vidraria redonda)"],
    ["recorte", "Gerar pela imagem: recorte com espessura (equipamento)"], ["placa", "Foto em pé numa base"]];

  window.abrirEditorLabquim = function(id){
    if (!E()) return;
    garantirCss();
    const CATS = window.LABQUIM_CATS, criando = !id, criado = !criando && !!E().criado(id);
    const m = criando ? { nome: "", categoria: Object.keys(CATS)[0], aquece: "Não se aplica", graduacao: "Não" } : window.LABQUIM_ACERVO.find(x => x.id === id);
    const o = criando || criado ? {} : E().original(id); if (!m || !o) return;
    const base = !criando && !criado;
    const val = c => Array.isArray(m[c]) ? m[c].join("\n") : (m[c] ?? "");
    const mud = c => base && JSON.stringify(m[c] ?? "") !== JSON.stringify(o[c] ?? "") ? `<span class="ed-mud">editado</span>` : "";
    const campo = ([c, rot, tipo, cls]) => `<label class="${cls || ""}">${rot}${mud(c)}${tipo === "input"
      ? `<input data-c="${c}" value="${esc(val(c))}">` : `<textarea data-c="${c}" ${tipo === "lista" ? 'data-lista="1"' : ""}>${esc(val(c))}</textarea>`}</label>`;
    const sel = (c, rot, opcoes) => { const v = m[c] ?? ""; const ops = opcoes.includes(v) || v === "" ? opcoes : [v, ...opcoes];
      return `<label>${rot}${mud(c)}<select data-c="${c}">${ops.map(x => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`; };
    const imgCampo = (c, rot, dica) => `<label class="tudo">${rot}${mud(c)} <small class="d">${dica}</small>
      <div class="ed-img"><img data-prev="${c}" src="${esc(encodeURI(m[c] || o[c] || "sem-foto.svg"))}" alt="">
        <div class="b"><span><button type="button" class="ed-bt" data-trocar="${c}">📷 Trocar imagem</button>
          ${base ? `<button type="button" class="ed-bt" data-orig="${c}">↩️ Usar a original</button>` : ""}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" data-arq="${c}" hidden><small class="d" data-info="${c}"></small></div></div></label>`;
    const ov = document.createElement("div");
    ov.className = "ed-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", criando ? "Novo material" : "Editar " + m.nome);
    ov.innerHTML = `<form class="ed-box">
      <h2>${criando ? "➕ Novo material" : "✏️ Editar material"}</h2><p class="sub">${criando ? "Preencha pelo menos o nome. O material entra no acervo, na RA, na RV e nos cartões QR para todos os alunos."
        : esc(base ? o.nome : m.nome) + " · as mudanças valem para todos os alunos. Só o administrador vê este botão."}</p>
      <div class="ed-grid">
        ${campo(TXT[0])}
        <label>Categoria${mud("categoria")}<select data-c="categoria">${Object.keys(CATS).map(k => `<option ${k === m.categoria ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
        ${imgCampo("imagem", "Foto principal", "aparece no cartão, na ficha, nos jogos e nos cartões QR")}
        ${imgCampo("img2d", "Imagem da aba Visão 2D", "desenho ou esquema")}
        ${TXT.slice(1).map(campo).join("")}
        ${sel("aquece", "Vai ao aquecimento?", OPC.aquece)}${sel("graduacao", "Tem graduação?", OPC.graduacao)}
        <label class="tudo">Modelo 3D (RA, RV e visor 3D)${mud("modelo3d")} <small class="d">o "gerar pela imagem" usa a imagem da Visão 2D (ou a foto principal): de lado, com fundo branco ou transparente. Para montar outro modelo: <a href="../3d/estudio.html" target="_blank" rel="noopener">🧊 Estúdio 3D</a></small>
          <select data-c="modelo3d">${[...MODELOS, ...(/^estudio:/.test(m.modelo3d || "") ? [[m.modelo3d, "🧊 Feito no Estúdio 3D (cena " + m.modelo3d.slice(8) + ")"]] : [])].filter(([v]) => v !== "original" || base).map(([v, t]) => `<option value="${v}" ${(m.modelo3d || "auto") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        ${base ? "" : `<label>Altura real (cm) <small class="d">tamanho real 1:1 na RA e na RV</small><input type="number" min="1" max="300" data-alt value="${esc(m.altura_cm ?? 20)}"></label>`}
      </div>
      <div class="ed-pe"><button type="submit" class="ed-bt pri">💾 Salvar</button><button type="button" class="ed-bt" data-x="cancelar">Cancelar</button>
        <span class="sp"></span>${base ? `<button type="button" class="ed-bt per" data-x="restaurar">↩️ Restaurar original deste material</button>`
          : criado ? `<button type="button" class="ed-bt per" data-x="excluir">🗑️ Excluir material</button>` : ""}</div>
      <p class="ed-msg" role="status" aria-live="polite"></p></form>`;
    document.body.appendChild(ov);
    const msg = (t, tipo = "") => { const p = ov.querySelector(".ed-msg"); p.textContent = t; p.className = "ed-msg " + tipo; };
    const img = { imagem: m.imagem ?? "", img2d: m.img2d ?? "" };
    const fechar = () => { ov.remove(); document.removeEventListener("keydown", tecla); };
    const tecla = e => { if (e.key === "Escape") fechar(); };
    document.addEventListener("keydown", tecla);
    ov.addEventListener("click", async e => {
      if (e.target === ov) return fechar();
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.trocar) ov.querySelector(`[data-arq="${t.dataset.trocar}"]`).click();
      if (t.dataset.orig) { const c = t.dataset.orig; img[c] = o[c] ?? ""; ov.querySelector(`[data-prev="${c}"]`).src = encodeURI(img[c]); ov.querySelector(`[data-info="${c}"]`).textContent = "Volta à imagem original ao salvar."; }
      if (t.dataset.x === "cancelar") fechar();
      if (t.dataset.x === "restaurar") {
        if (!confirm(`Voltar "${o.nome}" ao texto e às imagens originais?`)) return;
        const novo = E().dados(); delete novo.materiais[id];
        try { await E().salvar(novo); fechar(); avisarOk("Material restaurado ao original."); } catch (err) { msg(err.message, "erro"); }
      }
      if (t.dataset.x === "excluir") {
        if (!confirm(`Excluir "${m.nome}" do acervo? Os cartões QR impressos dele deixam de funcionar.`)) return;
        const novo = E().dados(), n = novo.novos.find(x => x.id === id);
        Object.keys(n).forEach(k => { if (k !== "id" && k !== "marcador") delete n[k]; }); n.removido = true;
        try { await E().salvar(novo); fechar(); window.fecharModal?.(); avisarOk("Material excluído."); } catch (err) { msg(err.message, "erro"); }
      }
    });
    ov.addEventListener("change", async e => {
      const inp = e.target.closest("[data-arq]"); if (!inp || !inp.files[0]) return;
      const c = inp.dataset.arq, info = ov.querySelector(`[data-info="${c}"]`);
      info.textContent = "Enviando…";
      try { img[c] = await enviarFoto(inp.files[0]); ov.querySelector(`[data-prev="${c}"]`).src = img[c]; info.textContent = "Imagem nova pronta. Clique em Salvar."; }
      catch (err) { info.textContent = err.message; }
      inp.value = "";
    });
    ov.querySelector("form").addEventListener("submit", async e => {
      e.preventDefault();
      const ed = {};
      ov.querySelectorAll("[data-c]").forEach(x => {
        const c = x.dataset.c, v = x.dataset.lista ? x.value.split("\n").map(s => s.trim()).filter(Boolean) : x.value.trim();
        if (c === "modelo3d" && v === "auto") return;   // automático = não guarda nada
        if (!base ? (Array.isArray(v) ? v.length : v !== "") : JSON.stringify(v) !== JSON.stringify(o[c] ?? (x.dataset.lista ? [] : ""))) ed[c] = v;
      });
      ["imagem", "img2d"].forEach(c => { if (img[c] && img[c] !== (o[c] ?? "")) ed[c] = img[c]; });
      if (ov.querySelector('[data-c="nome"]').value.trim() === "") return msg("O nome não pode ficar vazio.", "erro");
      const novo = E().dados();
      let alvo = id;
      if (base) { if (Object.keys(ed).length) novo.materiais[id] = ed; else delete novo.materiais[id]; }
      else {
        const alt = +ov.querySelector("[data-alt]").value; if (alt >= 1 && alt <= 300) ed.altura_cm = Math.round(alt);
        if (criando) {
          const usados = new Set([...E().ORIGINAL.map(x => x.id), ...novo.novos.map(x => x.id)]);
          const raiz = (ed.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "material").slice(0, 34);
          alvo = raiz; for (let k = 2; usados.has(alvo); k++) alvo = raiz + "-" + k;
          novo.novos.push({ id: alvo, marcador: E().proximoMarcador(), ...ed });
        } else {
          const k = novo.novos.findIndex(x => x.id === id);
          novo.novos[k] = { id, marcador: novo.novos[k].marcador, ...ed };
        }
      }
      const b = ov.querySelector("[type=submit]"); b.disabled = true; msg("Salvando…");
      try { await E().salvar(novo); fechar(); avisarOk(criando ? "Material criado. Ele já aparece no acervo, na RA e nos cartões QR." : "Material salvo. Todos já veem a versão nova.");
        if (criando) window.abrirMaterial?.(alvo); }
      catch (err) { msg(err.message, "erro"); b.disabled = false; }
    });
    ov.querySelector('[data-c="nome"]').focus();
  };
  function avisarOk(t){ if (typeof window.toast === "function") window.toast("✅ " + t); else alert(t); }

  /* mostra os botões "Editar" só para o administrador */
  function liberar(u){ if (u && u.admin) { document.body.classList.add("lq-admin"); } }
  if (window.GEPTEC_AUTH) window.GEPTEC_AUTH.pronto(liberar);
  document.addEventListener("geptec:login", e => liberar(e.detail));
})();
