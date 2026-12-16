/* =========================================================
   GEPTEC · painel de edição de um projeto (só administrador) — base comum de <projeto>/editar.html
   EditorProjeto.iniciar({
     projeto: "labquim", nome: "LABQUIM", pagina: "index.html", painel: "labquim",
     textos?: [{k, rot, html}], botoes?: [{k, rot, txt}]   (partes que a página desenha com JavaScript),
     abas: [ { id, rotulo, ajuda, desenhar(el, ctx), validar?(ctx) → "erro" | "" } ]   (abas próprias do jogo)
   })
   As abas "Textos" e "Botões" são montadas sozinhas, lendo os data-tx / data-bt da página do jogo.
   ctx = { dados (cópia de trabalho: textos, botoes, listas), sujo(), esc, toast, redesenhar() }.
   "Salvar alterações" envia tudo para api/projeto-conteudo.php?p=<projeto>.
   ========================================================= */
(function(){
  const BASE = new URL("./", document.currentScript.src);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, el = document) => el.querySelector(s);

  const ESTILO = `
  :root{--ep-navy:#14213D;--ep-teal:#0E9F8E;--ep-line:#d5dceb;--ep-mut:#55607a;--ep-red:#C62828;--ep-bg:#f4f6fb}
  body.ep{margin:0;background:var(--ep-bg);font-family:"Nunito",system-ui,sans-serif;color:var(--ep-navy)}
  .ep-trava{max-width:460px;margin:70px auto;background:#fff;border-radius:20px;padding:26px;text-align:center;box-shadow:0 6px 24px rgba(20,33,61,.1);font-weight:700}
  .ep-barra{position:sticky;top:0;z-index:40;background:var(--ep-navy);color:#fff;box-shadow:0 2px 12px rgba(0,0,0,.15)}
  .ep-barra .in{max-width:1100px;margin:0 auto;display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;padding:10px 16px}
  .ep-barra b{font-size:1.08rem}.ep-barra .sp{flex:1}
  .ep-est{font-weight:800;font-size:.85rem;opacity:.9}.ep-est.sujo{color:#ffd166;opacity:1}
  .ep-bt{display:inline-flex;align-items:center;gap:6px;border:2px solid var(--ep-navy);border-radius:11px;padding:7px 12px;background:#fff;font:inherit;font-weight:800;font-size:.88rem;color:var(--ep-navy);cursor:pointer;text-decoration:none;line-height:1.2}
  .ep-barra .ep-bt{background:transparent;color:#fff;border-color:rgba(255,255,255,.6)}
  .ep-barra .ep-bt.pri,.ep-bt.pri{background:#16a34a;border-color:#16a34a;color:#fff}
  .ep-bt.per{border-color:#f1c4c4;color:var(--ep-red)}.ep-bt.per:hover{border-color:var(--ep-red)}
  .ep-bt.mini{padding:4px 9px;font-size:.8rem;border-radius:9px}
  .ep-bt[disabled]{opacity:.5;cursor:wait}
  .ep-main{max-width:1100px;margin:0 auto;padding:0 16px 60px}
  .ep-abas{display:flex;gap:6px;margin:18px 0 12px;flex-wrap:wrap}
  .ep-aba{border:2px solid var(--ep-line);background:#fff;border-radius:12px;padding:9px 14px;font:inherit;font-weight:900;color:var(--ep-navy);cursor:pointer}
  .ep-aba[aria-selected="true"]{background:var(--ep-navy);color:#fff;border-color:var(--ep-navy)}
  .ep-ajuda{color:var(--ep-mut);font-weight:700;margin:0 0 12px}
  .ep-card{background:#fff;border-radius:16px;box-shadow:0 2px 10px rgba(20,33,61,.07);padding:14px 16px;margin-bottom:10px}
  .ep-cp label,.ep-cp .rot{display:block;font-weight:800;font-size:.8rem;color:var(--ep-mut);margin-bottom:3px}
  .ep-cp input,.ep-cp select,.ep-cp textarea,.ep-ferr input,.ep-ferr select{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:2px solid var(--ep-line);font:inherit;font-size:.92rem;font-weight:700;color:var(--ep-navy);background:#fff}
  .ep-cp textarea{min-height:70px;font-weight:600;resize:vertical}
  .ep-cp input:focus,.ep-cp select:focus,.ep-cp textarea:focus{outline:3px solid #0E9F8E44;border-color:var(--ep-teal)}
  .ep-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}.ep-grid .f{grid-column:1/-1}
  .ep-ferr{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.ep-ferr input{flex:1 1 220px;width:auto}.ep-ferr select{width:auto}
  .ep-mud{display:inline-block;margin-left:6px;font-size:.7rem;font-weight:800;color:#fff;background:#FF8A00;border-radius:999px;padding:0 7px;vertical-align:middle}
  .ep-novo{background:#7c3aed}
  .ep-linha{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;padding:9px 0;border-top:1px solid var(--ep-line)}
  .ep-linha:first-child{border-top:0}
  .ep-nome{flex:1 1 220px;min-width:0;font-weight:800}.ep-nome small{display:block;color:var(--ep-mut);font-weight:600}
  .ep-amostra{display:inline-block;border:2px solid var(--ep-navy);border-radius:10px;padding:4px 10px;font-weight:800;font-size:.84rem;background:#fff;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ep-amostra.off{opacity:.45;filter:grayscale(1);border-style:dashed}.ep-amostra.oculto{opacity:.35;text-decoration:line-through;border-style:dotted}
  .ep-seg{display:inline-flex;border:2px solid var(--ep-line);border-radius:10px;overflow:hidden}
  .ep-seg label{display:inline-flex;align-items:center;padding:6px 10px;font-weight:800;font-size:.82rem;cursor:pointer;color:var(--ep-mut)}
  .ep-seg label+label{border-left:2px solid var(--ep-line)}
  .ep-seg input{position:absolute;opacity:0;width:1px;height:1px}
  .ep-seg label:has(input:checked).on{background:#16a34a;color:#fff}.ep-seg label:has(input:checked).off{background:#9aa4b2;color:#fff}.ep-seg label:has(input:checked).oculto{background:var(--ep-red);color:#fff}
  .ep-seg label:has(input:focus-visible){outline:3px solid var(--ep-navy);outline-offset:-3px}
  .ep-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#191919;color:#fff;padding:10px 16px;border-radius:12px;font-weight:800;z-index:4000;max-width:90vw}
  .ep-vazio{color:var(--ep-mut);font-weight:700;text-align:center;padding:20px}
  @media(max-width:640px){.ep-grid{grid-template-columns:1fr}.ep-barra b{width:100%}.ep-aba{padding:7px 10px;font-size:.88rem}}`;

  function toast(t){ const d = document.createElement("div"); d.className = "ep-toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); }
  if (typeof window.toast !== "function") window.toast = toast;

  // HTML do elemento → texto com **negrito** e _itálico_ (o mesmo formato que o projeto-conteudo.js lê)
  function htmlParaMarca(html){
    const t = String(html).replace(/<br\s*\/?>/gi, "\n").replace(/<\/?(b|strong)>/gi, "**").replace(/<\/?em>/gi, "_")
      .replace(/<i\b[^>]*class="[^"]*fa-[^"]*"[^>]*><\/i>\s*/gi, "").replace(/<\/?i>/gi, "_").replace(/<[^>]+>/g, "");
    const ta = document.createElement("textarea"); ta.innerHTML = t;
    return ta.value.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim();
  }

  window.EditorProjeto = { iniciar, htmlParaMarca, esc, toast };

  function iniciar(cfg){
    document.body.classList.add("ep");
    const s = document.createElement("style"); s.textContent = ESTILO; document.head.appendChild(s);
    const API = new URL("api/projeto-conteudo.php?p=" + cfg.projeto, BASE).href;
    const trava = document.createElement("div"); trava.className = "ep-trava"; trava.textContent = "Verificando o acesso…";
    document.body.prepend(trava);
    const quem = window.GEPTEC_AUTH;
    if (!quem) { trava.textContent = "Não foi possível verificar o acesso."; return; }
    quem.pronto(async u => {
      if (!u || !u.admin) { trava.innerHTML = `🔒 Esta página é só do administrador.<br><br><a class="ep-bt" href="${esc(cfg.pagina)}">Voltar ao ${esc(cfg.nome)}</a>`; return; }
      trava.textContent = "Carregando…";
      try { await montar(cfg, API, trava); }
      catch (e) { trava.textContent = "Não foi possível carregar o editor: " + e.message; }
    });
  }

  async function montar(cfg, API, trava){
    // o que está salvo + o que a página do jogo marca como editável
    const [rS, rP] = await Promise.all([fetch(API, { cache: "no-store", credentials: "same-origin" }), fetch(cfg.pagina, { cache: "no-store" })]);
    const jS = await rS.json().catch(() => ({}));
    if (!rS.ok || String(jS.success) !== "true") throw new Error(jS.message || "o servidor não respondeu");
    const salvo = Array.isArray(jS.dados) ? {} : (jS.dados || {});
    const doc = new DOMParser().parseFromString(await rP.text(), "text/html");
    // + os que a página desenha com JavaScript (cfg.textos: [{k, rot, html}] · cfg.botoes: [{k, rot, txt}])
    const TEXTOS = [...(cfg.textos || []).map(t => ({ k: t.k, rot: t.rot, orig: htmlParaMarca(t.html) })),
      ...[...doc.querySelectorAll("[data-tx]")].map(el => ({ k: el.dataset.tx, rot: el.dataset.rot || el.dataset.tx, orig: htmlParaMarca(el.innerHTML) }))];
    const BOTOES = [...[...doc.querySelectorAll("[data-bt]")].map(el => ({ k: el.dataset.bt, rot: el.dataset.rot || el.dataset.bt, txt: el.textContent.replace(/\s+/g, " ").trim() })),
      ...(cfg.botoes || [])];

    let dados = JSON.parse(JSON.stringify(salvo)), sujo = false;
    const ctx = {
      get dados(){ return dados; }, esc, toast,
      sujo(){ sujo = true; estado(); },
      redesenhar(){ desenhar(); }
    };
    const abaTextos = { id: "textos", rotulo: "Textos", ajuda: "Textos da página. Use **negrito** e _itálico_. Campo igual ao original não é salvo; ↩️ volta ao original.", desenhar: desenharTextos };
    const abaBotoes = { id: "botoes", rotulo: "Botões", ajuda: "Ativo: funciona normalmente. Desativado: aparece apagado e não clica. Oculto: some da página.", desenhar: desenharBotoes };
    const abaContato = { id: "contato", rotulo: "📇 Contato", ajuda: `Dados da página de contato <b>própria deste projeto</b> (<a href="contato.html" target="_blank" rel="noopener">contato.html ↗</a>). Campo vazio não aparece na página. A página do GEPTEC continua com o contato do grupo. Os acessos deste projeto ficam em <a href="acessos.html" target="_blank" rel="noopener">acessos.html ↗</a>.`, desenhar: desenharContato, validar: validarContato };
    const ABAS = [...(cfg.abas || []), ...(TEXTOS.length ? [abaTextos] : []), ...(BOTOES.length ? [abaBotoes] : []), abaContato];
    let atual = (location.hash.slice(1) && ABAS.find(a => a.id === location.hash.slice(1))) ? location.hash.slice(1) : ABAS[0].id;

    trava.remove();
    const app = document.createElement("div");
    app.innerHTML = `<header class="ep-barra"><div class="in">
        <b>✏️ Editar ${esc(cfg.nome)}</b><span class="ep-est" id="epEst" aria-live="polite">Tudo salvo</span><span class="sp"></span>
        <a class="ep-bt" href="${esc(cfg.pagina)}" target="_blank" rel="noopener">Ver página ↗</a>
        <a class="ep-bt" href="${new URL("admin/projetos.html?p=" + (cfg.painel || cfg.projeto), BASE).href}">📊 Painel</a>
        <a class="ep-bt" href="${new URL("admin/gdd.html?p=" + (cfg.painel || cfg.projeto), BASE).href}">📘 GDD</a>
        <a class="ep-bt" href="${new URL("3d/estudio.html?p=" + (cfg.painel || cfg.projeto), BASE).href}">🧊 Estúdio 3D</a>
        <button class="ep-bt pri" id="epSalvar" type="button">💾 Salvar alterações</button></div></header>
      <main class="ep-main"><nav class="ep-abas" role="tablist" aria-label="Partes do editor">${ABAS.map(a => `<button class="ep-aba" role="tab" data-aba="${a.id}">${esc(a.rotulo)}</button>`).join("")}</nav>
        <p class="ep-ajuda" id="epAjuda"></p><section id="epCorpo" role="tabpanel"></section></main>`;
    document.body.appendChild(app);

    function estado(){ const e = $("#epEst"); e.textContent = sujo ? "Alterações não salvas" : "Tudo salvo"; e.classList.toggle("sujo", sujo); }
    function desenhar(){
      const a = ABAS.find(x => x.id === atual);
      app.querySelectorAll(".ep-aba").forEach(b => b.setAttribute("aria-selected", String(b.dataset.aba === atual)));
      $("#epAjuda").innerHTML = a.ajuda || "";
      const corpo = $("#epCorpo"); corpo.innerHTML = ""; a.desenhar(corpo, ctx);
    }
    app.querySelector(".ep-abas").addEventListener("click", e => { const b = e.target.closest("[data-aba]"); if (!b) return; atual = b.dataset.aba; history.replaceState(null, "", "#" + atual); desenhar(); });
    window.addEventListener("beforeunload", e => { if (sujo) { e.preventDefault(); e.returnValue = ""; } });

    $("#epSalvar").addEventListener("click", async () => {
      for (const a of ABAS) { const erro = a.validar && a.validar(ctx); if (erro) { atual = a.id; desenhar(); return toast("⚠️ " + erro); } }
      const b = $("#epSalvar"); b.disabled = true; b.textContent = "Salvando…";
      try {
        const r = await fetch(API, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dados }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) !== "true") throw new Error(j.message || "Não foi possível salvar.");
        dados = Array.isArray(j.dados) ? {} : (j.dados || {});
        try { localStorage.setItem("proj_conteudo_" + cfg.projeto, JSON.stringify(dados)); } catch (e) {}
        sujo = false; estado(); desenhar(); toast("✅ Salvo. Os alunos já veem a versão nova.");
      } catch (e) { toast("⚠️ " + e.message); }
      b.disabled = false; b.textContent = "💾 Salvar alterações";
    });

    function desenharTextos(el){
      const tx = dados.textos || {};
      el.innerHTML = `<div class="ep-card">${TEXTOS.map(t => {
        const v = tx[t.k] ?? t.orig, longo = t.orig.length > 70 || t.orig.includes("\n");
        return `<div class="ep-cp" style="margin-bottom:12px"><label for="tx-${esc(t.k)}">${esc(t.rot)}${tx[t.k] != null ? `<span class="ep-mud">editado</span>` : ""}
          ${tx[t.k] != null ? `<button type="button" class="ep-bt mini" data-orig="${esc(t.k)}" style="margin-left:6px">↩️ original</button>` : ""}</label>
          ${longo ? `<textarea id="tx-${esc(t.k)}" data-k="${esc(t.k)}">${esc(v)}</textarea>` : `<input id="tx-${esc(t.k)}" data-k="${esc(t.k)}" value="${esc(v)}">`}</div>`;
      }).join("")}</div>`;
      el.oninput = e => {
        const x = e.target.closest("[data-k]"); if (!x) return;
        const t = TEXTOS.find(t => t.k === x.dataset.k), v = x.value.trim();
        dados.textos = dados.textos || {};
        if (v === t.orig || v === "") delete dados.textos[t.k]; else dados.textos[t.k] = v;
        ctx.sujo();
      };
      el.onclick = e => { const b = e.target.closest("[data-orig]"); if (!b) return; delete (dados.textos || {})[b.dataset.orig]; ctx.sujo(); desenhar(); };
    }

    function desenharBotoes(el){
      const bt = dados.botoes || {};
      el.innerHTML = `<div class="ep-card">${BOTOES.map(b => { const v = bt[b.k] || "on";
        return `<div class="ep-linha"><span class="ep-nome">${esc(b.rot)}</span><span class="ep-amostra ${v}" data-am="${esc(b.k)}">${esc(b.txt || b.rot)}</span>
          <span class="ep-seg" role="radiogroup" aria-label="${esc(b.rot)}">${[["on", "Ativo"], ["off", "Desativado"], ["oculto", "Oculto"]].map(([o, r]) =>
            `<label class="${o}"><input type="radio" name="bt-${esc(b.k)}" value="${o}" ${v === o ? "checked" : ""}>${r}</label>`).join("")}</span></div>`; }).join("")}</div>`;
      el.onchange = e => {
        const x = e.target; if (x.type !== "radio") return;
        const k = x.name.slice(3); dados.botoes = dados.botoes || {};
        if (x.value === "on") delete dados.botoes[k]; else dados.botoes[k] = x.value;
        const am = el.querySelector(`[data-am="${CSS.escape(k)}"]`); if (am) am.className = "ep-amostra " + x.value;
        ctx.sujo();
      };
    }
    const CAMPOS_CT = [["apresentacao", "Texto de apresentação (topo da página)", "Dúvidas sobre o jogo, uso em sala de aula, sugestões ou erros: escreva para a gente.", true],
      ["responsavel", "Responsável pelo projeto", "Nome do(a) professor(a) ou equipe"], ["email", "E-mail", "nome@exemplo.com"],
      ["whatsapp", "WhatsApp (com DDD)", "(82) 99999-9999"], ["telefone", "Telefone", "(82) 3333-3333"], ["instagram", "Instagram", "@perfil"],
      ["youtube", "YouTube (link)", "https://youtube.com/@canal"], ["site", "Site (link)", "https://..."], ["endereco", "Endereço", "Rua, número, cidade"],
      ["mapa", "Link do mapa", "https://maps.google.com/..."], ["horario", "Horário de atendimento", "Seg. a sex., 8h às 17h"]];
    function desenharContato(el){
      const c = dados.contato || {};
      el.innerHTML = `<div class="ep-card"><div class="ep-grid">${CAMPOS_CT.map(([k, rot, ph, longo]) => `<div class="ep-cp${longo ? " f" : ""}"><label for="ct-${k}">${esc(rot)}</label>${longo
        ? `<textarea id="ct-${k}" data-ct="${k}" placeholder="${esc(ph)}">${esc(c[k] || "")}</textarea>`
        : `<input id="ct-${k}" data-ct="${k}" placeholder="${esc(ph)}" value="${esc(c[k] || "")}">`}</div>`).join("")}</div></div>`;
      el.oninput = e => { const x = e.target.closest("[data-ct]"); if (!x) return; dados.contato = dados.contato || {};
        const v = x.value.trim(); if (v) dados.contato[x.dataset.ct] = v; else delete dados.contato[x.dataset.ct];
        if (!Object.keys(dados.contato).length) delete dados.contato; ctx.sujo(); };
    }
    function validarContato(){
      const c = dados.contato || {};
      if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return "Contato: o e-mail não parece válido.";
      for (const k of ["youtube", "site", "mapa"]) if (c[k] && !/^https?:\/\//i.test(c[k])) return "Contato: o link de " + k + " precisa começar com https://";
      return "";
    }
    estado(); desenhar();
  }
})();
