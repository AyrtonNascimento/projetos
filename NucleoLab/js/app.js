/* =========================================================
   NÚCLEO LAB · aplicação (roteador, sessão, topo, início e sobre)
   ========================================================= */
import { $, $$, esc, api, msgErro, num, pref, salvarPref, simples, semMovimento } from "./util.js?v=20261220b";
import { TRILHAS } from "./conteudo.js?v=20261225d";
import * as OFF from "./offline.js";

const V = "20261225e";
const main = $("#conteudo");
const S = { pronto: false, perfil: null, nivel: null, papel: "estudante", pedidoProfessor: null, trilhas: [], simUsados: [], simuladores: {},
            desafios: [], turmas: [], avaliacoes: [], respostas: { total: 0, certas: 0 }, niveis: [] };
let resolverPronto; const prontoP = new Promise(r => { resolverPronto = r; });

export const ctx = {
  S, V,
  pronto: () => prontoP,
  ir: h => { location.hash = h; },
  ehProfessor: () => S.papel === "professor" || S.papel === "admin",
  ehAdmin: () => S.papel === "admin",
  trilhaFeita: n => S.trilhas.some(t => t.trilha === n),
  simAtivo: slug => S.simuladores[slug] !== false,
  async recarregar(){
    try {
      const r = await api("eu");
      Object.assign(S, { perfil: r.perfil, nivel: r.nivel, papel: r.papel, pedidoProfessor: r.pedido_professor, trilhas: r.trilhas, simUsados: r.simuladores_usados,
        simuladores: r.simuladores, desafios: r.desafios, turmas: r.turmas, avaliacoes: r.avaliacoes, respostas: r.respostas, niveis: r.niveis, pronto: true });
      atualizarTopo();
      resolverPronto();
      document.dispatchEvent(new CustomEvent("nl:sessao"));
    } catch (e) { if (e.status !== 401) msgErro(e); }
  }
};
window.NL_CTX = ctx;
/* números que vão junto da autoavaliação do GEPTEC */
window.NL_STATS = () => S.perfil ? [["XP", num(S.perfil.xp)], ["Nível", S.nivel ? S.nivel.nome : "—"], ["Trilhas concluídas", `${S.trilhas.length} de 8`],
  ["Desafios", `${S.desafios.filter(d => d.ganha_em).length} de ${S.desafios.length}`], ["Questões respondidas", num(S.respostas.total)]] : [];

/* ---------- topo ---------- */
function atualizarTopo(){
  if (!S.perfil) return;
  $("#chipXp").innerHTML = `⚡ <b>${num(S.perfil.xp)}</b>&nbsp;XP`;
  $("#chipNivel").innerHTML = `⚛️ <span>Nv. ${S.nivel.n} · </span>${esc(S.nivel.nome)}`;
  $("#chipNivel").title = S.nivel.prox ? `Faltam ${num(S.nivel.prox - S.perfil.xp)} XP para ${S.nivel.prox_nome}` : "Nível máximo";
  $("#abaProf").hidden = !ctx.ehProfessor();
  $("#abaAdmin").hidden = !ctx.ehAdmin();
}
document.addEventListener("nl:xp", e => {
  if (!S.perfil) return;
  const antes = S.nivel && S.nivel.n;
  S.perfil.xp = e.detail.xp; if (e.detail.nivel) S.nivel = e.detail.nivel;
  atualizarTopo();
  if (antes && S.nivel.n > antes) import("./util.js?v=20261220b").then(u => u.toast(`🎉 Você subiu para o nível <b>${esc(S.nivel.nome)}</b>!`, "conquista", 6000));
});
function botaoSimples(){
  const b = $("#btSimples");
  b.setAttribute("aria-pressed", String(simples()));
  b.onclick = () => { pref.simples = !pref.simples; salvarPref(); b.setAttribute("aria-pressed", String(pref.simples)); };
}
botaoSimples();

