/* =========================================================
   Farm Atômico · Jornada 3D dos Modelos Atômicos  (#/jornada, #/jornada/<modelo>, #/moleculas)
   Linha do tempo com retratos vivos, a fala de cada cientista (voz + legenda), modelos e experimentos
   em 3D com RA e RV, desafios e avanços de cada modelo, Química no dia a dia, passaporte de carimbos,
   jogo "Quem disse?" e galeria de moléculas 3D.
   ========================================================= */
import { $, $$, esc, rico, toast, som, semMovimento, embaralhar, anunciar } from "./util.js";

let J = null;
async function carregar(ctx){
  if (J) return J;
  const r = await fetch(`dados/jornada.json?v=${ctx.V}`);
  if (!r.ok) throw new Error("Não foi possível carregar a Jornada.");
  return J = (await r.json()).modelos;
}
const PASS = "farm_passaporte";
const passaporte = () => { try { return JSON.parse(localStorage.getItem(PASS) || "{}"); } catch (e) { return {}; } };
const carimbar = (id, campo) => { const p = passaporte(); p[id] = { ...(p[id] || {}), [campo]: true }; try { localStorage.setItem(PASS, JSON.stringify(p)); } catch (e) { /* nada */ } };

export async function montar(el, ctx, args, nome){
  const modelos = await carregar(ctx);
  if (nome === "moleculas") return montarMoleculas(el, ctx, args);
  const m = modelos.find(x => x.id === args[0]);
  return m ? montarModelo(el, ctx, modelos, m) : montarIndice(el, ctx, modelos);
}

