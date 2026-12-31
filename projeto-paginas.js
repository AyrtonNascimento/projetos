/* =========================================================
   GEPTEC · páginas próprias de cada projeto: Acessos e Contato
   Uso (dentro da pasta do projeto):
     <script src="../projeto-paginas.js?v=1" data-tipo="acessos"></script>   → <projeto>/acessos.html
     <script src="../projeto-paginas.js?v=1" data-tipo="contato"></script>   → <projeto>/contato.html
   O projeto é descoberto pela pasta. Os números vêm de api/visitas.php?projeto=<pasta>
   (só as páginas daquele projeto) e o contato vem de api/projeto-conteudo.php?p=<projeto>
   (aba "📇 Contato" do painel de edição do projeto). A página do GEPTEC continua só do GEPTEC.
   ========================================================= */
(() => {
  "use strict";
  const EU = document.currentScript;
  const BASE = new URL("./", EU.src);
  const TIPO = EU.dataset.tipo === "contato" ? "contato" : "acessos";
  const PROJETOS = {
    vidrariasequipamentos: { p: "labquim", nome: "LABQUIM", sub: "Laboratório Virtual de Vidrarias e Equipamentos", emoji: "⚗️", cor: "#00a884", cor2: "#0d6e8c" },
    geometriamolecular: { p: "geomol", nome: "GeoMol Quest", sub: "Geometria Molecular em 3D, RA e RV", emoji: "🕶️", cor: "#f47230", cor2: "#7c3aed" },
    farmatomico: { p: "farm", nome: "Farm Atômico", sub: "O Caminho da Aura", emoji: "⚛️", cor: "#16a34a", cor2: "#0f4c81" },
    nucleolab: { p: "nucleo", nome: "NÚCLEO LAB", sub: "Laboratório Virtual de Física e Química Nuclear", emoji: "☢️", cor: "#7c3aed", cor2: "#0f766e" },
    auraorganica: { p: "auraorganica", nome: "Aura Orgânica", sub: "Duelo de Funções Oxigenadas", emoji: "🧪", cor: "#e09200", cor2: "#c2410c" },
    dominoinorganico: { p: "domino", nome: "Dominó Inorgânico", sub: "Funções inorgânicas: ácidos, bases, sais e óxidos", emoji: "🧩", cor: "#0a2a4f", cor2: "#15803d" },
    roletasnitrogenadas: { p: "nitrogenadas_roletas", nome: "RoletasLab 3D", sub: "Funções nitrogenadas com quatro roletas", emoji: "🧪", cor: "#0b1b44", cor2: "#7aa2ff" },
    dadosoxigenados: { p: "dados_oxigenadas", nome: "OxigenoDados 3D", sub: "Funções oxigenadas com os sete dados", emoji: "🎲", cor: "#062a27", cor2: "#5eead4" },
    dadosnitrogenados: { p: "dados_nitrogenadas", nome: "NitrogenoDados 3D", sub: "Funções nitrogenadas com os seis dados", emoji: "🎲", cor: "#1e1145", cor2: "#c4b5fd" },
    placasoxigenadas: { p: "placas_oxigenadas", nome: "PlacasLab 3D", sub: "Funções oxigenadas com placas hexagonais", emoji: "🔶", cor: "#2b1030", cor2: "#f0a8dc" },
    roletasdonox: { p: "roletas_nox", nome: "Roletas do NOX", sub: "Número de oxidação com roletas", emoji: "⚡", cor: "#0a1a44", cor2: "#5cc8ff" },
    roletaspauling: { p: "roletas_pauling", nome: "Roletas Pauling Digital", sub: "Gire, descubra, distribua e aprenda Química!", emoji: "🎡", cor: "#161616", cor2: "#ffdd00" },
    dominodonox: { p: "dominox", nome: "DOMINOX Digital", sub: "Conecte as peças. Descubra o NOX.", emoji: "🁢", cor: "#2f3180", cor2: "#ff3b41" },
    baralhodonox: { p: "baralho_nox", nome: "Baralho do NOX Digital", sub: "Calcule, associe, desafie e aprenda Química!", emoji: "🃏", cor: "#2b2a2c", cor2: "#f87600" },
    oxicartas: { p: "oxicartas", nome: "OxiCartas", sub: "Descubra, associe e domine as funções orgânicas!", emoji: "🧙", cor: "#1f1e22", cor2: "#1257b0" },
    nomenclaturasoxigenadas: { p: "oxinomes", nome: "OxiNomes", sub: "Leia o nome, descubra a função e monte a molécula!", emoji: "🏷️", cor: "#1f1e22", cor2: "#0a7a3c" },
    azonomes: { p: "azonomes", nome: "AzoNomes", sub: "Leia o nome, descubra a função e monte a molécula!", emoji: "🔵", cor: "#0d3b78", cor2: "#1257b0" },
    azocartas: { p: "azocartas", nome: "AzoCartas", sub: "Descubra, associe e domine as funções orgânicas!", emoji: "🃏", cor: "#1f1e22", cor2: "#4338ca" },
    ludodasligacoesquimicas: { p: "ludo_ligacoes", nome: "Ludo das Ligações Químicas", sub: "Cada jogada, uma ligação. Cada desafio, uma aprendizagem.", emoji: "🎯", cor: "#171933", cor2: "#5b2bd9" },
    particulasradioativas: { p: "radiolab", nome: "RadioLab 3D", sub: "Do núcleo instável à estabilidade: descubra, transforme e aprenda.", emoji: "🔬", cor: "#10253B", cor2: "#00A9E0" },
    roletasdoshidrocarbonetos: { p: "hidrocarbonetos", nome: "Roletas dos Hidrocarbonetos", sub: "Nomenclatura de hidrocarbonetos com três roletas", emoji: "🌀", cor: "#0b2447", cor2: "#f5b301" },
    dadospauling: { p: "dadospauling", nome: "Dados Pauling", sub: "Distribuição Eletrônica com dados", emoji: "🎲", cor: "#257de0", cor2: "#0891b2" },
    diagramadelinuspauling: { p: "roleta", nome: "EletroGiro", sub: "Diagrama de Linus Pauling", emoji: "🎡", cor: "#0ea5e9", cor2: "#4338ca" },
    roleta: { p: "probabilidade", nome: "Roleta da Probabilidade", sub: "Probabilidade e genética", emoji: "🎰", cor: "#e2557f", cor2: "#7c3aed" },
    organica: { p: "organica", nome: "OrganiLab 3D", sub: "Funções oxigenadas, nitrogenadas, sulfuradas e mistas", emoji: "🔗", cor: "#3f6fd8", cor2: "#b23a34" },
    separalab: { p: "separalab", nome: "SeparaLab 360°", sub: "Laboratório virtual de separação de misturas", emoji: "⚗️", cor: "#0f9d8a", cor2: "#2563eb" }
  };
  const pasta = decodeURIComponent(location.pathname).split("/").filter(Boolean).slice(-2, -1)[0] || "";
  const P = PROJETOS[pasta.toLowerCase()] || { p: "", nome: "Projeto", sub: "", emoji: "🎮", cor: "#0d3b66", cor2: "#1f8a3b" };
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = n => Number(n || 0).toLocaleString("pt-BR");
  const $ = s => document.querySelector(s);
  const VIVAS = [P.cor, P.cor2, "#ffb020", "#ef476f", "#118ab2", "#06d6a0", "#8338ec", "#ff7b00"];

  document.title = `${P.nome} · ${TIPO === "acessos" ? "Acessos" : "Contato"}`;
  document.documentElement.style.setProperty("--pc", P.cor);
  document.documentElement.style.setProperty("--pc2", P.cor2);
  const st = document.createElement("style");
  st.textContent = `
  *{box-sizing:border-box}
  body{margin:0;background:#f5f7fb;color:#14213d;font-family:"Nunito",system-ui,sans-serif;line-height:1.5}
  a{color:inherit}
  .pp-topo{background:linear-gradient(135deg,var(--pc),var(--pc2));color:#fff;padding:18px 0 34px;position:relative;overflow:hidden}
  .pp-topo:after{content:"";position:absolute;right:-60px;top:-60px;width:260px;height:260px;border-radius:50%;background:rgba(255,255,255,.12)}
  .pp-w{max-width:1100px;margin:0 auto;padding:0 18px}
  .pp-nav{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:22px;position:relative;z-index:1}
  .pp-nav .marca{font-weight:900;font-size:1.1rem;margin-right:auto;display:flex;align-items:center;gap:8px;text-decoration:none}
  .pp-nav .marca span{font-size:1.5rem}
  .pp-nav a.bt{text-decoration:none;font-weight:800;font-size:.92rem;padding:8px 14px;border-radius:999px;border:2px solid rgba(255,255,255,.7)}
  .pp-nav a.bt:hover,.pp-nav a.bt[aria-current]{background:#fff;color:var(--pc)}
  .pp-topo h1{margin:0;font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.15;position:relative;z-index:1}
  .pp-topo p{margin:8px 0 0;max-width:720px;font-weight:700;opacity:.95;position:relative;z-index:1}
  main{margin-top:-18px;padding-bottom:40px}
  .pp-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
  .pp-kpi{background:#fff;border-radius:18px;padding:14px 16px;box-shadow:0 4px 16px rgba(20,33,61,.08);border-top:6px solid var(--k);position:relative}
  .pp-kpi span{display:block;font-weight:800;font-size:.85rem;color:#55607a}
  .pp-kpi b{display:block;font-size:1.9rem;line-height:1.1;margin:4px 0 2px;color:var(--k)}
  .pp-kpi small{color:#55607a;font-weight:700}
  .pp-kpi i.on{display:inline-block;width:11px;height:11px;border-radius:50%;background:#22c55e;margin-right:6px;vertical-align:middle;animation:ppPulso 2s infinite}
  @keyframes ppPulso{0%{box-shadow:0 0 0 0 rgba(34,197,94,.7)}70%{box-shadow:0 0 0 9px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}
  @media (prefers-reduced-motion:reduce){.pp-kpi i.on{animation:none}}
  .pp-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;margin-top:14px}
  .pp-card{background:#fff;border-radius:18px;padding:16px;box-shadow:0 4px 16px rgba(20,33,61,.08);grid-column:span 6;min-width:0}
  .pp-card.l{grid-column:span 12}.pp-card.m{grid-column:span 7}.pp-card.s{grid-column:span 5}
  .pp-card h2,.pp-card h3{margin:0 0 4px;font-size:1.08rem}
  .pp-card .d{margin:0 0 10px;color:#55607a;font-weight:700;font-size:.88rem}
  .pp-hd{display:flex;gap:10px;align-items:flex-start;justify-content:space-between}
  .pp-ch{position:relative;height:280px}
  .pp-bt{display:inline-flex;align-items:center;gap:6px;border:2px solid var(--pc);color:var(--pc);background:#fff;border-radius:11px;padding:7px 12px;font:inherit;font-weight:800;font-size:.86rem;cursor:pointer;text-decoration:none;white-space:nowrap}
  .pp-bt.pri{background:var(--pc);color:#fff}
  .pp-bt[disabled]{opacity:.5;cursor:not-allowed}
  .pp-nota{color:#55607a;font-weight:700;font-size:.88rem;margin:14px 0 0}
  .pp-vazio{color:#55607a;font-weight:700;text-align:center;padding:30px 10px}
  .pp-tab{width:100%;border-collapse:collapse;font-size:.92rem}
  .pp-tab th,.pp-tab td{text-align:left;padding:8px 6px;border-bottom:1px solid #e3e8f2}
  .pp-tab td.n{text-align:right;font-weight:800}
  .pp-barra{height:10px;border-radius:99px;background:#eef1f7;overflow:hidden;min-width:60px}
  .pp-barra i{display:block;height:100%;border-radius:99px}
  .ct-grid{display:grid;grid-template-columns:1fr 1.2fr;gap:14px}
  .ct-lista{list-style:none;margin:0;padding:0;display:grid;gap:10px}
  .ct-item{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:14px;background:#f5f7fb}
  .ct-item .ic{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-size:1.3rem;background:var(--k);color:#fff;flex:none}
  .ct-item small{display:block;color:#55607a;font-weight:800;font-size:.78rem}
  .ct-item a,.ct-item b{font-weight:800;word-break:break-word}
  .cp{margin-bottom:10px}.cp label{display:block;font-weight:800;font-size:.85rem;color:#55607a;margin-bottom:3px}
  .cp input,.cp select,.cp textarea{width:100%;padding:10px 12px;border-radius:12px;border:2px solid #d5dceb;font:inherit;font-weight:700;color:#14213d;background:#fff}
  .cp textarea{min-height:120px;resize:vertical;font-weight:600}
  .cp input:focus,.cp select:focus,.cp textarea:focus{outline:3px solid color-mix(in srgb,var(--pc) 30%,transparent);border-color:var(--pc)}
  .acoes{display:flex;gap:10px;flex-wrap:wrap}
  .motivos{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:14px}
  .motivos .pp-card{grid-column:auto;border-left:6px solid var(--k)}
  .motivos span{font-size:1.6rem}.motivos h3{margin:6px 0 4px}.motivos p{margin:0;color:#55607a;font-weight:700;font-size:.9rem}
  footer.pp-rod{text-align:center;color:#55607a;font-weight:700;font-size:.88rem;padding:20px 16px 90px}
  footer.pp-rod a{color:var(--pc);font-weight:800}
  @media(max-width:820px){.pp-card,.pp-card.m,.pp-card.s{grid-column:span 12}.ct-grid{grid-template-columns:1fr}}
  @media(max-width:480px){.pp-nav .marca{width:100%}.pp-kpi b{font-size:1.5rem}.pp-ch{height:240px}}`;
  document.head.appendChild(st);

  const topo = (titulo, texto) => `<header class="pp-topo"><div class="pp-w">
    <nav class="pp-nav" aria-label="${esc(P.nome)}">
      <a class="marca" href="./"><span aria-hidden="true">${P.emoji}</span>${esc(P.nome)}</a>
      <a class="bt" href="./">← Voltar ao jogo</a>
      <a class="bt" href="acessos.html"${TIPO === "acessos" ? ' aria-current="page"' : ""}>📊 Acessos</a>
      <a class="bt" href="validacao.html" title="Validação dos Produtos Educacionais">🔬 Validação</a>
      <a class="bt" href="contato.html"${TIPO === "contato" ? ' aria-current="page"' : ""}>✉️ Contato</a>
    </nav>
    <h1>${titulo}</h1><p>${texto}</p></div></header>`;
  const rodape = `<footer class="pp-rod">${esc(P.nome)}${P.sub ? " · " + esc(P.sub) : ""}<br>Um projeto do <a href="${new URL("geptec/", BASE).href}">GEPTEC</a> · IFAL Campus Batalha</footer>`;

  /* ======================= ACESSOS ======================= */
  function acessos(){
    document.body.insertAdjacentHTML("afterbegin", topo(`Acessos ao ${esc(P.nome)}`,
      `Números ao vivo só deste projeto: quem está jogando agora, visualizações e visitantes. Não guardamos nome, e-mail nem IP: cada navegador recebe só um número aleatório.`) +
      `<main class="pp-w">
        <div class="pp-kpis" id="kpis"><div class="pp-kpi" style="--k:${P.cor}"><span>Carregando…</span><b>–</b><small>&nbsp;</small></div></div>
        <div class="pp-grid">
          <div class="pp-card l"><div class="pp-hd"><div><h2>Acessos nos últimos 30 dias</h2><p class="d">Visualizações e visitantes por dia</p></div><button class="pp-bt" data-salvar="g-dias">Salvar imagem</button></div><div class="pp-ch" id="g-dias"></div></div>
          <div class="pp-card m"><div class="pp-hd"><div><h3>Partes mais visitadas</h3><p class="d">Visualizações de cada página do ${esc(P.nome)}</p></div><button class="pp-bt" data-salvar="g-pag">Salvar imagem</button></div><div class="pp-ch" id="g-pag"></div></div>
          <div class="pp-card s"><div class="pp-hd"><div><h3>Dias da semana</h3><p class="d">Visualizações nos últimos 90 dias</p></div><button class="pp-bt" data-salvar="g-sem">Salvar imagem</button></div><div class="pp-ch" id="g-sem"></div></div>
          <div class="pp-card l"><h3>Tabela das páginas</h3><p class="d">Visualizações e visitantes desde o início da contagem</p><div id="tab"></div></div>
        </div>
        <p class="pp-nota" id="nota">Os números se atualizam sozinhos a cada minuto.</p>
      </main>` + rodape);
    const graf = {};
    const nomePag = pg => {
      const r = pg.replace(new RegExp("^" + pasta.toLowerCase() + "/?"), "");
      const MAPA = { "": "Página inicial", "ra.html": "RA e RV", "cartoes.html": "Cartões QR", "acessos.html": "Acessos", "contato.html": "Contato", "analise.html": "Análise", "editar.html": "Edição (administrador)" };
      return MAPA[r] ?? r.replace(/\.html?$/, "");
    };
    function grafico(id, cfg){
      const box = $("#" + id);
      if (!window.Chart) { box.innerHTML = `<div class="pp-vazio">Gráfico indisponível sem internet.</div>`; return; }
      if (graf[id]) { graf[id].data = cfg.data; graf[id].update("none"); return; }
      box.innerHTML = `<canvas role="img" aria-label="${esc(cfg.rotulo || "")}"></canvas>`;
      graf[id] = new Chart(box.firstChild, { ...cfg, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 600 },
        plugins: { legend: { labels: { font: { family: "Nunito", weight: "bold" }, usePointStyle: true } } }, ...(cfg.options || {}) } });
    }
    function desenhar(d){
      const kp = [
        [`<i class="on" aria-hidden="true"></i>${fmt(d.online)}`, "Jogando agora", "pessoas neste projeto", "#16a34a"],
        [fmt(d.visualizacoes), "Visualizações", "desde o início da contagem", P.cor],
        [fmt(d.visitantes), "Visitantes", "navegadores diferentes", P.cor2],
        [fmt(d.hoje_visualizacoes), "Hoje", `${fmt(d.hoje_visitantes)} visitantes`, "#ef476f"],
        [fmt(d.semana_visitantes), "Últimos 7 dias", "visitantes", "#ff7b00"],
        [d.desde ? d.desde.slice(8, 10) + "/" + d.desde.slice(5, 7) + "/" + d.desde.slice(0, 4) : "–", "Contando desde", "primeiro acesso registrado", "#118ab2"]
      ];
      $("#kpis").innerHTML = kp.map(([v, t, s, c]) => `<div class="pp-kpi" style="--k:${c}"><span>${t}</span><b>${v}</b><small>${s}</small></div>`).join("");
      const dias = [], hoje = new Date();
      for (let i = 29; i >= 0; i--) { const x = new Date(hoje); x.setDate(x.getDate() - i); dias.push(x.toISOString().slice(0, 10)); }
      const porDia = Object.fromEntries((d.dias || []).map(l => [l[0], l]));
      grafico("g-dias", { type: "line", rotulo: "Acessos nos últimos 30 dias", data: { labels: dias.map(x => x.slice(8, 10) + "/" + x.slice(5, 7)), datasets: [
        { label: "Visualizações", data: dias.map(x => (porDia[x] || [0, 0, 0])[1]), borderColor: P.cor, backgroundColor: P.cor + "33", fill: true, tension: .35, pointRadius: 3, pointStyle: "circle" },
        { label: "Visitantes", data: dias.map(x => (porDia[x] || [0, 0, 0])[2]), borderColor: P.cor2, backgroundColor: P.cor2, borderDash: [7, 4], tension: .35, pointRadius: 3, pointStyle: "rect" }] },
        options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
      const pg = d.paginas || [];
      if (!pg.length) $("#g-pag").innerHTML = `<div class="pp-vazio">Ainda sem acessos registrados.</div>`;
      else grafico("g-pag", { type: "bar", rotulo: "Partes mais visitadas", data: { labels: pg.map(p => nomePag(p[0])), datasets: [{ label: "Visualizações", data: pg.map(p => p[1]), backgroundColor: pg.map((_, i) => VIVAS[i % VIVAS.length]), borderRadius: 8 }] },
        options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } } });
      const SEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], porSem = Object.fromEntries((d.semana || []).map(l => [l[0], l[1]]));
      grafico("g-sem", { type: "polarArea", rotulo: "Visualizações por dia da semana", data: { labels: SEM, datasets: [{ data: SEM.map((_, i) => porSem[i + 1] || 0), backgroundColor: VIVAS.slice(0, 7).map(c => c + "cc"), borderColor: "#fff" }] },
        options: { plugins: { legend: { position: "bottom" } }, scales: { r: { ticks: { display: false } } } } });
      const max = Math.max(1, ...pg.map(p => p[1]));
      $("#tab").innerHTML = pg.length ? `<table class="pp-tab"><thead><tr><th>Página</th><th>Visualizações</th><th></th><th>Visitantes</th></tr></thead><tbody>${pg.map((p, i) =>
        `<tr><td>${esc(nomePag(p[0]))}</td><td class="n">${fmt(p[1])}</td><td style="width:40%"><div class="pp-barra"><i style="width:${(p[1] / max * 100).toFixed(1)}%;background:${VIVAS[i % VIVAS.length]}"></i></div></td><td class="n">${fmt(p[2])}</td></tr>`).join("")}</tbody></table>`
        : `<div class="pp-vazio">Ainda sem acessos registrados.</div>`;
    }
    async function carregar(){
      try {
        const r = await fetch(new URL("api/visitas.php?projeto=" + encodeURIComponent(pasta), BASE).href, { cache: "no-store" });
        const j = await r.json(); if (String(j.success) !== "true") throw 0;
        desenhar(j);
      } catch (e) { if (!$("#kpis .pp-kpi b") || $("#kpis").textContent.includes("Carregando")) $("#kpis").innerHTML = `<div class="pp-vazio">O contador de acessos aparece quando a página está no servidor.</div>`; }
    }
    carregar(); setInterval(() => { if (document.visibilityState === "visible") carregar(); }, 60000);
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-salvar]"); if (!b || !graf[b.dataset.salvar]) return;
      const g = graf[b.dataset.salvar], titulo = b.closest(".pp-card").querySelector("h2,h3").textContent;
      if (window.GEPTEC_GRAF && GEPTEC_GRAF.salvar) return GEPTEC_GRAF.salvar(g, P.p + "-" + b.dataset.salvar, { titulo: P.nome + " · " + titulo, fonte: "Fonte: contador de acessos do " + P.nome + " (GEPTEC)" });
      const a = document.createElement("a"); a.href = g.toBase64Image(); a.download = P.p + "-" + b.dataset.salvar + ".png"; a.click();
    });
  }

  /* ======================= CONTATO ======================= */
  async function contato(){
    let C = {};
    try {
      const r = await fetch(new URL("api/projeto-conteudo.php?p=" + P.p, BASE).href, { cache: "no-cache" });
      const j = await r.json(); if (j && j.dados && j.dados.contato) C = j.dados.contato;
    } catch (_) { /* sem servidor */ }
    document.body.insertAdjacentHTML("afterbegin", topo(`Fale com a equipe do ${esc(P.nome)}`,
      esc(C.apresentacao || `Dúvidas sobre o ${P.nome}, uso em sala de aula, sugestões ou algum erro que você encontrou: escreva para a gente.`)) +
      `<main class="pp-w">
        <div class="ct-grid">
          <div class="pp-card" style="grid-column:auto"><h2>Onde nos encontrar</h2><p class="d">Canais deste projeto</p><ul class="ct-lista" id="lista"></ul></div>
          <div class="pp-card" style="grid-column:auto"><h2>Enviar mensagem</h2>
            <p class="d">A mensagem chega direto ao e-mail do professor responsável. Se quiser resposta, deixe o seu e-mail.</p>
            <form id="form" novalidate>
              <div class="cp"><label for="fNome">Seu nome</label><input id="fNome" autocomplete="name" maxlength="100" required></div>
              <div class="cp"><label for="fVinc">Você é</label><select id="fVinc"><option>Estudante</option><option>Professor(a)</option><option>Pesquisador(a)</option><option>Escola ou instituição</option><option>Outro</option></select></div>
              <div class="cp"><label for="fAss">Assunto</label><select id="fAss"><option>Usar o ${esc(P.nome)} em sala de aula</option><option>Dúvida sobre o jogo</option><option>Encontrei um erro</option><option>Sugestão de conteúdo ou melhoria</option><option>Acessibilidade</option><option>Outro assunto</option></select></div>
              <div class="cp"><label for="fMail">Seu e-mail (para receber a resposta)</label><input id="fMail" type="email" autocomplete="email" maxlength="120" placeholder="opcional"></div>
              <div class="cp" style="position:absolute;left:-9999px" aria-hidden="true"><label for="fSite">Não preencha</label><input id="fSite" tabindex="-1" autocomplete="off"></div>
              <div class="cp"><label for="fMsg">Mensagem</label><textarea id="fMsg" maxlength="1500" required></textarea></div>
              <div class="acoes"><button class="pp-bt pri" type="button" id="bEnviar">📨 Enviar mensagem</button><button class="pp-bt" type="button" id="bZap">💬 Enviar pelo WhatsApp</button></div>
              <p class="pp-nota" id="nota" role="status" aria-live="polite"></p>
            </form></div>
        </div>
        <div class="motivos">
          <div class="pp-card" style="--k:${P.cor}"><span aria-hidden="true">🏫</span><h3>Em sala de aula</h3><p>Ideias para usar o ${esc(P.nome)} com a turma.</p></div>
          <div class="pp-card" style="--k:#ef476f"><span aria-hidden="true">🐞</span><h3>Achou um erro?</h3><p>Conte o que aconteceu e em qual aparelho.</p></div>
          <div class="pp-card" style="--k:#ffb020"><span aria-hidden="true">💡</span><h3>Sugestões</h3><p>Conteúdos, desafios ou melhorias que você gostaria de ver.</p></div>
          <div class="pp-card" style="--k:${P.cor2}"><span aria-hidden="true">♿</span><h3>Acessibilidade</h3><p>Algum recurso que ajudaria você a jogar melhor.</p></div>
        </div>
      </main>` + rodape);
    const dig = s => String(s || "").replace(/\D/g, "");
    const zap = dig(C.whatsapp), zapNum = zap ? (zap.length <= 11 ? "55" + zap : zap) : "";
    const insta = String(C.instagram || "").replace(/^@/, "").trim();
    const seguro = u => /^https?:\/\//i.test(u || "") ? u : "";
    const ITENS = [
      ["🧑‍🏫", "Responsável", C.responsavel, "", P.cor],
      ["✉️", "E-mail", C.email, C.email ? "mailto:" + C.email : "", "#ef476f"],
      ["💬", "WhatsApp", C.whatsapp, zapNum ? "https://wa.me/" + zapNum : "", "#16a34a"],
      ["📞", "Telefone", C.telefone, dig(C.telefone) ? "tel:+55" + dig(C.telefone) : "", "#118ab2"],
      ["📸", "Instagram", insta ? "@" + insta : "", insta ? "https://instagram.com/" + encodeURIComponent(insta) : "", "#d62976"],
      ["▶️", "YouTube", C.youtube ? "Canal do projeto" : "", seguro(C.youtube), "#e11d48"],
      ["🌐", "Site", C.site ? C.site.replace(/^https?:\/\//, "").replace(/\/$/, "") : "", seguro(C.site), P.cor2],
      ["📍", "Endereço", C.endereco, seguro(C.mapa), "#ff7b00"],
      ["🕘", "Atendimento", C.horario, "", "#8338ec"]
    ].filter(i => i[2]);
    $("#lista").innerHTML = ITENS.length ? ITENS.map(([ic, rot, val, href, cor]) => `<li class="ct-item" style="--k:${cor}"><span class="ic" aria-hidden="true">${ic}</span><div><small>${rot}</small>${
      href ? `<a href="${esc(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${esc(val)}${rot === "Endereço" ? " · ver no mapa" : ""}</a>` : `<b>${esc(val)}</b>`}</div></li>`).join("")
      : `<li class="pp-vazio">Os canais de contato do ${esc(P.nome)} ainda estão sendo cadastrados. Volte em breve!</li>`;
    const bZap = $("#bZap"), bEnviar = $("#bEnviar"), nota = $("#nota");
    if (!zapNum) { bZap.disabled = true; bZap.title = "WhatsApp ainda não cadastrado"; }
    if (!zapNum) bZap.hidden = true;
    const texto = () => {
      const nome = $("#fNome").value.trim(), msg = $("#fMsg").value.trim();
      if (!nome || !msg) { nota.textContent = "Preencha seu nome e a mensagem."; (nome ? $("#fMsg") : $("#fNome")).focus(); return null; }
      return { assunto: `[${P.nome}] ${$("#fAss").value}`, corpo: `Olá, equipe do ${P.nome}! Sou ${nome} (${$("#fVinc").value}).\nAssunto: ${$("#fAss").value}\n\n${msg}` };
    };
    bZap.addEventListener("click", () => { const t = texto(); if (!t) return; window.open("https://wa.me/" + zapNum + "?text=" + encodeURIComponent(t.corpo), "_blank", "noopener"); nota.textContent = "Abrimos o WhatsApp com a mensagem pronta. É só enviar."; });
    bEnviar.addEventListener("click", async () => {
      const t = texto(); if (!t) return;
      const email = $("#fMail").value.trim();
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { nota.textContent = "O e-mail para resposta não parece válido."; $("#fMail").focus(); return; }
      bEnviar.disabled = true; nota.textContent = "Enviando…";
      try {
        const r = await fetch(new URL("api/projeto-contato.php", BASE).href, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ p: P.p, nome: $("#fNome").value.trim(), vinculo: $("#fVinc").value, assunto: $("#fAss").value,
            mensagem: $("#fMsg").value.trim(), email, pagina: location.href, site: $("#fSite").value }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success !== "true") throw new Error(j.message || "Não foi possível enviar agora (erro " + r.status + ").");
        nota.textContent = "✅ Mensagem enviada! " + (email ? "A resposta chega no e-mail que você informou." : "Obrigado pelo contato.");
        $("#fMsg").value = "";
      } catch (err) { nota.textContent = "⚠️ " + (err.message === "Failed to fetch" ? "Sem conexão com o servidor. Tente de novo." : err.message); }
      finally { bEnviar.disabled = false; }
    });
  }

  /* Acessos é só para o administrador: quem não é vê um aviso, e o link some do menu */
  const css = document.createElement("style");
  css.textContent = 'html:not(.ga-admin) a[href$="acessos.html"]{display:none!important}';
  document.head.appendChild(css);
  async function ehAdmin(){
    try {
      const r = await fetch(new URL("api/me.php", BASE).href, { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } });
      const j = await r.json(); return !!(j && j.usuario && j.usuario.admin);
    } catch (e) { return false; }
  }
  function soAdmin(){
    document.body.insertAdjacentHTML("afterbegin", topo("Acessos", "Esta página é só para o administrador do projeto.") +
      `<main class="pp-w"><div class="pp-card" style="padding:18px;margin:18px 0"><p style="margin:0 0 10px">Os números de acessos ficam no painel do administrador. Entre no jogo com a conta de administrador e volte a esta página.</p><a href="./" style="font-weight:800;color:var(--pc)">← Voltar ao jogo</a></div></main>` + rodape);
  }
  const iniciar = async () => {
    const adm = await ehAdmin();
    document.documentElement.classList.toggle("ga-admin", adm);
    if (TIPO === "acessos") { if (adm) acessos(); else soAdmin(); } else contato();
  };
  if (document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar);
})();