/* ---------- roteador ---------- */
const v = `?v=${V}`;
const ROTAS = {
  inicio: () => ({ montar: montarInicio }),
  sobre: () => ({ montar: montarSobre }),
  trilhas: () => import("./trilhas.js" + v),
  glossario: () => import("./glossario.js" + v),
  laboratorios: () => import("./laboratorios.js" + v),
  xr: () => import("./xr.js" + v),
  praticar: () => import("./praticar.js" + v),
  avaliacoes: () => import("./avaliacoes.js" + v), avaliacao: () => import("./avaliacoes.js" + v), resultado: () => import("./avaliacoes.js" + v),
  painel: () => import("./estudante.js" + v),
  professor: () => import("./professor.js" + v),
  admin: () => import("./admin.js" + v)
};
const ABA = { avaliacao: "avaliacoes", resultado: "avaliacoes" };
let atual = null, seq = 0;
async function rotear(){
  const partes = (location.hash.replace(/^#\/?/, "").split("?")[0] || "inicio").split("/");
  const nome = ROTAS[partes[0]] ? partes[0] : "inicio";
  const minha = ++seq;
  if (atual && atual.desmontar) { try { atual.desmontar(); } catch (e) { console.error(e); } }
  atual = null;
  try { speechSynthesis.cancel(); } catch (e) {}
  $$(".abas a").forEach(a => a.toggleAttribute("aria-current", a.dataset.r === (ABA[nome] || nome)));
  fecharMenu();
  if (OFF.barrar(main, nome)) { main.className = "rota-" + nome; document.title = "Sem internet · NÚCLEO LAB"; return; }
  main.innerHTML = `<div class="carregando"><span class="spin" aria-hidden="true"></span> Carregando…</div>`;
  try {
    const mod = await ROTAS[nome]();
    if (minha !== seq) return;
    main.innerHTML = ""; main.className = "rota-" + nome;
    const r = await mod.montar(main, ctx, partes.slice(1).map(decodeURIComponent), nome);
    if (minha !== seq) { if (r && r.desmontar) r.desmontar(); return; }
    atual = r || null;
    const h = main.querySelector("h1"); document.title = (h ? h.textContent.trim() + " · " : "") + "NÚCLEO LAB";
    if (sessionStorage.getItem("nl_primeiro")) main.focus({ preventScroll: true }); else sessionStorage.setItem("nl_primeiro", "1");
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<section class="painel"><h1>Algo deu errado</h1><p>${esc(e.message || e)}</p><p><a class="btn" href="#/inicio">Voltar ao início</a></p></section>`;
  }
}
/* Mudou a linguagem simples: redesenha a tela atual (se ela souber). */
document.addEventListener("nl:pref", () => { if (atual && atual.redesenhar) atual.redesenhar(); });

/* ---------- início ---------- */
function montarInicio(el){
  const desenhar = () => {
    const p = S.perfil;
    const nome = p ? String(p.nome || "").split(" ")[0] : "";
    const feitas = S.trilhas.length;
    const prox = TRILHAS.find(t => !ctx.trilhaFeita(t.n)) || TRILHAS[0];
    const pend = (S.avaliacoes || []).filter(a => a.autor !== "NÚCLEO LAB" && !a.feitas);
    el.innerHTML = `
    <section class="heroi">
      <div>
        <span class="selo">⚛️ Física e Química Nuclear · Ensino Médio · BNCC e ENEM</span>
        <h1><span>NÚCLEO LAB</span></h1>
        <p class="slogan">${simples() ? "Aprenda como funciona o núcleo do átomo, a radioatividade e as usinas nucleares, com simuladores e 3D." :
          "Laboratório virtual para investigar o núcleo atômico, a radioatividade, a fissão, a fusão e a geração de energia, com rigor científico e acessibilidade."}</p>
        <p>${nome ? `Olá, <b>${esc(nome)}</b>! ` : ""}${feitas ? `Você já concluiu <b>${feitas} de 8</b> trilhas. Continue pela trilha ${prox.n}: <b>${esc(prox.titulo)}</b>.` : "Comece pela trilha 1 e avance no seu ritmo. Cada trilha concluída vale XP."}</p>
        <p class="btns"><a class="btn pri grande" href="#/trilhas/${prox.n}">🧭 ${feitas ? "Continuar a trilha" : "Começar a trilha 1"}</a>
          <a class="btn grande" href="#/laboratorios">🔬 Laboratórios</a> <a class="btn grande" href="#/xr">🧊 3D · RA · RV</a></p>
        <p class="btns" data-instalar hidden></p>
      </div>
      <div>${svgAtomo()}</div>
    </section>
    ${pend.length ? `<section class="painel quente"><h2>📋 Avaliações do seu professor</h2>
      <ul class="lista">${pend.map(a => `<li><a href="#/avaliacao/${esc(a.id)}"><b>${esc(a.titulo)}</b></a> <span class="muted">· ${esc(a.turma || "")} · ${a.n} questões${a.tempo_min ? ` · ${a.tempo_min} min` : ""}</span></li>`).join("")}</ul></section>` : ""}
    <section class="painel">
      <h2>O que você encontra aqui</h2>
      <div class="grade g3">
        ${[["#/trilhas", "🧭", "8 trilhas pedagógicas", "Estrutura do átomo, isótopos, radioatividade, fissão, fusão, usinas, aplicações e impactos."],
           ["#/laboratorios/fusao", "☀️", "Simulador de fusão D–T", "Temperatura do plasma, reatividade, critério de Lawson e os 17,6 MeV de cada reação."],
           ["#/laboratorios/fissao", "💥", "Fissão e reação em cadeia", "Barras de controle, moderador e o fator k: subcrítico, crítico ou supercrítico."],
           ["#/laboratorios/radioatividade", "☢️", "Meia-vida e blindagem", "Curva de decaimento, becquerel × gray e o que barra alfa, beta e gama."],
           ["#/laboratorios/usina", "🏭", "Usina nuclear virtual", "Do reator à tomada: energia em kWh, perdas e residências atendidas."],
           ["#/xr", "🧊", "3D, RA e RV", "Átomo, fusão, fissão e usina em 3D, na mesa (RA) ou com óculos de celular (RV)."],
           ["#/praticar", "📝", "Questões comentadas", "Sete formatos, com justificativa de cada resposta e explicação dos erros."],
           ["#/glossario", "📖", "Glossário acessível", "Termos com linguagem simples, leitura em voz alta e apoio em Libras."],
           ["#/painel", "🏅", "Desafios e medalhas", "XP, níveis e seis desafios: do átomo ao Mestre da energia nuclear."]]
          .map(([h, ic, t, d]) => `<a class="cartao link" href="${h}"><div class="ic" aria-hidden="true">${ic}</div><h3>${t}</h3><p class="muted">${d}</p></a>`).join("")}
      </div>
    </section>
    <section class="painel">
      <h2>Ciência com responsabilidade</h2>
      <p>${simples() ? "Aqui você aprende a diferença entre radiação, calor e eletricidade, e entre usar a energia nuclear para o bem (saúde, energia) e os riscos das armas nucleares." :
        "O NÚCLEO LAB distingue com cuidado radioatividade, geração de calor e geração de eletricidade, e trata os usos pacíficos da tecnologia nuclear (saúde, agricultura, indústria, energia) junto com o contexto histórico e humanitário das armas nucleares."}</p>
      ${ctx.ehProfessor() ? `<p class="btns"><a class="btn lar" href="#/professor">🧑‍🏫 Painel do professor: turmas, questões e avaliações</a></p>` :
        `<p class="dica">É professor(a)? Em <a href="#/painel">Meu painel</a> você pede o perfil de professor para criar turmas, questões e avaliações.</p>`}
    </section>`;
    OFF.preencher(el.querySelector("[data-instalar]"));
  };
  desenhar();
  const f = () => desenhar();
  document.addEventListener("nl:sessao", f);
  return { desmontar(){ document.removeEventListener("nl:sessao", f); }, redesenhar: desenhar };
}
function svgAtomo(){
  const orb = (r, cls, cor) => `<g class="orb ${cls}"><ellipse cx="160" cy="160" rx="140" ry="52" fill="none" stroke="${cor}" stroke-width="3" opacity=".8" transform="rotate(${r} 160 160)"/><circle cx="${160 + 140 * Math.cos(r * Math.PI / 180)}" cy="${160 + 140 * Math.sin(r * Math.PI / 180)}" r="8" fill="#7fe6f8"/></g>`;
  const nuc = [[150, 150, "#fb7185"], [170, 150, "#94a3b8"], [160, 166, "#fb7185"], [146, 168, "#94a3b8"], [174, 168, "#fb7185"], [160, 140, "#94a3b8"]];
  return `<svg class="atomo-svg" viewBox="0 0 320 320" role="img" aria-label="Ilustração de um átomo: núcleo com prótons e nêutrons no centro e elétrons em órbitas">
    <defs><radialGradient id="brilhoN"><stop offset="0" stop-color="#fb923c" stop-opacity=".7"/><stop offset="1" stop-color="#fb923c" stop-opacity="0"/></radialGradient></defs>
    <circle cx="160" cy="160" r="60" fill="url(#brilhoN)"/>
    ${orb(0, "", "#38d5f0")}${orb(60, "b", "#7fe6f8")}${orb(120, "", "#38d5f0")}
    ${nuc.map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" stroke="#071326" stroke-width="1.5"/>`).join("")}
  </svg>`;
}

/* ---------- sobre ---------- */
function montarSobre(el){
  el.innerHTML = `
  <section class="painel">
    <h1>Sobre o NÚCLEO LAB</h1>
    <p>O NÚCLEO LAB é um laboratório virtual de física e química nuclear para o Ensino Médio, alinhado à BNCC (competência específica 1 e 3 de Ciências da Natureza) e às matrizes do ENEM.
      Foi desenvolvido no <b>GEPTEC</b> (Grupo de Estudos e Pesquisas em Tecnologia, Educação e Ciência) do <b>IFAL Campus Batalha</b>.</p>
    <h2>Linhas de Pesquisa</h2>
    <ul class="lista">
      <li><b>Linha 1 – Tecnologias Educacionais e Jogos:</b> simuladores interativos, ambientes 3D com RA e RV, gamificação (XP, níveis e desafios) e acessibilidade.</li>
      <li><b>Linha 3 – Experimentação Científica e Tecnológica:</b> laboratórios virtuais investigativos (meia-vida, blindagem, reação em cadeia, plasma, balanço energético) e situações-problema.</li>
      <li><b>Linha 4 – Recursos Didáticos e Inovação Pedagógica:</b> trilhas com objetivos, exemplos resolvidos e referências, banco de questões comentadas, glossário acessível e painel de acompanhamento do professor.</li>
    </ul>
    <h2>Como os simuladores calculam</h2>
    <ul class="lista">
      <li><b>Meia-vida:</b> N(t) = N₀·(1/2)<sup>t/T½</sup> e atividade A = λN, com λ = ln 2 / T½.</li>
      <li><b>Fissão:</b> modelo didático de gerações de nêutrons, com 2,43 nêutrons por fissão e probabilidade de nova fissão que depende do moderador, do enriquecimento e das barras de controle; 200 MeV por fissão.</li>
      <li><b>Fusão D–T:</b> reatividade ⟨σv⟩ de referência (Bosch e Hale, 1992), taxa de reações (n/2)²⟨σv⟩ e produto triplo de Lawson n·T·τ ≥ 3 × 10²¹ keV·s/m³.</li>
      <li><b>Usina:</b> E = P·Δt, potência térmica P/η, perdas na transmissão e consumo médio residencial; fator de capacidade de 100% no período.</li>
    </ul>
    <p class="dica">São aproximações didáticas: os valores reais variam com o projeto do reator, o combustível e as condições de operação.</p>
    <h2>Acessibilidade</h2>
    <p>Botão ♿ (texto maior, alto contraste, leitura em voz alta, VLibras, legendas, menos movimento, alvos maiores e mais tempo nos cronômetros), botão <b>Linguagem simples</b>, navegação completa pelo teclado,
      descrições textuais de todas as animações e alternativa 2D para quem não usa 3D. Referências: LBI (Lei 13.146/2015), eMAG, WCAG 2.2 e Desenho Universal para a Aprendizagem.</p>
    <h2>Privacidade (LGPD)</h2>
    <p>O login é o mesmo dos jogos do GEPTEC. Guardamos apenas o necessário para o estudo: XP, trilhas concluídas, uso dos simuladores, respostas e turmas.
      O professor vê o progresso dos estudantes das turmas dele; as adaptações de acessibilidade aparecem para ele só como ajustes (nunca o tipo de deficiência).
      A câmera usada na Realidade Aumentada fica só no seu aparelho: nada é gravado nem enviado.</p>
    <h2>Referências principais</h2>
    <ul class="lista">
      <li>BRASIL. Base Nacional Comum Curricular. Ministério da Educação, 2018.</li>
      <li>CNEN. Norma CNEN NN 3.01: Diretrizes Básicas de Proteção Radiológica.</li>
      <li>BOSCH, H.-S.; HALE, G. M. Improved formulas for fusion cross-sections and thermal reactivities. <i>Nuclear Fusion</i>, 32(4), 1992.</li>
      <li>LAMARSH, J. R.; BARATTA, A. J. <i>Introduction to Nuclear Engineering</i>. Prentice Hall.</li>
      <li>ELETRONUCLEAR. Central Nuclear Almirante Álvaro Alberto.</li>
    </ul>
  </section>`;
}

/* ---------- fundo (partículas suaves; desligado com "menos movimento") ---------- */
let rafFundo = 0;
function fundo(){
  cancelAnimationFrame(rafFundo);
  const cv = $("#fundoNucleo"); if (!cv) return;
  const g = cv.getContext("2d");
  if (semMovimento()) { g.clearRect(0, 0, cv.width, cv.height); return; }
  const P = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, vx: (Math.random() - .5) * .0004, vy: -.0002 - Math.random() * .0004, c: Math.random() < .25 ? "251,146,60" : "56,213,240" }));
  const passo = () => {
    cv.width = innerWidth; cv.height = innerHeight;
    for (const p of P) {
      p.x += p.vx; p.y += p.vy; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      g.beginPath(); g.arc(p.x * cv.width, p.y * cv.height, p.r, 0, 7);
      g.fillStyle = `rgba(${p.c},.75)`; g.shadowColor = `rgb(${p.c})`; g.shadowBlur = 8; g.fill();
    }
    rafFundo = requestAnimationFrame(passo);
  };
  passo();
}
document.addEventListener("geptec:a11y", fundo);

/* ---------- menu (no celular vira botão ☰) ---------- */
function fecharMenu(){ const t = $(".app-topo"), b = $("#menuBtn"); if (t) t.classList.remove("menu-aberto"); if (b) { b.setAttribute("aria-expanded", "false"); b.textContent = "☰ Menu"; } }
(() => {
  const b = $("#menuBtn"); if (!b) return;
  b.addEventListener("click", () => {
    const aberto = $(".app-topo").classList.toggle("menu-aberto");
    b.setAttribute("aria-expanded", String(aberto)); b.textContent = aberto ? "✕ Fechar" : "☰ Menu";
    if (aberto) { const a = $(".abas a[aria-current]") || $(".abas a"); if (a) a.focus(); }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && $(".app-topo").classList.contains("menu-aberto")) { fecharMenu(); b.focus(); } });
})();

/* ---------- partida ---------- */
fundo();
OFF.iniciar($("#offAviso"));
window.addEventListener("hashchange", rotear);
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#/"]');
  if (a && !a.target && a.getAttribute("href") === location.hash && !e.ctrlKey && !e.metaKey) { e.preventDefault(); rotear(); }
});
rotear();
if (window.GEPTEC_AUTH) GEPTEC_AUTH.pronto(() => ctx.recarregar());
