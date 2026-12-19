/* =========================================================
   GEPTEC · aba "🎓 Professor" dos painéis de edição (só administrador)
   Material didático, passo a passo, sobre como a plataforma foi construída
   (3D, RA, RV...), para o professor-pesquisador estudar e usar em formações.

   Uso, no <projeto>/editar.html (depois de editor-projeto.js):
     const abaProfessor = ProfessorAba.criar({
       projeto: "labquim", nome: "LABQUIM", linhas: [1, 2, 4],
       apresentacao: "<p>…</p>",
       etapas: [ { n: 1, emoji: "🏺", titulo: "…", resumo: "…", arquivo: "professor/etapa1.html?v=1" },
                 { n: 2, emoji: "💧", titulo: "…", resumo: "…" } ]   // sem arquivo = "em breve"
     });
     EditorProjeto.iniciar({ …, abas: [ …, abaProfessor ] });

   Cada etapa é um trecho de HTML (professor/etapaN.html) com estes blocos vivos:
     <div class="pf-play"><pre class="pf-cod">código</pre></div>  → editor + botão ▶ Rodar (Three.js num iframe isolado)
     <div class="pf-quiz"><p class="pf-q">…</p><ol class="pf-ops"><li>…</li><li data-certa>…</li></ol>
        <details class="pf-resp"><summary>…</summary>…</details></div>                       → pergunta com retorno
     <ul class="pf-check" data-id="e1">…</ul>                                                   → "Eu consigo…" (fica salvo no aparelho)
   ========================================================= */