/* ---------- retrato vivo ---------- */
function retrato(c, { grande = false, cor = "#4ecca3" } = {}){
  return `<figure class="retrato-vivo${grande ? " grande" : ""}" style="--cor:${cor}">
    <div class="rv-quadro"><img src="${esc(c.foto)}" alt="Retrato de ${esc(c.nome)}" loading="lazy" decoding="async"><span class="rv-cor" aria-hidden="true"></span><span class="rv-luz" aria-hidden="true"></span><span class="rv-grao" aria-hidden="true"></span>
      <span class="rv-onda" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
    <figcaption><b>${esc(c.nome)}</b><small>${esc(c.vida)}</small></figcaption></figure>`;
}
/* o retrato acompanha o dedo, o mouse ou a inclinação do celular (efeito de profundidade) */
function animarRetratos(el){
  if (semMovimento()) return () => {};
  const figs = $$(".retrato-vivo", el);
  const mover = e => figs.forEach(f => { const r = f.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    if (Math.abs(x) < 1.5 && Math.abs(y) < 1.5) { f.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg"); f.style.setProperty("--ry", (x * 10).toFixed(2) + "deg"); f.style.setProperty("--lx", (x * 100 + 50) + "%"); } });
  const girar = e => { if (e.gamma === null) return; figs.forEach(f => { f.style.setProperty("--ry", Math.max(-10, Math.min(10, e.gamma / 3)).toFixed(2) + "deg"); f.style.setProperty("--rx", Math.max(-8, Math.min(8, (e.beta - 45) / 5)).toFixed(2) + "deg"); }); };
  addEventListener("pointermove", mover); addEventListener("deviceorientation", girar);
  return () => { removeEventListener("pointermove", mover); removeEventListener("deviceorientation", girar); };
}

/* ---------- voz do cientista com legenda sincronizada ---------- */
const TOM = { democrito: [0.85, 0.92], dalton: [0.9, 0.95], thomson: [0.95, 1], rutherford: [0.8, 1], bohr: [1, 0.95], chadwick: [0.9, 1], quantico: [1.05, 1] };
function falar(m, caixa, figs, aoFim){
  const txt = m.fala;
  const leg = $(".fala-texto", caixa);
  const palavras = txt.split(/(\s+)/);
  leg.innerHTML = palavras.map((p, i) => /\s+/.test(p) ? p : `<span data-w="${i}">${esc(p)}</span>`).join("");
  figs.forEach(f => f.classList.add("falando"));
  const fim = () => { figs.forEach(f => f.classList.remove("falando")); $$("span.on", leg).forEach(s => s.classList.remove("on")); aoFim && aoFim(); };
  const marcar = ch => { let soma = 0; for (let i = 0; i < palavras.length; i++) { soma += palavras[i].length; if (soma > ch) { $$("span.on", leg).forEach(s => s.classList.remove("on")); const s = leg.querySelector(`[data-w="${i}"]`); if (s) s.classList.add("on"); break; } } };
  if (!("speechSynthesis" in window)) { // sem voz: a legenda avança sozinha
    let ch = 0; const tm = setInterval(() => { ch += 14; marcar(ch); if (ch > txt.length) { clearInterval(tm); fim(); } }, 900);
    return () => { clearInterval(tm); fim(); };
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = "pt-BR";
  const voz = speechSynthesis.getVoices().find(v => /pt[-_]BR/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^pt/i.test(v.lang)); if (voz) u.voice = voz;
  const [pitch, rate] = TOM[m.id] || [1, 1]; u.pitch = pitch; u.rate = rate;
  u.onboundary = e => marcar(e.charIndex);
  u.onend = u.onerror = fim;
  speechSynthesis.speak(u);
  return () => { speechSynthesis.cancel(); fim(); };
}

/* ---------- mini ilustração (SVG) de cada modelo ---------- */
function miniSVG(id, cor){
  const n = `<circle cx="50" cy="50" r="4" fill="#ff5d6c"/>`;
  const e = (x, y) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#37b7ff"/>`;
  const s = {
    democrito: `<rect x="22" y="22" width="22" height="22" rx="3" fill="${cor}"/><circle cx="66" cy="34" r="12" fill="${cor}" opacity=".85"/><polygon points="34,78 48,54 62,78" fill="${cor}" opacity=".7"/><circle cx="74" cy="70" r="7" fill="${cor}" opacity=".6"/>`,
    dalton: `<defs><radialGradient id="gd" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#8f9aa6"/></radialGradient></defs><circle cx="50" cy="50" r="30" fill="url(#gd)"/>`,
    thomson: `<circle cx="50" cy="50" r="32" fill="#ff8fb1" opacity=".55"/>${[[38, 36], [60, 34], [44, 56], [64, 58], [52, 70], [30, 58]].map(([x, y]) => e(x, y)).join("")}`,
    rutherford: `${n}<ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#7cc7ff" stroke-width="1.4"/><ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#7cc7ff" stroke-width="1.4" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="36" ry="14" fill="none" stroke="#7cc7ff" stroke-width="1.4" transform="rotate(120 50 50)"/>${e(86, 50)}${e(32, 81)}${e(32, 19)}`,
    bohr: `${n}${[14, 24, 34].map(r => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#7cc7ff" stroke-width="1.4"/>`).join("")}${e(64, 50)}${e(50, 26)}${e(26, 64)}${e(84, 50)}`,
    chadwick: [[44, 44, 1], [56, 44, 0], [50, 54, 1], [40, 56, 0], [60, 56, 1], [50, 36, 0], [50, 64, 0]].map(([x, y, p]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${p ? "#ff4d5e" : "#b8c4d0"}" stroke="#03130e" stroke-width=".8"/>`).join(""),
    quantico: `<ellipse cx="50" cy="30" rx="13" ry="20" fill="#4fb4ff" opacity=".55"/><ellipse cx="50" cy="70" rx="13" ry="20" fill="#ffa04f" opacity=".55"/>${n}`
  };
  return `<svg viewBox="0 0 100 100" class="mini-modelo" aria-hidden="true">${s[id] || ""}</svg>`;
}

/* =========================================================
   ÍNDICE: linha do tempo
   ========================================================= */
async function montarIndice(el, ctx, modelos){
  const p = passaporte();
  const carimbos = modelos.filter(m => p[m.id] && p[m.id].acertou).length;
  el.innerHTML = `
  <section class="jor-heroi">
    <div>
      <p class="selo aura">NOVO · 3D · RA · RV</p>
      <h1>🧬 Jornada 3D dos Modelos Atômicos</h1>
      <p class="slogan">2.400 anos de ciência numa viagem: converse com os cientistas, gire os átomos em 3D, coloque-os na sua mesa com a Realidade Aumentada e entre nos experimentos com óculos de Realidade Virtual.</p>
      <p class="btns"><a class="btn pri grande" href="#/jornada/democrito">🚀 Começar a viagem</a> <a class="btn grande" href="#/moleculas">🧪 Moléculas 3D</a> <a class="btn grande" href="#jogoQuem">🎭 Quem disse?</a></p>
    </div>
    <section class="painel brilho passaporte" aria-label="Passaporte atômico">
      <h2>🛂 Passaporte Atômico</h2>
      <p class="dica">Ganhe um carimbo em cada modelo acertando a pergunta relâmpago.</p>
      <div class="carimbos">${modelos.map(m => `<a href="#/jornada/${m.id}" class="carimbo${p[m.id] && p[m.id].acertou ? " ok" : ""}" style="--cor:${m.cor}" title="${esc(m.nome)}">${miniSVG(m.id, m.cor)}<small>${esc(m.ano.split(" ")[0])}</small></a>`).join("")}</div>
      <p><b>${carimbos}/${modelos.length}</b> carimbos${carimbos === modelos.length ? " · 🏆 Viajante do Tempo Atômico!" : ""}</p>
    </section>
  </section>

  <section class="painel" aria-labelledby="jEvo">
    <h2 id="jEvo">🎞️ A evolução do átomo em 3D</h2>
    <p class="dica">Avance pelos modelos e veja como a ideia de átomo mudou. Arraste para girar; use dois dedos (ou a roda do mouse) para aproximar.</p>
    <div class="evo-grade"><div class="palco-box" id="jPalco"></div>
      <div class="evo-info"><p class="evo-ano" id="jAno"></p><h3 id="jNome"></h3><p id="jDesc" aria-live="polite"></p>
        <p class="btns"><button type="button" class="btn" id="jAnt">← Anterior</button><button type="button" class="btn pri" id="jProx">Próximo →</button></p>
        <p><a class="btn peq" id="jAbrir" href="#">Abrir este modelo</a></p></div></div>
    <div id="jBarra"></div>
  </section>

  <h2>🕰️ Linha do tempo</h2>
  <ol class="linha-jornada">${modelos.map((m, i) => `
    <li style="--cor:${m.cor}">
      <a class="parada" href="#/jornada/${m.id}">
        <span class="parada-ano">${esc(m.ano)}</span>
        <div class="parada-fotos">${m.cientistas.map(c => retrato(c, { cor: m.cor })).join("")}</div>
        <div class="parada-txt"><b>${esc(m.nome)}</b><span class="selo">${esc(m.apelido)}</span>${miniSVG(m.id, m.cor)}
          <small>${esc(m.cientistas.map(c => c.nome).join(", "))}</small>
          ${p[m.id] && p[m.id].acertou ? `<span class="selo ok">✔ carimbado</span>` : p[m.id] ? `<span class="selo aura">visitado</span>` : ""}</div>
      </a>
      ${i < modelos.length - 1 ? `<p class="parada-ponte">⚠️ ${esc(textoCurto(m.desafio))}</p>` : ""}
    </li>`).join("")}</ol>

  <section class="painel" aria-labelledby="jComp"><h2 id="jComp">⚖️ Comparando os modelos</h2>
    <div class="tabela-rolar"><table class="tab-comp"><caption class="so-leitor">Comparação entre os modelos atômicos</caption>
      <thead><tr><th scope="col">Modelo</th><th scope="col">Ano</th><th scope="col">Ideia central</th><th scope="col">Experimento</th><th scope="col">O que não explicava</th></tr></thead>
      <tbody>${modelos.map(m => `<tr><th scope="row"><a href="#/jornada/${m.id}">${esc(m.nome)}</a><br><small>${esc(m.apelido)}</small></th><td>${esc(m.ano)}</td><td>${rico(m.ideias[0])}</td><td>${esc(m.experimento.titulo)}</td><td>${esc(textoCurto(m.desafio))}</td></tr>`).join("")}</tbody></table></div>
  </section>

  <section class="painel brilho" id="jogoQuem" aria-labelledby="jQuem"><h2 id="jQuem">🎭 Quem disse?</h2>
    <p>Leia a frase e descubra qual cientista diria isso. São 8 rodadas.</p><div id="jQuemArea"><p class="btns"><button type="button" class="btn pri" id="jQuemIni">Jogar</button></p></div></section>`;

  const pararRetratos = animarRetratos(el);
  const { suporta3D } = await import("./cena3d.js?v=20261220a");
  let palco = null;
  if (suporta3D()) {
    const { Palco, barraPalco, ligarBarra } = await import("./cena3d.js?v=20261220a");
    const { MODELOS } = await import("./cenas.js?v=20261220a");
    palco = new Palco($("#jPalco", el), { rotuloAria: "Evolução dos modelos atômicos em 3D" });
    let i = 0;
    const construir = o => MODELOS[modelos[i].id](o);
    $("#jBarra", el).innerHTML = barraPalco({});
    const mostrar = () => {
      const m = modelos[i];
      palco.mostrar(construir({}));
      $("#jAno", el).textContent = m.ano; $("#jNome", el).textContent = `${m.nome} · ${m.apelido}`;
      $("#jDesc", el).textContent = palco.atual.descricao; $("#jAbrir", el).href = "#/jornada/" + m.id;
      $("#jAnt", el).disabled = i === 0; $("#jProx", el).disabled = i === modelos.length - 1;
    };
    $("#jAnt", el).onclick = () => { i = Math.max(0, i - 1); mostrar(); };
    $("#jProx", el).onclick = () => { i = Math.min(modelos.length - 1, i + 1); mostrar(); };
    ligarBarra($("#jBarra .palco-barra", el), palco, { construir, titulo: "Modelo atômico", descrever: () => lerTexto(palco.atual.descricao) });
    mostrar();
  } else $("#jPalco", el).innerHTML = semWebGL();

  $("#jQuemIni", el).onclick = () => jogoQuem($("#jQuemArea", el), modelos);
  return { desmontar(){ pararRetratos(); if (palco) palco.destruir(); if ("speechSynthesis" in window) speechSynthesis.cancel(); } };
}
const textoCurto = s => { const t = String(s).replace(/<[^>]+>/g, ""); const p = t.split(". ")[0]; return p.length > 150 ? p.slice(0, 147) + "…" : p + (p.endsWith(".") ? "" : "."); };
const semWebGL = () => `<div class="sem3d"><p>Este aparelho ou navegador não mostra gráficos 3D (WebGL). Todo o conteúdo continua disponível em texto logo abaixo.</p></div>`;
function lerTexto(t){ if (window.GEPTEC_A11Y && GEPTEC_A11Y.ler) return GEPTEC_A11Y.ler(t); if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; speechSynthesis.speak(u); } }

