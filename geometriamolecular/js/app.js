/* =========================================================
   GeoMol Quest · aplicação (roteador, sessão e início)
   Ambientes: #/ra · #/laboratorio · #/construtor · #/biblioteca · #/arena · #/salas
   Espaços:   #/estudante · #/professor · #/sobre
   ========================================================= */
import { $, $$, esc, api, msgErro, toast, NIVEIS, dialogo } from "./util.js";
import { G, nivelDe, CAPITULOS } from "./gamificacao.js";
import { TEXTOS_INICIO, CARTOES_INICIO } from "./textos-inicio.js?v=1";
import * as OFF from "./offline.js";

const VERSAO_DADOS = "20261210a";
const main = $("#conteudo");

/* ---------- dados científicos (separados da interface) ---------- */
async function json(nome){
  const r = await fetch(`dados/${nome}.json?v=${VERSAO_DADOS}`);
  if (!r.ok) throw new Error("Não foi possível carregar " + nome);
  return r.json();
}
const D = {};
const S = { usuario: null, perfil: null, papel: "estudante", nivel: "medio", turmas: [], atividades: [], troca: { pode: false }, pronto: false };

export const ctx = {
  D, S, G,
  ir: h => { location.hash = h; },
  async recarregarEu(){
    try {
      const r = await api("eu");
      S.perfil = r.perfil; S.papel = r.papel; S.nivel = r.perfil.nivel; S.turmas = r.turmas; S.atividades = r.atividades;
      S.troca = r.troca_nivel; S.pedidoProfessor = r.pedido_professor; S.pronto = true;
      G.definirXp(r.perfil.xp);
      atualizarTopo();
      document.dispatchEvent(new CustomEvent("gm:sessao"));
    } catch (e) { if (e.status !== 401) msgErro(e); }
  },
  molecula: id => D.moleculas.find(m => m.id === id),
  ehProfessor: () => S.papel === "professor" || S.papel === "admin"
};
window.GM_CTX = ctx;

/* Resumo enviado junto com a autoavaliação (geptec-kit). */
window.GM_STATS = () => {
  const s = G.s, nv = nivelDe(G.xp);
  return [["Nível de ensino", NIVEIS[S.nivel] || "—"], ["XP", G.xp], ["Nível na missão", `${nv.n} – ${nv.nome}`],
          ["Moléculas exploradas", s.exploradas.length], ["Estruturas montadas", s.construidas.length], ["Geometrias estudadas", s.geometrias.length],
          ["Quizzes concluídos", s.quizzes], ["Questões respondidas", s.questoes], ["Acertos", s.acertos],
          ["Conquistas", Object.keys(s.medalhas).length]];
};
window.GM_DETALHE = () => `Capítulo atual: ${G.capituloAtual().indice + 1}/${CAPITULOS.length}. Medalhas: ${Object.keys(G.s.medalhas).join(", ") || "nenhuma"}.`;

/* ---------- topo ---------- */
function atualizarTopo(){
  const nv = nivelDe(G.xp);
  $("#chipXp").innerHTML = `⭐ ${G.xp.toLocaleString("pt-BR")} XP <span class="chip-sub">nível ${nv.n}</span>`;
  $("#chipXp").title = `${nv.nome} · ${nv.prox ? `faltam ${nv.prox - G.xp} XP para o próximo nível` : "nível máximo"}`;
  $("#chipNivel").textContent = NIVEIS[S.nivel] || "Ensino Médio";
  $("#abaProf").hidden = !ctx.ehProfessor();
}
document.addEventListener("gm:progresso", atualizarTopo);
$("#chipNivel").addEventListener("click", trocarNivel);

async function trocarNivel(){
  if (!S.pronto) return;
  const outro = S.nivel === "medio" ? "superior" : "medio";
  if (!S.troca.pode) {
    await dialogo({ titulo: "🎓 Nível de ensino", html: `<p>Você está no nível <b>${NIVEIS[S.nivel]}</b>.</p><p>${esc(S.troca.motivo || "")}</p>
      <p class="dica">No Espaço do Estudante você entra na turma com o código do(a) professor(a).</p>` });
    return;
  }
  const ok = await dialogo({ titulo: "🎓 Trocar o nível de ensino", html: `<p>Mudar de <b>${NIVEIS[S.nivel]}</b> para <b>${NIVEIS[outro]}</b>?</p>
    <p class="dica">${outro === "superior" ? "O nível superior mostra cargas formais, ressonância, momentos de dipolo e as limitações do modelo com mais detalhe, e as questões ficam mais exigentes." : "O nível médio foca nas moléculas principais e em explicações mais diretas."}</p>`,
    botoes: [{ rotulo: "Cancelar", valor: false }, { rotulo: "Trocar", valor: true }] });
  if (!ok) return;
  try { await api("nivel", { nivel: outro }); S.nivel = outro; atualizarTopo(); toast(`🎓 Nível: <b>${NIVEIS[outro]}</b>`, "ok"); rotear(); }
  catch (e) { msgErro(e); }
}

