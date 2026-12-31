/* =========================================================
   GEPTEC AUTH · login e cadastro obrigatórios em todos os jogos
   GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência
   IFAL Campus Batalha
   ---------------------------------------------------------
   Uso (em cada jogo, numa subpasta de projetos/):
     <script src="../auth.js?v=1"></script>     (antes dos outros scripts)
   O jogo fica coberto pela tela de login até o aluno entrar.
   API pública:
     GEPTEC_AUTH.usuario            → dados do aluno logado (ou null)
     GEPTEC_AUTH.pronto(fn)         → chama fn(usuario) quando o aluno estiver logado
     GEPTEC_AUTH.enviarAutoavaliacao({dados, estrutura}) → Promise<{ok, msg}>
     GEPTEC_AUTH.progresso("jogo", {obter, aplicar})  → progresso salvo no banco por aluno
     GEPTEC_AUTH.salvarProgresso("jogo")              → avisa que o progresso mudou
     GEPTEC_AUTH.sair()
   ========================================================= */
(function(){
"use strict";
const SCRIPT = document.currentScript;
const BASE = new URL("./", SCRIPT ? SCRIPT.src : location.href);
// GDD do jogo em que a pessoa está (o link do chip abre o GDD certo; fora de um jogo, o geral)
const GDD_DO_JOGO = { diagramadelinuspauling: "roleta", vidrariasequipamentos: "labquim", auraorganica: "auraorganica", geometriamolecular: "geomol",
  dadospauling: "dadospauling", FarmAtomico: "farm", NucleoLab: "nucleo", roleta: "probabilidade", organica: "organica", separalab: "separalab", dominoinorganico: "domino", roletasdoshidrocarbonetos: "hidrocarbonetos", roletasnitrogenadas: "nitrogenadas_roletas", dadosoxigenados: "dados_oxigenadas", dadosnitrogenados: "dados_nitrogenadas", placasoxigenadas: "placas_oxigenadas", roletasdonox: "roletas_nox", roletaspauling: "roletas_pauling", dominodonox: "dominox", baralhodonox: "baralho_nox", oxicartas: "oxicartas", nomenclaturasoxigenadas: "oxinomes", azonomes: "azonomes", azocartas: "azocartas", ludodasligacoesquimicas: "ludo_ligacoes", particulasradioativas: "radiolab", valida: "valida", publicacoes: "publicacoes", "3d": "estudio3d" };
// painel de edição de cada projeto (botão ✏️ Editar no chip do administrador)
const EDITAR_DO_JOGO = { labquim: "vidrariasequipamentos/editar.html", geomol: "geometriamolecular/editar.html", farm: "FarmAtomico/editar.html",
  nucleo: "NucleoLab/editar.html", auraorganica: "auraorganica/editar.html", dadospauling: "dadospauling/editar.html", roleta: "diagramadelinuspauling/editar.html", probabilidade: "roleta/editar.html", organica: "organica/editar.html", separalab: "separalab/editar.html", domino: "dominoinorganico/editar.html", hidrocarbonetos: "roletasdoshidrocarbonetos/editar.html", nitrogenadas_roletas: "roletasnitrogenadas/editar.html", dados_oxigenadas: "dadosoxigenados/editar.html", dados_nitrogenadas: "dadosnitrogenados/editar.html", placas_oxigenadas: "placasoxigenadas/editar.html", roletas_nox: "roletasdonox/editar.html", roletas_pauling: "roletaspauling/editar.html", dominox: "dominodonox/editar.html", baralho_nox: "baralhodonox/editar.html", oxicartas: "oxicartas/editar.html", oxinomes: "nomenclaturasoxigenadas/editar.html", azonomes: "azonomes/editar.html", azocartas: "azocartas/editar.html", ludo_ligacoes: "ludodasligacoesquimicas/editar.html", radiolab: "particulasradioativas/editar.html" };
const gddAqui = () => { const partes = location.pathname.split("/").filter(Boolean), pasta = (location.pathname.endsWith("/") ? partes.slice(-1) : partes.slice(-2, -1))[0] || ""; return GDD_DO_JOGO[pasta] || "geral"; };
const API = nome => new URL("api/" + nome, BASE).href;
/* o link "Acessos" (estatísticas do projeto) aparece só para o administrador */
(function(){ const s = document.createElement("style"); s.textContent = 'html:not(.ga-admin) a[href$="acessos.html"]{display:none!important}'; (document.head || document.documentElement).appendChild(s); })();

const UFS = ["Acre","Alagoas","Amapá","Amazonas","Bahia","Ceará","Distrito Federal","Espírito Santo","Goiás","Maranhão",
  "Mato Grosso","Mato Grosso do Sul","Minas Gerais","Pará","Paraíba","Paraná","Pernambuco","Piauí","Rio de Janeiro",
  "Rio Grande do Norte","Rio Grande do Sul","Rondônia","Roraima","Santa Catarina","São Paulo","Sergipe","Tocantins"];
const SIGLAS_UF = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const ESCOLARIDADE = ["Ensino Fundamental – anos iniciais","Ensino Fundamental – anos finais","Ensino Médio",
  "Ensino Médio Integrado (técnico)","Curso Técnico Subsequente","Ensino Superior (graduação)","Pós-graduação","Outro"];
const PAISES = ["Brasil","Angola","Argentina","Bolívia","Cabo Verde","Chile","Colômbia","Guiné-Bissau","Moçambique",
  "Paraguai","Peru","Portugal","São Tomé e Príncipe","Timor-Leste","Uruguai","Venezuela","Outro"];

const CSS = `
.ga-ov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:28px 14px;
  background:radial-gradient(circle at 20% 10%,#1f8a3b 0,transparent 45%),radial-gradient(circle at 90% 90%,#0d3b66 0,transparent 50%),#0a1f3d;
  font-family:'Nunito','Segoe UI',system-ui,sans-serif;color:#10213a}
.ga-ov[hidden]{display:none}
.ga-card{width:min(620px,100%);background:#fff;border-radius:22px;padding:22px 24px 24px;box-shadow:0 24px 60px rgba(0,0,0,.45)}
.ga-logos{display:flex;justify-content:center;align-items:center;gap:20px;flex-wrap:wrap;margin-bottom:6px}
.ga-logos img{height:64px;width:auto}
.ga-card h1{font-size:1.45rem;text-align:center;margin:6px 0 2px;color:#0d3b66}
.ga-sub{text-align:center;color:#5d6e85;font-weight:700;margin:0 0 14px;font-size:.92rem}
.ga-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#eef2f6;border-radius:14px;padding:5px;margin-bottom:14px}
.ga-tab{border:0;border-radius:10px;padding:10px;font-weight:800;font-size:.98rem;font-family:inherit;background:transparent;color:#0d3b66;cursor:pointer}
.ga-tab[aria-selected="true"]{background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.12);color:#1f8a3b}
.ga-tipo{display:grid;grid-template-columns:1fr 1fr;gap:8px;border:0;padding:0;margin:0 0 12px;min-width:0}
.ga-tipo legend{font-weight:800;font-size:.85rem;color:#0d3b66;margin-bottom:4px;padding:0}
.ga-tipo label{display:flex;gap:8px;align-items:center;border:2px solid #dbe2ea;border-radius:12px;padding:10px 12px;font-weight:800;font-size:.92rem;color:#0d3b66;cursor:pointer;line-height:1.25}
.ga-tipo label:has(:checked){border-color:#1f8a3b;background:#e8f5ec}
.ga-tipo small{display:block;font-weight:600;color:#5d6e85;font-size:.78rem}
.ga-tipo input{width:18px;height:18px;flex:none;margin:0;accent-color:#1f8a3b}
.ga-grid [hidden]{display:none}
.ga-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ga-grid .ga-full{grid-column:1/-1}
@media(max-width:560px){.ga-grid,.ga-tipo{grid-template-columns:1fr}}
.ga-f label{display:block;font-weight:800;font-size:.85rem;color:#0d3b66;margin-bottom:4px}
.ga-f input,.ga-f select{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:2px solid #dbe2ea;font-weight:600;font-size:16px;font-family:inherit;color:#10213a;background:#fff}
.ga-f input:focus,.ga-f select:focus{outline:none;border-color:#1f8a3b}
.ga-f.err input,.ga-f.err select{border-color:#d93636}
.ga-ck{display:flex;gap:10px;align-items:flex-start;font-size:.86rem;font-weight:600;color:#33445c;line-height:1.4;cursor:pointer}
.ga-ck input{width:20px;height:20px;flex:none;margin-top:1px;accent-color:#1f8a3b}
.ga-btn{width:100%;margin-top:14px;border:0;border-radius:14px;padding:14px;font-weight:800;font-size:1.05rem;font-family:inherit;color:#fff;background:#1f8a3b;box-shadow:0 5px 0 #15652b;cursor:pointer}
.ga-btn:disabled{background:#b7c2d1;box-shadow:0 5px 0 #97a3b4;cursor:wait}
.ga-msg{margin-top:12px;border-radius:12px;padding:10px 12px;font-weight:700;font-size:.92rem;background:#fdecec;border:2px solid #f3b1b1}
.ga-msg.ok{background:#e8f8ee;border-color:#a7e3bd}
.ga-msg[hidden]{display:none}
.ga-inst{position:relative}
.ga-lista{position:absolute;left:0;right:0;top:100%;z-index:5;margin:4px 0 0;padding:4px;list-style:none;background:#fff;border:2px solid #dbe2ea;border-radius:12px;
  box-shadow:0 12px 28px rgba(0,0,0,.18);max-height:260px;overflow-y:auto}
.ga-lista[hidden]{display:none}
.ga-lista li{padding:8px 10px;border-radius:9px;cursor:pointer;font-size:.9rem;font-weight:700;line-height:1.3}
.ga-lista li small{display:block;font-weight:600;color:#5d6e85;font-size:.78rem}
.ga-lista li[aria-selected="true"],.ga-lista li:hover{background:#e8f5ec}
.ga-lista li.ga-outra{color:#1f8a3b;border-top:1px solid #eef2f6}
.ga-lista li.ga-info{cursor:default;color:#5d6e85;background:none}
.ga-dica{display:block;font-size:.76rem;color:#6b7a8a;font-weight:600;margin-top:4px}
.ga-f[hidden]{display:none}
.ga-a11y{border:2px solid #cfe7d6;background:#f4fbf6;border-radius:14px;padding:10px 12px}
.ga-a11y summary{font-weight:900;color:#0d3b66;cursor:pointer;font-size:.95rem;min-height:32px;display:flex;align-items:center}
.ga-a11y[open] summary{margin-bottom:6px}
.ga-a11y.err{border-color:#d93636}
.ga-esqueci{display:block;text-align:center;margin-top:14px;font-weight:800;color:#0d3b66}
.ga-note{font-size:.78rem;color:#6b7a8a;text-align:center;margin-top:12px}
.ga-user{position:fixed;right:12px;bottom:12px;z-index:2147482000;display:flex;align-items:center;gap:8px;background:#fff;color:#0d3b66;
  border-radius:999px;padding:6px 6px 6px 14px;box-shadow:0 6px 18px rgba(0,0,0,.25);font:800 .85rem 'Nunito','Segoe UI',system-ui,sans-serif}
.ga-user button,.ga-user a{text-decoration:none;border:0;border-radius:999px;padding:6px 12px;background:#eef2f6;color:#0d3b66;font-weight:800;font-size:.8rem;font-family:inherit;cursor:pointer}
.ga-user button:hover,.ga-user a:hover{background:#dde4ec}
@media(max-width:600px){.ga-user{right:8px;bottom:8px;padding:4px 4px 4px 10px;font-size:.78rem;gap:5px}.ga-user button,.ga-user a{padding:5px 9px}}
body.ga-com-barra::after{content:"";display:block;height:64px}
@media print{.ga-user{display:none}}
`;

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const opts = (lista, sel) => lista.map(v => `<option${v === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
let usuario = null, espera = [], ov = null, chip = null;

async function chamar(nome, corpo){
  const r = await fetch(API(nome), {
    method: corpo ? "POST" : "GET", credentials: "same-origin",
    headers: corpo ? {"Content-Type":"application/json","Accept":"application/json"} : {"Accept":"application/json"},
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok && String(j.success) === "true", status: r.status, j };
}

function logo(nome){ return new URL(nome, location.href).href; }

let cssPosto = false;
function garantirCss(){ if (cssPosto) return; cssPosto = true; const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }

function montar(){
  garantirCss();
  ov = document.createElement("div");
  ov.className = "ga-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-labelledby", "gaTitulo");
  ov.innerHTML = `
  <div class="ga-card">
    <div class="ga-logos"><img src="${logo("ifal-horizontal.png")}" alt="IFAL Campus Batalha" onerror="this.remove()"><img src="${logo("geptec-horizontal.png")}" alt="GEPTEC" onerror="this.remove()"></div>
    <h1 id="gaTitulo">Bem-vindo(a)! 👋</h1>
    <p class="ga-sub">Entre com sua conta para jogar. Seu progresso e sua autoavaliação ficam registrados.</p>
    <div class="ga-tabs" role="tablist">
      <button type="button" class="ga-tab" role="tab" id="gaTabEntrar" aria-selected="true">Entrar</button>
      <button type="button" class="ga-tab" role="tab" id="gaTabCriar" aria-selected="false">Criar conta</button>
    </div>
    <form id="gaEntrar" novalidate>
      <div class="ga-grid">
        <div class="ga-f ga-full"><label for="gaLEmail">E-mail</label><input id="gaLEmail" type="email" autocomplete="email" required></div>
        <div class="ga-f ga-full"><label for="gaLSenha">Senha</label><input id="gaLSenha" type="password" autocomplete="current-password" required></div>
      </div>
      <button class="ga-btn" type="submit">Entrar e jogar</button>
      <a class="ga-esqueci" href="${new URL("redefinir-senha.html?volta=" + encodeURIComponent(location.href), BASE).href}">Esqueci minha senha</a>
    </form>
    <form id="gaCriar" novalidate hidden>
      <fieldset class="ga-tipo"><legend>Esta conta é de:</legend>
        <label><input type="radio" name="gaTipo" value="pessoa" checked><span>👤 Pessoa<small>Estudante, docente, pesquisador(a)</small></span></label>
        <label><input type="radio" name="gaTipo" value="instituicao"><span>🏛️ Instituição<small>Escola, instituto ou parceiro</small></span></label></fieldset>
      <div class="ga-grid">
        <div class="ga-f ga-full" data-c="nome"><label for="gaNome">Nome completo *</label><input id="gaNome" autocomplete="name" maxlength="120" placeholder="Nome e sobrenome"></div>
        <div class="ga-f" data-c="idade"><label for="gaIdade">Idade *</label><input id="gaIdade" type="number" inputmode="numeric" min="5" max="120"></div>
        <div class="ga-f" data-c="escolaridade"><label for="gaEsc">Escolaridade *</label><select id="gaEsc"><option value="">Escolha…</option>${opts(ESCOLARIDADE)}</select></div>
        <div class="ga-f" data-c="pais"><label for="gaPais">País *</label><select id="gaPais">${opts(PAISES, "Brasil")}</select></div>
        <div class="ga-f" data-c="estado"><label for="gaEstado">Estado *</label><select id="gaEstado"><option value="">Escolha…</option>${opts(UFS)}<option>Fora do Brasil</option></select></div>
        <div class="ga-f ga-full ga-inst" data-c="instituicao"><label for="gaInst">Instituição *</label>
          <input id="gaInst" maxlength="120" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="gaInstLista" placeholder="Digite o nome ou a sigla (ex.: IFAL)">
          <ul class="ga-lista" id="gaInstLista" role="listbox" hidden></ul>
          <small class="ga-dica">Lista oficial do MEC (e-MEC). Não encontrou? Escolha “Outra instituição”.</small></div>
        <div class="ga-f ga-full" data-c="outra" hidden><label for="gaOutra">Nome da sua escola ou instituição *</label><input id="gaOutra" maxlength="160" placeholder="Ex.: Escola Estadual Prof. José da Silva"></div>
        <div class="ga-f ga-full" data-c="campus" hidden><label for="gaCampus" id="gaCampusRot">Campus</label><input id="gaCampus" maxlength="80" list="gaCampi" autocomplete="off" placeholder="Ex.: Batalha"><datalist id="gaCampi"></datalist></div>
        <div class="ga-f ga-full" data-c="responsavel" hidden><label for="gaResp">Nome completo de quem é responsável pela conta *</label><input id="gaResp" autocomplete="name" maxlength="120" placeholder="Nome e sobrenome"></div>
        <div class="ga-f ga-full" data-c="email"><label for="gaEmail" id="gaEmailRot">E-mail *</label><input id="gaEmail" type="email" autocomplete="email" maxlength="160"></div>
        <div class="ga-f" data-c="senha"><label for="gaSenha">Senha * (mín. 6)</label><input id="gaSenha" type="password" autocomplete="new-password"></div>
        <div class="ga-f" data-c="senha2"><label for="gaSenha2">Repita a senha *</label><input id="gaSenha2" type="password" autocomplete="new-password"></div>
        ${window.GEPTEC_A11Y ? `<details class="ga-full ga-a11y" id="gaA11y" data-c="pcd"><summary>♿ Acessibilidade (opcional): como podemos adaptar o jogo para você?</summary>
          <p class="ga-dica">Marque o que ajuda você a jogar. As adaptações começam a funcionar na hora e você pode mudá-las depois no botão ♿.</p>
          ${GEPTEC_A11Y.htmlNecessidades("c", GEPTEC_A11Y.necessidades)}
          ${GEPTEC_A11Y.htmlPcd("c", [], false)}
        </details>` : ""}
        <label class="ga-ck ga-full" data-c="consentimento"><input type="checkbox" id="gaOk">
          <span id="gaOkTxt">Autorizo o GEPTEC/IFAL Campus Batalha a usar meus dados e respostas para fins de ensino e pesquisa. Se tenho menos de 18 anos, meu responsável está ciente.</span></label>
      </div>
      <button class="ga-btn" type="submit">Criar conta e jogar</button>
    </form>
    <div class="ga-msg" id="gaMsg" role="alert" hidden></div>
    <p class="ga-note">GEPTEC · IFAL Campus Batalha</p>
  </div>`;
  document.body.appendChild(ov);

  const $ = id => document.getElementById(id);
  /* conta de instituição: sem idade, escolaridade e acessibilidade; com responsável */
  const deInst = () => ov.querySelector("[name=gaTipo]:checked").value === "instituicao", okPessoa = $("gaOkTxt").textContent;
  const tipo = () => {
    const i = deInst();
    ["nome", "idade", "escolaridade", "pcd"].forEach(c => { const f = campoDe(c); if (f) f.hidden = i; }); campoDe("responsavel").hidden = !i;
    $("gaEmailRot").textContent = i ? "E-mail da instituição *" : "E-mail *"; $("gaMsg").hidden = true;
    $("gaOkTxt").textContent = i ? "Declaro que represento esta instituição e autorizo o GEPTEC/IFAL Campus Batalha a usar estes dados para registrar a parceria nos projetos de ensino e pesquisa." : okPessoa;
    $("gaCriar").querySelector(".ga-btn").textContent = i ? "Criar conta da instituição" : "Criar conta e jogar";
    ov.querySelectorAll("#gaCriar .err").forEach(f => f.classList.remove("err"));
  };
  ov.querySelectorAll("[name=gaTipo]").forEach(r => { r.onchange = tipo; });
  const aba = criar => {
    $("gaTabEntrar").setAttribute("aria-selected", String(!criar)); $("gaTabCriar").setAttribute("aria-selected", String(criar));
    $("gaEntrar").hidden = criar; $("gaCriar").hidden = !criar; $("gaMsg").hidden = true;
    setTimeout(() => (criar ? (deInst() ? $("gaInst") : $("gaNome")) : $("gaLEmail")).focus(), 30);
  };
  $("gaTabEntrar").onclick = () => aba(false);
  $("gaTabCriar").onclick = () => aba(true);
  $("gaPais").onchange = () => { if ($("gaPais").value !== "Brasil") $("gaEstado").value = "Fora do Brasil"; else if ($("gaEstado").value === "Fora do Brasil") $("gaEstado").value = ""; };
  // acessibilidade no cadastro: ao marcar o que ajuda, as adaptações já valem nesta tela
  if ($("gaA11y")) $("gaA11y").addEventListener("change", e => {
    if (e.target.dataset && e.target.dataset.nec !== undefined) GEPTEC_A11Y.definir(GEPTEC_A11Y.lerForm($("gaA11y")).necessidades);
  });

  /* ---- instituição: busca na lista fixa do MEC (api/instituicoes.php) ---- */
  let inst = null;            // instituição escolhida, "outra" ou null
  let achadas = [], marcada = -1, timer = null, pedido = 0;
  const lista = $("gaInstLista"), campoInst = $("gaInst");
  const campoDe = c => ov.querySelector(`#gaCriar [data-c="${c}"]`);
  const exigeCampus = () => inst && inst !== "outra" && /Instituto Federal|CEFET/.test(inst.organizacao);
  const abrir = abre => { lista.hidden = !abre; campoInst.setAttribute("aria-expanded", String(abre)); };
  const desenhar = (info) => {
    const itens = achadas.map((i, k) => `<li role="option" id="gaOp${k}" data-k="${k}" aria-selected="${k === marcada}">${esc(i.nome)}${i.sigla ? ` (${esc(i.sigla)})` : ""}<small>${esc(i.municipio)} – ${esc(i.uf)} · ${esc(i.categoria)}</small></li>`);
    if (info) itens.push(`<li class="ga-info">${esc(info)}</li>`);
    itens.push(`<li role="option" class="ga-outra" id="gaOpOutra" data-k="outra" aria-selected="${marcada === achadas.length}">➕ Outra instituição (não está na lista)</li>`);
    lista.innerHTML = itens.join("");
    campoInst.setAttribute("aria-activedescendant", marcada < 0 ? "" : (marcada === achadas.length ? "gaOpOutra" : "gaOp" + marcada));
    abrir(true);
  };
  const escolher = async k => {
    clearTimeout(timer); pedido++; abrir(false);   // busca atrasada não reabre a lista
    if (k === "outra"){
      const dig = campoInst.value.trim(); if (dig && !$("gaOutra").value && dig !== "Outra instituição") $("gaOutra").value = dig;   // aproveita o nome já digitado
      inst = "outra"; campoInst.value = "Outra instituição";
      campoDe("outra").hidden = false; campoDe("campus").hidden = true;
      setTimeout(() => $("gaOutra").focus(), 20);
      return;
    }
    inst = achadas[k]; if (!inst) return;
    campoInst.value = inst.nome + (inst.sigla ? ` (${inst.sigla})` : "");
    campoDe("outra").hidden = true; campoDe("campus").hidden = false;
    $("gaCampusRot").textContent = exigeCampus() ? "Campus *" : "Campus (se houver)";
    $("gaCampus").value = ""; $("gaCampi").innerHTML = "";
    try {
      const r = await chamar("instituicoes.php?campi=" + inst.codigo);
      if (r.ok) $("gaCampi").innerHTML = (r.j.campi || []).map(c => `<option value="${esc(c)}">`).join("");
    } catch(e){}
  };
  const buscar = async () => {
    const q = campoInst.value.trim(), meu = ++pedido;
    if (q.length < 2){ achadas = []; marcada = -1; desenhar("Digite pelo menos 2 letras do nome ou da sigla."); return; }
    const uf = SIGLAS_UF[UFS.indexOf($("gaEstado").value)] || "";
    try {
      const r = await chamar(`instituicoes.php?q=${encodeURIComponent(q)}&uf=${uf}`);
      if (meu !== pedido) return;
      achadas = r.ok ? (r.j.instituicoes || []) : []; marcada = -1;
      desenhar(r.ok ? (achadas.length ? "" : "Nenhuma instituição encontrada com esse texto.") : "Não foi possível buscar agora. Tente de novo.");
    } catch(e){ if (meu === pedido){ achadas = []; desenhar("Sem conexão com o servidor."); } }
  };
  campoInst.addEventListener("input", () => {
    inst = null; campoDe("outra").hidden = true; campoDe("campus").hidden = true;
    clearTimeout(timer); timer = setTimeout(buscar, 250);
  });
  campoInst.addEventListener("focus", () => { if (!inst) buscar(); });
  campoInst.addEventListener("keydown", e => {
    if (lista.hidden && e.key === "ArrowDown"){ buscar(); return; }
    if (lista.hidden) return;
    const max = achadas.length;
    if (e.key === "ArrowDown"){ e.preventDefault(); marcada = Math.min(max, marcada + 1); desenhar(); }
    else if (e.key === "ArrowUp"){ e.preventDefault(); marcada = Math.max(0, marcada - 1); desenhar(); }
    else if (e.key === "Enter" && marcada >= 0){ e.preventDefault(); escolher(marcada === max ? "outra" : marcada); }
    else if (e.key === "Escape"){ abrir(false); }
  });
  lista.addEventListener("mousedown", e => {
    const li = e.target.closest("li[data-k]"); if (!li) return;
    e.preventDefault(); escolher(li.dataset.k === "outra" ? "outra" : +li.dataset.k);
  });
  campoInst.addEventListener("blur", () => setTimeout(() => abrir(false), 150));

  const msg = (t, okk) => { const m = $("gaMsg"); m.hidden = false; m.className = "ga-msg" + (okk ? " ok" : ""); m.innerHTML = t; };

  $("gaEntrar").onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Entrando…";
    try {
      const r = await chamar("login.php", { email: $("gaLEmail").value, senha: $("gaLSenha").value });
      if (r.ok) entrou(r.j.usuario); else msg("⚠️ " + esc(r.j.message || "Não foi possível entrar."));
    } catch(x){ msg("⚠️ Sem conexão com o servidor. Verifique a internet e tente de novo."); }
    btn.disabled = false; btn.textContent = "Entrar e jogar";
  };

  $("gaCriar").onsubmit = async e => {
    e.preventDefault();
    const ei = deInst(), d = {
      tipo: ei ? "instituicao" : "pessoa", responsavel: ei ? $("gaResp").value.trim() : "",
      nome: ei ? "" : $("gaNome").value.trim(), idade: $("gaIdade").value, escolaridade: $("gaEsc").value, pais: $("gaPais").value,
      estado: $("gaEstado").value, email: $("gaEmail").value.trim(),
      instituicao_codigo: inst && inst !== "outra" ? inst.codigo : 0,
      instituicao: inst === "outra" ? $("gaOutra").value.trim() : "",
      campus: inst && inst !== "outra" ? $("gaCampus").value.trim() : "",
      senha: $("gaSenha").value, consentimento: $("gaOk").checked
    };
    let pcdSemAutorizacao = false;
    if (!ei && window.GEPTEC_A11Y && $("gaA11y")){
      const f = GEPTEC_A11Y.lerForm($("gaA11y"));
      Object.assign(d, { necessidades: f.necessidades, ajustes: GEPTEC_A11Y.ajustes, pcd: f.pcd, pcd_consentimento: f.pcd_consentimento });
      pcdSemAutorizacao = f.pcd.length > 0 && !f.pcd.includes("nao_informar") && !f.pcd_consentimento;
    }
    const erros = {
      pcd: pcdSemAutorizacao,
      nome: !ei && (d.nome.length < 5 || !d.nome.includes(" ")), idade: !ei && !(+d.idade >= 5 && +d.idade <= 120), escolaridade: !ei && !d.escolaridade,
      responsavel: ei && (d.responsavel.length < 5 || !d.responsavel.includes(" ")),
      pais: !d.pais, estado: !d.estado, instituicao: !inst, outra: inst === "outra" && d.instituicao.length < 3,
      campus: exigeCampus() && !d.campus, email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email),
      senha: d.senha.length < 6, senha2: d.senha !== $("gaSenha2").value, consentimento: !d.consentimento
    };
    ov.querySelectorAll("#gaCriar [data-c]").forEach(f => f.classList.toggle("err", !!erros[f.dataset.c]));
    if (erros.pcd) $("gaA11y").open = true;
    if (Object.values(erros).some(Boolean)){
      if (erros.pcd && Object.values(erros).filter(Boolean).length === 1)
        return msg("⚠️ Para informar o tipo de deficiência, marque a autorização logo abaixo dos tipos (ou desmarque os tipos). Essa parte é opcional.");
      msg(erros.senha2 && !erros.senha ? "⚠️ As duas senhas não são iguais." : "⚠️ Preencha os campos destacados em vermelho" + (erros.nome || erros.responsavel ? " (nome <b>completo</b>, com sobrenome)" : "") + (erros.instituicao ? " (escolha a instituição na lista)" : "") + (erros.consentimento ? " e marque a autorização" : "") + ".");
      return;
    }
    const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Criando conta…";
    try {
      const r = await chamar("cadastro.php", d);
      if (r.ok && ei) return contaInst(r.j.usuario);
      if (r.ok) entrou(r.j.usuario); else msg("⚠️ " + esc(r.j.message || "Não foi possível criar a conta."));
    } catch(x){ msg("⚠️ Sem conexão com o servidor. Verifique a internet e tente de novo."); }
    btn.disabled = false; btn.textContent = ei ? "Criar conta da instituição" : "Criar conta e jogar";
  };
  const contaInst = u => {   // a instituição sabe o que acontece depois do cadastro
    ov.querySelector(".ga-tabs").style.display = "none"; $("gaCriar").hidden = true; $("gaTitulo").textContent = "Conta criada ✅"; ov.querySelector(".ga-sub").textContent = u.nome;
    msg(`A coordenação do GEPTEC vai vincular os projetos da parceria a esta conta. Depois disso, a instituição acompanha as etapas e os resultados publicados no GEPTEC Valida.<br><a class="ga-esqueci" href="${new URL("geptec/validacao.html", BASE).href}">Abrir o GEPTEC Valida</a><button type="button" class="ga-btn">Conhecer este projeto</button>`, true);
    $("gaMsg").querySelector("button").onclick = () => entrou(u); $("gaMsg").querySelector("a").focus();
  };
  if (new URLSearchParams(location.search).get("cadastro") === "instituicao"){ ov.querySelector("[name=gaTipo][value=instituicao]").checked = true; tipo(); aba(true); }   // link enviado à instituição
}

