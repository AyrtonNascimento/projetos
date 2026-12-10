/* =========================================================
   GEPTEC ACESSIBILIDADE · adaptações em todos os jogos
   GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência · IFAL Campus Batalha
   Linhas de Pesquisa: 1 – Tecnologias Educacionais e Jogos · 4 – Recursos Didáticos e Inovação Pedagógica
   ---------------------------------------------------------
   Referências: LBI (Lei 13.146/2015), eMAG, WCAG 2.2, Game Accessibility Guidelines,
   Xbox Accessibility Guidelines e Desenho Universal para a Aprendizagem (DUA).
   Abordagem funcional: o aluno diz o que o ajuda a jogar (não precisa informar diagnóstico).
   O tipo de deficiência (nomenclatura da LBI) é opcional e separado, com consentimento próprio (LGPD art. 11).

   Uso (em cada jogo, ANTES do ../auth.js):
     <script src="../acessibilidade.js?v=1"></script>
   API para os jogos:
     GEPTEC_A11Y.tem("tempo")          → o ajuste está ligado?
     GEPTEC_A11Y.fatorTempo()          → 1.5 com "mais tempo", senão 1 (multiplique os cronômetros)
     GEPTEC_A11Y.legenda("texto")      → mostra a legenda de um som (só se "legendas" estiver ligado)
     GEPTEC_A11Y.ler("texto")          → lê em voz alta (pt-BR)
     document.addEventListener("geptec:a11y", e => e.detail.ajustes)   → avisa quando os ajustes mudam
   ========================================================= */
