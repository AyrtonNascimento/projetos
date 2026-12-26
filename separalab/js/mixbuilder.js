/* SeparaLab 360° · MixBuilder – Construtor de Misturas (seções 36 e 37) */
import { $, $$, esc, fmt, P, salvar, t, ehSuperior, botaoOuvir, ler } from "./util.js?v=20261226r";
import { MATERIAIS, MAT, SUBST, tEbulicao } from "./materiais.js?v=20261226r";
import { classificar, tempo, nomeFases } from "./motor.js?v=20261226r";
import { criarVisor, descreverFase } from "./desenho.js?v=20261226r";
import { fasecheck, editorPesos } from "./fasecheck.js?v=20261226r";
import { nomeMetodo } from "./metodos.js?v=20261226r";
import { miniaturas, abrirGrande } from "./materia3d.js?v=20261226r";
import { EMBALAGENS } from "./mix3d.js?v=20261226r";

const REPOUSOS = [[5, "5 s"], [60, "1 min"], [600, "10 min"], [3600, "1 h"], [86400, "1 dia"]];
export function montar(el, params){
  const S = { itens: [], T: 25, P: 1, fechado: false, gas: false, agitado: false, repouso: 600, revelar: false };
  // receita vinda de outra página: #/mixbuilder/agua:100,sal:10/T=25
  if (params[0]) for (const par of params[0].split(",")) { const [m, q] = par.split(":"); if (MAT[m]) S.itens.push({ mat: m, massa: +q || MAT[m].massa }); }
  if (params[1]) for (const par of params[1].split(";")) { const [k, v] = par.split("="); if (k === "T") S.T = +v; if (k === "P") S.P = +v; if (k === "f") S.fechado = v === "1"; }
  el.innerHTML = `
  <h1>🧪 MixBuilder – Construtor de Misturas</h1>
  <p class="lead">${t({ fund: "Escolha materiais, coloque no recipiente e veja o que acontece. Depois, descubra quantas fases e quantos componentes o sistema tem.", medio: "Selecione materiais, defina quantidades e condições. O sistema decide as fases pelas propriedades cadastradas (solubilidade, miscibilidade, densidade, temperaturas de fusão e ebulição).", superior: "Monte o sistema e varie T, P e agitação. A classificação vem do modelo de equilíbrio (solubilidade, miscibilidade, coligativas, Antoine) e da cinética de sedimentação (Stokes)." })}</p>
  <div class="duas l">
    <section class="painel">
      <h2 style="margin-top:0">1. Materiais</h2>
      <label class="linha" style="font-size:.88rem"><input type="checkbox" id="mbVirt"> mostrar materiais só virtuais (inflamáveis ou tóxicos)</label>
      <div class="prateleira" id="mbPrat"></div>
      <h2>2. No recipiente</h2>
      <ul class="itens-lista" id="mbItens"></ul>
      <h2>3. Condições</h2>
      <div class="cond">
        <label class="campo">Temperatura: <span id="mbTv"></span><input type="range" id="mbT" min="-30" max="150" step="0.5"></label>
        <label class="campo">Pressão<select id="mbP"><option value="0.006">0,006 atm (ponto triplo da água)</option><option value="0.5">0,5 atm (montanha alta)</option><option value="1">1 atm (nível do mar)</option><option value="2">2 atm (panela de pressão)</option></select></label>
      </div>
      <div class="linha">
        <button type="button" class="bt mini" data-dt="-10">❄️ Resfriar 10 °C</button><button type="button" class="bt mini" data-dt="10">🔥 Aquecer 10 °C</button>
        <button type="button" class="bt mini" id="mbAgitar">🥄 Misturar e agitar</button>
        <label class="campo" style="flex-direction:row;align-items:center;gap:.3rem">⏳ Aguardar<select id="mbRep">${REPOUSOS.map(([s, n]) => `<option value="${s}">${n}</option>`).join("")}</select></label>
      </div>
      <div class="linha" style="margin-top:.4rem;font-size:.9rem">
        <label><input type="checkbox" id="mbFech"> recipiente fechado</label>
        <label><input type="checkbox" id="mbGas"> incluir o espaço gasoso no sistema</label>
      </div>
      <p class="dica" id="mbCondTxt"></p>
      <div class="linha"><button type="button" class="bt" id="mbVazio">🗑️ Esvaziar</button><button type="button" class="bt" id="mbSalvar">💾 Salvar em Meus sistemas</button><a class="bt" href="#/fases">📚 Banco de sistemas</a></div>
      <div id="mbMeus"></div>
    </section>
    <section class="painel">
      <h2 style="margin-top:0">4. Observe</h2>
      <div class="linha"><button type="button" class="bt mini" id="mbPart" aria-pressed="false">⚛️ Ver partículas</button><button type="button" class="bt mini" id="mbNarrar">🔊 Narrar as fases</button><label class="linha" style="font-size:.88rem"><input type="checkbox" id="mbRev"> mostrar a classificação agora</label></div>
      <div id="mbVisor"></div>
      <div id="mbResumo"></div>
      <div id="mbAvisos"></div>
    </section>
  </div>
  <div id="mbFC"></div>
  <div id="mbPesos"></div>
  <details class="caixa"><summary>Como o MixBuilder decide (modelo e simplificações)</summary>
    <ul>
      <li>O estado mostrado é o de <b>equilíbrio</b> na temperatura escolhida. Só a agitação e a sedimentação dependem do tempo (lei de Stokes: partículas menores e líquidos mais viscosos demoram mais).</li>
      <li>Uma substância pura só fica em dois estados na <b>temperatura de transição</b> (ex.: gelo e água a 0 °C, a 1 atm).</li>
      <li>A solubilidade vem das curvas de cada soluto. Com dois solutos, cada um é tratado de forma independente (simplificação).</li>
      <li>Solutos dissolvidos abaixam a temperatura de fusão e elevam a de ebulição da água (propriedades coligativas).</li>
      <li>A temperatura de ebulição em outras pressões vem da equação de Antoine.</li>
      <li>Água e os líquidos miscíveis com ela formam uma fase; óleo e hexano formam outra. Sem água, etanol e óleo de soja quase não se misturam (simplificação).</li>
      <li>Materiais com muitas substâncias (areia, óleo, serragem, argila, grãos) contam como um componente cada. Isso está avisado na tela.</li>
      <li>Recipiente aberto: o que vira gás sai do sistema. O ar e o vapor acima da amostra só contam quando você inclui o espaço gasoso.</li>
      <li>O MixBuilder não simula reações químicas. Quando uma reação aconteceria (ex.: ferro e enxofre aquecidos), ele avisa.</li>
    </ul></details>`;
  let m3 = null; const visor = criarVisor($("#mbVisor", el), { altura: 300 });
  const atual = () => classificar({ itens: S.itens, T: S.T, P: S.P, fechado: S.fechado, gas: S.gas, agitado: S.agitado, repouso: S.repouso });
  let R = null;

  function prateleira(){
    const v = $("#mbVirt", el).checked;
    $("#mbPrat", el).innerHTML = MATERIAIS.filter(m => m.so !== "sistemas" && (v || !m.virtual)).map(m => `<button type="button" class="mat-bt" data-m="${m.id}" title="Adicionar ${esc(m.nome)}"><span class="mat-ico" aria-hidden="true" data-e3d="${m.id}">${m.emoji}</span><span class="mat-nome">${esc(m.nome)}</span></button>`).join("");
    if (m3) m3.parar(); m3 = null; const ph = $$("[data-e3d]", el).filter(x => EMBALAGENS[x.dataset.e3d]).map(x => ({ nome: x.dataset.e3d, el: x, texto: MAT[x.dataset.e3d].nome }));
    miniaturas(ph, { mapa: EMBALAGENS, w: 150, h: 100, classe: "mat3d", rotulo: "Imagem 3D: " }).then(r => { if (r && !el.isConnected) r.parar(); else m3 = r; });
    $$("[data-m]", el).forEach(b => b.onclick = () => { const m = MAT[b.dataset.m], ja = S.itens.find(i => i.mat === m.id); if (ja) ja.massa += m.massa; else S.itens.push({ mat: m.id, massa: m.massa }); S.agitado = false; atualizar(); ler(`${m.nome} adicionado`); });
  }
  function lista(){
    $("#mbItens", el).innerHTML = S.itens.length ? S.itens.map((it, k) => { const m = MAT[it.mat], vol = m.rho ? it.massa / m.rho : null;
      return `<li><span class="nome">${m.emoji} ${esc(m.nome)}${m.virtual ? ' <span class="etiqueta virtual">só virtual</span>' : ""}</span>
        <label>massa <input type="number" min="0.01" max="1000" step="any" value="${+it.massa.toFixed(2)}" data-k="${k}" data-c="m"> g</label>
        ${vol !== null ? `<label>volume <input type="number" min="0.01" max="1000" step="any" value="${+vol.toFixed(1)}" data-k="${k}" data-c="v"> ${m.unidade === "L" ? "L" : "mL"}</label>` : ""}
        <button type="button" class="bt mini" data-tira="${k}" aria-label="Retirar ${esc(m.nome)}">✕</button></li>`; }).join("") : `<li class="dica">Nada ainda. Toque nos materiais acima.</li>`;
    $$("[data-c]", el).forEach(i => i.onchange = () => { const it = S.itens[+i.dataset.k], m = MAT[it.mat], v = Math.max(0.01, +i.value || 0.01); it.massa = i.dataset.c === "v" ? v * m.rho : v; atualizar(); });
    $$("[data-tira]", el).forEach(b => b.onclick = () => { S.itens.splice(+b.dataset.tira, 1); atualizar(); });
  }
  function atualizar(){
    $("#mbT", el).value = S.T; $("#mbTv", el).textContent = `${fmt(S.T)} °C`; $("#mbP", el).value = String(S.P);
    $("#mbFech", el).checked = S.fechado; $("#mbGas", el).checked = S.gas;
    const te = tEbulicao("agua", S.P);
    $("#mbCondTxt", el).textContent = `A ${fmt(S.P, 3)} atm, a água pura ferve a ${fmt(te)} °C. ${S.agitado ? `Agitado; em repouso há ${REPOUSOS.find(r => r[0] === S.repouso)[1]}.` : "Em repouso."}`;
    lista(); R = atual(); visor.atualizar(R, { T: S.T, tend: S.tend || 0 });
    const rev = S.revelar;
    $("#mbResumo", el).innerHTML = !S.itens.length ? "" : `<div class="resumo-sis">
      <div><b>${rev ? R.nFases : "?"}</b><span>fases</span></div><div><b>${rev ? R.nComp : "?"}</b><span>componentes</span></div>
      <div><b style="font-size:1rem">${rev ? esc(R.nome) : "?"}</b><span>sistema</span></div></div>
      ${rev ? `<p><b>${esc(R.tipo)}</b>. Estados presentes: ${R.estados.map(e => ({ s: "sólido", l: "líquido", g: "gasoso" })[e]).join(", ") || "—"}.</p>
      <p class="dica">Componentes: ${R.componentes.map(c => SUBST[c].nome).join(", ") || "—"}.</p>
      ${R.metodos.length ? `<details class="caixa"><summary>Processos possíveis (${R.metodos.length})</summary><ul>${R.metodos.map(m => `<li><a href="#/processo/${m.id}">${esc(nomeMetodo(m.id))}</a>: ${esc(m.porque)}</li>`).join("")}</ul></details>` : ""}
      ${ehSuperior() && R.gibbs ? `<p class="revisao">Regra das fases de Gibbs (sem reação, C independentes): F = C − P + 2 = ${R.gibbs.C} − ${R.gibbs.P} + 2 = <b>${R.gibbs.F}</b>. ${R.gibbs.F === 0 ? "Sistema invariante: T e P ficam fixos (como no ponto triplo)." : ""}</p>` : ""}`
      : `<p class="dica">A classificação está escondida para você tentar primeiro no FaseCheck. Para ver agora, marque “mostrar a classificação”.</p>`}
      <div class="linha"><button type="button" class="bt verde" id="mbFaz" ${S.itens.length ? "" : "disabled"}>🔎 Fazer o FaseCheck deste sistema</button></div>`;
    $("#mbAvisos", el).innerHTML = R.avisos.map(a => `<p class="nota">${esc(a)}</p>`).join("");
    const b = $("#mbFaz", el); if (b) b.onclick = () => { const id = "fasecheck:" + chave(); fasecheck($("#mbFC", el), atual(), { itens: S.itens.map(i => ({ ...i })), id, titulo: "FaseCheck deste sistema", aoTerminar: () => { S.revelar = true; $("#mbRev", el).checked = true; atualizar(); } }); $("#mbFC", el).scrollIntoView({ behavior: "smooth" }); };
    meus();
  }
  const chave = () => S.itens.map(i => i.mat).sort().join("+") + "@" + Math.round(S.T);
  function meus(){
    const L = P.sistemas;
    $("#mbMeus", el).innerHTML = L.length ? `<details class="caixa"><summary>Meus sistemas (${L.length})</summary><ul>${L.map((s, k) => `<li><button type="button" class="bt mini" data-abre="${k}">${esc(s.nome)}</button> <button type="button" class="bt mini" data-apaga="${k}" aria-label="Apagar">✕</button></li>`).join("")}</ul></details>` : "";
    $$("[data-abre]", el).forEach(b => b.onclick = () => { const s = L[+b.dataset.abre]; Object.assign(S, { itens: s.itens.map(i => ({ ...i })), T: s.T, P: s.P, fechado: s.fechado, gas: s.gas, agitado: false }); atualizar(); });
    $$("[data-apaga]", el).forEach(b => b.onclick = () => { L.splice(+b.dataset.apaga, 1); salvar(); meus(); });
  }
  $("#mbVirt", el).onchange = prateleira;
  $("#mbT", el).oninput = e => { S.tend = Math.sign(+e.target.value - S.T); S.T = +e.target.value; atualizar(); };
  $("#mbP", el).onchange = e => { S.P = +e.target.value; atualizar(); };
  $$("[data-dt]", el).forEach(b => b.onclick = () => { S.tend = Math.sign(+b.dataset.dt); S.T = Math.max(-30, Math.min(150, S.T + +b.dataset.dt)); atualizar(); });
  $("#mbAgitar", el).onclick = () => { S.agitado = true; S.repouso = 5; $("#mbRep", el).value = "5"; atualizar(); };
  $("#mbRep", el).onchange = e => { S.repouso = +e.target.value; atualizar(); };
  $("#mbFech", el).onchange = e => { S.fechado = e.target.checked; atualizar(); };
  $("#mbGas", el).onchange = e => { S.gas = e.target.checked; if (S.gas) S.fechado = true; atualizar(); };
  $("#mbVazio", el).onclick = () => { S.itens = []; S.agitado = false; $("#mbFC", el).innerHTML = ""; atualizar(); };
  $("#mbSalvar", el).onclick = () => { if (!S.itens.length) return; const nome = prompt("Nome do sistema:", S.itens.map(i => MAT[i.mat].nome.split(" (")[0]).join(", ")); if (!nome) return; P.sistemas.push({ nome: nome.slice(0, 80), itens: S.itens.map(i => ({ ...i })), T: S.T, P: S.P, fechado: S.fechado, gas: S.gas }); if (P.sistemas.length > 40) P.sistemas.shift(); salvar(); meus(); };
  $("#mbPart", el).onclick = e => { const on = !visor.modoParticulas; visor.particulas(on); e.currentTarget.setAttribute("aria-pressed", String(on)); };
  $("#mbNarrar", el).onclick = () => { if (!R || !R.fases.length) return ler("O recipiente está vazio."); ler(`O recipiente tem ${R.fases.length} porções distintas. ` + R.fases.map(descreverFase).join(" ")); };
  $("#mbRev", el).onchange = e => { S.revelar = e.target.checked; atualizar(); };
  editorPesos($("#mbPesos", el));
  prateleira(); atualizar();
  return { desmontar(){ visor.parar(); if (m3) m3.parar(); } };
}