function mostrarLogin(){
  if (!ov) montar();
  ov.hidden = false; document.documentElement.style.overflow = "hidden";
  if (chip) { chip.hidden = true; document.body.classList.remove("ga-com-barra"); }
  setTimeout(() => { const i = document.getElementById("gaLEmail"); if (i && i.offsetParent) i.focus(); }, 60);
}

function entrou(u){
  usuario = u; window.GEPTEC_AUTH.usuario = u;
  if (!u.semInternet) guardarSessao(u);
  document.documentElement.classList.toggle("ga-admin", !!u.admin);
  if (window.GEPTEC_A11Y) GEPTEC_A11Y.doUsuario(u); // adaptações salvas na conta valem em qualquer aparelho
  if (ov){ ov.hidden = true; document.documentElement.style.overflow = ""; }
  garantirCss();
  if (!chip){
    chip = document.createElement("div"); chip.className = "ga-user";
    document.body.appendChild(chip);
  }
  chip.hidden = false; document.body.classList.add("ga-com-barra");
  chip.innerHTML = `<span>👤 ${esc(u.nome.split(" ")[0])}${u.semInternet ? " 📴" : ""}</span>${u.admin ? `<a href="${new URL(gddAqui() === "geral" ? "admin/" : "admin/projetos.html?p=" + gddAqui(), BASE).href}" title="Painel de resultados deste projeto (só administrador)">📊 Painel</a><a href="${new URL("admin/gdd.html?p=" + gddAqui(), BASE).href}" title="GDD deste jogo – Documento de Design de Jogo (só administrador)">📘 GDD</a><a href="${new URL("admin/diagnostico.html?p=" + gddAqui(), BASE).href}" title="Diagnóstico do servidor: testa as APIs deste projeto (só administrador)">🩺 Teste</a>${EDITAR_DO_JOGO[gddAqui()] ? `<a href="${new URL(EDITAR_DO_JOGO[gddAqui()], BASE).href}" title="Editar textos, botões e conteúdo deste projeto (só administrador)">✏️ Editar</a>` : ""}` : ""}<button type="button" id="gaSair">Sair</button>`;
  document.getElementById("gaSair").onclick = sair;
  const fila = espera; espera = [];
  fila.forEach(fn => { try { fn(u); } catch(e){ console.error(e); } });
  document.dispatchEvent(new CustomEvent("geptec:login", { detail: u }));
}

