/* =========================================================
   NÚCLEO LAB · laboratórios virtuais
   01 Fusão D–T · 02 Fissão e reação em cadeia · 03 Radioatividade, meia-vida e blindagem · 04 Usina nuclear (PWR)
   Cada simulador tem controles acessíveis, resultados em texto (lidos pelo leitor de tela) e animação
   que para com "menos movimento" (botão ♿).
   ========================================================= */
import { $, $$, esc, api, num, cient, simples, semMovimento, celebrar, prepararCanvas, ler, legendaSom } from "./util.js?v=20261220b";
import * as F from "./fisica.js";

const SIMS = [
  { id: "fusao", slug: "fusao-dt", ic: "☀️", nome: "Fusão D–T" },
  { id: "fissao", slug: "fissao-u235", ic: "💥", nome: "Fissão e reação em cadeia" },
  { id: "radioatividade", slug: "radioatividade-meia-vida", ic: "☢️", nome: "Meia-vida e blindagem" },
  { id: "usina", slug: "usina-nuclear-pwr", ic: "🏭", nome: "Usina nuclear (PWR)" }
];
const usados = new Set();
async function registrarUso(slug){
  if (usados.has(slug)) return; usados.add(slug);
  try { celebrar(await api("simulador", { slug })); } catch (e) { usados.delete(slug); }
}

export async function montar(el, ctx, args){
  await Promise.race([ctx.pronto(), new Promise(r => setTimeout(r, 1500))]);
  const atual = SIMS.find(s => s.id === args[0]) || SIMS[0];
  el.innerHTML = `
  <section class="painel">
    <span class="selo">🔬 Laboratórios virtuais · Linha 3: experimentação científica</span>
    <h1>Laboratórios do NÚCLEO LAB</h1>
    <p class="muted">${simples() ? "Mexa nos controles e veja o que acontece. Os números mudam na hora." : "Modifique os parâmetros, observe o comportamento do sistema e compare com as previsões teóricas. As hipóteses de cada modelo estão indicadas."}</p>
    <nav class="abas-sim" aria-label="Escolha o laboratório">
      ${SIMS.map(s => `<a class="btn ${s.id === atual.id ? "pri" : ""}" href="#/laboratorios/${s.id}" ${s.id === atual.id ? 'aria-current="page"' : ""}>${s.ic} ${s.nome}</a>`).join("")}
    </nav>
  </section>
  <div id="simArea"></div>`;
  const area = $("#simArea", el);
  if (!ctx.simAtivo(atual.slug)) {
    area.innerHTML = `<section class="painel"><h2>${atual.ic} ${atual.nome}</h2><p>Este laboratório está desativado pelo administrador no momento. Escolha outro acima.</p></section>`;
    return {};
  }
  const sim = { fusao: simFusao, fissao: simFissao, radioatividade: simRadio, usina: simUsina }[atual.id](area, () => registrarUso(atual.slug), ctx);
  // o leitor de tela anuncia o valor do controle deslizante: com aria-valuetext ele ouve "10²¹ reações" ou "20%", e não só "21" ou "20"
  const valorFalado = () => $$('input[type="range"]', area).forEach(r => { const o = $(`label[for="${r.id}"] output`, area); if (o && o.textContent) r.setAttribute("aria-valuetext", o.textContent); });
  area.addEventListener("input", valorFalado); area.addEventListener("change", valorFalado); valorFalado();
  return { desmontar(){ sim && sim.parar && sim.parar(); }, redesenhar(){ sim && sim.texto && sim.texto(); } };
}

/* utilitário: laço de animação que respeita "menos movimento" e para fora da tela */
function laco(desenhar, el){
  let raf = 0, pausado = semMovimento(), t0 = performance.now(), visivel = true;
  const passo = agora => { const dt = Math.min(0.05, (agora - t0) / 1000); t0 = agora; if (!pausado && visivel) desenhar(dt); raf = requestAnimationFrame(passo); };
  raf = requestAnimationFrame(passo);
  // fora da tela (rolou a página), a animação não gasta bateria
  const io = el && "IntersectionObserver" in window ? new IntersectionObserver(es => { visivel = es[0].isIntersecting; }, { threshold: 0.01 }) : null;
  if (io) io.observe(el);
  return {
    get pausado(){ return pausado; }, set pausado(v){ pausado = v; },
    set visivel(v){ visivel = v; },
    parar(){ cancelAnimationFrame(raf); if (io) io.disconnect(); }
  };
}
function botaoPausa(bt, l, rotulo = "animação"){
  const upd = () => { bt.setAttribute("aria-pressed", String(l.pausado)); bt.textContent = l.pausado ? `▶ Continuar ${rotulo}` : `⏸ Pausar ${rotulo}`; };
  bt.onclick = () => { l.pausado = !l.pausado; upd(); };
  upd();
}

/* =========================================================
   01 · FUSÃO D–T
   ========================================================= */