/* ---------- jogo "Quem disse?" ---------- */
const FRASES = [
  ["democrito", "A matéria é feita de átomos e vazio."], ["democrito", "Cheguei ao átomo só pensando, sem laboratório."],
  ["dalton", "Nas reações, os átomos só trocam de parceiro."], ["dalton", "Eu não enxergava bem o vermelho e o verde."],
  ["thomson", "Os raios catódicos são feitos de partículas negativas."], ["thomson", "O átomo parece um pudim com passas."],
  ["rutherford", "Algumas partículas alfa voltaram da folha de ouro!"], ["rutherford", "O átomo é quase todo vazio, com um núcleo minúsculo."],
  ["bohr", "O elétron só pode ficar em certos níveis de energia."], ["bohr", "Fui goleiro de futebol na juventude."],
  ["chadwick", "No núcleo também há partículas sem carga."], ["chadwick", "Arranquei prótons da parafina com uma radiação invisível."],
  ["quantico", "O orbital é a região mais provável para encontrar o elétron."], ["quantico", "O elétron também se comporta como onda."]
];
function jogoQuem(area, modelos){
  const rodadas = embaralhar(FRASES).slice(0, 8);
  let r = 0, pontos = 0;
  const foto = m => m.cientistas[0];
  const proxima = () => {
    if (r >= rodadas.length) {
      area.innerHTML = `<div class="feed ${pontos >= 6 ? "ok" : "neutro"}"><p class="f-tit">${pontos >= 6 ? "🏆 Mandou bem!" : "Boa tentativa!"} Você acertou ${pontos} de ${rodadas.length}.</p>
        <p style="margin:0">Releia as falas na página de cada modelo e jogue de novo.</p></div><p class="btns"><button type="button" class="btn pri" id="jqDeNovo">Jogar de novo</button></p>`;
      if (pontos >= 6) som("conquista");
      $("#jqDeNovo", area).onclick = () => jogoQuem(area, modelos); $("#jqDeNovo", area).focus(); return;
    }
    const [certo, frase] = rodadas[r];
    const ops = embaralhar([certo, ...embaralhar(modelos.map(m => m.id).filter(id => id !== certo)).slice(0, 3)]);
    area.innerHTML = `<p class="dica">Rodada ${r + 1} de ${rodadas.length} · ${pontos} acerto(s)</p><blockquote class="frase-quem">“${esc(frase)}”</blockquote>
      <div class="quem-ops">${ops.map(id => { const m = modelos.find(x => x.id === id), c = foto(m); return `<button type="button" class="quem-op" data-id="${id}"><img src="${esc(c.foto)}" alt=""><b>${esc(id === "quantico" ? "Schrödinger, Heisenberg e de Broglie" : c.nome)}</b><small>${esc(m.ano)}</small></button>`; }).join("")}</div><div id="jqFeed" aria-live="polite"></div>`;
    $(".quem-op", area).focus();
    $$(".quem-op", area).forEach(b => b.onclick = () => {
      const ok = b.dataset.id === certo; if (ok) pontos++;
      som(ok ? "acerto" : "erro");
      $$(".quem-op", area).forEach(x => { x.disabled = true; if (x.dataset.id === certo) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); });
      const m = modelos.find(x => x.id === certo);
      $("#jqFeed", area).innerHTML = `<div class="feed ${ok ? "ok" : "erro"}"><p class="f-tit">${ok ? "✔ Isso!" : "✘ Não foi esse."}</p><p style="margin:0">Quem diria: <b>${esc(m.cientistas.map(c => c.nome).join(", "))}</b> (${esc(m.nome)}, ${esc(m.ano)}).</p></div>
        <p class="btns"><button type="button" class="btn pri" id="jqProx">${r + 1 < rodadas.length ? "Próxima →" : "Ver resultado"}</button></p>`;
      $("#jqProx", area).onclick = () => { r++; proxima(); }; $("#jqProx", area).focus();
    });
  };
  proxima();
}

/* =========================================================
   PÁGINA DE UM MODELO
   ========================================================= */