(function(){
  "use strict";
  const THREE_V = "0.170.0";
  const LINHAS = { 1: "Tecnologias Educacionais e Jogos", 2: "Cultura Maker e Fabricação Digital", 3: "Experimentação Científica e Tecnológica",
    4: "Recursos Didáticos e Inovação Pedagógica", 5: "Tecnologias Aplicadas às Ciências Agrárias, Agroindustriais e Veterinárias" };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const CSS = `
  .pf{--pf-navy:#14213D;--pf-teal:#0E9F8E;--pf-mut:#5f6b7a;--pf-line:#e3e8ef;--pf-sol:#fff7e0;--pf-ok:#15803d;--pf-err:#C62828;line-height:1.6}
  .pf h2{color:var(--pf-navy);margin:0 0 6px;font-size:1.35rem}
  .pf h3{color:var(--pf-navy);margin:22px 0 8px;font-size:1.12rem;scroll-margin-top:80px}
  .pf h4{color:var(--pf-navy);margin:14px 0 6px}
  .pf p{margin:6px 0}
  .pf code{background:#eef3fb;border-radius:5px;padding:1px 5px;font-size:.88em;word-break:break-word}
  .pf-capa{background:linear-gradient(150deg,#14213D 0%,#1d3a6b 60%,#0E9F8E 140%);color:#fff;border-radius:18px;padding:20px 22px;margin-bottom:12px}
  .pf-capa h2{color:#fff;font-size:1.5rem}.pf-capa p{opacity:.95;font-weight:700}
  .pf-capa .sup{text-transform:uppercase;letter-spacing:.6px;font-size:.78rem;font-weight:900;color:#9ff0e4;margin:0 0 4px}
  .pf-selos{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .pf-selos span{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:2px 10px;font-weight:800;font-size:.78rem}
  .pf-leg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0 0}
  .pf-leg div{background:#f6f8fb;border-radius:12px;padding:8px 10px;font-size:.85rem;font-weight:700}.pf-leg b{display:block;font-size:1.25rem}
  .pf-mapa{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
  .pf-et{position:relative;text-align:left;border:2px solid var(--pf-line);background:#fff;border-radius:14px;padding:12px 12px 10px;font:inherit;color:inherit;cursor:pointer;display:flex;flex-direction:column;gap:2px}
  .pf-et:hover{border-color:var(--pf-teal)}
  .pf-et[aria-current="true"]{border-color:var(--pf-navy);box-shadow:0 0 0 3px #14213D22}
  .pf-et .n{font-size:.75rem;font-weight:900;color:var(--pf-teal);text-transform:uppercase}
  .pf-et .t{font-weight:900;color:var(--pf-navy)}.pf-et .r{font-size:.82rem;color:var(--pf-mut);font-weight:700}
  .pf-et .e{font-size:1.6rem;line-height:1}
  .pf-et .st{position:absolute;top:10px;right:10px;font-size:.7rem;font-weight:900;border-radius:999px;padding:1px 8px;background:#dcfce7;color:var(--pf-ok)}
  .pf-et.breve{cursor:default;background:#f6f8fb;border-style:dashed}.pf-et.breve .st{background:#eef0f4;color:var(--pf-mut)}.pf-et.breve .t{color:var(--pf-mut)}
  .pf-et .bar{height:6px;border-radius:9px;background:#eef0f4;margin-top:6px;overflow:hidden}.pf-et .bar i{display:block;height:100%;background:var(--pf-teal);width:0}
  .pf-ferr{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 10px}
  .pf-sum{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}
  .pf-sum a{border:2px solid var(--pf-line);border-radius:999px;padding:3px 10px;font-weight:800;font-size:.8rem;color:var(--pf-navy);text-decoration:none;background:#fff}
  .pf-sum a:hover{border-color:var(--pf-navy)}
  .pf-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
  .pf-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  @media(max-width:760px){.pf-3,.pf-2{grid-template-columns:minmax(0,1fr)}}
  .pf-box{background:#f6f8fb;border-radius:12px;padding:10px 12px}.pf-box>b:first-child{display:block;color:var(--pf-navy);margin-bottom:2px}
  .pf-box ul,.pf-box ol{margin:4px 0;padding-left:20px}
  .pf-ideia{background:var(--pf-sol);border-left:6px solid #f2a600;border-radius:12px;padding:12px 14px;margin:10px 0}
  .pf-ideia>b:first-child{display:block;color:#7a4b00}
  .pf-fala{background:#e7f7f4;border-left:6px solid var(--pf-teal);border-radius:12px;padding:10px 14px;margin:10px 0;font-weight:700}
  .pf-fala::before{content:"🗣️ Diga assim na formação: ";color:#0b6b60;font-weight:900}
  .pf-alerta{background:#fdf1e7;border-left:6px solid #f47230;border-radius:12px;padding:10px 14px;margin:10px 0}
  .pf-fig{margin:12px 0;text-align:center}.pf-fig svg{box-sizing:border-box;width:100%;max-width:760px;height:auto;background:#fbfcfe;border:1px solid var(--pf-line);border-radius:14px}
  .pf-fig figcaption{font-size:.82rem;color:var(--pf-mut);font-weight:700;margin-top:4px}
  .pf-tab{width:100%;border-collapse:collapse;font-size:.9rem;margin:8px 0}
  .pf-tab th,.pf-tab td{border-bottom:1px solid var(--pf-line);padding:7px 8px;text-align:left;vertical-align:top}
  .pf-tab thead th{background:#f6f9fd;color:var(--pf-mut);font-size:.75rem;text-transform:uppercase}
  @media(max-width:640px){.pf-tab thead{display:none}.pf-tab tr{display:block;border-bottom:2px solid var(--pf-line);padding:6px 0}.pf-tab td{display:block;border:0;padding:2px 4px}.pf-tab td:first-child{font-weight:900;color:var(--pf-navy)}}
  .pf-passo{border:2px solid var(--pf-line);border-radius:16px;padding:12px 14px;margin:14px 0;background:#fff}
  .pf-passo>h4:first-child{margin-top:0;display:flex;gap:8px;align-items:center}
  .pf-passo>h4:first-child span{background:var(--pf-navy);color:#fff;border-radius:9px;min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center}
  .pf pre.pf-cod{background:#0f1b33;color:#e6edf7;border-radius:12px;padding:12px;overflow:auto;font:600 13px/1.5 Consolas,"Cascadia Code",monospace;white-space:pre;max-height:420px}
  .pf-ed{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:10px;margin:8px 0}
  @media(max-width:860px){.pf-ed{grid-template-columns:minmax(0,1fr)}.pf-ed textarea{height:260px}.pf-tela{min-height:280px}}
  .pf-ed textarea{width:100%;box-sizing:border-box;height:340px;background:#0f1b33;color:#e6edf7;border:0;border-radius:12px;padding:12px;font:600 13px/1.5 Consolas,"Cascadia Code",monospace;tab-size:2;resize:vertical;white-space:pre;overflow:auto}
  .pf-ed textarea:focus{outline:3px solid #0E9F8E88}
  .pf-tela{position:relative;min-height:320px;border-radius:12px;overflow:hidden;background:#eef3fa;border:2px solid var(--pf-line)}
  .pf-tela iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
  .pf-tela .vz{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--pf-mut);font-weight:800;text-align:center;padding:14px}
  .pf-tela .vz b{font-size:2rem}
  .pf-bts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .pf-bt{border:2px solid var(--pf-navy);background:#fff;color:var(--pf-navy);border-radius:10px;padding:6px 12px;font:inherit;font-weight:800;font-size:.86rem;cursor:pointer}
  .pf-bt.pri{background:#16a34a;border-color:#16a34a;color:#fff}
  .pf-bt:focus-visible,.pf-ops li:focus-visible,.pf-check li:focus-visible{outline:3px solid var(--pf-teal);outline-offset:2px}
  .pf details{margin:8px 0}.pf details summary{cursor:pointer;font-weight:900;color:var(--pf-navy)}
  .pf details[open]{background:#f6f8fb;border-radius:10px;padding:6px 10px}
  .pf-quiz{border:2px solid var(--pf-line);border-radius:14px;padding:10px 14px;margin:10px 0;background:#fff}
  .pf-q{font-weight:900;color:var(--pf-navy)}
  .pf-ops{list-style:upper-alpha;padding-left:24px;margin:6px 0}
  .pf-ops li{border:2px solid var(--pf-line);border-radius:10px;padding:6px 10px;margin:6px 0;cursor:pointer;font-weight:700}
  .pf-ops li:hover{border-color:var(--pf-navy)}
  .pf-ops li.ok{border-color:var(--pf-ok);background:#dcfce7}.pf-ops li.erro{border-color:var(--pf-err);background:#fdecec}
  .pf-fb{font-weight:900;min-height:1.2em}.pf-fb.ok{color:var(--pf-ok)}.pf-fb.erro{color:var(--pf-err)}
  .pf-check{list-style:none;padding:0;margin:8px 0}
  .pf-check li{position:relative;padding:8px 10px 8px 42px;border:2px solid var(--pf-line);border-radius:12px;margin:6px 0;cursor:pointer;font-weight:700;background:#fff}
  .pf-check li::before{content:"";position:absolute;left:12px;top:50%;transform:translateY(-50%);width:20px;height:20px;border:2px solid #9aa6c2;border-radius:6px;background:#fff}
  .pf-check li.feito{border-color:var(--pf-ok);background:#f0fdf4}
  .pf-check li.feito::before{content:"✓";background:var(--pf-ok);border-color:var(--pf-ok);color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:.9rem}
  .pf-prog{font-weight:900;color:var(--pf-teal)}
  .pf-glos{display:grid;grid-template-columns:190px minmax(0,1fr);gap:4px 14px}.pf-glos dt{font-weight:900;color:var(--pf-navy)}.pf-glos dd{margin:0}
  @media(max-width:600px){.pf-glos{grid-template-columns:minmax(0,1fr)}.pf-glos dd{margin-bottom:6px}}
  /* animações dos desenhos */
  @keyframes pf-giro{to{transform:rotate(360deg)}}
  @keyframes pf-anel{to{stroke-dashoffset:-60}}
  @keyframes pf-pisca{0%,100%{opacity:.25}50%{opacity:1}}
  @keyframes pf-sobe{0%{transform:translateY(0)}50%{transform:translateY(-6px)}100%{transform:translateY(0)}}
  .pf svg .giro{transform-box:fill-box;transform-origin:center;animation:pf-giro 4s linear infinite}
  .pf svg .anel{stroke-dasharray:14 6;animation:pf-anel 2.4s linear infinite}
  .pf svg .pisca{animation:pf-pisca 2s ease-in-out infinite}
  .pf svg .sobe{animation:pf-sobe 3s ease-in-out infinite}
  @media(prefers-reduced-motion:reduce){.pf svg .giro,.pf svg .anel,.pf svg .pisca,.pf svg .sobe{animation:none}}`;

  function estilo(){
    if (document.getElementById("pfCss")) return;
    const s = document.createElement("style"); s.id = "pfCss"; s.textContent = CSS; document.head.appendChild(s);
  }

  /* página que roda dentro do iframe isolado (sandbox sem acesso ao painel) */
  function paginaTeste(cod){
    const imp = JSON.stringify({ imports: { three: `https://cdn.jsdelivr.net/npm/three@${THREE_V}/build/three.module.js`, "three/addons/": `https://cdn.jsdelivr.net/npm/three@${THREE_V}/examples/jsm/` } });
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;overflow:auto;background:#eef3fa}canvas{display:block;touch-action:none}
#e{position:fixed;left:8px;right:8px;bottom:8px;background:#fdecec;color:#8a1c1c;border:2px solid #f3b1b1;border-radius:10px;padding:7px 10px;font:700 13px system-ui,sans-serif;display:none;white-space:pre-wrap}</style>
<script type="importmap">${imp}<\/script>
<script>function pfErro(m){var e=document.getElementById("e");if(!e)return;e.style.display="block";e.textContent="⚠️ "+m;}
onerror=function(m){pfErro(String(m).replace(/^Uncaught /,"")+"\\nConfira vírgulas, parênteses, aspas e letras maiúsculas.");};
onunhandledrejection=function(ev){pfErro(String(ev.reason&&ev.reason.message||ev.reason));};
setTimeout(function(){if(!document.querySelector("canvas")&&document.body.children.length<3)pfErro("Nada foi desenhado. Se o código está certo, confira a internet: o Three.js vem dela.");},6000);<\/script>
</head><body><div id="e"></div><script type="module">
${cod.replace(/<\/script/gi, "<\\/script")}
<\/script></body></html>`;
  }

  function ativarPlay(raiz){
    raiz.querySelectorAll(".pf-play").forEach((bl, i) => {
      const pre = bl.querySelector("pre.pf-cod"); if (!pre) return;
      const original = pre.textContent.replace(/^\n/, "");
      const id = "pfCod" + i;
      bl.innerHTML = `<div class="pf-ed"><div><label for="${id}" style="font-weight:900;font-size:.8rem;color:var(--pf-mut)">✍️ Código (pode mexer à vontade)</label>
          <textarea id="${id}" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div>
        <div><span style="font-weight:900;font-size:.8rem;color:var(--pf-mut)">🖥️ Resultado</span>
          <div class="pf-tela"><div class="vz"><b>▶</b><span>Clique em <i>Rodar</i> para ver o resultado aqui.</span><small>Arraste com o dedo ou o mouse quando houver controle de giro.</small></div></div></div></div>
        <div class="pf-bts"><button type="button" class="pf-bt pri" data-pf="rodar">▶ Rodar</button>
          <button type="button" class="pf-bt" data-pf="volta">↩️ Voltar ao código original</button>
          <button type="button" class="pf-bt" data-pf="cheia">⛶ Tela cheia</button>
          <button type="button" class="pf-bt" data-pf="copiar">📋 Copiar código</button></div>`;
      const ta = bl.querySelector("textarea"), tela = bl.querySelector(".pf-tela");
      ta.value = original;
      ta.addEventListener("keydown", e => { // Tab escreve espaços; Ctrl+Enter roda
        if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); const a = ta.selectionStart; ta.setRangeText("  ", a, ta.selectionEnd, "end"); }
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); rodar(); }
      });
      function rodar(){
        tela.innerHTML = "";
        const f = document.createElement("iframe");
        f.setAttribute("sandbox", "allow-scripts allow-downloads"); f.setAttribute("title", "Resultado do código");
        f.srcdoc = paginaTeste(ta.value);
        tela.appendChild(f);
      }
      bl.addEventListener("click", e => {
        const b = e.target.closest("[data-pf]"); if (!b) return;
        const a = b.dataset.pf;
        if (a === "rodar") rodar();
        if (a === "volta") { ta.value = original; rodar(); }
        if (a === "cheia") { if (!tela.querySelector("iframe")) rodar(); (tela.requestFullscreen || tela.webkitRequestFullscreen || (() => {})).call(tela); }
        if (a === "copiar") navigator.clipboard?.writeText(ta.value).then(() => { b.textContent = "✅ Copiado"; setTimeout(() => { b.textContent = "📋 Copiar código"; }, 1800); }, () => {});
      });
    });
  }

  function ativarQuiz(raiz){
    raiz.querySelectorAll(".pf-quiz").forEach(q => {
      const fb = document.createElement("p"); fb.className = "pf-fb"; fb.setAttribute("role", "status");
      const ops = q.querySelector(".pf-ops"); if (!ops) return; ops.after(fb);
      ops.querySelectorAll("li").forEach(li => { li.tabIndex = 0; li.setAttribute("role", "button"); });
      const escolher = li => {
        const certa = li.hasAttribute("data-certa");
        li.classList.add(certa ? "ok" : "erro");
        fb.className = "pf-fb " + (certa ? "ok" : "erro");
        fb.textContent = certa ? "✅ Isso mesmo!" : "❌ Ainda não. Pense mais um pouco e tente outra.";
        if (certa) { const d = q.querySelector(".pf-resp"); if (d) d.open = true; }
      };
      ops.addEventListener("click", e => { const li = e.target.closest("li"); if (li) escolher(li); });
      ops.addEventListener("keydown", e => { const li = e.target.closest("li"); if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); escolher(li); } });
    });
  }

  const chaveCheck = (proj, id) => `pf-check-${proj}-${id}`;
  function lerCheck(proj, id){ try { return JSON.parse(localStorage.getItem(chaveCheck(proj, id)) || "[]"); } catch (e) { return []; } }
  function ativarCheck(raiz, proj, aoMudar){
    raiz.querySelectorAll(".pf-check").forEach(ul => {
      const id = ul.dataset.id || "x", itens = [...ul.querySelectorAll("li")];
      const prog = document.createElement("p"); prog.className = "pf-prog"; prog.setAttribute("role", "status"); ul.after(prog);
      const marcados = new Set(lerCheck(proj, id));
      const pintar = () => {
        itens.forEach((li, i) => { li.classList.toggle("feito", marcados.has(i)); li.setAttribute("aria-checked", String(marcados.has(i))); });
        prog.textContent = `${marcados.size} de ${itens.length} ✔` + (marcados.size === itens.length ? " · 🎉 Etapa dominada! Você já pode conduzir esta parte numa formação." : "");
      };
      itens.forEach((li, i) => {
        li.tabIndex = 0; li.setAttribute("role", "checkbox");
        const troca = () => { marcados.has(i) ? marcados.delete(i) : marcados.add(i); try { localStorage.setItem(chaveCheck(proj, id), JSON.stringify([...marcados])); } catch (e) {} pintar(); aoMudar && aoMudar(); };
        li.addEventListener("click", troca);
        li.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); troca(); } });
      });
      pintar();
    });
  }

  /* abre a etapa numa janela limpa, pronta para imprimir ou salvar em PDF (o código aparece por extenso) */
  function imprimir(titulo, html){
    const w = window.open("", "_blank"); if (!w) return alert("O navegador bloqueou a janela. Libere as janelas deste site e tente de novo.");
    w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
      <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap" rel="stylesheet">
      <style>${CSS}body{font-family:Nunito,'Segoe UI',sans-serif;margin:24px;color:#191919}.pf pre.pf-cod{max-height:none;white-space:pre-wrap}
      .pf-play .pf-bts,.pf-fb,.pf-prog{display:none}@media print{.pf-passo,.pf-quiz,.pf-fig,pre{break-inside:avoid}}</style></head>
      <body><div class="pf">${html}</div><script>document.querySelectorAll("details").forEach(function(d){d.open=true});setTimeout(function(){print()},700)<\/script></body></html>`);
    w.document.close();
  }

  function criar(cfg){
    const cache = {};
    let atual = (cfg.etapas.find(e => e.arquivo) || {}).n || 1;
    const progresso = n => { // fração do "Eu consigo…" da etapa
      const html = cache[n]; if (!html) return null;
      const t = document.createElement("div"); t.innerHTML = html;
      let tot = 0, ok = 0; t.querySelectorAll(".pf-check").forEach(ul => { tot += ul.querySelectorAll("li").length; ok += lerCheck(cfg.projeto, ul.dataset.id || "x").length; });
      return tot ? Math.min(1, ok / tot) : null;
    };
    return {
      id: "professor", rotulo: "🎓 Professor",
      ajuda: "Material didático, passo a passo, de como esta plataforma foi construída, para você estudar e usar em formações. Nada aqui muda o jogo: pode mexer no código à vontade.",
      desenhar(el){
        estilo();
        const selos = (cfg.linhas || []).map(n => `<span>Linha ${n} – ${esc(LINHAS[n] || "")}</span>`).join("");
        const mapa = () => cfg.etapas.map(e => {
          const p = e.arquivo ? progresso(e.n) : null;
          return `<button type="button" class="pf-et${e.arquivo ? "" : " breve"}" data-et="${e.n}" ${e.arquivo ? "" : 'aria-disabled="true"'} aria-current="${e.n === atual}">
            <span class="st">${e.arquivo ? "Disponível" : "Em breve"}</span><span class="e" aria-hidden="true">${e.emoji || "📘"}</span>
            <span class="n">Etapa ${e.n}</span><span class="t">${esc(e.titulo)}</span><span class="r">${esc(e.resumo || "")}</span>
            ${e.arquivo ? `<span class="bar" aria-hidden="true"><i style="width:${Math.round((p || 0) * 100)}%"></i></span>` : ""}</button>`;
        }).join("");
        el.innerHTML = `<div class="pf">
          <div class="pf-capa"><p class="sup">Caderno do Professor · ${esc(cfg.nome)}</p><h2>Como construímos o ${esc(cfg.nome)}, passo a passo</h2>
            ${cfg.apresentacao || ""}<div class="pf-selos">${selos}</div></div>
          <div class="ep-card"><b style="color:var(--pf-navy)">Como cada etapa está organizada</b>
            <div class="pf-leg"><div><b>🎯</b>Objetivos: o que você vai saber fazer</div><div><b>💡</b>Ideia central, com uma comparação do dia a dia</div>
              <div><b>🛠️</b>Mão na massa: código que roda aqui mesmo</div><div><b>🔎</b>Onde isso está na nossa plataforma</div>
              <div><b>❓</b>Teste rápido com resposta comentada</div><div><b>✅</b>“Eu consigo…”: seu progresso fica salvo</div>
              <div><b>🎓</b>Roteiro pronto para a sua formação</div><div><b>📖</b>Glossário das palavras novas</div></div></div>
          <div class="ep-card"><b style="color:var(--pf-navy)">🗺️ Mapa da trilha</b><p style="color:var(--pf-mut);font-weight:700;margin:2px 0 8px">Siga na ordem: cada etapa usa o que a anterior ensinou.</p>
            <div class="pf-mapa" id="pfMapa">${mapa()}</div></div>
          <div class="ep-card" id="pfEtapa"><p>Carregando a etapa…</p></div></div>`;
        const box = el.querySelector("#pfEtapa");
        const pintarMapa = () => { el.querySelector("#pfMapa").innerHTML = mapa(); };
        async function abrir(n){
          const e = cfg.etapas.find(x => x.n === n); if (!e || !e.arquivo) return;
          atual = n; box.innerHTML = "<p>Carregando a etapa…</p>";
          try {
            if (!cache[n]) { const r = await fetch(e.arquivo, { cache: "no-cache" }); if (!r.ok) throw new Error(r.status); cache[n] = await r.text(); }
          } catch (er) { box.innerHTML = `<p>Não foi possível abrir esta etapa (${esc(er.message)}). Confira a internet e tente de novo.</p>`; return; }
          box.innerHTML = `<div class="pf-ferr"><button type="button" class="pf-bt" data-imp>🖨️ Imprimir ou salvar em PDF</button></div>` + cache[n];
          const sum = box.querySelector(".pf-sum");
          if (sum) sum.innerHTML = [...box.querySelectorAll("h3[id]")].map(h => `<a href="#${h.id}">${esc(h.textContent)}</a>`).join("");
          ativarPlay(box); ativarQuiz(box); ativarCheck(box, cfg.projeto, pintarMapa);
          box.querySelector("[data-imp]").onclick = () => imprimir(`${cfg.nome} · Etapa ${n} · ${e.titulo}`, cache[n]);
          pintarMapa();
        }
        el.querySelector("#pfMapa").addEventListener("click", ev => { const b = ev.target.closest("[data-et]"); if (b && !b.classList.contains("breve")) { abrir(+b.dataset.et); box.scrollIntoView({ behavior: "smooth", block: "start" }); } });
        box.addEventListener("click", ev => { // links do sumário da etapa: rolar sem trocar a aba (o painel usa o # para a aba)
          const a = ev.target.closest('a[href^="#"]'); if (!a) return;
          const alvo = box.querySelector(a.getAttribute("href")); if (alvo) { ev.preventDefault(); alvo.scrollIntoView({ behavior: "smooth", block: "start" }); }
        });
        abrir(atual);
      }
    };
  }

  window.ProfessorAba = { criar };
})();