function simFusao(area, usar, ctx){
  area.innerHTML = `
  <section class="painel sim" aria-labelledby="tFus">
    <span class="selo lar">Simulador 01 · Fusão nuclear controlada</span>
    <h2 id="tFus">Fusão deutério–trítio no plasma</h2>
    <p class="equacao">²H + ³H → ⁴He (3,5 MeV) + n (14,1 MeV) &nbsp;·&nbsp; 17,6 MeV por reação</p>
    <div class="sim-grade" style="margin-top:12px">
      <div class="ctrl-box">
        <div class="ctrl"><label for="fT"><span>Temperatura do plasma</span><output id="oT"></output></label><input type="range" id="fT" min="10" max="800" step="5" value="150" aria-describedby="oT"></div>
        <div class="ctrl"><label for="fN"><span>Densidade do plasma (n)</span><output id="oN"></output></label><input type="range" id="fN" min="0.1" max="3" step="0.1" value="1"></div>
        <div class="ctrl"><label for="fTau"><span>Tempo de confinamento (τ)</span><output id="oTau"></output></label><input type="range" id="fTau" min="0.1" max="6" step="0.1" value="1"></div>
        <p class="dica" id="fDica"></p>
      </div>
      <div>
        <div class="tela"><span class="rot-canto">Plasma D–T (ilustrativo)</span><canvas id="cvFus" aria-hidden="true"></canvas></div>
        <div class="btns"><button type="button" class="btn peq" id="fPausa"></button><button type="button" class="btn peq" id="fOuvir">🔊 Descrever</button><span class="muted" id="fCont" aria-live="off"></span></div>
      </div>
    </div>
    <div class="kpis" id="fRes" aria-live="polite"></div>
    <div class="ctrl"><span class="rot"><span>Produto triplo n·T·τ em relação ao critério de ignição (Lawson)</span><span class="val" id="oLaw"></span></span>
      <div class="progresso" role="progressbar" aria-labelledby="oLaw" aria-valuemin="0" aria-valuemax="100" id="pLaw"><i></i></div></div>
    <p id="fStatus"></p>
    <div class="bloco" id="fV3"></div>
  </section>

  <section class="painel sim">
    <h2>Para onde vão os 17,6 MeV?</h2>
    <div class="grade duas">
      <div class="cartao"><h3>🟠 Hélio-4 (partícula alfa): 3,5 MeV · 20%</h3><p>${simples() ? "Tem carga elétrica, fica presa no campo magnético e esquenta o próprio plasma." : "Carregada (+2), fica confinada pelo campo magnético e cede energia ao plasma: é o autoaquecimento que pode levar à ignição."}</p></div>
      <div class="cartao"><h3>⚪ Nêutron: 14,1 MeV · 80%</h3><p>${simples() ? "Não tem carga, escapa do plasma e esquenta a parede do reator. Esse calor pode gerar eletricidade." : "Sem carga, escapa do confinamento e deposita sua energia no revestimento (blanket), que aquece o fluido de trabalho do ciclo térmico; no lítio do revestimento, também produz trítio."}</p></div>
    </div>
    <h3>Quanta energia?</h3>
    <div class="ctrl"><label for="fReac"><span>Número de reações de fusão</span><output id="oReac"></output></label><input type="range" id="fReac" min="15" max="25" step="0.5" value="21"></div>
    <div class="kpis" id="fEnergia" aria-live="polite"></div>
    <p class="formula">Hipóteses: 1 MeV = 1,602 × 10⁻¹³ J; 1 kWh = 3,6 × 10⁶ J; conversão de calor em eletricidade com eficiência de 33%; consumo de 160 kWh por residência por mês.</p>
    <div class="bloco lar"><h3>⚠️ Fusão para energia × armas termonucleares</h3><p>${simples() ? "Na usina de fusão há só alguns gramas de combustível, a reação é controlada e para sozinha se algo der errado. O calor vira eletricidade. Uma arma libera tudo de uma vez, de forma destrutiva." :
      "Em um reator de fusão há poucos gramas de combustível no plasma; a reação é contínua, controlada e se extingue sozinha se o confinamento falhar, e a energia é aproveitada como calor. Uma arma termonuclear libera energia de forma instantânea e descontrolada, com consequências humanitárias e ambientais devastadoras."}</p></div>
  </section>`;

  function opc3(){ return { Tm: +$("#fT").value, n: +$("#fN").value, tau: +$("#fTau").value }; }
  const v3 = visorLab(ctx, usar, $("#fV3"), { titulo: "Plasma de fusão no tokamak", construtor: "construirPlasma", opcoes: opc3,
    texto: simples() ? "Os controles acima mudam o plasma 3D: mais quente, mais rápido e mais fusões. Use 🕶️ RA para pôr o tokamak na mesa e 🥽 RV para olhar de dentro." : "A cena 3D segue a temperatura, a densidade e o confinamento escolhidos acima: a taxa de fusões acompanha ⟨σv⟩, o hélio fica preso no campo e o nêutron escapa até a parede. Em RA e RV, ⏭ (ou um toque nos óculos) alterna entre plasma frio, operação e ignição." });
  const cv = $("#cvFus");
  let ctxCv = prepararCanvas(cv, 0.62, 230);
  const ro = new ResizeObserver(() => { ctxCv = prepararCanvas(cv, 0.62, 230); }); ro.observe(cv.parentElement);
  let st = {};
  const P = [];
  let fusoes = 0;
  const nova = tipo => ({ tipo, x: Math.random(), y: Math.random(), a: Math.random() * 6.283, vida: 0 });
  for (let i = 0; i < 26; i++) P.push(nova(i % 2 ? "T" : "D"));

  function calcular(){
    if (v3.cena) v3.cena.ajustar(opc3());
    const Tm = +$("#fT").value;                  // milhões de K
    const TkeV = Tm * 1e6 / F.KEV_K;
    const n = +$("#fN").value * 1e20, tau = +$("#fTau").value;
    const r = F.fusao({ TkeV, n, tau });
    st = { Tm, TkeV, n, tau, r, rel: Math.min(1, r.sv / 8.7e-22) };
    $("#oT").textContent = `${num(Tm)} milhões de K (${num(TkeV, 1)} keV)`;
    $("#oN").textContent = `${num(n / 1e20, 1)} × 10²⁰ partículas/m³`;
    $("#oTau").textContent = `${num(tau, 1)} s`;
    $("#fRes").innerHTML = `
      <div class="kpi cian"><span>Reatividade ⟨σv⟩</span><b>${cient(r.sv)}</b><small>m³/s</small></div>
      <div class="kpi"><span>Reações por m³ a cada segundo</span><b>${cient(r.taxa)}</b><small>(n/2)²·⟨σv⟩</small></div>
      <div class="kpi lar"><span>Potência de fusão</span><b>${num(r.potencia / 1e6, 2)} MW/m³</b><small>17,6 MeV por reação</small></div>
      <div class="kpi ${r.ignicao ? "ok" : ""}"><span>Produto triplo n·T·τ</span><b>${cient(r.triplo)}</b><small>keV·s/m³ (meta: 3 × 10²¹)</small></div>`;
    const pct = Math.min(100, r.fracaoLawson * 100);
    $("#oLaw").textContent = `${num(r.fracaoLawson * 100)}%`;
    $("#pLaw").setAttribute("aria-valuenow", String(Math.round(pct)));
    $("#pLaw i").style.width = pct + "%";
    $("#fStatus").innerHTML = r.ignicao ? `<span class="regime crit">✓ Condição de ignição atingida</span> O aquecimento pelas partículas alfa pode sustentar o plasma sozinho.`
      : `<span class="regime sub">Abaixo da ignição</span> ${Tm < 50 ? "A temperatura está baixa: os núcleos quase não vencem a repulsão elétrica." : "Aumente a densidade ou o tempo de confinamento."} É preciso aquecimento externo.`;
    $("#fDica").textContent = simples() ? "Quanto mais quente, mais rápido os núcleos se movem e mais se fundem. Mas quente demais também não ajuda: a melhor faixa é perto de 150 a 800 milhões de graus."
      : "A reatividade D–T cresce muito entre 10 e 70 keV e depois cai um pouco. Os reatores visam cerca de 15 keV (≈ 170 milhões de K), o melhor compromisso entre reatividade e perdas por radiação.";
    const N = Math.pow(10, +$("#fReac").value);
    const e = F.energiaReacoes(N, F.E_FUSAO_MEV);
    const massa = N * (2.014 + 3.016) * 1.66054e-27 * 1000;   // gramas de D + T
    $("#oReac").textContent = `${cient(N, 2)} reações`;
    $("#fEnergia").innerHTML = `
      <div class="kpi"><span>Combustível consumido (D + T)</span><b>${cient(massa, 3)} g</b></div>
      <div class="kpi lar"><span>Energia liberada</span><b>${cient(e.J)} J</b><small>${cient(e.kWh)} kWh de calor</small></div>
      <div class="kpi cian"><span>Eletricidade (η = 33%)</span><b>${cient(e.kWh * 0.33)} kWh</b></div>
      <div class="kpi ok"><span>Residências por um mês</span><b>${num(Math.floor(e.kWh * 0.33 / 160))}</b><small>160 kWh cada</small></div>`;
  }
  $$("#fT,#fN,#fTau,#fReac").forEach(i => i.addEventListener("input", () => { calcular(); usar(); }));
  calcular();

  const l = laco(dt => {
    const { g, w, h } = ctxCv;
    g.clearRect(0, 0, w, h);
    const vel = 0.05 + 0.25 * Math.sqrt(st.Tm / 800);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.vida += dt;
      const v = p.tipo === "n" ? 0.55 : p.tipo === "He" ? 0.18 : vel;
      p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt * (w / h);
      if (p.tipo === "n" || p.tipo === "He") { if (p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05 || p.vida > 3) P.splice(i, 1); continue; }
      if (p.x < 0.03 || p.x > 0.97) { p.a = Math.PI - p.a; p.x = Math.min(0.97, Math.max(0.03, p.x)); }
      if (p.y < 0.05 || p.y > 0.95) { p.a = -p.a; p.y = Math.min(0.95, Math.max(0.05, p.y)); }
      p.a += (Math.random() - 0.5) * 0.4 * dt;
    }
    // colisões D–T → fusão (probabilidade proporcional à reatividade relativa)
    const D = P.filter(p => p.tipo === "D"), T = P.filter(p => p.tipo === "T");
    for (const d of D) for (const t of T) {
      const dx = (d.x - t.x) * w, dy = (d.y - t.y) * h;
      if (dx * dx + dy * dy < 220 && Math.random() < st.rel * 0.5) {
        const cx = (d.x + t.x) / 2, cy = (d.y + t.y) / 2, a = Math.random() * 6.283;
        P.splice(P.indexOf(d), 1); P.splice(P.indexOf(t), 1);
        P.push({ tipo: "He", x: cx, y: cy, a, vida: 0 }, { tipo: "n", x: cx, y: cy, a: a + Math.PI, vida: 0 }, { tipo: "flash", x: cx, y: cy, vida: 0 });
        P.push(nova("D"), nova("T"));   // reabastecimento de combustível
        fusoes++; $("#fCont").textContent = `Fusões na animação: ${fusoes}`;
        if (fusoes % 10 === 1) legendaSom("[fusão D–T: 17,6 MeV]");
        break;
      }
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i], x = p.x * w, y = p.y * h;
      if (p.tipo === "flash") { if (p.vida > 0.5) { P.splice(i, 1); continue; } p.vida += dt; g.beginPath(); g.arc(x, y, 6 + p.vida * 60, 0, 7); g.fillStyle = `rgba(255,214,120,${0.6 - p.vida})`; g.fill(); continue; }
      const cor = { D: "#38d5f0", T: "#b79cff", He: "#fb923c", n: "#e2e8f0" }[p.tipo];
      const r = p.tipo === "n" ? 4 : p.tipo === "He" ? 8 : p.tipo === "T" ? 7.5 : 6.5;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = cor; g.shadowColor = cor; g.shadowBlur = 10; g.fill(); g.shadowBlur = 0;
      if (w > 340) { g.fillStyle = "#03121f"; g.font = "800 9px Inter,system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(p.tipo === "He" ? "α" : p.tipo, x, y + 0.5); }
    }
    // legenda
    g.font = "700 11px Inter,system-ui"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    [["#38d5f0", "D deutério"], ["#b79cff", "T trítio"], ["#fb923c", "⁴He"], ["#e2e8f0", "n nêutron"]].forEach(([c, t], i) => { const col = w < 400 ? i % 2 : i, lin = w < 400 ? 1 - Math.floor(i / 2) : 0, x = 10 + col * 96, y = h - 16 - lin * 16; g.fillStyle = c; g.fillRect(x, y, 10, 10); g.fillStyle = "#bcd3ea"; g.fillText(t, x + 14, y + 9); });
  }, cv);
  botaoPausa($("#fPausa"), l);
  $("#fOuvir").onclick = () => ler(`Plasma a ${num(st.Tm)} milhões de kelvins. Reatividade ${cient(st.r.sv)} metros cúbicos por segundo. ${st.r.ignicao ? "Condição de ignição atingida." : "Abaixo da ignição."} Na animação, núcleos de deutério e trítio colidem; quando se fundem, saem um núcleo de hélio-4 e um nêutron rápido.`);
  return { parar(){ l.parar(); ro.disconnect(); v3.parar(); }, texto: calcular };
}