async function montarModelo(el, ctx, modelos, m){
  carimbar(m.id, "visitou");
  const i = modelos.indexOf(m), ant = modelos[i - 1], prox = modelos[i + 1];
  const p = passaporte();
  const eixos = m.eixos.map(id => ctx.eixo(id)).filter(e => e.n);
  el.innerHTML = `
  <nav class="dica" aria-label="Caminho"><a href="#/jornada">Jornada 3D</a> › ${esc(m.nome)}</nav>
  <header class="mod-cab" style="--cor:${m.cor}"><span class="mod-ano">${esc(m.ano)}</span><div><h1>${esc(m.nome)}</h1><p class="sub">${esc(m.apelido)} · parada ${i + 1} de ${modelos.length}</p></div>
    ${p[m.id] && p[m.id].acertou ? `<span class="selo ok">🛂 carimbado</span>` : ""}</header>
  <div data-compartilhar data-compacta data-rotulo="Compartilhar:" data-titulo="${esc(m.nome)} · Jornada 3D · Farm Atômico" data-texto="⚛️ ${esc(m.nome)} (${esc(m.ano)}): modelo em 3D, experimento interativo, RA e RV no Farm Atômico (GEPTEC)."></div>

  <div class="mod-grade">
    <section class="painel fala-cientista" aria-labelledby="mFala" style="--cor:${m.cor}">
      <h2 id="mFala">🎙️ ${m.cientistas.length > 1 ? "Os cientistas contam" : "O cientista conta"}</h2>
      <div class="fotos-fala${m.cientistas.length > 1 ? " varios" : ""}">${m.cientistas.map(c => retrato(c, { grande: m.cientistas.length === 1, cor: m.cor })).join("")}</div>
      <p class="btns"><button type="button" class="btn pri" id="mOuvir">▶ Ouvir ${m.cientistas.length > 1 ? "os cientistas" : "o cientista"}</button></p>
      <blockquote class="fala-texto">${esc(m.fala)}</blockquote>
      <p class="dica">Fala criada para a plataforma, a partir da história real. Não é uma citação.</p>
      <details class="creditos"><summary>Sobre os retratos</summary><ul class="lst">${m.cientistas.map(c => `<li>${esc(c.credito)}${c.nota ? ` <b>${esc(c.nota)}</b>` : ""}</li>`).join("")}</ul></details>
    </section>
    <section class="painel" aria-labelledby="m3d">
      <h2 id="m3d">⚛️ O modelo em 3D</h2>
      <div class="palco-box" id="mPalco"></div>
      <div id="mExtra"></div>
      <div id="mBarra"></div>
      <p class="dica" id="mDesc"></p>
    </section>
  </div>

  <div class="grade2">
    <section class="painel" aria-labelledby="mCtx"><h2 id="mCtx">📜 O contexto</h2><p>${rico(m.contexto)}</p>
      <h3>As ideias principais</h3><ul class="lst ideias">${m.ideias.map(t => `<li>${rico(t)}</li>`).join("")}</ul></section>
    <section class="painel" aria-labelledby="mDia"><h2 id="mDia">🏠 No seu dia a dia</h2>
      <div class="dia-a-dia">${m.diaadia.map(d => `<article class="dia"><span class="dia-ic" aria-hidden="true">${d.ic}</span><div><b>${esc(d.t)}</b><p>${esc(d.txt)}</p></div></article>`).join("")}</div></section>
  </div>

  <section class="painel brilho" aria-labelledby="mExp"><h2 id="mExp">🔬 ${esc(m.experimento.titulo)}</h2>
    <p>${esc(m.experimento.texto)}</p>
    <div class="exp-grade"><div><div class="palco-box alto" id="ePalco"></div><div id="eBarra"></div></div>
      <div class="exp-lado"><div id="eCtrl"></div><div class="exp-leitura" id="eLeitura" aria-live="polite"></div></div></div>
  </section>

  <div class="tri">
    <section class="painel cartao-desafio" aria-labelledby="mDes"><h2 id="mDes">🧩 O desafio do modelo</h2><p>${rico(m.desafio)}</p>${prox ? `<p class="dica">Esse problema levou ao próximo modelo: <a href="#/jornada/${prox.id}">${esc(prox.nome)} →</a></p>` : ""}</section>
    <section class="painel cartao-avanco" aria-labelledby="mAv"><h2 id="mAv">🚀 O que avançou</h2><p>${rico(m.avancou)}</p>${ant ? `<p class="dica">Em relação a ${esc(ant.nome)}.</p>` : ""}</section>
    <section class="painel cartao-curio" aria-labelledby="mCur"><h2 id="mCur">💡 Curiosidade</h2><p>${rico(m.curiosidade)}</p></section>
  </div>

  <section class="painel brilho" aria-labelledby="mPerg"><h2 id="mPerg">⚡ Pergunta relâmpago ${p[m.id] && p[m.id].acertou ? "" : "· vale um carimbo 🛂"}</h2>
    <p><b>${esc(m.pergunta.q)}</b></p>
    <div class="alts" id="mAlts">${m.pergunta.alts.map((a, k) => `<button type="button" class="alt" data-k="${k}"><span class="letra">${"ABCD"[k]}</span> ${esc(a)}</button>`).join("")}</div>
    <div id="mPergFeed" aria-live="polite"></div>
    <p class="btns">${eixos.map(e => `<a class="btn" href="#/laboratorio/${e.id}">🔬 Laboratório: ${esc(e.curto)}</a>`).join(" ")} ${eixos[0] ? `<a class="btn" href="#/revisao/${eixos[0].id}">🎯 Revisar com questões</a>` : ""}</p>
  </section>

  <nav class="btns" aria-label="Outros modelos">${ant ? `<a class="btn" href="#/jornada/${ant.id}">← ${esc(ant.nome)}</a>` : `<a class="btn" href="#/jornada">← Linha do tempo</a>`}
    ${prox ? `<a class="btn pri" href="#/jornada/${prox.id}">${esc(prox.nome)} →</a>` : `<a class="btn pri" href="#/moleculas">🧪 Agora, as moléculas em 3D →</a>`}</nav>`;

  /* voz + legenda */
  let pararFala = null;
  const figs = $$(".fotos-fala .retrato-vivo", el);
  $("#mOuvir", el).onclick = () => {
    if (pararFala) { pararFala(); pararFala = null; return; }
    $("#mOuvir", el).textContent = "⏹ Parar";
    pararFala = falar(m, $(".fala-cientista", el), figs, () => { pararFala = null; const b = $("#mOuvir", el); if (b) b.textContent = "▶ Ouvir de novo"; });
  };
  const pararRetratos = animarRetratos(el);

  /* pergunta relâmpago */
  $$("#mAlts .alt", el).forEach(b => b.onclick = () => {
    const k = +b.dataset.k, ok = k === m.pergunta.certa;
    $$("#mAlts .alt", el).forEach(x => { x.disabled = true; if (+x.dataset.k === m.pergunta.certa) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); });
    som(ok ? "acerto" : "erro");
    if (ok) carimbar(m.id, "acertou");
    $("#mPergFeed", el).innerHTML = `<div class="feed ${ok ? "ok" : "erro"}"><p class="f-tit">${ok ? "✔ Correto! Carimbo no passaporte 🛂" : "✘ Ainda não."}</p><p style="margin:0">${esc(m.pergunta.exp)}</p></div>
      ${ok ? "" : `<p class="btns"><button type="button" class="btn" id="mDeNovo">Tentar de novo</button></p>`}`;
    const d = $("#mDeNovo", el); if (d) d.onclick = () => { $$("#mAlts .alt", el).forEach(x => { x.disabled = false; x.classList.remove("certa", "errada"); }); $("#mPergFeed", el).innerHTML = ""; };
    if (ok && modelos.every(x => passaporte()[x.id] && passaporte()[x.id].acertou)) toast("🏆 Passaporte completo: você é <b>Viajante do Tempo Atômico</b>!", "conquista", 6000);
  });

  /* 3D */
  const C3 = await import("./cena3d.js?v=20261220a");
  if (!C3.suporta3D()) { $("#mPalco", el).innerHTML = semWebGL(); $("#ePalco", el).innerHTML = semWebGL(); return { desmontar(){ pararRetratos(); if (pararFala) pararFala(); } }; }
  const S = await import("./cenas.js?v=20261220a");
  const palco = new C3.Palco($("#mPalco", el), { rotuloAria: "Modelo 3D: " + m.nome });
  const optsModelo = {};
  const construirModelo = o => S.MODELOS[m.id]({ ...optsModelo, ...o });
  const mostrarModelo = () => { palco.mostrar(construirModelo({}), { manterCamera: !!palco.atual }); $("#mDesc", el).textContent = palco.atual.descricao; };
  $("#mBarra", el).innerHTML = C3.barraPalco({});
  C3.ligarBarra($("#mBarra .palco-barra", el), palco, { construir: construirModelo, titulo: m.nome, descrever: () => lerTexto(palco.atual.descricao) });
  extrasModelo(m.id, $("#mExtra", el), optsModelo, mostrarModelo, () => palco.atual, S);
  mostrarModelo();

  const palcoE = new C3.Palco($("#ePalco", el), { rotuloAria: m.experimento.titulo });
  const cenaE = palcoE.mostrar(S.EXPERIMENTOS[m.experimento.cena]());
  $("#eBarra", el).innerHTML = C3.barraPalco({});
  const construirE = () => { const c = S.EXPERIMENTOS[m.experimento.cena](); if (cenaE.est && c.est && c.definir) ["tensao", "E", "B"].forEach(k => c.definir(k, cenaE.est[k])); if (c.elemento && cenaE._elem) c.elemento(cenaE._elem); return c; };
  C3.ligarBarra($("#eBarra .palco-barra", el), palcoE, { construir: construirE, titulo: m.experimento.titulo, descrever: () => lerTexto(cenaE.descricao + " " + $("#eLeitura", el).textContent) });
  const pararExp = controlesExperimento(m.experimento.cena, cenaE, $("#eCtrl", el), $("#eLeitura", el), S);

  return { desmontar(){ pararRetratos(); if (pararFala) pararFala(); if (pararExp) pararExp(); palco.destruir(); palcoE.destruir(); } };
}