(function(){
"use strict";
const SCRIPT = document.currentScript;
const BASE = new URL("./", SCRIPT ? SCRIPT.src : location.href);
const CHAVE = "geptec_a11y";

/* O que ajuda a pessoa a jogar (barreiras funcionais) */
const NECESSIDADES = [
  { g: "👁️ Visão", itens: [["leitor_tela", "Não enxergo (uso leitor de tela)"], ["baixa_visao", "Tenho baixa visão"],
                           ["daltonismo", "Tenho daltonismo"], ["sensivel_luz", "Tenho sensibilidade à luz"]] },
  { g: "👂 Audição", itens: [["surdez", "Sou surdo(a) ou tenho deficiência auditiva"], ["prefere_ler", "Prefiro ler a ouvir áudios"]] },
  { g: "✋ Coordenação motora", itens: [["cliques_precisos", "Tenho dificuldade com cliques rápidos ou precisos"],
                                      ["so_teclado", "Uso apenas o teclado ou acionadores"], ["fadiga_motora", "Tenho fadiga motora"]] },
  { g: "🧠 Cognição e neurodivergência", itens: [["instrucoes_diretas", "Prefiro instruções mais diretas e com apoio de áudio"],
                                      ["distracao", "Me distraio fácil com muitos estímulos"], ["dislexia", "Tenho dislexia ou dificuldade de leitura"],
                                      ["mais_tempo", "Preciso de mais tempo para responder"]] }
];
/* O que muda no jogo */
const AJUSTES = [
  ["fonte", "🔠", "Texto maior"],
  ["contraste", "◐", "Alto contraste"],
  ["brilho", "🌙", "Menos brilho"],
  ["cores", "🔷", "Cores com símbolos (daltonismo)"],
  ["movimento", "🧘", "Sem animações e flashes"],
  ["leitura", "📖", "Fonte de fácil leitura e mais espaço"],
  ["voz", "🔊", "Leitura em voz alta"],
  ["libras", "🤟", "Janela de Libras (VLibras)"],
  ["legendas", "💬", "Legendas dos sons e alertas visuais"],
  ["alvos", "👆", "Botões maiores"],
  ["foco", "⌨️", "Foco do teclado bem visível"],
  ["tempo", "⏳", "Mais tempo (+50% nos cronômetros)"]
];
/* necessidade → ajustes ligados automaticamente (o aluno pode mudar depois) */
const DERIVA = {
  leitor_tela: ["foco", "tempo", "movimento"], baixa_visao: ["fonte", "contraste", "foco", "alvos"], daltonismo: ["cores"],
  sensivel_luz: ["brilho", "movimento"], surdez: ["legendas", "libras"], prefere_ler: ["legendas"],
  cliques_precisos: ["alvos", "tempo"], so_teclado: ["foco"], fadiga_motora: ["alvos", "tempo"],
  instrucoes_diretas: ["voz"], distracao: ["movimento"], dislexia: ["leitura", "voz"], mais_tempo: ["tempo"]
};
/* Tipo de deficiência (opcional), nomenclatura da LBI */
const PCD = [
  ["fisica", "Deficiência física / motora"], ["auditiva", "Deficiência auditiva / surdez"],
  ["visual", "Deficiência visual (cegueira ou baixa visão)"], ["intelectual", "Deficiência intelectual"],
  ["tea", "Transtorno do Espectro Autista (TEA)"], ["multipla", "Deficiência múltipla"],
  ["aprendizagem", "Transtorno específico de aprendizagem (dislexia, TDAH, discalculia)"], ["nao_informar", "Prefiro não informar"]
];
const NOMES_AJUSTE = Object.fromEntries(AJUSTES.map(([k, ic, t]) => [k, ic + " " + t]));
const ICONE_AJUSTE = Object.fromEntries(AJUSTES.map(([k, ic]) => [k, ic]));
const NOMES_PCD = Object.fromEntries(PCD);
const NOMES_NEC = Object.fromEntries(NECESSIDADES.flatMap(g => g.itens));

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const unicos = l => [...new Set(l)];
const derivar = nec => unicos(nec.flatMap(n => DERIVA[n] || []));

let estado = { necessidades: [], ajustes: [], pcd: [] };
try { const s = JSON.parse(localStorage.getItem(CHAVE) || "null"); if (s) estado = { necessidades: s.necessidades || [], ajustes: s.ajustes || [], pcd: [] }; } catch(e){}

/* ---------------- estilos de cada ajuste ---------------- */
const CSS = `
html.a11y-fonte{zoom:1.2}
html.a11y-contraste,html.a11y-brilho{filter:var(--a11y-c,) var(--a11y-b,)}
html.a11y-contraste{--a11y-c:contrast(1.35) saturate(1.15)}
html.a11y-brilho{--a11y-b:brightness(.78) sepia(.08)}
html.a11y-movimento *,html.a11y-movimento *::before,html.a11y-movimento *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;animation-delay:0s!important;transition:none!important;scroll-behavior:auto!important}
html.a11y-leitura body,html.a11y-leitura body :is(p,li,label,button,a,span,td,th,h1,h2,h3,h4,input,select,textarea,div){font-family:'Atkinson Hyperlegible',Verdana,Tahoma,sans-serif!important}
html.a11y-leitura body :is(p,li,label,td,dd){line-height:1.7!important;letter-spacing:.03em!important;word-spacing:.14em!important}
html.a11y-alvos body :is(button,[role=button],a.btn,select,summary,.alt){min-height:52px!important}
html.a11y-alvos body :is(button,[role=button]){min-width:52px!important}
html.a11y-alvos body input:is([type=checkbox],[type=radio]){width:26px!important;height:26px!important}
html.a11y-foco body :focus{outline:4px solid #ffbf00!important;outline-offset:3px!important;box-shadow:0 0 0 8px #000!important}
html:not(.a11y-libras) [vw]{display:none!important}
.a11y-bt{position:fixed;left:12px;bottom:12px;z-index:2147483100;display:flex;gap:8px;font-family:'Nunito','Segoe UI',system-ui,sans-serif}
.a11y-bt button{width:52px;height:52px;border-radius:50%;border:3px solid #fff;background:#0d3b66;color:#fff;font-size:1.55rem;line-height:1;cursor:pointer;
  box-shadow:0 6px 18px rgba(0,0,0,.35);display:grid;place-items:center;padding:0}
.a11y-bt button:hover{background:#164e85}
.a11y-bt button:focus-visible{outline:4px solid #ffbf00;outline-offset:2px}
.a11y-bt .a11y-n{position:absolute;top:-4px;left:38px;background:#1f8a3b;color:#fff;border-radius:999px;font:900 .7rem/1 sans-serif;padding:3px 6px;border:2px solid #fff}
.a11y-bt [hidden]{display:none}
.a11y-ov{position:fixed;inset:0;z-index:2147483200;background:rgba(5,15,30,.7);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:22px 12px;
  font-family:'Nunito','Segoe UI',system-ui,sans-serif;color:#10213a}
.a11y-ov[hidden]{display:none}
.a11y-card{width:min(760px,100%);background:#fff;border-radius:20px;padding:20px 22px 22px;box-shadow:0 24px 60px rgba(0,0,0,.45);position:relative}
.a11y-card h2{margin:0 40px 2px 0;color:#0d3b66;font-size:1.35rem}
.a11y-card h3{margin:16px 0 6px;color:#0d3b66;font-size:1.02rem}
.a11y-card p{margin:4px 0;color:#33445c;font-weight:600;font-size:.92rem;line-height:1.45}
.a11y-x{position:absolute;top:12px;right:12px;width:44px;height:44px;border-radius:12px;border:2px solid #dbe2ea;background:#fff;font-size:1.2rem;cursor:pointer}
.a11y-grupos{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}
.a11y-grupo{border:2px solid #e3e8ef;border-radius:14px;padding:10px 12px}
.a11y-grupo legend{font-weight:900;color:#0d3b66;padding:0 4px}
.a11y-ck{display:flex;gap:10px;align-items:flex-start;padding:5px 0;font-weight:700;font-size:.92rem;cursor:pointer;line-height:1.35}
.a11y-ck input{width:22px;height:22px;flex:none;margin:0;accent-color:#1f8a3b}
.a11y-aj{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}
.a11y-aj label{display:flex;gap:10px;align-items:center;border:2px solid #e3e8ef;border-radius:12px;padding:9px 10px;font-weight:800;font-size:.9rem;cursor:pointer}
.a11y-aj label:has(input:checked){border-color:#1f8a3b;background:#e8f5ec}
.a11y-aj input{width:22px;height:22px;accent-color:#1f8a3b;flex:none;margin:0}
.a11y-pcd{background:#f6f8fb;border-radius:14px;padding:12px 14px;margin-top:6px}
.a11y-acoes{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;margin-top:16px}
.a11y-acoes button{min-height:48px;padding:0 18px;border-radius:12px;border:2px solid #0d3b66;background:#fff;color:#0d3b66;font-weight:800;font-size:.95rem;font-family:inherit;cursor:pointer}
.a11y-acoes button.pri{background:#1f8a3b;border-color:#1f8a3b;color:#fff}
.a11y-msg{font-weight:800;color:#1f6b33;min-height:1.2em}
.a11y-leg{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483150;max-width:min(92vw,640px);background:#111;color:#fff;border:3px solid #ffbf00;
  border-radius:14px;padding:10px 16px;font:800 1.05rem 'Nunito','Segoe UI',system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4);text-align:center}
.a11y-leg[hidden]{display:none}
.a11y-flash{position:fixed;inset:0;z-index:2147483140;pointer-events:none;border:10px solid #ffbf00;opacity:0;transition:opacity .2s}
.a11y-flash.on{opacity:1}
html.a11y-movimento .a11y-flash{transition:none}
@media print{.a11y-bt,.a11y-leg,.a11y-flash,[vw]{display:none!important}}
`;

const raiz = document.documentElement;
let fonteCarregada = false, librasCarregada = false, btBox = null, ov = null, legEl = null, flashEl = null, legT = null;

function aplicar(){
  if (!document.getElementById("a11yCss")){ const st = document.createElement("style"); st.id = "a11yCss"; st.textContent = CSS; (document.head || raiz).appendChild(st); }
  AJUSTES.forEach(([k]) => raiz.classList.toggle("a11y-" + k, estado.ajustes.includes(k)));
  if (estado.ajustes.includes("leitura") && !fonteCarregada){
    fonteCarregada = true;
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap";
    document.head.appendChild(l);
  }
  if (estado.ajustes.includes("libras")) quandoPronto(carregarLibras);
  quandoPronto(pintarBotao);
  document.dispatchEvent(new CustomEvent("geptec:a11y", { detail: { ajustes: estado.ajustes.slice() } }));
}
function quandoPronto(fn){ if (document.body) fn(); else document.addEventListener("DOMContentLoaded", fn, { once: true }); }

/* VLibras: tradutor oficial do governo federal para Libras (vlibras.gov.br) */
function carregarLibras(){
  if (librasCarregada) return; librasCarregada = true;
  const d = document.createElement("div");
  d.setAttribute("vw", ""); d.className = "enabled";
  d.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
  document.body.appendChild(d);
  const s = document.createElement("script");
  s.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
  s.onload = () => {
    try {
      new window.VLibras.Widget("https://vlibras.gov.br/app");
      // o widget começa no "load" da página; se ela já carregou, dispara a inicialização dele
      if (document.readyState === "complete" && typeof window.onload === "function") window.onload();
    } catch(e){}
  };
  document.head.appendChild(s);
}

function guardar(){ try { localStorage.setItem(CHAVE, JSON.stringify({ necessidades: estado.necessidades, ajustes: estado.ajustes })); } catch(e){} }

/* ---------------- leitura em voz alta, legendas e alertas visuais ---------------- */
function ler(txt){
  if (!("speechSynthesis" in window)) return false;
  speechSynthesis.cancel();
  const t = String(txt || "").replace(/\s+/g, " ").trim().slice(0, 4000);
  if (!t) return false;
  const u = new SpeechSynthesisUtterance(t);
  u.lang = "pt-BR"; u.rate = .95;
  const v = speechSynthesis.getVoices().find(x => /^pt[-_]BR/i.test(x.lang)) || speechSynthesis.getVoices().find(x => /^pt/i.test(x.lang));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
  return true;
}
function textoDaTela(){
  const sel = String(window.getSelection ? window.getSelection() : "").trim();
  if (sel) return sel;
  // o que está à frente: janela aberta (modal) ou a página
  const abertos = [...document.querySelectorAll('[role="dialog"],[aria-modal="true"],.gk-modal.open,dialog[open]')]
    .filter(el => el.offsetParent !== null || getComputedStyle(el).position === "fixed")
    .filter(el => !el.closest(".a11y-ov") && getComputedStyle(el).display !== "none" && !el.hidden);
  const alvo = abertos.pop() || document.querySelector("main") || document.body;
  const c = alvo.cloneNode(true);
  c.querySelectorAll("script,style,noscript,[hidden],[aria-hidden='true'],.a11y-bt,.a11y-ov,[vw],svg").forEach(e => e.remove());
  return c.innerText || c.textContent || "";
}
function legenda(txt){
  if (!estado.ajustes.includes("legendas") || !txt) return;
  quandoPronto(() => {
    if (!legEl){
      legEl = document.createElement("div"); legEl.className = "a11y-leg"; legEl.setAttribute("role", "status"); legEl.setAttribute("aria-live", "polite");
      flashEl = document.createElement("div"); flashEl.className = "a11y-flash"; flashEl.setAttribute("aria-hidden", "true");
      document.body.append(legEl, flashEl);
    }
    legEl.textContent = txt; legEl.hidden = false;
    flashEl.classList.add("on"); setTimeout(() => flashEl.classList.remove("on"), 450);
    clearTimeout(legT); legT = setTimeout(() => { legEl.hidden = true; }, 2600);
  });
}

/* ---------------- formulário (usado no painel ♿ e no cadastro do auth.js) ---------------- */
function htmlNecessidades(px, sel){
  return `<div class="a11y-grupos">${NECESSIDADES.map(g => `<fieldset class="a11y-grupo"><legend>${g.g}</legend>
    ${g.itens.map(([k, t]) => `<label class="a11y-ck"><input type="checkbox" data-nec="${k}" ${sel.includes(k) ? "checked" : ""}> ${esc(t)}</label>`).join("")}
  </fieldset>`).join("")}</div>`;
}
function htmlPcd(px, sel, consentiu){
  return `<div class="a11y-pcd">
    <p><b>Tipo de deficiência (opcional).</b> Serve só para o GEPTEC acompanhar a inclusão na pesquisa. Não é preciso informar para receber as adaptações.</p>
    ${PCD.map(([k, t]) => `<label class="a11y-ck"><input type="checkbox" data-pcd="${k}" ${sel.includes(k) ? "checked" : ""}> ${esc(t)}</label>`).join("")}
    <label class="a11y-ck" style="margin-top:6px"><input type="checkbox" data-pcdok ${consentiu ? "checked" : ""}>
      <span>Autorizo o GEPTEC/IFAL Campus Batalha a guardar esta informação (dado sensível, LGPD art. 11) apenas para ensino e pesquisa. Ela só aparece para a coordenação do grupo, nunca para outros alunos. Se tenho menos de 18 anos, meu responsável está ciente. Posso apagar quando quiser no botão ♿.</span></label>
  </div>`;
}
function lerForm(raizForm){
  const marc = sel => [...raizForm.querySelectorAll(sel)].filter(i => i.checked);
  let pcd = marc("[data-pcd]").map(i => i.dataset.pcd);
  if (pcd.includes("nao_informar") && pcd.length > 1) pcd = pcd.filter(k => k !== "nao_informar");
  const okEl = raizForm.querySelector("[data-pcdok]");
  return { necessidades: marc("[data-nec]").map(i => i.dataset.nec), ajustes: marc("[data-aj]").map(i => i.dataset.aj),
           pcd, pcd_consentimento: !!(okEl && okEl.checked) };
}

/* ---------------- botão ♿ e painel ---------------- */
function pintarBotao(){
  if (!btBox){
    btBox = document.createElement("div"); btBox.className = "a11y-bt";
    btBox.innerHTML = `<button type="button" id="a11yAbrir" aria-label="Acessibilidade: adaptar o jogo para você" title="Acessibilidade">♿</button><span class="a11y-n" id="a11yN" hidden></span>
      <button type="button" id="a11yLer" aria-label="Ler esta tela em voz alta" title="Ler em voz alta (selecione um texto para ler só ele)" hidden>🔊</button>`;
    document.body.appendChild(btBox);
    btBox.querySelector("#a11yAbrir").onclick = abrirPainel;
    btBox.querySelector("#a11yLer").onclick = () => {
      if (window.speechSynthesis && speechSynthesis.speaking){ speechSynthesis.cancel(); return; }
      if (!ler(textoDaTela())) alert("Este navegador não tem leitura em voz alta.");
    };
  }
  const n = estado.ajustes.length, nEl = btBox.querySelector("#a11yN");
  nEl.hidden = !n; nEl.textContent = n;
  btBox.querySelector("#a11yLer").hidden = !estado.ajustes.includes("voz");
}

function abrirPainel(){
  if (!ov){
    ov = document.createElement("div"); ov.className = "a11y-ov"; ov.hidden = true;
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-labelledby", "a11yTit");
    document.body.appendChild(ov);
    ov.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
    ov.addEventListener("click", e => { if (e.target === ov) fechar(); });
  }
  const conta = contaUsuario(), logado = !!conta;
  const pcdAtual = logado ? (conta.acessibilidade || {}).pcd || [] : [];
  ov.innerHTML = `<div class="a11y-card">
    <button type="button" class="a11y-x" data-fechar aria-label="Fechar">✕</button>
    <h2 id="a11yTit">♿ Como podemos adaptar o jogo para você?</h2>
    <p>Marque o que ajuda você. Os ajustes ligam sozinhos e você pode mudar qualquer um. Vale para todos os jogos do GEPTEC${logado ? " e fica salvo na sua conta" : ""}.</p>
    <h3>1. O que ajuda você a jogar?</h3>
    ${htmlNecessidades("p", estado.necessidades)}
    <h3>2. Ajustes ligados</h3>
    <div class="a11y-aj">${AJUSTES.map(([k, ic, t]) => `<label><input type="checkbox" data-aj="${k}" ${estado.ajustes.includes(k) ? "checked" : ""}><span aria-hidden="true">${ic}</span> ${esc(t)}</label>`).join("")}</div>
    ${logado ? `<h3>3. Tipo de deficiência (opcional)</h3>${htmlPcd("p", pcdAtual, pcdAtual.length > 0 && !pcdAtual.includes("nao_informar"))}` : ""}
    <div class="a11y-acoes">
      <span class="a11y-msg" id="a11yMsg" role="status" aria-live="polite"></span>
      <button type="button" data-ler>🔊 Ler esta janela</button>
      <button type="button" data-limpar>Desligar tudo</button>
      <button type="button" class="pri" data-salvar>Salvar e fechar</button>
    </div>
  </div>`;
  let mexeuPcd = false;
  ov.querySelectorAll("[data-nec]").forEach(i => i.addEventListener("change", () => {
    // marcar uma necessidade liga os ajustes dela; desmarcar desliga os que nenhuma outra pede
    const f = lerForm(ov), antes = derivar(estado.necessidades), agora = derivar(f.necessidades);
    ov.querySelectorAll("[data-aj]").forEach(cb => {
      const k = cb.dataset.aj;
      if (agora.includes(k)) cb.checked = true;
      else if (antes.includes(k) && !agora.includes(k)) cb.checked = false;
    });
    estado.necessidades = f.necessidades;
    previa();
  }));
  ov.querySelectorAll("[data-aj]").forEach(i => i.addEventListener("change", previa));
  ov.querySelectorAll("[data-pcd],[data-pcdok]").forEach(i => i.addEventListener("change", () => { mexeuPcd = true; }));
  function previa(){ estado.ajustes = lerForm(ov).ajustes; aplicar(); }
  ov.querySelector("[data-ler]").onclick = () => ler(ov.querySelector(".a11y-card").innerText);
  ov.querySelector("[data-limpar]").onclick = () => {
    ov.querySelectorAll("[data-nec],[data-aj]").forEach(cb => { cb.checked = false; });
    estado.necessidades = []; previa();
  };
  ov.querySelector("[data-fechar]").onclick = fechar;
  ov.querySelector("[data-salvar]").onclick = async () => {
    const f = lerForm(ov), msg = ov.querySelector("#a11yMsg");
    if (mexeuPcd && f.pcd.length && !f.pcd.includes("nao_informar") && !f.pcd_consentimento){
      msg.style.color = "#b42318"; msg.textContent = "Para guardar o tipo de deficiência, marque a autorização (ou desmarque os tipos)."; return;
    }
    estado.necessidades = f.necessidades; estado.ajustes = f.ajustes; guardar(); aplicar();
    const corpo = { necessidades: f.necessidades, ajustes: f.ajustes };
    if (mexeuPcd){ corpo.pcd = f.pcd; corpo.pcd_consentimento = f.pcd_consentimento; }
    const ok = await salvarNaConta(corpo);
    if (ok === false){ msg.style.color = "#b42318"; msg.textContent = "Salvo neste aparelho, mas não na sua conta (sem conexão). Tente de novo depois."; return; }
    fechar();
  };
  ov.hidden = false;
  setTimeout(() => { const p = ov.querySelector("input"); if (p) p.focus(); }, 30);
}
function fechar(){ if (ov){ ov.hidden = true; } const b = document.getElementById("a11yAbrir"); if (b) b.focus(); }

/* Conta logada: a do auth.js (jogos) ou, nas páginas sem auth.js (site do GEPTEC), a sessão que já existe no navegador */
let usuarioProprio = null;
const contaUsuario = () => (window.GEPTEC_AUTH && window.GEPTEC_AUTH.usuario) || usuarioProprio;

/* grava na conta (se o aluno estiver logado). Retorna true/false, ou null se não está logado. */
async function salvarNaConta(corpo){
  const conta = contaUsuario();
  if (!conta) return null;
  try {
    const r = await fetch(new URL("api/acessibilidade.php", BASE).href, { method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && String(j.success) === "true"){ if (j.usuario) { conta.acessibilidade = j.usuario.acessibilidade; } return true; }
  } catch(e){}
  return false;
}

/* auth.js chama quando o aluno entra: o que está na conta vale; se a conta ainda não tem nada, leva o que foi escolhido aqui */
function doUsuario(u){
  const a = (u && u.acessibilidade) || {};
  if ((a.necessidades && a.necessidades.length) || (a.ajustes && a.ajustes.length)){
    estado.necessidades = a.necessidades || []; estado.ajustes = a.ajustes || [];
    guardar(); aplicar();
  } else if (estado.ajustes.length || estado.necessidades.length){
    salvarNaConta({ necessidades: estado.necessidades, ajustes: estado.ajustes });
  }
}

window.GEPTEC_A11Y = {
  get ajustes(){ return estado.ajustes.slice(); },
  get necessidades(){ return estado.necessidades.slice(); },
  tem: k => estado.ajustes.includes(k),
  fatorTempo: () => estado.ajustes.includes("tempo") ? 1.5 : 1,
  ler, legenda, abrir: abrirPainel,
  definir(nec, aj){ estado.necessidades = nec || []; estado.ajustes = aj || derivar(estado.necessidades); guardar(); aplicar(); },
  derivar, doUsuario, htmlNecessidades, htmlPcd, lerForm,
  NECESSIDADES, AJUSTES, PCD, NOMES_AJUSTE, NOMES_PCD, NOMES_NEC, ICONE_AJUSTE
};
aplicar();

/* Páginas sem auth.js (site do GEPTEC, formulário, redefinir senha): se a pessoa já entrou num jogo
   neste navegador, usa as adaptações da conta dela e salva nela; senão, as escolhas ficam neste aparelho. */
quandoPronto(() => setTimeout(async () => {
  if (window.GEPTEC_AUTH) return;
  try {
    const r = await fetch(new URL("api/me.php", BASE).href, { credentials: "same-origin", headers: { "Accept": "application/json" } });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.usuario){ usuarioProprio = j.usuario; doUsuario(j.usuario); }
  } catch(e){}
}, 0));
})();
