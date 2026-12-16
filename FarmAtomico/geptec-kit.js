/* =========================================================
   GEPTEC KIT · faixa institucional + regras + autoavaliação
   GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência
   IFAL Campus Batalha
   ---------------------------------------------------------
   Uso:
     <div id="gkBar"></div>   (onde a faixa com as logos deve aparecer)
     <script src="geptec-kit.js"></script>
     GEPTEC.init({ jogo, cor, semLinksTopo (true = sem Acessos/Contato na faixa), linhas:[[1,"Nome da linha"],...], regras:{...}, itens:[...], stats:()=>[[rótulo,valor]], detalhe:()=>texto,
                   respostas:()=>["resposta 1", "resposta 2", ...] })   // respostas: lista do que o aluno respondeu, vai no e-mail
   Login obrigatório: ../auth.js. A autoavaliação vai para ../api/autoavaliacao.php
   (grava no banco para o painel do admin e manda e-mail via PHPMailer). O destinatário e a
   senha SMTP ficam no config.php do servidor, nunca aqui.
   ========================================================= */
(function(){
const EMAIL_PROFESSOR = "ayrton.nascimento@institutoidv.org"; // só para "Abrir no meu e-mail"
// Com login (../auth.js carregado), o envio vai para ../api/autoavaliacao.php,
// que grava no banco (painel do administrador) e manda o e-mail.
const FORM_ENDPOINT = "../api/autoavaliacao.php";
const HUMOR = ["😄 Confiante", "🙂 Tranquilo(a)", "😐 Mais ou menos", "😟 Com dificuldade", "😵 Perdido(a)"];

const CSS = `
.gk-bar{display:flex;align-items:center;justify-content:space-between;gap:10px 22px;flex-wrap:wrap;background:#fff;border-radius:16px;padding:8px 18px;box-shadow:0 8px 22px rgba(0,0,0,.18);color:#14324f;font-family:var(--gk-font)}
.gk-bar img{height:80px;width:auto;display:block}
.gk-bar .gk-txt{flex:1 1 220px;text-align:center;font-weight:700;font-size:.86rem;line-height:1.3}
.gk-bar .gk-txt b{display:block;font-size:1rem;color:#1f8a3b;font-weight:800}
.gk-lines{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:6px}
.gk-line{display:inline-flex;align-items:center;gap:6px;background:#eef6f0;border:1px solid #cfe7d6;color:#14324f;border-radius:999px;padding:2px 10px 2px 3px;font-size:.76rem;font-weight:800}
.gk-line em{font-style:normal;background:#1f8a3b;color:#fff;border-radius:999px;padding:1px 8px;font-weight:900;font-size:.7rem}
.gk-bar .gk-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.gk-btn{min-height:40px;padding:0 14px;border-radius:12px;border:2px solid var(--gk-cor);background:#fff;color:var(--gk-cor-ink2);font:800 .88rem var(--gk-font);cursor:pointer;white-space:nowrap}
.gk-btn:hover{background:var(--gk-soft)}
.gk-link{display:inline-flex;align-items:center;min-height:40px;padding:0 10px;color:#14324f;font:800 .95rem var(--gk-font);text-decoration:none;border-radius:10px}
.gk-link:hover{color:#1f8a3b;background:var(--gk-soft)}
.gk-link:focus-visible{outline:3px solid var(--gk-cor);outline-offset:2px}
.gk-btn.fill{background:var(--gk-cor);color:var(--gk-cor-ink)}
.gk-btn:focus-visible{outline:3px solid var(--gk-cor);outline-offset:2px}
@media(max-width:700px){.gk-bar{justify-content:center}.gk-bar img{height:56px}.gk-bar .gk-txt{order:3;flex-basis:100%}.gk-bar .gk-acts{order:4;flex-basis:100%}}
.gk-modal{position:fixed;inset:0;z-index:9999;display:none;align-items:flex-start;justify-content:center;padding:28px 14px;background:rgba(10,18,30,.62);backdrop-filter:blur(3px);overflow-y:auto;font-family:var(--gk-font)}
.gk-modal.open{display:flex}
.gk-card{position:relative;width:min(780px,100%);background:#fff;color:#1d2b3a;border-radius:22px;padding:24px 24px 22px;box-shadow:0 24px 60px rgba(0,0,0,.4);animation:gkIn .25s ease-out}
@keyframes gkIn{from{transform:translateY(14px);opacity:0}}
@media(prefers-reduced-motion:reduce){.gk-card{animation:none}}
.gk-card h2{font:800 1.55rem/1.15 var(--gk-title);text-align:center;margin:4px 0 6px;color:#14324f}
.gk-lead{text-align:center;color:#5b6b7c;font-weight:600;margin:0 0 14px;font-size:.95rem}
.gk-x{position:absolute;top:12px;right:12px;width:38px;height:38px;border-radius:50%;border:0;background:#eef2f6;font-size:1rem;cursor:pointer;color:#14324f}
.gk-x:hover{background:#dde4ec}
.gk-logos{display:flex;justify-content:center;align-items:center;gap:22px;margin-bottom:6px}
.gk-logos img{height:74px;width:auto}
.gk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media(max-width:620px){.gk-grid{grid-template-columns:minmax(0,1fr)}.gk-logos img{height:56px}}
.gk-box{background:var(--gk-soft);border:1px solid #e1e7ee;border-radius:14px;padding:12px 14px}
.gk-box.wide{grid-column:1/-1}
.gk-box h3{font:800 1.02rem var(--gk-title);color:var(--gk-cor-ink2);margin:0 0 6px}
.gk-box ol,.gk-box ul{padding-left:18px;margin:0}
.gk-box li,.gk-box p{font-size:.9rem;line-height:1.45;color:#33445c;margin:3px 0}
.gk-box table{width:100%;border-collapse:collapse;font-size:.9rem}
.gk-box td{padding:5px 6px;border-bottom:1px dashed #d5dde6;color:#33445c}
.gk-box td:last-child{text-align:right;font-weight:800;white-space:nowrap;color:#14324f}
.gk-agree{display:flex;align-items:center;gap:10px;justify-content:center;margin-top:16px;font-weight:800;cursor:pointer;user-select:none}
.gk-agree input{width:22px;height:22px;accent-color:var(--gk-cor)}
.gk-go{display:block;margin:14px auto 0;min-height:52px;padding:0 28px;border:0;border-radius:14px;background:var(--gk-cor);color:var(--gk-cor-ink);font:800 1.08rem var(--gk-font);cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.25)}
.gk-go:disabled{background:#c3ccd6;color:#fff;box-shadow:0 5px 0 #a5b0bc;cursor:not-allowed}
.gk-fields{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:10px}
@media(max-width:560px){.gk-fields{grid-template-columns:minmax(0,1fr)}}
.gk-fld label{display:block;font-weight:800;font-size:.85rem;color:#14324f;margin-bottom:4px}
.gk-fld input,.gk-fld textarea{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:2px solid #dbe2ea;font:600 16px var(--gk-font);color:#1d2b3a;background:#fff}
.gk-fld textarea{min-height:70px;resize:vertical}
.gk-fld input:focus,.gk-fld textarea:focus{outline:none;border-color:var(--gk-cor)}
.gk-fld.err input{border-color:#d93636}
.gk-sec{font:800 1rem var(--gk-title);color:var(--gk-cor-ink2);margin:18px 0 6px;padding-top:12px;border-top:2px solid #eef2f6}
.gk-legend{display:flex;justify-content:space-between;font-size:.76rem;font-weight:800;color:#6b7a8a;margin-bottom:2px}
.gk-lk{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px dashed #e1e7ee}
.gk-lk p{margin:0;font-weight:600;font-size:.9rem;line-height:1.35}
.gk-lk.err p{color:#d93636}
.gk-opts{display:flex;gap:5px}
@media(max-width:560px){.gk-lk{grid-template-columns:minmax(0,1fr)}}
.gk-chip{min-width:38px;height:38px;padding:0 10px;border-radius:10px;border:2px solid #dbe2ea;background:#fff;font:800 .9rem var(--gk-font);color:#14324f;cursor:pointer}
.gk-chip:hover{border-color:var(--gk-cor)}
.gk-chip.sel{background:var(--gk-cor);border-color:var(--gk-cor);color:var(--gk-cor-ink)}
.gk-mood{display:flex;gap:6px;flex-wrap:wrap}
.gk-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px}
.gk-stats div{background:var(--gk-soft);border:1px solid #e1e7ee;border-radius:12px;padding:8px;text-align:center}
.gk-stats b{display:block;font:800 1.25rem var(--gk-title);color:#14324f}
.gk-stats span{font-size:.72rem;font-weight:800;color:#6b7a8a}
.gk-send{width:100%;margin-top:16px;border:0;border-radius:14px;padding:14px;font:800 1.05rem var(--gk-font);color:#fff;background:#1f9d55;box-shadow:0 5px 0 #157a40;cursor:pointer}
.gk-send:disabled{background:#b7c2d1;box-shadow:0 5px 0 #97a3b4;cursor:wait}
.gk-msg{margin-top:12px;border-radius:12px;padding:10px 12px;font-weight:600;font-size:.92rem}
.gk-msg.ok{background:#e8f8ee;border:2px solid #a7e3bd}
.gk-msg.bad{background:#fdecec;border:2px solid #f3b1b1}
.gk-msg.info{background:#eef4ff;border:2px solid #c9dafb}
.gk-msg button{margin-top:8px;border:2px solid #dbe2ea;background:#fff;border-radius:10px;padding:7px 12px;font:800 .88rem var(--gk-font);cursor:pointer}
.gk-msg a{color:#14324f;font-weight:800}
.gk-credit{display:block;margin-top:6px;font-size:.82rem;opacity:.85}
`;

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let C = null, aceitou = false, ultimoFoco = null;
const auto = { likert:[], humor:"", enviado:false };

function abrir(id){ ultimoFoco = document.activeElement; $(id).classList.add("open"); document.body.style.overflow = "hidden"; }
function fechar(id){
  const m = $(id); if (!m || !m.classList.contains("open")) return;
  m.classList.remove("open");
  if (!document.querySelector(".gk-modal.open")) document.body.style.overflow = "";
  if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
}

const linhasLista = () => C.linhas || [];
const linhasTexto = () => linhasLista().map(([n,t]) => `Linha ${n} – ${t}`).join(" · ");
const linhasHtml = () => linhasLista().length
  ? `<div class="gk-lines" aria-label="Linhas de Pesquisa">${linhasLista().map(([n,t]) => `<span class="gk-line"><em>Linha ${esc(n)}</em>${esc(t)}</span>`).join("")}</div>`
  : "";

function montar(){
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  const raiz = document.documentElement.style;
  raiz.setProperty("--gk-cor", C.cor || "#1f8a3b");
  raiz.setProperty("--gk-cor-ink", C.corTexto || "#fff");
  raiz.setProperty("--gk-cor-ink2", C.corTitulo || C.cor || "#14324f");
  raiz.setProperty("--gk-soft", C.corSuave || "#f4f7fa");
  raiz.setProperty("--gk-font", C.fonte || "system-ui,sans-serif");
  raiz.setProperty("--gk-title", C.fonteTitulo || C.fonte || "system-ui,sans-serif");

  const bar = $("gkBar");
  if (bar){
    bar.className = "gk-bar";
    bar.innerHTML = `
      <img src="img/ifal-horizontal.png" alt="Instituto Federal de Alagoas – Campus Batalha">
      <div class="gk-txt"><b>${esc(C.subtitulo || "Projeto de ensino")}</b>GEPTEC · IFAL Campus Batalha${linhasHtml()}</div>
      <img src="img/geptec-horizontal.png" alt="GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência">
      <div class="gk-acts">
        ${C.semLinksTopo ? "" : `<a class="gk-link" href="acessos.html">Acessos</a>
        <a class="gk-link" href="validacao.html" title="Validação dos Produtos Educacionais">Validação</a>
        <a class="gk-link" href="contato.html">Contato</a>`}
        <button type="button" class="gk-btn" id="gkBtnRegras">📜 ${esc(C.regras.rotuloBotao || "Regras")}</button>
        <button type="button" class="gk-btn fill" id="gkBtnAuto">📝 Autoavaliação</button>
      </div>`;
    $("gkBtnRegras").onclick = abrirRegras;
    $("gkBtnAuto").onclick = abrirAuto;
  }
  const cred = $("gkCredit");
  if (cred){ cred.className = "gk-credit"; cred.textContent = "Realização: GEPTEC – Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência · IFAL Campus Batalha"; }

  const R = C.regras;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
  <div class="gk-modal" id="gkRegras" role="dialog" aria-modal="true" aria-labelledby="gkRegrasT">
    <div class="gk-card">
      <button type="button" class="gk-x" id="gkRegrasX" aria-label="Fechar" hidden>✕</button>
      <div class="gk-logos"><img src="img/ifal-vertical.png" alt="IFAL Campus Batalha"><img src="img/geptec-circulo.png" alt="GEPTEC"></div>
      <h2 id="gkRegrasT">${R.titulo}</h2>
      <p class="gk-lead">${R.intro || ""}</p>
      <div class="gk-grid">${R.blocos.map(b => `<div class="gk-box${b.wide ? " wide" : ""}"><h3>${b.t}</h3>${b.html}</div>`).join("")}</div>
      <label class="gk-agree"><input type="checkbox" id="gkAgree"> Li e entendi ${R.oQue || "as regras"}</label>
      <button type="button" class="gk-go" id="gkGo" disabled>${R.botao || "Entendi, vamos começar!"}</button>
    </div>
  </div>
  <div class="gk-modal" id="gkAuto" role="dialog" aria-modal="true" aria-labelledby="gkAutoT">
    <div class="gk-card">
      <button type="button" class="gk-x" data-gk-close aria-label="Fechar">✕</button>
      <h2 id="gkAutoT">📝 Autoavaliação</h2>
      <p class="gk-lead">Seja sincero(a): o que vale é a reflexão. Suas respostas e seu desempenho serão enviados ao professor.</p>
      <form id="gkForm" novalidate>
        <div class="gk-fields">
          <div class="gk-fld" id="gkFldNome"><label for="gkNome">Nome completo *</label><input id="gkNome" autocomplete="name" maxlength="80"></div>
          <div class="gk-fld" id="gkFldTurma"><label for="gkTurma">Turma *</label><input id="gkTurma" maxlength="40" placeholder="Ex.: 1º ano A"></div>
        </div>
        <div class="gk-sec">1. Como você avalia seu domínio em cada item?</div>
        <div class="gk-legend"><span>1 = ainda não consigo</span><span>5 = consigo com segurança</span></div>
        <div id="gkLikert"></div>
        <div class="gk-sec">2. Como você se sentiu?</div>
        <div class="gk-mood" id="gkMood"></div>
        <div class="gk-sec">3. Reflexão</div>
        <div class="gk-fld"><label for="gkDificil">O que foi mais difícil para você?</label><textarea id="gkDificil" maxlength="600"></textarea></div>
        <div class="gk-fld" style="margin-top:8px"><label for="gkAprendi">${esc(C.perguntaAprendi || "O que você aprendeu hoje ou quer melhorar?")}</label><textarea id="gkAprendi" maxlength="600"></textarea></div>
        <div class="gk-sec">4. Seu desempenho (enviado automaticamente)</div>
        <div class="gk-stats" id="gkStats"></div>
        <button type="submit" class="gk-send" id="gkSend">📨 Enviar autoavaliação ao professor</button>
        <div class="gk-msg" id="gkMsg" hidden></div>
      </form>
    </div>
  </div>`;
  document.body.append(...wrap.children);

  // regras
  $("gkAgree").onchange = () => { $("gkGo").disabled = !$("gkAgree").checked; };
  $("gkGo").onclick = () => {
    aceitou = true; $("gkRegrasX").hidden = false;
    if (R.lembrar){ try { localStorage.setItem(R.lembrar, "1"); } catch(e){} }
    fechar("gkRegras");
    if (C.onAceite) C.onAceite();
  };
  $("gkRegrasX").onclick = () => fechar("gkRegras");
  $("gkRegras").addEventListener("click", e => { if (e.target.id === "gkRegras" && aceitou) fechar("gkRegras"); });

  // autoavaliação
  auto.likert = Array(C.itens.length).fill(null);
  $("gkLikert").innerHTML = C.itens.map((t,i) => `
    <div class="gk-lk" id="gkLk${i}"><p>${i+1}. ${t}</p>
      <div class="gk-opts">${[1,2,3,4,5].map(v => `<button type="button" class="gk-chip" data-i="${i}" data-v="${v}" aria-label="Item ${i+1}, nota ${v}">${v}</button>`).join("")}</div>
    </div>`).join("");
  $("gkLikert").addEventListener("click", e => {
    const b = e.target.closest(".gk-chip"); if (!b) return;
    const i = +b.dataset.i, v = +b.dataset.v; auto.likert[i] = v;
    $("gkLk" + i).classList.remove("err");
    $("gkLk" + i).querySelectorAll(".gk-chip").forEach(c => c.classList.toggle("sel", +c.dataset.v === v));
  });
  $("gkMood").innerHTML = HUMOR.map(h => `<button type="button" class="gk-chip" data-h="${h}">${h}</button>`).join("");
  $("gkMood").addEventListener("click", e => {
    const b = e.target.closest(".gk-chip"); if (!b) return;
    auto.humor = b.dataset.h;
    $("gkMood").querySelectorAll(".gk-chip").forEach(c => c.classList.toggle("sel", c === b));
  });
  $("gkAuto").addEventListener("click", e => { if (e.target.id === "gkAuto" || e.target.closest("[data-gk-close]")) fechar("gkAuto"); });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if ($("gkAuto").classList.contains("open")) fechar("gkAuto");
    else if (aceitou) fechar("gkRegras");
  });
  $("gkForm").addEventListener("submit", enviar);
}

function abrirRegras(){
  $("gkAgree").checked = aceitou; $("gkGo").disabled = !aceitou;
  abrir("gkRegras");
  setTimeout(() => (aceitou ? $("gkGo") : $("gkAgree")).focus({preventScroll:true}), 60);
}
function msg(kind, html){ const m = $("gkMsg"); m.hidden = false; m.className = "gk-msg " + kind; m.innerHTML = html; }
function abrirAuto(){
  $("gkStats").innerHTML = C.stats().map(([t,v]) => `<div><b>${esc(v)}</b><span>${esc(t)}</span></div>`).join("");
  if (!auto.enviado){
    if (C.semDados && C.semDados()) msg("info", "💡 " + C.semDados());
    else $("gkMsg").hidden = true;
  }
  // nome vem da conta (login)
  const U = window.GEPTEC_AUTH && window.GEPTEC_AUTH.usuario;
  if (U && !$("gkNome").value.trim()) $("gkNome").value = U.nome;
  abrir("gkAuto");
  setTimeout(() => (auto.enviado ? $("gkSend") : ($("gkNome").value ? $("gkTurma") : $("gkNome"))).focus({preventScroll:true}), 60);
}

// versão estruturada (vai para o banco e alimenta o painel do administrador)
function montarEstrutura(){
  return {
    atividade: C.jogo, turma: $("gkTurma").value.trim(), linhas: linhasTexto(),
    itens: C.itens.map((t,i) => ({ item: t.replace(/<[^>]+>/g, ""), nota: auto.likert[i] })),
    humor: auto.humor || "", dificil: $("gkDificil").value.trim(), aprendi: $("gkAprendi").value.trim(),
    stats: C.stats().map(([t,v]) => [String(t), String(v)]),
    respostas: C.respostas ? (C.respostas() || []).filter(Boolean) : []
  };
}

function montarEnvio(){
  const nome = $("gkNome").value.trim(), turma = $("gkTurma").value.trim();
  const agora = new Date();
  const dados = {
    _subject: `Autoavaliação – ${C.jogo} – ${nome} (${turma})`,
    "Atividade": C.jogo, "Linhas de Pesquisa": linhasTexto(), "Nome": nome, "Turma": turma,
    "Data e hora": agora.toLocaleDateString("pt-BR") + " " + agora.toLocaleTimeString("pt-BR", {hour:"2-digit", minute:"2-digit"})
  };
  C.itens.forEach((t,i) => dados[`Item ${i+1}: ${t.replace(/<[^>]+>/g, "")}`] = `${auto.likert[i]} de 5`);
  dados["Média da autoavaliação"] = (auto.likert.reduce((a,v) => a + v, 0) / auto.likert.length).toFixed(1) + " de 5";
  dados["Como se sentiu"] = auto.humor || "não informado";
  dados["O que foi mais difícil"] = $("gkDificil").value.trim() || "—";
  dados["O que aprendeu / quer melhorar"] = $("gkAprendi").value.trim() || "—";
  C.stats().forEach(([t,v]) => dados[t] = v);
  if (C.detalhe) dados["Detalhes do jogo"] = C.detalhe() || "—";
  if (C.respostas){
    const lista = (C.respostas() || []).filter(Boolean);
    dados["Respostas do aluno"] = lista.length ? lista.map((t,i) => `${i+1}) ${t}`).join(" | ") : "nenhuma resposta registrada";
  }
  return dados;
}
const textoResumo = d => Object.entries(d).filter(([k]) => !k.startsWith("_")).map(([k,v]) => `${k}: ${v}`).join("\n");

async function enviar(e){
  e.preventDefault();
  if (auto.enviado) return;
  let ok = true;
  [["gkNome","gkFldNome"],["gkTurma","gkFldTurma"]].forEach(([inp,fld]) => {
    const vazio = !$(inp).value.trim(); $(fld).classList.toggle("err", vazio); if (vazio) ok = false;
  });
  auto.likert.forEach((v,i) => { $("gkLk" + i).classList.toggle("err", v === null); if (v === null) ok = false; });
  if (!ok){ msg("bad", "Preencha seu <b>nome</b>, sua <b>turma</b> e marque uma nota de 1 a 5 em <b>todos os itens</b> (destacados em vermelho)."); return; }

  const dados = montarEnvio(), btn = $("gkSend");
  btn.disabled = true; btn.textContent = "Enviando…";
  msg("info", "⏳ Enviando sua autoavaliação ao professor…");
  try {
    if (window.GEPTEC_AUTH){
      const r = await window.GEPTEC_AUTH.enviarAutoavaliacao({ dados, estrutura: montarEstrutura() });
      if (!r.ok) throw new Error(r.msg);
    } else {
      const resp = await fetch(FORM_ENDPOINT, {
        method:"POST",
        headers:{ "Content-Type":"application/json", "Accept":"application/json" },
        body: JSON.stringify(dados)
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || String(json.success) !== "true") throw new Error(json.message || ("HTTP " + resp.status));
    }
    auto.enviado = true;
    btn.textContent = "✅ Autoavaliação enviada";
    msg("ok", `✅ <b>Enviado!</b> O professor recebeu sua autoavaliação. Obrigado pela reflexão, ${esc(dados["Nome"].split(" ")[0])}! 🎉`);
    if (C.onEnvio) C.onEnvio();
  } catch (err){
    btn.disabled = false; btn.textContent = "📨 Tentar enviar de novo";
    const assunto = encodeURIComponent(dados._subject), corpo = encodeURIComponent(textoResumo(dados));
    const motivo = err.message && !/^HTTP|fetch|JSON/i.test(err.message) ? ` (${esc(err.message)})` : "";
    msg("bad", `⚠️ Não foi possível enviar agora${motivo}. Tente de novo ou use uma alternativa:<br>
      <button type="button" id="gkCopy">📋 Copiar minhas respostas</button>
      <a href="mailto:${EMAIL_PROFESSOR}?subject=${assunto}&body=${corpo}" style="margin-left:8px">✉️ Abrir no meu e-mail</a>
      <div style="margin-top:6px;font-size:.82rem">E-mail do professor: <b>${EMAIL_PROFESSOR}</b></div>`);
    $("gkCopy").onclick = async () => {
      try { await navigator.clipboard.writeText(textoResumo(dados)); $("gkCopy").textContent = "✅ Copiado!"; }
      catch(x){ $("gkCopy").textContent = "Não foi possível copiar"; }
    };
  }
}

window.GEPTEC = {
  init(cfg){
    C = cfg; montar();
    let lembrado = false;
    if (C.regras.lembrar){ try { lembrado = localStorage.getItem(C.regras.lembrar) === "1"; } catch(e){} }
    if (lembrado){ aceitou = true; $("gkRegrasX").hidden = false; }
    else abrirRegras();
  },
  regras: abrirRegras,
  autoavaliacao: abrirAuto,
  aceitou: () => aceitou
};
})();