/* controles extras do modelo 3D (Bohr: elemento e salto · Chadwick: monte o núcleo · Quântico: orbitais) */
function extrasModelo(id, box, opts, redesenhar, atual, S){
  if (id === "bohr") {
    opts.elemento = "Na";
    box.innerHTML = `<div class="chips-linha" role="group" aria-label="Elemento">${["H", "Li", "Na", "K", "Ca"].map(s => `<button type="button" class="chip" data-el="${s}" aria-pressed="${s === "Na"}">${s} <small>${S.CAMADAS[s].join("-")}</small></button>`).join("")}</div>
      <p class="btns"><button type="button" class="btn pri peq" id="bSaltar">⚡ Dar energia ao elétron</button></p>`;
    box.addEventListener("click", e => { const b = e.target.closest("[data-el]"); if (!b) return; opts.elemento = b.dataset.el; $$("[data-el]", box).forEach(x => x.setAttribute("aria-pressed", String(x === b))); redesenhar(); });
    $("#bSaltar", box).onclick = () => { const c = atual(); if (c.saltar) c.saltar(0xffd166); anunciar("O elétron absorveu energia, saltou para um nível mais externo e, ao voltar, emitiu um fóton de luz."); };
  }
  if (id === "chadwick") {
    opts.Z = 6; opts.N = 6;
    const info = () => { const n = S.NUCLEOS[opts.Z]; const A = opts.Z + opts.N; const est = n.estaveis.includes(opts.N);
      return `<b>${esc(n.nome)}-${A}</b> (${n.sim}): Z = ${opts.Z}, A = ${A}. ${est ? "✔ isótopo estável" : n.radio && n.radio[opts.N] ? "☢️ " + esc(n.radio[opts.N]) : "⚠️ instável: se desfaz rapidamente"}.`; };
    box.innerHTML = `<div class="montar-nucleo"><div role="group" aria-label="Prótons"><span>🔴 Prótons</span><button type="button" class="btn peq" data-a="p-" aria-label="Menos um próton">−</button><b id="nZ">6</b><button type="button" class="btn peq" data-a="p+" aria-label="Mais um próton">+</button></div>
      <div role="group" aria-label="Nêutrons"><span>⚪ Nêutrons</span><button type="button" class="btn peq" data-a="n-" aria-label="Menos um nêutron">−</button><b id="nN">6</b><button type="button" class="btn peq" data-a="n+" aria-label="Mais um nêutron">+</button></div></div>
      <p class="exp-leitura" id="nInfo" aria-live="polite">${info()}</p>`;
    box.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
      if (a === "p+") opts.Z = Math.min(8, opts.Z + 1); if (a === "p-") opts.Z = Math.max(1, opts.Z - 1); if (a === "n+") opts.N = Math.min(12, opts.N + 1); if (a === "n-") opts.N = Math.max(0, opts.N - 1);
      $("#nZ", box).textContent = opts.Z; $("#nN", box).textContent = opts.N; $("#nInfo", box).innerHTML = info(); redesenhar(); });
  }
  if (id === "quantico") {
    opts.orbital = "2p";
    box.innerHTML = `<div class="chips-linha" role="group" aria-label="Orbital">${Object.entries(S.NOMES_ORBITAL).map(([k, v]) => `<button type="button" class="chip" data-o="${k}" aria-pressed="${k === "2p"}">${esc(v)}</button>`).join("")}</div>`;
    box.addEventListener("click", e => { const b = e.target.closest("[data-o]"); if (!b) return; opts.orbital = b.dataset.o; $$("[data-o]", box).forEach(x => x.setAttribute("aria-pressed", String(x === b))); redesenhar(); });
  }
}