/* ---------- roteador ---------- */
const ROTAS = {
  inicio: () => ({ montar: montarInicio }),
  sobre: () => ({ montar: montarSobre }),
  ra: () => import("./ra.js?v=20261225a"),
  rv: () => import("./rv.js?v=20261220a"),
  cartoes: () => import("./cartoes.js?v=20261220a"),
  "cartoes-ra": () => import("./cartoesra.js?v=20261220a"),
  laboratorio: () => import("./lab.js?v=20261220a"),
  construtor: () => import("./construtor.js?v=20261220a"),
  biblioteca: () => import("./biblioteca.js?v=20261225a"),
  arena: () => import("./arena.js"),
  salas: () => import("./salas.js?v=20261216e"),
  sala: () => import("./salas.js?v=20261216e"),
  estudante: () => import("./estudante.js"),
  professor: () => import("./professor.js?v=20261211c")
};
let atual = null, seqRota = 0;
async function rotear(){
  const partes = (location.hash.replace(/^#\/?/, "").split("?")[0] || "inicio").split("/");
  const nome = ROTAS[partes[0]] ? partes[0] : "inicio";
  const minha = ++seqRota;
  if (atual && atual.desmontar) { try { atual.desmontar(); } catch (e) { console.error(e); } }
  atual = null;
  $$(".abas a").forEach(a => a.toggleAttribute("aria-current", a.dataset.r === (nome === "sala" ? "salas" : nome)));
  if (OFF.barrar(main, nome)) { main.className = "rota-" + nome; document.title = "Sem internet · GeoMol Quest"; return; }
  main.innerHTML = `<div class="carregando"><span class="spin" aria-hidden="true"></span> Carregando…</div>`;
  try {
    const mod = await ROTAS[nome]();
    if (minha !== seqRota) return;
    main.innerHTML = "";
    main.className = "rota-" + nome;
    const r = await mod.montar(main, ctx, partes.slice(1).map(decodeURIComponent), nome);
    if (minha !== seqRota) { if (r && r.desmontar) r.desmontar(); return; }
    atual = r || null;
    const h = main.querySelector("h1"); document.title = (h ? h.textContent.trim() + " · " : "") + "GeoMol Quest";
    if (!sessionStorage.getItem("gm_primeiro")) sessionStorage.setItem("gm_primeiro", "1"); else main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<section class="painel"><h1>Algo deu errado</h1><p>${esc(e.message || e)}</p><p><a class="btn" href="#/inicio">Voltar ao início</a></p></section>`;
  }
}

/* ---------- início ---------- */
/* textos e cartões do início: originais em textos-inicio.js; o administrador edita pelo editar.html (data-tx / data-bt) */
const TX = Object.fromEntries(TEXTOS_INICIO.map(t => [t.k, t.html]));
const cartao = c => `<a class="amb${c.cls ? " " + c.cls : ""}" href="${c.href}" data-bt="amb-${c.k}"><span class="amb-ic" aria-hidden="true">${c.ic}</span><h3 data-tx="amb-${c.k}-titulo">${esc(c.titulo)}</h3>
  <p>${c.contagem ? D.moleculas.length + " " : ""}<span data-tx="amb-${c.k}-texto">${esc(c.texto)}</span></p>${c.ir ? `<span class="amb-ir">${esc(c.ir)}</span>` : ""}</a>`;
function montarInicio(el){
  const nome = S.perfil ? S.perfil.nome.split(" ")[0] : "";
  const desenhar = () => {
    const nv = nivelDe(G.xp), cap = G.capituloAtual(), miss = G.missoesHoje();
    const capHtml = cap.cap ? (() => { const [f, t] = cap.cap.meta(G.s); return `
      <p class="cap-num">Capítulo ${cap.indice + 1} de ${CAPITULOS.length}</p><h3>${esc(cap.cap.titulo)}</h3><p>${esc(cap.cap.txt)}</p>
      <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${f}" aria-label="Progresso do capítulo"><span style="width:${100 * f / t}%"></span></div>
      <a class="btn pri" href="${cap.cap.ir}">Continuar a missão →</a>`; })()
      : `<h3>🏆 Missão cumprida!</h3><p>Você restaurou o Atlas Molecular. Continue explorando e ajudando sua turma nas salas ao vivo.</p>`;
    el.innerHTML = `
    <section class="heroi">
      <div class="heroi-txt">
        <p class="sobre-t">${nome ? `Olá, ${esc(nome)}!` : "Bem-vindo(a)!"} · ${esc(NIVEIS[S.nivel])}</p>
        <h1>GeoMol Quest <small class="h1-sub" data-tx="ini-sub">${TX["ini-sub"]}</small></h1>
        <p class="lead" data-tx="ini-lead">${TX["ini-lead"]}</p>
        <p class="linha" data-instalar hidden></p>
      </div>
      <div class="heroi-cap">${capHtml}</div>
    </section>

    <h2 class="secao-t" data-tx="ini-ambientes">${TX["ini-ambientes"]}</h2>
    <div class="ambientes">${CARTOES_INICIO.filter(c => c.grande).map(cartao).join("")}</div>
    <div class="ambientes mini">${CARTOES_INICIO.filter(c => !c.grande).map(cartao).join("")}</div>

    <div class="grade2">
      <section class="painel">
        <h2>⭐ Seu progresso</h2>
        <p class="nivel-nome">Nível ${nv.n}: <b>${esc(nv.nome)}</b></p>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${nv.pct}" aria-label="Progresso até o próximo nível"><span style="width:${nv.pct}%"></span></div>
        <p class="dica">${G.xp.toLocaleString("pt-BR")} XP${nv.prox ? ` · faltam ${(nv.prox - G.xp).toLocaleString("pt-BR")} para o nível ${nv.n + 1}` : " · nível máximo"}</p>
        <p><a href="#/estudante">Ver conquistas, histórico e ranking →</a></p>
      </section>
      <section class="painel">
        <h2>📅 Missões de hoje</h2>
        <ul class="missoes">${miss.map(m => `<li class="${m.ok ? "ok" : ""}"><span aria-hidden="true">${m.ok ? "✅" : "⬜"}</span> ${esc(m.txt)} <small>${m.feito}/${m.alvo}</small></li>`).join("")}</ul>
        <p class="dica">Cada missão concluída vale +30 XP.</p>
      </section>
    </div>
    ${ctx.ehProfessor() ? `<section class="painel prof-atalho"><h2>🧑‍🏫 Área do professor</h2><p>Crie turmas, atividades e salas ao vivo; acompanhe o desempenho e exporte relatórios.</p>
      <p><a class="btn pri" href="#/professor">Abrir painel</a> <a class="btn" href="#/salas">Criar sala ao vivo</a></p></section>` : ""}`;
    OFF.preencher(el.querySelector("[data-instalar]"));
  };
  desenhar();
  const re = () => desenhar();
  document.addEventListener("gm:progresso", re);
  document.addEventListener("gm:sessao", re);
  return { desmontar(){ document.removeEventListener("gm:progresso", re); document.removeEventListener("gm:sessao", re); } };
}

/* ---------- sobre / privacidade / requisitos ---------- */
function montarSobre(el){
  el.innerHTML = `<section class="painel texto">
    <h1>Sobre a plataforma</h1>
    <p>A <b>GeoMol Quest</b> (Geometria Molecular em Realidade Aumentada) é um recurso do GEPTEC (IFAL Campus Batalha) para o ensino de geometria molecular pelo modelo VSEPR,
      nos níveis médio e superior. Linhas de Pesquisa: <b>Linha 1 – Tecnologias Educacionais e Jogos</b> (ambientes virtuais, gamificação, acessibilidade),
      <b>Linha 2 – Cultura Maker e Fabricação Digital</b> (modelagem 3D e exportação para impressão 3D) e <b>Linha 4 – Recursos Didáticos e Inovação Pedagógica</b>
      (modelos 3D e recursos interativos com avaliação).</p>
    <h2>Conteúdo químico</h2>
    <p>Regras e exemplos: ATKINS, P.; JONES, L. <i>Princípios de Química</i>, cap. 3 (seções 3.1 a 3.3). Ângulos experimentais e momentos de dipolo: CRC Handbook of Chemistry and Physics
      e NIST CCCBDB. Todas as moléculas são conferidas por testes automáticos (forma × notação AXE, ângulos medidos nas coordenadas 3D, polaridade, cargas formais).
      Os ângulos “ideais” vêm do modelo; os “reais” são valores medidos. O VSEPR é um modelo: ele não explica tudo (veja as limitações em cada molécula).</p>
    <h2>Requisitos de aparelho e navegador</h2>
    <ul>
      <li><b>RA com rastreamento (WebXR):</b> Android 8+ com Google Play Services para RA (ARCore) e Chrome atualizado. A página precisa estar em HTTPS.</li>
      <li><b>RA no iPhone/iPad:</b> AR Quick Look (iOS 12+, Safari). O modelo é gerado na hora em formato USDZ.</li>
      <li><b>Realidade Virtual com óculos de celular (VR Box, Cardboard):</b> celular com giroscópio e página em HTTPS. A tela é dividida em duas imagens (uma para cada olho). No iPhone, o Safari pede permissão para usar o movimento do aparelho. Sem giroscópio, a molécula gira sozinha.</li>
      <li><b>Visor de RV (WebXR immersive-vr):</b> visores com navegador compatível (por exemplo, Meta Quest e Pico).</li>
      <li><b>Cartões com QR Code:</b> qualquer leitor de QR Code (a câmera do celular já lê). O código abre a molécula em RA ou RV nesta plataforma.</li>
      <li><b>Câmera sobreposta:</b> qualquer navegador com câmera. O modelo aparece sobre a imagem, mas <b>não fica preso</b> ao ambiente (não é RA com rastreamento).</li>
      <li><b>3D:</b> qualquer navegador com WebGL. Sem WebGL, use a descrição em texto e a estrutura de Lewis.</li>
      <li><b>Salas ao vivo:</b> internet estável; a atualização acontece a cada 1,5 s.</li>
    </ul>
    <h2>Privacidade (LGPD)</h2>
    <ul>
      <li>Usamos a mesma conta GEPTEC: nome, e-mail, idade, escolaridade e instituição, para identificar você e gerar relatórios pedagógicos.</li>
      <li>O(a) professor(a) vê apenas os estudantes das turmas dele(a) e de quem participou das salas que ele(a) criou.</li>
      <li>Seu nome só aparece no ranking geral se você autorizar (Meu espaço). Nas salas, você escolhe se o nome aparece para a turma.</li>
      <li>Informações sobre deficiência são opcionais e só o administrador vê; o(a) professor(a) vê apenas os ajustes de acessibilidade ligados (ex.: mais tempo).</li>
      <li>Estudantes com menos de 18 anos devem usar a plataforma com conhecimento dos responsáveis e da escola.</li>
      <li>Você pode baixar uma cópia dos seus dados em <a href="#/estudante">Meu espaço</a> e pedir a exclusão ao GEPTEC.</li>
    </ul>
  </section>`;
}

/* ---------- edições do administrador (editar.html → api/projeto-conteudo.php?p=geomol) ----------
   listas.questoes: questões novas ou editadas (mesmo id = substitui a original) · listas.questoes_ocultas: ids fora da Arena
   listas.moleculas: { id, nome, cotidiano, detalhe } trocados em cada molécula */
const ORIGINAIS = {};
function aplicarEdicoes(){
  const PC = window.PROJ_CONTEUDO; if (!PC) return;
  const ed = PC.lista("questoes", []).filter(q => q && q.id && q.enunciado), ocultas = new Set(PC.lista("questoes_ocultas", []));
  const porId = Object.fromEntries(ed.map(q => [q.id, q]));
  D.questoes = [...ORIGINAIS.questoes.map(q => porId[q.id] ? { ...q, ...porId[q.id] } : q),
    ...ed.filter(q => !ORIGINAIS.questoes.some(o => o.id === q.id))].filter(q => !ocultas.has(q.id));
  const mols = Object.fromEntries(PC.lista("moleculas", []).filter(x => x && x.id).map(x => [x.id, x]));
  D.moleculas.forEach(m => { const o = ORIGINAIS.moleculas.find(x => x.id === m.id), e = mols[m.id] || {};
    ["nome", "cotidiano", "detalhe"].forEach(c => { m[c] = typeof e[c] === "string" && e[c].trim() ? e[c] : o[c]; }); });
}

/* ---------- partida ---------- */
(async function iniciar(){
  try {
    const [m, g, e, q] = await Promise.all([json("moleculas"), json("geometrias"), json("elementos"), json("questoes")]);
    D.moleculas = m.moleculas; D.refs = m.referencias; D.fonte = m.fonte_principal; D.aviso = m.aviso;
    D.geometrias = g.geometrias; D.elementos = e.elementos; D.questoes = q.questoes; D.topicos = q.topicos;
    ORIGINAIS.questoes = q.questoes; ORIGINAIS.moleculas = JSON.parse(JSON.stringify(m.moleculas.map(x => ({ id: x.id, nome: x.nome, cotidiano: x.cotidiano, detalhe: x.detalhe }))));
    aplicarEdicoes();
    document.addEventListener("projeto:conteudo", () => { aplicarEdicoes(); const r = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0]; if (r === "" || r === "inicio" || r === "laboratorio") rotear(); });
  } catch (err) {
    main.innerHTML = `<section class="painel"><h1>Não foi possível carregar os dados</h1><p>${esc(err.message)}. Recarregue a página.</p></section>`;
    return;
  }
  G.iniciar({ moleculas: D.moleculas.length });
  OFF.iniciar($("#offAviso"));
  window.addEventListener("hashchange", rotear);
  rotear();
  if (window.GEPTEC_AUTH) GEPTEC_AUTH.pronto(u => { S.usuario = u; ctx.recarregarEu(); });
})();