/* =========================================================
   02 · FISSÃO E REAÇÃO EM CADEIA
   ========================================================= */
function simFissao(area, usar, ctx){
  area.innerHTML = `
  <section class="painel sim" aria-labelledby="tFis">
    <span class="selo lar">Simulador 02 · Fissão do urânio-235</span>
    <h2 id="tFis">Reação em cadeia controlada</h2>
    <p class="equacao">n + ²³⁵U → ²³⁶U* → fragmentos (ex.: ¹⁴¹Ba + ⁹²Kr) + 3 n + ~200 MeV</p>
    <div class="sim-grade" style="margin-top:12px">
      <div class="ctrl-box">
        <div class="ctrl"><label for="xBar"><span>Barras de controle inseridas</span><output id="oBar"></output></label><input type="range" id="xBar" min="0" max="100" step="1" value="20"></div>
        <div class="ctrl"><label for="xEnr"><span>Enriquecimento em ²³⁵U</span><output id="oEnr"></output></label><input type="range" id="xEnr" min="0.7" max="5" step="0.1" value="3.5"></div>
        <label class="linha-ck"><input type="checkbox" id="xMod" checked> Moderador (água) presente</label>
        <div class="btns"><button type="button" class="btn perigo" id="xScram">🛑 SCRAM (inserir todas as barras)</button><button type="button" class="btn peq" id="xCrit">🎯 Ajustar para k = 1</button></div>
        <p class="dica">${simples() ? "As barras de controle “comem” nêutrons. A água freia os nêutrons para eles quebrarem mais urânio." : "As barras absorvem nêutrons; o moderador reduz a energia dos nêutrons à faixa térmica, em que a fissão do ²³⁵U é muito mais provável."}</p>
      </div>
      <div>
        <div class="tela"><span class="rot-canto">Gerações de nêutrons (ilustrativo)</span><canvas id="cvFis" aria-hidden="true"></canvas></div>
        <div class="btns"><button type="button" class="btn peq" id="xPausa"></button><button type="button" class="btn peq" id="xReinicia">↺ Recomeçar</button><button type="button" class="btn peq" id="xOuvir">🔊 Descrever</button></div>
      </div>
    </div>
    <div class="kpis" id="xRes" aria-live="polite"></div>
    <p id="xRegime" aria-live="polite"></p>
    <div class="bloco" id="xV3"></div>
    <h3>Fissões em cada geração (a partir de 100 nêutrons)</h3>
    <div class="tela" style="background:#061224"><canvas id="cvGer" role="img" aria-label="Gráfico de barras das fissões por geração"></canvas></div>
    <p class="formula">Modelo didático: k = ν · p, com ν = 2,43 nêutrons por fissão e p = probabilidade de um nêutron causar nova fissão (depende do moderador, do enriquecimento e das barras; o restante escapa ou é absorvido). Energia: 200 MeV = 3,2 × 10⁻¹¹ J por fissão.</p>
  </section>
  <section class="painel sim">
    <h2>Fissão × fusão</h2>
    <div class="tabela-box"><table class="tab comparar"><caption class="so-leitor">Comparação entre fissão e fusão</caption>
      <thead><tr><th scope="col">Aspecto</th><th scope="col">Fissão (²³⁵U)</th><th scope="col">Fusão (D–T)</th></tr></thead>
      <tbody>
        <tr><td>O que acontece</td><td>Núcleo pesado se divide</td><td>Núcleos leves se unem</td></tr>
        <tr><td>Energia por reação</td><td>~200 MeV</td><td>17,6 MeV</td></tr>
        <tr><td>Energia por massa de combustível</td><td>~0,85 MeV por núcleon (200 ÷ 236)</td><td>~3,5 MeV por núcleon (17,6 ÷ 5), cerca de 4 vezes mais</td></tr>
        <tr><td>Condição</td><td>Nêutrons lentos e massa crítica; temperatura comum</td><td>Plasma a ~150 milhões de K, confinado</td></tr>
        <tr><td>Rejeitos</td><td>Produtos de fissão de alta atividade, alguns de meia-vida longa</td><td>Sem produtos de fissão; ativação de materiais pelos nêutrons, de meia-vida menor</td></tr>
        <tr><td>Situação tecnológica</td><td>Em uso comercial (ex.: Angra 1 e 2)</td><td>Em pesquisa (ex.: ITER)</td></tr>
      </tbody></table></div>
  </section>`;

  function opc3(){ return { barras: +$("#xBar").value / 100, enr: +$("#xEnr").value, moderador: $("#xMod").checked }; }
  const v3 = visorLab(ctx, usar, $("#xV3"), { titulo: "Reação em cadeia", construtor: "construirCadeia", opcoes: opc3,
    texto: simples() ? "Os mesmos controles acima mexem no reator 3D: veja os nêutrons quebrando os núcleos e as barras descendo. Use 🕶️ RA para pôr o reator na mesa e 🥽 RV para entrar nele." : "A cena 3D segue as barras, o enriquecimento e o moderador escolhidos acima: cada nêutron causa nova fissão com probabilidade k/ν. Em RA e RV, ⏭ (ou um toque nos óculos) alterna entre crítico, supercrítico, SCRAM e sem moderador." });
  const cv = $("#cvFis"), cvG = $("#cvGer");
  let c1 = prepararCanvas(cv, 0.62, 230), c2 = prepararCanvas(cvG, 0.36, 170);
  const ro = new ResizeObserver(() => { c1 = prepararCanvas(cv, 0.62, 230); c2 = prepararCanvas(cvG, 0.36, 170); grafico(); }); ro.observe(cv.parentElement);
  let k = 1;
  function calcular(){
    const ins = +$("#xBar").value / 100, enr = +$("#xEnr").value, mod = $("#xMod").checked;
    k = F.fatorK({ moderador: mod, insercao: ins, enriquecimento: enr });
    const reg = F.regime(k);
    $("#oBar").textContent = `${Math.round(ins * 100)}%`;
    $("#oEnr").textContent = `${num(enr, 1)}%${enr < 1 ? " (urânio natural)" : ""}`;
    const g10 = F.geracoes(k, 100, 10);
    const fis10 = g10.reduce((a, b) => a + b, 0);
    $("#xRes").innerHTML = `
      <div class="kpi ${reg === "crit" ? "ok" : reg === "super" ? "lar" : "cian"}"><span>Fator de multiplicação k</span><b>${num(k, 3)}</b></div>
      <div class="kpi"><span>Nêutrons que geram nova fissão</span><b>${num(100 * k / F.NU, 1)}%</b><small>de cada ${num(F.NU, 2)} liberados</small></div>
      <div class="kpi lar"><span>Fissões em 10 gerações</span><b>${cient(fis10)}</b><small>${cient(fis10 * F.E_FISSAO_MEV * F.MEV_J)} J</small></div>`;
    const txt = { sub: ["sub", "Subcrítico (k < 1)", simples() ? "A reação vai diminuindo até parar." : "Cada geração tem menos fissões: a reação em cadeia se extingue. É o estado do reator desligado."],
                  crit: ["crit", "Crítico (k = 1)", simples() ? "A reação fica constante: é assim que a usina funciona." : "Cada geração mantém o mesmo número de fissões: potência constante. É o regime normal de operação."],
                  super: ["super", "Supercrítico (k > 1)", simples() ? "A reação cresce a cada geração. Os operadores inserem as barras para controlar." : "O número de fissões cresce a cada geração. Em reatores, isso é corrigido em segundos pelas barras e pelo efeito de temperatura do moderador."] }[reg];
    $("#xRegime").innerHTML = `<span class="regime ${txt[0]}">${txt[1]}</span> ${esc(txt[2])}${!mod ? ` <b>Sem moderador, os nêutrons continuam rápidos e quase não fissionam o ²³⁵U: a reação não se sustenta.</b>` : ""}`;
    grafico(); if (v3.cena) v3.cena.ajustar(opc3());
  }
  function grafico(){
    const { g, w, h } = c2;
    g.clearRect(0, 0, w, h);
    const ger = F.geracoes(k, 100, 12, 1e7);
    const max = Math.max(...ger), lmax = Math.log10(Math.max(10, max));
    const bw = (w - 40) / ger.length;
    g.font = "700 10px Inter,system-ui"; g.textAlign = "center";
    ger.forEach((v, i) => {
      const bh = Math.max(2, (Math.log10(Math.max(1, v)) / lmax) * (h - 36));
      g.fillStyle = k > 1.005 ? "#fb7185" : k < 0.995 ? "#38d5f0" : "#34d399";
      g.fillRect(30 + i * bw + 3, h - 20 - bh, bw - 6, bh);
      g.fillStyle = "#bcd3ea"; g.fillText(String(i), 30 + i * bw + bw / 2, h - 6);
      if (bw > 30) g.fillText(cient(v, 1), 30 + i * bw + bw / 2, h - 24 - bh);
    });
    g.save(); g.translate(10, h / 2); g.rotate(-Math.PI / 2); g.fillText("fissões (escala log)", 0, 0); g.restore();
    cvG.setAttribute("aria-label", `Fissões por geração com k = ${num(k, 3)}: começa em 100 e chega a ${cient(ger[ger.length - 1], 1)} na geração 12.`);
  }
  $$("#xBar,#xEnr,#xMod").forEach(i => i.addEventListener("input", () => { calcular(); usar(); }));
  $("#xMod").addEventListener("change", () => { calcular(); usar(); });
  $("#xScram").onclick = () => { $("#xBar").value = 100; calcular(); usar(); legendaSom("[alarme: SCRAM, barras inseridas]"); };
  $("#xCrit").onclick = () => {
    const mod = $("#xMod").checked, enr = +$("#xEnr").value;
    const k0 = F.fatorK({ moderador: mod, insercao: 0, enriquecimento: enr });
    const x = k0 <= 1 ? 0 : Math.min(1, (1 - 1 / k0) / 0.6);
    $("#xBar").value = Math.round(x * 100); calcular(); usar();
    if (k0 < 1) ler("Mesmo com as barras todas fora, k fica abaixo de 1. Aumente o enriquecimento ou ligue o moderador.");
  };
  calcular();

  // animação: grade de núcleos; a cada geração, N·k núcleos fissionam
  let nucleos = [], fisAtivas = [], neutrons = [], geracao = 0, nAtivo = 6, tGer = 0;
  function reiniciar(){
    const { w, h } = c1;
    nucleos = []; const cols = Math.max(7, Math.floor(w / 46)), lin = Math.max(5, Math.floor(h / 46));
    for (let i = 0; i < cols; i++) for (let j = 0; j < lin; j++) nucleos.push({ x: (i + 0.5) / cols, y: (j + 0.5) / lin, ok: true });
    fisAtivas = []; neutrons = []; geracao = 0; nAtivo = 6; tGer = 0.9;
  }
  reiniciar();
  const l = laco(dt => {
    const { g, w, h } = c1;
    tGer += dt;
    if (tGer > 1.1) {
      tGer = 0; geracao++;
      const disp = nucleos.filter(n => n.ok);
      if (!disp.length || nAtivo < 1) { nucleos.forEach(n => n.ok = true); nAtivo = 6; geracao = 0; }
      const qtd = Math.min(disp.length, Math.max(0, Math.round(nAtivo)));
      const novos = [];
      for (let i = 0; i < qtd; i++) {
        const n = disp.splice(Math.floor(Math.random() * disp.length), 1)[0];
        n.ok = false; novos.push({ ...n, vida: 0 });
        for (let j = 0; j < 3; j++) neutrons.push({ x: n.x, y: n.y, a: Math.random() * 6.283, vida: 0, util: j < Math.round(k * 3 / F.NU) });
      }
      fisAtivas.push(...novos);
      nAtivo = Math.max(0, nAtivo * k + (Math.random() - 0.5) * 0.6);
      if (nAtivo > 40) nAtivo = 40;
      nucleos.forEach(n => { if (!n.ok && Math.random() < 0.08) n.ok = true; });   // novo combustível
    }
    g.clearRect(0, 0, w, h);
    const ins = +$("#xBar").value / 100;
    // barras de controle (de cima para baixo)
    for (let b = 1; b <= 3; b++) { const x = (b / 4) * w; g.fillStyle = "rgba(148,163,184,.55)"; g.fillRect(x - 5, 0, 10, h * ins); }
    for (const n of nucleos) { g.beginPath(); g.arc(n.x * w, n.y * h, 9, 0, 7); g.fillStyle = n.ok ? "#22c55e" : "rgba(34,197,94,.15)"; g.fill(); }
    for (let i = fisAtivas.length - 1; i >= 0; i--) {
      const f = fisAtivas[i]; f.vida += dt; if (f.vida > 0.9) { fisAtivas.splice(i, 1); continue; }
      const d = 4 + f.vida * 22;
      g.beginPath(); g.arc(f.x * w, f.y * h, 10 + f.vida * 40, 0, 7); g.fillStyle = `rgba(251,146,60,${0.5 - f.vida / 2})`; g.fill();
      g.fillStyle = "#fb923c"; g.beginPath(); g.arc(f.x * w - d, f.y * h, 6, 0, 7); g.fill(); g.beginPath(); g.arc(f.x * w + d, f.y * h, 5, 0, 7); g.fill();
    }
    for (let i = neutrons.length - 1; i >= 0; i--) {
      const n = neutrons[i]; n.vida += dt; if (n.vida > 1) { neutrons.splice(i, 1); continue; }
      n.x += Math.cos(n.a) * 0.18 * dt; n.y += Math.sin(n.a) * 0.18 * dt * (w / h);
      g.beginPath(); g.arc(n.x * w, n.y * h, 3, 0, 7); g.fillStyle = n.util ? "#e2e8f0" : "rgba(226,232,240,.35)"; g.fill();
    }
    g.fillStyle = "#eef6ff"; g.font = "800 12px Inter,system-ui"; g.textAlign = "left";
    g.textAlign = "right"; g.fillText(`Geração ${geracao} · k = ${num(k, 2)}`, w - 10, 20);
  }, cv);
  botaoPausa($("#xPausa"), l);
  $("#xReinicia").onclick = reiniciar;
  $("#xOuvir").onclick = () => ler(`Fator de multiplicação ${num(k, 3)}. ${$("#xRegime").textContent} Na animação, núcleos de urânio em verde se dividem em dois fragmentos laranja e liberam nêutrons; as barras cinzas descem conforme a inserção.`);
  return { parar(){ l.parar(); ro.disconnect(); v3.parar(); }, texto: calcular };
}