/* controles de cada experimento + leitura pedagógica ao vivo */
function controlesExperimento(tipo, c, box, leitura, S){
  const L = h => { leitura.innerHTML = h; };
  if (tipo === "divisao") {
    const tam = n => { const m = 0.01 / 2 ** n; return m >= 1e-3 ? (m * 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " mm" : m >= 1e-6 ? (m * 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " µm" : (m * 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " nm"; };
    const comp = n => n >= 25 ? "🎉 Chegamos ao tamanho de <b>um átomo de ouro</b> (cerca de 0,29 nm)! Na tela, a rede de átomos do metal." : n >= 23 ? "do tamanho da largura do DNA" : n >= 20 ? "do tamanho de uma proteína" : n >= 17 ? "do tamanho de um vírus" : n >= 14 ? "do tamanho de uma bactéria" : n >= 10 ? "do tamanho de uma célula do seu corpo" : n >= 7 ? "mais fino que um fio de cabelo" : n >= 4 ? "do tamanho de um grão de areia fina" : n ? "ainda dá para ver a olho nu" : "um cubinho de ouro de 1 cm";
    box.innerHTML = `<p class="btns"><button type="button" class="btn pri" id="dCortar">✂️ Cortar ao meio</button><button type="button" class="btn" id="dMais">✂️×5</button><button type="button" class="btn" id="dRe">↺ Recomeçar</button></p>`;
    const at = () => { const n = c.estado.cortes; L(`<p><b>${n}</b> corte(s) · tamanho: <b>${tam(n)}</b></p><p>${comp(n)}</p>${n >= 25 ? `<p class="dica">Com uma tesoura de verdade, seria impossível: só com ideias (Demócrito) e, muito depois, com experimentos é que chegamos lá.</p>` : ""}`); $("#dCortar", box).disabled = $("#dMais", box).disabled = n >= 25; };
    $("#dCortar", box).onclick = () => { c.cortar(); at(); };
    $("#dMais", box).onclick = () => { for (let k = 0; k < 5; k++) c.cortar(); at(); };
    $("#dRe", box).onclick = () => { c.reiniciar(); at(); };
    at();
  }
  if (tipo === "reacao") {
    box.innerHTML = `<p class="btns"><button type="button" class="btn pri" id="rReagir">⚗️ Reagir</button></p>`;
    const at = f => L(`<div class="balanca"><div><b>${f ? "Produtos" : "Reagentes"}</b><p>${f ? "2 H₂O" : "2 H₂ + O₂"}</p></div><span aria-hidden="true">⚖️</span><div><b>Átomos</b><p>H: 4 · O: 2</p></div></div>
      <p>Massa total: <b>4 × 1 u + 2 × 16 u = 36 u</b>, antes e depois. ${f ? "Os átomos se rearranjaram em moléculas de água: nenhum sumiu, nenhum apareceu (Lavoisier e Dalton)." : "Clique em <b>Reagir</b> e conte os átomos de novo."}</p>`);
    $("#rReagir", box).onclick = () => { const f = c.reagir(); $("#rReagir", box).textContent = f ? "↺ Desfazer" : "⚗️ Reagir"; at(f); };
    at(0);
  }
  if (tipo === "catodico") {
    box.innerHTML = `<label class="campo">⚡ Alta tensão: <b id="cTv">70%</b><input type="range" id="cT" min="0" max="100" value="70"></label>
      <label class="campo">➕➖ Placas elétricas (cima ↔ baixo): <b id="cEv">desligadas</b><input type="range" id="cE" min="-100" max="100" value="0" step="5"></label>
      <label class="campo">🧲 Ímã: <b id="cBv">longe</b><input type="range" id="cB" min="-100" max="100" value="0" step="5"></label>
      <p class="btns"><button type="button" class="btn peq" id="cZero">↺ Zerar</button></p>
      <div class="missao"><b>🎯 Missão de Thomson:</b> ligue as placas <u>e</u> o ímã e faça o ponto voltar ao centro da tela. Foi assim que ele mediu a relação carga/massa do elétron.</div>`;
    let missao = false;
    const at = () => {
      const r = c.leitura(), E = r.E, B = r.B;
      $("#cTv", box).textContent = r.tensao + "%";
      $("#cEv", box).textContent = E === 0 ? "desligadas" : E > 0 ? `cima + / baixo − (${E})` : `cima − / baixo + (${-E})`;
      $("#cBv", box).textContent = B === 0 ? "longe" : (B > 0 ? "polo N na frente" : "polo S na frente") + ` (${Math.abs(B)})`;
      let h = "";
      if (r.tensao === 0) h = "<p>Sem tensão, não sai nada do cátodo. Aumente a alta tensão.</p>";
      else {
        h += `<p>O feixe sai do <b>cátodo (−)</b>, passa pelo furo do ânodo e acende a tela fluorescente.</p>`;
        if (E) h += `<p>As placas estão carregadas e o feixe se desvia para a placa <b>positiva</b> (${E > 0 ? "de cima" : "de baixo"}). Cargas opostas se atraem: <b>o feixe é negativo</b>.</p>`;
        if (B) h += `<p>O ímã também desvia o feixe: partículas com carga em movimento sofrem força magnética. Inverta o ímã e o desvio inverte.</p>`;
        if (r.tipo === "placa") h += `<p>⚠️ O desvio foi tão forte que o feixe bateu na placa. Diminua as placas ou aumente a tensão.</p>`;
        if (r.tipo === "vidro") h += `<p>⚠️ O feixe saiu da tela e bateu no vidro.</p>`;
        if (r.tipo === "tela" && E && B && Math.abs(r.y) < 0.06) { h += `<p class="ok-txt">🎯 Equilíbrio! A força elétrica e a magnética se anularam.</p>`; if (!missao) { missao = true; som("conquista"); toast("🎯 Missão de Thomson cumprida: forças elétrica e magnética em equilíbrio!", "conquista"); } }
        h += `<p class="dica">Tensão maior = elétrons mais rápidos = desvio menor.</p>`;
      }
      L(h);
    };
    ["T", "E", "B"].forEach(k => $("#c" + k, box).addEventListener("input", e => { c.definir(k === "T" ? "tensao" : k, +e.target.value); at(); }));
    $("#cZero", box).onclick = () => { $("#cE", box).value = 0; $("#cB", box).value = 0; c.definir("E", 0); c.definir("B", 0); at(); };
    at();
  }
  if (tipo === "lamina") {
    box.innerHTML = `<p class="btns"><button type="button" class="btn" id="lDisp" aria-pressed="true">⏸ Parar disparos</button><button type="button" class="btn pri" id="lRaj">💥 Rajada de 100</button></p>
      <label class="tg"><input type="checkbox" id="lReal"> Proporção real (cerca de 1 em 8.000 volta)</label>
      <p class="btns"><button type="button" class="btn pri" id="lZoom">🔬 Zoom atômico</button><button type="button" class="btn peq" id="lZerar">↺ Zerar contagem</button></p>`;
    $("#lDisp", box).onclick = e => { c.est.disparando = !c.est.disparando; e.target.textContent = c.est.disparando ? "⏸ Parar disparos" : "▶ Disparar"; e.target.setAttribute("aria-pressed", String(c.est.disparando)); };
    $("#lRaj", box).onclick = () => c.rajada(100);
    $("#lReal", box).onchange = e => { c.est.real = e.target.checked; c.zerar(); };
    $("#lZerar", box).onclick = () => c.zerar();
    $("#lZoom", box).onclick = e => { const z = c.alternarZoom(); e.target.textContent = z ? "🧪 Voltar ao laboratório" : "🔬 Zoom atômico"; };
    const at = () => {
      const s = c.est, tot = s.atravessaram + s.desviaram + s.voltaram || 1, pc = x => (100 * x / tot).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
      if (s.zoom) { L(`<p><b>Zoom atômico</b> (fora de escala: o núcleo real é ainda menor).</p><p>As partículas alfa (+) passam pelo grande espaço vazio. Só as que chegam <b>muito perto</b> de um núcleo de ouro (+) são repelidas com força: desviam ou voltam.</p><p class="dica">Os elétrons são leves demais para desviar uma partícula alfa.</p>`); return; }
      L(`<ul class="contagem"><li><b>${s.atravessaram}</b> atravessaram reto <span>${pc(s.atravessaram)}%</span></li><li><b>${s.desviaram}</b> desviaram <span>${pc(s.desviaram)}%</span></li><li><b>${s.voltaram}</b> voltaram <span>${pc(s.voltaram)}%</span></li></ul>
        <p>${s.real ? "Na proporção real, quase todas passam: é preciso esperar muito para ver uma voltar." : "Na animação, os desvios aparecem mais vezes para dar para ver. Marque “proporção real” para comparar."}</p>
        <p><b>Conclusão de Rutherford:</b> o átomo é quase todo vazio, com um núcleo pequeno, denso e positivo.</p>`);
    };
    const tm = setInterval(at, 400); at();
    return () => clearInterval(tm);
  }
  if (tipo === "chama") {
    box.innerHTML = `<p>Escolha o sal que vai à chama:</p><div class="chips-linha elementos-chama" role="group" aria-label="Elemento">${S.ELEMENTOS_CHAMA.map(e => `<button type="button" class="chip" data-s="${e.sim}" style="--c:${e.chama}" aria-pressed="false"><span class="bolinha" aria-hidden="true"></span>${esc(e.nome)}</button>`).join("")}</div>
      <canvas class="espectro" id="chEsp" width="720" height="90" role="img" aria-label="Espectro de emissão"></canvas>`;
    const desenhar = e => {
      const cv = $("#chEsp", box), g = cv.getContext("2d"), W = cv.width, H = cv.height;
      g.fillStyle = "#020a07"; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x++) { const nm = 380 + x / W * 370, cor = S.corOnda(nm); g.fillStyle = `rgba(${cor.r * 255 | 0},${cor.g * 255 | 0},${cor.b * 255 | 0},0.13)`; g.fillRect(x, 0, 1, H - 22); }
      g.fillStyle = "#b4dccd"; g.font = "13px Roboto, sans-serif"; [400, 450, 500, 550, 600, 650, 700].forEach(nm => { const x = (nm - 380) / 370 * W; g.fillRect(x, H - 22, 1, 5); g.fillText(nm + " nm", x - 20, H - 4); });
      if (!e) return;
      e.linhas.forEach(nm => { const x = (nm - 380) / 370 * W, cor = S.corOnda(nm); g.fillStyle = `rgb(${cor.r * 255 | 0},${cor.g * 255 | 0},${cor.b * 255 | 0})`; g.shadowColor = g.fillStyle; g.shadowBlur = 12; g.fillRect(x - 2, 0, 4, H - 22); g.shadowBlur = 0; });
      cv.setAttribute("aria-label", `Espectro do ${e.nome}: linhas em ${e.linhas.map(n => n + " nanômetros").join(", ")}`);
    };
    box.addEventListener("click", ev => { const b = ev.target.closest("[data-s]"); if (!b) return; const e = S.ELEMENTOS_CHAMA.find(x => x.sim === b.dataset.s);
      $$("[data-s]", box).forEach(x => x.setAttribute("aria-pressed", String(x === b))); c.elemento(e); c._elem = e; desenhar(e);
      L(`<p>Chama <b>${esc(e.cor)}</b> com <b>${esc(e.nome)}</b>.</p><p>Linhas do espectro: ${e.linhas.map(n => `<b>${String(n).replace(".", ",")} nm</b>`).join(", ")}.</p>
        <p>O calor da chama dá energia aos elétrons; ao voltarem para níveis mais internos, eles emitem luz com energias (cores) bem definidas. Cada elemento tem as suas: é a “impressão digital” dele.</p>
        ${e.sim === "H" ? `<p class="dica">As 4 linhas visíveis do hidrogênio (série de Balmer) foram as que Bohr explicou com seu modelo.</p>` : ""}`); });
    desenhar(null);
    L("<p>Sem sal, a chama do gás é azul. Escolha um elemento.</p>");
  }
  if (tipo === "neutron") {
    box.innerHTML = `<p class="btns"><button type="button" class="btn pri" id="nRev" aria-pressed="false">👁️ Revelar o invisível</button></p>`;
    $("#nRev", box).onclick = e => { const r = c.revelar(); e.target.setAttribute("aria-pressed", String(r)); e.target.textContent = r ? "🙈 Esconder os nêutrons" : "👁️ Revelar o invisível"; };
    const at = () => L(`<p>Prótons contados no detector: <b>${c.est.contagem}</b></p>
      <p>${c.est.revelar ? "Agora você vê os <b>nêutrons</b> (cinza). Como não têm carga, eles não aparecem no detector, mas têm massa suficiente para arrancar prótons da parafina." : "Entre o berílio e a parafina, <b>nada aparece</b>… mas os prótons saem da parafina mesmo assim. Algo invisível e sem carga está passando ali."}</p>
      <p class="dica">Monte núcleos e compare isótopos no modelo 3D, no alto da página.</p>`);
    const tm = setInterval(at, 500); at();
    return () => clearInterval(tm);
  }
  if (tipo === "fenda") {
    box.innerHTML = `<label class="campo">Elétrons por segundo: <b id="fRv">30</b><input type="range" id="fR" min="1" max="300" value="30"></label>
      <p class="btns"><button type="button" class="btn pri" id="fObs" aria-pressed="false">👁️ Espiar por qual fenda passa</button><button type="button" class="btn peq" id="fLimpa">↺ Limpar a tela</button></p>`;
    $("#fR", box).oninput = e => { c.est.ritmo = +e.target.value; $("#fRv", box).textContent = e.target.value; };
    $("#fObs", box).onclick = e => { const o = c.observar(); e.target.setAttribute("aria-pressed", String(o)); e.target.textContent = o ? "🙈 Parar de espiar" : "👁️ Espiar por qual fenda passa"; };
    $("#fLimpa", box).onclick = () => c.limpar();
    const at = () => { const n = c.est.lancados; L(`<p>Elétrons que chegaram: <b>${n}</b></p><p>${n < 60 ? "Cada elétron chega num ponto só, como uma partícula. Espere juntar mais…" : c.est.observar ? "Espiando, cada elétron passa por uma fenda só: ficam <b>duas faixas</b>, como bolinhas atiradas." : "Surgem <b>faixas claras e escuras</b>: o elétron se comporta como <b>onda</b> e passa pelas duas fendas ao mesmo tempo (de Broglie)."}</p>
      <p class="dica">Por isso não dá para desenhar a trajetória do elétron no átomo: falamos em <b>probabilidade</b> (orbitais).</p>`); };
    const tm = setInterval(at, 500); at();
    return () => clearInterval(tm);
  }
  return null;
}

/* =========================================================
   MOLÉCULAS 3D
   ========================================================= */
async function montarMoleculas(el, ctx, args){
  const S = await import("./cenas.js?v=20261220a"), C3 = await import("./cena3d.js?v=20261220a");
  let mol = S.MOLECULAS.find(x => x.id === args[0]) || S.MOLECULAS[0];
  const opts = { estilo: "bolas", rotulos: true };
  const NOMES = { H: "Hidrogênio", C: "Carbono", N: "Nitrogênio", O: "Oxigênio", Na: "Sódio", Cl: "Cloro" };
  const geomol = { h2o: "h2o", co2: "co2", nh3: "nh3", ch4: "ch4" };
  el.innerHTML = `
  <div class="tit-linha"><h1>🧪 Moléculas 3D</h1><p class="sub">Dos átomos às substâncias do dia a dia: gire, aproxime, veja em RA na sua mesa ou em RV com óculos de celular.</p></div>
  <div class="mol-grade">
    <nav class="painel mol-lista" aria-label="Moléculas">${S.MOLECULAS.map(m => `<button type="button" class="mol-bt" data-m="${m.id}" aria-pressed="${m.id === mol.id}"><b>${esc(m.formula)}</b><small>${esc(m.nome)}</small></button>`).join("")}</nav>
    <section class="painel"><div class="palco-box alto" id="moPalco"></div><div id="moBarra"></div>
      <div class="chips-linha" role="group" aria-label="Estilo"><button type="button" class="chip" data-e="bolas" aria-pressed="true">⚫— Bolas e varetas</button><button type="button" class="chip" data-e="espaco" aria-pressed="false">⬤ Preenchimento espacial</button>
        <label class="tg"><input type="checkbox" id="moRot" checked> Rótulos</label></div></section>
    <section class="painel mol-info" id="moInfo" aria-live="polite"></section>
  </div>
  <p class="dica">Cores usadas na Química (CPK): hidrogênio branco, carbono cinza-escuro, oxigênio vermelho, nitrogênio azul, sódio roxo, cloro verde. Os nomes aparecem nos rótulos, para não depender só da cor.</p>`;
  const info = () => {
    const els = mol.cristal ? ["Na", "Cl"] : [...new Set(mol.at.map(a => a[0]))];
    $("#moInfo", el).innerHTML = `<h2>${esc(mol.formula)} · ${esc(mol.nome)}</h2>
      <p><b>Geometria:</b> ${esc(mol.geo)} · <b>Ângulo:</b> ${esc(mol.ang)}</p><p>🏠 ${esc(mol.dia)}</p>
      <h3>Os átomos que formam</h3><ul class="lst">${els.map(s => `<li><b>${s}</b> · ${NOMES[s]} · Z = ${S.Z_DE[s]} · camadas (Bohr): ${S.CAMADAS[s].map((q, i) => "KLMN"[i] + "=" + q).join(", ")}</li>`).join("")}</ul>
      ${geomol[mol.id] ? `<p><a class="btn peq" href="../geometriamolecular/#/laboratorio/${geomol[mol.id]}">📐 Ver a geometria (VSEPR) na GeoMol Quest →</a></p>` : ""}`;
  };
  if (!C3.suporta3D()) { $("#moPalco", el).innerHTML = semWebGL(); info(); return; }
  const palco = new C3.Palco($("#moPalco", el), { rotuloAria: "Molécula 3D" });
  const construir = o => S.construirMolecula(mol, { ...opts, ...(o.estatico ? { rotulos: false } : {}) });
  const mostrar = (manter = false) => { palco.mostrar(construir({}), { manterCamera: manter }); info(); history.replaceState(null, "", "#/moleculas/" + mol.id); };
  $("#moBarra", el).innerHTML = C3.barraPalco({});
  C3.ligarBarra($("#moBarra .palco-barra", el), palco, { construir, titulo: "Molécula", descrever: () => lerTexto(palco.atual.descricao + " " + mol.dia) });
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-m]"); if (b) { mol = S.MOLECULAS.find(x => x.id === b.dataset.m); $$("[data-m]", el).forEach(x => x.setAttribute("aria-pressed", String(x === b))); mostrar(); }
    const s = e.target.closest("[data-e]"); if (s) { opts.estilo = s.dataset.e; $$("[data-e]", el).forEach(x => x.setAttribute("aria-pressed", String(x === s))); mostrar(true); }
  });
  $("#moRot", el).onchange = e => { opts.rotulos = e.target.checked; mostrar(true); };
  mostrar();
  return { desmontar(){ palco.destruir(); } };
}