async function sair(){
  for (const j of Object.keys(jogos)){ clearTimeout(jogos[j].timer); await enviarProgresso(j, false); }
  try { await chamar("logout.php", {}); } catch(e){}
  usuario = null; window.GEPTEC_AUTH.usuario = null; esquecerSessao();
  if (window.GEPTEC_A11Y) GEPTEC_A11Y.definir([], []); // computador compartilhado: o próximo aluno não herda as adaptações
  location.reload();
}

async function enviarAutoavaliacao(payload){
  let r;
  try { r = await chamar("autoavaliacao.php", payload); }
  catch(e){ return { ok:false, msg:"sem conexão com o servidor" }; }
  if (r.status === 401){ mostrarLogin(); return { ok:false, msg:"sua sessão expirou: entre de novo e clique em enviar" }; }
  if (!r.ok) return { ok:false, msg: r.j.message || ("erro " + r.status) };
  return { ok:true, email: r.j.email };
}

/* ---------- progresso salvo no banco (por aluno e por jogo) ----------
   O jogo registra:  GEPTEC_AUTH.progresso("nome", { obter: () => objeto, aplicar: objeto|null => {...} })
   e avisa mudanças: GEPTEC_AUTH.salvarProgresso("nome")
   aplicar(null) = aluno ainda sem progresso neste jogo → o jogo começa do zero. */