/* =========================================================
   03 · RADIOATIVIDADE, MEIA-VIDA E BLINDAGEM
   ========================================================= */
function unidadeTempo(h){
  if (h < 48) return `${num(h, 1)} h`;
  const d = h / 24; if (d < 730) return `${num(d, 1)} dias`;
  return `${num(d / 365.25, d / 365.25 < 100 ? 1 : 0)} anos`;
}
function simRadio(area, usar, ctx){
  area.innerHTML = `
  <section class="painel sim" aria-labelledby="tRad">
    <span class="selo lar">Simulador 03 · Decaimento radioativo</span>
    <h2 id="tRad">Meia-vida: N(t) = N₀ · (1/2)<sup>t / T½</sup></h2>
    <div class="sim-grade">
      <div class="ctrl-box">
        <label class="campo"><span>Radioisótopo</span><select id="rIso">${F.ISOTOPOS.map(i => `<option value="${i.id}">${esc(i.nome)} · T½ = ${unidadeTempo(i.meiaVidaH)}</option>`).join("")}<option value="livre">Personalizado (1 a 24 h)</option></select></label>
        <div class="ctrl" id="rLivreBox" hidden><label for="rMeia"><span>Meia-vida (T½)</span><output id="oMeia"></output></label><input type="range" id="rMeia" min="1" max="24" step="1" value="6"></div>
        <div class="ctrl"><label for="rT"><span>Tempo decorrido</span><output id="oTd"></output></label><input type="range" id="rT" min="0" max="8" step="0.1" value="2"></div>
        <p class="dica" id="rUso"></p>
      </div>
      <div>
        <div class="tela"><span class="rot-canto">100 núcleos: cada um decai ao acaso</span><canvas id="cvNuc" role="img"></canvas></div>
      </div>
    </div>
    <div class="kpis" id="rRes" aria-live="polite"></div>
    <div class="tela" style="background:#061224;margin-top:10px"><canvas id="cvCurva" role="img"></canvas></div>
    <p class="formula"><b>Becquerel (Bq)</b> mede a atividade da fonte: 1 Bq = 1 decaimento por segundo. <b>Gray (Gy)</b> mede a energia absorvida por quem recebe a radiação: 1 Gy = 1 J/kg. A atividade cai junto com o número de núcleos: A = λN, com λ = ln 2 / T½.</p>
  </section>

  <section class="painel sim" aria-labelledby="tBlind">
    <h2 id="tBlind">Blindagem: o que barra cada radiação?</h2>
    <div class="btns" role="group" aria-label="Tipo de radiação">
      <button type="button" class="btn" data-rad="alfa" aria-pressed="true">α Alfa</button>
      <button type="button" class="btn" data-rad="beta" aria-pressed="false">β Beta</button>
      <button type="button" class="btn" data-rad="gama" aria-pressed="false">γ Gama</button>
    </div>
    <div id="rSvg"></div>
    <div class="blindagem" id="rBlind" aria-live="polite"></div>
    <div class="bloco" id="rV3"></div>
    <div class="bloco"><h3>🛡️ Os três pilares da proteção radiológica</h3>
      <ul class="lista"><li><b>Tempo:</b> quanto menos tempo perto da fonte, menor a dose.</li><li><b>Distância:</b> a intensidade de uma fonte pontual cai com o quadrado da distância (dobrar a distância reduz a um quarto).</li><li><b>Blindagem:</b> o material certo entre você e a fonte.</li></ul></div>
  </section>`;

  // blindagem em 3D, RA e RV (rad é declarado mais abaixo; opcoes só é lida depois)
  const barr3 = { papel: true, aluminio: true, chumbo: true }, TIPOS3 = ["alfa", "beta", "gama"];
  const todas3 = () => $("[data-bar3=todas]").getAttribute("aria-pressed") === "true";
  const v3 = visorLab(ctx, usar, $("#rV3"), { titulo: "Blindagem α β γ", construtor: "construirBlindagem",
    texto: simples() ? "Veja as partículas saindo da fonte e batendo nas barreiras. Tire uma barreira para ver até onde cada radiação chega. Use 🕶️ RA para pôr na mesa e 🥽 RV para ver com óculos de celular." : "A fonte emite a radiação escolhida acima e o detector conta o que atravessa. Tire ou recoloque cada barreira para comparar os alcances. Em RA e RV, ⏭ (ou um toque nos óculos) troca o tipo de radiação.",
    extra: `<div class="btns" role="group" aria-label="Barreiras na cena 3D">${[["papel", "📄 Papel"], ["aluminio", "🥫 Alumínio"], ["chumbo", "🧱 Chumbo"]].map(([k, t]) => `<button type="button" class="btn peq" data-bar3="${k}" aria-pressed="true">${t}</button>`).join("")}<button type="button" class="btn peq" data-bar3="todas" aria-pressed="false">α β γ Todas juntas</button></div>`,
    opcoes: () => ({ tipo: todas3() ? 3 : TIPOS3.indexOf(rad), barreiras: { ...barr3 } }) });
  $$("[data-bar3]").forEach(b => b.onclick = () => {
    const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); usar();
    if (b.dataset.bar3 === "todas") { if (v3.cena) v3.cena.irEtapa(on ? 3 : TIPOS3.indexOf(rad)); return; }
    barr3[b.dataset.bar3] = on; if (v3.cena) v3.cena.barreira(b.dataset.bar3, on);
  });
  const cvN = $("#cvNuc"), cvC = $("#cvCurva");
  let cN = prepararCanvas(cvN, 0.62, 220), cC = prepararCanvas(cvC, 0.42, 200);
  const ro = new ResizeObserver(() => { cN = prepararCanvas(cvN, 0.62, 220); cC = prepararCanvas(cvC, 0.42, 200); curva(); nucleos(); }); ro.observe(cvN.parentElement);
  // cada núcleo tem um "tempo de vida" sorteado (exponencial), em meias-vidas: t = −log2(u)
  const vidas = Array.from({ length: 100 }, () => -Math.log2(Math.random() || 1e-9));
  let meiaH = 6, tMV = 2, est = {};
  function calcular(){
    const iso = F.ISOTOPOS.find(i => i.id === $("#rIso").value);
    $("#rLivreBox").hidden = !!iso;
    meiaH = iso ? iso.meiaVidaH : +$("#rMeia").value;
    tMV = +$("#rT").value;
    $("#oMeia").textContent = `${meiaH} h`;
    const tH = tMV * meiaH;
    $("#oTd").textContent = `${unidadeTempo(tH)} (${num(tMV, 1)} meias-vidas)`;
    est = F.decaimento(1e6, meiaH * 3600, tH * 3600);
    $("#rUso").textContent = iso ? `Uso: ${iso.uso}. Emissão: ${iso.emissao}.` : "Ex.: o tecnécio-99m, muito usado em exames, tem T½ de cerca de 6 h.";
    $("#rRes").innerHTML = `
      <div class="kpi cian"><span>Núcleos restantes N(t)</span><b>${num(Math.round(est.N))}</b><small>de 1.000.000 (${num(est.fracao * 100, 1)}%)</small></div>
      <div class="kpi lar"><span>Atividade A(t) = λN</span><b>${cient(est.atividadeBq, 3)} Bq</b><small>decaimentos por segundo</small></div>
      <div class="kpi"><span>Constante de decaimento λ</span><b>${cient(est.lambda, 3)}</b><small>por segundo</small></div>
      <div class="kpi"><span>Núcleos que já decaíram</span><b>${num(1e6 - Math.round(est.N))}</b></div>`;
    curva(); nucleos();
  }
  function curva(){
    const { g, w, h } = cC;
    g.clearRect(0, 0, w, h);
    const x0 = 46, y0 = h - 30, W = w - x0 - 12, H = h - 46;
    g.strokeStyle = "#2c5d94"; g.lineWidth = 1; g.font = "700 10px Inter,system-ui"; g.fillStyle = "#bcd3ea"; g.textAlign = "center";
    for (let i = 0; i <= 8; i++) { const x = x0 + W * i / 8; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - H); g.stroke(); g.fillText(`${i}T½`, x, y0 + 14); }
    g.textAlign = "right"; [1, 0.5, 0.25, 0.125].forEach(f => { const y = y0 - H * f; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + W, y); g.stroke(); g.fillText(f === 1 ? "N₀" : `N₀/${1 / f}`, x0 - 4, y + 3); });
    g.strokeStyle = "#38d5f0"; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= 160; i++) { const t = 8 * i / 160, x = x0 + W * t / 8, y = y0 - H * Math.pow(0.5, t); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    const xp = x0 + W * tMV / 8, yp = y0 - H * Math.pow(0.5, tMV);
    g.setLineDash([5, 4]); g.strokeStyle = "#fb923c"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xp, y0); g.lineTo(xp, yp); g.lineTo(x0, yp); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(xp, yp, 6, 0, 7); g.fillStyle = "#fb923c"; g.fill();
    g.textAlign = "left"; g.fillStyle = "#eef6ff"; g.font = "800 11px Inter,system-ui"; g.fillText(`${num(est.fracao * 100, 1)}% restante`, Math.min(xp + 8, w - 110), Math.max(14, yp - 8));
    cvC.setAttribute("aria-label", `Curva de decaimento: depois de ${num(tMV, 1)} meias-vidas restam ${num(est.fracao * 100, 1)}% dos núcleos. A cada meia-vida a quantidade cai pela metade.`);
  }
  function nucleos(){
    const { g, w, h } = cN;
    g.clearRect(0, 0, w, h);
    const cols = 10, lin = 10, topo = 30, cw = w / cols, ch = (h - 22 - topo) / lin, r = Math.max(4, Math.min(cw, ch) * 0.32);
    let vivos = 0;
    vidas.forEach((v, i) => {
      const vivo = v > tMV; if (vivo) vivos++;
      const x = (i % cols + 0.5) * cw, y = topo + (Math.floor(i / cols) + 0.5) * ch;
      g.beginPath(); g.arc(x, y, r, 0, 7);
      g.fillStyle = vivo ? "#fb923c" : "rgba(148,163,184,.3)"; g.fill();
    });
    g.fillStyle = "#eef6ff"; g.font = "800 12px Inter,system-ui"; g.textAlign = "left";
    g.fillText(`🟠 ${vivos} ainda radioativos · ⚪ ${100 - vivos} já decaíram`, 8, h - 6);
    cvN.setAttribute("aria-label", `Amostra de 100 núcleos sorteados: ${vivos} ainda radioativos e ${100 - vivos} já decaíram. A conta com 1 milhão de núcleos prevê ${num(Math.pow(0.5, tMV) * 100, 1)}%.`);
  }
  $$("#rIso,#rMeia,#rT").forEach(i => i.addEventListener("input", () => { calcular(); usar(); }));
  $("#rIso").addEventListener("change", () => { calcular(); usar(); });
  calcular();

  // blindagem
  let rad = "alfa";
  function blindagem(){
    const B = F.BLINDAGEM[rad];
    const para = B.papel[0] ? 0 : B.aluminio[0] ? 1 : B.chumbo[0] ? 2 : 3;
    const xs = [150, 270, 400], fim = para < 3 ? xs[para] - 8 : 520;
    const cor = { alfa: "#fb923c", beta: "#38d5f0", gama: "#b79cff" }[rad];
    const onda = rad === "gama";
    $("#rSvg").innerHTML = `<svg viewBox="0 0 540 150" class="usina-svg" role="img" aria-label="${esc(`Radiação ${rad}: ${para === 0 ? "barrada pela folha de papel" : para === 1 ? "atravessa o papel e é barrada pelo alumínio" : "atravessa papel e alumínio e é atenuada pelo chumbo"}`)}">
      <circle cx="40" cy="75" r="22" fill="#fde047"/><text x="40" y="80" text-anchor="middle" font-size="16" font-weight="900" fill="#1c1917">☢</text>
      ${onda ? `<path d="M64 75 ${Array.from({ length: Math.ceil((fim - 64) / 20) }, (_, i) => `q 5 -14 10 0 t 10 0`).join(" ")}" fill="none" stroke="${cor}" stroke-width="3"/>`
        : `<line x1="64" y1="75" x2="${fim}" y2="75" stroke="${cor}" stroke-width="4" marker-end="url(#ponta)"/>`}
      <defs><marker id="ponta" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${cor}"/></marker></defs>
      <rect x="146" y="25" width="6" height="100" fill="#f8fafc"/><text x="149" y="142" text-anchor="middle" font-size="11" fill="#bcd3ea" font-weight="700">papel</text>
      <rect x="262" y="25" width="14" height="100" fill="#cbd5e1"/><text x="269" y="142" text-anchor="middle" font-size="11" fill="#bcd3ea" font-weight="700">alumínio</text>
      <rect x="392" y="25" width="40" height="100" fill="#64748b"/><text x="412" y="142" text-anchor="middle" font-size="11" fill="#bcd3ea" font-weight="700">chumbo/concreto</text>
      ${para === 2 ? `<line x1="432" y1="75" x2="500" y2="75" stroke="${cor}" stroke-width="2" stroke-dasharray="4 4" opacity=".5"/>` : ""}
    </svg>`;
    $("#rBlind").innerHTML = [["papel", "📄 Folha de papel"], ["aluminio", "🥫 Placa de alumínio (3 mm)"], ["chumbo", "🧱 Chumbo ou concreto"]]
      .map(([k, t]) => `<div class="cartao ${B[k][0] ? "para" : "passa"}"><b>${t}</b>${B[k][0] ? "✅ " : "⚠️ "}${esc(B[k][1])}</div>`).join("");
    $$("[data-rad]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.rad === rad)));
    if (v3.cena) { $("[data-bar3=todas]").setAttribute("aria-pressed", "false"); v3.cena.irEtapa(TIPOS3.indexOf(rad)); }
  }
  $$("[data-rad]").forEach(b => b.onclick = () => { rad = b.dataset.rad; blindagem(); usar(); });
  blindagem();
  return { parar(){ ro.disconnect(); v3.parar(); }, texto: calcular };
}

