/* RadioLab 3D · Laboratório Virtual de Radioatividade (V7.0, seção 22). #/laboratorio e #/laboratorio/<id>
   Cada experimento: introdução, objetivo, fundamentação, hipótese, variáveis, procedimento, simulação (dados e gráficos),
   interpretação, conclusão, questões e referências. Os números das simulações são dados simulados. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { marcar, pergunta } from "./blocos.js";
import { REFS } from "./jornada/indice.js";
import { EXPERIMENTOS, REFS_LAB, AVISO } from "./lab/experimentos.js";
import * as MV from "./lab/mv.js";
import { linhas, barras, COR } from "./lab/grafico.js";
import * as CAD from "./lab/caderno.js";
import { comMeiaVida } from "./meiavida.js";

export const ref = k => REFS[k] || REFS_LAB[k] || "";
const calmo = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const tabela = (cab, linhas_) => `<div class="tab-rol"><table class="tab"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${linhas_.map(l => `<tr>${l.map(c => `<td>${esc(String(c))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

export function montar(el, ctx, [id]){
  const x = EXPERIMENTOS.find(e => e.id === id);
  if (!x) return lista(el);
  return experimento(el, ctx, x);
}

function lista(el){
  el.innerHTML = `
  <div class="cab"><h1>Laboratório Virtual</h1><p>Dez experimentos seguros e conceituais sobre radioatividade, cada um com hipótese, procedimento, dados, gráficos, interpretação e questões.</p></div>
  <p class="aviso-lab" role="note">${esc(AVISO)}</p>
  <ul class="lab-g">${EXPERIMENTOS.map(e => `<li><a class="lab-c" href="#/laboratorio/${e.id}"><span class="lab-i" aria-hidden="true">${e.ic}</span><b>${e.n}. ${esc(e.t)}</b><span>${esc(e.objetivo)}</span>${CAD.entrada("exp:" + e.id) ? `<small>📓 no caderno</small>` : ""}</a></li>`).join("")}</ul>
  <section class="painel lab-mais"><h2>Também no laboratório</h2><p class="linha"><a class="btn" href="#/meiavida">⏳ Simulador de meia-vida</a> <a class="btn sec" href="#/investigar">🔍 Investigações</a> <a class="btn sec" href="#/caderno">📓 Caderno científico</a> <a class="btn sec" href="#/mundoreal">🌎 Mundo Real</a></p></section>`;
}

function experimento(el, ctx, x){
  const D = ctx.D, chave = "exp:" + x.id, salvo = CAD.entrada(chave) || { campos: {} }, i = EXPERIMENTOS.indexOf(x);
  const ant = EXPERIMENTOS[i - 1], prox = EXPERIMENTOS[i + 1], m = s => marcar(D, s);
  el.innerHTML = `
  <p class="migalha"><a href="#/laboratorio">Laboratório Virtual</a> › experimento ${x.n} de ${EXPERIMENTOS.length}</p>
  <div class="cab"><h1>${x.ic} ${esc(x.t)}</h1></div>
  <p class="aviso-lab" role="note">${esc(AVISO)}</p>
  <article class="exp">
    <section class="painel"><h2>Introdução</h2><p>${m(x.intro)}</p><h2>Objetivo</h2><p>${m(x.objetivo)}</p></section>
    <section class="painel"><h2>Fundamentação teórica</h2><p>${m(x.fund)}</p></section>
    <section class="painel"><h2>Hipótese</h2><p class="pergunta-h">${m(x.hipotese)}</p>
      <label class="campo">A sua hipótese <textarea id="exH" rows="3" maxlength="2000" placeholder="Escreva o que você espera observar e por quê.">${esc(salvo.campos["Hipótese"] || "")}</textarea></label></section>
    <section class="painel"><h2>Variáveis</h2><dl class="vars"><div><dt>Independente (o que você muda)</dt><dd>${m(x.variaveis.ind)}</dd></div><div><dt>Dependente (o que você observa)</dt><dd>${m(x.variaveis.dep)}</dd></div><div><dt>Controladas (o que fica igual)</dt><dd>${m(x.variaveis.ctrl)}</dd></div></dl></section>
    <section class="painel"><h2>Procedimento virtual</h2><ol>${x.proc.map(p => `<li>${m(p)}</li>`).join("")}</ol></section>
    <section class="painel exp-sim"><h2>Simulação</h2><div id="exS"></div></section>
    <section class="painel"><h2>Dados${SELO[x.sim] ? ` <span class="simul">${SELO[x.sim]}</span>` : ""}</h2><div id="exD" aria-live="polite"><p class="dica">Faça a simulação para preencher os dados.</p></div></section>
    <section class="painel"><h2>Gráficos</h2><div id="exG"><p class="dica">O gráfico aparece com a simulação.</p></div></section>
    <section class="painel"><h2>Interpretação</h2><details><summary>Mostrar a interpretação (depois de fazer a simulação)</summary><p>${m(x.interp)}</p></details></section>
    <section class="painel"><h2>Conclusão</h2><details><summary>Mostrar a conclusão esperada</summary><p>${m(x.concl)}</p></details>
      <label class="campo">A sua conclusão <textarea id="exC" rows="3" maxlength="2000" placeholder="A hipótese se confirmou? Que evidências os dados deram?">${esc(salvo.campos["Conclusão"] || "")}</textarea></label>
      <p class="linha"><button type="button" class="btn" id="exCad">📓 Guardar no caderno</button> <span id="exCadR" role="status" class="dica"></span></p></section>
    <section class="painel"><h2>Questões</h2><ol class="qs">${x.q.map((q, k) => `<li class="bl-q" id="exQ${k}"></li>`).join("")}</ol><p id="exQR" class="dica" aria-live="polite"></p></section>
    <section class="painel"><h2>Referências</h2><ul class="refs">${x.refs.map(k => `<li>${esc(ref(k))}</li>`).join("")}</ul></section>
  </article>
  <nav class="linha pag">${ant ? `<a class="btn sec" href="#/laboratorio/${ant.id}">◀ ${esc(ant.t)}</a>` : ""}${prox ? `<a class="btn" href="#/laboratorio/${prox.id}">${esc(prox.t)} ▶</a>` : `<a class="btn" href="#/investigar">Investigações ▶</a>`}</nav>`;
  let acertos = 0, feitas = 0, dadosTxt = salvo.campos["Dados"] || "";
  x.q.forEach((q, k) => pergunta($("#exQ" + k, el), q, { D }, ok => { feitas++; if (ok) { acertos++; ctx.progresso.conquistar("bq", `exp-${x.id}-${k + 1}`); } if (feitas === x.q.length) $("#exQR", el).textContent = `${acertos} de ${x.q.length} certas.`; }));
  const C = { D, area: $("#exS", el), dados: $("#exD", el), graf: $("#exG", el), registrar: t => { dadosTxt = t; concluir(); } };
  /* XP (V8.0): hipótese escrita; experimento concluído = simulação feita + conclusão escrita */
  const concluir = () => { if (dadosTxt && $("#exC", el).value.trim().length >= 20) ctx.progresso.conquistar("exp", x.id); };
  $("#exH", el).addEventListener("change", e => { if (e.target.value.trim().length >= 10) ctx.progresso.conquistar("hip", "exp:" + x.id); });
  $("#exC", el).addEventListener("change", concluir);
  const sim = SIMS[x.sim](C) || {};
  $("#exCad", el).onclick = () => {
    const ok = CAD.guardar(chave, { tipo: "experimento", titulo: x.t, rota: `#/laboratorio/${x.id}`, campos: { "Hipótese": $("#exH", el).value, "Dados": dadosTxt, "Conclusão": $("#exC", el).value } });
    $("#exCadR", el).textContent = ok ? "Guardado no caderno deste aparelho." : "O navegador não deixou guardar.";
  };
  return { desmontar(){ if (sim.parar) sim.parar(); } };
}