const jogos = {};
const chaveCache = j => `geptec_prog_${usuario ? usuario.id : 0}_${j}`;
function registrarProgresso(jogo, fns){
  jogos[jogo] = { obter: fns.obter, aplicar: fns.aplicar, carregado: false, sujo: false, timer: null };
  if (usuario) carregarProgresso(jogo);
}
async function carregarProgresso(jogo){
  const J = jogos[jogo]; if (!J) return;
  let dados = null, veio = false;
  try { const r = await chamar("progresso.php?jogo=" + encodeURIComponent(jogo)); if (r.ok){ dados = r.j.dados; veio = true; } } catch(e){}
  if (!veio){ try { dados = JSON.parse(localStorage.getItem(chaveCache(jogo)) || "null"); } catch(e){} }
  J.carregado = true;
  try { J.aplicar(dados || null); } catch(e){ console.error(e); }
}
function salvarProgresso(jogo){
  (jogo ? [jogo] : Object.keys(jogos)).forEach(j => {
    const J = jogos[j]; if (!J || !J.carregado || !usuario) return;
    J.sujo = true; clearTimeout(J.timer);
    J.timer = setTimeout(() => enviarProgresso(j, false), 5000);   // junta várias mudanças num envio só (ao sair da página envia na hora)
  });
}
async function enviarProgresso(j, saindo){
  const J = jogos[j]; if (!J || !J.sujo || !usuario) return;
  let dados; try { dados = J.obter(); } catch(e){ return; }
  const corpo = JSON.stringify({ jogo: j, dados });
  try { localStorage.setItem(chaveCache(j), JSON.stringify(dados)); } catch(e){}
  J.sujo = false;
  if (saindo && navigator.sendBeacon){
    if (navigator.sendBeacon(API("progresso.php"), new Blob([corpo], { type: "text/plain;charset=UTF-8" }))) return;
  }
  try {
    const r = await fetch(API("progresso.php"), { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json" }, body: corpo, keepalive: corpo.length < 60000 });
    if (r.status === 401){ J.sujo = true; mostrarLogin(); }
    else if (!r.ok) tentarDepois(j); else J.falhas = 0;
  } catch(e){ tentarDepois(j); }
}
/* servidor fora do ar: tenta de novo em 30 s, 1 min, 2 min… até 10 min (o progresso também fica guardado neste aparelho) */
function tentarDepois(j){
  const J = jogos[j]; J.sujo = true; J.falhas = (J.falhas || 0) + 1; clearTimeout(J.timer);
  J.timer = setTimeout(() => enviarProgresso(j, false), Math.min(600000, 15000 * 2 ** J.falhas));
}
function salvarTudoAgora(){ Object.keys(jogos).forEach(j => { clearTimeout(jogos[j].timer); enviarProgresso(j, true); }); }
window.addEventListener("pagehide", salvarTudoAgora);
document.addEventListener("visibilitychange", () => { if (document.hidden) salvarTudoAgora(); });
document.addEventListener("geptec:login", () => Object.keys(jogos).forEach(carregarProgresso));

window.GEPTEC_AUTH = {
  usuario: null,
  pronto(fn){ if (usuario) fn(usuario); else espera.push(fn); },
  progresso: registrarProgresso, salvarProgresso,
  enviarAutoavaliacao, sair, mostrarLogin
};

/* sem internet: quem já entrou neste aparelho continua usando o jogo (o progresso fica guardado aqui e
   segue para o servidor quando a conexão volta). Quem nunca entrou aqui vê o login com o aviso. Sair apaga. */
const CHAVE_SESSAO = "geptec_sessao_aparelho", VALIDADE = 30 * 864e5;
function guardarSessao(u){ try { localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ u, t: Date.now() })); } catch(e){} }
function esquecerSessao(){ try { localStorage.removeItem(CHAVE_SESSAO); } catch(e){} }
function sessaoGuardada(){
  try { const s = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || "null"); if (s && s.u && s.u.id && Date.now() - s.t < VALIDADE) return s.u; } catch(e){}
  return null;
}
const foraDoAr = r => !r || r.status === 0 || r.status >= 502;   // servidor inalcançável (não é "sessão expirada")
async function conferirAoVoltar(){
  removeEventListener("online", conferirAoVoltar);
  try {
    const r = await chamar("me.php");
    if (foraDoAr(r)) { addEventListener("online", conferirAoVoltar, { once: true }); return; }
    if (r.ok && r.j.usuario){ usuario = Object.assign(usuario || {}, r.j.usuario); delete usuario.semInternet; window.GEPTEC_AUTH.usuario = usuario; guardarSessao(r.j.usuario); salvarProgresso(); }
    else { esquecerSessao(); mostrarLogin(); }   // a sessão do servidor acabou: entra de novo e o progresso guardado aqui sobe
  } catch(e){ addEventListener("online", conferirAoVoltar, { once: true }); }
}
async function iniciar(){
  let r = null;
  try { r = await chamar("me.php"); } catch(e){}
  if (r && r.ok && r.j.usuario) return entrou(r.j.usuario);
  if (foraDoAr(r)){
    const u = sessaoGuardada();
    if (u){ entrou(Object.assign({}, u, { semInternet: true })); addEventListener("online", conferirAoVoltar); return; }
    mostrarLogin();
    const m = document.getElementById("gaMsg");
    if (m){ m.hidden = false; m.className = "ga-msg"; m.innerHTML = "📴 <b>Sem internet.</b> Para usar este jogo sem conexão, entre uma vez com internet neste aparelho. Depois ele abre mesmo offline."; }
    addEventListener("online", () => location.reload(), { once: true });
    return;
  }
  esquecerSessao();
  mostrarLogin();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();

/* ---------- aba "Validação dos Produtos Educacionais" em todo projeto, inclusive nos novos ----------
   Quem já tem o link não muda. Projeto sem o link ganha um, ao lado de "Acessos" ou no rodapé,
   e o GEPTEC Valida registra a pasta sozinho (api/_valida.php, descobrirProjetos). */
function abaValidacao(){
  if (!/(\/|\/index\.html)$/i.test(location.pathname) || document.querySelector('a[href*="validacao.html"],a[href*="valida/?pasta="]')) return;
  const pasta = decodeURIComponent(location.pathname).split("/").filter(x => x && !/index\.html$/i.test(x)).pop() || "";
  const ac = document.querySelector('a[href="acessos.html"]'), rod = [...document.querySelectorAll("footer")].pop();
  if (!pasta || (!ac && !rod)) return;
  const a = document.createElement("a"); a.href = "../valida/?pasta=" + encodeURIComponent(pasta.toLowerCase());
  a.title = "Validação dos Produtos Educacionais";
  if (ac) { a.className = ac.className; a.textContent = "🔬 Validação"; ac.after(" ", a); }
  else { a.textContent = "🔬 " + a.title; const p = document.createElement("p"); p.style.textAlign = "center"; p.appendChild(a); rod.appendChild(p); }
}
if (document.readyState === "complete") abaValidacao(); else addEventListener("load", abaValidacao);
})();