/* =========================================================
   04 · USINA NUCLEAR VIRTUAL (PWR)
   ========================================================= */
const ETAPAS = [
  { id: "reator", nome: "1. Vaso do reator e combustível (UO₂)", etapa: "Energia nuclear → térmica",
    det: "A fissão controlada do ²³⁵U nas pastilhas de dióxido de urânio aquece a água pressurizada do circuito primário (cerca de 320 °C, sem ferver, a cerca de 155 atm)." },
  { id: "vapor", nome: "2. Gerador de vapor", etapa: "Transferência de calor",
    det: "Separa o circuito primário (fechado, em contato com o combustível) do secundário. A água do secundário ferve e vira vapor a alta pressão, sem se misturar com a do primário." },
  { id: "turbina", nome: "3. Turbina e gerador elétrico", etapa: "Térmica → mecânica → elétrica",
    det: "O vapor gira as pás da turbina (energia mecânica), acoplada ao gerador, que por indução eletromagnética produz corrente alternada." },
  { id: "condensador", nome: "4. Condensador", etapa: "Resfriamento e ciclo fechado",
    det: "Água externa (em Angra, água do mar) resfria o vapor que saiu da turbina e o devolve ao estado líquido para reiniciar o ciclo. É para onde vai cerca de 2/3 do calor do reator." },
  { id: "rede", nome: "5. Subestação, rede e residências", etapa: "Distribuição da eletricidade",
    det: "Transformadores elevam a tensão para a transmissão a longa distância; perto das cidades, outras subestações a reduzem até chegar às casas." }
];
function simUsina(area, usar, ctx){
  area.innerHTML = `
  <section class="painel sim" aria-labelledby="tUs">
    <span class="selo lar">Simulador 04 · Usina nuclear virtual (PWR)</span>
    <h2 id="tUs">Do núcleo do átomo à tomada da sua casa</h2>
    <p class="muted">Toque em cada parte da usina (ou use Tab e Enter) para ver o que acontece nela.</p>
    <div class="tela" style="padding:6px;overflow-x:auto"><div style="min-width:640px">${svgUsina()}</div></div><p class="dica">No celular, arraste o esquema para o lado.</p>
    <div class="bloco" id="uEtapa" aria-live="polite"></div>
    <div class="btns"><button type="button" class="btn peq" id="uOuvir">🔊 Ouvir o caminho da energia</button></div>
  </section>
  <section class="painel sim" aria-labelledby="tUs3">
    <span class="selo">🥽 3D · RA · RV · Linha 4: tecnologias imersivas</span>
    <h2 id="tUs3">A usina inteira em 3D, RA e RV</h2>
    <p class="muted">${simples() ? "Veja todo o caminho: do núcleo do urânio até a luz acesa na tomada. O passeio anda sozinho. Toque 🕶️ RA para pôr a usina na mesa ou 🥽 RV para entrar nela com óculos de celular." : "O caminho completo da energia: fissão no núcleo do ²³⁵U, reator, gerador de vapor, turbina e gerador, condensador, transformador, linhas de transmissão, poste e tomada. O passeio guiado avança a cada 8 s; os botões abaixo (ou as partes do esquema acima) levam a câmera direto a uma etapa. 🕶️ RA coloca a maquete sobre a mesa; 🥽 RV abre em óculos de celular ou visor WebXR, onde um toque ou o gatilho do controle passa para a próxima parte."}</p>
    <div class="btns" id="u3dEtapas" role="group" aria-label="Ir para uma parte da usina em 3D"></div>
    <div class="palco-box alto" id="u3d"></div>
    <div id="u3dBarra"></div>
    <p class="bloco" id="u3dTxt" style="margin-top:6px"></p>
    <p class="formula">Maquete didática, fora de escala: a lupa acima da contenção amplia um único núcleo de urânio; numa usina real há trilhões de fissões por segundo em cada vareta.</p>
  </section>
  <section class="painel sim" aria-labelledby="tUs2">
    <h2 id="tUs2">Balanço de energia em kWh</h2>
    <div class="form-grade">
      <label class="campo"><span>Potência elétrica líquida (MW)</span><input type="number" id="uP" min="100" max="3000" value="1350" inputmode="decimal"></label>
      <label class="campo"><span>Eficiência térmica (%)</span><input type="number" id="uEf" min="20" max="50" value="33" inputmode="decimal"></label>
      <label class="campo"><span>Tempo de operação (horas)</span><input type="number" id="uH" min="1" max="8760" value="720" inputmode="numeric"></label>
      <label class="campo"><span>Perdas na transmissão (%)</span><input type="number" id="uPerd" min="0" max="30" value="7" inputmode="decimal"></label>
      <label class="campo"><span>Consumo por residência (kWh/mês)</span><input type="number" id="uCasa" min="50" max="1000" value="160" inputmode="numeric"></label>
      <label class="campo"><span>Consumo por pessoa (kWh/mês)</span><input type="number" id="uPes" min="20" max="500" value="55" inputmode="numeric"></label>
    </div>
    <p class="btns"><button type="button" class="btn peq" data-pre="angra1">Angra 1 (640 MW)</button><button type="button" class="btn peq" data-pre="angra2">Angra 2 (1.350 MW)</button><button type="button" class="btn peq" data-pre="dia">1.000 MW por 24 h</button></p>
    <div class="kpis" id="uRes" aria-live="polite"></div>
    <h3>Para onde vai a energia</h3>
    <div id="uFluxo"></div>
    <p class="formula">E = P × Δt (em kWh, com P em kW) · P<sub>térmica</sub> = P<sub>elétrica</sub> ÷ η · E<sub>entregue</sub> = E × (1 − perdas) · residências = E<sub>entregue</sub> ÷ (consumo mensal × Δt/720 h). Fator de capacidade de 100% no período; mês de 720 h.</p>
  </section>`;

  let sel = "reator";
  function etapa(){
    const e = ETAPAS.find(x => x.id === sel);
    $("#uEtapa").innerHTML = `<span class="selo">${esc(e.etapa)}</span><h3 style="margin-top:6px">${esc(e.nome)}</h3><p>${esc(e.det)}</p>`;
    $$(".usina-svg .etapa").forEach(g => g.setAttribute("aria-pressed", String(g.dataset.e === sel)));
  }
  const u3 = visorUsina(ctx, usar);
  $$(".usina-svg .etapa").forEach(g => {
    const ir = () => { sel = g.dataset.e; etapa(); usar(); u3.ir(sel); };
    g.addEventListener("click", ir);
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(); } });
  });
  etapa();
  $("#uOuvir").onclick = () => ler(ETAPAS.map(e => `${e.nome}: ${e.etapa}. ${e.det}`).join(" "));

  const PRE = { angra1: [640, 33, 720], angra2: [1350, 35, 720], dia: [1000, 33, 24] };
  $$("[data-pre]").forEach(b => b.onclick = () => { const [p, ef, hh] = PRE[b.dataset.pre]; $("#uP").value = p; $("#uEf").value = ef; $("#uH").value = hh; calcular(); usar(); });
  // valor fora da faixa: a conta usa o limite e a página diz qual número usou (o texto nunca contradiz o campo em silêncio)
  let ajustes = [];
  function val(id, min, max, nome, un){
    const v = parseFloat(String($(id).value).replace(",", ".")), u = Math.min(max, Math.max(min, isFinite(v) ? v : min));
    if (u !== v) ajustes.push(`${nome}: ${isFinite(v) ? `${num(v)} ${un} está fora da faixa (${num(min)} a ${num(max)})` : "campo vazio"}; a conta usou ${num(u)} ${un}`);
    return u;
  }
  function calcular(){
    ajustes = [];
    const P = val("#uP", 100, 3000, "Potência", "MW"), ef = val("#uEf", 20, 50, "Eficiência", "%") / 100, hh = val("#uH", 1, 8760, "Tempo", "h"), perd = val("#uPerd", 0, 30, "Perdas", "%") / 100, casa = val("#uCasa", 50, 1000, "Consumo por residência", "kWh"), pes = val("#uPes", 20, 500, "Consumo por pessoa", "kWh");
    const r = F.usina({ potenciaMW: P, eficiencia: ef, horas: hh, perdas: perd, consumoCasa: casa, consumoPessoa: pes });
    const termJ = r.termica * 1e6 * hh * 3600;
    $("#uRes").innerHTML = `
      <div class="kpi lar"><span>Potência térmica do reator</span><b>${num(r.termica)} MWt</b></div>
      <div class="kpi"><span>Energia elétrica gerada</span><b>${num(r.energia)} kWh</b><small>${cient(r.energia / 1e6, 3)} GWh</small></div>
      <div class="kpi cian"><span>Entregue à distribuição</span><b>${num(r.distribuida)} kWh</b><small>perdas: ${num(r.perdasKWh)} kWh</small></div>
      <div class="kpi ok"><span>Residências atendidas</span><b>${num(r.casas)}</b><small>no período de ${num(hh)} h</small></div>
      <div class="kpi ok"><span>Pessoas atendidas</span><b>${num(r.pessoas)}</b></div>
      <div class="kpi"><span>²³⁵U fissionado no período</span><b>${num(F.massaU235(termJ) / 1000, 1)} kg</b><small>200 MeV por fissão</small></div>
      ${ajustes.length ? `<p class="dica" style="grid-column:1/-1">⚠️ ${ajustes.map(esc).join(". ")}.</p>` : ""}`;
    const total = r.termica * hh * 1000;
    const parte = (v, c, t) => `<div style="flex:${Math.max(0.02, v / total)};background:${c};min-width:8px" title="${esc(t)}"></div>`;
    $("#uFluxo").innerHTML = `<div style="display:flex;height:26px;border-radius:10px;overflow:hidden;border:1px solid var(--borda)" role="img" aria-label="${esc(`Do calor do reator, ${num(ef * 100)}% vira eletricidade; ${num((1 - ef) * 100)}% é calor rejeitado no condensador; a rede perde ${num(perd * 100)}% da eletricidade.`)}">
      ${parte(r.distribuida, "#34d399", "Entregue às residências")}${parte(r.perdasKWh, "#fbbf24", "Perdas na transmissão")}${parte(r.calorRejeitado, "#475569", "Calor rejeitado no condensador")}</div>
      <p class="dica">🟩 entregue às residências (${num(r.distribuida / total * 100, 1)}%) · 🟨 perdas na rede (${num(r.perdasKWh / total * 100, 1)}%) · ⬛ calor rejeitado no condensador (${num(r.calorRejeitado / total * 100, 1)}%).
      ${simples() ? "A maior parte do calor não vira eletricidade: isso acontece em toda usina térmica." : "A eficiência limitada é uma consequência da Segunda Lei da Termodinâmica e vale para qualquer usina térmica (nuclear, carvão, gás)."}</p>`;
  }
  $$("#uP,#uEf,#uH,#uPerd,#uCasa,#uPes").forEach(i => i.addEventListener("input", () => { calcular(); usar(); }));
  calcular();
  return { parar(){ u3.parar(); }, texto(){ etapa(); calcular(); } };
}
/* visor 3D genérico de um laboratório (fusão, fissão, blindagem): palco + botões RA/RV.
   A cena segue os controles do laboratório (opcoes()); RA e RV abrem com o estado atual. */