/* ---------- as simulações ---------- */
/* grade de quadradinhos num canvas: vivos em vermelho, transformados em cinza */
function grade(cv, vivos){
  const n = vivos.length, lado = Math.ceil(Math.sqrt(n)), W = cv.clientWidth || 320, c = W / lado;
  cv.width = W * (devicePixelRatio || 1); cv.height = W * (devicePixelRatio || 1); cv.style.height = W + "px";
  const g = cv.getContext("2d"); g.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0); g.clearRect(0, 0, W, W);
  vivos.forEach((v, i) => { g.fillStyle = v ? "#EF4444" : "#d3dce5"; const x = (i % lado) * c, y = Math.floor(i / lado) * c; g.fillRect(x + c * 0.08, y + c * 0.08, c * 0.84, c * 0.84); });
}

/* o selo da seção Dados diz o que é simulado em cada experimento; tabelas de referência (UNSCEAR, base do IAEA) não levam selo */
const SELO = { populacao: "dados simulados", dados: "dados simulados", detector: "dados simulados", graficos: "dados simulados", fundo: "contagens simuladas", protecao: "índice ilustrativo" };

const SIMS = {
  populacao(C){
    C.area.innerHTML = `<div class="linha"><label class="campo">Núcleos <select id="pN"><option>100</option><option selected>400</option><option>1600</option></select></label>
      <button type="button" class="btn" id="pP">⏩ Passar uma meia-vida</button> <button type="button" class="btn sec" id="pT">Passar até 6</button> <button type="button" class="btn sec" id="pR">↺ Recomeçar</button></div>
      <canvas id="pC" class="lab-grade" role="img" aria-label="Grade de núcleos: vermelhos ainda não decaíram, cinza já decaíram"></canvas><p id="pS" role="status"></p>`;
    let N0, vivos, pts, r = MV.sorteio(Date.now() % 100000 + 3);
    const G = linhas(C.graf, { titulo: "Núcleos restantes por meia-vida", x: { rot: "meias-vidas passadas" }, y: { rot: "núcleos restantes" }, series: [{ nome: "x", cor: COR.s1, pts: [{ x: 0, y: 1 }] }], simulado: true, fmtX: v => MV.num(v, 0) });
    const mostrar = () => {
      grade($("#pC", C.area), vivos);
      const n = pts.length - 1, N = pts[n];
      $("#pS", C.area).textContent = `Depois de ${n} meia${n === 1 ? "" : "s"}-vida${n === 1 ? "" : "s"}: ${N} de ${N0} núcleos restantes (a fórmula prevê ${MV.num(N0 / 2 ** n, 1)}).`;
      const lin = pts.map((v, k) => [k, v, MV.num(N0 / 2 ** k, 1)]);
      C.dados.innerHTML = tabela(["Meias-vidas", "Restantes (sorteio)", "Restantes (fórmula)"], lin);
      G.atualizar({ series: [{ nome: "Sorteio", cor: COR.s1, marcas: true, pts: pts.map((v, k) => ({ x: k, y: v })) }, { nome: "Fórmula N₀ × (1/2)ⁿ", cor: COR.teoria, tracejado: true, pts: MV.curva(N0, 1, 6, 30).map(p => ({ x: p.t, y: p.N })) }], linhaY: { y: N0 / 2, rot: "metade" } });
      C.registrar(`N₀ = ${N0}. Restantes por meia-vida (sorteio): ${pts.join(", ")}. Fórmula: ${lin.map(l => l[2]).join(", ")}.`);
    };
    const reiniciar = () => { N0 = +$("#pN", C.area).value; vivos = Array(N0).fill(true); pts = [N0]; mostrar(); };
    const passo = () => { if (pts.length > 6) return; vivos = vivos.map(v => v && r() >= 0.5); pts.push(vivos.filter(Boolean).length); mostrar(); };
    $("#pP", C.area).onclick = passo; $("#pT", C.area).onclick = () => { while (pts.length <= 6) passo(); }; $("#pR", C.area).onclick = reiniciar; $("#pN", C.area).onchange = reiniciar;
    reiniciar();
  },

  dados(C){
    C.area.innerHTML = `<div class="linha"><label class="campo">Dados no começo <select id="dN"><option>50</option><option selected>200</option><option>1000</option></select></label>
      <button type="button" class="btn" id="dL">🎲 Lançar</button> <button type="button" class="btn sec" id="dT">Lançar até o fim (20)</button> <button type="button" class="btn sec" id="dR">↺ Recomeçar</button></div>
      <canvas id="dC" class="lab-grade" role="img" aria-label="Grade de dados: vermelhos continuam, cinza saíram com um 6"></canvas><p id="dS" role="status"></p>`;
    let n0, vivos, pts, r = MV.sorteio(Date.now() % 100000 + 11);
    const G = linhas(C.graf, { titulo: "Dados que continuam no jogo", x: { rot: "lançamentos" }, y: { rot: "dados no jogo" }, series: [{ nome: "x", cor: COR.s1, pts: [{ x: 0, y: 1 }] }], simulado: true, fmtX: v => MV.num(v, 0) });
    const mostrar = () => {
      grade($("#dC", C.area), vivos);
      const mv = MV.meiaVidaDosDados(pts.map((N, t) => ({ t, N })));
      $("#dS", C.area).textContent = `Lançamento ${pts.length - 1}: ${pts[pts.length - 1]} de ${n0} dados no jogo. ${mv == null ? "Ainda não chegou à metade." : `A metade foi alcançada em cerca de ${MV.num(mv, 1)} lançamentos (teoria: ${MV.num(MV.MEIA_VIDA_DADO, 1)}).`}`;
      C.dados.innerHTML = tabela(["Lançamento", "Dados no jogo", "Previsão n₀ × (5/6)ⁿ"], pts.map((v, k) => [k, v, MV.num(n0 * (5 / 6) ** k, 1)]));
      G.atualizar({ series: [{ nome: "Dados virtuais", cor: COR.s1, marcas: pts.length < 25, pts: pts.map((v, k) => ({ x: k, y: v })) }, { nome: "Previsão (5/6)ⁿ", cor: COR.teoria, tracejado: true, pts: Array.from({ length: Math.max(pts.length, 2) }, (_, k) => ({ x: k, y: n0 * (5 / 6) ** k })) }], linhaY: { y: n0 / 2, rot: "metade" } });
      C.registrar(`${n0} dados. No jogo depois de cada lançamento: ${pts.join(", ")}. Meia-vida estimada: ${mv == null ? "—" : MV.num(mv, 1)} lançamentos (teoria ${MV.num(MV.MEIA_VIDA_DADO, 2)}).`);
    };
    const reiniciar = () => { n0 = +$("#dN", C.area).value; vivos = Array(n0).fill(true); pts = [n0]; mostrar(); };
    const lanca = () => { if (pts.length > 20) return; vivos = vivos.map(v => v && r() >= 1 / 6); pts.push(vivos.filter(Boolean).length); mostrar(); };
    $("#dL", C.area).onclick = lanca; $("#dT", C.area).onclick = () => { while (pts.length <= 20) lanca(); }; $("#dR", C.area).onclick = reiniciar; $("#dN", C.area).onchange = reiniciar;
    reiniciar();
  },

  radiacoes(C){
    const RAD = { alfa: { s: "α", nome: "alfa", cor: "#EF4444", para: "papel", desvio: -0.35, carga: "+2", massa: "≈ 4 u (núcleo de hélio)", ion: "muito alto", pen: "baixa: papel, pele ou poucos cm de ar" },
      betaMenos: { s: "β⁻", nome: "beta menos", cor: "#257de0", para: "aluminio", desvio: 1, carga: "−1", massa: "≈ 0,00055 u (elétron)", ion: "médio", pen: "média: alguns mm de alumínio" },
      gama: { s: "γ", nome: "gama", cor: "#b8860b", para: "nenhuma", desvio: 0, carga: "0", massa: "0 (onda eletromagnética)", ion: "baixo", pen: "alta: reduzida por cm de chumbo ou concreto espesso, sem chegar a zero" } };
    const BAR = { nenhuma: "nenhuma barreira", papel: "folha de papel", aluminio: "alumínio (alguns mm)", chumbo: "chumbo (alguns cm)" }, ORD = ["nenhuma", "papel", "aluminio", "chumbo"];
    const vistos = {};
    C.area.innerHTML = `<fieldset class="campo"><legend>Radiação</legend>${Object.entries(RAD).map(([k, v], i) => `<label class="chk"><input type="radio" name="rR" value="${k}"${i ? "" : " checked"}> ${v.s} (${v.nome})</label>`).join("")}</fieldset>
      <fieldset class="campo"><legend>Barreira</legend>${ORD.map((k, i) => `<label class="chk"><input type="radio" name="rB" value="${k}"${i ? "" : " checked"}> ${BAR[k]}</label>`).join("")}</fieldset>
      <label class="chk"><input type="checkbox" id="rE"> Ligar o campo elétrico (placa + em cima, − embaixo)</label>
      <svg id="rS" class="rad-svg" viewBox="0 0 600 240" role="img" aria-label="Animação: a fonte à esquerda emite a radiação escolhida em direção à barreira"></svg><p id="rT" role="status"></p>`;
    const svg = $("#rS", C.area); let raf = 0, t0 = 0;
    const chega = (rad, bar) => { /* a última barreira que ela atravessa */ const lim = { alfa: 0, betaMenos: 1, gama: 3 }[rad]; return ORD.indexOf(bar) <= lim ? (rad === "gama" && bar === "chumbo" ? "reduzida" : "passa") : "parada"; };
    function cena(){
      const rad = $("input[name=rR]:checked", C.area).value, bar = $("input[name=rB]:checked", C.area).value, campo = $("#rE", C.area).checked, R = RAD[rad], res = chega(rad, bar);
      vistos[rad + ":" + bar] = res;
      const xb = 330, parada = res === "parada";
      const esp = { nenhuma: 0, papel: 4, aluminio: 12, chumbo: 34 }[bar], corB = { papel: "#f5f0e1", aluminio: "#b9c3cc", chumbo: "#5d6670" }[bar];
      cancelAnimationFrame(raf); t0 = performance.now();
      const desenha = agora => {
        const f = calmo() ? 1 : ((agora - t0) / 2200) % 1;
        const parts = Array.from({ length: 7 }, (_, k) => { let u = (f + k / 7) % 1; const xMax = parada ? xb - 4 : 585; let x = 60 + u * 525; if (x > xMax) x = xMax; const dy = campo ? -R.desvio * 90 * ((x - 60) / 525) ** 2 : 0; const op = res === "reduzida" && x > xb + esp ? 0.35 : 1; return `<circle cx="${x.toFixed(1)}" cy="${(120 + dy).toFixed(1)}" r="${rad === "alfa" ? 7 : rad === "betaMenos" ? 4 : 3}" fill="${R.cor}" fill-opacity="${op}"/>`; }).join("");
        svg.innerHTML = `${campo ? `<rect x="60" y="14" width="525" height="8" fill="#EF4444" opacity=".7"/><text x="50" y="22" text-anchor="end" font-size="22" fill="#fff">+</text><rect x="60" y="218" width="525" height="8" fill="#257de0" opacity=".7"/><text x="50" y="226" text-anchor="end" font-size="22" fill="#fff">−</text>` : ""}
          <rect x="18" y="100" width="40" height="40" rx="6" fill="#10253B"/><text x="38" y="125" text-anchor="middle" fill="#fff" font-size="20">fonte</text>
          ${esp ? `<rect x="${xb}" y="40" width="${esp}" height="160" fill="${corB}" stroke="#47566a"/><text x="${xb + esp / 2}" y="214" text-anchor="middle" font-size="19" fill="#d8e3ee">${esc(BAR[bar].split(" (")[0])}</text>` : ""}
          ${parts}`;
        if (!calmo()) raf = requestAnimationFrame(desenha);
      };
      raf = requestAnimationFrame(desenha);
      $("#rT", C.area).textContent = `${R.s} ${res === "parada" ? `é parada pela ${BAR[bar]}` : res === "reduzida" ? "atravessa o chumbo com intensidade bem reduzida (nunca chega a zero)" : bar === "nenhuma" ? "segue sem barreira" : `atravessa a ${BAR[bar]}`}.${campo ? ` No campo elétrico, ${rad === "gama" ? "não desvia (não tem carga)" : rad === "alfa" ? "desvia um pouco para a placa negativa (carga +2, massa grande)" : "desvia bastante para a placa positiva (carga −1, massa pequena)"}.` : ""}`;
      const lin = Object.keys(RAD).map(k => [RAD[k].s, ...ORD.slice(1).map(b => ({ passa: "atravessa", parada: "parada", reduzida: "reduzida" }[vistos[k + ":" + b]] || "—"))]);
      C.dados.innerHTML = `<p>Os resultados que você já observou:</p>${tabela(["Radiação", "Papel", "Alumínio", "Chumbo"], lin)}<h3>Propriedades</h3>${tabela(["Radiação", "Carga", "Massa", "Ionização", "Penetração"], Object.values(RAD).map(v => [v.s, v.carga, v.massa, v.ion, v.pen]))}`;
      C.registrar(`Observações (papel / alumínio / chumbo): ${lin.map(l => `${l[0]}: ${l.slice(1).join(" / ")}`).join("; ")}.`);
    }
    barras(C.graf, { titulo: "Poder de ionização (comparação qualitativa, escala relativa)", itens: [{ rot: "α", v: 3, cor: "#EF4444" }, { rot: "β⁻", v: 2, cor: "#257de0" }, { rot: "γ", v: 1, cor: "#b8860b" }], fmt: v => ["", "baixo", "médio", "alto"][v] });
    $$("input", C.area).forEach(i => i.addEventListener("change", cena)); cena();
    return { parar(){ cancelAnimationFrame(raf); } };
  },

  detector(C){
    const FUNDO = 20, REF = 400, D0 = 20; /* valores ilustrativos por 10 s: fundo 20; fonte a 20 cm, 400 */
    const r = MV.sorteio(Date.now() % 100000 + 5), med = { fundo: [] };
    C.area.innerHTML = `<p class="dica">Valores ilustrativos de uma fonte conceitual: não representam nenhuma fonte real.</p>
      <div class="linha"><label class="chk"><input type="checkbox" id="gF"> Colocar a fonte</label> <label class="campo">Distância <select id="gD">${[20, 30, 40, 60, 80].map(d => `<option value="${d}">${d} cm</option>`).join("")}</select></label>
      <button type="button" class="btn" id="gM">📟 Medir 10 s</button> <button type="button" class="btn sec" id="gM5">Medir 5 vezes</button> <button type="button" class="btn sec" id="gR">↺ Apagar medidas</button></div>
      <p class="geiger" id="gV" role="status" aria-live="polite">—</p>`;
    const G = linhas(C.graf, { titulo: "Contagem da fonte (sem o fundo) × distância", x: { rot: "distância (cm)" }, y: { rot: "contagens em 10 s" }, series: [{ nome: "x", cor: COR.s1, pts: [{ x: 20, y: 1 }] }], simulado: true, fmtX: v => MV.num(v, 0) });
    const medir = () => {
      const f = $("#gF", C.area).checked, d = +$("#gD", C.area).value, mu = FUNDO + (f ? REF * (D0 / d) ** 2 : 0), c = MV.poisson(r, mu), k = f ? "d" + d : "fundo";
      (med[k] = med[k] || []).push(c); $("#gV", C.area).textContent = `${c} contagens em 10 s ${f ? `a ${d} cm` : "(sem fonte)"}`; mostrar();
    };
    const media = a => a.reduce((s, x) => s + x, 0) / a.length;
    function mostrar(){
      const bF = med.fundo.length ? media(med.fundo) : null, lin = [];
      if (med.fundo.length) lin.push(["sem fonte (fundo)", med.fundo.join(", "), MV.num(bF, 1), "—"]);
      const ds = Object.keys(med).filter(k => k !== "fundo").map(k => +k.slice(1)).sort((a, b) => a - b);
      ds.forEach(d => { const a = med["d" + d], m = media(a); lin.push([`${d} cm`, a.join(", "), MV.num(m, 1), bF == null ? "meça o fundo" : MV.num(m - bF, 1)]); });
      C.dados.innerHTML = lin.length ? tabela(["Situação", "Contagens em 10 s", "Média", "Média − fundo"], lin) : `<p class="dica">Faça as medidas.</p>`;
      const pts = bF == null ? [] : ds.map(d => ({ x: d, y: media(med["d" + d]) - bF }));
      const ref = pts.find(p => p.x === 20) || pts[0];
      G.atualizar({ series: [{ nome: "Medidas (média − fundo)", cor: COR.s1, marcas: true, pts: pts.length ? pts : [{ x: 20, y: 0 }] }, ...(ref ? [{ nome: "Curva 1/d² pela 1ª distância", cor: COR.teoria, tracejado: true, pts: Array.from({ length: 31 }, (_, k) => { const d = 20 + k * 2; return { x: d, y: ref.y * (ref.x / d) ** 2 }; }) }] : [])] });
      C.registrar(lin.map(l => `${l[0]}: ${l[1]} (média ${l[2]}; sem fundo ${l[3]})`).join(". "));
    }
    $("#gM", C.area).onclick = medir; $("#gM5", C.area).onclick = () => { for (let k = 0; k < 5; k++) medir(); }; $("#gR", C.area).onclick = () => { Object.keys(med).forEach(k => delete med[k]); med.fundo = []; $("#gV", C.area).textContent = "—"; mostrar(); };
    mostrar();
  },

  graficos(C){
    const n = C.D.porId.get("i-131"), T = n.meiaVida.segundos / 86400, r = MV.sorteio(Date.now() % 100000 + 17);
    const dados = Array.from({ length: 13 }, (_, k) => ({ t: 2 * k, N: MV.poisson(r, 1200 * 0.5 ** (2 * k / T)) }));
    C.area.innerHTML = `<p>Contagens por minuto de uma amostra desconhecida, já sem o fundo (dados simulados a partir de um radionuclídeo da base):</p>
      ${tabela(["Dia", ...dados.map(d => d.t)], [["Contagens/min", ...dados.map(d => d.N)]])}
      <p class="linha"><button type="button" class="btn" id="kP">📈 Pôr os pontos no gráfico</button></p>
      <div id="kE" hidden><label class="campo">Arraste até a contagem valer metade da inicial: <b id="kV">0</b> dias<input type="range" id="kR" min="0" max="24" step="0.5" value="0"></label>
        <p class="linha"><button type="button" class="btn" id="kC">Conferir a minha estimativa</button> <label class="chk"><input type="checkbox" id="kL"> Escala logarítmica</label></p><div id="kO" role="status"></div></div>`;
    const G = linhas(C.graf, { titulo: "Contagens da amostra ao longo dos dias", x: { rot: "tempo (dias)" }, y: { rot: "contagens por minuto" }, series: [{ nome: "x", cor: COR.s1, pts: [{ x: 0, y: 1 }] }], simulado: true, fmtX: v => MV.num(v, 0) });
    /* ajuste de ln N = a − λt pelos mínimos quadrados */
    const ok = dados.filter(d => d.N > 0), mx = ok.reduce((s, d) => s + d.t, 0) / ok.length, my = ok.reduce((s, d) => s + Math.log(d.N), 0) / ok.length;
    const lam = -ok.reduce((s, d) => s + (d.t - mx) * (Math.log(d.N) - my), 0) / ok.reduce((s, d) => s + (d.t - mx) ** 2, 0), Tfit = Math.LN2 / lam;
    let mostrados = false, conferiu = false;
    const desenhar = () => {
      const est = +$("#kR", C.area).value;
      G.atualizar({ y: { rot: "contagens por minuto", log: $("#kL", C.area).checked }, linhaY: { y: dados[0].N / 2, rot: "metade da inicial" },
        series: [{ nome: "Medidas simuladas", cor: COR.s1, marcas: true, pts: dados.map(d => ({ x: d.t, y: d.N })) },
          { nome: "Sua estimativa da meia-vida", cor: COR.s2, pts: [{ x: est, y: 0.5 }, { x: est, y: dados[0].N }] },
          ...(conferiu ? [{ nome: "Reta ajustada (todos os pontos)", cor: COR.teoria, tracejado: true, pts: dados.map(d => ({ x: d.t, y: Math.exp(my - lam * (d.t - mx)) })) }] : [])] });
    };
    $("#kP", C.area).onclick = () => { mostrados = true; $("#kE", C.area).hidden = false; desenhar(); C.dados.innerHTML = tabela(["Dia", "Contagens/min", "ln(contagens)"], dados.map(d => [d.t, d.N, d.N > 0 ? MV.num(Math.log(d.N), 3) : "—"])); C.registrar(`Dados (dia: contagens/min): ${dados.map(d => `${d.t}: ${d.N}`).join("; ")}.`); };
    $("#kR", C.area).oninput = () => { $("#kV", C.area).textContent = MV.num(+$("#kR", C.area).value, 1); if (mostrados) desenhar(); };
    $("#kL", C.area).onchange = desenhar;
    $("#kC", C.area).onclick = () => {
      const est = +$("#kR", C.area).value, erro = Math.abs(est - Tfit) / Tfit; conferiu = true; desenhar();
      $("#kO", C.area).innerHTML = `<div class="ret ${erro <= 0.15 ? "ok" : "erro"}"><p>${erro <= 0.15 ? "✔ Boa estimativa." : "A estimativa ficou longe."} Você marcou ${MV.num(est, 1)} dias. A reta ajustada a todos os pontos dá λ = ${MV.num(lam, 4)} por dia e T½ = ln 2 / λ ≈ ${MV.num(Tfit, 2)} dias. O radionuclídeo da base com meia-vida mais próxima é o <b>${esc(n.nome)}</b> (T½ = ${MV.num(T, 4)} dias), usado na medicina nuclear. <a href="#/nuclideo/${n.id}">Ver o ${esc(n.nome)}</a></p></div>`;
      C.registrar(`Dados: ${dados.map(d => `${d.t}: ${d.N}`).join("; ")}. Minha estimativa: ${MV.num(est, 1)} dias. Ajuste: T½ ≈ ${MV.num(Tfit, 2)} dias (${n.nome}).`);
    };
  },

  comparar(C){
    const L = comMeiaVida(C.D), JAN = [["1 hora", 3600], ["1 dia", 86400], ["1 mês (30 dias)", 2592000], ["1 ano", 31556925.974592], ["100 anos", 3155692597.4592], ["10 000 anos", 315569259745.92]];
    const sel = (i, v) => `<label class="campo">Radionuclídeo ${i + 1} <select data-k="${i}"><option value="">—</option>${L.map(n => `<option value="${n.id}"${n.id === v ? " selected" : ""}>${esc(n.nome)} (${esc(marcar(C.D, `[[mv:${n.id}]]`))})</option>`).join("")}</select></label>`;
    C.area.innerHTML = `<div class="comp-f">${["f-18", "i-131", "cs-137"].map((v, i) => sel(i, v)).join("")}<label class="campo">Intervalo <select id="cJ">${JAN.map(([t], i) => `<option value="${i}"${i === 2 ? " selected" : ""}>${t}</option>`).join("")}</select></label></div>`;
    const G = linhas(C.graf, { titulo: "Porcentagem restante de cada radionuclídeo", x: { rot: "tempo" }, y: { rot: "% restante" }, series: [{ nome: "x", cor: COR.s1, pts: [{ x: 0, y: 1 }] }] });
    const cores = [COR.s1, COR.s2, COR.s3];
    const rodar = () => {
      const [rot, seg] = JAN[+$("#cJ", C.area).value], u = MV.melhorUnidade(seg), ns = $$("select[data-k]", C.area).map(s => C.D.porId.get(s.value)).filter(Boolean);
      if (!ns.length) { C.dados.innerHTML = `<p class="dica">Escolha pelo menos um radionuclídeo.</p>`; return; }
      G.atualizar({ x: { rot: `tempo (${u.nome})` }, series: ns.map((n, k) => ({ nome: n.nome, cor: cores[k], pts: MV.curva(100, n.meiaVida.segundos, seg, 60).map(p => ({ x: p.t / u.s, y: p.N })) })), fmtY: v => MV.num(v, v < 1 ? 3 : 1) });
      const lin = ns.map(n => { const f = MV.fracao(seg, n.meiaVida.segundos); return [n.nome, marcar(C.D, `[[mv:${n.id}]]`), MV.num(seg / n.meiaVida.segundos, 3), MV.pct(f, f < 0.001 ? 6 : 2)]; });
      C.dados.innerHTML = `<p>Depois de <b>${esc(rot)}</b>, começando com 100 % de cada um:</p>${tabela(["Radionuclídeo", "Meia-vida (base)", "Meias-vidas passadas", "Resta"], lin)}`;
      C.registrar(`Em ${rot}: ${lin.map(l => `${l[0]} resta ${l[3]} (${l[2]} meias-vidas)`).join("; ")}.`);
    };
    $$("select", C.area).forEach(s => s.onchange = rodar); rodar();
  },

  datacao(C){
    const c14 = C.D.porId.get("c-14"), u238 = C.D.porId.get("u-238"), Tc = c14.meiaVida.segundos / 31556925.974592, Tu = u238.meiaVida.segundos / 31556925.974592;
    const r = MV.sorteio(Date.now() % 100000 + 23), fMist = +(0.05 + r() * 0.6).toFixed(3), idadeMist = Tc * Math.log2(1 / fMist);
    C.area.innerHTML = `<h3>Carbono-14 (T½ = ${MV.num(Tc, 0)} anos)</h3>
      <label class="campo">Fração de C-14 que resta, em relação a um ser vivo: <b id="tF">50 %</b><input type="range" id="tR" min="0.5" max="100" step="0.5" value="50"></label>
      <p id="tI" role="status"></p>
      <div class="painel sub"><h4>Amostra misteriosa</h4><p>Um pedaço de carvão de uma fogueira antiga tem <b>${MV.num(100 * fMist, 1)} %</b> do carbono-14 de uma árvore viva (dado simulado). Qual é a idade?</p>
        <p class="linha"><label class="campo">Idade (anos) <input id="tM" inputmode="numeric"></label> <button type="button" class="btn" id="tC">Conferir</button></p><div id="tO" role="status"></div></div>
      <h3>Urânio-238 → chumbo-206 (T½ = ${MV.num(Tu / 1e9, 3)} bilhões de anos)</h3>
      <label class="campo">Razão Pb-206 / U-238 num cristal de zircão: <b id="uF">0,5</b><input type="range" id="uR" min="0" max="1.5" step="0.01" value="0.5"></label>
      <p id="uI" role="status"></p>`;
    const G = linhas(C.graf, { titulo: "Carbono-14 que resta × idade da amostra", x: { rot: "idade (anos)" }, y: { rot: "% de C-14 restante" }, series: [{ nome: "x", cor: COR.s1, pts: [{ x: 0, y: 1 }] }], fmtX: v => MV.num(v, 0) });
    const rodar = () => {
      const f = +$("#tR", C.area).value / 100, t = Tc * Math.log2(1 / f), k = +$("#uR", C.area).value, tu = (Tu / Math.LN2) * Math.log(1 + k);
      $("#tF", C.area).textContent = MV.pct(f, 1);
      $("#tI", C.area).textContent = `Idade ≈ ${MV.num(t, 0)} anos (${MV.num(t / Tc, 2)} meias-vidas).${t > 50000 ? " Passa de 50 000 anos: resta tão pouco C-14 que a medida real seria muito incerta." : ""}`;
      $("#uF", C.area).textContent = MV.num(k, 2);
      $("#uI", C.area).textContent = `Idade ≈ ${MV.num(tu / 1e9, 2)} bilhões de anos. (A Terra tem cerca de 4,5 bilhões de anos; uma razão perto de 1 corresponde a uma meia-vida do urânio-238.)`;
      G.atualizar({ series: [{ nome: "Fração restante (1/2)^(t/T½)", cor: COR.teoria, pts: MV.curva(100, Tc, 60000, 60).map(p => ({ x: p.t, y: p.N })) }, { nome: "Sua amostra", cor: COR.s2, marcas: true, pts: [{ x: Math.min(t, 60000), y: 100 * f }] }], linhaY: { y: 50, rot: "uma meia-vida" } });
      C.dados.innerHTML = tabela(["Método", "Medida", "Idade calculada"], [["C-14", MV.pct(f, 1) + " restante", MV.num(t, 0) + " anos"], ["U-238 → Pb-206", "Pb/U = " + MV.num(k, 2), MV.num(tu / 1e9, 3) + " bilhões de anos"]]);
      C.registrar(`C-14: ${MV.pct(f, 1)} restante → ${MV.num(t, 0)} anos. U-Pb: razão ${MV.num(k, 2)} → ${MV.num(tu / 1e9, 3)} bilhões de anos.`);
    };
    $("#tR", C.area).oninput = rodar; $("#uR", C.area).oninput = rodar;
    $("#tC", C.area).onclick = () => { const v = +String($("#tM", C.area).value).replace(/\./g, "").replace(",", "."), e = Math.abs(v - idadeMist) / idadeMist;
      $("#tO", C.area).innerHTML = `<div class="ret ${e <= 0.05 ? "ok" : "erro"}"><p>${e <= 0.05 ? "✔ Certo." : "Ainda não."} t = T½ × log₂(1/f) = ${MV.num(Tc, 0)} × log₂(1/${MV.num(fMist, 3)}) ≈ <b>${MV.num(idadeMist, 0)} anos</b>.</p></div>`; };
    rodar();
  },

  irradiacao(C){
    const x = EXPERIMENTOS.find(e => e.id === "irradiacao"), resp = {};
    C.area.innerHTML = `<ol class="irr">${x.itens.map((it, k) => `<li><p>${esc(it.s)}</p><div class="linha" role="group" aria-label="Classificar a situação ${k + 1}"><button type="button" class="btn sec" data-k="${k}" data-r="irr">☀️ Irradiação</button> <button type="button" class="btn sec" data-k="${k}" data-r="cont">🧤 Contaminação</button></div><div class="irr-r" id="iR${k}" aria-live="polite"></div></li>`).join("")}</ol>`;
    barras(C.graf, { titulo: "Quadro-resumo", itens: [{ rot: "Irradiação: a fonte fica fora; afastou, acabou; o objeto não fica radioativo", v: 1, cor: "#f2a600" }, { rot: "Contaminação: o material radioativo está sobre ou dentro; continua emitindo até ser removido ou decair", v: 1, cor: "#EF4444" }], fmt: () => "" });
    const mostrar = () => {
      const f = Object.keys(resp).length, ok = Object.values(resp).filter(Boolean).length;
      C.dados.innerHTML = `<p>${f} de ${x.itens.length} situações classificadas, ${ok} certas.</p>${tabela(["Situação", "Sua resposta", "Classificação"], Object.keys(resp).map(k => [+k + 1, resp[k] ? "certa" : "errada", x.itens[k].r === "irr" ? "irradiação" : "contaminação"]))}`;
      C.registrar(`${ok} de ${f} classificações certas.`);
    };
    $$("button[data-k]", C.area).forEach(b => b.onclick = () => {
      const k = +b.dataset.k, it = x.itens[k]; if (k in resp) return; resp[k] = b.dataset.r === it.r;
      $$(`button[data-k="${k}"]`, C.area).forEach(o => { o.disabled = true; if (o.dataset.r === it.r) o.classList.add("certa"); });
      $("#iR" + k, C.area).innerHTML = `<div class="ret ${resp[k] ? "ok" : "erro"}"><p>${resp[k] ? "✔ " : ""}${it.r === "irr" ? "Irradiação" : "Contaminação"}. ${esc(it.ex)}</p></div>`; mostrar();
    });
    mostrar();
  },

  fundo(C){
    const F = [{ k: "inal", rot: "Inalação (principalmente radônio)", v: 1.26, cor: COR.s1, t: "O radônio-222 é um gás da série do urânio-238, presente no solo e em materiais de construção. Em ambientes fechados e pouco ventilados ele se acumula; seus produtos de decaimento, emissores α, ficam nos pulmões." },
      { k: "terr", rot: "Radiação terrestre externa", v: 0.48, cor: COR.s1, t: "Rochas, solos e materiais de construção contêm urânio, tório e potássio-40, que emitem radiação γ. Regiões de areia monazítica, como Guarapari (ES), têm valores mais altos." },
      { k: "cosm", rot: "Radiação cósmica", v: 0.39, cor: COR.s1, t: "Partículas de alta energia vindas do Sol e da galáxia atingem a atmosfera e geram chuveiros de partículas. A dose cresce com a altitude: é maior em cidades altas e em voos." },
      { k: "ing", rot: "Ingestão (alimentos e água)", v: 0.29, cor: COR.s1, t: "Alimentos e água têm potássio-40 e radionuclídeos das séries do urânio e do tório. O potássio-40 está em todo ser vivo." }];
    barras(C.graf, { titulo: "Dose efetiva média mundial por fontes naturais (UNSCEAR 2008), total ≈ 2,4 mSv por ano", itens: F, unid: "mSv/ano" });
    const r = MV.sorteio(Date.now() % 100000 + 29), cont = [];
    C.area.innerHTML = `<div class="linha" role="group" aria-label="Fontes naturais">${F.map(f => `<button type="button" class="btn sec" data-k="${f.k}">${esc(f.rot)}</button>`).join("")}</div><p id="fT" role="status"></p>
      <h3>Detector virtual sem fonte</h3><p class="dica">Média ilustrativa de 20 contagens por minuto: o valor real depende do detector e do lugar.</p>
      <p class="linha"><button type="button" class="btn" id="fM">📟 Contar 1 minuto</button> <button type="button" class="btn sec" id="fM10">Contar 10 minutos</button> <button type="button" class="btn sec" id="fR">↺ Apagar</button></p><p class="geiger" id="fV" role="status">—</p>`;
    $$("button[data-k]", C.area).forEach(b => b.onclick = () => { const f = F.find(x => x.k === b.dataset.k); $("#fT", C.area).textContent = `${f.rot}: cerca de ${MV.num(f.v, 2)} mSv por ano, em média. ${f.t}`; });
    const mostrar = () => {
      const m = cont.length ? cont.reduce((s, x) => s + x, 0) / cont.length : null;
      C.dados.innerHTML = `${tabela(["Fonte natural", "Média mundial (mSv/ano)", "Parte do total"], F.map(f => [f.rot, MV.num(f.v, 2), MV.pct(f.v / 2.42, 0)]))}<p class="dica">Tabela: valores de referência do UNSCEAR (2008), não simulados.</p>
        ${cont.length ? `<p>Contagens de fundo por minuto (simuladas): ${cont.join(", ")}. Média ${MV.num(m, 1)}; menor ${Math.min(...cont)}; maior ${Math.max(...cont)}; flutuação típica ≈ √média ≈ ${MV.num(Math.sqrt(m), 1)}.</p>` : ""}`;
      C.registrar(`Maior parcela média: inalação (radônio), 1,26 mSv/ano. ${cont.length ? `Contagens de fundo: ${cont.join(", ")} (média ${MV.num(m, 1)}).` : ""}`);
    };
    const contar = () => { const c = MV.poisson(r, 20); cont.push(c); $("#fV", C.area).textContent = `${c} contagens no último minuto`; mostrar(); };
    $("#fM", C.area).onclick = contar; $("#fM10", C.area).onclick = () => { for (let k = 0; k < 10; k++) contar(); }; $("#fR", C.area).onclick = () => { cont.length = 0; $("#fV", C.area).textContent = "—"; mostrar(); };
    mostrar();
  },

  protecao(C){
    C.area.innerHTML = `<p class="dica">Índice relativo de exposição (referência = 100: 10 min a 1 m, sem blindagem). É uma comparação conceitual, não uma dose.</p>
      <label class="campo">Tempo perto da fonte: <b id="xT">10</b> min<input type="range" id="rT" min="1" max="30" step="1" value="10"></label>
      <label class="campo">Distância: <b id="xD">1</b> m<input type="range" id="rD" min="0.5" max="5" step="0.5" value="1"></label>
      <label class="campo">Camadas semirredutoras de blindagem: <b id="xB">0</b><input type="range" id="rB" min="0" max="5" step="1" value="0"></label>
      <p class="geiger" id="xI" role="status" aria-live="polite"></p>`;
    const reg = [];
    const rodar = () => {
      const t = +$("#rT", C.area).value, d = +$("#rD", C.area).value, b = +$("#rB", C.area).value;
      const ft = t / 10, fd = (1 / d) ** 2, fb = 0.5 ** b, I = 100 * ft * fd * fb;
      $("#xT", C.area).textContent = t; $("#xD", C.area).textContent = MV.num(d, 1); $("#xB", C.area).textContent = b;
      $("#xI", C.area).textContent = `Índice relativo: ${MV.num(I, I < 1 ? 2 : 1)} (tempo × ${MV.num(ft, 2)}; distância × ${MV.num(fd, 3)}; blindagem × ${MV.num(fb, 3)})`;
      barras(C.graf, { titulo: "Índice relativo de exposição (referência = 100)", itens: [{ rot: "Referência", v: 100, cor: "#8796a8" }, { rot: "Só o tempo", v: 100 * ft, cor: COR.s1 }, { rot: "Só a distância", v: 100 * fd, cor: COR.s2 }, { rot: "Só a blindagem", v: 100 * fb, cor: COR.s3 }, { rot: "Os três juntos", v: I, cor: "#10253B" }], fmt: v => MV.num(v, v < 1 ? 2 : 1) });
      reg.unshift([`${t} min`, `${MV.num(d, 1)} m`, b, MV.num(I, 2)]); reg.length = Math.min(reg.length, 12);
      C.dados.innerHTML = `<p>Últimas combinações testadas:</p>${tabela(["Tempo", "Distância", "Camadas", "Índice"], reg)}`;
      C.registrar(`Combinações (tempo, distância, camadas → índice): ${reg.map(l => `${l[0]}, ${l[1]}, ${l[2]} → ${l[3]}`).join("; ")}.`);
    };
    $$("input", C.area).forEach(i => i.oninput = rodar); rodar();
  }
};
export const SIM_IDS = Object.keys(SIMS);