function visorLab(ctx, usar, el, { titulo, texto, construtor, opcoes = () => ({}), extra = "" }){
  const st = { palco: null, cena: null, parado: false };
  el.innerHTML = `<h3>🥽 ${esc(titulo)} em 3D, RA e RV</h3><p class="muted">${texto}</p>${extra}<div class="palco-box" data-v="palco"></div><div data-v="barra"></div>`;
  const semVisor = m => { const p = el.querySelector('[data-v="palco"]'); if (p) p.outerHTML = `<div class="sem3d"><p>${m}</p></div>`; };
  (async () => {
    if (!ctx || !ctx.simAtivo("visor-nuclear-xr")) return semVisor("O visor 3D está desativado pelo administrador no momento.");
    const vv = new URL(import.meta.url).search, C3 = await import("./cena3d.js" + vv), X = await import("./xr.js" + vv);
    if (st.parado) return;
    if (!C3.suporta3D()) return semVisor("<b>Este aparelho ou navegador não exibe 3D (WebGL).</b> A animação 2D acima mostra o mesmo fenômeno.");
    const construir = (o = {}) => X[construtor](C3, { tour: false, ...opcoes(), ...o });
    st.palco = new C3.Palco(el.querySelector('[data-v="palco"]'), { rotuloAria: titulo });
    st.cena = st.palco.mostrar(construir());
    const barra = el.querySelector('[data-v="barra"]');
    barra.innerHTML = C3.barraPalco({});
    C3.ligarBarra(barra.querySelector(".palco-barra"), st.palco, { construir, titulo, descrever: () => ler(st.cena.descricao) });
    barra.addEventListener("click", usar);
  })().catch(e => { console.error(e); semVisor("Não foi possível carregar o visor 3D."); });
  return { get cena(){ return st.cena; }, parar(){ st.parado = true; if (st.palco) st.palco.destruir(); } };
}
/* visor 3D da usina completa (mesmo motor da aba 3D · RA · RV), carregado só quando o laboratório abre */
function visorUsina(ctx, usar){
  let palco = null, cena = null, parado = false, anim = 0, pendente = null;
  const caixa = $("#u3d"), txt = $("#u3dTxt"), nav = $("#u3dEtapas");
  const semVisor = m => { caixa.outerHTML = `<div class="sem3d"><p>${m}</p></div>`; nav.remove(); txt.remove(); };
  /* leva a câmera até a parte escolhida (instantâneo com "menos movimento") */
  function focar(e){
    if (!palco) return;
    const C = palco.controles, alvo = e ? e.mundo : [0, 1.2, 0];
    const d = e ? e.dist : 21, fim = e ? [alvo[0] + d * 0.35, alvo[1] + d * 0.45, alvo[2] + d * 0.85] : [0, 8, 21];
    const a0 = C.target.clone(), c0 = palco.camera.position.clone(), t0 = performance.now(), dur = semMovimento() ? 0 : 800;
    cancelAnimationFrame(anim);
    const passo = agora => {
      const k = dur ? Math.min(1, (agora - t0) / dur) : 1, s = k * k * (3 - 2 * k);
      C.target.set(a0.x + (alvo[0] - a0.x) * s, a0.y + (alvo[1] - a0.y) * s, a0.z + (alvo[2] - a0.z) * s);
      palco.camera.position.set(c0.x + (fim[0] - c0.x) * s, c0.y + (fim[1] - c0.y) * s, c0.z + (fim[2] - c0.z) * s);
      if (k < 1) anim = requestAnimationFrame(passo);
    };
    anim = requestAnimationFrame(passo);
  }
  function mostrarEtapa(i, e){
    $$("[data-u3]", nav).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.u3 === i)));
    txt.innerHTML = `<b>${esc(e.curto)} · ${esc(e.titulo)}.</b> ${esc(e.texto)}`;
  }
  function ir(i){ if (!cena) { pendente = i; return; } cena.irEtapa(i, true); focar(cena.etapas[i]); }
  (async () => {
    if (!ctx || !ctx.simAtivo("visor-nuclear-xr")) return semVisor("O visor 3D está desativado pelo administrador no momento.");
    const vv = new URL(import.meta.url).search, C3 = await import("./cena3d.js" + vv), X = await import("./xr.js" + vv);
    if (parado) return;
    if (!C3.suporta3D()) return semVisor("<b>Este aparelho ou navegador não exibe 3D (WebGL).</b> O esquema e o texto acima mostram o mesmo caminho da energia.");
    nav.innerHTML = X.ETAPAS_USINA.map((e, i) => `<button type="button" class="btn peq" data-u3="${i}" aria-pressed="false">${esc(e.curto)}</button>`).join("")
      + `<button type="button" class="btn peq" data-u3="geral">🔭 Visão geral</button>`;
    const construir = (o = {}) => X.construirUsina(C3, o);
    palco = new C3.Palco(caixa, { rotuloAria: "Usina nuclear em 3D, do núcleo do átomo à tomada" });
    cena = palco.mostrar(construir());
    cena.aoMudar = mostrarEtapa; mostrarEtapa(cena.etapaAtual, X.ETAPAS_USINA[cena.etapaAtual]);
    $("#u3dBarra").innerHTML = C3.barraPalco({});
    C3.ligarBarra($("#u3dBarra .palco-barra"), palco, { construir, titulo: "Do núcleo do átomo à tomada", descrever: () => ler(X.ETAPAS_USINA.map(e => `${e.titulo}. ${e.texto}`).join(" ")) });
    $("#u3dBarra").addEventListener("click", usar);
    nav.addEventListener("click", ev => {
      const b = ev.target.closest("[data-u3]"); if (!b) return;
      usar();
      if (b.dataset.u3 === "geral") return focar(null);
      ir(+b.dataset.u3);
    });
    if (pendente !== null) ir(pendente);
  })().catch(e => { console.error(e); semVisor("Não foi possível carregar o visor 3D."); });
  const MAPA = { reator: 1, vapor: 2, turbina: 3, condensador: 4, rede: 5 };
  return {
    ir(id){ ir(MAPA[id] ?? 1); },
    parar(){ parado = true; cancelAnimationFrame(anim); if (palco) palco.destruir(); }
  };
}
function svgUsina(){
  const caixa = (id, x, y, w, h, cor, t1, t2) => `<g class="etapa" data-e="${id}" tabindex="0" role="button" aria-label="${esc(t1)}">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${cor}" stroke="#2c5d94" stroke-width="2"/>
    <text x="${x + w / 2}" y="${y + h / 2 - 3}" text-anchor="middle" font-size="13" font-weight="800" fill="#eef6ff">${t1}</text>
    <text x="${x + w / 2}" y="${y + h / 2 + 13}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#bcd3ea">${t2}</text></g>`;
  return `<svg class="usina-svg" viewBox="0 0 760 300" role="group" aria-label="Esquema de uma usina nuclear PWR com 5 partes clicáveis">
    <rect x="10" y="20" width="250" height="250" rx="20" fill="none" stroke="#475569" stroke-width="2" stroke-dasharray="6 5"/>
    <text x="135" y="40" text-anchor="middle" font-size="11" fill="#8fb0cf" font-weight="700">edifício de contenção</text>
    <path class="fluxo" d="M95 120 C 95 80, 190 80, 190 120" fill="none" stroke="#fb7185" stroke-width="5"/>
    <path class="fluxo" d="M190 200 C 190 240, 95 240, 95 200" fill="none" stroke="#38bdf8" stroke-width="5"/>
    <path class="fluxo" d="M220 130 C 280 100, 300 100, 330 110" fill="none" stroke="#e2e8f0" stroke-width="5"/>
    <path class="fluxo" d="M420 190 C 420 240, 260 250, 220 200" fill="none" stroke="#7dd3fc" stroke-width="4"/>
    <path class="fluxo" d="M500 230 C 540 260, 590 260, 600 230" fill="none" stroke="#34d399" stroke-width="4"/>
    <path class="fluxo" d="M500 120 L 600 120" fill="none" stroke="#fbbf24" stroke-width="5"/>
    ${caixa("reator", 40, 120, 110, 80, "#3b1d2e", "Reator", "nuclear → térmica")}
    ${caixa("vapor", 165, 120, 85, 80, "#16324f", "Gerador", "de vapor")}
    ${caixa("turbina", 330, 80, 170, 80, "#1e3a5f", "Turbina + gerador", "térmica → elétrica")}
    ${caixa("condensador", 360, 180, 140, 60, "#0f3b3b", "Condensador", "resfria o vapor")}
    ${caixa("rede", 600, 80, 150, 80, "#3a2c08", "Rede e casas", "distribuição")}
    <text x="620" y="262" font-size="11" fill="#a7f3d0" font-weight="700">água de resfriamento (mar)</text>
    <text x="40" y="292" font-size="10.5" fill="#bcd3ea" font-weight="700">vermelho: circuito primário · azul-claro: secundário · amarelo: eletricidade</text>
  </svg>`;
}
